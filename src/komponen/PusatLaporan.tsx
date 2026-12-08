"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  REPORT_CATALOG,
  ReportTypeId,
  formatDateId,
  formatDecimalId,
} from "@/pustaka/konstanta";
import type {
  Report1Data,
  Report2Data,
  Report3Data,
  Report4Data,
  Report5Data,
  Report6Data,
  Report7Data,
  ReportMeta,
} from "@/pustaka/analitik/laporan";
import { BrandMark } from "@/komponen/LogoSatker";
import { getElementRecommendation } from "@/pustaka/analitik/rekomendasi";
import { FollowUpStatusBadge, MutuBadge } from "@/komponen/LencanaStatus";
import { EmptyState, ErrorState, LoadingState } from "@/komponen/TampilanStatus";
import { IconAlert, IconDownload, IconPrinter } from "@/komponen/Ikon";
import {
  HorizontalRankingChart,
  TrendLineChart,
  VerticalElementChart,
} from "@/komponen/GrafikSurvei";

interface FilterOptions {
  surveys: { id: string; code: string; title: string }[];
  periods: { id: string; name: string; isActive: boolean }[];
  units: { id: string; code: string; name: string }[];
  satker: {
    namaSatker: string;
    kopBaris1: string;
    kopBaris2: string;
    alamat: string;
    telepon: string;
    email: string;
    logoPath: string | null;
    namaPimpinan: string;
    pangkatNrpPimpinan: string;
    jabatanPimpinan: string;
  };
}

function getReportMeta(data: unknown): ReportMeta | null {
  if (data && typeof data === "object" && "meta" in data) {
    return (data as { meta: ReportMeta }).meta;
  }
  return null;
}

const SCORE_PILL_STYLE: Record<number, string> = {
  1: "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]",
  2: "bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]",
  3: "bg-[#EFF6FF] text-[#1E40AF] border-[#BFDBFE]",
  4: "bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]",
};

