"use client";

import React, { useId, useMemo, useState } from "react";
import { formatClockMs, type TimerSeriesPoint } from "@/lib/timerUtils";

interface TimerTrendChartProps {
  series: TimerSeriesPoint[];
  title?: string;
}

type CurveMode = "single" | "ao5" | "ao12";

const MODE_CONFIG: Record<
  CurveMode,
  { label: string; color: string }
> = {
  single: { label: "Single", color: "#38bdf8" },
  ao5: { label: "Ao5", color: "#facc15" },
  ao12: { label: "Ao12", color: "#34d399" },
};

export const TimerTrendChart = React.memo(function TimerTrendChart({
  series,
  title = "Evolução dos Tempos",
}: TimerTrendChartProps) {
  const gradId = useId();
  const [mode, setMode] = useState<CurveMode>("single");
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  // Use last 60 valid points for clean SVG readability
  const sliced = useMemo(() => series.slice(-60), [series]);

  const width = 660;
  const height = 166;
  const padLeft = 44;
  const padRight = 16;
  const padTop = 16;
  const padBottom = 24;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const { points, yMin, yMax, thesis, accent } = useMemo(() => {
    const color = MODE_CONFIG[mode].color;
    const valid = sliced
      .map((pt) => {
        const val =
          mode === "single"
            ? pt.singleMs
            : mode === "ao5"
              ? pt.ao5Ms
              : pt.ao12Ms;
        return { pt, val };
      })
      .filter((x): x is { pt: TimerSeriesPoint; val: number } => x.val !== null);

    if (valid.length === 0) {
      return {
        points: [],
        yMin: 0,
        yMax: 20000,
        thesis:
          mode === "single"
            ? "Registre resoluções para acompanhar sua curva de evolução."
            : mode === "ao5"
              ? "Complete pelo menos 5 resoluções válidas para visualizar o Ao5."
              : "Complete pelo menos 12 resoluções válidas para visualizar o Ao12.",
        accent: color,
      };
    }

    const vals = valid.map((v) => v.val);
    const minVal = Math.max(0, Math.min(...vals) * 0.9);
    const maxVal = Math.max(minVal + 500, Math.max(...vals) * 1.08);
    const span = maxVal - minVal || 1;

    const pts = valid.map((item, idx) => {
      const x =
        valid.length === 1
          ? padLeft + innerW / 2
          : padLeft + (idx / (valid.length - 1)) * innerW;
      const y = padTop + innerH - ((item.val - minVal) / span) * innerH;
      return { x, y, val: item.val, pt: item.pt };
    });

    let headline = "";
    if (valid.length === 1) {
      headline = `${MODE_CONFIG[mode].label} inicial: ${formatClockMs(valid[0].val)}s.`;
    } else {
      const first = valid[0].val;
      const latest = valid[valid.length - 1].val;
      const deltaSec = (latest - first) / 1000;
      const sign = deltaSec > 0 ? "+" : "";
      headline =
        deltaSec <= 0
          ? `${MODE_CONFIG[mode].label} atual em ${formatClockMs(latest)}s (${deltaSec.toFixed(3)}s vs início da janela).`
          : `${MODE_CONFIG[mode].label} atual em ${formatClockMs(latest)}s (${sign}${deltaSec.toFixed(3)}s vs início da janela).`;
    }

    return {
      points: pts,
      yMin: minVal,
      yMax: maxVal,
      thesis: headline,
      accent: color,
    };
  }, [sliced, mode, innerW, innerH]);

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
    return { y, label: `${(val / 1000).toFixed(1)}s` };
  });

  return (
    <section className="rounded-2xl border border-zinc-800/90 bg-zinc-950/80 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            {title} (Últimas {Math.min(60, series.length)} solves)
          </span>
          <h3 className="mt-0.5 text-sm font-bold text-zinc-100">{thesis}</h3>
        </div>

        <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-900 p-1">
          {(["single", "ao5", "ao12"] as const).map((m) => {
            const active = mode === m;
            return (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m);
                  setActiveIdx(null);
                }}
                className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  active
                    ? "bg-zinc-800 text-zinc-50"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
                style={active ? { color: MODE_CONFIG[m].color } : undefined}
              >
                {MODE_CONFIG[m].label}
              </button>
            );
          })}
        </div>
      </div>

      {points.length === 0 ? (
        <div className="py-10 text-center text-xs text-zinc-500">
          {thesis}
        </div>
      ) : (
        <>
          <div className="mt-3">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="h-44 w-full overflow-visible"
              role="img"
              aria-label={`Gráfico de evolução ${MODE_CONFIG[mode].label}`}
            >
              <defs>
                <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={accent} stopOpacity="0.25" />
                  <stop offset="100%" stopColor={accent} stopOpacity="0.01" />
                </linearGradient>
              </defs>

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

              {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}
              {points.length > 1 && (
                <path
                  d={linePath}
                  fill="none"
                  stroke={accent}
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {points.map((p, idx) => {
                const isSelected = inspected?.pt.solveId === p.pt.solveId;
                return (
                  <circle
                    key={p.pt.solveId}
                    cx={p.x}
                    cy={p.y}
                    r={isSelected ? 5 : points.length > 30 ? 2.5 : 3.5}
                    fill={isSelected ? "#09090b" : accent}
                    stroke={accent}
                    strokeWidth={isSelected ? 2.2 : 1.2}
                    tabIndex={0}
                    role="button"
                    aria-label={`Solve #${p.pt.index}: ${formatClockMs(p.val)}s`}
                    onMouseEnter={() => setActiveIdx(idx)}
                    onFocus={() => setActiveIdx(idx)}
                    onClick={() => setActiveIdx(idx)}
                    className="cursor-pointer focus:outline-none"
                  />
                );
              })}
            </svg>
          </div>

          {inspected && (
            <div className="mt-1 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800/70 pt-2.5 text-xs text-zinc-400">
              <span className="font-mono tabular-nums text-zinc-200">
                Solve #{inspected.pt.index}
              </span>
              <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
                <span className="text-sky-300">
                  Single:{" "}
                  {inspected.pt.singleMs !== null
                    ? `${formatClockMs(inspected.pt.singleMs)}s`
                    : "DNF"}
                </span>
                {inspected.pt.ao5Ms !== null && (
                  <span className="text-amber-300">
                    Ao5: {formatClockMs(inspected.pt.ao5Ms)}s
                  </span>
                )}
                {inspected.pt.ao12Ms !== null && (
                  <span className="text-emerald-300">
                    Ao12: {formatClockMs(inspected.pt.ao12Ms)}s
                  </span>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
});
