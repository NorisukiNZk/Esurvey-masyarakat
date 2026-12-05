import React from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { PublicHeader } from "@/components/PublicHeader";
import { IconLock, ServiceUnitIcon } from "@/components/Icons";

export const dynamic = "force-dynamic";

export default async function PublicHomePage() {
  const [setting, units, activePeriod] = await Promise.all([
    prisma.satkerSetting.findUnique({ where: { id: "default" } }),
    prisma.serviceUnit.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.surveyPeriod.findFirst({
      where: { isActive: true },
      orderBy: { startDate: "desc" },
    }),
  ]);

  const namaSatker = setting?.namaSatker ?? "Polres [Nama Wilayah]";

  return (
    <div className="min-h-dvh flex flex-col bg-[#F5F7FA]">
      <PublicHeader
        namaSatker={namaSatker}
        kopBaris1={setting?.kopBaris1}
        logoPath={setting?.logoPath}
      />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-7 sm:py-10 space-y-8">
        {/* Blok Sambutan yang Ramah, Jelas, dan Bebas Istilah Teknis */}
        <section className="bg-white border border-[#CBD5E1] rounded-lg p-6 sm:p-8 space-y-5">
          <div className="space-y-2.5">
            <h1 className="text-2xl sm:text-3xl font-bold text-[#10243E] leading-snug">
              Bagaimana pelayanan kami hari ini?
            </h1>
            <p className="text-base sm:text-lg text-[#475569] leading-relaxed">
              Bantu <strong className="text-[#111827]">{namaSatker}</strong> meningkatkan kualitas pelayanan dengan menjawab beberapa pertanyaan singkat. Tidak perlu menulis nama, cukup sekitar 2 menit.
            </p>
          </div>

          <div className="pt-4 border-t border-[#CBD5E1] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-sm text-[#475569]">
            <div className="flex items-center gap-2.5 text-[#111827] font-medium">
              <IconLock className="w-5 h-5 text-[#065F46] shrink-0" />
              <span>Identitas Anda aman dan tidak dipublikasikan.</span>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {activePeriod ? (
                <p className="text-sm font-semibold text-[#10243E]">
                  Periode: {activePeriod.name}
                </p>
              ) : null}
              <Link
                href="/hasil-ikm"
                className="inline-flex items-center min-h-[44px] px-3.5 py-2 rounded-md border border-[#10243E] text-sm font-semibold text-[#10243E] hover:bg-[#10243E] hover:text-white transition-colors"
              >
                Lihat Hasil IKM Terkini
              </Link>
            </div>
          </div>
        </section>

        {/* Langkah Utama: Pilih Layanan yang Baru Digunakan (1 Aksi Jelas per Kartu) */}
        <section aria-labelledby="pilih-layanan-heading" className="space-y-4">
          <div>
            <h2
              id="pilih-layanan-heading"
              className="text-xl sm:text-2xl font-bold text-[#10243E]"
            >
              Pilih layanan yang baru Anda urus:
            </h2>
            <p className="mt-1 text-base text-[#475569]">
              Ketuk salah satu kotak di bawah ini untuk mulai memberikan penilaian.
            </p>
          </div>

          {units.length === 0 ? (
            <div className="bg-white border border-[#CBD5E1] rounded-lg p-8 text-center">
              <p className="text-lg font-semibold text-[#111827]">
                Belum ada unit layanan yang dibuka saat ini
              </p>
              <p className="mt-1.5 text-base text-[#475569]">
                Petugas dapat mengaktifkan unit layanan melalui halaman pengelola.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {units.map((unit) => (
                <Link
                  key={unit.id}
                  href={`/s/${unit.slug}?channel=WEB`}
                  className="group bg-white border-2 border-[#CBD5E1] rounded-lg p-5 sm:p-6 flex flex-col justify-between gap-5 hover:border-[#10243E] hover:bg-[#FFFFFF] transition-colors"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-md bg-[#EEF2F6] text-[#10243E] group-hover:bg-[#10243E] group-hover:text-[#FBBF24] transition-colors flex items-center justify-center shrink-0">
                      <ServiceUnitIcon code={unit.code} className="w-6 h-6" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-lg sm:text-xl font-bold text-[#10243E] leading-snug">
                        {unit.name}
                      </h3>
                      {unit.description ? (
                        <p className="mt-1.5 text-sm sm:text-base text-[#475569] leading-relaxed">
                          {unit.description}
                        </p>
                      ) : null}
                      {unit.location ? (
                        <p className="mt-2 text-xs sm:text-sm font-medium text-[#475569]">
                          Lokasi: {unit.location}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#EEF2F6] flex items-center justify-between gap-3">
                    <span className="inline-flex items-center justify-center min-h-[44px] w-full px-4 py-2.5 rounded-md bg-[#10243E] group-hover:bg-[#9A4A06] text-white text-base font-semibold transition-colors">
                      Mulai Nilai Layanan Ini
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Cara Pengisian Singkat yang Sangat Mudah Dipahami Semua Usia */}
        <section className="bg-white border border-[#CBD5E1] rounded-lg p-6">
          <h2 className="text-base sm:text-lg font-bold text-[#10243E]">
            Alur Pengisian Singkat
          </h2>
          <ol className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm sm:text-base text-[#475569]">
            <li className="p-4 rounded-md bg-[#F5F7FA] border border-[#CBD5E1]">
              <p className="font-bold text-[#10243E]">1. Isi Data Singkat</p>
              <p className="mt-1">Pilih jenis kelamin, usia, pendidikan, dan pekerjaan tanpa menulis nama.</p>
            </li>
            <li className="p-4 rounded-md bg-[#F5F7FA] border border-[#CBD5E1]">
              <p className="font-bold text-[#10243E]">2. Jawab Satu per Satu</p>
              <p className="mt-1">Pilih jawaban yang sesuai dengan pengalaman pelayanan yang Anda terima.</p>
            </li>
            <li className="p-4 rounded-md bg-[#F5F7FA] border border-[#CBD5E1]">
              <p className="font-bold text-[#10243E]">3. Kirim Penilaian</p>
              <p className="mt-1">Tulis saran bila ada, lalu tekan tombol kirim untuk menyelesaikan survei.</p>
            </li>
          </ol>
        </section>
      </main>

      {/* Footer tenang: akses petugas ditempatkan rapi di bawah agar tidak membingungkan warga */}
      <footer className="bg-white border-t border-[#CBD5E1] mt-10 no-print">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-sm text-[#475569]">
          <div>
            <p className="font-semibold text-[#111827]">{namaSatker}</p>
            <p className="text-xs sm:text-sm">
              {setting?.alamat ?? "Alamat belum dikonfigurasi"} | Standar SKM PermenPANRB No. 14 Tahun 2017
            </p>
          </div>
          <Link
            href="/admin/login"
            className="inline-flex items-center min-h-[44px] px-3 py-2 rounded-md text-xs sm:text-sm font-semibold text-[#475569] hover:text-[#10243E] hover:bg-[#F5F7FA] transition-colors shrink-0"
          >
            Masuk Petugas / Admin
          </Link>
        </div>
      </footer>
    </div>
  );
}
