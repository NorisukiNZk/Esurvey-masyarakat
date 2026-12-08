# E-Survey Polri

Sistem evaluasi kinerja pelayanan publik berbasis web untuk satu Satuan Kerja Kepolisian (tingkat Polres/Satker) yang melayani berbagai unit pelayanan masyarakat (Satpas SIM, SKCK, SPKT, Reskrim, Samsat/Lantas, dan unit tambahan lainnya).

Aplikasi ini dirancang dengan dua prioritas utama:
1. **Kemudahan bagi masyarakat lintas usia (termasuk usia 30 sampai 60+ tahun):** alur pengisian terpandu satu pertanyaan per layar, bebas istilah teknis di beranda publik, ikon ekspresi visual pada pilihan skala, header 1 baris responsif, serta tombol pengatur ukuran huruf (**Perbesar Huruf**).
2. **Akurasi evaluasi dan pelaporan resmi bagi pengelola Satker & Pimpinan:** perhitungan Indeks Kepuasan Masyarakat (IKM) mengacu pada **PermenPANRB Nomor 14 Tahun 2017**, dukungan Survei Persepsi Anti Korupsi (**SPAK**) dan kuesioner dinamis, hak akses bertingkat (RBAC), generator QR Code & Poster A4 loket, serta **6 laporan wajib + 1 ekspor data mentah** dalam format PDF ber-kop surat dan Excel.

---

## Daftar Isi

