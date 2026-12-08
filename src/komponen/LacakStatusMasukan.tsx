"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { formatDateId } from "@/pustaka/konstanta";
import { FollowUpStatusBadge } from "@/komponen/LencanaStatus";
import { IconAlert, IconCheck, IconLock } from "@/komponen/Ikon";

interface TrackedResult {
  referenceCode: string;
  submittedAt: string;
  serviceUnitName: string;
  surveyTitle: string;
  hasFeedback: boolean;
  feedbackText: string | null;
  followUp: {
    category: string;
    categoryLabel: string;
    status: string;
    statusLabel: string;
    actionNotes: string | null;
    updatedAt: string;
  } | null;
}

export function TrackStatusClient({ initialCode = "" }: { initialCode?: string }) {
  const [code, setCode] = useState(initialCode.trim().toUpperCase());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TrackedResult | null>(null);

  const performLookup = useCallback(async (targetCode: string) => {
    const clean = targetCode.trim().toUpperCase();
    if (clean.length < 6) {
      setError("Masukkan kode bukti survei lengkap yang Anda terima setelah mengisi survei.");
      setResult(null);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/public/track?code=${encodeURIComponent(clean)}`);
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Kode bukti tidak ditemukan.");
        setResult(null);
        setLoading(false);
        return;
      }
      setResult(json.data);
      setLoading(false);
    } catch {
      setError("Koneksi terganggu saat memeriksa status. Coba beberapa saat lagi.");
      setResult(null);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialCode.trim().length >= 6) {
      performLookup(initialCode);
    }
  }, [initialCode, performLookup]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    performLookup(code);
  }

  const stepIndex = !result?.followUp
    ? 0
    : result.followUp.status === "SELESAI"
      ? 3
      : result.followUp.status === "DIPROSES"
        ? 2
        : 1;

  return (
    <div className="space-y-6">
      <section className="bg-white border border-[#CBD5E1] rounded-lg p-6 sm:p-7 space-y-4">
        <div>
          <p className="text-xs font-bold tracking-wider text-[#9A4A06] uppercase">
            TRANSPARANSI TINDAK LANJUT PENGADUAN &amp; SARAN
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-[#10243E]">
            Cek Status Tindak Lanjut Masukan
          </h1>
          <p className="mt-1.5 text-sm sm:text-base text-[#475569] leading-relaxed">
            Masukkan Kode Bukti Survei yang Anda peroleh setelah mengisi penilaian untuk memantau perkembangan penanganan saran atau keluhan Anda.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="pt-2 flex flex-col sm:flex-row gap-3" noValidate>
          <div className="flex-1">
            <label htmlFor="track-code" className="sr-only">
              Kode Bukti Survei
            </label>
            <input
              id="track-code"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Masukkan kode bukti (contoh: ESV-2026...)"
              className="w-full min-h-[52px] px-4 py-3 rounded-md border-2 border-[#64748B] bg-white text-base font-semibold text-[#10243E] tracking-wide uppercase"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="min-h-[52px] px-6 py-3 rounded-md bg-[#10243E] text-white text-base font-bold hover:bg-[#1A365D] transition-colors cursor-pointer disabled:opacity-60 shrink-0"
          >
            {loading ? "Memeriksa..." : "Periksa Status"}
          </button>
        </form>

        <div className="flex items-center gap-2 text-xs text-[#475569]">
          <IconLock className="w-4 h-4 text-[#065F46] shrink-0" />
          <span>
            Privasi terjaga: pencarian hanya menampilkan status kode bukti milik Anda tanpa menampilkan identitas pribadi maupun data responden lain.
          </span>
        </div>
      </section>

      {error ? (
        <div
          role="alert"
          className="bg-[#FEF2F2] border border-[#FECACA] rounded-lg p-4 sm:p-5 flex items-start gap-3 anim-panel-enter"
        >
          <IconAlert className="w-5 h-5 text-[#B91C1C] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-sm font-bold text-[#B91C1C]">Data Tidak Ditemukan</p>
            <p className="text-sm text-[#B91C1C]">{error}</p>
          </div>
        </div>
      ) : null}

      {result ? (
        <section
          key={result.referenceCode}
          className="bg-white border border-[#CBD5E1] border-t-4 border-t-[#10243E] rounded-lg overflow-hidden anim-panel-enter"
        >
          <div className="px-6 py-5 border-b border-[#EEF2F6] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#475569]">Kode Bukti Survei</p>
              <p className="text-xl font-bold text-[#10243E] tabular-nums">
                {result.referenceCode}
              </p>
            </div>
            {result.followUp ? (
              <FollowUpStatusBadge status={result.followUp.status} />
            ) : (
              <span className="inline-flex items-center px-3 py-1 rounded border border-[#A7F3D0] bg-[#ECFDF5] text-xs font-bold text-[#065F46]">
                Penilaian Tercatat Valid
              </span>
            )}
          </div>

          <div className="p-6 space-y-6">
            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
              <div className="bg-[#F5F7FA] border border-[#CBD5E1] rounded-md p-3.5">
                <dt className="text-xs text-[#475569]">Unit Layanan</dt>
                <dd className="mt-0.5 font-bold text-[#10243E]">{result.serviceUnitName}</dd>
              </div>
              <div className="bg-[#F5F7FA] border border-[#CBD5E1] rounded-md p-3.5">
                <dt className="text-xs text-[#475569]">Jenis Survei</dt>
                <dd className="mt-0.5 font-bold text-[#111827]">{result.surveyTitle}</dd>
              </div>
              <div className="bg-[#F5F7FA] border border-[#CBD5E1] rounded-md p-3.5">
                <dt className="text-xs text-[#475569]">Tanggal Pengisian</dt>
                <dd className="mt-0.5 font-bold text-[#111827]">
                  {formatDateId(result.submittedAt)}
                </dd>
              </div>
            </dl>

            {result.followUp ? (
              <>
                {/* Tahapan Progres Penanganan 3 Langkah */}
                <div className="space-y-2.5">
                  <h2 className="text-sm font-bold text-[#10243E]">
                    Tahapan Penanganan ({result.followUp.categoryLabel})
                  </h2>
                  <ol className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {[
                      {
                        step: 1,
                        title: "1. Masukan Diterima",
                        desc: "Tercatat pada sistem layanan",
                      },
                      {
                        step: 2,
                        title: "2. Sedang Diproses",
                        desc: "Ditinjau oleh petugas unit terkait",
                      },
                      {
                        step: 3,
                        title: "3. Selesai Ditindaklanjuti",
                        desc: "Realisasi perbaikan tercatat",
                      },
                    ].map((s) => {
                      const done = stepIndex >= s.step;
                      const current = stepIndex === s.step;
                      return (
                        <li
                          key={s.step}
                          className={`rounded-md border p-3.5 ${
                            done
                              ? "bg-[#ECFDF5] border-[#A7F3D0]"
                              : "bg-[#F5F7FA] border-[#CBD5E1]"
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                                done
                                  ? "bg-[#065F46] text-white"
                                  : "bg-[#CBD5E1] text-[#475569]"
                              }`}
                            >
                              <IconCheck className={`w-3.5 h-3.5 ${done ? "anim-pop-once" : ""}`} />
                            </span>
                            <p
                              className={`text-xs sm:text-sm font-bold ${
                                done ? "text-[#065F46]" : "text-[#475569]"
                              }`}
                            >
                              {s.title}
                              {current && s.step < 3 ? " (Saat Ini)" : ""}
                            </p>
                          </div>
                          <p className="mt-1 text-xs text-[#475569] pl-7">{s.desc}</p>
                        </li>
                      );
                    })}
                  </ol>
                </div>

                {result.feedbackText ? (
                  <div className="bg-[#F5F7FA] border border-[#CBD5E1] rounded-md p-4 space-y-1">
                    <p className="text-xs font-bold text-[#475569]">Masukan yang Anda Kirimkan</p>
                    <p className="text-sm text-[#111827] leading-relaxed">{result.feedbackText}</p>
                  </div>
                ) : null}

                <div
                  className={`rounded-md border p-4 space-y-1.5 ${
                    result.followUp.actionNotes
                      ? "bg-[#ECFDF5] border-[#A7F3D0]"
                      : "bg-[#FFFBEB] border-[#FDE68A]"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p
                      className={`text-xs font-bold uppercase ${
                        result.followUp.actionNotes ? "text-[#065F46]" : "text-[#92400E]"
                      }`}
                    >
                      Tanggapan &amp; Realisasi Tindak Lanjut Petugas
                    </p>
                    <span className="text-xs text-[#475569]">
                      Diperbarui: {formatDateId(result.followUp.updatedAt)}
                    </span>
                  </div>
                  <p className="text-sm text-[#111827] leading-relaxed">
                    {result.followUp.actionNotes ??
                      "Masukan Anda telah masuk ke antrean petugas dan sedang menunggu pencatatan realisasi tindak lanjut."}
                  </p>
                </div>
              </>
            ) : (
              <div className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-md p-4 text-sm text-[#065F46]">
                Penilaian survei Anda pada <strong>{result.serviceUnitName}</strong> telah tersimpan valid dan ikut dihitung dalam Indeks Kepuasan Masyarakat. Kode bukti ini tidak memiliki catatan keluhan atau saran tambahan yang memerlukan tindak lanjut khusus.
              </div>
            )}

            <div className="pt-2 border-t border-[#EEF2F6] flex flex-wrap gap-3">
              <Link
                href="/hasil-ikm"
                className="inline-flex items-center min-h-[44px] px-4 py-2 rounded-md border border-[#10243E] text-sm font-semibold text-[#10243E] hover:bg-[#10243E] hover:text-white transition-colors"
              >
                Lihat Hasil IKM Terkini
              </Link>
              <Link
                href="/"
                className="inline-flex items-center min-h-[44px] px-4 py-2 rounded-md bg-[#F5F7FA] border border-[#CBD5E1] text-sm font-semibold text-[#111827] hover:border-[#10243E] transition-colors"
              >
                Kembali ke Beranda Survei
              </Link>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
