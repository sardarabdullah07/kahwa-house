import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Route, Routes } from 'react-router-dom';
import { api, rs, CATEGORIES, readStorage, writeStorage } from '../api.js';
import { useProducts } from '../context/ProductsContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import ProductArt from '../components/ProductArt.jsx';
import { BellIcon, EditIcon, PlusIcon, TrashIcon, CloseIcon } from '../components/Icons.jsx';
import { RevenueChart, CategoryBars, StatusBars, SplitBar } from '../components/Charts.jsx';
import Pagination, { paginate } from '../components/Pagination.jsx';
import { ErrorState, LineSkeletons, Spinner } from '../components/Feedback.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import useLocalStorage from '../hooks/useLocalStorage.js';

const STATUSES = ['Processing', 'Shipped', 'Delivered', 'Cancelled'];

function Login({ onToken }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (!password) { setError('Enter the admin password.'); return; }
    setBusy(true);
    try {
      const { token } = await api('/admin/login', { method: 'POST', body: { password } });
      onToken(token);
    } catch (err) { setError(/fetch|network/i.test(err.message) ? 'The API server is not reachable. Start it with "npm run dev".' : err.message); } finally { setBusy(false); }
  }
  return (
    <div className="login">
      <form className="login__card" onSubmit={submit} noValidate>
        <Link to="/" className="logo">Kahwa House</Link>
        <h1>Admin sign in</h1>
        <label className={`field ${error ? 'field--error' : ''}`}>
          <span>Password</span>
          <input type="password" value={password} onChange={(e) => { setPassword(e.target.value); setError(''); }} autoFocus aria-invalid={Boolean(error)} />
          {error && <small>{error} The default password is in .env (ADMIN_PASSWORD).</small>}
        </label>
        <button className="btn btn--block btn--large" disabled={busy}>{busy ? <><Spinner label="Signing in" /> Signing in…</> : 'Sign in'}</button>
      </form>
    </div>
  );
}

// Polls the order list and raises a notification whenever a new order arrives.
function useOrderFeed(token, onAuthFail) {
  const [orders, setOrders] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [offline, setOffline] = useState(false);
  const known = useRef(null);
  const toast = useToast();

  const load = useCallback(async () => {
    try {
      const list = await api('/admin/orders', { token });
      if (known.current) {
        list.filter((o) => !known.current.has(o.id)).forEach((o) => {
          toast({ title: `New order ${o.id}`, text: `${o.customer.name}, ${o.customer.city} · ${rs(o.total)}`, link: { to: '/admin/orders', label: 'View orders' }, duration: 8000 });
        });
      }
      known.current = new Set(list.map((o) => o.id));
      setOrders(list);
      setLoaded(true);
      setOffline(false);
    } catch (e) {
      if (/401|Sign in/.test(e.message)) onAuthFail();
      else setOffline(true);
    }
  }, [token, toast, onAuthFail]);

  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [load]);

  return [orders, load, loaded, offline];
}

