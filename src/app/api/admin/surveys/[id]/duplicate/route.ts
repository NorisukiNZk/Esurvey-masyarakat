import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/pustaka/prisma";
import { requireApiAuth } from "@/pustaka/autentikasi/sesi";
import { recordAuditLog } from "@/pustaka/log-audit";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { session, error } = await requireApiAuth(["SUPER_ADMIN", "OPERATOR"]);
  if (error) return error;

  const { id } = await context.params;
  try {
    const source = await prisma.survey.findUnique({
      where: { id },
      include: { questions: { orderBy: { sortOrder: "asc" } } },
    });

    if (!source) {
      return NextResponse.json({ error: "Kuesioner sumber tidak ditemukan." }, { status: 404 });
    }

    const basePrefix = source.code.replace(/[^A-Z0-9-]/gi, "").toUpperCase().slice(0, 18);
    let candidateCode = `${basePrefix}-SALINAN`;
    let counter = 2;
    while (await prisma.survey.findUnique({ where: { code: candidateCode } })) {
      candidateCode = `${basePrefix}-SALINAN-${counter}`;
      counter++;
    }

    const cloned = await prisma.survey.create({
      data: {
        code: candidateCode,
        title: `${source.title} (Salinan)`,
        category: source.category,
        description: source.description,
        isDefault: false,
        isActive: false,
        version: 1,
        questions: {
          create: source.questions.map((q, idx) => ({
            elementCode: q.elementCode,
            elementName: q.elementName,
            questionText: q.questionText,
            option1Label: q.option1Label,
            option2Label: q.option2Label,
            option3Label: q.option3Label,
            option4Label: q.option4Label,
            weight: q.weight,
            sortOrder: idx + 1,
            isActive: q.isActive,
          })),
        },
      },
      include: {
        questions: { orderBy: { sortOrder: "asc" } },
        _count: { select: { responses: true } },
      },
    });

    await recordAuditLog({
      userId: session.userId,
      action: "DUPLICATE_SURVEY",
      entityType: "Survey",
      entityId: cloned.id,
      summary: `Menduplikasi kuesioner ${source.code} menjadi draf baru ${cloned.code} (${cloned.questions.length} pertanyaan).`,
    });

    return NextResponse.json({ data: cloned }, { status: 201 });
  } catch (err) {
    console.error("Error POST /api/admin/surveys/[id]/duplicate:", err);
    return NextResponse.json({ error: "Gagal menduplikasi kuesioner." }, { status: 500 });
  }
}
