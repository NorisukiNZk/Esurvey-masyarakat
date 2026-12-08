import { describe, expect, it } from "vitest";
import { prisma } from "@/pustaka/prisma";
import {
  getReport1IkmSummary,
  getReport2ElementAnalysis,
  getReport3UnitComparison,
  getReport4PeriodicTrend,
  getReport5Demographics,
  getReport6FeedbackFollowUp,
  getReport7RawData,
} from "@/pustaka/analitik/laporan";
import {
  generateCompleteBundlePdfBuffer,
  generateReportPdfBuffer,
  generateUnitScorecardPdfBuffer,
} from "@/pustaka/ekspor/pembuat-pdf";
import {
  generateRawDataCsv,
  generateReportExcelBuffer,
} from "@/pustaka/ekspor/pembuat-excel";

describe("Integrasi 6 Report Wajib + Bonus Raw Data & Export", () => {
  it("menghasilkan jumlah responden valid yang konsisten di seluruh report", async () => {
    const [r1, r2, r3, r4, r5, r6, r7] = await Promise.all([
      getReport1IkmSummary({}),
      getReport2ElementAnalysis({}),
      getReport3UnitComparison({}),
      getReport4PeriodicTrend({ groupBy: "quarter" }),
      getReport5Demographics({}),
      getReport6FeedbackFollowUp({}),
      getReport7RawData({}),
    ]);

    expect(r1.meta.totalRespondents).toBeGreaterThan(0);
    expect(r2.meta.totalRespondents).toBe(r1.meta.totalRespondents);
    expect(r3.meta.totalRespondents).toBe(r1.meta.totalRespondents);
    expect(r4.meta.totalRespondents).toBe(r1.meta.totalRespondents);
    expect(r5.meta.totalRespondents).toBe(r1.meta.totalRespondents);
    expect(r6.meta.totalRespondents).toBe(r1.meta.totalRespondents);
    expect(r7.rows.length).toBe(r1.meta.totalRespondents);

    // Report 1 & 2 wajib punya 9 unsur untuk SKM bawaan
    expect(r1.elements).toHaveLength(9);
    expect(r2.priorityImprovements).toHaveLength(3);

    // Report 3: total responden per unit harus sama dengan total responden gabungan
    const unitSum = r3.units.reduce((acc, u) => acc + u.respondentCount, 0);
    expect(unitSum).toBe(r1.meta.totalRespondents);

    // Report 4: tren 4 triwulan 2026
    expect(r4.series.length).toBeGreaterThanOrEqual(1);

    // Report 5: jumlah demografi gender harus sama dengan total responden
    const genderSum = r5.byGender.reduce((acc, g) => acc + g.count, 0);
    expect(genderSum).toBe(r1.meta.totalRespondents);

    // Report 6: total tindak lanjut = baru + diproses + selesai
    expect(r6.counts.total).toBe(
      r6.counts.baru + r6.counts.diproses + r6.counts.selesai
    );
  });

  it("menghasilkan buffer PDF resmi, Excel .xlsx, dan CSV Raw Data yang valid di seluruh 7 report", async () => {
    const setting = await prisma.satkerSetting.findUniqueOrThrow({
      where: { id: "default" },
    });
    const [r1, r2, r3, r4, r5, r6, r7] = await Promise.all([
      getReport1IkmSummary({}),
      getReport2ElementAnalysis({}),
      getReport3UnitComparison({}),
      getReport4PeriodicTrend({ groupBy: "quarter" }),
      getReport5Demographics({}),
      getReport6FeedbackFollowUp({}),
      getReport7RawData({}),
    ]);

    const allPayloads = [
      { type: "ikm-summary" as const, data: r1 },
      { type: "element-analysis" as const, data: r2 },
      { type: "unit-comparison" as const, data: r3 },
      { type: "periodic-trend" as const, data: r4 },
      { type: "demographics" as const, data: r5 },
      { type: "feedback-followup" as const, data: r6 },
      { type: "raw-data" as const, data: r7 },
    ];

    for (const payload of allPayloads) {
      const pdf = generateReportPdfBuffer(payload, setting);
      expect(pdf.subarray(0, 4).toString("utf8")).toBe("%PDF");
      expect(pdf.length).toBeGreaterThan(1500);

      const xlsx = await generateReportExcelBuffer(payload, setting);
      expect(xlsx.subarray(0, 2).toString("utf8")).toBe("PK");
      expect(xlsx.length).toBeGreaterThan(3000);
    }

    const csv = generateRawDataCsv(r7);
    expect(csv.startsWith("\uFEFFKode Referensi,")).toBe(true);
    expect(csv.split("\r\n").length).toBe(r7.rows.length + 1);

    const bundlePdf = generateCompleteBundlePdfBuffer(
      { r1, r2, r3, r4, r5, r6 },
      setting
    );
    expect(bundlePdf.subarray(0, 4).toString("utf8")).toBe("%PDF");
    expect(bundlePdf.length).toBeGreaterThan(4000);

    const firstUnit = r3.units[0];
    if (firstUnit) {
      const [unitR1, unitR6] = await Promise.all([
        getReport1IkmSummary({ serviceUnitId: firstUnit.unitId }),
        getReport6FeedbackFollowUp({ serviceUnitId: firstUnit.unitId }),
      ]);
      const scorecardPdf = generateUnitScorecardPdfBuffer(
        {
          unit: {
            id: firstUnit.unitId,
            code: firstUnit.unitCode,
            name: firstUnit.unitName,
            location: firstUnit.location,
          },
          unitRank: firstUnit.rank,
          totalUnits: r3.units.length,
          satkerIkmAverage: r3.satkerIkmAverage,
          gapFromSatkerAvg: firstUnit.gapFromSatkerAvg,
          r1: unitR1,
          r6: unitR6,
        },
        setting
      );
      expect(scorecardPdf.subarray(0, 4).toString("utf8")).toBe("%PDF");
      expect(scorecardPdf.length).toBeGreaterThan(1500);
    }
  });
});
