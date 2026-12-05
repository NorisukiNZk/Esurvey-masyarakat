import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import fs from "fs";
import path from "path";
import type { SatkerSetting } from "@prisma/client";
import {
  REPORT_CATALOG,
  ReportTypeId,
  formatDateId,
  formatDecimalId,
} from "@/lib/constants";
import type {
  Report1Data,
  Report2Data,
  Report3Data,
  Report4Data,
  Report5Data,
  Report6Data,
  Report7Data,
  ReportMeta,
} from "@/lib/analytics/reports";

type AnyReportPayload =
  | { type: "ikm-summary"; data: Report1Data }
  | { type: "element-analysis"; data: Report2Data }
  | { type: "unit-comparison"; data: Report3Data }
  | { type: "periodic-trend"; data: Report4Data }
  | { type: "demographics"; data: Report5Data }
  | { type: "feedback-followup"; data: Report6Data }
  | { type: "raw-data"; data: Report7Data };

const NAVY: [number, number, number] = [16, 36, 62];
const TEXT_DARK: [number, number, number] = [17, 24, 39];
const TEXT_MUTED: [number, number, number] = [71, 85, 105];
const ROW_ALT: [number, number, number] = [245, 247, 250];

function drawLetterhead(doc: jsPDF, setting: SatkerSetting, reportTitle: string, meta: ReportMeta): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 14;
  let y = 14;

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
            12,
            18,
            18
          );
        }
      } catch {
        // Lewati jika berkas gambar rusak
      }
    }
  }

  doc.setTextColor(...NAVY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text(setting.kopBaris1, pageWidth / 2, y, { align: "center" });

  y += 5;
  doc.setFontSize(10.5);
  doc.text(setting.kopBaris2, pageWidth / 2, y, { align: "center" });

  y += 4.5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...TEXT_MUTED);
  doc.text(`${setting.alamat} | Telp: ${setting.telepon} | Email: ${setting.email}`, pageWidth / 2, y, {
    align: "center",
  });

  y += 3.5;
  doc.setDrawColor(...NAVY);
  doc.setLineWidth(0.8);
  doc.line(marginX, y, pageWidth - marginX, y);
  doc.setLineWidth(0.3);
  doc.line(marginX, y + 1.2, pageWidth - marginX, y + 1.2);

  y += 8;
  doc.setTextColor(...TEXT_DARK);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(reportTitle.toUpperCase(), pageWidth / 2, y, { align: "center" });

  y += 6;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...TEXT_MUTED);

  const filterLine = [
    `Survei: ${meta.survey.title}`,
    `Periode: ${meta.period ? meta.period.name : "Seluruh Periode"}`,
    `Unit: ${meta.serviceUnit ? meta.serviceUnit.name : "Seluruh Unit Layanan"}`,
    `Responden Valid: ${meta.totalRespondents}`,
  ].join("  |  ");

  doc.text(filterLine, pageWidth / 2, y, { align: "center", maxWidth: pageWidth - marginX * 2 });

  if (meta.demoRespondents > 0) {
    y += 4.5;
    doc.setFont("helvetica", "italic");
    doc.setFontSize(8);
    doc.text(
      `Catatan: Mencakup ${meta.demoRespondents} data simulasi untuk pengujian laporan.`,
      pageWidth / 2,
      y,
      { align: "center" }
    );
  }

  return y + 6;
}

function drawSignatureBlock(doc: jsPDF, setting: SatkerSetting) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const lastTable = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable;
  let y = (lastTable?.finalY ?? 120) + 12;

  if (y + 38 > pageHeight - 15) {
    doc.addPage();
    y = 24;
  }

  const xCenter = pageWidth - 52;
  doc.setTextColor(...TEXT_DARK);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(`Dicetak tanggal ${formatDateId(new Date())}`, xCenter, y, { align: "center" });

  y += 5;
  doc.setFont("helvetica", "bold");
  doc.text(setting.jabatanPimpinan, xCenter, y, { align: "center", maxWidth: 80 });

  y += 22;
  doc.text(setting.namaPimpinan, xCenter, y, { align: "center" });
  y += 4.5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text(setting.pangkatNrpPimpinan, xCenter, y, { align: "center" });
}

