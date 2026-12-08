"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AGE_GROUP_OPTIONS,
  CHANNEL_LABELS,
  EDUCATION_OPTIONS,
  GENDER_OPTIONS,
  OCCUPATION_OPTIONS,
  formatDateTimeId,
  labelFromOptions,
} from "@/pustaka/konstanta";
import { EmptyState, ErrorState, LoadingState } from "@/komponen/TampilanStatus";
import { Modal } from "@/komponen/DialogModal";
import { useToast } from "@/komponen/NotifikasiToast";
import type { SessionPayload } from "@/pustaka/autentikasi/jwt";

interface ResponseItem {
  id: string;
  referenceCode: string;
  channel: string;
  gender: string;
  ageGroup: string;
  education: string;
  occupation: string;
  queueNumber: string | null;
  feedbackText: string | null;
  validationStatus: "VALID" | "FLAGGED_SPAM";
  isDemo: boolean;
  submittedAt: string;
  survey: { code: string; title: string };
  serviceUnit: { code: string; name: string };
  period: { name: string };
  answers: { elementCodeSnapshot: string; elementNameSnapshot: string; score: number }[];
}

export default function AdminResponsesPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<ResponseItem[]>([]);
  const [session, setSession] = useState<SessionPayload | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [unitFilter, setUnitFilter] = useState("ALL");
  const [surveyFilter, setSurveyFilter] = useState("ALL");
  const [units, setUnits] = useState<{ id: string; code: string; name: string }[]>([]);
  const [surveys, setSurveys] = useState<{ id: string; code: string; title: string }[]>([]);
  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<ResponseItem | null>(null);

  const canModerate = session?.role === "SUPER_ADMIN" || session?.role === "OPERATOR";

  useEffect(() => {
    Promise.all([fetch("/api/admin/units"), fetch("/api/admin/surveys")])
      .then(async ([uRes, sRes]) => {
        if (uRes.ok) {
          const uJson = await uRes.json();
          setUnits(Array.isArray(uJson.data) ? uJson.data : []);
        }
        if (sRes.ok) {
          const sJson = await sRes.json();
          setSurveys(Array.isArray(sJson.data) ? sJson.data : []);
        }
      })
      .catch(() => {});
  }, []);

  const loadResponses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const p = new URLSearchParams({ page: String(page), pageSize: "20" });
      if (statusFilter !== "ALL") p.set("status", statusFilter);
      if (unitFilter !== "ALL") p.set("serviceUnitId", unitFilter);
      if (surveyFilter !== "ALL") p.set("surveyId", surveyFilter);
      if (search.trim()) p.set("search", search.trim());
      if (dateFrom) p.set("dateFrom", dateFrom);
      if (dateTo) p.set("dateTo", dateTo);

      const [rRes, mRes] = await Promise.all([
        fetch(`/api/admin/responses?${p.toString()}`),
        fetch("/api/auth/me"),
      ]);
      const rJson = await rRes.json();
      const mJson = await mRes.json();
      if (!rRes.ok) {
        setError(rJson.error || "Gagal memuat data responden.");
        setLoading(false);
        return;
      }
      setItems(rJson.data);
      setTotal(rJson.meta.total);
      setTotalPages(Math.max(1, rJson.meta.totalPages));
      if (mRes.ok) setSession(mJson.data);
      setLoading(false);
    } catch {
      setError("Koneksi terganggu saat memuat data responden.");
      setLoading(false);
    }
  }, [page, statusFilter, unitFilter, surveyFilter, search, dateFrom, dateTo]);

  useEffect(() => {
    loadResponses();
  }, [loadResponses]);

  async function toggleModeration(item: ResponseItem) {
    const nextStatus = item.validationStatus === "VALID" ? "FLAGGED_SPAM" : "VALID";
    try {
      const res = await fetch(`/api/admin/responses/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ validationStatus: nextStatus }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast({
          tone: "error",
          title: "Gagal memperbarui moderasi",
          description: json.error || "Terjadi kendala saat memperbarui status respon.",
        });
        return;
      }
      showToast({
        tone: "success",
        title:
          nextStatus === "VALID"
            ? "Respon ditandai Valid"
            : "Respon ditandai Anomali",
        description: `Kode bukti ${item.referenceCode} telah diperbarui pada perhitungan laporan.`,
      });
      loadResponses();
    } catch {
      showToast({
        tone: "error",
        title: "Koneksi terganggu",
        description: "Tidak dapat memperbarui status moderasi respon.",
      });
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#10243E]">Data Responden &amp; Moderasi</h1>
        <p className="mt-1 text-sm text-[#475569]">
          Periksa rincian jawaban masyarakat dan tandai respon anomali agar tidak memengaruhi perhitungan 6+ laporan IKM.
        </p>
      </div>

      <section className="bg-white border border-[#CBD5E1] rounded-lg p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Cari kode bukti ESV-, no. antrean, atau saran..."
            className="min-h-[44px] px-3.5 py-2 rounded-md border border-[#64748B] text-sm"
          />
          <select
            aria-label="Filter unit layanan"
            value={unitFilter}
            onChange={(e) => {
              setUnitFilter(e.target.value);
              setPage(1);
            }}
            className="min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] bg-white text-sm"
          >
            <option value="ALL">Semua Unit Layanan</option>
            {units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.code})
              </option>
            ))}
          </select>
          <select
            aria-label="Filter instrumen survei"
            value={surveyFilter}
            onChange={(e) => {
              setSurveyFilter(e.target.value);
              setPage(1);
            }}
            className="min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] bg-white text-sm"
          >
            <option value="ALL">Semua Instrumen Survei</option>
            {surveys.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter status validasi"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] bg-white text-sm"
          >
            <option value="ALL">Semua Status Validasi</option>
            <option value="VALID">Valid (Dihitung)</option>
            <option value="FLAGGED_SPAM">Anomali / Dikecualikan</option>
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#EEF2F6]">
          <div className="flex items-center gap-2">
            <label htmlFor="resp-from" className="text-xs font-semibold text-[#475569]">
              Dari
            </label>
            <input
              id="resp-from"
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
              className="min-h-[40px] px-2.5 py-1.5 rounded-md border border-[#64748B] bg-white text-xs sm:text-sm"
            />
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="resp-to" className="text-xs font-semibold text-[#475569]">
              Sampai
            </label>
            <input
              id="resp-to"
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
              className="min-h-[40px] px-2.5 py-1.5 rounded-md border border-[#64748B] bg-white text-xs sm:text-sm"
            />
          </div>
          {(search || unitFilter !== "ALL" || surveyFilter !== "ALL" || statusFilter !== "ALL" || dateFrom || dateTo) ? (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setUnitFilter("ALL");
                setSurveyFilter("ALL");
                setStatusFilter("ALL");
                setDateFrom("");
                setDateTo("");
                setPage(1);
              }}
              className="min-h-[40px] px-3 py-1.5 rounded-md border border-[#CBD5E1] text-xs font-semibold text-[#475569] hover:border-[#10243E] hover:text-[#10243E] cursor-pointer"
            >
              Reset Filter
            </button>
          ) : null}
        </div>
      </section>

      {loading ? (
        <LoadingState message="Memuat daftar respon masyarakat..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadResponses} />
      ) : items.length === 0 ? (
        <EmptyState
          title="Tidak ada data respon yang cocok"
          description="Coba kosongkan kata kunci pencarian atau pilih filter status lain."
        />
      ) : (
        <section className="bg-white border border-[#CBD5E1] rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-[#CBD5E1] text-xs font-semibold text-[#475569] tabular-nums">
            Total {total} respon tercatat (Halaman {page} dari {totalPages})
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="bg-[#10243E] text-white">
                <tr>
                  <th className="px-4 py-3 font-semibold">Kode Ref &amp; Waktu</th>
                  <th className="px-4 py-3 font-semibold">Unit &amp; Survei</th>
                  <th className="px-4 py-3 font-semibold">Kanal</th>
                  <th className="px-4 py-3 font-semibold text-right">Rata2</th>
                  <th className="px-4 py-3 font-semibold">Validasi</th>
                  <th className="px-4 py-3 font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#CBD5E1]">
                {items.map((item) => {
                  const avg =
                    item.answers.length > 0
                      ? (
                          item.answers.reduce((a, b) => a + b.score, 0) / item.answers.length
                        ).toFixed(2)
                      : "-";
                  return (
                    <tr key={item.id} className="hover:bg-[#F5F7FA]">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="font-bold text-[#10243E] tabular-nums">
                          {item.referenceCode}
                        </p>
                        <p className="text-xs text-[#475569]">
                          {formatDateTimeId(item.submittedAt)}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#111827]">{item.serviceUnit.name}</p>
                        <p className="text-xs text-[#475569]">
                          {item.survey.code} | {item.period.name}
                          {item.isDemo ? " (Simulasi)" : ""}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#475569]">
                        {CHANNEL_LABELS[item.channel] ?? item.channel}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-[#10243E] tabular-nums">
                        {avg}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded text-xs font-semibold border ${
                            item.validationStatus === "VALID"
                              ? "bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]"
                              : "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]"
                          }`}
                        >
                          {item.validationStatus === "VALID" ? "Valid" : "Anomali"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => setSelected(item)}
                            className="min-h-[40px] px-3 py-1.5 rounded-md border border-[#64748B] bg-white text-xs font-semibold text-[#111827] hover:bg-[#F5F7FA] cursor-pointer"
                          >
                            Detail
                          </button>
                          {canModerate ? (
                            <button
                              type="button"
                              onClick={() => toggleModeration(item)}
                              className="min-h-[40px] px-3 py-1.5 rounded-md border border-[#CBD5E1] bg-white text-xs font-semibold text-[#475569] hover:border-[#10243E] hover:text-[#111827] cursor-pointer"
                            >
                              {item.validationStatus === "VALID"
                                ? "Tandai Anomali"
                                : "Pulihkan Valid"}
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 ? (
            <div className="px-4 py-3 border-t border-[#CBD5E1] flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="min-h-[44px] px-4 py-2 rounded-md border border-[#64748B] text-sm font-semibold disabled:opacity-40 cursor-pointer"
              >
                Sebelumnya
              </button>
              <span className="text-xs font-semibold text-[#475569] tabular-nums">
                Halaman {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="min-h-[44px] px-4 py-2 rounded-md border border-[#64748B] text-sm font-semibold disabled:opacity-40 cursor-pointer"
              >
                Berikutnya
              </button>
            </div>
          ) : null}
        </section>
      )}

      <Modal
        open={Boolean(selected)}
        title={selected ? `Detail Respon: ${selected.referenceCode}` : ""}
        onClose={() => setSelected(null)}
      >
        {selected ? (
          <div className="space-y-4 text-sm">
            <dl className="grid grid-cols-2 gap-3 p-3.5 rounded-md bg-[#F5F7FA] border border-[#CBD5E1]">
              <div>
                <dt className="text-xs text-[#475569]">Unit Layanan</dt>
                <dd className="font-semibold text-[#111827]">{selected.serviceUnit.name}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#475569]">Jenis Kelamin</dt>
                <dd className="font-semibold text-[#111827]">
                  {labelFromOptions(GENDER_OPTIONS, selected.gender)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#475569]">Usia</dt>
                <dd className="font-semibold text-[#111827]">
                  {labelFromOptions(AGE_GROUP_OPTIONS, selected.ageGroup)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#475569]">Pendidikan</dt>
                <dd className="font-semibold text-[#111827]">
                  {labelFromOptions(EDUCATION_OPTIONS, selected.education)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#475569]">Pekerjaan</dt>
                <dd className="font-semibold text-[#111827]">
                  {labelFromOptions(OCCUPATION_OPTIONS, selected.occupation)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#475569]">No. Antrean</dt>
                <dd className="font-semibold text-[#111827]">{selected.queueNumber || "-"}</dd>
              </div>
            </dl>

            <div>
              <h3 className="text-xs font-bold text-[#10243E] mb-2">Skor per Unsur</h3>
              <ul className="divide-y divide-[#CBD5E1] border border-[#CBD5E1] rounded-md">
                {selected.answers.map((a) => (
                  <li
                    key={a.elementCodeSnapshot}
                    className="px-3.5 py-2 flex items-center justify-between gap-3"
                  >
                    <span>
                      <strong className="text-[#10243E] mr-1.5">{a.elementCodeSnapshot}</strong>
                      {a.elementNameSnapshot}
                    </span>
                    <span className="font-bold text-[#10243E] tabular-nums">{a.score} / 4</span>
                  </li>
                ))}
              </ul>
            </div>

            {selected.feedbackText ? (
              <div className="p-3.5 rounded-md bg-[#FFFBEB] border border-[#FDE68A]">
                <p className="text-xs font-bold text-[#92400E]">Kritik / Saran Responden</p>
                <p className="mt-1 text-[#111827]">{selected.feedbackText}</p>
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
