import React, { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { ReportsCenterClient } from "@/components/ReportsCenterClient";
import { LoadingState } from "@/components/StateView";

export const dynamic = "force-dynamic";

export default async function AdminReportsPage() {
  const [surveys, periods, units, setting] = await Promise.all([
    prisma.survey.findMany({
      orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
      select: { id: true, code: true, title: true },
    }),
    prisma.surveyPeriod.findMany({
      orderBy: [{ year: "desc" }, { startDate: "desc" }],
      select: { id: true, name: true, isActive: true },
    }),
    prisma.serviceUnit.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      select: { id: true, code: true, name: true },
    }),
    prisma.satkerSetting.findUnique({ where: { id: "default" } }),
  ]);

  const satker = {
    namaSatker: setting?.namaSatker ?? "Polres [Nama Wilayah]",
    kopBaris1: setting?.kopBaris1 ?? "KEPOLISIAN NEGARA REPUBLIK INDONESIA",
    kopBaris2: setting?.kopBaris2 ?? "RESOR [NAMA WILAYAH]",
    alamat: setting?.alamat ?? "",
    telepon: setting?.telepon ?? "",
    email: setting?.email ?? "",
    logoPath: setting?.logoPath ?? null,
    namaPimpinan: setting?.namaPimpinan ?? "[NAMA KAPOLRES]",
    pangkatNrpPimpinan: setting?.pangkatNrpPimpinan ?? "",
    jabatanPimpinan: setting?.jabatanPimpinan ?? "",
  };

  return (
    <Suspense fallback={<LoadingState message="Memuat pusat laporan..." />}>
      <ReportsCenterClient options={{ surveys, periods, units, satker }} />
    </Suspense>
  );
}
