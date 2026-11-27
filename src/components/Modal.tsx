"use client";

import React, { useEffect } from "react";
import { IconClose } from "@/components/Icons";

interface ModalProps {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  maxWidthClass?: string;
  children: React.ReactNode;
}

export function Modal({
  open,
  title,
  description,
  onClose,
  maxWidthClass = "max-w-xl",
  children,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#10243E]/60"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${maxWidthClass} max-h-[90dvh] flex flex-col bg-white rounded-lg border border-[#CBD5E1] shadow-xl`}
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[#CBD5E1]">
          <div>
            <h2 id="modal-title" className="text-lg font-bold text-[#10243E]">
              {title}
            </h2>
            {description ? (
              <p className="mt-0.5 text-sm text-[#475569]">{description}</p>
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
        <div className="p-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
