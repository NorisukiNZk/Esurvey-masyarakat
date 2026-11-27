import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/audit";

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

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      name: true,
      username: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ data: users });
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
