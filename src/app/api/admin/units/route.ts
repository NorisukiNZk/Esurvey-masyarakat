import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/pustaka/prisma";
import { requireApiAuth } from "@/pustaka/autentikasi/sesi";
import { recordAuditLog } from "@/pustaka/log-audit";

const createUnitSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, "Kode unit minimal 2 karakter.")
    .max(20)
    .regex(/^[A-Za-z0-9_-]+$/, "Kode hanya boleh berisi huruf, angka, garis bawah, atau tanda hubung."),
  name: z.string().trim().min(2, "Nama unit minimal 2 karakter.").max(120),
  slug: z
    .string()
    .trim()
    .min(2, "Slug tautan minimal 2 karakter.")
    .max(60)
    .regex(/^[a-z0-9-]+$/, "Slug hanya boleh huruf kecil, angka, dan tanda hubung."),
  description: z.string().trim().max(300).optional().default(""),
  location: z.string().trim().max(160).optional().default(""),
  sortOrder: z.number().int().min(0).max(999).optional().default(0),
});

export async function GET() {
  const { error } = await requireApiAuth();
  if (error) return error;

  const units = await prisma.serviceUnit.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: {
      _count: {
        select: { responses: true, followUps: true },
      },
    },
  });

  return NextResponse.json({ data: units });
}

export async function POST(request: NextRequest) {
  const { session, error } = await requireApiAuth(["SUPER_ADMIN", "OPERATOR"]);
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = createUnitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data unit layanan tidak valid." },
        { status: 400 }
      );
    }

    const code = parsed.data.code.toUpperCase();
    const existing = await prisma.serviceUnit.findFirst({
      where: { OR: [{ code }, { slug: parsed.data.slug }] },
    });
    if (existing) {
      return NextResponse.json(
        { error: "Kode unit atau slug tautan sudah digunakan oleh unit lain." },
        { status: 409 }
      );
    }

    const created = await prisma.serviceUnit.create({
      data: {
        ...parsed.data,
        code,
      },
    });

    await recordAuditLog({
      userId: session.userId,
      action: "CREATE_UNIT",
      entityType: "ServiceUnit",
      entityId: created.id,
      summary: `Menambahkan unit layanan ${created.name} (${created.code}).`,
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err) {
    console.error("Error POST /api/admin/units:", err);
    return NextResponse.json({ error: "Gagal menambahkan unit layanan." }, { status: 500 });
  }
}
