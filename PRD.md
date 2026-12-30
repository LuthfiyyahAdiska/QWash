# Product Requirements Document (PRD) — QWash

| Metadata | Detail |
| :--- | :--- |
| **Nama Produk** | **QWash** — Platform Manajemen Laundry Multi-UMKM |
| **Versi Dokumen** | 1.0 (MVP) |
| **Status** | Draft untuk Review |
| **Target Pengguna** | Pemilik UMKM Laundry, Kasir/Pengelola Laundry, Pelanggan Laundry |
| **Arsitektur Target** | Multi-Tenant Web App (Next.js + Tailwind CSS + shadcn/ui + Supabase) |
| **Target Hosting** | Vercel + Supabase (Free Tier Ready) |

---

## 1. Ringkasan Eksekutif & Latar Belakang

### 1.1 Masalah yang Ingin Diselesaikan
Banyak UMKM laundry di Indonesia masih mencatat pesanan secara manual di buku tulis atau nota kertas. Hal ini menimbulkan beberapa kendala nyata di lapangan:
1. **Pelanggan sering bertanya status cucian** lewat chat/telepon berulang kali karena tidak ada transparansi progres pengerjaan.
2. **Rekap keuangan bulanan rawan salah hitung**, terutama saat memisahkan pembayaran tunai (*Cash*) dan *QRIS*, serta membedakan pesanan yang sudah lunas vs belum lunas.
3. **Nota kertas mudah hilang** dan tidak terhubung dengan data digital.
4. **Aplikasi kasir laundry yang ada sering berbayar mahal** atau terlalu rumit untuk operasional kasir UMKM sehari-hari.

### 1.2 Solusi QWash
**QWash** adalah aplikasi web multi-toko yang ringan, responsif di HP maupun laptop, dan gratis dijalankan pada skala awal (Free Tier). QWash menyederhanakan alur kasir dari pembuatan pesanan, **preview struk lengkap dengan Nomor Resi & QR Code**, cetak thermal atau kirim via **WhatsApp (`wa.me`)**, pembaruan status cucian 5 tahap, hingga **laporan keuangan bulanan** otomatis bagi pemilik usaha.

---

## 2. Persona Pengguna & Matriks Hak Akses (RBAC)

### 2.1 Daftar Persona
1. **Super Admin (Pemilik Platform QWash)**
   - Mengelola ekosistem multi-toko: mendaftarkan UMKM laundry baru, membuat akun Admin toko, dan menonaktifkan toko jika diperlukan.
2. **Admin Toko (Pemilik UMKM Laundry)**
   - Memantau seluruh operasional toko, mengatur daftar layanan & harga, mengelola akun kasir/pengelola, mengatur profil toko & catatan struk, serta menganalisis laporan keuangan bulanan.
3. **Pengelola / Kasir (Staf Operasional Laundry)**
   - Fokus pada kecepatan input pesanan, mencetak/mengirim struk ke WhatsApp pelanggan, memperbarui status pengerjaan baju, dan mencatat pelunasan pembayaran (*Cash* / *QRIS*).
4. **Pelanggan (End Customer — Tanpa Login)**
   - Ingin mengetahui apakah cuciannya sedang dicuci, disetrika, atau sudah siap diambil cukup dengan **scan QR Code** di struk atau memasukkan **Nomor Resi**.

### 2.2 Matriks Hak Akses

| Fitur / Akses | Super Admin | Admin Toko | Pengelola (Kasir) | Pelanggan (Publik) |
| :--- | :---: | :---: | :---: | :---: |
| Kelola Daftar Toko & Buat Akun Admin | ✅ | ❌ | ❌ | ❌ |
| Lihat Statistik Global Platform | ✅ | ❌ | ❌ | ❌ |
| Kelola Profil Toko & Catatan Struk | ❌ | ✅ (Toko sendiri) | ❌ | ❌ |
| Kelola Master Layanan & Harga | ❌ | ✅ (Toko sendiri) | 👁️ (Baca saja) | ❌ |
| Kelola Akun Pengelola (Buat/Nonaktifkan) | ❌ | ✅ (Toko sendiri) | ❌ | ❌ |
| Lihat Laporan Keuangan Bulanan & Export CSV | ❌ | ✅ (Toko sendiri) | ❌ | ❌ |
| Buat Pesanan Baru | ❌ | ✅ (Toko sendiri) | ✅ (Toko sendiri) | ❌ |
| Preview, Cetak & Kirim Struk via WhatsApp | ❌ | ✅ (Toko sendiri) | ✅ (Toko sendiri) | ❌ |
| Update Status Pengerjaan & Catat Pembayaran | ❌ | ✅ (Toko sendiri) | ✅ (Toko sendiri) | ❌ |
| Cek Status via Resi / Scan QR Code | ✅ | ✅ | ✅ | ✅ (Tanpa Login) |

