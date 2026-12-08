import { NextResponse } from "next/server";
import { prisma } from "@/pustaka/prisma";
import { requireApiAuth } from "@/pustaka/autentikasi/sesi";
import { recordAuditLog } from "@/pustaka/log-audit";

export async function GET() {
  const { session, error } = await requireApiAuth(["SUPER_ADMIN"]);
  if (error) return error;

  try {
    const [satkerSetting, serviceUnits, surveyPeriods, surveys, surveyResponses, users, auditLogCount] =
      await Promise.all([
        prisma.satkerSetting.findUnique({ where: { id: "default" } }),
        prisma.serviceUnit.findMany({ orderBy: { sortOrder: "asc" } }),
        prisma.surveyPeriod.findMany({ orderBy: [{ year: "desc" }, { startDate: "desc" }] }),
        prisma.survey.findMany({
          orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
          include: { questions: { orderBy: { sortOrder: "asc" } } },
        }),
        prisma.surveyResponse.findMany({
          orderBy: { submittedAt: "desc" },
          select: {
            id: true,
            referenceCode: true,
            surveyId: true,
            serviceUnitId: true,
            periodId: true,
            channel: true,
            gender: true,
            ageGroup: true,
            education: true,
            occupation: true,
            queueNumber: true,
            feedbackText: true,
            validationStatus: true,
            isDemo: true,
            submittedAt: true,
            answers: {
              orderBy: { elementCodeSnapshot: "asc" },
              select: {
                questionId: true,
                score: true,
                elementCodeSnapshot: true,
                elementNameSnapshot: true,
                questionTextSnapshot: true,
              },
            },
            followUp: {
              select: {
                category: true,
                status: true,
                actionNotes: true,
                handledById: true,
                createdAt: true,
                updatedAt: true,
              },
            },
          },
        }),
        prisma.user.findMany({
          orderBy: { createdAt: "asc" },
          select: {
            id: true,
            name: true,
            username: true,
            role: true,
            isActive: true,
            createdAt: true,
          },
        }),
        prisma.auditLog.count(),
      ]);

    const payload = {
      meta: {
        appName: "E-Survey Polri",
        schemaVersion: "1.0",
        exportedAt: new Date().toISOString(),
        exportedBy: {
          username: session.username,
          name: session.name,
        },
        counts: {
          serviceUnits: serviceUnits.length,
          surveyPeriods: surveyPeriods.length,
          surveys: surveys.length,
          surveyResponses: surveyResponses.length,
          users: users.length,
          auditLogs: auditLogCount,
        },
      },
      data: {
        satkerSetting,
        serviceUnits,
        surveyPeriods,
        surveys,
        surveyResponses,
        users,
      },
    };

    await recordAuditLog({
      userId: session.userId,
      action: "EXPORT_BACKUP",
      entityType: "System",
      summary: `Mengunduh arsip cadangan data sistem JSON (${surveyResponses.length} respon, ${surveys.length} survei, ${serviceUnits.length} unit).`,
    });

    const dateStamp = new Date().toISOString().slice(0, 10);
    return new NextResponse(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="esurvey-polri-backup-${dateStamp}.json"`,
      },
    });
  } catch (err) {
    console.error("Error GET /api/admin/backup:", err);
    return NextResponse.json(
      { error: "Gagal membuat arsip cadangan data sistem." },
      { status: 500 }
    );
  }
}
