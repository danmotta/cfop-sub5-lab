"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Flame,
  Gauge,
  Play,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { DRILL_CATEGORIES } from "@/data/drillsData";
import { formatTimeMs } from "@/lib/cubeUtils";
import { computeGamificationSummary } from "@/lib/gamification";
import { computeSessionStats, formatMetricMs } from "@/lib/timerUtils";
import type {
  CfopCase,
  DrillCategory,
  F2lCase,
  TimerSession,
  TrainingCurriculumState,
  TrainingSession,
  TwoSidedPllCaseStat,
} from "@/types/cfop";
import { CaseDiagram } from "./CaseDiagram";
import { GamificationHeaderStrip } from "./session/GamificationHeaderStrip";
import { SessionTrendChart } from "./SessionTrendChart";
import { STATUS_CONFIG } from "./StatusPill";
import { TimerTrendChart } from "./TimerTrendChart";

interface HistoryTabProps {
  sessions: TrainingSession[];
  cases: CfopCase[];
  f2lCases?: F2lCase[];
  trainingCurriculum?: TrainingCurriculumState;
  twoSidedPllStats?: Record<string, TwoSidedPllCaseStat>;
  timerSessions: TimerSession[];
  activeTimerSessionId: string;
  onDeleteSession: (id: string) => void;
  onOpenCase: (c: CfopCase) => void;
  onStartRecommendedSession: (category: DrillCategory) => void;
}

