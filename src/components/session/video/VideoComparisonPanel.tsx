"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, Award, BarChart3, Trophy } from "lucide-react";
import { ELITE_RECONSTRUCTIONS } from "@/data/reconstructionsData";
import { KINEMATIC_PROFILES } from "@/data/trainingSpecData";
import {
  compareWithCfopBenchmarks,
  compareWithReference,
  computeVideoPhaseMetrics,
  formatSecMs,
} from "@/lib/videoAnalysisUtils";
import { getScrambleTypeMeta } from "@/lib/wcaEvents";
import type { TargetProfileId, TimerSession } from "@/types/cfop";
import type { VideoSolveAnalysis } from "@/types/videoAnalysis";

interface VideoComparisonPanelProps {
  analysis: VideoSolveAnalysis;
  savedAnalyses: VideoSolveAnalysis[];
  timerSessions: TimerSession[];
}

type RefChoice =
  | { kind: "elite"; id: string }
  | { kind: "video"; id: string }
  | { kind: "timer_pb" };

export function VideoComparisonPanel({
  analysis,
  savedAnalyses,
  timerSessions,
}: VideoComparisonPanelProps) {
  const [selectedProfileId, setSelectedProfileId] = useState<
    TargetProfileId | "auto"
  >("auto");
  const [selectedRefKey, setSelectedRefKey] = useState<string>(
    analysis.puzzle === "333"
      ? `elite:${ELITE_RECONSTRUCTIONS[0].id}`
      : "timer_pb"
  );

  const userMetrics = useMemo(
    () => computeVideoPhaseMetrics(analysis),
    [analysis]
  );

  // Best non-DNF solve in user's Timer sessions for the same puzzle
  const timerPb = useMemo(() => {
    let bestMs = Infinity;
    let sessionName = "";
    for (const sess of timerSessions) {
      const meta = getScrambleTypeMeta(sess.scrambleType);
      if (meta.puzzle !== analysis.puzzle) continue;
      for (const s of sess.solves) {
        if (s.penalty === "DNF") continue;
        const eff = s.penalty === "+2" ? s.timeMs + 2000 : s.timeMs;
        if (eff > 0 && eff < bestMs) {
          bestMs = eff;
          sessionName = sess.name;
        }
      }
    }
    return Number.isFinite(bestMs)
      ? { timeMs: bestMs, label: `Meu PB (${sessionName || "Timer"})` }
      : null;
  }, [timerSessions, analysis.puzzle]);

  const otherAnalyses = useMemo(
    () =>
      savedAnalyses.filter(
        (a) => a.id !== analysis.id && a.puzzle === analysis.puzzle
      ),
    [savedAnalyses, analysis.id, analysis.puzzle]
  );

  const cfopComparison = useMemo(
    () =>
      compareWithCfopBenchmarks(
        analysis,
        selectedProfileId === "auto" ? undefined : selectedProfileId
      ),
    [analysis, selectedProfileId]
  );

  const activeRefChoice = useMemo<RefChoice | null>(() => {
    if (selectedRefKey === "timer_pb" && timerPb) {
      return { kind: "timer_pb" };
    }
    if (selectedRefKey.startsWith("elite:") && analysis.puzzle === "333") {
      const id = selectedRefKey.slice(6);
      if (ELITE_RECONSTRUCTIONS.some((e) => e.id === id)) {
        return { kind: "elite", id };
      }
    }
    if (selectedRefKey.startsWith("video:")) {
      const id = selectedRefKey.slice(6);
      if (otherAnalyses.some((a) => a.id === id)) {
        return { kind: "video", id };
      }
    }
    if (analysis.puzzle === "333") {
      return { kind: "elite", id: ELITE_RECONSTRUCTIONS[0].id };
    }
    if (timerPb) return { kind: "timer_pb" };
    if (otherAnalyses[0]) return { kind: "video", id: otherAnalyses[0].id };
    return null;
  }, [selectedRefKey, timerPb, analysis.puzzle, otherAnalyses]);

  const comparison = useMemo(() => {
    if (!activeRefChoice) return null;
    if (activeRefChoice.kind === "timer_pb" && timerPb) {
      return compareWithReference(analysis, {
        kind: "timer_pb",
        label: timerPb.label,
        timeMs: timerPb.timeMs,
      });
    }
    if (activeRefChoice.kind === "elite") {
      const elite = ELITE_RECONSTRUCTIONS.find(
        (e) => e.id === activeRefChoice.id
      );
      if (!elite) return null;
      return compareWithReference(analysis, { kind: "elite", data: elite });
    }
    if (activeRefChoice.kind === "video") {
      const other = otherAnalyses.find((a) => a.id === activeRefChoice.id);
      if (!other) return null;
      return compareWithReference(analysis, { kind: "video", data: other });
    }
    return null;
  }, [activeRefChoice, analysis, otherAnalyses, timerPb]);

  return (
    <section className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-amber-400" />
          <h3 className="text-sm font-bold text-zinc-100">
            Comparativo com os Melhores Resultados
          </h3>
        </div>
        {timerPb && (
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-emerald-300">
            <Trophy className="h-3 w-3" />
            Seu PB: {formatSecMs(timerPb.timeMs / 1000)}
          </span>
        )}
      </div>

      {/* Block 1: CFOP Benchmark Comparison (3x3 only) */}
      {cfopComparison && (
        <div className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-zinc-200">
                Metas CFOP da faixa ({cfopComparison.profileLabel})
              </p>
              <p className="text-[11px] text-zinc-400">
                Proporção ideal de cada etapa em comparação com seus splits marcados.
              </p>
            </div>
            <select
              aria-label="Selecionar faixa de meta CFOP"
              value={selectedProfileId}
              onChange={(e) =>
                setSelectedProfileId(e.target.value as TargetProfileId | "auto")
              }
              className="min-h-11 lg:min-h-8 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 text-base lg:text-xs font-semibold text-zinc-200 focus:border-amber-400 focus:outline-none"
            >
              <option value="auto">
                Auto ({cfopComparison.profileLabel})
              </option>
              {KINEMATIC_PROFILES.map((p) => (
                <option key={p.id} value={p.id}>
                  Meta {p.label} ({p.targetTimeLabel})
                </option>
              ))}
            </select>
          </div>

          {!cfopComparison.hasMarkedSplits ? (
            <p className="rounded-lg border border-dashed border-zinc-800 px-3 py-2 text-xs text-zinc-400">
              Marque os tempos das fases (ou rode a análise com IA) para comparar
              sua divisão Cruz / F2L / OLL / PLL contra a meta {cfopComparison.profileLabel}.
            </p>
          ) : (
            <div className="space-y-2.5">
              {cfopComparison.rows.map((row) => {
                const badgeClass =
                  row.status === "bottleneck"
                    ? "border-rose-500/40 bg-rose-500/15 text-rose-300"
                    : row.status === "warn"
                      ? "border-amber-400/40 bg-amber-400/10 text-amber-200"
                      : "border-emerald-500/35 bg-emerald-500/10 text-emerald-300";

                const barClass =
                  row.status === "bottleneck"
                    ? "bg-rose-400"
                    : row.status === "warn"
                      ? "bg-amber-400"
                      : "bg-emerald-400";

                return (
                  <div key={row.key} className="space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-zinc-200">
                        {row.label}
                      </span>
                      <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums">
                        <span className="text-zinc-200">
                          {formatSecMs(row.actualMs / 1000)} ({row.actualPct.toFixed(0)}%)
                        </span>
                        <span className="text-zinc-500">
                          meta {formatSecMs(row.targetMs / 1000)} ({row.idealRatioLabel})
                        </span>
                        <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${badgeClass}`}>
                          {row.deltaMs >= 0 ? "+" : ""}
                          {(row.deltaMs / 1000).toFixed(2)}s
                        </span>
                      </div>
                    </div>
                    <div className="relative h-2 overflow-hidden rounded-full bg-zinc-800">
                      <div
                        className={`h-full rounded-full transition-all ${barClass}`}
                        style={{
                          width: `${Math.min(100, Math.max(2, row.actualPct * 2))}%`,
                        }}
                      />
                      <div
                        title={`Meta ideal: ${row.targetPct.toFixed(0)}%`}
                        className="absolute inset-y-0 w-0.5 bg-white/80"
                        style={{
                          left: `${Math.min(100, row.targetPct * 2)}%`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}

              {cfopComparison.worstPhase &&
                cfopComparison.worstPhase.status !== "good" && (
                  <div className="mt-2 flex items-start gap-2 rounded-lg border border-amber-400/35 bg-amber-400/5 px-3 py-2 text-xs text-amber-100">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                    <div>
                      <strong>Maior gargalo: {cfopComparison.worstPhase.label}.</strong>{" "}
                      {cfopComparison.worstPhase.diagnosticText}
                    </div>
                  </div>
                )}
            </div>
          )}
        </div>
      )}

      {/* Block 2: Head-to-head Comparison (Elite / YouTube / PB / Other Analysis) */}
      <div className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Award className="h-4 w-4 text-amber-300" />
            <p className="text-xs font-bold text-zinc-200">
              Lado a lado: Sua Solve vs. Referência
            </p>
          </div>
          <select
            aria-label="Escolher referência de comparação"
            value={
              activeRefChoice
                ? activeRefChoice.kind === "timer_pb"
                  ? "timer_pb"
                  : `${activeRefChoice.kind}:${activeRefChoice.id}`
                : ""
            }
            onChange={(e) => setSelectedRefKey(e.target.value)}
            className="min-h-11 lg:min-h-8 max-w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 text-base lg:text-xs font-semibold text-zinc-200 focus:border-amber-400 focus:outline-none"
          >
            {timerPb && (
              <option value="timer_pb">
                {timerPb.label} — {formatSecMs(timerPb.timeMs / 1000)}
              </option>
            )}
            {analysis.puzzle === "333" && (
              <optgroup label="Recordistas (Elite 3×3)">
                {ELITE_RECONSTRUCTIONS.map((e) => (
                  <option key={e.id} value={`elite:${e.id}`}>
                    {e.cuber} — {e.timeSec.toFixed(2)}s ({e.styleTag})
                  </option>
                ))}
              </optgroup>
            )}
            {otherAnalyses.length > 0 && (
              <optgroup label="Outras análises / YouTube salvos">
                {otherAnalyses.map((a) => (
                  <option key={a.id} value={`video:${a.id}`}>
                    {a.title} ({a.sourceKind === "youtube" ? "YouTube" : "Vídeo"})
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </div>

        {!comparison ? (
          <p className="text-xs text-zinc-400">
            Salve outra análise ou registre um tempo neste puzzle no Timer para
            comparar lado a lado.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-800 text-[11px] text-zinc-400">
                  <th className="py-1.5 pr-3 font-semibold">Métrica</th>
                  <th className="py-1.5 px-3 font-semibold text-amber-300">
                    Sua Solve
                  </th>
                  <th className="py-1.5 px-3 font-semibold">
                    {comparison.refLabel}
                  </th>
                  <th className="py-1.5 pl-3 text-right font-semibold">
                    Diferença
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70 font-mono tabular-nums">
                <tr>
                  <td className="py-2 pr-3 font-sans text-zinc-300">Tempo</td>
                  <td className="py-2 px-3 font-bold text-zinc-100">
                    {userMetrics.effectiveTotalSec > 0
                      ? formatSecMs(userMetrics.effectiveTotalSec)
                      : "—"}
                  </td>
                  <td className="py-2 px-3 text-zinc-300">
                    {formatSecMs(comparison.refTimeSec)}
                  </td>
                  <td
                    className={`py-2 pl-3 text-right font-bold ${
                      userMetrics.effectiveTotalSec <= 0
                        ? "text-zinc-500"
                        : comparison.deltaTimeSec <= 0
                          ? "text-emerald-300"
                          : "text-rose-300"
                    }`}
                  >
                    {userMetrics.effectiveTotalSec > 0
                      ? `${comparison.deltaTimeSec >= 0 ? "+" : ""}${comparison.deltaTimeSec.toFixed(2)}s`
                      : "—"}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 pr-3 font-sans text-zinc-300">
                    Movimentos (STM)
                  </td>
                  <td className="py-2 px-3 text-zinc-100">
                    {comparison.userStm > 0 ? comparison.userStm : "—"}
                  </td>
                  <td className="py-2 px-3 text-zinc-300">
                    {comparison.refStm ?? "—"}
                  </td>
                  <td className="py-2 pl-3 text-right text-zinc-300">
                    {comparison.deltaStm !== null
                      ? `${comparison.deltaStm >= 0 ? "+" : ""}${comparison.deltaStm}`
                      : "—"}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 pr-3 font-sans text-zinc-300">
                    Ritmo (TPS real)
                  </td>
                  <td className="py-2 px-3 text-zinc-100">
                    {comparison.userTps !== null
                      ? `${comparison.userTps.toFixed(2)}`
                      : "—"}
                  </td>
                  <td className="py-2 px-3 text-zinc-300">
                    {comparison.refTps !== null
                      ? `${comparison.refTps.toFixed(2)}`
                      : "—"}
                  </td>
                  <td className="py-2 pl-3 text-right text-zinc-300">
                    {comparison.deltaTps !== null
                      ? `${comparison.deltaTps >= 0 ? "+" : ""}${comparison.deltaTps.toFixed(2)}`
                      : "—"}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 pr-3 font-sans text-zinc-300">
                    Rotações (x/y/z)
                  </td>
                  <td className="py-2 px-3 text-zinc-100">
                    {comparison.userStm > 0 ? comparison.userRotations : "—"}
                  </td>
                  <td className="py-2 px-3 text-zinc-300">
                    {comparison.refRotations ?? "—"}
                  </td>
                  <td className="py-2 pl-3 text-right text-zinc-400">
                    {comparison.userStm > 0 && comparison.refRotations !== null
                      ? `${comparison.userRotations - comparison.refRotations >= 0 ? "+" : ""}${comparison.userRotations - comparison.refRotations}`
                      : "—"}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
