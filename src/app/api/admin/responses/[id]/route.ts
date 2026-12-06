import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/pustaka/prisma";
import { requireApiAuth } from "@/pustaka/autentikasi/sesi";
import { recordAuditLog } from "@/pustaka/log-audit";

const moderateSchema = z.object({
  validationStatus: z.enum(["VALID", "FLAGGED_SPAM"]),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { session, error } = await requireApiAuth(["SUPER_ADMIN", "OPERATOR"]);
  if (error) return error;

  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = moderateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Status moderasi tidak valid." }, { status: 400 });
    }

    const updated = await prisma.surveyResponse.update({
      where: { id },
      data: { validationStatus: parsed.data.validationStatus },
    });

    await recordAuditLog({
      userId: session.userId,
      action: "MODERATE_RESPONSE",
      entityType: "SurveyResponse",
      entityId: updated.id,
      summary: `Mengubah status respon ${updated.referenceCode} menjadi ${updated.validationStatus}.`,
    });

    return NextResponse.json({ data: updated });
  } catch (err) {
    console.error("Error PATCH /api/admin/responses/[id]:", err);
    return NextResponse.json({ error: "Gagal mengubah status respon." }, { status: 500 });
  }
}
