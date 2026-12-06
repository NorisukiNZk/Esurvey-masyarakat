import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";
import { prisma } from "@/pustaka/prisma";
import { requireApiAuth } from "@/pustaka/autentikasi/sesi";
import { resolveAppBaseUrl } from "@/pustaka/url";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { error } = await requireApiAuth();
  if (error) return error;

  const { id } = await context.params;
  const unit = await prisma.serviceUnit.findUnique({ where: { id } });
  if (!unit) {
    return NextResponse.json({ error: "Unit layanan tidak ditemukan." }, { status: 404 });
  }

  const { searchParams, origin } = new URL(request.url);
  const surveyCode = searchParams.get("surveyCode");
  const mode = searchParams.get("mode") === "kiosk" ? "kiosk" : "s";
  const baseUrl = resolveAppBaseUrl(request.headers, origin);
  const query = surveyCode ? `?survey=${encodeURIComponent(surveyCode)}` : "";
  const targetUrl = `${baseUrl}/${mode}/${unit.slug}${query}`;

  const [dataUrl, svg] = await Promise.all([
    QRCode.toDataURL(targetUrl, {
      width: 600,
      margin: 2,
      color: { dark: "#10243E", light: "#FFFFFF" },
    }),
    QRCode.toString(targetUrl, {
      type: "svg",
      margin: 2,
      color: { dark: "#10243E", light: "#FFFFFF" },
    }),
  ]);

  return NextResponse.json({
    data: {
      unit,
      targetUrl,
      dataUrl,
      svg,
    },
  });
}
