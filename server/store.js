// Tiny JSON-file data store for products and orders.
// Files live in server/data and are created from the seed on first run.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'data');
const files = {
  products: path.join(dir, 'products.json'),
  orders: path.join(dir, 'orders.json'),
  outbox: path.join(dir, 'outbox.json'),
};

function read(name) {
  return JSON.parse(fs.readFileSync(files[name], 'utf8'));
}
function write(name, data) {
  fs.writeFileSync(files[name], JSON.stringify(data, null, 2));
}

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

// Called once at boot.
export function ensureData() {
  fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(files.products)) {
    const seed = JSON.parse(fs.readFileSync(path.join(dir, 'seed-products.json'), 'utf8'));
    const stamp = Date.now() - 30 * 86400000;
    write('products', seed.map((p, i) => ({ ...p, createdAt: new Date(stamp + i * 3600000).toISOString() })));
  }
  if (!fs.existsSync(files.orders)) write('orders', sampleOrders(read('products')));
  if (!fs.existsSync(files.outbox)) write('outbox', []);
}

export const db = {
  products: () => read('products'),
  saveProducts: (list) => write('products', list),
  orders: () => read('orders'),
  saveOrders: (list) => write('orders', list),
  outbox: () => read('outbox'),
  saveOutbox: (list) => write('outbox', list),
};
