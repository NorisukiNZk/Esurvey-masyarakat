"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { SessionPayload } from "@/pustaka/autentikasi/jwt";
import { ROLE_LABELS } from "@/pustaka/konstanta";
import { BrandMark } from "@/komponen/LogoSatker";
import { ToastProvider } from "@/komponen/NotifikasiToast";
import { PaletPerintahAdmin } from "@/komponen/PaletPerintahAdmin";
import {
  IconBuilding,
  IconCalendar,
  IconChart,
  IconClipboard,
  IconClose,
  IconDocument,
  IconInbox,
  IconLogout,
  IconMenu,
  IconSearch,
  IconSettings,
  IconShield,
  IconUsers,
} from "@/komponen/Ikon";

interface AdminNavBadges {
  pendingFollowUps: number;
  pendingResetRequests: number;
  activePeriodExpired: boolean;
}

interface AdminShellProps {
  session: SessionPayload;
  namaSatker: string;
  logoPath?: string | null;
  badges?: AdminNavBadges;
  children: React.ReactNode;
}

interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
  roles: SessionPayload["role"][];
  badgeText?: string;
  badgeTone?: "gold" | "alert";
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const DRAWER_EXIT_MS = 175;

export function AdminShell({
  session,
  namaSatker,
  logoPath,
  badges,
  children,
}: AdminShellProps) {
  const pathname = usePathname() ?? "";
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [drawerMounted, setDrawerMounted] = useState(false);
  const [drawerClosing, setDrawerClosing] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const menuButtonRef = useRef<HTMLButtonElement | null>(null);

  const pendingFollowUps = badges?.pendingFollowUps ?? 0;
  const pendingResetRequests =
    session.role === "SUPER_ADMIN" ? (badges?.pendingResetRequests ?? 0) : 0;
  const activePeriodExpired =
    session.role !== "PIMPINAN" ? Boolean(badges?.activePeriodExpired) : false;
  const totalMobileBadge =
    pendingFollowUps + pendingResetRequests + (activePeriodExpired ? 1 : 0);

  const closeMobileMenu = useCallback(() => {
    setMobileMenuOpen(false);
  }, []);

  useEffect(() => {
    document.documentElement.removeAttribute("data-text-scale");
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  // Pintasan global Ctrl+K / Cmd+K untuk melompat cepat ke menu atau 7 laporan
  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onGlobalKey);
    return () => window.removeEventListener("keydown", onGlobalKey);
  }, []);

  // Siklus mount/unmount drawer mobile agar animasi slide-in & slide-out berjalan mulus
  useEffect(() => {
    if (mobileMenuOpen) {
      setDrawerMounted(true);
      setDrawerClosing(false);
      return;
    }

    if (!drawerMounted) return;
    setDrawerClosing(true);
    const timer = window.setTimeout(() => {
      setDrawerMounted(false);
      setDrawerClosing(false);
      menuButtonRef.current?.focus();
    }, DRAWER_EXIT_MS);

    return () => window.clearTimeout(timer);
  }, [mobileMenuOpen, drawerMounted]);

  useEffect(() => {
    if (!drawerMounted) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && mobileMenuOpen) closeMobileMenu();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [drawerMounted, mobileMenuOpen, closeMobileMenu]);

  const groups: NavGroup[] = [
    {
      title: "Evaluasi & Laporan",
      items: [
        {
          href: "/admin",
          label: "Dashboard Eksekutif",
          icon: <IconChart className="w-5 h-5" />,
          roles: ["SUPER_ADMIN", "OPERATOR", "PIMPINAN"],
        },
        {
          href: "/admin/laporan",
          label: "Pusat 6+ Laporan",
          icon: <IconDocument className="w-5 h-5" />,
          roles: ["SUPER_ADMIN", "OPERATOR", "PIMPINAN"],
        },
      ],
    },
    {
      title: "Operasional Survei",
      items: [
        {
          href: "/admin/unit-layanan",
          label: "Unit Layanan & QR",
          icon: <IconBuilding className="w-5 h-5" />,
          roles: ["SUPER_ADMIN", "OPERATOR", "PIMPINAN"],
        },
        {
          href: "/admin/kuesioner",
          label: "Kuesioner Dinamis",
          icon: <IconClipboard className="w-5 h-5" />,
          roles: ["SUPER_ADMIN", "OPERATOR"],
        },
        {
          href: "/admin/periode",
          label: "Periode Survei",
          icon: <IconCalendar className="w-5 h-5" />,
          roles: ["SUPER_ADMIN", "OPERATOR"],
          badgeText: activePeriodExpired ? "Lewat" : undefined,
          badgeTone: "alert",
        },
        {
          href: "/admin/responden",
          label: "Data Responden",
          icon: <IconDocument className="w-5 h-5" />,
          roles: ["SUPER_ADMIN", "OPERATOR", "PIMPINAN"],
        },
        {
          href: "/admin/tindak-lanjut",
          label: "Kritik & Tindak Lanjut",
          icon: <IconInbox className="w-5 h-5" />,
          roles: ["SUPER_ADMIN", "OPERATOR", "PIMPINAN"],
          badgeText:
            pendingFollowUps > 0
              ? pendingFollowUps > 99
                ? "99+"
                : String(pendingFollowUps)
              : undefined,
          badgeTone: "gold",
        },
      ],
    },
    {
      title: "Sistem & Satker",
      items: [
        {
          href: "/admin/pengguna",
          label: "Pengguna & Peran",
          icon: <IconUsers className="w-5 h-5" />,
          roles: ["SUPER_ADMIN"],
          badgeText: pendingResetRequests > 0 ? String(pendingResetRequests) : undefined,
          badgeTone: "alert",
        },
        {
          href: "/admin/log-aktivitas",
          label: "Audit Log",
          icon: <IconShield className="w-5 h-5" />,
          roles: ["SUPER_ADMIN", "PIMPINAN"],
        },
        {
          href: "/admin/pengaturan",
          label: "Pengaturan Satker",
          icon: <IconSettings className="w-5 h-5" />,
          roles: ["SUPER_ADMIN", "OPERATOR", "PIMPINAN"],
        },
      ],
    },
  ];

  const visibleGroups = groups
    .map((g) => ({
      ...g,
      items: g.items.filter((item) => item.roles.includes(session.role)),
    }))
    .filter((g) => g.items.length > 0);

  const activeNavLabel =
    visibleGroups
      .flatMap((g) => g.items)
      .find((item) => (item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href)))
      ?.label ?? "Admin Panel";

  async function handleLogout() {
    setLoggingOut(true);
    await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
    window.location.assign("/admin/masuk");
  }

  function isActiveLink(href: string) {
    if (href === "/admin") return pathname === "/admin";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  function renderNavContent(showCloseButton: boolean) {
    return (
      <div className="flex flex-col h-full bg-[#10243E] text-white">
        <div className="px-4 py-3.5 border-b border-white/15 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <BrandMark logoPath={logoPath} namaSatker={namaSatker} size="sm" />
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-[#FBBF24]">E-SURVEY POLRI</p>
              <p className="text-sm font-bold text-white truncate">{namaSatker}</p>
            </div>
          </div>
          {showCloseButton ? (
            <button
              type="button"
              onClick={closeMobileMenu}
              aria-label="Tutup menu navigasi"
              className="focus-on-dark shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-md text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <IconClose className="w-5 h-5" />
            </button>
          ) : null}
        </div>

        <nav aria-label="Menu Admin" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {showCloseButton ? (
            <button
              type="button"
              onClick={() => {
                closeMobileMenu();
                setPaletteOpen(true);
              }}
              className="focus-on-dark w-full flex items-center justify-between gap-2 min-h-[44px] px-3 py-2 rounded-md border border-white/25 bg-white/5 text-sm font-semibold text-[#E2E8F0] hover:bg-white/10 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <IconSearch className="w-4 h-4 text-[#FBBF24]" />
                <span>Cari Menu / Laporan</span>
              </span>
            </button>
          ) : null}

          {visibleGroups.map((group) => (
            <div key={group.title}>
              <p className="px-3 mb-1.5 text-[11px] font-semibold text-[#E2E8F0]/75">
                {group.title}
              </p>
              <ul className="space-y-1">
                {group.items.map((item) => {
                  const active = isActiveLink(item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className={`focus-on-dark flex items-center justify-between gap-2 min-h-[44px] px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                          active
                            ? "bg-[#1A365D] text-white border-l-[3px] border-[#FBBF24] pl-[9px] font-semibold"
                            : "text-[#E2E8F0] hover:bg-white/10 hover:text-white"
                        }`}
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <span className={active ? "text-[#FBBF24]" : "text-[#E2E8F0]"}>
                            {item.icon}
                          </span>
                          <span className="truncate">{item.label}</span>
                        </span>
                        {item.badgeText ? (
                          <span
                            className={`shrink-0 inline-flex items-center justify-center min-w-[22px] px-1.5 py-0.5 rounded text-[11px] font-bold tabular-nums ${
                              item.badgeTone === "alert"
                                ? "bg-[#FEE2E2] text-[#991B1B]"
                                : "bg-[#FBBF24] text-[#10243E]"
                            }`}
                          >
                            {item.badgeText}
                          </span>
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-white/15 space-y-2">
          <div className="px-3 py-2.5 rounded-md bg-white/5 border border-white/10">
            <p className="text-sm font-semibold text-white truncate">{session.name}</p>
            <p className="text-xs text-[#E2E8F0]">{ROLE_LABELS[session.role]}</p>
          </div>
          <div className="flex gap-2">
            <Link
              href="/"
              className="focus-on-dark flex-1 inline-flex items-center justify-center min-h-[44px] px-3 py-2 rounded-md border border-white/25 text-xs font-semibold text-[#E2E8F0] hover:bg-white/10 transition-colors"
            >
              Portal Publik
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="focus-on-dark inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 py-2 rounded-md bg-white/10 text-xs font-semibold text-white hover:bg-[#B91C1C] transition-colors cursor-pointer disabled:opacity-60"
            >
              <IconLogout className="w-4 h-4" />
              Keluar
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <ToastProvider>
      <div className="min-h-dvh flex flex-col lg:flex-row bg-[#F5F7FA]">
        {/* Sidebar Desktop */}
        <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-dvh no-print">
          {renderNavContent(false)}
        </aside>

        {/* Header Mobile & Tablet */}
        <header className="lg:hidden sticky top-0 z-30 bg-[#10243E] text-white border-b-[3px] border-[#FBBF24] px-4 py-2.5 flex items-center justify-between gap-2.5 no-print">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <BrandMark logoPath={logoPath} namaSatker={namaSatker} size="sm" />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[#FBBF24] truncate">{namaSatker}</p>
              <p className="text-sm font-bold text-white leading-tight truncate">
                {activeNavLabel}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Cari menu atau laporan cepat"
              className="focus-on-dark min-h-[44px] min-w-[44px] flex items-center justify-center rounded-md border border-white/30 text-white hover:bg-[#1A365D] transition-colors cursor-pointer"
            >
              <IconSearch className="w-4 h-4" />
            </button>
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-expanded={mobileMenuOpen}
              aria-label="Buka menu navigasi"
              className="focus-on-dark shrink-0 inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-md border border-white/30 text-sm font-semibold text-white hover:bg-[#1A365D] transition-colors cursor-pointer"
            >
              <IconMenu className="w-5 h-5" />
              <span>Menu</span>
              {totalMobileBadge > 0 ? (
                <span className="inline-flex items-center justify-center min-w-[20px] px-1.5 py-0.5 rounded bg-[#FBBF24] text-[#10243E] text-[11px] font-bold tabular-nums">
                  {totalMobileBadge > 99 ? "99+" : totalMobileBadge}
                </span>
              ) : null}
            </button>
          </div>
        </header>

        {/* Drawer Mobile & Tablet dengan animasi slide masuk dan keluar */}
        {drawerMounted ? (
          <div
            className="lg:hidden fixed inset-0 z-50 flex no-print"
            role="dialog"
            aria-modal="true"
            aria-label="Navigasi Admin"
          >
            <div
              className={`fixed inset-0 bg-[#10243E]/60 backdrop-blur-[2px] ${
                drawerClosing ? "anim-backdrop-out pointer-events-none" : "anim-backdrop-in"
              }`}
              onClick={() => {
                if (!drawerClosing) closeMobileMenu();
              }}
            />
            <div
              className={`relative w-72 max-w-[85vw] h-full shadow-xl flex flex-col ${
                drawerClosing ? "anim-drawer-out" : "anim-drawer-in"
              }`}
            >
              {renderNavContent(true)}
            </div>
          </div>
        ) : null}

        {/* Area Konten Utama dengan Top Context Bar Desktop */}
        <div className="flex-1 min-w-0 flex flex-col">
          <div className="hidden lg:flex items-center justify-between gap-4 bg-white border-b border-[#CBD5E1] px-8 py-3 no-print">
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[#475569] truncate">{namaSatker}</span>
              <span aria-hidden="true" className="text-[#CBD5E1]">
                /
              </span>
              <span className="font-bold text-[#10243E] shrink-0">{activeNavLabel}</span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="inline-flex items-center gap-2 min-h-[40px] px-3 py-1.5 rounded-md border border-[#CBD5E1] bg-[#F5F7FA] text-xs font-semibold text-[#475569] hover:border-[#10243E] hover:text-[#10243E] transition-colors cursor-pointer"
                title="Buka pencarian cepat menu dan laporan (Ctrl+K)"
              >
                <IconSearch className="w-4 h-4" />
                <span>Cari Menu</span>
                <kbd className="px-1.5 py-0.5 rounded bg-white border border-[#CBD5E1] text-[10px] font-bold text-[#10243E]">
                  Ctrl+K
                </kbd>
              </button>
              <span className="text-xs font-semibold text-[#475569]">
                {session.name} ({ROLE_LABELS[session.role]})
              </span>
              {pathname !== "/admin/laporan" ? (
                <Link
                  href="/admin/laporan"
                  className="inline-flex items-center min-h-[40px] px-3.5 py-1.5 rounded-md bg-[#10243E] text-white text-xs font-semibold hover:bg-[#1A365D] transition-colors"
                >
                  Buka 6+ Laporan
                </Link>
              ) : null}
            </div>
          </div>

          <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-7">
            {children}
          </main>

          <footer className="border-t border-[#CBD5E1] bg-white px-4 sm:px-6 lg:px-8 py-3.5 text-xs text-[#475569] no-print">
            <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
              <span>E-Survey Polri ({namaSatker})</span>
              <span>Standar SKM PermenPANRB No. 14 Tahun 2017</span>
            </div>
          </footer>
        </div>

        <PaletPerintahAdmin
          open={paletteOpen}
          onClose={() => setPaletteOpen(false)}
          role={session.role}
        />
      </div>
    </ToastProvider>
  );
}
