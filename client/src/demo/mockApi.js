// In-browser stand-in for the Express API, used only by the static GitHub Pages build
// (npm run build:pages). It follows the same routes and rules as server/index.js and
// keeps its data in localStorage, so orders and admin edits survive a page reload.
import seed from '../../../server/data/seed-products.json';
import { buildConfirmation, buildStatusUpdate } from '../../../server/automation.js';
import { localAnswer } from '../../../server/chatbot.js';

const KEY = 'kh-demo-db';
const ADMIN_PASSWORD = 'admin123';
const RANGES = [7, 14, 30, 90];
const STATUSES = ['Processing', 'Shipped', 'Delivered', 'Cancelled'];

// Build 30 days of past orders so the dashboard has sales history to filter.
function sampleOrders(products) {
  const customers = [
    ['Ayesha Khan', 'Islamabad'], ['Bilal Ahmed', 'Rawalpindi'], ['Hira Malik', 'Lahore'],
    ['Usman Tariq', 'Peshawar'], ['Zainab Ali', 'Karachi'], ['Hamza Sheikh', 'Abbottabad'],
    ['Mariam Qureshi', 'Islamabad'], ['Fahad Iqbal', 'Multan'], ['Sana Javed', 'Lahore'],
    ['Omar Farooq', 'Rawalpindi'], ['Iqra Nadeem', 'Faisalabad'], ['Ali Raza', 'Islamabad'],
    ['Maryam Aslam', 'Islamabad'], ['Danish Ali', 'Lahore'], ['Kiran Abbasi', 'Murree'],
    ['Noman Saeed', 'Rawalpindi'], ['Amna Tahir', 'Karachi'], ['Junaid Akhtar', 'Islamabad'],
    ['Rabia Hassan', 'Peshawar'], ['Taimoor Khan', 'Abbottabad'], ['Laiba Imran', 'Lahore'],
    ['Saad Mehmood', 'Islamabad'], ['Hafsa Rauf', 'Rawalpindi'], ['Arslan Haider', 'Multan'],
    ['Ayesha Khan', 'Islamabad'], ['Bilal Ahmed', 'Rawalpindi'],
  ];
  const picks = [
    ['p01', 2, 'p11', 1], ['p05', 3], ['p06', 1, 'p15', 1], ['p02', 2], ['p14', 1],
    ['p01', 1, 'p12', 1, 'p13', 1], ['p04', 1, 'p16', 1], ['p05', 2, 'p06', 1], ['p07', 1],
    ['p09', 2, 'p10', 1], ['p01', 3], ['p03', 2, 'p08', 1], ['p13', 2], ['p11', 1, 'p02', 1],
    ['p16', 1], ['p05', 1, 'p09', 1], ['p03', 1, 'p01', 1], ['p08', 2], ['p12', 1, 'p14', 1],
    ['p04', 2], ['p10', 1], ['p06', 2, 'p03', 1], ['p01', 2], ['p15', 1, 'p10', 2],
    ['p02', 1, 'p11', 2], ['p07', 2, 'p05', 1],
  ];
  const daysAgo = [29, 28, 26, 25, 23, 22, 20, 19, 18, 16, 15, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 3, 2, 1, 1];
  const statuses = ['Delivered', 'Delivered', 'Delivered', 'Cancelled', 'Delivered', 'Delivered', 'Delivered',
    'Delivered', 'Delivered', 'Delivered', 'Delivered', 'Delivered', 'Delivered', 'Cancelled', 'Delivered',
    'Delivered', 'Delivered', 'Shipped', 'Delivered', 'Shipped', 'Shipped', 'Delivered', 'Shipped',
    'Processing', 'Processing', 'Processing'];
  const now = Date.now();
  return customers.map(([name, city], i) => {
    const items = [];
    for (let k = 0; k < picks[i].length; k += 2) {
      const p = products.find((x) => x.id === picks[i][k]);
      items.push({ id: p.id, name: p.name, price: p.price, qty: picks[i][k + 1] });
    }
    const subtotal = items.reduce((s, it) => s + it.price * it.qty, 0);
    const shipping = subtotal >= 3000 ? 0 : 250;
    return {
      id: `KH-${(1001 + i).toString()}`,
      createdAt: new Date(now - daysAgo[i] * 86400000 - ((i * 7) % 9) * 3600000).toISOString(),
      customer: { name, email: `${name.split(' ')[0].toLowerCase()}@example.com`, phone: '0300-0000000', address: 'Street 1', city },
      payment: i % 3 === 0 ? 'Card' : 'Cash on delivery',
      items, subtotal, shipping, total: subtotal + shipping,
      status: statuses[i],
      confirmation: null,
    };
  });
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved?.products) return saved;
  } catch { /* fresh start */ }
  const stamp = Date.now() - 30 * 86400000;
  const products = seed.map((p, i) => ({ ...p, createdAt: new Date(stamp + i * 3600000).toISOString() }));
  const data = { products, orders: sampleOrders(products), outbox: [], sessions: [] };
  save(data);
  return data;
}
function save(data) {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* storage full */ }
}

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const fail = (status, message) => { throw new HttpError(status, message); };
const copy = (x) => JSON.parse(JSON.stringify(x));

