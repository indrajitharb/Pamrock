// Malhar by Pamrock Coffee & Spices — storefront + order API + admin API.
// Zero dependencies: Node 22.13+ (uses the built-in node:sqlite module).
//
//   node server.js            → http://localhost:4600
//
// Configure with environment variables or a .env file next to this script (see .env.example).

'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

// ---------------------------------------------------------------- env ----
(function loadEnv() {
  const file = path.join(__dirname, '.env');
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
})();

const PORT = Number(process.env.PORT || 4600);
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const RZP_KEY = process.env.RAZORPAY_KEY_ID || '';
const RZP_SECRET = process.env.RAZORPAY_KEY_SECRET || '';
const RZP_WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET || '';
const RAZORPAY_ENABLED = Boolean(RZP_KEY && RZP_SECRET);
const DEMO_PAYMENTS = !RAZORPAY_ENABLED && process.env.DISABLE_DEMO_PAYMENTS !== '1';
const SECURE_COOKIES = process.env.SECURE_COOKIES === '1';
const COD_LIMIT = Number(process.env.COD_LIMIT || 10000);

fs.mkdirSync(DATA_DIR, { recursive: true });

// ----------------------------------------------------------- business ----
const ALL_COUNTRIES = [
  ['IN', 'India', 'IN'], ['AE', 'United Arab Emirates', 'GCC'], ['SA', 'Saudi Arabia', 'GCC'],
  ['QA', 'Qatar', 'GCC'], ['OM', 'Oman', 'GCC'], ['KW', 'Kuwait', 'GCC'], ['BH', 'Bahrain', 'GCC'],
  ['SG', 'Singapore', 'ASIA'], ['MY', 'Malaysia', 'ASIA'], ['LK', 'Sri Lanka', 'ASIA'],
  ['JP', 'Japan', 'ASIA'], ['GB', 'United Kingdom', 'ROW'], ['US', 'United States', 'ROW'],
  ['CA', 'Canada', 'ROW'], ['AU', 'Australia', 'ROW'], ['NZ', 'New Zealand', 'ROW'],
  ['DE', 'Germany', 'ROW'], ['FR', 'France', 'ROW'], ['NL', 'Netherlands', 'ROW'],
  ['IE', 'Ireland', 'ROW'], ['IT', 'Italy', 'ROW'], ['ES', 'Spain', 'ROW']
].map(([code, name, zone]) => ({ code, name, zone }));
// India only for now. Set SHIP_INTERNATIONAL=1 (in .env) to sell to the other countries above again.
const SHIP_INTERNATIONAL = process.env.SHIP_INTERNATIONAL === '1';
const COUNTRIES = SHIP_INTERNATIONAL ? ALL_COUNTRIES : ALL_COUNTRIES.filter((c) => c.code === 'IN');
const COUNTRY = Object.fromEntries(COUNTRIES.map((c) => [c.code, c]));
const COUNTRY_NAME = Object.fromEntries(ALL_COUNTRIES.map((c) => [c.code, c.name]));

// Shipping in INR. Domestic: flat ₹79, free over ₹999. International: first 500g + each extra 500g.
const SHIP = {
  IN: { flat: 79, freeOver: 999 },
  GCC: { base: 1100, perHalfKg: 450, freeOver: 15000 },
  ASIA: { base: 1300, perHalfKg: 550, freeOver: 15000 },
  ROW: { base: 1900, perHalfKg: 800, freeOver: 20000 }
};
function shippingFor(country, subtotal, grams) {
  const c = COUNTRY[country];
  if (!c) return null;
  if (c.zone === 'IN') return subtotal >= SHIP.IN.freeOver ? 0 : SHIP.IN.flat;
  const z = SHIP[c.zone];
  if (subtotal >= z.freeOver) return 0;
  const extraHalfKgs = Math.max(0, Math.ceil((grams + 150 /* packaging */ - 500) / 500));
  return z.base + extraHalfKgs * z.perHalfKg;
}

// Display-only conversion rates (INR → currency). Orders are always charged in INR.
const ALL_CURRENCIES = {
  INR: { symbol: '₹', rate: 1 }, USD: { symbol: '$', rate: 0.0113 }, EUR: { symbol: '€', rate: 0.0098 },
  GBP: { symbol: '£', rate: 0.0086 }, AED: { symbol: 'AED ', rate: 0.0415 }, SGD: { symbol: 'S$', rate: 0.0147 }
};
const CURRENCIES = SHIP_INTERNATIONAL ? ALL_CURRENCIES : { INR: ALL_CURRENCIES.INR };

const STATUSES = [
  'pending_payment', 'payment_failed', 'confirmed', 'processing', 'packed',
  'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'refunded'
];
const STATUS_LABEL = {
  pending_payment: 'Awaiting payment', payment_failed: 'Payment failed', confirmed: 'Order confirmed',
  processing: 'Being prepared', packed: 'Packed', shipped: 'Shipped', out_for_delivery: 'Out for delivery',
  delivered: 'Delivered', cancelled: 'Cancelled', refunded: 'Refunded'
};
const RELEASES_STOCK = new Set(['cancelled', 'refunded', 'payment_failed']);
const COUNTS_AS_SALE = "status NOT IN ('pending_payment','payment_failed','cancelled','refunded')";

// ----------------------------------------------------------------- db ----
const db = new DatabaseSync(path.join(DATA_DIR, 'pamrock.db'));
db.exec(`
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT UNIQUE NOT NULL, name TEXT NOT NULL, variant TEXT,
  category TEXT NOT NULL, badge TEXT, heat INTEGER DEFAULT 0, short TEXT, description TEXT, origin TEXT,
  notes TEXT DEFAULT '[]', uses TEXT, theme TEXT NOT NULL, variants TEXT NOT NULL,
  active INTEGER DEFAULT 1, sort INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY, access_key TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
  status TEXT NOT NULL, payment_status TEXT NOT NULL, payment_method TEXT NOT NULL,
  subtotal INTEGER NOT NULL, discount INTEGER NOT NULL DEFAULT 0, shipping INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL, coupon TEXT, display_currency TEXT DEFAULT 'INR',
  customer_name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL, country TEXT NOT NULL,
  address_line1 TEXT NOT NULL, address_line2 TEXT, city TEXT NOT NULL, state TEXT, postal_code TEXT NOT NULL,
  notes TEXT, courier TEXT, tracking_number TEXT, tracking_url TEXT,
  rzp_order_id TEXT, rzp_payment_id TEXT, items TEXT NOT NULL, stock_applied INTEGER DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_orders_email ON orders(email);
CREATE TABLE IF NOT EXISTS order_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT, order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status TEXT NOT NULL, note TEXT, actor TEXT DEFAULT 'system', public INTEGER DEFAULT 1, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS coupons (
  code TEXT PRIMARY KEY, type TEXT NOT NULL CHECK (type IN ('percent','flat')), value INTEGER NOT NULL,
  min_subtotal INTEGER DEFAULT 0, max_uses INTEGER, uses INTEGER DEFAULT 0, active INTEGER DEFAULT 1,
  description TEXT, created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS enquiries (
  id INTEGER PRIMARY KEY AUTOINCREMENT, created_at TEXT NOT NULL, name TEXT NOT NULL, company TEXT,
  email TEXT NOT NULL, phone TEXT, country TEXT, products TEXT, quantity TEXT, message TEXT,
  status TEXT DEFAULT 'new', admin_note TEXT
);
CREATE TABLE IF NOT EXISTS subscribers (email TEXT PRIMARY KEY, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS admins (
  id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT UNIQUE NOT NULL, name TEXT, pass_hash TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY, admin_id INTEGER NOT NULL REFERENCES admins(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL
);
`);

