import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "@/pustaka/prisma";
import {
  checkSubmissionRateLimit,
  extractClientIp,
  hashClientIp,
} from "@/pustaka/keamanan/batas-permintaan";

const submitResponseSchema = z.object({
  surveyId: z.string().min(1, "Jenis survei wajib dipilih."),
  serviceUnitId: z.string().min(1, "Unit layanan wajib dipilih."),
  channel: z.enum(["QR", "WEB", "KIOSK"]).default("QR"),
  gender: z.enum(["LAKI_LAKI", "PEREMPUAN"]),
  ageGroup: z.enum(["<20", "20-29", "30-39", "40-49", ">=50"]),
  education: z.enum(["SD", "SMP", "SMA", "D3", "S1", "S2_S3"]),
  occupation: z.enum([
    "PNS_TNI_POLRI",
    "SWASTA",
    "WIRASWASTA",
    "PELAJAR_MAHASISWA",
    "LAINNYA",
  ]),
  queueNumber: z.string().trim().max(40).optional().nullable(),
  feedbackCategory: z.enum(["SARAN", "KELUHAN", "APRESIASI"]).optional(),
  feedbackText: z.string().trim().max(1500).optional().nullable(),
  website: z.string().max(0).optional(), // Honeypot anti-bot
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1),
        score: z.number().int().min(1).max(4),
      })
    )
    .min(1, "Jawaban survei wajib diisi."),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = submitResponseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ??
            "Data kuesioner belum lengkap. Periksa kembali jawaban Anda.",
        },
        { status: 400 }
      );
    }

    const input = parsed.data;

    // Cek entitas aktif
    const [survey, unit, activePeriod] = await Promise.all([
      prisma.survey.findFirst({
        where: { id: input.surveyId, isActive: true },
        include: { questions: { where: { isActive: true } } },
      }),
      prisma.serviceUnit.findFirst({ where: { id: input.serviceUnitId, isActive: true } }),
      prisma.surveyPeriod.findFirst({
        where: { isActive: true },
        orderBy: { startDate: "desc" },
      }),
    ]);

    if (!survey || !unit) {
      return NextResponse.json(
        { error: "Survei atau unit layanan sudah tidak aktif." },
        { status: 404 }
      );
    }

    const period =
      activePeriod ??
      (await prisma.surveyPeriod.findFirst({ orderBy: { startDate: "desc" } }));

    if (!period) {
      return NextResponse.json(
        { error: "Belum ada periode survei aktif yang dikonfigurasi oleh admin." },
        { status: 400 }
      );
    }

    // Pastikan seluruh pertanyaan aktif terjawab
    const activeQuestionMap = new Map(survey.questions.map((q) => [q.id, q]));
    const providedIds = new Set(input.answers.map((a) => a.questionId));
    for (const q of survey.questions) {
      if (!providedIds.has(q.id)) {
        return NextResponse.json(
          {
            error: `Unsur ${q.elementCode} (${q.elementName}) belum diisi. Mohon lengkapi seluruh pertanyaan.`,
          },
          { status: 400 }
        );
      }
    }

    // Cek rate limit anti-spam
    const ipHash = hashClientIp(extractClientIp(request.headers));
    const rate = await checkSubmissionRateLimit({
      ipHash,
      serviceUnitId: unit.id,
      surveyId: survey.id,
      channel: input.channel,
    });

    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Batas pengisian dari perangkat ini tercapai. Silakan coba kembali setelah ${rate.retryAfterMinutes} menit.`,
        },
        { status: 429 }
      );
    }

    const now = new Date();
    const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}`;
    const randPart = crypto.randomBytes(3).toString("hex").toUpperCase();
    const referenceCode = `SRV-${unit.code}-${datePart}-${randPart}`;

    const cleanFeedback = input.feedbackText?.trim() || null;

    const created = await prisma.$transaction(async (tx) => {
      const response = await tx.surveyResponse.create({
        data: {
          referenceCode,
          surveyId: survey.id,
          serviceUnitId: unit.id,
          periodId: period.id,
          channel: input.channel,
          gender: input.gender,
          ageGroup: input.ageGroup,
          education: input.education,
          occupation: input.occupation,
          queueNumber: input.queueNumber?.trim() || null,
          feedbackText: cleanFeedback,
          validationStatus: "VALID",
          isDemo: false,
          ipHash,
          answers: {
            create: input.answers
              .filter((a) => activeQuestionMap.has(a.questionId))
              .map((a) => {
                const q = activeQuestionMap.get(a.questionId)!;
                return {
                  questionId: q.id,
                  score: a.score,
                  elementCodeSnapshot: q.elementCode,
                  elementNameSnapshot: q.elementName,
                  questionTextSnapshot: q.questionText,
                };
              }),
          },
        },
      });

      if (cleanFeedback) {
        const avgScore =
          input.answers.reduce((acc, a) => acc + a.score, 0) / input.answers.length;
        const inferredCategory =
          input.feedbackCategory ??
          (avgScore <= 2.5 ? "KELUHAN" : avgScore >= 3.6 ? "APRESIASI" : "SARAN");

        await tx.followUp.create({
          data: {
            responseId: response.id,
            serviceUnitId: unit.id,
            category: inferredCategory,
            status: "BARU",
          },
        });
      }

      return response;
    });

    return NextResponse.json(
      {
        data: {
          id: created.id,
          referenceCode: created.referenceCode,
          serviceUnitName: unit.name,
          surveyTitle: survey.title,
          submittedAt: created.submittedAt.toISOString(),
          hasFollowUp: Boolean(cleanFeedback),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Error POST /api/public/responses:", err);
    return NextResponse.json(
      { error: "Terjadi kendala saat menyimpan jawaban survei Anda. Silakan coba kembali." },
      { status: 500 }
    );
  }
}
