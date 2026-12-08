import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/pustaka/prisma";
import { PublicHeader } from "@/komponen/HeaderPublik";
import { PublicFooter } from "@/komponen/FooterPublik";
import { SurveyFormClient } from "@/komponen/FormulirSurvei";

export const dynamic = "force-dynamic";

export default async function UnitSurveyPage({
  params,
  searchParams,
}: {
  params: Promise<{ unitSlug: string }>;
  searchParams: Promise<{ survey?: string; channel?: string }>;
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

  const requestedSurvey = sp.survey?.trim().toUpperCase();
  const initialSurvey =
    (requestedSurvey
      ? surveys.find(
          (s) =>
            s.code.toUpperCase() === requestedSurvey ||
            s.category.toUpperCase() === requestedSurvey ||
            s.id === sp.survey
        )
      : null) ??
    surveys.find((s) => s.isDefault) ??
    surveys[0];

  const channel = sp.channel === "WEB" ? "WEB" : "QR";

  return (
    <div className="min-h-dvh flex flex-col bg-[#F5F7FA]">
      <PublicHeader
        namaSatker={setting?.namaSatker ?? "Polres [Nama Wilayah]"}
        kopBaris1={setting?.kopBaris1}
        logoPath={setting?.logoPath}
      />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
        <div>
          <Link
            href="/"
            className="inline-flex items-center min-h-[44px] px-3 -ml-3 rounded-md text-sm sm:text-base font-semibold text-[#10243E] hover:bg-white hover:text-[#9A4A06] transition-colors"
          >
            &larr; Ganti Unit Layanan
          </Link>
        </div>

        <SurveyFormClient
          unit={unit}
          surveys={surveys}
          initialSurveyId={initialSurvey?.id ?? ""}
          periodName={activePeriod?.name ?? "Periode Berjalan"}
          mode={channel}
        />
      </main>

      <PublicFooter
        namaSatker={setting?.namaSatker ?? "Polres [Nama Wilayah]"}
        alamat={setting?.alamat}
        telepon={setting?.telepon}
        showAdminLink={false}
      />
    </div>
  );
}
