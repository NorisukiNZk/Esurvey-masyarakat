import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/pustaka/prisma";
import {
  FOLLOWUP_CATEGORY_LABELS,
  FOLLOWUP_STATUS_LABELS,
} from "@/pustaka/konstanta";
import { extractClientIp, hashClientIp } from "@/pustaka/keamanan/batas-permintaan";
import { checkPublicTrackRateLimit } from "@/pustaka/keamanan/batas-lacak";

export async function GET(request: NextRequest) {
  try {
    const ipHash = hashClientIp(extractClientIp(request.headers));
    if (!checkPublicTrackRateLimit(ipHash)) {
      return NextResponse.json(
        {
          error:
            "Terlalu banyak pencarian kode bukti dari perangkat ini. Tunggu beberapa menit lalu coba kembali.",
        },
        { status: 429 }
      );
    }

    const { searchParams } = new URL(request.url);
    const rawCode = (searchParams.get("code") ?? "").trim().toUpperCase();

    if (rawCode.length < 6 || rawCode.length > 40 || !/^[A-Z0-9-]+$/.test(rawCode)) {
      return NextResponse.json(
        {
          error:
            "Format kode bukti tidak valid. Masukkan kode bukti survei yang Anda terima (huruf, angka, dan tanda hubung).",
        },
        { status: 400 }
      );
    }

    const response = await prisma.surveyResponse.findUnique({
      where: { referenceCode: rawCode },
      select: {
        referenceCode: true,
        submittedAt: true,
        feedbackText: true,
        validationStatus: true,
        serviceUnit: { select: { name: true } },
        survey: { select: { title: true, category: true } },
        followUp: {
          select: {
            category: true,
            status: true,
            actionNotes: true,
            updatedAt: true,
          },
        },
      },
    });

    if (!response || response.validationStatus !== "VALID") {
      return NextResponse.json(
        {
          error:
            "Kode bukti survei tidak ditemukan. Periksa kembali penulisan huruf dan angka kode bukti Anda.",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      data: {
        referenceCode: response.referenceCode,
        submittedAt: response.submittedAt.toISOString(),
        serviceUnitName: response.serviceUnit.name,
        surveyTitle: response.survey.title,
        hasFeedback: Boolean(response.feedbackText && response.feedbackText.trim().length > 0),
        feedbackText: response.feedbackText?.trim() || null,
        followUp: response.followUp
          ? {
              category: response.followUp.category,
              categoryLabel:
                FOLLOWUP_CATEGORY_LABELS[response.followUp.category] ??
                response.followUp.category,
              status: response.followUp.status,
              statusLabel:
                FOLLOWUP_STATUS_LABELS[response.followUp.status] ?? response.followUp.status,
              actionNotes: response.followUp.actionNotes?.trim() || null,
              updatedAt: response.followUp.updatedAt.toISOString(),
            }
          : null,
      },
    });
  } catch (err) {
    console.error("Error GET /api/public/track:", err);
    return NextResponse.json(
      { error: "Terjadi kendala saat memeriksa status kode bukti survei." },
      { status: 500 }
    );
  }
}
