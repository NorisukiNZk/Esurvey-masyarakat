import { beforeEach, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "@/pustaka/prisma";
import { getElementRecommendation } from "@/pustaka/analitik/rekomendasi";
import { GET as trackGet } from "@/app/api/public/track/route";
import { resetPublicTrackRateLimitForTest } from "@/pustaka/keamanan/batas-lacak";

describe("Rekomendasi Perbaikan Unsur & Lacak Status Warga (/api/public/track)", () => {
  beforeEach(() => {
    resetPublicTrackRateLimitForTest();
  });

  it("menghasilkan klasifikasi prioritas dan rekomendasi spesifik untuk unsur SKM, SPAK, & kustom", () => {
    const kritis = getElementRecommendation("U3", "Waktu Penyelesaian", 60.5);
    expect(kritis.severity).toBe("KRITIS");
    expect(kritis.actionText.toLowerCase()).toContain("waktu");

    const perlu = getElementRecommendation("U9", "Sarana dan Prasarana", 72.0);
    expect(perlu.severity).toBe("PERLU_PERBAIKAN");
    expect(perlu.actionText.toLowerCase()).toContain("kursi");

    const optimal = getElementRecommendation("A2", "Bebas Percaloan", 84.5);
    expect(optimal.severity).toBe("OPTIMALKAN");
    expect(optimal.actionText.toLowerCase()).toContain("percaloan");

    const pertahankan = getElementRecommendation("U4", "Biaya/Tarif", 92.0);
    expect(pertahankan.severity).toBe("PERTAHANKAN");
    expect(pertahankan.actionText).toContain("Kinerja sudah sangat baik.");

    const custom = getElementRecommendation("K1", "Kenyamanan Parkir", 70.0);
    expect(custom.actionText).toContain("Kenyamanan Parkir");
  });

  it("endpoint GET /api/public/track mengembalikan status aman tanpa membocorkan data pribadi", async () => {
    const sample = await prisma.surveyResponse.findFirst({
      where: { validationStatus: "VALID", followUp: { isNot: null } },
      select: { referenceCode: true },
    });
    expect(sample).not.toBeNull();

    const validReq = new NextRequest(
      `http://localhost:3000/api/public/track?code=${encodeURIComponent(sample!.referenceCode)}`,
      { headers: { "x-real-ip": "10.0.0.201" } }
    );
    const res1 = await trackGet(validReq);
    expect(res1.status).toBe(200);
    const json1 = await res1.json();
    expect(json1.data.referenceCode).toBe(sample!.referenceCode);
    expect(json1.data.followUp).not.toBeNull();
    // Pastikan demografi & jawaban skor tidak ikut terbuka ke publik
    expect(json1.data.gender).toBeUndefined();
    expect(json1.data.ageGroup).toBeUndefined();
    expect(json1.data.answers).toBeUndefined();

    const notFoundReq = new NextRequest(
      "http://localhost:3000/api/public/track?code=ESV-TIDAK-ADA-9999",
      { headers: { "x-real-ip": "10.0.0.201" } }
    );
    const res2 = await trackGet(notFoundReq);
    expect(res2.status).toBe(404);

    const invalidReq = new NextRequest("http://localhost:3000/api/public/track?code=AB", {
      headers: { "x-real-ip": "10.0.0.201" },
    });
    const res3 = await trackGet(invalidReq);
    expect(res3.status).toBe(400);
  });
});