---

## 3. Alur Pengguna Utama (User Journeys)

### 3.1 Siklus Hidup Pesanan (End-to-End)

```mermaid
flowchart TD
    A["Pelanggan datang membawa cucian"] --> B["Pengelola input pesanan di QWash"]
    B --> C{"Bayar sekarang?"}
    C -->|"Ya (Cash / QRIS)"| D["Status Bayar: LUNAS"]
    C -->|"Nanti saat ambil"| E["Status Bayar: BELUM LUNAS"]
    D --> F["Preview Struk tampil (Resi + QR Code)"]
    E --> F
    F --> G["Cetak Printer Thermal 58mm/80mm"]
    F --> H["Kirim ke WhatsApp pelanggan (wa.me)"]
    G --> I["Pengelola update status bertahap: Diterima -> Dicuci -> Disetrika -> Siap Diambil"]
    H --> I
    I --> J["Pelanggan scan QR / ketik resi untuk pantau progres"]
    I --> K["Pelanggan datang mengambil baju"]
    K --> L{"Sudah LUNAS?"}
    L -->|"Belum"| M["Pengelola terima pembayaran (Cash / QRIS) & tandai LUNAS"]
    L -->|"Sudah"| N["Pengelola ubah status menjadi SELESAI"]
    M --> N
    N --> O["Scan QR / Cek Resi kini hanya tampil: Pesanan sudah selesai & diambil"]
    N --> P["Otomatis masuk Laporan Keuangan Bulanan Admin"]
```

---

## 4. Kebutuhan Fungsional (Functional Requirements)

### FR-01: Autentikasi & Isolasi Multi-Tenant
- **Deskripsi**: Sistem menyediakan 1 halaman login terpadu (`/login`) menggunakan email dan password.
- **Aturan Bisnis**:
  - Setelah login, pengguna otomatis diarahkan sesuai perannya (`super_admin` → `/super-admin`, `store_admin`/`staff` → `/dashboard`).
  - Akun yang dinonaktifkan (`is_active = false`) atau milik toko yang dinonaktifkan tidak dapat mengakses dashboard.
  - Data antar toko terisolasi ketat di level database (*Row Level Security* berdasarkan `store_id`).
- **Acceptance Criteria**:
  - [ ] Admin/Pengelola Toko A tidak dapat melihat, mengubah, atau mengakses URL pesanan milik Toko B.
  - [ ] Logout menghapus sesi dengan aman dan mengarahkan kembali ke `/login`.

---

### FR-02: Manajemen Toko oleh Super Admin
- **Deskripsi**: Super Admin dapat mendaftarkan UMKM laundry baru ke dalam platform.
- **Aturan Bisnis**:
  - Pendaftaran publik (*self-register*) ditutup; hanya Super Admin yang bisa menambah toko.
  - Saat membuat toko baru, Super Admin mengisi: Nama Toko, Alamat, No. WA Toko, Nama Admin, Email Admin, dan Password awal Admin.
  - Sistem otomatis mengisi 3 layanan default awal (*Cuci Komplit /kg*, *Cuci Kering /kg*, *Setrika Saja /kg*) agar toko baru bisa langsung dipakai atau diedit oleh Admin toko.
  - Super Admin dapat mengaktifkan/menonaktifkan status toko.
- **Acceptance Criteria**:
  - [ ] Toko baru + akun Admin berhasil terbuat dalam 1 alur form tanpa mengganggu sesi login Super Admin.
  - [ ] Admin toko yang baru dibuat dapat langsung login menggunakan kredensial tersebut.

---

