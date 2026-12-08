"use client";

import React, { useState } from "react";
import { formatDecimalId } from "@/pustaka/konstanta";

/* ============================================================
   1. Horizontal Ranking Chart (Komparasi Antar Unit Layanan)
   ============================================================ */
export interface HorizontalBarItem {
  id: string;
  code: string;
  label: string;
  score: number;
  sublabel?: string;
}

export function HorizontalRankingChart({
  items,
  barColor = "#10243E",
}: {
  items: HorizontalBarItem[];
  barColor?: string;
}) {
  if (items.length === 0) {
    return (
      <p className="text-sm text-[#475569] py-8 text-center">
        Belum ada data unit layanan untuk ditampilkan.
      </p>
    );
  }

  return (
    <div className="space-y-3.5" role="img" aria-label="Grafik perbandingan nilai IKM antar unit layanan">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-[#475569] pb-1 border-b border-[#EEF2F6]">
        <span>Skala IKM: 0 - 100</span>
        <div className="flex items-center gap-3">
          <span>Batas Mutu B: 76,61</span>
          <span>Batas Mutu A: 88,31</span>
        </div>
      </div>

      <ul className="space-y-3">
        {items.map((item) => {
          const clamped = Math.max(0, Math.min(100, item.score));
          return (
            <li key={item.id} className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <div className="min-w-0">
                  <span className="font-bold text-[#10243E]">{item.label}</span>
                  {item.sublabel ? (
                    <span className="ml-2 text-xs text-[#475569]">{item.sublabel}</span>
                  ) : null}
                </div>
                <span className="font-bold text-[#10243E] tabular-nums shrink-0">
                  {item.score > 0 ? formatDecimalId(item.score, 2) : "-"}
                </span>
              </div>
              <div className="relative h-6 w-full rounded bg-[#EEF2F6] overflow-hidden border border-[#CBD5E1]/70">
                {/* Penanda batas Mutu B (76.61) dan Mutu A (88.31) */}
                <div
                  aria-hidden="true"
                  className="absolute top-0 bottom-0 w-px bg-[#64748B]/60 z-10"
                  style={{ left: "76.61%" }}
                />
                <div
                  aria-hidden="true"
                  className="absolute top-0 bottom-0 w-px bg-[#065F46]/60 z-10"
                  style={{ left: "88.31%" }}
                />
                <div
                  className="h-full rounded-r transition-[width] duration-300 ease-out"
                  style={{
                    width: `${clamped}%`,
                    backgroundColor: barColor,
                  }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ============================================================
   2. Vertical Bar Chart (Analisis per Unsur Pelayanan U1 - U9)
   ============================================================ */
export interface VerticalBarItem {
  code: string;
  name: string;
  score: number;
  nrr: number;
  responseCount: number;
}

export function VerticalElementChart({ items }: { items: VerticalBarItem[] }) {
  const [activeCode, setActiveCode] = useState<string | null>(items[0]?.code ?? null);

  if (items.length === 0) {
    return (
      <p className="text-sm text-[#475569] py-8 text-center">
        Belum ada data unsur pelayanan untuk ditampilkan.
      </p>
    );
  }

  const minScore = Math.min(...items.map((i) => i.score));
  const selected = items.find((i) => i.code === activeCode) ?? items[0];

  const width = 680;
  const height = 250;
  const padLeft = 40;
  const padRight = 16;
  const padTop = 26;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const step = plotW / items.length;
  const barW = Math.min(44, Math.max(18, step * 0.56));

  const yPos = (val: number) => padTop + plotH - (Math.max(0, Math.min(100, val)) / 100) * plotH;

  return (
    <div className="space-y-3">
      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[460px] h-auto"
          role="img"
          aria-label="Grafik nilai konversi per unsur pelayanan"
        >
          {[0, 25, 50, 75, 100].map((tick) => {
            const y = yPos(tick);
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#E2E8F0"
                  strokeDasharray={tick === 0 ? undefined : "3 3"}
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="#475569"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {/* Garis referensi Mutu A (88.31) */}
          <line
            x1={padLeft}
            y1={yPos(88.31)}
            x2={width - padRight}
            y2={yPos(88.31)}
            stroke="#065F46"
            strokeWidth="1"
            strokeDasharray="4 3"
          />

          {items.map((item, idx) => {
            const cx = padLeft + idx * step + step / 2;
            const x = cx - barW / 2;
            const y = yPos(item.score);
            const h = Math.max(2, padTop + plotH - y);
            const isLowest = item.score === minScore;
            const isSelected = selected?.code === item.code;

            return (
              <g
                key={item.code}
                role="button"
                tabIndex={0}
                aria-label={`${item.code} ${item.name}: ${formatDecimalId(item.score, 2)}`}
                onClick={() => setActiveCode(item.code)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setActiveCode(item.code);
                  }
                }}
                className="cursor-pointer"
              >
                <rect
                  x={x}
                  y={y}
                  width={barW}
                  height={h}
                  rx={4}
                  fill={isLowest ? "#9A4A06" : "#10243E"}
                  opacity={isSelected ? 1 : 0.8}
                  className="transition-opacity duration-200"
                />
                <text
                  x={cx}
                  y={y - 6}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  fill={isLowest ? "#9A4A06" : "#10243E"}
                >
                  {formatDecimalId(item.score, 1)}
                </text>
                <text
                  x={cx}
                  y={height - 10}
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="700"
                  fill="#111827"
                >
                  {item.code}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {selected ? (
        <div
          key={selected.code}
          className="px-4 py-2.5 rounded-md bg-[#F5F7FA] border border-[#CBD5E1] flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm anim-panel-enter"
        >
          <span className="font-semibold text-[#111827]">
            <strong className="text-[#10243E] mr-1.5">{selected.code}</strong>
            {selected.name}
          </span>
          <span className="font-bold text-[#10243E] tabular-nums">
            Konversi {formatDecimalId(selected.score, 2)} | NRR {formatDecimalId(selected.nrr, 3)} (
            {selected.responseCount} responden)
          </span>
        </div>
      ) : null}
    </div>
  );
}

/* ============================================================
   3. Trend Line Chart (Pergerakan Nilai IKM Periodik)
   ============================================================ */
export interface TrendPointItem {
  label: string;
  ikmScore: number;
  respondentCount: number;
  deltaFromPrevious: number | null;
}

export function TrendLineChart({ points }: { points: TrendPointItem[] }) {
  const [activeIdx, setActiveIdx] = useState(Math.max(0, points.length - 1));

  if (points.length === 0) {
    return (
      <p className="text-sm text-[#475569] py-8 text-center">
        Belum cukup periode untuk membentuk grafik tren.
      </p>
    );
  }

  const safeIdx = Math.min(activeIdx, points.length - 1);
  const selected = points[safeIdx];

  const width = 640;
  const height = 240;
  const padLeft = 44;
  const padRight = 32;
  const padTop = 28;
  const padBottom = 38;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const minY = 50;
  const maxY = 100;
  const yPos = (val: number) => {
    const clamped = Math.max(minY, Math.min(maxY, val));
    return padTop + plotH - ((clamped - minY) / (maxY - minY)) * plotH;
  };
  const xPos = (idx: number) =>
    points.length === 1 ? padLeft + plotW / 2 : padLeft + (idx / (points.length - 1)) * plotW;

  const polylinePoints = points.map((p, i) => `${xPos(i)},${yPos(p.ikmScore)}`).join(" ");

  return (
    <div className="space-y-3">
      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[420px] h-auto"
          role="img"
          aria-label="Grafik tren pergerakan Nilai IKM per periode"
        >
          {[50, 65, 76.6, 88.3, 100].map((tick) => {
            const y = yPos(tick);
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke={tick === 88.3 ? "#A7F3D0" : "#E2E8F0"}
                  strokeDasharray="3 3"
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="#475569"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {points.length > 1 ? (
            <polyline
              fill="none"
              stroke="#10243E"
              strokeWidth="2.75"
              strokeLinejoin="round"
              strokeLinecap="round"
              points={polylinePoints}
            />
          ) : null}

          {points.map((pt, idx) => {
            const cx = xPos(idx);
            const cy = yPos(pt.ikmScore);
            const isSel = idx === safeIdx;
            return (
              <g
                key={pt.label}
                role="button"
                tabIndex={0}
                aria-label={`${pt.label}: IKM ${formatDecimalId(pt.ikmScore, 2)}`}
                onClick={() => setActiveIdx(idx)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setActiveIdx(idx);
                  }
                }}
                className="cursor-pointer"
              >
                <circle
                  cx={cx}
                  cy={cy}
                  r={isSel ? 7 : 5}
                  fill={isSel ? "#9A4A06" : "#FFFFFF"}
                  stroke="#10243E"
                  strokeWidth="2.5"
                  className="transition-all duration-200"
                />
                <text
                  x={cx}
                  y={cy - 12}
                  textAnchor="middle"
                  fontSize="11.5"
                  fontWeight="700"
                  fill="#10243E"
                >
                  {formatDecimalId(pt.ikmScore, 2)}
                </text>
                <text
                  x={cx}
                  y={height - 12}
                  textAnchor="middle"
                  fontSize="11.5"
                  fontWeight={isSel ? "700" : "500"}
                  fill="#111827"
                >
                  {pt.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {selected ? (
        <div
          key={selected.label}
          className="px-4 py-2.5 rounded-md bg-[#F5F7FA] border border-[#CBD5E1] flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm anim-panel-enter"
        >
          <span className="font-bold text-[#10243E]">{selected.label}</span>
          <span className="text-[#111827] font-semibold tabular-nums">
            IKM {formatDecimalId(selected.ikmScore, 2)} | {selected.respondentCount} responden
            {selected.deltaFromPrevious !== null
              ? ` | Perubahan ${selected.deltaFromPrevious >= 0 ? "+" : ""}${formatDecimalId(
                  selected.deltaFromPrevious,
                  2
                )} poin`
              : " | Periode dasar"}
          </span>
        </div>
      ) : null}
    </div>
  );
}
