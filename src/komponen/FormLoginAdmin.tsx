"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { BrandMark } from "@/komponen/LogoSatker";
import {
  IconAlert,
  IconChart,
  IconCheck,
  IconDocument,
  IconEye,
  IconEyeOff,
  IconKey,
  IconLock,
  IconShield,
  IconUser,
} from "@/komponen/Ikon";

export interface LoginSatkerInfo {
  namaSatker: string;
  kopBaris1: string;
  kopBaris2: string;
  logoPath: string | null;
  alamat: string;
  telepon: string;
  email: string;
}

interface AdminLoginClientProps {
  satker: LoginSatkerInfo;
  activePeriodName: string | null;
}

export function AdminLoginClient({ satker, activePeriodName }: AdminLoginClientProps) {
  const [mode, setMode] = useState<"login" | "forgot">("login");

  // State form login
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [nextDestination, setNextDestination] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // State form lupa kata sandi
  const [resetUsername, setResetUsername] = useState("");
  const [contactNote, setContactNote] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetResult, setResetResult] = useState<{
    ticketCode: string;
    message: string;
  } | null>(null);

  useEffect(() => {
    document.documentElement.removeAttribute("data-text-scale");
    try {
      const params = new URLSearchParams(window.location.search);
      const nextParam = params.get("next");
      if (nextParam && nextParam.startsWith("/admin") && nextParam !== "/admin/masuk") {
        setNextDestination(nextParam);
      }
    } catch {
      // Abaikan jika URLSearchParams tidak tersedia
    }
  }, []);

  function openForgotMode() {
    setResetUsername(username.trim());
    setResetError(null);
    setResetResult(null);
    setMode("forgot");
  }

  function backToLoginMode() {
    setError(null);
    setMode("login");
  }

  function handlePasswordKeyEvent(e: React.KeyboardEvent<HTMLInputElement>) {
    if (typeof e.getModifierState === "function") {
      setCapsLockOn(e.getModifierState("CapsLock"));
    }
  }

  async function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError("Masukkan username dan kata sandi akun Anda terlebih dahulu.");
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

      window.location.assign(nextDestination ?? "/admin");
    } catch {
      setError("Tidak dapat terhubung ke server. Periksa koneksi jaringan lalu coba lagi.");
      setLoading(false);
    }
  }

  async function handleForgotSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (resetUsername.trim().length < 3) {
      setResetError("Masukkan username akun Anda (minimal 3 karakter).");
      return;
    }
    if (contactNote.trim().length < 5) {
      setResetError("Masukkan nama lengkap, bagian/unit, atau nomor kontak untuk verifikasi.");
      return;
    }

    setResetLoading(true);
    setResetError(null);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: resetUsername.trim(),
          contactNote: contactNote.trim(),
          website: honeypot,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setResetError(json.error || "Gagal mengirim permohonan reset kata sandi.");
        setResetLoading(false);
        return;
      }
      setResetResult(json.data);
      setResetLoading(false);
    } catch {
      setResetError("Koneksi terganggu saat mengirim permohonan. Coba lagi sesaat lagi.");
      setResetLoading(false);
    }
  }

  const hasOfficialPhone =
    Boolean(satker.telepon?.trim()) &&
    satker.telepon.trim() !== "(0000) 000000" &&
    satker.telepon.trim() !== "-";
  const hasOfficialEmail =
    Boolean(satker.email?.trim()) &&
    satker.email.trim() !== "-" &&
    !satker.email.includes("example.go.id");

  return (
    <div className="min-h-dvh flex flex-col lg:grid lg:grid-cols-12 bg-[#F5F7FA]">
      {/* Header Ringkas Khusus Mobile & Tablet (<1024px) agar Form Login Langsung di Atas Lipatan */}
      <header className="lg:hidden bg-[#10243E] text-white border-b-[3px] border-[#FBBF24] px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <BrandMark logoPath={satker.logoPath} namaSatker={satker.namaSatker} size="sm" />
          <div className="min-w-0">
            <p className="text-[10px] font-bold tracking-wider text-[#FBBF24] truncate">
              PANEL PENGELOLA E-SURVEY
            </p>
            <p className="text-sm font-bold text-white leading-tight truncate">
              {satker.namaSatker}
            </p>
          </div>
        </div>
        <Link
          href="/"
          className="focus-on-dark shrink-0 inline-flex items-center min-h-[44px] px-3 py-2 rounded-md border border-white/25 text-xs font-semibold text-[#E2E8F0] hover:bg-white/10"
        >
          Portal Publik
        </Link>
      </header>

      {/* Panel Identitas Resmi Desktop (Kiri 5 Kolom) */}
      <aside className="hidden lg:flex lg:col-span-5 bg-[#10243E] text-white border-r-[3px] border-[#FBBF24] p-10 flex-col justify-between gap-8">
        <div className="space-y-8">
          {/* Kop Identitas Satker */}
          <div className="flex items-center gap-3.5 pb-6 border-b border-white/15">
            <BrandMark logoPath={satker.logoPath} namaSatker={satker.namaSatker} size="md" />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold tracking-wider text-[#FBBF24] truncate">
                {satker.kopBaris1}
              </p>
              <p className="text-base font-bold text-white leading-snug truncate">
                {satker.namaSatker}
              </p>
            </div>
          </div>

          {/* Pernyataan Misi & Nilai Resmi */}
          <div className="space-y-3">
            <span className="inline-flex items-center px-2.5 py-1 rounded bg-[#1A365D] border border-[#FBBF24]/40 text-[11px] font-bold tracking-wider text-[#FBBF24]">
              PORTAL PENGELOLA &amp; ANEV RESMI
            </span>
            <h1 className="text-3xl font-bold leading-tight text-white">
              Kendali Mutu Pelayanan Publik {satker.namaSatker}
            </h1>
            <p className="text-sm text-[#E2E8F0] leading-relaxed">
              Sistem pemantauan Indeks Kepuasan Masyarakat (IKM) dan Persepsi Anti Korupsi (SPAK) sesuai PermenPANRB Nomor 14 Tahun 2017.
            </p>
          </div>

          {/* 3 Pilar Kemampuan Sistem */}
          <ul className="space-y-3">
            <li className="bg-[#1A365D]/70 border border-white/15 rounded-lg p-3.5 flex items-start gap-3">
              <span className="w-9 h-9 rounded-md bg-[#10243E] border border-[#FBBF24]/40 text-[#FBBF24] flex items-center justify-center shrink-0">
                <IconChart className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-white">Evaluasi IKM &amp; Mutu Otomatis</p>
                <p className="text-xs text-[#E2E8F0] mt-0.5 leading-relaxed">
                  Rekapitulasi nilai konversi, 9 unsur pelayanan, perbandingan unit, dan tren periodik secara real-time.
                </p>
              </div>
            </li>
            <li className="bg-[#1A365D]/70 border border-white/15 rounded-lg p-3.5 flex items-start gap-3">
              <span className="w-9 h-9 rounded-md bg-[#10243E] border border-[#FBBF24]/40 text-[#FBBF24] flex items-center justify-center shrink-0">
                <IconDocument className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-white">6+ Laporan Resmi &amp; Poster QR A4</p>
                <p className="text-xs text-[#E2E8F0] mt-0.5 leading-relaxed">
                  Unduh PDF Gabungan Anev (1-6) ber-kop surat, file Excel terformat, dan poster QR loket siap tempel.
                </p>
              </div>
            </li>
            <li className="bg-[#1A365D]/70 border border-white/15 rounded-lg p-3.5 flex items-start gap-3">
              <span className="w-9 h-9 rounded-md bg-[#10243E] border border-[#FBBF24]/40 text-[#FBBF24] flex items-center justify-center shrink-0">
                <IconShield className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-white">Keamanan Sesi &amp; Audit Log</p>
                <p className="text-xs text-[#E2E8F0] mt-0.5 leading-relaxed">
                  Pemisahan hak akses Super Admin, Operator, dan Pimpinan dengan pencatatan aktivitas otomatis.
                </p>
              </div>
            </li>
          </ul>
        </div>

        {/* Footer Panel Kiri */}
        <div className="pt-5 border-t border-white/15 space-y-3">
          {activePeriodName ? (
            <p className="text-xs text-[#E2E8F0]">
              Periode Survei Aktif:{" "}
              <strong className="text-[#FBBF24]">{activePeriodName}</strong>
            </p>
          ) : null}
          <Link
            href="/"
            className="focus-on-dark inline-flex items-center min-h-[44px] text-sm font-semibold text-[#FBBF24] hover:underline"
          >
            &larr; Kembali ke Portal Survei Masyarakat
          </Link>
        </div>
      </aside>

      {/* Area Autentikasi (Kanan 7 Kolom / Penuh di Mobile) */}
      <main className="flex-1 lg:col-span-7 flex flex-col items-center justify-between px-4 py-6 sm:p-8 lg:p-10 gap-6">
        {/* Bilah Pintasan Atas Desktop */}
        <div className="hidden lg:flex items-center justify-between w-full max-w-[460px] text-xs text-[#475569]">
          <span className="font-semibold text-[#10243E]">Akses Internal Petugas</span>
          <div className="flex items-center gap-3">
            <Link href="/" className="font-semibold hover:text-[#10243E] hover:underline">
              Portal Masyarakat
            </Link>
            <span aria-hidden="true" className="text-[#CBD5E1]">
              /
            </span>
            <Link href="/hasil-ikm" className="font-semibold hover:text-[#10243E] hover:underline">
              Hasil IKM Publik
            </Link>
          </div>
        </div>

        {/* Kartu Autentikasi Utama */}
        <div className="flex-1 w-full flex items-center justify-center">
          <div className="w-full max-w-[460px] bg-white border border-[#CBD5E1] border-t-4 border-t-[#10243E] rounded-lg overflow-hidden">
            {mode === "login" ? (
              <div key="mode-login" className="anim-panel-enter">
                <div className="px-6 sm:px-8 pt-6 sm:pt-7 pb-5 border-b border-[#EEF2F6] space-y-3">
                  <div>
                    <p className="text-[11px] font-bold tracking-wider text-[#9A4A06]">
                      AUTENTIKASI PETUGAS
                    </p>
                    <h2 className="mt-1 text-2xl font-bold text-[#10243E]">
                      Masuk ke Panel Pengelola
                    </h2>
                    <p className="mt-1 text-sm text-[#475569]">
                      Masukkan akun pengelola resmi {satker.namaSatker}.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {["Super Admin", "Operator Satker", "Pimpinan"].map((roleLabel) => (
                      <span
                        key={roleLabel}
                        className="inline-flex items-center px-2.5 py-0.5 rounded bg-[#F5F7FA] border border-[#CBD5E1] text-[11px] font-semibold text-[#475569]"
                      >
                        {roleLabel}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="px-6 sm:px-8 py-6 space-y-4">
                  {nextDestination ? (
                    <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-md px-3.5 py-2.5 text-xs text-[#1E40AF] font-medium">
                      Silakan masuk terlebih dahulu untuk membuka halaman yang Anda tuju.
                    </div>
                  ) : null}

                  {error ? (
                    <div
                      role="alert"
                      className="bg-[#FEF2F2] border border-[#FECACA] rounded-md p-3.5 flex items-start gap-2.5 anim-panel-enter"
                    >
                      <IconAlert className="w-5 h-5 text-[#B91C1C] shrink-0 mt-0.5" />
                      <p className="text-sm font-medium text-[#B91C1C]">{error}</p>
                    </div>
                  ) : null}

                  <form onSubmit={handleLoginSubmit} className="space-y-4" noValidate>
                    <div>
                      <label
                        htmlFor="username"
                        className="block text-sm font-semibold text-[#111827] mb-1.5"
                      >
                        Username
                      </label>
                      <div className="relative">
                        <span className="pointer-events-none absolute inset-y-0 left-0 pl-3.5 flex items-center text-[#475569]">
                          <IconUser className="w-5 h-5" />
                        </span>
                        <input
                          id="username"
                          name="username"
                          type="text"
                          autoComplete="username"
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          placeholder="Masukkan username akun"
                          className="w-full min-h-[48px] pl-11 pr-4 py-2.5 rounded-md border border-[#64748B] bg-white text-[#111827] text-base"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <label
                          htmlFor="password"
                          className="block text-sm font-semibold text-[#111827]"
                        >
                          Kata Sandi
                        </label>
                        <button
                          type="button"
                          onClick={openForgotMode}
                          className="text-xs font-semibold text-[#9A4A06] hover:text-[#7C3A04] hover:underline cursor-pointer py-1"
                        >
                          Lupa kata sandi?
                        </button>
                      </div>
                      <div className="relative">
                        <span className="pointer-events-none absolute inset-y-0 left-0 pl-3.5 flex items-center text-[#475569]">
                          <IconLock className="w-5 h-5" />
                        </span>
                        <input
                          id="password"
                          name="password"
                          type={showPassword ? "text" : "password"}
                          autoComplete="current-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          onKeyDown={handlePasswordKeyEvent}
                          onKeyUp={handlePasswordKeyEvent}
                          placeholder="Masukkan kata sandi"
                          className="w-full min-h-[48px] pl-11 pr-12 py-2.5 rounded-md border border-[#64748B] bg-white text-[#111827] text-base"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                          aria-pressed={showPassword}
                          className="absolute inset-y-0 right-0 min-w-[44px] px-3 flex items-center justify-center text-[#475569] hover:text-[#10243E] cursor-pointer rounded-r-md"
                        >
                          {showPassword ? (
                            <IconEyeOff className="w-5 h-5" />
                          ) : (
                            <IconEye className="w-5 h-5" />
                          )}
                        </button>
                      </div>
                      {capsLockOn ? (
                        <p className="mt-1.5 text-xs font-semibold text-[#92400E] anim-panel-enter">
                          Perhatian: tombol Caps Lock pada keyboard sedang aktif.
                        </p>
                      ) : null}
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full min-h-[50px] px-5 py-3 rounded-md bg-[#10243E] text-white text-base font-bold hover:bg-[#1A365D] transition-all duration-150 active:scale-[0.985] cursor-pointer disabled:opacity-60"
                    >
                      {loading ? "Memverifikasi Akun..." : "Masuk ke Dashboard"}
                    </button>
                  </form>

                  <div className="pt-2 border-t border-[#EEF2F6] flex items-center gap-2.5 text-xs text-[#475569]">
                    <IconShield className="w-4 h-4 text-[#065F46] shrink-0" />
                    <span>
                      Sesi terenkripsi HTTP-only dengan proteksi anti brute-force otomatis.
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              /* MODE LUPA KATA SANDI */
              <div key="mode-forgot" className="anim-panel-enter">
                <div className="px-6 sm:px-8 pt-5 pb-4 border-b border-[#EEF2F6] space-y-3">
                  <button
                    type="button"
                    onClick={backToLoginMode}
                    className="inline-flex items-center min-h-[36px] text-xs font-semibold text-[#10243E] hover:text-[#9A4A06] cursor-pointer"
                  >
                    &larr; Kembali ke Halaman Masuk
                  </button>
                  <div className="flex items-start gap-3">
                    <span className="w-10 h-10 rounded-md bg-[#FFFBEB] border border-[#FDE68A] text-[#9A4A06] flex items-center justify-center shrink-0">
                      <IconKey className="w-5 h-5" />
                    </span>
                    <div>
                      <h2 className="text-xl font-bold text-[#10243E]">
                        Permohonan Reset Kata Sandi
                      </h2>
                      <p className="mt-0.5 text-xs sm:text-sm text-[#475569]">
                        Ajukan permintaan reset agar diproses oleh Super Admin Satker.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="px-6 sm:px-8 py-5 space-y-4">
                  {resetResult ? (
                    <div className="space-y-4 anim-panel-enter">
                      <div
                        role="status"
                        className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg p-4 space-y-3"
                      >
                        <div className="flex items-center gap-2 text-[#065F46] font-bold text-sm">
                          <IconCheck className="w-5 h-5 shrink-0 anim-pop-once" />
                          <span>Permohonan Reset Berhasil Dicatat</span>
                        </div>
                        <div className="bg-white border border-[#A7F3D0] rounded-md px-3.5 py-2.5 flex items-center justify-between gap-2">
                          <span className="text-xs text-[#475569]">Kode Permohonan</span>
                          <span className="text-base font-bold text-[#10243E] tabular-nums tracking-wide">
                            {resetResult.ticketCode}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-[#065F46] leading-relaxed">
                          {resetResult.message}
                        </p>
                      </div>

                      {hasOfficialPhone || hasOfficialEmail ? (
                        <div className="bg-[#F5F7FA] border border-[#CBD5E1] rounded-md p-3.5 text-xs text-[#475569] space-y-1">
                          <p className="font-bold text-[#10243E]">Kontak Pengelola {satker.namaSatker}</p>
                          {hasOfficialPhone ? <p>Telepon: {satker.telepon}</p> : null}
                          {hasOfficialEmail ? <p>Email: {satker.email}</p> : null}
                        </div>
                      ) : null}

                      <button
                        type="button"
                        onClick={backToLoginMode}
                        className="w-full min-h-[48px] px-5 py-2.5 rounded-md bg-[#10243E] text-white text-sm font-bold hover:bg-[#1A365D] transition-colors cursor-pointer"
                      >
                        Kembali ke Halaman Masuk
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="bg-[#F5F7FA] border border-[#CBD5E1] rounded-md p-3.5 text-xs text-[#475569] leading-relaxed">
                        Demi keamanan data instansi, pengaturan ulang kata sandi dilakukan langsung oleh{" "}
                        <strong className="text-[#10243E]">Super Admin Satker</strong> melalui menu{" "}
                        <strong className="text-[#10243E]">Pengguna &amp; Peran</strong> setelah memverifikasi identitas Anda.
                      </div>

                      {resetError ? (
                        <div
                          role="alert"
                          className="bg-[#FEF2F2] border border-[#FECACA] rounded-md p-3.5 flex items-start gap-2.5"
                        >
                          <IconAlert className="w-5 h-5 text-[#B91C1C] shrink-0 mt-0.5" />
                          <p className="text-sm font-medium text-[#B91C1C]">{resetError}</p>
                        </div>
                      ) : null}

                      <form onSubmit={handleForgotSubmit} className="space-y-4" noValidate>
                        {/* Honeypot anti-bot tersembunyi */}
                        <div className="hidden" aria-hidden="true">
                          <label htmlFor="reset-website">Website</label>
                          <input
                            id="reset-website"
                            tabIndex={-1}
                            autoComplete="off"
                            value={honeypot}
                            onChange={(e) => setHoneypot(e.target.value)}
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="reset-username"
                            className="block text-sm font-semibold text-[#111827] mb-1.5"
                          >
                            Username Akun Anda
                          </label>
                          <div className="relative">
                            <span className="pointer-events-none absolute inset-y-0 left-0 pl-3.5 flex items-center text-[#475569]">
                              <IconUser className="w-5 h-5" />
                            </span>
                            <input
                              id="reset-username"
                              type="text"
                              required
                              value={resetUsername}
                              onChange={(e) => setResetUsername(e.target.value)}
                              placeholder="Contoh: operator atau pimpinan"
                              className="w-full min-h-[48px] pl-11 pr-4 py-2.5 rounded-md border border-[#64748B] bg-white text-[#111827] text-base"
                            />
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="reset-contact"
                            className="block text-sm font-semibold text-[#111827] mb-1.5"
                          >
                            Nama Lengkap, Unit / Bagian &amp; Kontak Konfirmasi
                          </label>
                          <textarea
                            id="reset-contact"
                            rows={2}
                            required
                            maxLength={160}
                            value={contactNote}
                            onChange={(e) => setContactNote(e.target.value)}
                            placeholder="Contoh: Bripda Andi - Operator Loket SKCK (0812xxxx)"
                            className="w-full px-3.5 py-2.5 rounded-md border border-[#64748B] bg-white text-[#111827] text-sm"
                          />
                          <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-[#475569]">
                            <span>
                              Catatan ini hanya tampil pada panel Super Admin untuk memverifikasi permohonan Anda.
                            </span>
                            <span className="font-semibold tabular-nums shrink-0">
                              {contactNote.length}/160
                            </span>
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={resetLoading}
                          className="w-full min-h-[48px] px-5 py-2.5 rounded-md bg-[#9A4A06] text-white text-sm font-bold hover:bg-[#7C3A04] transition-all duration-150 active:scale-[0.985] cursor-pointer disabled:opacity-60"
                        >
                          {resetLoading ? "Mengirim Permohonan..." : "Kirim Permohonan Reset"}
                        </button>
                      </form>

                      <details className="pt-2 border-t border-[#EEF2F6] text-xs text-[#475569]">
                        <summary className="cursor-pointer font-semibold text-[#10243E] py-1">
                          Bagaimana jika Super Admin sendiri lupa kata sandi?
                        </summary>
                        <p className="mt-1.5 leading-relaxed">
                          Jika tidak ada akun Super Admin lain yang dapat masuk, pengelola server kantor dapat mengatur ulang kata sandi Super Admin langsung melalui terminal server aplikasi (atau Prisma Studio) demi menjaga keamanan sistem.
                        </p>
                      </details>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer Halaman Login */}
        <footer className="text-center text-xs text-[#475569] space-y-1">
          <p>
            {satker.namaSatker} | Standar SKM PermenPANRB No. 14 Tahun 2017
          </p>
        </footer>
      </main>
    </div>
  );
}
