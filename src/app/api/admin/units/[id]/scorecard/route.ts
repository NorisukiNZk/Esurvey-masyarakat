import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/pustaka/prisma";
import { requireApiAuth } from "@/pustaka/autentikasi/sesi";
import { recordAuditLog } from "@/pustaka/log-audit";
import {
  getReport1IkmSummary,
  getReport3UnitComparison,
  getReport6FeedbackFollowUp,
} from "@/pustaka/analitik/laporan";
import { generateUnitScorecardPdfBuffer } from "@/pustaka/ekspor/pembuat-pdf";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { session, error } = await requireApiAuth();
  if (error) return error;

  const { id } = await context.params;
  try {
    const unit = await prisma.serviceUnit.findUnique({ where: { id } });
    if (!unit) {
      return NextResponse.json({ error: "Unit layanan tidak ditemukan." }, { status: 404 });
    }

    const { searchParams } = new URL(request.url);
    const surveyId = searchParams.get("surveyId") || undefined;
    const periodId = searchParams.get("periodId") || undefined;

    const [setting, r1, r3, r6] = await Promise.all([
      prisma.satkerSetting.findUnique({ where: { id: "default" } }),
      getReport1IkmSummary({ surveyId, periodId, serviceUnitId: unit.id }),
      getReport3UnitComparison({ surveyId, periodId }),
      getReport6FeedbackFollowUp({ surveyId, periodId, serviceUnitId: unit.id }),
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

    const unitEntry = r3.units.find((u) => u.unitId === unit.id);

    const pdfBuffer = generateUnitScorecardPdfBuffer(
      {
        unit: {
          id: unit.id,
          code: unit.code,
          name: unit.name,
          location: unit.location,
        },
        unitRank: unitEntry ? unitEntry.rank : null,
        totalUnits: r3.units.length,
        satkerIkmAverage: r3.satkerIkmAverage,
        gapFromSatkerAvg: unitEntry ? unitEntry.gapFromSatkerAvg : null,
        r1,
        r6,
      },
      safeSetting
    );

    await recordAuditLog({
      userId: session.userId,
      action: "EXPORT_UNIT_SCORECARD",
      entityType: "ServiceUnit",
      entityId: unit.id,
      summary: `Mengunduh PDF Rapor Kinerja khusus unit ${unit.name} (${unit.code}).`,
    });

    const dateStamp = new Date().toISOString().slice(0, 10);
    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="rapor-unit-${unit.slug}-${dateStamp}.pdf"`,
      },
    });
  } catch (err) {
    console.error("Error GET /api/admin/units/[id]/scorecard:", err);
    return NextResponse.json(
      { error: "Gagal menghasilkan PDF Rapor Kinerja Unit Layanan." },
      { status: 500 }
    );
  }
}