export function ReportsCenterClient({ options }: { options: FilterOptions }) {
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get("tab") as ReportTypeId) || "ikm-summary";
  const validInitial = REPORT_CATALOG.some((r) => r.id === initialTab)
    ? initialTab
    : "ikm-summary";

  const defaultSurveyId = options.surveys[0]?.id ?? "";

  const [activeTab, setActiveTab] = useState<ReportTypeId>(validInitial);
  const tabRefs = useRef<Partial<Record<ReportTypeId, HTMLButtonElement | null>>>({});

  const selectTab = useCallback((nextTab: ReportTypeId) => {
    setActiveTab((prev) => {
      if (prev === nextTab) return prev;
      setReportState(null);
      setLoading(true);
      setError(null);
      return nextTab;
    });
  }, []);

  // Sinkronkan tab saat berpindah lewat URL query (misal dari Ctrl+K atau tautan dashboard)
  useEffect(() => {
    const paramTab = searchParams.get("tab") as ReportTypeId | null;
    if (paramTab && REPORT_CATALOG.some((r) => r.id === paramTab) && paramTab !== activeTab) {
      selectTab(paramTab);
    }
  }, [searchParams, activeTab, selectTab]);

  // Gulir otomatis tab aktif ke area terlihat pada layar kecil
  useEffect(() => {
    const el = tabRefs.current[activeTab];
    if (el && typeof el.scrollIntoView === "function") {
      el.scrollIntoView({ inline: "nearest", block: "nearest", behavior: "smooth" });
    }
  }, [activeTab]);
  const [surveyId, setSurveyId] = useState(defaultSurveyId);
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

  const invalidDateRange = Boolean(dateFrom && dateTo && dateFrom > dateTo);

  const activeFilterCount =
    (periodId !== "ALL" ? 1 : 0) +
    (serviceUnitId !== "ALL" && activeTab !== "unit-comparison" ? 1 : 0) +
    (dateFrom ? 1 : 0) +
    (dateTo ? 1 : 0);

  const hasCustomFilter = activeFilterCount > 0 || surveyId !== defaultSurveyId;

  function handleResetFilters() {
    setSurveyId(defaultSurveyId);
    setPeriodId("ALL");
    setServiceUnitId("ALL");
    setDateFrom("");
    setDateTo("");
    setGroupBy("quarter");
  }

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
    if (invalidDateRange) {
      setLoading(false);
      return;
    }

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
          window.location.assign("/admin/masuk");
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
  }, [activeTab, buildQueryString, reloadTick, invalidDateRange]);

  const fetchReport = useCallback(() => {
    setReloadTick((t) => t + 1);
  }, []);

  const reportData = reportState && reportState.tab === activeTab ? reportState.data : null;
  const meta = getReportMeta(reportData);

  const currentCatalog = REPORT_CATALOG.find((r) => r.id === activeTab)!;
  const pdfUrl = `/api/admin/reports/${activeTab}/export?${buildQueryString({ format: "pdf" })}`;
  const bundlePdfUrl = `/api/admin/reports/complete-bundle/export?${buildQueryString()}`;
  const excelUrl = `/api/admin/reports/${activeTab}/export?${buildQueryString({ format: "xlsx" })}`;
  const csvUrl = `/api/admin/reports/raw-data/export?${buildQueryString({ format: "csv" })}`;

  const selectedSurveyLabel =
    options.surveys.find((s) => s.id === surveyId)?.title ?? "Survei Aktif";
  const selectedPeriodLabel =
    periodId === "ALL"
      ? "Seluruh Periode"
      : options.periods.find((p) => p.id === periodId)?.name ?? "Periode Dipilih";
  const selectedUnitLabel =
    activeTab === "unit-comparison" || serviceUnitId === "ALL"
      ? "Seluruh Unit Layanan"
      : options.units.find((u) => u.id === serviceUnitId)?.name ?? "Unit Dipilih";

  const todayFormatted = formatDateId(new Date());
  const contactSegments = [
    options.satker.alamat?.trim(),
    options.satker.telepon?.trim() && options.satker.telepon.trim() !== "(0000) 000000"
      ? `Telp. ${options.satker.telepon.trim()}`
      : null,
    options.satker.email?.trim() && options.satker.email.trim() !== "-"
      ? `Email: ${options.satker.email.trim()}`
      : null,
  ].filter(Boolean);

  return (
    <div className="space-y-5">
      {/* Header Eksekutif & Bilah Aksi Ekspor Resmi */}
      <section className="bg-[#10243E] text-white rounded-lg border-b-[3px] border-[#FBBF24] p-5 sm:p-6 space-y-4 no-print">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[11px] sm:text-xs font-bold tracking-wider text-[#FBBF24]">
              PUSAT ANALISIS &amp; EVALUASI (ANEV) RESMI
            </p>
            <h1 className="text-xl sm:text-2xl font-bold text-white leading-snug">
              Pusat 6+ Laporan Pelayanan Masyarakat
            </h1>
            <p className="text-xs sm:text-sm text-[#E2E8F0]">
              {options.satker.namaSatker} | Standar SKM PermenPANRB Nomor 14 Tahun 2017
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={bundlePdfUrl}
              className="focus-on-dark inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-md bg-[#FBBF24] text-[#10243E] text-sm font-bold hover:bg-[#F59E0B] transition-colors"
            >
              <IconDownload className="w-4 h-4 shrink-0" />
              <span>PDF Gabungan Anev (1-6)</span>
            </a>
            <a
              href={pdfUrl}
              className="focus-on-dark inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-md bg-white text-[#10243E] text-sm font-semibold hover:bg-[#EEF2F6] transition-colors"
            >
              <IconDownload className="w-4 h-4 shrink-0" />
              <span>PDF Laporan Ini</span>
            </a>
            <a
              href={excelUrl}
              className="focus-on-dark inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-md bg-[#1A365D] border border-white/30 text-white text-sm font-semibold hover:bg-white/15 transition-colors"
            >
              <IconDownload className="w-4 h-4 shrink-0" />
              <span>Excel (.xlsx)</span>
            </a>
            {activeTab === "raw-data" ? (
              <a
                href={csvUrl}
                className="focus-on-dark inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-md bg-[#1A365D] border border-white/30 text-white text-sm font-semibold hover:bg-white/15 transition-colors"
              >
                <IconDownload className="w-4 h-4 shrink-0" />
                <span>CSV</span>
              </a>
            ) : null}
            <button
              type="button"
              onClick={() => window.print()}
              className="focus-on-dark inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-md bg-[#1A365D] border border-white/30 text-white text-sm font-semibold hover:bg-white/15 transition-colors cursor-pointer"
            >
              <IconPrinter className="w-4 h-4 shrink-0" />
              <span>Cetak Lembar</span>
            </button>
          </div>
        </div>
      </section>

      {/* Tab Navigasi 7 Laporan Bernomor */}
      <nav
        aria-label="Pilihan Jenis Laporan"
        className="bg-white border border-[#CBD5E1] rounded-lg p-2 no-print"
      >
        <div role="tablist" aria-label="Daftar 7 Laporan" className="flex gap-1.5 overflow-x-auto pb-0.5">
          {REPORT_CATALOG.map((rep, idx) => {
            const active = rep.id === activeTab;
            return (
              <button
                key={rep.id}
                ref={(el) => {
                  tabRefs.current[rep.id] = el;
                }}
                type="button"
                role="tab"
                id={`tab-${rep.id}`}
                aria-selected={active}
                aria-controls="panel-dokumen-laporan"
                tabIndex={active ? 0 : -1}
                onClick={() => selectTab(rep.id)}
                onKeyDown={(e) => {
                  let targetIdx: number | null = null;
                  if (e.key === "ArrowRight") targetIdx = (idx + 1) % REPORT_CATALOG.length;
                  else if (e.key === "ArrowLeft")
                    targetIdx = (idx - 1 + REPORT_CATALOG.length) % REPORT_CATALOG.length;
                  else if (e.key === "Home") targetIdx = 0;
                  else if (e.key === "End") targetIdx = REPORT_CATALOG.length - 1;

                  if (targetIdx !== null) {
                    e.preventDefault();
                    const nextRep = REPORT_CATALOG[targetIdx];
                    selectTab(nextRep.id);
                    tabRefs.current[nextRep.id]?.focus();
                  }
                }}
                className={`inline-flex items-center gap-2 min-h-[44px] px-3 py-2 rounded-md text-xs sm:text-sm font-semibold border whitespace-nowrap transition-all duration-150 active:scale-[0.985] cursor-pointer ${active
                    ? "bg-[#10243E] text-white border-[#10243E]"
                    : "bg-white text-[#111827] border-transparent hover:bg-[#F5F7FA] hover:border-[#CBD5E1]"
                  }`}
              >
                <span
                  className={`inline-flex items-center justify-center w-6 h-6 rounded text-[11px] font-bold tabular-nums transition-colors ${active ? "bg-[#FBBF24] text-[#10243E]" : "bg-[#EEF2F6] text-[#10243E]"
                    }`}
                >
                  0{rep.number}
                </span>
                <span>{rep.shortTitle}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Panel Parameter Input Laporan */}
      <section className="bg-white border border-[#CBD5E1] rounded-lg overflow-hidden no-print">
        <div className="bg-[#F5F7FA] border-b border-[#CBD5E1] px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h2 className="text-sm font-bold text-[#10243E]">Parameter Input Laporan</h2>
            {activeFilterCount > 0 ? (
              <span className="inline-flex items-center px-2 py-0.5 rounded bg-[#10243E] text-white text-[11px] font-semibold tabular-nums">
                {activeFilterCount} filter aktif
              </span>
            ) : (
              <span className="text-xs text-[#475569]">Menampilkan cakupan penuh</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {hasCustomFilter ? (
              <button
                type="button"
                onClick={handleResetFilters}
                className="min-h-[38px] px-3 py-1.5 rounded-md border border-[#CBD5E1] bg-white text-xs font-semibold text-[#475569] hover:border-[#10243E] hover:text-[#10243E] cursor-pointer"
              >
                Reset Filter
              </button>
            ) : null}
            <button
              type="button"
              onClick={fetchReport}
              disabled={loading || invalidDateRange}
              className="min-h-[38px] px-3 py-1.5 rounded-md border border-[#10243E] bg-white text-xs font-semibold text-[#10243E] hover:bg-[#10243E] hover:text-white transition-colors cursor-pointer disabled:opacity-50"
            >
              {loading ? "Memuat..." : "Muat Ulang Data"}
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            <div>
              <label
                htmlFor="rep-survey"
                className="block text-xs font-semibold text-[#10243E] mb-1.5"
              >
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
              <label
                htmlFor="rep-period"
                className="block text-xs font-semibold text-[#10243E] mb-1.5"
              >
                Periode Penilaian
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
                    {p.isActive ? " (Aktif)" : ""}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="rep-unit"
                className="block text-xs font-semibold text-[#10243E] mb-1.5"
              >
                Unit Layanan
              </label>
              <select
                id="rep-unit"
                value={activeTab === "unit-comparison" ? "ALL" : serviceUnitId}
                disabled={activeTab === "unit-comparison"}
                onChange={(e) => setServiceUnitId(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] bg-white text-sm text-[#111827] disabled:bg-[#EEF2F6] disabled:text-[#475569] disabled:border-[#CBD5E1]"
              >
                <option value="ALL">Seluruh Unit Layanan</option>
                {options.units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
              {activeTab === "unit-comparison" ? (
                <p className="mt-1 text-[11px] text-[#475569]">
                  Otomatis menampilkan seluruh unit untuk pemeringkatan.
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="rep-from"
                className="block text-xs font-semibold text-[#10243E] mb-1.5"
              >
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
              <label
                htmlFor="rep-to"
                className="block text-xs font-semibold text-[#10243E] mb-1.5"
              >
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

          {invalidDateRange ? (
            <div
              role="alert"
              className="bg-[#FEF2F2] border border-[#FECACA] rounded-md px-3.5 py-2.5 flex items-center gap-2 text-xs sm:text-sm text-[#B91C1C] font-medium anim-panel-enter"
            >
              <IconAlert className="w-4 h-4 shrink-0" />
              <span>
                Tanggal awal melebihi tanggal akhir. Sesuaikan rentang tanggal agar data laporan dapat dimuat.
              </span>
            </div>
          ) : null}

          {activeTab === "periodic-trend" ? (
            <div className="pt-3 border-t border-[#EEF2F6] flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[#10243E]">
                Interval Pengelompokan Tren:
              </span>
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
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${groupBy === opt.value
                      ? "bg-[#10243E] text-white border-[#10243E]"
                      : "bg-white text-[#111827] border-[#CBD5E1] hover:border-[#10243E]"
                    }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          ) : null}

          {/* Ringkasan Parameter Output */}
          <div className="pt-3 border-t border-[#EEF2F6] flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#475569]">
            <span className="font-semibold text-[#10243E]">Cakupan Output Aktif:</span>
            <span>
              Survei: <strong className="text-[#111827]">{selectedSurveyLabel}</strong>
            </span>
            <span>
              Periode: <strong className="text-[#111827]">{selectedPeriodLabel}</strong>
            </span>
            <span>
              Unit: <strong className="text-[#111827]">{selectedUnitLabel}</strong>
            </span>
            {dateFrom || dateTo ? (
              <span>
                Rentang:{" "}
                <strong className="text-[#111827]">
                  {dateFrom ? formatDateId(dateFrom) : "Awal"} s.d.{" "}
                  {dateTo ? formatDateId(dateTo) : "Sekarang"}
                </strong>
              </span>
            ) : null}
          </div>
        </div>
      </section>

      {/* Lembar Pratinjau & Cetak Dokumen Resmi */}
      <article className="bg-white border border-[#CBD5E1] rounded-lg overflow-hidden print:border-0 print:rounded-none">
        {/* Kop Surat Resmi Instansi (Tampil di Layar & Cetak Browser) */}
        <header className="px-5 sm:px-8 pt-6 pb-4">
          <div className="flex items-center justify-between gap-4">
            <div className="shrink-0">
              <BrandMark
                logoPath={options.satker.logoPath}
                namaSatker={options.satker.namaSatker}
                size="md"
              />
            </div>
            <div className="flex-1 text-center min-w-0">
              <p className="text-xs sm:text-sm font-bold tracking-wide text-[#10243E] uppercase">
                {options.satker.kopBaris1}
              </p>
              <p className="text-xs sm:text-sm font-bold tracking-wide text-[#10243E] uppercase mt-0.5">
                {options.satker.kopBaris2}
              </p>
              {contactSegments.length > 0 ? (
                <p className="text-[11px] sm:text-xs text-[#475569] mt-1">
                  {contactSegments.join(" | ")}
                </p>
              ) : null}
            </div>
            <div className="hidden sm:block w-11 shrink-0" aria-hidden="true" />
          </div>

          {/* Garis Ganda Resmi Khas Kop Dinas */}
          <div className="mt-4 border-t-[3px] border-[#10243E] pt-[2px]">
            <div className="border-t border-[#10243E]" />
          </div>

          {/* Judul Dokumen Resmi */}
          <div className="mt-5 text-center space-y-1">
            <p className="text-[11px] font-bold tracking-wider text-[#9A4A06] uppercase">
              LAPORAN {currentCatalog.number} - EVALUASI KINERJA PELAYANAN PUBLIK
            </p>
            <h2 className="text-lg sm:text-xl font-bold text-[#10243E] uppercase">
              {currentCatalog.title}
            </h2>
            <p className="text-xs sm:text-sm text-[#475569] max-w-2xl mx-auto">
              {currentCatalog.description}
            </p>
          </div>

          {/* Grid Metadata Formal Dokumen */}
          <dl className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-[#CBD5E1] border border-[#CBD5E1] rounded-md overflow-hidden text-xs">
            <div className="bg-[#F5F7FA] px-3.5 py-2.5">
              <dt className="text-[#475569] font-medium">Instrumen Survei</dt>
              <dd className="mt-0.5 font-bold text-[#10243E] truncate">
                {meta?.survey.title ?? selectedSurveyLabel}
              </dd>
            </div>
            <div className="bg-[#F5F7FA] px-3.5 py-2.5">
              <dt className="text-[#475569] font-medium">Periode Penilaian</dt>
              <dd className="mt-0.5 font-bold text-[#10243E] truncate">
                {meta?.period?.name ?? selectedPeriodLabel}
              </dd>
            </div>
            <div className="bg-[#F5F7FA] px-3.5 py-2.5">
              <dt className="text-[#475569] font-medium">Unit Layanan</dt>
              <dd className="mt-0.5 font-bold text-[#10243E] truncate">
                {meta?.serviceUnit?.name ?? selectedUnitLabel}
              </dd>
            </div>
            <div className="bg-[#F5F7FA] px-3.5 py-2.5">
              <dt className="text-[#475569] font-medium">Responden Valid &amp; Tanggal</dt>
              <dd className="mt-0.5 font-bold text-[#10243E] tabular-nums">
                {meta ? `${meta.totalRespondents} orang` : "-"} | {todayFormatted}
              </dd>
            </div>
          </dl>

          {meta && meta.demoRespondents > 0 ? (
            <div className="mt-3 bg-[#FFFBEB] border border-[#FDE68A] rounded-md px-3.5 py-2 text-xs text-[#92400E]">
              <strong>Catatan Data Uji:</strong> Laporan ini masih mencakup{" "}
              <span className="font-bold tabular-nums">{meta.demoRespondents}</span> data simulasi pengujian sistem.
            </div>
          ) : null}
        </header>

        {/* Isi Utama Laporan */}
        <div
          id="panel-dokumen-laporan"
          role="tabpanel"
          aria-labelledby={`tab-${activeTab}`}
          className="px-5 sm:px-8 pb-6 space-y-6"
        >
          {invalidDateRange ? (
            <EmptyState
              title="Rentang tanggal tidak valid"
              description="Pastikan 'Dari Tanggal' lebih awal atau sama dengan 'Sampai Tanggal'."
            />
          ) : loading || (!error && !reportData) ? (
            <LoadingState message={`Menyusun dokumen ${currentCatalog.title}...`} />
          ) : error ? (
            <ErrorState message={error} onRetry={fetchReport} />
          ) : !reportData ? null : (
            <div key={activeTab} className="space-y-6 anim-panel-enter">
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

        {/* Blok Pengesahan / Tanda Tangan Pimpinan (Tampil Resmi di Layar & Cetak) */}
        {!loading && !error && reportData ? (
          <footer className="px-5 sm:px-8 py-6 border-t border-[#CBD5E1] bg-[#F5F7FA] print:bg-white print-break-avoid">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
              <div className="text-xs text-[#475569] space-y-1 max-w-md">
                <p className="font-bold text-[#10243E]">Keterangan Dokumen Resmi</p>
                <p>
                  Dihasilkan secara sistematis oleh aplikasi E-Survey Polri ({options.satker.namaSatker}).
                </p>
                <p>
                  Acuan metodologi: PermenPANRB Nomor 14 Tahun 2017 tentang Pedoman Penyusunan Survei Kepuasan Masyarakat.
                </p>
              </div>

              <div className="text-center sm:min-w-[260px] text-xs sm:text-sm text-[#111827]">
                <p className="text-xs text-[#475569]">Dicetak tanggal {todayFormatted}</p>
                <p className="mt-1 font-bold text-[#10243E] uppercase">
                  {options.satker.jabatanPimpinan || "KEPALA SATUAN KERJA"}
                </p>
                <div className="h-16" aria-hidden="true" />
                <p className="font-bold text-[#111827] underline underline-offset-4">
                  {options.satker.namaPimpinan}
                </p>
                {options.satker.pangkatNrpPimpinan ? (
                  <p className="mt-0.5 text-xs text-[#475569]">
                    {options.satker.pangkatNrpPimpinan}
                  </p>
                ) : null}
              </div>
            </div>
          </footer>
        ) : null}
      </article>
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
        description="Ubah filter periode atau unit layanan, atau kumpulkan respon survei terlebih dahulu."
      />
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#10243E] text-white rounded-lg p-5 border-b-[3px] border-[#FBBF24]">
          <p className="text-xs font-medium text-[#E2E8F0]">Nilai IKM (Skala 25 - 100)</p>
          <p className="mt-1.5 text-3xl sm:text-4xl font-bold tabular-nums">
            {formatDecimalId(data.summary.ikmScore, 2)}
          </p>
          <div className="mt-2.5">
            <MutuBadge grade={data.summary.mutu?.grade} label={data.summary.mutu?.label} />
          </div>
        </div>
        <div className="bg-[#F5F7FA] border border-[#CBD5E1] rounded-lg p-5">
          <p className="text-xs font-medium text-[#475569]">Total Responden Valid</p>
          <p className="mt-1.5 text-2xl sm:text-3xl font-bold text-[#10243E] tabular-nums">
            {data.meta.totalRespondents}
          </p>
          <p className="mt-1 text-xs text-[#475569]">{data.summary.elementCount} unsur pelayanan dinilai</p>
        </div>
        <div className="bg-[#F5F7FA] border border-[#CBD5E1] rounded-lg p-5">
          <p className="text-xs font-medium text-[#475569]">NRR Tertimbang</p>
          <p className="mt-1.5 text-2xl sm:text-3xl font-bold text-[#10243E] tabular-nums">
            {formatDecimalId(data.summary.nrrWeightedTotal, 4)}
          </p>
          <p className="mt-1 text-xs text-[#475569] tabular-nums">
            NRR rata-rata: {formatDecimalId(data.summary.nrrAverage, 4)}
          </p>
        </div>
        <div className="bg-[#F5F7FA] border border-[#CBD5E1] rounded-lg p-5 flex flex-col justify-between">
          <p className="text-xs font-medium text-[#475569]">Sorotan Unsur Pelayanan</p>
          <div className="mt-2 space-y-1.5 text-xs sm:text-sm">
            <p className="font-bold text-[#065F46] tabular-nums">
              Tertinggi: {data.strongestElement?.elementCode} (
              {formatDecimalId(data.strongestElement?.convertedScore ?? 0, 2)})
            </p>
            <p className="font-bold text-[#B91C1C] tabular-nums">
              Terendah: {data.weakestElement?.elementCode} (
              {formatDecimalId(data.weakestElement?.convertedScore ?? 0, 2)})
            </p>
          </div>
        </div>
      </div>

      {/* Tabel Rekapitulasi Unsur dengan Baris Total */}
      <section className="border border-[#CBD5E1] rounded-lg overflow-hidden">
        <div className="bg-[#F5F7FA] px-4 py-3 border-b border-[#CBD5E1] flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#10243E]">
            Rincian Nilai Rata-Rata (NRR) dan Konversi per Unsur Pelayanan
          </h3>
          <span className="text-xs text-[#475569]">
            Rumus: IKM = Total NRR Tertimbang x 25
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead className="bg-[#10243E] text-white text-xs">
              <tr>
                <th className="px-4 py-3 font-semibold text-center">Kode</th>
                <th className="px-4 py-3 font-semibold">Unsur Pelayanan</th>
                <th className="px-4 py-3 font-semibold text-right">Responden</th>
                <th className="px-4 py-3 font-semibold text-right">NRR</th>
                <th className="px-4 py-3 font-semibold text-right">Bobot</th>
                <th className="px-4 py-3 font-semibold text-right">NRR Tertimbang</th>
                <th className="px-4 py-3 font-semibold text-right">Konversi</th>
                <th className="px-4 py-3 font-semibold text-center">Mutu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#CBD5E1]">
              {data.elements.map((el, idx) => (
                <tr
                  key={el.elementCode}
                  className={idx % 2 === 1 ? "bg-[#F8FAFC] hover:bg-[#EEF2F6]" : "bg-white hover:bg-[#EEF2F6]"}
                >
                  <td className="px-4 py-3 font-bold text-[#10243E] text-center">{el.elementCode}</td>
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
                  <td className="px-4 py-3 text-center">
                    <MutuBadge grade={el.mutu?.grade} compact />
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-[#EEF2F6] border-t-2 border-[#10243E] font-bold text-[#10243E]">
                <td colSpan={3} className="px-4 py-3 text-xs sm:text-sm uppercase">
                  Total / Nilai IKM Satker
                </td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {formatDecimalId(data.summary.nrrAverage, 3)}
                </td>
                <td className="px-4 py-3 text-right tabular-nums">1,0000</td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {formatDecimalId(data.summary.nrrWeightedTotal, 4)}
                </td>
                <td className="px-4 py-3 text-right text-base tabular-nums">
                  {formatDecimalId(data.summary.ikmScore, 2)}
                </td>
                <td className="px-4 py-3 text-center">
                  <MutuBadge grade={data.summary.mutu?.grade} compact />
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      {/* Referensi Klasifikasi Mutu PermenPANRB 14/2017 */}
      <div className="bg-[#F5F7FA] border border-[#CBD5E1] rounded-md px-4 py-3">
        <p className="text-xs font-bold text-[#10243E] mb-2">
          Klasifikasi Mutu Pelayanan (PermenPANRB Nomor 14 Tahun 2017)
        </p>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
          <div className="bg-white border border-[#A7F3D0] rounded px-3 py-1.5 text-[#065F46] font-semibold">
            Mutu A (Sangat Baik): 88,31 - 100,00
          </div>
          <div className="bg-white border border-[#BFDBFE] rounded px-3 py-1.5 text-[#1E40AF] font-semibold">
            Mutu B (Baik): 76,61 - 88,30
          </div>
          <div className="bg-white border border-[#FDE68A] rounded px-3 py-1.5 text-[#92400E] font-semibold">
            Mutu C (Kurang Baik): 65,00 - 76,60
          </div>
          <div className="bg-white border border-[#FECACA] rounded px-3 py-1.5 text-[#B91C1C] font-semibold">
            Mutu D (Tidak Baik): 25,00 - 64,99
          </div>
        </div>
      </div>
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
      {data.priorityImprovements.length > 0 ? (
        <section className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg p-4 sm:p-5 space-y-3">
          <div>
            <p className="text-[11px] font-bold tracking-wider text-[#92400E] uppercase">
              Rekomendasi Tindak Lanjut Anev
            </p>
            <h3 className="text-sm sm:text-base font-bold text-[#10243E]">
              3 Unsur Prioritas Perbaikan (Skor Konversi Terendah)
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {data.priorityImprovements.map((el, idx) => {
              const rec = getElementRecommendation(
                el.elementCode,
                el.elementName,
                el.convertedScore
              );
              return (
                <div
                  key={el.elementCode}
                  className="bg-white border border-[#FDE68A] rounded-md p-3.5 flex flex-col justify-between gap-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#9A4A06]">
                        Prioritas {idx + 1} | {el.elementCode}
                      </p>
                      <p className="mt-0.5 text-sm font-semibold text-[#111827] leading-snug">
                        {el.elementName}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-lg font-bold text-[#B91C1C] tabular-nums">
                        {formatDecimalId(el.convertedScore, 2)}
                      </p>
                      <MutuBadge grade={el.mutu?.grade} compact />
                    </div>
                  </div>
                  <p className="text-xs text-[#475569] leading-relaxed pt-2 border-t border-[#FEF3C7]">
                    <strong className="text-[#10243E]">Rekomendasi:</strong> {rec.actionText}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      <section className="border border-[#CBD5E1] rounded-lg p-5">
        <h3 className="text-sm sm:text-base font-bold text-[#10243E]">
          Grafik Nilai Konversi per Unsur Pelayanan
        </h3>
        <p className="text-xs text-[#475569] mt-0.5 mb-4">
          Skala 25 - 100. Batas Mutu B dimulai dari 76,61 dan Mutu A dimulai dari 88,31.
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

      <section className="border border-[#CBD5E1] rounded-lg overflow-hidden">
        <div className="bg-[#F5F7FA] px-4 py-3 border-b border-[#CBD5E1]">
          <h3 className="text-sm font-bold text-[#10243E]">
            Distribusi Jawaban (Skala 1 - 4) &amp; Peringkat Unsur
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead className="bg-[#10243E] text-white text-xs">
              <tr>
                <th className="px-4 py-3 font-semibold text-center">Rank</th>
                <th className="px-4 py-3 font-semibold">Unsur Pelayanan</th>
                <th className="px-4 py-3 font-semibold text-right">Skor 1</th>
                <th className="px-4 py-3 font-semibold text-right">Skor 2</th>
                <th className="px-4 py-3 font-semibold text-right">Skor 3</th>
                <th className="px-4 py-3 font-semibold text-right">Skor 4</th>
                <th className="px-4 py-3 font-semibold text-right">Konversi</th>
                <th className="px-4 py-3 font-semibold text-center">Mutu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#CBD5E1]">
              {data.rankedElements.map((el, idx) => (
                <tr
                  key={el.elementCode}
                  className={idx % 2 === 1 ? "bg-[#F8FAFC] hover:bg-[#EEF2F6]" : "bg-white hover:bg-[#EEF2F6]"}
                >
                  <td className="px-4 py-3 font-bold text-center tabular-nums">#{el.rank}</td>
                  <td className="px-4 py-3">
                    <span className="font-bold text-[#10243E] mr-1.5">{el.elementCode}</span>
                    <span className="text-[#111827]">{el.elementName}</span>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-xs sm:text-sm">
                    {el.distribution.score1} ({el.distribution.pct1}%)
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-xs sm:text-sm">
                    {el.distribution.score2} ({el.distribution.pct2}%)
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-xs sm:text-sm">
                    {el.distribution.score3} ({el.distribution.pct3}%)
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-xs sm:text-sm">
                    {el.distribution.score4} ({el.distribution.pct4}%)
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-[#10243E] tabular-nums">
                    {formatDecimalId(el.convertedScore, 2)}
                  </td>
                  <td className="px-4 py-3 text-center">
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
  const activeUnits = data.units.filter((u) => u.respondentCount > 0);
  const topUnit = activeUnits[0] ?? null;
  const lowestUnit = activeUnits.length > 1 ? activeUnits[activeUnits.length - 1] : null;

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#10243E] text-white rounded-lg p-5 border-b-[3px] border-[#FBBF24]">
          <p className="text-xs text-[#E2E8F0]">Rata-Rata IKM Gabungan Satker</p>
          <p className="mt-1 text-3xl font-bold tabular-nums">
            {formatDecimalId(data.satkerIkmAverage, 2)}
          </p>
          <p className="mt-1 text-xs text-[#E2E8F0]">
            Pembanding antar {data.units.length} unit layanan
          </p>
        </div>
        <div className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg p-5">
          <p className="text-xs font-semibold text-[#065F46]">Peringkat 1 (Tertinggi)</p>
          <p className="mt-1 text-lg font-bold text-[#10243E] truncate">
            {topUnit ? topUnit.unitName : "Belum ada data"}
          </p>
          <p className="mt-1 text-sm font-bold text-[#065F46] tabular-nums">
            {topUnit
              ? `IKM ${formatDecimalId(topUnit.ikmScore, 2)} (${topUnit.respondentCount} responden)`
              : "-"}
          </p>
        </div>
        <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg p-5">
          <p className="text-xs font-semibold text-[#92400E]">Unit Perlu Penguatan</p>
          <p className="mt-1 text-lg font-bold text-[#10243E] truncate">
            {lowestUnit ? lowestUnit.unitName : "Belum ada pembanding"}
          </p>
          <p className="mt-1 text-sm font-bold text-[#92400E] tabular-nums">
            {lowestUnit
              ? `IKM ${formatDecimalId(lowestUnit.ikmScore, 2)} | Lemah: ${lowestUnit.weakestElementCode ?? "-"}`
              : "-"}
          </p>
        </div>
      </div>

      <section className="border border-[#CBD5E1] rounded-lg p-5">
        <h3 className="text-sm sm:text-base font-bold text-[#10243E]">
          Peringkat Kinerja Antar Unit Layanan
        </h3>
        <p className="text-xs text-[#475569] mt-0.5 mb-4">
          Diurutkan dari nilai IKM tertinggi ke terendah dibandingkan rata-rata Satker (
          <strong className="text-[#10243E] tabular-nums">
            {formatDecimalId(data.satkerIkmAverage, 2)}
          </strong>
          ).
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

      <section className="border border-[#CBD5E1] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead className="bg-[#10243E] text-white text-xs">
              <tr>
                <th className="px-4 py-3 font-semibold text-center">Rank</th>
                <th className="px-4 py-3 font-semibold">Unit Layanan</th>
                <th className="px-4 py-3 font-semibold text-right">Responden</th>
                <th className="px-4 py-3 font-semibold text-right">NRR</th>
                <th className="px-4 py-3 font-semibold text-right">Nilai IKM</th>
                <th className="px-4 py-3 font-semibold text-center">Mutu</th>
                <th className="px-4 py-3 font-semibold text-right">Selisih dr Satker</th>
                <th className="px-4 py-3 font-semibold">Unsur Terlemah</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#CBD5E1]">
              {data.units.map((u, idx) => (
                <tr
                  key={u.unitId}
                  className={idx % 2 === 1 ? "bg-[#F8FAFC] hover:bg-[#EEF2F6]" : "bg-white hover:bg-[#EEF2F6]"}
                >
                  <td className="px-4 py-3 text-center">
                    <span
                      className={`inline-flex items-center justify-center min-w-[32px] px-2 py-0.5 rounded text-xs font-bold tabular-nums ${u.rank === 1
                          ? "bg-[#10243E] text-[#FBBF24]"
                          : "bg-[#EEF2F6] text-[#10243E]"
                        }`}
                    >
                      #{u.rank}
                    </span>
                  </td>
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
                  <td className="px-4 py-3 text-center">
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

  const latest = data.series[data.series.length - 1];
  const first = data.series[0];
  const overallDelta =
    data.series.length > 1 ? Number((latest.ikmScore - first.ikmScore).toFixed(2)) : null;
  const avgRespondents = Math.round(
    data.series.reduce((acc, s) => acc + s.respondentCount, 0) / data.series.length
  );

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#10243E] text-white rounded-lg p-5 border-b-[3px] border-[#FBBF24]">
          <p className="text-xs text-[#E2E8F0]">IKM Periode Terakhir ({latest.label})</p>
          <p className="mt-1 text-3xl font-bold tabular-nums">
            {formatDecimalId(latest.ikmScore, 2)}
          </p>
          <div className="mt-2">
            <MutuBadge grade={latest.mutu?.grade} label={latest.mutu?.label} />
          </div>
        </div>
        <div className="bg-[#F5F7FA] border border-[#CBD5E1] rounded-lg p-5">
          <p className="text-xs text-[#475569]">Perubahan Keseluruhan ({first.label} ke {latest.label})</p>
          <p
            className={`mt-1.5 text-2xl sm:text-3xl font-bold tabular-nums ${overallDelta === null
                ? "text-[#10243E]"
                : overallDelta >= 0
                  ? "text-[#065F46]"
                  : "text-[#B91C1C]"
              }`}
          >
            {overallDelta === null
              ? "Periode Tunggal"
              : `${overallDelta >= 0 ? "+" : ""}${formatDecimalId(overallDelta, 2)} poin`}
          </p>
          <p className="mt-1 text-xs text-[#475569]">
            Mencakup {data.series.length} titik pengamatan periode
          </p>
        </div>
        <div className="bg-[#F5F7FA] border border-[#CBD5E1] rounded-lg p-5">
          <p className="text-xs text-[#475569]">Rata-Rata Responden per Periode</p>
          <p className="mt-1.5 text-2xl sm:text-3xl font-bold text-[#10243E] tabular-nums">
            {avgRespondents}
          </p>
          <p className="mt-1 text-xs text-[#475569]">
            Total tervalidasi: {data.meta.totalRespondents} orang
          </p>
        </div>
      </div>

      <section className="border border-[#CBD5E1] rounded-lg p-5">
        <h3 className="text-sm sm:text-base font-bold text-[#10243E]">
          Grafik Pergerakan Nilai IKM Periodik
        </h3>
        <p className="text-xs text-[#475569] mt-0.5 mb-4">
          Menunjukkan kecenderungan kenaikan atau penurunan kepuasan masyarakat antar periode.
        </p>
        <TrendLineChart points={data.series} />
      </section>

      <section className="border border-[#CBD5E1] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead className="bg-[#10243E] text-white text-xs">
              <tr>
                <th className="px-4 py-3 font-semibold">Periode</th>
                <th className="px-4 py-3 font-semibold text-right">Responden</th>
                <th className="px-4 py-3 font-semibold text-right">NRR</th>
                <th className="px-4 py-3 font-semibold text-right">Nilai IKM</th>
                <th className="px-4 py-3 font-semibold text-center">Mutu</th>
                <th className="px-4 py-3 font-semibold text-right">Perubahan (Delta)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#CBD5E1]">
              {data.series.map((row, idx) => (
                <tr
                  key={row.bucketKey}
                  className={idx % 2 === 1 ? "bg-[#F8FAFC] hover:bg-[#EEF2F6]" : "bg-white hover:bg-[#EEF2F6]"}
                >
                  <td className="px-4 py-3 font-semibold text-[#111827]">{row.label}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{row.respondentCount}</td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {formatDecimalId(row.nrrAverage, 3)}
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-[#10243E] tabular-nums">
                    {formatDecimalId(row.ikmScore, 2)}
                  </td>
                  <td className="px-4 py-3 text-center">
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

  const remainingTarget = Math.max(0, data.targetProgress.target - data.targetProgress.actual);

  return (
    <>
      <section className="bg-[#F5F7FA] border border-[#CBD5E1] rounded-lg p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-[#10243E]">
              Capaian Target Sampel Responden
            </h3>
            <p className="text-xs text-[#475569] mt-0.5 tabular-nums">
              Tercapai <strong className="text-[#111827]">{data.targetProgress.actual}</strong> dari target{" "}
              <strong className="text-[#111827]">{data.targetProgress.target}</strong> responden
              {remainingTarget === 0
                ? " (Target sampel telah terpenuhi)"
                : ` (kurang ${remainingTarget} responden lagi)`}
            </p>
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-[#10243E] tabular-nums">
            {formatDecimalId(data.targetProgress.percentage, 1)}%
          </p>
        </div>
        <div className="mt-3 h-3 w-full rounded bg-white border border-[#CBD5E1] overflow-hidden">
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
            className="border border-[#CBD5E1] rounded-lg overflow-hidden"
          >
            <div className="bg-[#F5F7FA] px-4 py-2.5 border-b border-[#CBD5E1] flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#10243E]">{block.title}</h3>
              <span className="text-[11px] font-semibold text-[#475569] tabular-nums">
                {block.rows.length} kategori
              </span>
            </div>
            <ul className="p-4 space-y-2.5">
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
        <div className="bg-[#F5F7FA] border border-[#CBD5E1] rounded-lg p-4">
          <p className="text-xs text-[#475569]">Total Masukan</p>
          <p className="mt-1 text-2xl font-bold text-[#10243E] tabular-nums">
            {data.counts.total}
          </p>
        </div>
        <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-lg p-4">
          <p className="text-xs font-medium text-[#B91C1C]">Status Baru</p>
          <p className="mt-1 text-2xl font-bold text-[#B91C1C] tabular-nums">
            {data.counts.baru}
          </p>
        </div>
        <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg p-4">
          <p className="text-xs font-medium text-[#92400E]">Sedang Diproses</p>
          <p className="mt-1 text-2xl font-bold text-[#92400E] tabular-nums">
            {data.counts.diproses}
          </p>
        </div>
        <div className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg p-4">
          <p className="text-xs font-medium text-[#065F46]">Selesai Ditindaklanjuti</p>
          <p className="mt-1 text-2xl font-bold text-[#065F46] tabular-nums">
            {data.counts.selesai}
          </p>
        </div>
        <div className="col-span-2 lg:col-span-1 bg-[#10243E] text-white rounded-lg p-4 border-b-[3px] border-[#FBBF24]">
          <p className="text-xs text-[#E2E8F0]">Rasio Penyelesaian</p>
          <p className="mt-1 text-2xl font-bold text-[#FBBF24] tabular-nums">
            {formatDecimalId(data.counts.completionRate, 1)}%
          </p>
        </div>
      </div>

      {data.counts.total > 0 ? (
        <div className="bg-[#F5F7FA] border border-[#CBD5E1] rounded-md px-4 py-3 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#10243E]">
              Progres Penyelesaian Pengaduan &amp; Saran Masyarakat
            </span>
            <span className="font-bold text-[#065F46] tabular-nums">
              {data.counts.selesai} selesai dari {data.counts.total} masukan
            </span>
          </div>
          <div className="h-2.5 w-full rounded bg-white border border-[#CBD5E1] overflow-hidden">
            <div
              className="h-full bg-[#065F46]"
              style={{ width: `${Math.min(100, data.counts.completionRate)}%` }}
            />
          </div>
        </div>
      ) : null}

      {data.items.length === 0 ? (
        <EmptyState
          title="Belum ada kritik, saran, atau pengaduan"
          description="Masukan yang dikirim masyarakat melalui formulir survei akan otomatis tampil di laporan ini."
        />
      ) : (
        <section className="border border-[#CBD5E1] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="bg-[#10243E] text-white text-xs">
                <tr>
                  <th className="px-4 py-3 font-semibold">Tanggal &amp; Ref</th>
                  <th className="px-4 py-3 font-semibold">Unit Layanan</th>
                  <th className="px-4 py-3 font-semibold">Masukan Masyarakat</th>
                  <th className="px-4 py-3 font-semibold text-center">Status</th>
                  <th className="px-4 py-3 font-semibold">Realisasi Tindak Lanjut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#CBD5E1]">
                {data.items.map((item, idx) => (
                  <tr
                    key={item.id}
                    className={`${idx % 2 === 1 ? "bg-[#F8FAFC]" : "bg-white"
                      } hover:bg-[#EEF2F6] align-top`}
                  >
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="font-semibold text-[#111827]">{formatDateId(item.submittedAt)}</p>
                      <p className="text-xs text-[#475569] tabular-nums">{item.referenceCode}</p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="font-semibold text-[#10243E]">{item.serviceUnitName}</p>
                      <p className="text-xs text-[#475569]">{item.categoryLabel}</p>
                    </td>
                    <td className="px-4 py-3 text-[#111827] max-w-md leading-relaxed">
                      {item.feedbackText}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-center">
                      <FollowUpStatusBadge status={item.status} />
                    </td>
                    <td className="px-4 py-3 text-[#475569] max-w-md leading-relaxed">
                      <p>{item.actionNotes || "Belum ada catatan tindak lanjut."}</p>
                      {item.handledByName ? (
                        <p className="mt-1 text-xs font-medium text-[#10243E]">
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

  const avgAll =
    data.rows.reduce((sum, r) => sum + r.averageScore, 0) / Math.max(1, data.rows.length);

  return (
    <section className="border border-[#CBD5E1] rounded-lg overflow-hidden">
      <div className="bg-[#F5F7FA] px-4 py-3 border-b border-[#CBD5E1] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm">
          <span className="font-bold text-[#10243E] tabular-nums">
            Pratinjau {Math.min(50, data.rows.length)} dari {data.rows.length} responden valid
          </span>
          <span className="text-xs text-[#475569] tabular-nums">
            ({data.elementColumns.length} kolom unsur | Rata-rata skor:{" "}
            <strong className="text-[#10243E]">{formatDecimalId(avgAll, 2)}</strong> / 4,00)
          </span>
        </div>
        <p className="text-xs text-[#475569]">
          Gunakan tombol Excel (.xlsx) atau CSV di atas untuk mengunduh seluruh baris lengkap.
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left border-collapse">
          <thead className="bg-[#10243E] text-white">
            <tr>
              <th className="sticky left-0 z-10 bg-[#10243E] px-3 py-2.5 font-semibold whitespace-nowrap">
                Kode Ref
              </th>
              <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Tanggal</th>
              <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Unit</th>
              <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Gender</th>
              <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Usia</th>
              {data.elementColumns.map((col) => (
                <th
                  key={col.code}
                  title={col.name}
                  className="px-2.5 py-2.5 font-semibold text-center whitespace-nowrap"
                >
                  {col.code}
                </th>
              ))}
              <th className="px-3 py-2.5 font-semibold text-right whitespace-nowrap">Rata2</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#CBD5E1]">
            {data.rows.slice(0, 50).map((row, idx) => (
              <tr
                key={row.referenceCode}
                className={idx % 2 === 1 ? "bg-[#F8FAFC] hover:bg-[#EEF2F6]" : "bg-white hover:bg-[#EEF2F6]"}
              >
                <td
                  className={`sticky left-0 z-10 px-3 py-2 font-semibold text-[#10243E] whitespace-nowrap tabular-nums border-r border-[#EEF2F6] ${idx % 2 === 1 ? "bg-[#F8FAFC]" : "bg-white"
                    }`}
                >
                  {row.referenceCode}
                </td>
                <td className="px-3 py-2 whitespace-nowrap">{formatDateId(row.submittedAt)}</td>
                <td className="px-3 py-2 whitespace-nowrap font-medium">{row.serviceUnitCode}</td>
                <td className="px-3 py-2 whitespace-nowrap">{row.gender}</td>
                <td className="px-3 py-2 whitespace-nowrap">{row.ageGroup}</td>
                {data.elementColumns.map((col) => {
                  const val = row.scores[col.code];
                  const pill =
                    typeof val === "number" && SCORE_PILL_STYLE[val]
                      ? SCORE_PILL_STYLE[val]
                      : "bg-[#F5F7FA] text-[#475569] border-[#CBD5E1]";
                  return (
                    <td key={col.code} className="px-2 py-2 text-center tabular-nums">
                      <span
                        className={`inline-flex items-center justify-center w-6 h-6 rounded border font-bold ${pill}`}
                      >
                        {val ?? "-"}
                      </span>
                    </td>
                  );
                })}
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
