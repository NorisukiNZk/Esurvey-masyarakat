import { beforeEach, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { signSessionToken, verifySessionToken } from "@/lib/auth/jwt";
import { getSessionCookieOptions, isHttpsRequest } from "@/lib/auth/session";
import {
  checkLoginRateLimit,
  recordFailedLoginAttempt,
  resetAllLoginAttemptsForTest,
} from "@/lib/security/login-rate-limit";
import { POST as loginPost } from "@/app/api/auth/login/route";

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
    const req = new NextRequest("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username: "superadmin", password: "AdminPolri#2026" }),
    });

    const res = await loginPost(req);
    expect(res.status).toBe(200);
    const setCookie = res.headers.get("set-cookie") || "";
    expect(setCookie).toContain("esurvey_polri_session=");
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).not.toContain("Secure");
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
});
