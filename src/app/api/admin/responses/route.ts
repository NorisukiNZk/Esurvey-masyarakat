import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/pustaka/prisma";
import { requireApiAuth } from "@/pustaka/autentikasi/sesi";
import type { Prisma } from "@prisma/client";

export async function GET(request: NextRequest) {
  const { error } = await requireApiAuth();
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, Number(searchParams.get("page") || "1"));
  const pageSize = Math.min(50, Math.max(10, Number(searchParams.get("pageSize") || "20")));
  const surveyId = searchParams.get("surveyId") || undefined;
  const serviceUnitId = searchParams.get("serviceUnitId") || undefined;
  const periodId = searchParams.get("periodId") || undefined;
  const status = searchParams.get("status") || undefined;
  const search = searchParams.get("search")?.trim() || undefined;
  const dateFrom = searchParams.get("dateFrom") || undefined;
  const dateTo = searchParams.get("dateTo") || undefined;

  const where: Prisma.SurveyResponseWhereInput = {};
  if (surveyId && surveyId !== "ALL") where.surveyId = surveyId;
  if (serviceUnitId && serviceUnitId !== "ALL") where.serviceUnitId = serviceUnitId;
  if (periodId && periodId !== "ALL") where.periodId = periodId;
  if (status && status !== "ALL") where.validationStatus = status;
  if (dateFrom || dateTo) {
    where.submittedAt = {};
    if (dateFrom) where.submittedAt.gte = new Date(`${dateFrom}T00:00:00.000Z`);
    if (dateTo) where.submittedAt.lte = new Date(`${dateTo}T23:59:59.999Z`);
  }
  if (search) {
    where.OR = [
      { referenceCode: { contains: search } },
      { feedbackText: { contains: search } },
      { queueNumber: { contains: search } },
    ];
  }

  const [total, items] = await Promise.all([
    prisma.surveyResponse.count({ where }),
    prisma.surveyResponse.findMany({
      where,
      orderBy: { submittedAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        survey: { select: { code: true, title: true } },
        serviceUnit: { select: { code: true, name: true } },
        period: { select: { name: true } },
        answers: {
          orderBy: { elementCodeSnapshot: "asc" },
          select: {
            elementCodeSnapshot: true,
            elementNameSnapshot: true,
            score: true,
          },
        },
      },
    }),
  ]);

  return NextResponse.json({
    data: items,
    meta: {
      page,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize),
    },
  });
}
