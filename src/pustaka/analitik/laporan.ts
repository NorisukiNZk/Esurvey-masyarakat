import { prisma } from "@/pustaka/prisma";
import {
  AGE_GROUP_OPTIONS,
  CHANNEL_LABELS,
  EDUCATION_OPTIONS,
  FOLLOWUP_CATEGORY_LABELS,
  FOLLOWUP_STATUS_LABELS,
  GENDER_OPTIONS,
  OCCUPATION_OPTIONS,
  labelFromOptions,
} from "@/pustaka/konstanta";
import {
  ElementStat,
  MutuClassification,
  RawAnswerRow,
  SurveyIndexResult,
  computeElementStatsAndIndex,
  roundTo,
} from "@/pustaka/analitik/ikm";
import type { Prisma } from "@prisma/client";

export interface ReportFilter {
  surveyId?: string;
  periodId?: string;
  serviceUnitId?: string;
  dateFrom?: string;
  dateTo?: string;
  groupBy?: "month" | "quarter" | "semester";
}

export interface ReportMeta {
  survey: {
    id: string;
    code: string;
    title: string;
    category: string;
    scaleMax: number;
  };
  period: {
    id: string;
    name: string;
    targetRespondents: number;
  } | null;
  serviceUnit: {
    id: string;
    code: string;
    name: string;
  } | null;
  dateFrom: string | null;
  dateTo: string | null;
  totalRespondents: number;
  demoRespondents: number;
  generatedAt: string;
}

async function resolveContext(filter: ReportFilter) {
  let survey = filter.surveyId
    ? await prisma.survey.findUnique({ where: { id: filter.surveyId } })
    : null;

  if (!survey) {
    survey =
      (await prisma.survey.findFirst({ where: { isDefault: true, isActive: true } })) ??
      (await prisma.survey.findFirst({ where: { isActive: true }, orderBy: { createdAt: "asc" } })) ??
      (await prisma.survey.findFirst({ orderBy: { createdAt: "asc" } }));
  }

  if (!survey) {
    throw new Error("Belum ada template survei yang terdaftar di database.");
  }

  const period =
    filter.periodId && filter.periodId !== "ALL"
      ? await prisma.surveyPeriod.findUnique({ where: { id: filter.periodId } })
      : null;

  const serviceUnit =
    filter.serviceUnitId && filter.serviceUnitId !== "ALL"
      ? await prisma.serviceUnit.findUnique({ where: { id: filter.serviceUnitId } })
      : null;

  const where: Prisma.SurveyResponseWhereInput = {
    surveyId: survey.id,
    validationStatus: "VALID",
  };

  if (period) {
    where.periodId = period.id;
  }

  if (serviceUnit) {
    where.serviceUnitId = serviceUnit.id;
  }

  if (filter.dateFrom || filter.dateTo) {
    where.submittedAt = {};
    if (filter.dateFrom) {
      where.submittedAt.gte = new Date(`${filter.dateFrom}T00:00:00.000Z`);
    }
    if (filter.dateTo) {
      where.submittedAt.lte = new Date(`${filter.dateTo}T23:59:59.999Z`);
    }
  }

  return { survey, period, serviceUnit, where };
}

function mapAnswers(
  responses: {
    answers: {
      questionId: string;
      score: number;
      elementCodeSnapshot: string;
      elementNameSnapshot: string;
      questionTextSnapshot: string;
      question: { weight: number | null; sortOrder: number } | null;
    }[];
  }[]
): RawAnswerRow[] {
  const rows: RawAnswerRow[] = [];
  for (const res of responses) {
    for (const ans of res.answers) {
      rows.push({
        questionId: ans.questionId,
        elementCode: ans.elementCodeSnapshot,
        elementName: ans.elementNameSnapshot,
        questionText: ans.questionTextSnapshot,
        score: ans.score,
        weight: ans.question?.weight ?? null,
        sortOrder: ans.question?.sortOrder ?? 999,
      });
    }
  }
  return rows;
}