function Bell({ orders, token, reload }) {
  const [open, setOpen] = useState(false);
  const fresh = orders.filter((o) => o.isNew);
  async function markAll() {
    await api('/admin/orders/mark-seen', { method: 'POST', token });
    reload();
  }
  return (
    <div className="bell">
      <button className="icon-btn bell__btn" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={`Notifications, ${fresh.length} new orders`}>
        <BellIcon />
        {fresh.length > 0 && <span className="bell__count">{fresh.length}</span>}
      </button>
      {open && (
        <div className="bell__panel">
          <div className="bell__head">
            <strong>New orders</strong>
            {fresh.length > 0 && <button className="link" onClick={markAll}>Mark all as read</button>}
          </div>
          {fresh.length === 0 ? <p className="muted">No new orders. Orders placed in the store appear here within a few seconds.</p> : (
            <ul>
              {fresh.map((o) => (
                <li key={o.id}>
                  <Link to="/admin/orders" onClick={() => setOpen(false)}>
                    <strong>{o.id}</strong> {o.customer.name}, {o.customer.city}
                    <span>{rs(o.total)} · {new Date(o.createdAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

const RANGES = [[7, '7 days'], [14, '14 days'], [30, '30 days'], [90, '90 days']];
const NO_FILTERS = { range: 14, category: '', status: '', payment: '' };

function Overview({ token, orders }) {
  const [filters, setFilters] = useLocalStorage('kh-dash-filters', NO_FILTERS);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const set = (k, v) => setFilters({ ...filters, [k]: v });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams(Object.entries(filters).filter(([, v]) => v !== '')).toString();
      setStats(await api(`/admin/stats?${qs}`, { token }));
    } catch (e) {
      setError(/fetch|network/i.test(e.message) ? 'The API server is not reachable. Check that "npm run dev" is still running.' : e.message);
    } finally {
      setLoading(false);
    }
  }, [filters, token]);
  useEffect(() => { load(); }, [load, orders.length]);

  const filtered = filters.category || filters.status || filters.payment || filters.range !== 14;
  const period = RANGES.find(([n]) => n === filters.range)?.[1] ?? `${filters.range} days`;

  return (
    <>
      <div className="dash-filters" role="group" aria-label="Dashboard filters">
        <div className="seg" role="group" aria-label="Period">
          {RANGES.map(([n, label]) => <button key={n} className={filters.range === n ? 'is-on' : ''} aria-pressed={filters.range === n} onClick={() => set('range', n)}>{label}</button>)}
        </div>
        <label className="field field--inline"><span>Category</span>
          <select value={filters.category} onChange={(e) => set('category', e.target.value)}><option value="">All</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
        </label>
        <label className="field field--inline"><span>Status</span>
          <select value={filters.status} onChange={(e) => set('status', e.target.value)}><option value="">All except cancelled</option>{STATUSES.map((c) => <option key={c}>{c}</option>)}</select>
        </label>
        <label className="field field--inline"><span>Payment</span>
          <select value={filters.payment} onChange={(e) => set('payment', e.target.value)}><option value="">All</option><option>Cash on delivery</option><option>Card</option></select>
        </label>
        {filtered && <button className="link" onClick={() => setFilters(NO_FILTERS)}>Reset</button>}
        <span className="dash-filters__status" aria-live="polite">{loading && stats ? <><Spinner label="Updating" /> Updating…</> : ''}</span>
      </div>

      {error && <ErrorState title="Statistics could not be loaded" message={error} onRetry={load} />}
      {!stats && !error && (
        <div className="kpis" aria-busy="true">{[0, 1, 2, 3].map((i) => <div key={i} className="kpi"><div className="sk sk--line sk--short" /><div className="sk sk--big" /></div>)}</div>
      )}
      {stats && !error && (
        <div className={`dash ${loading ? 'is-loading' : ''}`}>
          <div className="kpis">
            <div className="kpi"><span>Revenue</span><strong>{rs(stats.revenue)}</strong><small>last {period}</small></div>
            <div className="kpi"><span>Orders</span><strong>{stats.orders}</strong><small>{stats.units} items sold</small></div>
            <div className="kpi"><span>Average order</span><strong>{rs(stats.averageOrder)}</strong><small>{filters.category || 'all categories'}</small></div>
            <div className="kpi"><span>Waiting to ship</span><strong>{stats.pending}</strong><small>status Processing</small></div>
          </div>
          {stats.orders === 0 && <p className="notice">No orders match these filters. Choose a longer period or reset the filters.</p>}
          <div className="panels">
            <section className="panel panel--wide">
              <h2>Revenue, last {period}</h2>
              <RevenueChart days={stats.days} />
            </section>
            <section className="panel">
              <h2>Revenue by category</h2>
              {stats.byCategory.length ? <CategoryBars rows={stats.byCategory} /> : <p className="muted">No sales in this period.</p>}
            </section>
            <section className="panel">
              <h2>Orders by status</h2>
              <StatusBars rows={stats.byStatus} active={filters.status} />
            </section>
            <section className="panel">
              <h2>Payment method</h2>
              <SplitBar rows={stats.byPayment} />
            </section>
            <section className="panel">
              <h2>Best-selling products</h2>
              {stats.topProducts.length === 0 ? <p className="muted">No sales in this period.</p> : (
                <ol className="rank">
                  {stats.topProducts.map((p) => <li key={p.id}><span>{p.name}</span><strong>{p.sold} sold</strong></li>)}
                </ol>
              )}
            </section>
            <section className="panel">
              <h2>Low stock</h2>
              {stats.lowStock.length === 0 ? <p className="muted">Every product has more than 10 units.</p> : (
                <ul className="rank">
                  {stats.lowStock.map((p) => <li key={p.id}><span>{p.name}</span><strong className={p.stock === 0 ? 'text-danger' : ''}>{p.stock} left</strong></li>)}
                </ul>
              )}
            </section>
            <section className="panel panel--wide">
              <div className="panel__head"><h2>Latest orders</h2><Link to="/admin/orders" className="link">All orders</Link></div>
              <OrdersTable orders={orders.slice(0, 5)} />
            </section>
          </div>
        </div>
      )}
    </>
  );
}

function OrdersTable({ orders, onStatus, saving }) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead><tr><th>Order</th><th>Date</th><th>Customer</th><th>Items</th><th className="num">Total</th><th>Status</th></tr></thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id} className={o.isNew ? 'is-new' : ''}>
              <td><strong>{o.id}</strong>{o.isNew && <span className="pill">New</span>}</td>
              <td>{new Date(o.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</td>
              <td>{o.customer.name}<br /><span className="muted">{o.customer.city} · {o.payment}</span></td>
              <td>{o.items.map((i) => `${i.name} × ${i.qty}`).join(', ')}</td>
              <td className="num">{rs(o.total)}</td>
              <td>
                {onStatus ? (
                  <span className="status-edit">
                    <select aria-label={`Status of ${o.id}`} value={o.status} disabled={saving === o.id} onChange={(e) => onStatus(o, e.target.value)}>
                      {STATUSES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                    {saving === o.id && <Spinner label="Saving" />}
                  </span>
                ) : <span className={`status status--${o.status.toLowerCase()}`}>{o.status}</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Orders({ token, orders, reload, loaded }) {
  const toast = useToast();
  const [status, setStatus] = useState('All');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [saving, setSaving] = useState('');
  async function changeStatus(o, next) {
    setSaving(o.id);
    try {
      await api(`/admin/orders/${o.id}`, { method: 'PATCH', token, body: { status: next, seen: true } });
      toast({ title: `${o.id} marked ${next}`, text: `Status update sent to ${o.customer.email}.` });
      reload();
    } catch (e) {
      toast({ title: `Could not update ${o.id}`, text: e.message, tone: 'warn' });
    } finally { setSaving(''); }
  }
  const term = q.trim().toLowerCase();
  const list = orders
    .filter((o) => status === 'All' || o.status === status)
    .filter((o) => !term || `${o.id} ${o.customer.name} ${o.customer.city} ${o.customer.email}`.toLowerCase().includes(term));
  const view = paginate(list, page, 8);
  return (
    <section className="panel">
      <div className="panel__head">
        <h2>Orders ({list.length})</h2>
        <div className="panel__tools">
          <label className="sr-only" htmlFor="o-search">Search orders</label>
          <input id="o-search" type="search" placeholder="Order, customer or city" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        </div>
      </div>
      <div className="seg seg--scroll" role="group" aria-label="Filter by status">
        {['All', ...STATUSES].map((s) => (
          <button key={s} className={status === s ? 'is-on' : ''} aria-pressed={status === s} onClick={() => { setStatus(s); setPage(1); }}>
            {s} <span className="seg__n">{s === 'All' ? orders.length : orders.filter((o) => o.status === s).length}</span>
          </button>
        ))}
      </div>
      {!loaded ? <LineSkeletons rows={6} /> : list.length === 0 ? <p className="empty">No orders match. Clear the search or pick another status.</p> : (
        <>
          <OrdersTable orders={view.items} onStatus={changeStatus} saving={saving} />
          <div className="table-foot">
            <span className="muted">Showing {view.from}–{view.to} of {list.length}</span>
            <Pagination page={view.page} total={view.total} onChange={setPage} label="Order pages" />
          </div>
        </>
      )}
    </section>
  );
}

const BLANK = { name: '', category: 'Green Tea', price: '', compareAt: '', weight: '', origin: '', stock: '', image: '', caffeine: 'Medium', notes: '', description: '', featured: false };

// Client-side checks that mirror the server rules, shown under each field.
function validateProduct(f) {
  const e = {};
  if (f.name.trim().length < 3) e.name = 'Name must be at least 3 characters.';
  else if (f.name.trim().length > 60) e.name = 'Keep the name under 60 characters.';
  const price = Number(f.price);
  if (f.price === '' || !Number.isFinite(price) || price <= 0) e.price = 'Enter a price above 0.';
  if (f.compareAt !== '' && Number(f.compareAt) <= price) e.compareAt = 'The old price must be higher than the price.';
  if (f.stock === '' || !Number.isInteger(Number(f.stock)) || Number(f.stock) < 0) e.stock = 'Enter a whole number, 0 or more.';
  if (f.image && !/^(\/images\/[\w.-]+|https?:\/\/\S+)$/.test(f.image.trim())) e.image = 'Use /images/name.webp or a full https:// link.';
  if (f.description.trim().length < 20) e.description = 'Write at least 20 characters so customers know what it is.';
  return e;
}

function ProductForm({ initial, token, onClose, onSaved }) {
  const [f, setF] = useState(initial ? { ...initial, notes: initial.notes.join(', '), compareAt: initial.compareAt ?? '', caffeine: initial.caffeine ?? '' } : BLANK);
  const [error, setError] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => {
    setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
    if (errors[k]) setErrors({ ...errors, [k]: undefined });
  };
  const err = (k) => (errors[k] ? <small id={`pf-${k}-err`}>{errors[k]}</small> : null);
  const cls = (k) => `field ${errors[k] ? 'field--error' : ''}`;
  const aria = (k) => ({ 'aria-invalid': Boolean(errors[k]), 'aria-describedby': errors[k] ? `pf-${k}-err` : undefined });

  async function save(e) {
    e.preventDefault();
    const found = validateProduct(f);
    setErrors(found);
    if (Object.keys(found).length) { setError('Fix the highlighted fields.'); return; }
    setError('');
    setBusy(true);
    const body = { ...f, price: Number(f.price), stock: Number(f.stock), compareAt: f.compareAt ? Number(f.compareAt) : null };
    try {
      const saved = await api(initial ? `/products/${initial.id}` : '/products', { method: initial ? 'PUT' : 'POST', token, body });
      onSaved(saved, !initial);
    } catch (ex) { setError(ex.message); } finally { setBusy(false); }
  }

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="pf-title" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="modal__card" onSubmit={save} noValidate>
        <div className="modal__head">
          <h2 id="pf-title">{initial ? `Edit ${initial.name}` : 'Add a product'}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><CloseIcon /></button>
        </div>
        <div className="pform">
          <div className="pform__preview">
            <ProductArt key={f.image} product={{ ...f, name: f.name || 'New product' }} eager />
            <label className={cls('image')}><span>Photo URL</span><input value={f.image ?? ''} onChange={set('image')} placeholder="/images/p01.webp or https://…" {...aria('image')} />{err('image')}</label>
            <p>Leave empty to show a placeholder tile until a photo is ready.</p>
          </div>
          <div className="pform__fields">
            <label className={cls('name')}><span>Name</span><input value={f.name} onChange={set('name')} {...aria('name')} />{err('name')}</label>
            <div className="form__row">
              <label className="field"><span>Category</span><select value={f.category} onChange={set('category')}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
              <label className="field"><span>Caffeine</span><select value={f.caffeine} onChange={set('caffeine')}><option value="">Not applicable</option>{['None', 'Low', 'Medium', 'High'].map((c) => <option key={c}>{c}</option>)}</select></label>
            </div>
            <div className="form__row form__row--3">
              <label className={cls('price')}><span>Price (Rs.)</span><input type="number" min="1" value={f.price} onChange={set('price')} {...aria('price')} />{err('price')}</label>
              <label className={cls('compareAt')}><span>Was (Rs.)</span><input type="number" min="0" value={f.compareAt} onChange={set('compareAt')} placeholder="Optional" {...aria('compareAt')} />{err('compareAt')}</label>
              <label className={cls('stock')}><span>Stock</span><input type="number" min="0" step="1" value={f.stock} onChange={set('stock')} {...aria('stock')} />{err('stock')}</label>
            </div>
            <div className="form__row">
              <label className="field"><span>Size</span><input value={f.weight} onChange={set('weight')} placeholder="200 g" /></label>
              <label className="field"><span>Origin</span><input value={f.origin} onChange={set('origin')} placeholder="Swat, KPK" /></label>
            </div>
            <label className="field"><span>Tasting notes (comma separated)</span><input value={f.notes} onChange={set('notes')} placeholder="Floral, Sweet" /></label>
            <label className={cls('description')}><span>Description</span><textarea rows="3" value={f.description} onChange={set('description')} {...aria('description')} />{err('description')}</label>
            <label className="check"><input type="checkbox" checked={f.featured} onChange={set('featured')} /> Feature on the home page</label>
            {error && <p className="notice notice--error" role="alert">{error}</p>}
          </div>
        </div>
        <div className="modal__foot">
          <button type="button" className="btn btn--ghost" onClick={onClose}>Cancel</button>
          <button className="btn" disabled={busy}>{busy ? <><Spinner label="Saving" /> Saving…</> : initial ? 'Save changes' : 'Add product'}</button>
        </div>
      </form>
    </div>
  );
}

function Products({ token }) {
  const { products, reload } = useProducts();
  const toast = useToast();
  const [editing, setEditing] = useState(null); // null | 'new' | product
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [page, setPage] = useState(1);
  const list = products
    .filter((p) => !cat || p.category === cat)
    .filter((p) => `${p.id} ${p.name} ${p.category}`.toLowerCase().includes(q.toLowerCase()));
  const view = paginate([...list].reverse(), page, 8);

  async function remove(p) {
    if (!window.confirm(`Delete "${p.name}"? Customers will no longer see it.`)) return;
    try {
      await api(`/products/${p.id}`, { method: 'DELETE', token });
      toast({ title: 'Product deleted', text: p.name });
      reload();
    } catch (e) { toast({ title: 'Could not delete product', text: e.message, tone: 'warn' }); }
  }

  return (
    <section className="panel">
      <div className="panel__head">
        <h2>Products ({products.length})</h2>
        <div className="panel__tools">
          <label className="sr-only" htmlFor="p-search">Search products</label>
          <input id="p-search" type="search" placeholder="Search products" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
          <label className="sr-only" htmlFor="p-cat">Category</label>
          <select id="p-cat" value={cat} onChange={(e) => { setCat(e.target.value); setPage(1); }}><option value="">All categories</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          <button className="btn" onClick={() => setEditing('new')}><PlusIcon /> Add product</button>
        </div>
      </div>
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>Product</th><th>Category</th><th className="num">Price</th><th className="num">Stock</th><th className="num">Sold</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {view.items.map((p) => (
              <tr key={p.id}>
                <td><div className="prod-cell"><span className="prod-cell__art"><ProductArt product={p} /></span><span><strong>{p.name}</strong><br /><span className="muted">{p.id} · {p.weight}</span></span></div></td>
                <td>{p.category}</td>
                <td className="num">{rs(p.price)}</td>
                <td className={`num ${p.stock <= 10 ? 'text-danger' : ''}`}>{p.stock}</td>
                <td className="num">{p.sold}</td>
                <td className="actions">
                  <button className="icon-btn" onClick={() => setEditing(p)} aria-label={`Edit ${p.name}`}><EditIcon /></button>
                  <button className="icon-btn icon-btn--danger" onClick={() => remove(p)} aria-label={`Delete ${p.name}`}><TrashIcon /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="table-foot">
        <span className="muted">{list.length ? `Showing ${view.from}–${view.to} of ${list.length}` : 'No products match.'}</span>
        <Pagination page={view.page} total={view.total} onChange={setPage} label="Product pages" />
      </div>
      {editing && (
        <ProductForm
          token={token}
          initial={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(p, isNew) => { setEditing(null); reload(); toast({ title: isNew ? 'Product added' : 'Changes saved', text: p.name }); }}
        />
      )}
    </section>
  );
}

function Messages({ token, orders }) {
  const [mail, setMail] = useState([]);
  useEffect(() => { api('/admin/outbox', { token }).then(setMail).catch(() => {}); }, [token, orders]);
  return (
    <section className="panel">
      <div className="panel__head"><h2>Automated messages ({mail.length})</h2></div>
      <p className="muted">Every order and status change sends the customer a message automatically. They are logged here.</p>
      {mail.length === 0 ? <p className="empty">No messages yet. Place an order in the store to see the confirmation appear here.</p> : (
        <ul className="outbox">
          {mail.map((m, i) => (
            <li key={i}>
              <p className="email__meta"><span>To <strong>{m.to}</strong></span><span>{new Date(m.sentAt).toLocaleString('en-GB')}</span></p>
              <h3>{m.subject}</h3>
              <pre className="email__body">{m.body}</pre>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function Admin() {
  const [token, setToken] = useState(() => readStorage('kh-admin', ''));
  const save = (t) => { setToken(t); writeStorage('kh-admin', t); };
  const logout = useCallback(() => save(''), []);
  if (!token) return <Login onToken={save} />;
  return <Dashboard token={token} logout={logout} />;
}

function Dashboard({ token, logout }) {
  const [orders, reload, loaded, offline] = useOrderFeed(token, logout);
  const fresh = orders.filter((o) => o.isNew).length;
  return (
    <div className="admin">
      <aside className="admin__side">
        <Link to="/" className="logo logo--light">Kahwa House</Link>
        <nav aria-label="Admin">
          <NavLink to="/admin" end>Overview</NavLink>
          <NavLink to="/admin/products">Products</NavLink>
          <NavLink to="/admin/orders">Orders {fresh > 0 && <span className="pill">{fresh} new</span>}</NavLink>
          <NavLink to="/admin/messages">Automated messages</NavLink>
        </nav>
        <div className="admin__side-foot">
          <Link to="/">View store</Link>
          <button className="link" onClick={logout}>Sign out</button>
        </div>
      </aside>
      <div className="admin__main">
        <header className="admin__top">
          <h1>Dashboard</h1>
          <div className="admin__top-tools">
            <ThemeToggle />
            <Bell orders={orders} token={token} reload={reload} />
          </div>
        </header>
        {offline && <p className="notice notice--error" role="alert">Lost connection to the API server. New orders will appear again once it is back.</p>}
        <Routes>
          <Route index element={<Overview token={token} orders={orders} />} />
          <Route path="products" element={<Products token={token} />} />
          <Route path="orders" element={<Orders token={token} orders={orders} reload={reload} loaded={loaded} />} />
          <Route path="messages" element={<Messages token={token} orders={orders} />} />
        </Routes>
      </div>
    </div>
  );
}
