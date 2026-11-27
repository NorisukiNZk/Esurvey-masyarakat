import ExcelJS from "exceljs";
import type { SatkerSetting } from "@prisma/client";
import { REPORT_CATALOG, formatDateId } from "@/lib/constants";
import type {
  Report1Data,
  Report2Data,
  Report3Data,
  Report4Data,
  Report5Data,
  Report6Data,
  Report7Data,
} from "@/lib/analytics/reports";

type AnyExcelPayload =
  | { type: "ikm-summary"; data: Report1Data }
  | { type: "element-analysis"; data: Report2Data }
  | { type: "unit-comparison"; data: Report3Data }
  | { type: "periodic-trend"; data: Report4Data }
  | { type: "demographics"; data: Report5Data }
  | { type: "feedback-followup"; data: Report6Data }
  | { type: "raw-data"; data: Report7Data };

function styleHeaderRow(row: ExcelJS.Row) {
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 10 };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF10243E" },
    };
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    cell.border = {
      top: { style: "thin", color: { argb: "FFCBD5E1" } },
      bottom: { style: "thin", color: { argb: "FFCBD5E1" } },
      left: { style: "thin", color: { argb: "FFCBD5E1" } },
      right: { style: "thin", color: { argb: "FFCBD5E1" } },
    };
  });
  row.height = 24;
}

function autoFitColumns(sheet: ExcelJS.Worksheet) {
  sheet.columns.forEach((col) => {
    let maxLen = 12;
    col.eachCell?.({ includeEmpty: false }, (cell) => {
      const text = String(cell.value ?? "");
      maxLen = Math.max(maxLen, Math.min(text.length + 4, 48));
    });
    col.width = maxLen;
  });
}

function addSheetHeader(
  sheet: ExcelJS.Worksheet,
  setting: SatkerSetting,
  title: string,
  subtitle: string
) {
  sheet.addRow([setting.kopBaris1]).font = { bold: true, size: 12, color: { argb: "FF10243E" } };
  sheet.addRow([setting.kopBaris2]).font = { bold: true, size: 11, color: { argb: "FF10243E" } };
  sheet.addRow([title]).font = { bold: true, size: 11 };
  sheet.addRow([subtitle]).font = { italic: true, size: 9.5, color: { argb: "FF475569" } };
  sheet.addRow([]);
}

