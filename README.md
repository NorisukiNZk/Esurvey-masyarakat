# E-Survey Polri

Sistem evaluasi kinerja pelayanan publik berbasis web untuk satu Satuan Kerja Kepolisian (tingkat Polres/Satker) yang melayani berbagai unit pelayanan masyarakat (Satpas SIM, SKCK, SPKT, Reskrim, Samsat/Lantas, dan unit tambahan lainnya).

Aplikasi ini dirancang dengan dua prioritas utama:
1. **Kemudahan bagi masyarakat lintas usia (termasuk usia 30 sampai 60+ tahun):** alur pengisian terpandu satu pertanyaan per layar, bebas istilah teknis di beranda publik, ikon ekspresi visual pada pilihan skala, dan tombol pengatur ukuran huruf (**Perbesar Huruf**).
2. **Akurasi evaluasi dan pelaporan resmi bagi pengelola Satker & Pimpinan:** perhitungan Indeks Kepuasan Masyarakat (IKM) mengacu pada **PermenPANRB Nomor 14 Tahun 2017**, dukungan Survei Persepsi Anti Korupsi (**SPAK**) dan kuesioner dinamis, hak akses bertingkat (RBAC), generator QR Code loket, serta **6 laporan wajib + 1 ekspor data mentah** dalam format PDF ber-kop surat dan Excel.

---

## Daftar Isi

