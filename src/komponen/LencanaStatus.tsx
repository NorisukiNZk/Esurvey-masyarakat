import React from "react";
import type { MutuGrade } from "@/pustaka/analitik/ikm";

export function MutuBadge({
  grade,
  label,
  compact = false,
}: {
  grade: MutuGrade | null | undefined;
  label?: string;
  compact?: boolean;
}) {
  if (!grade) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-[#EEF2F6] text-[#475569] border border-[#CBD5E1]">
        Belum ada nilai
      </span>
    );
  }

  const styles: Record<MutuGrade, string> = {
    A: "bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]",
    B: "bg-[#EFF6FF] text-[#1E40AF] border-[#BFDBFE]",
    C: "bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]",
    D: "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]",
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded text-xs font-semibold border ${styles[grade]}`}
    >
      {compact ? `Mutu ${grade}` : `Mutu ${grade}${label ? ` (${label})` : ""}`}
    </span>
  );
}

export function FollowUpStatusBadge({ status }: { status: string }) {
  const config: Record<string, { text: string; cls: string }> = {
    BARU: {
      text: "Baru",
      cls: "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]",
    },
    DIPROSES: {
      text: "Diproses",
      cls: "bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]",
    },
    SELESAI: {
      text: "Selesai",
      cls: "bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]",
    },
  };

  const c = config[status] ?? {
    text: status,
    cls: "bg-[#EEF2F6] text-[#475569] border-[#CBD5E1]",
  };

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded text-xs font-semibold border ${c.cls}`}>
      {c.text}
    </span>
  );
}

export function ActiveStatusBadge({ active }: { active: boolean }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded text-xs font-semibold border ${
        active
          ? "bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]"
          : "bg-[#EEF2F6] text-[#475569] border-[#CBD5E1]"
      }`}
    >
      {active ? "Aktif" : "Nonaktif"}
    </span>
  );
}
