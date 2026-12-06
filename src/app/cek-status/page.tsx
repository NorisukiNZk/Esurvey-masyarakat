import React from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { TrackStatusClient } from "@/components/TrackStatusClient";

export const dynamic = "force-dynamic";

export default async function TrackStatusPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const sp = await searchParams;
  const setting = await prisma.satkerSetting
    .findUnique({ where: { id: "default" } })
    .catch(() => null);

  const namaSatker = setting?.namaSatker ?? "Polres [Nama Wilayah]";

  return (
    <div className="min-h-dvh flex flex-col bg-[#F5F7FA]">
      <PublicHeader
        namaSatker={namaSatker}
        kopBaris1={setting?.kopBaris1}
        logoPath={setting?.logoPath}
      />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-7 sm:py-9 space-y-5">
        <div>
          <Link
            href="/"
            className="inline-flex items-center min-h-[44px] px-3 -ml-3 rounded-md text-sm sm:text-base font-semibold text-[#10243E] hover:bg-white hover:text-[#9A4A06] transition-colors"
          >
            &larr; Kembali ke Beranda Survei
          </Link>
        </div>

        <TrackStatusClient initialCode={sp.code ?? ""} />
      </main>

      <PublicFooter
        namaSatker={namaSatker}
        alamat={setting?.alamat}
        telepon={setting?.telepon}
        showIkmLink
        showAdminLink
      />
    </div>
  );
}
