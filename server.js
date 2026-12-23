// ============================================================
// Go UMKM - Server (Node.js tanpa dependency eksternal)
// Jalankan: npm start  atau  node server.js
// Database SQLite (go-umkm.db) dibuat & di-seed otomatis.
// ============================================================
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');

const PORT = process.env.PORT || 3000;
const DB_PATH = path.join(__dirname, 'go-umkm.db');
const PUBLIC_DIR = path.join(__dirname, 'public');

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA foreign_keys = ON;');
db.exec(fs.readFileSync(path.join(__dirname, 'database', 'schema.sql'), 'utf8'));

// ---------- util ----------
const now = () => new Date().toISOString().slice(0, 19).replace('T', ' ');
function hashPassword(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(pw, salt, 64).toString('hex');
  return salt + ':' + hash;
}
function verifyPassword(pw, stored) {
  const [salt, hash] = stored.split(':');
  const test = crypto.scryptSync(pw, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(test));
}
const rupiah = n => 'Rp' + Number(n).toLocaleString('id-ID');

// ---------- seed ----------
function seed() {
  const count = db.prepare('SELECT COUNT(*) c FROM users').get().c;
  if (count > 0) return;

  const locations = [
    ['Sudirman Indah Tigaraksa', 'Tigaraksa & Sekitarnya', 'Jajanan', 'Sepanjang jalan utama dan blok Perumahan Sudirman Indah menjadi titik kumpul pedagang kaki lima, angkringan, kopi, dan jajanan sore hingga tengah malam.', 4.7, 3.4],
    ['Alun-Alun Tigaraksa', 'Tigaraksa & Sekitarnya', 'Jajanan', 'Deretan gerobak jajanan rakyat, gorengan, dan minuman di sekitar Alun-Alun Tigaraksa dan Pusat Pemerintahan Kabupaten Tangerang, ramai sore hari dan akhir pekan.', 4.6, 4.1],
    ['Kuliner Cikupa', 'Cikupa & Panongan', 'Makanan', 'Pilihan kuliner lokal di kawasan Cikupa, dari makanan rumahan sampai jajanan kaki lima.', 4.7, 8.5],
    ['Mardigras Citra Raya', 'Cikupa & Panongan', 'Makanan', 'Pusat keramaian utama di Citra Raya dengan deretan ruko kuliner dan jajanan kaki lima di sepanjang jalan boulevard.', 4.8, 9.2],
    ['Ecoplaza Citra Raya', 'Cikupa & Panongan', 'Jajanan', 'Titik kumpul tenda kuliner malam di area Ecoplaza dan Ecopolis Citra Raya, Mekar Bakti, Panongan.', 4.7, 9.8],
    ['Talaga Bestari', 'Cikupa & Panongan', 'Jajanan', 'Koridor di dekat gerbang Perumahan Talaga Bestari dan jalur Jl. Raya Serang yang dipadati sentra jajanan 24 jam.', 4.6, 10.4],
    ['Gading Serpong', 'Kelapa Dua & Curug', 'Makanan', 'Kawasan kuliner padat di Gading Serpong, Kelapa Dua, dengan aneka makanan dan minuman.', 4.8, 2.1],
    ['Pasar Modern Paramount', 'Kelapa Dua & Curug', 'Jajanan', 'Salah satu pusat street food terbesar di Kabupaten Tangerang; berubah menjadi kawasan tenda kuliner malam dengan ratusan pilihan jajanan.', 4.8, 2.8],
    ['Permata Culinary Binong', 'Kelapa Dua & Curug', 'Jajanan', 'Koridor jalan utama Perumahan Taman Permata Binong yang menjadi pusat jajanan malam dan pedagang kaki lima.', 4.6, 5.2],
    ['Pisa Grande & Sorrento', 'Kelapa Dua & Curug', 'Makanan', 'Kawasan komersial padat dengan deretan tempat jajan, kafe, dan seafood market yang ramai hingga malam.', 4.7, 2.4],
    ['Taman Sari Lippo Karawaci', 'Kelapa Dua & Curug', 'Makanan', 'Area hawker centre Pendopo Karawaci dan jalur kuliner di sekitar Boulevard Palem Raya.', 4.6, 4.8],
    ['Pasar Modern Intermoda BSD', 'Cisauk & Pagedangan', 'Jajanan', 'Area pintu pasar dan pelatarannya berubah menjadi food street malam hari dengan deretan tenda jajanan.', 4.7, 6.3],
    ['Koridor Cijantra ICE BSD', 'Cisauk & Pagedangan', 'Makanan', 'Sepanjang jalan penghubung menuju Gading Serpong yang dipenuhi pusat kuliner terbuka dan warung tenda.', 4.5, 5.7],
    ['Pasar Kemis–Kutabumi', 'Pasar Kemis, Rajeg & Sepatan', 'Jajanan', 'Jalur padat penduduk dengan deretan pedagang jajanan sore, martabak, angkringan, dan makanan ringan sepanjang Jl. Raya Pasar Kemis.', 4.5, 7.9],
    ['Alun-Alun Rajeg', 'Pasar Kemis, Rajeg & Sepatan', 'Jajanan', 'Pusat keramaian kecamatan yang ramai oleh lapak camilan malam di Alun-Alun dan Jl. Raya Rajeg.', 4.4, 11.2],
    ['Koridor Jl. Raya Sepatan', 'Pasar Kemis, Rajeg & Sepatan', 'Jajanan', 'Jalur utama perdagangan dan jajan sore hingga malam bagi warga sekitar Sepatan dan Pakuhaji.', 4.4, 12.6],
    ['Terminal & Flyover Balaraja', 'Balaraja & Kronjo', 'Jajanan', 'Titik transit yang selalu ramai pedagang jajanan, angkringan, dan kuliner malam di Jl. Raya Serang, Balaraja.', 4.5, 14.3],
    ['Pesisir & Pelelangan Ikan Kronjo', 'Balaraja & Kronjo', 'Makanan', 'Sentra jajan seafood dan kuliner pesisir di ujung utara Kabupaten Tangerang.', 4.7, 21.5],
  ];
  const insLoc = db.prepare('INSERT INTO locations (name,region,category,description,rating,distance_km,maps_query) VALUES (?,?,?,?,?,?,?)');
  const locId = {};
  for (const [name, region, cat, desc, rating, dist] of locations) {
    const r = insLoc.run(name, region, cat, desc, rating, dist, name + ' Kabupaten Tangerang');
    locId[name] = Number(r.lastInsertRowid);
  }

  const insUser = db.prepare('INSERT INTO users (name,email,phone,password_hash,role) VALUES (?,?,?,?,?)');
  const pembeliId = Number(insUser.run('Bagus Dwi Syahputra', 'pembeli@goumkm.id', '081234567890', hashPassword('pembeli123'), 'pembeli').lastInsertRowid);
  const penjualId = Number(insUser.run('Sari Rasa', 'penjual@goumkm.id', '081298765432', hashPassword('penjual123'), 'penjual').lastInsertRowid);
  const seller2 = Number(insUser.run('Dapur Cikupa', 'dapurcikupa@goumkm.id', '081300011122', hashPassword('penjual123'), 'penjual').lastInsertRowid);
  const seller3 = Number(insUser.run('Kedai Binong', 'kedaibinong@goumkm.id', '081300033344', hashPassword('penjual123'), 'penjual').lastInsertRowid);
  const seller4 = Number(insUser.run('Dapur Paramount', 'dapurparamount@goumkm.id', '081300055566', hashPassword('penjual123'), 'penjual').lastInsertRowid);

  const insStore = db.prepare('INSERT INTO stores (owner_id,location_id,name,description,address) VALUES (?,?,?,?,?)');
  const sari = Number(insStore.run(penjualId, locId['Sudirman Indah Tigaraksa'], 'Toko Sari Rasa', 'Makanan rumahan khas Tangerang', 'Blok E3, Perumahan Sudirman Indah, Tigaraksa').lastInsertRowid);
  const cikupa = Number(insStore.run(seller2, locId['Kuliner Cikupa'], 'Dapur Cikupa', 'Makanan rumahan & jajanan', 'Kawasan Kuliner Cikupa').lastInsertRowid);
  const binong = Number(insStore.run(seller3, locId['Permata Culinary Binong'], 'Kedai Binong', 'Bakso & jajanan malam', 'Permata Culinary, Binong, Curug').lastInsertRowid);
  const paramount = Number(insStore.run(seller4, locId['Pasar Modern Paramount'], 'Dapur Paramount', 'Sarapan & jajanan pasar', 'Pasar Modern Paramount, Gading Serpong').lastInsertRowid);
  const serpong = Number(insStore.run(seller4, locId['Gading Serpong'], 'Dapur Serpong', 'Aneka makanan & minuman', 'Gading Serpong, Kelapa Dua').lastInsertRowid);

  const insProd = db.prepare('INSERT INTO products (store_id,name,description,category,price,emoji) VALUES (?,?,?,?,?,?)');
  const products = [
    [sari, 'Nasi Uduk Komplit', 'Nasi gurih, ayam, telur & sambal', 'Makanan', 18000, '🍛'],
    [sari, 'Ayam Geprek Sambal Bawang', 'Ayam crispy digeprek sambal bawang pedas', 'Makanan', 16000, '🍗'],
    [sari, 'Es Teh Manis', 'Teh melati diseduh segar', 'Minuman', 5000, '🧋'],
    [sari, 'Klepon Gula Aren', 'Jajanan tradisional • 1 porsi', 'Jajanan', 12000, '🍡'],
    [cikupa, 'Nasi Liwet Sunda', 'Nasi liwet, ikan asin, lalapan & sambal', 'Makanan', 20000, '🍚'],
    [cikupa, 'Bakso Hangat', 'Bakso kuah • 1 mangkuk', 'Makanan', 15000, '🍜'],
    [cikupa, 'Es Kopi Susu', 'Kopi susu gula aren', 'Minuman', 13000, '☕'],
    [binong, 'Bakso Hangat', 'Bakso kuah • 1 mangkuk', 'Makanan', 15000, '🍜'],
    [binong, 'Sate Taichan', 'Sate ayam sambal taichan • 10 tusuk', 'Jajanan', 22000, '🍢'],
    [binong, 'Klepon Gula Aren', 'Jajanan tradisional • 1 porsi', 'Jajanan', 12000, '🍡'],
    [paramount, 'Bubur Ayam Jakarta', 'Bubur ayam lengkap dengan sate usus', 'Makanan', 15000, '🥣'],
    [paramount, 'Kue Cubit', 'Kue cubit setengah matang • 1 porsi', 'Jajanan', 10000, '🧁'],
    [serpong, 'Mie Ayam Jamur', 'Mie ayam dengan topping jamur', 'Makanan', 19000, '🍝'],
    [serpong, 'Es Jeruk Peras', 'Jeruk peras segar', 'Minuman', 8000, '🍊'],
  ];
  const prodId = products.map(p => Number(insProd.run(...p).lastInsertRowid));

  // Pesanan contoh untuk dashboard/keuangan penjual demo
  const insOrder = db.prepare('INSERT INTO orders (buyer_id,store_id,pickup_code,status,total,created_at,updated_at) VALUES (?,?,?,?,?,?,?)');
  const insItem = db.prepare('INSERT INTO order_items (order_id,product_id,name,price,qty) VALUES (?,?,?,?,?)');
  const insPay = db.prepare('INSERT INTO payments (order_id,method,amount,status,reference,created_at,paid_at) VALUES (?,?,?,?,?,?,?)');
  const contoh = [
    { daysAgo: 0, items: [[0, 2], [2, 2]], method: 'QRIS', status: 'selesai' },
    { daysAgo: 0, items: [[1, 1], [3, 1]], method: 'DANA', status: 'siap_diambil' },
    { daysAgo: 2, items: [[0, 3]], method: 'GoPay', status: 'selesai' },
    { daysAgo: 5, items: [[1, 2], [2, 2]], method: 'QRIS', status: 'selesai' },
    { daysAgo: 12, items: [[0, 2], [3, 2]], method: 'VA_BCA', status: 'selesai' },
    { daysAgo: 20, items: [[0, 4], [2, 4]], method: 'QRIS', status: 'selesai' },
  ];
  contoh.forEach((c, i) => {
    const d = new Date(Date.now() - c.daysAgo * 86400000);
    const ts = d.toISOString().slice(0, 19).replace('T', ' ');
    const total = c.items.reduce((s, [pi, qty]) => s + products[pi][4] * qty, 0);
    const oid = Number(insOrder.run(pembeliId, sari, 'GU-' + (1001 + i), c.status, total, ts, ts).lastInsertRowid);
    for (const [pi, qty] of c.items) insItem.run(oid, prodId[pi], products[pi][1], products[pi][4], qty);
    insPay.run(oid, c.method, total, 'berhasil', 'REF' + (900000 + i), ts, ts);
  });
  console.log('Database dibuat & data awal (seed) dimasukkan.');
}
seed();

