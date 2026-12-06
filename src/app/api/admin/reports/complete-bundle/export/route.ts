import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/pustaka/prisma";
import { requireApiAuth } from "@/pustaka/autentikasi/sesi";
import { recordAuditLog } from "@/pustaka/log-audit";
import {
  ReportFilter,
  getReport1IkmSummary,
  getReport2ElementAnalysis,
  getReport3UnitComparison,
  getReport4PeriodicTrend,
  getReport5Demographics,
  getReport6FeedbackFollowUp,
} from "@/pustaka/analitik/laporan";
import { generateCompleteBundlePdfBuffer } from "@/pustaka/ekspor/pembuat-pdf";

export async function GET(request: NextRequest) {
  const { session, error } = await requireApiAuth();
  if (error) return error;

  try {
    const { searchParams } = new URL(request.url);
    const groupByParam = searchParams.get("groupBy");
    const filter: ReportFilter = {
      surveyId: searchParams.get("surveyId") || undefined,
      periodId: searchParams.get("periodId") || undefined,
      serviceUnitId: searchParams.get("serviceUnitId") || undefined,
      dateFrom: searchParams.get("dateFrom") || undefined,
      dateTo: searchParams.get("dateTo") || undefined,
      groupBy:
        groupByParam === "month" || groupByParam === "quarter" || groupByParam === "semester"
          ? groupByParam
          : "quarter",
    };

    const [setting, r1, r2, r3, r4, r5, r6] = await Promise.all([
      prisma.satkerSetting.findUnique({ where: { id: "default" } }),
      getReport1IkmSummary(filter),
      getReport2ElementAnalysis(filter),
      getReport3UnitComparison(filter),
      getReport4PeriodicTrend(filter),
      getReport5Demographics(filter),
      getReport6FeedbackFollowUp(filter),
    ]);

    const safeSetting = setting ?? {
      id: "default",
      namaSatker: "Polres [Nama Wilayah]",
      alamat: "Jl. Bhayangkara No. 1",
      telepon: "-",
      email: "-",
      kopBaris1: "KEPOLISIAN NEGARA REPUBLIK INDONESIA",
      kopBaris2: "RESOR [NAMA WILAYAH]",
      logoPath: null,
      namaPimpinan: "[NAMA KAPOLRES]",
      pangkatNrpPimpinan: "AKBP NRP 00000000",
      jabatanPimpinan: "KEPALA KEPOLISIAN RESOR",
      updatedAt: new Date(),
    };

    const pdfBuffer = generateCompleteBundlePdfBuffer(
      { r1, r2, r3, r4, r5, r6 },
      safeSetting
    );

    await recordAuditLog({
      userId: session.userId,
      action: "EXPORT_COMPLETE_BUNDLE",
      entityType: "Report",
      entityId: "complete-bundle",
      summary: "Mengekspor PDF Gabungan Laporan Lengkap Anev (Report 1 sampai Report 6).",
    });

    const dateStamp = new Date().toISOString().slice(0, 10);
    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="esurvey-polri-laporan-lengkap-anev-${dateStamp}.pdf"`,
      },
    });
  } catch (err) {
    console.error("Error export complete-bundle:", err);
    return NextResponse.json(
      { error: "Gagal menghasilkan PDF Laporan Lengkap Anev." },
      { status: 500 }
    );
  }
}