// Migrations for databases created by earlier versions
if (!db.prepare('PRAGMA table_info(enquiries)').all().some((c) => c.name === 'kind')) {
  db.exec("ALTER TABLE enquiries ADD COLUMN kind TEXT DEFAULT 'export'");
}

const nowIso = () => new Date().toISOString();

function seed() {
  if (db.prepare('SELECT COUNT(*) AS n FROM products').get().n === 0) {
    const catalog = require('./catalog');
    const ins = db.prepare(`INSERT INTO products (slug,name,variant,category,badge,heat,short,description,origin,notes,uses,theme,variants,sort)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
    catalog.forEach((p, i) => ins.run(p.slug, p.name, p.variant, p.category, p.badge, p.heat, p.short, p.description,
      p.origin, JSON.stringify(p.notes), p.uses, JSON.stringify(p.theme), JSON.stringify(p.variants), i));
    console.log(`Seeded ${catalog.length} products.`);
  }
  if (db.prepare('SELECT COUNT(*) AS n FROM coupons').get().n === 0) {
    const ins = db.prepare('INSERT INTO coupons (code,type,value,min_subtotal,description) VALUES (?,?,?,?,?)');
    ins.run('PAMROCK10', 'percent', 10, 0, '10% off your first harvest');
    ins.run('WAYANAD200', 'flat', 200, 1500, '₹200 off orders over ₹1,500');
  }
  if (db.prepare('SELECT COUNT(*) AS n FROM admins').get().n === 0) {
    const email = (process.env.ADMIN_EMAIL || 'admin@pamrock.in').toLowerCase();
    const generated = !process.env.ADMIN_PASSWORD;
    const password = process.env.ADMIN_PASSWORD || crypto.randomBytes(9).toString('base64url');
    db.prepare('INSERT INTO admins (email,name,pass_hash) VALUES (?,?,?)').run(email, 'Pamrock Admin', hashPassword(password));
    if (generated) {
      const credFile = path.join(DATA_DIR, 'admin-credentials.txt');
      fs.writeFileSync(credFile, `Pamrock admin login (generated on first run — change it, then delete this file)\nemail: ${email}\npassword: ${password}\n`, { mode: 0o600 });
      console.log(`Created admin ${email}. Password written to ${credFile}`);
    } else {
      console.log(`Created admin ${email} from ADMIN_PASSWORD.`);
    }
  }
}

function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(pw, salt, 64);
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}
function verifyPassword(pw, stored) {
  const [, saltHex, hashHex] = String(stored).split('$');
  if (!saltHex || !hashHex) return false;
  const hash = crypto.scryptSync(pw, Buffer.from(saltHex, 'hex'), 64);
  return crypto.timingSafeEqual(hash, Buffer.from(hashHex, 'hex'));
}

function tx(fn) {
  db.exec('BEGIN IMMEDIATE');
  try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; }
}

// --------------------------------------------------------- model helpers --
function rowToProduct(r, { admin = false } = {}) {
  const variants = JSON.parse(r.variants).map((v) => {
    const out = { label: v.label, grams: v.grams, price: v.price, mrp: v.mrp || null, inStock: v.stock > 0 };
    if (admin) out.stock = v.stock; else out.lowStock = v.stock > 0 && v.stock <= 5;
    return out;
  });
  return {
    id: r.id, slug: r.slug, name: r.name, variant: r.variant, category: r.category, badge: r.badge,
    heat: r.heat, short: r.short, description: r.description, origin: r.origin,
    notes: JSON.parse(r.notes || '[]'), uses: r.uses, theme: JSON.parse(r.theme), variants,
    active: Boolean(r.active), sort: r.sort,
    fromPrice: Math.min(...variants.map((v) => v.price))
  };
}

function publicOrder(o, events) {
  return {
    id: o.id, createdAt: o.created_at, status: o.status, statusLabel: STATUS_LABEL[o.status] || o.status,
    paymentStatus: o.payment_status, paymentMethod: o.payment_method,
    subtotal: o.subtotal, discount: o.discount, shipping: o.shipping, total: o.total, coupon: o.coupon,
    customerName: o.customer_name, city: o.city, country: o.country,
    courier: o.courier, trackingNumber: o.tracking_number, trackingUrl: o.tracking_url,
    items: JSON.parse(o.items),
    events: (events || []).filter((e) => e.public).map((e) => ({
      status: e.status, label: STATUS_LABEL[e.status] || e.status, note: e.note, at: e.created_at
    }))
  };
}

function adminOrder(o) {
  const events = db.prepare('SELECT * FROM order_events WHERE order_id = ? ORDER BY id').all(o.id);
  return {
    ...publicOrder(o, []),
    accessKey: o.access_key, updatedAt: o.updated_at, email: o.email, phone: o.phone,
    address: { line1: o.address_line1, line2: o.address_line2, city: o.city, state: o.state, postalCode: o.postal_code, country: o.country, countryName: COUNTRY_NAME[o.country] || o.country },
    notes: o.notes, rzpOrderId: o.rzp_order_id, rzpPaymentId: o.rzp_payment_id, displayCurrency: o.display_currency,
    stockApplied: Boolean(o.stock_applied),
    events: events.map((e) => ({ id: e.id, status: e.status, label: STATUS_LABEL[e.status] || e.status, note: e.note, actor: e.actor, public: Boolean(e.public), at: e.created_at }))
  };
}

function addEvent(orderId, status, note, actor = 'system', isPublic = true) {
  db.prepare('INSERT INTO order_events (order_id,status,note,actor,public,created_at) VALUES (?,?,?,?,?,?)')
    .run(orderId, status, note || null, actor, isPublic ? 1 : 0, nowIso());
}

function adjustStock(items, direction) {
  // direction -1 = take from stock, +1 = return to stock
  for (const it of items) {
    const row = db.prepare('SELECT id, variants FROM products WHERE slug = ?').get(it.slug);
    if (!row) continue;
    const variants = JSON.parse(row.variants);
    const v = variants.find((x) => x.label === it.variant);
    if (!v) continue;
    v.stock = Math.max(0, (v.stock || 0) + direction * it.qty);
    db.prepare('UPDATE products SET variants = ? WHERE id = ?').run(JSON.stringify(variants), row.id);
  }
}

function confirmOrder(order, { paymentId = null, actor = 'system', note } = {}) {
  return tx(() => {
    const o = db.prepare('SELECT * FROM orders WHERE id = ?').get(order.id);
    if (o.payment_status === 'paid') return o;
    const items = JSON.parse(o.items);
    if (!o.stock_applied) adjustStock(items, -1);
    if (o.coupon) db.prepare('UPDATE coupons SET uses = uses + 1 WHERE code = ?').run(o.coupon);
    db.prepare(`UPDATE orders SET status = 'confirmed', payment_status = 'paid', rzp_payment_id = COALESCE(?, rzp_payment_id),
      stock_applied = 1, updated_at = ? WHERE id = ?`).run(paymentId, nowIso(), o.id);
    addEvent(o.id, 'confirmed', note || 'Payment received — thank you! We’re getting your spices ready.', actor);
    return db.prepare('SELECT * FROM orders WHERE id = ?').get(o.id);
  });
}

function newOrderId() {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  for (;;) {
    let s = '';
    for (const b of crypto.randomBytes(4)) s += alphabet[b % alphabet.length];
    const id = `MLH-${ymd}-${s}`;
    if (!db.prepare('SELECT 1 FROM orders WHERE id = ?').get(id)) return id;
  }
}

function applyCoupon(code, subtotal) {
  if (!code) return { discount: 0, coupon: null };
  const c = db.prepare('SELECT * FROM coupons WHERE code = ? AND active = 1').get(String(code).trim().toUpperCase());
  if (!c) return { error: 'That code isn’t valid.' };
  if (c.max_uses && c.uses >= c.max_uses) return { error: 'That code has been fully redeemed.' };
  if (subtotal < c.min_subtotal) return { error: `Add ₹${(c.min_subtotal - subtotal).toLocaleString('en-IN')} more to use ${c.code}.` };
  const discount = c.type === 'percent' ? Math.round((subtotal * c.value) / 100) : Math.min(c.value, subtotal);
  return { discount, coupon: c.code, description: c.description };
}

// Prices a cart purely from the database — client-sent prices are never trusted.
function priceCart(rawItems, country, couponCode) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) return { error: 'Your cart is empty.' };
  if (rawItems.length > 30) return { error: 'Too many items in one order.' };
  const items = [];
  const warnings = [];
  for (const raw of rawItems) {
    const qty = Math.floor(Number(raw.qty));
    if (!(qty >= 1 && qty <= 50)) return { error: 'Invalid quantity.' };
    const row = db.prepare('SELECT * FROM products WHERE slug = ? AND active = 1').get(String(raw.slug));
    if (!row) { warnings.push(`${raw.slug} is no longer available.`); continue; }
    const p = rowToProduct(row, { admin: true });
    const v = p.variants.find((x) => x.label === raw.variant);
    if (!v) { warnings.push(`${p.name} ${raw.variant} is no longer available.`); continue; }
    if (v.stock < qty) return { error: v.stock === 0 ? `${p.name} (${v.label}) is sold out.` : `Only ${v.stock} × ${p.name} (${v.label}) left.` };
    const existing = items.find((i) => i.slug === p.slug && i.variant === v.label);
    if (existing) { existing.qty += qty; existing.lineTotal = existing.qty * existing.unitPrice; continue; }
    items.push({ slug: p.slug, name: p.name, subtitle: p.variant, variant: v.label, grams: v.grams, unitPrice: v.price, qty, lineTotal: v.price * qty, theme: p.theme });
  }
  if (!items.length) return { error: 'None of the items in your cart are available.', warnings };
  const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
  const grams = items.reduce((s, i) => s + i.grams * i.qty, 0);
  const c = applyCoupon(couponCode, subtotal);
  if (c.error) return { error: c.error, couponError: true };
  const shipping = country ? shippingFor(country, subtotal - c.discount, grams) : null;
  if (country && shipping === null) return { error: 'We don’t ship to that country yet — please contact us and we’ll see what we can do.' };
  return {
    items, subtotal, grams, discount: c.discount, coupon: c.coupon, couponDescription: c.description,
    shipping: shipping ?? 0, total: subtotal - c.discount + (shipping ?? 0), warnings
  };
}

// ------------------------------------------------------------ razorpay ----
async function razorpayCreateOrder(order) {
  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Basic ' + Buffer.from(`${RZP_KEY}:${RZP_SECRET}`).toString('base64') },
    body: JSON.stringify({ amount: order.total * 100, currency: 'INR', receipt: order.id, notes: { malhar_order: order.id } })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.description || 'Razorpay order creation failed');
  return data;
}
const hmac = (secret, payload) => crypto.createHmac('sha256', secret).update(payload).digest('hex');
function safeEqualHex(a, b) {
  const A = Buffer.from(String(a)); const B = Buffer.from(String(b));
  return A.length === B.length && crypto.timingSafeEqual(A, B);
}

// ---------------------------------------------------------- validation ----
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/;
function str(v, max = 200) { return typeof v === 'string' ? v.trim().slice(0, max) : ''; }
function validateCustomer(c = {}) {
  const out = {
    name: str(c.name, 120), email: str(c.email, 200).toLowerCase(), phone: str(c.phone, 30),
    line1: str(c.line1, 200), line2: str(c.line2, 200), city: str(c.city, 100), state: str(c.state, 100),
    postalCode: str(c.postalCode, 20), country: str(c.country, 2).toUpperCase(), notes: str(c.notes, 500)
  };
  const errors = {};
  if (out.name.length < 2) errors.name = 'Please enter your full name.';
  if (!EMAIL_RE.test(out.email)) errors.email = 'Please enter a valid email.';
  if (!/^[+\d][\d\s-]{6,}$/.test(out.phone)) errors.phone = 'Please enter a valid phone number.';
  if (out.line1.length < 4) errors.line1 = 'Please enter your street address.';
  if (out.city.length < 2) errors.city = 'Please enter your city.';
  if (!COUNTRY[out.country]) errors.country = SHIP_INTERNATIONAL ? 'Please choose a country we ship to.' : 'We currently deliver within India only.';
  if (out.country === 'IN' && !/^\d{6}$/.test(out.postalCode)) errors.postalCode = 'Indian PIN codes have 6 digits.';
  if (out.country !== 'IN' && out.postalCode.length < 3) errors.postalCode = 'Please enter your postal code.';
  if (out.country === 'IN' && out.state.length < 2) errors.state = 'Please choose your state.';
  return { customer: out, errors };
}

// ---------------------------------------------------------------- http ----
class HttpError extends Error { constructor(status, message, extra) { super(message); this.status = status; this.extra = extra; } }

function send(res, status, body, headers = {}) {
  const isBuf = Buffer.isBuffer(body) || typeof body === 'string';
  const payload = isBuf ? body : JSON.stringify(body);
  res.writeHead(status, { 'Content-Type': isBuf ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
  res.end(payload);
}

function readBody(req, limit = 256 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => { size += c.length; if (size > limit) { reject(new HttpError(413, 'Request too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}
async function readJson(req) {
  const ct = req.headers['content-type'] || '';
  if (!ct.includes('application/json')) throw new HttpError(415, 'Expected application/json');
  const raw = await readBody(req);
  try { return raw.length ? JSON.parse(raw.toString('utf8')) : {}; } catch { throw new HttpError(400, 'Invalid JSON'); }
}
function cookies(req) {
  const out = {};
  for (const part of (req.headers.cookie || '').split(';')) {
    const i = part.indexOf('='); if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}
function clientIp(req) { return (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress; }

// Simple fixed-window rate limiter
const buckets = new Map();
function rateLimit(key, max, windowMs) {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || now > b.reset) { buckets.set(key, { n: 1, reset: now + windowMs }); return; }
  if (++b.n > max) throw new HttpError(429, 'Too many attempts — please wait a few minutes and try again.');
}
setInterval(() => { const now = Date.now(); for (const [k, b] of buckets) if (now > b.reset) buckets.delete(k); }, 60_000).unref();

const SESSION_COOKIE = 'malhar_admin';
const SESSION_TTL = 1000 * 60 * 60 * 12;
function requireAdmin(req) {
  const token = cookies(req)[SESSION_COOKIE];
  if (!token) throw new HttpError(401, 'Please sign in.');
  const s = db.prepare('SELECT s.*, a.email, a.name FROM sessions s JOIN admins a ON a.id = s.admin_id WHERE token = ?').get(hashToken(token));
  if (!s || s.expires_at < Date.now()) throw new HttpError(401, 'Your session has expired — please sign in again.');
  return { id: s.admin_id, email: s.email, name: s.name };
}
const hashToken = (t) => crypto.createHash('sha256').update(t).digest('hex');
function sessionCookie(token, maxAgeSec) {
  return `${SESSION_COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAgeSec}${SECURE_COOKIES ? '; Secure' : ''}`;
}

// ------------------------------------------------------------- routes ----
const routes = [];
const route = (method, pattern, handler, opts = {}) => {
  const keys = [];
  const re = new RegExp('^' + pattern.replace(/\./g, '\\.').replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '/?$');
  routes.push({ method, pattern, re, keys, handler, auth: Boolean(opts.auth) });
};

// ---- public: catalogue & config
route('GET', '/api/config', () => ({
  countries: COUNTRIES.map(({ code, name, zone }) => ({ code, name, zone, cod: code === 'IN' })),
  currencies: CURRENCIES, shipping: SHIP, codLimit: COD_LIMIT, international: SHIP_INTERNATIONAL,
  payments: { razorpay: RAZORPAY_ENABLED, razorpayKey: RAZORPAY_ENABLED ? RZP_KEY : null, demo: DEMO_PAYMENTS }
}));

route('GET', '/api/products', () =>
  db.prepare('SELECT * FROM products WHERE active = 1 ORDER BY sort, id').all().map((r) => rowToProduct(r)));

route('GET', '/api/products/:slug', ({ params }) => {
  const r = db.prepare('SELECT * FROM products WHERE slug = ? AND active = 1').get(params.slug);
  if (!r) throw new HttpError(404, 'Product not found');
  return rowToProduct(r);
});

route('POST', '/api/cart/quote', async ({ req }) => {
  const body = await readJson(req);
  const q = priceCart(body.items, body.country ? String(body.country).toUpperCase() : null, body.coupon);
  if (q.error) throw new HttpError(400, q.error, { couponError: q.couponError || false });
  return q;
});

// ---- public: orders
route('POST', '/api/orders', async ({ req }) => {
  rateLimit('order:' + clientIp(req), 20, 10 * 60_000);
  const body = await readJson(req);
  const { customer, errors } = validateCustomer(body.customer);
  if (Object.keys(errors).length) throw new HttpError(422, 'Please check the highlighted fields.', { fields: errors });
  const q = priceCart(body.items, customer.country, body.coupon);
  if (q.error) throw new HttpError(400, q.error, { couponError: q.couponError || false });

  const method = body.paymentMethod === 'cod' ? 'cod' : 'online';
  if (method === 'cod' && (customer.country !== 'IN' || q.total > COD_LIMIT)) {
    throw new HttpError(400, `Cash on delivery is available for Indian orders up to ₹${COD_LIMIT.toLocaleString('en-IN')}.`);
  }
  if (method === 'online' && !RAZORPAY_ENABLED && !DEMO_PAYMENTS) throw new HttpError(503, 'Online payments are not configured yet.');

  const id = newOrderId();
  const accessKey = crypto.randomBytes(12).toString('hex');
  const ts = nowIso();
  const displayCurrency = CURRENCIES[body.currency] ? body.currency : 'INR';
  tx(() => {
    db.prepare(`INSERT INTO orders (id,access_key,created_at,updated_at,status,payment_status,payment_method,subtotal,discount,shipping,total,coupon,display_currency,
      customer_name,email,phone,country,address_line1,address_line2,city,state,postal_code,notes,items)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
      id, accessKey, ts, ts, 'pending_payment', 'pending', method, q.subtotal, q.discount, q.shipping, q.total, q.coupon, displayCurrency,
      customer.name, customer.email, customer.phone, customer.country, customer.line1, customer.line2, customer.city, customer.state,
      customer.postalCode, customer.notes, JSON.stringify(q.items));
    addEvent(id, 'pending_payment', method === 'cod' ? 'Order received (cash on delivery).' : 'Order created — awaiting payment.');
  });

  let order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
  let payment;
  if (method === 'cod') {
    order = tx(() => {
      adjustStock(q.items, -1);
      if (q.coupon) db.prepare('UPDATE coupons SET uses = uses + 1 WHERE code = ?').run(q.coupon);
      db.prepare(`UPDATE orders SET status='confirmed', payment_status='cod_pending', stock_applied=1, updated_at=? WHERE id=?`).run(nowIso(), id);
      addEvent(id, 'confirmed', 'Order confirmed — pay in cash when it arrives.');
      return db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    });
    payment = { mode: 'cod' };
  } else if (RAZORPAY_ENABLED) {
    try {
      const rzp = await razorpayCreateOrder(order);
      db.prepare('UPDATE orders SET rzp_order_id = ? WHERE id = ?').run(rzp.id, id);
      payment = { mode: 'razorpay', key: RZP_KEY, razorpayOrderId: rzp.id, amount: rzp.amount, currency: 'INR' };
    } catch (e) {
      db.prepare(`UPDATE orders SET status='payment_failed', payment_status='failed' WHERE id=?`).run(id);
      addEvent(id, 'payment_failed', 'Could not start payment.', 'system');
      throw new HttpError(502, 'We couldn’t reach the payment gateway. Please try again in a moment.');
    }
  } else {
    payment = { mode: 'demo' };
  }
  return { order: publicOrder(order, []), accessKey, payment, customer: { name: customer.name, email: customer.email, phone: customer.phone } };
});

