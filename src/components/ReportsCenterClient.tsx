"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  REPORT_CATALOG,
  ReportTypeId,
  formatDateId,
  formatDecimalId,
} from "@/lib/constants";
import type {
  Report1Data,
  Report2Data,
  Report3Data,
  Report4Data,
  Report5Data,
  Report6Data,
  Report7Data,
} from "@/lib/analytics/reports";
import { FollowUpStatusBadge, MutuBadge } from "@/components/StatusBadge";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateView";
import { IconDownload, IconPrinter } from "@/components/Icons";
import {
  HorizontalRankingChart,
  TrendLineChart,
  VerticalElementChart,
} from "@/components/CivicCharts";

interface FilterOptions {
  surveys: { id: string; code: string; title: string }[];
  periods: { id: string; name: string; isActive: boolean }[];
  units: { id: string; code: string; name: string }[];
  satker: {
    namaSatker: string;
    kopBaris1: string;
    kopBaris2: string;
    alamat: string;
    namaPimpinan: string;
    pangkatNrpPimpinan: string;
    jabatanPimpinan: string;
  };
}

export function ReportsCenterClient({ options }: { options: FilterOptions }) {
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get("tab") as ReportTypeId) || "ikm-summary";
  const validInitial = REPORT_CATALOG.some((r) => r.id === initialTab)
    ? initialTab
    : "ikm-summary";

  const [activeTab, setActiveTab] = useState<ReportTypeId>(validInitial);
  const [surveyId, setSurveyId] = useState(options.surveys[0]?.id ?? "");
  const [periodId, setPeriodId] = useState("ALL");
  const [serviceUnitId, setServiceUnitId] = useState("ALL");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [groupBy, setGroupBy] = useState<"month" | "quarter" | "semester">("quarter");

  const [reportState, setReportState] = useState<{
    tab: ReportTypeId;
    data: unknown;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const buildQueryString = useCallback(
    (extra?: Record<string, string>) => {
      const p = new URLSearchParams();
      if (surveyId) p.set("surveyId", surveyId);
      if (periodId && periodId !== "ALL") p.set("periodId", periodId);
      if (serviceUnitId && serviceUnitId !== "ALL" && activeTab !== "unit-comparison") {
        p.set("serviceUnitId", serviceUnitId);
      }
      if (dateFrom) p.set("dateFrom", dateFrom);
      if (dateTo) p.set("dateTo", dateTo);
      if (activeTab === "periodic-trend") p.set("groupBy", groupBy);
      if (extra) {
        Object.entries(extra).forEach(([k, v]) => p.set(k, v));
      }
      return p.toString();
    },
    [surveyId, periodId, serviceUnitId, dateFrom, dateTo, activeTab, groupBy]
  );

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const qs = buildQueryString();
        const res = await fetch(`/api/admin/reports/${activeTab}?${qs}`, {
          credentials: "same-origin",
          signal: controller.signal,
        });
        if (res.status === 401) {
          window.location.assign("/admin/login");
          return;
        }
        const json = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setError(json.error || "Gagal memuat data laporan.");
          setReportState(null);
          setLoading(false);
          return;
        }
        setReportState({ tab: activeTab, data: json.data });
        setLoading(false);
      } catch (err) {
        if (cancelled || (err instanceof DOMException && err.name === "AbortError")) return;
        setError("Gagal terhubung ke server saat memuat laporan.");
        setReportState(null);
        setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [activeTab, buildQueryString, reloadTick]);

  const fetchReport = useCallback(() => {
    setReloadTick((t) => t + 1);
  }, []);

  const reportData = reportState && reportState.tab === activeTab ? reportState.data : null;

  const currentCatalog = REPORT_CATALOG.find((r) => r.id === activeTab)!;
  const pdfUrl = `/api/admin/reports/${activeTab}/export?${buildQueryString({ format: "pdf" })}`;
  const bundlePdfUrl = `/api/admin/reports/complete-bundle/export?${buildQueryString()}`;
  const excelUrl = `/api/admin/reports/${activeTab}/export?${buildQueryString({ format: "xlsx" })}`;
  const csvUrl = `/api/admin/reports/raw-data/export?${buildQueryString({ format: "csv" })}`;

  return (
    <div className="space-y-6">
      {/* Kop Cetak Khusus Print Browser */}
      <div className="hidden print-only border-b-2 border-black pb-3 mb-4 text-center">
        <p className="text-sm font-bold">{options.satker.kopBaris1}</p>
        <p className="text-sm font-bold">{options.satker.kopBaris2}</p>
        <p className="text-xs">{options.satker.alamat}</p>
        <p className="mt-2 text-base font-bold uppercase">{currentCatalog.title}</p>
      </div>

      {/* Header Halaman */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-bold text-[#10243E]">
            Pusat Laporan Evaluasi (6 Report Wajib + Raw Data)
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Pilih jenis laporan, atur filter periode atau unit layanan, lalu unduh dalam format PDF resmi atau Excel.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href={bundlePdfUrl}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-md bg-[#10243E] text-white text-sm font-semibold hover:bg-[#1A365D] transition-colors"
          >
            <IconDownload className="w-4 h-4 text-[#FBBF24]" />
            PDF Gabungan Anev (1-6)
          </a>
          <a
            href={pdfUrl}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-md border border-[#10243E] bg-white text-[#10243E] text-sm font-semibold hover:bg-[#F5F7FA] transition-colors"
          >
            <IconDownload className="w-4 h-4" />
            PDF Tab Ini
          </a>
          <a
            href={excelUrl}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-md bg-[#9A4A06] text-white text-sm font-semibold hover:bg-[#7C3A04] transition-colors"
          >
            <IconDownload className="w-4 h-4" />
            Excel (.xlsx)
          </a>
          {activeTab === "raw-data" ? (
            <a
              href={csvUrl}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-md border border-[#64748B] bg-white text-[#111827] text-sm font-semibold hover:bg-[#F5F7FA]"
            >
              <IconDownload className="w-4 h-4" />
              Unduh CSV
            </a>
          ) : null}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-md border border-[#64748B] bg-white text-[#111827] text-sm font-semibold hover:bg-[#F5F7FA] cursor-pointer"
          >
            <IconPrinter className="w-4 h-4" />
            Cetak
          </button>
        </div>
      </div>

      {/* Tab Navigasi 7 Laporan */}
      <div
        role="tablist"
        aria-label="Pilihan Laporan"
        className="flex gap-2 overflow-x-auto pb-1 no-print"
      >
        {REPORT_CATALOG.map((rep) => {
          const active = rep.id === activeTab;
          return (
            <button
              key={rep.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                if (rep.id !== activeTab) {
                  setReportState(null);
                  setLoading(true);
                  setError(null);
                  setActiveTab(rep.id);
                }
              }}
              className={`min-h-[44px] px-3.5 py-2 rounded-md text-sm font-semibold border whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? "bg-[#10243E] text-white border-[#10243E]"
                  : "bg-white text-[#111827] border-[#CBD5E1] hover:border-[#10243E]"
              }`}
            >
              {rep.number}. {rep.shortTitle}
            </button>
          );
        })}
      </div>

      {/* Panel Filter Terpadu */}
      <section className="bg-white border border-[#CBD5E1] rounded-lg p-4 sm:p-5 no-print">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label htmlFor="rep-survey" className="block text-xs font-semibold text-[#475569] mb-1">
              Instrumen Survei
            </label>
            <select
              id="rep-survey"
              value={surveyId}
              onChange={(e) => setSurveyId(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] bg-white text-sm text-[#111827]"
            >
              {options.surveys.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="rep-period" className="block text-xs font-semibold text-[#475569] mb-1">
              Periode
            </label>
            <select
              id="rep-period"
              value={periodId}
              onChange={(e) => setPeriodId(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] bg-white text-sm text-[#111827]"
            >
              <option value="ALL">Seluruh Periode</option>
              {options.periods.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="rep-unit" className="block text-xs font-semibold text-[#475569] mb-1">
              Unit Layanan
            </label>
            <select
              id="rep-unit"
              value={activeTab === "unit-comparison" ? "ALL" : serviceUnitId}
              disabled={activeTab === "unit-comparison"}
              onChange={(e) => setServiceUnitId(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] bg-white text-sm text-[#111827] disabled:bg-[#EEF2F6]"
            >
              <option value="ALL">Seluruh Unit Layanan</option>
              {options.units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="rep-from" className="block text-xs font-semibold text-[#475569] mb-1">
              Dari Tanggal
            </label>
            <input
              id="rep-from"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] bg-white text-sm text-[#111827]"
            />
          </div>

          <div>
            <label htmlFor="rep-to" className="block text-xs font-semibold text-[#475569] mb-1">
              Sampai Tanggal
            </label>
            <input
              id="rep-to"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] bg-white text-sm text-[#111827]"
            />
          </div>
        </div>

        {activeTab === "periodic-trend" ? (
          <div className="mt-3 pt-3 border-t border-[#EEF2F6] flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#475569]">Kelompokkan Tren per:</span>
            {(
              [
                { value: "month", label: "Bulanan" },
                { value: "quarter", label: "Triwulan (TW I - IV)" },
                { value: "semester", label: "Semester (I - II)" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setGroupBy(opt.value)}
                className={`min-h-[40px] px-3 py-1.5 rounded-md text-xs font-semibold border cursor-pointer ${
                  groupBy === opt.value
                    ? "bg-[#10243E] text-white border-[#10243E]"
                    : "bg-white text-[#111827] border-[#64748B]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        ) : null}
      </section>

      {/* Judul Report Aktif */}
      <div className="bg-white border border-[#CBD5E1] rounded-lg p-5">
        <p className="text-xs font-bold text-[#9A4A06]">REPORT {currentCatalog.number}</p>
        <h2 className="mt-0.5 text-lg font-bold text-[#10243E]">{currentCatalog.title}</h2>
        <p className="mt-1 text-sm text-[#475569]">{currentCatalog.description}</p>
      </div>

      {/* Konten Report */}
      {loading || (!error && !reportData) ? (
        <LoadingState message={`Menyiapkan ${currentCatalog.title}...`} />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchReport} />
      ) : !reportData ? null : (
        <div className="space-y-5">
          {activeTab === "ikm-summary" && <Report1View data={reportData as Report1Data} />}
          {activeTab === "element-analysis" && <Report2View data={reportData as Report2Data} />}
          {activeTab === "unit-comparison" && <Report3View data={reportData as Report3Data} />}
          {activeTab === "periodic-trend" && <Report4View data={reportData as Report4Data} />}
          {activeTab === "demographics" && <Report5View data={reportData as Report5Data} />}
          {activeTab === "feedback-followup" && <Report6View data={reportData as Report6Data} />}
          {activeTab === "raw-data" && <Report7View data={reportData as Report7Data} />}
        </div>
      )}
    </div>
  );
}

/* ============================================================
   VIEW REPORT 1: Rekapitulasi IKM & Nilai Mutu
   ============================================================ */
function Report1View({ data }: { data: Report1Data }) {
  if (data.meta.totalRespondents === 0) {
    return (
      <EmptyState
        title="Belum ada data respon untuk filter ini"
        description="Ubah filter periode/unit layanan atau kumpulkan respon survei terlebih dahulu."
      />
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-[#10243E] text-white rounded-lg p-5 border-b-[3px] border-[#FBBF24]">
          <p className="text-xs text-[#E2E8F0]">Nilai IKM (Skala 25 - 100)</p>
          <p className="mt-1 text-3xl font-bold tabular-nums">
            {formatDecimalId(data.summary.ikmScore, 2)}
          </p>
          <div className="mt-2">
            <MutuBadge grade={data.summary.mutu?.grade} label={data.summary.mutu?.label} />
          </div>
        </div>
        <div className="bg-white border border-[#CBD5E1] rounded-lg p-5">
          <p className="text-xs text-[#475569]">Total Responden Valid</p>
          <p className="mt-1 text-2xl font-bold text-[#10243E] tabular-nums">
            {data.meta.totalRespondents}
          </p>
          <p className="mt-1 text-xs text-[#475569]">{data.summary.elementCount} unsur dinilai</p>
        </div>
        <div className="bg-white border border-[#CBD5E1] rounded-lg p-5">
          <p className="text-xs text-[#475569]">NRR Tertimbang</p>
          <p className="mt-1 text-2xl font-bold text-[#10243E] tabular-nums">
            {formatDecimalId(data.summary.nrrWeightedTotal, 4)}
          </p>
          <p className="mt-1 text-xs text-[#475569]">
            NRR rata-rata: {formatDecimalId(data.summary.nrrAverage, 4)}
          </p>
        </div>
        <div className="bg-white border border-[#CBD5E1] rounded-lg p-5">
          <p className="text-xs text-[#475569]">Unsur Tertinggi &amp; Terendah</p>
          <p className="mt-1 text-sm font-bold text-[#065F46]">
            Tertinggi: {data.strongestElement?.elementCode} (
            {formatDecimalId(data.strongestElement?.convertedScore ?? 0, 2)})
          </p>
          <p className="mt-1 text-sm font-bold text-[#B91C1C]">
            Terendah: {data.weakestElement?.elementCode} (
            {formatDecimalId(data.weakestElement?.convertedScore ?? 0, 2)})
          </p>
        </div>
      </div>

      <section className="bg-white border border-[#CBD5E1] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead className="bg-[#10243E] text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Kode</th>
                <th className="px-4 py-3 font-semibold">Unsur Pelayanan</th>
                <th className="px-4 py-3 font-semibold text-right">Responden</th>
                <th className="px-4 py-3 font-semibold text-right">NRR</th>
                <th className="px-4 py-3 font-semibold text-right">Bobot</th>
                <th className="px-4 py-3 font-semibold text-right">NRR Tertimbang</th>
                <th className="px-4 py-3 font-semibold text-right">Konversi</th>
                <th className="px-4 py-3 font-semibold">Mutu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#CBD5E1]">
              {data.elements.map((el) => (
                <tr key={el.elementCode} className="hover:bg-[#F5F7FA]">
                  <td className="px-4 py-3 font-bold text-[#10243E]">{el.elementCode}</td>
                  <td className="px-4 py-3 font-medium text-[#111827]">{el.elementName}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{el.responseCount}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatDecimalId(el.nrr, 3)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {formatDecimalId(el.weight, 4)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {formatDecimalId(el.nrrWeighted, 4)}
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-[#10243E] tabular-nums">
                    {formatDecimalId(el.convertedScore, 2)}
                  </td>
                  <td className="px-4 py-3">
                    <MutuBadge grade={el.mutu?.grade} compact />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

/* ============================================================
   VIEW REPORT 2: Analisis per Unsur Pelayanan
   ============================================================ */
function Report2View({ data }: { data: Report2Data }) {
  if (data.meta.totalRespondents === 0) {
    return (
      <EmptyState
        title="Belum ada data analisis unsur"
        description="Pilih periode atau survei lain yang sudah memiliki responden valid."
      />
    );
  }

  return (
    <>
      <section className="bg-white border border-[#CBD5E1] rounded-lg p-5">
        <h3 className="text-base font-bold text-[#10243E]">
          Unsur pelayanan mana yang skornya paling tinggi dan paling rendah?
        </h3>
        <p className="text-xs text-[#475569] mt-0.5 mb-4">
          Nilai konversi per unsur (skala 25 - 100). Garis standar Mutu B mulai dari 76,61 dan Mutu A mulai 88,31.
        </p>
        <VerticalElementChart
          items={data.elements.map((el) => ({
            code: el.elementCode,
            name: el.elementName,
            score: el.convertedScore,
            nrr: el.nrr,
            responseCount: el.responseCount,
          }))}
        />
      </section>

      <section className="bg-white border border-[#CBD5E1] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#CBD5E1]">
          <h3 className="text-base font-bold text-[#10243E]">
            Distribusi Jawaban (Skala 1 - 4) &amp; Peringkat Unsur
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead className="bg-[#10243E] text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Rank</th>
                <th className="px-4 py-3 font-semibold">Unsur</th>
                <th className="px-4 py-3 font-semibold text-right">Skor 1</th>
                <th className="px-4 py-3 font-semibold text-right">Skor 2</th>
                <th className="px-4 py-3 font-semibold text-right">Skor 3</th>
                <th className="px-4 py-3 font-semibold text-right">Skor 4</th>
                <th className="px-4 py-3 font-semibold text-right">Konversi</th>
                <th className="px-4 py-3 font-semibold">Mutu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#CBD5E1]">
              {data.rankedElements.map((el) => (
                <tr key={el.elementCode} className="hover:bg-[#F5F7FA]">
                  <td className="px-4 py-3 font-bold tabular-nums">#{el.rank}</td>
                  <td className="px-4 py-3">
                    <span className="font-bold text-[#10243E] mr-1.5">{el.elementCode}</span>
                    <span className="text-[#111827]">{el.elementName}</span>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {el.distribution.score1} ({el.distribution.pct1}%)
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {el.distribution.score2} ({el.distribution.pct2}%)
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {el.distribution.score3} ({el.distribution.pct3}%)
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {el.distribution.score4} ({el.distribution.pct4}%)
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-[#10243E] tabular-nums">
                    {formatDecimalId(el.convertedScore, 2)}
                  </td>
                  <td className="px-4 py-3">
                    <MutuBadge grade={el.mutu?.grade} compact />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

/* ============================================================
   VIEW REPORT 3: Perbandingan & Peringkat Unit Layanan
   ============================================================ */
function Report3View({ data }: { data: Report3Data }) {
  return (
    <>
      <section className="bg-white border border-[#CBD5E1] rounded-lg p-5">
        <h3 className="text-base font-bold text-[#10243E]">
          Bagaimana peringkat kinerja antar unit layanan Satker?
        </h3>
        <p className="text-xs text-[#475569] mt-0.5 mb-4">
          Rata-rata IKM gabungan Satker:{" "}
          <strong className="text-[#10243E] tabular-nums">
            {formatDecimalId(data.satkerIkmAverage, 2)}
          </strong>
        </p>
        <HorizontalRankingChart
          barColor="#9A4A06"
          items={data.units.map((u) => ({
            id: u.unitId,
            code: u.unitCode,
            label: `#${u.rank} ${u.unitName}`,
            score: u.ikmScore,
            sublabel: `(${u.respondentCount} responden)`,
          }))}
        />
      </section>

      <section className="bg-white border border-[#CBD5E1] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead className="bg-[#10243E] text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Peringkat</th>
                <th className="px-4 py-3 font-semibold">Unit Layanan</th>
                <th className="px-4 py-3 font-semibold text-right">Responden</th>
                <th className="px-4 py-3 font-semibold text-right">NRR</th>
                <th className="px-4 py-3 font-semibold text-right">Nilai IKM</th>
                <th className="px-4 py-3 font-semibold">Mutu</th>
                <th className="px-4 py-3 font-semibold text-right">Selisih dr Satker</th>
                <th className="px-4 py-3 font-semibold">Unsur Terlemah</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#CBD5E1]">
              {data.units.map((u) => (
                <tr key={u.unitId} className="hover:bg-[#F5F7FA]">
                  <td className="px-4 py-3 font-bold tabular-nums">#{u.rank}</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[#111827]">{u.unitName}</p>
                    <p className="text-xs text-[#475569]">{u.unitCode}</p>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{u.respondentCount}</td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {u.respondentCount > 0 ? formatDecimalId(u.nrrAverage, 3) : "-"}
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-[#10243E] tabular-nums">
                    {u.respondentCount > 0 ? formatDecimalId(u.ikmScore, 2) : "-"}
                  </td>
                  <td className="px-4 py-3">
                    <MutuBadge grade={u.mutu?.grade} label={u.mutu?.label} compact />
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {u.gapFromSatkerAvg === null ? (
                      "-"
                    ) : (
                      <span
                        className={
                          u.gapFromSatkerAvg >= 0
                            ? "font-semibold text-[#065F46]"
                            : "font-semibold text-[#B91C1C]"
                        }
                      >
                        {u.gapFromSatkerAvg >= 0 ? "+" : ""}
                        {formatDecimalId(u.gapFromSatkerAvg, 2)}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#475569]">
                    {u.weakestElementCode
                      ? `${u.weakestElementCode} (${formatDecimalId(u.weakestElementScore ?? 0, 2)})`
                      : "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

/* ============================================================
   VIEW REPORT 4: Tren Kinerja Periodik
   ============================================================ */
function Report4View({ data }: { data: Report4Data }) {
  if (data.series.length === 0) {
    return (
      <EmptyState
        title="Belum ada data deret waktu pada filter ini"
        description="Pilih opsi Seluruh Periode atau perluas rentang tanggal untuk melihat tren kinerja."
      />
    );
  }

  return (
    <>
      <section className="bg-white border border-[#CBD5E1] rounded-lg p-5">
        <h3 className="text-base font-bold text-[#10243E]">
          Apakah skor kepuasan masyarakat meningkat dari periode ke periode?
        </h3>
        <p className="text-xs text-[#475569] mt-0.5 mb-4">
          Grafik pergerakan Nilai IKM berdasarkan pengelompokan waktu yang dipilih.
        </p>
        <TrendLineChart points={data.series} />
      </section>

      <section className="bg-white border border-[#CBD5E1] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead className="bg-[#10243E] text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Periode</th>
                <th className="px-4 py-3 font-semibold text-right">Responden</th>
                <th className="px-4 py-3 font-semibold text-right">NRR</th>
                <th className="px-4 py-3 font-semibold text-right">Nilai IKM</th>
                <th className="px-4 py-3 font-semibold">Mutu</th>
                <th className="px-4 py-3 font-semibold text-right">Perubahan (Delta)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#CBD5E1]">
              {data.series.map((row) => (
                <tr key={row.bucketKey} className="hover:bg-[#F5F7FA]">
                  <td className="px-4 py-3 font-semibold text-[#111827]">{row.label}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{row.respondentCount}</td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {formatDecimalId(row.nrrAverage, 3)}
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-[#10243E] tabular-nums">
                    {formatDecimalId(row.ikmScore, 2)}
                  </td>
                  <td className="px-4 py-3">
                    <MutuBadge grade={row.mutu?.grade} compact />
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {row.deltaFromPrevious === null ? (
                      <span className="text-xs text-[#475569]">Periode dasar</span>
                    ) : (
                      <span
                        className={
                          row.deltaFromPrevious >= 0
                            ? "font-semibold text-[#065F46]"
                            : "font-semibold text-[#B91C1C]"
                        }
                      >
                        {row.deltaFromPrevious >= 0 ? "+" : ""}
                        {formatDecimalId(row.deltaFromPrevious, 2)} poin
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

/* ============================================================
   VIEW REPORT 5: Demografi & Sebaran Responden
   ============================================================ */
function Report5View({ data }: { data: Report5Data }) {
  const blocks = [
    { title: "Jenis Kelamin", rows: data.byGender },
    { title: "Kelompok Usia", rows: data.byAgeGroup },
    { title: "Pendidikan Terakhir", rows: data.byEducation },
    { title: "Pekerjaan Utama", rows: data.byOccupation },
    { title: "Kanal Pengisian", rows: data.byChannel },
    { title: "Sebaran per Unit Layanan", rows: data.byServiceUnit },
  ];

  return (
    <>
      <section className="bg-white border border-[#CBD5E1] rounded-lg p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[#10243E]">
              Capaian Target Sampel Responden
            </h3>
            <p className="text-xs text-[#475569]">
              Tercapai {data.targetProgress.actual} dari target {data.targetProgress.target} responden
            </p>
          </div>
          <p className="text-2xl font-bold text-[#10243E] tabular-nums">
            {formatDecimalId(data.targetProgress.percentage, 1)}%
          </p>
        </div>
        <div className="mt-3 h-3 w-full rounded bg-[#EEF2F6] overflow-hidden">
          <div
            className="h-full bg-[#10243E]"
            style={{ width: `${Math.min(100, data.targetProgress.percentage)}%` }}
          />
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {blocks.map((block) => (
          <section
            key={block.title}
            className="bg-white border border-[#CBD5E1] rounded-lg p-5 space-y-3"
          >
            <h3 className="text-sm font-bold text-[#10243E]">{block.title}</h3>
            <ul className="space-y-2.5">
              {block.rows.map((item) => (
                <li key={item.key} className="space-y-1">
                  <div className="flex justify-between gap-2 text-xs sm:text-sm">
                    <span className="text-[#111827] font-medium">{item.label}</span>
                    <span className="font-semibold text-[#10243E] tabular-nums">
                      {item.count} ({formatDecimalId(item.percentage, 1)}%)
                    </span>
                  </div>
                  <div className="h-2 rounded bg-[#EEF2F6] overflow-hidden">
                    <div
                      className="h-full bg-[#9A4A06]"
                      style={{ width: `${Math.min(100, item.percentage)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}

/* ============================================================
   VIEW REPORT 6: Kritik, Saran & Tindak Lanjut
   ============================================================ */
function Report6View({ data }: { data: Report6Data }) {
  return (
    <>
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-white border border-[#CBD5E1] rounded-lg p-4">
          <p className="text-xs text-[#475569]">Total Masukan</p>
          <p className="mt-1 text-2xl font-bold text-[#10243E] tabular-nums">
            {data.counts.total}
          </p>
        </div>
        <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-lg p-4">
          <p className="text-xs text-[#B91C1C]">Status Baru</p>
          <p className="mt-1 text-2xl font-bold text-[#B91C1C] tabular-nums">
            {data.counts.baru}
          </p>
        </div>
        <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg p-4">
          <p className="text-xs text-[#92400E]">Sedang Diproses</p>
          <p className="mt-1 text-2xl font-bold text-[#92400E] tabular-nums">
            {data.counts.diproses}
          </p>
        </div>
        <div className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg p-4">
          <p className="text-xs text-[#065F46]">Selesai Ditindaklanjuti</p>
          <p className="mt-1 text-2xl font-bold text-[#065F46] tabular-nums">
            {data.counts.selesai}
          </p>
        </div>
        <div className="col-span-2 lg:col-span-1 bg-[#10243E] text-white rounded-lg p-4">
          <p className="text-xs text-[#E2E8F0]">Rasio Penyelesaian</p>
          <p className="mt-1 text-2xl font-bold text-[#FBBF24] tabular-nums">
            {formatDecimalId(data.counts.completionRate, 1)}%
          </p>
        </div>
      </div>

      {data.items.length === 0 ? (
        <EmptyState
          title="Belum ada kritik, saran, atau pengaduan"
          description="Masukan yang dikirim masyarakat melalui formulir survei akan otomatis tampil di laporan ini."
        />
      ) : (
        <section className="bg-white border border-[#CBD5E1] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="bg-[#10243E] text-white">
                <tr>
                  <th className="px-4 py-3 font-semibold">Tanggal &amp; Ref</th>
                  <th className="px-4 py-3 font-semibold">Unit Layanan</th>
                  <th className="px-4 py-3 font-semibold">Masukan Masyarakat</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Realisasi Tindak Lanjut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#CBD5E1]">
                {data.items.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F5F7FA] align-top">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="font-semibold text-[#111827]">{formatDateId(item.submittedAt)}</p>
                      <p className="text-xs text-[#475569] tabular-nums">{item.referenceCode}</p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="font-semibold text-[#10243E]">{item.serviceUnitName}</p>
                      <p className="text-xs text-[#475569]">{item.categoryLabel}</p>
                    </td>
                    <td className="px-4 py-3 text-[#111827] max-w-md">{item.feedbackText}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <FollowUpStatusBadge status={item.status} />
                    </td>
                    <td className="px-4 py-3 text-[#475569] max-w-md">
                      <p>{item.actionNotes || "Belum ada catatan tindak lanjut."}</p>
                      {item.handledByName ? (
                        <p className="mt-1 text-xs text-[#475569]">
                          Penangan: {item.handledByName}
                        </p>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}

/* ============================================================
   VIEW REPORT 7 (BONUS): Data Mentah / Raw Data
   ============================================================ */
function Report7View({ data }: { data: Report7Data }) {
  if (data.rows.length === 0) {
    return (
      <EmptyState
        title="Belum ada baris data mentah"
        description="Ubah filter survei atau periode untuk menampilkan matriks jawaban responden."
      />
    );
  }

  return (
    <section className="bg-white border border-[#CBD5E1] rounded-lg overflow-hidden">
      <div className="px-5 py-3.5 border-b border-[#CBD5E1] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <p className="text-sm font-semibold text-[#10243E] tabular-nums">
          Menampilkan {Math.min(50, data.rows.length)} dari {data.rows.length} baris responden valid
        </p>
        <p className="text-xs text-[#475569]">
          Gunakan tombol Unduh Excel (.xlsx) atau CSV di atas untuk mengambil seluruh baris lengkap.
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left border-collapse">
          <thead className="bg-[#10243E] text-white">
            <tr>
              <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Kode Ref</th>
              <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Tanggal</th>
              <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Unit</th>
              <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Gender</th>
              <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Usia</th>
              {data.elementColumns.map((col) => (
                <th key={col.code} className="px-2.5 py-2.5 font-semibold text-center">
                  {col.code}
                </th>
              ))}
              <th className="px-3 py-2.5 font-semibold text-right whitespace-nowrap">Rata2</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#CBD5E1]">
            {data.rows.slice(0, 50).map((row) => (
              <tr key={row.referenceCode} className="hover:bg-[#F5F7FA]">
                <td className="px-3 py-2 font-semibold text-[#10243E] whitespace-nowrap tabular-nums">
                  {row.referenceCode}
                </td>
                <td className="px-3 py-2 whitespace-nowrap">{formatDateId(row.submittedAt)}</td>
                <td className="px-3 py-2 whitespace-nowrap">{row.serviceUnitCode}</td>
                <td className="px-3 py-2 whitespace-nowrap">{row.gender}</td>
                <td className="px-3 py-2 whitespace-nowrap">{row.ageGroup}</td>
                {data.elementColumns.map((col) => (
                  <td key={col.code} className="px-2.5 py-2 text-center tabular-nums">
                    {row.scores[col.code] ?? "-"}
                  </td>
                ))}
                <td className="px-3 py-2 text-right font-bold text-[#10243E] tabular-nums">
                  {formatDecimalId(row.averageScore, 2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
