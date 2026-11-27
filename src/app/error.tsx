"use client";

import React from "react";
import { IconAlert } from "@/components/Icons";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-dvh flex items-center justify-center p-4 bg-[#F5F7FA]">
      <div className="w-full max-w-lg bg-white border border-[#CBD5E1] rounded-lg p-6 sm:p-8 space-y-4">
        <div className="flex items-start gap-3">
          <IconAlert className="w-6 h-6 text-[#B91C1C] shrink-0 mt-0.5" />
          <div>
            <h1 className="text-lg font-bold text-[#10243E]">
              Terjadi Kendala saat Menampilkan Halaman
            </h1>
            <p className="mt-1 text-sm text-[#475569]">
              Muat ulang halaman ini. Jika baru saja memperbarui kode aplikasi, pastikan server lokal sudah direstart.
            </p>
            {error?.message ? (
              <p className="mt-3 p-3 rounded bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C] break-words">
                Detail: {error.message}
              </p>
            ) : null}
          </div>
        </div>
        <div className="flex flex-wrap gap-2 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="min-h-[44px] px-4 py-2 rounded-md bg-[#10243E] text-white text-sm font-semibold hover:bg-[#1A365D] cursor-pointer"
          >
            Coba Lagi
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="min-h-[44px] px-4 py-2 rounded-md border border-[#64748B] bg-white text-[#111827] text-sm font-semibold hover:bg-[#F5F7FA] cursor-pointer"
          >
            Muat Ulang Penuh
          </button>
        </div>
      </div>
    </div>
  );
}