function orderByKey(id, key) {
  const o = db.prepare('SELECT * FROM orders WHERE id = ?').get(String(id || '').toUpperCase());
  if (!o || !key || !safeEqualHex(o.access_key, key)) throw new HttpError(404, 'Order not found.');
  return o;
}

route('POST', '/api/payments/verify', async ({ req }) => {
  const b = await readJson(req);
  const o = orderByKey(b.orderId, b.accessKey);
  if (!RAZORPAY_ENABLED) throw new HttpError(400, 'Razorpay is not enabled.');
  if (o.rzp_order_id !== b.razorpay_order_id) throw new HttpError(400, 'Payment does not match this order.');
  const expected = hmac(RZP_SECRET, `${b.razorpay_order_id}|${b.razorpay_payment_id}`);
  if (!safeEqualHex(expected, b.razorpay_signature)) throw new HttpError(400, 'Payment signature could not be verified.');
  const updated = confirmOrder(o, { paymentId: String(b.razorpay_payment_id) });
  return { ok: true, order: publicOrder(updated, []) };
});

route('POST', '/api/payments/failed', async ({ req }) => {
  const b = await readJson(req);
  const o = orderByKey(b.orderId, b.accessKey);
  if (o.payment_status === 'pending') {
    db.prepare(`UPDATE orders SET status='payment_failed', payment_status='failed', updated_at=? WHERE id=?`).run(nowIso(), o.id);
    addEvent(o.id, 'payment_failed', str(b.reason, 200) || 'Payment was not completed.');
  }
  return { ok: true };
});

