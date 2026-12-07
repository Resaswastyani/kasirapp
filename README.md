# KASIRA — Aplikasi Kasir

Aplikasi kasir (point of sale) modern untuk toko, dengan tampilan kanvas produk yang bisa digeser tanpa batas, animasi transisi detail produk, dan back-office lengkap untuk owner, manager, dan super admin.

**Stack:** Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Motion · PostgreSQL (Neon) · JWT session (jose) · bcrypt

---

## Fitur

### Layar kasir
- Dua tampilan, bisa dipilih kapan saja (pilihan diingat per perangkat):
  - **Daftar** (bawaan): produk dikelompokkan per kategori, merek, atau edisi, dengan pencarian (`/`) dan tombol lompat ke kelompok
  - **Kanvas**: kanvas produk tak terbatas, geser dengan mouse/sentuh (ada inersia), scroll trackpad, atau tombol panah
- Kursor "+" oranye dengan info harga & stok saat hover
- Gambar produk bergaya foto (cahaya, tekstur kain, kilap bahan) dan setiap produk menampilkan logo mereknya
- Klik produk: produk terbang ke tengah → judul besar muncul per baris → layar terbelah jadi panel detail (thumbnail zoom, spesifikasi, akordeon, tombol tambah ke keranjang)
- Panel filter oranye (merek, kategori, kondisi, edisi) dengan jumlah per opsi + pencarian (`/`)
- Setiap produk punya **barcode (Code 128) dan QR** berisi SKU-nya
- Tombol **scan**: baca barcode/QR lewat kamera HP/laptop, pakai pemindai barcode USB, atau ketik SKU/nama barang (dengan saran) untuk langsung menambah ke keranjang
- Keranjang: ubah jumlah, diskon (Rp/%), PPN otomatis, nama pelanggan, catatan
- Pembayaran tunai (tombol uang pas & nominal cepat, hitung kembalian), QRIS, debit, transfer
- Struk dengan logo KASIRA dan keterangan "barang yang sudah dibeli tidak dapat dikembalikan", dicetak pas selebar kertas thermal 80 mm (panjang halaman mengikuti isi struk)
- Checkout atomik di database: stok dicek & dikurangi dalam satu transaksi

### Back-office
| Halaman | Isi |
|---|---|
| Dashboard | Pendapatan, transaksi, barang terjual, laba kotor (vs periode lalu), grafik harian, metode bayar, produk terlaris, kinerja kasir, stok menipis, jam ramai |
| Transaksi | Riwayat dengan filter tanggal/kasir/metode/status, cetak ulang struk, **void** (stok dikembalikan otomatis) |
| Produk | Tambah/ubah/arsip, SKU otomatis per kategori (mis. `ATS-005`) dengan barcode & QR yang langsung muncul, cetak label (A4 3×7 atau stiker 50×30 mm), unggah foto atau pilih ilustrasi, atur stok cepat |
| Pengguna | Tambah akun, ubah role, reset password, nonaktifkan |
| Pengaturan | Nama toko, alamat, telepon, PPN, pesan struk + pratinjau struk |
| Aktivitas | Log audit semua aksi penting |

### Hak akses per role
| Fitur | Super Admin | Owner | Manager | Kasir |
|---|:-:|:-:|:-:|:-:|
| Layar kasir & checkout | ✓ | ✓ | ✓ | ✓ |
| Transaksi | semua | semua | semua | milik sendiri |
| Void transaksi | ✓ | ✓ | ✓ | – |
| Dashboard | ✓ | ✓ | ✓ | – |
| Kelola produk & stok | ✓ | ✓ | ✓ | – |
| Kelola pengguna | semua role | manager & kasir | – | – |
| Pengaturan toko | ✓ | ✓ | – | – |
| Log aktivitas | ✓ | ✓ | – | – |

Aturan hak akses ada di satu tempat: [`src/lib/roles.ts`](src/lib/roles.ts) — dipakai oleh middleware, API, dan UI.

---

## Akun awal

`npm run db:setup` membuat lima akun berikut:

| Role | Username |
|---|---|
| Super Admin | `superadmin` |
| Owner | `owner` |
| Manager | `manager` |
| Kasir 1 | `kasir1` |
| Kasir 2 | `kasir2` |

Password tidak tersimpan di repo. Saat sebuah akun dibuat pertama kali, `npm run db:setup` membuat password acak untuknya dan menampilkannya **sekali** di terminal, jadi catat saat itu juga. Akun yang sudah ada tidak diubah. Lupa password? Super admin bisa meresetnya di halaman *Pengguna*.

> ⚠️ **Segera ganti password setiap akun** setelah login pertama (klik avatar di kanan atas → *Ganti password*).

---

## Menjalankan secara lokal

```bash
npm install
cp .env.example .env.local      # lalu isi DATABASE_URL dan AUTH_SECRET
npm run db:setup                # buat tabel + user + produk awal (catat password yang tampil)
npm run db:demo                 # (opsional) + contoh transaksi 30 hari untuk dashboard
npm run dev
```

Buka http://localhost:3000.

### Skrip
| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server pengembangan |
| `npm run build` / `npm start` | Build & jalankan versi produksi |
| `npm run db:setup` | Buat/ perbarui skema + data awal (aman diulang) |
| `npm run db:demo` | Tambah contoh transaksi untuk dashboard |
| `npm run db:clear-demo` | Hapus semua contoh transaksi |
| `npm run art` | Render ulang gambar produk (WebP) di `public/products` |

---

## Deploy (Vercel)
1. Import repo ini ke Vercel.
2. Isi environment variable `DATABASE_URL` dan `AUTH_SECRET`.
3. Deploy. Skema database cukup dibuat sekali lewat `npm run db:setup` dari komputer lokal.

---

## Struktur folder
```
db/schema.sql              skema + fungsi create_sale() & void_sale()
scripts/                   setup database, data awal, generator ilustrasi
src/middleware.ts          proteksi halaman & API berdasarkan sesi/role
src/lib/                   koneksi DB, sesi, role, query, format
src/app/api/               endpoint REST (auth, products, sales, users, settings)
src/app/(app)/             halaman: kasir, dashboard, transaksi, produk, pengguna, pengaturan, aktivitas
src/components/pos/        kanvas produk, detail produk, panel filter
src/components/            keranjang, struk, navigasi, modal, grafik
```

Gambar produk, logo KASIRA, dan logo merek (Sore Studio, Kala Works, Lawang, dll.) semuanya fiktif dan dibuat khusus untuk proyek ini. Gambar produk dirender dari SVG ke WebP oleh `scripts/gen-art.mjs`; untuk foto asli, unggah lewat halaman *Produk*.
