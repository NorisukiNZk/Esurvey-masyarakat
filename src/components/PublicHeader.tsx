import React from "react";
import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";
import { TextSizeToggle } from "@/components/TextSizeToggle";

interface PublicHeaderProps {
  namaSatker: string;
  kopBaris1?: string;
  logoPath?: string | null;
  showTextToggle?: boolean;
}

export function PublicHeader({
  namaSatker,
  kopBaris1 = "KEPOLISIAN NEGARA REPUBLIK INDONESIA",
  logoPath,
  showTextToggle = true,
}: PublicHeaderProps) {
  return (
    <header className="bg-[#10243E] text-white border-b-[3px] border-[#FBBF24] no-print">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-3.5 min-w-0 focus-on-dark rounded">
          <BrandMark logoPath={logoPath} namaSatker={namaSatker} size="md" />
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-semibold text-[#E2E8F0] truncate">
              {kopBaris1}
            </p>
            <p className="text-base sm:text-lg font-bold text-white truncate">
              Survei Pelayanan {namaSatker}
            </p>
          </div>
        </Link>

        {showTextToggle ? <TextSizeToggle /> : null}
      </div>
    </header>
  );
}
