// Kahwa House API — Express server
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { db, ensureData } from './store.js';
import { askGemini, localAnswer } from './chatbot.js';
import { buildConfirmation, buildStatusUpdate } from './automation.js';

ensureData();
const app = express();
app.use(cors());
app.use(express.json({ limit: '200kb' }));

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const sessions = new Set();

function requireAdmin(req, res, next) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  if (!sessions.has(token)) return res.status(401).json({ error: 'Sign in to the admin dashboard first.' });
  next();
}

function cleanProduct(body) {
  const errors = [];
  const name = String(body.name ?? '').trim();
  const price = Number(body.price);
  const stock = Number(body.stock);
  if (name.length < 3) errors.push('Name must be at least 3 characters.');
  if (!Number.isFinite(price) || price <= 0) errors.push('Price must be a number above 0.');
  if (!Number.isInteger(stock) || stock < 0) errors.push('Stock must be a whole number, 0 or more.');
  const compareAt = body.compareAt ? Number(body.compareAt) : null;
  return {
    errors,
    data: {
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
    },
  };
}

// ---------- products ----------
app.get('/api/products', (req, res) => res.json(db.products()));

app.get('/api/products/:id', (req, res) => {
  const p = db.products().find((x) => x.id === req.params.id);
  return p ? res.json(p) : res.status(404).json({ error: 'Product not found' });
});

app.post('/api/products', requireAdmin, (req, res) => {
  const { errors, data } = cleanProduct(req.body);
  if (errors.length) return res.status(400).json({ error: errors.join(' ') });
  const list = db.products();
  const next = Math.max(0, ...list.map((p) => Number(p.id.slice(1)))) + 1;
  const product = { id: `p${String(next).padStart(2, '0')}`, ...data, rating: 0, sold: 0, createdAt: new Date().toISOString() };
  list.push(product);
  db.saveProducts(list);
  res.status(201).json(product);
});

app.put('/api/products/:id', requireAdmin, (req, res) => {
  const list = db.products();
  const i = list.findIndex((p) => p.id === req.params.id);
  if (i < 0) return res.status(404).json({ error: 'Product not found' });
  const { errors, data } = cleanProduct(req.body);
  if (errors.length) return res.status(400).json({ error: errors.join(' ') });
  list[i] = { ...list[i], ...data };
  db.saveProducts(list);
  res.json(list[i]);
});

app.delete('/api/products/:id', requireAdmin, (req, res) => {
  const list = db.products();
  if (!list.some((p) => p.id === req.params.id)) return res.status(404).json({ error: 'Product not found' });
  db.saveProducts(list.filter((p) => p.id !== req.params.id));
  res.json({ ok: true });
});

// ---------- orders + automation ----------
app.post('/api/orders', (req, res) => {
  const { customer = {}, items = [], payment } = req.body;
  const required = ['name', 'email', 'phone', 'address', 'city'];
  const missing = required.filter((k) => !String(customer[k] ?? '').trim());
  if (missing.length) return res.status(400).json({ error: `Fill in: ${missing.join(', ')}.` });
  if (!/^\S+@\S+\.\S+$/.test(customer.email)) return res.status(400).json({ error: 'Enter a valid email address.' });
  if (!items.length) return res.status(400).json({ error: 'Your cart is empty.' });

  const products = db.products();
  const lines = [];
  for (const it of items) {
    const p = products.find((x) => x.id === it.id);
    const qty = Math.max(1, Math.floor(Number(it.qty)));
    if (!p) return res.status(400).json({ error: 'A product in your cart no longer exists.' });
    if (p.stock < qty) return res.status(400).json({ error: `Only ${p.stock} left of ${p.name}.` });
    lines.push({ id: p.id, name: p.name, price: p.price, qty });
  }
  lines.forEach((l) => {
    const p = products.find((x) => x.id === l.id);
    p.stock -= l.qty;
    p.sold = (p.sold || 0) + l.qty;
  });
  db.saveProducts(products);

  const orders = db.orders();
  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const shipping = subtotal >= 3000 ? 0 : 250;
  const lastNo = Math.max(1000, ...orders.map((o) => Number(o.id.split('-')[1])));
  const order = {
    id: `KH-${lastNo + 1}`,
    createdAt: new Date().toISOString(),
    customer: Object.fromEntries(required.map((k) => [k, String(customer[k]).trim()])),
    payment: payment === 'Card' ? 'Card' : 'Cash on delivery',
    items: lines, subtotal, shipping, total: subtotal + shipping,
    status: 'Processing',
    isNew: true,
  };
  // Automated confirmation message
  order.confirmation = buildConfirmation(order);
  orders.push(order);
  db.saveOrders(orders);
  db.saveOutbox([...db.outbox(), { orderId: order.id, ...order.confirmation }]);
  console.log(`[automation] confirmation for ${order.id} sent to ${order.customer.email}`);
  res.status(201).json(order);
});

