import { jsPDF } from "jspdf";
import autoTable, { UserOptions } from "jspdf-autotable";
import fs from "fs";
import path from "path";
import type { SatkerSetting } from "@prisma/client";
import {
  REPORT_CATALOG,
  ReportTypeId,
  formatDateId,
  formatDecimalId,
} from "@/pustaka/konstanta";
import type {
  Report1Data,
  Report2Data,
  Report3Data,
  Report4Data,
  Report5Data,
  Report6Data,
  Report7Data,
  ReportMeta,
} from "@/pustaka/analitik/laporan";
import { getElementRecommendation } from "@/pustaka/analitik/rekomendasi";

type AnyReportPayload =
  | { type: "ikm-summary"; data: Report1Data }
  | { type: "element-analysis"; data: Report2Data }
  | { type: "unit-comparison"; data: Report3Data }
  | { type: "periodic-trend"; data: Report4Data }
  | { type: "demographics"; data: Report5Data }
  | { type: "feedback-followup"; data: Report6Data }
  | { type: "raw-data"; data: Report7Data };

const NAVY: [number, number, number] = [16, 36, 62];
const NAVY_SOFT: [number, number, number] = [238, 242, 246];
const GOLD: [number, number, number] = [251, 191, 36];
const ACCENT: [number, number, number] = [154, 74, 6];
const TEXT_DARK: [number, number, number] = [17, 24, 39];
const TEXT_MUTED: [number, number, number] = [71, 85, 105];
const BORDER: [number, number, number] = [203, 213, 225];
const ROW_ALT: [number, number, number] = [248, 250, 252];
const SURFACE_SOFT: [number, number, number] = [245, 247, 250];
const AMBER_BG: [number, number, number] = [255, 251, 235];
const AMBER_BORDER: [number, number, number] = [253, 230, 138];
const AMBER_TEXT: [number, number, number] = [146, 64, 14];
const GREEN_TEXT: [number, number, number] = [6, 95, 70];
const RED_TEXT: [number, number, number] = [185, 28, 28];

function getLastY(doc: jsPDF, fallbackY: number): number {
  const lastTable = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable;
  return lastTable?.finalY ?? fallbackY;
}

function drawLetterhead(
  doc: jsPDF,
  setting: SatkerSetting,
  reportTitle: string,
  meta: ReportMeta,
  eyebrow = "DOKUMEN EVALUASI KINERJA PELAYANAN PUBLIK"
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;
  let y = 13;

  // Logo opsional jika sudah diunggah admin (mendukung path /api/uploads/... maupun /uploads/...)
  if (setting.logoPath) {
    const fileName = path.basename(setting.logoPath);
    const absLogo = path.join(process.cwd(), "public", "uploads", fileName);
    if (fs.existsSync(absLogo)) {
      try {
        const ext = path.extname(absLogo).toLowerCase();
        if (ext === ".png" || ext === ".jpg" || ext === ".jpeg") {
          const imgType = ext === ".png" ? "PNG" : "JPEG";
          const imgData = fs.readFileSync(absLogo).toString("base64");
          doc.addImage(
            `data:image/${imgType.toLowerCase()};base64,${imgData}`,
            imgType,
            marginX,
            10.5,
            18,
            18
          );
        }
      } catch {
        // Lewati jika berkas gambar rusak
      }
    }
  }

  // Kop Surat terpusat dengan ruang aman dari logo kiri
  const kopMaxWidth = contentWidth - 44;
  doc.setTextColor(...NAVY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text(setting.kopBaris1.toUpperCase(), pageWidth / 2, y, {
    align: "center",
    maxWidth: kopMaxWidth,
  });

  y += 5;
  doc.setFontSize(10.5);
  doc.text(setting.kopBaris2.toUpperCase(), pageWidth / 2, y, {
    align: "center",
    maxWidth: kopMaxWidth,
  });

  y += 4.5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...TEXT_MUTED);
  const contactParts = [
    setting.alamat?.trim(),
    setting.telepon?.trim() && setting.telepon.trim() !== "(0000) 000000"
      ? `Telp. ${setting.telepon.trim()}`
      : null,
    setting.email?.trim() && setting.email.trim() !== "-" ? `Email: ${setting.email.trim()}` : null,
  ].filter(Boolean);
  doc.text(contactParts.join("  |  "), pageWidth / 2, y, {
    align: "center",
    maxWidth: kopMaxWidth,
  });

  // Garis ganda resmi khas kop dinas
  y += 5.5;
  doc.setDrawColor(...NAVY);
  doc.setLineWidth(0.9);
  doc.line(marginX, y, pageWidth - marginX, y);
  doc.setLineWidth(0.3);
  doc.line(marginX, y + 1.3, pageWidth - marginX, y + 1.3);

  // Eyebrow & Judul Laporan
  y += 7;
  doc.setTextColor(...ACCENT);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.text(eyebrow.toUpperCase(), pageWidth / 2, y, { align: "center" });

  y += 4.8;
  doc.setTextColor(...NAVY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11.5);
  doc.text(reportTitle.toUpperCase(), pageWidth / 2, y, {
    align: "center",
    maxWidth: contentWidth,
  });

  // Kotak Metadata Parameter Formal (2 baris x 2 kolom)
  y += 4;
  const boxHeight = 14.5;
  doc.setFillColor(...SURFACE_SOFT);
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.25);
  doc.roundedRect(marginX, y, contentWidth, boxHeight, 1.5, 1.5, "FD");

  const leftColX = marginX + 3.5;
  const rightColX = marginX + contentWidth / 2 + 2;
  const halfWidth = contentWidth / 2 - 6;

  doc.setFontSize(7.8);
  // Baris 1
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...TEXT_MUTED);
  doc.text("Instrumen Survei :", leftColX, y + 5.2);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...TEXT_DARK);
  doc.text(meta.survey.title, leftColX + 26, y + 5.2, { maxWidth: halfWidth - 26 });

  doc.setFont("helvetica", "bold");
  doc.setTextColor(...TEXT_MUTED);
  doc.text("Periode :", rightColX, y + 5.2);
  doc.setTextColor(...TEXT_DARK);
  doc.text(meta.period ? meta.period.name : "Seluruh Periode", rightColX + 15, y + 5.2, {
    maxWidth: halfWidth - 15,
  });

  // Baris 2
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...TEXT_MUTED);
  doc.text("Unit Layanan :", leftColX, y + 10.8);
  doc.setTextColor(...TEXT_DARK);
  doc.text(meta.serviceUnit ? meta.serviceUnit.name : "Seluruh Unit Layanan", leftColX + 26, y + 10.8, {
    maxWidth: halfWidth - 26,
  });

  doc.setFont("helvetica", "bold");
  doc.setTextColor(...TEXT_MUTED);
  doc.text("Responden :", rightColX, y + 10.8);
  doc.setTextColor(...TEXT_DARK);
  doc.text(
    `${meta.totalRespondents} orang valid  |  Cetak: ${formatDateId(new Date())}`,
    rightColX + 19,
    y + 10.8,
    { maxWidth: halfWidth - 19 }
  );

  y += boxHeight;

  if (meta.demoRespondents > 0) {
    y += 2.5;
    doc.setFillColor(...AMBER_BG);
    doc.setDrawColor(...AMBER_BORDER);
    doc.setLineWidth(0.25);
    doc.roundedRect(marginX, y, contentWidth, 6.5, 1, 1, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(...AMBER_TEXT);
    doc.text(
      `Catatan Data Uji: Laporan ini masih mencakup ${meta.demoRespondents} data simulasi pengujian sistem.`,
      pageWidth / 2,
      y + 4.3,
      { align: "center" }
    );
    y += 6.5;
  }

  return y + 6;
}

