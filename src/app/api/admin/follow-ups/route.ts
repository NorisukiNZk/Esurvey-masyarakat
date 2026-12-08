import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/pustaka/prisma";
import { requireApiAuth } from "@/pustaka/autentikasi/sesi";
import type { Prisma } from "@prisma/client";

export async function GET(request: NextRequest) {
  const { error } = await requireApiAuth();
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status") || undefined;
  const serviceUnitId = searchParams.get("serviceUnitId") || undefined;
  const category = searchParams.get("category") || undefined;
  const search = searchParams.get("search")?.trim() || undefined;

  const where: Prisma.FollowUpWhereInput = {
    response: { validationStatus: "VALID" },
  };
  if (status && status !== "ALL") where.status = status;
  if (serviceUnitId && serviceUnitId !== "ALL") where.serviceUnitId = serviceUnitId;
  if (category && category !== "ALL") where.category = category;
  if (search) {
    where.OR = [
      { actionNotes: { contains: search } },
      { response: { referenceCode: { contains: search } } },
      { response: { feedbackText: { contains: search } } },
    ];
  }

  const items = await prisma.followUp.findMany({
    where,
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    include: {
      serviceUnit: { select: { id: true, code: true, name: true } },
      handledBy: { select: { id: true, name: true } },
      response: {
        select: {
          referenceCode: true,
          feedbackText: true,
          submittedAt: true,
          isDemo: true,
          survey: { select: { title: true } },
        },
      },
    },
  });

  return NextResponse.json({ data: items });
}
