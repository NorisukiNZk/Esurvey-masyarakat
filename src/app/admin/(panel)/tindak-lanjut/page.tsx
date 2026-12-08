"use client";

import React, { useCallback, useEffect, useState } from "react";
import { FOLLOWUP_CATEGORY_LABELS, formatDateId } from "@/pustaka/konstanta";
import { FollowUpStatusBadge } from "@/komponen/LencanaStatus";
import { EmptyState, ErrorState, LoadingState } from "@/komponen/TampilanStatus";
import { Modal } from "@/komponen/DialogModal";
import { useToast } from "@/komponen/NotifikasiToast";
import type { SessionPayload } from "@/pustaka/autentikasi/jwt";

interface FollowUpRow {
  id: string;
  category: "SARAN" | "KELUHAN" | "APRESIASI";
  status: "BARU" | "DIPROSES" | "SELESAI";
  actionNotes: string | null;
  updatedAt: string;
  serviceUnit: { id: string; code: string; name: string };
  handledBy: { id: string; name: string } | null;
  response: {
    referenceCode: string;
    feedbackText: string | null;
    submittedAt: string;
    survey: { title: string };
  };
}

export default function AdminFollowUpsPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<FollowUpRow[]>([]);
  const [session, setSession] = useState<SessionPayload | null>(null);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [unitFilter, setUnitFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [units, setUnits] = useState<{ id: string; code: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editing, setEditing] = useState<FollowUpRow | null>(null);
  const [editStatus, setEditStatus] = useState<"BARU" | "DIPROSES" | "SELESAI">("DIPROSES");
  const [editCategory, setEditCategory] = useState<"SARAN" | "KELUHAN" | "APRESIASI">("SARAN");
  const [editNotes, setEditNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const canHandle = session?.role === "SUPER_ADMIN" || session?.role === "OPERATOR";

  useEffect(() => {
    fetch("/api/admin/units")
      .then(async (res) => {
        if (res.ok) {
          const json = await res.json();
          setUnits(Array.isArray(json.data) ? json.data : []);
        }
      })
      .catch(() => {});
  }, []);

  const loadFollowUps = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const p = new URLSearchParams();
      if (statusFilter !== "ALL") p.set("status", statusFilter);
      if (categoryFilter !== "ALL") p.set("category", categoryFilter);
      if (unitFilter !== "ALL") p.set("serviceUnitId", unitFilter);
      if (search.trim()) p.set("search", search.trim());
      const [fRes, mRes] = await Promise.all([
        fetch(`/api/admin/follow-ups?${p.toString()}`),
        fetch("/api/auth/me"),
      ]);
      const fJson = await fRes.json();
      const mJson = await mRes.json();
      if (!fRes.ok) {
        setError(fJson.error || "Gagal memuat daftar tindak lanjut.");
        setLoading(false);
        return;
      }
      setItems(fJson.data);
      if (mRes.ok) setSession(mJson.data);
      setLoading(false);
    } catch {
      setError("Koneksi terganggu.");
      setLoading(false);
    }
  }, [statusFilter, categoryFilter, unitFilter, search]);

  useEffect(() => {
    loadFollowUps();
  }, [loadFollowUps]);

  function openHandle(row: FollowUpRow) {
    setEditing(row);
    setEditStatus(row.status);
    setEditCategory(row.category);
    setEditNotes(row.actionNotes ?? "");
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/follow-ups/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: editStatus,
          category: editCategory,
          actionNotes: editNotes,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast({
          tone: "error",
          title: "Gagal menyimpan tindak lanjut",
          description: json.error || "Periksa kembali isian Anda lalu coba lagi.",
        });
        setSaving(false);
        return;
      }
      const refCode = editing.response.referenceCode;
      setSaving(false);
      setEditing(null);
      showToast({
        tone: "success",
        title: "Tindak lanjut diperbarui",
        description: `Status masukan ${refCode} berhasil disimpan.`,
      });
      loadFollowUps();
    } catch {
      showToast({
        tone: "error",
        title: "Koneksi terganggu",
        description: "Tidak dapat menyimpan pembaruan tindak lanjut saat ini.",
      });
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#10243E]">
          Kritik, Saran &amp; Tindak Lanjut (Action Plan)
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Catat langkah perbaikan untuk setiap keluhan dan saran masyarakat. Status di halaman ini langsung masuk ke Report 6.
        </p>
      </div>

      <section className="bg-white border border-[#CBD5E1] rounded-lg p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari kode bukti ESV-, masukan, atau catatan..."
          className="min-h-[44px] px-3.5 py-2 rounded-md border border-[#64748B] text-sm"
        />

        <select
          aria-label="Filter unit layanan"
          value={unitFilter}
          onChange={(e) => setUnitFilter(e.target.value)}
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
          aria-label="Filter status tindak lanjut"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] bg-white text-sm"
        >
          <option value="ALL">Semua Status</option>
          <option value="BARU">Baru</option>
          <option value="DIPROSES">Diproses</option>
          <option value="SELESAI">Selesai</option>
        </select>

        <select
          aria-label="Filter kategori masukan"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] bg-white text-sm"
        >
          <option value="ALL">Semua Kategori</option>
          <option value="KELUHAN">Keluhan / Pengaduan</option>
          <option value="SARAN">Saran</option>
          <option value="APRESIASI">Apresiasi</option>
        </select>
      </section>

      {loading ? (
        <LoadingState message="Memuat kotak masuk kritik, saran, dan tindak lanjut..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadFollowUps} />
      ) : items.length === 0 ? (
        <EmptyState
          title="Belum ada masukan pada filter ini"
          description="Kritik, saran, dan pengaduan yang dikirim responden pada langkah terakhir survei akan muncul di sini."
        />
      ) : (
        <section className="bg-white border border-[#CBD5E1] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="bg-[#10243E] text-white">
                <tr>
                  <th className="px-4 py-3 font-semibold">Unit &amp; Tanggal</th>
                  <th className="px-4 py-3 font-semibold">Masukan Masyarakat</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Catatan Tindak Lanjut</th>
                  {canHandle ? <th className="px-4 py-3 font-semibold">Aksi</th> : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#CBD5E1]">
                {items.map((row) => (
                  <tr key={row.id} className="hover:bg-[#F5F7FA] align-top">
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <p className="font-bold text-[#10243E]">{row.serviceUnit.name}</p>
                      <p className="text-xs text-[#9A4A06] font-semibold">
                        {FOLLOWUP_CATEGORY_LABELS[row.category] ?? row.category}
                      </p>
                      <p className="text-xs text-[#475569] mt-0.5">
                        {formatDateId(row.response.submittedAt)} ({row.response.referenceCode})
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-[#111827] max-w-md">
                      {row.response.feedbackText}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <FollowUpStatusBadge status={row.status} />
                    </td>
                    <td className="px-4 py-3.5 text-[#475569] max-w-md">
                      <p>{row.actionNotes || "Belum ada catatan tindak lanjut."}</p>
                      {row.handledBy ? (
                        <p className="mt-1 text-xs text-[#475569]">
                          Penangan: {row.handledBy.name}
                        </p>
                      ) : null}
                    </td>
                    {canHandle ? (
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openHandle(row)}
                          className="min-h-[40px] px-3.5 py-1.5 rounded-md bg-[#10243E] text-white text-xs font-semibold hover:bg-[#1A365D] cursor-pointer"
                        >
                          Proses
                        </button>
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <Modal
        open={Boolean(editing)}
        title={editing ? `Tindak Lanjut: ${editing.serviceUnit.name}` : ""}
        description={editing?.response.referenceCode}
        onClose={() => setEditing(null)}
      >
        {editing ? (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="p-3.5 rounded-md bg-[#F5F7FA] border border-[#CBD5E1] text-sm text-[#111827]">
              {editing.response.feedbackText}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="fu-status" className="block text-xs font-semibold text-[#111827] mb-1">
                  Status Penanganan
                </label>
                <select
                  id="fu-status"
                  value={editStatus}
                  onChange={(e) =>
                    setEditStatus(e.target.value as "BARU" | "DIPROSES" | "SELESAI")
                  }
                  className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] bg-white text-sm"
                >
                  <option value="BARU">Baru</option>
                  <option value="DIPROSES">Diproses</option>
                  <option value="SELESAI">Selesai</option>
                </select>
              </div>
              <div>
                <label htmlFor="fu-cat" className="block text-xs font-semibold text-[#111827] mb-1">
                  Kategori
                </label>
                <select
                  id="fu-cat"
                  value={editCategory}
                  onChange={(e) =>
                    setEditCategory(e.target.value as "SARAN" | "KELUHAN" | "APRESIASI")
                  }
                  className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] bg-white text-sm"
                >
                  <option value="KELUHAN">Keluhan / Pengaduan</option>
                  <option value="SARAN">Saran</option>
                  <option value="APRESIASI">Apresiasi</option>
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="fu-notes" className="block text-xs font-semibold text-[#111827] mb-1">
                Catatan Realisasi / Rencana Tindak Lanjut
              </label>
              <textarea
                id="fu-notes"
                rows={4}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                placeholder="Tuliskan tindakan perbaikan yang telah atau sedang dilaksanakan oleh unit terkait..."
                className="w-full px-3 py-2 rounded-md border border-[#64748B] text-sm"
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
                disabled={saving}
                className="min-h-[44px] px-5 py-2 rounded-md bg-[#9A4A06] text-white text-sm font-semibold hover:bg-[#7C3A04] cursor-pointer disabled:opacity-60"
              >
                {saving ? "Menyimpan..." : "Simpan Tindak Lanjut"}
              </button>
            </div>
          </form>
        ) : null}
      </Modal>
    </div>
  );
}