function drawIkmKpiStrip(doc: jsPDF, data: Report1Data, startY: number): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 14;
  const gap = 3;
  const contentWidth = pageWidth - marginX * 2;
  const cardW = (contentWidth - gap * 3) / 4;
  const cardH = 22;

  // Kartu 1: Nilai IKM (Navy + aksen emas)
  const x1 = marginX;
  doc.setFillColor(...NAVY);
  doc.roundedRect(x1, startY, cardW, cardH, 1.5, 1.5, "F");
  doc.setFillColor(...GOLD);
  doc.rect(x1, startY + cardH - 1.4, cardW, 1.4, "F");

  doc.setTextColor(226, 232, 240);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.text("NILAI IKM (25 - 100)", x1 + 3, startY + 5);

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(formatDecimalId(data.summary.ikmScore, 2), x1 + 3, startY + 13);

  doc.setTextColor(...GOLD);
  doc.setFontSize(7.8);
  doc.text(
    data.summary.mutu ? `Mutu ${data.summary.mutu.grade} (${data.summary.mutu.label})` : "Belum ada data",
    x1 + 3,
    startY + 18.2
  );

  // Kartu 2: Responden Valid
  const x2 = x1 + cardW + gap;
  doc.setFillColor(...SURFACE_SOFT);
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.25);
  doc.roundedRect(x2, startY, cardW, cardH, 1.5, 1.5, "FD");
  doc.setTextColor(...TEXT_MUTED);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.text("RESPONDEN VALID", x2 + 3, startY + 5);
  doc.setTextColor(...NAVY);
  doc.setFontSize(14);
  doc.text(String(data.meta.totalRespondents), x2 + 3, startY + 13);
  doc.setTextColor(...TEXT_MUTED);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  doc.text(`${data.summary.elementCount} unsur pelayanan dinilai`, x2 + 3, startY + 18.2);

  // Kartu 3: NRR Tertimbang
  const x3 = x2 + cardW + gap;
  doc.setFillColor(...SURFACE_SOFT);
  doc.setDrawColor(...BORDER);
  doc.roundedRect(x3, startY, cardW, cardH, 1.5, 1.5, "FD");
  doc.setTextColor(...TEXT_MUTED);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.text("NRR TERTIMBANG", x3 + 3, startY + 5);
  doc.setTextColor(...NAVY);
  doc.setFontSize(14);
  doc.text(formatDecimalId(data.summary.nrrWeightedTotal, 4), x3 + 3, startY + 13);
  doc.setTextColor(...TEXT_MUTED);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  doc.text(`NRR rata-rata: ${formatDecimalId(data.summary.nrrAverage, 4)}`, x3 + 3, startY + 18.2);

  // Kartu 4: Unsur Tertinggi & Terendah
  const x4 = x3 + cardW + gap;
  doc.setFillColor(...SURFACE_SOFT);
  doc.setDrawColor(...BORDER);
  doc.roundedRect(x4, startY, cardW, cardH, 1.5, 1.5, "FD");
  doc.setTextColor(...TEXT_MUTED);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.text("SOROTAN UNSUR", x4 + 3, startY + 5);
  doc.setTextColor(...GREEN_TEXT);
  doc.setFontSize(7.8);
  doc.text(
    data.strongestElement
      ? `Tertinggi: ${data.strongestElement.elementCode} (${formatDecimalId(data.strongestElement.convertedScore, 2)})`
      : "Tertinggi: -",
    x4 + 3,
    startY + 11.5
  );
  doc.setTextColor(...RED_TEXT);
  doc.text(
    data.weakestElement
      ? `Terendah: ${data.weakestElement.elementCode} (${formatDecimalId(data.weakestElement.convertedScore, 2)})`
      : "Terendah: -",
    x4 + 3,
    startY + 17.2
  );

  return startY + cardH + 6;
}

function drawSectionBanner(doc: jsPDF, title: string, startY: number): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;
  let y = startY;

  if (y > pageHeight - 44) {
    doc.addPage();
    y = 18;
  }

  doc.setFillColor(...NAVY_SOFT);
  doc.rect(marginX, y, contentWidth, 7.5, "F");
  doc.setFillColor(...NAVY);
  doc.rect(marginX, y, 2.2, 7.5, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...NAVY);
  doc.text(title, marginX + 5, y + 5.1);

  return y + 10;
}

function drawSignatureBlock(doc: jsPDF, setting: SatkerSetting) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  let y = getLastY(doc, 120) + 12;

  if (y + 40 > pageHeight - 16) {
    doc.addPage();
    y = 22;
  }

  // Keterangan pengesahan sisi kiri
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...NAVY);
  doc.text("Keterangan Pengesahan Dokumen", 14, y + 1);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...TEXT_MUTED);
  doc.text(`Instansi: ${setting.namaSatker}`, 14, y + 6);
  doc.text("Acuan: PermenPANRB Nomor 14 Tahun 2017", 14, y + 10.5);
  doc.text("Dihasilkan oleh Sistem E-Survey Polri.", 14, y + 15);

  // Blok tanda tangan pimpinan sisi kanan
  const xCenter = pageWidth - 52;
  doc.setTextColor(...TEXT_DARK);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text(`Dicetak tanggal ${formatDateId(new Date())}`, xCenter, y, { align: "center" });

  y += 4.8;
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...NAVY);
  doc.text(setting.jabatanPimpinan.toUpperCase(), xCenter, y, {
    align: "center",
    maxWidth: 82,
  });

  y += 22;
  doc.setTextColor(...TEXT_DARK);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text(setting.namaPimpinan, xCenter, y, { align: "center" });

  // Garis bawah resmi nama pimpinan
  const nameWidth = Math.min(72, doc.getTextWidth(setting.namaPimpinan) + 4);
  doc.setDrawColor(...TEXT_DARK);
  doc.setLineWidth(0.3);
  doc.line(xCenter - nameWidth / 2, y + 1, xCenter + nameWidth / 2, y + 1);

  y += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...TEXT_MUTED);
  doc.text(setting.pangkatNrpPimpinan, xCenter, y, { align: "center" });
}