function buildMeta(
  ctx: Awaited<ReturnType<typeof resolveContext>>,
  filter: ReportFilter,
  totalRespondents: number,
  demoRespondents: number
): ReportMeta {
  return {
    survey: {
      id: ctx.survey.id,
      code: ctx.survey.code,
      title: ctx.survey.title,
      category: ctx.survey.category,
      scaleMax: ctx.survey.scaleMax,
    },
    period: ctx.period
      ? {
          id: ctx.period.id,
          name: ctx.period.name,
          targetRespondents: ctx.period.targetRespondents,
        }
      : null,
    serviceUnit: ctx.serviceUnit
      ? {
          id: ctx.serviceUnit.id,
          code: ctx.serviceUnit.code,
          name: ctx.serviceUnit.name,
        }
      : null,
    dateFrom: filter.dateFrom ?? null,
    dateTo: filter.dateTo ?? null,
    totalRespondents,
    demoRespondents,
    generatedAt: new Date().toISOString(),
  };
}

// ============================================================
// REPORT 1: Rekapitulasi IKM & Nilai Mutu (PermenPANRB 14/2017)
// ============================================================
export interface Report1Data {
  meta: ReportMeta;
  summary: SurveyIndexResult;
  elements: ElementStat[];
  strongestElement: ElementStat | null;
  weakestElement: ElementStat | null;
}

export async function getReport1IkmSummary(filter: ReportFilter): Promise<Report1Data> {
  const ctx = await resolveContext(filter);
  const responses = await prisma.surveyResponse.findMany({
    where: ctx.where,
    select: {
      id: true,
      isDemo: true,
      answers: {
        select: {
          questionId: true,
          score: true,
          elementCodeSnapshot: true,
          elementNameSnapshot: true,
          questionTextSnapshot: true,
          question: { select: { weight: true, sortOrder: true } },
        },
      },
    },
  });

  const demoCount = responses.filter((r) => r.isDemo).length;
  const { elements, index } = computeElementStatsAndIndex(
    mapAnswers(responses),
    ctx.survey.scaleMax
  );

  const sortedByScore = [...elements].sort((a, b) => b.convertedScore - a.convertedScore);

  return {
    meta: buildMeta(ctx, filter, responses.length, demoCount),
    summary: index,
    elements,
    strongestElement: sortedByScore[0] ?? null,
    weakestElement: sortedByScore[sortedByScore.length - 1] ?? null,
  };
}

// ============================================================
// REPORT 2: Analisis per Unsur Pelayanan (U1 - U9 / Dinamis)
// ============================================================
export interface Report2Data {
  meta: ReportMeta;
  summary: SurveyIndexResult;
  elements: ElementStat[];
  rankedElements: (ElementStat & { rank: number })[];
  priorityImprovements: ElementStat[];
}

export async function getReport2ElementAnalysis(filter: ReportFilter): Promise<Report2Data> {
  const r1 = await getReport1IkmSummary(filter);
  const ranked = [...r1.elements]
    .sort((a, b) => b.convertedScore - a.convertedScore)
    .map((el, idx) => ({ ...el, rank: idx + 1 }));

  const priorityImprovements = [...r1.elements]
    .sort((a, b) => a.convertedScore - b.convertedScore)
    .slice(0, 3);

  return {
    meta: r1.meta,
    summary: r1.summary,
    elements: r1.elements,
    rankedElements: ranked,
    priorityImprovements,
  };
}

// ============================================================
// REPORT 3: Perbandingan & Peringkat Antar Unit Layanan
// ============================================================
export interface UnitComparisonRow {
  rank: number;
  unitId: string;
  unitCode: string;
  unitName: string;
  location: string;
  respondentCount: number;
  nrrAverage: number;
  nrrWeightedTotal: number;
  ikmScore: number;
  mutu: MutuClassification | null;
  gapFromSatkerAvg: number | null;
  weakestElementCode: string | null;
  weakestElementName: string | null;
  weakestElementScore: number | null;
}

export interface Report3Data {
  meta: ReportMeta;
  satkerIkmAverage: number;
  units: UnitComparisonRow[];
}

