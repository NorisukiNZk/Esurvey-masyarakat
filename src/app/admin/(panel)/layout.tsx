import React from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth/session";
import { AdminShell } from "@/components/AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminPanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession();
  if (!session) {
    redirect("/admin/login");
  }

  const setting = await prisma.satkerSetting.findUnique({
    where: { id: "default" },
  });

  return (
    <AdminShell
      session={session}
      namaSatker={setting?.namaSatker ?? "Polres [Nama Wilayah]"}
      logoPath={setting?.logoPath}
    >
      {children}
    </AdminShell>
  );
}