function cleanProduct(body) {
  const errors = [];
  const name = String(body.name ?? '').trim();
  const price = Number(body.price);
  const stock = Number(body.stock);
  if (name.length < 3) errors.push('Name must be at least 3 characters.');
  if (!Number.isFinite(price) || price <= 0) errors.push('Price must be a number above 0.');
  if (!Number.isInteger(stock) || stock < 0) errors.push('Stock must be a whole number, 0 or more.');
  const compareAt = body.compareAt ? Number(body.compareAt) : null;
  if (errors.length) fail(400, errors.join(' '));
  return {
    name,
    category: body.category || 'Green Tea',
    price,
    compareAt: compareAt && compareAt > price ? compareAt : null,
    weight: String(body.weight ?? '').trim() || '100 g',
    origin: String(body.origin ?? '').trim() || 'Pakistan',
    color: /^#[0-9a-f]{6}$/i.test(body.color) ? body.color : '#5C8F4E',
    image: /^(\/images\/[\w.-]+|https?:\/\/\S+)$/.test(String(body.image ?? '').trim()) ? String(body.image).trim() : '',
    stock,
    description: String(body.description ?? '').trim(),
    notes: Array.isArray(body.notes) ? body.notes : String(body.notes ?? '').split(',').map((s) => s.trim()).filter(Boolean),
    caffeine: body.caffeine || null,
    featured: Boolean(body.featured),
  };
}

