"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { REPORT_CATALOG, formatDateId, formatDecimalId } from "@/pustaka/konstanta";
import { FollowUpStatusBadge, MutuBadge } from "@/komponen/LencanaStatus";
import { EmptyState, ErrorState, LoadingState } from "@/komponen/TampilanStatus";
import { HorizontalRankingChart, TrendLineChart } from "@/komponen/GrafikSurvei";
import type { MutuClassification } from "@/pustaka/analitik/ikm";
import { getElementRecommendation } from "@/pustaka/analitik/rekomendasi";

interface DashboardResponse {
  meta: {
    survey: { id: string; code: string; title: string; category: string };
    period: { id: string; name: string; targetRespondents: number } | null;
    totalRespondents: number;
    demoRespondents: number;
  };
  summary: {
    elementCount: number;
    nrrAverage: number;
    nrrWeightedTotal: number;
    ikmScore: number;
    mutu: MutuClassification | null;
  };
  activePeriodExpired?: {
    id: string;
    name: string;
    endDate: string;
  } | null;
  targetProgress: {
    target: number;
    actual: number;
    percentage: number;
  };
  weakestElements: {
    elementCode: string;
    elementName: string;
    convertedScore: number;
    nrr: number;
    mutu: MutuClassification | null;
  }[];
  unitComparison: {
    unitId: string;
    unitCode: string;
    unitName: string;
    respondentCount: number;
    ikmScore: number;
    mutu: MutuClassification | null;
  }[];
  periodicTrend: {
    label: string;
    respondentCount: number;
    ikmScore: number;
    deltaFromPrevious: number | null;
  }[];
  followUpCounts: {
    total: number;
    baru: number;
    diproses: number;
    selesai: number;
    completionRate: number;
  };
  recentFollowUps: {
    id: string;
    serviceUnitName: string;
    categoryLabel: string;
    status: string;
    feedbackText: string;
  }[];
  filters: {
    surveys: { id: string; code: string; title: string; category: string; isDefault: boolean }[];
    periods: { id: string; name: string; isActive: boolean }[];
    units: { id: string; code: string; name: string }[];
  };
}

