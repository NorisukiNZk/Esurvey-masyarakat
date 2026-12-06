export type MutuGrade = "A" | "B" | "C" | "D";

export interface MutuClassification {
  grade: MutuGrade;
  label: "Sangat Baik" | "Baik" | "Kurang Baik" | "Tidak Baik";
  intervalText: string;
}

export interface RawAnswerRow {
  questionId: string;
  elementCode: string;
  elementName: string;
  questionText: string;
  score: number;
  weight?: number | null;
  sortOrder?: number;
}

export interface ElementStat {
  questionId: string;
  elementCode: string;
  elementName: string;
  questionText: string;
  sortOrder: number;
  responseCount: number;
  totalScore: number;
  nrr: number;
  weight: number;
  nrrWeighted: number;
  convertedScore: number;
  mutu: MutuClassification | null;
  distribution: {
    score1: number;
    score2: number;
    score3: number;
    score4: number;
    pct1: number;
    pct2: number;
    pct3: number;
    pct4: number;
  };
}

export interface SurveyIndexResult {
  elementCount: number;
  nrrAverage: number;
  nrrWeightedTotal: number;
  ikmScore: number;
  mutu: MutuClassification | null;
}

/**
 * Klasifikasi nilai mutu sesuai PermenPANRB Nomor 14 Tahun 2017:
 * A (Sangat Baik): 88,31 - 100,00
 * B (Baik):        76,61 - 88,30
 * C (Kurang Baik): 65,00 - 76,60
 * D (Tidak Baik):  25,00 - 64,99
 */
export function classifyIkm(ikmScore: number): MutuClassification {
  const rounded = Number(ikmScore.toFixed(2));
  if (rounded >= 88.31) {
    return { grade: "A", label: "Sangat Baik", intervalText: "88,31 - 100,00" };
  }
  if (rounded >= 76.61) {
    return { grade: "B", label: "Baik", intervalText: "76,61 - 88,30" };
  }
  if (rounded >= 65.0) {
    return { grade: "C", label: "Kurang Baik", intervalText: "65,00 - 76,60" };
  }
  return { grade: "D", label: "Tidak Baik", intervalText: "25,00 - 64,99" };
}

export function roundTo(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

/**
 * Menghitung statistik per unsur pelayanan dan Indeks Kepuasan Masyarakat (IKM)
 * dengan metode Nilai Rata-Rata Tertimbang sesuai PermenPANRB 14/2017.
 */
export function computeElementStatsAndIndex(
  answers: RawAnswerRow[],
  scaleMax = 4
): { elements: ElementStat[]; index: SurveyIndexResult } {
  if (answers.length === 0) {
    return {
      elements: [],
      index: {
        elementCount: 0,
        nrrAverage: 0,
        nrrWeightedTotal: 0,
        ikmScore: 0,
        mutu: null,
      },
    };
  }

  const grouped = new Map<
    string,
    {
      questionId: string;
      elementCode: string;
      elementName: string;
      questionText: string;
      sortOrder: number;
      customWeight: number | null;
      scores: number[];
    }
  >();

  for (const ans of answers) {
    const key = ans.elementCode || ans.questionId;
    const existing = grouped.get(key);
    if (existing) {
      existing.scores.push(ans.score);
    } else {
      grouped.set(key, {
        questionId: ans.questionId,
        elementCode: ans.elementCode,
        elementName: ans.elementName,
        questionText: ans.questionText,
        sortOrder: ans.sortOrder ?? 999,
        customWeight: typeof ans.weight === "number" && ans.weight > 0 ? ans.weight : null,
        scores: [ans.score],
      });
    }
  }

  const items = Array.from(grouped.values()).sort((a, b) => {
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    return a.elementCode.localeCompare(b.elementCode, "id", { numeric: true });
  });

  const elementCount = items.length;
  const allCustomWeightsPresent = items.every((item) => item.customWeight !== null);
  const sumCustomWeights = allCustomWeightsPresent
    ? items.reduce((acc, item) => acc + (item.customWeight ?? 0), 0)
    : 0;

  const multiplier = scaleMax > 0 ? 100 / scaleMax : 25;

  const elements: ElementStat[] = items.map((item) => {
    const responseCount = item.scores.length;
    const totalScore = item.scores.reduce((acc, s) => acc + s, 0);
    const nrr = responseCount > 0 ? totalScore / responseCount : 0;
    const weight =
      allCustomWeightsPresent && sumCustomWeights > 0
        ? (item.customWeight ?? 0) / sumCustomWeights
        : 1 / elementCount;
    const nrrWeighted = nrr * weight;
    const convertedScore = roundTo(nrr * multiplier, 2);

    let score1 = 0;
    let score2 = 0;
    let score3 = 0;
    let score4 = 0;
    for (const s of item.scores) {
      if (s === 1) score1++;
      else if (s === 2) score2++;
      else if (s === 3) score3++;
      else if (s >= 4) score4++;
    }

    const toPct = (n: number) => (responseCount > 0 ? roundTo((n / responseCount) * 100, 1) : 0);

    return {
      questionId: item.questionId,
      elementCode: item.elementCode,
      elementName: item.elementName,
      questionText: item.questionText,
      sortOrder: item.sortOrder,
      responseCount,
      totalScore,
      nrr: roundTo(nrr, 4),
      weight: roundTo(weight, 4),
      nrrWeighted: roundTo(nrrWeighted, 4),
      convertedScore,
      mutu: responseCount > 0 ? classifyIkm(convertedScore) : null,
      distribution: {
        score1,
        score2,
        score3,
        score4,
        pct1: toPct(score1),
        pct2: toPct(score2),
        pct3: toPct(score3),
        pct4: toPct(score4),
      },
    };
  });

  // Hitung NRR tertimbang total memakai presisi penuh sebelum pembulatan akhir
  const exactWeightedTotal = items.reduce((sum, item) => {
    const nrrExact = item.scores.reduce((acc, s) => acc + s, 0) / item.scores.length;
    const wExact =
      allCustomWeightsPresent && sumCustomWeights > 0
        ? (item.customWeight ?? 0) / sumCustomWeights
        : 1 / elementCount;
    return sum + nrrExact * wExact;
  }, 0);

  const exactNrrAvg =
    items.reduce(
      (sum, item) => sum + item.scores.reduce((acc, s) => acc + s, 0) / item.scores.length,
      0
    ) / elementCount;

  const ikmScore = roundTo(exactWeightedTotal * multiplier, 2);

  return {
    elements,
    index: {
      elementCount,
      nrrAverage: roundTo(exactNrrAvg, 4),
      nrrWeightedTotal: roundTo(exactWeightedTotal, 4),
      ikmScore,
      mutu: classifyIkm(ikmScore),
    },
  };
}
