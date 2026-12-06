import React from "react";
import Link from "next/link";

interface PublicFooterProps {
  namaSatker: string;
  alamat?: string | null;
  telepon?: string | null;
  showAdminLink?: boolean;
  showIkmLink?: boolean;
  showTrackLink?: boolean;
}

export function PublicFooter({
  namaSatker,
  alamat,
  telepon,
  showAdminLink = true,
  showIkmLink = false,
  showTrackLink = false,
}: PublicFooterProps) {
  const cleanAddress = alamat?.trim();
  const cleanPhone =
    telepon?.trim() && telepon.trim() !== "(0000) 000000" ? telepon.trim() : null;

  return (
    <footer className="bg-white border-t border-[#CBD5E1] mt-auto no-print">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-5 sm:py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-sm text-[#475569]">
        <div className="space-y-1 min-w-0">
          <p className="text-sm font-semibold text-[#111827]">{namaSatker}</p>
          {cleanAddress || cleanPhone ? (
            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-x-2 gap-y-0.5 text-xs text-[#475569]">
              {cleanAddress ? <span>{cleanAddress}</span> : null}
              {cleanAddress && cleanPhone ? (
                <span aria-hidden="true" className="hidden sm:inline text-[#CBD5E1]">
                  /
                </span>
              ) : null}
              {cleanPhone ? <span>Telp. {cleanPhone}</span> : null}
            </div>
          ) : null}
          <p className="text-xs text-[#475569]">
            Standar Survei Kepuasan Masyarakat (PermenPANRB No. 14 Tahun 2017)
          </p>
        </div>

        {showIkmLink || showTrackLink || showAdminLink ? (
          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#EEF2F6] sm:pt-0 sm:border-t-0 shrink-0">
            {showIkmLink ? (
              <Link
                href="/hasil-ikm"
                className="inline-flex items-center justify-center min-h-[44px] px-3.5 py-2 rounded-md border border-[#CBD5E1] bg-[#F5F7FA] text-xs font-semibold text-[#475569] hover:border-[#10243E] hover:text-[#10243E] hover:bg-white transition-colors"
              >
                Hasil IKM Publik
              </Link>
            ) : null}
            {showTrackLink ? (
              <Link
                href="/cek-status"
                className="inline-flex items-center justify-center min-h-[44px] px-3.5 py-2 rounded-md border border-[#CBD5E1] bg-[#F5F7FA] text-xs font-semibold text-[#475569] hover:border-[#10243E] hover:text-[#10243E] hover:bg-white transition-colors"
              >
                Cek Status Masukan
              </Link>
            ) : null}
            {showAdminLink ? (
              <Link
                href="/admin/masuk"
                className="inline-flex items-center justify-center min-h-[44px] px-3.5 py-2 rounded-md border border-[#CBD5E1] bg-[#F5F7FA] text-xs font-semibold text-[#475569] hover:border-[#10243E] hover:text-[#10243E] hover:bg-white transition-colors"
              >
                Masuk Petugas / Admin
              </Link>
            ) : null}
          </div>
        ) : null}
      </div>
    </footer>
  );
}
