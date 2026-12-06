import ExcelJS from "exceljs";
import type { SatkerSetting } from "@prisma/client";
import { REPORT_CATALOG, formatDateId } from "@/pustaka/konstanta";
import type {
  Report1Data,
  Report2Data,
  Report3Data,
  Report4Data,
  Report5Data,
  Report6Data,
  Report7Data,
} from "@/pustaka/analitik/laporan";

type AnyExcelPayload =
  | { type: "ikm-summary"; data: Report1Data }
  | { type: "element-analysis"; data: Report2Data }
  | { type: "unit-comparison"; data: Report3Data }
  | { type: "periodic-trend"; data: Report4Data }
  | { type: "demographics"; data: Report5Data }
  | { type: "feedback-followup"; data: Report6Data }
  | { type: "raw-data"; data: Report7Data };

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: "thin", color: { argb: "FFCBD5E1" } },
  bottom: { style: "thin", color: { argb: "FFCBD5E1" } },
  left: { style: "thin", color: { argb: "FFCBD5E1" } },
  right: { style: "thin", color: { argb: "FFCBD5E1" } },
};

function styleHeaderRow(row: ExcelJS.Row, colCount: number) {
  for (let c = 1; c <= colCount; c++) {
    const cell = row.getCell(c);
    cell.font = { name: "Calibri", bold: true, color: { argb: "FFFFFFFF" }, size: 10 };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF10243E" },
    };
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    cell.border = {
      top: { style: "thin", color: { argb: "FF10243E" } },
      bottom: { style: "medium", color: { argb: "FFFBBF24" } },
      left: { style: "thin", color: { argb: "FF1A365D" } },
      right: { style: "thin", color: { argb: "FF1A365D" } },
    };
  }
  row.height = 26;
}

function styleDataRow(
  row: ExcelJS.Row,
  colCount: number,
  isAlt: boolean,
  options?: {
    centerCols?: number[];
    rightCols?: number[];
    boldCols?: number[];
    numFormats?: Record<number, string>;
  }
) {
  const centerSet = new Set(options?.centerCols ?? []);
  const rightSet = new Set(options?.rightCols ?? []);
  const boldSet = new Set(options?.boldCols ?? []);
  const formats = options?.numFormats ?? {};

  for (let c = 1; c <= colCount; c++) {
    const cell = row.getCell(c);
    cell.font = {
      name: "Calibri",
      size: 10,
      bold: boldSet.has(c),
      color: { argb: boldSet.has(c) ? "FF10243E" : "FF111827" },
    };
    if (isAlt) {
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFF8FAFC" },
      };
    }
    cell.alignment = {
      vertical: "middle",
      horizontal: centerSet.has(c) ? "center" : rightSet.has(c) ? "right" : "left",
      wrapText: true,
    };
    cell.border = THIN_BORDER;
    if (formats[c] && typeof cell.value === "number") {
      cell.numFmt = formats[c];
    }
  }
  row.height = 20;
}

function styleTotalRow(
  row: ExcelJS.Row,
  colCount: number,
  options?: {
    centerCols?: number[];
    rightCols?: number[];
    numFormats?: Record<number, string>;
  }
) {
  const centerSet = new Set(options?.centerCols ?? []);
  const rightSet = new Set(options?.rightCols ?? []);
  const formats = options?.numFormats ?? {};

  for (let c = 1; c <= colCount; c++) {
    const cell = row.getCell(c);
    cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF10243E" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFEEF2F6" },
    };
    cell.alignment = {
      vertical: "middle",
      horizontal: centerSet.has(c) ? "center" : rightSet.has(c) ? "right" : "left",
      wrapText: true,
    };
    cell.border = {
      top: { style: "medium", color: { argb: "FF10243E" } },
      bottom: { style: "double", color: { argb: "FF10243E" } },
      left: { style: "thin", color: { argb: "FFCBD5E1" } },
      right: { style: "thin", color: { argb: "FFCBD5E1" } },
    };
    if (formats[c] && typeof cell.value === "number") {
      cell.numFmt = formats[c];
    }
  }
  row.height = 24;
}

function addSectionLabel(sheet: ExcelJS.Worksheet, text: string, colCount: number) {
  const row = sheet.addRow([text]);
  sheet.mergeCells(row.number, 1, row.number, colCount);
  const cell = row.getCell(1);
  cell.font = { name: "Calibri", bold: true, size: 10.5, color: { argb: "FF10243E" } };
  cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFEEF2F6" } };
  cell.alignment = { vertical: "middle", horizontal: "left" };
  cell.border = {
    left: { style: "thick", color: { argb: "FF10243E" } },
    top: { style: "thin", color: { argb: "FFCBD5E1" } },
    bottom: { style: "thin", color: { argb: "FFCBD5E1" } },
    right: { style: "thin", color: { argb: "FFCBD5E1" } },
  };
  row.height = 22;
}

