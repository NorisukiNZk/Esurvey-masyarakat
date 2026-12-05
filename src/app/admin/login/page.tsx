"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { IconAlert, IconCheck, IconShield } from "@/components/Icons";

export default function AdminLoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    document.documentElement.removeAttribute("data-text-scale");
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError("Masukkan username dan password Anda terlebih dahulu.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Login gagal. Periksa kembali akun Anda.");
        setLoading(false);
        return;
      }

      const params = new URLSearchParams(window.location.search);
      const nextParam = params.get("next");
      const destination =
        nextParam && nextParam.startsWith("/admin") && nextParam !== "/admin/login"
          ? nextParam
          : "/admin";

      window.location.assign(destination);
    } catch {
      setError("Tidak dapat terhubung ke server. Coba lagi sesaat lagi.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-dvh grid grid-cols-1 grid-rows-[auto_1fr] lg:grid-cols-12 lg:grid-rows-none bg-[#F5F7FA]">
      {/* Panel Identitas Resmi (Desktop kiri, sangat ringkas di mobile atas agar form langsung terlihat) */}
      <aside className="lg:col-span-5 bg-[#10243E] text-white border-b-[3px] lg:border-b-0 lg:border-r-[3px] border-[#FBBF24] px-5 py-4 sm:p-8 lg:p-10 flex flex-col justify-between gap-4 lg:gap-8">
        <div className="space-y-3 lg:space-y-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 lg:w-11 lg:h-11 rounded-md bg-[#1A365D] border border-[#FBBF24] text-[#FBBF24] flex items-center justify-center shrink-0">
                <IconShield className="w-5 h-5 lg:w-6 lg:h-6" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] sm:text-xs font-semibold text-[#FBBF24] truncate">
                  KEPOLISIAN NEGARA REPUBLIK INDONESIA
                </p>
                <p className="text-sm sm:text-base font-bold text-white truncate">
                  Panel Pengelola E-Survey Polri
                </p>
              </div>
            </div>
            <Link
              href="/"
              className="lg:hidden focus-on-dark shrink-0 inline-flex items-center min-h-[44px] px-3 py-2 rounded-md border border-white/25 text-xs font-semibold text-[#FBBF24] hover:bg-white/10"
            >
              Portal Publik
            </Link>
          </div>

          <div className="hidden sm:block space-y-2.5 lg:space-y-3 pt-1 lg:pt-2">
            <h1 className="text-xl lg:text-3xl font-bold leading-snug">
              Pusat Evaluasi Kinerja Pelayanan Masyarakat
            </h1>
            <p className="text-sm lg:text-base text-[#E2E8F0] leading-relaxed">
              Pantau Indeks Kepuasan Masyarakat (IKM) berdasarkan PermenPANRB Nomor 14 Tahun 2017, kelola tindak lanjut masukan warga, dan unduh 6+ laporan resmi siap cetak.
            </p>
          </div>

          <ul className="hidden lg:block space-y-3 pt-4 border-t border-white/15 text-sm text-[#E2E8F0]">
            <li className="flex items-start gap-2.5">
              <IconCheck className="w-5 h-5 text-[#FBBF24] shrink-0 mt-0.5" />
              <span>Rekapitulasi IKM, analisis 9 unsur pelayanan, dan perbandingan antar unit.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <IconCheck className="w-5 h-5 text-[#FBBF24] shrink-0 mt-0.5" />
              <span>Generator QR Code loket dan pengelolaan kuesioner dinamis (SKM &amp; SPAK).</span>
            </li>
            <li className="flex items-start gap-2.5">
              <IconCheck className="w-5 h-5 text-[#FBBF24] shrink-0 mt-0.5" />
              <span>Hak akses bertingkat untuk Super Admin, Operator Satker, dan Pimpinan.</span>
            </li>
          </ul>
        </div>

        <div className="hidden lg:block pt-4 border-t border-white/15">
          <Link
            href="/"
            className="focus-on-dark inline-flex items-center min-h-[44px] text-sm font-semibold text-[#FBBF24] hover:underline"
          >
            &larr; Kembali ke Portal Survei Masyarakat
          </Link>
        </div>
      </aside>

      {/* Panel Form Login */}
      <main className="lg:col-span-7 flex flex-col items-center justify-between p-5 sm:p-10 gap-6">
        <div className="flex-1 w-full flex items-center justify-center">
          <div className="w-full max-w-md bg-white border border-[#CBD5E1] rounded-lg p-6 sm:p-8 space-y-5">
            <div>
              <h2 className="text-2xl font-bold text-[#10243E]">Masuk Akun Petugas</h2>
              <p className="mt-1 text-sm text-[#475569]">
                Masukkan username dan password akun pengelola Satker Anda.
              </p>
            </div>

            {error ? (
              <div
                role="alert"
                className="bg-[#FEF2F2] border border-[#FECACA] rounded-md p-3.5 flex items-start gap-2.5"
              >
                <IconAlert className="w-5 h-5 text-[#B91C1C] shrink-0 mt-0.5" />
                <p className="text-sm font-medium text-[#B91C1C]">{error}</p>
              </div>
            ) : null}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label
                  htmlFor="username"
                  className="block text-sm font-semibold text-[#111827] mb-1.5"
                >
                  Username
                </label>
                <input
                  id="username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Masukkan username"
                  className="w-full min-h-[48px] px-4 py-2.5 rounded-md border border-[#64748B] bg-white text-[#111827] text-base"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-sm font-semibold text-[#111827] mb-1.5"
                >
                  Password
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="w-full min-h-[48px] px-4 py-2.5 rounded-md border border-[#64748B] bg-white text-[#111827] text-base"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[50px] px-5 py-3 rounded-md bg-[#10243E] text-white text-base font-bold hover:bg-[#1A365D] transition-colors cursor-pointer disabled:opacity-60"
              >
                {loading ? "Memverifikasi Akun..." : "Masuk ke Dashboard"}
              </button>
            </form>
          </div>
        </div>

        <footer className="text-center text-xs text-[#475569]">
          E-Survey Polri | Standar SKM PermenPANRB No. 14 Tahun 2017
        </footer>
      </main>
    </div>
  );
}
