import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/pustaka/prisma";
import { requireApiAuth } from "@/pustaka/autentikasi/sesi";
import { recordAuditLog } from "@/pustaka/log-audit";

const questionInputSchema = z.object({
  id: z.string().optional(),
  elementCode: z.string().trim().min(1).max(20),
  elementName: z.string().trim().min(2).max(150),
  questionText: z.string().trim().min(5).max(500),
  option1Label: z.string().trim().min(1).max(80).default("Tidak Sesuai"),
  option2Label: z.string().trim().min(1).max(80).default("Kurang Sesuai"),
  option3Label: z.string().trim().min(1).max(80).default("Sesuai"),
  option4Label: z.string().trim().min(1).max(80).default("Sangat Sesuai"),
  weight: z.number().positive().max(1).nullable().optional(),
  sortOrder: z.number().int().min(0).max(999),
  isActive: z.boolean().optional().default(true),
});

const createSurveySchema = z.object({
  code: z
    .string()
    .trim()
    .min(2)
    .max(30)
    .regex(/^[A-Za-z0-9_-]+$/, "Kode survei hanya boleh huruf, angka, garis bawah, atau tanda hubung."),
  title: z.string().trim().min(3, "Judul survei minimal 3 karakter.").max(160),
  category: z.enum(["SKM", "SPAK", "CUSTOM"]).default("CUSTOM"),
  description: z.string().trim().max(500).optional().default(""),
  isDefault: z.boolean().optional().default(false),
  questions: z.array(questionInputSchema).min(1, "Minimal 1 pertanyaan harus dibuat."),
});

export async function GET() {
  const { error } = await requireApiAuth();
  if (error) return error;

  const surveys = await prisma.survey.findMany({
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
    include: {
      questions: { orderBy: { sortOrder: "asc" } },
      _count: { select: { responses: true } },
    },
  });

  return NextResponse.json({ data: surveys });
}

export async function POST(request: NextRequest) {
  const { session, error } = await requireApiAuth(["SUPER_ADMIN", "OPERATOR"]);
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = createSurveySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data survei tidak valid." },
        { status: 400 }
      );
    }

    const code = parsed.data.code.toUpperCase();
    const exists = await prisma.survey.findUnique({ where: { code } });
    if (exists) {
      return NextResponse.json(
        { error: "Kode survei sudah digunakan. Pilih kode lain." },
        { status: 409 }
      );
    }

    const created = await prisma.$transaction(async (tx) => {
      if (parsed.data.isDefault) {
        await tx.survey.updateMany({ data: { isDefault: false } });
      }
      return tx.survey.create({
        data: {
          code,
          title: parsed.data.title,
          category: parsed.data.category,
          description: parsed.data.description,
          isDefault: parsed.data.isDefault,
          questions: {
            create: parsed.data.questions.map((q, idx) => ({
              elementCode: q.elementCode,
              elementName: q.elementName,
              questionText: q.questionText,
              option1Label: q.option1Label,
              option2Label: q.option2Label,
              option3Label: q.option3Label,
              option4Label: q.option4Label,
              weight: q.weight ?? null,
              sortOrder: q.sortOrder || idx + 1,
              isActive: q.isActive ?? true,
            })),
          },
        },
        include: { questions: { orderBy: { sortOrder: "asc" } } },
      });
    });

    await recordAuditLog({
      userId: session.userId,
      action: "CREATE_SURVEY",
      entityType: "Survey",
      entityId: created.id,
      summary: `Membuat kuesioner baru "${created.title}" (${created.questions.length} pertanyaan).`,
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err) {
    console.error("Error POST /api/admin/surveys:", err);
    return NextResponse.json({ error: "Gagal membuat survei baru." }, { status: 500 });
  }
}
