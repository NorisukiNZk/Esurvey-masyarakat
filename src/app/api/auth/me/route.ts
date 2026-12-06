import { NextResponse } from "next/server";
import { getServerSession } from "@/pustaka/autentikasi/sesi";

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ data: null }, { status: 401 });
  }
  return NextResponse.json({ data: session });
}
