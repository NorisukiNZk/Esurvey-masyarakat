"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AGE_GROUP_OPTIONS,
  EDUCATION_OPTIONS,
  GENDER_OPTIONS,
  OCCUPATION_OPTIONS,
} from "@/pustaka/konstanta";
import {
  IconAlert,
  IconCheck,
  IconScoreFace,
  ServiceUnitIcon,
} from "@/komponen/Ikon";

export interface PublicQuestion {
  id: string;
  elementCode: string;
  elementName: string;
  questionText: string;
  option1Label: string;
  option2Label: string;
  option3Label: string;
  option4Label: string;
}

export interface PublicSurvey {
  id: string;
  code: string;
  title: string;
  category: string;
  description: string;
  questions: PublicQuestion[];
}

export interface PublicUnit {
  id: string;
  code: string;
  slug: string;
  name: string;
  description: string;
  location: string;
}

interface SurveyFormClientProps {
  unit: PublicUnit;
  surveys: PublicSurvey[];
  initialSurveyId: string;
  periodName: string;
  mode: "QR" | "WEB" | "KIOSK";
}

function friendlySurveyName(survey: PublicSurvey): string {
  if (survey.category === "SKM") return "Penilaian Kepuasan Pelayanan";
  if (survey.category === "SPAK") return "Penilaian Layanan Bebas Pungli";
  return survey.title;
}

const SCORE_ICON_STYLE: Record<1 | 2 | 3 | 4, string> = {
  1: "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]",
  2: "bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]",
  3: "bg-[#EFF6FF] text-[#1E40AF] border-[#BFDBFE]",
  4: "bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]",
};

