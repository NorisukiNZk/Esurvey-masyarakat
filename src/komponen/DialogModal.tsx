"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { IconClose } from "@/komponen/Ikon";

interface ModalProps {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  maxWidthClass?: string;
  children: React.ReactNode;
}

const EXIT_DURATION_MS = 165;

export function Modal({
  open,
  title,
  description,
  onClose,
  maxWidthClass = "max-w-xl",
  children,
}: ModalProps) {
  const titleId = useId();
  const [mounted, setMounted] = useState(open);
  const [closing, setClosing] = useState(false);

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  // Simpan snapshot terakhir agar isi dialog tidak berkedip kosong selama animasi tutup 165ms
  const snapshotRef = useRef<{
    title: string;
    description?: string;
    maxWidthClass: string;
    children: React.ReactNode;
  }>({ title, description, maxWidthClass, children });

  if (open) {
    snapshotRef.current = { title, description, maxWidthClass, children };
  }

  useEffect(() => {
    if (open) {
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setMounted(true);
      setClosing(false);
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

    const focusTimer = window.requestAnimationFrame(() => {
      if (open && dialogRef.current && !dialogRef.current.contains(document.activeElement)) {
        dialogRef.current.focus();
      }
    });

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKey);

    return () => {
      window.cancelAnimationFrame(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [mounted, open, onClose]);

  if (!mounted) return null;

  const display = open ? { title, description, maxWidthClass, children } : snapshotRef.current;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#10243E]/60 backdrop-blur-[2px] ${
        closing ? "anim-backdrop-out pointer-events-none" : "anim-backdrop-in"
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(e) => {
        if (e.target === e.currentTarget && !closing) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className={`w-full ${display.maxWidthClass} max-h-[90dvh] flex flex-col bg-white rounded-lg border border-[#CBD5E1] shadow-xl outline-none ${
          closing ? "anim-modal-out" : "anim-modal-in"
        }`}
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[#CBD5E1]">
          <div>
            <h2 id={titleId} className="text-lg font-bold text-[#10243E]">
              {display.title}
            </h2>
            {display.description ? (
              <p className="mt-0.5 text-sm text-[#475569]">{display.description}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="min-h-[44px] min-w-[44px] -mt-1 -mr-2 flex items-center justify-center rounded-md text-[#475569] hover:text-[#111827] hover:bg-[#F5F7FA] transition-colors cursor-pointer"
          >
            <IconClose className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto">{display.children}</div>
      </div>
    </div>
  );
}