export async function getReport3UnitComparison(filter: ReportFilter): Promise<Report3Data> {
  // Pada laporan komparasi unit, kita bandingkan semua unit aktif pada survei & periode terpilih
  const ctx = await resolveContext({ ...filter, serviceUnitId: undefined });
  const [allUnits, responses] = await Promise.all([
    prisma.serviceUnit.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
    prisma.surveyResponse.findMany({
      where: ctx.where,
      select: {
        id: true,
        serviceUnitId: true,
        isDemo: true,
        answers: {
          select: {
            questionId: true,
            score: true,
            elementCodeSnapshot: true,
            elementNameSnapshot: true,
            questionTextSnapshot: true,
            question: { select: { weight: true, sortOrder: true } },
          },
        },
      },
    }),
  ]);

  const demoCount = responses.filter((r) => r.isDemo).length;
  const overall = computeElementStatsAndIndex(mapAnswers(responses), ctx.survey.scaleMax);
  const satkerAvg = overall.index.ikmScore;

  const groupedByUnit = new Map<string, typeof responses>();
  for (const res of responses) {
    const list = groupedByUnit.get(res.serviceUnitId) ?? [];
    list.push(res);
    groupedByUnit.set(res.serviceUnitId, list);
  }

  const rows: Omit<UnitComparisonRow, "rank">[] = allUnits.map((unit) => {
    const unitResponses = groupedByUnit.get(unit.id) ?? [];
    const { elements, index } = computeElementStatsAndIndex(
      mapAnswers(unitResponses),
      ctx.survey.scaleMax
    );
    const weakest = [...elements].sort((a, b) => a.convertedScore - b.convertedScore)[0] ?? null;

    return {
      unitId: unit.id,
      unitCode: unit.code,
      unitName: unit.name,
      location: unit.location,
      respondentCount: unitResponses.length,
      nrrAverage: index.nrrAverage,
      nrrWeightedTotal: index.nrrWeightedTotal,
      ikmScore: index.ikmScore,
      mutu: index.mutu,
      gapFromSatkerAvg:
        unitResponses.length > 0 && responses.length > 0
          ? roundTo(index.ikmScore - satkerAvg, 2)
          : null,
      weakestElementCode: weakest?.elementCode ?? null,
      weakestElementName: weakest?.elementName ?? null,
      weakestElementScore: weakest?.convertedScore ?? null,
    };
  });

  rows.sort((a, b) => {
    if (a.respondentCount === 0 && b.respondentCount === 0) return a.unitName.localeCompare(b.unitName);
    if (a.respondentCount === 0) return 1;
    if (b.respondentCount === 0) return -1;
    return b.ikmScore - a.ikmScore;
  });

  const rankedRows: UnitComparisonRow[] = rows.map((row, idx) => ({
    ...row,
    rank: idx + 1,
  }));

  return {
    meta: buildMeta(ctx, { ...filter, serviceUnitId: undefined }, responses.length, demoCount),
    satkerIkmAverage: satkerAvg,
    units: rankedRows,
  };
}

// ============================================================
// REPORT 4: Tren Kinerja Periodik (Bulanan / Triwulan / Semester)
// ============================================================
export interface TrendBucketRow {
  bucketKey: string;
  label: string;
  respondentCount: number;
  nrrAverage: number;
  ikmScore: number;
  mutu: MutuClassification | null;
  deltaFromPrevious: number | null;
}

export interface Report4Data {
  meta: ReportMeta;
  groupBy: "month" | "quarter" | "semester";
  series: TrendBucketRow[];
}

const MONTH_SHORT_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

function getBucketInfo(date: Date, groupBy: "month" | "quarter" | "semester") {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth(); // 0..11
  if (groupBy === "quarter") {
    const q = Math.floor(month / 3) + 1;
    const roman = ["I", "II", "III", "IV"][q - 1];
    return { key: `${year}-Q${q}`, label: `TW ${roman} ${year}` };
  }
  if (groupBy === "semester") {
    const s = month < 6 ? 1 : 2;
    return { key: `${year}-S${s}`, label: `Semester ${s === 1 ? "I" : "II"} ${year}` };
  }
  return {
    key: `${year}-${String(month + 1).padStart(2, "0")}`,
    label: `${MONTH_SHORT_ID[month]} ${year}`,
  };
}

