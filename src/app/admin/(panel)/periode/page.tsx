"use client";

import React, { useCallback, useEffect, useState } from "react";
import { PERIOD_TYPE_LABELS, formatDateId } from "@/pustaka/konstanta";
import { ActiveStatusBadge } from "@/komponen/LencanaStatus";
import { EmptyState, ErrorState, LoadingState } from "@/komponen/TampilanStatus";
import { Modal } from "@/komponen/DialogModal";
import { useToast } from "@/komponen/NotifikasiToast";

interface PeriodRow {
  id: string;
  name: string;
  periodType: "BULANAN" | "TRIWULAN" | "SEMESTER" | "TAHUNAN";
  year: number;
  quarter: number | null;
  startDate: string;
  endDate: string;
  targetRespondents: number;
  isActive: boolean;
  _count: { responses: number };
}

export default function AdminPeriodsPage() {
  const { showToast } = useToast();
  const [periods, setPeriods] = useState<PeriodRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Modal Tambah Periode
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [periodType, setPeriodType] = useState<"BULANAN" | "TRIWULAN" | "SEMESTER" | "TAHUNAN">(
    "TRIWULAN"
  );
  const [year, setYear] = useState(2027);
  const [quarter, setQuarter] = useState<number>(1);
  const [startDate, setStartDate] = useState("2027-01-01");
  const [endDate, setEndDate] = useState("2027-03-31");
  const [targetRespondents, setTargetRespondents] = useState(150);
  const [isActive, setIsActive] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formErr, setFormErr] = useState<string | null>(null);

  // Modal Ubah Nama & Target Periode
  const [editing, setEditing] = useState<PeriodRow | null>(null);
  const [editName, setEditName] = useState("");
  const [editTarget, setEditTarget] = useState(150);
  const [editSaving, setEditSaving] = useState(false);
  const [editErr, setEditErr] = useState<string | null>(null);

  const loadPeriods = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/periods");
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal memuat daftar periode.");
        setLoading(false);
        return;
      }
      setPeriods(json.data);
      setLoading(false);
    } catch {
      setError("Koneksi terganggu saat memuat periode.");
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPeriods();
  }, [loadPeriods]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormErr(null);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/periods", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          periodType,
          year,
          quarter: periodType === "TRIWULAN" ? quarter : null,
          startDate,
          endDate,
          targetRespondents,
          isActive,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFormErr(json.error || "Gagal menambah periode.");
        setSaving(false);
        return;
      }
      setOpen(false);
      setSaving(false);
      setNotice(`Periode "${json.data.name}" berhasil ditambahkan.`);
      showToast({
        tone: "success",
        title: "Periode survei ditambahkan",
        description: `Periode "${json.data.name}" berhasil disimpan.`,
      });
      loadPeriods();
    } catch {
      setFormErr("Koneksi terganggu.");
      setSaving(false);
    }
  }

  function openEdit(p: PeriodRow) {
    setEditing(p);
    setEditName(p.name);
    setEditTarget(p.targetRespondents);
    setEditErr(null);
  }

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setEditSaving(true);
    setEditErr(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/periods/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName.trim(),
          targetRespondents: Number(editTarget),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setEditErr(json.error || "Gagal memperbarui periode.");
        setEditSaving(false);
        return;
      }
      setEditing(null);
      setEditSaving(false);
      setNotice(`Periode "${json.data.name}" berhasil diperbarui (target ${json.data.targetRespondents}).`);
      showToast({
        tone: "success",
        title: "Periode diperbarui",
        description: `"${json.data.name}" (target ${json.data.targetRespondents} responden).`,
      });
      loadPeriods();
    } catch {
      setEditErr("Koneksi terganggu.");
      setEditSaving(false);
    }
  }

  async function activatePeriod(id: string) {
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/periods/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: true }),
      });
      if (!res.ok) {
        showToast({
          tone: "error",
          title: "Gagal mengaktifkan periode",
          description: "Terjadi kendala saat memperbarui periode aktif.",
        });
        return;
      }
      setNotice("Periode aktif berhasil diperbarui.");
      showToast({
        tone: "success",
        title: "Periode aktif diperbarui",
        description: "Respon masyarakat berikutnya akan tercatat pada periode ini.",
      });
      loadPeriods();
    } catch {
      showToast({
        tone: "error",
        title: "Koneksi terganggu",
        description: "Tidak dapat menghubungi server saat mengaktifkan periode.",
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#10243E]">Periode Survei &amp; Target Sampel</h1>
          <p className="mt-1 text-sm text-[#475569]">
            Atur periode pengumpulan data (Triwulan, Semester, atau Bulanan) dan target responden minimal.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setName("");
            setFormErr(null);
            setOpen(true);
          }}
          className="min-h-[44px] px-4 py-2 rounded-md bg-[#9A4A06] text-white text-sm font-semibold hover:bg-[#7C3A04] cursor-pointer"
        >
          Tambah Periode
        </button>
      </div>

      {notice ? (
        <div
          role="status"
          className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-md px-4 py-3 text-sm font-semibold text-[#065F46]"
        >
          {notice}
        </div>
      ) : null}

      {loading ? (
        <LoadingState message="Memuat daftar periode..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadPeriods} />
      ) : periods.length === 0 ? (
        <EmptyState
          title="Belum ada periode survei"
          description="Buat minimal satu periode aktif agar respon masyarakat dapat dicatat."
        />
      ) : (
        <section className="bg-white border border-[#CBD5E1] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="bg-[#10243E] text-white">
                <tr>
                  <th className="px-4 py-3 font-semibold">Nama Periode</th>
                  <th className="px-4 py-3 font-semibold">Tipe</th>
                  <th className="px-4 py-3 font-semibold">Rentang Tanggal</th>
                  <th className="px-4 py-3 font-semibold text-right">Masuk / Target</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#CBD5E1]">
                {periods.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F5F7FA]">
                    <td className="px-4 py-3 font-bold text-[#10243E]">{p.name}</td>
                    <td className="px-4 py-3 text-[#475569]">
                      {PERIOD_TYPE_LABELS[p.periodType] ?? p.periodType}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#475569] whitespace-nowrap">
                      {formatDateId(p.startDate)} s.d. {formatDateId(p.endDate)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">
                      {p._count.responses} / {p.targetRespondents}
                    </td>
                    <td className="px-4 py-3">
                      <ActiveStatusBadge active={p.isActive} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="min-h-[40px] px-3 py-1.5 rounded-md border border-[#64748B] bg-white text-[#111827] text-xs font-semibold hover:bg-[#F5F7FA] cursor-pointer"
                        >
                          Ubah Target
                        </button>
                        {!p.isActive ? (
                          <button
                            type="button"
                            onClick={() => activatePeriod(p.id)}
                            className="min-h-[40px] px-3 py-1.5 rounded-md bg-[#10243E] text-white text-xs font-semibold hover:bg-[#1A365D] transition-colors cursor-pointer"
                          >
                            Jadikan Aktif
                          </button>
                        ) : (
                          <span className="text-xs font-semibold text-[#065F46]">
                            Sedang Berjalan
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Modal Tambah Periode */}
      <Modal open={open} title="Tambah Periode Survei" onClose={() => setOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-4">
          {formErr ? (
            <p className="text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded p-3">
              {formErr}
            </p>
          ) : null}
          <div>
            <label htmlFor="p-name" className="block text-xs font-semibold text-[#111827] mb-1">
              Nama Periode
            </label>
            <input
              id="p-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Triwulan I 2027"
              className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="p-type" className="block text-xs font-semibold text-[#111827] mb-1">
                Jenis Periode
              </label>
              <select
                id="p-type"
                value={periodType}
                onChange={(e) =>
                  setPeriodType(e.target.value as "BULANAN" | "TRIWULAN" | "SEMESTER" | "TAHUNAN")
                }
                className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] bg-white text-sm"
              >
                <option value="BULANAN">Bulanan</option>
                <option value="TRIWULAN">Triwulan</option>
                <option value="SEMESTER">Semester</option>
                <option value="TAHUNAN">Tahunan</option>
              </select>
            </div>
            <div>
              <label htmlFor="p-year" className="block text-xs font-semibold text-[#111827] mb-1">
                Tahun
              </label>
              <input
                id="p-year"
                type="number"
                required
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] text-sm"
              />
            </div>
            <div>
              <label htmlFor="p-target" className="block text-xs font-semibold text-[#111827] mb-1">
                Target Responden
              </label>
              <input
                id="p-target"
                type="number"
                min={1}
                required
                value={targetRespondents}
                onChange={(e) => setTargetRespondents(Number(e.target.value))}
                className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] text-sm"
              />
            </div>
          </div>
          {periodType === "TRIWULAN" ? (
            <div>
              <label htmlFor="p-q" className="block text-xs font-semibold text-[#111827] mb-1">
                Triwulan ke-
              </label>
              <select
                id="p-q"
                value={quarter}
                onChange={(e) => setQuarter(Number(e.target.value))}
                className="w-40 min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] bg-white text-sm"
              >
                <option value={1}>Triwulan I</option>
                <option value={2}>Triwulan II</option>
                <option value={3}>Triwulan III</option>
                <option value={4}>Triwulan IV</option>
              </select>
            </div>
          ) : null}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="p-start" className="block text-xs font-semibold text-[#111827] mb-1">
                Tanggal Mulai
              </label>
              <input
                id="p-start"
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] text-sm"
              />
            </div>
            <div>
              <label htmlFor="p-end" className="block text-xs font-semibold text-[#111827] mb-1">
                Tanggal Selesai
              </label>
              <input
                id="p-end"
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] text-sm"
              />
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-sm font-medium text-[#111827]">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-4 h-4"
            />
            Langsung aktifkan sebagai periode berjalan
          </label>
          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="min-h-[44px] px-4 py-2 rounded-md border border-[#64748B] text-sm font-semibold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-5 py-2 rounded-md bg-[#10243E] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : "Simpan Periode"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Ubah Nama & Target Periode */}
      <Modal
        open={Boolean(editing)}
        title={editing ? `Ubah Periode: ${editing.name}` : ""}
        onClose={() => setEditing(null)}
      >
        <form onSubmit={handleUpdate} className="space-y-4">
          {editErr ? (
            <p className="text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded p-3">
              {editErr}
            </p>
          ) : null}
          <div>
            <label htmlFor="ep-name" className="block text-xs font-semibold text-[#111827] mb-1">
              Nama Periode
            </label>
            <input
              id="ep-name"
              required
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] text-sm"
            />
          </div>
          <div>
            <label htmlFor="ep-target" className="block text-xs font-semibold text-[#111827] mb-1">
              Target Jumlah Responden
            </label>
            <input
              id="ep-target"
              type="number"
              min={1}
              max={100000}
              required
              value={editTarget}
              onChange={(e) => setEditTarget(Number(e.target.value))}
              className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] text-sm"
            />
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="min-h-[44px] px-4 py-2 rounded-md border border-[#64748B] text-sm font-semibold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={editSaving}
              className="min-h-[44px] px-5 py-2 rounded-md bg-[#9A4A06] text-white text-sm font-semibold hover:bg-[#7C3A04] cursor-pointer disabled:opacity-60"
            >
              {editSaving ? "Menyimpan..." : "Simpan Perubahan"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