function addSheetHeader(
  sheet: ExcelJS.Worksheet,
  setting: SatkerSetting,
  title: string,
  subtitle: string,
  colCount: number,
  orientation: "portrait" | "landscape" = "portrait"
) {
  sheet.pageSetup = {
    paperSize: 9, // A4
    orientation,
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    margins: { left: 0.45, right: 0.45, top: 0.55, bottom: 0.55, header: 0.25, footer: 0.25 },
  };

  const contactParts = [
    setting.alamat?.trim(),
    setting.telepon?.trim() && setting.telepon.trim() !== "(0000) 000000"
      ? `Telp. ${setting.telepon.trim()}`
      : null,
    setting.email?.trim() && setting.email.trim() !== "-" ? `Email: ${setting.email.trim()}` : null,
  ].filter(Boolean);

  const r1 = sheet.addRow([setting.kopBaris1.toUpperCase()]);
  sheet.mergeCells(r1.number, 1, r1.number, colCount);
  r1.getCell(1).font = { name: "Calibri", bold: true, size: 13, color: { argb: "FF10243E" } };
  r1.getCell(1).alignment = { horizontal: "center", vertical: "middle" };
  r1.height = 20;

  const r2 = sheet.addRow([setting.kopBaris2.toUpperCase()]);
  sheet.mergeCells(r2.number, 1, r2.number, colCount);
  r2.getCell(1).font = { name: "Calibri", bold: true, size: 11.5, color: { argb: "FF10243E" } };
  r2.getCell(1).alignment = { horizontal: "center", vertical: "middle" };
  r2.height = 18;

  const r3 = sheet.addRow([contactParts.join(" | ")]);
  sheet.mergeCells(r3.number, 1, r3.number, colCount);
  r3.getCell(1).font = { name: "Calibri", size: 9, color: { argb: "FF475569" } };
  r3.getCell(1).alignment = { horizontal: "center", vertical: "middle" };
  for (let c = 1; c <= colCount; c++) {
    r3.getCell(c).border = { bottom: { style: "medium", color: { argb: "FF10243E" } } };
  }
  r3.height = 18;

  sheet.addRow([]).height = 8;

  const rTitle = sheet.addRow([title.toUpperCase()]);
  sheet.mergeCells(rTitle.number, 1, rTitle.number, colCount);
  rTitle.getCell(1).font = { name: "Calibri", bold: true, size: 12, color: { argb: "FF10243E" } };
  rTitle.getCell(1).alignment = { horizontal: "center", vertical: "middle" };
  rTitle.height = 22;

  const rSub = sheet.addRow([subtitle]);
  sheet.mergeCells(rSub.number, 1, rSub.number, colCount);
  rSub.getCell(1).font = { name: "Calibri", italic: true, size: 9.5, color: { argb: "FF475569" } };
  rSub.getCell(1).alignment = { horizontal: "center", vertical: "middle", wrapText: true };
  rSub.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF5F7FA" } };
  rSub.height = 20;

  sheet.addRow([]).height = 8;
}

function addSignatureFooter(
  sheet: ExcelJS.Worksheet,
  setting: SatkerSetting,
  colCount: number
) {
  sheet.addRow([]).height = 12;
  const sigStartCol = Math.max(1, colCount - 2);

  const dateRow = sheet.addRow([]);
  sheet.mergeCells(dateRow.number, sigStartCol, dateRow.number, colCount);
  dateRow.getCell(sigStartCol).value = `Dicetak tanggal ${formatDateId(new Date())}`;
  dateRow.getCell(sigStartCol).font = { name: "Calibri", size: 10, color: { argb: "FF475569" } };
  dateRow.getCell(sigStartCol).alignment = { horizontal: "center" };

  const jabRow = sheet.addRow([]);
  sheet.mergeCells(jabRow.number, sigStartCol, jabRow.number, colCount);
  jabRow.getCell(sigStartCol).value = setting.jabatanPimpinan.toUpperCase();
  jabRow.getCell(sigStartCol).font = {
    name: "Calibri",
    bold: true,
    size: 10,
    color: { argb: "FF10243E" },
  };
  jabRow.getCell(sigStartCol).alignment = { horizontal: "center", wrapText: true };

  sheet.addRow([]).height = 16;
  sheet.addRow([]).height = 16;
  sheet.addRow([]).height = 14;

  const nameRow = sheet.addRow([]);
  sheet.mergeCells(nameRow.number, sigStartCol, nameRow.number, colCount);
  nameRow.getCell(sigStartCol).value = setting.namaPimpinan;
  nameRow.getCell(sigStartCol).font = {
    name: "Calibri",
    bold: true,
    underline: true,
    size: 10.5,
    color: { argb: "FF111827" },
  };
  nameRow.getCell(sigStartCol).alignment = { horizontal: "center" };

  const nrpRow = sheet.addRow([]);
  sheet.mergeCells(nrpRow.number, sigStartCol, nrpRow.number, colCount);
  nrpRow.getCell(sigStartCol).value = setting.pangkatNrpPimpinan;
  nrpRow.getCell(sigStartCol).font = { name: "Calibri", size: 9.5, color: { argb: "FF475569" } };
  nrpRow.getCell(sigStartCol).alignment = { horizontal: "center" };
}