### FR-03: Manajemen Master Layanan & Profil Toko (Admin Toko)
- **Deskripsi**: Admin toko mengelola daftar layanan cucian dan informasi identitas toko pada struk.
- **Aturan Bisnis**:
  - Setiap layanan memiliki: Nama Layanan, Satuan (`kg`, `pcs`, `pasang`, `meter`), Harga per satuan (IDR), Estimasi pengerjaan (hari), dan Status Aktif/Nonaktif.
  - Profil toko mencakup: Nama Toko, Alamat, No. WhatsApp Toko, dan Catatan Kaki Struk (contoh: *"Komplain maksimal 1x24 jam dengan membawa struk"*).
  - Perubahan harga layanan di masa depan **tidak mengubah** nominal pada pesanan lama yang sudah tercatat (menggunakan *snapshot* nama & harga pada `order_items`).
- **Acceptance Criteria**:
  - [ ] Layanan yang dinonaktifkan tidak muncul di form kasir, tetapi tetap tampil utuh pada riwayat pesanan lama.
  - [ ] Perubahan profil toko langsung tercermin pada preview struk pesanan baru maupun lama.

---

### FR-04: Manajemen Akun Pengelola / Kasir (Admin Toko)
- **Deskripsi**: Admin toko dapat membuat dan mengelola akun staf/pengelola untuk tokonya sendiri.
- **Aturan Bisnis**:
  - Admin toko mengisi Nama Lengkap, Email, dan Password awal untuk Pengelola baru.
  - Akun Pengelola otomatis terikat pada `store_id` milik Admin pembuatnya.
  - Admin toko dapat mengaktifkan atau menonaktifkan akun Pengelola kapan saja.
- **Acceptance Criteria**:
  - [ ] Pengelola yang baru dibuat langsung bisa login dan membuat pesanan untuk tokonya.
  - [ ] Pengelola tidak dapat mengakses menu Laporan Keuangan, Master Layanan, Manajemen Staf, maupun Pengaturan Toko.

---

### FR-05: Pembuatan Pesanan (POS Kasir)
- **Deskripsi**: Pengelola (atau Admin) membuat pesanan laundry baru dengan cepat.
- **Aturan Bisnis**:
  - Data wajib: Nama Pelanggan, Nomor WhatsApp Pelanggan, minimal 1 item layanan beserta berat/jumlah (mendukung desimal untuk kiloan, misal `2.5 kg`).
  - Mendukung **multi-item** dalam 1 pesanan (misal: `3.5 kg Cuci Komplit` + `1 pcs Bed Cover`).
  - Subtotal tiap item dan Total Harga terhitung otomatis secara real-time.
  - Opsi pembayaran saat buat pesanan:
    - **Bayar Sekarang**: wajib pilih metode `Cash` atau `QRIS` (status bayar = `Lunas`).
    - **Bayar Nanti (Saat Ambil)**: status bayar = `Belum Lunas`.
  - Sistem otomatis menghasilkan **Nomor Resi unik** yang mudah dibaca (format: `QW-YYMM-XXXX`).
  - Status awal pesanan otomatis `Diterima` dan tercatat di log riwayat status.
- **Acceptance Criteria**:
  - [ ] Setelah klik **Simpan & Lihat Struk**, pesanan tersimpan di database dan layar langsung menampilkan halaman **Preview Struk**.

---

### FR-06: Preview Struk, QR Code, Cetak Thermal & Kirim WhatsApp
- **Deskripsi**: Struk selalu ditampilkan sebagai preview sebelum dicetak atau dibagikan ke pelanggan.
- **Isi Wajib Struk**:
  1. Nama Toko, Alamat, & Nomor WA Toko.
  2. **Nomor Resi** & Tanggal/Jam transaksi.
  3. Nama Pelanggan.
  4. Daftar item layanan (qty × harga satuan = subtotal) & **Total Biaya**.
  5. Status Pembayaran (`LUNAS - CASH`, `LUNAS - QRIS`, atau `BELUM LUNAS`).
  6. **QR Code** yang berisi URL lengkap halaman tracking (`https://<domain>/track/<nomor-resi>`).
  7. Catatan kaki toko.
- **Fitur Aksi Preview Struk**:
  - **Toggle Lebar Thermal**: Pilihan preview ukuran `58mm` (default) dan `80mm`.
  - **Tombol Cetak / Save PDF**: Menggunakan CSS `@media print` sehingga hanya area struk yang tercetak bersih ke printer thermal atau disimpan sebagai PDF.
  - **Tombol Kirim ke WhatsApp**: Membuka tautan `https://wa.me/62...` (otomatis normalisasi nomor `08...` menjadi `628...`) dengan teks struk terformat rapi beserta link tracking yang dapat langsung diklik pelanggan.
  - **Tombol Salin Teks**: Menyalin teks struk ke clipboard sebagai alternatif cepat.
