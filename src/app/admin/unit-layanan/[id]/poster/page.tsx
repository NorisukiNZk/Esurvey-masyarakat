import React from "react";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import QRCode from "qrcode";
import { prisma } from "@/pustaka/prisma";
import { getServerSession } from "@/pustaka/autentikasi/sesi";
import { resolveAppBaseUrl } from "@/pustaka/url";
import { BrandMark } from "@/komponen/LogoSatker";
import { PrintPosterControls } from "@/komponen/TombolCetakPoster";

export const dynamic = "force-dynamic";

export default async function UnitPosterPrintPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ mode?: string }>;
}) {
  const session = await getServerSession();
  if (!session) {
    redirect("/admin/masuk");
  }

  const { id } = await params;
  const sp = await searchParams;
  const mode = sp.mode === "kiosk" ? "kiosk" : "qr";

  const [unit, setting] = await Promise.all([
    prisma.serviceUnit.findUnique({ where: { id } }),
    prisma.satkerSetting.findUnique({ where: { id: "default" } }),
  ]);

  if (!unit) {
    notFound();
  }

  const requestHeaders = await headers();
  const baseUrl = resolveAppBaseUrl(requestHeaders);
  const routeSegment = mode === "kiosk" ? "kiosk" : "s";
  const targetUrl = `${baseUrl}/${routeSegment}/${unit.slug}`;

  const qrDataUrl = await QRCode.toDataURL(targetUrl, {
    width: 720,
    margin: 2,
    color: { dark: "#10243E", light: "#FFFFFF" },
  });

  const namaSatker = setting?.namaSatker ?? "Polres [Nama Wilayah]";

  return (
    <div className="min-h-dvh bg-[#F5F7FA] print:bg-white">
      <PrintPosterControls unitId={unit.id} mode={mode} />

      <main className="max-w-2xl mx-auto p-4 sm:p-8 print:p-0 print:max-w-none">
        <article className="bg-white border-4 border-[#10243E] rounded-lg print:rounded-none overflow-hidden">
          {/* Kop Resmi Poster */}
          <header className="bg-[#10243E] text-white border-b-4 border-[#FBBF24] px-6 py-5 flex items-center gap-4">
            <BrandMark logoPath={setting?.logoPath} namaSatker={namaSatker} size="md" />
            <div>
              <p className="text-xs font-semibold text-[#E2E8F0]">
                {setting?.kopBaris1 ?? "KEPOLISIAN NEGARA REPUBLIK INDONESIA"}
              </p>
              <p className="text-sm sm:text-base font-bold text-white">
                {setting?.kopBaris2 ?? namaSatker}
              </p>
            </div>
          </header>

          {/* Isi Utama Poster */}
          <div className="p-7 sm:p-10 text-center space-y-6">
            <div className="space-y-2">
              <p className="text-sm font-bold text-[#9A4A06]">
                SURVEI PENILAIAN PELAYANAN MASYARAKAT
              </p>
              <h1 className="text-3xl sm:text-4xl font-bold text-[#10243E] leading-tight">
                {unit.name}
              </h1>
              {unit.location ? (
                <p className="text-sm text-[#475569]">{unit.location}</p>
              ) : null}
            </div>

            <div className="inline-block p-4 bg-white border-2 border-[#10243E] rounded-lg">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrDataUrl}
                alt={`QR Code Survei ${unit.name}`}
                className="w-64 h-64 sm:w-72 sm:h-72 mx-auto"
              />
            </div>

            <div className="space-y-2">
              <p className="text-xl font-bold text-[#10243E]">
                Pindai QR Code Ini dengan Kamera HP Anda
              </p>
              <p className="text-base text-[#475569] max-w-md mx-auto">
                Sampaikan penilaian Anda dalam 2 menit. Identitas bersifat anonim (tanpa nama) dan langsung menjadi bahan perbaikan layanan kami.
              </p>
            </div>

            <ol className="grid grid-cols-3 gap-3 text-left text-xs sm:text-sm pt-2">
              <li className="p-3 rounded-md bg-[#F5F7FA] border border-[#CBD5E1]">
                <p className="font-bold text-[#10243E]">1. Buka Kamera</p>
                <p className="mt-0.5 text-[#475569]">Arahkan kamera ponsel ke QR Code di atas.</p>
              </li>
              <li className="p-3 rounded-md bg-[#F5F7FA] border border-[#CBD5E1]">
                <p className="font-bold text-[#10243E]">2. Pilih Jawaban</p>
                <p className="mt-0.5 text-[#475569]">Jawab pertanyaan singkat satu per satu.</p>
              </li>
              <li className="p-3 rounded-md bg-[#F5F7FA] border border-[#CBD5E1]">
                <p className="font-bold text-[#10243E]">3. Tekan Kirim</p>
                <p className="mt-0.5 text-[#475569]">Tulis saran bila ada, lalu kirim penilaian.</p>
              </li>
            </ol>

            <div className="pt-4 border-t border-[#CBD5E1] text-xs text-[#475569] space-y-1">
              <p className="font-semibold text-[#10243E] break-all">{targetUrl}</p>
              <p>
                {namaSatker} | {setting?.alamat ?? ""} | Standar PermenPANRB No. 14 Tahun 2017
              </p>
            </div>
          </div>
        </article>
      </main>
    </div>
  );
}