route('POST', '/api/payments/retry', async ({ req }) => {
  const b = await readJson(req);
  const o = orderByKey(b.orderId, b.accessKey);
  if (o.payment_status === 'paid' || o.payment_method !== 'online') throw new HttpError(400, 'This order does not need payment.');
  if (['cancelled', 'refunded'].includes(o.status)) throw new HttpError(400, 'This order was cancelled.');
  db.prepare(`UPDATE orders SET status='pending_payment', payment_status='pending', updated_at=? WHERE id=?`).run(nowIso(), o.id);
  if (RAZORPAY_ENABLED) {
    const rzp = await razorpayCreateOrder(o);
    db.prepare('UPDATE orders SET rzp_order_id = ? WHERE id = ?').run(rzp.id, o.id);
    return { mode: 'razorpay', key: RZP_KEY, razorpayOrderId: rzp.id, amount: rzp.amount, currency: 'INR' };
  }
  return { mode: 'demo' };
});

// Demo gateway — only active when Razorpay keys are absent. Lets you test the full flow locally.
route('POST', '/api/payments/demo', async ({ req }) => {
  if (!DEMO_PAYMENTS) throw new HttpError(404, 'Not found');
  const b = await readJson(req);
  const o = orderByKey(b.orderId, b.accessKey);
  if (b.outcome === 'success') {
    const updated = confirmOrder(o, { paymentId: 'demo_' + crypto.randomBytes(6).toString('hex'), note: 'Payment received (demo gateway) — we’re getting your spices ready.' });
    return { ok: true, order: publicOrder(updated, []) };
  }
  if (o.payment_status === 'pending') {
    db.prepare(`UPDATE orders SET status='payment_failed', payment_status='failed', updated_at=? WHERE id=?`).run(nowIso(), o.id);
    addEvent(o.id, 'payment_failed', 'Payment was declined (demo gateway).');
  }
  return { ok: false };
});

