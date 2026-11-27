# E-Survey Polri (Penilaian Kinerja Pelayanan Masyarakat)

Aplikasi web fullstack (Next.js 15, TypeScript, Prisma 6, Tailwind CSS) untuk pelaksanaan Survei Kepuasan Masyarakat (**SKM** sesuai PermenPANRB Nomor 14 Tahun 2017), Survei Persepsi Anti Korupsi (**SPAK**), serta kuesioner dinamis pada satu Satuan Kerja (Polres) dengan berbagai unit layanan publik.

## Fitur Utama

1. **Portal Masyarakat & QR Code per Loket (`/`, `/s/[unitSlug]`, `/kiosk/[unitSlug]`):**
   - Akses langsung tanpa login via pindai QR Code di meja loket.
   - Alur 3 langkah: Profil Demografi SKM, Penilaian Unsur (skala 1 - 4), dan Kritik/Saran/Pengaduan.
   - Mode Kiosk layar sentuh dengan reset otomatis 5 detik setelah pengiriman.
   - Proteksi anti-spam (rate limiting per IP ter-hash + honeypot).
2. **Admin Panel Berbasis Hak Akses / RBAC (`/admin`):**
   - Peran: `SUPER_ADMIN`, `OPERATOR`, dan `PIMPINAN` (read-only evaluasi & ekspor).
   - Dashboard Eksekutif berorientasi keputusan (Skor IKM & Mutu A/B/C/D, 3 Unsur Terlemah, Pengaduan Belum Ditangani, Komparasi Unit, Tren Triwulan).
   - Manajemen Unit Layanan & Generator Poster QR Code (unduh PNG & cetak A4).
   - Survey Builder Dinamis (SKM 9 unsur bawaan, SPAK 5 unsur, dan pembuatan survei kustom baru tanpa merusak data historis).
   - Manajemen Periode Survei, Moderasi Respon Anomali, Kotak Masuk Kritik & Tindak Lanjut, Manajemen Pengguna, Audit Log, dan Pengaturan Satker + Upload Logo Resmi.
3. **Pusat 6 Report Wajib + Bonus Raw Data (`/admin/reports`):**
   - Report 1: Rekapitulasi IKM & Nilai Mutu (PermenPANRB 14/2017)
   - Report 2: Analisis per Unsur Pelayanan (U1 - U9 / Dinamis)
   - Report 3: Perbandingan & Peringkat Antar Unit Layanan
   - Report 4: Tren Kinerja Periodik (Bulanan / Triwulan / Semester)
   - Report 5: Demografi & Sebaran Responden (+ Capaian Target Sampel)
   - Report 6: Kritik, Saran, Pengaduan & Status Tindak Lanjut
   - Bonus Report 7: Data Mentah Responden (Ekspor `.xlsx` & `.csv`)
   - Seluruh laporan mendukung pratinjau interaktif, unduh **PDF Resmi ber-kop surat & blok tanda tangan**, unduh **Excel (.xlsx)**, serta cetak langsung.

## Menjalankan Secara Lokal

```powershell
npm install
npx prisma generate
npx prisma db push

# Seed master saja (database bersih tanpa data simulasi):
npm run db:seed

# Atau seed master + data simulasi untuk mencoba seluruh 6+ report:
npm run db:seed:demo

# Jalankan server pengembangan:
npm run dev
```

Buka `http://localhost:3000` untuk portal masyarakat dan `http://localhost:3000/admin/login` untuk Admin Panel.

## Akun Default (Hasil Seed Awal)

Ganti password segera saat digunakan pada lingkungan operasional:

| Peran | Username | Password Default |
| :--- | :--- | :--- |
| Super Admin | `superadmin` | `AdminPolri#2026` |
| Operator Satker | `operator` | `Operator#2026` |
| Pimpinan / Evaluator | `pimpinan` | `Pimpinan#2026` |

## Berpindah dari SQLite ke MySQL (XAMPP)

Skema `prisma/schema.prisma` dirancang portabel antara SQLite dan MySQL:
1. Nyalakan MySQL di XAMPP dan buat database `e_survey_polri`.
2. Ubah `provider = "sqlite"` menjadi `provider = "mysql"` di `prisma/schema.prisma`.
3. Ubah `DATABASE_URL` di `.env` menjadi `mysql://root:@localhost:3306/e_survey_polri`.
4. Jalankan `npx prisma generate && npx prisma db push && npm run db:seed`.

## Pengujian

```powershell
npm test
npx tsc --noEmit
npm run lint
npm run build
```
