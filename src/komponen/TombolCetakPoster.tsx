"use client";

import React from "react";
import Link from "next/link";
import { IconPrinter } from "@/komponen/Ikon";

export function PrintPosterControls({
  unitId,
  mode,
}: {
  unitId: string;
  mode: "qr" | "kiosk";
}) {
  return (
    <div className="no-print bg-[#10243E] text-white border-b-[3px] border-[#FBBF24] px-4 py-3">
      <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin/unit-layanan"
          className="focus-on-dark inline-flex items-center min-h-[44px] px-3 py-2 rounded-md text-sm font-semibold text-[#E2E8F0] hover:text-white"
        >
          &larr; Kembali ke Unit Layanan
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/admin/unit-layanan/${unitId}/poster?mode=qr`}
            className={`focus-on-dark inline-flex items-center min-h-[44px] px-3.5 py-2 rounded-md text-xs sm:text-sm font-semibold border ${
              mode === "qr"
                ? "bg-[#FBBF24] text-[#10243E] border-[#FBBF24]"
                : "border-white/30 text-white hover:bg-white/10"
            }`}
          >
            Poster QR Loket
          </Link>
          <Link
            href={`/admin/unit-layanan/${unitId}/poster?mode=kiosk`}
            className={`focus-on-dark inline-flex items-center min-h-[44px] px-3.5 py-2 rounded-md text-xs sm:text-sm font-semibold border ${
              mode === "kiosk"
                ? "bg-[#FBBF24] text-[#10243E] border-[#FBBF24]"
                : "border-white/30 text-white hover:bg-white/10"
            }`}
          >
            Poster Kiosk
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className="focus-on-dark inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-md bg-[#9A4A06] text-white text-sm font-bold hover:bg-[#7C3A04] cursor-pointer"
          >
            <IconPrinter className="w-4 h-4" />
            Cetak Poster A4
          </button>
        </div>
      </div>
    </div>
  );
}
