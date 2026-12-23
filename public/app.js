// Go UMKM - Frontend (vanilla JS)
const view = document.getElementById('view');
const state = {
  token: localStorage.getItem('token') || null,
  user: JSON.parse(localStorage.getItem('user') || 'null'),
  cart: JSON.parse(localStorage.getItem('cart') || '[]'), // {productId,name,price,emoji,storeId,storeName,qty}
  nav: 'beranda',
};
const rp = n => 'Rp' + Number(n).toLocaleString('id-ID');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.remove('hidden');
  setTimeout(() => t.classList.add('hidden'), 2600);
}
async function api(path, opts = {}) {
  const res = await fetch(path, {
    method: opts.method || 'GET',
    headers: { 'Content-Type': 'application/json', ...(state.token ? { Authorization: 'Bearer ' + state.token } : {}) },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Terjadi kesalahan');
  return data;
}
function saveCart() {
  localStorage.setItem('cart', JSON.stringify(state.cart));
  const n = state.cart.reduce((s, i) => s + i.qty, 0);
  const badge = document.getElementById('cart-badge');
  badge.textContent = n; badge.classList.toggle('hidden', n === 0);
}
function setNav(nav) {
  state.nav = nav;
  document.querySelectorAll('#bottomnav button').forEach(b => b.classList.toggle('active', b.dataset.nav === nav));
  document.getElementById('topbar-user').textContent = state.user ? 'Halo, ' + state.user.name.split(' ')[0] : '';
}
document.querySelectorAll('#bottomnav button').forEach(b => b.addEventListener('click', () => go(b.dataset.nav)));
function go(nav) {
  setNav(nav);
  ({ beranda: viewBeranda, kuliner: viewKuliner, pesanan: viewPesanan, keranjang: viewKeranjang, akun: viewAkun }[nav] || viewBeranda)();
  window.scrollTo(0, 0);
}
function needLogin() {
  view.innerHTML = `<div class="empty"><div class="big">🔐</div><p>Silakan login dulu untuk melanjutkan.</p>
    <br><button class="btn" onclick="viewAuth('login')">Login</button></div>`;
}
const STATUS_LABEL = { baru: 'Menunggu Pembayaran', diproses: 'Diproses', siap_diambil: 'Siap Diambil', selesai: 'Selesai', ditolak: 'Ditolak' };
const STATUS_TAG = { baru: 'gray', diproses: '', siap_diambil: 'green', selesai: 'green', ditolak: 'red' };

// ---------- Beranda ----------
let berandaCat = 'Semua';
async function viewBeranda() {
  view.innerHTML = `
    <div class="hero"><h1>Temukan UMKM di Sekitarmu</h1>
    <p>Pesan online, ambil sendiri di lokasi. Dukung UMKM kuliner Kabupaten Tangerang.</p></div>
    <input class="search" id="q" placeholder="🔍 Cari makanan, minuman, jajanan...">
    <div class="chips">${['Semua','Makanan','Minuman','Jajanan'].map(c =>
      `<button class="chip ${berandaCat===c?'active':''}" onclick="setCat('${c}')">${c}</button>`).join('')}</div>
    <h2>Produk UMKM</h2><div id="produk" class="grid"><p class="muted">Memuat...</p></div>`;
  const load = async () => {
    const q = document.getElementById('q').value;
    const cat = berandaCat === 'Semua' ? '' : berandaCat;
    const rows = await api(`/api/products?q=${encodeURIComponent(q)}&category=${cat}`);
    document.getElementById('produk').innerHTML = rows.length ? rows.map(p => `
      <div class="card" onclick="viewProduk(${p.id})">
        <div class="emoji">${p.emoji || '🍽️'}</div>
        <div class="row"><div class="name">${esc(p.name)}</div>
        <button class="fav-btn" onclick="event.stopPropagation();toggleFav(${p.id},this)">${p.is_favorite ? '❤️' : '🤍'}</button></div>
        <div class="store">${esc(p.store_name)} • ${esc(p.location_name || '')}</div>
        <div class="row"><span class="price">${rp(p.price)}</span>
        ${p.is_available ? `<button class="btn small" onclick="event.stopPropagation();addToCart(${p.id})">+ Keranjang</button>` : '<span class="tag red">Habis</span>'}</div>
      </div>`).join('') : '<p class="muted">Produk tidak ditemukan.</p>';
  };
  document.getElementById('q').addEventListener('input', () => load().catch(e => toast(e.message)));
  load().catch(e => toast(e.message));
}
function setCat(c) { berandaCat = c; viewBeranda(); }
async function toggleFav(id, btn) {
  if (!state.user) return needLogin();
  try {
    const isFav = btn.textContent === '❤️';
    await api('/api/favorites/' + id, { method: isFav ? 'DELETE' : 'POST' });
    btn.textContent = isFav ? '🤍' : '❤️';
    toast(isFav ? 'Dihapus dari favorit' : 'Ditambahkan ke favorit');
  } catch (e) { toast(e.message); }
}
async function viewProduk(id) {
  const p = await api('/api/products/' + id);
  view.innerHTML = `
    <button class="back" onclick="go('beranda')">← Kembali</button>
    <div class="detail-emoji">${p.emoji || '🍽️'}</div>
    <div class="row"><h1>${esc(p.name)}</h1>
    <button class="fav-btn" onclick="toggleFav(${p.id},this)">${p.is_favorite ? '❤️' : '🤍'}</button></div>
    <p class="muted">${esc(p.store_name)} • ${esc(p.location_name || '')}, ${esc(p.region || '')}</p>
    <p style="margin:12px 0">${esc(p.description || '')}</p>
    <div class="row" style="margin-bottom:18px"><span class="price" style="font-size:22px">${rp(p.price)}</span>
    ${p.is_available ? '<span class="tag green">Tersedia</span>' : '<span class="tag red">Habis</span>'}</div>
    <button class="btn" ${p.is_available ? '' : 'disabled'} onclick="addToCart(${p.id})">Tambah ke Keranjang</button>`;
}
async function addToCart(productId) {
  try {
    const p = await api('/api/products/' + productId);
    if (state.cart.length && state.cart[0].storeId !== p.store_id) {
      if (!confirm('Keranjang berisi produk dari toko lain. Kosongkan keranjang dan mulai dari toko ini?')) return;
      state.cart = [];
    }
    const item = state.cart.find(i => i.productId === p.id);
    if (item) item.qty++;
    else state.cart.push({ productId: p.id, name: p.name, price: p.price, emoji: p.emoji, storeId: p.store_id, storeName: p.store_name, qty: 1 });
    saveCart(); toast(p.name + ' masuk keranjang 🛒');
  } catch (e) { toast(e.message); }
}

// ---------- Kuliner ----------
let kulinerRegion = 'Semua', kulinerCat = 'Semua';
async function viewKuliner() {
  view.innerHTML = `<h1>Jelajahi Kuliner</h1><p class="muted">Kabupaten Tangerang • 18 lokasi dalam 6 kawasan</p>
    <input class="search" id="q" placeholder="🔍 Cari kawasan atau lokasi kuliner" style="margin-top:12px">
    <div class="chips" id="region-chips"></div>
    <div class="chips">${['Semua','Makanan','Minuman','Jajanan'].map(c =>
      `<button class="chip ${kulinerCat===c?'active':''}" onclick="kulinerCat='${c}';viewKuliner()">${c}</button>`).join('')}</div>
    <div id="lokasi" class="list"><p class="muted">Memuat...</p></div>`;
  const load = async () => {
    const q = document.getElementById('q').value;
    const params = new URLSearchParams({ q });
    if (kulinerRegion !== 'Semua') params.set('region', kulinerRegion);
    if (kulinerCat !== 'Semua') params.set('category', kulinerCat);
    const { locations, regions } = await api('/api/locations?' + params);
    document.getElementById('region-chips').innerHTML =
      ['Semua', ...regions].map(r => `<button class="chip ${kulinerRegion===r?'active':''}" onclick="kulinerRegion='${esc(r)}';viewKuliner()">${esc(r)}</button>`).join('');
    document.getElementById('lokasi').innerHTML = locations.length ? locations.map(l => `
      <div class="list-item" onclick="viewLokasi(${l.id})" style="cursor:pointer">
        <div class="row"><h3>${esc(l.name)}</h3><span class="tag">${esc(l.category || '')}</span></div>
        <p class="muted">${esc(l.region)} • ★ ${l.rating} • ${String(l.distance_km).replace('.', ',')} km</p>
        <p class="muted" style="margin-top:6px">${esc(l.description)}</p>
        <p class="muted" style="margin-top:6px">${l.store_count} UMKM terdaftar di Go UMKM</p>
      </div>`).join('') : '<p class="muted">Lokasi tidak ditemukan.</p>';
  };
  document.getElementById('q').addEventListener('input', () => load().catch(e => toast(e.message)));
  load().catch(e => toast(e.message));
}
async function viewLokasi(id) {
  const l = await api('/api/locations/' + id);
  view.innerHTML = `
    <button class="back" onclick="go('kuliner')">← Kembali</button>
    <div class="detail-emoji">📍</div>
    <h1>${esc(l.name)}</h1>
    <p class="muted">${esc(l.category || '')} • ★ ${l.rating} • ${String(l.distance_km).replace('.', ',')} km • ${esc(l.region)}, Kabupaten Tangerang</p>
    <h2>Tentang kawasan</h2><p>${esc(l.description)}</p>
    <br><a href="${l.maps_url}" target="_blank" rel="noopener"><button class="btn">🗺️ Buka Rute Google Maps</button></a>
    <h2>UMKM & Menu di Lokasi Ini</h2>
    ${l.stores.length ? l.stores.map(s => `
      <div class="list-item" style="margin-bottom:12px"><h3>${esc(s.name)}</h3>
      <p class="muted">${esc(s.description || '')}</p>
      <div class="list">${s.products.map(p => `
        <div class="row"><div>${p.emoji || '🍽️'} <b>${esc(p.name)}</b><div class="muted">${esc(p.description || '')}</div>
        <span class="price">${rp(p.price)}</span></div>
        ${p.is_available ? `<button class="btn small" onclick="addToCart(${p.id})">+ Keranjang</button>` : '<span class="tag red">Habis</span>'}
        </div>`).join('') || '<p class="muted">Belum ada menu.</p>'}</div></div>`).join('')
      : '<p class="muted">Belum ada UMKM terdaftar di lokasi ini. Jadilah penjual pertama!</p>'}`;
}

// ---------- Keranjang & Checkout ----------
function cartTotal() { return state.cart.reduce((s, i) => s + i.price * i.qty, 0); }
function viewKeranjang() {
  if (!state.cart.length) {
    view.innerHTML = `<h1>Keranjang</h1><div class="empty"><div class="big">🛒</div>
      <p>Keranjangmu masih kosong.</p><br><button class="btn" onclick="go('beranda')">Lihat Produk</button></div>`;
    return;
  }
  view.innerHTML = `<h1>Keranjang</h1><p class="muted">Toko: ${esc(state.cart[0].storeName)} • Ambil sendiri di lokasi</p>
    <div class="list">${state.cart.map((i, idx) => `
      <div class="list-item"><div class="row">
        <div>${i.emoji || '🍽️'} <b>${esc(i.name)}</b><div class="price">${rp(i.price)}</div></div>
        <div class="qty"><button onclick="changeQty(${idx},-1)">−</button><b>${i.qty}</b>
        <button onclick="changeQty(${idx},1)">+</button></div>
      </div></div>`).join('')}</div>
    <div class="total-bar"><div class="row"><span>Total</span><b class="price" style="font-size:18px">${rp(cartTotal())}</b></div>
    <br><button class="btn" onclick="viewCheckout()">Checkout</button></div>`;
}
function changeQty(idx, delta) {
  state.cart[idx].qty += delta;
  if (state.cart[idx].qty <= 0) state.cart.splice(idx, 1);
  saveCart(); viewKeranjang();
}
let payMethod = 'QRIS';
function viewCheckout() {
  if (!state.user) return needLogin();
  const methods = [['QRIS','📱 QRIS','Scan kode QR dari aplikasi pembayaran apa pun'],
    ['DANA','💙 DANA','Bayar lewat saldo DANA'], ['GoPay','💚 GoPay','Bayar lewat saldo GoPay'],
    ['VA_BCA','🏦 VA BCA','Transfer Virtual Account BCA'], ['VA_BNI','🏦 VA BNI','Transfer Virtual Account BNI']];
  view.innerHTML = `<button class="back" onclick="go('keranjang')">← Kembali</button>
    <h1>Checkout</h1><p class="muted">${esc(state.cart[0].storeName)} • Ambil sendiri (self-pickup)</p>
    <div class="list">${state.cart.map(i => `<div class="list-item"><div class="row">
      <span>${i.emoji || '🍽️'} ${esc(i.name)} × ${i.qty}</span><b>${rp(i.price * i.qty)}</b></div></div>`).join('')}</div>
    <h2>Pilih Metode Pembayaran</h2>
    ${methods.map(([m, label, desc]) => `<div class="method ${payMethod===m?'selected':''}" onclick="payMethod='${m}';viewCheckout()">
      <div class="radio"></div><div><b>${label}</b><div class="muted">${desc}</div></div></div>`).join('')}
    <label>Catatan untuk penjual (opsional)</label>
    <input id="note" placeholder="Mis. tidak pedas, ambil jam 12.00">
    <div class="total-bar"><div class="row"><span>Total bayar</span><b class="price" style="font-size:18px">${rp(cartTotal())}</b></div>
    <br><button class="btn" id="pay-btn" onclick="doCheckout()">Buat Pesanan & Bayar</button></div>`;
}
async function doCheckout() {
  const btn = document.getElementById('pay-btn'); btn.disabled = true; btn.textContent = 'Memproses...';
  try {
    const order = await api('/api/orders', { method: 'POST', body: {
      items: state.cart.map(i => ({ productId: i.productId, qty: i.qty })),
      paymentMethod: payMethod, note: document.getElementById('note').value } });
    state.cart = []; saveCart();
    viewPembayaran(order);
  } catch (e) { toast(e.message); btn.disabled = false; btn.textContent = 'Buat Pesanan & Bayar'; }
}
function viewPembayaran(order) {
  const p = order.payment;
  const instruksi = {
    QRIS: 'Scan kode QR berikut dengan aplikasi pembayaranmu (simulasi).',
    DANA: 'Kamu akan diarahkan ke aplikasi DANA untuk menyelesaikan pembayaran (simulasi).',
    GoPay: 'Kamu akan diarahkan ke aplikasi GoPay untuk menyelesaikan pembayaran (simulasi).',
    VA_BCA: 'Transfer ke Virtual Account BCA berikut (simulasi):',
    VA_BNI: 'Transfer ke Virtual Account BNI berikut (simulasi):',
  }[p.method];
  view.innerHTML = `<h1>Pembayaran ${esc(p.method.replace('_', ' '))}</h1>
    <p class="muted">${instruksi}</p>
    ${p.method === 'QRIS' ? '<div class="detail-emoji" style="font-size:110px">▦</div>' : ''}
    ${p.reference ? `<div class="pickup" style="font-size:22px">${esc(p.reference)}</div>` : ''}
    <div class="total-bar"><div class="row"><span>Total bayar</span><b class="price" style="font-size:18px">${rp(p.amount)}</b></div>
    <div class="row" style="margin-top:8px"><span>Kode pickup</span><b>${esc(order.pickup_code)}</b></div>
    <br><button class="btn" onclick="doPay(${order.id})">Saya Sudah Bayar</button>
    <br><br><button class="btn secondary" onclick="go('pesanan')">Bayar Nanti</button></div>`;
}
async function doPay(orderId) {
  try {
    const order = await api(`/api/orders/${orderId}/pay`, { method: 'POST' });
    view.innerHTML = `<div class="empty"><div class="big">✅</div><h1>Pembayaran Berhasil!</h1>
      <p class="muted">Pesananmu sedang diproses ${esc(order.store.name)}. Tunjukkan kode pickup ini saat mengambil pesanan:</p>
      <div class="pickup">${esc(order.pickup_code)}</div>
      <button class="btn" onclick="go('pesanan')">Lihat Pesanan Saya</button></div>`;
  } catch (e) { toast(e.message); }
}

// ---------- Pesanan ----------
async function viewPesanan() {
  if (!state.user) return needLogin();
  view.innerHTML = '<h1>Pesanan Saya</h1><p class="muted">Memuat...</p>';
  try {
    const orders = await api('/api/orders');
    view.innerHTML = `<h1>Pesanan Saya</h1>` + (orders.length ? `<div class="list">${orders.map(o => `
      <div class="list-item">
        <div class="row"><b>${esc(o.store.name)}</b><span class="tag ${STATUS_TAG[o.status]}">${STATUS_LABEL[o.status]}</span></div>
        <p class="muted">Kode pickup <b>${esc(o.pickup_code)}</b> • ${esc(o.created_at)}</p>
        <p class="muted">${o.items.map(i => esc(i.name) + ' ×' + i.qty).join(', ')}</p>
        <div class="row" style="margin-top:8px"><span class="muted">Bayar: ${esc(o.payment.method.replace('_',' '))} (${esc(o.payment.status)})</span>
        <b class="price">${rp(o.total)}</b></div>
        ${o.payment.status === 'pending' ? `<br><button class="btn small" onclick='viewPembayaran(${JSON.stringify(o).replace(/'/g, "&#39;")})'>Bayar Sekarang</button>` : ''}
      </div>`).join('')}</div>`
      : '<div class="empty"><div class="big">🧾</div><p>Belum ada pesanan.</p></div>');
  } catch (e) { toast(e.message); }
}

// ---------- Akun & Auth ----------
function viewAkun() {
  if (!state.user) return viewAuth('login');
  const u = state.user;
  view.innerHTML = `<h1>Akun Saya</h1>
    <div class="list-item" style="margin:12px 0"><h3>${esc(u.name)}</h3>
    <p class="muted">${esc(u.email)} • ${esc(u.phone || '-')}</p>
    <span class="tag" style="margin-top:8px">${u.role === 'penjual' ? 'Penjual UMKM' : 'Pembeli'}</span></div>
    ${u.role === 'penjual' ? `
      <div class="menu-link" onclick="viewDashboard()"><span>📊 Dashboard Penjual</span><span>›</span></div>
      <div class="menu-link" onclick="viewProdukSaya()"><span>🍽️ Kelola Produk</span><span>›</span></div>
      <div class="menu-link" onclick="viewPesananMasuk()"><span>📥 Pesanan Masuk</span><span>›</span></div>
      <div class="menu-link" onclick="viewKeuangan()"><span>💰 Keuangan & Tarik Saldo</span><span>›</span></div>` : ''}
    <div class="menu-link" onclick="viewFavorit()"><span>❤️ Produk Favorit</span><span>›</span></div>
    <div class="menu-link" onclick="go('pesanan')"><span>🧾 Pesanan Saya</span><span>›</span></div>
    <br><button class="btn danger" onclick="doLogout()">Keluar</button>`;
}
async function viewFavorit() {
  const rows = await api('/api/favorites');
  view.innerHTML = `<button class="back" onclick="go('akun')">← Kembali</button><h1>Produk Favorit</h1>` +
    (rows.length ? `<div class="grid">${rows.map(p => `
      <div class="card" onclick="viewProduk(${p.id})"><div class="emoji">${p.emoji || '🍽️'}</div>
      <div class="name">${esc(p.name)}</div><div class="store">${esc(p.store_name)}</div>
      <span class="price">${rp(p.price)}</span></div>`).join('')}</div>`
      : '<div class="empty"><div class="big">🤍</div><p>Belum ada produk favorit.</p></div>');
}
function viewAuth(mode) {
  const isLogin = mode === 'login';
  view.innerHTML = `<div class="hero"><h1>${isLogin ? 'Selamat datang kembali' : 'Buat akun Go UMKM'}</h1>
    <p>Temukan, pesan, dan dukung UMKM kuliner di sekitarmu.</p></div>
    <div class="form-card">
    ${isLogin ? '' : '<label>Nama lengkap</label><input id="f-name" placeholder="Nama kamu">'}
    <label>Email</label><input id="f-email" type="email" placeholder="email@contoh.id">
    ${isLogin ? '' : '<label>Nomor HP</label><input id="f-phone" placeholder="08xxxxxxxxxx">'}
    <label>Password</label><input id="f-password" type="password" placeholder="Password">
    ${isLogin ? '' : `<label>Daftar sebagai</label>
      <select id="f-role" onchange="document.getElementById('store-fields').style.display=this.value==='penjual'?'block':'none'">
      <option value="pembeli">Pembeli</option><option value="penjual">Penjual UMKM</option></select>
      <div id="store-fields" style="display:none">
      <label>Nama toko</label><input id="f-store" placeholder="Nama toko UMKM kamu">
      <label>Alamat toko</label><input id="f-address" placeholder="Alamat toko"></div>`}
    <button class="btn" onclick="doAuth('${mode}')">${isLogin ? 'Login' : 'Daftar'}</button>
    <p class="switch-link">${isLogin ? 'Belum punya akun? <a onclick="viewAuth(\'register\')">Daftar</a>'
      : 'Sudah punya akun? <a onclick="viewAuth(\'login\')">Login</a>'}</p>
    ${isLogin ? '<p class="switch-link">Akun demo — pembeli: pembeli@goumkm.id / pembeli123<br>penjual: penjual@goumkm.id / penjual123</p>' : ''}
    </div>`;
}
async function doAuth(mode) {
  try {
    const body = { email: document.getElementById('f-email').value, password: document.getElementById('f-password').value };
    if (mode === 'register') {
      body.name = document.getElementById('f-name').value;
      body.phone = document.getElementById('f-phone').value;
      body.role = document.getElementById('f-role').value;
      body.storeName = document.getElementById('f-store').value;
      body.address = document.getElementById('f-address').value;
    }
    const data = await api('/api/' + mode, { method: 'POST', body });
    state.token = data.token; state.user = data.user;
    localStorage.setItem('token', data.token); localStorage.setItem('user', JSON.stringify(data.user));
    toast('Halo, ' + data.user.name + '! 👋'); go('beranda');
  } catch (e) { toast(e.message); }
}
async function doLogout() {
  try { await api('/api/logout', { method: 'POST' }); } catch {}
  state.token = null; state.user = null;
  localStorage.removeItem('token'); localStorage.removeItem('user');
  toast('Sampai jumpa!'); go('beranda');
}

// ---------- Penjual ----------
async function viewDashboard() {
  view.innerHTML = '<h1>Dashboard Penjual</h1><p class="muted">Memuat...</p>';
  try {
    const d = await api('/api/seller/dashboard');
    view.innerHTML = `<button class="back" onclick="go('akun')">← Kembali</button>
      <h1>${esc(d.store.name)}</h1><p class="muted">${esc(d.store.address || '')}</p>
      <div class="hero" style="margin-top:14px"><p>Saldo tersedia</p><h1>${rp(d.balance)}</h1>
      <p>Total pendapatan ${rp(d.totalRevenue)} • ${d.incomingOrders} pesanan perlu diproses</p></div>
      <div class="stat-grid">
        <div class="stat"><div class="value">${rp(d.today.total)}</div><div class="label">Hari Ini<br>${d.today.n} pesanan</div></div>
        <div class="stat"><div class="value">${rp(d.week.total)}</div><div class="label">7 Hari<br>${d.week.n} pesanan</div></div>
        <div class="stat"><div class="value">${rp(d.month.total)}</div><div class="label">30 Hari<br>${d.month.n} pesanan</div></div>
      </div>
      <div class="menu-link" onclick="viewPesananMasuk()"><span>📥 Pesanan Masuk</span><span>›</span></div>
      <div class="menu-link" onclick="viewProdukSaya()"><span>🍽️ Kelola Produk</span><span>›</span></div>
      <div class="menu-link" onclick="viewKeuangan()"><span>💰 Keuangan & Tarik Saldo</span><span>›</span></div>`;
  } catch (e) { toast(e.message); }
}
async function viewProdukSaya() {
  const rows = await api('/api/seller/products');
  view.innerHTML = `<button class="back" onclick="go('akun')">← Kembali</button>
    <div class="row"><h1>Produk Saya</h1><button class="btn small" onclick="viewFormProduk()">+ Tambah</button></div>
    <div class="list">${rows.map(p => `<div class="list-item"><div class="row">
      <div>${p.emoji || '🍽️'} <b>${esc(p.name)}</b><div class="muted">${esc(p.category || '')}</div>
      <span class="price">${rp(p.price)}</span> ${p.is_available ? '<span class="tag green">Tersedia</span>' : '<span class="tag red">Habis</span>'}</div>
      <div style="display:flex;flex-direction:column;gap:6px">
        <button class="btn small secondary" onclick="viewFormProduk(${p.id})">Edit</button>
        <button class="btn small ${p.is_available ? 'danger' : ''}" onclick="toggleAvailable(${p.id},${p.is_available ? 0 : 1})">${p.is_available ? 'Tandai Habis' : 'Tandai Tersedia'}</button>
        <button class="btn small danger" onclick="hapusProduk(${p.id})">Hapus</button>
      </div></div></div>`).join('') || '<p class="muted">Belum ada produk.</p>'}</div>`;
}
async function viewFormProduk(id) {
  let p = { name: '', description: '', category: 'Makanan', price: '', emoji: '🍽️', is_available: 1 };
  if (id) p = await api('/api/products/' + id);
  view.innerHTML = `<button class="back" onclick="viewProdukSaya()">← Kembali</button>
    <h1>${id ? 'Edit' : 'Tambah'} Produk</h1><div class="form-card">
    <label>Nama produk</label><input id="p-name" value="${esc(p.name)}">
    <label>Deskripsi</label><input id="p-desc" value="${esc(p.description || '')}">
    <label>Kategori</label><select id="p-cat">${['Makanan','Minuman','Jajanan'].map(c =>
      `<option ${p.category===c?'selected':''}>${c}</option>`).join('')}</select>
    <label>Harga (Rp)</label><input id="p-price" type="number" value="${p.price}">
    <label>Emoji ikon</label><input id="p-emoji" value="${esc(p.emoji || '🍽️')}" maxlength="4">
    <button class="btn" onclick="simpanProduk(${id || 'null'})">Simpan Produk</button></div>`;
}
async function simpanProduk(id) {
  try {
    const body = { name: document.getElementById('p-name').value, description: document.getElementById('p-desc').value,
      category: document.getElementById('p-cat').value, price: document.getElementById('p-price').value,
      emoji: document.getElementById('p-emoji').value };
    await api(id ? '/api/seller/products/' + id : '/api/seller/products', { method: id ? 'PUT' : 'POST', body });
    toast('Produk tersimpan ✅'); viewProdukSaya();
  } catch (e) { toast(e.message); }
}
async function toggleAvailable(id, val) {
  try { await api('/api/seller/products/' + id, { method: 'PUT', body: { is_available: !!val } }); viewProdukSaya(); }
  catch (e) { toast(e.message); }
}
async function hapusProduk(id) {
  if (!confirm('Hapus produk ini?')) return;
  try { await api('/api/seller/products/' + id, { method: 'DELETE' }); toast('Produk dihapus'); viewProdukSaya(); }
  catch (e) { toast(e.message); }
}
async function viewPesananMasuk() {
  const orders = await api('/api/seller/orders');
  const next = { baru: [['diproses','Terima & Proses'],['ditolak','Tolak']],
    diproses: [['siap_diambil','Siap Diambil'],['ditolak','Tolak']],
    siap_diambil: [['selesai','Selesaikan']] };
  view.innerHTML = `<button class="back" onclick="go('akun')">← Kembali</button><h1>Pesanan Masuk</h1>` +
    (orders.length ? `<div class="list">${orders.map(o => `<div class="list-item">
      <div class="row"><b>${esc(o.buyer.name)}</b><span class="tag ${STATUS_TAG[o.status]}">${STATUS_LABEL[o.status]}</span></div>
      <p class="muted">Kode pickup <b>${esc(o.pickup_code)}</b> • ${esc(o.created_at)} • Bayar ${esc(o.payment.method.replace('_',' '))} (${esc(o.payment.status)})</p>
      <p class="muted">${o.items.map(i => esc(i.name) + ' ×' + i.qty).join(', ')}</p>
      ${o.note ? `<p class="muted">Catatan: ${esc(o.note)}</p>` : ''}
      <div class="row" style="margin-top:8px"><b class="price">${rp(o.total)}</b>
      <div style="display:flex;gap:6px">${(next[o.status] || []).map(([s, label]) =>
        `<button class="btn small ${s==='ditolak'?'danger':''}" onclick="ubahStatus(${o.id},'${s}')">${label}</button>`).join('')}</div></div>
      </div>`).join('')}</div>` : '<div class="empty"><div class="big">📥</div><p>Belum ada pesanan masuk.</p></div>');
}
async function ubahStatus(id, status) {
  try { await api(`/api/seller/orders/${id}/status`, { method: 'PATCH', body: { status } });
    toast('Status pesanan: ' + STATUS_LABEL[status]); viewPesananMasuk(); }
  catch (e) { toast(e.message); }
}
let keuanganPeriod = 'hari';
async function viewKeuangan() {
  view.innerHTML = '<h1>Keuangan Toko</h1><p class="muted">Memuat...</p>';
  try {
    const d = await api('/api/seller/finance?period=' + keuanganPeriod);
    const methodLabel = { QRIS: 'QRIS', DANA: 'DANA', GoPay: 'GoPay', VA_BCA: 'VA BCA', VA_BNI: 'VA BNI' };
    view.innerHTML = `<button class="back" onclick="go('akun')">← Kembali</button><h1>Keuangan Toko</h1>
      <div class="tabs">${[['hari','Hari Ini'],['minggu','Minggu Ini'],['bulan','Bulan Ini']].map(([p, label]) =>
        `<button class="${keuanganPeriod===p?'active':''}" onclick="keuanganPeriod='${p}';viewKeuangan()">${label}</button>`).join('')}</div>
      <div class="hero"><p>Pendapatan periode ini</p><h1>${rp(d.total)}</h1><p>${d.orderCount} pesanan terbayar</p></div>
      <div class="stat-grid">${Object.entries(d.byMethod).map(([m, v]) =>
        `<div class="stat"><div class="value">${rp(v.total)}</div><div class="label">${methodLabel[m] || m}<br>${v.n} pesanan</div></div>`).join('')
        || '<p class="muted">Belum ada transaksi pada periode ini.</p>'}</div>
      <div class="list-item"><div class="row"><span>Saldo tersedia untuk ditarik</span><b class="price">${rp(d.balance)}</b></div>
      <br><button class="btn" onclick="viewTarikSaldo(${d.balance})">Tarik Saldo</button></div>
      <h2>Riwayat Transaksi</h2>
      <div class="list">${d.transactions.map(o => `<div class="list-item"><div class="row">
        <div><b>${esc(o.pickup_code)}</b> <span class="tag ${STATUS_TAG[o.status]}">${STATUS_LABEL[o.status]}</span>
        <div class="muted">${esc(o.created_at)} • ${esc(o.payment.method.replace('_',' '))} (${esc(o.payment.status)})</div></div>
        <b class="price">${rp(o.total)}</b></div></div>`).join('') || '<p class="muted">Belum ada transaksi.</p>'}</div>
      <h2>Riwayat Penarikan</h2>
      <div class="list">${d.withdrawals.map(w => `<div class="list-item"><div class="row">
        <div><b>${esc(w.method)}</b><div class="muted">${esc(w.destination)} • ${esc(w.created_at)}</div></div>
        <b>${rp(w.amount)}</b></div></div>`).join('') || '<p class="muted">Belum ada penarikan.</p>'}</div>`;
  } catch (e) { toast(e.message); }
}
let tarikMethod = 'DANA';
function viewTarikSaldo(balance) {
  const methods = [['DANA','💙 DANA','Nomor HP DANA'], ['GoPay','💚 GoPay','Nomor HP GoPay'],
    ['Transfer Bank','🏦 Transfer Bank','Nomor rekening bank']];
  view.innerHTML = `<button class="back" onclick="viewKeuangan()">← Kembali</button><h1>Tarik Saldo</h1>
    <div class="hero"><p>Saldo tersedia</p><h1>${rp(balance)}</h1></div>
    <h2>Metode Penarikan</h2>
    ${methods.map(([m, label]) => `<div class="method ${tarikMethod===m?'selected':''}" onclick="tarikMethod='${m}';viewTarikSaldo(${balance})">
      <div class="radio"></div><b>${label}</b></div>`).join('')}
    <label>${methods.find(m => m[0] === tarikMethod)[2]}</label>
    <input id="w-dest" placeholder="0812xxxxxxxx">
    <label>Nominal penarikan (Rp)</label>
    <input id="w-amount" type="number" placeholder="50000">
    <button class="btn secondary" onclick="document.getElementById('w-amount').value=${balance}">Tarik Maksimal</button>
    <br><br><button class="btn" onclick="doTarik()">Tarik Saldo Sekarang</button>`;
}
async function doTarik() {
  try {
    const w = await api('/api/seller/withdrawals', { method: 'POST', body: {
      method: tarikMethod, destination: document.getElementById('w-dest').value,
      amount: document.getElementById('w-amount').value } });
    view.innerHTML = `<div class="empty"><div class="big">✅</div><h1>Penarikan Berhasil!</h1>
      <p class="muted">${rp(w.amount)} akan masuk ke ${esc(w.method)} ${esc(w.destination)}.<br>
      Sisa saldo: <b>${rp(w.balance)}</b></p><br>
      <button class="btn" onclick="viewKeuangan()">Kembali ke Keuangan</button></div>`;
  } catch (e) { toast(e.message); }
}

// ---------- init ----------
saveCart();
go('beranda');
