import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/pustaka/prisma";
import { requireApiAuth } from "@/pustaka/autentikasi/sesi";
import { recordAuditLog } from "@/pustaka/log-audit";

const updateFollowUpSchema = z.object({
  status: z.enum(["BARU", "DIPROSES", "SELESAI"]),
  category: z.enum(["SARAN", "KELUHAN", "APRESIASI"]).optional(),
  actionNotes: z.string().trim().max(1500).optional().nullable(),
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
    const parsed = updateFollowUpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data tindak lanjut tidak valid." },
        { status: 400 }
      );
    }

    const updated = await prisma.followUp.update({
      where: { id },
      data: {
        status: parsed.data.status,
        category: parsed.data.category,
        actionNotes: parsed.data.actionNotes ?? null,
        handledById: session.userId,
      },
      include: {
        response: { select: { referenceCode: true } },
      },
    });

    await recordAuditLog({
      userId: session.userId,
      action: "UPDATE_FOLLOWUP",
      entityType: "FollowUp",
      entityId: updated.id,
      summary: `Memperbarui tindak lanjut ${updated.response.referenceCode} ke status ${updated.status}.`,
    });

    return NextResponse.json({ data: updated });
  } catch (err) {
    console.error("Error PATCH /api/admin/follow-ups/[id]:", err);
    return NextResponse.json({ error: "Gagal menyimpan tindak lanjut." }, { status: 500 });
  }
}