function drawFooters(doc: jsPDF, setting: SatkerSetting) {
  const pageCount = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...TEXT_MUTED);
    doc.text(`E-Survey Polri - ${setting.namaSatker}`, 14, pageHeight - 8);
    doc.text(`Halaman ${i} dari ${pageCount}`, pageWidth - 14, pageHeight - 8, { align: "right" });
  }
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
  const startY = drawLetterhead(doc, setting, reportTitle, payload.data.meta);

  const tableBase = {
    headStyles: { fillColor: NAVY, textColor: [255, 255, 255] as [number, number, number], fontSize: 8.5 },
    bodyStyles: { textColor: TEXT_DARK, fontSize: 8 },
    alternateRowStyles: { fillColor: ROW_ALT },
    margin: { left: 14, right: 14 },
  };

  switch (payload.type) {
    case "ikm-summary": {
      const d = payload.data;
      autoTable(doc, {
        ...tableBase,
        startY,
        head: [["Indikator Evaluasi", "Nilai"]],
        body: [
          ["Total Responden Valid", `${d.meta.totalRespondents} orang`],
          ["Jumlah Unsur Dinilai", `${d.summary.elementCount} unsur`],
          ["Nilai Rata-Rata (NRR)", formatDecimalId(d.summary.nrrAverage, 4)],
          ["NRR Tertimbang", formatDecimalId(d.summary.nrrWeightedTotal, 4)],
          ["Nilai IKM (Konversi Skala 25 - 100)", formatDecimalId(d.summary.ikmScore, 2)],
          [
            "Predikat Mutu & Kinerja",
            d.summary.mutu
              ? `${d.summary.mutu.grade} (${d.summary.mutu.label})`
              : "Belum ada data",
          ],
        ],
      });

      const nextY = ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? startY) + 8;
      autoTable(doc, {
        ...tableBase,
        startY: nextY,
        head: [["Kode", "Unsur Pelayanan", "Responden", "NRR", "Bobot", "NRR Tertimbang", "Nilai Konversi", "Mutu"]],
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
      });
      break;
    }

    case "element-analysis": {
      const d = payload.data;
      autoTable(doc, {
        ...tableBase,
        startY,
        head: [
          [
            "Peringkat",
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
                String(el.rank),
                el.elementCode,
                el.elementName,
                `${el.distribution.score1} (${el.distribution.pct1}%)`,
                `${el.distribution.score2} (${el.distribution.pct2}%)`,
                `${el.distribution.score3} (${el.distribution.pct3}%)`,
                `${el.distribution.score4} (${el.distribution.pct4}%)`,
                formatDecimalId(el.nrr, 3),
                formatDecimalId(el.convertedScore, 2),
                el.mutu ? `${el.mutu.grade}` : "-",
              ])
            : [["-", "-", "Belum ada data unsur pada filter ini.", "-", "-", "-", "-", "-", "-", "-"]],
      });

      if (d.priorityImprovements.length > 0) {
        const nextY =
          ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? startY) + 8;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9.5);
        doc.setTextColor(...NAVY);
        doc.text("Prioritas Perbaikan (Unsur Nilai Terendah)", 14, nextY);
        autoTable(doc, {
          ...tableBase,
          startY: nextY + 3,
          head: [["Kode", "Unsur Pelayanan", "Nilai Konversi", "Predikat Mutu"]],
          body: d.priorityImprovements.map((el) => [
            el.elementCode,
            el.elementName,
            formatDecimalId(el.convertedScore, 2),
            el.mutu ? `${el.mutu.grade} (${el.mutu.label})` : "-",
          ]),
        });
      }
      break;
    }

    case "unit-comparison": {
      const d = payload.data;
      autoTable(doc, {
        ...tableBase,
        startY,
        head: [
          [
            "Peringkat",
            "Unit Layanan",
            "Responden",
            "NRR",
            "Nilai IKM",
            "Mutu",
            "Selisih dr Rata-Rata",
            "Unsur Terendah",
          ],
        ],
        body: d.units.map((u) => [
          String(u.rank),
          `${u.unitName} (${u.unitCode})`,
          String(u.respondentCount),
          u.respondentCount > 0 ? formatDecimalId(u.nrrAverage, 3) : "-",
          u.respondentCount > 0 ? formatDecimalId(u.ikmScore, 2) : "-",
          u.mutu ? `${u.mutu.grade} (${u.mutu.label})` : "Belum ada data",
          u.gapFromSatkerAvg !== null
            ? `${u.gapFromSatkerAvg >= 0 ? "+" : ""}${formatDecimalId(u.gapFromSatkerAvg, 2)}`
            : "-",
          u.weakestElementCode
            ? `${u.weakestElementCode} (${formatDecimalId(u.weakestElementScore ?? 0, 2)})`
            : "-",
        ]),
      });
      break;
    }

    case "periodic-trend": {
      const d = payload.data;
      autoTable(doc, {
        ...tableBase,
        startY,
        head: [["Periode", "Jumlah Responden", "NRR", "Nilai IKM", "Mutu", "Perubahan (Delta)"]],
        body:
          d.series.length > 0
            ? d.series.map((s) => [
                s.label,
                String(s.respondentCount),
                formatDecimalId(s.nrrAverage, 3),
                formatDecimalId(s.ikmScore, 2),
                s.mutu ? `${s.mutu.grade} (${s.mutu.label})` : "-",
                s.deltaFromPrevious !== null
                  ? `${s.deltaFromPrevious >= 0 ? "+" : ""}${formatDecimalId(s.deltaFromPrevious, 2)}`
                  : "Periode dasar",
              ])
            : [["Belum ada data tren pada filter ini.", "-", "-", "-", "-", "-"]],
      });
      break;
    }

    case "demographics": {
      const d = payload.data;
      autoTable(doc, {
        ...tableBase,
        startY,
        head: [["Capaian Target Sampel", "Target", "Tercapai", "Persentase"]],
        body: [
          [
            "Progres Pengumpulan Responden",
            `${d.targetProgress.target} responden`,
            `${d.targetProgress.actual} responden`,
            `${formatDecimalId(d.targetProgress.percentage, 1)}%`,
          ],
        ],
      });

      const sections = [
        { title: "Jenis Kelamin", rows: d.byGender },
        { title: "Kelompok Usia", rows: d.byAgeGroup },
        { title: "Pendidikan Terakhir", rows: d.byEducation },
        { title: "Pekerjaan", rows: d.byOccupation },
        { title: "Kanal Pengisian", rows: d.byChannel },
        { title: "Sebaran per Unit Layanan", rows: d.byServiceUnit },
      ];

      for (const sec of sections) {
        const y =
          ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? startY) + 6;
        autoTable(doc, {
          ...tableBase,
          startY: y,
          head: [[sec.title, "Jumlah", "Persentase"]],
          body: sec.rows.map((r) => [r.label, String(r.count), `${formatDecimalId(r.percentage, 1)}%`]),
        });
      }
      break;
    }

    case "feedback-followup": {
      const d = payload.data;
      autoTable(doc, {
        ...tableBase,
        startY,
        head: [["Total Masukan", "Baru", "Diproses", "Selesai", "Rasio Penyelesaian"]],
        body: [
          [
            String(d.counts.total),
            String(d.counts.baru),
            String(d.counts.diproses),
            String(d.counts.selesai),
            `${formatDecimalId(d.counts.completionRate, 1)}%`,
          ],
        ],
      });

      const nextY =
        ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? startY) + 7;
      autoTable(doc, {
        ...tableBase,
        startY: nextY,
        head: [["Tanggal", "Unit", "Kategori", "Masukan Masyarakat", "Status", "Tindak Lanjut"]],
        body:
          d.items.length > 0
            ? d.items.map((item) => [
                formatDateId(item.submittedAt),
                item.serviceUnitName,
                item.categoryLabel,
                item.feedbackText,
                item.statusLabel,
                item.actionNotes ?? "Belum ada catatan tindak lanjut",
              ])
            : [["-", "-", "-", "Belum ada masukan atau pengaduan pada filter ini.", "-", "-"]],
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
      autoTable(doc, {
        ...tableBase,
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
            : [[`Belum ada data responden.`, ...head.slice(1).map(() => "-")]],
      });
      break;
    }
  }

  drawSignatureBlock(doc, setting);
  drawFooters(doc, setting);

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

