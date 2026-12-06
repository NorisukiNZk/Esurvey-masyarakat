import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/pustaka/prisma";
import { requireApiAuth } from "@/pustaka/autentikasi/sesi";
import { recordAuditLog } from "@/pustaka/log-audit";

const updateUnitSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  description: z.string().trim().max(300).optional(),
  location: z.string().trim().max(160).optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().min(0).max(999).optional(),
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
    const parsed = updateUnitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data perubahan tidak valid." },
        { status: 400 }
      );
    }

    const updated = await prisma.serviceUnit.update({
      where: { id },
      data: parsed.data,
    });

    await recordAuditLog({
      userId: session.userId,
      action: "UPDATE_UNIT",
      entityType: "ServiceUnit",
      entityId: updated.id,
      summary: `Memperbarui unit layanan ${updated.name} (aktif: ${updated.isActive ? "Ya" : "Tidak"}).`,
    });

    return NextResponse.json({ data: updated });
  } catch (err) {
    console.error("Error PATCH /api/admin/units/[id]:", err);
    return NextResponse.json({ error: "Gagal memperbarui unit layanan." }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { session, error } = await requireApiAuth(["SUPER_ADMIN"]);
  if (error) return error;

  const { id } = await context.params;
  try {
    const respCount = await prisma.surveyResponse.count({ where: { serviceUnitId: id } });
    if (respCount > 0) {
      const archived = await prisma.serviceUnit.update({
        where: { id },
        data: { isActive: false },
      });
      await recordAuditLog({
        userId: session.userId,
        action: "DEACTIVATE_UNIT",
        entityType: "ServiceUnit",
        entityId: id,
        summary: `Menonaktifkan unit ${archived.name} karena sudah memiliki ${respCount} respon historis.`,
      });
      return NextResponse.json({
        data: archived,
        message: "Unit sudah memiliki data respon sehingga dinonaktifkan agar riwayat tetap terjaga.",
      });
    }

    const deleted = await prisma.serviceUnit.delete({ where: { id } });
    await recordAuditLog({
      userId: session.userId,
      action: "DELETE_UNIT",
      entityType: "ServiceUnit",
      entityId: id,
      summary: `Menghapus unit layanan ${deleted.name}.`,
    });
    return NextResponse.json({ data: { deleted: true } });
  } catch (err) {
    console.error("Error DELETE /api/admin/units/[id]:", err);
    return NextResponse.json({ error: "Gagal menghapus unit layanan." }, { status: 500 });
  }
}
