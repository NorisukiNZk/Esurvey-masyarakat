import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/pustaka/prisma";
import { requireApiAuth } from "@/pustaka/autentikasi/sesi";
import { recordAuditLog } from "@/pustaka/log-audit";

const patchPeriodSchema = z.object({
  name: z.string().trim().min(3).max(100).optional(),
  targetRespondents: z.number().int().min(1).max(100000).optional(),
  isActive: z.boolean().optional(),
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
    const parsed = patchPeriodSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data perubahan periode tidak valid." },
        { status: 400 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (parsed.data.isActive) {
        await tx.surveyPeriod.updateMany({ where: { id: { not: id } }, data: { isActive: false } });
      }
      return tx.surveyPeriod.update({
        where: { id },
        data: parsed.data,
      });
    });

    await recordAuditLog({
      userId: session.userId,
      action: "UPDATE_PERIOD",
      entityType: "SurveyPeriod",
      entityId: updated.id,
      summary: `Memperbarui periode ${updated.name} (aktif: ${updated.isActive ? "Ya" : "Tidak"}).`,
    });

    return NextResponse.json({ data: updated });
  } catch (err) {
    console.error("Error PATCH /api/admin/periods/[id]:", err);
    return NextResponse.json({ error: "Gagal memperbarui periode." }, { status: 500 });
  }
}
