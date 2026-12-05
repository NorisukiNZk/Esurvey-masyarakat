"use client";

import React, { useEffect, useState } from "react";
import { IconTextSize } from "@/components/Icons";

const STORAGE_KEY = "esurvey_text_scale";

export function TextSizeToggle() {
  const [large, setLarge] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "large") {
        setLarge(true);
        document.documentElement.setAttribute("data-text-scale", "large");
      }
    } catch {
      // Abaikan jika localStorage tidak tersedia
    }
  }, []);

  function toggleScale() {
    const next = !large;
    setLarge(next);
    if (next) {
      document.documentElement.setAttribute("data-text-scale", "large");
    } else {
      document.documentElement.removeAttribute("data-text-scale");
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? "large" : "normal");
    } catch {
      // Abaikan jika penyimpanan dibatasi browser
    }
  }

  return (
    <button
      type="button"
      onClick={toggleScale}
      aria-pressed={large}
      aria-label={large ? "Matikan mode huruf besar" : "Aktifkan mode huruf besar"}
      title="Ubah ukuran huruf agar lebih mudah dibaca"
      className={`focus-on-dark inline-flex items-center gap-1.5 sm:gap-2 min-h-[44px] px-2.5 sm:px-3.5 py-2 rounded-md border text-xs sm:text-sm font-semibold transition-colors cursor-pointer shrink-0 ${
        large
          ? "bg-[#FBBF24] text-[#10243E] border-[#FBBF24]"
          : "bg-[#1A365D] text-white border-white/30 hover:bg-white/15"
      }`}
    >
      <IconTextSize className="w-4 h-4 shrink-0" />
      <span className="sm:hidden">{large ? "Huruf Besar" : "Perbesar"}</span>
      <span className="hidden sm:inline">
        {large ? "Huruf Besar: Aktif" : "Perbesar Huruf"}
      </span>
    </button>
  );
}
