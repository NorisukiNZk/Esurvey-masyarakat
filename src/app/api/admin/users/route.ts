import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/pustaka/prisma";
import { requireApiAuth } from "@/pustaka/autentikasi/sesi";
import { recordAuditLog } from "@/pustaka/log-audit";

const createUserSchema = z.object({
  name: z.string().trim().min(2, "Nama lengkap minimal 2 karakter.").max(100),
  username: z
    .string()
    .trim()
    .min(3, "Username minimal 3 karakter.")
    .max(40)
    .regex(/^[a-zA-Z0-9._-]+$/, "Username hanya boleh huruf, angka, titik, garis bawah, atau tanda hubung."),
  password: z.string().min(8, "Password minimal 8 karakter."),
  role: z.enum(["SUPER_ADMIN", "OPERATOR", "PIMPINAN"]),
});

export async function GET() {
  const { error } = await requireApiAuth(["SUPER_ADMIN"]);
  if (error) return error;

  const since = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
  const [users, resetLogs] = await Promise.all([
    prisma.user.findMany({
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        name: true,
        username: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    }),
    prisma.auditLog.findMany({
      where: {
        action: { in: ["PASSWORD_RESET_REQUEST", "PASSWORD_RESET_COMPLETED"] },
        createdAt: { gte: since },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  ]);

  const completedLatestByUser = new Map<string, number>();
  const latestRequestByUser = new Map<
    string,
    { id: string; userId: string; summary: string; createdAt: string }
  >();

  for (const log of resetLogs) {
    const targetUserId = log.entityId ?? log.userId;
    if (!targetUserId) continue;
    const ts = log.createdAt.getTime();
    if (log.action === "PASSWORD_RESET_COMPLETED") {
      if (!completedLatestByUser.has(targetUserId)) {
        completedLatestByUser.set(targetUserId, ts);
      }
    } else if (log.action === "PASSWORD_RESET_REQUEST") {
      if (!latestRequestByUser.has(targetUserId)) {
        latestRequestByUser.set(targetUserId, {
          id: log.id,
          userId: targetUserId,
          summary: log.summary,
          createdAt: log.createdAt.toISOString(),
        });
      }
    }
  }

  const resetRequests = Array.from(latestRequestByUser.values()).filter((req) => {
    const completedAt = completedLatestByUser.get(req.userId) ?? 0;
    return new Date(req.createdAt).getTime() > completedAt;
  });

  return NextResponse.json({ data: users, resetRequests });
}

export async function POST(request: NextRequest) {
  const { session, error } = await requireApiAuth(["SUPER_ADMIN"]);
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data pengguna tidak valid." },
        { status: 400 }
      );
    }

    const exists = await prisma.user.findUnique({ where: { username: parsed.data.username } });
    if (exists) {
      return NextResponse.json({ error: "Username sudah terdaftar." }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    const created = await prisma.user.create({
      data: {
        name: parsed.data.name,
        username: parsed.data.username,
        passwordHash,
        role: parsed.data.role,
      },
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
      action: "CREATE_USER",
      entityType: "User",
      entityId: created.id,
      summary: `Menambahkan akun ${created.username} dengan peran ${created.role}.`,
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err) {
    console.error("Error POST /api/admin/users:", err);
    return NextResponse.json({ error: "Gagal menambahkan akun pengguna." }, { status: 500 });
  }
}
