import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/pustaka/prisma";
import { SESSION_COOKIE_NAME } from "@/pustaka/autentikasi/jwt";
import {
  createSessionToken,
  getSessionCookieOptions,
  isHttpsRequest,
} from "@/pustaka/autentikasi/sesi";
import { extractClientIp, hashClientIp } from "@/pustaka/keamanan/batas-permintaan";
import {
  checkLoginRateLimit,
  clearLoginAttempts,
  recordFailedLoginAttempt,
} from "@/pustaka/keamanan/batas-login";
import { recordAuditLog } from "@/pustaka/log-audit";
import type { UserRole } from "@/pustaka/konstanta";

const loginSchema = z.object({
  username: z.string().trim().min(1, "Username wajib diisi."),
  password: z.string().min(1, "Password wajib diisi."),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data login tidak valid." },
        { status: 400 }
      );
    }

    const ipHash = hashClientIp(extractClientIp(request.headers));
    const rateKey = `${ipHash}:${parsed.data.username.toLowerCase()}`;
    const rate = checkLoginRateLimit(rateKey);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Terlalu banyak percobaan login gagal. Coba kembali setelah ${rate.retryAfterMinutes} menit.`,
        },
        { status: 429 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { username: parsed.data.username },
    });

    if (!user || !user.isActive) {
      recordFailedLoginAttempt(rateKey);
      return NextResponse.json(
        { error: "Username atau password tidak sesuai, atau akun sedang nonaktif." },
        { status: 401 }
      );
    }

    const validPassword = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!validPassword) {
      recordFailedLoginAttempt(rateKey);
      return NextResponse.json(
        { error: "Username atau password tidak sesuai." },
        { status: 401 }
      );
    }

    clearLoginAttempts(rateKey);

    const payload = {
      userId: user.id,
      username: user.username,
      name: user.name,
      role: user.role as UserRole,
    };

    const token = await createSessionToken(payload);

    await recordAuditLog({
      userId: user.id,
      action: "LOGIN",
      entityType: "User",
      entityId: user.id,
      summary: `${user.name} (${user.role}) masuk ke Admin Panel.`,
    });

    const response = NextResponse.json({ data: payload });
    response.cookies.set(
      SESSION_COOKIE_NAME,
      token,
      getSessionCookieOptions(isHttpsRequest(request))
    );
    return response;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "Terjadi kendala pada server saat proses login." },
      { status: 500 }
    );
  }
}
