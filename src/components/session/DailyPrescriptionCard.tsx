"use client";

import React from "react";
import {
  CheckCircle2,
  Compass,
  Gauge,
  Play,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import {
  KINEMATIC_PROFILES,
} from "@/data/trainingSpecData";
import type {
  DailyPrescription,
  DailyPrescriptionBlock,
} from "@/lib/dailyPrescription";
import type { TargetProfileId } from "@/types/cfop";

interface DailyPrescriptionCardProps {
  prescription: DailyPrescription;
  completedBlockIds?: string[];
  levelConfigured?: boolean;
  activeProfileId: TargetProfileId;
  active3x3AvgMs: number | null;
  onSelectQuickLevel: (profileId: TargetProfileId) => void;
  onApplyTimerAverage: () => void;
  onOpenLevelTab: () => void;
  onLaunchBlock: (block: DailyPrescriptionBlock) => void;
  onOpenMethodGuide: () => void;
}

export const DailyPrescriptionCard = React.memo(function DailyPrescriptionCard({
  prescription,
  completedBlockIds = [],
  levelConfigured = false,
  activeProfileId,
  active3x3AvgMs,
  onSelectQuickLevel,
  onApplyTimerAverage,
  onOpenLevelTab,
  onLaunchBlock,
  onOpenMethodGuide,
}: DailyPrescriptionCardProps) {
  const completedSet = new Set(completedBlockIds);

  return (
    <div className="space-y-4">
      {/* Quick 1-click Level Onboarding when user hasn't configured level yet */}
      {!levelConfigured && (
        <section className="rounded-2xl border border-amber-400/35 bg-zinc-950/95 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
                <Gauge className="h-3 w-3" />
                Ajuste rápido (1 clique)
              </span>
              <h2 className="mt-1.5 text-sm font-bold text-zinc-100 sm:text-base">
                Qual é sua média atual no cubo 3×3?
              </h2>
              <p className="mt-0.5 text-xs text-zinc-400">
                Escolha abaixo para calibrar o ritmo do metrônomo e as metas do seu treino diário sem números inventados.
              </p>
            </div>

            {active3x3AvgMs && active3x3AvgMs > 0 && (
              <button
                type="button"
                onClick={onApplyTimerAverage}
                className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-400 px-3.5 py-2 text-xs font-bold text-zinc-950 transition hover:bg-emerald-300"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Usar minha média do Timer ({(active3x3AvgMs / 1000).toFixed(2)}s)
              </button>
            )}
          </div>

          <div className="mt-3.5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {KINEMATIC_PROFILES.map((prof) => {
              const active = activeProfileId === prof.id;
              return (
                <button
                  key={prof.id}
                  type="button"
                  onClick={() => onSelectQuickLevel(prof.id)}
                  className={`flex min-h-11 cursor-pointer flex-col items-start justify-center rounded-xl border px-3 py-2 text-left transition ${
                    active
                      ? "border-amber-400 bg-amber-400/15 text-amber-200"
                      : "border-zinc-800 bg-zinc-900/80 text-zinc-300 hover:border-zinc-700 hover:text-white"
                  }`}
                >
                  <span className="text-xs font-extrabold">{prof.rangeLabel}</span>
                  <span className="text-[11px] text-zinc-400">
                    Meta {prof.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Main Daily 3-Step Routine */}
      <section className="rounded-2xl border border-amber-400/30 bg-gradient-to-br from-amber-500/10 via-zinc-950 to-zinc-950 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
                <Sparkles className="h-3 w-3" />
                Treino de Hoje
              </span>
              <span className="text-[11px] text-zinc-400">
                Alvo {prescription.profileLabel} · Semana {prescription.activeWeek}
              </span>
            </div>
            <h2 className="mt-1.5 text-base font-bold text-zinc-100 sm:text-lg">
              3 passos curtos · Foco principal:{" "}
              <span className="text-amber-300">{prescription.bottleneckLabel}</span>
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              {prescription.bottleneckDetail}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenLevelTab}
              className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-300 transition hover:border-amber-400/50 hover:text-amber-300"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Ajustar nível / fases
            </button>
            <button
              type="button"
              onClick={onOpenMethodGuide}
              className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-300 transition hover:border-amber-400/50 hover:text-amber-300"
            >
              <Compass className="h-3.5 w-3.5" />
              Como funciona
            </button>
          </div>
        </div>

        <div className="mt-4 grid gap-3 lg:grid-cols-3">
          {prescription.blocks.map((block) => {
            const doneToday = completedSet.has(block.id);
            return (
              <div
                key={block.id}
                className={`flex flex-col justify-between rounded-xl border p-4 transition ${
                  doneToday
                    ? "border-emerald-500/40 bg-emerald-500/5"
                    : "border-zinc-800/90 bg-zinc-900/60"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`whitespace-nowrap rounded-md px-2 py-0.5 text-[10px] font-bold ${
                        doneToday
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-zinc-800 text-amber-300"
                      }`}
                    >
                      {doneToday ? "Concluído hoje ✓" : block.role}
                    </span>
                    <span className="whitespace-nowrap font-mono text-[11px] text-zinc-400">
                      {block.durationMinutes} min
                      {block.suggestedBpm ? ` · ${block.suggestedBpm} BPM` : ""}
                    </span>
                  </div>

                  <h3 className="mt-2.5 text-sm font-bold text-zinc-100">
                    {block.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                    {block.reason}
                  </p>
                </div>

                <div className="mt-4 space-y-3 border-t border-zinc-800/80 pt-3">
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
                    className={`inline-flex min-h-11 lg:min-h-9 w-full cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                      doneToday
                        ? "border border-emerald-500/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25"
                        : "bg-amber-400 text-zinc-950 hover:bg-amber-300"
                    }`}
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    {doneToday ? "Treinar novamente" : block.actionLabel}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
});