1. [Bahan yang Harus Disiapkan Sebelum Instalasi](#bahan-yang-harus-disiapkan-sebelum-instalasi)
2. [Ringkasan Cepat Instalasi (Quick Start)](#ringkasan-cepat-instalasi-quick-start)
3. [Tutorial Instalasi Lengkap Langkah demi Langkah](#tutorial-instalasi-lengkap-langkah-demi-langkah)
4. [Panduan Akses, Akun Default & Persiapan Go-Live](#panduan-akses-akun-default--persiapan-go-live)
5. [Fitur Utama](#fitur-utama)
6. [Standar Perhitungan IKM](#standar-perhitungan-ikm)
7. [Daftar 6 Laporan Wajib + Bonus Data Mentah](#daftar-6-laporan-wajib--bonus-data-mentah)
8. [Arsitektur, Teknologi & Struktur Direktori](#arsitektur-teknologi--struktur-direktori)
9. [Pengelolaan Database & Migrasi ke MySQL (XAMPP)](#pengelolaan-database--migrasi-ke-mysql-xampp)
10. [Pengujian & Validasi](#pengujian--validasi)
11. [Pemecahan Masalah (Troubleshooting)](#pemecahan-masalah-troubleshooting)

---

## Bahan yang Harus Disiapkan Sebelum Instalasi

Agar proses instalasi di komputer baru berjalan lancar tanpa hambatan, siapkan terlebih dahulu bahan perangkat lunak dan data instansi berikut.

### A. Bahan Perangkat Lunak (Software)

| No | Bahan | Status | Versi & Tautan Resmi | Kegunaan & Cara Cek di Terminal |
| :--- | :--- | :--- | :--- | :--- |
| **1** | **Node.js** *(otomatis termasuk `npm` dan `npx`)* | **Wajib** | Versi **20.19+** (disarankan **Node.js 22 LTS** atau **24**) di https://nodejs.org | Menjalankan server aplikasi Next.js, Prisma, dan seluruh paket proyek. Cek: `node -v` dan `npm -v`. |
| **2** | **Git** | **Disarankan** *(bisa lewat Download ZIP)* | Versi terbaru di https://git-scm.com | Mengunduh dan memperbarui source code dari GitHub. Cek: `git --version`. Jika tidak memasang Git, gunakan tombol **Code -> Download ZIP** di halaman GitHub. |
| **3** | **Browser Modern** | **Wajib** | Google Chrome, Microsoft Edge, atau Mozilla Firefox terbaru | Membuka Portal Masyarakat, Mode Kiosk, dan Admin Panel. |
| **4** | **Editor Teks** | **Wajib** | Visual Studio Code (https://code.visualstudio.com) atau Notepad bawaan Windows | Membuka dan menyunting file konfigurasi `.env` jika diperlukan. |
| **5** | **Koneksi Internet** | **Hanya saat instalasi awal** | Stabil saat menjalankan `npm install` (sekitar 2 - 5 menit) | Mengunduh paket aplikasi sekali di awal. Setelah selesai terpasang, aplikasi dapat berjalan **100% lokal / jaringan Wi-Fi LAN kantor tanpa internet**. |
| **6** | **XAMPP / MySQL Server** | **Opsional (Tidak Wajib)** | https://www.apachefriends.org | **Tidak dibutuhkan** untuk instalasi standar karena aplikasi sudah memakai database lokal **SQLite** yang langsung jalan. Hanya perlu disiapkan jika Anda ingin memindahkan database ke MySQL. |

> **Catatan Penting Pengguna Windows saat Instal Node.js:**
> Saat menjalankan installer Node.js, biarkan semua pengaturan default tetap tercentang (terutama **Add to PATH**). Setelah instalasi selesai, **tutup semua jendela Terminal / PowerShell yang terbuka**, lalu buka jendela Terminal baru agar perintah `node` dan `npm` langsung dikenali.

### B. Bahan Data Instansi (Disiapkan untuk Pengaturan Setelah Aplikasi Jalan)

Siapkan bahan berikut agar operator bisa langsung menyesuaikan identitas Satker melalui menu **Pengaturan Satker** (`/admin/settings`):
1. **Logo Resmi Satker:** format `.png` atau `.jpg`, ukuran maksimal **2 MB** (file `.png` latar transparan disarankan agar rapi di header dan Kop Surat PDF).
2. **Identitas Satker:** Nama Satker (contoh: `Polres Kota Contoh`), Alamat Lengkap, Nomor Telepon, Email pelayanan, serta teks Kop Surat Baris 1 dan Baris 2.
3. **Data Penandatangan Laporan PDF:** Nama Pimpinan, Pangkat/NRP, dan Jabatan Pimpinan.
4. **Daftar Unit Layanan / Loket:** sudah tersedia 5 unit bawaan (Satpas SIM, Pelayanan SKCK, SPKT, Pelayanan Reskrim, Samsat/Lantas) dan dapat ditambah atau diubah kapan saja di menu **Unit Layanan & QR**.

---

## Ringkasan Cepat Instalasi (Quick Start)

Jika **Node.js** dan **Git** sudah terpasang di komputer Anda, cukup jalankan 5 blok perintah berikut di PowerShell (Windows):

```powershell
# 1. Unduh proyek dan masuk ke foldernya
git clone https://github.com/NorisukiNZk/Esurvey-masyarakat.git
cd Esurvey-masyarakat

# 2. Instal seluruh paket dependensi
npm install

# 3. Buat file konfigurasi .env dari template
Copy-Item .env.example .env

# 4. Buat database SQLite dan isi data awal (gunakan db:seed:demo jika ingin contoh data grafik)
npx prisma generate
npx prisma db push
npm run db:seed:demo

# 5. Jalankan server aplikasi
npm run dev
```

Setelah muncul pesan `Ready`, buka browser dan akses **`http://localhost:3000`** (Portal Masyarakat) atau **`http://localhost:3000/admin/login`** (Admin Panel).

---

## Tutorial Instalasi Lengkap Langkah demi Langkah

Ikuti panduan rinci berikut jika baru pertama kali memasang aplikasi ini di komputer kantor atau laptop pribadi.

### Langkah 1: Pastikan Node.js Sudah Terpasang dengan Benar

Buka **PowerShell** atau **Command Prompt** di Windows (tekan tombol Windows, ketik `PowerShell`, lalu Enter), kemudian ketik:

```powershell
node -v
npm -v
```

Pastikan muncul angka versi (contoh: `v22.x.x` atau `v24.x.x` untuk Node, dan `10.x.x` atau `11.x.x` untuk npm). Jika muncul error `'node' is not recognized`, instal Node.js terlebih dahulu dari https://nodejs.org lalu buka ulang terminal.

### Langkah 2: Ambil Source Code Aplikasi

Pilih salah satu cara yang paling mudah bagi Anda:

- **Cara A: Menggunakan Git (Disarankan)**
  Masuk ke folder tempat Anda ingin menyimpan aplikasi (misalnya `Documents` atau drive `D:`), lalu jalankan:
  ```powershell
  git clone https://github.com/NorisukiNZk/Esurvey-masyarakat.git
  cd Esurvey-masyarakat
  ```

- **Cara B: Tanpa Git (Unduh ZIP dari Browser)**
  1. Buka halaman repository https://github.com/NorisukiNZk/Esurvey-masyarakat di browser.
  2. Klik tombol hijau **`<> Code`** lalu pilih **`Download ZIP`**.
  3. Ekstrak file ZIP ke folder pilihan Anda (misalnya `D:\Aplikasi\Esurvey-masyarakat`).
  4. Buka folder hasil ekstrak tersebut, klik kanan di area kosong folder, lalu pilih **Open in Terminal** (atau buka PowerShell lalu ketik `cd D:\Aplikasi\Esurvey-masyarakat`).

### Langkah 3: Instal Seluruh Paket Aplikasi

Pastikan terminal Anda berada di dalam folder proyek (folder yang berisi file `package.json`), lalu jalankan:

```powershell
npm install
```

Tunggu hingga proses selesai tanpa pesan `npm error`. Langkah ini akan membuat folder `node_modules` yang berisi seluruh library aplikasi.

### Langkah 4: Buat File Konfigurasi `.env`

Salin file template `.env.example` menjadi `.env`:

- **Windows PowerShell:**
  ```powershell
  Copy-Item .env.example .env
  ```
- **Windows Command Prompt (CMD):**
  ```cmd
  copy .env.example .env
  ```
- **macOS / Linux / Git Bash:**
  ```bash
  cp .env.example .env
  ```

> **Untuk uji coba lokal pertama kali:** Anda **tidak perlu mengubah isi `.env`** karena pengaturan bawaannya sudah siap langsung dipakai dengan database SQLite.

Penjelasan variabel di dalam `.env` bila nanti ingin disesuaikan untuk operasional resmi:

| Variabel | Fungsi | Contoh Nilai |
| :--- | :--- | :--- |
| `DATABASE_URL` | Alamat koneksi database Prisma | `"file:./dev.db"` (SQLite default) |
| `SESSION_SECRET` | Kunci penandatanganan sesi login (ganti string acak min. 32 karakter saat go-live) | `"rahasia-satker-panjang-minimal-32-karakter"` |
| `RATE_LIMIT_SALT` | Salt acak untuk hashing IP anti-spam | `"salt-acak-satker-2026"` |
| `NEXT_PUBLIC_APP_URL` | Alamat dasar QR Code (opsional untuk LAN karena aplikasi sudah mendeteksi IP browser otomatis; isi domain resmi jika sudah online) | `"http://localhost:3000"` atau `"https://survei.polrescontoh.go.id"` |

*Catatan HTTPS: Untuk server produksi ber-SSL (`https://`), Anda dapat menambahkan `COOKIE_SECURE="true"` di `.env`. Pada HTTP lokal/intranet tidak perlu diset karena sistem otomatis menyesuaikan protokol.*

### Langkah 5: Siapkan Database dan Isi Data Awal (Seed)

1. Bangkitkan Prisma Client dan buat seluruh 10 tabel database:
   ```powershell
   npx prisma generate
   npx prisma db push
   ```
2. Pilih **salah satu** perintah isi data awal sesuai kebutuhan:
   - **Pilihan 1 (Operasional Bersih, Tanpa Data Simulasi):**
     Membuat pengaturan Satker awal, 3 akun pengelola, 5 unit layanan default, 4 periode, template SKM (9 unsur), dan template SPAK (5 unsur).
     ```powershell
     npm run db:seed
     ```
   - **Pilihan 2 (Mode Demo / Presentasi / Uji Grafik & 6+ Laporan):**
     Mengisi data master ditambah 180 respon simulasi SKM (Triwulan I - IV), 35 respon simulasi SPAK, serta contoh masukan dan tindak lanjut agar Dashboard dan seluruh laporan langsung terisi.
     ```powershell
     npm run db:seed:demo
     ```
     *(Data simulasi dapat dihapus bersih kapan saja lewat 1 klik di menu **Pengaturan Satker** sebelum dipakai resmi.)*

### Langkah 6: Jalankan Server Aplikasi

Pilih salah satu mode menjalankan server:

- **Opsi A: Mode Development (Paling Cepat Dimulai untuk Harian / Uji Coba)**
  ```powershell
  npm run dev
  ```
- **Opsi B: Mode Produksi (Lebih Ringan & Cepat untuk Operasional Kantor / Tablet Kiosk)**
  ```powershell
  npm run build
  npm run start
  ```

Tunggu hingga terminal menampilkan pesan **`Ready`** beserta alamat akses:
```text
- Local:   http://localhost:3000
- Network: http://<IP-LOKAL-KOMPUTER>:3000
```

Biarkan jendela terminal tetap terbuka selama aplikasi digunakan. Untuk menghentikan server, klik di dalam terminal lalu tekan **`Ctrl + C`**.

### Langkah 7: Akses dari HP Warga / Tablet Kiosk (Satu Jaringan Wi-Fi / LAN Kantor)

Agar HP masyarakat atau tablet loket di jaringan Wi-Fi yang sama bisa membuka aplikasi dan memindai QR Code:
1. Cek alamat IP lokal komputer server di terminal Windows:
   ```powershell
   ipconfig
   ```
   Catat angka **IPv4 Address** pada koneksi Wi-Fi / LAN aktif (contoh: `192.168.1.7`).
2. Buka Admin Panel lewat alamat IP tersebut di browser komputer server, yaitu `http://192.168.1.7:3000/admin/unit-layanan`. QR Code dan Poster A4 akan **otomatis menggunakan alamat `http://192.168.1.7:3000`** saat `NEXT_PUBLIC_APP_URL` masih bawaan localhost (atau Anda juga dapat menuliskannya permanen di `.env` lalu restart server).
3. Pastikan HP/tablet berada di jaringan Wi-Fi yang sama, lalu pindai QR Code atau buka `http://192.168.1.7:3000`.

---

## Panduan Akses, Akun Default & Persiapan Go-Live

### Daftar Alamat Utama

| Halaman | URL | Kegunaan |
| :--- | :--- | :--- |
| Portal Masyarakat | `http://localhost:3000` | Halaman utama pemilihan unit layanan untuk responden. |
| Transparansi Hasil IKM | `http://localhost:3000/hasil-ikm` | Publikasi terbuka nilai IKM, mutu A/B/C/D, skor unsur, dan unit layanan. |
| Cek Status Masukan | `http://localhost:3000/cek-status` | Pelacakan status tindak lanjut saran/pengaduan berdasarkan Kode Bukti Survei. |
| Form QR per Unit | `http://localhost:3000/s/satpas-sim` | Formulir langsung ke unit tertentu (`satpas-sim`, `skck`, `spkt`, `reskrim`, `lantas`). |
| Mode Kiosk Tablet | `http://localhost:3000/kiosk/satpas-sim` | Mode layar sentuh terkunci di loket dengan reset 5 detik setelah kirim dan 90 detik tanpa aktivitas. |
| Login Admin Panel | `http://localhost:3000/admin/masuk` | Masuk ke panel pengelola dan pusat laporan (URL lama `/admin/login` otomatis dialihkan). |
| Pusat 6+ Laporan | `http://localhost:3000/admin/laporan` | Pratinjau dan ekspor PDF/Excel (termasuk PDF Gabungan Anev 1-6) dan Raw Data. |

### Akun Awal Hasil Seed

> **Penting:** Segera ubah password default melalui menu **Pengaturan Satker** (`/admin/pengaturan`) untuk akun sendiri dan **Pengguna & Peran** (`/admin/pengguna`) sebelum aplikasi dipakai pada operasional resmi.

| Peran | Username | Password Default | Hak Akses |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `superadmin` | `AdminPolri#2026` | Akses penuh seluruh modul, manajemen pengguna, pengaturan Satker, logo, hapus data simulasi, dan kop surat PDF. |
| **Operator Satker** | `operator` | `Operator#2026` | Kelola unit layanan & QR, kuesioner dinamis, periode, moderasi respon, tindak lanjut, dan seluruh laporan. |
| **Pimpinan / Evaluator** | `pimpinan` | `Pimpinan#2026` | Mode baca (read-only) untuk Dashboard Eksekutif, daftar tindak lanjut, audit log, dan ekspor seluruh 6+ laporan. |

### Checklist Persiapan Sebelum Dipakai Resmi (Go-Live)

1. Login sebagai `superadmin` melalui `/admin/masuk`, lalu buka **Pengaturan Satker** (`/admin/pengaturan`).
2. Ubah **Nama Satker**, **Alamat**, **Telepon**, **Kop Surat Baris 1 & 2**, serta **Nama, Pangkat/NRP, dan Jabatan Pimpinan**.
3. Unggah **Logo Resmi Satker** (format PNG/JPG maks. 2 MB) untuk menggantikan penanda `[LOGO]`.
4. Ganti password akun `superadmin` di **Pengaturan Satker**, lalu reset/atur akun `operator` dan `pimpinan` di **Pengguna & Peran** (`/admin/pengguna`).
5. Jika sebelumnya mengisi data uji dengan `npm run db:seed:demo`, klik tombol **Hapus Data Simulasi Demo** di `/admin/pengaturan` agar skor mulai dari data masyarakat asli.
6. Pastikan periode berjalan sudah aktif dan target sampelnya sesuai di **Periode Survei** (`/admin/periode`).
7. Buka **Unit Layanan & QR** (`/admin/unit-layanan`), sesuaikan daftar loket, lalu cetak **Poster QR A4** untuk ditempel di masing-masing meja pelayanan.

---

## Fitur Utama

### Portal Masyarakat (`/`, `/s/[slug]`, `/kiosk/[slug]`, `/hasil-ikm`, `/cek-status`)
- **Akses langsung tanpa login:** masyarakat cukup memilih unit layanan di beranda atau memindai QR Code di meja loket agar unit layanan langsung terpilih otomatis.
- **Ramah usia 30 - 60+ tahun & responsif di semua layar:** header publik 1 baris ramping di HP, footer konsisten, pengisian terpandu satu pertanyaan per layar dengan transisi maju/mundur yang jelas (`prefers-reduced-motion` didukung penuh), tombol **Perbesar Huruf**, **simpan draf otomatis** di mode Web/QR agar jawaban tidak hilang saat refresh, penghitung karakter saran, indikator `"Sudah dipilih"`, dan 4 pilihan jawaban besar dengan ikon ekspresi garis SVG.
- **Bukti Survei Praktis & Tawaran Lanjut SPAK (`/terima-kasih`):** dilengkapi tombol **Salin Kode Bukti**, **Cetak / Simpan Bukti**, tautan langsung ke pelacakan status, serta tawaran opsional 1 klik untuk melanjutkan ke Survei Persepsi Anti Korupsi (SPAK) setelah selesai mengisi SKM.
- **Halaman Transparansi Publik (`/hasil-ikm`) & Cek Status Tindak Lanjut (`/cek-status`):** publikasi terbuka Nilai IKM Satker dan predikat mutu A/B/C/D secara agregat, serta pelacakan status penanganan masukan (`Baru`, `Diproses`, `Selesai`) dan tanggapan resmi petugas menggunakan Kode Bukti Survei.
- **Mode Kiosk Loket & PWA Ringan (`/kiosk/[slug]`, `/manifest.webmanifest`):** mendukung pemasangan *Add to Home Screen* layar penuh di tablet loket, header terkunci agar warga tidak keluar ke beranda, reset otomatis 5 detik setelah kirim, tombol `Mulai Ulang`, dan auto-reset 90 detik tanpa aktivitas.
- **Proteksi kualitas data:** rate limiting per IP ter-hash (tanpa menyimpan IP mentah) dan field honeypot anti-bot untuk mencegah spam massal.

### Admin Panel Berbasis Hak Akses (`/admin`)
- **RBAC 3 Peran, Lencana Antrean, Toast & Lompat Cepat (`Ctrl + K`):** `SUPER_ADMIN`, `OPERATOR`, dan `PIMPINAN` dengan sidebar desktop dan drawer mobile beranimasi, lencana antrean keluhan baru / permohonan reset sandi / periode berakhir, notifikasi toast untuk setiap aksi simpan, serta jendela pencarian cepat **`Ctrl + K`** untuk melompat langsung ke menu operasional maupun 7 tab laporan.
- **Dashboard Eksekutif & Rekomendasi Perbaikan Otomatis:** menampilkan nilai IKM dan predikat mutu Satker, pengingat otomatis periode berakhir, progres target sampel, 3 unsur terendah beserta rekomendasi langkah perbaikan otomatis (U1 - U9 & SPAK), pengaduan belum ditangani, grafik perbandingan unit, dan grafik tren triwulan.
- **Unit Layanan, Poster QR A4 & Rapor PDF Unit (`/admin/unit-layanan`, `/admin/unit-layanan/[id]/poster`):** tambah/ubah/aktifkan unit layanan, unduh QR PNG, cetak **Poster QR A4** ber-kop Satker, serta unduh **Rapor Kinerja PDF 1 halaman khusus per unit** untuk bahan rapat Kanit/Ka SPKT.
- **Kuesioner Dinamis / Survey Builder (`/admin/kuesioner`):** template bawaan SKM 9 unsur dan SPAK 5 unsur, buat survei baru, **duplikasi kuesioner** sekali klik sebagai draf baru, ubah urutan pertanyaan (`Naik`/`Turun`), serta validasi minimal 1 pertanyaan aktif tanpa merusak snapshot data periode lama.
- **Operasional, Backup & Keamanan:** manajemen periode & ubah target responden (`/admin/periode`), pencarian kode bukti + rentang tanggal + moderasi respon (`/admin/responden`), pencarian kode bukti + catatan tindak lanjut (`/admin/tindak-lanjut`), manajemen akun + antrean Lupa Kata Sandi + indikator kekuatan kata sandi (`/admin/pengguna`), ganti password dengan indikator kekuatan sandi, hapus data demo & **unduh cadangan data JSON** khusus Super Admin (`/admin/pengaturan`), anti brute-force login (HTTP 429), security HTTP headers, serta **Audit Log** dengan filter jenis aksi, petugas, dan pencarian (`/admin/log-aktivitas`).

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

Seluruh laporan tersedia di menu **Pusat 6+ Laporan** (`/admin/laporan`) dengan navigasi tab yang mendukung panah kiri/kanan keyboard, filter terpadu (Instrumen Survei, Periode, Unit Layanan, dan Rentang Tanggal), pratinjau interaktif, cetak browser, serta ekspor berkas:

| No | Nama Laporan | Ringkasan Isi | Format Ekspor |
| :--- | :--- | :--- | :--- |
| **1** | **Rekapitulasi IKM & Nilai Mutu** | Ringkasan total responden valid, NRR, NRR tertimbang, nilai konversi IKM, predikat mutu A/B/C/D, dan tabel unsur. | PDF Resmi, Excel (`.xlsx`), Cetak |
| **2** | **Analisis per Unsur Pelayanan** | Grafik skor per unsur (`U1 - U9` / dinamis), distribusi jumlah & persentase skor 1 sampai 4, peringkat unsur, serta 3 prioritas perbaikan. | PDF Resmi, Excel (`.xlsx`), Cetak |
| **3** | **Perbandingan & Peringkat Unit Layanan** | Ranking antar unit layanan (SIM, SKCK, SPKT, Reskrim, Lantas, dll.), selisih terhadap rata-rata Satker, dan unsur terlemah tiap unit. | PDF Resmi, Excel (`.xlsx`), Cetak |
| **4** | **Tren Kinerja Periodik** | Pergerakan nilai IKM dan volume responden berdasarkan pengelompokan Bulanan, Triwulan (TW I - IV), atau Semester (I - II) beserta selisih periode. | PDF Resmi, Excel (`.xlsx`), Cetak |
| **5** | **Demografi & Sebaran Responden** | Progres capaian target sampel serta rincian jenis kelamin, kelompok usia, pendidikan, pekerjaan, kanal pengisian, dan sebaran per unit. | PDF Resmi, Excel (`.xlsx`), Cetak |
| **6** | **Kritik, Saran & Tindak Lanjut** | Rasio penyelesaian pengaduan (`Baru`, `Diproses`, `Selesai`) beserta daftar masukan masyarakat dan catatan realisasi perbaikan petugas. | PDF Resmi, Excel (`.xlsx`), Cetak |
| **7** | **Data Mentah / Raw Data (Bonus)** | Matriks jawaban lengkap per responden (kode referensi, tanggal, unit, demografi, skor `U1..Un`, rata-rata, dan masukan) untuk verifikasi/audit. | PDF, Excel (`.xlsx`), CSV (UTF-8) |

*Seluruh keluaran PDF otomatis menyertakan kop surat Satker, logo resmi (format PNG/JPG bila sudah diunggah di Pengaturan), metadata filter, blok tanda tangan pimpinan, dan penomoran halaman. Tersedia pula tombol **PDF Gabungan Anev (1-6)** untuk mengunduh Report 1 sampai Report 6 dalam satu berkas PDF utuh.*

---

## Arsitektur, Teknologi & Struktur Direktori

```mermaid
flowchart TD
    Warga["Masyarakat (HP via QR / Browser / Tablet Kiosk)"]
    Admin["Pengelola (Super Admin / Operator / Pimpinan)"]

    subgraph App["Next.js 15 Fullstack (TypeScript)"]
        UI["Portal Publik & Admin Panel (React 19 + Tailwind CSS v4 + CivicCharts SVG)"]
        API["Route Handlers API (/api/public, /api/auth, /api/admin, /api/uploads)"]
        Auth["Middleware JWT (jose) + bcryptjs + RBAC + Brute-Force Guard + AuditLog"]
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
| Styling & Visualisasi | Tailwind CSS v4, CivicCharts (komponen grafik SVG murni tanpa library chart berat) |
| Database & ORM | Prisma 6 (`@prisma/client`), SQLite default (skema portabel ke MySQL / MariaDB) |
| Autentikasi & Validasi | `jose` (JWT HTTP-only cookie), `bcryptjs`, `zod` |
| Ekspor & QR Code | `jspdf`, `jspdf-autotable`, `exceljs`, `qrcode` |
| Pengujian | Vitest (`vitest run`), TypeScript strict (`tsc --noEmit`), ESLint |

```text
aplikasi-esurvey-polri/
├── docs/
│   └── Panduan-Edit-dan-Live-Coding-E-Survey-Polri.pdf
├── prisma/
│   ├── schema.prisma            # Skema 10 tabel database (SQLite / MySQL portabel)
│   └── seed.ts                  # Seed master data + mode simulasi (--demo)
├── public/
│   └── uploads/                 # Lokasi penyimpanan logo Satker yang diunggah admin
├── src/
│   ├── middleware.ts            # Proteksi sesi untuk /admin/* dan /api/admin/*
│   ├── app/
│   │   ├── page.tsx             # Beranda pemilihan layanan publik
│   │   ├── hasil-ikm/           # Halaman transparansi hasil IKM publik
│   │   ├── cek-status/          # Pelacakan status tindak lanjut warga
│   │   ├── s/[unitSlug]/        # Formulir survei tujuan QR Code & Web
│   │   ├── kiosk/[unitSlug]/    # Mode tablet Kiosk terkunci (auto-reset 5s & 90s)
│   │   ├── terima-kasih/        # Halaman bukti penerimaan survei
│   │   ├── not-found.tsx        # Halaman 404 ramah Bahasa Indonesia
│   │   ├── icon.svg             # Favicon resmi perisai navy-emas
│   │   ├── admin/
│   │   │   ├── masuk/           # Halaman login pengelola & lupa kata sandi
│   │   │   ├── unit-layanan/[id]/poster/ # Halaman khusus cetak Poster QR A4
│   │   │   └── (panel)/         # Dashboard, laporan, unit-layanan, kuesioner, periode, responden, tindak-lanjut, pengguna, log-aktivitas, pengaturan
│   │   └── api/                 # Endpoint REST API (public, auth, admin, reports, export, uploads)
│   ├── komponen/                # HeaderPublik, FooterPublik, FormulirSurvei, KerangkaAdmin, DasborAdmin, PusatLaporan, GrafikSurvei, dll.
│   └── pustaka/
│       ├── analitik/            # Engine IKM PermenPANRB 14/2017, agregasi 6+ report, rekomendasi unsur, & test Vitest
│       ├── autentikasi/         # JWT session, cookie helper, RBAC, & test autentikasi
│       ├── ekspor/              # Generator PDF resmi (pembuat-pdf.ts) dan Excel/CSV (pembuat-excel.ts)
│       ├── keamanan/            # Rate limiting publik, anti brute-force login, & batas lacak status
│       ├── konstanta.ts         # Daftar label, opsi demografi, katalog 7 laporan, & format tanggal/angka
│       ├── log-audit.ts         # Pencatatan otomatis aktivitas admin
│       ├── prisma.ts            # Koneksi tunggal Prisma Client
│       └── url.ts               # Resolusi otomatis alamat LAN/domain untuk QR Code & Poster
├── DESIGN.md                    # Kontrak arah visual dan standar aksesibilitas proyek
├── .env.example                 # Template konfigurasi environment
└── package.json                 # Daftar paket dan skrip npm
```

---

## Pengelolaan Database & Migrasi ke MySQL (XAMPP)

### Melihat Isi Database Secara Visual (Prisma Studio)

Jika ingin memeriksa atau mengedit isi tabel secara visual (seperti phpMyAdmin), buka terminal baru di folder proyek lalu jalankan:

```powershell
npx prisma studio
```

Browser akan membuka antarmuka tabel database di `http://localhost:5555`.

### Mereset Database ke Kondisi Bersih

- **Cara Paling Mudah (Menghapus Data Simulasi Demo Saja):** Login sebagai `superadmin`, buka **Pengaturan Satker** (`/admin/pengaturan`), lalu klik **Hapus Data Simulasi Demo**.
- **Cara Reset Total File Database SQLite:** Hentikan server terlebih dahulu (`Ctrl + C`), lalu jalankan:
  ```powershell
  Remove-Item -Force prisma\dev.db -ErrorAction SilentlyContinue
  npx prisma db push
  npm run db:seed
  ```

### Berpindah dari SQLite ke MySQL (XAMPP)

Skema `prisma/schema.prisma` dirancang portabel ke MySQL/MariaDB tanpa perubahan kode aplikasi:

1. Nyalakan service **MySQL** di XAMPP Control Panel.
2. Cek kesiapan port MySQL, file `.env`, dan `prisma/schema.prisma` secara otomatis lewat skrip verifikasi:
   ```powershell
   npm run db:check:mysql
   ```
3. Buka phpMyAdmin (`http://localhost/phpmyadmin`) dan buat database kosong baru bernama `e_survey_polri`.
4. Buka [prisma/schema.prisma](prisma/schema.prisma), ubah baris datasource:
   ```prisma
   datasource db {
     provider = "mysql"
     url      = env("DATABASE_URL")
   }
   ```
5. Buka `.env`, ganti `DATABASE_URL`:
   ```env
   DATABASE_URL="mysql://root:@localhost:3306/e_survey_polri"
   ```
   *(Sesuaikan username/password MySQL jika akun `root` di komputer Anda menggunakan password.)*
6. Sinkronkan skema dan isi data awal ke MySQL:
   ```powershell
   npx prisma generate
   npx prisma db push
   npm run db:seed
   ```
7. Jalankan ulang aplikasi dengan `npm run dev` (atau `npm run build` lalu `npm run start`).

---

## Pengujian & Validasi

Proyek dilengkapi pengujian otomatis untuk rumus IKM PermenPANRB No. 14 Tahun 2017, resolusi URL LAN/QR, konsistensi agregasi 6+ laporan, validitas berkas ekspor PDF/Excel/CSV, serta alur autentikasi & anti brute-force:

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
| `'node' / 'npm' is not recognized` di Windows | Node.js belum terpasang, atau terminal dibuka sebelum instalasi selesai. | Pasang Node.js LTS dari https://nodejs.org, lalu **tutup dan buka ulang** PowerShell/CMD. |
| `npm.ps1 cannot be loaded because running scripts is disabled` di PowerShell | Kebijakan keamanan bawaan PowerShell Windows memblokir skrip lokal. | Jalankan sekali: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` (jawab `Y`), atau jalankan perintah lewat **Command Prompt (CMD)**. |
| `Could not find a production build in the '.next' directory` | Menjalankan `npm run start` sebelum hasil build produksi dibuat. | Gunakan `npm run dev` untuk mode pengembangan, atau jalankan `npm run build` sampai selesai sebelum `npm run start`. |
| `ENOENT` pada folder `.next` saat build di Windows | `npm run dev` atau `npm run start` masih aktif berjalan saat `npm run build` dijalankan. | Hentikan server dengan `Ctrl + C`, hapus folder `.next` (`Remove-Item -Recurse -Force .next`), lalu jalankan ulang `npm run dev` atau `npm run build && npm run start`. |
| Port `3000` sudah digunakan (`EADDRINUSE`) | Ada proses server lain yang sedang memakai port `3000`. | Hentikan terminal server sebelumnya, atau jalankan di port lain: `npx next dev -p 3001`. |
| `EPERM` atau database terkunci saat `prisma db push` di Windows | File `prisma/dev.db` sedang dibuka oleh server Next.js atau Prisma Studio. | Hentikan server Next.js dan Prisma Studio terlebih dahulu, jalankan perintah Prisma, lalu nyalakan server kembali. |
| HP tidak bisa membuka alamat IP lokal (`http://192.168.x.x:3000`) | Berbeda jaringan Wi-Fi atau port `3000` diblokir Windows Defender Firewall. | Pastikan HP dan komputer berada di Wi-Fi yang sama, serta izinkan akses Node.js pada jaringan **Private** di Windows Defender Firewall. |
| Lupa kata sandi akun `superadmin` (tidak ada Super Admin cadangan) | Kata sandi sudah diubah dan terlupa. | Jalankan perintah reset darurat di terminal folder proyek: `node -e "const { PrismaClient } = require('@prisma/client'); const bcrypt = require('bcryptjs'); (async () => { const p = new PrismaClient(); await p.user.update({ where: { username: 'superadmin' }, data: { passwordHash: await bcrypt.hash('AdminPolri#2026', 10), isActive: true } }); await p.\$disconnect(); console.log('Reset selesai'); })();"` |