route('POST', '/api/payments/webhook', async ({ req }) => {
  if (!RZP_WEBHOOK_SECRET) throw new HttpError(404, 'Not found');
  const raw = await readBody(req);
  if (!safeEqualHex(hmac(RZP_WEBHOOK_SECRET, raw), req.headers['x-razorpay-signature'] || '')) throw new HttpError(400, 'Bad signature');
  const evt = JSON.parse(raw.toString('utf8'));
  const pay = evt?.payload?.payment?.entity;
  if (pay && (evt.event === 'payment.captured' || evt.event === 'order.paid')) {
    const o = db.prepare('SELECT * FROM orders WHERE rzp_order_id = ?').get(pay.order_id);
    if (o && o.payment_status !== 'paid') confirmOrder(o, { paymentId: pay.id, note: 'Payment captured.' });
  }
  return { ok: true };
});

// Tracking: by order id + access key (link in confirmation) OR order id + email/phone (lookup form)
route('POST', '/api/track', async ({ req }) => {
  rateLimit('track:' + clientIp(req), 40, 10 * 60_000);
  const b = await readJson(req);
  const id = str(b.orderId, 40).toUpperCase();
  const o = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
  let ok = false;
  if (o && b.accessKey) ok = safeEqualHex(o.access_key, b.accessKey);
  else if (o && b.contact) {
    const c = str(b.contact, 200).toLowerCase();
    const digits = (s) => s.replace(/\D/g, '');
    ok = c === o.email || (digits(c).length >= 7 && digits(o.phone).endsWith(digits(c).slice(-10)));
  }
  if (!ok) throw new HttpError(404, 'We couldn’t find an order with those details. Check the order ID and the email or phone you used.');
  const events = db.prepare('SELECT * FROM order_events WHERE order_id = ? ORDER BY id').all(o.id);
  return { ...publicOrder(o, events), accessKey: o.access_key };
});

route('POST', '/api/enquiries', async ({ req }) => {
  rateLimit('enq:' + clientIp(req), 8, 10 * 60_000);
  const b = await readJson(req);
  const e = {
    name: str(b.name, 120), company: str(b.company, 160), email: str(b.email, 200).toLowerCase(), phone: str(b.phone, 40),
    country: str(b.country, 80), products: str(Array.isArray(b.products) ? b.products.join(', ') : b.products, 400),
    quantity: str(b.quantity, 80), message: str(b.message, 2000), kind: b.kind === 'contact' ? 'contact' : 'export'
  };
  const fields = {};
  if (e.name.length < 2) fields.name = 'Please tell us your name.';
  if (!EMAIL_RE.test(e.email)) fields.email = 'Please enter a valid email.';
  if (e.kind === 'contact' && e.message.length < 5) fields.message = 'Please write a short message.';
  if (Object.keys(fields).length) throw new HttpError(422, 'Please check the highlighted fields.', { fields });
  db.prepare('INSERT INTO enquiries (created_at,name,company,email,phone,country,products,quantity,message,kind) VALUES (?,?,?,?,?,?,?,?,?,?)')
    .run(nowIso(), e.name, e.company, e.email, e.phone, e.country, e.products, e.quantity, e.message, e.kind);
  return { ok: true };
});

route('POST', '/api/subscribe', async ({ req }) => {
  rateLimit('sub:' + clientIp(req), 10, 10 * 60_000);
  const b = await readJson(req);
  const email = str(b.email, 200).toLowerCase();
  if (!EMAIL_RE.test(email)) throw new HttpError(422, 'Please enter a valid email.');
  db.prepare('INSERT OR IGNORE INTO subscribers (email, created_at) VALUES (?, ?)').run(email, nowIso());
  return { ok: true };
});

// ---- admin: auth
route('POST', '/api/admin/login', async ({ req }) => {
  rateLimit('login:' + clientIp(req), 10, 15 * 60_000);
  const b = await readJson(req);
  const a = db.prepare('SELECT * FROM admins WHERE email = ?').get(str(b.email, 200).toLowerCase());
  if (!a || !verifyPassword(String(b.password || ''), a.pass_hash)) throw new HttpError(401, 'Incorrect email or password.');
  const token = crypto.randomBytes(32).toString('hex');
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now());
  db.prepare('INSERT INTO sessions (token, admin_id, expires_at) VALUES (?,?,?)').run(hashToken(token), a.id, Date.now() + SESSION_TTL);
  return { body: { ok: true, admin: { email: a.email, name: a.name } }, headers: { 'Set-Cookie': sessionCookie(token, SESSION_TTL / 1000) } };
});
route('POST', '/api/admin/logout', ({ req }) => {
  const t = cookies(req)[SESSION_COOKIE];
  if (t) db.prepare('DELETE FROM sessions WHERE token = ?').run(hashToken(t));
  return { body: { ok: true }, headers: { 'Set-Cookie': sessionCookie('', 0) } };
});
route('GET', '/api/admin/me', ({ admin }) => admin, { auth: true });
route('POST', '/api/admin/password', async ({ req, admin }) => {
  const b = await readJson(req);
  const a = db.prepare('SELECT * FROM admins WHERE id = ?').get(admin.id);
  if (!verifyPassword(String(b.current || ''), a.pass_hash)) throw new HttpError(400, 'Current password is incorrect.');
  if (String(b.next || '').length < 10) throw new HttpError(400, 'New password must be at least 10 characters.');
  db.prepare('UPDATE admins SET pass_hash = ? WHERE id = ?').run(hashPassword(String(b.next)), admin.id);
  const cred = path.join(DATA_DIR, 'admin-credentials.txt');
  if (fs.existsSync(cred)) fs.unlinkSync(cred);
  return { ok: true };
});

