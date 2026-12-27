"use client";

import React from "react";
import { Check } from "lucide-react";
import type { CaseStatus, ScdbCase, ScdbCaseOverride } from "@/types/cfop";
import type { GrimoireGroup } from "@/lib/grimoireStructure";
import { MultiPuzzleDiagram } from "../MultiPuzzleDiagram";

interface GrimoireGroupCardProps {
  group: GrimoireGroup;
  getStatus: (scdbCase: ScdbCase) => CaseStatus;
  getReviewNeeded?: (scdbCase: ScdbCase) => boolean;
  onOpenGroup: (group: GrimoireGroup) => void;
  onToggleGroupLearned: (group: GrimoireGroup) => void;
  scdbOverrides?: Record<string, ScdbCaseOverride>;
}

export const GrimoireGroupCard = React.memo(function GrimoireGroupCard({
  group,
  getStatus,
  getReviewNeeded,
  onOpenGroup,
  onToggleGroupLearned,
}: GrimoireGroupCardProps) {
  const totalInGroup = group.cases.length;
  let learnedCount = 0;
  let activeCount = 0; // learning or reviewing
  let reviewDueCount = 0;

  for (const c of group.cases) {
    const st = getStatus(c);
    if (st === "dominado") learnedCount += 1;
    else if (st === "aprendendo" || st === "revisando") activeCount += 1;
    if (getReviewNeeded?.(c)) reviewDueCount += 1;
  }

  const isComplete = totalInGroup > 0 && learnedCount === totalInGroup;
  const pct = totalInGroup > 0 ? Math.round((learnedCount / totalInGroup) * 100) : 0;
  const diagCount = group.representativeCases.length;
  const diagSize = diagCount >= 3 ? 52 : diagCount === 2 ? 62 : 76;

  return (
    <article
      onClick={() => onOpenGroup(group)}
      className={`group flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border-2 bg-[#101014] transition-all duration-150 hover:-translate-y-0.5 ${
        isComplete
          ? "border-emerald-500/80 ring-2 ring-emerald-500/15"
          : activeCount > 0
            ? "border-amber-400/50 hover:border-amber-400/80"
            : "border-zinc-800 hover:border-zinc-600"
      }`}
    >
      {/* Top Row: Circular Check + Category Pill + Count */}
      <div className="flex items-center justify-between gap-2 px-2 pt-1.5 lg:px-3.5 lg:pt-3">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleGroupLearned(group);
          }}
          title={
            isComplete
              ? `Desmarcar grupo ${group.badge}`
              : `Marcar todo o grupo ${group.badge} como Dominado`
          }
          aria-label={
            isComplete
              ? `Desmarcar grupo ${group.title}`
              : `Marcar grupo ${group.title} como dominado`
          }
          className="flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-full lg:min-h-7 lg:min-w-7"
        >
          <span
            className={`flex h-6 w-6 items-center justify-center rounded-full border-2 transition ${
              isComplete
                ? "border-emerald-500 bg-emerald-500 text-zinc-950"
                : activeCount > 0
                  ? "border-amber-400 bg-amber-400/15 text-amber-300"
                  : "border-zinc-600 bg-zinc-950 text-transparent hover:border-zinc-400"
            }`}
          >
            <Check className="h-3.5 w-3.5 stroke-[3]" />
          </span>
        </button>

        <div className="flex min-w-0 items-center gap-1.5 pr-1.5 lg:pr-0">
          {reviewDueCount > 0 && (
            <span className="shrink-0 rounded-md border border-amber-400/40 bg-amber-400/15 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-amber-200 whitespace-nowrap">
              Revisar ({reviewDueCount})
            </span>
          )}
          <span className="truncate rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-[10px] font-semibold text-zinc-300">
            {group.category}
          </span>
          <span className="shrink-0 font-mono text-[10px] tabular-nums text-zinc-500">
            {totalInGroup}c
          </span>
        </div>
      </div>

      {/* Middle Row: Representative Puzzle Diagrams */}
      <div className="flex min-h-[104px] flex-wrap items-center justify-center gap-2 px-3 py-3">
        {group.representativeCases.map((rep) => (
          <MultiPuzzleDiagram
            key={rep.id}
            visual={rep.visual}
            code={rep.code}
            model={rep.model}
            setId={rep.setId}
            setup={rep.setup}
            standardAlg={rep.standardAlg}
            size={diagSize}
          />
        ))}
      </div>

      {/* Progress Hairline */}
      <div className="h-1 w-full bg-zinc-800/90">
        <div
          className={`h-full transition-all duration-300 ${
            isComplete ? "bg-emerald-500" : "bg-amber-400"
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Bottom Row: Bold Badge + Title + X/Y Counter */}
      <div className="flex items-stretch border-t border-zinc-800/90 bg-zinc-950/90">
        <div className="flex min-w-[44px] shrink-0 items-center justify-center bg-zinc-900 px-2 font-mono text-sm font-extrabold text-amber-300">
          {group.badge}
        </div>
        <div className="flex min-w-0 flex-1 items-center justify-between gap-2 px-3 py-2">
          <span className="line-clamp-2 text-xs font-semibold leading-tight text-zinc-200">
            {group.title}
          </span>
          <span
            className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[11px] font-bold tabular-nums ${
              isComplete
                ? "bg-emerald-500/20 text-emerald-300"
                : "bg-zinc-900 text-zinc-400"
            }`}
          >
            {learnedCount}/{totalInGroup}
          </span>
        </div>
      </div>
    </article>
  );
});