export async function getReport4PeriodicTrend(filter: ReportFilter): Promise<Report4Data> {
  const groupBy = filter.groupBy ?? "quarter";
  // Untuk laporan tren, jika user tidak memilih filter tanggal spesifik dan groupBy != month, kita tetap hormati periodId bila dipilih
  const ctx = await resolveContext(filter);
  const responses = await prisma.surveyResponse.findMany({
    where: ctx.where,
    orderBy: { submittedAt: "asc" },
    select: {
      id: true,
      submittedAt: true,
      isDemo: true,
      answers: {
        select: {
          questionId: true,
          score: true,
          elementCodeSnapshot: true,
          elementNameSnapshot: true,
          questionTextSnapshot: true,
          question: { select: { weight: true, sortOrder: true } },
        },
      },
    },
  });

  const demoCount = responses.filter((r) => r.isDemo).length;
  const buckets = new Map<string, { label: string; list: typeof responses }>();

  for (const res of responses) {
    const info = getBucketInfo(res.submittedAt, groupBy);
    const existing = buckets.get(info.key);
    if (existing) {
      existing.list.push(res);
    } else {
      buckets.set(info.key, { label: info.label, list: [res] });
    }
  }

  const keys = Array.from(buckets.keys()).sort();
  const series: TrendBucketRow[] = [];

  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    const bucket = buckets.get(key)!;
    const { index } = computeElementStatsAndIndex(mapAnswers(bucket.list), ctx.survey.scaleMax);
    const prev = i > 0 ? series[i - 1] : null;
    series.push({
      bucketKey: key,
      label: bucket.label,
      respondentCount: bucket.list.length,
      nrrAverage: index.nrrAverage,
      ikmScore: index.ikmScore,
      mutu: index.mutu,
      deltaFromPrevious: prev ? roundTo(index.ikmScore - prev.ikmScore, 2) : null,
    });
  }

  return {
    meta: buildMeta(ctx, filter, responses.length, demoCount),
    groupBy,
    series,
  };
}

// ============================================================
// REPORT 5: Demografi & Sebaran Responden
// ============================================================
export interface DemographicItem {
  key: string;
  label: string;
  count: number;
  percentage: number;
}

export interface Report5Data {
  meta: ReportMeta;
  targetProgress: {
    target: number;
    actual: number;
    percentage: number;
  };
  byGender: DemographicItem[];
  byAgeGroup: DemographicItem[];
  byEducation: DemographicItem[];
  byOccupation: DemographicItem[];
  byChannel: DemographicItem[];
  byServiceUnit: DemographicItem[];
}

function countDistribution(
  values: string[],
  orderedKeys: { value: string; label: string }[]
): DemographicItem[] {
  const total = values.length;
  const counts = new Map<string, number>();
  for (const v of values) {
    counts.set(v, (counts.get(v) ?? 0) + 1);
  }

  return orderedKeys.map((opt) => {
    const count = counts.get(opt.value) ?? 0;
    return {
      key: opt.value,
      label: opt.label,
      count,
      percentage: total > 0 ? roundTo((count / total) * 100, 1) : 0,
    };
  });
}

export async function getReport5Demographics(filter: ReportFilter): Promise<Report5Data> {
  const ctx = await resolveContext(filter);
  const [responses, units, allPeriods] = await Promise.all([
    prisma.surveyResponse.findMany({
      where: ctx.where,
      select: {
        gender: true,
        ageGroup: true,
        education: true,
        occupation: true,
        channel: true,
        serviceUnitId: true,
        isDemo: true,
      },
    }),
    prisma.serviceUnit.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
    ctx.period ? Promise.resolve([]) : prisma.surveyPeriod.findMany({ select: { targetRespondents: true } }),
  ]);

  const demoCount = responses.filter((r) => r.isDemo).length;
  const target = ctx.period
    ? ctx.period.targetRespondents
    : allPeriods.reduce((sum, p) => sum + p.targetRespondents, 0) || 150;

  const channelOpts = Object.entries(CHANNEL_LABELS).map(([value, label]) => ({ value, label }));
  const unitOpts = units.map((u) => ({ value: u.id, label: u.name }));

  return {
    meta: buildMeta(ctx, filter, responses.length, demoCount),
    targetProgress: {
      target,
      actual: responses.length,
      percentage: target > 0 ? roundTo((responses.length / target) * 100, 1) : 0,
    },
    byGender: countDistribution(
      responses.map((r) => r.gender),
      [...GENDER_OPTIONS]
    ),
    byAgeGroup: countDistribution(
      responses.map((r) => r.ageGroup),
      [...AGE_GROUP_OPTIONS]
    ),
    byEducation: countDistribution(
      responses.map((r) => r.education),
      [...EDUCATION_OPTIONS]
    ),
    byOccupation: countDistribution(
      responses.map((r) => r.occupation),
      [...OCCUPATION_OPTIONS]
    ),
    byChannel: countDistribution(
      responses.map((r) => r.channel),
      channelOpts
    ),
    byServiceUnit: countDistribution(
      responses.map((r) => r.serviceUnitId),
      unitOpts
    ),
  };
}