// ---- admin: dashboard
route('GET', '/api/admin/stats', ({ url }) => {
  const days = Math.min(90, Math.max(7, Number(url.searchParams.get('days')) || 30));
  const since = new Date(Date.now() - days * 864e5).toISOString();
  const prevSince = new Date(Date.now() - 2 * days * 864e5).toISOString();
  const agg = (from, to) => db.prepare(`SELECT COUNT(*) AS orders, COALESCE(SUM(total),0) AS revenue FROM orders WHERE ${COUNTS_AS_SALE} AND created_at >= ? AND created_at < ?`).get(from, to);
  const cur = agg(since, '9999'); const prev = agg(prevSince, since);
  const byStatus = Object.fromEntries(db.prepare('SELECT status, COUNT(*) AS n FROM orders GROUP BY status').all().map((r) => [r.status, r.n]));
  const series = db.prepare(`SELECT substr(created_at,1,10) AS day, COUNT(*) AS orders, SUM(total) AS revenue FROM orders WHERE ${COUNTS_AS_SALE} AND created_at >= ? GROUP BY day ORDER BY day`).all(since);
  const top = {};
  for (const r of db.prepare(`SELECT items FROM orders WHERE ${COUNTS_AS_SALE} AND created_at >= ?`).all(since)) {
    for (const it of JSON.parse(r.items)) {
      const t = (top[it.slug] ||= { slug: it.slug, name: it.name, qty: 0, revenue: 0, grams: 0 });
      t.qty += it.qty; t.revenue += it.lineTotal; t.grams += it.grams * it.qty;
    }
  }
  const lowStock = [];
  for (const r of db.prepare('SELECT * FROM products WHERE active = 1').all()) {
    for (const v of JSON.parse(r.variants)) if (v.stock <= 10) lowStock.push({ slug: r.slug, name: r.name, variant: v.label, stock: v.stock });
  }
  const byCountry = db.prepare(`SELECT country, COUNT(*) AS orders, SUM(total) AS revenue FROM orders WHERE ${COUNTS_AS_SALE} AND created_at >= ? GROUP BY country ORDER BY revenue DESC`).all(since)
    .map((r) => ({ ...r, name: COUNTRY_NAME[r.country] || r.country }));
  return {
    days, revenue: cur.revenue, orders: cur.orders, aov: cur.orders ? Math.round(cur.revenue / cur.orders) : 0,
    prevRevenue: prev.revenue, prevOrders: prev.orders, byStatus, series,
    toShip: (byStatus.confirmed || 0) + (byStatus.processing || 0) + (byStatus.packed || 0),
    codToCollect: db.prepare(`SELECT COALESCE(SUM(total),0) AS s FROM orders WHERE payment_status='cod_pending' AND status NOT IN ('cancelled','refunded')`).get().s,
    newEnquiries: db.prepare(`SELECT COUNT(*) AS n FROM enquiries WHERE status='new'`).get().n,
    top: Object.values(top).sort((a, b) => b.revenue - a.revenue).slice(0, 6),
    lowStock: lowStock.sort((a, b) => a.stock - b.stock).slice(0, 8), byCountry,
    recent: db.prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 8').all().map((o) => ({
      id: o.id, createdAt: o.created_at, customerName: o.customer_name, country: o.country, total: o.total, status: o.status, paymentStatus: o.payment_status
    }))
  };
}, { auth: true });

// ---- admin: orders
function orderFilters(url) {
  const where = []; const args = [];
  const status = url.searchParams.get('status');
  if (status === 'to_ship') where.push(`status IN ('confirmed','processing','packed')`);
  else if (status === 'active') where.push(`status IN ('confirmed','processing','packed','shipped','out_for_delivery')`);
  else if (status && STATUSES.includes(status)) { where.push('status = ?'); args.push(status); }
  const pay = url.searchParams.get('payment');
  if (pay) { where.push('payment_status = ?'); args.push(pay); }
  const q = (url.searchParams.get('q') || '').trim().toLowerCase();
  if (q) { where.push('(lower(id) LIKE ? OR lower(customer_name) LIKE ? OR email LIKE ? OR phone LIKE ? OR lower(tracking_number) LIKE ?)'); args.push(...Array(5).fill(`%${q}%`)); }
  const from = url.searchParams.get('from'); const to = url.searchParams.get('to');
  if (from) { where.push('created_at >= ?'); args.push(from); }
  if (to) { where.push('created_at < ?'); args.push(new Date(new Date(to).getTime() + 864e5).toISOString()); }
  return { sql: where.length ? 'WHERE ' + where.join(' AND ') : '', args };
}
route('GET', '/api/admin/orders', ({ url }) => {
  const { sql, args } = orderFilters(url);
  const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
  const per = 20;
  const total = db.prepare(`SELECT COUNT(*) AS n FROM orders ${sql}`).get(...args).n;
  const rows = db.prepare(`SELECT * FROM orders ${sql} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...args, per, (page - 1) * per);
  const counts = Object.fromEntries(db.prepare('SELECT status, COUNT(*) AS n FROM orders GROUP BY status').all().map((r) => [r.status, r.n]));
  return {
    page, pages: Math.max(1, Math.ceil(total / per)), total, counts,
    orders: rows.map((o) => ({
      id: o.id, createdAt: o.created_at, customerName: o.customer_name, email: o.email, phone: o.phone, country: o.country, city: o.city,
      total: o.total, status: o.status, statusLabel: STATUS_LABEL[o.status], paymentStatus: o.payment_status, paymentMethod: o.payment_method,
      itemCount: JSON.parse(o.items).reduce((s, i) => s + i.qty, 0), trackingNumber: o.tracking_number
    }))
  };
}, { auth: true });

route('GET', '/api/admin/orders.csv', ({ url }) => {
  const { sql, args } = orderFilters(url);
  const rows = db.prepare(`SELECT * FROM orders ${sql} ORDER BY created_at DESC`).all(...args);
  const esc = (v) => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const head = ['Order ID', 'Date', 'Status', 'Payment', 'Method', 'Customer', 'Email', 'Phone', 'Address', 'City', 'State', 'Postal code', 'Country', 'Items', 'Subtotal', 'Discount', 'Coupon', 'Shipping', 'Total (INR)', 'Courier', 'Tracking'];
  const lines = rows.map((o) => [o.id, o.created_at, o.status, o.payment_status, o.payment_method, o.customer_name, o.email, o.phone,
    [o.address_line1, o.address_line2].filter(Boolean).join(', '), o.city, o.state, o.postal_code, o.country,
    JSON.parse(o.items).map((i) => `${i.qty}× ${i.name} ${i.variant}`).join('; '), o.subtotal, o.discount, o.coupon, o.shipping, o.total, o.courier, o.tracking_number].map(esc).join(','));
  return { raw: '﻿' + [head.join(','), ...lines].join('\n'), headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="malhar-orders-${new Date().toISOString().slice(0, 10)}.csv"` } };
}, { auth: true });

