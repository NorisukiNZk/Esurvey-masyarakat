import { beforeEach, describe, expect, it } from "vitest";
import bcrypt from "bcryptjs";
import { NextRequest } from "next/server";
import { signSessionToken, verifySessionToken } from "@/pustaka/autentikasi/jwt";
import { getSessionCookieOptions, isHttpsRequest } from "@/pustaka/autentikasi/sesi";
import {
  checkLoginRateLimit,
  recordFailedLoginAttempt,
  resetAllLoginAttemptsForTest,
} from "@/pustaka/keamanan/batas-login";
import { POST as loginPost } from "@/app/api/auth/login/route";
import { POST as forgotPost } from "@/app/api/auth/forgot-password/route";
import { prisma } from "@/pustaka/prisma";

describe("Alur Autentikasi & Cookie Sesi HTTP Lokal vs HTTPS", () => {
  beforeEach(() => {
    resetAllLoginAttemptsForTest();
  });

  it("menandatangani dan memverifikasi JWT session token dengan valid", async () => {
    const token = await signSessionToken({
      userId: "user-1",
      username: "superadmin",
      name: "Super Administrator",
      role: "SUPER_ADMIN",
    });

    const verified = await verifySessionToken(token);
    expect(verified).not.toBeNull();
    expect(verified?.username).toBe("superadmin");
    expect(verified?.role).toBe("SUPER_ADMIN");
  });

  it("menyetel cookie non-secure untuk HTTP lokal dan secure untuk HTTPS", () => {
    const httpReq = new NextRequest("http://localhost:3000/api/auth/login");
    const lanReq = new NextRequest("http://192.168.1.7:3000/api/auth/login");
    const httpsReq = new NextRequest("https://esurvey.polres.go.id/api/auth/login");
    const proxyHttpsReq = new NextRequest("http://localhost:3000/api/auth/login", {
      headers: { "x-forwarded-proto": "https" },
    });

    expect(isHttpsRequest(httpReq)).toBe(false);
    expect(isHttpsRequest(lanReq)).toBe(false);
    expect(isHttpsRequest(httpsReq)).toBe(true);
    expect(isHttpsRequest(proxyHttpsReq)).toBe(true);

    expect(getSessionCookieOptions(false).secure).toBe(false);
    expect(getSessionCookieOptions(true).secure).toBe(true);
  });

  it("endpoint POST /api/auth/login mengembalikan 200 dan header Set-Cookie valid di HTTP lokal", async () => {
    const testUsername = `vitest_auth_${Date.now()}`;
    const testPassword = "TestPassword#2026";
    const passwordHash = await bcrypt.hash(testPassword, 10);
    const created = await prisma.user.create({
      data: {
        name: "Akun Uji Otomatis",
        username: testUsername,
        passwordHash,
        role: "OPERATOR",
        isActive: true,
      },
    });

    try {
      const req = new NextRequest("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ username: testUsername, password: testPassword }),
      });

      const res = await loginPost(req);
      expect(res.status).toBe(200);
      const setCookie = res.headers.get("set-cookie") || "";
      expect(setCookie).toContain("esurvey_polri_session=");
      expect(setCookie).toContain("HttpOnly");
      expect(setCookie).not.toContain("Secure");
    } finally {
      await prisma.auditLog.deleteMany({ where: { userId: created.id } });
      await prisma.user.delete({ where: { id: created.id } });
    }
  });

  it("memblokir login sementara setelah 5 percobaan gagal (anti brute-force)", async () => {
    const key = "test-ip:superadmin";
    for (let i = 0; i < 5; i++) {
      expect(checkLoginRateLimit(key).allowed).toBe(true);
      recordFailedLoginAttempt(key);
    }
    const blocked = checkLoginRateLimit(key);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterMinutes).toBeGreaterThanOrEqual(1);

    // Uji langsung lewat POST /api/auth/login dengan password salah 5x lalu cek ke-6 -> 429
    for (let i = 0; i < 5; i++) {
      const failReq = new NextRequest("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json", "x-real-ip": "10.0.0.99" },
        body: JSON.stringify({ username: "operator", password: "salah-password" }),
      });
      const r = await loginPost(failReq);
      expect(r.status).toBe(401);
    }

    const sixthReq = new NextRequest("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json", "x-real-ip": "10.0.0.99" },
      body: JSON.stringify({ username: "operator", password: "Operator#2026" }),
    });
    const r6 = await loginPost(sixthReq);
    expect(r6.status).toBe(429);
  });

  it("endpoint POST /api/auth/forgot-password mencatat permohonan reset & menerapkan anti-enumerasi", async () => {
    const testUsername = `vitest_reset_${Date.now()}`;
    const created = await prisma.user.create({
      data: {
        name: "Petugas Uji Reset",
        username: testUsername,
        passwordHash: await bcrypt.hash("Sementara#2026", 10),
        role: "OPERATOR",
        isActive: true,
      },
    });

    try {
      const validReq = new NextRequest("http://localhost:3000/api/auth/forgot-password", {
        method: "POST",
        headers: { "content-type": "application/json", "x-real-ip": "10.0.0.105" },
        body: JSON.stringify({
          username: testUsername,
          contactNote: "Uji otomatis unit test - Loket SKCK",
        }),
      });
      const res1 = await forgotPost(validReq);
      expect(res1.status).toBe(200);
      const json1 = await res1.json();
      expect(json1.data.ticketCode).toMatch(/^RST-[A-F0-9]{6}$/);

      const logged = await prisma.auditLog.findFirst({
        where: {
          action: "PASSWORD_RESET_REQUEST",
          entityId: created.id,
          summary: { contains: json1.data.ticketCode },
        },
      });
      expect(logged).not.toBeNull();

      // Username tidak dikenal tetap merespons 200 seragam (anti-enumerasi)
      const unknownReq = new NextRequest("http://localhost:3000/api/auth/forgot-password", {
        method: "POST",
        headers: { "content-type": "application/json", "x-real-ip": "10.0.0.105" },
        body: JSON.stringify({
          username: "akun_tidak_terdaftar_xyz",
          contactNote: "Catatan uji coba verifikasi",
        }),
      });
      const res2 = await forgotPost(unknownReq);
      expect(res2.status).toBe(200);
      const json2 = await res2.json();
      expect(json2.data.ticketCode).toMatch(/^RST-[A-F0-9]{6}$/);

      // Input catatan terlalu pendek ditolak dengan 400
      const badReq = new NextRequest("http://localhost:3000/api/auth/forgot-password", {
        method: "POST",
        headers: { "content-type": "application/json", "x-real-ip": "10.0.0.105" },
        body: JSON.stringify({ username: testUsername, contactNote: "abc" }),
      });
      const res3 = await forgotPost(badReq);
      expect(res3.status).toBe(400);
    } finally {
      await prisma.auditLog.deleteMany({ where: { entityId: created.id } });
      await prisma.user.delete({ where: { id: created.id } });
    }
  });
});
