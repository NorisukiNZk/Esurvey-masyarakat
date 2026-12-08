import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/pustaka/prisma";
import { requireApiAuth } from "@/pustaka/autentikasi/sesi";

export async function GET(request: NextRequest) {
  const { error } = await requireApiAuth(["SUPER_ADMIN", "PIMPINAN"]);
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const limit = Math.min(200, Math.max(20, Number(searchParams.get("limit") || "100")));
  const action = searchParams.get("action")?.trim() || undefined;
  const userId = searchParams.get("userId")?.trim() || undefined;
  const search = searchParams.get("search")?.trim() || undefined;

  const where: Prisma.AuditLogWhereInput = {};
  if (action && action !== "ALL") where.action = action;
  if (userId && userId !== "ALL") where.userId = userId;
  if (search) {
    where.OR = [
      { summary: { contains: search } },
      { action: { contains: search } },
      { entityType: { contains: search } },
    ];
  }

  const [logs, distinctActions, users] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: limit,
      include: {
        user: { select: { name: true, username: true, role: true } },
      },
    }),
    prisma.auditLog.findMany({
      distinct: ["action"],
      select: { action: true },
      orderBy: { action: "asc" },
    }),
    prisma.user.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, username: true },
    }),
  ]);

  return NextResponse.json({
    data: logs,
    filters: {
      actions: distinctActions.map((a) => a.action),
      users,
    },
  });
}