- **Acceptance Criteria**:
  - [ ] QR Code pada struk (baik di layar maupun hasil cetak) dapat di-scan kamera HP dan langsung membuka halaman `/track/<nomor-resi>`.
  - [ ] Tombol WhatsApp membuka WhatsApp Web/App dengan nomor tujuan & pesan terisi benar.

---

### FR-07: Pembaruan Status 5 Tahap & Penyelesaian Pesanan
- **Deskripsi**: Pengelola wajib memperbarui tahapan pengerjaan cucian hingga selesai.
- **Tahapan Status**:
  1. `Diterima`
  2. `Dicuci`
  3. `Disetrika`
  4. `Siap Diambil`
  5. `Selesai`
- **Aturan Bisnis**:
  - Tersedia pencarian berdasarkan Nomor Resi, Nama Pelanggan, atau No. WA, serta filter tab per status.
  - Setiap perubahan status mencatat timestamp dan siapa pengelola yang mengubahnya (`order_status_logs`).
  - **Validasi Pelunasan**: Pesanan dengan status bayar `Belum Lunas` **tidak bisa** langsung diubah menjadi `Selesai` tanpa memilih metode pembayaran (`Cash` atau `QRIS`) terlebih dahulu pada dialog konfirmasi.
  - Saat pesanan ditandai `Selesai`, `completed_at` tercatat dan status pembayaran dipastikan `Lunas`.
- **Acceptance Criteria**:
  - [ ] Pengelola dapat memajukan status pesanan dalam 1–2 klik dari daftar pesanan.
  - [ ] Jika pesanan `Belum Lunas` ingin diselesaikan, modal konfirmasi pembayaran muncul dan mencatat metode `Cash` atau `QRIS`.

---

### FR-08: Pelacakan Status Publik (Pelanggan)
- **Deskripsi**: Halaman publik tanpa login untuk memantau progres cucian.
- **Aturan Bisnis**:
  - Dapat diakses lewat input Nomor Resi di halaman utama (`/`) atau langsung melalui scan QR Code (`/track/[code]`).
  - **Kondisi 1 — Pesanan Aktif (`Diterima` s/d `Siap Diambil`)**:
    - Menampilkan Nama Toko, Nomor Resi, progress bar 5 tahap lengkap dengan waktu pembaruan masing-masing tahap, rincian item layanan, total biaya, dan status pembayaran (`LUNAS` / `BELUM LUNAS`).
  - **Kondisi 2 — Pesanan Sudah `Selesai`**:
    - Menampilkan pesan ringkas: **"Pesanan sudah selesai & diambil"** (beserta nama toko & nomor resi saja).
    - **Detail item, nama pelanggan, nomor HP, dan nominal harga disembunyikan** demi privasi pelanggan.
  - **Kondisi 3 — Resi Tidak Ditemukan**:
    - Menampilkan pesan informatif agar pelanggan memeriksa kembali nomor resi yang dimasukkan.
- **Acceptance Criteria**:
  - [ ] Pelanggan tidak perlu membuat akun atau login untuk melihat status.
  - [ ] Data publik diambil melalui RPC aman (`get_order_tracking`) sehingga tabel `orders` tetap terkunci dari akses query langsung publik.

---

### FR-09: Dashboard Operasional & Laporan Keuangan Bulanan (Admin)
- **Deskripsi**: Visualisasi performa harian dan laporan keuangan bulanan untuk Admin Toko.
- **Aturan Bisnis**:
  - **Dashboard Operasional**: Menampilkan jumlah pesanan hari ini, jumlah antrean aktif per status, jumlah pesanan siap diambil, dan daftar pesanan terbaru.
  - **Laporan Keuangan Bulanan** (`/dashboard/reports`):
    - Filter **Bulan** dan **Tahun**.
    - **Kartu Ringkasan (KPI)**: Total Omzet Lunas, Total Pesanan, Pemasukan **Cash**, Pemasukan **QRIS**, dan Total **Belum Lunas** (piutang).
    - **Grafik Pemasukan Harian**: Diagram batang pemasukan harian dalam bulan terpilih.
    - **Tabel Rincian Transaksi**: Daftar seluruh pesanan pada bulan terpilih (Resi, Tanggal, Pelanggan, Status, Metode Bayar, Status Bayar, Total).
    - **Export CSV**: Mengunduh data laporan bulanan ke file `.csv` (format rapi untuk dibuka di Microsoft Excel / Google Sheets).
