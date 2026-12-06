import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { z } from "zod";
import { prisma } from "@/pustaka/prisma";
import { requireApiAuth } from "@/pustaka/autentikasi/sesi";
import { recordAuditLog } from "@/pustaka/log-audit";

const settingSchema = z.object({
  namaSatker: z.string().trim().min(2, "Nama Satker minimal 2 karakter.").max(150),
  alamat: z.string().trim().min(2).max(250),
  telepon: z.string().trim().max(50),
  email: z.string().trim().max(120),
  kopBaris1: z.string().trim().min(2).max(160),
  kopBaris2: z.string().trim().min(2).max(160),
  namaPimpinan: z.string().trim().min(2).max(120),
  pangkatNrpPimpinan: z.string().trim().min(2).max(100),
  jabatanPimpinan: z.string().trim().min(2).max(160),
});

export async function GET() {
  const { error } = await requireApiAuth();
  if (error) return error;

  const setting = await prisma.satkerSetting.upsert({
    where: { id: "default" },
    update: {},
    create: { id: "default" },
  });
  return NextResponse.json({ data: setting });
}

export async function PUT(request: NextRequest) {
  const { session, error } = await requireApiAuth(["SUPER_ADMIN"]);
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = settingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data pengaturan tidak valid." },
        { status: 400 }
      );
    }

    const updated = await prisma.satkerSetting.upsert({
      where: { id: "default" },
      update: parsed.data,
      create: { id: "default", ...parsed.data },
    });

    await recordAuditLog({
      userId: session.userId,
      action: "UPDATE_SETTINGS",
      entityType: "SatkerSetting",
      entityId: "default",
      summary: `Memperbarui profil dan kop surat Satker (${updated.namaSatker}).`,
    });

    return NextResponse.json({ data: updated });
  } catch (err) {
    console.error("Error PUT /api/admin/settings:", err);
    return NextResponse.json({ error: "Gagal menyimpan pengaturan Satker." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const { session, error } = await requireApiAuth(["SUPER_ADMIN"]);
  if (error) return error;

  try {
    const formData = await request.formData();
    const file = formData.get("logo");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Berkas logo belum dipilih." }, { status: 400 });
    }

    const allowed: Record<string, string> = {
      "image/png": ".png",
      "image/jpeg": ".jpg",
    };
    const ext = allowed[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: "Format logo harus PNG atau JPG agar tampil optimal di web dan kop surat PDF." },
        { status: 400 }
      );
    }

    if (file.size > 2 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Ukuran berkas logo maksimal 2 MB." },
        { status: 400 }
      );
    }

    const uploadDir = path.join(process.cwd(), "public", "uploads");
    await fs.mkdir(uploadDir, { recursive: true });
    const filename = `satker-logo-${Date.now()}${ext}`;
    const absPath = path.join(uploadDir, filename);
    const bytes = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(absPath, bytes);

    // Disajikan lewat API dinamis agar logo baru langsung terbaca di mode produksi (next start)
    const publicPath = `/api/uploads/${filename}`;
    const updated = await prisma.satkerSetting.upsert({
      where: { id: "default" },
      update: { logoPath: publicPath },
      create: { id: "default", logoPath: publicPath },
    });

    await recordAuditLog({
      userId: session.userId,
      action: "UPLOAD_LOGO",
      entityType: "SatkerSetting",
      entityId: "default",
      summary: `Mengunggah logo resmi Satker (${filename}).`,
    });

    return NextResponse.json({ data: updated });
  } catch (err) {
    console.error("Error POST /api/admin/settings:", err);
    return NextResponse.json({ error: "Gagal mengunggah logo Satker." }, { status: 500 });
  }
}
