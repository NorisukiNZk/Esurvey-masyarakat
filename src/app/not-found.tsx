import React from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { IconAlert } from "@/components/Icons";

export default async function NotFoundPage() {
  const setting = await prisma.satkerSetting
    .findUnique({ where: { id: "default" } })
    .catch(() => null);

  return (
    <div className="min-h-dvh flex flex-col bg-[#F5F7FA]">
      <PublicHeader
        namaSatker={setting?.namaSatker ?? "Polres [Nama Wilayah]"}
        kopBaris1={setting?.kopBaris1}
        logoPath={setting?.logoPath}
      />

      <main className="flex-1 max-w-xl w-full mx-auto px-4 sm:px-6 py-10 flex items-center">
        <section className="w-full bg-white border border-[#CBD5E1] rounded-lg p-7 sm:p-9 text-center space-y-5">
          <div className="w-14 h-14 mx-auto rounded-full bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] flex items-center justify-center">
            <IconAlert className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <p className="text-xs font-bold text-[#9A4A06]">HALAMAN TIDAK DITEMUKAN (404)</p>
            <h1 className="text-2xl font-bold text-[#10243E]">
              Tautan Survei Tidak Tersedia
            </h1>
            <p className="text-base text-[#475569] leading-relaxed">
              Halaman yang Anda buka mungkin salah alamat atau unit layanan pada QR Code tersebut sedang tidak aktif. Silakan pilih unit layanan yang aktif dari halaman utama.
            </p>
          </div>
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/"
              className="w-full sm:w-auto inline-flex items-center justify-center min-h-[50px] px-6 py-3 rounded-md bg-[#10243E] text-white text-base font-semibold hover:bg-[#1A365D] transition-colors"
            >
              Ke Halaman Utama Survei
            </Link>
            <Link
              href="/hasil-ikm"
              className="w-full sm:w-auto inline-flex items-center justify-center min-h-[50px] px-5 py-3 rounded-md border border-[#10243E] bg-white text-[#10243E] text-base font-semibold hover:bg-[#F5F7FA] transition-colors"
            >
              Lihat Hasil IKM Terkini
            </Link>
          </div>
        </section>
      </main>

      <PublicFooter
        namaSatker={setting?.namaSatker ?? "Polres [Nama Wilayah]"}
        alamat={setting?.alamat}
        telepon={setting?.telepon}
        showAdminLink
        showIkmLink
        showTrackLink
      />
    </div>
  );
}
