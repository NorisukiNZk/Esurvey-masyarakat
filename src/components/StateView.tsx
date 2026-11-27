import React from "react";
import { IconAlert } from "@/components/Icons";

export function LoadingState({ message = "Memuat data..." }: { message?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-white border border-[#CBD5E1] rounded-lg p-8 flex flex-col items-center justify-center gap-3 text-center"
    >
      <div className="w-7 h-7 rounded-full border-2 border-[#CBD5E1] border-t-[#10243E] animate-spin" />
      <p className="text-sm font-medium text-[#475569]">{message}</p>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="bg-white border border-[#CBD5E1] rounded-lg p-8 text-center">
      <h3 className="text-base font-semibold text-[#111827]">{title}</h3>
      <p className="mt-1.5 text-sm text-[#475569] max-w-md mx-auto">{description}</p>
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  title = "Gagal memuat data",
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="bg-[#FEF2F2] border border-[#FECACA] rounded-lg p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
    >
      <div className="flex items-start gap-3">
        <IconAlert className="w-5 h-5 text-[#B91C1C] shrink-0 mt-0.5" />
        <div>
          <h3 className="text-sm font-semibold text-[#B91C1C]">{title}</h3>
          <p className="mt-1 text-sm text-[#7F1D1D]">{message}</p>
        </div>
      </div>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="min-h-[44px] px-4 py-2 rounded-md bg-white border border-[#B91C1C] text-[#B91C1C] text-sm font-semibold hover:bg-[#FEE2E2] transition-colors shrink-0 cursor-pointer"
        >
          Muat Ulang
        </button>
      ) : null}
    </div>
  );
}
