import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/pustaka/prisma";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const unitSlug = searchParams.get("unitSlug");
    const surveyCode = searchParams.get("surveyCode");

    const [setting, units, surveys, activePeriod] = await Promise.all([
      prisma.satkerSetting.findUnique({ where: { id: "default" } }),
      prisma.serviceUnit.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
      }),
      prisma.survey.findMany({
        where: { isActive: true },
        orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
        include: {
          questions: {
            where: { isActive: true },
            orderBy: { sortOrder: "asc" },
          },
        },
      }),
      prisma.surveyPeriod.findFirst({
        where: { isActive: true },
        orderBy: { startDate: "desc" },
      }),
    ]);

    const selectedUnit = unitSlug ? units.find((u) => u.slug === unitSlug) ?? null : null;
    if (unitSlug && !selectedUnit) {
      return NextResponse.json(
        { error: "Unit layanan tidak ditemukan atau sedang nonaktif." },
        { status: 404 }
      );
    }

    const selectedSurvey = surveyCode
      ? surveys.find((s) => s.code === surveyCode) ?? surveys[0] ?? null
      : surveys.find((s) => s.isDefault) ?? surveys[0] ?? null;

    return NextResponse.json({
      data: {
        setting,
        units,
        surveys,
        selectedUnit,
        selectedSurvey,
        activePeriod,
      },
    });
  } catch (err) {
    console.error("Error GET /api/public/surveys:", err);
    return NextResponse.json(
      { error: "Gagal memuat data survei layanan publik." },
      { status: 500 }
    );
  }
}
