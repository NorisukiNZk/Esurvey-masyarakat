import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/pustaka/prisma";
import {
  SESSION_COOKIE_NAME,
  SessionPayload,
  signSessionToken,
  verifySessionToken,
} from "@/pustaka/autentikasi/jwt";
import type { UserRole } from "@/pustaka/konstanta";

export function isHttpsRequest(request?: NextRequest): boolean {
  if (process.env.COOKIE_SECURE === "true") return true;
  if (process.env.COOKIE_SECURE === "false") return false;
  if (!request) return false;
  const forwardedProto = request.headers.get("x-forwarded-proto");
  if (forwardedProto) {
    return forwardedProto.split(",")[0].trim() === "https";
  }
  return request.nextUrl.protocol === "https:";
}

export function getSessionCookieOptions(secure: boolean) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure,
    path: "/",
    maxAge: 60 * 60 * 12,
  };
}

export async function getServerSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  const payload = await verifySessionToken(token);
  if (!payload) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: { id: true, name: true, username: true, role: true, isActive: true },
  });
  if (!user || !user.isActive) return null;

  return {
    userId: user.id,
    name: user.name,
    username: user.username,
    role: user.role as UserRole,
  };
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return signSessionToken(payload);
}

export async function destroySessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function requireApiAuth(allowedRoles?: UserRole[]): Promise<
  | { session: SessionPayload; error: null }
  | { session: null; error: NextResponse }
> {
  const session = await getServerSession();
  if (!session) {
    return {
      session: null,
      error: NextResponse.json(
        { error: "Sesi login tidak ditemukan atau telah berakhir. Silakan login kembali." },
        { status: 401 }
      ),
    };
  }

  if (allowedRoles && !allowedRoles.includes(session.role)) {
    return {
      session: null,
      error: NextResponse.json(
        { error: "Akun Anda tidak memiliki hak akses untuk tindakan ini." },
        { status: 403 }
      ),
    };
  }

  return { session, error: null };
}

export function canManageOperations(role: UserRole): boolean {
  return role === "SUPER_ADMIN" || role === "OPERATOR";
}

export function canManageSystem(role: UserRole): boolean {
  return role === "SUPER_ADMIN";
}
