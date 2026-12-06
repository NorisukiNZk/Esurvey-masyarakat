import React from "react";

interface BrandMarkProps {
  logoPath?: string | null;
  namaSatker: string;
  size?: "sm" | "md";
}

/**
 * Menampilkan logo resmi Satker jika telah diunggah melalui Pengaturan Admin.
 * Jika belum diunggah, menampilkan penanda jujur [LOGO] agar tidak mengarang lambang instansi (R-23).
 */
export function BrandMark({ logoPath, namaSatker, size = "md" }: BrandMarkProps) {
  const dim =
    size === "sm"
      ? "w-9 h-9 text-[10px]"
      : "w-9 h-9 sm:w-11 sm:h-11 text-[10px] sm:text-[11px]";

  if (logoPath) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={logoPath}
        alt={`Logo ${namaSatker}`}
        className={`${dim} rounded-md object-contain bg-white p-1 border border-[#CBD5E1] shrink-0`}
      />
    );
  }

  return (
    <div
      className={`${dim} rounded-md border border-[#FBBF24] bg-[#1A365D] text-[#FBBF24] font-bold flex items-center justify-center tracking-tight shrink-0`}
      title="Placeholder logo resmi. Unggah logo Satker di Pengaturan Admin."
    >
      LOGO
    </div>
  );
}