// Customer order history: look up every order placed with an email address.
app.post('/api/orders/lookup', (req, res) => {
  const email = String(req.body.email ?? '').trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ error: 'Enter the email address you used at checkout.' });
  const list = db.orders().filter((o) => o.customer.email.toLowerCase() === email).reverse()
    .map(({ id, createdAt, items, subtotal, shipping, total, status, payment, customer }) => ({ id, createdAt, items, subtotal, shipping, total, status, payment, city: customer.city }));
  res.json(list);
});

app.get('/api/orders/:id', (req, res) => {
  const o = db.orders().find((x) => x.id === req.params.id);
  return o ? res.json(o) : res.status(404).json({ error: 'Order not found' });
});

app.get('/api/admin/orders', requireAdmin, (req, res) => res.json([...db.orders()].reverse()));

app.patch('/api/admin/orders/:id', requireAdmin, (req, res) => {
  const orders = db.orders();
  const o = orders.find((x) => x.id === req.params.id);
  if (!o) return res.status(404).json({ error: 'Order not found' });
  if (req.body.status && req.body.status !== o.status) {
    o.status = req.body.status;
    db.saveOutbox([...db.outbox(), { orderId: o.id, ...buildStatusUpdate(o) }]);
  }
  if (req.body.seen) o.isNew = false;
  db.saveOrders(orders);
  res.json(o);
});

app.post('/api/admin/orders/mark-seen', requireAdmin, (req, res) => {
  const orders = db.orders().map((o) => ({ ...o, isNew: false }));
  db.saveOrders(orders);
  res.json({ ok: true });
});

app.get('/api/admin/outbox', requireAdmin, (req, res) => res.json([...db.outbox()].reverse()));

// Sales statistics with dynamic filters: ?range=7|14|30|90&category=...&status=...&payment=...
const RANGES = [7, 14, 30, 90];
const STATUSES = ['Processing', 'Shipped', 'Delivered', 'Cancelled'];
app.get('/api/admin/stats', requireAdmin, (req, res) => {
  const range = RANGES.includes(Number(req.query.range)) ? Number(req.query.range) : 14;
  const category = String(req.query.category || '');
  const status = STATUSES.includes(req.query.status) ? req.query.status : '';
  const payment = ['Card', 'Cash on delivery'].includes(req.query.payment) ? req.query.payment : '';
  const products = db.products();
  const catOf = (id) => products.find((p) => p.id === id)?.category ?? 'Removed items';
  const since = new Date(Date.now() - (range - 1) * 86400000).toISOString().slice(0, 10);

  // Orders in range that match the filters; with a category filter only that category's lines count.
  const inRange = db.orders().filter((o) => o.createdAt.slice(0, 10) >= since)
    .filter((o) => !payment || o.payment === payment)
    .map((o) => {
      const items = category ? o.items.filter((it) => catOf(it.id) === category) : o.items;
      const value = category ? items.reduce((s, it) => s + it.price * it.qty, 0) : o.total;
      return { ...o, items, value };
    })
    .filter((o) => o.items.length);
  const byStatusAll = STATUSES.map((s) => ({ status: s, orders: inRange.filter((o) => o.status === s).length }));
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
  const byPayment = ['Cash on delivery', 'Card'].map((p) => ({ payment: p, orders: orders.filter((o) => o.payment === p).length }));
  res.json({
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
    byStatus: byStatusAll,
    byPayment,
    topProducts: Object.values(sold).sort((a, b) => b.sold - a.sold).slice(0, 5),
  });
});

// ---------- admin auth ----------
app.post('/api/admin/login', (req, res) => {
  if (req.body.password !== ADMIN_PASSWORD) return res.status(401).json({ error: 'Wrong password.' });
  const token = crypto.randomUUID();
  sessions.add(token);
  res.json({ token });
});

// ---------- AI chatbot ----------
app.post('/api/chat', async (req, res) => {
  const messages = Array.isArray(req.body.messages) ? req.body.messages : [];
  if (!messages.length) return res.status(400).json({ error: 'Send at least one message.' });
  const args = { messages, products: db.products(), cart: req.body.cart };
  try {
    const ai = await askGemini(args);
    if (ai) return res.json(ai);
  } catch (err) {
    console.warn('[chat] Gemini failed, using local assistant:', err.message);
  }
  res.json({ reply: localAnswer(args), source: 'Offline assistant' });
});

app.get('/api/health', (req, res) => res.json({ ok: true, ai: process.env.GEMINI_API_KEY ? 'gemini' : 'offline' }));

// Serve the built React app in production (npm run build && npm start)
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^(?!\/api).*/, (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

const port = Number(process.env.API_PORT) || 5000;
app.listen(port, () => console.log(`Kahwa House API on http://localhost:${port} (AI: ${process.env.GEMINI_API_KEY ? 'Gemini' : 'offline assistant'})`));
