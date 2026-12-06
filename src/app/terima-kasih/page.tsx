import React from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { IconCheck } from "@/components/Icons";

export const dynamic = "force-dynamic";

export default async function ThankYouPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string; unit?: string; survey?: string; followUp?: string }>;
}) {
  const sp = await searchParams;
  const setting = await prisma.satkerSetting.findUnique({ where: { id: "default" } });

  return (
    <div className="min-h-dvh flex flex-col bg-[#F5F7FA]">
      <PublicHeader
        namaSatker={setting?.namaSatker ?? "Polres [Nama Wilayah]"}
        kopBaris1={setting?.kopBaris1}
        logoPath={setting?.logoPath}
      />

      <main className="flex-1 max-w-xl w-full mx-auto px-4 sm:px-6 py-10 flex items-center">
        <section className="w-full bg-white border-2 border-[#065F46] rounded-lg p-7 sm:p-9 text-center space-y-5">
          <div className="w-16 h-16 mx-auto rounded-full bg-[#ECFDF5] border-2 border-[#A7F3D0] text-[#065F46] flex items-center justify-center">
            <IconCheck className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-bold text-[#10243E]">
              Terima Kasih, Penilaian Anda Sudah Tersimpan
            </h1>
            <p className="text-base text-[#475569] leading-relaxed">
              Suara Anda sangat membantu{" "}
              <strong className="text-[#111827]">{setting?.namaSatker ?? "Satker Polri"}</strong>{" "}
              memberikan pelayanan yang lebih cepat, ramah, dan bersih.
            </p>
          </div>

          <dl className="bg-[#F5F7FA] border border-[#CBD5E1] rounded-md p-4 text-left space-y-2.5 text-sm sm:text-base">
            {sp.ref ? (
              <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                <dt className="text-[#475569]">Kode Bukti Survei</dt>
                <dd className="font-bold text-[#10243E] tabular-nums">{sp.ref}</dd>
              </div>
            ) : null}
            {sp.unit ? (
              <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                <dt className="text-[#475569]">Layanan yang Dinilai</dt>
                <dd className="font-semibold text-[#111827]">{sp.unit}</dd>
              </div>
            ) : null}
            {sp.survey ? (
              <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                <dt className="text-[#475569]">Jenis Penilaian</dt>
                <dd className="font-semibold text-[#111827]">{sp.survey}</dd>
              </div>
            ) : null}
          </dl>

          {sp.followUp === "1" ? (
            <div className="text-sm sm:text-base text-[#065F46] bg-[#ECFDF5] border border-[#A7F3D0] rounded-md p-4 space-y-2">
              <p className="font-medium">
                Saran atau keluhan yang Anda tulis telah langsung diteruskan ke petugas untuk ditindaklanjuti.
              </p>
              {sp.ref ? (
                <p className="text-xs sm:text-sm">
                  Simpan kode bukti <strong className="tabular-nums">{sp.ref}</strong> untuk memantau status penanganannya.
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="pt-2 flex flex-col sm:flex-row flex-wrap items-center justify-center gap-3">
            <Link
              href="/"
              className="w-full sm:w-auto inline-flex items-center justify-center min-h-[52px] px-6 py-3 rounded-md bg-[#10243E] text-white text-base font-semibold hover:bg-[#1A365D] transition-colors"
            >
              Selesai &amp; Kembali ke Beranda
            </Link>
            {sp.ref ? (
              <Link
                href={`/cek-status?code=${encodeURIComponent(sp.ref)}`}
                className="w-full sm:w-auto inline-flex items-center justify-center min-h-[52px] px-5 py-3 rounded-md bg-[#9A4A06] text-white text-base font-semibold hover:bg-[#7C3A04] transition-colors"
              >
                Cek Status Tindak Lanjut
              </Link>
            ) : null}
            <Link
              href="/hasil-ikm"
              className="w-full sm:w-auto inline-flex items-center justify-center min-h-[52px] px-5 py-3 rounded-md border border-[#10243E] bg-white text-[#10243E] text-base font-semibold hover:bg-[#F5F7FA] transition-colors"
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
        showAdminLink={false}
      />
    </div>
  );
}
