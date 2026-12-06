import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME } from "@/pustaka/autentikasi/jwt";
import { getServerSession, isHttpsRequest } from "@/pustaka/autentikasi/sesi";
import { recordAuditLog } from "@/pustaka/log-audit";

export async function POST(request: NextRequest) {
  const session = await getServerSession();
  if (session) {
    await recordAuditLog({
      userId: session.userId,
      action: "LOGOUT",
      entityType: "User",
      entityId: session.userId,
      summary: `${session.name} keluar dari Admin Panel.`,
    });
  }
  const response = NextResponse.json({ data: { loggedOut: true } });
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttpsRequest(request),
    path: "/",
    maxAge: 0,
  });
  return response;
}
