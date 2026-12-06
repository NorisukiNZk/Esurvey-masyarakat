import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/pustaka/prisma";
import { requireApiAuth } from "@/pustaka/autentikasi/sesi";

export async function GET(request: NextRequest) {
  const { error } = await requireApiAuth(["SUPER_ADMIN", "PIMPINAN"]);
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const limit = Math.min(200, Math.max(20, Number(searchParams.get("limit") || "100")));

  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
    include: {
      user: { select: { name: true, username: true, role: true } },
    },
  });

  return NextResponse.json({ data: logs });
}
