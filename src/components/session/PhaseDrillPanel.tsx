"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Flag, HelpCircle, Layers, Play, RotateCcw, ShieldCheck, Square, Trophy } from "lucide-react";
import { INITIAL_CFOP_CASES } from "@/data/cfopData";
import { INITIAL_F2L_CASES } from "@/data/f2lData";
import { solveAllSixCrosses, type CrossColorResult } from "@/lib/crossSolver";
import {
  formatTimeMs,
  generateLastLayerScramble,
  generateScramble,
  invertAlgorithm,
} from "@/lib/cubeUtils";
import { calcWcaWindow } from "@/lib/timerUtils";
import { generate3x3WcaScrambleAsync } from "@/lib/wcaScrambles";
import type { TargetProfileId, TimerPenalty } from "@/types/cfop";
import { ScrambleNetDiagram } from "../ScrambleNetDiagram";

type IsolationMode = "cross_only" | "pair1_only" | "last_two_pairs" | "lsll";

interface PhaseDrillPanelProps {
  active3x3Ao12Ms: number | null;
  onOpenTutorial?: () => void;
}

const GHOST_PRESETS: { id: TargetProfileId | "my_ao12"; label: string; targetMs: number }[] = [
  { id: "sub30", label: "Ghost Sub-30 (28,0s)", targetMs: 28000 },
  { id: "sub20", label: "Ghost Sub-20 (18,5s)", targetMs: 18500 },
  { id: "sub15", label: "Ghost Sub-15 (14,0s)", targetMs: 14000 },
  { id: "sub10", label: "Ghost Sub-10 (9,50s)", targetMs: 9500 },
  { id: "sub7", label: "Ghost Sub-7 (6,50s)", targetMs: 6500 },
  { id: "sub5", label: "Ghost Sub-5 (4,80s)", targetMs: 4800 },
  { id: "my_ao12", label: "Ghost Minha Ao12", targetMs: 15000 },
];