function drawFooters(doc: jsPDF, setting: SatkerSetting, docLabel: string) {
  const pageCount = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const shortLabel = docLabel.length > 52 ? `${docLabel.slice(0, 49)}...` : docLabel;

  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.2);
    doc.line(marginX, pageHeight - 12, pageWidth - marginX, pageHeight - 12);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.2);
    doc.setTextColor(...TEXT_MUTED);
    doc.text(`E-Survey Polri - ${setting.namaSatker}`, marginX, pageHeight - 7.5);
    doc.text(shortLabel, pageWidth / 2, pageHeight - 7.5, { align: "center" });
    doc.setFont("helvetica", "bold");
    doc.text(`Halaman ${i} dari ${pageCount}`, pageWidth - marginX, pageHeight - 7.5, {
      align: "right",
    });
  }
}

function createTableBase(fontSize = 8): Partial<UserOptions> {
  return {
    theme: "grid",
    headStyles: {
      fillColor: NAVY,
      textColor: [255, 255, 255],
      fontSize: fontSize + 0.3,
      fontStyle: "bold",
      halign: "center",
      valign: "middle",
      cellPadding: 2.4,
    },
    bodyStyles: {
      textColor: TEXT_DARK,
      fontSize,
      valign: "middle",
      cellPadding: 2.2,
      lineColor: BORDER,
      lineWidth: 0.2,
    },
    footStyles: {
      fillColor: NAVY_SOFT,
      textColor: NAVY,
      fontStyle: "bold",
      fontSize: fontSize + 0.2,
      lineColor: NAVY,
      lineWidth: 0.3,
    },
    alternateRowStyles: { fillColor: ROW_ALT },
    margin: { left: 14, right: 14, bottom: 18 },
  };
}