function addSectionHeading(doc: jsPDF, title: string, fallbackY: number): number {
  const pageHeight = doc.internal.pageSize.getHeight();
  const lastTable = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable;
  let y = (lastTable?.finalY ?? fallbackY) + 10;
  if (y > pageHeight - 40) {
    doc.addPage();
    y = 20;
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(...NAVY);
  doc.text(title, 14, y);
  return y + 4;
}

/**
 * Menghasilkan 1 dokumen PDF utuh Laporan Lengkap Anev (Gabungan Report 1 sampai Report 6)
 * dengan kop surat resmi, penomoran halaman berkelanjutan, dan blok tanda tangan pimpinan.
 */
export function generateCompleteBundlePdfBuffer(
  bundle: CompleteBundleData,
  setting: SatkerSetting
): Buffer {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const startY = drawLetterhead(
    doc,
    setting,
    "LAPORAN LENGKAP ANALISIS DAN EVALUASI (ANEV) E-SURVEY POLRI",
    bundle.r1.meta
  );

  const tableBase = {
    headStyles: { fillColor: NAVY, textColor: [255, 255, 255] as [number, number, number], fontSize: 8 },
    bodyStyles: { textColor: TEXT_DARK, fontSize: 7.5 },
    alternateRowStyles: { fillColor: ROW_ALT },
    margin: { left: 14, right: 14 },
  };

  // BAB I: Report 1 Rekapitulasi IKM
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(...NAVY);
  doc.text("BAB I. REKAPITULASI INDEKS KEPUASAN MASYARAKAT (REPORT 1)", 14, startY);
  autoTable(doc, {
    ...tableBase,
    startY: startY + 3,
    head: [["Indikator Evaluasi", "Nilai"]],
    body: [
      ["Total Responden Valid", `${bundle.r1.meta.totalRespondents} orang`],
      ["Jumlah Unsur Pelayanan", `${bundle.r1.summary.elementCount} unsur`],
      ["Nilai Rata-Rata (NRR)", formatDecimalId(bundle.r1.summary.nrrAverage, 4)],
      ["NRR Tertimbang", formatDecimalId(bundle.r1.summary.nrrWeightedTotal, 4)],
      ["Nilai IKM Konversi (25 - 100)", formatDecimalId(bundle.r1.summary.ikmScore, 2)],
      [
        "Predikat Mutu & Kinerja",
        bundle.r1.summary.mutu
          ? `${bundle.r1.summary.mutu.grade} (${bundle.r1.summary.mutu.label})`
          : "Belum ada data",
      ],
    ],
  });

  // BAB II: Report 2 Analisis Unsur
  const y2 = addSectionHeading(doc, "BAB II. ANALISIS PER UNSUR PELAYANAN (REPORT 2)", startY);
  autoTable(doc, {
    ...tableBase,
    startY: y2,
    head: [["Rank", "Kode", "Unsur Pelayanan", "Skor 1", "Skor 2", "Skor 3", "Skor 4", "Konversi", "Mutu"]],
    body:
      bundle.r2.rankedElements.length > 0
        ? bundle.r2.rankedElements.map((el) => [
            String(el.rank),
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
  });

  // BAB III: Report 3 Perbandingan Unit Layanan
  const y3 = addSectionHeading(doc, "BAB III. PERBANDINGAN & PERINGKAT UNIT LAYANAN (REPORT 3)", y2);
  autoTable(doc, {
    ...tableBase,
    startY: y3,
    head: [["Rank", "Unit Layanan", "Responden", "NRR", "IKM", "Mutu", "Selisih", "Unsur Terendah"]],
    body: bundle.r3.units.map((u) => [
      String(u.rank),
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
  });

  // BAB IV: Report 4 Tren Kinerja Periodik
  const y4 = addSectionHeading(doc, "BAB IV. TREN KINERJA PERIODIK (REPORT 4)", y3);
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
              ? `${s.deltaFromPrevious >= 0 ? "+" : ""}${formatDecimalId(s.deltaFromPrevious, 2)}`
              : "Periode dasar",
          ])
        : [["Belum ada data tren.", "-", "-", "-", "-", "-"]],
  });

  // BAB V: Report 5 Demografi & Capaian Target
  const y5 = addSectionHeading(doc, "BAB V. DEMOGRAFI & CAPAIAN TARGET RESPONDEN (REPORT 5)", y4);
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
  });

  // BAB VI: Report 6 Kritik, Saran & Tindak Lanjut
  const y6 = addSectionHeading(doc, "BAB VI. KRITIK, SARAN & TINDAK LANJUT (REPORT 6)", y5);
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
  });

  const y6Detail =
    ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? y6) + 5;
  autoTable(doc, {
    ...tableBase,
    startY: y6Detail,
    head: [["Tanggal", "Unit", "Kategori", "Masukan Masyarakat", "Status", "Realisasi Tindak Lanjut"]],
    body:
      bundle.r6.items.length > 0
        ? bundle.r6.items.slice(0, 60).map((item) => [
            formatDateId(item.submittedAt),
            item.serviceUnitName,
            item.categoryLabel,
            item.feedbackText,
            item.statusLabel,
            item.actionNotes ?? "Belum ada catatan tindak lanjut",
          ])
        : [["-", "-", "-", "Belum ada kritik atau saran pada filter ini.", "-", "-"]],
  });

  drawSignatureBlock(doc, setting);
  drawFooters(doc, setting);

  return Buffer.from(doc.output("arraybuffer"));
}

export function isValidReportType(value: string): value is ReportTypeId {
  return REPORT_CATALOG.some((r) => r.id === value);
}
