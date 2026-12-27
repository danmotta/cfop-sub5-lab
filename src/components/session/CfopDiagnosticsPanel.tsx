"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Download,
  HelpCircle,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Timer,
} from "lucide-react";
import {
  buildEstimatedSplitsForTotalMs,
  CFOP_SPLIT_BENCHMARKS,
  inferTargetProfileFromAvgMs,
  KINEMATIC_PROFILES,
  PERIODIZATION_WEEKS,
  STYLE_TRACKS,
} from "@/data/trainingSpecData";
import { generate3x3WcaScrambleAsync } from "@/lib/wcaScrambles";
import type {
  DrillCategory,
  StyleTrackId,
  TargetProfileId,
  TrainingCurriculumState,
  TrainingSession,
} from "@/types/cfop";

interface CfopDiagnosticsPanelProps {
  curriculum: TrainingCurriculumState;
  sessions?: TrainingSession[];
  active3x3AvgMs: number | null;
  onUpdateCurriculum: (patch: Partial<TrainingCurriculumState>) => void;
  onToggleBlock: (blockKey: string) => void;
  onLaunchExercise: (
    category: DrillCategory,
    options?: {
      durationMinutes?: 5 | 8 | 10;
      suggestedBpm?: number;
      subTab?: "today" | "practice" | "two_sided_pll" | "phase_drills";
      startImmediately?: boolean;
    }
  ) => void;
  onOpenTutorial?: () => void;
}

const SPLIT_STAGE_LABELS = [
  "Cruz",
  "1º Par",
  "Pares 2–4",
  "OLL",
  "PLL",
] as const;

const BAR_COLORS = [
  "bg-amber-400",
  "bg-emerald-400",
  "bg-sky-400",
  "bg-amber-300",
  "bg-emerald-300",
] as const;

