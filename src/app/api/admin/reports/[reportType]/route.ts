import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/pustaka/autentikasi/sesi";
import { isValidReportType } from "@/pustaka/ekspor/pembuat-pdf";
import {
  ReportFilter,
  getReport1IkmSummary,
  getReport2ElementAnalysis,
  getReport3UnitComparison,
  getReport4PeriodicTrend,
  getReport5Demographics,
  getReport6FeedbackFollowUp,
  getReport7RawData,
} from "@/pustaka/analitik/laporan";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ reportType: string }> }
) {
  const { error } = await requireApiAuth();
  if (error) return error;

  const { reportType } = await context.params;
  if (!isValidReportType(reportType)) {
    return NextResponse.json({ error: "Jenis laporan tidak dikenal." }, { status: 400 });
  }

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

    switch (reportType) {
      case "ikm-summary":
        return NextResponse.json({ data: await getReport1IkmSummary(filter) });
      case "element-analysis":
        return NextResponse.json({ data: await getReport2ElementAnalysis(filter) });
      case "unit-comparison":
        return NextResponse.json({ data: await getReport3UnitComparison(filter) });
      case "periodic-trend":
        return NextResponse.json({ data: await getReport4PeriodicTrend(filter) });
      case "demographics":
        return NextResponse.json({ data: await getReport5Demographics(filter) });
      case "feedback-followup":
        return NextResponse.json({ data: await getReport6FeedbackFollowUp(filter) });
      case "raw-data":
        return NextResponse.json({ data: await getReport7RawData(filter) });
    }
  } catch (err) {
    console.error(`Error GET /api/admin/reports/${reportType}:`, err);
    return NextResponse.json(
      { error: "Gagal menghasilkan data laporan." },
      { status: 500 }
    );
  }
}
