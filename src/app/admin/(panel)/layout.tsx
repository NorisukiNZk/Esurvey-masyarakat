import React from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/pustaka/prisma";
import { getServerSession } from "@/pustaka/autentikasi/sesi";
import { AdminShell } from "@/komponen/KerangkaAdmin";

export const dynamic = "force-dynamic";

export default async function AdminPanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession();
  if (!session) {
    redirect("/admin/masuk");
  }

  const since14Days = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);

  const [setting, pendingFollowUps, activePeriod, resetLogs] = await Promise.all([
    prisma.satkerSetting.findUnique({
      where: { id: "default" },
    }),
    prisma.followUp.count({
      where: { status: "BARU" },
    }),
    prisma.surveyPeriod.findFirst({
      where: { isActive: true },
      orderBy: { startDate: "desc" },
      select: { endDate: true },
    }),
    session.role === "SUPER_ADMIN"
      ? prisma.auditLog.findMany({
          where: {
            action: { in: ["PASSWORD_RESET_REQUEST", "PASSWORD_RESET_COMPLETED"] },
            createdAt: { gte: since14Days },
          },
          orderBy: { createdAt: "desc" },
          take: 100,
          select: { action: true, entityId: true, userId: true, createdAt: true },
        })
      : Promise.resolve([]),
  ]);

  let pendingResetRequests = 0;
  if (resetLogs.length > 0) {
    const completedLatest = new Map<string, number>();
    const requestedLatest = new Map<string, number>();
    for (const log of resetLogs) {
      const uid = log.entityId ?? log.userId;
      if (!uid) continue;
      const ts = log.createdAt.getTime();
      if (log.action === "PASSWORD_RESET_COMPLETED") {
        if (!completedLatest.has(uid)) completedLatest.set(uid, ts);
      } else if (log.action === "PASSWORD_RESET_REQUEST") {
        if (!requestedLatest.has(uid)) requestedLatest.set(uid, ts);
      }
    }
    for (const [uid, reqTs] of requestedLatest.entries()) {
      if (reqTs > (completedLatest.get(uid) ?? 0)) {
        pendingResetRequests++;
      }
    }
  }

  const activePeriodExpired = Boolean(activePeriod && activePeriod.endDate < new Date());

  return (
    <AdminShell
      session={session}
      namaSatker={setting?.namaSatker ?? "Polres [Nama Wilayah]"}
      logoPath={setting?.logoPath}
      badges={{
        pendingFollowUps,
        pendingResetRequests,
        activePeriodExpired,
      }}
    >
      {children}
    </AdminShell>
  );
}
