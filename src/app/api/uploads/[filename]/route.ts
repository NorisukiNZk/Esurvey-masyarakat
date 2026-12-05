import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";

const SAFE_FILENAME_REGEX = /^[a-zA-Z0-9._-]+\.(png|jpg|jpeg)$/i;

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  const cleanName = path.basename(filename);

  if (cleanName !== filename || !SAFE_FILENAME_REGEX.test(cleanName)) {
    return NextResponse.json({ error: "Nama berkas tidak valid." }, { status: 400 });
  }

  const absPath = path.join(process.cwd(), "public", "uploads", cleanName);
  try {
    const fileBuffer = await fs.readFile(absPath);
    const ext = path.extname(cleanName).toLowerCase();
    const contentType = ext === ".png" ? "image/png" : "image/jpeg";

    return new NextResponse(new Uint8Array(fileBuffer), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Berkas tidak ditemukan." }, { status: 404 });
  }
}
