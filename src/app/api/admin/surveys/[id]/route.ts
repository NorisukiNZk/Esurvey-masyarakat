import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/pustaka/prisma";
import { requireApiAuth } from "@/pustaka/autentikasi/sesi";
import { recordAuditLog } from "@/pustaka/log-audit";

const questionUpdateSchema = z.object({
  id: z.string().optional(),
  elementCode: z.string().trim().min(1).max(20),
  elementName: z.string().trim().min(2).max(150),
  questionText: z.string().trim().min(5).max(500),
  option1Label: z.string().trim().min(1).max(80),
  option2Label: z.string().trim().min(1).max(80),
  option3Label: z.string().trim().min(1).max(80),
  option4Label: z.string().trim().min(1).max(80),
  weight: z.number().positive().max(1).nullable().optional(),
  sortOrder: z.number().int().min(0).max(999),
  isActive: z.boolean().default(true),
});

const updateSurveySchema = z.object({
  title: z.string().trim().min(3).max(160).optional(),
  category: z.enum(["SKM", "SPAK", "CUSTOM"]).optional(),
  description: z.string().trim().max(500).optional(),
  isDefault: z.boolean().optional(),
  isActive: z.boolean().optional(),
  questions: z.array(questionUpdateSchema).optional(),
});

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { error } = await requireApiAuth();
  if (error) return error;

  const { id } = await context.params;
  const survey = await prisma.survey.findUnique({
    where: { id },
    include: {
      questions: { orderBy: { sortOrder: "asc" } },
      _count: { select: { responses: true } },
    },
  });

  if (!survey) {
    return NextResponse.json({ error: "Survei tidak ditemukan." }, { status: 404 });
  }
  return NextResponse.json({ data: survey });
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { session, error } = await requireApiAuth(["SUPER_ADMIN", "OPERATOR"]);
  if (error) return error;

  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = updateSurveySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data survei tidak valid." },
        { status: 400 }
      );
    }

    if (
      parsed.data.questions &&
      parsed.data.isActive !== false &&
      !parsed.data.questions.some((q) => q.isActive)
    ) {
      return NextResponse.json(
        { error: "Survei yang aktif wajib memiliki minimal satu pertanyaan aktif." },
        { status: 400 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (parsed.data.isDefault) {
        await tx.survey.updateMany({ where: { id: { not: id } }, data: { isDefault: false } });
      }

      await tx.survey.update({
        where: { id },
        data: {
          title: parsed.data.title,
          category: parsed.data.category,
          description: parsed.data.description,
          isDefault: parsed.data.isDefault,
          isActive: parsed.data.isActive,
          version: { increment: parsed.data.questions ? 1 : 0 },
        },
      });

      if (parsed.data.questions) {
        const existingQuestions = await tx.surveyQuestion.findMany({
          where: { surveyId: id },
          include: { _count: { select: { answers: true } } },
        });
        const existingMap = new Map(existingQuestions.map((q) => [q.id, q]));
        const incomingIds = new Set(
          parsed.data.questions.map((q) => q.id).filter((v): v is string => Boolean(v))
        );

        // Nonaktifkan (soft-archive) pertanyaan yang dihapus jika sudah punya jawaban historis
        for (const eq of existingQuestions) {
          if (!incomingIds.has(eq.id)) {
            if (eq._count.answers > 0) {
              await tx.surveyQuestion.update({
                where: { id: eq.id },
                data: { isActive: false },
              });
            } else {
              await tx.surveyQuestion.delete({ where: { id: eq.id } });
            }
          }
        }

        for (let idx = 0; idx < parsed.data.questions.length; idx++) {
          const q = parsed.data.questions[idx];
          if (q.id && existingMap.has(q.id)) {
            await tx.surveyQuestion.update({
              where: { id: q.id },
              data: {
                elementCode: q.elementCode,
                elementName: q.elementName,
                questionText: q.questionText,
                option1Label: q.option1Label,
                option2Label: q.option2Label,
                option3Label: q.option3Label,
                option4Label: q.option4Label,
                weight: q.weight ?? null,
                sortOrder: q.sortOrder || idx + 1,
                isActive: q.isActive,
              },
            });
          } else {
            await tx.surveyQuestion.create({
              data: {
                surveyId: id,
                elementCode: q.elementCode,
                elementName: q.elementName,
                questionText: q.questionText,
                option1Label: q.option1Label,
                option2Label: q.option2Label,
                option3Label: q.option3Label,
                option4Label: q.option4Label,
                weight: q.weight ?? null,
                sortOrder: q.sortOrder || idx + 1,
                isActive: q.isActive,
              },
            });
          }
        }
      }

      return tx.survey.findUniqueOrThrow({
        where: { id },
        include: { questions: { orderBy: { sortOrder: "asc" } } },
      });
    });

    await recordAuditLog({
      userId: session.userId,
      action: "UPDATE_SURVEY",
      entityType: "Survey",
      entityId: updated.id,
      summary: `Memperbarui survei "${updated.title}" (versi ${updated.version}).`,
    });

    return NextResponse.json({ data: updated });
  } catch (err) {
    console.error("Error PUT /api/admin/surveys/[id]:", err);
    return NextResponse.json({ error: "Gagal menyimpan perubahan survei." }, { status: 500 });
  }
}