route('GET', '/api/admin/orders/:id', ({ params }) => {
  const o = db.prepare('SELECT * FROM orders WHERE id = ?').get(params.id);
  if (!o) throw new HttpError(404, 'Order not found');
  return adminOrder(o);
}, { auth: true });

route('PATCH', '/api/admin/orders/:id', async ({ req, params, admin }) => {
  const b = await readJson(req);
  const o = db.prepare('SELECT * FROM orders WHERE id = ?').get(params.id);
  if (!o) throw new HttpError(404, 'Order not found');
  const updated = tx(() => {
    const sets = []; const args = [];
    for (const [key, col] of [['courier', 'courier'], ['trackingNumber', 'tracking_number'], ['trackingUrl', 'tracking_url']]) {
      if (b[key] !== undefined) { sets.push(`${col} = ?`); args.push(str(b[key], 300) || null); }
    }
    if (b.paymentStatus !== undefined) {
      if (!['pending', 'paid', 'cod_pending', 'failed', 'refunded'].includes(b.paymentStatus)) throw new HttpError(400, 'Invalid payment status');
      if (b.paymentStatus !== o.payment_status) {
        sets.push('payment_status = ?'); args.push(b.paymentStatus);
        addEvent(o.id, o.status, `Payment marked ${b.paymentStatus.replace('_', ' ')}.`, admin.email, false);
      }
    }
    const nextStatus = b.status && b.status !== o.status ? b.status : null;
    if (nextStatus) {
      if (!STATUSES.includes(nextStatus)) throw new HttpError(400, 'Invalid status');
      sets.push('status = ?'); args.push(nextStatus);
      const items = JSON.parse(o.items);
      if (RELEASES_STOCK.has(nextStatus) && o.stock_applied) { adjustStock(items, +1); sets.push('stock_applied = 0'); }
      if (!RELEASES_STOCK.has(nextStatus) && nextStatus !== 'pending_payment' && !o.stock_applied) { adjustStock(items, -1); sets.push('stock_applied = 1'); }
      if (nextStatus === 'delivered' && o.payment_status === 'cod_pending' && b.paymentStatus === undefined) { sets.push(`payment_status = 'paid'`); }
      if (nextStatus === 'refunded' && b.paymentStatus === undefined && o.payment_status === 'paid') { sets.push(`payment_status = 'refunded'`); }
      const defaultNotes = {
        processing: 'We’re cleaning, weighing and sealing your spices.', packed: 'Packed in nitrogen-flushed Pamrock pouches and ready to go.',
        shipped: 'Your parcel is on its way.', out_for_delivery: 'Your parcel is out for delivery today.', delivered: 'Delivered. Enjoy your Malhar spices!',
        cancelled: 'This order has been cancelled.', refunded: 'Your refund has been issued.'
      };
      let note = str(b.note, 500) || defaultNotes[nextStatus] || null;
      const courier = b.courier ?? o.courier; const trk = b.trackingNumber ?? o.tracking_number;
      if (nextStatus === 'shipped' && trk && !b.note) note = `Shipped via ${courier || 'courier'} — tracking number ${trk}.`;
      addEvent(o.id, nextStatus, note, admin.email, b.notify !== false);
    } else if (b.note) {
      addEvent(o.id, o.status, str(b.note, 500), admin.email, Boolean(b.publicNote));
    }
    if (sets.length) {
      sets.push('updated_at = ?'); args.push(nowIso());
      db.prepare(`UPDATE orders SET ${sets.join(', ')} WHERE id = ?`).run(...args, o.id);
    }
    return db.prepare('SELECT * FROM orders WHERE id = ?').get(o.id);
  });
  return adminOrder(updated);
}, { auth: true });

// ---- admin: products
route('GET', '/api/admin/products', () =>
  db.prepare('SELECT * FROM products ORDER BY sort, id').all().map((r) => rowToProduct(r, { admin: true })), { auth: true });