export function generateReportPdfBuffer(
  payload: AnyReportPayload,
  setting: SatkerSetting
): Buffer {
  const isLandscape = payload.type === "raw-data" || payload.type === "element-analysis";
  const doc = new jsPDF({
    orientation: isLandscape ? "landscape" : "portrait",
    unit: "mm",
    format: "a4",
  });

  const metaCatalog = REPORT_CATALOG.find((r) => r.id === payload.type);
  const reportTitle = metaCatalog?.title ?? "Laporan E-Survey Polri";
  const eyebrow = metaCatalog
    ? `LAPORAN ${metaCatalog.number} - EVALUASI KINERJA PELAYANAN PUBLIK`
    : "DOKUMEN EVALUASI KINERJA PELAYANAN PUBLIK";

  const startY = drawLetterhead(doc, setting, reportTitle, payload.data.meta, eyebrow);
  const tableBase = createTableBase(8);

  switch (payload.type) {
    case "ikm-summary": {
      const d = payload.data;
      const afterKpiY = drawIkmKpiStrip(doc, d, startY);
      const secY = drawSectionBanner(
        doc,
        "RINCIAN NILAI RATA-RATA (NRR) DAN KONVERSI PER UNSUR PELAYANAN",
        afterKpiY
      );

      autoTable(doc, {
        ...tableBase,
        startY: secY,
        head: [
          ["Kode", "Unsur Pelayanan", "Responden", "NRR", "Bobot", "NRR Tertimbang", "Konversi", "Mutu"],
        ],
        body:
          d.elements.length > 0
            ? d.elements.map((el) => [
                el.elementCode,
                el.elementName,
                String(el.responseCount),
                formatDecimalId(el.nrr, 3),
                formatDecimalId(el.weight, 4),
                formatDecimalId(el.nrrWeighted, 4),
                formatDecimalId(el.convertedScore, 2),
                el.mutu ? `${el.mutu.grade} (${el.mutu.label})` : "-",
              ])
            : [["-", "Belum ada data respon pada filter ini.", "-", "-", "-", "-", "-", "-"]],
        foot:
          d.elements.length > 0
            ? [
                [
                  "",
                  "TOTAL / NILAI IKM SATKER",
                  String(d.meta.totalRespondents),
                  formatDecimalId(d.summary.nrrAverage, 3),
                  "1,0000",
                  formatDecimalId(d.summary.nrrWeightedTotal, 4),
                  formatDecimalId(d.summary.ikmScore, 2),
                  d.summary.mutu ? `${d.summary.mutu.grade} (${d.summary.mutu.label})` : "-",
                ],
              ]
            : undefined,
        columnStyles: {
          0: { halign: "center", fontStyle: "bold", cellWidth: 14 },
          2: { halign: "right", cellWidth: 20 },
          3: { halign: "right", cellWidth: 16 },
          4: { halign: "right", cellWidth: 17 },
          5: { halign: "right", cellWidth: 24 },
          6: { halign: "right", fontStyle: "bold", textColor: NAVY, cellWidth: 18 },
          7: { halign: "center", cellWidth: 26 },
        },
      });

      const refY = drawSectionBanner(
        doc,
        "REFERENSI KLASIFIKASI MUTU (PERMENPANRB NOMOR 14 TAHUN 2017)",
        getLastY(doc, secY) + 6
      );
      autoTable(doc, {
        ...createTableBase(7.5),
        startY: refY,
        head: [["Mutu A (Sangat Baik)", "Mutu B (Baik)", "Mutu C (Kurang Baik)", "Mutu D (Tidak Baik)"]],
        body: [["88,31 - 100,00", "76,61 - 88,30", "65,00 - 76,60", "25,00 - 64,99"]],
        columnStyles: {
          0: { halign: "center", fontStyle: "bold", textColor: GREEN_TEXT },
          1: { halign: "center", fontStyle: "bold", textColor: NAVY },
          2: { halign: "center", fontStyle: "bold", textColor: AMBER_TEXT },
          3: { halign: "center", fontStyle: "bold", textColor: RED_TEXT },
        },
      });
      break;
    }

    case "element-analysis": {
      const d = payload.data;
      const sec1Y = drawSectionBanner(
        doc,
        "DISTRIBUSI JAWABAN (SKALA 1 - 4) DAN PERINGKAT UNSUR PELAYANAN",
        startY
      );
      autoTable(doc, {
        ...tableBase,
        startY: sec1Y,
        head: [
          [
            "Rank",
            "Kode",
            "Unsur Pelayanan",
            "Skor 1",
            "Skor 2",
            "Skor 3",
            "Skor 4",
            "NRR",
            "Konversi",
            "Mutu",
          ],
        ],
        body:
          d.rankedElements.length > 0
            ? d.rankedElements.map((el) => [
                `#${el.rank}`,
                el.elementCode,
                el.elementName,
                `${el.distribution.score1} (${el.distribution.pct1}%)`,
                `${el.distribution.score2} (${el.distribution.pct2}%)`,
                `${el.distribution.score3} (${el.distribution.pct3}%)`,
                `${el.distribution.score4} (${el.distribution.pct4}%)`,
                formatDecimalId(el.nrr, 3),
                formatDecimalId(el.convertedScore, 2),
                el.mutu ? el.mutu.grade : "-",
              ])
            : [["-", "-", "Belum ada data unsur pada filter ini.", "-", "-", "-", "-", "-", "-", "-"]],
        columnStyles: {
          0: { halign: "center", fontStyle: "bold", cellWidth: 14 },
          1: { halign: "center", fontStyle: "bold", cellWidth: 15 },
          3: { halign: "right" },
          4: { halign: "right" },
          5: { halign: "right" },
          6: { halign: "right" },
          7: { halign: "right", cellWidth: 18 },
          8: { halign: "right", fontStyle: "bold", textColor: NAVY, cellWidth: 20 },
          9: { halign: "center", fontStyle: "bold", cellWidth: 15 },
        },
      });

      if (d.priorityImprovements.length > 0) {
        const sec2Y = drawSectionBanner(
          doc,
          "PRIORITAS PERBAIKAN UTAMA & REKOMENDASI LANGKAH (3 UNSUR TERENDAH)",
          getLastY(doc, sec1Y) + 7
        );
        autoTable(doc, {
          ...tableBase,
          startY: sec2Y,
          head: [
            [
              "Prioritas",
              "Kode",
              "Unsur Pelayanan",
              "Konversi",
              "Mutu",
              "Rekomendasi Langkah Perbaikan",
            ],
          ],
          body: d.priorityImprovements.map((el, i) => {
            const rec = getElementRecommendation(
              el.elementCode,
              el.elementName,
              el.convertedScore
            );
            return [
              `Prioritas ${i + 1}`,
              el.elementCode,
              el.elementName,
              formatDecimalId(el.convertedScore, 2),
              el.mutu ? `${el.mutu.grade}` : "-",
              rec.actionText,
            ];
          }),
          columnStyles: {
            0: { halign: "center", fontStyle: "bold", textColor: ACCENT, cellWidth: 22 },
            1: { halign: "center", fontStyle: "bold", cellWidth: 15 },
            2: { cellWidth: 50 },
            3: { halign: "right", fontStyle: "bold", textColor: RED_TEXT, cellWidth: 20 },
            4: { halign: "center", fontStyle: "bold", cellWidth: 14 },
          },
        });
      }
      break;
    }

    case "unit-comparison": {
      const d = payload.data;
      const secY = drawSectionBanner(
        doc,
        `PERINGKAT UNIT LAYANAN (RATA-RATA IKM SATKER: ${formatDecimalId(d.satkerIkmAverage, 2)})`,
        startY
      );
      autoTable(doc, {
        ...tableBase,
        startY: secY,
        head: [
          [
            "Rank",
            "Unit Layanan",
            "Responden",
            "NRR",
            "Nilai IKM",
            "Mutu",
            "Selisih",
            "Unsur Terlemah",
          ],
        ],
        body: d.units.map((u) => [
          `#${u.rank}`,
          `${u.unitName} (${u.unitCode})`,
          String(u.respondentCount),
          u.respondentCount > 0 ? formatDecimalId(u.nrrAverage, 3) : "-",
          u.respondentCount > 0 ? formatDecimalId(u.ikmScore, 2) : "-",
          u.mutu ? `${u.mutu.grade} (${u.mutu.label})` : "Belum ada",
          u.gapFromSatkerAvg !== null
            ? `${u.gapFromSatkerAvg >= 0 ? "+" : ""}${formatDecimalId(u.gapFromSatkerAvg, 2)}`
            : "-",
          u.weakestElementCode
            ? `${u.weakestElementCode} (${formatDecimalId(u.weakestElementScore ?? 0, 2)})`
            : "-",
        ]),
        columnStyles: {
          0: { halign: "center", fontStyle: "bold", cellWidth: 13 },
          2: { halign: "right", cellWidth: 19 },
          3: { halign: "right", cellWidth: 15 },
          4: { halign: "right", fontStyle: "bold", textColor: NAVY, cellWidth: 18 },
          5: { halign: "center", cellWidth: 25 },
          6: { halign: "right", fontStyle: "bold", cellWidth: 17 },
          7: { cellWidth: 26 },
        },
        didParseCell(hook) {
          if (hook.section === "body" && hook.column.index === 6) {
            const text = String(hook.cell.raw ?? "");
            if (text.startsWith("+")) hook.cell.styles.textColor = GREEN_TEXT;
            else if (text.startsWith("-")) hook.cell.styles.textColor = RED_TEXT;
          }
        },
      });
      break;
    }

    case "periodic-trend": {
      const d = payload.data;
      const secY = drawSectionBanner(doc, "PERGERAKAN NILAI IKM ANTAR PERIODE", startY);
      autoTable(doc, {
        ...tableBase,
        startY: secY,
        head: [["Periode", "Responden", "NRR", "Nilai IKM", "Mutu", "Perubahan (Delta)"]],
        body:
          d.series.length > 0
            ? d.series.map((s) => [
                s.label,
                String(s.respondentCount),
                formatDecimalId(s.nrrAverage, 3),
                formatDecimalId(s.ikmScore, 2),
                s.mutu ? `${s.mutu.grade} (${s.mutu.label})` : "-",
                s.deltaFromPrevious !== null
                  ? `${s.deltaFromPrevious >= 0 ? "+" : ""}${formatDecimalId(s.deltaFromPrevious, 2)} poin`
                  : "Periode dasar",
              ])
            : [["Belum ada data tren pada filter ini.", "-", "-", "-", "-", "-"]],
        columnStyles: {
          0: { fontStyle: "bold" },
          1: { halign: "right" },
          2: { halign: "right" },
          3: { halign: "right", fontStyle: "bold", textColor: NAVY },
          4: { halign: "center" },
          5: { halign: "right", fontStyle: "bold" },
        },
        didParseCell(hook) {
          if (hook.section === "body" && hook.column.index === 5) {
            const text = String(hook.cell.raw ?? "");
            if (text.startsWith("+")) hook.cell.styles.textColor = GREEN_TEXT;
            else if (text.startsWith("-")) hook.cell.styles.textColor = RED_TEXT;
            else hook.cell.styles.textColor = TEXT_MUTED;
          }
        },
      });
      break;
    }

    case "demographics": {
      const d = payload.data;
      const secY = drawSectionBanner(doc, "CAPAIAN TARGET SAMPEL & PROFIL RESPONDEN", startY);
      autoTable(doc, {
        ...tableBase,
        startY: secY,
        head: [["Capaian Target Sampel", "Target", "Tercapai", "Persentase"]],
        body: [
          [
            "Progres Pengumpulan Responden",
            `${d.targetProgress.target} responden`,
            `${d.targetProgress.actual} responden`,
            `${formatDecimalId(d.targetProgress.percentage, 1)}%`,
          ],
        ],
        columnStyles: {
          1: { halign: "right" },
          2: { halign: "right", fontStyle: "bold" },
          3: { halign: "right", fontStyle: "bold", textColor: NAVY },
        },
      });

      const sections = [
        { title: "Jenis Kelamin", rows: d.byGender },
        { title: "Kelompok Usia", rows: d.byAgeGroup },
        { title: "Pendidikan Terakhir", rows: d.byEducation },
        { title: "Pekerjaan Utama", rows: d.byOccupation },
        { title: "Kanal Pengisian", rows: d.byChannel },
        { title: "Sebaran per Unit Layanan", rows: d.byServiceUnit },
      ];

      for (const sec of sections) {
        const y = getLastY(doc, secY) + 5;
        autoTable(doc, {
          ...tableBase,
          startY: y,
          head: [[sec.title, "Jumlah Responden", "Persentase"]],
          body: sec.rows.map((r) => [r.label, String(r.count), `${formatDecimalId(r.percentage, 1)}%`]),
          columnStyles: {
            1: { halign: "right", cellWidth: 38 },
            2: { halign: "right", fontStyle: "bold", textColor: NAVY, cellWidth: 32 },
          },
        });
      }
      break;
    }

    case "feedback-followup": {
      const d = payload.data;
      const sec1Y = drawSectionBanner(doc, "RINGKASAN PENANGANAN MASUKAN & PENGADUAN", startY);
      autoTable(doc, {
        ...tableBase,
        startY: sec1Y,
        head: [["Total Masukan", "Status Baru", "Sedang Diproses", "Selesai", "Rasio Penyelesaian"]],
        body: [
          [
            String(d.counts.total),
            String(d.counts.baru),
            String(d.counts.diproses),
            String(d.counts.selesai),
            `${formatDecimalId(d.counts.completionRate, 1)}%`,
          ],
        ],
        columnStyles: {
          0: { halign: "center", fontStyle: "bold" },
          1: { halign: "center", fontStyle: "bold", textColor: RED_TEXT },
          2: { halign: "center", fontStyle: "bold", textColor: AMBER_TEXT },
          3: { halign: "center", fontStyle: "bold", textColor: GREEN_TEXT },
          4: { halign: "center", fontStyle: "bold", textColor: NAVY },
        },
      });

      const sec2Y = drawSectionBanner(
        doc,
        "DAFTAR KRITIK, SARAN & REALISASI TINDAK LANJUT",
        getLastY(doc, sec1Y) + 6
      );
      autoTable(doc, {
        ...createTableBase(7.6),
        startY: sec2Y,
        head: [["Tanggal", "Unit & Kategori", "Masukan Masyarakat", "Status", "Realisasi Tindak Lanjut"]],
        body:
          d.items.length > 0
            ? d.items.map((item) => [
                `${formatDateId(item.submittedAt)}\n${item.referenceCode}`,
                `${item.serviceUnitName}\n(${item.categoryLabel})`,
                item.feedbackText,
                item.statusLabel,
                item.actionNotes
                  ? `${item.actionNotes}${item.handledByName ? `\n[Penangan: ${item.handledByName}]` : ""}`
                  : "Belum ada catatan tindak lanjut.",
              ])
            : [["-", "-", "Belum ada masukan atau pengaduan pada filter ini.", "-", "-"]],
        columnStyles: {
          0: { cellWidth: 26 },
          1: { cellWidth: 30 },
          3: { halign: "center", fontStyle: "bold", cellWidth: 22 },
        },
        didParseCell(hook) {
          if (hook.section === "body" && hook.column.index === 3) {
            const val = String(hook.cell.raw ?? "").toLowerCase();
            if (val.includes("selesai")) hook.cell.styles.textColor = GREEN_TEXT;
            else if (val.includes("proses")) hook.cell.styles.textColor = AMBER_TEXT;
            else if (val.includes("baru")) hook.cell.styles.textColor = RED_TEXT;
          }
        },
      });
      break;
    }

    case "raw-data": {
      const d = payload.data;
      const head = [
        "Kode Ref",
        "Tanggal",
        "Unit",
        "Gender",
        "Usia",
        ...d.elementColumns.map((c) => c.code),
        "Rata2",
      ];
      const colStyles: Record<number, { halign?: "left" | "center" | "right"; fontStyle?: "bold" | "normal" }> = {
        0: { fontStyle: "bold" },
      };
      d.elementColumns.forEach((_, i) => {
        colStyles[5 + i] = { halign: "center" };
      });
      colStyles[5 + d.elementColumns.length] = { halign: "right", fontStyle: "bold" };

      autoTable(doc, {
        ...createTableBase(7.4),
        startY,
        head: [head],
        body:
          d.rows.length > 0
            ? d.rows.slice(0, 200).map((row) => [
                row.referenceCode,
                formatDateId(row.submittedAt),
                row.serviceUnitCode,
                row.gender,
                row.ageGroup,
                ...d.elementColumns.map((c) => String(row.scores[c.code] ?? "-")),
                formatDecimalId(row.averageScore, 2),
              ])
            : [["Belum ada data responden.", ...head.slice(1).map(() => "-")]],
        columnStyles: colStyles,
      });
      break;
    }
  }

  drawSignatureBlock(doc, setting);
  drawFooters(doc, setting, reportTitle);

  const arrayBuffer = doc.output("arraybuffer");
  return Buffer.from(arrayBuffer);
}

