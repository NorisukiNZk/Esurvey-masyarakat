import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/pustaka/prisma";
import { requireApiAuth } from "@/pustaka/autentikasi/sesi";
import { recordAuditLog } from "@/pustaka/log-audit";

const patchUserSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  role: z.enum(["SUPER_ADMIN", "OPERATOR", "PIMPINAN"]).optional(),
  isActive: z.boolean().optional(),
  newPassword: z.string().min(8).optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { session, error } = await requireApiAuth(["SUPER_ADMIN"]);
  if (error) return error;

  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = patchUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data perubahan pengguna tidak valid." },
        { status: 400 }
      );
    }

    if (id === session.userId && parsed.data.isActive === false) {
      return NextResponse.json(
        { error: "Anda tidak dapat menonaktifkan akun yang sedang dipakai login." },
        { status: 400 }
      );
    }

    const updateData: {
      name?: string;
      role?: string;
      isActive?: boolean;
      passwordHash?: string;
    } = {};

    if (parsed.data.name) updateData.name = parsed.data.name;
    if (parsed.data.role) updateData.role = parsed.data.role;
    if (typeof parsed.data.isActive === "boolean") updateData.isActive = parsed.data.isActive;
    if (parsed.data.newPassword) {
      updateData.passwordHash = await bcrypt.hash(parsed.data.newPassword, 10);
    }

    const updated = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        name: true,
        username: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    await recordAuditLog({
      userId: session.userId,
      action: "UPDATE_USER",
      entityType: "User",
      entityId: updated.id,
      summary: `Memperbarui akun ${updated.username} (peran: ${updated.role}, aktif: ${updated.isActive ? "Ya" : "Tidak"}).`,
    });

    if (parsed.data.newPassword) {
      await recordAuditLog({
        userId: session.userId,
        action: "PASSWORD_RESET_COMPLETED",
        entityType: "User",
        entityId: updated.id,
        summary: `Super Admin menyelesaikan reset kata sandi untuk akun ${updated.username}.`,
      });
    }

    return NextResponse.json({ data: updated });
  } catch (err) {
    console.error("Error PATCH /api/admin/users/[id]:", err);
    return NextResponse.json({ error: "Gagal memperbarui akun pengguna." }, { status: 500 });
  }
}
