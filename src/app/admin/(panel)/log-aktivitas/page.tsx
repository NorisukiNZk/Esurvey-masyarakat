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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/audit-logs?limit=100");
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal memuat log aktivitas.");
        setLoading(false);
        return;
      }
      setLogs(json.data);
      setLoading(false);
    } catch {
      setError("Koneksi terganggu saat memuat log audit.");
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#10243E]">Audit Log Aktivitas</h1>
        <p className="mt-1 text-sm text-[#475569]">
          Catatan otomatis seluruh aktivitas login, perubahan kuesioner, moderasi respon, tindak lanjut, dan ekspor laporan.
        </p>
      </div>

      {loading ? (
        <LoadingState message="Memuat riwayat audit sistem..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadLogs} />
      ) : logs.length === 0 ? (
        <EmptyState
          title="Belum ada catatan aktivitas"
          description="Aktivitas pengelola seperti login, perubahan kuesioner, dan ekspor laporan akan terekam otomatis di sini."
        />
      ) : (
        <section className="bg-white border border-[#CBD5E1] rounded-lg overflow-hidden">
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
