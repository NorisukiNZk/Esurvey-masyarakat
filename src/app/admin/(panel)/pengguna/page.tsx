"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ROLE_LABELS, UserRole, formatDateId } from "@/pustaka/konstanta";
import { ActiveStatusBadge } from "@/komponen/LencanaStatus";
import { ErrorState, LoadingState } from "@/komponen/TampilanStatus";
import { Modal } from "@/komponen/DialogModal";
import { useToast } from "@/komponen/NotifikasiToast";
import { IndikatorKekuatanSandi } from "@/komponen/IndikatorKekuatanSandi";

interface UserRow {
  id: string;
  name: string;
  username: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
}

interface PendingResetRequest {
  id: string;
  userId: string;
  summary: string;
  createdAt: string;
}

export default function AdminUsersPage() {
  const { showToast } = useToast();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [resetRequests, setResetRequests] = useState<PendingResetRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Modal Tambah Akun
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("OPERATOR");
  const [saving, setSaving] = useState(false);
  const [formErr, setFormErr] = useState<string | null>(null);

  // Modal Ubah Peran / Reset Password
  const [editing, setEditing] = useState<UserRow | null>(null);
  const [editName, setEditName] = useState("");
  const [editRole, setEditRole] = useState<UserRole>("OPERATOR");
  const [resetPassword, setResetPassword] = useState("");
  const [editSaving, setEditSaving] = useState(false);
  const [editErr, setEditErr] = useState<string | null>(null);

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
      setResetRequests(Array.isArray(json.resetRequests) ? json.resetRequests : []);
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
    setNotice(null);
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
      setCreateOpen(false);
      setSaving(false);
      setNotice(`Akun ${json.data.username} berhasil ditambahkan.`);
      showToast({
        tone: "success",
        title: "Akun baru ditambahkan",
        description: `Username ${json.data.username} sudah siap digunakan untuk masuk.`,
      });
      loadUsers();
    } catch {
      setFormErr("Koneksi terganggu.");
      setSaving(false);
    }
  }

  function openEditModal(u: UserRow) {
    setEditing(u);
    setEditName(u.name);
    setEditRole(u.role);
    setResetPassword("");
    setEditErr(null);
  }

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    if (resetPassword && resetPassword.length < 8) {
      setEditErr("Password baru minimal 8 karakter.");
      return;
    }

    setEditSaving(true);
    setEditErr(null);
    setNotice(null);
    try {
      const payload: { name: string; role: UserRole; newPassword?: string } = {
        name: editName.trim(),
        role: editRole,
      };
      if (resetPassword) {
        payload.newPassword = resetPassword;
      }

      const res = await fetch(`/api/admin/users/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setEditErr(json.error || "Gagal memperbarui akun.");
        setEditSaving(false);
        return;
      }
      setEditing(null);
      setEditSaving(false);
      const updateMsg = resetPassword
        ? `Akun ${editing.username} diperbarui dan password berhasil direset.`
        : `Profil dan peran akun ${editing.username} berhasil diperbarui.`;
      setNotice(updateMsg);
      showToast({
        tone: "success",
        title: resetPassword ? "Kata sandi berhasil direset" : "Profil akun diperbarui",
        description: updateMsg,
      });
      loadUsers();
    } catch {
      setEditErr("Koneksi terganggu saat memperbarui akun.");
      setEditSaving(false);
    }
  }

  async function toggleStatus(u: UserRow) {
    setNotice(null);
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
    const statusMsg = `Akun ${u.username} sekarang berstatus ${!u.isActive ? "Aktif" : "Nonaktif"}.`;
    setNotice(statusMsg);
    showToast({
      tone: "info",
      title: "Status akun diperbarui",
      description: statusMsg,
    });
    loadUsers();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#10243E]">Pengguna &amp; Hak Akses (RBAC)</h1>
          <p className="mt-1 text-sm text-[#475569]">
            Kelola akun Super Admin, Operator Satker, dan Pimpinan Evaluator termasuk perubahan peran dan reset password.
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
            setCreateOpen(true);
          }}
          className="min-h-[44px] px-4 py-2 rounded-md bg-[#9A4A06] text-white text-sm font-semibold hover:bg-[#7C3A04] cursor-pointer"
        >
          Tambah Pengguna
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

      {resetRequests.length > 0 ? (
        <section
          aria-label="Permohonan Reset Kata Sandi Menunggu"
          className="bg-[#FFFBEB] border border-[#FDE68A] border-l-4 border-l-[#9A4A06] rounded-lg p-4 sm:p-5 space-y-3"
        >
          <div>
            <p className="text-xs font-bold tracking-wider text-[#9A4A06] uppercase">
              Permohonan Reset Kata Sandi ({resetRequests.length} menunggu)
            </p>
            <p className="mt-0.5 text-xs sm:text-sm text-[#92400E]">
              Verifikasi identitas pemohon di bawah ini, lalu tetapkan kata sandi baru agar antrean otomatis terselesaikan.
            </p>
          </div>
          <ul className="space-y-2.5">
            {resetRequests.map((req) => {
              const targetUser = users.find((u) => u.id === req.userId);
              return (
                <li
                  key={req.id}
                  className="bg-white border border-[#FDE68A] rounded-md p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="text-sm font-semibold text-[#111827] leading-snug">
                      {req.summary}
                    </p>
                    <p className="text-xs text-[#475569]">
                      Diajukan pada {formatDateId(req.createdAt)}
                    </p>
                  </div>
                  {targetUser ? (
                    <button
                      type="button"
                      onClick={() => openEditModal(targetUser)}
                      className="shrink-0 min-h-[40px] px-3.5 py-2 rounded-md bg-[#9A4A06] text-white text-xs font-semibold hover:bg-[#7C3A04] cursor-pointer"
                    >
                      Reset Password {targetUser.username}
                    </button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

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
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(u)}
                          className="min-h-[40px] px-3 py-1.5 rounded-md bg-[#10243E] text-white text-xs font-semibold hover:bg-[#1A365D] cursor-pointer"
                        >
                          Ubah / Reset Password
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleStatus(u)}
                          className="min-h-[40px] px-3 py-1.5 rounded-md border border-[#64748B] text-xs font-semibold text-[#111827] hover:bg-[#F5F7FA] cursor-pointer"
                        >
                          {u.isActive ? "Nonaktifkan" : "Aktifkan"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Modal Tambah Akun */}
      <Modal open={createOpen} title="Tambah Akun Pengelola" onClose={() => setCreateOpen(false)}>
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
            <IndikatorKekuatanSandi password={password} />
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
              onClick={() => setCreateOpen(false)}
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

      {/* Modal Ubah Peran & Reset Password */}
      <Modal
        open={Boolean(editing)}
        title={editing ? `Ubah Akun: ${editing.username}` : ""}
        description="Kosongkan kolom password baru jika hanya ingin mengubah nama atau peran."
        onClose={() => setEditing(null)}
      >
        <form onSubmit={handleUpdate} className="space-y-4">
          {editErr ? (
            <p className="text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded p-3">
              {editErr}
            </p>
          ) : null}
          <div>
            <label htmlFor="ed-name" className="block text-xs font-semibold text-[#111827] mb-1">
              Nama Lengkap
            </label>
            <input
              id="ed-name"
              required
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] text-sm"
            />
          </div>
          <div>
            <label htmlFor="ed-role" className="block text-xs font-semibold text-[#111827] mb-1">
              Peran Hak Akses
            </label>
            <select
              id="ed-role"
              value={editRole}
              onChange={(e) => setEditRole(e.target.value as UserRole)}
              className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] bg-white text-sm"
            >
              <option value="OPERATOR">Operator Satker</option>
              <option value="PIMPINAN">Pimpinan / Evaluator</option>
              <option value="SUPER_ADMIN">Super Admin</option>
            </select>
          </div>
          <div>
            <label htmlFor="ed-pw" className="block text-xs font-semibold text-[#111827] mb-1">
              Reset Password Baru (Opsional, minimal 8 karakter)
            </label>
            <input
              id="ed-pw"
              type="password"
              value={resetPassword}
              onChange={(e) => setResetPassword(e.target.value)}
              placeholder="Kosongkan jika tidak mereset password"
              className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] text-sm"
            />
            <IndikatorKekuatanSandi password={resetPassword} />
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
