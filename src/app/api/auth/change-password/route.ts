import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/pustaka/prisma";
import { requireApiAuth } from "@/pustaka/autentikasi/sesi";
import { recordAuditLog } from "@/pustaka/log-audit";

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Password saat ini wajib diisi."),
  newPassword: z.string().min(8, "Password baru minimal 8 karakter.").max(100),
  confirmPassword: z.string().min(1, "Konfirmasi password baru wajib diisi."),
});

export async function POST(request: NextRequest) {
  const { session, error } = await requireApiAuth();
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = changePasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Input password tidak valid." },
        { status: 400 }
      );
    }

    if (parsed.data.newPassword !== parsed.data.confirmPassword) {
      return NextResponse.json(
        { error: "Konfirmasi password baru tidak sama dengan password baru." },
        { status: 400 }
      );
    }

    if (parsed.data.currentPassword === parsed.data.newPassword) {
      return NextResponse.json(
        { error: "Password baru tidak boleh sama dengan password saat ini." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({ where: { id: session.userId } });
    if (!user) {
      return NextResponse.json({ error: "Akun pengguna tidak ditemukan." }, { status: 404 });
    }

    const matches = await bcrypt.compare(parsed.data.currentPassword, user.passwordHash);
    if (!matches) {
      return NextResponse.json(
        { error: "Password saat ini tidak sesuai." },
        { status: 400 }
      );
    }

    const nextHash = await bcrypt.hash(parsed.data.newPassword, 10);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: nextHash },
    });

    await recordAuditLog({
      userId: user.id,
      action: "CHANGE_OWN_PASSWORD",
      entityType: "User",
      entityId: user.id,
      summary: `${user.username} memperbarui password akunnya sendiri.`,
    });

    return NextResponse.json({ data: { changed: true } });
  } catch (err) {
    console.error("Error POST /api/auth/change-password:", err);
    return NextResponse.json(
      { error: "Gagal mengubah password akun." },
      { status: 500 }
    );
  }
}
