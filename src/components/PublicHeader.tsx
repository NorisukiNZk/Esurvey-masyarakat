import React from "react";
import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";
import { TextSizeToggle } from "@/components/TextSizeToggle";

interface PublicHeaderProps {
  namaSatker: string;
  kopBaris1?: string;
  logoPath?: string | null;
  showTextToggle?: boolean;
  isKiosk?: boolean;
}

export function PublicHeader({
  namaSatker,
  kopBaris1 = "KEPOLISIAN NEGARA REPUBLIK INDONESIA",
  logoPath,
  showTextToggle = true,
  isKiosk = false,
}: PublicHeaderProps) {
  const brandInner = (
    <>
      <BrandMark logoPath={logoPath} namaSatker={namaSatker} size="md" />
      <div className="min-w-0">
        <p className="text-[10px] sm:text-xs font-semibold text-[#E2E8F0] truncate">
          {kopBaris1}
        </p>
        <p className="text-sm sm:text-lg font-bold text-white leading-tight truncate">
          {namaSatker}
        </p>
      </div>
    </>
  );

  return (
    <header className="bg-[#10243E] text-white border-b-[3px] border-[#FBBF24] no-print">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3 sm:py-3.5 flex items-center justify-between gap-2.5 sm:gap-4">
        {isKiosk ? (
          <div className="flex items-center gap-2.5 sm:gap-3.5 flex-1 min-w-0">
            {brandInner}
          </div>
        ) : (
          <Link
            href="/"
            className="flex items-center gap-2.5 sm:gap-3.5 flex-1 min-w-0 focus-on-dark rounded"
          >
            {brandInner}
          </Link>
        )}

        {showTextToggle ? <TextSizeToggle /> : null}
      </div>
    </header>
  );
}
