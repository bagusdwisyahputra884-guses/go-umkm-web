# Go UMKM — Website

Implementasi website asli dari desain Figma **Go UMKM**: platform pemesanan online ambil sendiri (*self-pickup*) dan informasi kawasan kuliner UMKM di Kabupaten Tangerang.

Dibuat dengan **Node.js tanpa dependency eksternal** — tidak perlu `npm install`. Database memakai **SQLite** bawaan Node (`node:sqlite`), file `go-umkm.db` dibuat dan diisi data awal otomatis saat server pertama kali dijalankan.

## Cara Menjalankan di VS Code

1. Buka folder `go-umkm-web` di VS Code (**File → Open Folder**).
2. Buka terminal di VS Code (**Terminal → New Terminal**, atau `` Ctrl+` ``).
3. Pastikan Node.js versi 22.5 ke atas terpasang (cek dengan `node --version`).
4. Jalankan server:

   ```bash
   npm start
   ```

   atau langsung:

   ```bash
   node server.js
   ```

5. Buka browser ke **http://localhost:3000**.
6. Untuk menghentikan server, tekan `Ctrl+C` di terminal.

> Mode pengembangan (server otomatis restart saat file diubah): `npm run dev`

## Akun Demo

| Peran   | Email             | Password     |
|---------|-------------------|--------------|
| Pembeli | pembeli@goumkm.id | `pembeli123` |
| Penjual | penjual@goumkm.id | `penjual123` |

Akun penjual demo adalah pemilik **Toko Sari Rasa** dan sudah memiliki contoh pesanan, sehingga dashboard dan keuangan langsung ada isinya. Kamu juga bisa mendaftar akun baru sebagai pembeli atau penjual dari halaman Akun.

## Fitur

**Pembeli**
- Register & login (password di-hash dengan scrypt, sesi token)
- Beranda: daftar produk dari database, pencarian, filter kategori, detail produk, favorit
- Jelajahi Kuliner: 18 lokasi dalam 6 kawasan Kabupaten Tangerang, filter kawasan/kategori, detail lokasi dengan tombol rute Google Maps, UMKM & menu di lokasi tersebut
- Keranjang (tambah/kurang/hapus), checkout, pembayaran simulasi QRIS / DANA / GoPay / VA BCA / VA BNI, kode pickup format `GU-xxxx`
- Pesanan saya dengan status (menunggu pembayaran → diproses → siap diambil → selesai)

**Penjual**
- Dashboard: pendapatan hari ini / 7 hari / 30 hari, saldo, pesanan yang perlu diproses
- Kelola produk: tambah, edit, hapus, tandai tersedia/habis
- Pesanan masuk: ubah status diproses / siap diambil / selesai / ditolak
- Keuangan: pendapatan per periode dan per metode pembayaran, riwayat transaksi
- Tarik saldo ke DANA / GoPay / Transfer Bank, tercatat di database

## Struktur Folder

```
go-umkm-web/
├── server.js            # Server HTTP + REST API + seed database
├── package.json
├── database/
│   └── schema.sql       # Struktur (DDL) database SQLite
├── public/
│   ├── index.html       # Halaman utama
│   ├── styles.css       # Tampilan (warna sesuai desain Figma)
│   └── app.js           # Logika frontend (SPA vanilla JS)
├── go-umkm.db           # Database SQLite (dibuat otomatis, tidak masuk Git)
└── README.md
```

## Database

Skema lengkap ada di [`database/schema.sql`](database/schema.sql). Tabelnya:

`users`, `stores`, `locations`, `products`, `favorites`, `orders`, `order_items`, `payments`, `withdrawals`, `sessions`.

Untuk melihat isi database, kamu bisa memasang ekstensi **SQLite Viewer** di VS Code lalu membuka file `go-umkm.db`. Untuk mengulang dari awal (data bersih), hapus file `go-umkm.db` lalu jalankan server lagi — database dan data awal akan dibuat ulang otomatis.

## API Ringkas

| Method | Endpoint | Keterangan |
|--------|----------|------------|
| POST | `/api/register` | Daftar akun pembeli/penjual |
| POST | `/api/login` | Login, mengembalikan token |
| GET | `/api/products?q=&category=` | Daftar produk |
| GET | `/api/locations?region=&category=` | Daftar lokasi kuliner |
| GET | `/api/locations/:id` | Detail lokasi + UMKM & menu |
| POST | `/api/orders` | Buat pesanan dari keranjang |
| POST | `/api/orders/:id/pay` | Bayar pesanan (simulasi) |
| GET | `/api/orders` | Pesanan saya |
| GET | `/api/seller/dashboard` | Dashboard penjual |
| GET/POST/PUT/DELETE | `/api/seller/products` | Kelola produk penjual |
| PATCH | `/api/seller/orders/:id/status` | Ubah status pesanan masuk |
| GET | `/api/seller/finance?period=hari\|minggu\|bulan` | Keuangan penjual |
| POST | `/api/seller/withdrawals` | Tarik saldo |

## Catatan

- Pembayaran bersifat **simulasi** untuk keperluan prototipe/tugas — tidak terhubung ke payment gateway sungguhan.
- Data lokasi kuliner mengikuti daftar kawasan Kabupaten Tangerang dari desain Go UMKM; nama UMKM, menu, harga, rating, dan jarak adalah data contoh (seed) yang bisa diganti lewat database atau fitur kelola produk.
