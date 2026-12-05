interface HeaderLookup {
  get(name: string): string | null;
}

function isLocalhostUrl(urlStr: string): boolean {
  try {
    const u = new URL(urlStr);
    return u.hostname === "localhost" || u.hostname === "127.0.0.1";
  } catch {
    return false;
  }
}

/**
 * Menentukan base URL untuk QR Code dan Poster A4 secara konsisten:
 * - Jika NEXT_PUBLIC_APP_URL sudah diset ke domain/IP non-localhost, gunakan itu.
 * - Jika belum (atau masih localhost) dan request datang dari IP jaringan LAN / domain lain,
 *   gunakan host request agar QR Code langsung bisa dipindai dari ponsel.
 */
export function resolveAppBaseUrl(
  headersList: HeaderLookup,
  fallbackOrigin?: string
): string {
  const envUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (envUrl && !isLocalhostUrl(envUrl)) {
    return envUrl.replace(/\/$/, "");
  }

  const forwardedHost = headersList.get("x-forwarded-host");
  const host = (forwardedHost || headersList.get("host") || "").split(",")[0].trim();
  const protoHeader = headersList.get("x-forwarded-proto");
  const proto = protoHeader ? protoHeader.split(",")[0].trim() : "http";

  if (host) {
    const requestOrigin = `${proto}://${host}`;
    if (!isLocalhostUrl(requestOrigin)) {
      return requestOrigin.replace(/\/$/, "");
    }
  }

  return (envUrl || fallbackOrigin || "http://localhost:3000").replace(/\/$/, "");
}
