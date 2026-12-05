import React from "react";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { PublicHeader } from "@/components/PublicHeader";
import { SurveyFormClient } from "@/components/SurveyFormClient";

export const dynamic = "force-dynamic";

export default async function KioskSurveyPage({
  params,
  searchParams,
}: {
  params: Promise<{ unitSlug: string }>;
  searchParams: Promise<{ survey?: string }>;
}) {
  const { unitSlug } = await params;
  const sp = await searchParams;

  const [setting, unit, surveys, activePeriod] = await Promise.all([
    prisma.satkerSetting.findUnique({ where: { id: "default" } }),
    prisma.serviceUnit.findFirst({ where: { slug: unitSlug, isActive: true } }),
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

  if (!unit) {
    notFound();
  }

  const initialSurvey =
    (sp.survey ? surveys.find((s) => s.code === sp.survey) : null) ??
    surveys.find((s) => s.isDefault) ??
    surveys[0];

  return (
    <div className="min-h-dvh flex flex-col bg-[#F5F7FA]">
      <PublicHeader
        namaSatker={setting?.namaSatker ?? "Polres [Nama Wilayah]"}
        kopBaris1={setting?.kopBaris1}
        logoPath={setting?.logoPath}
        isKiosk
      />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <SurveyFormClient
          unit={unit}
          surveys={surveys}
          initialSurveyId={initialSurvey?.id ?? ""}
          periodName={activePeriod?.name ?? "Periode Berjalan"}
          mode="KIOSK"
        />
      </main>
    </div>
  );
}