export function HistoryTab({
  sessions,
  cases,
  f2lCases = [],
  trainingCurriculum,
  twoSidedPllStats = {},
  timerSessions,
  activeTimerSessionId,
  onDeleteSession,
  onOpenCase,
  onStartRecommendedSession,
}: HistoryTabProps) {
  const gamification = useMemo(() => {
    if (!trainingCurriculum) return null;
    return computeGamificationSummary({
      sessions,
      cases,
      f2lCases,
      trainingCurriculum,
      twoSidedPllStats,
    });
  }, [sessions, cases, f2lCases, trainingCurriculum, twoSidedPllStats]);
  const [selectedTimerId, setSelectedTimerId] =
    useState<string>(activeTimerSessionId);

  const inspectedTimerSession = useMemo(
    () =>
      timerSessions.find((s) => s.id === selectedTimerId) ??
      timerSessions.find((s) => s.id === activeTimerSessionId) ??
      timerSessions[0],
    [timerSessions, selectedTimerId, activeTimerSessionId]
  );

  const timerStats = useMemo(
    () =>
      inspectedTimerSession
        ? computeSessionStats(inspectedTimerSession.solves)
        : null,
    [inspectedTimerSession]
  );
  const categoryMap = useMemo(
    () => new Map(DRILL_CATEGORIES.map((c) => [c.id, c])),
    []
  );

  const overview = useMemo(() => {
    const totalSessions = sessions.length;
    const totalReps = sessions.reduce((acc, s) => acc + s.totalReps, 0);
    const totalSeconds = sessions.reduce(
      (acc, s) => acc + s.actualDurationSec,
      0
    );
    const avgCleanRate =
      totalSessions > 0
        ? Math.round(
            sessions.reduce((acc, s) => acc + s.cleanRate, 0) / totalSessions
          )
        : 0;
    return {
      totalSessions,
      totalReps,
      totalMinutes: Math.round(totalSeconds / 60),
      avgCleanRate,
    };
  }, [sessions]);

  // Cases that need attention: aprendendo or revisando, or slowest / least practiced
  const priorityCases = useMemo(() => {
    const activeLearning = cases.filter(
      (c) => c.status === "aprendendo" || c.status === "revisando"
    );

    let result: CfopCase[];
    if (activeLearning.length > 0) {
      result = [...activeLearning]
        .sort((a, b) => {
          if (a.status !== b.status) {
            return a.status === "aprendendo" ? -1 : 1;
          }
          const aScore = a.drillStats.avgMs ?? 999999;
          const bScore = b.drillStats.avgMs ?? 999999;
          return bScore - aScore;
        })
        .slice(0, 12);
    } else {
      const practiced = cases
        .filter((c) => c.drillStats.attempts > 0)
        .sort((a, b) => (b.drillStats.avgMs ?? 0) - (a.drillStats.avgMs ?? 0));
      result =
        practiced.length > 0
          ? practiced.slice(0, 8)
          : cases.filter((c) => c.stage === "PLL").slice(0, 6);
    }
    return result;
  }, [cases]);

  const hasActiveLearning = cases.some(
    (c) => c.status === "aprendendo" || c.status === "revisando"
  );

  return (
    <div className="space-y-6">
      {gamification && <GamificationHeaderStrip summary={gamification} />}

      {/* 3x3 Full-Solve Timer Evolution Section */}
      {inspectedTimerSession && timerStats && (
        <section className="space-y-4 rounded-2xl border border-zinc-800/90 bg-zinc-950/70 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-zinc-100">
                Evolução no Timer 3×3 (Resoluções Completas)
              </h2>
              <p className="text-xs text-zinc-500">
                Recordes pessoais (PB) e curva de Single, Ao5 e Ao12
              </p>
            </div>
            <select
              value={inspectedTimerSession.id}
              onChange={(e) => setSelectedTimerId(e.target.value)}
              aria-label="Selecionar sessão do Timer 3x3 no histórico"
              className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-100 focus:border-amber-400 focus:outline-none"
            >
              {timerSessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.solves.length} solves)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              {
                label: "Total de Solves",
                val: `${timerStats.validCount}/${timerStats.totalCount}`,
                color: "text-zinc-100",
              },
              {
                label: "Melhor Single",
                val: formatMetricMs(timerStats.single.best),
                color: "text-sky-300",
              },
              {
                label: "Melhor Ao5",
                val: formatMetricMs(timerStats.ao5.best),
                color: "text-amber-300",
              },
              {
                label: "Melhor Ao12",
                val: formatMetricMs(timerStats.ao12.best),
                color: "text-emerald-400",
              },
              {
                label: "Melhor Ao100",
                val: formatMetricMs(timerStats.ao100.best),
                color: "text-violet-300",
              },
              {
                label: "Melhor Ao1000",
                val: formatMetricMs(timerStats.ao1000.best),
                color: "text-rose-300",
              },
            ].map((card) => (
              <div
                key={card.label}
                className="rounded-xl border border-zinc-800/80 bg-[#101014] p-3"
              >
                <div className="text-[11px] font-medium text-zinc-500">
                  {card.label}
                </div>
                <div
                  className={`mt-1 font-mono text-lg font-bold tabular-nums ${card.color}`}
                >
                  {card.val}
                </div>
              </div>
            ))}
          </div>

          <TimerTrendChart
            series={timerStats.series}
            title={`Curva 3×3 · ${inspectedTimerSession.name}`}
          />
        </section>
      )}

      {/* KPI Summary Strip */}
      <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="rounded-2xl border border-zinc-800/90 bg-zinc-950/80 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-zinc-400">
            <Flame className="h-4 w-4 text-amber-400" />
            Micro-Sessões
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-zinc-50">
            {overview.totalSessions}
          </div>
          <div className="mt-0.5 text-[11px] text-zinc-500">
            Sessões de até 10 min
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800/90 bg-zinc-950/80 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-zinc-400">
            <TrendingUp className="h-4 w-4 text-sky-400" />
            Total de Repetições
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-zinc-50">
            {overview.totalReps}
          </div>
          <div className="mt-0.5 text-[11px] text-zinc-500">
            Tentativas registradas
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800/90 bg-zinc-950/80 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-zinc-400">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            Taxa Sem Pausas
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-emerald-400">
            {overview.totalSessions > 0 ? `${overview.avgCleanRate}%` : "—"}
          </div>
          <div className="mt-0.5 text-[11px] text-zinc-500">
            Média global de execuções limpas
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800/90 bg-zinc-950/80 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-zinc-400">
            <Clock className="h-4 w-4 text-violet-400" />
            Tempo Focado
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-zinc-50">
            {overview.totalMinutes} min
          </div>
          <div className="mt-0.5 text-[11px] text-zinc-500">
            Treino deliberado acumulado
          </div>
        </div>
      </section>

      {/* ZTD Charts SVG Trend Visualization */}
      <SessionTrendChart sessions={sessions} />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Session History List (2 cols) */}
        <section className="space-y-3 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-zinc-100">
              Histórico de Sessões (≤ 10 min)
            </h2>
            <span className="text-xs text-zinc-500">
              {sessions.length}{" "}
              {sessions.length === 1 ? "registro" : "registros"}
            </span>
          </div>

          {sessions.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-950/60 p-10 text-center">
              <p className="text-sm font-medium text-zinc-300">
                Nenhuma micro-sessão concluída ainda.
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Complete uma sessão de 5, 8 ou 10 minutos para acompanhar sua
                evolução de ritmo e taxa sem pausas.
              </p>
              <button
                type="button"
                onClick={() => onStartRecommendedSession("f2l_lookahead")}
                className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-zinc-950 transition hover:bg-amber-300"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Iniciar Primeira Sessão
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {sessions.map((session) => {
                const meta = categoryMap.get(session.category);
                const formattedDate = new Date(session.date).toLocaleString(
                  "pt-BR",
                  {
                    day: "2-digit",
                    month: "2-digit",
                    year: "2-digit",
                    hour: "2-digit",
                    minute: "2-digit",
                  }
                );
                const durationUsedMin = Math.max(
                  1,
                  Math.round(session.actualDurationSec / 60)
                );

                return (
                  <div
                    key={session.id}
                    className="rounded-2xl border border-zinc-800/90 bg-[#101014] p-4 transition hover:border-zinc-700"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-xs font-semibold text-amber-300">
                            {meta?.title ?? session.category}
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs text-zinc-500">
                            <Calendar className="h-3 w-3" />
                            {formattedDate}
                          </span>
                        </div>
                        <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs">
                          <div>
                            <span className="text-zinc-500">Duração: </span>
                            <span className="font-mono font-semibold text-zinc-200">
                              {durationUsedMin}/{session.durationMinutes} min
                            </span>
                          </div>
                          <div>
                            <span className="text-zinc-500">Repetições: </span>
                            <span className="font-mono font-semibold text-zinc-200">
                              {session.totalReps}
                            </span>
                          </div>
                          <div>
                            <span className="text-zinc-500">Média: </span>
                            <span className="font-mono font-semibold text-amber-300">
                              {formatTimeMs(session.avgMs)}
                            </span>
                          </div>
                          <div>
                            <span className="text-zinc-500">Sem Pausa: </span>
                            <span
                              className={`font-mono font-semibold ${
                                session.cleanRate >= 75
                                  ? "text-emerald-400"
                                  : session.cleanRate >= 50
                                    ? "text-amber-300"
                                    : "text-rose-400"
                              }`}
                            >
                              {session.cleanRate}%
                            </span>
                          </div>
                          {session.avgTps && session.avgTps > 0 && (
                            <div className="inline-flex items-center gap-1">
                              <Gauge className="h-3.5 w-3.5 text-violet-400" />
                              <span className="font-mono font-semibold text-violet-300">
                                {session.avgTps.toFixed(2)} TPS
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onDeleteSession(session.id)}
                        title="Excluir sessão"
                        className="cursor-pointer rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-500 transition hover:border-rose-500/40 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Priority Cases to Guide Next Session (1 col) */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-zinc-100">
              Foco da Próxima Sessão
            </h2>
            <button
              type="button"
              onClick={() => onStartRecommendedSession("alg_memorization")}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-amber-400 hover:text-amber-300"
            >
              Treinar agora
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="rounded-2xl border border-zinc-800/90 bg-zinc-950/80 p-4">
            <p className="mb-3 text-xs text-zinc-400">
              {hasActiveLearning
                ? "Casos marcados como Aprendendo ou Revisando com maior necessidade de consolidação:"
                : "Marque casos como Aprendendo ou Revisando no Grimório para priorizá-los aqui. Sugestões iniciais:"}
            </p>

            <div className="space-y-2.5">
              {priorityCases.map((c) => {
                const st = STATUS_CONFIG[c.status];
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onOpenCase(c)}
                    className="flex w-full cursor-pointer items-center gap-3 rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-2.5 text-left transition hover:border-zinc-700 hover:bg-zinc-900"
                  >
                    <CaseDiagram cfopCase={c} size={46} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-zinc-100">
                          {c.code}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${st.badgeClass}`}
                        >
                          {st.shortLabel}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate font-mono text-[11px] text-zinc-400">
                        {c.selectedAlg}
                      </div>
                      <div className="mt-1 flex items-center gap-3 text-[11px] text-zinc-500">
                        <span>{c.category}</span>
                        {c.drillStats.attempts > 0 ? (
                          <span className="font-mono text-amber-300">
                            Média {formatTimeMs(c.drillStats.avgMs)} (
                            {c.drillStats.attempts}x)
                          </span>
                        ) : (
                          <span>Sem repetições</span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
