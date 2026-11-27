export const ROLES = {
  SUPER_ADMIN: "SUPER_ADMIN",
  OPERATOR: "OPERATOR",
  PIMPINAN: "PIMPINAN",
} as const;

export type UserRole = (typeof ROLES)[keyof typeof ROLES];

export const ROLE_LABELS: Record<UserRole, string> = {
  SUPER_ADMIN: "Super Admin",
  OPERATOR: "Operator Satker",
  PIMPINAN: "Pimpinan / Evaluator",
};

export const GENDER_OPTIONS = [
  { value: "LAKI_LAKI", label: "Laki-laki" },
  { value: "PEREMPUAN", label: "Perempuan" },
] as const;

export const AGE_GROUP_OPTIONS = [
  { value: "<20", label: "Di bawah 20 tahun" },
  { value: "20-29", label: "20 - 29 tahun" },
  { value: "30-39", label: "30 - 39 tahun" },
  { value: "40-49", label: "40 - 49 tahun" },
  { value: ">=50", label: "50 tahun ke atas" },
] as const;

export const EDUCATION_OPTIONS = [
  { value: "SD", label: "SD / Sederajat" },
  { value: "SMP", label: "SMP / Sederajat" },
  { value: "SMA", label: "SMA / SMK / Sederajat" },
  { value: "D3", label: "Diploma (D1 - D3)" },
  { value: "S1", label: "Sarjana (S1 / D4)" },
  { value: "S2_S3", label: "Pascasarjana (S2 / S3)" },
] as const;

export const OCCUPATION_OPTIONS = [
  { value: "PNS_TNI_POLRI", label: "PNS / TNI / Polri" },
  { value: "SWASTA", label: "Karyawan Swasta" },
  { value: "WIRASWASTA", label: "Wiraswasta / UMKM" },
  { value: "PELAJAR_MAHASISWA", label: "Pelajar / Mahasiswa" },
  { value: "LAINNYA", label: "Lainnya" },
] as const;

export const CHANNEL_LABELS: Record<string, string> = {
  QR: "QR Code Loket",
  WEB: "Portal Web",
  KIOSK: "Tablet Kiosk",
};

export const FOLLOWUP_STATUS_LABELS: Record<string, string> = {
  BARU: "Baru",
  DIPROSES: "Diproses",
  SELESAI: "Selesai",
};

export const FOLLOWUP_CATEGORY_LABELS: Record<string, string> = {
  SARAN: "Saran",
  KELUHAN: "Keluhan / Pengaduan",
  APRESIASI: "Apresiasi",
};

export const PERIOD_TYPE_LABELS: Record<string, string> = {
  BULANAN: "Bulanan",
  TRIWULAN: "Triwulan",
  SEMESTER: "Semester",
  TAHUNAN: "Tahunan",
};

export const SURVEY_CATEGORY_LABELS: Record<string, string> = {
  SKM: "SKM (PermenPANRB 14/2017)",
  SPAK: "SPAK (Anti Korupsi)",
  CUSTOM: "Survei Kustom",
};

export const REPORT_CATALOG = [
  {
    id: "ikm-summary",
    number: 1,
    shortTitle: "Rekapitulasi IKM",
    title: "Laporan Rekapitulasi IKM & Nilai Mutu",
    description:
      "Ringkasan resmi NRR, NRR tertimbang, nilai konversi IKM (25 - 100), dan predikat mutu A/B/C/D.",
  },
  {
    id: "element-analysis",
    number: 2,
    shortTitle: "Analisis Unsur",
    title: "Laporan Analisis per Unsur Pelayanan",
    description:
      "Rincian skor rata-rata tiap unsur, distribusi jawaban skala 1 - 4, serta sorotan unsur terlemah.",
  },
  {
    id: "unit-comparison",
    number: 3,
    shortTitle: "Komparasi Unit",
    title: "Laporan Perbandingan & Peringkat Unit Layanan",
    description:
      "Peringkat nilai IKM, volume responden, dan unsur terlemah pada masing-masing unit layanan Satker.",
  },
  {
    id: "periodic-trend",
    number: 4,
    shortTitle: "Tren Periodik",
    title: "Laporan Tren Kinerja Periodik",
    description:
      "Pergerakan skor IKM dan jumlah responden per bulan, triwulan, atau semester beserta selisih periode.",
  },
  {
    id: "demographics",
    number: 5,
    shortTitle: "Demografi",
    title: "Laporan Demografi & Sebaran Responden",
    description:
      "Sebaran jenis kelamin, kelompok usia, pendidikan, pekerjaan, kanal pengisian, dan capaian target sampel.",
  },
  {
    id: "feedback-followup",
    number: 6,
    shortTitle: "Kritik & Tindak Lanjut",
    title: "Laporan Kritik, Saran & Tindak Lanjut",
    description:
      "Rekap masukan masyarakat per unit layanan, rasio penyelesaian, dan catatan realisasi perbaikan.",
  },
  {
    id: "raw-data",
    number: 7,
    shortTitle: "Raw Data Excel",
    title: "Data Mentah Responden (Bonus Ekspor)",
    description:
      "Matriks jawaban lengkap tiap responden untuk verifikasi auditor atau pengolahan data statistik eksternal.",
  },
] as const;

export type ReportTypeId = (typeof REPORT_CATALOG)[number]["id"];

export function labelFromOptions(
  options: readonly { value: string; label: string }[],
  value: string
): string {
  return options.find((o) => o.value === value)?.label ?? value;
}

export function formatDecimalId(value: number, digits = 2): string {
  return value.toLocaleString("id-ID", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function formatDateId(dateInput: Date | string): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export function formatDateTimeId(dateInput: Date | string): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