export function CfopDiagnosticsPanel({
  curriculum,
  sessions = [],
  active3x3AvgMs,
  onUpdateCurriculum,
  onToggleBlock,
  onLaunchExercise,
  onOpenTutorial,
}: CfopDiagnosticsPanelProps) {
  const [multiSplitOpen, setMultiSplitOpen] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [benchScramble, setBenchScramble] = useState("Gerando scramble WCA...");
  const [splitStep, setSplitStep] = useState<number>(-1);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [capturedMarks, setCapturedMarks] = useState<number[]>([]);
  const [capturedSamples, setCapturedSamples] = useState<number[][]>([]);

  const startMsRef = useRef<number>(0);
  const lastMarkMsRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);
  const splitStepRef = useRef(splitStep);
  useEffect(() => {
    splitStepRef.current = splitStep;
  }, [splitStep]);
  const benchReqSeqRef = useRef<number>(0);

  const loadBenchScramble = () => {
    const reqId = ++benchReqSeqRef.current;
    void generate3x3WcaScrambleAsync().then((scr) => {
      if (benchReqSeqRef.current !== reqId) return;
      setBenchScramble(scr);
    });
  };

  useEffect(() => {
    const reqId = ++benchReqSeqRef.current;
    void generate3x3WcaScrambleAsync().then((scr) => {
      if (benchReqSeqRef.current !== reqId) return;
      setBenchScramble(scr);
    });
  }, []);

  const stopRaf = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  useEffect(() => () => stopRaf(), []);

  const startMultiSplit = () => {
    const now = performance.now();
    startMsRef.current = now;
    lastMarkMsRef.current = now;
    setCapturedMarks([]);
    setElapsedMs(0);
    setSplitStep(0);
    const tick = () => {
      setElapsedMs(Math.round(performance.now() - startMsRef.current));
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  const advanceMultiSplit = () => {
    const now = performance.now();
    const delta = Math.max(10, Math.round(now - lastMarkMsRef.current));
    lastMarkMsRef.current = now;
    const nextMarks = [...capturedMarks, delta];
    setCapturedMarks(nextMarks);

    if (nextMarks.length >= 5) {
      stopRaf();
      setSplitStep(5);
      setElapsedMs(Math.round(now - startMsRef.current));
      setCapturedSamples((prev) => [nextMarks, ...prev.slice(0, 4)]);
    } else {
      setSplitStep(nextMarks.length);
    }
  };

  useEffect(() => {
    if (!multiSplitOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== "Space") return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT")
      ) {
        return;
      }
      e.preventDefault();
      if (e.repeat) return;
      if (splitStepRef.current < 0 || splitStepRef.current >= 5) {
        startMultiSplit();
      } else {
        advanceMultiSplit();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const applyCapturedSamples = () => {
    if (capturedSamples.length === 0) return;
    const avg = [0, 1, 2, 3, 4].map((idx) =>
      Math.round(
        capturedSamples.reduce((s, arr) => s + arr[idx], 0) /
          capturedSamples.length
      )
    );
    const totalMs = avg.reduce((a, b) => a + b, 0);
    const inferred = inferTargetProfileFromAvgMs(totalMs);
    onUpdateCurriculum({
      targetProfile: inferred,
      levelConfigured: true,
      splits: {
        ...curriculum.splits,
        totalMs,
        crossMs: avg[0],
        f2lPair1Ms: avg[1],
        f2lPairs234Ms: avg[2],
        ollMs: avg[3],
        pllMs: avg[4],
        updatedAt: new Date().toISOString(),
      },
    });
    setMultiSplitOpen(false);
  };

  const handleImportWcaAvg = () => {
    if (!active3x3AvgMs || active3x3AvgMs <= 0) return;
    const est = buildEstimatedSplitsForTotalMs(active3x3AvgMs);
    const inferred = inferTargetProfileFromAvgMs(active3x3AvgMs);
    onUpdateCurriculum({
      targetProfile: inferred,
      levelConfigured: true,
      splits: {
        ...curriculum.splits,
        ...est,
        updatedAt: new Date().toISOString(),
      },
    });
  };

  const handleSelectProfile = (profId: TargetProfileId) => {
    const prof =
      KINEMATIC_PROFILES.find((p) => p.id === profId) ?? KINEMATIC_PROFILES[1];
    const hasMeasured = Boolean(curriculum.splits.updatedAt);
    onUpdateCurriculum({
      targetProfile: profId,
      levelConfigured: true,
      splits: hasMeasured
        ? curriculum.splits
        : {
            ...curriculum.splits,
            ...buildEstimatedSplitsForTotalMs(prof.targetTotalMs),
            estimatedStm: prof.targetStm,
          },
    });
  };

  const hasMeasuredSplits = Boolean(curriculum.splits.updatedAt);
  const splits = curriculum.splits;
  const sumSplitsMs =
    splits.crossMs +
    splits.f2lPair1Ms +
    splits.f2lPairs234Ms +
    splits.ollMs +
    splits.pllMs;
  const effectiveTotalMs = Math.max(100, sumSplitsMs || splits.totalMs);
  const activeProfile =
    KINEMATIC_PROFILES.find((p) => p.id === curriculum.targetProfile) ??
    KINEMATIC_PROFILES[1];
  const activeWeekSpec =
    PERIODIZATION_WEEKS.find((w) => w.week === curriculum.activeWeek) ??
    PERIODIZATION_WEEKS[0];

  const practicedCategories = useMemo(
    () => new Set(sessions.map((s) => s.category)),
    [sessions]
  );

  const diagnosticRows = useMemo(() => {
    return CFOP_SPLIT_BENCHMARKS.map((b, idx) => {
      const userMs = splits[b.key];
      const pct = Number(((userMs / effectiveTotalMs) * 100).toFixed(1));
      const targetMs =
        b.targetsMs[curriculum.targetProfile] ?? b.targetsMs.sub20;
      const hasPositiveDeviation = pct > b.maxPct || userMs > targetMs * 1.1;
      return {
        ...b,
        barColor: BAR_COLORS[idx] ?? "bg-amber-400",
        userMs,
        pct,
        targetMs,
        hasPositiveDeviation,
      };
    });
  }, [splits, effectiveTotalMs, curriculum.targetProfile]);

  return (
    <div className="space-y-6">
      {/* 1. Level Selector (Accessible & Inclusive: Sub-30 -> Sub-5) */}
      <section className="rounded-2xl border border-zinc-800/90 bg-zinc-950/80 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-zinc-100">
              1. Qual é sua faixa de tempo atual no 3×3?
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              Isso ajusta automaticamente as metas, as dicas e o ritmo do seu Treino de Hoje.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {active3x3AvgMs && active3x3AvgMs > 0 && (
              <button
                type="button"
                onClick={handleImportWcaAvg}
                className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25"
              >
                <Download className="h-3.5 w-3.5" />
                Puxar da média do Timer ({(active3x3AvgMs / 1000).toFixed(2)}s)
              </button>
            )}
            {onOpenTutorial && (
              <button
                type="button"
                onClick={onOpenTutorial}
                className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-amber-300 transition hover:border-amber-400/50"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                <span>Guia do método</span>
              </button>
            )}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {KINEMATIC_PROFILES.map((prof) => {
            const active = curriculum.targetProfile === prof.id;
            return (
              <button
                key={prof.id}
                type="button"
                onClick={() => handleSelectProfile(prof.id)}
                className={`flex min-h-11 cursor-pointer flex-col justify-between rounded-xl border p-3 text-left transition ${
                  active
                    ? "border-amber-400 bg-amber-400 text-zinc-950 shadow-sm"
                    : "border-zinc-800 bg-zinc-900/70 text-zinc-300 hover:border-zinc-700 hover:text-white"
                }`}
              >
                <span className="text-xs font-extrabold">{prof.rangeLabel}</span>
                <span
                  className={`mt-1 font-mono text-[11px] font-bold ${
                    active ? "text-zinc-900" : "text-amber-300"
                  }`}
                >
                  Alvo {prof.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Summary of the selected level in plain Portuguese */}
        <div className="mt-4 rounded-xl border border-amber-400/25 bg-amber-400/5 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-amber-300">
              O que mais importa para chegar no {activeProfile.label} ({activeProfile.targetTimeLabel})
            </span>
            <span className="font-mono text-xs text-zinc-400">
              {activeProfile.stmRange} · {activeProfile.tpsRange}
            </span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-zinc-200">
            {activeProfile.characteristics}
          </p>
        </div>
      </section>

      {/* 2. Where do you lose time? (Visual Split Bar + Multi-Split Timer) */}
      <section className="rounded-2xl border border-zinc-800/90 bg-zinc-950/80 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Activity className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <div>
              <h3 className="text-base font-bold text-zinc-100">
                2. Onde você perde mais tempo na solve?
              </h3>
              <p className="mt-0.5 text-xs text-zinc-400">
                Meça cada fase apertando Espaço 5 vezes durante uma resolução para descobrir seu maior ganho fácil.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMultiSplitOpen((o) => !o)}
            className={`inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
              multiSplitOpen
                ? "border-emerald-400 bg-emerald-400 text-zinc-950"
                : "border-emerald-400/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25"
            }`}
          >
            <Timer className="h-3.5 w-3.5" />
            {multiSplitOpen
              ? "Fechar Medidor de Fases"
              : "Medir Minhas Fases Agora (Espaço)"}
          </button>
        </div>

        {/* Multi-Split Benchmark Drawer */}
        {multiSplitOpen && (
          <div className="mt-4 rounded-xl border border-emerald-500/30 bg-zinc-900/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-bold text-emerald-300">
                  Cronômetro de 5 Etapas
                </span>
                <p className="text-[11px] text-zinc-400">
                  Aperte <kbd className="rounded border border-zinc-700 bg-zinc-950 px-1">Espaço</kbd> para começar e aperte de novo ao terminar cada parte:{" "}
                  <strong className="text-zinc-200">Cruz → 1º Par → Pares 2–4 → OLL → PLL</strong>.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  stopRaf();
                  setSplitStep(-1);
                  setCapturedMarks([]);
                  loadBenchScramble();
                }}
                className="inline-flex min-h-11 lg:min-h-8 cursor-pointer items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-xs text-zinc-300 hover:text-white"
              >
                <RotateCcw className="h-3 w-3" />
                Novo Scramble
              </button>
            </div>

            <div className="mt-3 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-xs text-amber-200">
              {benchScramble}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="font-mono text-3xl font-black tabular-nums text-emerald-400">
                {(elapsedMs / 1000).toFixed(2)}s
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SPLIT_STAGE_LABELS.map((lbl, idx) => {
                  const val = capturedMarks[idx];
                  const active = splitStep === idx;
                  return (
                    <div
                      key={lbl}
                      className={`rounded-lg border px-2.5 py-1.5 text-center font-mono text-xs ${
                        val !== undefined
                          ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-200"
                          : active
                            ? "border-amber-400 bg-amber-400/20 text-amber-200"
                            : "border-zinc-800 bg-zinc-950 text-zinc-500"
                      }`}
                    >
                      <div className="text-[10px]">{lbl}</div>
                      <div className="font-bold">
                        {val !== undefined
                          ? `${(val / 1000).toFixed(2)}s`
                          : active
                            ? "..."
                            : "—"}
                      </div>
                    </div>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => {
                  if (splitStep < 0 || splitStep >= 5) startMultiSplit();
                  else advanceMultiSplit();
                }}
                className="min-h-11 lg:min-h-9 cursor-pointer rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-amber-300"
              >
                {splitStep < 0 || splitStep >= 5
                  ? "Começar Medição"
                  : `Marcar ${SPLIT_STAGE_LABELS[splitStep]}`}
              </button>
            </div>

            {capturedSamples.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800 pt-2.5 text-xs">
                <span className="text-zinc-400">
                  Solves medidas:{" "}
                  <strong className="text-zinc-200">{capturedSamples.length}</strong>
                </span>
                <button
                  type="button"
                  onClick={applyCapturedSamples}
                  className="min-h-11 lg:min-h-8 cursor-pointer rounded-lg bg-emerald-400 px-3.5 py-1.5 font-bold text-zinc-950 hover:bg-emerald-300"
                >
                  Salvar Diagnóstico no Meu Perfil
                </button>
              </div>
            )}
          </div>
        )}

        {/* Honest Empty State vs Visual Breakdown */}
        {!hasMeasuredSplits ? (
          <div className="mt-4 rounded-xl border border-dashed border-zinc-800 bg-zinc-900/40 p-5 text-center">
            <p className="text-sm font-semibold text-zinc-200">
              Você ainda não mediu suas fases separadas
            </p>
            <p className="mx-auto mt-1 max-w-xl text-xs text-zinc-400">
              Use o botão verde <strong>Medir Minhas Fases Agora</strong> acima (leva menos de 1 minuto)
              {active3x3AvgMs
                ? " ou clique em Puxar da média do Timer no topo para criar uma estimativa automática."
                : "."}
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {/* Visual Horizontal Stacked Bar */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-zinc-200">
                  Divisão do seu tempo total ({(effectiveTotalMs / 1000).toFixed(2)}s)
                </span>
                <span className="text-zinc-400">
                  Ideal: Cruz ~12% · F2L ~50% · OLL ~18% · PLL ~20%
                </span>
              </div>
              <div className="flex h-4 w-full overflow-hidden rounded-full bg-zinc-950">
                {diagnosticRows.map((row) => (
                  <div
                    key={row.key}
                    style={{ width: `${Math.max(5, row.pct)}%` }}
                    title={`${row.label}: ${(row.userMs / 1000).toFixed(2)}s (${row.pct}%)`}
                    className={`${row.barColor} border-r border-zinc-950 transition-all duration-300`}
                  />
                ))}
              </div>
            </div>

            {/* Clean Phase Cards */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {diagnosticRows.map((row) => (
                <div
                  key={row.key}
                  className={`flex flex-col justify-between rounded-xl border p-3.5 ${
                    row.hasPositiveDeviation
                      ? "border-amber-400/45 bg-amber-400/5"
                      : "border-zinc-800 bg-zinc-900/50"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-zinc-100">
                        {row.label}
                      </span>
                      <span
                        className={`font-mono text-[11px] font-bold ${
                          row.hasPositiveDeviation
                            ? "text-amber-300"
                            : "text-emerald-400"
                        }`}
                      >
                        {row.pct}%
                      </span>
                    </div>
                    <div className="mt-1 font-mono text-lg font-extrabold tabular-nums text-zinc-50">
                      {(row.userMs / 1000).toFixed(2)}s
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
                      {row.hasPositiveDeviation ? (
                        <span className="inline-flex items-start gap-1 text-amber-200">
                          <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-amber-400" />
                          <span>Acima do ideal ({row.idealRatioLabel})</span>
                        </span>
                      ) : (
                        <span className="text-emerald-300">Equilibrado ✓</span>
                      )}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onLaunchExercise(row.recommendedCategory, {
                        subTab:
                          row.recommendedCategory === "c4_two_sided_pll"
                            ? "two_sided_pll"
                            : "today",
                        startImmediately:
                          row.recommendedCategory !== "c4_two_sided_pll",
                      })
                    }
                    className="mt-3 inline-flex min-h-11 lg:min-h-8 w-full cursor-pointer items-center justify-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-[11px] font-bold text-zinc-100 hover:border-amber-400/60 hover:text-amber-200"
                  >
                    <Play className="h-3 w-3 fill-current text-amber-400" />
                    Treinar fase
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Collapsible Manual / Advanced Settings */}
        <div className="mt-4 border-t border-zinc-800/80 pt-3">
          <button
            type="button"
            onClick={() => setAdvancedOpen((v) => !v)}
            aria-expanded={advancedOpen}
            className="inline-flex min-h-11 lg:min-h-8 cursor-pointer items-center gap-1.5 text-xs font-semibold text-zinc-400 transition hover:text-zinc-200"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>
              Editar tempos manualmente &amp; escolher estilo de treino (opcional)
            </span>
            {advancedOpen ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>

          {advancedOpen && (
            <div className="mt-3 space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {diagnosticRows.map((row) => (
                  <div key={row.key}>
                    <label className="mb-1 block text-[11px] font-semibold text-zinc-300">
                      {row.label} (seg)
                    </label>
                    <input
                      type="number"
                      step="0.05"
                      min="0.1"
                      max="40"
                      value={Number((row.userMs / 1000).toFixed(2))}
                      onChange={(e) => {
                        const nextMs = Math.max(
                          100,
                          Math.round((Number(e.target.value) || 0.5) * 1000)
                        );
                        onUpdateCurriculum({
                          levelConfigured: true,
                          splits: {
                            ...splits,
                            [row.key]: nextMs,
                            totalMs: effectiveTotalMs - row.userMs + nextMs,
                            updatedAt: new Date().toISOString(),
                          },
                        });
                      }}
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 font-mono text-base lg:text-xs font-bold text-amber-200 focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                ))}
              </div>

              <div>
                <div className="mb-2 text-xs font-semibold text-zinc-300">
                  Preferência de Aquecimento (Estilo)
                </div>
                <div className="grid gap-2.5 md:grid-cols-3">
                  {STYLE_TRACKS.map((st) => {
                    const active = curriculum.styleTrack === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() =>
                          onUpdateCurriculum({
                            styleTrack: st.id as StyleTrackId,
                          })
                        }
                        className={`min-h-11 cursor-pointer rounded-xl border p-3 text-left transition ${
                          active
                            ? "border-amber-400/70 bg-amber-400/10"
                            : "border-zinc-800 bg-zinc-950/70 hover:border-zinc-700"
                        }`}
                      >
                        <div className="text-xs font-bold text-zinc-100">
                          {st.title}
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
                          {st.summary}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 3. 3-Week Cycle (Synced automatically with completed sessions!) */}
      <section className="rounded-2xl border border-zinc-800/90 bg-zinc-950/80 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-amber-400" />
            <div>
              <h3 className="text-base font-bold text-zinc-100">
                3. Plano de 3 Semanas
              </h3>
              <p className="text-xs text-zinc-400">
                Semana 1 limpa pausas · Semana 2 ganha velocidade · Semana 3 testa em ritmo de campeonato.
              </p>
            </div>
          </div>

          <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-900 p-1">
            {PERIODIZATION_WEEKS.map((w) => {
              const active = curriculum.activeWeek === w.week;
              return (
                <button
                  key={w.week}
                  type="button"
                  onClick={() => onUpdateCurriculum({ activeWeek: w.week })}
                  className={`min-h-11 lg:min-h-8 cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? "bg-amber-400 text-zinc-950"
                      : "text-zinc-400 hover:text-zinc-100"
                  }`}
                >
                  Semana {w.week}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
          {(() => {
            const weekDone = activeWeekSpec.blocks.filter(
              (b) =>
                Boolean(curriculum.completedBlocks[b.id]) ||
                practicedCategories.has(b.category)
            ).length;
            const weekTotal = activeWeekSpec.blocks.length;
            const weekPct =
              weekTotal > 0 ? Math.round((weekDone / weekTotal) * 100) : 0;
            return (
              <div className="mb-3 rounded-lg border border-zinc-800/80 bg-zinc-950/70 p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-zinc-200">
                    {activeWeekSpec.title}
                  </span>
                  <span className="font-mono font-bold tabular-nums text-emerald-300">
                    {weekDone}/{weekTotal} concluídos ({weekPct}%)
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-zinc-800">
                  <div
                    className="h-full rounded-full bg-emerald-400 transition-all duration-300"
                    style={{ width: `${weekPct}%` }}
                  />
                </div>
              </div>
            );
          })()}

          <div className="mt-3 space-y-2">
            {activeWeekSpec.blocks.map((blk) => {
              const checked =
                Boolean(curriculum.completedBlocks[blk.id]) ||
                practicedCategories.has(blk.category);
              return (
                <div
                  key={blk.id}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition ${
                    checked
                      ? "border-emerald-500/40 bg-emerald-500/5"
                      : "border-zinc-800 bg-zinc-950/70"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onToggleBlock(blk.id)}
                    className="flex min-h-11 flex-1 cursor-pointer items-center gap-2.5 text-left"
                  >
                    {checked ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    ) : (
                      <Circle className="h-4 w-4 shrink-0 text-zinc-600" />
                    )}
                    <div>
                      <div
                        className={`text-xs font-bold ${
                          checked
                            ? "text-emerald-200"
                            : "text-zinc-100"
                        }`}
                      >
                        {blk.label}
                      </div>
                      <div className="text-[11px] text-zinc-400">{blk.detail}</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onLaunchExercise(blk.category, {
                        durationMinutes: blk.durationMinutes,
                        suggestedBpm: blk.suggestedBpm,
                        subTab:
                          blk.category === "phase_drill"
                            ? "phase_drills"
                            : "today",
                        startImmediately: blk.category !== "phase_drill",
                      })
                    }
                    className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-1.5 text-xs font-bold text-zinc-950 hover:bg-amber-300"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    Começar
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