export function DashboardClient() {
  const [surveyId, setSurveyId] = useState("");
  const [periodId, setPeriodId] = useState("ALL");
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async (sId: string, pId: string) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (sId) params.set("surveyId", sId);
      if (pId && pId !== "ALL") params.set("periodId", pId);
      const res = await fetch(`/api/admin/dashboard?${params.toString()}`, {
        credentials: "same-origin",
      });
      if (res.status === 401) {
        window.location.assign("/admin/masuk");
        return;
      }
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal memuat ringkasan evaluasi.");
        setLoading(false);
        return;
      }
      setData(json.data);
      setLoading(false);
    } catch {
      setError("Koneksi ke server terganggu saat memuat dashboard.");
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard(surveyId, periodId);
  }, [surveyId, periodId, loadDashboard]);

  const activeSurveyValue = surveyId || data?.meta?.survey?.id || "";

  return (
    <div className="space-y-6">
      {/* Header + Filter Evaluasi */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#10243E]">
            Dashboard Evaluasi Pelayanan
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Pantau indeks kinerja Satker, unsur prioritas perbaikan, dan status tindak lanjut masukan masyarakat.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div>
            <label htmlFor="dash-survey" className="block text-xs font-semibold text-[#475569] mb-1">
              Instrumen Survei
            </label>
            <select
              id="dash-survey"
              value={activeSurveyValue}
              onChange={(e) => setSurveyId(e.target.value)}
              className="w-full sm:w-56 min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] bg-white text-sm text-[#111827] font-medium"
            >
              {(data?.filters?.surveys ?? []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="dash-period" className="block text-xs font-semibold text-[#475569] mb-1">
              Periode Laporan
            </label>
            <select
              id="dash-period"
              value={periodId}
              onChange={(e) => setPeriodId(e.target.value)}
              className="w-full sm:w-48 min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] bg-white text-sm text-[#111827] font-medium"
            >
              <option value="ALL">Seluruh Periode</option>
              {(data?.filters?.periods ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} {p.isActive ? "(Aktif)" : ""}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {data && data.activePeriodExpired ? (
        <div
          role="alert"
          className="bg-[#FEF2F2] border border-[#FECACA] rounded-md px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs sm:text-sm text-[#B91C1C]"
        >
          <p>
            <strong>Periode Aktif Sudah Berakhir:</strong> Periode{" "}
            <strong>{data.activePeriodExpired.name}</strong> berakhir pada{" "}
            {formatDateId(data.activePeriodExpired.endDate)}. Aktifkan periode terbaru agar respon baru tercatat pada periode yang tepat.
          </p>
          <Link
            href="/admin/periode"
            className="inline-flex items-center justify-center min-h-[40px] px-3.5 py-1.5 rounded-md bg-[#B91C1C] text-white text-xs font-semibold hover:bg-[#991B1B] shrink-0"
          >
            Atur Periode
          </Link>
        </div>
      ) : null}

      {data && data.meta.demoRespondents > 0 ? (
        <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-md px-4 py-3 text-xs sm:text-sm text-[#92400E]">
          <strong>Catatan Data Uji:</strong> Perhitungan saat ini mencakup{" "}
          <span className="font-bold tabular-nums">{data.meta.demoRespondents}</span> data simulasi dari seed awal untuk keperluan pengujian tampilan dan 6+ laporan.
        </div>
      ) : null}

      {loading ? (
        <LoadingState message="Menghitung Indeks Kepuasan Masyarakat dan ringkasan unit layanan..." />
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={() => loadDashboard(surveyId, periodId)}
        />
      ) : !data ? null : data.meta.totalRespondents === 0 ? (
        <EmptyState
          title="Belum ada respon pada filter ini"
          description="Belum ada masyarakat yang mengisi survei pada instrumen dan periode yang dipilih. Bagikan tautan atau cetak QR Code layanan untuk mulai mengumpulkan penilaian."
          action={
            <Link
              href="/admin/unit-layanan"
              className="inline-flex items-center min-h-[44px] px-4 py-2 rounded-md bg-[#10243E] text-white text-sm font-semibold hover:bg-[#1A365D]"
            >
              Buka Unit Layanan &amp; QR Code
            </Link>
          }
        />
      ) : (
        <>
          {/* BLOK FOKUS UTAMA */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <section className="lg:col-span-7 bg-[#10243E] text-white rounded-lg p-6 border-b-[3px] border-[#FBBF24] flex flex-col justify-between gap-6">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#FBBF24]">
                    Indeks Kinerja {data.meta.survey.category}
                  </p>
                  <p className="mt-1 text-sm text-[#E2E8F0]">
                    {data.meta.survey.title} ({data.meta.period?.name ?? "Seluruh Periode"})
                  </p>
                  <div className="mt-4 flex items-baseline gap-3">
                    <span className="text-5xl sm:text-6xl font-bold tracking-tight tabular-nums">
                      {formatDecimalId(data.summary.ikmScore, 2)}
                    </span>
                    <span className="text-sm text-[#E2E8F0]">/ 100,00</span>
                  </div>
                </div>
                <div className="shrink-0">
                  <MutuBadge
                    grade={data.summary.mutu?.grade ?? null}
                    label={data.summary.mutu?.label}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4 border-t border-white/15">
                <div>
                  <p className="text-xs text-[#E2E8F0]">NRR Tertimbang</p>
                  <p className="mt-0.5 text-lg font-bold tabular-nums">
                    {formatDecimalId(data.summary.nrrWeightedTotal, 4)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#E2E8F0]">Responden Valid</p>
                  <p className="mt-0.5 text-lg font-bold tabular-nums">
                    {data.targetProgress.actual}
                    <span className="text-xs font-normal text-[#E2E8F0]">
                      {" "}
                      / {data.targetProgress.target}
                    </span>
                  </p>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <p className="text-xs text-[#E2E8F0]">Capaian Target Sampel</p>
                  <p className="mt-0.5 text-lg font-bold text-[#FBBF24] tabular-nums">
                    {formatDecimalId(data.targetProgress.percentage, 1)}%
                  </p>
                </div>
              </div>
            </section>

            <section className="lg:col-span-5 bg-white border border-[#CBD5E1] rounded-lg p-5 sm:p-6 flex flex-col justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-[#10243E]">
                  Prioritas Perbaikan Segera
                </h2>
                <p className="text-xs text-[#475569] mt-0.5">
                  Tiga unsur dengan nilai terendah dan status tindak lanjut masukan masyarakat.
                </p>

                <ul className="mt-4 space-y-2.5">
                  {(data.weakestElements ?? []).map((el) => {
                    const rec = getElementRecommendation(
                      el.elementCode,
                      el.elementName,
                      el.convertedScore
                    );
                    return (
                      <li
                        key={el.elementCode}
                        className="p-3 rounded-md bg-[#F5F7FA] border border-[#CBD5E1] space-y-1.5"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#9A4A06]">
                              {el.elementCode} | {rec.severityLabel}
                            </p>
                            <p className="text-sm font-semibold text-[#111827] leading-snug">
                              {el.elementName}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-base font-bold text-[#10243E] tabular-nums">
                              {formatDecimalId(el.convertedScore, 2)}
                            </p>
                            <p className="text-[11px] text-[#475569] tabular-nums">
                              NRR {formatDecimalId(el.nrr, 2)}
                            </p>
                          </div>
                        </div>
                        <p className="text-xs text-[#475569] leading-relaxed border-t border-[#E2E8F0] pt-1.5">
                          Saran: {rec.actionText}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="pt-3 border-t border-[#CBD5E1] flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-[#475569]">Pengaduan / Saran Belum Ditangani</p>
                  <p className="text-sm font-bold text-[#111827] tabular-nums">
                    {data.followUpCounts.baru} Baru, {data.followUpCounts.diproses} Diproses (
                    {formatDecimalId(data.followUpCounts.completionRate, 0)}% selesai)
                  </p>
                </div>
                <Link
                  href="/admin/tindak-lanjut"
                  className="inline-flex items-center min-h-[44px] px-3.5 py-2 rounded-md bg-[#9A4A06] text-white text-xs sm:text-sm font-semibold hover:bg-[#7C3A04] shrink-0"
                >
                  Tindak Lanjuti
                </Link>
              </div>
            </section>
          </div>

          {/* VISUALISASI SVG MURNI BERBASIS PERTANYAAN */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <section className="bg-white border border-[#CBD5E1] rounded-lg p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-[#10243E]">
                    Unit layanan mana yang nilainya paling tinggi dan paling rendah?
                  </h2>
                  <p className="text-xs text-[#475569] mt-0.5">
                    Perbandingan Nilai IKM (skala 25 - 100) antar unit pelayanan aktif.
                  </p>
                </div>
                <Link
                  href="/admin/laporan?tab=unit-comparison"
                  className="text-xs font-semibold text-[#9A4A06] hover:underline shrink-0"
                >
                  Detail Report 3
                </Link>
              </div>
              <HorizontalRankingChart
                items={(data.unitComparison ?? []).map((u) => ({
                  id: u.unitId,
                  code: u.unitCode,
                  label: u.unitName,
                  score: u.ikmScore,
                  sublabel: `(${u.respondentCount} responden)`,
                }))}
              />
            </section>

            <section className="bg-white border border-[#CBD5E1] rounded-lg p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-[#10243E]">
                    Bagaimana pergerakan skor IKM antar triwulan?
                  </h2>
                  <p className="text-xs text-[#475569] mt-0.5">
                    Tren indeks kinerja pelayanan sepanjang seluruh periode tercatat.
                  </p>
                </div>
                <Link
                  href="/admin/laporan?tab=periodic-trend"
                  className="text-xs font-semibold text-[#9A4A06] hover:underline shrink-0"
                >
                  Detail Report 4
                </Link>
              </div>
              <TrendLineChart points={data.periodicTrend ?? []} />
            </section>
          </div>

          {/* MASUKAN TERBARU & AKSES CEPAT 6+ REPORT */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <section className="lg:col-span-7 bg-white border border-[#CBD5E1] rounded-lg p-5">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="text-base font-bold text-[#10243E]">
                  Masukan Masyarakat Terbaru
                </h2>
                <Link
                  href="/admin/tindak-lanjut"
                  className="text-xs font-semibold text-[#9A4A06] hover:underline"
                >
                  Lihat Semua
                </Link>
              </div>
              {(data.recentFollowUps ?? []).length === 0 ? (
                <p className="text-sm text-[#475569] py-4">
                  Belum ada kritik, saran, atau pengaduan masuk pada periode ini.
                </p>
              ) : (
                <ul className="divide-y divide-[#EEF2F6]">
                  {(data.recentFollowUps ?? []).map((fb) => (
                    <li key={fb.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#10243E]">
                          {fb.serviceUnitName} ({fb.categoryLabel})
                        </span>
                        <FollowUpStatusBadge status={fb.status} />
                      </div>
                      <p className="text-sm text-[#475569] line-clamp-2">{fb.feedbackText}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="lg:col-span-5 bg-white border border-[#CBD5E1] rounded-lg p-5">
              <h2 className="text-base font-bold text-[#10243E]">
                Akses Cepat 6+ Laporan Resmi
              </h2>
              <p className="text-xs text-[#475569] mt-0.5 mb-3">
                Seluruh laporan siap diunduh dalam format PDF ber-kop surat dan Excel.
              </p>
              <ul className="space-y-1.5">
                {REPORT_CATALOG.map((rep) => (
                  <li key={rep.id}>
                    <Link
                      href={`/admin/laporan?tab=${rep.id}`}
                      className="flex items-center justify-between gap-2 min-h-[44px] px-3 py-2 rounded-md border border-[#CBD5E1] hover:border-[#10243E] hover:bg-[#F5F7FA] transition-colors"
                    >
                      <span className="text-sm font-semibold text-[#111827] truncate">
                        {rep.number}. {rep.shortTitle}
                      </span>
                      <span className="text-xs font-semibold text-[#9A4A06] shrink-0">Buka</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
