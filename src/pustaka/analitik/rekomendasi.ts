export type ImprovementSeverity =
  | "KRITIS"
  | "PERLU_PERBAIKAN"
  | "OPTIMALKAN"
  | "PERTAHANKAN";

export interface ElementRecommendation {
  severity: ImprovementSeverity;
  severityLabel: string;
  actionText: string;
}

const ELEMENT_ACTION_MAP: Record<string, string> = {
  U1: "Pasang papan daftar persyaratan yang mudah dibaca di ruang tunggu dan kanal daring serta seragamkan verifikasi berkas di loket awal.",
  U2: "Sederhanakan alur antrean loket, pasang bagan tahapan layanan di dinding ruang tunggu, dan kurangi perpindahan meja yang berulang.",
  U3: "Tetapkan standar waktu layanan per loket, pantau titik penumpukan antrean pada jam sibuk, dan siagakan petugas bantu saat lonjakan pemohon.",
  U4: "Publikasikan tarif resmi PNBP dan layanan gratis secara terbuka di setiap loket serta utamakan pembayaran non-tunai terverifikasi.",
  U5: "Lakukan pengecekan ulang kesesuaian data dan kelengkapan produk layanan sebelum diserahkan kepada pemohon.",
  U6: "Selenggarakan pembekalan berkala mengenai regulasi terbaru dan ketepatan prosedur operasional bagi seluruh petugas loket.",
  U7: "Terapkan standar komunikasi ramah, jelas, dan non-diskriminatif dengan supervisi harian oleh perwira pengendali layanan.",
  U8: "Tindak lanjuti seluruh masukan baru di menu Kritik & Tindak Lanjut secara rutin dan catat realisasi penyelesaiannya agar terpantau warga.",
  U9: "Audit kecukupan kursi tunggu, penyejuk ruangan, penunjuk arah, fasilitas prioritas lansia/disabilitas, serta kebersihan ruang pelayanan.",
  A1: "Pastikan tidak ada pembedaan perlakuan antrean di luar ketentuan resmi dan publikasikan alur pelayanan secara terbuka.",
  A2: "Lakukan pengawasan berkala pada jam layanan untuk memastikan tidak ada praktik percaloan atau penerimaan imbalan di luar ketentuan.",
  A3: "Pasang informasi tarif resmi PNBP dan larangan pungutan liar di titik yang mudah terlihat pemohon pada setiap meja loket.",
  A4: "Terapkan pencatatan antrean transparan agar seluruh permohonan diproses berurutan sesuai ketentuan tanpa biaya tambahan.",
  A5: "Sediakan kanal pengaduan independen yang mudah diakses serta tindak lanjuti setiap laporan dugaan penyimpangan secara terukur.",
};

/**
 * Menghasilkan klasifikasi prioritas dan rekomendasi langkah perbaikan konkret
 * berdasarkan kode unsur (U1-U9 SKM / A1-A5 SPAK) dan skor konversi PermenPANRB 14/2017.
 */
export function getElementRecommendation(
  elementCode: string,
  elementName: string,
  convertedScore: number
): ElementRecommendation {
  const code = elementCode.trim().toUpperCase();

  let severity: ImprovementSeverity;
  let severityLabel: string;

  if (convertedScore < 65) {
    severity = "KRITIS";
    severityLabel = "Prioritas Kritis (Mutu D)";
  } else if (convertedScore < 76.61) {
    severity = "PERLU_PERBAIKAN";
    severityLabel = "Perlu Perbaikan (Mutu C)";
  } else if (convertedScore < 88.31) {
    severity = "OPTIMALKAN";
    severityLabel = "Optimalkan ke Mutu A";
  } else {
    severity = "PERTAHANKAN";
    severityLabel = "Pertahankan Standar (Mutu A)";
  }

  const baseAction =
    ELEMENT_ACTION_MAP[code] ??
    `Evaluasi kendala lapangan pada unsur ${elementName}, petakan keluhan warga terkait, dan tetapkan target perbaikan terukur pada periode berikutnya.`;

  const actionText =
    severity === "PERTAHANKAN"
      ? `Kinerja sudah sangat baik. ${baseAction}`
      : baseAction;

  return { severity, severityLabel, actionText };
}
