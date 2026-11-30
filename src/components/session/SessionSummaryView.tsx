"use client";

import React from "react";
import { CheckCircle2, Save } from "lucide-react";
import type { DrillCategoryMeta } from "@/data/drillsData";
import { formatTimeMs } from "@/lib/cubeUtils";
import type { SessionAttempt } from "@/types/cfop";

interface SessionStatsSummary {
  totalReps: number;
  avgMs: number;
  cleanRate: number;
  avgTps?: number;
}

interface SessionSummaryViewProps {
  categoryMeta: DrillCategoryMeta;
  durationMinutes: 5 | 8 | 10;
  sessionStats: SessionStatsSummary;
  attempts: SessionAttempt[];
  onDiscard: () => void;
  onSaveAndExit: () => void;
}

export const SessionSummaryView = React.memo(function SessionSummaryView({
  categoryMeta,
  durationMinutes,
  sessionStats,
  attempts,
  onDiscard,
  onSaveAndExit,
}: SessionSummaryViewProps) {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="rounded-2xl border border-zinc-800 bg-zinc-950/90 p-6">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs font-semibold text-emerald-300">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Micro-Sessão Concluída
        </span>
        <h2 className="mt-2 text-2xl font-bold text-zinc-50">
          Resumo · {categoryMeta.title}
        </h2>

        <div className="mt-5 grid grid-cols-2 gap-3.5 sm:grid-cols-4">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 text-center">
            <div className="text-xs text-zinc-400">Repetições</div>
            <div className="mt-1 font-mono text-2xl font-bold text-zinc-50">
              {sessionStats.totalReps}
            </div>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 text-center">
            <div className="text-xs text-zinc-400">Tempo Médio</div>
            <div className="mt-1 font-mono text-2xl font-bold text-amber-300">
              {formatTimeMs(sessionStats.avgMs || null)}
            </div>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 text-center">
            <div className="text-xs text-zinc-400">Execuções Limpas</div>
            <div className="mt-1 font-mono text-2xl font-bold text-emerald-400">
              {sessionStats.cleanRate}%
            </div>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 text-center">
            <div className="text-xs text-zinc-400">
              {sessionStats.avgTps ? "TPS Médio" : "Duração"}
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-violet-300">
              {sessionStats.avgTps ? `${sessionStats.avgTps}` : `${durationMinutes}m`}
            </div>
          </div>
        </div>

        {attempts.length > 0 && (
          <div className="mt-5 max-h-60 space-y-1.5 overflow-y-auto pr-1">
            {attempts.map((a, idx) => (
              <div
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-800/80 bg-zinc-900/40 px-3 py-2 text-xs"
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono text-zinc-500">
                    #{attempts.length - idx}
                  </span>
                  <span className="font-medium text-zinc-200">{a.label}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  {a.tps && (
                    <span className="font-mono text-violet-300">{a.tps} TPS</span>
                  )}
                  <span className="font-mono font-bold text-zinc-100">
                    {formatTimeMs(a.timeMs)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-zinc-800 pt-5">
          <button
            type="button"
            onClick={onDiscard}
            className="cursor-pointer rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2 text-xs font-semibold text-zinc-400"
          >
            Descartar
          </button>
          <button
            type="button"
            onClick={onSaveAndExit}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-amber-400 px-5 py-2 text-xs font-bold text-zinc-950 hover:bg-amber-300"
          >
            <Save className="h-4 w-4" />
            Salvar Sessão no Histórico
          </button>
        </div>
      </div>
    </div>
  );
});
