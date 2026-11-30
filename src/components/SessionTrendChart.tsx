"use client";

import React, { useId, useMemo, useState } from "react";
import { formatTimeMs } from "@/lib/cubeUtils";
import type { TrainingSession } from "@/types/cfop";

interface SessionTrendChartProps {
  sessions: TrainingSession[];
}

type MetricMode = "cleanRate" | "avgMs";

/**
 * Pure zero-dependency SVG chart inspired by ZTD Charts:
 * - Single core insight per view + dynamic thesis headline
 * - Single accent color (#34d399 for cleanRate, #facc15 for avgMs)
 * - Keyboard-accessible data points
 */
export function SessionTrendChart({ sessions }: SessionTrendChartProps) {
  const gradId = useId();
  const [metric, setMetric] = useState<MetricMode>("cleanRate");
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  // Oldest -> newest (up to last 14 sessions)
  const ordered = useMemo(() => {
    return [...sessions].slice(0, 14).reverse();
  }, [sessions]);

  const width = 640;
  const height = 168;
  const padLeft = 42;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 26;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const { points, yMin, yMax, thesis, accent } = useMemo(() => {
    const color = metric === "cleanRate" ? "#34d399" : "#facc15";
    if (ordered.length === 0) {
      return {
        points: [],
        yMin: 0,
        yMax: 100,
        thesis: "Conclua micro-sessões para visualizar sua curva de consistência.",
        accent: color,
      };
    }

    const values = ordered.map((s) =>
      metric === "cleanRate" ? s.cleanRate : s.avgMs
    );

    const minVal =
      metric === "cleanRate" ? 0 : Math.max(0, Math.min(...values) * 0.85);
    const maxVal =
      metric === "cleanRate"
        ? 100
        : Math.max(1000, Math.max(...values) * 1.12);
    const span = maxVal - minVal || 1;

    const pts = ordered.map((s, idx) => {
      const val = metric === "cleanRate" ? s.cleanRate : s.avgMs;
      const x =
        ordered.length === 1
          ? padLeft + innerW / 2
          : padLeft + (idx / (ordered.length - 1)) * innerW;
      const y = padTop + innerH - ((val - minVal) / span) * innerH;
      return { x, y, val, session: s };
    });

    let headline = "";
    if (ordered.length === 1) {
      headline =
        metric === "cleanRate"
          ? `Baseline inicial registrada: ${ordered[0].cleanRate}% de execuções sem pausas.`
          : `Tempo médio inicial registrado: ${formatTimeMs(ordered[0].avgMs)}.`;
    } else {
      const first = values[0];
      const latest = values[values.length - 1];
      const delta = latest - first;
      if (metric === "cleanRate") {
        const sign = delta >= 0 ? "+" : "";
        headline =
          delta >= 0
            ? `Taxa sem pausas subiu ${sign}${delta} pp desde a primeira sessão exibida (${latest}% atual).`
            : `Taxa sem pausas variou ${delta} pp (${latest}% na última sessão) — foque em Slow Turning.`;
      } else {
        const diffSec = ((latest - first) / 1000).toFixed(2);
        headline =
          delta <= 0
            ? `Tempo médio ficou ${Math.abs(Number(diffSec)).toFixed(2)}s mais rápido (${formatTimeMs(latest)} atual).`
            : `Tempo médio variou +${diffSec}s (${formatTimeMs(latest)} na última sessão).`;
      }
    }

    return {
      points: pts,
      yMin: minVal,
      yMax: maxVal,
      thesis: headline,
      accent: color,
    };
  }, [ordered, metric, innerW, innerH]);

  if (ordered.length === 0) return null;

  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");

  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`
      : "";

  const inspected =
    activeIdx !== null && points[activeIdx]
      ? points[activeIdx]
      : points[points.length - 1];

  const yTicks = [0, 0.5, 1].map((t) => {
    const val = yMin + t * (yMax - yMin);
    const y = padTop + innerH - t * innerH;
    const label =
      metric === "cleanRate" ? `${Math.round(val)}%` : `${(val / 1000).toFixed(1)}s`;
    return { y, label };
  });

  return (
    <section className="rounded-2xl border border-zinc-800/90 bg-zinc-950/80 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Tendência das Últimas {ordered.length} Sessões
          </span>
          <h3 className="mt-0.5 text-sm font-bold text-zinc-100">{thesis}</h3>
        </div>

        <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-900 p-1">
          <button
            type="button"
            onClick={() => setMetric("cleanRate")}
            className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              metric === "cleanRate"
                ? "bg-emerald-400/20 text-emerald-300"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            % Sem Pausas
          </button>
          <button
            type="button"
            onClick={() => setMetric("avgMs")}
            className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              metric === "avgMs"
                ? "bg-amber-400/20 text-amber-300"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Tempo Médio
          </button>
        </div>
      </div>

      <div className="mt-3">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-44 w-full overflow-visible"
          role="img"
          aria-label="Gráfico de tendência das sessões"
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={accent} stopOpacity="0.26" />
              <stop offset="100%" stopColor={accent} stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal hairline grid */}
          {yTicks.map((tick, idx) => (
            <g key={idx}>
              <line
                x1={padLeft}
                y1={tick.y}
                x2={width - padRight}
                y2={tick.y}
                stroke="#27272a"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              <text
                x={padLeft - 8}
                y={tick.y + 3.5}
                textAnchor="end"
                className="fill-zinc-500 font-mono text-[10px]"
              >
                {tick.label}
              </text>
            </g>
          ))}

          {/* Area & Line */}
          {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}
          {points.length > 1 && (
            <path
              d={linePath}
              fill="none"
              stroke={accent}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Interactive Points */}
          {points.map((p, idx) => {
            const isSelected = inspected?.session.id === p.session.id;
            return (
              <g key={p.session.id}>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isSelected ? 5.5 : 3.8}
                  fill={isSelected ? "#09090b" : accent}
                  stroke={accent}
                  strokeWidth={isSelected ? 2.5 : 1.5}
                  tabIndex={0}
                  role="button"
                  aria-label={`Sessão ${idx + 1}: ${
                    metric === "cleanRate"
                      ? `${p.session.cleanRate}% sem pausas`
                      : formatTimeMs(p.session.avgMs)
                  }`}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onFocus={() => setActiveIdx(idx)}
                  onClick={() => setActiveIdx(idx)}
                  className="cursor-pointer focus:outline-none"
                />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected point readout */}
      {inspected && (
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800/70 pt-2.5 text-xs text-zinc-400">
          <span>
            Ponto selecionado:{" "}
            <strong className="text-zinc-200">
              {new Date(inspected.session.date).toLocaleDateString("pt-BR")}
            </strong>{" "}
            · {inspected.session.totalReps} reps
          </span>
          <div className="flex items-center gap-3 font-mono tabular-nums">
            <span className="text-emerald-300">
              {inspected.session.cleanRate}% limpo
            </span>
            <span className="text-amber-300">
              {formatTimeMs(inspected.session.avgMs)}
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
