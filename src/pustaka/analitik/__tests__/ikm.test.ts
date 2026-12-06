import { describe, expect, it } from "vitest";
import { classifyIkm, computeElementStatsAndIndex, RawAnswerRow } from "@/pustaka/analitik/ikm";

describe("PermenPANRB No. 14 Tahun 2017 - Klasifikasi Mutu IKM", () => {
  it("mengklasifikasikan batas interval D, C, B, dan A secara presisi", () => {
    expect(classifyIkm(25.0).grade).toBe("D");
    expect(classifyIkm(64.99).grade).toBe("D");
    expect(classifyIkm(65.0).grade).toBe("C");
    expect(classifyIkm(76.6).grade).toBe("C");
    expect(classifyIkm(76.61).grade).toBe("B");
    expect(classifyIkm(88.3).grade).toBe("B");
    expect(classifyIkm(88.31).grade).toBe("A");
    expect(classifyIkm(100.0).grade).toBe("A");
  });
});

describe("Perhitungan Nilai Rata-Rata Tertimbang & IKM", () => {
  it("mengembalikan nilai nol dan mutu null saat tidak ada jawaban", () => {
    const res = computeElementStatsAndIndex([]);
    expect(res.elements).toHaveLength(0);
    expect(res.index.ikmScore).toBe(0);
    expect(res.index.mutu).toBeNull();
  });

  it("menghitung 9 unsur SKM dengan tepat sesuai rumus (total NRR tertimbang x 25)", () => {
    // 2 responden menilai 9 unsur:
    // Semua unsur rata-rata 3.5 -> NRR tertimbang = 3.5 -> IKM = 3.5 * 25 = 87.50 (Mutu B)
    const answers: RawAnswerRow[] = [];
    for (let u = 1; u <= 9; u++) {
      answers.push(
        {
          questionId: `q${u}`,
          elementCode: `U${u}`,
          elementName: `Unsur ${u}`,
          questionText: `Pertanyaan ${u}`,
          score: 3,
          sortOrder: u,
        },
        {
          questionId: `q${u}`,
          elementCode: `U${u}`,
          elementName: `Unsur ${u}`,
          questionText: `Pertanyaan ${u}`,
          score: 4,
          sortOrder: u,
        }
      );
    }

    const res = computeElementStatsAndIndex(answers, 4);
    expect(res.elements).toHaveLength(9);
    expect(res.index.nrrAverage).toBe(3.5);
    expect(res.index.nrrWeightedTotal).toBe(3.5);
    expect(res.index.ikmScore).toBe(87.5);
    expect(res.index.mutu?.grade).toBe("B");
    expect(res.elements[0].distribution.pct3).toBe(50);
    expect(res.elements[0].distribution.pct4).toBe(50);
  });

  it("mendukung kuesioner dinamis 5 unsur (misal SPAK) dengan bobot rata 1/5 = 0.2", () => {
    const scores = [4, 4, 4, 3, 4]; // avg = 3.8 -> IKM = 95.00 (Mutu A)
    const answers: RawAnswerRow[] = scores.map((score, idx) => ({
      questionId: `a${idx + 1}`,
      elementCode: `A${idx + 1}`,
      elementName: `Anti Korupsi ${idx + 1}`,
      questionText: `Pertanyaan A${idx + 1}`,
      score,
      sortOrder: idx + 1,
    }));

    const res = computeElementStatsAndIndex(answers, 4);
    expect(res.index.elementCount).toBe(5);
    expect(res.elements[0].weight).toBe(0.2);
    expect(res.index.ikmScore).toBe(95);
    expect(res.index.mutu?.grade).toBe("A");
  });

  it("mendukung bobot kustom ter-normalisasi untuk survei khusus", () => {
    const answers: RawAnswerRow[] = [
      {
        questionId: "q1",
        elementCode: "K1",
        elementName: "Kecepatan",
        questionText: "Cepat?",
        score: 4,
        weight: 0.75,
        sortOrder: 1,
      },
      {
        questionId: "q2",
        elementCode: "K2",
        elementName: "Keramahan",
        questionText: "Ramah?",
        score: 2,
        weight: 0.25,
        sortOrder: 2,
      },
    ];
    // 4*0.75 + 2*0.25 = 3.5 -> 3.5 * 25 = 87.5
    const res = computeElementStatsAndIndex(answers, 4);
    expect(res.index.ikmScore).toBe(87.5);
    expect(res.index.mutu?.grade).toBe("B");
  });
});
