"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { IconAlert, IconCheck, IconClose, IconInfo } from "@/komponen/Ikon";

export type ToastTone = "success" | "info" | "error";

export interface ToastInput {
  title: string;
  description?: string;
  tone?: ToastTone;
  durationMs?: number;
}

interface ToastItem extends ToastInput {
  id: string;
  tone: ToastTone;
  closing: boolean;
}

interface ToastContextValue {
  showToast: (input: ToastInput) => void;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue>({
  showToast: () => {},
  dismissToast: () => {},
});

const DEFAULT_DURATION_MS = 4500;
const EXIT_DURATION_MS = 165;

export function useToast() {
  return useContext(ToastContext);
}

const TONE_STYLES: Record<
  ToastTone,
  { border: string; stripe: string; iconBox: string; title: string }
> = {
  success: {
    border: "border-[#A7F3D0]",
    stripe: "border-l-[#065F46]",
    iconBox: "bg-[#ECFDF5] text-[#065F46]",
    title: "text-[#065F46]",
  },
  error: {
    border: "border-[#FECACA]",
    stripe: "border-l-[#B91C1C]",
    iconBox: "bg-[#FEF2F2] text-[#B91C1C]",
    title: "text-[#991B1B]",
  },
  info: {
    border: "border-[#CBD5E1]",
    stripe: "border-l-[#10243E]",
    iconBox: "bg-[#EEF2F6] text-[#10243E]",
    title: "text-[#10243E]",
  },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, number>>(new Map());

  const clearTimer = useCallback((id: string) => {
    const existing = timersRef.current.get(id);
    if (existing) {
      window.clearTimeout(existing);
      timersRef.current.delete(id);
    }
  }, []);

  const dismissToast = useCallback(
    (id: string) => {
      clearTimer(id);
      setToasts((prev) =>
        prev.map((item) => (item.id === id ? { ...item, closing: true } : item))
      );
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, EXIT_DURATION_MS);
    },
    [clearTimer]
  );

  const scheduleDismiss = useCallback(
    (id: string, durationMs: number) => {
      clearTimer(id);
      const timer = window.setTimeout(() => {
        dismissToast(id);
      }, durationMs);
      timersRef.current.set(id, timer);
    },
    [clearTimer, dismissToast]
  );

  const showToast = useCallback(
    (input: ToastInput) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const tone: ToastTone = input.tone ?? "success";
      const durationMs = input.durationMs ?? DEFAULT_DURATION_MS;

      setToasts((prev) => {
        const next = [...prev.slice(-2), { ...input, id, tone, closing: false }];
        return next;
      });
      scheduleDismiss(id, durationMs);
    },
    [scheduleDismiss]
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      timers.clear();
    };
  }, []);

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}

      {toasts.length > 0 ? (
        <div
          aria-label="Notifikasi sistem"
          className="fixed bottom-4 right-4 left-4 sm:left-auto sm:w-[390px] z-[60] pointer-events-none flex flex-col gap-2.5 no-print"
        >
          {toasts.map((toast) => {
            const style = TONE_STYLES[toast.tone];
            return (
              <div
                key={toast.id}
                role={toast.tone === "error" ? "alert" : "status"}
                aria-live={toast.tone === "error" ? "assertive" : "polite"}
                onMouseEnter={() => clearTimer(toast.id)}
                onMouseLeave={() =>
                  scheduleDismiss(toast.id, toast.durationMs ?? DEFAULT_DURATION_MS)
                }
                className={`pointer-events-auto bg-white border ${style.border} border-l-4 ${style.stripe} rounded-lg shadow-lg p-3.5 flex items-start gap-3 ${
                  toast.closing ? "anim-toast-out" : "anim-toast-in"
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 mt-0.5 ${style.iconBox}`}
                >
                  {toast.tone === "success" ? (
                    <IconCheck className="w-4 h-4 anim-pop-once" />
                  ) : toast.tone === "error" ? (
                    <IconAlert className="w-4 h-4" />
                  ) : (
                    <IconInfo className="w-4 h-4" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className={`text-sm font-bold leading-snug ${style.title}`}>{toast.title}</p>
                  {toast.description ? (
                    <p className="mt-0.5 text-xs text-[#475569] leading-relaxed">
                      {toast.description}
                    </p>
                  ) : null}
                </div>

                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  aria-label="Tutup notifikasi"
                  className="shrink-0 min-h-[44px] min-w-[44px] -mt-2 -mr-2 flex items-center justify-center rounded-md text-[#475569] hover:text-[#111827] hover:bg-[#F5F7FA] transition-colors cursor-pointer"
                >
                  <IconClose className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      ) : null}
    </ToastContext.Provider>
  );
}