- **Acceptance Criteria**:
  - [ ] Total Omzet Lunas sama persis dengan penjumlahan Pemasukan Cash + Pemasukan QRIS pada bulan terpilih.
  - [ ] File CSV yang diunduh berisi seluruh transaksi sesuai filter bulan & tahun yang aktif.

---

## 5. Ringkasan Entitas Data

| Tabel | Fungsi Utama |
| :--- | :--- |
| `stores` | Data profil tiap UMKM laundry (tenant) |
| `profiles` | Profil user (`super_admin`, `store_admin`, `staff`) terhubung ke `auth.users` dan `stores` |
| `services` | Master layanan & harga per toko |
| `orders` | Header pesanan, nomor resi unik, status pengerjaan, dan status/metode pembayaran |
| `order_items` | Detail item layanan per pesanan (menyimpan snapshot nama & harga) |
| `order_status_logs` | Jejak waktu perubahan status pengerjaan untuk timeline tracking |

---

## 6. Kebutuhan Non-Fungsional (Non-Functional Requirements)

1. **Responsivitas (Mobile-First)**: Seluruh tampilan Pengelola (POS, daftar pesanan, preview struk) dan Pelanggan (halaman tracking) harus nyaman digunakan di layar smartphone (lebar 360px+) maupun desktop.
2. **Keamanan & Isolasi Data**:
   - Wajib menerapkan PostgreSQL *Row Level Security (RLS)* pada semua tabel tenant.
   - `SUPABASE_SERVICE_ROLE_KEY` hanya boleh dieksekusi di sisi server (*Server Actions*), tidak pernah terekspos ke browser.
3. **Kompatibilitas Cetak**: Struk mendukung printer thermal Bluetooth/USB 58mm & 80mm melalui standar browser print (`window.print()`) serta Save PDF.
4. **Performa & Efisiensi Biaya**:
   - Waktu muat halaman tracking publik target < 2 detik pada jaringan 4G standar.
   - Didesain agar berjalan stabil di **Vercel Hobby (Gratis)** + **Supabase Free Tier** (500 MB database, 50.000 MAU auth).
5. **Bahasa & Lokalisasi**: Antarmuka 100% Bahasa Indonesia yang natural untuk UMKM, format mata uang Rupiah (`Rp`), dan zona waktu lokal Indonesia.

---

## 7. Batasan Ruang Lingkup (Scope)

### 7.1 In-Scope (MVP v1.0)
- Multi-tenant management oleh Super Admin (buat toko & admin).
- Role-based access (`Super Admin`, `Admin Toko`, `Pengelola`, `Pelanggan Publik`).
- Master layanan kiloan & satuan per toko.
- Pembuatan pesanan multi-item + pembayaran fleksibel (awal/akhir, Cash/QRIS manual).
- Preview struk thermal 58mm/80mm + QR Code + Cetak/PDF + Kirim WhatsApp (`wa.me`).
- Update status 5 tahap + tracking publik dengan privasi saat pesanan selesai.
- Laporan keuangan bulanan (Cash vs QRIS, grafik harian, Export CSV).

### 7.2 Out-of-Scope (Roadmap Fase 2 / Pengembangan Berikutnya)
- Integrasi **WA Gateway API otomatis** (kirim notifikasi otomatis di background saat status menjadi *Siap Diambil*).
- Integrasi **Payment Gateway** (QRIS dinamis otomatis terverifikasi).
- Pencatatan **pengeluaran operasional** (deterjen, listrik, gaji) untuk laporan laba-rugi bersih.
- Fitur **diskon / promo / member deposit**.
- Pendaftaran mandiri (*self-service onboarding*) + sistem langganan SaaS berbayar per toko.

---

## 8. Metrik Keberhasilan (Success Metrics)

| Metrik | Target MVP |
| :--- | :--- |
| Waktu kasir membuat 1 pesanan hingga preview struk siap kirim/cetak | < 30 detik |
| Akurasi isolasi data multi-toko (kebocoran data lintas toko) | 0 insiden |
| Keberhasilan scan QR Code struk langsung ke halaman status | 100% |
| Akurasi rekap laporan bulanan (Cash + QRIS = Total Lunas) | 100% |
| Biaya infrastruktur bulanan pada fase awal | Rp 0 (Free Tier Vercel + Supabase) |
