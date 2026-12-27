"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Circle,
  Download,
  HelpCircle,
  Play,
  RotateCcw,
  Timer,
} from "lucide-react";
import {
  CFOP_SPLIT_BENCHMARKS,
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
} from "@/types/cfop";

interface CfopDiagnosticsPanelProps {
  curriculum: TrainingCurriculumState;
  active3x3AvgMs: number | null;
  onUpdateCurriculum: (patch: Partial<TrainingCurriculumState>) => void;
  onToggleBlock: (blockKey: string) => void;
  onLaunchExercise: (
    category: DrillCategory,
    options?: { durationMinutes?: 5 | 8 | 10; suggestedBpm?: number; subTab?: "exercises" | "two_sided_pll" | "phase_drills" }
  ) => void;
  onOpenTutorial?: () => void;
}

const SPLIT_STAGE_LABELS = [
  "Cruz",
  "Par F2L 1",
  "Pares 2–4",
  "OLL",
  "PLL",
] as const;

export function CfopDiagnosticsPanel({
  curriculum,
  active3x3AvgMs,
  onUpdateCurriculum,
  onToggleBlock,
  onLaunchExercise,
  onOpenTutorial,
}: CfopDiagnosticsPanelProps) {
  const [multiSplitOpen, setMultiSplitOpen] = useState(false);
  const [benchScramble, setBenchScramble] = useState("Gerando scramble WCA...");
  const [splitStep, setSplitStep] = useState<number>(-1); // -1 idle, 0..4 running stages, 5 done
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
    onUpdateCurriculum({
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
  };

  const handleImportWcaAvg = () => {
    if (!active3x3AvgMs || active3x3AvgMs <= 0) return;
    const total = Math.round(active3x3AvgMs);
    onUpdateCurriculum({
      splits: {
        ...curriculum.splits,
        totalMs: total,
        crossMs: Math.round(total * 0.11),
        f2lPair1Ms: Math.round(total * 0.12),
        f2lPairs234Ms: Math.round(total * 0.39),
        ollMs: Math.round(total * 0.18),
        pllMs: Math.round(total * 0.2),
        updatedAt: new Date().toISOString(),
      },
    });
  };

  const splits = curriculum.splits;
  const sumSplitsMs =
    splits.crossMs +
    splits.f2lPair1Ms +
    splits.f2lPairs234Ms +
    splits.ollMs +
    splits.pllMs;
  const effectiveTotalMs = Math.max(100, sumSplitsMs || splits.totalMs);
  const currentTps = Number(
    (splits.estimatedStm / (effectiveTotalMs / 1000)).toFixed(2)
  );
  const activeProfile =
    KINEMATIC_PROFILES.find((p) => p.id === curriculum.targetProfile) ??
    KINEMATIC_PROFILES[1];
  const activeWeekSpec =
    PERIODIZATION_WEEKS.find((w) => w.week === curriculum.activeWeek) ??
    PERIODIZATION_WEEKS[0];

  const diagnosticRows = useMemo(() => {
    return CFOP_SPLIT_BENCHMARKS.map((b) => {
      const userMs = splits[b.key];
      const pct = Number(((userMs / effectiveTotalMs) * 100).toFixed(1));
      const targetMs = b.targetsMs[curriculum.targetProfile];
      const hasPositiveDeviation = pct > b.maxPct || userMs > targetMs * 1.08;
      return {
        ...b,
        userMs,
        pct,
        targetMs,
        hasPositiveDeviation,
      };
    });
  }, [splits, effectiveTotalMs, curriculum.targetProfile]);

  const f2lTotalMs = splits.f2lPair1Ms + splits.f2lPairs234Ms;
  const f2lTotalPct = ((f2lTotalMs / effectiveTotalMs) * 100).toFixed(1);

  return (
    <div className="space-y-6">
      {/* Friendly 4-Step Method Strip */}
      <section className="rounded-2xl border border-amber-400/25 bg-gradient-to-br from-amber-500/10 via-zinc-950 to-zinc-950 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-zinc-100 sm:text-base">
              Como baixar seus tempos em 4 passos simples
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              Você não precisa decorar tudo de uma vez: siga este ciclo curto de 10 minutos por dia.
            </p>
          </div>
          {onOpenTutorial && (
            <button
              type="button"
              onClick={onOpenTutorial}
              className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-amber-300 transition hover:border-amber-400/50"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span>Entender o método</span>
            </button>
          )}
        </div>
        <div className="mt-3.5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { step: "1", title: "Meça suas fases", desc: "Descubra onde vai mais tempo (Cruz, F2L, OLL ou PLL)." },
            { step: "2", title: "Aqueça 5 min", desc: "Solte os dedos ou firme o ritmo no metrônomo." },
            { step: "3", title: "Ataque o gargalo", desc: "Treine só a etapa que mais pesa no seu tempo." },
            { step: "4", title: "Teste no Timer", desc: "Valide a evolução em 5 ou 12 solves completas." },
          ].map((item) => (
            <div
              key={item.step}
              className="flex items-start gap-2.5 rounded-xl border border-zinc-800/80 bg-zinc-900/60 p-3"
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-amber-400 font-mono text-xs font-extrabold text-zinc-950">
                {item.step}
              </span>
              <div>
                <div className="text-xs font-bold text-zinc-100">{item.title}</div>
                <div className="mt-0.5 text-[11px] leading-relaxed text-zinc-400">{item.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 1: Pace & Efficiency */}
      <section className="rounded-2xl border border-zinc-800/90 bg-zinc-950/80 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold tracking-tight text-zinc-100">
              Seu Ritmo &amp; Eficiência
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              Menos giros ou giros mais contínuos derrubam seu tempo (
              <code className="rounded bg-zinc-900 px-1.5 py-0.5 font-mono text-amber-300">
                T = STM / TPS
              </code>
              ).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-900 p-1">
              {KINEMATIC_PROFILES.map((prof) => {
                const active = curriculum.targetProfile === prof.id;
                return (
                  <button
                    key={prof.id}
                    type="button"
                    onClick={() =>
                      onUpdateCurriculum({ targetProfile: prof.id as TargetProfileId })
                    }
                    className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      active
                        ? "bg-amber-400 text-zinc-950"
                        : "text-zinc-400 hover:text-zinc-100"
                    }`}
                  >
                    Meta {prof.label}
                  </button>
                );
              })}
            </div>
            {onOpenTutorial && (
              <button
                type="button"
                onClick={onOpenTutorial}
                aria-label="Tutorial do módulo Diagnóstico e Plano"
                title="Como usar Diagnóstico & Plano"
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-900 px-2.5 py-2 text-xs font-semibold text-zinc-300 transition hover:border-amber-400/50 hover:text-amber-300"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                <span>?</span>
              </button>
            )}
          </div>
        </div>

        {/* Target Profile Card + Live T = STM / TPS */}
        <div className="mt-4 grid gap-3 lg:grid-cols-4">
          <div className="rounded-xl border border-amber-400/30 bg-amber-400/5 p-3.5 lg:col-span-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Alvo {activeProfile.label} ({activeProfile.targetTimeLabel})
              </span>
              <span className="font-mono text-xs text-zinc-300">
                {activeProfile.stmRange} · {activeProfile.tpsRange}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
              {activeProfile.characteristics}
            </p>
            <p className="mt-1 text-[11px] text-zinc-400">
              Pausas esperadas: <strong className="text-zinc-200">{activeProfile.pauseProfile}</strong>
            </p>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3.5 text-center">
            <div className="text-[11px] text-zinc-400">Seu Tempo (Soma Splits)</div>
            <div className="mt-1 font-mono text-2xl font-extrabold text-zinc-50">
              {(effectiveTotalMs / 1000).toFixed(2)}s
            </div>
            <div className="mt-1 flex items-center justify-center gap-1.5 text-[11px] text-zinc-400">
              <span>STM est.:</span>
              <input
                type="number"
                min={30}
                max={90}
                value={splits.estimatedStm}
                onChange={(e) =>
                  onUpdateCurriculum({
                    splits: {
                      ...splits,
                      estimatedStm: Math.max(30, Math.min(90, Number(e.target.value) || 55)),
                    },
                  })
                }
                className="w-12 rounded border border-zinc-700 bg-zinc-950 px-1.5 py-0.5 text-center font-mono text-xs text-amber-300"
              />
            </div>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3.5 text-center">
            <div className="text-[11px] text-zinc-400">Seu TPS Efetivo Real</div>
            <div className="mt-1 font-mono text-2xl font-extrabold text-emerald-400">
              {currentTps} <span className="text-sm font-normal">TPS</span>
            </div>
            <div className="mt-1 text-[11px] text-zinc-500">
              Alvo {activeProfile.label}: {activeProfile.targetTps} TPS / {activeProfile.targetStm} STM
            </div>
          </div>
        </div>

        {/* Style Track Selector */}
        <div className="mt-3 grid gap-2.5 md:grid-cols-3">
          {STYLE_TRACKS.map((st) => {
            const active = curriculum.styleTrack === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() =>
                  onUpdateCurriculum({ styleTrack: st.id as StyleTrackId })
                }
                className={`cursor-pointer rounded-xl border p-3 text-left transition ${
                  active
                    ? "border-sky-400/70 bg-sky-400/10"
                    : "border-zinc-800 bg-zinc-900/50 hover:border-zinc-700"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-zinc-100">{st.title}</span>
                  <span className="font-mono text-[10px] text-sky-300">{st.tpsTarget}</span>
                </div>
                <div className="text-[11px] font-medium text-amber-300/90">{st.exemplars}</div>
                <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">{st.summary}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Section 2: CFOP Splits Telemetry & Multi-Split Benchmark */}
      <section className="rounded-2xl border border-zinc-800/90 bg-zinc-950/80 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-amber-400" />
            <div>
              <h3 className="text-sm font-bold text-zinc-100">
                Matriz de Telemetria & Diagnóstico (CFOP Splits)
              </h3>
              <p className="text-xs text-zinc-500">
                F2L combinado atual: {(f2lTotalMs / 1000).toFixed(2)}s ({f2lTotalPct}% · ideal 48%–52%). Desvios positivos apontam seu gargalo exato.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {active3x3AvgMs && (
              <button
                type="button"
                onClick={handleImportWcaAvg}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs font-semibold text-zinc-200 hover:border-amber-400/60"
              >
                <Download className="h-3.5 w-3.5 text-amber-400" />
                Estimar da Média 3×3 ({(active3x3AvgMs / 1000).toFixed(2)}s)
              </button>
            )}
            <button
              type="button"
              onClick={() => setMultiSplitOpen((o) => !o)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                multiSplitOpen
                  ? "border-emerald-400 bg-emerald-400 text-zinc-950"
                  : "border-emerald-400/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25"
              }`}
            >
              <Timer className="h-3.5 w-3.5" />
              {multiSplitOpen ? "Fechar Cronômetro Multi-Split" : "Medir Splits Reais (Espaço)"}
            </button>
          </div>
        </div>

        {/* Multi-Split Benchmark Drawer */}
        {multiSplitOpen && (
          <div className="mt-4 rounded-xl border border-emerald-500/30 bg-zinc-900/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-bold text-emerald-300">
                  Cronômetro Multi-Split CFOP
                </span>
                <p className="text-[11px] text-zinc-400">
                  Pressione <kbd className="rounded border border-zinc-700 bg-zinc-950 px-1">Espaço</kbd> para iniciar e depois pressione ao concluir cada etapa:{" "}
                  <strong className="text-zinc-200">Cruz → Par 1 → Pares 2–4 → OLL → PLL</strong>.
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
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-xs text-zinc-300 hover:text-white"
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
                        {val !== undefined ? `${(val / 1000).toFixed(2)}s` : active ? "..." : "—"}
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
                className="cursor-pointer rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-amber-300"
              >
                {splitStep < 0 || splitStep >= 5
                  ? "Iniciar"
                  : `Marcar ${SPLIT_STAGE_LABELS[splitStep]}`}
              </button>
            </div>

            {capturedSamples.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800 pt-2.5 text-xs">
                <span className="text-zinc-400">
                  Amostras coletadas: <strong className="text-zinc-200">{capturedSamples.length}</strong>
                </span>
                <button
                  type="button"
                  onClick={applyCapturedSamples}
                  className="cursor-pointer rounded-lg bg-emerald-400 px-3 py-1 font-bold text-zinc-950 hover:bg-emerald-300"
                >
                  Aplicar Média à Matriz de Diagnóstico
                </button>
              </div>
            )}
          </div>
        )}

        {/* Diagnostics Table */}
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-800 text-[11px] uppercase tracking-wider text-zinc-500">
                <th className="py-2 pr-3">Fase CFOP</th>
                <th className="py-2 pr-3">Ideal</th>
                <th className="py-2 pr-3">Seu Tempo (s)</th>
                <th className="py-2 pr-3">% Atual</th>
                <th className="py-2 pr-3">Meta {activeProfile.label}</th>
                <th className="py-2 pr-3">Diagnóstico / Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {diagnosticRows.map((row) => (
                <tr key={row.key} className="align-middle">
                  <td className="py-2.5 pr-3 font-semibold text-zinc-100">
                    {row.label}
                  </td>
                  <td className="py-2.5 pr-3 font-mono text-zinc-400">
                    {row.idealRatioLabel}
                  </td>
                  <td className="py-2.5 pr-3">
                    <input
                      type="number"
                      step="0.05"
                      min="0.1"
                      max="30"
                      value={Number((row.userMs / 1000).toFixed(2))}
                      onChange={(e) => {
                        const nextMs = Math.max(
                          100,
                          Math.round((Number(e.target.value) || 0.5) * 1000)
                        );
                        onUpdateCurriculum({
                          splits: {
                            ...splits,
                            [row.key]: nextMs,
                            totalMs:
                              effectiveTotalMs - row.userMs + nextMs,
                          },
                        });
                      }}
                      className="w-20 rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-1 font-mono text-xs font-bold text-amber-200 focus:border-amber-400 focus:outline-none"
                    />
                  </td>
                  <td
                    className={`py-2.5 pr-3 font-mono font-bold ${
                      row.hasPositiveDeviation
                        ? "text-rose-400"
                        : "text-emerald-400"
                    }`}
                  >
                    {row.pct}%
                  </td>
                  <td className="py-2.5 pr-3 font-mono text-zinc-300">
                    {(row.targetMs / 1000).toFixed(2)}s
                  </td>
                  <td className="py-2.5 pr-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {row.hasPositiveDeviation ? (
                        <span className="inline-flex items-start gap-1 text-[11px] text-amber-200/90">
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                          <span>{row.diagnosticText}</span>
                        </span>
                      ) : (
                        <span className="text-[11px] text-emerald-400/90">
                          Dentro da proporção alvo ✓
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          onLaunchExercise(row.recommendedCategory, {
                            subTab:
                              row.recommendedCategory === "c4_two_sided_pll"
                                ? "two_sided_pll"
                                : "exercises",
                          })
                        }
                        className="shrink-0 cursor-pointer rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[11px] font-semibold text-zinc-200 hover:border-amber-400/60 hover:text-amber-200"
                      >
                        Treinar: {row.recommendedLabel}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 7: 3-Week Periodization Curriculum */}
      <section className="rounded-2xl border border-zinc-800/90 bg-zinc-950/80 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-sky-400" />
            <div>
              <h3 className="text-sm font-bold text-zinc-100">
                Currículo de Periodização (Ciclo de 3 Semanas)
              </h3>
              <p className="text-xs text-zinc-500">
                Separe a assimilação técnica da velocidade máxima e do estresse competitivo WCA.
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
                  className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? "bg-sky-400 text-zinc-950"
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
            const weekDone = activeWeekSpec.blocks.filter((b) =>
              Boolean(curriculum.completedBlocks[b.id])
            ).length;
            const weekTotal = activeWeekSpec.blocks.length;
            const weekPct =
              weekTotal > 0 ? Math.round((weekDone / weekTotal) * 100) : 0;
            return (
              <div className="mb-3 rounded-lg border border-zinc-800/80 bg-zinc-950/70 p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-zinc-300">
                    Progresso da Semana {activeWeekSpec.week}
                  </span>
                  <span className="font-mono font-bold tabular-nums text-sky-300">
                    {weekDone}/{weekTotal} blocos ({weekPct}%)
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-zinc-800">
                  <div
                    className="h-full rounded-full bg-sky-400 transition-all duration-300"
                    style={{ width: `${weekPct}%` }}
                  />
                </div>
              </div>
            );
          })()}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-bold text-zinc-100">
              {activeWeekSpec.title}
            </h4>
            <span className="rounded-full border border-sky-400/30 bg-sky-400/10 px-2.5 py-0.5 text-[11px] font-semibold text-sky-300">
              Volume Diário: {activeWeekSpec.dailyVolume}
            </span>
          </div>
          <p className="mt-1 text-xs text-zinc-400">
            <strong className="text-zinc-200">Foco:</strong> {activeWeekSpec.primaryFocus} ·{" "}
            <strong className="text-emerald-300">Validação:</strong> {activeWeekSpec.validationGoal}
          </p>

          <div className="mt-3 space-y-2">
            {activeWeekSpec.blocks.map((blk) => {
              const checked = Boolean(curriculum.completedBlocks[blk.id]);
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
                    className="flex flex-1 cursor-pointer items-center gap-2.5 text-left"
                  >
                    {checked ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    ) : (
                      <Circle className="h-4 w-4 shrink-0 text-zinc-600" />
                    )}
                    <div>
                      <div
                        className={`text-xs font-bold ${
                          checked ? "text-zinc-400 line-through" : "text-zinc-100"
                        }`}
                      >
                        {blk.label}
                      </div>
                      <div className="text-[11px] text-zinc-500">{blk.detail}</div>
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
                            : "exercises",
                      })
                    }
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-zinc-950 hover:bg-amber-300"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    Iniciar Bloco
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