// ---------- HTTP helpers ----------
function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(body);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', c => { data += c; if (data.length > 1e6) req.destroy(); });
    req.on('end', () => { try { resolve(data ? JSON.parse(data) : {}); } catch { reject(new Error('JSON tidak valid')); } });
    req.on('error', reject);
  });
}
function authUser(req) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  if (!token) return null;
  return db.prepare(`SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=?`).get(token) || null;
}
function publicUser(u) { return { id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role }; }
function sellerStore(userId) { return db.prepare('SELECT * FROM stores WHERE owner_id=? ORDER BY id LIMIT 1').get(userId); }
function orderDetail(order) {
  const items = db.prepare('SELECT * FROM order_items WHERE order_id=?').all(order.id);
  const payment = db.prepare('SELECT * FROM payments WHERE order_id=? ORDER BY id DESC LIMIT 1').get(order.id);
  const store = db.prepare('SELECT id,name,address FROM stores WHERE id=?').get(order.store_id);
  const buyer = db.prepare('SELECT id,name,phone FROM users WHERE id=?').get(order.buyer_id);
  return { ...order, items, payment, store, buyer };
}
const PAYMENT_METHODS = ['QRIS', 'DANA', 'GoPay', 'VA_BCA', 'VA_BNI'];

// ---------- API ----------
async function handleApi(req, res, url) {
  const p = url.pathname;
  const method = req.method;
  const seg = p.split('/').filter(Boolean); // ['api', ...]
  const user = authUser(req);
  const needAuth = () => { if (!user) { sendJson(res, 401, { error: 'Silakan login dulu' }); return false; } return true; };
  const needSeller = () => {
    if (!needAuth()) return null;
    if (user.role !== 'penjual') { sendJson(res, 403, { error: 'Hanya penjual' }); return null; }
    const store = sellerStore(user.id);
    if (!store) { sendJson(res, 404, { error: 'Toko belum dibuat' }); return null; }
    return store;
  };

  // Auth
  if (p === '/api/register' && method === 'POST') {
    const b = await readBody(req);
    if (!b.name || !b.email || !b.password) return sendJson(res, 400, { error: 'Nama, email, dan password wajib diisi' });
    if (!['pembeli', 'penjual'].includes(b.role)) return sendJson(res, 400, { error: 'Peran harus pembeli atau penjual' });
    if (db.prepare('SELECT id FROM users WHERE email=?').get(b.email)) return sendJson(res, 409, { error: 'Email sudah terdaftar' });
    const uid = Number(db.prepare('INSERT INTO users (name,email,phone,password_hash,role) VALUES (?,?,?,?,?)')
      .run(b.name, b.email, b.phone || null, hashPassword(b.password), b.role).lastInsertRowid);
    if (b.role === 'penjual') {
      db.prepare('INSERT INTO stores (owner_id,location_id,name,description,address) VALUES (?,?,?,?,?)')
        .run(uid, b.locationId || null, b.storeName || ('Toko ' + b.name), b.storeDescription || '', b.address || '');
    }
    const token = crypto.randomBytes(32).toString('hex');
    db.prepare('INSERT INTO sessions (token,user_id) VALUES (?,?)').run(token, uid);
    return sendJson(res, 201, { token, user: publicUser(db.prepare('SELECT * FROM users WHERE id=?').get(uid)) });
  }
  if (p === '/api/login' && method === 'POST') {
    const b = await readBody(req);
    const u = db.prepare('SELECT * FROM users WHERE email=?').get(b.email || '');
    if (!u || !verifyPassword(b.password || '', u.password_hash)) return sendJson(res, 401, { error: 'Email atau password salah' });
    const token = crypto.randomBytes(32).toString('hex');
    db.prepare('INSERT INTO sessions (token,user_id) VALUES (?,?)').run(token, u.id);
    return sendJson(res, 200, { token, user: publicUser(u) });
  }
  if (p === '/api/me' && method === 'GET') {
    if (!needAuth()) return;
    const store = user.role === 'penjual' ? sellerStore(user.id) : null;
    return sendJson(res, 200, { user: publicUser(user), store });
  }
  if (p === '/api/logout' && method === 'POST') {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    db.prepare('DELETE FROM sessions WHERE token=?').run(token);
    return sendJson(res, 200, { ok: true });
  }

  // Produk & lokasi (publik)
  if (p === '/api/products' && method === 'GET') {
    const q = '%' + (url.searchParams.get('q') || '') + '%';
    const cat = url.searchParams.get('category') || '';
    const rows = db.prepare(`SELECT pr.*, s.name store_name, l.name location_name, l.region
      FROM products pr JOIN stores s ON s.id=pr.store_id LEFT JOIN locations l ON l.id=s.location_id
      WHERE (pr.name LIKE ? OR s.name LIKE ?) AND (?='' OR pr.category=?)
      ORDER BY pr.is_available DESC, pr.id`).all(q, q, cat, cat);
    let favs = new Set();
    if (user) favs = new Set(db.prepare('SELECT product_id FROM favorites WHERE user_id=?').all(user.id).map(r => r.product_id));
    return sendJson(res, 200, rows.map(r => ({ ...r, is_favorite: favs.has(r.id) })));
  }
  if (seg[1] === 'products' && seg[2] && method === 'GET') {
    const row = db.prepare(`SELECT pr.*, s.name store_name, s.address store_address, l.name location_name, l.region
      FROM products pr JOIN stores s ON s.id=pr.store_id LEFT JOIN locations l ON l.id=s.location_id WHERE pr.id=?`).get(seg[2]);
    if (!row) return sendJson(res, 404, { error: 'Produk tidak ditemukan' });
    row.is_favorite = user ? !!db.prepare('SELECT 1 FROM favorites WHERE user_id=? AND product_id=?').get(user.id, seg[2]) : false;
    return sendJson(res, 200, row);
  }
  if (p === '/api/locations' && method === 'GET') {
    const region = url.searchParams.get('region') || '';
    const cat = url.searchParams.get('category') || '';
    const q = '%' + (url.searchParams.get('q') || '') + '%';
    const rows = db.prepare(`SELECT l.*, (SELECT COUNT(*) FROM stores s WHERE s.location_id=l.id) store_count
      FROM locations l WHERE (?='' OR l.region=?) AND (?='' OR l.category=?) AND l.name LIKE ?
      ORDER BY l.region, l.name`).all(region, region, cat, cat, q);
    const regions = db.prepare('SELECT DISTINCT region FROM locations ORDER BY region').all().map(r => r.region);
    return sendJson(res, 200, { locations: rows, regions });
  }
  if (seg[1] === 'locations' && seg[2] && method === 'GET') {
    const loc = db.prepare('SELECT * FROM locations WHERE id=?').get(seg[2]);
    if (!loc) return sendJson(res, 404, { error: 'Lokasi tidak ditemukan' });
    const stores = db.prepare('SELECT * FROM stores WHERE location_id=?').all(seg[2]);
    for (const s of stores) s.products = db.prepare('SELECT * FROM products WHERE store_id=? ORDER BY id').all(s.id);
    return sendJson(res, 200, { ...loc, stores, maps_url: 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(loc.maps_query) });
  }

  // Favorit
  if (p === '/api/favorites' && method === 'GET') {
    if (!needAuth()) return;
    const rows = db.prepare(`SELECT pr.*, s.name store_name FROM favorites f
      JOIN products pr ON pr.id=f.product_id JOIN stores s ON s.id=pr.store_id WHERE f.user_id=?`).all(user.id);
    return sendJson(res, 200, rows.map(r => ({ ...r, is_favorite: true })));
  }
  if (seg[1] === 'favorites' && seg[2] && (method === 'POST' || method === 'DELETE')) {
    if (!needAuth()) return;
    if (method === 'POST') db.prepare('INSERT OR IGNORE INTO favorites (user_id,product_id) VALUES (?,?)').run(user.id, seg[2]);
    else db.prepare('DELETE FROM favorites WHERE user_id=? AND product_id=?').run(user.id, seg[2]);
    return sendJson(res, 200, { ok: true, is_favorite: method === 'POST' });
  }

  // Pesanan pembeli
  if (p === '/api/orders' && method === 'POST') {
    if (!needAuth()) return;
    const b = await readBody(req);
    if (!Array.isArray(b.items) || !b.items.length) return sendJson(res, 400, { error: 'Keranjang kosong' });
    if (!PAYMENT_METHODS.includes(b.paymentMethod)) return sendJson(res, 400, { error: 'Metode pembayaran tidak valid' });
    let storeId = null, total = 0; const lines = [];
    for (const it of b.items) {
      const prod = db.prepare('SELECT * FROM products WHERE id=?').get(it.productId);
      if (!prod) return sendJson(res, 404, { error: 'Produk tidak ditemukan' });
      if (!prod.is_available) return sendJson(res, 400, { error: prod.name + ' sedang habis' });
      if (storeId === null) storeId = prod.store_id;
      if (prod.store_id !== storeId) return sendJson(res, 400, { error: 'Satu pesanan hanya untuk satu toko. Pisahkan keranjang per toko.' });
      const qty = Math.max(1, parseInt(it.qty) || 1);
      total += prod.price * qty; lines.push({ prod, qty });
    }
    const pickup = 'GU-' + Math.floor(1000 + Math.random() * 9000);
    const oid = Number(db.prepare('INSERT INTO orders (buyer_id,store_id,pickup_code,status,total,note) VALUES (?,?,?,?,?,?)')
      .run(user.id, storeId, pickup, 'baru', total, b.note || null).lastInsertRowid);
    for (const { prod, qty } of lines)
      db.prepare('INSERT INTO order_items (order_id,product_id,name,price,qty) VALUES (?,?,?,?,?)').run(oid, prod.id, prod.name, prod.price, qty);
    let reference = null;
    if (b.paymentMethod === 'VA_BCA') reference = '3901 ' + String(user.phone || '081200000000').replace(/\D/g, '').padEnd(12, '0').slice(0, 12);
    if (b.paymentMethod === 'VA_BNI') reference = '8808 ' + String(user.phone || '081200000000').replace(/\D/g, '').padEnd(12, '0').slice(0, 12);
    db.prepare('INSERT INTO payments (order_id,method,amount,status,reference) VALUES (?,?,?,?,?)')
      .run(oid, b.paymentMethod, total, 'pending', reference);
    return sendJson(res, 201, orderDetail(db.prepare('SELECT * FROM orders WHERE id=?').get(oid)));
  }
  if (seg[1] === 'orders' && seg[2] && seg[3] === 'pay' && method === 'POST') {
    if (!needAuth()) return;
    const order = db.prepare('SELECT * FROM orders WHERE id=? AND buyer_id=?').get(seg[2], user.id);
    if (!order) return sendJson(res, 404, { error: 'Pesanan tidak ditemukan' });
    const pay = db.prepare('SELECT * FROM payments WHERE order_id=? ORDER BY id DESC LIMIT 1').get(order.id);
    if (!pay || pay.status !== 'pending') return sendJson(res, 400, { error: 'Pembayaran sudah diproses' });
    // Simulasi pembayaran: selalu berhasil
    db.prepare("UPDATE payments SET status='berhasil', paid_at=? WHERE id=?").run(now(), pay.id);
    db.prepare("UPDATE orders SET status='diproses', updated_at=? WHERE id=?").run(now(), order.id);
    return sendJson(res, 200, orderDetail(db.prepare('SELECT * FROM orders WHERE id=?').get(order.id)));
  }
  if (p === '/api/orders' && method === 'GET') {
    if (!needAuth()) return;
    const rows = db.prepare('SELECT * FROM orders WHERE buyer_id=? ORDER BY id DESC').all(user.id);
    return sendJson(res, 200, rows.map(orderDetail));
  }
  if (seg[1] === 'orders' && seg[2] && method === 'GET') {
    if (!needAuth()) return;
    const order = db.prepare('SELECT * FROM orders WHERE id=? AND buyer_id=?').get(seg[2], user.id);
    if (!order) return sendJson(res, 404, { error: 'Pesanan tidak ditemukan' });
    return sendJson(res, 200, orderDetail(order));
  }

  // Penjual
  if (p === '/api/seller/dashboard' && method === 'GET') {
    const store = needSeller(); if (!store) return;
    const sum = cond => db.prepare(`SELECT COALESCE(SUM(o.total),0) total, COUNT(*) n FROM orders o
      JOIN payments pay ON pay.order_id=o.id AND pay.status='berhasil'
      WHERE o.store_id=? AND o.status!='ditolak' AND ${cond}`).get(store.id);
    const today = sum("date(o.created_at)=date('now','localtime')");
    const week = sum("o.created_at >= datetime('now','localtime','-7 days')");
    const month = sum("o.created_at >= datetime('now','localtime','-30 days')");
    const all = sum('1=1');
    const withdrawn = db.prepare('SELECT COALESCE(SUM(amount),0) total FROM withdrawals WHERE seller_id=?').get(user.id).total;
    const incoming = db.prepare("SELECT COUNT(*) n FROM orders WHERE store_id=? AND status IN ('baru','diproses')").get(store.id).n;
    return sendJson(res, 200, { store, today, week, month, balance: all.total - withdrawn, totalRevenue: all.total, incomingOrders: incoming });
  }
  if (p === '/api/seller/products' && method === 'GET') {
    const store = needSeller(); if (!store) return;
    return sendJson(res, 200, db.prepare('SELECT * FROM products WHERE store_id=? ORDER BY id DESC').all(store.id));
  }
  if (p === '/api/seller/products' && method === 'POST') {
    const store = needSeller(); if (!store) return;
    const b = await readBody(req);
    if (!b.name || !b.price) return sendJson(res, 400, { error: 'Nama dan harga wajib diisi' });
    const id = Number(db.prepare('INSERT INTO products (store_id,name,description,category,price,emoji,is_available) VALUES (?,?,?,?,?,?,?)')
      .run(store.id, b.name, b.description || '', b.category || 'Makanan', parseInt(b.price), b.emoji || '🍽️', b.is_available === false ? 0 : 1).lastInsertRowid);
    return sendJson(res, 201, db.prepare('SELECT * FROM products WHERE id=?').get(id));
  }
  if (seg[1] === 'seller' && seg[2] === 'products' && seg[3] && (method === 'PUT' || method === 'DELETE')) {
    const store = needSeller(); if (!store) return;
    const prod = db.prepare('SELECT * FROM products WHERE id=? AND store_id=?').get(seg[3], store.id);
    if (!prod) return sendJson(res, 404, { error: 'Produk tidak ditemukan' });
    if (method === 'DELETE') { db.prepare('DELETE FROM products WHERE id=?').run(seg[3]); return sendJson(res, 200, { ok: true }); }
    const b = await readBody(req);
    db.prepare('UPDATE products SET name=?,description=?,category=?,price=?,emoji=?,is_available=? WHERE id=?')
      .run(b.name ?? prod.name, b.description ?? prod.description, b.category ?? prod.category,
        b.price !== undefined ? parseInt(b.price) : prod.price, b.emoji ?? prod.emoji,
        b.is_available !== undefined ? (b.is_available ? 1 : 0) : prod.is_available, seg[3]);
    return sendJson(res, 200, db.prepare('SELECT * FROM products WHERE id=?').get(seg[3]));
  }
  if (p === '/api/seller/orders' && method === 'GET') {
    const store = needSeller(); if (!store) return;
    const rows = db.prepare('SELECT * FROM orders WHERE store_id=? ORDER BY id DESC').all(store.id);
    return sendJson(res, 200, rows.map(orderDetail));
  }
  if (seg[1] === 'seller' && seg[2] === 'orders' && seg[3] && seg[4] === 'status' && method === 'PATCH') {
    const store = needSeller(); if (!store) return;
    const b = await readBody(req);
    if (!['diproses', 'siap_diambil', 'selesai', 'ditolak'].includes(b.status)) return sendJson(res, 400, { error: 'Status tidak valid' });
    const order = db.prepare('SELECT * FROM orders WHERE id=? AND store_id=?').get(seg[3], store.id);
    if (!order) return sendJson(res, 404, { error: 'Pesanan tidak ditemukan' });
    db.prepare('UPDATE orders SET status=?, updated_at=? WHERE id=?').run(b.status, now(), seg[3]);
    return sendJson(res, 200, orderDetail(db.prepare('SELECT * FROM orders WHERE id=?').get(seg[3])));
  }
  if (p === '/api/seller/finance' && method === 'GET') {
    const store = needSeller(); if (!store) return;
    const period = url.searchParams.get('period') || 'bulan';
    const cond = period === 'hari' ? "date(o.created_at)=date('now','localtime')"
      : period === 'minggu' ? "o.created_at >= datetime('now','localtime','-7 days')"
      : "o.created_at >= datetime('now','localtime','-30 days')";
    const rows = db.prepare(`SELECT o.*, pay.method payment_method, pay.status payment_status FROM orders o
      JOIN payments pay ON pay.order_id=o.id WHERE o.store_id=? AND ${cond} ORDER BY o.id DESC`).all(store.id);
    const paid = rows.filter(r => r.payment_status === 'berhasil' && r.status !== 'ditolak');
    const byMethod = {};
    for (const r of paid) { byMethod[r.payment_method] = byMethod[r.payment_method] || { total: 0, n: 0 }; byMethod[r.payment_method].total += r.total; byMethod[r.payment_method].n++; }
    const withdrawn = db.prepare('SELECT COALESCE(SUM(amount),0) total FROM withdrawals WHERE seller_id=?').get(user.id).total;
    const allRevenue = db.prepare(`SELECT COALESCE(SUM(o.total),0) total FROM orders o JOIN payments pay ON pay.order_id=o.id AND pay.status='berhasil'
      WHERE o.store_id=? AND o.status!='ditolak'`).get(store.id).total;
    return sendJson(res, 200, {
      period, total: paid.reduce((s, r) => s + r.total, 0), orderCount: paid.length,
      byMethod, transactions: rows.map(orderDetail), balance: allRevenue - withdrawn,
      withdrawals: db.prepare('SELECT * FROM withdrawals WHERE seller_id=? ORDER BY id DESC').all(user.id),
    });
  }
  if (p === '/api/seller/withdrawals' && method === 'POST') {
    const store = needSeller(); if (!store) return;
    const b = await readBody(req);
    if (!['DANA', 'GoPay', 'Transfer Bank'].includes(b.method)) return sendJson(res, 400, { error: 'Metode tarik saldo tidak valid' });
    const amount = parseInt(b.amount);
    if (!amount || amount <= 0) return sendJson(res, 400, { error: 'Nominal tidak valid' });
    if (!b.destination) return sendJson(res, 400, { error: 'Tujuan penarikan wajib diisi' });
    const revenue = db.prepare(`SELECT COALESCE(SUM(o.total),0) total FROM orders o JOIN payments pay ON pay.order_id=o.id AND pay.status='berhasil'
      WHERE o.store_id=? AND o.status!='ditolak'`).get(store.id).total;
    const withdrawn = db.prepare('SELECT COALESCE(SUM(amount),0) total FROM withdrawals WHERE seller_id=?').get(user.id).total;
    const balance = revenue - withdrawn;
    if (amount > balance) return sendJson(res, 400, { error: 'Saldo tidak cukup. Saldo tersedia ' + rupiah(balance) });
    const id = Number(db.prepare('INSERT INTO withdrawals (seller_id,method,destination,amount) VALUES (?,?,?,?)')
      .run(user.id, b.method, b.destination, amount).lastInsertRowid);
    return sendJson(res, 201, { ...db.prepare('SELECT * FROM withdrawals WHERE id=?').get(id), balance: balance - amount });
  }

  return sendJson(res, 404, { error: 'Endpoint tidak ditemukan' });
}

// ---------- static files ----------
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname.startsWith('/api/')) return await handleApi(req, res, url);
    let file = url.pathname === '/' ? '/index.html' : url.pathname;
    const filePath = path.join(PUBLIC_DIR, path.normalize(file));
    if (!filePath.startsWith(PUBLIC_DIR) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      // SPA fallback
      const index = path.join(PUBLIC_DIR, 'index.html');
      res.writeHead(200, { 'Content-Type': MIME['.html'] });
      return res.end(fs.readFileSync(index));
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
    res.end(fs.readFileSync(filePath));
  } catch (e) {
    console.error(e);
    sendJson(res, 500, { error: 'Terjadi kesalahan di server' });
  }
});
server.listen(PORT, () => console.log(`Go UMKM berjalan di http://localhost:${PORT}`));
