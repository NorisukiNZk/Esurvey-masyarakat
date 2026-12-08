# DESIGN.md: Arah Visual Aplikasi E-Survey Polri

> Reading this as: Aplikasi portal survei layanan publik lintas usia (termasuk masyarakat usia 30 sampai 60+ tahun) dan dashboard evaluasi resmi instansi Polri (1 Satker/Polres), dengan bahasa visual formal-sivik yang tenang, sangat mudah dibaca, dan terpandu langkah demi langkah, dial `ENERGY 1 / RHYTHM 2 / MOTION 2`.

## 1. Identitas & Prinsip Ramah Semua Umur (30 - 60+ Tahun)
- **Nama Produk:** E-Survey Polri (Penilaian Pelayanan Masyarakat)
- **Prinsip Utama Portal Masyarakat:**
  1. **Satu Tugas per Layar:** Masyarakat tidak dihadapkan pada 9 pertanyaan panjang sekaligus; kuesioner disajikan terpandu 1 pertanyaan besar per tampilan dengan progres yang sangat jelas ("Pertanyaan 1 dari 9").
  2. **Bahasa Harian & Bebas Istilah Teknis:** Menghindari jargon teknis seperti "Kiosk", "Instrumen", atau kode internal yang menonjol pada layar utama warga.
  3. **Keterbacaan Tinggi untuk Mata Usia 40 - 60+:** Ukuran huruf dasar nyaman (16px - 18px), kontras tinggi (WCAG AA/AAA), spasi lega, serta tombol pengatur **Ukuran Teks (Normal / Besar)** pada header publik.
  4. **Target Sentuh Lega & Ekspresi Visual Jelas:** Pilihan jawaban minimal `64px` tinggi, disertai ikon ekspresi garis SVG sederhana (bukan emoji kartun) agar warga langsung memahami arah penilaian dalam sekejap.
- **Prinsip Utama Admin Panel:**
  - Tampilan eksekutif formal untuk operator RBP dan Pimpinan Polres (Kapolres/Kasat): fokus pada keputusan evaluasi, angka `tabular-nums`, dan 6+ laporan siap cetak.

## 2. Dials (antislop Part 3)
- **Dial:** `ENERGY 1 / RHYTHM 2 / MOTION 2`
  - **ENERGY 1 (Calm / Civic Authority):** Tenang, berwibawa, tidak membuat mata lelah.
  - **RHYTHM 2 (Balanced with Intentional Breaks):** Proporsi layar mengikuti prioritas keputusan, bukan deretan kartu identik.
  - **MOTION 2 (Functional & Spatial Transitions):** Animasi buka/tutup pop-up modal (`210ms`/`160ms`), slide drawer mobile (`230ms`/`170ms`), transisi panel tab laporan (`200ms`), transisi maju/mundur pertanyaan survei (`220ms`), toast notifikasi, dan konfirmasi centang satu kali (`220ms`). Seluruh gerak memakai properti GPU (`transform`, `opacity`), tanpa animasi loop/melayang/berkedip, dan otomatis dinonaktifkan saat perangkat mengaktifkan `prefers-reduced-motion: reduce`.

## 3. Palet Warna (Terverifikasi WCAG AA)
Dibatasi 2 warna inti + 1 aksen tunggal + warna semantik khusus status/skala (selalu berpasangan dengan label teks):

| Peran | Hex | Penggunaan | Rasio Kontras Terverifikasi |
| :--- | :--- | :--- | :--- |
| Primary Navy Instansi | `#10243E` | Header, tombol utama, pilihan aktif, judul formal | 15.63:1 di atas `#FFFFFF` |
| Primary Navy Hover | `#1A365D` | State hover tombol primer | > 11:1 di atas `#FFFFFF` |
| Canvas Background | `#F5F7FA` | Latar halaman utama | 16.53:1 dengan `#111827` |
| Surface Card | `#FFFFFF` | Permukaan panel, kartu pertanyaan, tabel | 17.74:1 dengan `#111827` |
| Text Primary | `#111827` | Judul, pertanyaan utama, angka indeks | 17.74:1 di atas `#FFFFFF` |
| Text Secondary | `#475569` | Penjelasan singkat & label pendukung | 7.58:1 di atas `#FFFFFF` |
| Structural Border | `#CBD5E1` | Garis pemisah kartu & tabel | Garis non-interaktif |
| Interactive Border | `#64748B` | Batas input form & tombol pilihan | 4.76:1 di atas `#FFFFFF` |
| Accent Tunggal (Light) | `#9A4A06` | Penekanan CTA utama & fokus di dasar terang | 6.26:1 di atas `#FFFFFF` |
| Accent Tunggal (Dark) | `#FBBF24` | Pita identitas & indikator terpilih di atas `#10243E` | 9.36:1 di atas `#10243E` |
| Semantik Mutu A / Selesai | `#065F46` / `#ECFDF5` | Badge Mutu A, tanda selesai, ekspresi sangat baik | 7.29:1 |
| Semantik Mutu B / Diproses | `#1E40AF` / `#EFF6FF` | Badge Mutu B, ekspresi baik | 8.01:1 |
| Semantik Mutu C / Perhatian | `#92400E` / `#FFFBEB` | Badge Mutu C, ekspresi kurang baik | 6.84:1 |
| Semantik Mutu D / Baru / Error | `#B91C1C` / `#FEF2F2` | Badge Mutu D, peringatan, ekspresi tidak baik | 5.91:1 |

## 4. Tipografi & Identity Motif
- **Font Utama:** `Plus Jakarta Sans` (jelas untuk kalimat Bahasa Indonesia dan angka metrik dengan `tabular-nums`).
- **Mode Teks Besar:** Atribut `html[data-text-scale="large"]` menaikkan ukuran dasar font ke `116%` sehingga seluruh teks dan tombol membesar proporsional bagi pembaca usia lanjut.
- **Identity Motif:** Pita garis emas presisi (`3px`, `#FBBF24`) di bawah header `#10243E`.
- **Ikonografi (R-04):** Ikon SVG garis konsisten (`1.75px`) relevan per unit layanan Polri dan 4 ekspresi penilaian untuk mempercepat pemahaman lintas usia. Tanpa emoji dekoratif.
- **Aset Resmi (R-23):** Logo awal memakai penanda jujur `[LOGO]` sampai logo resmi diunggah lewat Pengaturan Satker.
- **Aturan Salinan (R-02):** Tanpa karakter em dash di seluruh UI dan dokumen.
