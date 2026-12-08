"use client";

import React, { useCallback, useEffect, useState } from "react";
import { formatDateTimeId } from "@/pustaka/konstanta";
import { EmptyState, ErrorState, LoadingState } from "@/komponen/TampilanStatus";

interface AuditRow {
  id: string;
  action: string;
  entityType: string;
  summary: string;
  createdAt: string;
  user: { name: string; username: string; role: string } | null;
}

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditRow[]>([]);
  const [actionFilter, setActionFilter] = useState("ALL");
  const [userFilter, setUserFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [actionOptions, setActionOptions] = useState<string[]>([]);
  const [userOptions, setUserOptions] = useState<{ id: string; name: string; username: string }[]>(
    []
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const p = new URLSearchParams({ limit: "150" });
      if (actionFilter !== "ALL") p.set("action", actionFilter);
      if (userFilter !== "ALL") p.set("userId", userFilter);
      if (search.trim()) p.set("search", search.trim());

      const res = await fetch(`/api/admin/audit-logs?${p.toString()}`);
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal memuat log aktivitas.");
        setLoading(false);
        return;
      }
      setLogs(json.data);
      if (json.filters) {
        setActionOptions(Array.isArray(json.filters.actions) ? json.filters.actions : []);
        setUserOptions(Array.isArray(json.filters.users) ? json.filters.users : []);
      }
      setLoading(false);
    } catch {
      setError("Koneksi terganggu saat memuat log audit.");
      setLoading(false);
    }
  }, [actionFilter, userFilter, search]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const hasFilter = actionFilter !== "ALL" || userFilter !== "ALL" || Boolean(search.trim());

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#10243E]">Audit Log Aktivitas</h1>
        <p className="mt-1 text-sm text-[#475569]">
          Catatan otomatis seluruh aktivitas login, reset kata sandi, perubahan kuesioner, moderasi respon, tindak lanjut, backup, dan ekspor laporan.
        </p>
      </div>

      <section className="bg-white border border-[#CBD5E1] rounded-lg p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari ringkasan, kode tiket RST-, atau aksi..."
          className="min-h-[44px] px-3.5 py-2 rounded-md border border-[#64748B] text-sm"
        />

        <select
          aria-label="Filter jenis aksi"
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] bg-white text-sm"
        >
          <option value="ALL">Semua Jenis Aksi</option>
          {actionOptions.map((act) => (
            <option key={act} value={act}>
              {act}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter petugas"
          value={userFilter}
          onChange={(e) => setUserFilter(e.target.value)}
          className="min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] bg-white text-sm"
        >
          <option value="ALL">Semua Petugas</option>
          {userOptions.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name} ({u.username})
            </option>
          ))}
        </select>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadLogs}
            className="flex-1 min-h-[44px] px-3 py-2 rounded-md bg-[#10243E] text-white text-xs sm:text-sm font-semibold hover:bg-[#1A365D] cursor-pointer"
          >
            Muat Ulang
          </button>
          {hasFilter ? (
            <button
              type="button"
              onClick={() => {
                setActionFilter("ALL");
                setUserFilter("ALL");
                setSearch("");
              }}
              className="min-h-[44px] px-3 py-2 rounded-md border border-[#CBD5E1] text-xs font-semibold text-[#475569] hover:border-[#10243E] hover:text-[#10243E] cursor-pointer"
            >
              Reset
            </button>
          ) : null}
        </div>
      </section>

      {loading ? (
        <LoadingState message="Memuat riwayat audit sistem..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadLogs} />
      ) : logs.length === 0 ? (
        <EmptyState
          title="Tidak ada catatan aktivitas pada filter ini"
          description="Coba ubah jenis aksi, pilih petugas lain, atau kosongkan kata kunci pencarian."
        />
      ) : (
        <section className="bg-white border border-[#CBD5E1] rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-[#CBD5E1] text-xs font-semibold text-[#475569] tabular-nums">
            Menampilkan {logs.length} catatan aktivitas terbaru
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="bg-[#10243E] text-white">
                <tr>
                  <th className="px-4 py-3 font-semibold">Waktu</th>
                  <th className="px-4 py-3 font-semibold">Pengguna</th>
                  <th className="px-4 py-3 font-semibold">Aksi</th>
                  <th className="px-4 py-3 font-semibold">Ringkasan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#CBD5E1]">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#F5F7FA]">
                    <td className="px-4 py-3 text-xs text-[#475569] whitespace-nowrap tabular-nums">
                      {formatDateTimeId(log.createdAt)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="font-semibold text-[#111827]">{log.user?.name ?? "Sistem"}</p>
                      <p className="text-xs text-[#475569]">{log.user?.username ?? "-"}</p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded bg-[#EEF2F6] text-[#10243E] text-xs font-bold">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[#111827]">{log.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
