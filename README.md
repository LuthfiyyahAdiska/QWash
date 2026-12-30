# QWash — Platform Manajemen Laundry Multi-UMKM

Aplikasi web manajemen laundry multi-toko (*multi-tenant*) modern untuk UMKM. Dibangun dengan **Next.js 15 (App Router + TypeScript)**, **Tailwind CSS**, **shadcn/ui**, dan **Supabase (PostgreSQL + Auth + Row Level Security)**.

## Fitur Utama

- **Super Admin (Pemilik Platform)**: Mendaftarkan toko UMKM laundry baru, membuat akun Admin Toko, serta mengaktifkan/menonaktifkan akses toko.
- **Admin Toko (Pemilik Laundry)**: Memantau seluruh pesanan, mengelola Master Layanan (kiloan/satuan), mengelola akun Pengelola (Kasir), mengatur profil toko & catatan kaki struk, serta melihat **Laporan Keuangan Bulanan** (Total Omzet, Cash vs QRIS, Grafik Pemasukan Harian, dan **Export CSV**).
- **Pengelola (Kasir / Operator)**:
  - Input pesanan baru multi-item dengan hitung total otomatis.
  - Pembayaran fleksibel: **Bayar di Awal** atau **Bayar Saat Ambil** (*Cash* atau *QRIS bawaan toko*).
  - **Preview Struk** (pilihan ukuran thermal **58mm** & **80mm**) lengkap dengan **Nomor Resi** & **QR Code**.
  - **Cetak Printer / Save PDF** (`@media print`) dan **Kirim Struk ke WhatsApp (`wa.me`)** sekali klik.
  - Update status pengerjaan 5 tahap: `Diterima -> Dicuci -> Disetrika -> Siap Diambil -> Selesai`.
- **Pelanggan (Publik, Tanpa Login)**:
  - Cek status cucian lewat input Nomor Resi atau langsung **scan QR Code** pada struk.
  - **Privasi Otomatis**: Saat pesanan sudah berstatus `Selesai`, halaman tracking hanya menampilkan keterangan *"Pesanan sudah selesai & diambil"* tanpa membuka rincian item maupun harga.

---

## Panduan Setup Cepat (Lokal & Supabase Gratis)

### 1. Buat Project Supabase (Gratis)
1. Buka [https://supabase.com](https://supabase.com) dan buat project baru.
2. Masuk ke menu **Authentication -> Providers -> Email**, lalu matikan opsi **"Confirm email"** agar akun Admin/Pengelola yang dibuat langsung aktif tanpa perlu verifikasi email.
3. Masuk ke menu **SQL Editor -> New Query**, salin seluruh isi file [`supabase/migrations/001_initial_schema.sql`](./supabase/migrations/001_initial_schema.sql), lalu klik **Run**.

### 2. Isi File `.env.local`
Salin `.env.example` menjadi `.env.local`:

```bash
copy .env.example .env.local
```

Buka **Supabase Dashboard -> Project Settings -> API**, lalu isi nilai berikut di `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbG...
SUPABASE_SERVICE_ROLE_KEY=eyJhbG...
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 3. Jalankan Aplikasi & Buat Akun Super Admin Pertama
Jalankan server development:

```bash
npm run dev
```

1. Buka `http://localhost:3000/setup` di browser.
2. Halaman `/setup` hanya aktif **satu kali** saat belum ada Super Admin di database. Isi Nama, Email, dan Password untuk membuat akun **Super Admin** pertama Anda.
3. Setelah Super Admin dibuat, halaman `/setup` otomatis terkunci secara permanen. Login melalui `/login` untuk mulai mendaftarkan toko UMKM laundry pertama Anda!

---

## Deploy Gratis ke Vercel

1. Push repository ini ke GitHub.
2. Buka [https://vercel.com](https://vercel.com) -> **Add New Project** -> Import repository QWash.
3. Masukkan 4 variabel environment pada pengaturan Vercel:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_APP_URL` (isi dengan domain Vercel Anda, misal `https://qwash.vercel.app`, agar QR Code pada struk mengarah ke domain publik).
4. Klik **Deploy**.