function stats(db, q) {
  const range = RANGES.includes(Number(q.get('range'))) ? Number(q.get('range')) : 14;
  const category = String(q.get('category') || '');
  const status = STATUSES.includes(q.get('status')) ? q.get('status') : '';
  const payment = ['Card', 'Cash on delivery'].includes(q.get('payment')) ? q.get('payment') : '';
  const { products } = db;
  const catOf = (id) => products.find((p) => p.id === id)?.category ?? 'Removed items';
  const since = new Date(Date.now() - (range - 1) * 86400000).toISOString().slice(0, 10);
  const inRange = db.orders.filter((o) => o.createdAt.slice(0, 10) >= since)
    .filter((o) => !payment || o.payment === payment)
    .map((o) => {
      const items = category ? o.items.filter((it) => catOf(it.id) === category) : o.items;
      const value = category ? items.reduce((s, it) => s + it.price * it.qty, 0) : o.total;
      return { ...o, items, value };
    })
    .filter((o) => o.items.length);
  const byStatus = STATUSES.map((s) => ({ status: s, orders: inRange.filter((o) => o.status === s).length }));
  const orders = inRange.filter((o) => (status ? o.status === status : o.status !== 'Cancelled'));
  const revenue = orders.reduce((s, o) => s + o.value, 0);
  const days = [...Array(range)].map((_, i) => {
    const key = new Date(Date.now() - (range - 1 - i) * 86400000).toISOString().slice(0, 10);
    const dayOrders = orders.filter((o) => o.createdAt.slice(0, 10) === key);
    return { date: key, revenue: dayOrders.reduce((s, o) => s + o.value, 0), orders: dayOrders.length };
  });
  const byCategory = {};
  const sold = {};
  orders.forEach((o) => o.items.forEach((it) => {
    const cat = catOf(it.id);
    byCategory[cat] = (byCategory[cat] || 0) + it.price * it.qty;
    sold[it.id] = sold[it.id] || { id: it.id, name: it.name, sold: 0, revenue: 0 };
    sold[it.id].sold += it.qty;
    sold[it.id].revenue += it.price * it.qty;
  }));
  return {
    filters: { range, category, status, payment },
    revenue,
    orders: orders.length,
    averageOrder: orders.length ? Math.round(revenue / orders.length) : 0,
    units: orders.reduce((s, o) => s + o.items.reduce((n, it) => n + it.qty, 0), 0),
    products: products.length,
    lowStock: products.filter((p) => p.stock <= 10 && (!category || p.category === category)).map((p) => ({ id: p.id, name: p.name, stock: p.stock })),
    pending: orders.filter((o) => o.status === 'Processing').length,
    days,
    byCategory: Object.entries(byCategory).map(([c, value]) => ({ category: c, value })).sort((a, b) => b.value - a.value),
    byStatus,
    byPayment: ['Cash on delivery', 'Card'].map((p) => ({ payment: p, orders: orders.filter((o) => o.payment === p).length })),
    topProducts: Object.values(sold).sort((a, b) => b.sold - a.sold).slice(0, 5),
  };
}

