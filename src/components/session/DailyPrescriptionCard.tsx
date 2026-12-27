"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Play,
  Sparkles,
} from "lucide-react";
import type {
  DailyPrescription,
  DailyPrescriptionBlock,
} from "@/lib/dailyPrescription";

interface DailyPrescriptionCardProps {
  prescription: DailyPrescription;
  completedBlockIds?: string[];
  onLaunchBlock: (block: DailyPrescriptionBlock) => void;
  onOpenMethodGuide: () => void;
}

export const DailyPrescriptionCard = React.memo(function DailyPrescriptionCard({
  prescription,
  completedBlockIds = [],
  onLaunchBlock,
  onOpenMethodGuide,
}: DailyPrescriptionCardProps) {
  const [expanded, setExpanded] = useState(true);
  const completedSet = new Set(completedBlockIds);

  return (
    <section className="rounded-2xl border border-amber-400/30 bg-gradient-to-br from-amber-500/10 via-zinc-950 to-zinc-950 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
              <Sparkles className="h-3 w-3" />
              Treino Recomendado de Hoje
            </span>
            <span className="text-[11px] text-zinc-400">
              Meta {prescription.profileLabel} · {prescription.styleLabel} · Semana{" "}
              {prescription.activeWeek}
            </span>
          </div>
          <h2 className="mt-1.5 text-sm font-bold text-zinc-100 sm:text-base">
            Seu roteiro em 3 passos (baseado no seu maior gargalo:{" "}
            <span className="text-amber-300">{prescription.bottleneckLabel}</span>)
          </h2>
          <p className="mt-0.5 text-xs text-zinc-400">
            {prescription.bottleneckDetail} Siga os blocos na ordem para evoluir sem perder tempo no piloto automático.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenMethodGuide}
            className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-300 transition hover:border-amber-400/50 hover:text-amber-300"
          >
            <Compass className="h-3.5 w-3.5" />
            Entender o método
          </button>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-300 transition hover:text-zinc-100"
          >
            {expanded ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                Recolher
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                Mostrar
              </>
            )}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {prescription.blocks.map((block) => {
            const doneToday = completedSet.has(block.id);
            return (
              <div
                key={block.id}
                className={`flex flex-col justify-between rounded-xl border p-3.5 transition ${
                  doneToday
                    ? "border-emerald-500/40 bg-emerald-500/5"
                    : "border-zinc-800/90 bg-zinc-900/60"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                        doneToday
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-zinc-800 text-amber-300"
                      }`}
                    >
                      {doneToday ? "Concluído hoje ✓" : block.role}
                    </span>
                    <span className="font-mono text-[10px] text-zinc-400">
                      {block.durationMinutes} min
                      {block.suggestedBpm ? ` · ${block.suggestedBpm} BPM` : ""}
                    </span>
                  </div>

                  <h3 className="mt-2 text-xs font-bold text-zinc-100">
                    {block.title}
                  </h3>
                  <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
                    {block.reason}
                  </p>
                </div>

                <div className="mt-3 space-y-2.5 border-t border-zinc-800/80 pt-2.5">
                  <div
                    className={`flex items-start gap-1.5 text-[11px] font-medium ${
                      block.masteryAchieved || doneToday
                        ? "text-emerald-300"
                        : "text-zinc-300"
                    }`}
                  >
                    <CheckCircle2
                      className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                        block.masteryAchieved || doneToday
                          ? "text-emerald-400"
                          : "text-zinc-500"
                      }`}
                    />
                    <span>{block.masteryCriteria}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onLaunchBlock(block)}
                    className={`inline-flex min-h-11 lg:min-h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      doneToday
                        ? "border border-emerald-500/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25"
                        : "bg-amber-400 text-zinc-950 hover:bg-amber-300"
                    }`}
                  >
                    <Play className="h-3 w-3 fill-current" />
                    {doneToday ? "Refazer bloco" : block.actionLabel}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
});
