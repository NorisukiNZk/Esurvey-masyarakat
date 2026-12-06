import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/pustaka/prisma";
import { requireApiAuth } from "@/pustaka/autentikasi/sesi";
import { recordAuditLog } from "@/pustaka/log-audit";
import { generateReportPdfBuffer, isValidReportType } from "@/pustaka/ekspor/pembuat-pdf";
import {
  generateRawDataCsv,
  generateReportExcelBuffer,
} from "@/pustaka/ekspor/pembuat-excel";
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
  const { session, error } = await requireApiAuth();
  if (error) return error;

  const { reportType } = await context.params;
  if (!isValidReportType(reportType)) {
    return NextResponse.json({ error: "Jenis laporan tidak dikenal." }, { status: 400 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const format = (searchParams.get("format") || "pdf").toLowerCase();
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

    const setting =
      (await prisma.satkerSetting.findUnique({ where: { id: "default" } })) ?? {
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

    const dateStamp = new Date().toISOString().slice(0, 10);
    const baseFilename = `esurvey-polri-${reportType}-${dateStamp}`;

    const loadPayload = async () => {
      switch (reportType) {
        case "ikm-summary":
          return { type: "ikm-summary" as const, data: await getReport1IkmSummary(filter) };
        case "element-analysis":
          return { type: "element-analysis" as const, data: await getReport2ElementAnalysis(filter) };
        case "unit-comparison":
          return { type: "unit-comparison" as const, data: await getReport3UnitComparison(filter) };
        case "periodic-trend":
          return { type: "periodic-trend" as const, data: await getReport4PeriodicTrend(filter) };
        case "demographics":
          return { type: "demographics" as const, data: await getReport5Demographics(filter) };
        case "feedback-followup":
          return { type: "feedback-followup" as const, data: await getReport6FeedbackFollowUp(filter) };
        case "raw-data":
          return { type: "raw-data" as const, data: await getReport7RawData(filter) };
      }
    };

    const payload = await loadPayload();

    await recordAuditLog({
      userId: session.userId,
      action: "EXPORT_REPORT",
      entityType: "Report",
      entityId: reportType,
      summary: `Mengekspor laporan ${reportType} dalam format ${format.toUpperCase()}.`,
    });

    if (format === "csv") {
      if (payload.type !== "raw-data") {
        return NextResponse.json(
          { error: "Format CSV tersedia khusus untuk Data Mentah (Raw Data)." },
          { status: 400 }
        );
      }
      const csv = generateRawDataCsv(payload.data);
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${baseFilename}.csv"`,
        },
      });
    }

    if (format === "xlsx" || format === "excel") {
      const xlsxBuffer = await generateReportExcelBuffer(payload, setting);
      return new NextResponse(new Uint8Array(xlsxBuffer), {
        status: 200,
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": `attachment; filename="${baseFilename}.xlsx"`,
        },
      });
    }

    const pdfBuffer = generateReportPdfBuffer(payload, setting);
    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${baseFilename}.pdf"`,
      },
    });
  } catch (err) {
    console.error(`Error export ${reportType}:`, err);
    return NextResponse.json(
      { error: "Gagal menghasilkan berkas ekspor laporan." },
      { status: 500 }
    );
  }
}
