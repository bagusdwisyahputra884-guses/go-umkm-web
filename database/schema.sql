-- ============================================================
-- Go UMKM - Skema Database (SQLite)
-- File ini hanya dokumentasi struktur database.
-- Database go-umkm.db dibuat otomatis oleh server.js saat
-- pertama kali dijalankan, lengkap dengan data awal (seed).
-- ============================================================

PRAGMA foreign_keys = ON;

-- Pengguna: pembeli dan penjual
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  phone         TEXT,
  password_hash TEXT NOT NULL,          -- hash scrypt: salt:hash
  role          TEXT NOT NULL CHECK (role IN ('pembeli', 'penjual')),
  created_at    TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- Toko UMKM milik penjual, berada di salah satu lokasi kuliner
CREATE TABLE IF NOT EXISTS stores (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id    INTEGER NOT NULL REFERENCES users(id),
  location_id INTEGER REFERENCES locations(id),
  name        TEXT NOT NULL,
  description TEXT,
  address     TEXT,
  is_open     INTEGER NOT NULL DEFAULT 1,
  created_at  TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- Kawasan/lokasi kuliner di Kabupaten Tangerang
CREATE TABLE IF NOT EXISTS locations (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT NOT NULL,
  region      TEXT NOT NULL,            -- kawasan, mis. 'Tigaraksa & Sekitarnya'
  category    TEXT,                     -- mis. 'Jajanan', 'Makanan', 'Minuman'
  description TEXT,
  rating      REAL,
  distance_km REAL,
  maps_query  TEXT                      -- kata kunci untuk rute Google Maps
);

-- Produk/menu yang dijual toko
CREATE TABLE IF NOT EXISTS products (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  store_id    INTEGER NOT NULL REFERENCES stores(id),
  name        TEXT NOT NULL,
  description TEXT,
  category    TEXT,                     -- 'Makanan', 'Minuman', 'Jajanan'
  price       INTEGER NOT NULL,         -- dalam rupiah
  emoji       TEXT,                     -- ikon ilustrasi produk
  is_available INTEGER NOT NULL DEFAULT 1,
  created_at  TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- Produk favorit pembeli
CREATE TABLE IF NOT EXISTS favorites (
  user_id    INTEGER NOT NULL REFERENCES users(id),
  product_id INTEGER NOT NULL REFERENCES products(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  PRIMARY KEY (user_id, product_id)
);

-- Pesanan pembeli ke satu toko (ambil sendiri / self-pickup)
CREATE TABLE IF NOT EXISTS orders (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  buyer_id    INTEGER NOT NULL REFERENCES users(id),
  store_id    INTEGER NOT NULL REFERENCES stores(id),
  pickup_code TEXT NOT NULL,            -- format GU-xxxx
  status      TEXT NOT NULL DEFAULT 'baru'
              CHECK (status IN ('baru','diproses','siap_diambil','selesai','ditolak')),
  total       INTEGER NOT NULL,
  note        TEXT,
  created_at  TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  updated_at  TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- Rincian item dalam pesanan
CREATE TABLE IF NOT EXISTS order_items (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id   INTEGER NOT NULL REFERENCES orders(id),
  product_id INTEGER NOT NULL REFERENCES products(id),
  name       TEXT NOT NULL,             -- nama produk saat dipesan
  price      INTEGER NOT NULL,          -- harga saat dipesan
  qty        INTEGER NOT NULL CHECK (qty > 0)
);

-- Pembayaran pesanan (simulasi QRIS/DANA/GoPay/VA)
CREATE TABLE IF NOT EXISTS payments (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id   INTEGER NOT NULL REFERENCES orders(id),
  method     TEXT NOT NULL CHECK (method IN ('QRIS','DANA','GoPay','VA_BCA','VA_BNI')),
  amount     INTEGER NOT NULL,
  status     TEXT NOT NULL DEFAULT 'pending'
             CHECK (status IN ('pending','berhasil','gagal')),
  reference  TEXT,                      -- nomor VA / referensi pembayaran
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  paid_at    TEXT
);

-- Penarikan saldo penjual
CREATE TABLE IF NOT EXISTS withdrawals (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  seller_id   INTEGER NOT NULL REFERENCES users(id),
  method      TEXT NOT NULL CHECK (method IN ('DANA','GoPay','Transfer Bank')),
  destination TEXT NOT NULL,            -- nomor HP / rekening tujuan (tersamar)
  amount      INTEGER NOT NULL CHECK (amount > 0),
  status      TEXT NOT NULL DEFAULT 'berhasil',
  created_at  TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- Sesi login (token)
CREATE TABLE IF NOT EXISTS sessions (
  token      TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);
