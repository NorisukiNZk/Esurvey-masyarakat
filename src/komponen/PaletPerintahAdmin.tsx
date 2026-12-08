"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { SessionPayload } from "@/pustaka/autentikasi/jwt";
import { REPORT_CATALOG } from "@/pustaka/konstanta";
import {
  IconBuilding,
  IconCalendar,
  IconChart,
  IconClipboard,
  IconClose,
  IconDocument,
  IconInbox,
  IconSearch,
  IconSettings,
  IconShield,
  IconUsers,
} from "@/komponen/Ikon";

interface CommandItem {
  id: string;
  label: string;
  description: string;
  group: "Menu Admin" | "Pusat 6+ Laporan" | "Portal Publik";
  href: string;
  keywords: string;
  roles: SessionPayload["role"][];
  icon: React.ReactNode;
}

interface PaletPerintahAdminProps {
  open: boolean;
  onClose: () => void;
  role: SessionPayload["role"];
}

const EXIT_DURATION_MS = 165;

export function PaletPerintahAdmin({ open, onClose, role }: PaletPerintahAdminProps) {
  const router = useRouter();
  const [mounted, setMounted] = useState(open);
  const [closing, setClosing] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const allItems = useMemo<CommandItem[]>(() => {
    const adminMenu: CommandItem[] = [
      {
        id: "admin-home",
        label: "Dashboard Eksekutif",
        description: "Ringkasan nilai IKM Satker, unsur prioritas, dan tindak lanjut terbaru",
        group: "Menu Admin",
        href: "/admin",
        keywords: "beranda dashboard ikm ringkasan grafik",
        roles: ["SUPER_ADMIN", "OPERATOR", "PIMPINAN"],
        icon: <IconChart className="w-4 h-4" />,
      },
      {
        id: "admin-reports",
        label: "Pusat 6+ Laporan Resmi",
        description: "Pratinjau laporan, PDF gabungan Anev, dan ekspor Excel",
        group: "Menu Admin",
        href: "/admin/laporan",
        keywords: "laporan report pdf excel anev cetak",
        roles: ["SUPER_ADMIN", "OPERATOR", "PIMPINAN"],
        icon: <IconDocument className="w-4 h-4" />,
      },
      {
        id: "admin-units",
        label: "Unit Layanan, QR Code & Rapor PDF",
        description: "Kelola SIM, SKCK, SPKT, Reskrim, poster QR, dan rapor 1 halaman",
        group: "Menu Admin",
        href: "/admin/unit-layanan",
        keywords: "unit layanan qr poster kiosk sim skck spkt rapor scorecard",
        roles: ["SUPER_ADMIN", "OPERATOR", "PIMPINAN"],
        icon: <IconBuilding className="w-4 h-4" />,
      },
      {
        id: "admin-surveys",
        label: "Kuesioner Dinamis (SKM & SPAK)",
        description: "Susun pertanyaan, ubah skala, dan duplikasi kuesioner",
        group: "Menu Admin",
        href: "/admin/kuesioner",
        keywords: "kuesioner survey skm spak pertanyaan duplikasi",
        roles: ["SUPER_ADMIN", "OPERATOR"],
        icon: <IconClipboard className="w-4 h-4" />,
      },
      {
        id: "admin-periods",
        label: "Periode Survei",
        description: "Atur periode bulanan, triwulan, semester, dan target responden",
        group: "Menu Admin",
        href: "/admin/periode",
        keywords: "periode triwulan semester target aktif",
        roles: ["SUPER_ADMIN", "OPERATOR"],
        icon: <IconCalendar className="w-4 h-4" />,
      },
      {
        id: "admin-responses",
        label: "Data Responden & Moderasi",
        description: "Cari jawaban warga, filter tanggal, dan moderasi status valid",
        group: "Menu Admin",
        href: "/admin/responden",
        keywords: "responden jawaban moderasi spam valid kode bukti",
        roles: ["SUPER_ADMIN", "OPERATOR", "PIMPINAN"],
        icon: <IconDocument className="w-4 h-4" />,
      },
      {
        id: "admin-followups",
        label: "Kritik, Saran & Tindak Lanjut",
        description: "Tangani keluhan masyarakat dan catat realisasi perbaikan",
        group: "Menu Admin",
        href: "/admin/tindak-lanjut",
        keywords: "kritik saran pengaduan keluhan tindak lanjut action plan",
        roles: ["SUPER_ADMIN", "OPERATOR", "PIMPINAN"],
        icon: <IconInbox className="w-4 h-4" />,
      },
      {
        id: "admin-users",
        label: "Pengguna, Peran & Reset Sandi",
        description: "Kelola akun Super Admin, Operator, Pimpinan, dan antrean lupa sandi",
        group: "Menu Admin",
        href: "/admin/pengguna",
        keywords: "pengguna user akun role reset password sandi",
        roles: ["SUPER_ADMIN"],
        icon: <IconUsers className="w-4 h-4" />,
      },
      {
        id: "admin-audit",
        label: "Log Aktivitas (Audit Trail)",
        description: "Riwayat perubahan data, ekspor laporan, dan backup database",
        group: "Menu Admin",
        href: "/admin/log-aktivitas",
        keywords: "audit log aktivitas riwayat keamanan",
        roles: ["SUPER_ADMIN", "PIMPINAN"],
        icon: <IconShield className="w-4 h-4" />,
      },
      {
        id: "admin-settings",
        label: "Pengaturan Satker, Sandi & Backup JSON",
        description: "Kop surat PDF, logo instansi, ubah kata sandi, dan unduh backup",
        group: "Menu Admin",
        href: "/admin/pengaturan",
        keywords: "pengaturan satker logo kop surat pimpinan backup json ganti sandi",
        roles: ["SUPER_ADMIN", "OPERATOR", "PIMPINAN"],
        icon: <IconSettings className="w-4 h-4" />,
      },
    ];

    const reportItems: CommandItem[] = REPORT_CATALOG.map((rep) => ({
      id: `report-${rep.id}`,
      label: `Laporan 0${rep.number}: ${rep.shortTitle}`,
      description: rep.description,
      group: "Pusat 6+ Laporan",
      href: `/admin/laporan?tab=${rep.id}`,
      keywords: `laporan report 0${rep.number} ${rep.title.toLowerCase()} ${rep.shortTitle.toLowerCase()} ${rep.id}`,
      roles: ["SUPER_ADMIN", "OPERATOR", "PIMPINAN"],
      icon: <IconDocument className="w-4 h-4" />,
    }));

    const publicItems: CommandItem[] = [
      {
        id: "public-home",
        label: "Portal Survei Masyarakat",
        description: "Halaman beranda pemilihan unit layanan untuk responden",
        group: "Portal Publik",
        href: "/",
        keywords: "publik warga beranda survei",
        roles: ["SUPER_ADMIN", "OPERATOR", "PIMPINAN"],
        icon: <IconBuilding className="w-4 h-4" />,
      },
      {
        id: "public-ikm",
        label: "Publikasi Hasil IKM Terkini",
        description: "Halaman transparansi nilai IKM terbuka untuk masyarakat",
        group: "Portal Publik",
        href: "/hasil-ikm",
        keywords: "transparansi hasil ikm publik terbuka",
        roles: ["SUPER_ADMIN", "OPERATOR", "PIMPINAN"],
        icon: <IconChart className="w-4 h-4" />,
      },
      {
        id: "public-track",
        label: "Cek Status Tindak Lanjut Warga",
        description: "Lacak perkembangan saran/keluhan berdasarkan kode bukti",
        group: "Portal Publik",
        href: "/cek-status",
        keywords: "lacak cek status kode bukti esv",
        roles: ["SUPER_ADMIN", "OPERATOR", "PIMPINAN"],
        icon: <IconSearch className="w-4 h-4" />,
      },
    ];

    return [...adminMenu, ...reportItems, ...publicItems].filter((item) =>
      item.roles.includes(role)
    );
  }, [role]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems;
    return allItems.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.keywords.includes(q) ||
        item.group.toLowerCase().includes(q)
    );
  }, [allItems, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, open]);

  useEffect(() => {
    if (open) {
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setMounted(true);
      setClosing(false);
      setQuery("");
      setSelectedIndex(0);
      return;
    }

    if (!mounted) return;
    setClosing(true);
    const timer = window.setTimeout(() => {
      setMounted(false);
      setClosing(false);
      const prev = previousFocusRef.current;
      if (prev && document.contains(prev)) {
        prev.focus();
      }
      previousFocusRef.current = null;
    }, EXIT_DURATION_MS);

    return () => window.clearTimeout(timer);
  }, [open, mounted]);

  useEffect(() => {
    if (!mounted) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const raf = window.requestAnimationFrame(() => {
      if (open) inputRef.current?.focus();
    });

    return () => {
      window.cancelAnimationFrame(raf);
      document.body.style.overflow = prevOverflow;
    };
  }, [mounted, open]);

  if (!mounted) return null;

  function navigateTo(href: string) {
    onClose();
    router.push(href);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) =>
        filteredItems.length === 0 ? 0 : (prev + 1) % filteredItems.length
      );
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) =>
        filteredItems.length === 0
          ? 0
          : (prev - 1 + filteredItems.length) % filteredItems.length
      );
      return;
    }
    if (e.key === "Enter" && filteredItems[selectedIndex]) {
      e.preventDefault();
      navigateTo(filteredItems[selectedIndex].href);
    }
  }

  return (
    <div
      className={`fixed inset-0 z-50 flex items-start justify-center p-4 pt-[10vh] bg-[#10243E]/60 backdrop-blur-[2px] no-print ${
        closing ? "anim-backdrop-out pointer-events-none" : "anim-backdrop-in"
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="Lompat Cepat Menu dan Laporan"
      onClick={(e) => {
        if (e.target === e.currentTarget && !closing) onClose();
      }}
      onKeyDown={handleKeyDown}
    >
      <div
        className={`w-full max-w-xl bg-white rounded-lg border border-[#CBD5E1] shadow-xl overflow-hidden flex flex-col max-h-[75dvh] ${
          closing ? "anim-modal-out" : "anim-modal-in"
        }`}
      >
        <div className="px-4 py-3 border-b border-[#CBD5E1] flex items-center gap-3">
          <IconSearch className="w-5 h-5 text-[#475569] shrink-0" />
          <label htmlFor="admin-quick-search" className="sr-only">
            Cari menu atau laporan admin
          </label>
          <input
            ref={inputRef}
            id="admin-quick-search"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ketik nama menu atau laporan (misal: QR, Tren, Backup, Reset)..."
            className="flex-1 min-h-[40px] bg-transparent text-sm text-[#111827] placeholder:text-[#64748B] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pencarian cepat"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-md text-[#475569] hover:text-[#111827] hover:bg-[#F5F7FA] transition-colors cursor-pointer"
          >
            <IconClose className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-2 flex-1">
          {filteredItems.length === 0 ? (
            <div className="py-10 px-4 text-center space-y-1">
              <p className="text-sm font-semibold text-[#111827]">
                Tidak ada menu atau laporan yang cocok
              </p>
              <p className="text-xs text-[#475569]">
                Coba kata kunci lain seperti Laporan, Unit, Kuesioner, Responden, atau Backup.
              </p>
            </div>
          ) : (
            <ul role="listbox" aria-label="Hasil pencarian cepat" className="space-y-1">
              {filteredItems.map((item, idx) => {
                const active = idx === selectedIndex;
                return (
                  <li key={item.id} role="option" aria-selected={active}>
                    <button
                      type="button"
                      onMouseEnter={() => setSelectedIndex(idx)}
                      onClick={() => navigateTo(item.href)}
                      className={`w-full text-left px-3 py-2.5 rounded-md flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        active
                          ? "bg-[#10243E] text-white"
                          : "bg-white text-[#111827] hover:bg-[#F5F7FA]"
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 ${
                            active
                              ? "bg-[#1A365D] text-[#FBBF24]"
                              : "bg-[#EEF2F6] text-[#10243E]"
                          }`}
                        >
                          {item.icon}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold truncate">
                            {item.label}
                          </span>
                          <span
                            className={`block text-xs truncate ${
                              active ? "text-[#E2E8F0]" : "text-[#475569]"
                            }`}
                          >
                            {item.description}
                          </span>
                        </span>
                      </span>
                      <span
                        className={`shrink-0 text-[11px] font-semibold px-2 py-0.5 rounded ${
                          active
                            ? "bg-white/15 text-[#FBBF24]"
                            : "bg-[#F5F7FA] text-[#475569] border border-[#CBD5E1]"
                        }`}
                      >
                        {item.group}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="px-4 py-2.5 bg-[#F5F7FA] border-t border-[#CBD5E1] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#475569]">
          <span>Gunakan panah atas/bawah untuk memilih, Enter untuk membuka</span>
          <span>Esc untuk menutup</span>
        </div>
      </div>
    </div>
  );
}
