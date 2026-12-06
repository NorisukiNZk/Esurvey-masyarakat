import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "@/pustaka/prisma";
import { recordAuditLog } from "@/pustaka/log-audit";
import { extractClientIp, hashClientIp } from "@/pustaka/keamanan/batas-permintaan";
import {
  checkLoginRateLimit,
  recordFailedLoginAttempt,
} from "@/pustaka/keamanan/batas-login";

const forgotPasswordSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Masukkan username akun Anda (minimal 3 karakter).")
    .max(40, "Username maksimal 40 karakter."),
  contactNote: z
    .string()
    .trim()
    .min(5, "Masukkan nama/bagian atau kontak singkat untuk verifikasi Super Admin.")
    .max(160, "Catatan konfirmasi maksimal 160 karakter."),
  website: z.string().max(0).optional(), // Honeypot anti-bot
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = forgotPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data permohonan tidak valid." },
        { status: 400 }
      );
    }

    const ipHash = hashClientIp(extractClientIp(request.headers));
    const rateKey = `forgot:${ipHash}`;
    const rate = checkLoginRateLimit(rateKey);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Terlalu banyak permohonan reset dari perangkat ini. Coba kembali setelah ${rate.retryAfterMinutes} menit.`,
        },
        { status: 429 }
      );
    }
    recordFailedLoginAttempt(rateKey);

    const ticketCode = `RST-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    const cleanUsername = parsed.data.username;
    const cleanNote = parsed.data.contactNote.replace(/\s+/g, " ");

    const user = await prisma.user.findUnique({
      where: { username: cleanUsername },
      select: { id: true, username: true, name: true, isActive: true },
    });

    // Catat permohonan resmi di AuditLog bila akun aktif ditemukan
    // (Respons tetap seragam untuk mencegah enumerasi username)
    if (user && user.isActive) {
      await recordAuditLog({
        userId: user.id,
        action: "PASSWORD_RESET_REQUEST",
        entityType: "User",
        entityId: user.id,
        summary: `[${ticketCode}] Permohonan reset kata sandi untuk ${user.username} (${user.name}). Konfirmasi pemohon: ${cleanNote}`,
      });
    }

    return NextResponse.json({
      data: {
        ticketCode,
        message:
          "Permohonan reset kata sandi telah dicatat. Sampaikan kode permohonan ini kepada Super Admin Satker untuk verifikasi dan pengaturan kata sandi baru.",
      },
    });
  } catch (err) {
    console.error("Error POST /api/auth/forgot-password:", err);
    return NextResponse.json(
      { error: "Terjadi kendala pada server saat mengirim permohonan reset kata sandi." },
      { status: 500 }
    );
  }
}
