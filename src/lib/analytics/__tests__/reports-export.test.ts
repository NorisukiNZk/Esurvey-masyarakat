import { describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import {
  getReport1IkmSummary,
  getReport2ElementAnalysis,
  getReport3UnitComparison,
  getReport4PeriodicTrend,
  getReport5Demographics,
  getReport6FeedbackFollowUp,
  getReport7RawData,
} from "@/lib/analytics/reports";
import {
  generateCompleteBundlePdfBuffer,
  generateReportPdfBuffer,
} from "@/lib/export/pdf-generator";
import {
  generateRawDataCsv,
  generateReportExcelBuffer,
} from "@/lib/export/excel-generator";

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

  it("menghasilkan buffer PDF resmi, Excel .xlsx, dan CSV Raw Data yang valid", async () => {
    const setting = await prisma.satkerSetting.findUniqueOrThrow({
      where: { id: "default" },
    });
    const [r1, r6, r7] = await Promise.all([
      getReport1IkmSummary({}),
      getReport6FeedbackFollowUp({}),
      getReport7RawData({}),
    ]);

    const pdf1 = generateReportPdfBuffer({ type: "ikm-summary", data: r1 }, setting);
    expect(pdf1.subarray(0, 4).toString("utf8")).toBe("%PDF");
    expect(pdf1.length).toBeGreaterThan(1500);

    const pdf6 = generateReportPdfBuffer({ type: "feedback-followup", data: r6 }, setting);
    expect(pdf6.subarray(0, 4).toString("utf8")).toBe("%PDF");

    const xlsx1 = await generateReportExcelBuffer({ type: "ikm-summary", data: r1 }, setting);
    expect(xlsx1.subarray(0, 2).toString("utf8")).toBe("PK");
    expect(xlsx1.length).toBeGreaterThan(3000);

    const xlsx7 = await generateReportExcelBuffer({ type: "raw-data", data: r7 }, setting);
    expect(xlsx7.subarray(0, 2).toString("utf8")).toBe("PK");

    const csv = generateRawDataCsv(r7);
    expect(csv.startsWith("\uFEFFKode Referensi,")).toBe(true);
    expect(csv.split("\r\n").length).toBe(r7.rows.length + 1);

    const [r2, r3, r4, r5] = await Promise.all([
      getReport2ElementAnalysis({}),
      getReport3UnitComparison({}),
      getReport4PeriodicTrend({ groupBy: "quarter" }),
      getReport5Demographics({}),
    ]);
    const bundlePdf = generateCompleteBundlePdfBuffer(
      { r1, r2, r3, r4, r5, r6 },
      setting
    );
    expect(bundlePdf.subarray(0, 4).toString("utf8")).toBe("%PDF");
    expect(bundlePdf.length).toBeGreaterThan(4000);
  });
});