function handle(db, method, path, q, body, token) {
  const admin = () => { if (!db.sessions.includes(token)) fail(401, 'Sign in to the admin dashboard first.'); };
  let m;

  if (method === 'GET' && path === '/products') return db.products;
  if ((m = path.match(/^\/products\/([\w-]+)$/))) {
    const i = db.products.findIndex((p) => p.id === m[1]);
    if (method === 'GET') return i < 0 ? fail(404, 'Product not found') : db.products[i];
    admin();
    if (i < 0) fail(404, 'Product not found');
    if (method === 'PUT') { db.products[i] = { ...db.products[i], ...cleanProduct(body) }; return db.products[i]; }
    if (method === 'DELETE') { db.products.splice(i, 1); return { ok: true }; }
  }
  if (method === 'POST' && path === '/products') {
    admin();
    const data = cleanProduct(body);
    const next = Math.max(0, ...db.products.map((p) => Number(p.id.slice(1)))) + 1;
    const product = { id: `p${String(next).padStart(2, '0')}`, ...data, rating: 0, sold: 0, createdAt: new Date().toISOString() };
    db.products.push(product);
    return product;
  }

  if (method === 'POST' && path === '/orders') {
    const { customer = {}, items = [], payment } = body;
    const required = ['name', 'email', 'phone', 'address', 'city'];
    const missing = required.filter((k) => !String(customer[k] ?? '').trim());
    if (missing.length) fail(400, `Fill in: ${missing.join(', ')}.`);
    if (!/^\S+@\S+\.\S+$/.test(customer.email)) fail(400, 'Enter a valid email address.');
    if (!items.length) fail(400, 'Your cart is empty.');
    const lines = items.map((it) => {
      const p = db.products.find((x) => x.id === it.id);
      const qty = Math.max(1, Math.floor(Number(it.qty)));
      if (!p) fail(400, 'A product in your cart no longer exists.');
      if (p.stock < qty) fail(400, `Only ${p.stock} left of ${p.name}.`);
      return { id: p.id, name: p.name, price: p.price, qty };
    });
    lines.forEach((l) => {
      const p = db.products.find((x) => x.id === l.id);
      p.stock -= l.qty;
      p.sold = (p.sold || 0) + l.qty;
    });
    const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
    const shipping = subtotal >= 3000 ? 0 : 250;
    const lastNo = Math.max(1000, ...db.orders.map((o) => Number(o.id.split('-')[1])));
    const order = {
      id: `KH-${lastNo + 1}`,
      createdAt: new Date().toISOString(),
      customer: Object.fromEntries(required.map((k) => [k, String(customer[k]).trim()])),
      payment: payment === 'Card' ? 'Card' : 'Cash on delivery',
      items: lines, subtotal, shipping, total: subtotal + shipping,
      status: 'Processing',
      isNew: true,
    };
    order.confirmation = buildConfirmation(order);
    db.orders.push(order);
    db.outbox.push({ orderId: order.id, ...order.confirmation });
    return order;
  }
  if (method === 'POST' && path === '/orders/lookup') {
    const email = String(body.email ?? '').trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) fail(400, 'Enter the email address you used at checkout.');
    return db.orders.filter((o) => o.customer.email.toLowerCase() === email).reverse()
      .map(({ id, createdAt, items, subtotal, shipping, total, status, payment, customer }) => ({ id, createdAt, items, subtotal, shipping, total, status, payment, city: customer.city }));
  }
  if (method === 'GET' && (m = path.match(/^\/orders\/([\w-]+)$/))) {
    return db.orders.find((o) => o.id === m[1]) ?? fail(404, 'Order not found');
  }

  if (method === 'POST' && path === '/admin/login') {
    if (body.password !== ADMIN_PASSWORD) fail(401, 'Wrong password.');
    const t = crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2);
    db.sessions = [...db.sessions.slice(-9), t];
    return { token: t };
  }
  if (path.startsWith('/admin/')) admin();
  if (method === 'GET' && path === '/admin/orders') return [...db.orders].reverse();
  if (method === 'POST' && path === '/admin/orders/mark-seen') { db.orders.forEach((o) => { o.isNew = false; }); return { ok: true }; }
  if (method === 'PATCH' && (m = path.match(/^\/admin\/orders\/([\w-]+)$/))) {
    const o = db.orders.find((x) => x.id === m[1]) ?? fail(404, 'Order not found');
    if (body.status && body.status !== o.status) {
      o.status = body.status;
      db.outbox.push({ orderId: o.id, ...buildStatusUpdate(o) });
    }
    if (body.seen) o.isNew = false;
    return o;
  }
  if (method === 'GET' && path === '/admin/outbox') return [...db.outbox].reverse();
  if (method === 'GET' && path === '/admin/stats') return stats(db, q);

  if (method === 'POST' && path === '/chat') {
    const messages = Array.isArray(body.messages) ? body.messages : [];
    if (!messages.length) fail(400, 'Send at least one message.');
    return { reply: localAnswer({ messages, products: db.products, cart: body.cart }), source: 'Offline assistant (online demo)' };
  }
  if (method === 'GET' && path === '/health') return { ok: true, ai: 'offline' };
  return fail(404, 'Not found');
}

export async function mockApi(fullPath, { method = 'GET', body, token } = {}) {
  const [path, query = ''] = fullPath.split('?');
  const db = load();
  // A short pause so loading states behave like a real network request.
  await new Promise((r) => setTimeout(r, method === 'GET' ? 150 : 350));
  try {
    const result = handle(db, method.toUpperCase(), path, new URLSearchParams(query), body ? copy(body) : {}, token);
    if (method.toUpperCase() !== 'GET' || path === '/admin/stats') save(db);
    return copy(result);
  } catch (err) {
    if (err instanceof HttpError) throw new Error(err.message);
    throw err;
  }
}
