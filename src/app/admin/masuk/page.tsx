import React from "react";
import { prisma } from "@/pustaka/prisma";
import { AdminLoginClient } from "@/komponen/FormLoginAdmin";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const [setting, activePeriod] = await Promise.all([
    prisma.satkerSetting.findUnique({ where: { id: "default" } }).catch(() => null),
    prisma.surveyPeriod
      .findFirst({
        where: { isActive: true },
        orderBy: { startDate: "desc" },
        select: { name: true },
      })
      .catch(() => null),
  ]);

  const satker = {
    namaSatker: setting?.namaSatker ?? "Polres [Nama Wilayah]",
    kopBaris1: setting?.kopBaris1 ?? "KEPOLISIAN NEGARA REPUBLIK INDONESIA",
    kopBaris2: setting?.kopBaris2 ?? "RESOR [NAMA WILAYAH]",
    logoPath: setting?.logoPath ?? null,
    alamat: setting?.alamat ?? "",
    telepon: setting?.telepon ?? "",
    email: setting?.email ?? "",
  };

  return (
    <AdminLoginClient
      satker={satker}
      activePeriodName={activePeriod?.name ?? null}
    />
  );
}
