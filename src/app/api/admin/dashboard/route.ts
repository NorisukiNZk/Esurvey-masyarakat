import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/pustaka/autentikasi/sesi";
import { getExecutiveDashboard } from "@/pustaka/analitik/laporan";

export async function GET(request: NextRequest) {
  const { error } = await requireApiAuth();
  if (error) return error;

  try {
    const { searchParams } = new URL(request.url);
    const data = await getExecutiveDashboard({
      surveyId: searchParams.get("surveyId") || undefined,
      periodId: searchParams.get("periodId") || undefined,
      serviceUnitId: searchParams.get("serviceUnitId") || undefined,
      dateFrom: searchParams.get("dateFrom") || undefined,
      dateTo: searchParams.get("dateTo") || undefined,
    });
    return NextResponse.json({ data });
  } catch (err) {
    console.error("Error GET /api/admin/dashboard:", err);
    return NextResponse.json(
      { error: "Gagal memuat data dashboard evaluasi." },
      { status: 500 }
    );
  }
}
