"use client";

import React, { useCallback, useEffect, useState } from "react";
import { BrandMark } from "@/komponen/LogoSatker";
import { ErrorState, LoadingState } from "@/komponen/TampilanStatus";
import { Modal } from "@/komponen/DialogModal";
import { useToast } from "@/komponen/NotifikasiToast";
import { IndikatorKekuatanSandi } from "@/komponen/IndikatorKekuatanSandi";
import type { SessionPayload } from "@/pustaka/autentikasi/jwt";

interface SettingData {
  namaSatker: string;
  alamat: string;
  telepon: string;
  email: string;
  kopBaris1: string;
  kopBaris2: string;
  logoPath: string | null;
  namaPimpinan: string;
  pangkatNrpPimpinan: string;
  jabatanPimpinan: string;
}

export default function AdminSettingsPage() {
  const { showToast } = useToast();
  const [form, setForm] = useState<SettingData | null>(null);
  const [session, setSession] = useState<SessionPayload | null>(null);
  const [demoCounts, setDemoCounts] = useState<{ demoResponses: number; realResponses: number } | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Ganti password sendiri (semua peran)
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwSaving, setPwSaving] = useState(false);
  const [pwErr, setPwErr] = useState<string | null>(null);
  const [pwOk, setPwOk] = useState<string | null>(null);

  // Hapus data simulasi (Super Admin)
  const [purgeModalOpen, setPurgeModalOpen] = useState(false);
  const [purging, setPurging] = useState(false);

  const isSuperAdmin = session?.role === "SUPER_ADMIN";

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [sRes, mRes] = await Promise.all([
        fetch("/api/admin/settings"),
        fetch("/api/auth/me"),
      ]);
      const sJson = await sRes.json();
      const mJson = await mRes.json();
      if (!sRes.ok) {
        setError(sJson.error || "Gagal memuat pengaturan Satker.");
        setLoading(false);
        return;
      }
      setForm(sJson.data);
      if (mRes.ok) {
        setSession(mJson.data);
        if (mJson.data?.role === "SUPER_ADMIN") {
          const dRes = await fetch("/api/admin/demo-data");
          if (dRes.ok) {
            const dJson = await dRes.json();
            setDemoCounts(dJson.data);
          }
        }
      }
      setLoading(false);
    } catch {
      setError("Koneksi terganggu.");
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form || !isSuperAdmin) return;
    setSaving(true);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal menyimpan pengaturan.");
        setSaving(false);
        return;
      }
      setForm(json.data);
      setNotice("Pengaturan Satker dan format kop surat laporan PDF berhasil disimpan.");
      showToast({
        tone: "success",
        title: "Pengaturan Satker disimpan",
        description: "Identitas Satker dan kop surat laporan PDF telah diperbarui.",
      });
      setSaving(false);
    } catch {
      setError("Koneksi terganggu saat menyimpan.");
      setSaving(false);
    }
  }

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !isSuperAdmin) return;
    setUploading(true);
    setNotice(null);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("logo", file);
      const res = await fetch("/api/admin/settings", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal mengunggah logo.");
        setUploading(false);
        return;
      }
      setForm(json.data);
      setNotice("Logo resmi Satker berhasil diperbarui.");
      showToast({
        tone: "success",
        title: "Logo resmi diperbarui",
        description: "Logo baru langsung diterapkan pada portal publik dan PDF resmi.",
      });
      setUploading(false);
    } catch {
      setError("Gagal mengunggah berkas logo.");
      setUploading(false);
    }
  }

  async function handleChangeOwnPassword(e: React.FormEvent) {
    e.preventDefault();
    setPwSaving(true);
    setPwErr(null);
    setPwOk(null);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });
      const json = await res.json();
      if (!res.ok) {
        setPwErr(json.error || "Gagal mengganti password.");
        setPwSaving(false);
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPwOk("Password akun Anda berhasil diperbarui.");
      showToast({
        tone: "success",
        title: "Kata sandi diperbarui",
        description: "Gunakan kata sandi baru Anda pada sesi masuk berikutnya.",
      });
      setPwSaving(false);
    } catch {
      setPwErr("Koneksi terganggu saat memperbarui password.");
      setPwSaving(false);
    }
  }

  async function handlePurgeDemo() {
    setPurging(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/demo-data", { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal menghapus data simulasi.");
        setPurging(false);
        return;
      }
      setPurgeModalOpen(false);
      setPurging(false);
      setNotice(
        `${json.data.deletedCount} data respon simulasi berhasil dihapus. Data asli, akun, unit layanan, dan pengaturan tetap utuh.`
      );
      showToast({
        tone: "success",
        title: "Data simulasi dibersihkan",
        description: `${json.data.deletedCount} respon simulasi berhasil dihapus.`,
      });
      loadSettings();
    } catch {
      setError("Koneksi terganggu saat menghapus data simulasi.");
      setPurging(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#10243E]">Pengaturan Satker &amp; Keamanan Akun</h1>
        <p className="mt-1 text-sm text-[#475569]">
          Kelola identitas Satker, kop surat laporan PDF, password akun pribadi, serta pembersihan data uji simulasi.
        </p>
      </div>

      {loading ? (
        <LoadingState message="Memuat pengaturan Satker..." />
      ) : !form ? (
        <ErrorState message={error || "Data pengaturan tidak tersedia."} onRetry={loadSettings} />
      ) : (
        <div className="space-y-6">
          {error ? <ErrorState message={error} /> : null}
          {notice ? (
            <div
              role="status"
              className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-md px-4 py-3 text-sm font-semibold text-[#065F46]"
            >
              {notice}
            </div>
          ) : null}

          {!isSuperAdmin ? (
            <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-md px-4 py-3 text-sm text-[#92400E]">
              Identitas Satker dan kop surat hanya dapat diubah oleh akun Super Admin. Anda tetap dapat mengganti password akun pribadi di bagian bawah halaman ini.
            </div>
          ) : null}

          {/* Upload Logo Resmi */}
          <section className="bg-white border border-[#CBD5E1] rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <BrandMark logoPath={form.logoPath} namaSatker={form.namaSatker} />
              <div>
                <h2 className="text-base font-bold text-[#10243E]">Logo Resmi Satker</h2>
                <p className="text-xs text-[#475569]">
                  Format PNG atau JPG (maksimal 2 MB). Digunakan pada portal publik, poster QR A4, dan kop surat laporan PDF.
                </p>
              </div>
            </div>
            {isSuperAdmin ? (
              <label className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-md border border-[#10243E] text-[#10243E] text-sm font-semibold hover:bg-[#F5F7FA] cursor-pointer shrink-0">
                {uploading ? "Mengunggah..." : "Unggah Logo"}
                <input
                  type="file"
                  accept="image/png,image/jpeg"
                  onChange={handleLogoUpload}
                  className="sr-only"
                  disabled={uploading}
                />
              </label>
            ) : null}
          </section>

          {/* Form Profil Satker & Kop Surat */}
          <form onSubmit={handleSave} className="bg-white border border-[#CBD5E1] rounded-lg p-6 space-y-5">
            <h2 className="text-base font-bold text-[#10243E]">Identitas Satker &amp; Kop Laporan PDF</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="st-nama" className="block text-xs font-semibold text-[#111827] mb-1">
                  Nama Satker / Polres
                </label>
                <input
                  id="st-nama"
                  disabled={!isSuperAdmin}
                  value={form.namaSatker}
                  onChange={(e) => setForm({ ...form, namaSatker: e.target.value })}
                  className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] text-sm disabled:bg-[#EEF2F6]"
                />
              </div>
              <div>
                <label htmlFor="st-telp" className="block text-xs font-semibold text-[#111827] mb-1">
                  Telepon Resmi
                </label>
                <input
                  id="st-telp"
                  disabled={!isSuperAdmin}
                  value={form.telepon}
                  onChange={(e) => setForm({ ...form, telepon: e.target.value })}
                  className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] text-sm disabled:bg-[#EEF2F6]"
                />
              </div>
              <div className="md:col-span-2">
                <label htmlFor="st-alamat" className="block text-xs font-semibold text-[#111827] mb-1">
                  Alamat Lengkap
                </label>
                <input
                  id="st-alamat"
                  disabled={!isSuperAdmin}
                  value={form.alamat}
                  onChange={(e) => setForm({ ...form, alamat: e.target.value })}
                  className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] text-sm disabled:bg-[#EEF2F6]"
                />
              </div>
              <div>
                <label htmlFor="st-email" className="block text-xs font-semibold text-[#111827] mb-1">
                  Email Pelayanan
                </label>
                <input
                  id="st-email"
                  disabled={!isSuperAdmin}
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] text-sm disabled:bg-[#EEF2F6]"
                />
              </div>
              <div>
                <label htmlFor="st-kop1" className="block text-xs font-semibold text-[#111827] mb-1">
                  Kop Surat Baris 1
                </label>
                <input
                  id="st-kop1"
                  disabled={!isSuperAdmin}
                  value={form.kopBaris1}
                  onChange={(e) => setForm({ ...form, kopBaris1: e.target.value })}
                  className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] text-sm disabled:bg-[#EEF2F6]"
                />
              </div>
              <div className="md:col-span-2">
                <label htmlFor="st-kop2" className="block text-xs font-semibold text-[#111827] mb-1">
                  Kop Surat Baris 2
                </label>
                <input
                  id="st-kop2"
                  disabled={!isSuperAdmin}
                  value={form.kopBaris2}
                  onChange={(e) => setForm({ ...form, kopBaris2: e.target.value })}
                  className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] text-sm disabled:bg-[#EEF2F6]"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-[#CBD5E1] grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label htmlFor="st-jab" className="block text-xs font-semibold text-[#111827] mb-1">
                  Jabatan Penandatangan PDF
                </label>
                <input
                  id="st-jab"
                  disabled={!isSuperAdmin}
                  value={form.jabatanPimpinan}
                  onChange={(e) => setForm({ ...form, jabatanPimpinan: e.target.value })}
                  className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] text-sm disabled:bg-[#EEF2F6]"
                />
              </div>
              <div>
                <label htmlFor="st-pimp" className="block text-xs font-semibold text-[#111827] mb-1">
                  Nama Pimpinan
                </label>
                <input
                  id="st-pimp"
                  disabled={!isSuperAdmin}
                  value={form.namaPimpinan}
                  onChange={(e) => setForm({ ...form, namaPimpinan: e.target.value })}
                  className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] text-sm disabled:bg-[#EEF2F6]"
                />
              </div>
              <div>
                <label htmlFor="st-nrp" className="block text-xs font-semibold text-[#111827] mb-1">
                  Pangkat / NRP
                </label>
                <input
                  id="st-nrp"
                  disabled={!isSuperAdmin}
                  value={form.pangkatNrpPimpinan}
                  onChange={(e) => setForm({ ...form, pangkatNrpPimpinan: e.target.value })}
                  className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] text-sm disabled:bg-[#EEF2F6]"
                />
              </div>
            </div>

            {isSuperAdmin ? (
              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[48px] px-6 py-2.5 rounded-md bg-[#10243E] text-white text-sm font-semibold hover:bg-[#1A365D] cursor-pointer disabled:opacity-60"
                >
                  {saving ? "Menyimpan..." : "Simpan Pengaturan Satker"}
                </button>
              </div>
            ) : null}
          </form>

          {/* Ganti Password Akun Pribadi (Semua Peran) */}
          <form
            onSubmit={handleChangeOwnPassword}
            className="bg-white border border-[#CBD5E1] rounded-lg p-6 space-y-4"
          >
            <div>
              <h2 className="text-base font-bold text-[#10243E]">
                Keamanan Akun Saya (Ganti Password)
              </h2>
              <p className="text-xs text-[#475569] mt-0.5">
                Perbarui password login akun <strong>{session?.username}</strong> secara berkala.
              </p>
            </div>

            {pwErr ? (
              <p
                role="alert"
                className="text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded p-3"
              >
                {pwErr}
              </p>
            ) : null}
            {pwOk ? (
              <p
                role="status"
                className="text-sm font-semibold text-[#065F46] bg-[#ECFDF5] border border-[#A7F3D0] rounded p-3"
              >
                {pwOk}
              </p>
            ) : null}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label htmlFor="pw-cur" className="block text-xs font-semibold text-[#111827] mb-1">
                  Password Saat Ini
                </label>
                <input
                  id="pw-cur"
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] text-sm"
                />
              </div>
              <div>
                <label htmlFor="pw-new" className="block text-xs font-semibold text-[#111827] mb-1">
                  Password Baru (min. 8 karakter)
                </label>
                <input
                  id="pw-new"
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] text-sm"
                />
                <IndikatorKekuatanSandi password={newPassword} />
              </div>
              <div>
                <label htmlFor="pw-conf" className="block text-xs font-semibold text-[#111827] mb-1">
                  Konfirmasi Password Baru
                </label>
                <input
                  id="pw-conf"
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={pwSaving}
                className="min-h-[44px] px-5 py-2 rounded-md bg-[#9A4A06] text-white text-sm font-semibold hover:bg-[#7C3A04] cursor-pointer disabled:opacity-60"
              >
                {pwSaving ? "Memperbarui..." : "Perbarui Password Saya"}
              </button>
            </div>
          </form>

          {/* Cadangan Data Sistem (Khusus Super Admin) */}
          {isSuperAdmin ? (
            <section className="bg-white border border-[#CBD5E1] rounded-lg p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-[#10243E]">
                  Cadangan Data Sistem (Arsip JSON)
                </h2>
                <p className="mt-1 text-sm text-[#475569]">
                  Unduh salinan lengkap profil Satker, unit layanan, periode, kuesioner, seluruh respon valid, dan catatan tindak lanjut (tanpa menyertakan password hash maupun IP) untuk arsip tutup tahun atau migrasi server.
                </p>
              </div>
              <a
                href="/api/admin/backup"
                onClick={() =>
                  showToast({
                    tone: "info",
                    title: "Mengunduh arsip cadangan JSON",
                    description: "Berkas cadangan data sistem sedang disiapkan oleh server.",
                  })
                }
                className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-md bg-[#10243E] text-white text-sm font-semibold hover:bg-[#1A365D] transition-colors shrink-0"
              >
                Unduh Cadangan (.json)
              </a>
            </section>
          ) : null}

          {/* Pembersihan Data Simulasi (Khusus Super Admin) */}
          {isSuperAdmin && demoCounts ? (
            <section className="bg-white border border-[#FECACA] rounded-lg p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-[#B91C1C]">
                  Pembersihan Data Uji Simulasi (Persiapan Go-Live)
                </h2>
                <p className="mt-1 text-sm text-[#475569]">
                  Saat ini terdapat{" "}
                  <strong className="text-[#111827] tabular-nums">
                    {demoCounts.demoResponses} respon simulasi
                  </strong>{" "}
                  dan{" "}
                  <strong className="text-[#111827] tabular-nums">
                    {demoCounts.realResponses} respon masyarakat asli
                  </strong>
                  . Menghapus data simulasi tidak akan menyentuh data asli, unit layanan, kuesioner, maupun pengaturan Satker.
                </p>
              </div>
              <button
                type="button"
                disabled={demoCounts.demoResponses === 0}
                onClick={() => setPurgeModalOpen(true)}
                className="min-h-[44px] px-4 py-2 rounded-md bg-[#B91C1C] text-white text-sm font-semibold hover:bg-[#991B1B] cursor-pointer disabled:opacity-40 shrink-0"
              >
                {demoCounts.demoResponses === 0
                  ? "Data Simulasi Sudah Bersih"
                  : `Hapus ${demoCounts.demoResponses} Data Simulasi`}
              </button>
            </section>
          ) : null}

          <Modal
            open={purgeModalOpen}
            title="Konfirmasi Hapus Data Simulasi"
            description="Tindakan ini akan menghapus permanen seluruh respon berstatus simulasi (isDemo=true) beserta tindak lanjut simulasinya."
            onClose={() => setPurgeModalOpen(false)}
          >
            <div className="space-y-4">
              <p className="text-sm text-[#111827]">
                Total <strong>{demoCounts?.demoResponses ?? 0}</strong> respon simulasi akan dihapus. Data asli masyarakat ({demoCounts?.realResponses ?? 0} respon), akun admin, unit layanan, dan template survei tidak akan terhapus.
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPurgeModalOpen(false)}
                  className="min-h-[44px] px-4 py-2 rounded-md border border-[#64748B] text-sm font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={purging}
                  onClick={handlePurgeDemo}
                  className="min-h-[44px] px-5 py-2 rounded-md bg-[#B91C1C] text-white text-sm font-semibold hover:bg-[#991B1B] cursor-pointer disabled:opacity-60"
                >
                  {purging ? "Menghapus..." : "Ya, Hapus Data Simulasi"}
                </button>
              </div>
            </div>
          </Modal>
        </div>
      )}
    </div>
  );
}
