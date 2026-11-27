import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { signSessionToken, verifySessionToken } from "@/lib/auth/jwt";
import { getSessionCookieOptions, isHttpsRequest } from "@/lib/auth/session";
import { POST as loginPost } from "@/app/api/auth/login/route";

describe("Alur Autentikasi & Cookie Sesi HTTP Lokal vs HTTPS", () => {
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
});