export function SurveyFormClient({
  unit,
  surveys,
  initialSurveyId,
  periodName,
  mode,
}: SurveyFormClientProps) {
  const router = useRouter();
  const [selectedSurveyId, setSelectedSurveyId] = useState(initialSurveyId);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [navDirection, setNavDirection] = useState<"forward" | "backward">("forward");
  const [viewAllQuestions, setViewAllQuestions] = useState(false);
  const [draftRestored, setDraftRestored] = useState(false);
  const [draftReady, setDraftReady] = useState(mode === "KIOSK");

  const draftStorageKey = `esurvey_draft_${unit.slug}_${initialSurveyId}`;

  // Bagian 1: Data singkat responden (tanpa nama)
  const [gender, setGender] = useState("");
  const [ageGroup, setAgeGroup] = useState("");
  const [education, setEducation] = useState("");
  const [occupation, setOccupation] = useState("");

  // Bagian 2: Jawaban per pertanyaan
  const [answers, setAnswers] = useState<Record<string, number>>({});

  // Bagian 3: Saran & pengiriman (opsional)
  const [feedbackCategory, setFeedbackCategory] = useState<"SARAN" | "KELUHAN" | "APRESIASI">(
    "SARAN"
  );
  const [feedbackText, setFeedbackText] = useState("");
  const [queueNumber, setQueueNumber] = useState("");
  const [website, setWebsite] = useState(""); // Honeypot anti-bot

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Mode Kiosk: konfirmasi + reset otomatis 5 detik
  const [kioskResult, setKioskResult] = useState<{ referenceCode: string } | null>(null);
  const [countdown, setCountdown] = useState(5);

  const activeSurvey = useMemo(
    () => surveys.find((s) => s.id === selectedSurveyId) ?? surveys[0],
    [surveys, selectedSurveyId]
  );

  const clearDraftStorage = useCallback(() => {
    if (mode === "KIOSK") return;
    try {
      window.sessionStorage.removeItem(draftStorageKey);
    } catch {
      // Abaikan jika sessionStorage tidak tersedia
    }
  }, [mode, draftStorageKey]);

  const resetFormState = useCallback(() => {
    setKioskResult(null);
    setStep(1);
    setQuestionIndex(0);
    setNavDirection("backward");
    setViewAllQuestions(false);
    setGender("");
    setAgeGroup("");
    setEducation("");
    setOccupation("");
    setQueueNumber("");
    setAnswers({});
    setFeedbackText("");
    setErrorMsg(null);
    setDraftRestored(false);
    setCountdown(5);
    clearDraftStorage();
  }, [clearDraftStorage]);

  // R1: Pulihkan draf pengisian otomatis untuk mode Web/QR (nonaktif di Kiosk demi privasi loket)
  useEffect(() => {
    if (mode === "KIOSK") return;
    try {
      const raw = window.sessionStorage.getItem(draftStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          selectedSurveyId?: string;
          step?: 1 | 2 | 3;
          questionIndex?: number;
          gender?: string;
          ageGroup?: string;
          education?: string;
          occupation?: string;
          answers?: Record<string, number>;
          feedbackCategory?: "SARAN" | "KELUHAN" | "APRESIASI";
          feedbackText?: string;
          queueNumber?: string;
        };
        const matchedSurvey =
          surveys.find((s) => s.id === parsed.selectedSurveyId) ??
          surveys.find((s) => s.id === initialSurveyId) ??
          surveys[0];

        const hasSavedData =
          Boolean(
            parsed.gender ||
              parsed.ageGroup ||
              parsed.education ||
              parsed.occupation ||
              parsed.feedbackText ||
              parsed.queueNumber
          ) || Object.keys(parsed.answers ?? {}).length > 0;

        if (matchedSurvey && hasSavedData) {
          setSelectedSurveyId(matchedSurvey.id);
          if (parsed.gender) setGender(parsed.gender);
          if (parsed.ageGroup) setAgeGroup(parsed.ageGroup);
          if (parsed.education) setEducation(parsed.education);
          if (parsed.occupation) setOccupation(parsed.occupation);
          if (parsed.answers && typeof parsed.answers === "object") setAnswers(parsed.answers);
          if (
            parsed.feedbackCategory === "SARAN" ||
            parsed.feedbackCategory === "KELUHAN" ||
            parsed.feedbackCategory === "APRESIASI"
          ) {
            setFeedbackCategory(parsed.feedbackCategory);
          }
          if (typeof parsed.feedbackText === "string") setFeedbackText(parsed.feedbackText);
          if (typeof parsed.queueNumber === "string") setQueueNumber(parsed.queueNumber);
          if (parsed.step === 1 || parsed.step === 2 || parsed.step === 3) {
            setStep(parsed.step);
          }
          if (
            typeof parsed.questionIndex === "number" &&
            parsed.questionIndex >= 0 &&
            parsed.questionIndex < matchedSurvey.questions.length
          ) {
            setQuestionIndex(parsed.questionIndex);
          }
          setDraftRestored(true);
        }
      }
    } catch {
      // Abaikan jika penyimpanan sesi tidak valid
    } finally {
      setDraftReady(true);
    }
  }, [mode, draftStorageKey, surveys, initialSurveyId]);

  // R1: Simpan draf otomatis setiap kali warga mengisi jawaban (khusus Web/QR)
  useEffect(() => {
    if (mode === "KIOSK" || !draftReady) return;
    const anyValue =
      step > 1 ||
      Boolean(gender || ageGroup || education || occupation || feedbackText || queueNumber) ||
      Object.keys(answers).length > 0;
    try {
      if (!anyValue) {
        window.sessionStorage.removeItem(draftStorageKey);
        return;
      }
      window.sessionStorage.setItem(
        draftStorageKey,
        JSON.stringify({
          selectedSurveyId,
          step,
          questionIndex,
          gender,
          ageGroup,
          education,
          occupation,
          answers,
          feedbackCategory,
          feedbackText,
          queueNumber,
        })
      );
    } catch {
      // Abaikan bila penyimpanan sesi penuh/dibatasi
    }
  }, [
    mode,
    draftReady,
    draftStorageKey,
    selectedSurveyId,
    step,
    questionIndex,
    gender,
    ageGroup,
    education,
    occupation,
    answers,
    feedbackCategory,
    feedbackText,
    queueNumber,
  ]);

  useEffect(() => {
    if (!kioskResult) return;
    if (countdown <= 0) {
      resetFormState();
      return;
    }
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [kioskResult, countdown, resetFormState]);

  // Mode Kiosk: auto-reset setelah 90 detik tanpa aktivitas jika warga meninggalkan tablet di tengah pengisian
  const hasProgress =
    step > 1 ||
    Boolean(gender || ageGroup || education || occupation || queueNumber || feedbackText) ||
    Object.keys(answers).length > 0;

  useEffect(() => {
    if (mode !== "KIOSK" || kioskResult || !hasProgress) return;
    let inactivityTimer: ReturnType<typeof setTimeout>;
    const restartTimer = () => {
      clearTimeout(inactivityTimer);
      inactivityTimer = setTimeout(() => {
        resetFormState();
      }, 90_000);
    };
    restartTimer();

    const events: (keyof WindowEventMap)[] = ["pointerdown", "keydown", "touchstart", "input"];
    events.forEach((ev) => window.addEventListener(ev, restartTimer, { passive: true }));
    return () => {
      clearTimeout(inactivityTimer);
      events.forEach((ev) => window.removeEventListener(ev, restartTimer));
    };
  }, [mode, kioskResult, hasProgress, resetFormState]);

  if (!activeSurvey) {
    return (
      <div className="bg-white border border-[#CBD5E1] rounded-lg p-8 text-center">
        <p className="text-base text-[#475569]">
          Belum ada kuesioner aktif untuk unit pelayanan ini.
        </p>
      </div>
    );
  }

  const totalQuestions = activeSurvey.questions.length;
  const answeredCount = activeSurvey.questions.filter(
    (q) => typeof answers[q.id] === "number"
  ).length;
  const currentQuestion = activeSurvey.questions[questionIndex] ?? activeSurvey.questions[0];

  const demoCompletedCount = [gender, ageGroup, education, occupation].filter(Boolean).length;

  // Hitung progres keseluruhan yang intuitif bagi warga
  const overallProgress =
    step === 1
      ? Math.round((demoCompletedCount / 4) * 25)
      : step === 2
        ? 25 + Math.round((answeredCount / Math.max(1, totalQuestions)) * 65)
        : 95;

  function handleSurveySwitch(newSurveyId: string) {
    setSelectedSurveyId(newSurveyId);
    setAnswers({});
    setQuestionIndex(0);
    setErrorMsg(null);
  }

  function validateStep1(): boolean {
    if (!gender) {
      setErrorMsg("Silakan pilih Jenis Kelamin Anda terlebih dahulu.");
      return false;
    }
    if (!ageGroup) {
      setErrorMsg("Silakan pilih Kelompok Usia Anda terlebih dahulu.");
      return false;
    }
    if (!education) {
      setErrorMsg("Silakan pilih Pendidikan Terakhir Anda terlebih dahulu.");
      return false;
    }
    if (!occupation) {
      setErrorMsg("Silakan pilih Pekerjaan Anda terlebih dahulu.");
      return false;
    }
    setErrorMsg(null);
    return true;
  }

  function validateAllQuestions(): boolean {
    const missingIdx = activeSurvey.questions.findIndex((q) => !answers[q.id]);
    if (missingIdx !== -1) {
      const missing = activeSurvey.questions[missingIdx];
      setQuestionIndex(missingIdx);
      setErrorMsg(
        `Pertanyaan nomor ${missingIdx + 1} (${missing.elementName}) belum dijawab. Silakan pilih satu jawaban.`
      );
      return false;
    }
    setErrorMsg(null);
    return true;
  }

  function handleNextQuestion() {
    if (!currentQuestion) return;
    if (!answers[currentQuestion.id]) {
      setErrorMsg("Silakan ketuk salah satu pilihan jawaban di atas sebelum melanjutkan.");
      return;
    }
    setErrorMsg(null);
    setNavDirection("forward");
    if (questionIndex < totalQuestions - 1) {
      setQuestionIndex((i) => i + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (validateAllQuestions()) {
      setStep(3);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  async function submitSurvey(skipFeedback = false) {
    if (!validateStep1() || !validateAllQuestions()) return;

    setSubmitting(true);
    setErrorMsg(null);
    const finalFeedback = skipFeedback ? null : feedbackText.trim() || null;

    try {
      const res = await fetch("/api/public/responses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          surveyId: activeSurvey.id,
          serviceUnitId: unit.id,
          channel: mode,
          gender,
          ageGroup,
          education,
          occupation,
          queueNumber: queueNumber.trim() || null,
          feedbackCategory: finalFeedback ? feedbackCategory : undefined,
          feedbackText: finalFeedback,
          website,
          answers: activeSurvey.questions.map((q) => ({
            questionId: q.id,
            score: answers[q.id],
          })),
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Gagal menyimpan jawaban. Silakan coba kembali.");
        setSubmitting(false);
        return;
      }

      clearDraftStorage();

      if (mode === "KIOSK") {
        setKioskResult({ referenceCode: json.data.referenceCode });
        setCountdown(5);
        setSubmitting(false);
        return;
      }

      const params = new URLSearchParams({
        ref: json.data.referenceCode,
        unit: unit.name,
        unitSlug: unit.slug,
        survey: friendlySurveyName(activeSurvey),
        surveyCategory: activeSurvey.category,
        followUp: json.data.hasFollowUp ? "1" : "0",
      });
      router.push(`/terima-kasih?${params.toString()}`);
    } catch {
      setErrorMsg("Koneksi internet terputus saat mengirim. Silakan tekan tombol kirim sekali lagi.");
      setSubmitting(false);
    }
  }

  if (kioskResult) {
    return (
      <div className="bg-white border-2 border-[#065F46] rounded-lg p-8 sm:p-10 text-center max-w-xl mx-auto space-y-5 anim-panel-enter">
        <div className="w-16 h-16 mx-auto rounded-full bg-[#ECFDF5] border-2 border-[#A7F3D0] text-[#065F46] flex items-center justify-center anim-pop-once">
          <IconCheck className="w-8 h-8" />
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-[#10243E]">
          Terima Kasih atas Penilaian Anda
        </h2>
        <p className="text-base sm:text-lg text-[#475569] leading-relaxed">
          Penilaian Anda untuk <strong className="text-[#111827]">{unit.name}</strong> telah kami terima dengan kode bukti{" "}
          <span className="font-bold text-[#10243E] tabular-nums">{kioskResult.referenceCode}</span>.
        </p>
        <p className="text-base font-semibold text-[#9A4A06] tabular-nums">
          Layar akan kembali ke awal secara otomatis dalam {countdown} detik.
        </p>
        <button
          type="button"
          onClick={() => setCountdown(0)}
          className="min-h-[54px] px-7 py-3 rounded-md bg-[#10243E] text-white text-base font-semibold hover:bg-[#1A365D] transition-colors cursor-pointer"
        >
          Mulai untuk Responden Berikutnya
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submitSurvey(false);
      }}
      className="space-y-6"
      noValidate
    >
      {/* Header Konteks Layanan & Progres yang Jelas */}
      {mode === "KIOSK" ? (
        <div className="bg-white border border-[#CBD5E1] border-l-4 border-l-[#9A4A06] text-[#111827] rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-2.5 text-xs sm:text-sm">
          <span className="font-medium text-[#475569]">
            <strong className="text-[#10243E]">Mode Kiosk Loket:</strong> layar otomatis kembali ke awal bila 90 detik tanpa aktivitas.
          </span>
          {hasProgress ? (
            <button
              type="button"
              onClick={resetFormState}
              className="min-h-[40px] px-3.5 py-1.5 rounded-md bg-[#10243E] text-white font-semibold hover:bg-[#1A365D] transition-colors cursor-pointer shrink-0"
            >
              Mulai Ulang
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Pemberitahuan pemulihan draf otomatis (mode Web/QR) */}
      {draftRestored && mode !== "KIOSK" ? (
        <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-2.5 text-xs sm:text-sm anim-panel-enter">
          <span className="font-medium text-[#1E40AF]">
            Jawaban Anda sebelumnya dipulihkan otomatis agar tidak perlu mengulang dari awal.
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={resetFormState}
              className="min-h-[38px] px-3 py-1 rounded-md border border-[#1E40AF] bg-white text-[#1E40AF] font-semibold hover:bg-[#DBEAFE] transition-colors cursor-pointer"
            >
              Mulai Ulang
            </button>
            <button
              type="button"
              onClick={() => setDraftRestored(false)}
              className="min-h-[38px] px-3 py-1 rounded-md bg-[#10243E] text-white font-semibold hover:bg-[#1A365D] transition-colors cursor-pointer"
            >
              Lanjutkan
            </button>
          </div>
        </div>
      ) : null}

      <section className="bg-white border border-[#CBD5E1] rounded-lg p-5 sm:p-6 space-y-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-md bg-[#10243E] text-[#FBBF24] flex items-center justify-center shrink-0">
            <ServiceUnitIcon code={unit.code} className="w-6 h-6" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs sm:text-sm font-semibold text-[#9A4A06]">
              Layanan yang Sedang Dinilai
            </p>
            <h1 className="text-xl sm:text-2xl font-bold text-[#10243E] leading-snug">
              {unit.name}
            </h1>
            <p className="text-xs sm:text-sm text-[#475569] mt-0.5">
              {periodName}
              {unit.location ? ` | ${unit.location}` : ""}
            </p>
          </div>
        </div>

        {/* Bilah Progres Sederhana & Mudah Dibaca */}
        <div className="pt-3 border-t border-[#EEF2F6] space-y-2">
          <div className="flex items-center justify-between gap-2 text-sm font-semibold">
            <span className="text-[#10243E]">
              {step === 1
                ? "Bagian 1 dari 3: Data Singkat Anda"
                : step === 2
                  ? `Bagian 2 dari 3: Pertanyaan ${questionIndex + 1} dari ${totalQuestions}`
                  : "Bagian 3 dari 3: Saran & Pengiriman"}
            </span>
            <span className="text-[#475569] tabular-nums">{overallProgress}%</span>
          </div>
          <div
            className="h-3 w-full rounded bg-[#EEF2F6] overflow-hidden"
            role="progressbar"
            aria-valuenow={overallProgress}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full bg-[#10243E] transition-[width] duration-300 ease-out"
              style={{ width: `${overallProgress}%` }}
            />
          </div>
        </div>

        {/* Pilihan Jenis Survei (hanya muncul di Bagian 1 bila lebih dari 1 survei aktif) */}
        {step === 1 && surveys.length > 1 ? (
          <div className="pt-3 border-t border-[#EEF2F6]">
            <p className="text-sm font-semibold text-[#111827] mb-2">
              Jenis penilaian yang ingin Anda isi:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {surveys.map((s) => {
                const selected = s.id === activeSurvey.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleSurveySwitch(s.id)}
                    aria-pressed={selected}
                    className={`min-h-[48px] px-4 py-2.5 rounded-md border-2 text-left text-sm sm:text-base font-semibold transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                      selected
                        ? "bg-[#10243E] text-white border-[#10243E]"
                        : "bg-white text-[#111827] border-[#CBD5E1] hover:border-[#10243E]"
                    }`}
                  >
                    <span>{friendlySurveyName(s)}</span>
                    {selected ? <IconCheck className="w-5 h-5 text-[#FBBF24] shrink-0" /> : null}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
      </section>

      {/* Pesan Peringatan Ramah & Jelas */}
      {errorMsg ? (
        <div
          role="alert"
          className="bg-[#FEF2F2] border-2 border-[#FECACA] rounded-lg p-4 flex items-start gap-3 anim-panel-enter"
        >
          <IconAlert className="w-6 h-6 text-[#B91C1C] shrink-0 mt-0.5" />
          <p className="text-base font-semibold text-[#B91C1C]">{errorMsg}</p>
        </div>
      ) : null}

      {/* ============================================================
          BAGIAN 1: DATA SINGKAT (TANPA NAMA) - 4 KETUKAN MUDAH
         ============================================================ */}
      {step === 1 ? (
        <div
          key="step-1"
          className={`space-y-4 ${
            navDirection === "backward" ? "anim-step-backward" : "anim-panel-enter"
          }`}
        >
          <div className="bg-white border border-[#CBD5E1] rounded-lg p-5 sm:p-6">
            <h2 className="text-lg sm:text-xl font-bold text-[#10243E]">
              Isi Data Singkat Anda (Tanpa Nama)
            </h2>
            <p className="mt-1 text-sm sm:text-base text-[#475569]">
              Ketuk satu jawaban pada setiap kotak di bawah ini. Nama dan nomor HP tidak diminta.
            </p>
          </div>

          <DemographicCard
            title="1. Jenis Kelamin Anda"
            completed={Boolean(gender)}
            options={GENDER_OPTIONS}
            value={gender}
            columns="grid-cols-1 sm:grid-cols-2"
            onChange={(v) => {
              setGender(v);
              setErrorMsg(null);
            }}
          />

          <DemographicCard
            title="2. Kelompok Usia Anda"
            completed={Boolean(ageGroup)}
            options={AGE_GROUP_OPTIONS}
            value={ageGroup}
            columns="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
            onChange={(v) => {
              setAgeGroup(v);
              setErrorMsg(null);
            }}
          />

          <DemographicCard
            title="3. Pendidikan Terakhir Anda"
            completed={Boolean(education)}
            options={EDUCATION_OPTIONS}
            value={education}
            columns="grid-cols-1 sm:grid-cols-2"
            onChange={(v) => {
              setEducation(v);
              setErrorMsg(null);
            }}
          />

          <DemographicCard
            title="4. Pekerjaan Anda Saat Ini"
            completed={Boolean(occupation)}
            options={OCCUPATION_OPTIONS}
            value={occupation}
            columns="grid-cols-1 sm:grid-cols-2"
            onChange={(v) => {
              setOccupation(v);
              setErrorMsg(null);
            }}
          />

          <div className="bg-white border border-[#CBD5E1] rounded-lg p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <p className="text-sm font-medium text-[#475569] tabular-nums">
              Terisi: <strong className="text-[#10243E]">{demoCompletedCount} dari 4</strong> data singkat
            </p>
            <button
              type="button"
              onClick={() => {
                if (validateStep1()) {
                  setNavDirection("forward");
                  setStep(2);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
              }}
              className="w-full sm:w-auto min-h-[54px] px-7 py-3 rounded-md bg-[#9A4A06] text-white text-base font-bold hover:bg-[#7C3A04] transition-all duration-150 active:scale-[0.985] cursor-pointer"
            >
              Lanjut ke Pertanyaan Penilaian
            </button>
          </div>
        </div>
      ) : null}

      {/* ============================================================
          BAGIAN 2: PERTANYAAN PENILAIAN (SATU-PER-SATU SECARA DEFAULT)
         ============================================================ */}
      {step === 2 ? (
        <div className="space-y-4">
          {/* Baris Navigasi Nomor Pertanyaan + Opsi Tampil Semua */}
          <div className="bg-white border border-[#CBD5E1] rounded-lg p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5" aria-label="Daftar nomor pertanyaan">
              {activeSurvey.questions.map((q, idx) => {
                const isDone = typeof answers[q.id] === "number";
                const isCurrent = !viewAllQuestions && idx === questionIndex;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      setNavDirection(idx < questionIndex ? "backward" : "forward");
                      setViewAllQuestions(false);
                      setQuestionIndex(idx);
                      setErrorMsg(null);
                    }}
                    aria-label={`Pertanyaan ${idx + 1}${isDone ? " sudah dijawab" : " belum dijawab"}`}
                    className={`w-10 h-10 rounded-md text-sm font-bold border tabular-nums transition-colors cursor-pointer ${
                      isCurrent
                        ? "bg-[#10243E] text-[#FBBF24] border-[#10243E]"
                        : isDone
                          ? "bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]"
                          : "bg-white text-[#475569] border-[#CBD5E1] hover:border-[#10243E]"
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setViewAllQuestions((v) => !v)}
              className="min-h-[44px] px-3.5 py-2 rounded-md border border-[#CBD5E1] text-xs sm:text-sm font-semibold text-[#10243E] hover:bg-[#F5F7FA] cursor-pointer shrink-0"
            >
              {viewAllQuestions ? "Tampilkan Satu per Satu" : "Lihat Semua Sekaligus"}
            </button>
          </div>

          {!viewAllQuestions && currentQuestion ? (
            <>
              <div
                key={`q-${currentQuestion.id}`}
                className={
                  navDirection === "backward" ? "anim-step-backward" : "anim-step-forward"
                }
              >
                <QuestionCard
                  question={currentQuestion}
                  number={questionIndex + 1}
                  total={totalQuestions}
                  selectedScore={answers[currentQuestion.id]}
                  onSelect={(score) => {
                    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: score }));
                    setErrorMsg(null);
                  }}
                />
              </div>

              <div className="bg-white border border-[#CBD5E1] rounded-lg p-5 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setNavDirection("backward");
                    if (questionIndex > 0) {
                      setQuestionIndex((i) => i - 1);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    } else {
                      setStep(1);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }
                  }}
                  className="w-full sm:w-auto min-h-[52px] px-5 py-3 rounded-md border-2 border-[#64748B] bg-white text-[#111827] text-base font-semibold hover:bg-[#F5F7FA] transition-all duration-150 active:scale-[0.985] cursor-pointer"
                >
                  {questionIndex > 0 ? "Pertanyaan Sebelumnya" : "Kembali ke Data Singkat"}
                </button>

                <button
                  type="button"
                  onClick={handleNextQuestion}
                  className="w-full sm:w-auto min-h-[52px] px-7 py-3 rounded-md bg-[#9A4A06] text-white text-base font-bold hover:bg-[#7C3A04] transition-all duration-150 active:scale-[0.985] cursor-pointer"
                >
                  {questionIndex < totalQuestions - 1
                    ? "Lanjut Pertanyaan Berikutnya"
                    : "Lanjut ke Langkah Terakhir"}
                </button>
              </div>
            </>
          ) : (
            <>
              {activeSurvey.questions.map((q, idx) => (
                <QuestionCard
                  key={q.id}
                  question={q}
                  number={idx + 1}
                  total={totalQuestions}
                  selectedScore={answers[q.id]}
                  onSelect={(score) => {
                    setAnswers((prev) => ({ ...prev, [q.id]: score }));
                    setErrorMsg(null);
                  }}
                />
              ))}

              <div className="bg-white border border-[#CBD5E1] rounded-lg p-5 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setNavDirection("backward");
                    setStep(1);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="w-full sm:w-auto min-h-[52px] px-5 py-3 rounded-md border-2 border-[#64748B] bg-white text-[#111827] text-base font-semibold hover:bg-[#F5F7FA] transition-all duration-150 active:scale-[0.985] cursor-pointer"
                >
                  Kembali ke Data Singkat
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (validateAllQuestions()) {
                      setNavDirection("forward");
                      setStep(3);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }
                  }}
                  className="w-full sm:w-auto min-h-[52px] px-7 py-3 rounded-md bg-[#9A4A06] text-white text-base font-bold hover:bg-[#7C3A04] transition-all duration-150 active:scale-[0.985] cursor-pointer"
                >
                  Lanjut ke Langkah Terakhir ({answeredCount}/{totalQuestions})
                </button>
              </div>
            </>
          )}
        </div>
      ) : null}

      {/* ============================================================
          BAGIAN 3: SARAN (OPSIONAL) & KIRIM PENILAIAN
         ============================================================ */}
      {step === 3 ? (
        <section
          key="step-3"
          className="bg-white border border-[#CBD5E1] rounded-lg p-6 sm:p-7 space-y-6 anim-step-forward"
        >
          <div className="p-4 rounded-md bg-[#ECFDF5] border border-[#A7F3D0] flex items-center gap-3 text-[#065F46]">
            <IconCheck className="w-6 h-6 shrink-0" />
            <p className="text-sm sm:text-base font-semibold">
              Seluruh {totalQuestions} pertanyaan penilaian sudah Anda jawab dengan lengkap.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold text-[#10243E]">
              Ada saran atau keluhan untuk {unit.name}? (Tidak wajib)
            </h2>
            <p className="mt-1 text-sm sm:text-base text-[#475569]">
              Bila tidak ada yang ingin ditulis, Anda bisa langsung menekan tombol{" "}
              <strong className="text-[#111827]">Kirim Penilaian Saya</strong> di bawah ini.
            </p>
          </div>

          <fieldset>
            <legend className="text-sm sm:text-base font-semibold text-[#111827] mb-2.5">
              Jenis Masukan (jika ingin menulis):
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {(
                [
                  { value: "SARAN", label: "Saran Perbaikan" },
                  { value: "KELUHAN", label: "Keluhan / Pengaduan" },
                  { value: "APRESIASI", label: "Ucapan Terima Kasih" },
                ] as const
              ).map((cat) => {
                const selected = feedbackCategory === cat.value;
                return (
                  <button
                    key={cat.value}
                    type="button"
                    onClick={() => setFeedbackCategory(cat.value)}
                    aria-pressed={selected}
                    className={`min-h-[48px] px-4 py-2.5 rounded-md border-2 text-sm sm:text-base font-semibold transition-colors cursor-pointer ${
                      selected
                        ? "bg-[#10243E] text-white border-[#10243E]"
                        : "bg-white text-[#111827] border-[#CBD5E1] hover:border-[#10243E]"
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div>
            <label
              htmlFor="feedbackText"
              className="block text-sm sm:text-base font-semibold text-[#111827] mb-1.5"
            >
              Tulis Saran atau Keluhan Anda (Boleh Dikosongkan)
            </label>
            <textarea
              id="feedbackText"
              rows={4}
              maxLength={1500}
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
              placeholder="Contoh: Petugas ramah, namun mohon penambahan kursi di ruang tunggu."
              className="w-full px-4 py-3 rounded-md border-2 border-[#64748B] bg-white text-[#111827] text-base"
            />
            <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
              <span className="text-[#475569]">
                Tuliskan masukan dengan sopan agar mudah ditindaklanjuti petugas.
              </span>
              <span
                className={`font-semibold tabular-nums shrink-0 ${
                  feedbackText.length >= 1350 ? "text-[#92400E]" : "text-[#475569]"
                }`}
              >
                {feedbackText.length.toLocaleString("id-ID")} / 1.500 karakter
              </span>
            </div>
          </div>

          <div>
            <label
              htmlFor="queueNumber"
              className="block text-sm font-semibold text-[#475569] mb-1.5"
            >
              Nomor Antrean / Berkas Layanan (Opsional, boleh dikosongkan)
            </label>
            <input
              id="queueNumber"
              type="text"
              value={queueNumber}
              onChange={(e) => setQueueNumber(e.target.value)}
              maxLength={40}
              placeholder="Contoh: A-014"
              className="w-full sm:max-w-xs min-h-[46px] px-3.5 py-2 rounded-md border border-[#64748B] bg-white text-[#111827] text-base"
            />
          </div>

          {/* Field honeypot anti-bot */}
          <div className="sr-only" aria-hidden="true">
            <label htmlFor="website">Website</label>
            <input
              id="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>

          <div className="pt-4 border-t border-[#CBD5E1] flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                setNavDirection("backward");
                setStep(2);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="w-full sm:w-auto min-h-[52px] px-5 py-3 rounded-md border-2 border-[#64748B] bg-white text-[#111827] text-base font-semibold hover:bg-[#F5F7FA] transition-all duration-150 active:scale-[0.985] cursor-pointer disabled:opacity-60"
            >
              Periksa Kembali Jawaban
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto min-h-[56px] px-8 py-3.5 rounded-md bg-[#9A4A06] text-white text-base sm:text-lg font-bold hover:bg-[#7C3A04] transition-all duration-150 active:scale-[0.985] cursor-pointer disabled:opacity-60"
            >
              {submitting ? "Sedang Menyimpan Penilaian..." : "Kirim Penilaian Saya"}
            </button>
          </div>
        </section>
      ) : null}
    </form>
  );
}

function DemographicCard({
  title,
  completed,
  options,
  value,
  columns,
  onChange,
}: {
  title: string;
  completed: boolean;
  options: readonly { value: string; label: string }[];
  value: string;
  columns: string;
  onChange: (val: string) => void;
}) {
  return (
    <fieldset className="bg-white border border-[#CBD5E1] rounded-lg p-5 space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <legend className="text-base sm:text-lg font-bold text-[#10243E]">{title}</legend>
        {completed ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-xs font-bold shrink-0">
            <IconCheck className="w-3.5 h-3.5" />
            Sudah dipilih
          </span>
        ) : (
          <span className="text-xs font-semibold text-[#9A4A06] shrink-0">Wajib pilih 1</span>
        )}
      </div>

      <div className={`grid ${columns} gap-3`}>
        {options.map((opt) => {
          const checked = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              aria-pressed={checked}
              className={`min-h-[54px] px-4 py-3 rounded-md border-2 text-left text-base font-semibold transition-all duration-150 active:scale-[0.985] cursor-pointer flex items-center justify-between gap-2 ${
                checked
                  ? "bg-[#10243E] text-white border-[#10243E]"
                  : "bg-white text-[#111827] border-[#CBD5E1] hover:border-[#10243E] hover:bg-[#F5F7FA]"
              }`}
            >
              <span>{opt.label}</span>
              {checked ? (
                <IconCheck className="w-5 h-5 text-[#FBBF24] shrink-0 anim-pop-once" />
              ) : null}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function QuestionCard({
  question,
  number,
  total,
  selectedScore,
  onSelect,
}: {
  question: PublicQuestion;
  number: number;
  total: number;
  selectedScore?: number;
  onSelect: (score: number) => void;
}) {
  const options: { score: 1 | 2 | 3 | 4; label: string }[] = [
    { score: 4, label: question.option4Label },
    { score: 3, label: question.option3Label },
    { score: 2, label: question.option2Label },
    { score: 1, label: question.option1Label },
  ];

  return (
    <fieldset className="bg-white border-2 border-[#CBD5E1] rounded-lg p-6 sm:p-7 space-y-6">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-bold text-[#9A4A06] tabular-nums">
            Pertanyaan {number} dari {total}
          </span>
          <span className="text-xs sm:text-sm font-semibold text-[#475569]">
            Topik: {question.elementName}
          </span>
        </div>
        <legend className="text-xl sm:text-2xl font-bold text-[#10243E] leading-snug">
          {question.questionText}
        </legend>
        <p className="text-sm text-[#475569]">
          Ketuk salah satu kotak jawaban di bawah ini:
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {options.map((opt) => {
          const selected = selectedScore === opt.score;
          return (
            <button
              key={opt.score}
              type="button"
              onClick={() => onSelect(opt.score)}
              aria-pressed={selected}
              className={`min-h-[72px] p-4 rounded-lg border-2 text-left transition-all duration-150 active:scale-[0.985] cursor-pointer flex items-center justify-between gap-3.5 ${
                selected
                  ? "bg-[#10243E] text-white border-[#10243E]"
                  : "bg-white text-[#111827] border-[#CBD5E1] hover:border-[#10243E] hover:bg-[#F5F7FA]"
              }`}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span
                  className={`w-12 h-12 rounded-md border flex items-center justify-center shrink-0 ${
                    selected
                      ? "bg-[#1A365D] text-[#FBBF24] border-[#FBBF24]/50"
                      : SCORE_ICON_STYLE[opt.score]
                  }`}
                >
                  <IconScoreFace score={opt.score} className="w-7 h-7" />
                </span>
                <div className="min-w-0">
                  <span className="block text-base sm:text-lg font-bold leading-snug">
                    {opt.label}
                  </span>
                  <span
                    className={`block text-xs mt-0.5 tabular-nums ${
                      selected ? "text-[#E2E8F0]" : "text-[#475569]"
                    }`}
                  >
                    Nilai {opt.score} dari 4
                  </span>
                </div>
              </div>
              {selected ? (
                <span className="w-7 h-7 rounded-full bg-[#FBBF24] text-[#10243E] flex items-center justify-center shrink-0 anim-pop-once">
                  <IconCheck className="w-4 h-4" />
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
