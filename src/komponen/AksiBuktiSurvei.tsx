"use client";

import React, { useState } from "react";
import { IconCheck, IconCopy, IconPrinter } from "@/komponen/Ikon";

interface AksiBuktiSurveiProps {
  referenceCode: string;
}

export function AksiBuktiSurvei({ referenceCode }: AksiBuktiSurveiProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    let ok = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(referenceCode);
        ok = true;
      }
    } catch {
      ok = false;
    }

    if (!ok) {
      try {
        const temp = document.createElement("textarea");
        temp.value = referenceCode;
        temp.setAttribute("readonly", "");
        temp.style.position = "fixed";
        temp.style.opacity = "0";
        document.body.appendChild(temp);
        temp.select();
        document.execCommand("copy");
        document.body.removeChild(temp);
        ok = true;
      } catch {
        ok = false;
      }
    }

    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    }
  }

  return (
    <div className="pt-2.5 border-t border-[#CBD5E1] flex flex-wrap items-center gap-2 no-print">
      <button
        type="button"
        onClick={handleCopy}
        className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-3.5 py-2 rounded-md border text-xs sm:text-sm font-semibold transition-all duration-150 active:scale-[0.985] cursor-pointer ${
          copied
            ? "bg-[#ECFDF5] border-[#065F46] text-[#065F46]"
            : "bg-white border-[#10243E] text-[#10243E] hover:bg-[#10243E] hover:text-white"
        }`}
      >
        {copied ? (
          <>
            <IconCheck className="w-4 h-4 anim-pop-once" />
            <span>Kode Tersalin</span>
          </>
        ) : (
          <>
            <IconCopy className="w-4 h-4" />
            <span>Salin Kode Bukti</span>
          </>
        )}
      </button>

      <button
        type="button"
        onClick={() => window.print()}
        className="inline-flex items-center justify-center gap-2 min-h-[44px] px-3.5 py-2 rounded-md border border-[#CBD5E1] bg-white text-[#111827] text-xs sm:text-sm font-semibold hover:border-[#10243E] hover:bg-[#F5F7FA] transition-all duration-150 active:scale-[0.985] cursor-pointer"
      >
        <IconPrinter className="w-4 h-4" />
        <span>Cetak / Simpan Bukti</span>
      </button>

      <span className="sr-only" aria-live="polite">
        {copied ? `Kode bukti ${referenceCode} berhasil disalin ke papan klip.` : ""}
      </span>
    </div>
  );
}