function cleanProduct(b, existing) {
  const slug = str(b.slug || existing?.slug, 80).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '');
  if (!slug) throw new HttpError(400, 'Slug is required');
  const name = str(b.name, 120); if (!name) throw new HttpError(400, 'Name is required');
  const category = str(b.category, 40).toLowerCase() || 'pepper';
  const variants = (Array.isArray(b.variants) ? b.variants : []).map((v) => ({
    label: str(v.label, 20), grams: Math.max(1, Math.round(Number(v.grams) || 0)), price: Math.max(1, Math.round(Number(v.price) || 0)),
    mrp: v.mrp ? Math.round(Number(v.mrp)) : null, stock: Math.max(0, Math.round(Number(v.stock) || 0))
  })).filter((v) => v.label);
  if (!variants.length) throw new HttpError(400, 'Add at least one pack size');
  const theme = b.theme && typeof b.theme === 'object' ? b.theme : existing ? JSON.parse(existing.theme) : { pouch: '#193F34', ink: '#ABFC79', accent: '#F2652A', fill: 'pepper' };
  const hex = (h, d) => (/^#[0-9a-f]{6}$/i.test(h) ? h : d);
  const fills = ['pepper', 'pepper-bold', 'white-pepper', 'green-pepper', 'crushed', 'cardamom', 'long-pepper', 'coffee'];
  return {
    slug, name, variant: str(b.variant, 120), category, badge: str(b.badge, 40) || null, heat: Math.min(5, Math.max(0, Number(b.heat) || 0)),
    short: str(b.short, 300), description: str(b.description, 3000), origin: str(b.origin, 160),
    notes: JSON.stringify((Array.isArray(b.notes) ? b.notes : String(b.notes || '').split(',')).map((s) => str(s, 40)).filter(Boolean).slice(0, 5)),
    uses: str(b.uses, 300),
    theme: JSON.stringify({ pouch: hex(theme.pouch, '#193F34'), ink: hex(theme.ink, '#ABFC79'), accent: hex(theme.accent, '#F2652A'), fill: fills.includes(theme.fill) ? theme.fill : 'pepper' }),
    variants: JSON.stringify(variants), active: b.active === false ? 0 : 1, sort: Number(b.sort) || 0
  };
}
route('POST', '/api/admin/products', async ({ req }) => {
  const p = cleanProduct(await readJson(req));
  if (db.prepare('SELECT 1 FROM products WHERE slug = ?').get(p.slug)) throw new HttpError(409, 'A product with that slug already exists');
  const r = db.prepare(`INSERT INTO products (slug,name,variant,category,badge,heat,short,description,origin,notes,uses,theme,variants,active,sort) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
    .run(p.slug, p.name, p.variant, p.category, p.badge, p.heat, p.short, p.description, p.origin, p.notes, p.uses, p.theme, p.variants, p.active, p.sort);
  return rowToProduct(db.prepare('SELECT * FROM products WHERE id = ?').get(r.lastInsertRowid), { admin: true });
}, { auth: true });
route('PUT', '/api/admin/products/:id', async ({ req, params }) => {
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(Number(params.id));
  if (!existing) throw new HttpError(404, 'Product not found');
  const p = cleanProduct(await readJson(req), existing);
  const clash = db.prepare('SELECT id FROM products WHERE slug = ? AND id != ?').get(p.slug, existing.id);
  if (clash) throw new HttpError(409, 'Another product already uses that slug');
  db.prepare(`UPDATE products SET slug=?,name=?,variant=?,category=?,badge=?,heat=?,short=?,description=?,origin=?,notes=?,uses=?,theme=?,variants=?,active=?,sort=? WHERE id=?`)
    .run(p.slug, p.name, p.variant, p.category, p.badge, p.heat, p.short, p.description, p.origin, p.notes, p.uses, p.theme, p.variants, p.active, p.sort, existing.id);
  return rowToProduct(db.prepare('SELECT * FROM products WHERE id = ?').get(existing.id), { admin: true });
}, { auth: true });

// ---- admin: customers, enquiries, coupons, subscribers
route('GET', '/api/admin/customers', ({ url }) => {
  const q = `%${(url.searchParams.get('q') || '').toLowerCase()}%`;
  return db.prepare(`SELECT email, MAX(customer_name) AS name, MAX(phone) AS phone, MAX(country) AS country, MAX(city) AS city,
      COUNT(*) AS orders, SUM(CASE WHEN ${COUNTS_AS_SALE} THEN total ELSE 0 END) AS spent, MAX(created_at) AS lastOrder, MIN(created_at) AS firstOrder
    FROM orders WHERE email LIKE ? OR lower(customer_name) LIKE ? GROUP BY email ORDER BY lastOrder DESC LIMIT 500`).all(q, q);
}, { auth: true });

route('GET', '/api/admin/enquiries', () => db.prepare('SELECT * FROM enquiries ORDER BY created_at DESC LIMIT 500').all(), { auth: true });
route('PATCH', '/api/admin/enquiries/:id', async ({ req, params }) => {
  const b = await readJson(req);
  const status = ['new', 'contacted', 'quoted', 'won', 'lost'].includes(b.status) ? b.status : null;
  db.prepare('UPDATE enquiries SET status = COALESCE(?, status), admin_note = COALESCE(?, admin_note) WHERE id = ?')
    .run(status, b.adminNote !== undefined ? str(b.adminNote, 2000) : null, Number(params.id));
  return db.prepare('SELECT * FROM enquiries WHERE id = ?').get(Number(params.id));
}, { auth: true });

route('GET', '/api/admin/coupons', () => db.prepare('SELECT * FROM coupons ORDER BY created_at DESC').all(), { auth: true });
route('POST', '/api/admin/coupons', async ({ req }) => {
  const b = await readJson(req);
  const code = str(b.code, 30).toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length < 3) throw new HttpError(400, 'Code must be at least 3 letters/numbers');
  if (!['percent', 'flat'].includes(b.type)) throw new HttpError(400, 'Type must be percent or flat');
  const value = Math.round(Number(b.value));
  if (!(value > 0) || (b.type === 'percent' && value > 90)) throw new HttpError(400, 'Enter a sensible discount value');
  if (db.prepare('SELECT 1 FROM coupons WHERE code = ?').get(code)) throw new HttpError(409, 'That code already exists');
  db.prepare('INSERT INTO coupons (code,type,value,min_subtotal,max_uses,description) VALUES (?,?,?,?,?,?)')
    .run(code, b.type, value, Math.max(0, Math.round(Number(b.minSubtotal) || 0)), b.maxUses ? Math.round(Number(b.maxUses)) : null, str(b.description, 200));
  return db.prepare('SELECT * FROM coupons WHERE code = ?').get(code);
}, { auth: true });
route('PATCH', '/api/admin/coupons/:code', async ({ req, params }) => {
  const b = await readJson(req);
  db.prepare('UPDATE coupons SET active = ? WHERE code = ?').run(b.active ? 1 : 0, params.code);
  return db.prepare('SELECT * FROM coupons WHERE code = ?').get(params.code);
}, { auth: true });
route('DELETE', '/api/admin/coupons/:code', ({ params }) => { db.prepare('DELETE FROM coupons WHERE code = ?').run(params.code); return { ok: true }; }, { auth: true });

route('GET', '/api/admin/subscribers', () => db.prepare('SELECT * FROM subscribers ORDER BY created_at DESC').all(), { auth: true });

// Safety net: every /api/admin route except login/logout must require a session.
for (const r of routes) if (r.pattern.startsWith('/api/admin/') && !/^\/api\/admin\/(login|logout)$/.test(r.pattern)) r.auth = true;

// ------------------------------------------------------------- static ----
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.ico': 'image/x-icon', '.json': 'application/json', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml'
};
const PRETTY = {
  '/': 'index.html', '/shop': 'shop.html', '/checkout': 'checkout.html', '/track': 'track.html', '/admin': 'admin/index.html',
  '/terms': 'terms.html', '/privacy': 'privacy.html', '/refund-policy': 'refund-policy.html', '/shipping-policy': 'shipping-policy.html', '/contact': 'contact.html'
};
function serveStatic(req, res, pathname) {
  let rel = PRETTY[pathname.replace(/\/$/, '') || '/'];
  if (!rel && /^\/product\/[a-z0-9-]+\/?$/.test(pathname)) rel = 'product.html';
  if (!rel) rel = decodeURIComponent(pathname).replace(/^\/+/, '');
  const file = path.normalize(path.join(PUBLIC_DIR, rel));
  if (!file.startsWith(PUBLIC_DIR + path.sep)) return send(res, 403, 'Forbidden');
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) {
      const nf = path.join(PUBLIC_DIR, '404.html');
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      return fs.createReadStream(nf).on('error', () => res.end('Not found')).pipe(res);
    }
    const ext = path.extname(file).toLowerCase();
    const lastMod = st.mtime.toUTCString();
    if (req.headers['if-modified-since'] === lastMod) { res.writeHead(304); return res.end(); }
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream', 'Content-Length': st.size, 'Last-Modified': lastMod,
      'Cache-Control': ['.svg', '.png', '.jpg', '.webp', '.woff2'].includes(ext) ? 'public, max-age=86400' : 'no-cache'
    });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
}

// ------------------------------------------------------------- server ----
const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const { pathname } = url;
  if (!pathname.startsWith('/api/')) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed');
    return serveStatic(req, res, pathname);
  }
  try {
    for (const r of routes) {
      if (r.method !== req.method) continue;
      const m = pathname.match(r.re);
      if (!m) continue;
      const params = Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])]));
      const admin = r.auth ? requireAdmin(req) : null;
      const out = await r.handler({ req, res, url, params, admin });
      if (out && out.raw !== undefined) { res.writeHead(200, { 'Cache-Control': 'no-store', ...out.headers }); return res.end(out.raw); }
      if (out && out.body !== undefined && out.headers) return send(res, 200, out.body, out.headers);
      return send(res, 200, out ?? { ok: true });
    }
    throw new HttpError(404, 'Not found');
  } catch (e) {
    if (e instanceof HttpError) return send(res, e.status, { error: e.message, ...(e.extra || {}) });
    console.error(e);
    return send(res, 500, { error: 'Something went wrong on our side. Please try again.' });
  }
});

seed();
server.listen(PORT, () => {
  console.log(`\n  Pamrock Coffee & Spices`);
  console.log(`  Store  → http://localhost:${PORT}`);
  console.log(`  Admin  → http://localhost:${PORT}/admin`);
  console.log(`  Payments: ${RAZORPAY_ENABLED ? 'Razorpay (live keys loaded)' : DEMO_PAYMENTS ? 'DEMO gateway (set RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET to go live)' : 'COD only'}\n`);
});