export interface CompleteBundleData {
  r1: Report1Data;
  r2: Report2Data;
  r3: Report3Data;
  r4: Report4Data;
  r5: Report5Data;
  r6: Report6Data;
}

/**
 * Menghasilkan 1 dokumen PDF utuh Laporan Lengkap Anev (Gabungan Report 1 sampai Report 6)
 * dengan kop surat resmi, kartu KPI eksekutif, 6 bab terstruktur, dan blok tanda tangan pimpinan.
 */
export function generateCompleteBundlePdfBuffer(
  bundle: CompleteBundleData,
  setting: SatkerSetting
): Buffer {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const bundleTitle = "LAPORAN LENGKAP ANALISIS DAN EVALUASI (ANEV) E-SURVEY POLRI";
  const startY = drawLetterhead(
    doc,
    setting,
    bundleTitle,
    bundle.r1.meta,
    "GABUNGAN REPORT 1 SAMPAI REPORT 6 - PERMENPANRB NOMOR 14 TAHUN 2017"
  );

  const tableBase = createTableBase(7.4);

  // BAB I: Report 1 Rekapitulasi IKM + Kartu KPI
  const y1Banner = drawSectionBanner(
    doc,
    "BAB I. REKAPITULASI INDEKS KEPUASAN MASYARAKAT (REPORT 1)",
    startY
  );
  const y1AfterKpi = drawIkmKpiStrip(doc, bundle.r1, y1Banner);
  autoTable(doc, {
    ...tableBase,
    startY: y1AfterKpi,
    head: [["Kode", "Unsur Pelayanan", "Resp.", "NRR", "Bobot", "NRR Tertimbang", "Konversi", "Mutu"]],
    body:
      bundle.r1.elements.length > 0
        ? bundle.r1.elements.map((el) => [
            el.elementCode,
            el.elementName,
            String(el.responseCount),
            formatDecimalId(el.nrr, 3),
            formatDecimalId(el.weight, 4),
            formatDecimalId(el.nrrWeighted, 4),
            formatDecimalId(el.convertedScore, 2),
            el.mutu ? el.mutu.grade : "-",
          ])
        : [["-", "Belum ada data respon.", "-", "-", "-", "-", "-", "-"]],
    foot:
      bundle.r1.elements.length > 0
        ? [
            [
              "",
              "TOTAL / NILAI IKM SATKER",
              String(bundle.r1.meta.totalRespondents),
              formatDecimalId(bundle.r1.summary.nrrAverage, 3),
              "1,0000",
              formatDecimalId(bundle.r1.summary.nrrWeightedTotal, 4),
              formatDecimalId(bundle.r1.summary.ikmScore, 2),
              bundle.r1.summary.mutu ? bundle.r1.summary.mutu.grade : "-",
            ],
          ]
        : undefined,
    columnStyles: {
      0: { halign: "center", fontStyle: "bold", cellWidth: 13 },
      2: { halign: "right", cellWidth: 14 },
      3: { halign: "right", cellWidth: 15 },
      4: { halign: "right", cellWidth: 16 },
      5: { halign: "right", cellWidth: 23 },
      6: { halign: "right", fontStyle: "bold", textColor: NAVY, cellWidth: 17 },
      7: { halign: "center", fontStyle: "bold", cellWidth: 13 },
    },
  });

  // BAB II: Report 2 Analisis Unsur
  const y2 = drawSectionBanner(
    doc,
    "BAB II. ANALISIS PER UNSUR PELAYANAN & DISTRIBUSI SKOR (REPORT 2)",
    getLastY(doc, y1AfterKpi) + 8
  );
  autoTable(doc, {
    ...tableBase,
    startY: y2,
    head: [["Rank", "Kode", "Unsur Pelayanan", "Skor 1", "Skor 2", "Skor 3", "Skor 4", "Konversi", "Mutu"]],
    body:
      bundle.r2.rankedElements.length > 0
        ? bundle.r2.rankedElements.map((el) => [
            `#${el.rank}`,
            el.elementCode,
            el.elementName,
            `${el.distribution.score1} (${el.distribution.pct1}%)`,
            `${el.distribution.score2} (${el.distribution.pct2}%)`,
            `${el.distribution.score3} (${el.distribution.pct3}%)`,
            `${el.distribution.score4} (${el.distribution.pct4}%)`,
            formatDecimalId(el.convertedScore, 2),
            el.mutu ? el.mutu.grade : "-",
          ])
        : [["-", "-", "Belum ada data unsur.", "-", "-", "-", "-", "-", "-"]],
    columnStyles: {
      0: { halign: "center", fontStyle: "bold", cellWidth: 12 },
      1: { halign: "center", fontStyle: "bold", cellWidth: 12 },
      3: { halign: "right" },
      4: { halign: "right" },
      5: { halign: "right" },
      6: { halign: "right" },
      7: { halign: "right", fontStyle: "bold", textColor: NAVY },
      8: { halign: "center", fontStyle: "bold", cellWidth: 12 },
    },
  });

  if (bundle.r2.priorityImprovements.length > 0) {
    autoTable(doc, {
      ...tableBase,
      startY: getLastY(doc, y2) + 4,
      head: [["Prioritas", "Unsur Terendah", "Konversi", "Rekomendasi Perbaikan"]],
      body: bundle.r2.priorityImprovements.map((el, i) => {
        const rec = getElementRecommendation(el.elementCode, el.elementName, el.convertedScore);
        return [
          `#${i + 1}`,
          `${el.elementCode} - ${el.elementName}`,
          formatDecimalId(el.convertedScore, 2),
          rec.actionText,
        ];
      }),
      columnStyles: {
        0: { halign: "center", fontStyle: "bold", textColor: ACCENT, cellWidth: 16 },
        1: { cellWidth: 46 },
        2: { halign: "right", fontStyle: "bold", textColor: RED_TEXT, cellWidth: 18 },
      },
    });
  }

  // BAB III: Report 3 Perbandingan Unit Layanan
  const y3 = drawSectionBanner(
    doc,
    `BAB III. PERBANDINGAN UNIT LAYANAN (RATA-RATA SATKER: ${formatDecimalId(bundle.r3.satkerIkmAverage, 2)})`,
    getLastY(doc, y2) + 8
  );
  autoTable(doc, {
    ...tableBase,
    startY: y3,
    head: [["Rank", "Unit Layanan", "Resp.", "NRR", "IKM", "Mutu", "Selisih", "Unsur Terlemah"]],
    body: bundle.r3.units.map((u) => [
      `#${u.rank}`,
      `${u.unitName} (${u.unitCode})`,
      String(u.respondentCount),
      u.respondentCount > 0 ? formatDecimalId(u.nrrAverage, 3) : "-",
      u.respondentCount > 0 ? formatDecimalId(u.ikmScore, 2) : "-",
      u.mutu ? u.mutu.grade : "-",
      u.gapFromSatkerAvg !== null
        ? `${u.gapFromSatkerAvg >= 0 ? "+" : ""}${formatDecimalId(u.gapFromSatkerAvg, 2)}`
        : "-",
      u.weakestElementCode
        ? `${u.weakestElementCode} (${formatDecimalId(u.weakestElementScore ?? 0, 2)})`
        : "-",
    ]),
    columnStyles: {
      0: { halign: "center", fontStyle: "bold", cellWidth: 12 },
      2: { halign: "right", cellWidth: 14 },
      3: { halign: "right", cellWidth: 15 },
      4: { halign: "right", fontStyle: "bold", textColor: NAVY, cellWidth: 16 },
      5: { halign: "center", fontStyle: "bold", cellWidth: 13 },
      6: { halign: "right", fontStyle: "bold", cellWidth: 16 },
    },
    didParseCell(hook) {
      if (hook.section === "body" && hook.column.index === 6) {
        const text = String(hook.cell.raw ?? "");
        if (text.startsWith("+")) hook.cell.styles.textColor = GREEN_TEXT;
        else if (text.startsWith("-")) hook.cell.styles.textColor = RED_TEXT;
      }
    },
  });

  // BAB IV: Report 4 Tren Kinerja Periodik
  const y4 = drawSectionBanner(
    doc,
    "BAB IV. TREN KINERJA PERIODIK (REPORT 4)",
    getLastY(doc, y3) + 8
  );
  autoTable(doc, {
    ...tableBase,
    startY: y4,
    head: [["Periode", "Responden", "NRR", "Nilai IKM", "Mutu", "Perubahan"]],
    body:
      bundle.r4.series.length > 0
        ? bundle.r4.series.map((s) => [
            s.label,
            String(s.respondentCount),
            formatDecimalId(s.nrrAverage, 3),
            formatDecimalId(s.ikmScore, 2),
            s.mutu ? `${s.mutu.grade} (${s.mutu.label})` : "-",
            s.deltaFromPrevious !== null
              ? `${s.deltaFromPrevious >= 0 ? "+" : ""}${formatDecimalId(s.deltaFromPrevious, 2)} poin`
              : "Periode dasar",
          ])
        : [["Belum ada data tren.", "-", "-", "-", "-", "-"]],
    columnStyles: {
      0: { fontStyle: "bold" },
      1: { halign: "right" },
      2: { halign: "right" },
      3: { halign: "right", fontStyle: "bold", textColor: NAVY },
      4: { halign: "center" },
      5: { halign: "right", fontStyle: "bold" },
    },
    didParseCell(hook) {
      if (hook.section === "body" && hook.column.index === 5) {
        const text = String(hook.cell.raw ?? "");
        if (text.startsWith("+")) hook.cell.styles.textColor = GREEN_TEXT;
        else if (text.startsWith("-")) hook.cell.styles.textColor = RED_TEXT;
      }
    },
  });

  // BAB V: Report 5 Demografi & Capaian Target
  const y5 = drawSectionBanner(
    doc,
    "BAB V. DEMOGRAFI & CAPAIAN TARGET RESPONDEN (REPORT 5)",
    getLastY(doc, y4) + 8
  );
  autoTable(doc, {
    ...tableBase,
    startY: y5,
    head: [["Kelompok Demografi", "Kategori", "Jumlah", "Persentase"]],
    body: [
      [
        "Target Sampel",
        `Tercapai ${bundle.r5.targetProgress.actual} / ${bundle.r5.targetProgress.target}`,
        String(bundle.r5.targetProgress.actual),
        `${formatDecimalId(bundle.r5.targetProgress.percentage, 1)}%`,
      ],
      ...bundle.r5.byGender.map((g) => ["Jenis Kelamin", g.label, String(g.count), `${formatDecimalId(g.percentage, 1)}%`]),
      ...bundle.r5.byAgeGroup.map((a) => ["Kelompok Usia", a.label, String(a.count), `${formatDecimalId(a.percentage, 1)}%`]),
      ...bundle.r5.byEducation.map((e) => ["Pendidikan", e.label, String(e.count), `${formatDecimalId(e.percentage, 1)}%`]),
      ...bundle.r5.byOccupation.map((o) => ["Pekerjaan", o.label, String(o.count), `${formatDecimalId(o.percentage, 1)}%`]),
    ],
    columnStyles: {
      0: { fontStyle: "bold", cellWidth: 38 },
      2: { halign: "right", cellWidth: 22 },
      3: { halign: "right", fontStyle: "bold", textColor: NAVY, cellWidth: 26 },
    },
  });

  // BAB VI: Report 6 Kritik, Saran & Tindak Lanjut
  const y6 = drawSectionBanner(
    doc,
    "BAB VI. KRITIK, SARAN & TINDAK LANJUT (REPORT 6)",
    getLastY(doc, y5) + 8
  );
  autoTable(doc, {
    ...tableBase,
    startY: y6,
    head: [["Total Masukan", "Baru", "Diproses", "Selesai", "Rasio Penyelesaian"]],
    body: [
      [
        String(bundle.r6.counts.total),
        String(bundle.r6.counts.baru),
        String(bundle.r6.counts.diproses),
        String(bundle.r6.counts.selesai),
        `${formatDecimalId(bundle.r6.counts.completionRate, 1)}%`,
      ],
    ],
    columnStyles: {
      0: { halign: "center", fontStyle: "bold" },
      1: { halign: "center", fontStyle: "bold", textColor: RED_TEXT },
      2: { halign: "center", fontStyle: "bold", textColor: AMBER_TEXT },
      3: { halign: "center", fontStyle: "bold", textColor: GREEN_TEXT },
      4: { halign: "center", fontStyle: "bold", textColor: NAVY },
    },
  });

  const y6Detail = getLastY(doc, y6) + 5;
  autoTable(doc, {
    ...tableBase,
    startY: y6Detail,
    head: [["Tanggal", "Unit & Kategori", "Masukan Masyarakat", "Status", "Realisasi Tindak Lanjut"]],
    body:
      bundle.r6.items.length > 0
        ? bundle.r6.items.slice(0, 60).map((item) => [
            formatDateId(item.submittedAt),
            `${item.serviceUnitName}\n(${item.categoryLabel})`,
            item.feedbackText,
            item.statusLabel,
            item.actionNotes ?? "Belum ada catatan tindak lanjut.",
          ])
        : [["-", "-", "Belum ada kritik atau saran pada filter ini.", "-", "-"]],
    columnStyles: {
      0: { cellWidth: 22 },
      1: { cellWidth: 28 },
      3: { halign: "center", fontStyle: "bold", cellWidth: 20 },
    },
    didParseCell(hook) {
      if (hook.section === "body" && hook.column.index === 3) {
        const val = String(hook.cell.raw ?? "").toLowerCase();
        if (val.includes("selesai")) hook.cell.styles.textColor = GREEN_TEXT;
        else if (val.includes("proses")) hook.cell.styles.textColor = AMBER_TEXT;
        else if (val.includes("baru")) hook.cell.styles.textColor = RED_TEXT;
      }
    },
  });

  drawSignatureBlock(doc, setting);
  drawFooters(doc, setting, "Laporan Lengkap Anev E-Survey Polri (Report 1 - 6)");

  return Buffer.from(doc.output("arraybuffer"));
}

