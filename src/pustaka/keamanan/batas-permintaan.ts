import crypto from "crypto";
import { prisma } from "@/pustaka/prisma";

export function hashClientIp(ip: string): string {
  const salt = process.env.RATE_LIMIT_SALT || "esurvey-polri-rate-limit-salt-2026";
  const dayKey = new Date().toISOString().slice(0, 10);
  return crypto
    .createHash("sha256")
    .update(`${salt}:${dayKey}:${ip}`)
    .digest("hex")
    .slice(0, 32);
}

export function extractClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return headers.get("x-real-ip") || "127.0.0.1";
}

export async function checkSubmissionRateLimit(params: {
  ipHash: string;
  serviceUnitId: string;
  surveyId: string;
  channel: string;
}): Promise<{ allowed: boolean; remaining: number; retryAfterMinutes: number }> {
  const windowMinutes = 15;
  const maxPerWindow = params.channel === "KIOSK" ? 40 : 5;
  const since = new Date(Date.now() - windowMinutes * 60 * 1000);

  const recentCount = await prisma.surveyResponse.count({
    where: {
      ipHash: params.ipHash,
      serviceUnitId: params.serviceUnitId,
      surveyId: params.surveyId,
      submittedAt: { gte: since },
    },
  });

  if (recentCount >= maxPerWindow) {
    return { allowed: false, remaining: 0, retryAfterMinutes: windowMinutes };
  }

  return {
    allowed: true,
    remaining: Math.max(0, maxPerWindow - recentCount - 1),
    retryAfterMinutes: 0,
  };
}