function autoFitColumns(sheet: ExcelJS.Worksheet, skipFirstRows = 7, maxWidth = 44) {
  sheet.columns.forEach((col, colIndex) => {
    let maxLen = 11;
    col.eachCell?.({ includeEmpty: false }, (cell, rowNum) => {
      if (rowNum <= skipFirstRows) return;
      if (cell.isMerged && cell.master !== cell) return;
      const text = String(cell.value ?? "");
      maxLen = Math.max(maxLen, Math.min(text.length + 4, maxWidth));
    });
    if (colIndex === 0) maxLen = Math.max(maxLen, 10);
    col.width = maxLen;
  });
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
  const subtitle = `Survei: ${m.survey.title} | Periode: ${m.period?.name ?? "Seluruh Periode"} | Unit: ${m.serviceUnit?.name ?? "Seluruh Unit Layanan"} | Responden Valid: ${m.totalRespondents} orang`;

  switch (payload.type) {
    case "ikm-summary": {
      const d = payload.data;
      const colCount = 8;
      const sheet = workbook.addWorksheet("Rekapitulasi IKM");
      addSheetHeader(sheet, setting, title, subtitle, colCount, "portrait");

      addSectionLabel(sheet, "A. RINGKASAN HASIL EVALUASI IKM", colCount);
      const sumHeader = sheet.addRow(["Indikator Evaluasi", "Nilai"]);
      styleHeaderRow(sumHeader, 2);

      const summaryRows: [string, string | number, string?][] = [
        ["Total Responden Valid", d.meta.totalRespondents, "#,##0"],
        ["Jumlah Unsur Pelayanan", d.summary.elementCount, "#,##0"],
        ["Nilai Rata-Rata (NRR)", d.summary.nrrAverage, "0.0000"],
        ["NRR Tertimbang", d.summary.nrrWeightedTotal, "0.0000"],
        ["Nilai IKM (Konversi Skala 25 - 100)", d.summary.ikmScore, "0.00"],
        [
          "Predikat Mutu & Kinerja",
          d.summary.mutu ? `${d.summary.mutu.grade} (${d.summary.mutu.label})` : "Belum ada data",
        ],
      ];
      summaryRows.forEach(([label, val, fmt], idx) => {
        const r = sheet.addRow([label, val]);
        styleDataRow(r, 2, idx % 2 === 1, {
          rightCols: typeof val === "number" ? [2] : [],
          boldCols: idx >= 4 ? [1, 2] : [1],
          numFormats: fmt ? { 2: fmt } : undefined,
        });
      });

      sheet.addRow([]).height = 10;
      addSectionLabel(sheet, "B. RINCIAN PER UNSUR PELAYANAN", colCount);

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
      styleHeaderRow(hdr, colCount);

      d.elements.forEach((el, idx) => {
        const r = sheet.addRow([
          el.elementCode,
          el.elementName,
          el.responseCount,
          el.nrr,
          el.weight,
          el.nrrWeighted,
          el.convertedScore,
          el.mutu ? `${el.mutu.grade} (${el.mutu.label})` : "-",
        ]);
        styleDataRow(r, colCount, idx % 2 === 1, {
          centerCols: [1, 8],
          rightCols: [3, 4, 5, 6, 7],
          boldCols: [1, 7],
          numFormats: { 3: "#,##0", 4: "0.000", 5: "0.0000", 6: "0.0000", 7: "0.00" },
        });
      });

      if (d.elements.length > 0) {
        const totRow = sheet.addRow([
          "",
          "TOTAL / NILAI IKM SATKER",
          d.meta.totalRespondents,
          d.summary.nrrAverage,
          1,
          d.summary.nrrWeightedTotal,
          d.summary.ikmScore,
          d.summary.mutu ? `${d.summary.mutu.grade} (${d.summary.mutu.label})` : "-",
        ]);
        styleTotalRow(totRow, colCount, {
          centerCols: [8],
          rightCols: [3, 4, 5, 6, 7],
          numFormats: { 3: "#,##0", 4: "0.000", 5: "0.0000", 6: "0.0000", 7: "0.00" },
        });
      }

      addSignatureFooter(sheet, setting, colCount);
      autoFitColumns(sheet);
      break;
    }

    case "element-analysis": {
      const d = payload.data;
      const colCount = 15;
      const sheet = workbook.addWorksheet("Analisis Unsur");
      addSheetHeader(sheet, setting, title, subtitle, colCount, "landscape");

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
      styleHeaderRow(hdr, colCount);
      sheet.views = [{ state: "frozen", ySplit: hdr.number }];

      d.rankedElements.forEach((el, idx) => {
        const r = sheet.addRow([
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
        styleDataRow(r, colCount, idx % 2 === 1, {
          centerCols: [1, 2, 15],
          rightCols: [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
          boldCols: [1, 2, 14],
          numFormats: {
            4: "#,##0",
            5: "#,##0",
            6: '0.0"%"',
            7: "#,##0",
            8: '0.0"%"',
            9: "#,##0",
            10: '0.0"%"',
            11: "#,##0",
            12: '0.0"%"',
            13: "0.000",
            14: "0.00",
          },
        });
      });

      addSignatureFooter(sheet, setting, colCount);
      autoFitColumns(sheet);
      break;
    }

    case "unit-comparison": {
      const d = payload.data;
      const colCount = 11;
      const sheet = workbook.addWorksheet("Komparasi Unit");
      addSheetHeader(sheet, setting, title, subtitle, colCount, "landscape");

      const hdr = sheet.addRow([
        "Peringkat",
        "Kode Unit",
        "Nama Unit Layanan",
        "Lokasi",
        "Responden",
        "NRR",
        "Nilai IKM",
        "Mutu",
        "Selisih dr Satker",
        "Unsur Terendah",
        "Nilai Unsur Terendah",
      ]);
      styleHeaderRow(hdr, colCount);
      sheet.views = [{ state: "frozen", ySplit: hdr.number }];

      d.units.forEach((u, idx) => {
        const r = sheet.addRow([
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
        styleDataRow(r, colCount, idx % 2 === 1, {
          centerCols: [1, 2, 8],
          rightCols: [5, 6, 7, 9, 11],
          boldCols: [1, 7],
          numFormats: { 5: "#,##0", 6: "0.000", 7: "0.00", 9: "+0.00;-0.00;0.00", 11: "0.00" },
        });
      });

      addSignatureFooter(sheet, setting, colCount);
      autoFitColumns(sheet);
      break;
    }

    case "periodic-trend": {
      const d = payload.data;
      const colCount = 6;
      const sheet = workbook.addWorksheet("Tren Periodik");
      addSheetHeader(sheet, setting, title, subtitle, colCount, "portrait");

      const hdr = sheet.addRow([
        "Periode",
        "Jumlah Responden",
        "NRR",
        "Nilai IKM",
        "Mutu",
        "Perubahan dr Periode Sebelumnya",
      ]);
      styleHeaderRow(hdr, colCount);

      d.series.forEach((s, idx) => {
        const r = sheet.addRow([
          s.label,
          s.respondentCount,
          s.nrrAverage,
          s.ikmScore,
          s.mutu ? `${s.mutu.grade} (${s.mutu.label})` : "-",
          s.deltaFromPrevious ?? "Periode dasar",
        ]);
        styleDataRow(r, colCount, idx % 2 === 1, {
          centerCols: [5],
          rightCols: [2, 3, 4, 6],
          boldCols: [1, 4],
          numFormats: { 2: "#,##0", 3: "0.000", 4: "0.00", 6: "+0.00;-0.00;0.00" },
        });
      });

      addSignatureFooter(sheet, setting, colCount);
      autoFitColumns(sheet);
      break;
    }

    case "demographics": {
      const d = payload.data;
      const colCount = 3;
      const sheet = workbook.addWorksheet("Demografi Responden");
      addSheetHeader(sheet, setting, title, subtitle, colCount, "portrait");

      addSectionLabel(sheet, "CAPAIAN TARGET SAMPEL RESPONDEN", colCount);
      const targetHdr = sheet.addRow(["Target Sampel", "Tercapai", "Persentase (%)"]);
      styleHeaderRow(targetHdr, colCount);
      const targetVal = sheet.addRow([
        d.targetProgress.target,
        d.targetProgress.actual,
        d.targetProgress.percentage,
      ]);
      styleDataRow(targetVal, colCount, false, {
        rightCols: [1, 2, 3],
        boldCols: [2, 3],
        numFormats: { 1: "#,##0", 2: "#,##0", 3: '0.0"%"' },
      });
      sheet.addRow([]).height = 8;

      const groups = [
        { name: "Jenis Kelamin", rows: d.byGender },
        { name: "Kelompok Usia", rows: d.byAgeGroup },
        { name: "Pendidikan Terakhir", rows: d.byEducation },
        { name: "Pekerjaan Utama", rows: d.byOccupation },
        { name: "Kanal Pengisian", rows: d.byChannel },
        { name: "Sebaran per Unit Layanan", rows: d.byServiceUnit },
      ];
      for (const g of groups) {
        const hdr = sheet.addRow([g.name, "Jumlah Responden", "Persentase (%)"]);
        styleHeaderRow(hdr, colCount);
        g.rows.forEach((rItem, idx) => {
          const r = sheet.addRow([rItem.label, rItem.count, rItem.percentage]);
          styleDataRow(r, colCount, idx % 2 === 1, {
            rightCols: [2, 3],
            boldCols: [3],
            numFormats: { 2: "#,##0", 3: '0.0"%"' },
          });
        });
        sheet.addRow([]).height = 8;
      }

      addSignatureFooter(sheet, setting, colCount);
      autoFitColumns(sheet);
      break;
    }

    case "feedback-followup": {
      const d = payload.data;
      const colCount = 8;
      const sheet = workbook.addWorksheet("Kritik & Tindak Lanjut");
      addSheetHeader(sheet, setting, title, subtitle, colCount, "landscape");

      const sumHdr = sheet.addRow([
        "Total Masukan",
        "Status Baru",
        "Sedang Diproses",
        "Selesai",
        "Rasio Penyelesaian (%)",
      ]);
      styleHeaderRow(sumHdr, 5);
      const sumVal = sheet.addRow([
        d.counts.total,
        d.counts.baru,
        d.counts.diproses,
        d.counts.selesai,
        d.counts.completionRate,
      ]);
      styleDataRow(sumVal, 5, false, {
        centerCols: [1, 2, 3, 4, 5],
        boldCols: [1, 5],
        numFormats: { 1: "#,##0", 2: "#,##0", 3: "#,##0", 4: "#,##0", 5: '0.0"%"' },
      });
      sheet.addRow([]).height = 10;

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
      styleHeaderRow(hdr, colCount);
      sheet.views = [{ state: "frozen", ySplit: hdr.number }];

      d.items.forEach((item, idx) => {
        const r = sheet.addRow([
          item.referenceCode,
          formatDateId(item.submittedAt),
          item.serviceUnitName,
          item.categoryLabel,
          item.feedbackText,
          item.statusLabel,
          item.handledByName ?? "-",
          item.actionNotes ?? "",
        ]);
        styleDataRow(r, colCount, idx % 2 === 1, {
          centerCols: [2, 4, 6],
          boldCols: [1, 6],
        });
      });

      addSignatureFooter(sheet, setting, colCount);
      autoFitColumns(sheet, 10, 48);
      break;
    }

    case "raw-data": {
      const d = payload.data;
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
        "No. Antrean",
        ...d.elementColumns.map((c) => `${c.code} (${c.name})`),
        "Rata-Rata Skor",
        "Kritik / Saran",
        "Data Simulasi",
      ];
      const colCount = headers.length;
      const sheet = workbook.addWorksheet("Raw Data Responden");
      addSheetHeader(sheet, setting, title, subtitle, colCount, "landscape");

      const hdr = sheet.addRow(headers);
      styleHeaderRow(hdr, colCount);
      sheet.views = [{ state: "frozen", xSplit: 1, ySplit: hdr.number }];

      const elementCols = d.elementColumns.map((_, i) => 11 + i);
      const avgCol = 11 + d.elementColumns.length;
      const demoCol = avgCol + 2;

      d.rows.forEach((row, idx) => {
        const r = sheet.addRow([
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
        styleDataRow(r, colCount, idx % 2 === 1, {
          centerCols: [2, 5, 10, ...elementCols, demoCol],
          rightCols: [avgCol],
          boldCols: [1, avgCol],
          numFormats: { [avgCol]: "0.00" },
        });
      });

      autoFitColumns(sheet, 7, 36);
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
