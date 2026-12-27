"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  formatMetricMs,
  formatSolveTime,
  getEffectiveTimeMs,
  type MetricValue,
} from "@/lib/timerUtils";
import {
  SOLVE_LIST_HEIGHT,
  SOLVE_ROW_HEIGHT,
  type ReversedSolveRow,
  type SolveSortKey,
  type SortDir,
} from "./types";

export const VirtualizedSolveList = React.memo(function VirtualizedSolveList({
  rows,
  latestSolveId,
  bestSingle,
  bestAvg1,
  bestAvg2,
  avg1Label,
  avg2Label,
  sortKey,
  sortDir,
  onToggleSort,
  onSelectSolve,
}: {
  rows: ReversedSolveRow[];
  latestSolveId: string | null;
  bestSingle: MetricValue;
  bestAvg1: MetricValue;
  bestAvg2: MetricValue;
  avg1Label: string;
  avg2Label: string;
  sortKey: SolveSortKey;
  sortDir: SortDir;
  onToggleSort: (key: SolveSortKey) => void;
  onSelectSolve: (id: string) => void;
}) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [scrollTop, setScrollTop] = useState(0);

  useEffect(() => {
    if (scrollRef.current && scrollRef.current.scrollTop < 120) {
      scrollRef.current.scrollTop = 0;
      setScrollTop(0);
    }
  }, [latestSolveId, sortKey, sortDir]);

  if (rows.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-800 py-8 text-center text-xs text-zinc-500">
        Nenhuma solve nesta sessão ainda.
      </div>
    );
  }

  const overscan = 8;
  const startIdx = Math.max(0, Math.floor(scrollTop / SOLVE_ROW_HEIGHT) - overscan);
  const visibleCount =
    Math.ceil(SOLVE_LIST_HEIGHT / SOLVE_ROW_HEIGHT) + overscan * 2;
  const endIdx = Math.min(rows.length, startIdx + visibleCount);
  const slice = rows.slice(startIdx, endIdx);

  const arrow = (key: SolveSortKey) =>
    sortKey === key ? (sortDir === "asc" ? " ↑" : " ↓") : "";

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-800/80 bg-zinc-950/60">
      <div className="grid grid-cols-[36px_1fr_1fr_1fr] border-b border-zinc-800 bg-zinc-950 px-1.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
        <button
          type="button"
          onClick={() => onToggleSort("index")}
          className={`cursor-pointer text-left hover:text-zinc-200 ${
            sortKey === "index" ? "text-amber-300" : ""
          }`}
        >
          #{arrow("index")}
        </button>
        <button
          type="button"
          onClick={() => onToggleSort("time")}
          className={`cursor-pointer text-right hover:text-zinc-200 ${
            sortKey === "time" ? "text-amber-300" : ""
          }`}
        >
          tempo{arrow("time")}
        </button>
        <button
          type="button"
          onClick={() => onToggleSort("avg1")}
          className={`cursor-pointer text-right hover:text-zinc-200 ${
            sortKey === "avg1" ? "text-amber-300" : ""
          }`}
        >
          {avg1Label}
          {arrow("avg1")}
        </button>
        <button
          type="button"
          onClick={() => onToggleSort("avg2")}
          className={`cursor-pointer text-right hover:text-zinc-200 ${
            sortKey === "avg2" ? "text-amber-300" : ""
          }`}
        >
          {avg2Label}
          {arrow("avg2")}
        </button>
      </div>
      <div
        ref={scrollRef}
        onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
        style={{
          height: `${Math.min(
            SOLVE_LIST_HEIGHT,
            rows.length * SOLVE_ROW_HEIGHT
          )}px`,
        }}
        className="overflow-y-auto font-mono text-[10.5px] tabular-nums"
      >
        <div
          style={{
            height: `${rows.length * SOLVE_ROW_HEIGHT}px`,
            position: "relative",
          }}
        >
          <div
            style={{ transform: `translateY(${startIdx * SOLVE_ROW_HEIGHT}px)` }}
            className="divide-y divide-zinc-800/50"
          >
            {slice.map(({ solve, number, avg1, avg2 }) => {
              const isBestSingle =
                typeof bestSingle === "number" &&
                getEffectiveTimeMs(solve) === bestSingle;
              const isBestAvg1 =
                typeof bestAvg1 === "number" && avg1 === bestAvg1;
              const isBestAvg2 =
                typeof bestAvg2 === "number" && avg2 === bestAvg2;

              return (
                <button
                  key={solve.id}
                  type="button"
                  onClick={() => onSelectSolve(solve.id)}
                  style={{ height: `${SOLVE_ROW_HEIGHT}px` }}
                  className={`grid w-full cursor-pointer grid-cols-[36px_1fr_1fr_1fr] items-center px-1.5 text-left transition ${
                    latestSolveId === solve.id
                      ? "bg-amber-400/10 hover:bg-amber-400/15"
                      : "hover:bg-zinc-900"
                  }`}
                >
                  <span className="flex items-center gap-0.5 text-zinc-500">
                    {number}
                    {solve.splits && solve.splits.length > 0 && (
                      <span
                        title={`${solve.splits.length} etapas`}
                        className="text-[9px] text-amber-400"
                      >
                        •
                      </span>
                    )}
                    {(solve.reconstruction?.trim() || solve.comment?.trim()) && (
                      <span
                        title="Possui reconstrução ou anotação"
                        className="text-[9px] text-sky-400"
                      >
                        ✎
                      </span>
                    )}
                  </span>
                  <span
                    className={`text-right font-bold ${
                      solve.penalty === "DNF"
                        ? "text-rose-400"
                        : isBestSingle
                          ? "text-emerald-400"
                          : solve.penalty === "+2"
                            ? "text-orange-400"
                            : "text-zinc-100"
                    }`}
                  >
                    {formatSolveTime(solve)}
                  </span>
                  <span
                    className={`text-right ${
                      avg1 === "DNF"
                        ? "text-rose-400"
                        : isBestAvg1
                          ? "font-bold text-amber-300"
                          : "text-zinc-300"
                    }`}
                  >
                    {formatMetricMs(avg1)}
                  </span>
                  <span
                    className={`text-right ${
                      avg2 === "DNF"
                        ? "text-rose-400"
                        : isBestAvg2
                          ? "font-bold text-amber-300"
                          : "text-zinc-400"
                    }`}
                  >
                    {formatMetricMs(avg2)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
});
