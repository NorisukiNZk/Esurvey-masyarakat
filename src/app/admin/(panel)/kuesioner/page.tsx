"use client";

import React, { useCallback, useEffect, useState } from "react";
import { SURVEY_CATEGORY_LABELS } from "@/pustaka/konstanta";
import { ActiveStatusBadge } from "@/komponen/LencanaStatus";
import { EmptyState, ErrorState, LoadingState } from "@/komponen/TampilanStatus";
import { Modal } from "@/komponen/DialogModal";
import { useToast } from "@/komponen/NotifikasiToast";

interface QuestionDraft {
  id?: string;
  elementCode: string;
  elementName: string;
  questionText: string;
  option1Label: string;
  option2Label: string;
  option3Label: string;
  option4Label: string;
  sortOrder: number;
  isActive: boolean;
}

interface SurveyRow {
  id: string;
  code: string;
  title: string;
  category: "SKM" | "SPAK" | "CUSTOM";
  description: string;
  isDefault: boolean;
  isActive: boolean;
  version: number;
  questions: QuestionDraft[];
  _count: { responses: number };
}

export default function AdminSurveysPage() {
  const { showToast } = useToast();
  const [surveys, setSurveys] = useState<SurveyRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SurveyRow | null>(null);
  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<"SKM" | "SPAK" | "CUSTOM">("CUSTOM");
  const [description, setDescription] = useState("");
  const [isDefault, setIsDefault] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [questions, setQuestions] = useState<QuestionDraft[]>([]);
  const [saving, setSaving] = useState(false);
  const [formErr, setFormErr] = useState<string | null>(null);

  const loadSurveys = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/surveys");
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal memuat daftar kuesioner.");
        setLoading(false);
        return;
      }
      setSurveys(json.data);
      setLoading(false);
    } catch {
      setError("Koneksi ke server terganggu.");
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSurveys();
  }, [loadSurveys]);

  function openNewSurvey() {
    setEditing(null);
    setCode("");
    setTitle("");
    setCategory("CUSTOM");
    setDescription("");
    setIsDefault(false);
    setIsActive(true);
    setQuestions([
      {
        elementCode: "P1",
        elementName: "Unsur Evaluasi 1",
        questionText: "",
        option1Label: "Tidak Baik",
        option2Label: "Kurang Baik",
        option3Label: "Baik",
        option4Label: "Sangat Baik",
        sortOrder: 1,
        isActive: true,
      },
    ]);
    setFormErr(null);
    setModalOpen(true);
  }

  function openEditSurvey(s: SurveyRow) {
    setEditing(s);
    setCode(s.code);
    setTitle(s.title);
    setCategory(s.category);
    setDescription(s.description);
    setIsDefault(s.isDefault);
    setIsActive(s.isActive);
    setQuestions(s.questions.map((q, idx) => ({ ...q, sortOrder: idx + 1 })));
    setFormErr(null);
    setModalOpen(true);
  }

  function addQuestion() {
    const nextNum = questions.length + 1;
    const prefix = category === "SKM" ? "U" : category === "SPAK" ? "A" : "P";
    setQuestions((prev) => [
      ...prev,
      {
        elementCode: `${prefix}${nextNum}`,
        elementName: "",
        questionText: "",
        option1Label: "Tidak Sesuai",
        option2Label: "Kurang Sesuai",
        option3Label: "Sesuai",
        option4Label: "Sangat Sesuai",
        sortOrder: nextNum,
        isActive: true,
      },
    ]);
  }

  function updateQuestion(idx: number, patch: Partial<QuestionDraft>) {
    setQuestions((prev) => prev.map((q, i) => (i === idx ? { ...q, ...patch } : q)));
  }

  function removeQuestion(idx: number) {
    setQuestions((prev) =>
      prev.filter((_, i) => i !== idx).map((q, i) => ({ ...q, sortOrder: i + 1 }))
    );
  }

  function moveQuestion(idx: number, direction: -1 | 1) {
    setQuestions((prev) => {
      const target = idx + direction;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      return next.map((q, i) => ({ ...q, sortOrder: i + 1 }));
    });
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (questions.length === 0) {
      setFormErr("Minimal satu pertanyaan harus tersedia.");
      return;
    }
    if (isActive && !questions.some((q) => q.isActive)) {
      setFormErr("Survei yang aktif wajib memiliki minimal satu pertanyaan berstatus Aktif.");
      return;
    }
    setSaving(true);
    setFormErr(null);

    try {
      const url = editing ? `/api/admin/surveys/${editing.id}` : "/api/admin/surveys";
      const method = editing ? "PUT" : "POST";
      const payload = editing
        ? { title, category, description, isDefault, isActive, questions }
        : { code, title, category, description, isDefault, questions };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setFormErr(json.error || "Gagal menyimpan kuesioner.");
        setSaving(false);
        return;
      }
      setModalOpen(false);
      setSaving(false);
      showToast({
        tone: "success",
        title: editing ? "Kuesioner diperbarui" : "Kuesioner baru dibuat",
        description: `Perubahan pada "${title}" telah disimpan.`,
      });
      loadSurveys();
    } catch {
      setFormErr("Koneksi terganggu saat menyimpan.");
      setSaving(false);
    }
  }

  async function handleDuplicate(s: SurveyRow) {
    setDuplicatingId(s.id);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch(`/api/admin/surveys/${s.id}/duplicate`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal menduplikasi kuesioner.");
        setDuplicatingId(null);
        return;
      }
      setNotice(
        `Kuesioner "${s.title}" berhasil diduplikasi sebagai draf (${json.data.code}, status Nonaktif). Klik Kelola Pertanyaan untuk menyunting dan mengaktifkannya.`
      );
      showToast({
        tone: "success",
        title: "Kuesioner berhasil diduplikasi",
        description: `Draf ${json.data.code} tersimpan dengan status Nonaktif.`,
      });
      setDuplicatingId(null);
      loadSurveys();
    } catch {
      setError("Koneksi terganggu saat menduplikasi kuesioner.");
      setDuplicatingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#10243E]">Kuesioner &amp; Survey Builder</h1>
          <p className="mt-1 text-sm text-[#475569]">
            Kelola instrumen baku SKM (9 unsur PermenPANRB 14/2017), SPAK (Anti Korupsi), atau buat survei dinamis tambahan.
          </p>
        </div>
        <button
          type="button"
          onClick={openNewSurvey}
          className="min-h-[44px] px-4 py-2 rounded-md bg-[#9A4A06] text-white text-sm font-semibold hover:bg-[#7C3A04] cursor-pointer"
        >
          Buat Kuesioner Baru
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
        <LoadingState message="Memuat daftar kuesioner survei..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadSurveys} />
      ) : surveys.length === 0 ? (
        <EmptyState
          title="Belum ada kuesioner terdaftar"
          description="Buat kuesioner SKM atau kuesioner kustom pertama Anda."
        />
      ) : (
        <div className="space-y-4">
          {surveys.map((s) => (
            <article
              key={s.id}
              className="bg-white border border-[#CBD5E1] rounded-lg p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-[#EEF2F6] text-[#10243E] text-xs font-bold">
                    {s.code}
                  </span>
                  <span className="text-xs font-semibold text-[#9A4A06]">
                    {SURVEY_CATEGORY_LABELS[s.category] ?? s.category}
                  </span>
                  {s.isDefault ? (
                    <span className="px-2 py-0.5 rounded bg-[#10243E] text-[#FBBF24] text-xs font-semibold">
                      Instrumen Utama
                    </span>
                  ) : null}
                  <ActiveStatusBadge active={s.isActive} />
                </div>
                <h2 className="text-lg font-bold text-[#10243E]">{s.title}</h2>
                <p className="text-sm text-[#475569]">{s.description}</p>
                <p className="text-xs text-[#475569] tabular-nums">
                  {s.questions.filter((q) => q.isActive).length} unsur aktif | Versi {s.version} |{" "}
                  {s._count.responses} respon tercatat
                </p>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openEditSurvey(s)}
                  className="min-h-[44px] px-4 py-2 rounded-md bg-[#10243E] text-white text-sm font-semibold hover:bg-[#1A365D] cursor-pointer"
                >
                  Kelola Pertanyaan
                </button>
                <button
                  type="button"
                  disabled={duplicatingId === s.id}
                  onClick={() => handleDuplicate(s)}
                  className="min-h-[44px] px-4 py-2 rounded-md border border-[#64748B] bg-white text-[#111827] text-sm font-semibold hover:border-[#10243E] hover:bg-[#F5F7FA] cursor-pointer disabled:opacity-60"
                >
                  {duplicatingId === s.id ? "Menduplikasi..." : "Duplikasi"}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editing ? `Edit Kuesioner: ${editing.title}` : "Buat Kuesioner Dinamis Baru"}
        description="Perubahan pada pertanyaan tetap menjaga snapshot jawaban historis periode sebelumnya."
        maxWidthClass="max-w-3xl"
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-5">
          {formErr ? (
            <p className="text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded p-3">
              {formErr}
            </p>
          ) : null}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {!editing ? (
              <div>
                <label htmlFor="sv-code" className="block text-xs font-semibold text-[#111827] mb-1">
                  Kode Survei
                </label>
                <input
                  id="sv-code"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="Contoh: SURVEI-BINTARA-2026"
                  className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] text-sm"
                />
              </div>
            ) : null}
            <div>
              <label htmlFor="sv-cat" className="block text-xs font-semibold text-[#111827] mb-1">
                Kategori
              </label>
              <select
                id="sv-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as "SKM" | "SPAK" | "CUSTOM")}
                className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] text-sm bg-white"
              >
                <option value="SKM">SKM (PermenPANRB 14/2017)</option>
                <option value="SPAK">SPAK (Anti Korupsi)</option>
                <option value="CUSTOM">Survei Kustom</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="sv-title" className="block text-xs font-semibold text-[#111827] mb-1">
                Judul Survei
              </label>
              <input
                id="sv-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Judul instrumen survei"
                className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#64748B] text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="sv-desc" className="block text-xs font-semibold text-[#111827] mb-1">
                Deskripsi
              </label>
              <textarea
                id="sv-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 rounded-md border border-[#64748B] text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-5">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-[#111827]">
              <input
                type="checkbox"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
                className="w-4 h-4"
              />
              Jadikan Instrumen Utama (Default)
            </label>
            {editing ? (
              <label className="inline-flex items-center gap-2 text-sm font-medium text-[#111827]">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4"
                />
                Survei Aktif untuk Masyarakat
              </label>
            ) : null}
          </div>

          <div className="space-y-3 pt-2 border-t border-[#CBD5E1]">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#10243E]">
                Daftar Unsur &amp; Pertanyaan ({questions.length})
              </h3>
              <button
                type="button"
                onClick={addQuestion}
                className="min-h-[40px] px-3 py-1.5 rounded-md border border-[#10243E] text-[#10243E] text-xs font-semibold hover:bg-[#F5F7FA] cursor-pointer"
              >
                + Tambah Pertanyaan
              </button>
            </div>

            {questions.map((q, idx) => (
              <div
                key={q.id ?? `new-${idx}`}
                className="p-4 rounded-md border border-[#CBD5E1] bg-[#F5F7FA] space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#9A4A06]">Pertanyaan #{idx + 1}</span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveQuestion(idx, -1)}
                      className="min-h-[32px] px-2.5 py-1 rounded border border-[#CBD5E1] bg-white text-xs font-semibold text-[#10243E] hover:border-[#10243E] disabled:opacity-40 cursor-pointer"
                    >
                      Naik
                    </button>
                    <button
                      type="button"
                      disabled={idx === questions.length - 1}
                      onClick={() => moveQuestion(idx, 1)}
                      className="min-h-[32px] px-2.5 py-1 rounded border border-[#CBD5E1] bg-white text-xs font-semibold text-[#10243E] hover:border-[#10243E] disabled:opacity-40 cursor-pointer"
                    >
                      Turun
                    </button>
                    <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#475569]">
                      <input
                        type="checkbox"
                        checked={q.isActive}
                        onChange={(e) => updateQuestion(idx, { isActive: e.target.checked })}
                      />
                      Aktif
                    </label>
                    {questions.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => removeQuestion(idx)}
                        className="text-xs font-semibold text-[#B91C1C] hover:underline cursor-pointer"
                      >
                        Hapus
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                  <input
                    required
                    value={q.elementCode}
                    onChange={(e) => updateQuestion(idx, { elementCode: e.target.value })}
                    placeholder="Kode (U1)"
                    className="min-h-[40px] px-3 py-1.5 rounded border border-[#64748B] bg-white text-sm font-semibold"
                  />
                  <input
                    required
                    value={q.elementName}
                    onChange={(e) => updateQuestion(idx, { elementName: e.target.value })}
                    placeholder="Nama Unsur Pelayanan"
                    className="sm:col-span-3 min-h-[40px] px-3 py-1.5 rounded border border-[#64748B] bg-white text-sm"
                  />
                </div>

                <textarea
                  required
                  rows={2}
                  value={q.questionText}
                  onChange={(e) => updateQuestion(idx, { questionText: e.target.value })}
                  placeholder="Tuliskan redaksi pertanyaan kuesioner..."
                  className="w-full px-3 py-1.5 rounded border border-[#64748B] bg-white text-sm"
                />

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <input
                    required
                    value={q.option1Label}
                    onChange={(e) => updateQuestion(idx, { option1Label: e.target.value })}
                    placeholder="Skor 1"
                    className="min-h-[38px] px-2.5 py-1 rounded border border-[#CBD5E1] bg-white text-xs"
                  />
                  <input
                    required
                    value={q.option2Label}
                    onChange={(e) => updateQuestion(idx, { option2Label: e.target.value })}
                    placeholder="Skor 2"
                    className="min-h-[38px] px-2.5 py-1 rounded border border-[#CBD5E1] bg-white text-xs"
                  />
                  <input
                    required
                    value={q.option3Label}
                    onChange={(e) => updateQuestion(idx, { option3Label: e.target.value })}
                    placeholder="Skor 3"
                    className="min-h-[38px] px-2.5 py-1 rounded border border-[#CBD5E1] bg-white text-xs"
                  />
                  <input
                    required
                    value={q.option4Label}
                    onChange={(e) => updateQuestion(idx, { option4Label: e.target.value })}
                    placeholder="Skor 4"
                    className="min-h-[38px] px-2.5 py-1 rounded border border-[#CBD5E1] bg-white text-xs"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[44px] px-4 py-2 rounded-md border border-[#64748B] text-sm font-semibold text-[#111827] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-5 py-2 rounded-md bg-[#10243E] text-white text-sm font-semibold hover:bg-[#1A365D] cursor-pointer disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : "Simpan Kuesioner"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
