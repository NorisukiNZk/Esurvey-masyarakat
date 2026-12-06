import React from "react";
import Link from "next/link";
import { prisma } from "@/pustaka/prisma";
import {
  getReport1IkmSummary,
  getReport3UnitComparison,
  getReport5Demographics,
  getReport6FeedbackFollowUp,
} from "@/pustaka/analitik/laporan";
import { formatDecimalId } from "@/pustaka/konstanta";
import { PublicHeader } from "@/komponen/HeaderPublik";
import { PublicFooter } from "@/komponen/FooterPublik";
import { MutuBadge } from "@/komponen/LencanaStatus";
import { HorizontalRankingChart, VerticalElementChart } from "@/komponen/GrafikSurvei";
import { IconCheck, IconLock } from "@/komponen/Ikon";

export const dynamic = "force-dynamic";

export default async function PublicIkmTransparencyPage({
  searchParams,
}: {
  searchParams: Promise<{ survey?: string; period?: string }>;
}) {
  const sp = await searchParams;

  const [setting, surveys, periods] = await Promise.all([
    prisma.satkerSetting.findUnique({ where: { id: "default" } }),
    prisma.survey.findMany({
      where: { isActive: true },
      orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
      select: { id: true, code: true, title: true, category: true },
    }),
    prisma.surveyPeriod.findMany({
      orderBy: [{ year: "desc" }, { startDate: "desc" }],
      select: { id: true, name: true, isActive: true },
    }),
  ]);

  const selectedSurvey =
    (sp.survey ? surveys.find((s) => s.id === sp.survey) : null) ?? surveys[0] ?? null;
  const selectedPeriodId = sp.period && sp.period !== "ALL" ? sp.period : undefined;

  const filter = {
    surveyId: selectedSurvey?.id,
    periodId: selectedPeriodId,
  };

  const [r1, r3, r5, r6] = selectedSurvey
    ? await Promise.all([
        getReport1IkmSummary(filter),
        getReport3UnitComparison(filter),
        getReport5Demographics(filter),
        getReport6FeedbackFollowUp(filter),
      ])
    : [null, null, null, null];

  const namaSatker = setting?.namaSatker ?? "Polres [Nama Wilayah]";

  return (
    <div className="min-h-dvh flex flex-col bg-[#F5F7FA]">
      <PublicHeader
        namaSatker={namaSatker}
        kopBaris1={setting?.kopBaris1}
        logoPath={setting?.logoPath}
      />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-7 sm:py-9 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center min-h-[44px] px-3 -ml-3 rounded-md text-sm sm:text-base font-semibold text-[#10243E] hover:bg-white hover:text-[#9A4A06]"
          >
            &larr; Kembali ke Beranda
          </Link>
          <Link
            href="/#pilih-layanan-heading"
            className="inline-flex items-center min-h-[44px] px-4 py-2 rounded-md bg-[#9A4A06] text-white text-sm font-semibold hover:bg-[#7C3A04]"
          >
            Mulai Isi Survei
          </Link>
        </div>

        {/* Judul & Filter Publik */}
        <section className="bg-white border border-[#CBD5E1] rounded-lg p-6 space-y-4">
          <div>
            <p className="text-xs font-bold text-[#9A4A06]">
              TRANSPARANSI PELAYANAN PUBLIK (PERMENPANRB NO. 14 TAHUN 2017)
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-[#10243E]">
              Hasil Indeks Kepuasan Masyarakat {namaSatker}
            </h1>
            <p className="mt-1.5 text-sm sm:text-base text-[#475569]">
              Publikasi terbuka nilai kinerja pelayanan publik berdasarkan penilaian masyarakat. Data ditampilkan dalam bentuk ringkasan agregat tanpa identitas pribadi responden.
            </p>
          </div>

          <form
            method="GET"
            action="/hasil-ikm"
            className="pt-4 border-t border-[#EEF2F6] grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
          >
            <div>
              <label htmlFor="pub-survey" className="block text-xs font-semibold text-[#475569] mb-1">
                Jenis Survei
              </label>
              <select
                id="pub-survey"
                name="survey"
                defaultValue={selectedSurvey?.id ?? ""}
                className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] bg-white text-sm text-[#111827]"
              >
                {surveys.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="pub-period" className="block text-xs font-semibold text-[#475569] mb-1">
                Periode Penilaian
              </label>
              <select
                id="pub-period"
                name="period"
                defaultValue={sp.period ?? "ALL"}
                className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] bg-white text-sm text-[#111827]"
              >
                <option value="ALL">Seluruh Periode</option>
                {periods.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-md bg-[#10243E] text-white text-sm font-semibold hover:bg-[#1A365D] cursor-pointer"
            >
              Tampilkan Hasil
            </button>
          </form>
        </section>

        {!r1 || r1.meta.totalRespondents === 0 ? (
          <section className="bg-white border border-[#CBD5E1] rounded-lg p-8 text-center">
            <h2 className="text-lg font-bold text-[#10243E]">Belum Ada Data pada Periode Ini</h2>
            <p className="mt-1.5 text-sm text-[#475569]">
              Pilih periode lain atau jadilah responden pertama untuk menilai pelayanan kami.
            </p>
          </section>
        ) : (
          <>
            {r1.meta.demoRespondents > 0 ? (
              <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-md px-4 py-3 text-xs sm:text-sm text-[#92400E]">
                <strong>Informasi:</strong> Tampilan saat ini mencakup{" "}
                <span className="font-bold tabular-nums">{r1.meta.demoRespondents}</span> data simulasi pengujian sistem.
              </div>
            ) : null}

            {/* Blok Nilai Utama Publik */}
            <section className="bg-[#10243E] text-white rounded-lg p-6 sm:p-8 border-b-[4px] border-[#FBBF24] grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-7 space-y-2">
                <p className="text-xs sm:text-sm font-semibold text-[#FBBF24]">
                  {r1.meta.survey.title} ({r1.meta.period?.name ?? "Seluruh Periode"})
                </p>
                <div className="flex items-baseline gap-3">
                  <span className="text-5xl sm:text-6xl font-bold tabular-nums">
                    {formatDecimalId(r1.summary.ikmScore, 2)}
                  </span>
                  <span className="text-base text-[#E2E8F0]">/ 100,00</span>
                </div>
                <div className="pt-1">
                  <MutuBadge grade={r1.summary.mutu?.grade} label={r1.summary.mutu?.label} />
                </div>
              </div>

              <div className="md:col-span-5 grid grid-cols-2 gap-4 pt-4 md:pt-0 md:pl-6 border-t md:border-t-0 md:border-l border-white/20">
                <div>
                  <p className="text-xs text-[#E2E8F0]">Responden Valid</p>
                  <p className="mt-0.5 text-2xl font-bold tabular-nums">
                    {r1.meta.totalRespondents}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#E2E8F0]">NRR Tertimbang</p>
                  <p className="mt-0.5 text-2xl font-bold tabular-nums">
                    {formatDecimalId(r1.summary.nrrWeightedTotal, 3)}
                  </p>
                </div>
                <div className="col-span-2 pt-2 border-t border-white/15 flex items-center gap-2 text-xs sm:text-sm text-[#E2E8F0]">
                  <IconCheck className="w-4 h-4 text-[#FBBF24] shrink-0" />
                  <span>
                    Tindak lanjut masukan selesai:{" "}
                    <strong className="text-white tabular-nums">
                      {formatDecimalId(r6?.counts.completionRate ?? 0, 0)}%
                    </strong>{" "}
                    ({r6?.counts.selesai ?? 0} dari {r6?.counts.total ?? 0} masukan)
                  </span>
                </div>
              </div>
            </section>

            {/* Skor per Unsur Pelayanan */}
            <section className="bg-white border border-[#CBD5E1] rounded-lg p-6 space-y-4">
              <div>
                <h2 className="text-lg font-bold text-[#10243E]">
                  Nilai per Unsur Pelayanan
                </h2>
                <p className="text-sm text-[#475569] mt-0.5">
                  Ketuk batang grafik untuk melihat nama unsur dan nilai rata-ratanya.
                </p>
              </div>
              <VerticalElementChart
                items={r1.elements.map((el) => ({
                  code: el.elementCode,
                  name: el.elementName,
                  score: el.convertedScore,
                  nrr: el.nrr,
                  responseCount: el.responseCount,
                }))}
              />
            </section>

            {/* Skor per Unit Layanan */}
            {r3 ? (
              <section className="bg-white border border-[#CBD5E1] rounded-lg p-6 space-y-4">
                <div>
                  <h2 className="text-lg font-bold text-[#10243E]">
                    Indeks Kepuasan per Unit Layanan
                  </h2>
                  <p className="text-sm text-[#475569] mt-0.5">
                    Perbandingan nilai mutu pelayanan di setiap unit {namaSatker}.
                  </p>
                </div>
                <HorizontalRankingChart
                  items={r3.units.map((u) => ({
                    id: u.unitId,
                    code: u.unitCode,
                    label: u.unitName,
                    score: u.ikmScore,
                    sublabel: `(${u.respondentCount} responden)`,
                  }))}
                />
              </section>
            ) : null}

            {/* Ringkasan Demografi Agregat */}
            {r5 ? (
              <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { title: "Responden Menurut Jenis Kelamin", rows: r5.byGender },
                  { title: "Responden Menurut Pendidikan", rows: r5.byEducation },
                ].map((block) => (
                  <div
                    key={block.title}
                    className="bg-white border border-[#CBD5E1] rounded-lg p-5 space-y-3"
                  >
                    <h2 className="text-base font-bold text-[#10243E]">{block.title}</h2>
                    <ul className="space-y-2.5">
                      {block.rows.map((item) => (
                        <li key={item.key} className="space-y-1">
                          <div className="flex justify-between text-sm">
                            <span className="text-[#111827] font-medium">{item.label}</span>
                            <span className="font-semibold text-[#10243E] tabular-nums">
                              {item.count} ({formatDecimalId(item.percentage, 1)}%)
                            </span>
                          </div>
                          <div className="h-2 rounded bg-[#EEF2F6] overflow-hidden">
                            <div
                              className="h-full bg-[#10243E]"
                              style={{ width: `${Math.min(100, item.percentage)}%` }}
                            />
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </section>
            ) : null}

            <div className="flex items-center gap-2 text-xs sm:text-sm text-[#475569]">
              <IconLock className="w-4 h-4 text-[#065F46] shrink-0" />
              <span>
                Privasi responden dijaga penuh. Halaman publik hanya menampilkan data statistik agregat.
              </span>
            </div>
          </>
        )}
      </main>

      <PublicFooter
        namaSatker={namaSatker}
        alamat={setting?.alamat}
        telepon={setting?.telepon}
        showTrackLink
        showAdminLink
      />
    </div>
  );
}