export interface UnitScorecardData {
  unit: {
    id: string;
    code: string;
    name: string;
    location: string;
  };
  unitRank: number | null;
  totalUnits: number;
  satkerIkmAverage: number;
  gapFromSatkerAvg: number | null;
  r1: Report1Data;
  r6: Report6Data;
}

/**
 * Menghasilkan PDF Rapor Kinerja Khusus 1 Unit Layanan (Unit Scorecard)
 * untuk bahan evaluasi Kepala Unit / Kanit / Ka SPKT.
 */
export function generateUnitScorecardPdfBuffer(
  payload: UnitScorecardData,
  setting: SatkerSetting
): Buffer {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const title = `RAPOR KINERJA UNIT LAYANAN: ${payload.unit.name}`;
  const startY = drawLetterhead(
    doc,
    setting,
    title,
    payload.r1.meta,
    `SCORECARD UNIT (${payload.unit.code}) - PERMENPANRB NOMOR 14 TAHUN 2017`
  );

  // Strip 4 Kartu KPI Khusus Unit
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 14;
  const gap = 3;
  const contentWidth = pageWidth - marginX * 2;
  const cardW = (contentWidth - gap * 3) / 4;
  const cardH = 22;

  // Kartu 1: Nilai IKM Unit
  const x1 = marginX;
  doc.setFillColor(...NAVY);
  doc.roundedRect(x1, startY, cardW, cardH, 1.5, 1.5, "F");
  doc.setFillColor(...GOLD);
  doc.rect(x1, startY + cardH - 1.4, cardW, 1.4, "F");
  doc.setTextColor(226, 232, 240);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.text("NILAI IKM UNIT", x1 + 3, startY + 5);
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15.5);
  doc.text(
    payload.r1.meta.totalRespondents > 0 ? formatDecimalId(payload.r1.summary.ikmScore, 2) : "-",
    x1 + 3,
    startY + 13
  );
  doc.setTextColor(...GOLD);
  doc.setFontSize(7.6);
  doc.text(
    payload.r1.summary.mutu
      ? `Mutu ${payload.r1.summary.mutu.grade} (${payload.r1.summary.mutu.label})`
      : "Belum ada data",
    x1 + 3,
    startY + 18.2
  );

  // Kartu 2: Peringkat di Satker
  const x2 = x1 + cardW + gap;
  doc.setFillColor(...SURFACE_SOFT);
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.25);
  doc.roundedRect(x2, startY, cardW, cardH, 1.5, 1.5, "FD");
  doc.setTextColor(...TEXT_MUTED);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.text("PERINGKAT SATKER", x2 + 3, startY + 5);
  doc.setTextColor(...NAVY);
  doc.setFontSize(14);
  doc.text(
    payload.unitRank ? `#${payload.unitRank} / ${payload.totalUnits}` : "-",
    x2 + 3,
    startY + 13
  );
  const gapStr =
    payload.gapFromSatkerAvg === null
      ? `Rata2 Satker: ${formatDecimalId(payload.satkerIkmAverage, 2)}`
      : `Selisih: ${payload.gapFromSatkerAvg >= 0 ? "+" : ""}${formatDecimalId(payload.gapFromSatkerAvg, 2)} poin`;
  doc.setTextColor(
    ...(payload.gapFromSatkerAvg !== null && payload.gapFromSatkerAvg < 0 ? RED_TEXT : GREEN_TEXT)
  );
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.2);
  doc.text(gapStr, x2 + 3, startY + 18.2);

  // Kartu 3: Responden Valid Unit
  const x3 = x2 + cardW + gap;
  doc.setFillColor(...SURFACE_SOFT);
  doc.setDrawColor(...BORDER);
  doc.roundedRect(x3, startY, cardW, cardH, 1.5, 1.5, "FD");
  doc.setTextColor(...TEXT_MUTED);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.text("RESPONDEN VALID", x3 + 3, startY + 5);
  doc.setTextColor(...NAVY);
  doc.setFontSize(14);
  doc.text(String(payload.r1.meta.totalRespondents), x3 + 3, startY + 13);
  doc.setTextColor(...TEXT_MUTED);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  doc.text(`NRR: ${formatDecimalId(payload.r1.summary.nrrAverage, 3)}`, x3 + 3, startY + 18.2);

  // Kartu 4: Penyelesaian Masukan Unit
  const x4 = x3 + cardW + gap;
  doc.setFillColor(...SURFACE_SOFT);
  doc.setDrawColor(...BORDER);
  doc.roundedRect(x4, startY, cardW, cardH, 1.5, 1.5, "FD");
  doc.setTextColor(...TEXT_MUTED);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.text("TINDAK LANJUT UNIT", x4 + 3, startY + 5);
  doc.setTextColor(...NAVY);
  doc.setFontSize(14);
  doc.text(`${formatDecimalId(payload.r6.counts.completionRate, 0)}%`, x4 + 3, startY + 13);
  doc.setTextColor(...TEXT_MUTED);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  doc.text(
    `${payload.r6.counts.selesai} selesai / ${payload.r6.counts.total} masukan`,
    x4 + 3,
    startY + 18.2
  );

  const tableBase = createTableBase(7.5);
  const y1 = drawSectionBanner(
    doc,
    "A. RINCIAN NILAI UNSUR PELAYANAN UNIT",
    startY + cardH + 6
  );

  autoTable(doc, {
    ...tableBase,
    startY: y1,
    head: [["Kode", "Unsur Pelayanan", "Resp.", "NRR", "NRR Tertimbang", "Konversi", "Mutu"]],
    body:
      payload.r1.elements.length > 0
        ? payload.r1.elements.map((el) => [
            el.elementCode,
            el.elementName,
            String(el.responseCount),
            formatDecimalId(el.nrr, 3),
            formatDecimalId(el.nrrWeighted, 4),
            formatDecimalId(el.convertedScore, 2),
            el.mutu ? el.mutu.grade : "-",
          ])
        : [["-", "Belum ada data respon valid untuk unit ini.", "-", "-", "-", "-", "-"]],
    foot:
      payload.r1.elements.length > 0
        ? [
            [
              "",
              `TOTAL / NILAI IKM ${payload.unit.code}`,
              String(payload.r1.meta.totalRespondents),
              formatDecimalId(payload.r1.summary.nrrAverage, 3),
              formatDecimalId(payload.r1.summary.nrrWeightedTotal, 4),
              formatDecimalId(payload.r1.summary.ikmScore, 2),
              payload.r1.summary.mutu ? payload.r1.summary.mutu.grade : "-",
            ],
          ]
        : undefined,
    columnStyles: {
      0: { halign: "center", fontStyle: "bold", cellWidth: 14 },
      2: { halign: "right", cellWidth: 14 },
      3: { halign: "right", cellWidth: 16 },
      4: { halign: "right", cellWidth: 24 },
      5: { halign: "right", fontStyle: "bold", textColor: NAVY, cellWidth: 18 },
      6: { halign: "center", fontStyle: "bold", cellWidth: 14 },
    },
  });

  // 2 Unsur Terlemah Unit & Rekomendasi Perbaikan
  const lowest2 = [...payload.r1.elements]
    .sort((a, b) => a.convertedScore - b.convertedScore)
    .slice(0, 2);
  if (lowest2.length > 0) {
    const y2 = drawSectionBanner(
      doc,
      "B. PRIORITAS PERBAIKAN UNIT (2 UNSUR TERENDAH)",
      getLastY(doc, y1) + 6
    );
    autoTable(doc, {
      ...tableBase,
      startY: y2,
      head: [["Prioritas", "Unsur Pelayanan", "Konversi", "Rekomendasi Langkah Perbaikan"]],
      body: lowest2.map((el, i) => {
        const rec = getElementRecommendation(el.elementCode, el.elementName, el.convertedScore);
        return [
          `#${i + 1}`,
          `${el.elementCode} - ${el.elementName}`,
          formatDecimalId(el.convertedScore, 2),
          rec.actionText,
        ];
      }),
      columnStyles: {
        0: { halign: "center", fontStyle: "bold", textColor: ACCENT, cellWidth: 16 },
        1: { cellWidth: 46 },
        2: { halign: "right", fontStyle: "bold", textColor: RED_TEXT, cellWidth: 18 },
      },
    });
  }

  // Masukan terbuka khusus unit ini
  const openItems = payload.r6.items.filter((it) => it.status !== "SELESAI").slice(0, 5);
  const y3 = drawSectionBanner(
    doc,
    "C. MASUKAN & PENGADUAN TERBUKA PADA UNIT",
    getLastY(doc, y1) + 6
  );
  autoTable(doc, {
    ...tableBase,
    startY: y3,
    head: [["Tanggal & Ref", "Kategori", "Isi Masukan Masyarakat", "Status"]],
    body:
      openItems.length > 0
        ? openItems.map((it) => [
            `${formatDateId(it.submittedAt)}\n${it.referenceCode}`,
            it.categoryLabel,
            it.feedbackText,
            it.statusLabel,
          ])
        : [["-", "-", "Tidak ada masukan/pengaduan terbuka pada unit layanan ini.", "Terkendali"]],
    columnStyles: {
      0: { cellWidth: 28 },
      1: { cellWidth: 26 },
      3: { halign: "center", fontStyle: "bold", cellWidth: 22 },
    },
  });

  drawSignatureBlock(doc, setting);
  drawFooters(doc, setting, `Rapor Unit ${payload.unit.name} (${payload.unit.code})`);

  return Buffer.from(doc.output("arraybuffer"));
}

export function isValidReportType(value: string): value is ReportTypeId {
  return REPORT_CATALOG.some((r) => r.id === value);
}
