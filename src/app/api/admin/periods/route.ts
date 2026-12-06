import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/pustaka/prisma";
import { requireApiAuth } from "@/pustaka/autentikasi/sesi";
import { recordAuditLog } from "@/pustaka/log-audit";

const periodSchema = z.object({
  name: z.string().trim().min(3, "Nama periode minimal 3 karakter.").max(100),
  periodType: z.enum(["BULANAN", "TRIWULAN", "SEMESTER", "TAHUNAN"]),
  year: z.number().int().min(2020).max(2100),
  quarter: z.number().int().min(1).max(4).nullable().optional(),
  startDate: z.string().min(8),
  endDate: z.string().min(8),
  targetRespondents: z.number().int().min(1).max(100000),
  isActive: z.boolean().optional().default(false),
});

export async function GET() {
  const { error } = await requireApiAuth();
  if (error) return error;

  const periods = await prisma.surveyPeriod.findMany({
    orderBy: [{ year: "desc" }, { startDate: "desc" }],
    include: {
      _count: { select: { responses: true } },
    },
  });

  return NextResponse.json({ data: periods });
}

export async function POST(request: NextRequest) {
  const { session, error } = await requireApiAuth(["SUPER_ADMIN", "OPERATOR"]);
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = periodSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data periode tidak valid." },
        { status: 400 }
      );
    }

    const start = new Date(`${parsed.data.startDate}T00:00:00.000Z`);
    const end = new Date(`${parsed.data.endDate}T23:59:59.999Z`);
    if (end <= start) {
      return NextResponse.json(
        { error: "Tanggal akhir harus lebih besar daripada tanggal mulai." },
        { status: 400 }
      );
    }

    const created = await prisma.$transaction(async (tx) => {
      if (parsed.data.isActive) {
        await tx.surveyPeriod.updateMany({ data: { isActive: false } });
      }
      return tx.surveyPeriod.create({
        data: {
          name: parsed.data.name,
          periodType: parsed.data.periodType,
          year: parsed.data.year,
          quarter: parsed.data.quarter ?? null,
          startDate: start,
          endDate: end,
          targetRespondents: parsed.data.targetRespondents,
          isActive: parsed.data.isActive,
        },
      });
    });

    await recordAuditLog({
      userId: session.userId,
      action: "CREATE_PERIOD",
      entityType: "SurveyPeriod",
      entityId: created.id,
      summary: `Menambahkan periode survei ${created.name} (target: ${created.targetRespondents}).`,
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err) {
    console.error("Error POST /api/admin/periods:", err);
    return NextResponse.json({ error: "Gagal menambahkan periode survei." }, { status: 500 });
  }
}