// ============================================================
// REPORT 6: Kritik, Saran, Pengaduan & Tindak Lanjut
// ============================================================
export interface FeedbackFollowUpItem {
  id: string;
  responseId: string;
  referenceCode: string;
  submittedAt: string;
  serviceUnitCode: string;
  serviceUnitName: string;
  category: string;
  categoryLabel: string;
  status: string;
  statusLabel: string;
  feedbackText: string;
  actionNotes: string | null;
  handledByName: string | null;
  updatedAt: string;
}

export interface Report6Data {
  meta: ReportMeta;
  counts: {
    total: number;
    baru: number;
    diproses: number;
    selesai: number;
    completionRate: number;
  };
  byCategory: { category: string; label: string; count: number }[];
  items: FeedbackFollowUpItem[];
}

export async function getReport6FeedbackFollowUp(filter: ReportFilter): Promise<Report6Data> {
  const ctx = await resolveContext(filter);
  const [totalResp, demoResp, followUps] = await Promise.all([
    prisma.surveyResponse.count({ where: ctx.where }),
    prisma.surveyResponse.count({ where: { ...ctx.where, isDemo: true } }),
    prisma.followUp.findMany({
      where: {
        response: ctx.where,
      },
      orderBy: { createdAt: "desc" },
      include: {
        serviceUnit: { select: { code: true, name: true } },
        handledBy: { select: { name: true } },
        response: {
          select: {
            referenceCode: true,
            submittedAt: true,
            feedbackText: true,
          },
        },
      },
    }),
  ]);

  const baru = followUps.filter((f) => f.status === "BARU").length;
  const diproses = followUps.filter((f) => f.status === "DIPROSES").length;
  const selesai = followUps.filter((f) => f.status === "SELESAI").length;
  const total = followUps.length;

  const byCategory = ["KELUHAN", "SARAN", "APRESIASI"].map((cat) => ({
    category: cat,
    label: FOLLOWUP_CATEGORY_LABELS[cat] ?? cat,
    count: followUps.filter((f) => f.category === cat).length,
  }));

  return {
    meta: buildMeta(ctx, filter, totalResp, demoResp),
    counts: {
      total,
      baru,
      diproses,
      selesai,
      completionRate: total > 0 ? roundTo((selesai / total) * 100, 1) : 0,
    },
    byCategory,
    items: followUps.map((f) => ({
      id: f.id,
      responseId: f.responseId,
      referenceCode: f.response.referenceCode,
      submittedAt: f.response.submittedAt.toISOString(),
      serviceUnitCode: f.serviceUnit.code,
      serviceUnitName: f.serviceUnit.name,
      category: f.category,
      categoryLabel: FOLLOWUP_CATEGORY_LABELS[f.category] ?? f.category,
      status: f.status,
      statusLabel: FOLLOWUP_STATUS_LABELS[f.status] ?? f.status,
      feedbackText: f.response.feedbackText ?? "",
      actionNotes: f.actionNotes,
      handledByName: f.handledBy?.name ?? null,
      updatedAt: f.updatedAt.toISOString(),
    })),
  };
}

// ============================================================
// BONUS REPORT 7: Data Mentah (Raw Data Export)
// ============================================================
export interface RawDataRow {
  referenceCode: string;
  submittedAt: string;
  serviceUnitCode: string;
  serviceUnitName: string;
  periodName: string;
  channel: string;
  gender: string;
  ageGroup: string;
  education: string;
  occupation: string;
  queueNumber: string;
  scores: Record<string, number>;
  averageScore: number;
  feedbackText: string;
  isDemo: boolean;
}

export interface Report7Data {
  meta: ReportMeta;
  elementColumns: { code: string; name: string }[];
  rows: RawDataRow[];
}

