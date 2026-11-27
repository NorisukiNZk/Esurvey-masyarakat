"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ROLE_LABELS, UserRole, formatDateId } from "@/lib/constants";
import { ActiveStatusBadge } from "@/components/StatusBadge";
import { ErrorState, LoadingState } from "@/components/StateView";
import { Modal } from "@/components/Modal";

interface UserRow {
  id: string;
  name: string;
  username: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("OPERATOR");
  const [saving, setSaving] = useState(false);
  const [formErr, setFormErr] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/users");
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal memuat pengguna (hanya Super Admin yang memiliki akses).");
        setLoading(false);
        return;
      }
      setUsers(json.data);
      setLoading(false);
    } catch {
      setError("Koneksi terganggu.");
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormErr(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, username, password, role }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFormErr(json.error || "Gagal menambahkan pengguna.");
        setSaving(false);
        return;
      }
      setOpen(false);
      setSaving(false);
      loadUsers();
    } catch {
      setFormErr("Koneksi terganggu.");
      setSaving(false);
    }
  }

  async function toggleStatus(u: UserRow) {
    const res = await fetch(`/api/admin/users/${u.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !u.isActive }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Gagal mengubah status akun.");
      return;
    }
    loadUsers();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#10243E]">Pengguna &amp; Hak Akses (RBAC)</h1>
          <p className="mt-1 text-sm text-[#475569]">
            Kelola akun Super Admin, Operator Satker, dan Pimpinan Evaluator.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setName("");
            setUsername("");
            setPassword("");
            setRole("OPERATOR");
            setFormErr(null);
            setOpen(true);
          }}
          className="min-h-[44px] px-4 py-2 rounded-md bg-[#9A4A06] text-white text-sm font-semibold hover:bg-[#7C3A04] cursor-pointer"
        >
          Tambah Pengguna
        </button>
      </div>

      {loading ? (
        <LoadingState message="Memuat daftar pengguna..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadUsers} />
      ) : (
        <section className="bg-white border border-[#CBD5E1] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="bg-[#10243E] text-white">
                <tr>
                  <th className="px-4 py-3 font-semibold">Nama</th>
                  <th className="px-4 py-3 font-semibold">Username</th>
                  <th className="px-4 py-3 font-semibold">Peran</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Dibuat</th>
                  <th className="px-4 py-3 font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#CBD5E1]">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-[#F5F7FA]">
                    <td className="px-4 py-3 font-semibold text-[#111827]">{u.name}</td>
                    <td className="px-4 py-3 text-[#475569]">{u.username}</td>
                    <td className="px-4 py-3 font-semibold text-[#10243E]">
                      {ROLE_LABELS[u.role] ?? u.role}
                    </td>
                    <td className="px-4 py-3">
                      <ActiveStatusBadge active={u.isActive} />
                    </td>
                    <td className="px-4 py-3 text-xs text-[#475569]">{formatDateId(u.createdAt)}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleStatus(u)}
                        className="min-h-[40px] px-3 py-1.5 rounded-md border border-[#64748B] text-xs font-semibold text-[#111827] hover:bg-[#F5F7FA] cursor-pointer"
                      >
                        {u.isActive ? "Nonaktifkan" : "Aktifkan"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <Modal open={open} title="Tambah Akun Pengelola" onClose={() => setOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-4">
          {formErr ? (
            <p className="text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded p-3">
              {formErr}
            </p>
          ) : null}
          <div>
            <label htmlFor="usr-name" className="block text-xs font-semibold text-[#111827] mb-1">
              Nama Lengkap
            </label>
            <input
              id="usr-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nama petugas / pejabat"
              className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] text-sm"
            />
          </div>
          <div>
            <label htmlFor="usr-u" className="block text-xs font-semibold text-[#111827] mb-1">
              Username
            </label>
            <input
              id="usr-u"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="username.petugas"
              className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] text-sm"
            />
          </div>
          <div>
            <label htmlFor="usr-p" className="block text-xs font-semibold text-[#111827] mb-1">
              Password Awal (minimal 8 karakter)
            </label>
            <input
              id="usr-p"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan password awal"
              className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] text-sm"
            />
          </div>
          <div>
            <label htmlFor="usr-r" className="block text-xs font-semibold text-[#111827] mb-1">
              Peran Hak Akses
            </label>
            <select
              id="usr-r"
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] bg-white text-sm"
            >
              <option value="OPERATOR">Operator Satker (Kelola Survei &amp; Laporan)</option>
              <option value="PIMPINAN">Pimpinan / Evaluator (Read-Only &amp; Ekspor Laporan)</option>
              <option value="SUPER_ADMIN">Super Admin (Akses Penuh)</option>
            </select>
          </div>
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
              {saving ? "Menyimpan..." : "Simpan Akun"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