1. [Fitur Utama](#fitur-utama)
2. [Standar Perhitungan IKM](#standar-perhitungan-ikm)
3. [Daftar 6 Laporan Wajib + Bonus Data Mentah](#daftar-6-laporan-wajib--bonus-data-mentah)
4. [Arsitektur & Teknologi](#arsitektur--teknologi)
5. [Struktur Direktori](#struktur-direktori)
6. [Prasyarat (Yang Harus Disiapkan)](#prasyarat-yang-harus-disiapkan)
7. [Tutorial Instalasi Langkah demi Langkah](#tutorial-instalasi-langkah-demi-langkah)
8. [Panduan Akses & Akun Default](#panduan-akses--akun-default)
9. [Pengelolaan Database & Migrasi ke MySQL (XAMPP)](#pengelolaan-database--migrasi-ke-mysql-xampp)
10. [Pengujian & Validasi](#pengujian--validasi)
11. [Pemecahan Masalah (Troubleshooting)](#pemecahan-masalah-troubleshooting)

---

## Fitur Utama

### Portal Masyarakat (`/`, `/s/[slug]`, `/kiosk/[slug]`, `/hasil-ikm`)
- **Akses langsung tanpa login:** masyarakat cukup memilih unit layanan di beranda atau memindai QR Code yang terpasang di meja loket agar unit layanan langsung terpilih otomatis.
- **Ramah usia 30 - 60+ tahun:** pengisian dibagi menjadi 3 bagian sederhana (Data Singkat Tanpa Nama, Pertanyaan Satu per Satu, dan Saran Opsional), dilengkapi tombol **Perbesar Huruf** di header publik, indikator status `"Sudah dipilih"`, dan 4 pilihan jawaban besar dengan ikon ekspresi garis SVG.
- **Halaman Transparansi Publik (`/hasil-ikm`):** publikasi terbuka Nilai IKM Satker, Predikat Mutu A/B/C/D, skor per unsur, peringkat unit layanan, dan rasio tindak lanjut secara agregat tanpa menampilkan data pribadi atau keluhan mentah.
- **Mode Kiosk Loket (`/kiosk/[slug]`):** tampilan layar sentuh untuk tablet di ruang layanan dengan reset otomatis 5 detik setelah kirim dan auto-reset 90 detik tanpa aktivitas.
- **Proteksi kualitas data:** rate limiting per IP ter-hash (tanpa menyimpan IP mentah) dan field honeypot anti-bot untuk mencegah spam massal.

### Admin Panel Berbasis Hak Akses (`/admin`)
- **RBAC 3 Peran:** `SUPER_ADMIN` (akses penuh), `OPERATOR` (operasional survei, tindak lanjut, dan laporan), serta `PIMPINAN` (mode lihat & ekspor laporan untuk Analisis dan Evaluasi / Anev).
- **Dashboard Eksekutif:** menampilkan nilai IKM dan predikat mutu Satker, progres terhadap target sampel, 3 unsur pelayanan bernilai terendah, jumlah pengaduan yang belum ditangani, grafik perbandingan unit, dan grafik tren triwulan.
- **Unit Layanan & Poster QR A4 (`/admin/units`, `/admin/units/[id]/poster`):** tambah/ubah/aktifkan unit layanan, unduh QR PNG, serta halaman cetak khusus **Poster QR A4** resmi ber-kop Satker siap tempel di meja loket.
- **Kuesioner Dinamis / Survey Builder (`/admin/surveys`):** template bawaan SKM 9 unsur dan SPAK 5 unsur, ditambah kemampuan membuat survei kustom baru atau memperbarui pertanyaan tanpa merusak snapshot data historis periode sebelumnya.
- **Operasional & Keamanan:** manajemen periode & ubah target responden (`/admin/periods`), moderasi respon anomali/spam (`/admin/responses`), kotak masuk kritik/saran & catatan tindak lanjut (`/admin/follow-ups`), manajemen akun termasuk reset password & ubah peran (`/admin/users`), ganti password akun pribadi & tombol hapus data simulasi sebelum go-live (`/admin/settings`), proteksi brute-force login, security HTTP headers, serta audit log (`/admin/audit-logs`).

---

## Standar Perhitungan IKM

Perhitungan Indeks Kepuasan Masyarakat mengacu pada **PermenPANRB Nomor 14 Tahun 2017** dengan 9 unsur pelayanan wajib (`U1` sampai `U9`): Persyaratan, Sistem/Mekanisme/Prosedur, Waktu Penyelesaian, Biaya/Tarif, Produk Spesifikasi Jenis Pelayanan, Kompetensi Pelaksana, Perilaku Pelaksana, Penanganan Pengaduan/Saran/Masukan, serta Sarana dan Prasarana.

- **Rumus Nilai Rata-Rata Tertimbang & Konversi:**
  `IKM = (Total NRR Tertimbang seluruh unsur) x 25` (untuk skala 1 sampai 4, dengan bobot bawaan setara `1 / jumlah unsur`).
- **Klasifikasi Mutu Pelayanan:**

| Nilai Interval Konversi (IKM) | Mutu Pelayanan | Kinerja Unit Pelayanan |
| :--- | :--- | :--- |
| `88,31 - 100,00` | **A** | Sangat Baik |
| `76,61 - 88,30` | **B** | Baik |
| `65,00 - 76,60` | **C** | Kurang Baik |
| `25,00 - 64,99` | **D** | Tidak Baik |

---

## Daftar 6 Laporan Wajib + Bonus Data Mentah

Seluruh laporan tersedia di menu **Pusat 6+ Laporan** (`/admin/reports`) dengan filter terpadu (Instrumen Survei, Periode, Unit Layanan, dan Rentang Tanggal), pratinjau interaktif, cetak browser, serta ekspor berkas:

| No | Nama Laporan | Ringkasan Isi | Format Ekspor |
| :--- | :--- | :--- | :--- |
| **1** | **Rekapitulasi IKM & Nilai Mutu** | Ringkasan total responden valid, NRR, NRR tertimbang, nilai konversi IKM, predikat mutu A/B/C/D, dan tabel unsur. | PDF Resmi, Excel (`.xlsx`), Cetak |
| **2** | **Analisis per Unsur Pelayanan** | Grafik skor per unsur (`U1 - U9` / dinamis), distribusi jumlah & persentase skor 1 sampai 4, peringkat unsur, serta 3 prioritas perbaikan. | PDF Resmi, Excel (`.xlsx`), Cetak |
| **3** | **Perbandingan & Peringkat Unit Layanan** | Ranking antar unit layanan (SIM, SKCK, SPKT, Reskrim, Lantas, dll.), selisih terhadap rata-rata Satker, dan unsur terlemah tiap unit. | PDF Resmi, Excel (`.xlsx`), Cetak |
| **4** | **Tren Kinerja Periodik** | Pergerakan nilai IKM dan volume responden berdasarkan pengelompokan Bulanan, Triwulan (TW I - IV), atau Semester (I - II) beserta selisih periode. | PDF Resmi, Excel (`.xlsx`), Cetak |
| **5** | **Demografi & Sebaran Responden** | Progres capaian target sampel serta rincian jenis kelamin, kelompok usia, pendidikan, pekerjaan, kanal pengisian, dan sebaran per unit. | PDF Resmi, Excel (`.xlsx`), Cetak |
| **6** | **Kritik, Saran & Tindak Lanjut** | Rasio penyelesaian pengaduan (`Baru`, `Diproses`, `Selesai`) beserta daftar masukan masyarakat dan catatan realisasi perbaikan petugas. | PDF Resmi, Excel (`.xlsx`), Cetak |
| **7** | **Data Mentah / Raw Data (Bonus)** | Matriks jawaban lengkap per responden (kode referensi, tanggal, unit, demografi, skor `U1..Un`, rata-rata, dan masukan) untuk verifikasi/audit. | PDF, Excel (`.xlsx`), CSV (UTF-8) |

*Seluruh keluaran PDF otomatis menyertakan kop surat Satker, logo resmi (bila sudah diunggah di Pengaturan), metadata filter, blok tanda tangan pimpinan, dan penomoran halaman. Tersedia pula tombol **PDF Gabungan Anev (1-6)** untuk mengunduh Report 1 sampai Report 6 dalam satu berkas PDF utuh.*

---

## Arsitektur & Teknologi

```mermaid
flowchart TD
    Warga["Masyarakat (HP via QR / Browser / Tablet Kiosk)"]
    Admin["Pengelola (Super Admin / Operator / Pimpinan)"]

    subgraph App["Next.js 15 Fullstack (TypeScript)"]
        UI["Portal Publik & Admin Panel (React 19 + Tailwind CSS v4 + CivicCharts SVG)"]
        API["Route Handlers API (/api/public, /api/auth, /api/admin)"]
        Auth["Middleware JWT (jose) + bcryptjs + RBAC + AuditLog"]
        Analytics["Engine IKM PermenPANRB 14/2017 & Agregator 6+ Report"]
        Exporter["Export Engine (jsPDF + AutoTable, ExcelJS, QRCode)"]
    end

    DB[("Prisma 6 ORM (SQLite Default / Siap Pindah MySQL)")]

    Warga --> UI
    Admin --> UI
    UI --> API
    API --> Auth
    API --> Analytics
    Analytics --> Exporter
    API --> DB
    Analytics --> DB
```

| Lapisan | Teknologi |
| :--- | :--- |
| Framework & Runtime | Next.js 15 (App Router), React 19, TypeScript, Node.js |
| Styling & Visualisasi | Tailwind CSS v4, CivicCharts (komponen grafik SVG murni tanpa ketergantungan eksternal) |
| Database & ORM | Prisma 6 (`@prisma/client`), SQLite default (skema portabel ke MySQL / MariaDB) |
| Autentikasi & Validasi | `jose` (JWT HTTP-only cookie), `bcryptjs`, `zod` |
| Ekspor & QR Code | `jspdf`, `jspdf-autotable`, `exceljs`, `qrcode` |
| Pengujian | Vitest (`vitest run`), TypeScript strict (`tsc --noEmit`), ESLint |

---

## Struktur Direktori

```text
e-survey-polri/
├── prisma/
│   ├── schema.prisma            # Skema 10 tabel database (SQLite / MySQL portabel)
│   └── seed.ts                  # Seed master data + mode simulasi (--demo)
├── public/
│   └── uploads/                 # Lokasi penyimpanan logo Satker yang diunggah admin
├── src/
│   ├── middleware.ts            # Proteksi sesi untuk /admin/* dan /api/admin/*
│   ├── app/
│   │   ├── page.tsx             # Beranda pemilihan layanan publik
│   │   ├── s/[unitSlug]/        # Formulir survei tujuan QR Code & Web
│   │   ├── kiosk/[unitSlug]/    # Mode tablet Kiosk (reset otomatis 5 detik)
│   │   ├── terima-kasih/        # Halaman bukti penerimaan survei
│   │   ├── admin/
│   │   │   ├── login/           # Halaman login pengelola
│   │   │   └── (panel)/         # Dashboard, 6+ Reports, Units, Surveys, Periods, Responses, Follow-ups, Users, Audit, Settings
│   │   └── api/                 # Endpoint REST API (public, auth, admin, reports, export)
│   ├── components/              # Komponen UI (SurveyFormClient, AdminShell, DashboardClient, ReportsCenterClient, CivicCharts, dll.)
│   └── lib/
│       ├── analytics/           # Engine IKM PermenPANRB 14/2017, agregasi 6+ report, & unit test Vitest
│       ├── auth/                # JWT session, cookie helper, RBAC, & test autentikasi
│       ├── export/              # Generator PDF resmi (jsPDF) dan Excel/CSV (ExcelJS)
│       └── security/            # Rate limiting berbasis IP ter-hash
├── DESIGN.md                    # Kontrak arah visual dan standar aksesibilitas proyek
├── .env.example                 # Template konfigurasi environment
└── package.json                 # Daftar paket dan skrip npm
```

---

## Prasyarat (Yang Harus Disiapkan)

Sebelum menginstal proyek ini di komputer baru, pastikan perangkat lunak berikut sudah tersedia:

1. **Node.js** versi **20.19+** (direkomendasikan **Node.js 22 LTS** atau **Node.js 24**).
   - Unduh dari situs resmi: https://nodejs.org
   - Periksa hasil instalasi di terminal:
     ```powershell
     node -v
     npm -v
     ```
2. **Git** untuk mengunduh source code dari repository GitHub.
   - Unduh dari: https://git-scm.com
   - Periksa hasil instalasi:
     ```powershell
     git --version
     ```
3. **Browser Modern** (Google Chrome, Microsoft Edge, atau Firefox) dan **Code Editor** (misalnya Visual Studio Code).
4. **Database:**
   - **Untuk pemakaian langsung (Direkomendasikan):** tidak perlu menginstal XAMPP atau MySQL, karena proyek memakai **SQLite** lokal secara default.
   - **Untuk integrasi MySQL (Opsional):** siapkan XAMPP / MySQL Server jika ingin menyimpan data pada server MySQL.

---

## Tutorial Instalasi Langkah demi Langkah

Ikuti langkah berikut secara berurutan dari awal sampai aplikasi berjalan di browser.

### Langkah 1: Clone Repository

Buka Terminal (PowerShell / Command Prompt di Windows, atau Terminal di macOS/Linux), masuk ke folder tempat Anda menyimpan proyek, lalu jalankan:

```powershell
git clone https://github.com/NorisukiNZk/Esurvey-masyarakat.git
cd Esurvey-masyarakat
```

### Langkah 2: Instal Seluruh Dependensi

```powershell
npm install
```

Tunggu hingga proses unduh seluruh paket selesai tanpa error.

### Langkah 3: Buat File Konfigurasi `.env`

Salin file template `.env.example` menjadi `.env`:

- **Windows (PowerShell):**
  ```powershell
  Copy-Item .env.example .env
  ```
- **macOS / Linux / Git Bash:**
  ```bash
  cp .env.example .env
  ```

Penjelasan isi variabel di dalam `.env`:

| Variabel | Fungsi | Contoh Nilai Lokal |
| :--- | :--- | :--- |
| `DATABASE_URL` | Alamat koneksi database Prisma | `"file:./dev.db"` (SQLite) |
| `SESSION_SECRET` | Kunci penandatanganan token sesi login (ganti dengan string acak minimal 32 karakter untuk produksi) | `"ganti-dengan-rahasia-panjang-minimal-32-karakter"` |
| `RATE_LIMIT_SALT` | Salt acak untuk hashing IP anti-spam | `"ganti-dengan-salt-acak-satker"` |
| `NEXT_PUBLIC_APP_URL` | Alamat dasar yang dicetak di dalam QR Code loket | `"http://localhost:3000"` atau `"http://192.168.1.7:3000"` |

*Catatan: Untuk lingkungan produksi HTTPS, Anda dapat menambahkan `COOKIE_SECURE="true"` di `.env` (pada HTTP lokal tidak perlu diset karena aplikasi otomatis menyesuaikan protokol).*

### Langkah 4: Siapkan Database dan Isi Data Awal (Seed)

1. Bangkitkan Prisma Client dan buat seluruh tabel database:
   ```powershell
   npx prisma generate
   npx prisma db push
   ```
2. Pilih salah satu perintah seed sesuai kebutuhan Anda:
   - **Untuk operasional bersih (tanpa data responden simulasi):**
     Membuat pengaturan Satker awal, 3 akun admin, 5 unit layanan default, 4 periode, template SKM (9 unsur), dan template SPAK (5 unsur).
     ```powershell
     npm run db:seed
     ```
   - **Untuk demo / presentasi / pengujian laporan (dengan data simulasi):**
     Mengisi data master ditambah 180 respon simulasi SKM (Triwulan I - IV), 35 respon simulasi SPAK, serta contoh kritik/saran dan tindak lanjut agar grafik dashboard dan seluruh 6+ report langsung terisi.
     ```powershell
     npm run db:seed:demo
     ```

### Langkah 5: Jalankan Server Aplikasi

Pilih salah satu mode menjalankan server:

- **Opsi A: Mode Development (Paling Mudah untuk Harian / Pengembangan)**
  ```powershell
  npm run dev
  ```
- **Opsi B: Mode Produksi (Lebih Cepat untuk Demo / Operasional Lokal)**
  ```powershell
  npm run build
  npm run start
  ```

Tunggu sampai muncul pesan **`✓ Ready`** beserta alamat server di terminal:
```text
- Local:   http://localhost:3000
- Network: http://<IP-LOKAL-ANDA>:3000
```

Biarkan jendela terminal tetap terbuka selama aplikasi digunakan. Untuk menghentikan server, klik di terminal lalu tekan **`Ctrl + C`**.

### Langkah 6: Akses dari Ponsel / Tablet (Satu Jaringan Wi-Fi)

Agar ponsel warga atau tablet Kiosk di jaringan Wi-Fi yang sama dapat membuka aplikasi dan memindai QR Code:
1. Cek IP lokal komputer server melalui terminal Windows:
   ```powershell
   ipconfig
   ```
   Catat angka **IPv4 Address** pada adaptor Wi-Fi (contoh: `192.168.1.7`).
2. Ubah nilai `NEXT_PUBLIC_APP_URL` di `.env` menjadi `http://192.168.1.7:3000`, lalu restart server agar QR Code yang dihasilkan di Admin Panel otomatis memakai alamat IP jaringan tersebut.
3. Buka `http://192.168.1.7:3000` dari browser ponsel/tablet yang terhubung ke Wi-Fi yang sama.

---

## Panduan Akses & Akun Default

### Daftar Alamat Utama

| Halaman | URL | Kegunaan |
| :--- | :--- | :--- |
| Portal Masyarakat | `http://localhost:3000` | Halaman utama pemilihan unit layanan untuk responden. |
| Transparansi Hasil IKM | `http://localhost:3000/hasil-ikm` | Publikasi terbuka nilai IKM, mutu A/B/C/D, skor unsur, dan unit layanan. |
| Form QR per Unit | `http://localhost:3000/s/satpas-sim` | Formulir langsung ke unit tertentu (`satpas-sim`, `skck`, `spkt`, `reskrim`, `lantas`). |
| Mode Kiosk Tablet | `http://localhost:3000/kiosk/satpas-sim` | Mode layar sentuh di loket dengan reset otomatis 5 detik. |
| Login Admin Panel | `http://localhost:3000/admin/login` | Masuk ke panel pengelola dan pusat laporan. |
| Pusat 6+ Laporan | `http://localhost:3000/admin/reports` | Pratinjau dan ekspor PDF/Excel (termasuk PDF Gabungan Anev 1-6) dan Raw Data. |

### Akun Awal Hasil Seed

> **Penting:** Segera ubah atau nonaktifkan akun default melalui menu **Pengguna & Peran** (`/admin/users`) sebelum digunakan pada lingkungan operasional resmi.

| Peran | Username | Password Default | Hak Akses |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `superadmin` | `AdminPolri#2026` | Akses penuh seluruh modul, manajemen pengguna, pengaturan Satker, logo, dan kop surat PDF. |
| **Operator Satker** | `operator` | `Operator#2026` | Kelola unit layanan & QR, kuesioner dinamis, periode, moderasi respon, tindak lanjut, dan seluruh laporan. |
| **Pimpinan / Evaluator** | `pimpinan` | `Pimpinan#2026` | Mode baca (read-only) untuk Dashboard Eksekutif, daftar tindak lanjut, audit log, dan ekspor seluruh 6+ laporan. |

### Konfigurasi Awal yang Disarankan Setelah Login

1. Masuk sebagai `superadmin`, buka **Pengaturan Satker** (`/admin/settings`).
2. Ubah **Nama Satker**, **Alamat**, **Kop Surat Baris 1 & 2**, serta **Nama, Pangkat/NRP, dan Jabatan Pimpinan** untuk tanda tangan laporan PDF.
3. Unggah **Logo Resmi Satker** (format PNG atau JPG maksimal 2 MB) untuk menggantikan penanda placeholder `[LOGO]`.
4. Buka **Unit Layanan & QR** (`/admin/units`) untuk menyesuaikan daftar loket dan mencetak poster QR Code.

---

## Pengelolaan Database & Migrasi ke MySQL (XAMPP)

### Melihat Isi Database Secara Visual (Prisma Studio)

Jika ingin memeriksa atau mengedit isi tabel secara visual (seperti phpMyAdmin), buka terminal baru di folder proyek lalu jalankan:

```powershell
npx prisma studio
```

Browser akan membuka antarmuka tabel database di `http://localhost:5555`.

### Mereset Database ke Kondisi Bersih (Menghapus Data Simulasi)

Hentikan server terlebih dahulu (`Ctrl + C`), lalu jalankan:

```powershell
Remove-Item -Force prisma\dev.db -ErrorAction SilentlyContinue
npx prisma db push
npm run db:seed
```

### Berpindah dari SQLite ke MySQL (XAMPP)

Skema `prisma/schema.prisma` dirancang portabel ke MySQL/MariaDB tanpa perubahan kode aplikasi:

1. Nyalakan service **MySQL** di XAMPP Control Panel.
2. Buka phpMyAdmin (`http://localhost/phpmyadmin`) dan buat database kosong baru bernama `e_survey_polri`.
3. Buka [prisma/schema.prisma](prisma/schema.prisma), ubah baris datasource:
   ```prisma
   datasource db {
     provider = "mysql"
     url      = env("DATABASE_URL")
   }
   ```
4. Buka `.env`, ganti `DATABASE_URL`:
   ```env
   DATABASE_URL="mysql://root:@localhost:3306/e_survey_polri"
   ```
   *(Sesuaikan username/password MySQL jika akun `root` di komputer Anda menggunakan password.)*
5. Sinkronkan skema dan isi data awal ke MySQL:
   ```powershell
   npx prisma generate
   npx prisma db push
   npm run db:seed
   ```
6. Jalankan ulang aplikasi dengan `npm run dev` (atau `npm run build` lalu `npm run start`).

---

## Pengujian & Validasi

Proyek dilengkapi pengujian otomatis untuk rumus IKM PermenPANRB No. 14 Tahun 2017, konsistensi agregasi 6+ laporan, validitas berkas ekspor PDF/Excel/CSV, serta alur autentikasi cookie sesi:

```powershell
# Menjalankan seluruh unit & integrasi test (Vitest)
npm test

# Pemeriksaan tipe TypeScript strict
npx tsc --noEmit

# Pemeriksaan kualitas kode (ESLint)
npm run lint

# Uji kompilasi production build
npm run build
```

---

## Pemecahan Masalah (Troubleshooting)

| Gejala / Error | Penyebab | Solusi |
| :--- | :--- | :--- |
| `Could not find a production build in the '.next' directory` | Menjalankan `npm run start` sebelum hasil build produksi dibuat. | Gunakan `npm run dev` untuk mode pengembangan, atau jalankan `npm run build` sampai selesai sebelum `npm run start`. |
| `ENOENT` pada folder `.next` saat build di Windows | `npm run dev` atau `npm run start` masih aktif berjalan saat `npm run build` dijalankan. | Hentikan server dengan `Ctrl + C`, hapus folder `.next` (`Remove-Item -Recurse -Force .next`), lalu jalankan ulang `npm run dev` atau `npm run build && npm run start`. |
| Port `3000` sudah digunakan (`EADDRINUSE`) | Ada proses server lain yang sedang memakai port `3000`. | Hentikan terminal server sebelumnya, atau jalankan di port lain: `npx next dev -p 3001`. |
| `EPERM` atau database terkunci saat `prisma db push` di Windows | File `prisma/dev.db` sedang dibuka oleh server Next.js atau Prisma Studio. | Hentikan server Next.js dan Prisma Studio terlebih dahulu, jalankan perintah Prisma, lalu nyalakan server kembali. |
| HP tidak bisa membuka alamat IP lokal (`http://192.168.x.x:3000`) | Berbeda jaringan Wi-Fi atau port `3000` diblokir Windows Defender Firewall. | Pastikan HP dan komputer berada di Wi-Fi yang sama, serta izinkan akses Node.js pada jaringan Private di Windows Firewall. |
