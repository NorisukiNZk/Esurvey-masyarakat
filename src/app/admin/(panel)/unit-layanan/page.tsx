"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ActiveStatusBadge } from "@/komponen/LencanaStatus";
import { EmptyState, ErrorState, LoadingState } from "@/komponen/TampilanStatus";
import { Modal } from "@/komponen/DialogModal";
import { useToast } from "@/komponen/NotifikasiToast";
import { IconDownload, IconPrinter, IconQr } from "@/komponen/Ikon";
import type { SessionPayload } from "@/pustaka/autentikasi/jwt";

interface UnitRow {
  id: string;
  code: string;
  slug: string;
  name: string;
  description: string;
  location: string;
  isActive: boolean;
  sortOrder: number;
  _count: { responses: number; followUps: number };
}

interface QrPayload {
  unit: UnitRow;
  targetUrl: string;
  dataUrl: string;
}

export default function AdminUnitsPage() {
  const { showToast } = useToast();
  const [units, setUnits] = useState<UnitRow[]>([]);
  const [session, setSession] = useState<SessionPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<UnitRow | null>(null);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [sortOrder, setSortOrder] = useState(1);
  const [saving, setSaving] = useState(false);
  const [formErr, setFormErr] = useState<string | null>(null);

  const [qrOpen, setQrOpen] = useState(false);
  const [qrMode, setQrMode] = useState<"qr" | "kiosk">("qr");
  const [qrUnit, setQrUnit] = useState<UnitRow | null>(null);
  const [qrData, setQrData] = useState<QrPayload | null>(null);
  const [qrLoading, setQrLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const canEdit = session?.role === "SUPER_ADMIN" || session?.role === "OPERATOR";

  const loadUnits = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [uRes, mRes] = await Promise.all([
        fetch("/api/admin/units"),
        fetch("/api/auth/me"),
      ]);
      const uJson = await uRes.json();
      const mJson = await mRes.json();
      if (!uRes.ok) {
        setError(uJson.error || "Gagal memuat unit layanan.");
        setLoading(false);
        return;
      }
      setUnits(uJson.data);
      if (mRes.ok) setSession(mJson.data);
      setLoading(false);
    } catch {
      setError("Gagal terhubung ke server.");
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUnits();
  }, [loadUnits]);

  const fetchQr = useCallback(async (unit: UnitRow, mode: "qr" | "kiosk") => {
    setQrLoading(true);
    setCopied(false);
    try {
      const res = await fetch(`/api/admin/units/${unit.id}/qr?mode=${mode}`);
      const json = await res.json();
      if (res.ok) setQrData(json.data);
    } finally {
      setQrLoading(false);
    }
  }, []);

  function openCreate() {
    setEditing(null);
    setCode("");
    setName("");
    setSlug("");
    setLocation("");
    setDescription("");
    setSortOrder(units.length + 1);
    setFormErr(null);
    setFormOpen(true);
  }

  function openEdit(u: UnitRow) {
    setEditing(u);
    setCode(u.code);
    setName(u.name);
    setSlug(u.slug);
    setLocation(u.location);
    setDescription(u.description);
    setSortOrder(u.sortOrder);
    setFormErr(null);
    setFormOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormErr(null);
    try {
      const url = editing ? `/api/admin/units/${editing.id}` : "/api/admin/units";
      const method = editing ? "PATCH" : "POST";
      const payload = editing
        ? { name, slug, location, description, sortOrder }
        : { code, name, slug, location, description, sortOrder };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setFormErr(json.error || "Gagal menyimpan unit layanan.");
        setSaving(false);
        return;
      }
      setFormOpen(false);
      setSaving(false);
      showToast({
        tone: "success",
        title: editing ? "Unit layanan diperbarui" : "Unit layanan ditambahkan",
        description: `${name} kini siap digunakan pada portal survei dan QR Code.`,
      });
      loadUnits();
    } catch {
      setFormErr("Koneksi terputus saat menyimpan.");
      setSaving(false);
    }
  }

  async function toggleActive(u: UnitRow) {
    try {
      const res = await fetch(`/api/admin/units/${u.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !u.isActive }),
      });
      if (!res.ok) {
        showToast({
          tone: "error",
          title: "Gagal mengubah status unit",
          description: `Status ${u.name} belum dapat diubah.`,
        });
        return;
      }
      showToast({
        tone: "info",
        title: !u.isActive ? "Unit layanan diaktifkan" : "Unit layanan dinonaktifkan",
        description: `${u.name} sekarang berstatus ${!u.isActive ? "Aktif" : "Nonaktif"}.`,
      });
      loadUnits();
    } catch {
      showToast({
        tone: "error",
        title: "Koneksi terganggu",
        description: "Gagal menghubungi server saat mengubah status unit.",
      });
    }
  }

  function openQrModal(u: UnitRow) {
    setQrUnit(u);
    setQrMode("qr");
    setQrOpen(true);
    fetchQr(u, "qr");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#10243E]">Unit Layanan &amp; QR Code</h1>
          <p className="mt-1 text-sm text-[#475569]">
            Kelola loket pelayanan publik Satker dan buat QR Code siap tempel agar masyarakat langsung menilai unit terkait.
          </p>
        </div>
        {canEdit ? (
          <button
            type="button"
            onClick={openCreate}
            className="min-h-[44px] px-4 py-2 rounded-md bg-[#9A4A06] text-white text-sm font-semibold hover:bg-[#7C3A04] transition-colors cursor-pointer"
          >
            Tambah Unit Layanan
          </button>
        ) : null}
      </div>

      {loading ? (
        <LoadingState message="Memuat daftar unit layanan..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadUnits} />
      ) : units.length === 0 ? (
        <EmptyState
          title="Belum ada unit layanan"
          description="Tambahkan unit pelayanan pertama seperti Satpas SIM, SKCK, atau SPKT."
        />
      ) : (
        <section className="bg-white border border-[#CBD5E1] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="bg-[#10243E] text-white">
                <tr>
                  <th className="px-4 py-3 font-semibold">Unit Layanan</th>
                  <th className="px-4 py-3 font-semibold">Tautan QR</th>
                  <th className="px-4 py-3 font-semibold text-right">Respon</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#CBD5E1]">
                {units.map((u) => (
                  <tr key={u.id} className="hover:bg-[#F5F7FA]">
                    <td className="px-4 py-3.5">
                      <p className="font-bold text-[#10243E]">
                        {u.name}{" "}
                        <span className="text-xs font-semibold text-[#9A4A06]">({u.code})</span>
                      </p>
                      <p className="text-xs text-[#475569]">{u.location || u.description}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-[#475569] whitespace-nowrap">
                      /s/{u.slug}
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold tabular-nums">
                      {u._count.responses}
                    </td>
                    <td className="px-4 py-3.5">
                      <ActiveStatusBadge active={u.isActive} />
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => openQrModal(u)}
                          className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-md bg-[#10243E] text-white text-xs font-semibold hover:bg-[#1A365D] cursor-pointer"
                        >
                          <IconQr className="w-4 h-4" />
                          QR Code
                        </button>
                        <a
                          href={`/api/admin/units/${u.id}/scorecard`}
                          className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-md bg-[#9A4A06] text-white text-xs font-semibold hover:bg-[#7C3A04]"
                        >
                          <IconDownload className="w-4 h-4" />
                          Rapor PDF
                        </a>
                        {canEdit ? (
                          <>
                            <button
                              type="button"
                              onClick={() => openEdit(u)}
                              className="min-h-[40px] px-3 py-1.5 rounded-md border border-[#64748B] bg-white text-[#111827] text-xs font-semibold hover:bg-[#F5F7FA] cursor-pointer"
                            >
                              Ubah
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleActive(u)}
                              className="min-h-[40px] px-3 py-1.5 rounded-md border border-[#CBD5E1] bg-white text-[#475569] text-xs font-semibold hover:border-[#10243E] hover:text-[#111827] cursor-pointer"
                            >
                              {u.isActive ? "Nonaktifkan" : "Aktifkan"}
                            </button>
                          </>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Modal Tambah / Edit Unit */}
      <Modal
        open={formOpen}
        title={editing ? `Ubah Unit Layanan (${editing.code})` : "Tambah Unit Layanan Baru"}
        onClose={() => setFormOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formErr ? (
            <p className="text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded p-3">
              {formErr}
            </p>
          ) : null}
          {!editing ? (
            <div>
              <label htmlFor="u-code" className="block text-xs font-semibold text-[#111827] mb-1">
                Kode Unit (huruf kapital, tanpa spasi)
              </label>
              <input
                id="u-code"
                required
                value={code}
                onChange={(e) => {
                  const val = e.target.value.toUpperCase();
                  setCode(val);
                  if (!slug) setSlug(val.toLowerCase().replace(/[^a-z0-9]+/g, "-"));
                }}
                placeholder="Contoh: BPKB"
                className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] text-sm"
              />
            </div>
          ) : null}
          <div>
            <label htmlFor="u-name" className="block text-xs font-semibold text-[#111827] mb-1">
              Nama Unit Layanan
            </label>
            <input
              id="u-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Pelayanan BPKB"
              className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] text-sm"
            />
          </div>
          <div>
            <label htmlFor="u-slug" className="block text-xs font-semibold text-[#111827] mb-1">
              Slug Tautan QR (/s/slug)
            </label>
            <input
              id="u-slug"
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
              placeholder="contoh: pelayanan-bpkb"
              className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] text-sm"
            />
          </div>
          <div>
            <label htmlFor="u-loc" className="block text-xs font-semibold text-[#111827] mb-1">
              Lokasi Loket
            </label>
            <input
              id="u-loc"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Gedung Pelayanan Terpadu Lantai 1"
              className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] text-sm"
            />
          </div>
          <div>
            <label htmlFor="u-desc" className="block text-xs font-semibold text-[#111827] mb-1">
              Deskripsi Singkat
            </label>
            <textarea
              id="u-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-md border border-[#64748B] text-sm"
            />
          </div>
          <div>
            <label htmlFor="u-order" className="block text-xs font-semibold text-[#111827] mb-1">
              Urutan Tampil
            </label>
            <input
              id="u-order"
              type="number"
              min={0}
              value={sortOrder}
              onChange={(e) => setSortOrder(Number(e.target.value))}
              className="w-28 min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] text-sm"
            />
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="min-h-[44px] px-4 py-2 rounded-md border border-[#64748B] text-sm font-semibold text-[#111827] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-5 py-2 rounded-md bg-[#10243E] text-white text-sm font-semibold hover:bg-[#1A365D] cursor-pointer disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : "Simpan Unit"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal QR Code Poster Siap Cetak */}
      <Modal
        open={qrOpen}
        title={qrUnit ? `QR Code: ${qrUnit.name}` : "QR Code Unit Layanan"}
        description="Tempel QR Code di meja loket agar masyarakat dapat langsung menilai layanan tanpa memilih unit."
        onClose={() => setQrOpen(false)}
      >
        <div className="space-y-4">
          <div className="flex gap-2 no-print">
            {(
              [
                { value: "qr", label: "Tautan HP / QR Loket" },
                { value: "kiosk", label: "Tautan Tablet Kiosk" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setQrMode(opt.value);
                  if (qrUnit) fetchQr(qrUnit, opt.value);
                }}
                className={`flex-1 min-h-[44px] px-3 py-2 rounded-md text-xs sm:text-sm font-semibold border cursor-pointer ${
                  qrMode === opt.value
                    ? "bg-[#10243E] text-white border-[#10243E]"
                    : "bg-white text-[#111827] border-[#64748B]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {qrLoading || !qrData ? (
            <LoadingState message="Membuat QR Code resolusi tinggi..." />
          ) : (
            <div className="border-2 border-[#10243E] rounded-lg p-6 text-center bg-white space-y-3">
              <p className="text-xs font-bold text-[#9A4A06]">
                SURVEI KEPUASAN MASYARAKAT (E-SURVEY POLRI)
              </p>
              <h3 className="text-xl font-bold text-[#10243E]">{qrData.unit.name}</h3>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrData.dataUrl}
                alt={`QR Code Survei ${qrData.unit.name}`}
                className="w-56 h-56 mx-auto border border-[#CBD5E1] rounded p-2"
              />
              <p className="text-sm font-medium text-[#111827]">
                Pindai QR Code ini dengan kamera ponsel untuk menilai pelayanan kami.
              </p>
              <p className="text-xs text-[#475569] break-all">{qrData.targetUrl}</p>
            </div>
          )}

          {qrData ? (
            <div className="flex flex-wrap justify-end gap-2 no-print">
              <button
                type="button"
                onClick={async () => {
                  try {
                    if (navigator.clipboard && window.isSecureContext) {
                      await navigator.clipboard.writeText(qrData.targetUrl);
                    } else {
                      const el = document.createElement("textarea");
                      el.value = qrData.targetUrl;
                      el.style.position = "fixed";
                      el.style.opacity = "0";
                      document.body.appendChild(el);
                      el.select();
                      document.execCommand("copy");
                      document.body.removeChild(el);
                    }
                    setCopied(true);
                    showToast({
                      tone: "success",
                      title: "Tautan QR berhasil disalin",
                      description: qrData.targetUrl,
                    });
                  } catch {
                    setCopied(false);
                  }
                }}
                className="min-h-[44px] px-4 py-2 rounded-md border border-[#64748B] bg-white text-sm font-semibold text-[#111827] cursor-pointer"
              >
                {copied ? "Tautan Disalin" : "Salin Tautan"}
              </button>
              <a
                href={qrData.dataUrl}
                download={`qr-${qrData.unit.slug}-${qrMode}.png`}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-md bg-[#9A4A06] text-white text-sm font-semibold hover:bg-[#7C3A04]"
              >
                <IconDownload className="w-4 h-4" />
                Unduh PNG
              </a>
              <a
                href={`/admin/unit-layanan/${qrData.unit.id}/poster?mode=${qrMode}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-md bg-[#10243E] text-white text-sm font-semibold hover:bg-[#1A365D]"
              >
                <IconPrinter className="w-4 h-4" />
                Cetak Poster A4
              </a>
            </div>
          ) : null}
        </div>
      </Modal>
    </div>
  );
}