export async function getReport7RawData(filter: ReportFilter): Promise<Report7Data> {
  const ctx = await resolveContext(filter);
  const [questions, responses] = await Promise.all([
    prisma.surveyQuestion.findMany({
      where: { surveyId: ctx.survey.id },
      orderBy: { sortOrder: "asc" },
      select: { elementCode: true, elementName: true },
    }),
    prisma.surveyResponse.findMany({
      where: ctx.where,
      orderBy: { submittedAt: "desc" },
      include: {
        serviceUnit: { select: { code: true, name: true } },
        period: { select: { name: true } },
        answers: {
          select: {
            elementCodeSnapshot: true,
            elementNameSnapshot: true,
            score: true,
          },
        },
      },
    }),
  ]);

  const demoCount = responses.filter((r) => r.isDemo).length;
  const colMap = new Map<string, string>();
  for (const q of questions) {
    colMap.set(q.elementCode, q.elementName);
  }
  for (const res of responses) {
    for (const ans of res.answers) {
      if (!colMap.has(ans.elementCodeSnapshot)) {
        colMap.set(ans.elementCodeSnapshot, ans.elementNameSnapshot);
      }
    }
  }

  const elementColumns = Array.from(colMap.entries()).map(([code, name]) => ({ code, name }));

  const rows: RawDataRow[] = responses.map((res) => {
    const scores: Record<string, number> = {};
    let sum = 0;
    for (const ans of res.answers) {
      scores[ans.elementCodeSnapshot] = ans.score;
      sum += ans.score;
    }
    const averageScore = res.answers.length > 0 ? roundTo(sum / res.answers.length, 2) : 0;

    return {
      referenceCode: res.referenceCode,
      submittedAt: res.submittedAt.toISOString(),
      serviceUnitCode: res.serviceUnit.code,
      serviceUnitName: res.serviceUnit.name,
      periodName: res.period.name,
      channel: CHANNEL_LABELS[res.channel] ?? res.channel,
      gender: labelFromOptions(GENDER_OPTIONS, res.gender),
      ageGroup: labelFromOptions(AGE_GROUP_OPTIONS, res.ageGroup),
      education: labelFromOptions(EDUCATION_OPTIONS, res.education),
      occupation: labelFromOptions(OCCUPATION_OPTIONS, res.occupation),
      queueNumber: res.queueNumber ?? "",
      scores,
      averageScore,
      feedbackText: res.feedbackText ?? "",
      isDemo: res.isDemo,
    };
  });

  return {
    meta: buildMeta(ctx, filter, responses.length, demoCount),
    elementColumns,
    rows,
  };
}

// ============================================================
// EXECUTIVE DASHBOARD AGGREGATOR (Satu Sumber Kebenaran)
// ============================================================
export async function getExecutiveDashboard(filter: ReportFilter) {
  const [r1, r2, r3, r4, r6, activePeriods, surveys, units] = await Promise.all([
    getReport1IkmSummary(filter),
    getReport2ElementAnalysis(filter),
    getReport3UnitComparison(filter),
    getReport4PeriodicTrend({
      surveyId: filter.surveyId,
      serviceUnitId: filter.serviceUnitId,
      groupBy: "quarter",
    }),
    getReport6FeedbackFollowUp(filter),
    prisma.surveyPeriod.findMany({ orderBy: [{ year: "desc" }, { startDate: "desc" }] }),
    prisma.survey.findMany({
      where: { isActive: true },
      orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
      select: { id: true, code: true, title: true, category: true, isDefault: true },
    }),
    prisma.serviceUnit.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      select: { id: true, code: true, name: true, slug: true },
    }),
  ]);

  const targetRespondents = r1.meta.period
    ? r1.meta.period.targetRespondents
    : activePeriods.reduce((sum, p) => sum + p.targetRespondents, 0) || 150;

  const currentActivePeriod = activePeriods.find((p) => p.isActive) ?? null;
  const activePeriodExpired =
    currentActivePeriod && currentActivePeriod.endDate < new Date()
      ? {
          id: currentActivePeriod.id,
          name: currentActivePeriod.name,
          endDate: currentActivePeriod.endDate.toISOString(),
        }
      : null;

  return {
    meta: r1.meta,
    summary: r1.summary,
    activePeriodExpired,
    targetProgress: {
      target: targetRespondents,
      actual: r1.meta.totalRespondents,
      percentage:
        targetRespondents > 0 ? roundTo((r1.meta.totalRespondents / targetRespondents) * 100, 1) : 0,
    },
    weakestElements: r2.priorityImprovements,
    unitComparison: r3.units,
    periodicTrend: r4.series,
    followUpCounts: r6.counts,
    recentFollowUps: r6.items.slice(0, 5),
    filters: {
      surveys,
      periods: activePeriods.map((p) => ({
        id: p.id,
        name: p.name,
        isActive: p.isActive,
        targetRespondents: p.targetRespondents,
      })),
      units,
    },
  };
}
