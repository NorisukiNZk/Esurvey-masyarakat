import { afterEach, describe, expect, it } from "vitest";
import { resolveAppBaseUrl } from "@/pustaka/url";

describe("resolveAppBaseUrl untuk QR Code & Poster A4", () => {
  const originalEnv = process.env.NEXT_PUBLIC_APP_URL;

  afterEach(() => {
    if (originalEnv === undefined) {
      delete process.env.NEXT_PUBLIC_APP_URL;
    } else {
      process.env.NEXT_PUBLIC_APP_URL = originalEnv;
    }
  });

  it("memakai host LAN dari request jika NEXT_PUBLIC_APP_URL masih localhost", () => {
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
    const headers = new Headers({ host: "192.168.1.7:3000" });
    expect(resolveAppBaseUrl(headers)).toBe("http://192.168.1.7:3000");
  });

  it("memprioritaskan NEXT_PUBLIC_APP_URL jika sudah diset ke domain produksi non-localhost", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://esurvey.polres.go.id/";
    const headers = new Headers({ host: "192.168.1.7:3000" });
    expect(resolveAppBaseUrl(headers)).toBe("https://esurvey.polres.go.id");
  });

  it("menghormati x-forwarded-host dan x-forwarded-proto di belakang reverse proxy", () => {
    delete process.env.NEXT_PUBLIC_APP_URL;
    const headers = new Headers({
      host: "localhost:3000",
      "x-forwarded-host": "survei.polres.id",
      "x-forwarded-proto": "https",
    });
    expect(resolveAppBaseUrl(headers)).toBe("https://survei.polres.id");
  });

  it("kembali ke localhost jika memang diakses secara lokal", () => {
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
    const headers = new Headers({ host: "localhost:3000" });
    expect(resolveAppBaseUrl(headers)).toBe("http://localhost:3000");
  });
});