export function PhaseDrillPanel({
  active3x3Ao12Ms,
  onOpenTutorial,
}: PhaseDrillPanelProps) {
  const [section, setSection] = useState<"isolation" | "wca_ghost">("isolation");

  // Phase Drill Isolation state
  const [isolationMode, setIsolationMode] = useState<IsolationMode>("cross_only");
  const [phaseScramble, setPhaseScramble] = useState("R U F' D2 L2 B' U R2");
  const [crossSolutions, setCrossSolutions] = useState<CrossColorResult[] | null>(null);
  const [phaseTimes, setPhaseTimes] = useState<{ id: number; ms: number; scramble: string }[]>([]);

  // Shared lightweight Spacebar timer
  const [timerState, setTimerState] = useState<"idle" | "inspecting" | "running">("idle");
  const [displayMs, setDisplayMs] = useState(0);
  const [inspectionLeftMs, setInspectionLeftMs] = useState(15000);
  const [pendingPenalty, setPendingPenalty] = useState<TimerPenalty>("OK");

  // WCA Sim / Ghost state
  const [simFormat, setSimFormat] = useState<5 | 12>(5);
  const [ghostId, setGhostId] = useState<TargetProfileId | "my_ao12">("sub20");
  const [simScramble, setSimScramble] = useState("R U R' F' U L2 D' B2 U");
  const [simSolves, setSimSolves] = useState<
    { ms: number; penalty: TimerPenalty; effectiveMs: number; ghostMs: number }[]
  >([]);

  const startRef = useRef<number>(0);
  const inspStartRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);
  const inspIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const phaseReqSeqRef = useRef<number>(0);
  const simReqSeqRef = useRef<number>(0);

  const buildIsolationScramble = useCallback((mode: IsolationMode): string => {
    if (mode === "cross_only") {
      return generateScramble(18);
    }
    if (mode === "pair1_only") {
      const f2l = INITIAL_F2L_CASES[Math.floor(Math.random() * INITIAL_F2L_CASES.length)];
      return `${generateScramble(6)} ${invertAlgorithm(f2l.selectedAlg)}`.trim();
    }
    if (mode === "last_two_pairs") {
      const a = INITIAL_F2L_CASES[Math.floor(Math.random() * INITIAL_F2L_CASES.length)];
      const b = INITIAL_F2L_CASES[Math.floor(Math.random() * INITIAL_F2L_CASES.length)];
      const oll = INITIAL_CFOP_CASES[Math.floor(Math.random() * 57)];
      return `${invertAlgorithm(oll.selectedAlg)} U ${invertAlgorithm(a.selectedAlg)} y ${invertAlgorithm(b.selectedAlg)}`.trim();
    }
    // LS + LL
    const ls = INITIAL_F2L_CASES[Math.floor(Math.random() * INITIAL_F2L_CASES.length)];
    const oll = INITIAL_CFOP_CASES[Math.floor(Math.random() * 57)];
    const pll = INITIAL_CFOP_CASES[57 + Math.floor(Math.random() * 21)];
    return `${generateLastLayerScramble(oll.selectedAlg, pll.selectedAlg)} ${invertAlgorithm(ls.selectedAlg)}`.trim();
  }, []);

  const refreshPhaseScramble = useCallback(
    (mode: IsolationMode) => {
      const reqId = ++phaseReqSeqRef.current;
      if (mode === "cross_only") {
        void generate3x3WcaScrambleAsync().then((scr) => {
          if (phaseReqSeqRef.current !== reqId) return;
          setPhaseScramble(scr);
        });
        return;
      }
      setPhaseScramble(buildIsolationScramble(mode));
    },
    [buildIsolationScramble]
  );

  const refreshSimScramble = useCallback(() => {
    const reqId = ++simReqSeqRef.current;
    void generate3x3WcaScrambleAsync().then((scr) => {
      if (simReqSeqRef.current !== reqId) return;
      setSimScramble(scr);
    });
  }, []);

  useEffect(() => {
    const phaseReqId = ++phaseReqSeqRef.current;
    const simReqId = ++simReqSeqRef.current;
    void generate3x3WcaScrambleAsync().then((scr) => {
      if (phaseReqSeqRef.current !== phaseReqId) return;
      setPhaseScramble(scr);
    });
    void generate3x3WcaScrambleAsync().then((scr) => {
      if (simReqSeqRef.current !== simReqId) return;
      setSimScramble(scr);
    });
  }, []);

  const stopAllTimers = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (inspIntervalRef.current) {
      clearInterval(inspIntervalRef.current);
      inspIntervalRef.current = null;
    }
  }, []);

  useEffect(() => () => stopAllTimers(), [stopAllTimers]);

  const ghostBaseMs = useMemo(() => {
    if (ghostId === "my_ao12" && active3x3Ao12Ms && active3x3Ao12Ms > 0) {
      return active3x3Ao12Ms;
    }
    return GHOST_PRESETS.find((g) => g.id === ghostId)?.targetMs ?? 6500;
  }, [ghostId, active3x3Ao12Ms]);

  const startWcaInspection = () => {
    stopAllTimers();
    inspStartRef.current = performance.now();
    setInspectionLeftMs(15000);
    setPendingPenalty("OK");
    setTimerState("inspecting");
    inspIntervalRef.current = setInterval(() => {
      const elapsed = performance.now() - inspStartRef.current;
      const rem = 15000 - elapsed;
      setInspectionLeftMs(rem);
      if (elapsed >= 17000) setPendingPenalty("DNF");
      else if (elapsed >= 15000) setPendingPenalty("+2");
      else setPendingPenalty("OK");
    }, 50);
  };

  const startSolveClock = () => {
    if (inspIntervalRef.current) {
      clearInterval(inspIntervalRef.current);
      inspIntervalRef.current = null;
    }
    startRef.current = performance.now();
    setDisplayMs(0);
    setTimerState("running");
    const tick = () => {
      setDisplayMs(Math.round(performance.now() - startRef.current));
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  const stopSolveClock = () => {
    stopAllTimers();
    const rawMs = Math.max(50, Math.round(performance.now() - startRef.current));
    setDisplayMs(rawMs);
    setTimerState("idle");

    if (section === "isolation") {
      setPhaseTimes((prev) => [
        { id: Date.now(), ms: rawMs, scramble: phaseScramble },
        ...prev.slice(0, 19),
      ]);
      if (isolationMode === "cross_only") {
        setCrossSolutions(solveAllSixCrosses(phaseScramble));
      } else {
        setCrossSolutions(null);
      }
      refreshPhaseScramble(isolationMode);
    } else {
      const effectiveMs =
        pendingPenalty === "DNF"
          ? Number.POSITIVE_INFINITY
          : pendingPenalty === "+2"
            ? rawMs + 2000
            : rawMs;
      // Ghost varies +-4% deterministically around target
      const jitter = 0.96 + ((simSolves.length * 37) % 9) * 0.01;
      const ghostMs = Math.round(ghostBaseMs * jitter);
      setSimSolves((prev) =>
        prev.length >= simFormat
          ? [{ ms: rawMs, penalty: pendingPenalty, effectiveMs, ghostMs }]
          : [...prev, { ms: rawMs, penalty: pendingPenalty, effectiveMs, ghostMs }]
      );
      refreshSimScramble();
    }
  };

  const handleActionButton = () => {
    if (timerState === "idle") {
      if (section === "wca_ghost") startWcaInspection();
      else startSolveClock();
    } else if (timerState === "inspecting") {
      startSolveClock();
    } else {
      stopSolveClock();
    }
  };

  // Standard Deviation & WCA avg for simulation
  const simMetrics = useMemo(() => {
    if (simSolves.length === 0) return { sdSec: null, userWins: 0, ghostWins: 0, avgMs: null };
    const valid = simSolves
      .map((s) => s.effectiveMs)
      .filter((x) => Number.isFinite(x));
    let sdSec: number | null = null;
    if (valid.length >= 2) {
      const mean = valid.reduce((a, b) => a + b, 0) / valid.length;
      const variance =
        valid.reduce((a, b) => a + (b - mean) ** 2, 0) / valid.length;
      sdSec = Number((Math.sqrt(variance) / 1000).toFixed(2));
    }
    let userWins = 0;
    let ghostWins = 0;
    for (const s of simSolves) {
      if (s.effectiveMs < s.ghostMs) userWins++;
      else ghostWins++;
    }
    const effTimes = simSolves.map((s) =>
      s.penalty === "DNF" ? null : s.effectiveMs
    );
    const avgMs =
      simSolves.length >= simFormat
        ? calcWcaWindow(effTimes, simSolves.length - 1, simFormat)
        : null;
    return { sdSec, userWins, ghostWins, avgMs };
  }, [simSolves, simFormat]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800/90 bg-zinc-950/80 p-4">
        <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-900 p-1">
          <button
            type="button"
            onClick={() => {
              stopAllTimers();
              setTimerState("idle");
              setSection("isolation");
            }}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
              section === "isolation"
                ? "bg-amber-400 text-zinc-950"
                : "text-zinc-400 hover:text-zinc-100"
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Phase Drill Trainer (Isolamento)
          </button>
          <button
            type="button"
            onClick={() => {
              stopAllTimers();
              setTimerState("idle");
              setSection("wca_ghost");
            }}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
              section === "wca_ghost"
                ? "bg-emerald-400 text-zinc-950"
                : "text-zinc-400 hover:text-zinc-100"
            }`}
          >
            <Trophy className="h-3.5 w-3.5" />
            Simulação WCA (Ao5 / Ao12) &amp; Ghost
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-zinc-500">
            {section === "isolation"
              ? "Até 5x mais repetições úteis por minuto focando apenas uma fase"
              : "Inspeção rígida WCA 15s (+2 / DNF) · Meta de consistência Semana 3: SD ≤ 0,45s"}
          </span>
          {onOpenTutorial && (
            <button
              type="button"
              onClick={onOpenTutorial}
              aria-label="Tutorial de Phase Drills e Simulação WCA"
              title="Como usar Phase Drills & WCA / Ghost"
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-semibold text-zinc-300 transition hover:border-amber-400/50 hover:text-amber-300"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span>?</span>
            </button>
          )}
        </div>
      </div>

      {section === "isolation" ? (
        <section className="space-y-4 rounded-2xl border border-zinc-800/90 bg-zinc-950/80 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: "cross_only" as const, label: "Apenas Cruz" },
                  { id: "pair1_only" as const, label: "Cruz + Par 1" },
                  { id: "last_two_pairs" as const, label: "Last Two Pairs (L2P)" },
                  { id: "lsll" as const, label: "LS + LL (Último Par + U)" },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setIsolationMode(m.id);
                    refreshPhaseScramble(m.id);
                    setCrossSolutions(null);
                  }}
                  className={`cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                    isolationMode === m.id
                      ? "border-amber-400 bg-amber-400/15 text-amber-200"
                      : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                refreshPhaseScramble(isolationMode);
                setCrossSolutions(null);
              }}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-300 hover:text-white"
            >
              <RotateCcw className="h-3 w-3" />
              Novo Setup
            </button>
          </div>

          <div className="grid gap-4 lg:grid-cols-12">
            <div className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 lg:col-span-7">
              <div className="rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 font-mono text-sm font-semibold text-amber-200">
                {phaseScramble}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 py-2">
                <div className="font-mono text-4xl font-black tabular-nums text-emerald-400">
                  {formatTimeMs(displayMs)}
                </div>
                <button
                  type="button"
                  onClick={handleActionButton}
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold ${
                    timerState === "running"
                      ? "bg-rose-500 text-white"
                      : "bg-emerald-400 text-zinc-950 hover:bg-emerald-300"
                  }`}
                >
                  {timerState === "running" ? (
                    <>
                      <Square className="h-4 w-4 fill-current" /> Parar
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 fill-current" /> Iniciar Rep
                    </>
                  )}
                </button>
              </div>

              {crossSolutions && (
                <div className="rounded-xl border border-sky-400/30 bg-sky-400/5 p-3">
                  <div className="mb-2 text-xs font-bold text-sky-300">
                    Cruz Ótima nas 6 Cores (Scramble Anterior):
                  </div>
                  <div className="grid gap-1.5 sm:grid-cols-2">
                    {crossSolutions.slice(0, 4).map((c) => (
                      <div
                        key={c.face}
                        className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-[11px]"
                      >
                        <span className="flex items-center gap-1.5 font-semibold text-zinc-200">
                          <span
                            className="h-2.5 w-2.5 rounded-sm border border-black/40"
                            style={{ backgroundColor: c.hex }}
                          />
                          {c.label}
                        </span>
                        <span className="font-mono text-amber-300">
                          {c.optimalMoves}m: {c.solution}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-col items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 lg:col-span-5">
              <ScrambleNetDiagram
                scramble={phaseScramble}
                puzzle="333"
                orientation={
                  isolationMode === "cross_only"
                    ? "wca_white_top"
                    : "cfop_yellow_top"
                }
                compact
              />
              {phaseTimes.length > 0 && (
                <div className="mt-3 w-full border-t border-zinc-800 pt-2 text-xs text-zinc-400">
                  Últimas {phaseTimes.length} reps · Média:{" "}
                  <strong className="font-mono text-amber-300">
                    {formatTimeMs(
                      Math.round(
                        phaseTimes.reduce((s, x) => s + x.ms, 0) /
                          phaseTimes.length
                      )
                    )}
                  </strong>
                </div>
              )}
            </div>
          </div>
        </section>
      ) : (
        <section className="space-y-4 rounded-2xl border border-zinc-800/90 bg-zinc-950/80 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-900 p-0.5">
                {([5, 12] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => {
                      setSimFormat(n);
                      setSimSolves([]);
                    }}
                    className={`cursor-pointer rounded-md px-3 py-1 text-xs font-bold ${
                      simFormat === n
                        ? "bg-amber-400 text-zinc-950"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    Ao{n} WCA
                  </button>
                ))}
              </div>
              <select
                value={ghostId}
                onChange={(e) =>
                  setGhostId(e.target.value as TargetProfileId | "my_ao12")
                }
                className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-200"
              >
                {GHOST_PRESETS.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.id === "my_ao12" && active3x3Ao12Ms
                      ? `Ghost Minha Ao12 (${(active3x3Ao12Ms / 1000).toFixed(2)}s)`
                      : g.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-3 text-xs tabular-nums">
              <span className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 font-mono">
                Placar: <strong className="text-emerald-400">Você {simMetrics.userWins}</strong>{" "}
                × <strong className="text-rose-400">{simMetrics.ghostWins} Ghost</strong>
              </span>
              {simMetrics.sdSec !== null && (
                <span
                  className={`rounded-lg border px-2.5 py-1 font-mono font-bold ${
                    simMetrics.sdSec <= 0.45
                      ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-300"
                      : "border-amber-400/40 bg-amber-400/10 text-amber-200"
                  }`}
                >
                  SD: {simMetrics.sdSec}s {simMetrics.sdSec <= 0.45 ? "(Alvo ≤0,45s ✓)" : "(Alvo ≤0,45s)"}
                </span>
              )}
              <button
                type="button"
                onClick={() => setSimSolves([])}
                className="cursor-pointer rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-300 hover:text-white"
              >
                Zerar Série
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 text-center">
            <div className="font-mono text-sm font-semibold text-amber-200">
              {simScramble}
            </div>

            <div className="my-4">
              {timerState === "inspecting" ? (
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-sky-300">
                    Inspeção WCA 15s ({pendingPenalty})
                  </div>
                  <div
                    className={`font-mono text-5xl font-black tabular-nums ${
                      inspectionLeftMs > 3000
                        ? "text-sky-400"
                        : inspectionLeftMs > 0
                          ? "text-amber-400"
                          : "text-rose-400"
                    }`}
                  >
                    {inspectionLeftMs > 0
                      ? Math.ceil(inspectionLeftMs / 1000)
                      : pendingPenalty}
                  </div>
                </div>
              ) : (
                <div className="font-mono text-5xl font-black tabular-nums text-emerald-400">
                  {formatTimeMs(displayMs)}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleActionButton}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold ${
                timerState === "idle"
                  ? "bg-sky-400 text-zinc-950 hover:bg-sky-300"
                  : timerState === "inspecting"
                    ? "bg-emerald-400 text-zinc-950 hover:bg-emerald-300"
                    : "bg-rose-500 text-white"
              }`}
            >
              {timerState === "idle" ? (
                <>
                  <ShieldCheck className="h-4 w-4" /> Iniciar Inspeção 15s (WCA)
                </>
              ) : timerState === "inspecting" ? (
                <>
                  <Play className="h-4 w-4 fill-current" /> Soltar Cronômetro
                </>
              ) : (
                <>
                  <Square className="h-4 w-4 fill-current" /> Parar Solve ({simSolves.length + 1}/{simFormat})
                </>
              )}
            </button>
          </div>

          {simSolves.length > 0 && (
            <div className="grid gap-2 sm:grid-cols-5">
              {simSolves.map((s, idx) => {
                const win = s.effectiveMs < s.ghostMs;
                const diffSec = Number.isFinite(s.effectiveMs)
                  ? ((s.effectiveMs - s.ghostMs) / 1000).toFixed(2)
                  : "DNF";
                return (
                  <div
                    key={idx}
                    className={`rounded-xl border p-2.5 font-mono text-xs ${
                      win
                        ? "border-emerald-500/40 bg-emerald-500/10"
                        : "border-rose-500/30 bg-rose-500/5"
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] text-zinc-400">
                      <span>#{idx + 1}</span>
                      <span>Ghost {(s.ghostMs / 1000).toFixed(2)}s</span>
                    </div>
                    <div className="mt-0.5 text-sm font-bold text-zinc-100">
                      {s.penalty === "DNF"
                        ? "DNF"
                        : `${((s.effectiveMs) / 1000).toFixed(2)}s${s.penalty === "+2" ? "+" : ""}`}
                    </div>
                    <div
                      className={`text-[10px] font-bold ${
                        win ? "text-emerald-400" : "text-rose-400"
                      }`}
                    >
                      {win ? `${diffSec}s (Vitória)` : `${diffSec === "DNF" ? "DNF" : `+${diffSec}s`}`}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {simMetrics.avgMs !== null && (
            <div className="flex items-center justify-between rounded-xl border border-amber-400/40 bg-amber-400/10 px-4 py-3 text-xs">
              <span className="inline-flex items-center gap-1.5 font-bold text-amber-200">
                <Flag className="h-4 w-4 text-amber-400" />
                Ao{simFormat} Oficial Concluída!
              </span>
              <span className="font-mono text-lg font-extrabold text-amber-300">
                {simMetrics.avgMs === "DNF"
                  ? "DNF"
                  : formatTimeMs(simMetrics.avgMs)}
              </span>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
