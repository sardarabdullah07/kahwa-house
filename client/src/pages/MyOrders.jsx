import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, rs, readStorage, writeStorage } from '../api.js';
import { useSaved } from '../context/SavedContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useProducts } from '../context/ProductsContext.jsx';
import { ErrorState, LineSkeletons, Spinner } from '../components/Feedback.jsx';
import Pagination, { paginate } from '../components/Pagination.jsx';

const STEPS = ['Processing', 'Shipped', 'Delivered'];
const PAGE = 4;

function Tracker({ status }) {
  if (status === 'Cancelled') return <p className="status status--cancelled">Cancelled</p>;
  const at = STEPS.indexOf(status);
  return (
    <ol className="tracker" aria-label={`Order status: ${status}`}>
      {STEPS.map((s, i) => <li key={s} className={i <= at ? 'is-done' : ''} aria-current={i === at ? 'step' : undefined}>{s}</li>)}
    </ol>
  );
}

// Order history: orders placed on this device, or every order for an email address.
export default function MyOrders() {
  const { myOrders } = useSaved();
  const { add } = useCart();
  const { products } = useProducts();
  const [email, setEmail] = useState(() => readStorage('kh-order-email', ''));
  const [emailError, setEmailError] = useState('');
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState('All');
  const [page, setPage] = useState(1);

  const loadDevice = useCallback(async () => {
    setError(''); setOrders(null);
    try {
      const list = await Promise.all(myOrders.map((id) => api(`/orders/${id}`).catch(() => null)));
      setOrders(list.filter(Boolean).map((o) => ({ ...o, city: o.customer.city })));
    } catch (e) { setError(e.message); setOrders([]); }
  }, [myOrders]);

  useEffect(() => { if (email) lookup(); else loadDevice(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function lookup(e) {
    e?.preventDefault();
    const value = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(value)) { setEmailError('Enter the email you used at checkout, like name@example.com.'); return; }
    setEmailError(''); setError(''); setBusy(true);
    try {
      setOrders(await api('/orders/lookup', { method: 'POST', body: { email: value } }));
      writeStorage('kh-order-email', value);
      setPage(1);
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }

  function reorder(o) {
    o.items.forEach((it) => { const p = products.find((x) => x.id === it.id); if (p && p.stock) add(p, Math.min(it.qty, p.stock)); });
  }

  const shown = (orders || []).filter((o) => filter === 'All' || o.status === filter);
  const view = paginate(shown, page, PAGE);
  const spent = (orders || []).filter((o) => o.status !== 'Cancelled').reduce((s, o) => s + o.total, 0);

  return (
    <div className="wrap section">
      <div className="page-head">
        <div>
          <h1>Order history</h1>
          <p className="muted">Track your orders and buy again in one tap.</p>
        </div>
      </div>
      <form className="lookup" onSubmit={lookup} noValidate>
        <label className={`field ${emailError ? 'field--error' : ''}`}>
          <span>Find orders by email</span>
          <input type="email" value={email} placeholder="name@example.com" aria-invalid={Boolean(emailError)} aria-describedby={emailError ? 'lk-err' : undefined}
            onChange={(e) => { setEmail(e.target.value); if (emailError) setEmailError(''); }} />
          {emailError && <small id="lk-err">{emailError}</small>}
        </label>
        <button className="btn" disabled={busy}>{busy ? <><Spinner label="Searching" /> Searching…</> : 'Show my orders'}</button>
        {email && <button type="button" className="link" onClick={() => { setEmail(''); writeStorage('kh-order-email', ''); loadDevice(); }}>Show orders from this device</button>}
      </form>

      {error && <ErrorState title="Could not load your orders" message={error} onRetry={() => (email ? lookup() : loadDevice())} />}
      {!error && orders === null && <LineSkeletons rows={5} />}
      {!error && orders && orders.length === 0 && (
        <div className="empty">
          <h2>No orders yet</h2>
          <p>{email ? `There are no orders for ${email}. Check the spelling, or place your first order.` : 'Orders you place on this device appear here.'}</p>
          <Link to="/shop" className="btn">Start shopping</Link>
        </div>
      )}
      {!error && orders && orders.length > 0 && (
        <>
          <div className="orders-bar">
            <p><strong>{orders.length}</strong> {orders.length === 1 ? 'order' : 'orders'} · <strong>{rs(spent)}</strong> spent</p>
            <div className="seg" role="group" aria-label="Filter by status">
              {['All', ...STEPS, 'Cancelled'].map((s) => (
                <button key={s} className={filter === s ? 'is-on' : ''} aria-pressed={filter === s} onClick={() => { setFilter(s); setPage(1); }}>{s}</button>
              ))}
            </div>
          </div>
          {shown.length === 0 ? <p className="muted">No {filter.toLowerCase()} orders.</p> : (
            <ul className="history">
              {view.items.map((o) => (
                <li key={o.id} className="history__item">
                  <div className="history__top">
                    <div>
                      <h2><Link to={`/order/${o.id}`}>{o.id}</Link></h2>
                      <p className="muted">{new Date(o.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })} · {o.payment} · {o.city}</p>
                    </div>
                    <strong className="history__total">{rs(o.total)}</strong>
                  </div>
                  <Tracker status={o.status} />
                  <ul className="history__lines">{o.items.map((it) => <li key={it.id}><span>{it.name} × {it.qty}</span><span>{rs(it.price * it.qty)}</span></li>)}</ul>
                  <div className="history__tools">
                    <Link to={`/order/${o.id}`} className="btn btn--ghost">View confirmation</Link>
                    <button className="btn" onClick={() => reorder(o)}>Buy again</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <Pagination page={view.page} total={view.total} onChange={setPage} label="Order pages" />
        </>
      )}
    </div>
  );
}
