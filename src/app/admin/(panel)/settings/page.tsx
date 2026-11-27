"use client";

import React, { useCallback, useEffect, useState } from "react";
import { BrandMark } from "@/components/BrandMark";
import { ErrorState, LoadingState } from "@/components/StateView";
import type { SessionPayload } from "@/lib/auth/jwt";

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
  const [form, setForm] = useState<SettingData | null>(null);
  const [session, setSession] = useState<SessionPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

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
      if (mRes.ok) setSession(mJson.data);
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
      setUploading(false);
    } catch {
      setError("Gagal mengunggah berkas logo.");
      setUploading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#10243E]">Pengaturan Satker &amp; Kop Laporan</h1>
        <p className="mt-1 text-sm text-[#475569]">
          Identitas Satker, logo resmi, kop surat, dan pejabat penandatangan digunakan otomatis pada portal publik serta seluruh ekspor laporan PDF.
        </p>
      </div>

      {loading ? (
        <LoadingState message="Memuat pengaturan Satker..." />
      ) : !form ? (
        <ErrorState message={error || "Data pengaturan tidak tersedia."} onRetry={loadSettings} />
      ) : (
        <div className="space-y-5">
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
              Mode tampilan saja. Hanya akun Super Admin yang dapat mengubah identitas Satker dan kop laporan.
            </div>
          ) : null}

          {/* Upload Logo Resmi */}
          <section className="bg-white border border-[#CBD5E1] rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <BrandMark logoPath={form.logoPath} namaSatker={form.namaSatker} />
              <div>
                <h2 className="text-base font-bold text-[#10243E]">Logo Resmi Satker</h2>
                <p className="text-xs text-[#475569]">
                  Format PNG, JPG, atau WebP (maksimal 2 MB). Jika belum diunggah, sistem menampilkan penanda placeholder jujur.
                </p>
              </div>
            </div>
            {isSuperAdmin ? (
              <label className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-md border border-[#10243E] text-[#10243E] text-sm font-semibold hover:bg-[#F5F7FA] cursor-pointer shrink-0">
                {uploading ? "Mengunggah..." : "Unggah Logo"}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleLogoUpload}
                  className="sr-only"
                  disabled={uploading}
                />
              </label>
            ) : null}
          </section>

          <form onSubmit={handleSave} className="bg-white border border-[#CBD5E1] rounded-lg p-6 space-y-5">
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
        </div>
      )}
    </div>
  );
}
