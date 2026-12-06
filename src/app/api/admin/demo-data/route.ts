import { NextResponse } from "next/server";
import { prisma } from "@/pustaka/prisma";
import { requireApiAuth } from "@/pustaka/autentikasi/sesi";
import { recordAuditLog } from "@/pustaka/log-audit";

export async function GET() {
  const { error } = await requireApiAuth(["SUPER_ADMIN"]);
  if (error) return error;

  const [demoResponses, realResponses] = await Promise.all([
    prisma.surveyResponse.count({ where: { isDemo: true } }),
    prisma.surveyResponse.count({ where: { isDemo: false } }),
  ]);

  return NextResponse.json({
    data: { demoResponses, realResponses },
  });
}

export async function DELETE() {
  const { session, error } = await requireApiAuth(["SUPER_ADMIN"]);
  if (error) return error;

  try {
    const deleted = await prisma.surveyResponse.deleteMany({
      where: { isDemo: true },
    });

    await recordAuditLog({
      userId: session.userId,
      action: "PURGE_DEMO_DATA",
      entityType: "SurveyResponse",
      entityId: null,
      summary: `Menghapus ${deleted.count} data respon simulasi (isDemo=true) untuk kesiapan operasional.`,
    });

    return NextResponse.json({
      data: { deletedCount: deleted.count },
    });
  } catch (err) {
    console.error("Error DELETE /api/admin/demo-data:", err);
    return NextResponse.json(
      { error: "Gagal menghapus data simulasi." },
      { status: 500 }
    );
  }
}
