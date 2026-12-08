"use client";

import React from "react";
import {
  evaluatePasswordStrength,
  type PasswordStrengthLevel,
} from "@/pustaka/keamanan/kekuatan-sandi";

const LEVEL_STYLES: Record<
  Exclude<PasswordStrengthLevel, "EMPTY">,
  { bar: string; text: string }
> = {
  WEAK: { bar: "bg-[#B91C1C]", text: "text-[#B91C1C]" },
  FAIR: { bar: "bg-[#92400E]", text: "text-[#92400E]" },
  GOOD: { bar: "bg-[#1E40AF]", text: "text-[#1E40AF]" },
  STRONG: { bar: "bg-[#065F46]", text: "text-[#065F46]" },
};

export function IndikatorKekuatanSandi({ password }: { password: string }) {
  if (!password) return null;

  const result = evaluatePasswordStrength(password);
  if (result.level === "EMPTY") return null;

  const style = LEVEL_STYLES[result.level];

  return (
    <div className="mt-2 space-y-1.5 anim-panel-enter" aria-live="polite">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="text-[#475569]">Kekuatan kata sandi</span>
        <span className={`font-bold ${style.text}`}>{result.label}</span>
      </div>

      <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
        {[1, 2, 3, 4].map((segment) => (
          <div
            key={segment}
            className={`h-1.5 rounded-sm transition-colors duration-200 ${
              result.score >= segment ? style.bar : "bg-[#E2E8F0]"
            }`}
          />
        ))}
      </div>

      {result.missingHints.length > 0 ? (
        <p className="text-[11px] text-[#475569]">
          Disarankan tambahkan: {result.missingHints.join(", ")}.
        </p>
      ) : (
        <p className="text-[11px] font-medium text-[#065F46]">
          Kombinasi kata sandi sudah memenuhi seluruh kriteria keamanan.
        </p>
      )}
    </div>
  );
}