export async function generateReportExcelBuffer(
  payload: AnyExcelPayload,
  setting: SatkerSetting
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "E-Survey Polri";
  workbook.created = new Date();

  const metaCatalog = REPORT_CATALOG.find((r) => r.id === payload.type);
  const title = metaCatalog?.title ?? "Laporan E-Survey Polri";
  const m = payload.data.meta;
  const subtitle = `Survei: ${m.survey.title} | Periode: ${m.period?.name ?? "Seluruh Periode"} | Unit: ${m.serviceUnit?.name ?? "Seluruh Unit"} | Responden Valid: ${m.totalRespondents}`;

  switch (payload.type) {
    case "ikm-summary": {
      const d = payload.data;
      const sheet = workbook.addWorksheet("Rekapitulasi IKM");
      addSheetHeader(sheet, setting, title, subtitle);

      const sumHeader = sheet.addRow(["Indikator", "Nilai"]);
      styleHeaderRow(sumHeader);
      sheet.addRow(["Total Responden Valid", d.meta.totalRespondents]);
      sheet.addRow(["Jumlah Unsur", d.summary.elementCount]);
      sheet.addRow(["Nilai Rata-Rata (NRR)", d.summary.nrrAverage]);
      sheet.addRow(["NRR Tertimbang", d.summary.nrrWeightedTotal]);
      sheet.addRow(["Nilai IKM (Skala 25 - 100)", d.summary.ikmScore]);
      sheet.addRow([
        "Predikat Mutu",
        d.summary.mutu ? `${d.summary.mutu.grade} (${d.summary.mutu.label})` : "Belum ada data",
      ]);
      sheet.addRow([]);

      const hdr = sheet.addRow([
        "Kode",
        "Unsur Pelayanan",
        "Responden",
        "NRR",
        "Bobot",
        "NRR Tertimbang",
        "Nilai Konversi",
        "Mutu",
      ]);
      styleHeaderRow(hdr);
      for (const el of d.elements) {
        sheet.addRow([
          el.elementCode,
          el.elementName,
          el.responseCount,
          el.nrr,
          el.weight,
          el.nrrWeighted,
          el.convertedScore,
          el.mutu ? `${el.mutu.grade} (${el.mutu.label})` : "-",
        ]);
      }
      autoFitColumns(sheet);
      break;
    }

    case "element-analysis": {
      const d = payload.data;
      const sheet = workbook.addWorksheet("Analisis Unsur");
      addSheetHeader(sheet, setting, title, subtitle);

      const hdr = sheet.addRow([
        "Peringkat",
        "Kode",
        "Unsur Pelayanan",
        "Responden",
        "Skor 1",
        "Skor 1 (%)",
        "Skor 2",
        "Skor 2 (%)",
        "Skor 3",
        "Skor 3 (%)",
        "Skor 4",
        "Skor 4 (%)",
        "NRR",
        "Nilai Konversi",
        "Mutu",
      ]);
      styleHeaderRow(hdr);
      for (const el of d.rankedElements) {
        sheet.addRow([
          el.rank,
          el.elementCode,
          el.elementName,
          el.responseCount,
          el.distribution.score1,
          el.distribution.pct1,
          el.distribution.score2,
          el.distribution.pct2,
          el.distribution.score3,
          el.distribution.pct3,
          el.distribution.score4,
          el.distribution.pct4,
          el.nrr,
          el.convertedScore,
          el.mutu ? `${el.mutu.grade} (${el.mutu.label})` : "-",
        ]);
      }
      autoFitColumns(sheet);
      break;
    }

    case "unit-comparison": {
      const d = payload.data;
      const sheet = workbook.addWorksheet("Komparasi Unit");
      addSheetHeader(sheet, setting, title, subtitle);

      const hdr = sheet.addRow([
        "Peringkat",
        "Kode Unit",
        "Nama Unit Layanan",
        "Lokasi",
        "Responden",
        "NRR",
        "Nilai IKM",
        "Mutu",
        "Selisih dr Rata-Rata Satker",
        "Unsur Terendah",
        "Nilai Unsur Terendah",
      ]);
      styleHeaderRow(hdr);
      for (const u of d.units) {
        sheet.addRow([
          u.rank,
          u.unitCode,
          u.unitName,
          u.location,
          u.respondentCount,
          u.nrrAverage,
          u.ikmScore,
          u.mutu ? `${u.mutu.grade} (${u.mutu.label})` : "Belum ada data",
          u.gapFromSatkerAvg ?? "-",
          u.weakestElementCode ? `${u.weakestElementCode} - ${u.weakestElementName}` : "-",
          u.weakestElementScore ?? "-",
        ]);
      }
      autoFitColumns(sheet);
      break;
    }

    case "periodic-trend": {
      const d = payload.data;
      const sheet = workbook.addWorksheet("Tren Periodik");
      addSheetHeader(sheet, setting, title, subtitle);

      const hdr = sheet.addRow([
        "Periode",
        "Jumlah Responden",
        "NRR",
        "Nilai IKM",
        "Mutu",
        "Perubahan dr Periode Sebelumnya",
      ]);
      styleHeaderRow(hdr);
      for (const s of d.series) {
        sheet.addRow([
          s.label,
          s.respondentCount,
          s.nrrAverage,
          s.ikmScore,
          s.mutu ? `${s.mutu.grade} (${s.mutu.label})` : "-",
          s.deltaFromPrevious ?? "Periode dasar",
        ]);
      }
      autoFitColumns(sheet);
      break;
    }

    case "demographics": {
      const d = payload.data;
      const sheet = workbook.addWorksheet("Demografi Responden");
      addSheetHeader(sheet, setting, title, subtitle);

      const targetHdr = sheet.addRow(["Target Sampel", "Tercapai", "Persentase (%)"]);
      styleHeaderRow(targetHdr);
      sheet.addRow([d.targetProgress.target, d.targetProgress.actual, d.targetProgress.percentage]);
      sheet.addRow([]);

      const groups = [
        { name: "Jenis Kelamin", rows: d.byGender },
        { name: "Kelompok Usia", rows: d.byAgeGroup },
        { name: "Pendidikan Terakhir", rows: d.byEducation },
        { name: "Pekerjaan", rows: d.byOccupation },
        { name: "Kanal Pengisian", rows: d.byChannel },
        { name: "Unit Layanan", rows: d.byServiceUnit },
      ];
      for (const g of groups) {
        const hdr = sheet.addRow([g.name, "Jumlah Responden", "Persentase (%)"]);
        styleHeaderRow(hdr);
        for (const r of g.rows) {
          sheet.addRow([r.label, r.count, r.percentage]);
        }
        sheet.addRow([]);
      }
      autoFitColumns(sheet);
      break;
    }

    case "feedback-followup": {
      const d = payload.data;
      const sheet = workbook.addWorksheet("Kritik & Tindak Lanjut");
      addSheetHeader(sheet, setting, title, subtitle);

      const hdr = sheet.addRow([
        "Kode Referensi",
        "Tanggal",
        "Unit Layanan",
        "Kategori",
        "Isi Masukan / Pengaduan",
        "Status",
        "Petugas Penangan",
        "Catatan Tindak Lanjut",
      ]);
      styleHeaderRow(hdr);
      for (const item of d.items) {
        sheet.addRow([
          item.referenceCode,
          formatDateId(item.submittedAt),
          item.serviceUnitName,
          item.categoryLabel,
          item.feedbackText,
          item.statusLabel,
          item.handledByName ?? "-",
          item.actionNotes ?? "",
        ]);
      }
      autoFitColumns(sheet);
      break;
    }

    case "raw-data": {
      const d = payload.data;
      const sheet = workbook.addWorksheet("Raw Data Responden");
      addSheetHeader(sheet, setting, title, subtitle);

      const hdr = sheet.addRow([
        "Kode Referensi",
        "Tanggal",
        "Unit Layanan",
        "Periode",
        "Kanal",
        "Jenis Kelamin",
        "Kelompok Usia",
        "Pendidikan",
        "Pekerjaan",
        "No. Antrean",
        ...d.elementColumns.map((c) => `${c.code} (${c.name})`),
        "Rata-Rata Skor",
        "Kritik / Saran",
        "Data Simulasi",
      ]);
      styleHeaderRow(hdr);
      for (const row of d.rows) {
        sheet.addRow([
          row.referenceCode,
          formatDateId(row.submittedAt),
          row.serviceUnitName,
          row.periodName,
          row.channel,
          row.gender,
          row.ageGroup,
          row.education,
          row.occupation,
          row.queueNumber,
          ...d.elementColumns.map((c) => row.scores[c.code] ?? ""),
          row.averageScore,
          row.feedbackText,
          row.isDemo ? "Ya" : "Tidak",
        ]);
      }
      autoFitColumns(sheet);
      break;
    }
  }

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

function escapeCsvCell(val: string | number): string {
  const s = String(val ?? "");
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function generateRawDataCsv(data: Report7Data): string {
  const headers = [
    "Kode Referensi",
    "Tanggal",
    "Unit Layanan",
    "Periode",
    "Kanal",
    "Jenis Kelamin",
    "Kelompok Usia",
    "Pendidikan",
    "Pekerjaan",
    "Nomor Antrean",
    ...data.elementColumns.map((c) => c.code),
    "Rata-Rata Skor",
    "Kritik dan Saran",
    "Data Simulasi",
  ];

  const lines = [headers.map(escapeCsvCell).join(",")];
  for (const row of data.rows) {
    const cells = [
      row.referenceCode,
      row.submittedAt,
      row.serviceUnitName,
      row.periodName,
      row.channel,
      row.gender,
      row.ageGroup,
      row.education,
      row.occupation,
      row.queueNumber,
      ...data.elementColumns.map((c) => row.scores[c.code] ?? ""),
      row.averageScore,
      row.feedbackText,
      row.isDemo ? "Ya" : "Tidak",
    ];
    lines.push(cells.map(escapeCsvCell).join(","));
  }

  // BOM UTF-8 agar Microsoft Excel Windows langsung membaca karakter Indonesia dengan benar
  return `\uFEFF${lines.join("\r\n")}`;
}
