"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  ArrowLeft,
  Box,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Trophy,
  Undo2,
  X,
} from "lucide-react";
import {
  buildTrainerScramble,
  countAlgMoves,
  pickNextTrainerCase,
} from "@/lib/algTrainerUtils";
import {
  getCaseReviewSignal,
  getSuggestedTargetExecMs,
  isCaseInStudyQueue,
} from "@/lib/caseMastery";
import { formatTimeMs } from "@/lib/cubeUtils";
import type { ResolvedScdbCaseState } from "@/lib/speedcubedbCatalog";
import type {
  AlgTrainerDistribution,
  AlgTrainerPrefs,
  AttemptQuality,
  CaseStatus,
  DrillStats,
  ScdbCase,
  TargetProfileId,
} from "@/types/cfop";
import { MultiPuzzleDiagram } from "../MultiPuzzleDiagram";
import { StatusPills } from "../StatusPill";
import { AlgDisplay } from "./AlgDisplay";

const Scramble3DViewer = dynamic(
  () => import("../Scramble3DViewer").then((m) => m.Scramble3DViewer),
  { ssr: false }
);

function scdbModelToTwistyPuzzle(
  model: string
): "2x2x2" | "3x3x3" | "4x4x4" | "5x5x5" | "megaminx" | "pyraminx" | "skewb" | "square1" {
  if (model === "2x2") return "2x2x2";
  if (model === "4x4") return "4x4x4";
  if (model === "5x5") return "5x5x5";
  if (model === "Megaminx") return "megaminx";
  if (model === "Pyraminx") return "pyraminx";
  if (model === "Skewb") return "skewb";
  if (model === "SQ1") return "square1";
  return "3x3x3";
}

export interface TrainerCatalogItem {
  scdbCase: ScdbCase;
  legacyId: string | null;
  resolved: ResolvedScdbCaseState;
  ignored: boolean;
}

export type TrainerQuickPreset = "all" | "study_queue" | "slowest" | "custom";

interface SessionSolveEntry {
  id: string;
  caseId: string;
  legacyId: string | null;
  code: string;
  rawMs: number;
  effectiveMs: number; // Infinity for DNF
  penalty: "OK" | "+2" | "DNF";
  quality: AttemptQuality;
  scramble: string;
  timestamp: number;
  prevStatus: CaseStatus;
  prevStats: DrillStats;
}

interface GrimoireAlgTrainerViewProps {
  items: TrainerCatalogItem[];
  setLabel: string;
  subgroups: string[];
  initialStatuses?: CaseStatus[];
  initialSubgroup?: string | null;
  initialQuickPreset?: TrainerQuickPreset;
  prefs: AlgTrainerPrefs;
  targetProfile?: TargetProfileId;
  onUpdatePrefs: (patch: Partial<AlgTrainerPrefs>) => void;
  onSetStatus: (
    caseId: string,
    status: CaseStatus,
    legacyCaseId?: string | null
  ) => void;
  onToggleIgnored: (caseId: string, ignored: boolean) => void;
  onRecordAttempt: (
    caseId: string,
    timeMs: number,
    legacyCaseId?: string | null,
    quality?: AttemptQuality,
    currentResolvedStatus?: CaseStatus,
    suggestedTargetExecMs?: number,
    skipAutoPromote?: boolean
  ) => void;
  onRestoreSnapshot: (
    caseId: string,
    prevStatus: CaseStatus,
    prevStats: DrillStats,
    legacyCaseId?: string | null
  ) => void;
  onOpenDetail: (scdbCase: ScdbCase) => void;
  onBackToCatalog: () => void;
}

const ALL_STATUSES: Array<{
  id: CaseStatus;
  label: string;
  activeClass: string;
  dotClass: string;
}> = [
  {
    id: "nao_iniciado",
    label: "Não iniciado",
    activeClass: "border-zinc-500 bg-zinc-800 text-zinc-100",
    dotClass: "bg-zinc-400",
  },
  {
    id: "aprendendo",
    label: "Aprendendo",
    activeClass: "border-amber-400/70 bg-amber-400/15 text-amber-200",
    dotClass: "bg-amber-400",
  },
  {
    id: "revisando",
    label: "Revisando",
    activeClass: "border-sky-400/70 bg-sky-400/15 text-sky-200",
    dotClass: "bg-sky-400",
  },
  {
    id: "dominado",
    label: "Dominado",
    activeClass: "border-emerald-400/70 bg-emerald-500/15 text-emerald-200",
    dotClass: "bg-emerald-400",
  },
];

const DISTRIBUTION_OPTIONS: Array<{
  id: AlgTrainerDistribution;
  label: string;
  hint: string;
}> = [
  {
    id: "balanced",
    label: "Equilibrado",
    hint: "Cada caso sai 1x antes de repetir",
  },
  {
    id: "realistic",
    label: "Realista",
    hint: "Peso real em solves (OLL/PLL)",
  },
  {
    id: "slowest",
    label: "Mais lentos",
    hint: "Prioriza casos com pior média",
  },
];

function isTextInputFocused(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  );
}

export function GrimoireAlgTrainerView({
  items,
  setLabel,
  subgroups,
  initialStatuses,
  initialSubgroup = null,
  initialQuickPreset = "all",
  prefs,
  targetProfile,
  onUpdatePrefs,
  onSetStatus,
  onToggleIgnored,
  onRecordAttempt,
  onRestoreSnapshot,
  onOpenDetail,
  onBackToCatalog,
}: GrimoireAlgTrainerViewProps) {
  const [selectedStatuses, setSelectedStatuses] = useState<CaseStatus[]>(() =>
    initialStatuses && initialStatuses.length > 0
      ? initialStatuses
      : ["nao_iniciado", "aprendendo", "revisando", "dominado"]
  );
  const [selectedSubgroup, setSelectedSubgroup] = useState<string>(
    initialSubgroup ?? "ALL"
  );
  const [quickPreset, setQuickPreset] = useState<TrainerQuickPreset>(
    initialStatuses && initialStatuses.length > 0 && initialQuickPreset === "all"
      ? "custom"
      : initialQuickPreset
  );
  const [settingsOpen, setSettingsOpen] = useState(true);

  const itemsById = useMemo(() => {
    const map = new Map<string, TrainerCatalogItem>();
    for (const item of items) map.set(item.scdbCase.id, item);
    return map;
  }, [items]);

  const statusCounts = useMemo(() => {
    const counts: Record<CaseStatus, number> = {
      nao_iniciado: 0,
      aprendendo: 0,
      revisando: 0,
      dominado: 0,
    };
    let studyQueue = 0;
    for (const item of items) {
      if (item.ignored && !prefs.includeIgnored) continue;
      counts[item.resolved.status] += 1;
      if (isCaseInStudyQueue(item.resolved.status, item.resolved.drillStats)) {
        studyQueue += 1;
      }
    }
    return { counts, studyQueue };
  }, [items, prefs.includeIgnored]);

  const slowestTopIds = useMemo(() => {
    const withTimes = items
      .filter((item) => (!item.ignored || prefs.includeIgnored) && (item.resolved.drillStats.avgMs ?? 0) > 0)
      .sort(
        (a, b) =>
          (b.resolved.drillStats.avgMs ?? 0) -
          (a.resolved.drillStats.avgMs ?? 0)
      );
    return new Set(withTimes.slice(0, 10).map((i) => i.scdbCase.id));
  }, [items, prefs.includeIgnored]);

  const filteredPool = useMemo(() => {
    const statusSet = new Set(selectedStatuses);
    return items.filter((item) => {
      if (item.ignored && !prefs.includeIgnored) return false;
      if (selectedSubgroup !== "ALL" && item.scdbCase.subgroup !== selectedSubgroup) {
        return false;
      }
      if (quickPreset === "study_queue") {
        return isCaseInStudyQueue(
          item.resolved.status,
          item.resolved.drillStats
        );
      }
      if (quickPreset === "slowest") {
        return slowestTopIds.has(item.scdbCase.id);
      }
      if (quickPreset === "custom") {
        return statusSet.has(item.resolved.status);
      }
      return true;
    });
  }, [
    items,
    prefs.includeIgnored,
    selectedSubgroup,
    quickPreset,
    selectedStatuses,
    slowestTopIds,
  ]);

  const poolKey = useMemo(
    () => filteredPool.map((i) => i.scdbCase.id).join("|"),
    [filteredPool]
  );

  // Active case + scramble state
  const bagRef = useRef<string[]>([]);
  const [activeCaseId, setActiveCaseId] = useState<string | null>(
    () => filteredPool[0]?.scdbCase.id ?? null
  );
  const [activeScramble, setActiveScramble] = useState<string>(() => {
    const first = filteredPool[0];
    if (!first) return "";
    return buildTrainerScramble(
      first.scdbCase,
      first.resolved.selectedAlg || first.scdbCase.standardAlg,
      prefs.randomAuf
    );
  });
  const [revealedMoves, setRevealedMoves] = useState<number>(0);
  const [peekDiagram, setPeekDiagram] = useState<boolean>(false);
  const [solvedCurrent, setSolvedCurrent] = useState<boolean>(false);
  const [show3dPreview, setShow3dPreview] = useState<boolean>(false);

  // Timer state
  const [timerState, setTimerState] = useState<"idle" | "running">("idle");
  const [displayMs, setDisplayMs] = useState<number>(0);
  const startTimeRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);

  // Session history & feedback
  const [sessionHistory, setSessionHistory] = useState<SessionSolveEntry[]>([]);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  const showBriefFeedback = useCallback((msg: string) => {
    setStatusFeedback(msg);
  }, []);

  useEffect(() => {
    if (!statusFeedback) return;
    const t = setTimeout(() => setStatusFeedback(null), 2200);
    return () => clearTimeout(t);
  }, [statusFeedback]);

  const stopRaf = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => () => stopRaf(), [stopRaf]);

  const drawNextCase = useCallback(
    (avoidCaseId?: string | null) => {
      const scdbPool = filteredPool.map((i) => i.scdbCase);
      const { chosen, nextBagIds } = pickNextTrainerCase({
        pool: scdbPool,
        distribution: prefs.distribution,
        lastCaseId: avoidCaseId ?? activeCaseId,
        bagIds: bagRef.current,
        getStats: (id) => itemsById.get(id)?.resolved.drillStats,
      });
      bagRef.current = nextBagIds;
      if (!chosen) {
        setActiveCaseId(null);
        setActiveScramble("");
        return;
      }
      const entry = itemsById.get(chosen.id);
      const alg = entry?.resolved.selectedAlg || chosen.standardAlg;
      setActiveCaseId(chosen.id);
      setActiveScramble(buildTrainerScramble(chosen, alg, prefs.randomAuf));
      setRevealedMoves(0);
      setPeekDiagram(false);
      setSolvedCurrent(false);
    },
    [filteredPool, prefs.distribution, prefs.randomAuf, activeCaseId, itemsById]
  );

  // Ensure active case stays valid whenever filters change
  const effectiveActiveItem = useMemo(() => {
    if (activeCaseId) {
      const match = filteredPool.find((i) => i.scdbCase.id === activeCaseId);
      if (match) return match;
    }
    return filteredPool[0] ?? null;
  }, [activeCaseId, filteredPool]);

  const effectiveScramble = useMemo(() => {
    if (!effectiveActiveItem) return "";
    if (
      activeCaseId === effectiveActiveItem.scdbCase.id &&
      activeScramble
    ) {
      return activeScramble;
    }
    return buildTrainerScramble(
      effectiveActiveItem.scdbCase,
      effectiveActiveItem.resolved.selectedAlg ||
        effectiveActiveItem.scdbCase.standardAlg,
      prefs.randomAuf
    );
  }, [effectiveActiveItem, activeCaseId, activeScramble, prefs.randomAuf]);

  // Reset bag when pool changes (without calling setState synchronously)
  useEffect(() => {
    bagRef.current = [];
  }, [poolKey]);

  const activeAlg = effectiveActiveItem
    ? effectiveActiveItem.resolved.selectedAlg ||
      effectiveActiveItem.scdbCase.standardAlg
    : "";
  const totalAlgMoves = useMemo(() => countAlgMoves(activeAlg), [activeAlg]);

  const startTimer = useCallback(() => {
    if (!effectiveActiveItem) return;
    stopRaf();
    startTimeRef.current = performance.now();
    setDisplayMs(0);
    setTimerState("running");
    const tick = () => {
      setDisplayMs(Math.round(performance.now() - startTimeRef.current));
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [effectiveActiveItem, stopRaf]);

  const stopTimerAndSave = useCallback(() => {
    if (!effectiveActiveItem) return;
    stopRaf();
    const rawMs = Math.max(
      50,
      Math.round(performance.now() - startTimeRef.current)
    );
    setDisplayMs(rawMs);
    setTimerState("idle");
    setSolvedCurrent(true);
    setPeekDiagram(true);

    const prevStatus = effectiveActiveItem.resolved.status;
    const prevStats: DrillStats = {
      ...effectiveActiveItem.resolved.drillStats,
    };
    const suggestedTargetMs = getSuggestedTargetExecMs(
      effectiveActiveItem.scdbCase.setId,
      targetProfile
    );

    onRecordAttempt(
      effectiveActiveItem.scdbCase.id,
      rawMs,
      effectiveActiveItem.legacyId,
      "clean",
      prevStatus,
      suggestedTargetMs,
      !prefs.autoPromoteStatus
    );

    const solveEntry: SessionSolveEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      caseId: effectiveActiveItem.scdbCase.id,
      legacyId: effectiveActiveItem.legacyId,
      code: effectiveActiveItem.scdbCase.code,
      rawMs,
      effectiveMs: rawMs,
      penalty: "OK",
      quality: "clean",
      scramble: effectiveScramble,
      timestamp: Date.now(),
      prevStatus,
      prevStats,
    };
    setSessionHistory((prev) => [solveEntry, ...prev.slice(0, 49)]);
  }, [
    effectiveActiveItem,
    stopRaf,
    targetProfile,
    onRecordAttempt,
    prefs.autoPromoteStatus,
    effectiveScramble,
  ]);

  const handleToggleTimer = useCallback(() => {
    if (timerState === "running") {
      stopTimerAndSave();
    } else if (solvedCurrent) {
      // Avança para o próximo caso e já inicia ou prepara
      drawNextCase(effectiveActiveItem?.scdbCase.id ?? null);
    } else {
      startTimer();
    }
  }, [
    timerState,
    solvedCurrent,
    stopTimerAndSave,
    drawNextCase,
    effectiveActiveItem,
    startTimer,
  ]);

  const handleUndoLastSolve = useCallback(() => {
    const latest = sessionHistory[0];
    if (!latest) return;
    onRestoreSnapshot(
      latest.caseId,
      latest.prevStatus,
      latest.prevStats,
      latest.legacyId
    );
    setSessionHistory((prev) => prev.slice(1));
    showBriefFeedback(`Último tempo (${latest.code}) removido`);
  }, [sessionHistory, onRestoreSnapshot, showBriefFeedback]);

  const handleUpdateLatestSolve = useCallback(
    (patch: { penalty?: "OK" | "+2" | "DNF"; quality?: AttemptQuality }) => {
      const latest = sessionHistory[0];
      if (!latest) return;
      const nextPenalty = patch.penalty ?? latest.penalty;
      const nextQuality = patch.quality ?? latest.quality;
      const nextEffectiveMs =
        nextPenalty === "DNF"
          ? Number.POSITIVE_INFINITY
          : nextPenalty === "+2"
            ? latest.rawMs + 2000
            : latest.rawMs;

      // Restaura snapshot antes de regravar o tempo ajustado (exceto DNF)
      onRestoreSnapshot(
        latest.caseId,
        latest.prevStatus,
        latest.prevStats,
        latest.legacyId
      );
      if (nextPenalty !== "DNF") {
        const item = itemsById.get(latest.caseId);
        const suggestedTargetMs = item
          ? getSuggestedTargetExecMs(item.scdbCase.setId, targetProfile)
          : undefined;
        onRecordAttempt(
          latest.caseId,
          nextEffectiveMs,
          latest.legacyId,
          nextQuality,
          latest.prevStatus,
          suggestedTargetMs,
          !prefs.autoPromoteStatus
        );
      }

      setSessionHistory((prev) => {
        if (prev.length === 0) return prev;
        return [
          {
            ...prev[0],
            penalty: nextPenalty,
            quality: nextQuality,
            effectiveMs: nextEffectiveMs,
          },
          ...prev.slice(1),
        ];
      });
    },
    [
      sessionHistory,
      onRestoreSnapshot,
      itemsById,
      targetProfile,
      onRecordAttempt,
      prefs.autoPromoteStatus,
    ]
  );

  // Keyboard shortcuts: Space, ArrowLeft, ArrowRight, Escape, Backspace/Delete
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTextInputFocused(e.target)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.code === "Space") {
        e.preventDefault();
        if (e.repeat) return;
        if (timerState === "running") {
          stopTimerAndSave();
        } else {
          startTimer();
        }
        return;
      }

      if (e.key === "ArrowRight") {
        e.preventDefault();
        setRevealedMoves((prev) => Math.min(totalAlgMoves, prev + 1));
        return;
      }

      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setRevealedMoves((prev) => Math.max(0, prev - 1));
        return;
      }

      if (e.key === "Escape") {
        e.preventDefault();
        if (timerState === "running") {
          stopRaf();
          setTimerState("idle");
          setDisplayMs(0);
        } else {
          drawNextCase(effectiveActiveItem?.scdbCase.id ?? null);
        }
        return;
      }

      if (
        (e.key === "Backspace" || e.key === "Delete") &&
        timerState === "idle" &&
        sessionHistory.length > 0
      ) {
        e.preventDefault();
        handleUndoLastSolve();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    timerState,
    stopTimerAndSave,
    startTimer,
    totalAlgMoves,
    stopRaf,
    drawNextCase,
    effectiveActiveItem,
    sessionHistory.length,
    handleUndoLastSolve,
  ]);

  const toggleStatusFilter = (status: CaseStatus) => {
    setQuickPreset("custom");
    setSelectedStatuses((prev) => {
      if (prev.includes(status)) {
        const next = prev.filter((s) => s !== status);
        return next;
      }
      return [...prev, status];
    });
  };

  const sessionStats = useMemo(() => {
    const valid = sessionHistory
      .map((s) => s.effectiveMs)
      .filter((ms) => Number.isFinite(ms));
    const best = valid.length > 0 ? Math.min(...valid) : null;
    const avg =
      valid.length > 0
        ? Math.round(valid.reduce((acc, ms) => acc + ms, 0) / valid.length)
        : null;
    let ao5: number | null = null;
    if (sessionHistory.length >= 5) {
      const last5 = sessionHistory.slice(0, 5).map((s) => s.effectiveMs);
      const dnfCount = last5.filter((x) => !Number.isFinite(x)).length;
      if (dnfCount <= 1) {
        const sorted = [...last5].sort((a, b) => a - b);
        const mid = sorted.slice(1, 4);
        ao5 = Math.round((mid[0] + mid[1] + mid[2]) / 3);
      }
    }
    return { best, avg, ao5 };
  }, [sessionHistory]);

  const shouldHideCaseIdentity =
    prefs.hideDiagramWhileSolving &&
    !peekDiagram &&
    !solvedCurrent &&
    timerState !== "running";

  const activeIsHiddenNow =
    prefs.hideDiagramWhileSolving && !peekDiagram && !solvedCurrent;

  const latestSolve = sessionHistory[0] ?? null;
  const activeReviewSignal = effectiveActiveItem
    ? getCaseReviewSignal(
        effectiveActiveItem.resolved.status,
        effectiveActiveItem.resolved.drillStats
      )
    : null;
  const suggestedTargetMs = effectiveActiveItem
    ? getSuggestedTargetExecMs(effectiveActiveItem.scdbCase.setId, targetProfile)
    : null;

  return (
    <div className="space-y-4">
      {/* Top Filter Bar (real-time multi-select like J Perm) */}
      <section className="rounded-2xl border border-zinc-800/90 bg-[#111115] p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onBackToCatalog}
              className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-200 transition hover:border-zinc-700 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Algoritmos
            </button>
            <div>
              <h3 className="text-sm font-bold text-zinc-100">
                Treino · {setLabel}
              </h3>
              <p className="font-mono text-[11px] tabular-nums text-zinc-400">
                Treinando{" "}
                <span className="font-bold text-amber-300">
                  {filteredPool.length}
                </span>{" "}
                de {items.length} casos
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSettingsOpen((prev) => !prev)}
              className={`inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                settingsOpen
                  ? "border-amber-400/50 bg-amber-400/10 text-amber-200"
                  : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:text-white"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Opções do Treino
            </button>
          </div>
        </div>

        {/* Multi-select Status + Quick Shortcuts */}
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-zinc-800/80 pt-3">
          {ALL_STATUSES.map((st) => {
            const active =
              quickPreset === "all" ||
              (quickPreset === "custom" && selectedStatuses.includes(st.id));
            return (
              <button
                key={st.id}
                type="button"
                aria-pressed={active}
                onClick={() => toggleStatusFilter(st.id)}
                className={`inline-flex min-h-11 lg:min-h-8 cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
                  active
                    ? st.activeClass
                    : "border-zinc-800 bg-zinc-950/70 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${st.dotClass}`} />
                {st.label}
                <span className="font-mono text-[11px] opacity-80">
                  {statusCounts.counts[st.id]}
                </span>
              </button>
            );
          })}

          <div className="h-5 w-px bg-zinc-800 hidden sm:block" />

          <button
            type="button"
            onClick={() => setQuickPreset("all")}
            className={`inline-flex min-h-11 lg:min-h-8 cursor-pointer items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
              quickPreset === "all"
                ? "border-amber-400 bg-amber-400 text-zinc-950"
                : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700"
            }`}
          >
            Todos
          </button>

          <button
            type="button"
            onClick={() => setQuickPreset("study_queue")}
            className={`inline-flex min-h-11 lg:min-h-8 cursor-pointer items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
              quickPreset === "study_queue"
                ? "border-emerald-400/70 bg-emerald-500/20 text-emerald-200"
                : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700"
            }`}
          >
            Fila de revisão ({statusCounts.studyQueue})
          </button>

          <button
            type="button"
            onClick={() => setQuickPreset("slowest")}
            className={`inline-flex min-h-11 lg:min-h-8 cursor-pointer items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
              quickPreset === "slowest"
                ? "border-orange-400/70 bg-orange-500/20 text-orange-200"
                : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700"
            }`}
          >
            Mais lentos ({slowestTopIds.size})
          </button>

          {subgroups.length > 1 && (
            <select
              aria-label="Filtrar por subgrupo"
              value={selectedSubgroup}
              onChange={(e) => setSelectedSubgroup(e.target.value)}
              className="min-h-11 lg:min-h-8 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-base lg:text-xs font-semibold text-zinc-200"
            >
              <option value="ALL">Todos os subgrupos</option>
              {subgroups.map((sg) => (
                <option key={sg} value={sg}>
                  {sg}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Settings Bar */}
        {settingsOpen && (
          <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-zinc-800/80 pt-3 text-xs">
            <div className="flex items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-950 p-1">
              {DISTRIBUTION_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  title={opt.hint}
                  onClick={() => onUpdatePrefs({ distribution: opt.id })}
                  className={`min-h-10 lg:min-h-7 cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition ${
                    prefs.distribution === opt.id
                      ? "bg-amber-400 text-zinc-950"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {(
              [
                {
                  key: "randomAuf" as const,
                  label: "AUF aleatório",
                  checked: prefs.randomAuf,
                },
                {
                  key: "hideDiagramWhileSolving" as const,
                  label: "Ocultar diagrama até parar",
                  checked: prefs.hideDiagramWhileSolving,
                },
                {
                  key: "autoPromoteStatus" as const,
                  label: "Promoção automática",
                  checked: prefs.autoPromoteStatus,
                },
                {
                  key: "highlightTriggers" as const,
                  label: "Destacar triggers",
                  checked: prefs.highlightTriggers,
                },
                {
                  key: "includeIgnored" as const,
                  label: "Incluir ignorados",
                  checked: prefs.includeIgnored,
                },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                role="checkbox"
                aria-checked={opt.checked}
                onClick={() => onUpdatePrefs({ [opt.key]: !opt.checked })}
                className={`inline-flex min-h-11 lg:min-h-8 cursor-pointer items-center gap-2 rounded-xl border px-3 py-1.5 font-semibold whitespace-nowrap transition ${
                  opt.checked
                    ? "border-amber-400/60 bg-amber-400/15 text-amber-200"
                    : "border-zinc-800 bg-zinc-950/70 text-zinc-300 hover:border-zinc-700 hover:text-zinc-100"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full ${
                    opt.checked ? "bg-amber-400" : "bg-zinc-600"
                  }`}
                />
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Empty Filter State */}
      {!effectiveActiveItem ? (
        <section className="rounded-2xl border border-zinc-800 bg-[#111115] px-6 py-14 text-center">
          <p className="text-sm font-semibold text-zinc-200">
            Nenhum caso corresponde aos filtros selecionados.
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            Selecione pelo menos um status ou clique em Todos para voltar a treinar.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuickPreset("all");
              setSelectedSubgroup("ALL");
              setSelectedStatuses([
                "nao_iniciado",
                "aprendendo",
                "revisando",
                "dominado",
              ]);
            }}
            className="mt-4 inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-amber-300"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Mostrar todos os casos
          </button>
        </section>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
          {/* Left Main Trainer Stage */}
          <section className="space-y-4 rounded-2xl border border-zinc-800/90 bg-[#111115] p-5">
            {/* Scramble Banner */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                <span className="inline-flex items-center gap-1.5">
                  <Shuffle className="h-3.5 w-3.5 text-amber-400" />
                  Setup do Caso
                  {prefs.randomAuf && (
                    <span className="rounded border border-sky-400/30 bg-sky-400/10 px-1.5 py-0.5 text-[10px] font-bold text-sky-300">
                      +AUF
                    </span>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    drawNextCase(effectiveActiveItem.scdbCase.id)
                  }
                  className="inline-flex min-h-9 lg:min-h-7 cursor-pointer items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-[11px] font-semibold normal-case text-zinc-200 hover:border-amber-400/60 hover:text-amber-200"
                >
                  <Shuffle className="h-3 w-3" />
                  Próximo (Esc)
                </button>
              </div>
              <p className="mt-2 font-mono text-lg sm:text-xl font-bold leading-relaxed text-amber-200 break-words">
                {effectiveScramble}
              </p>
            </div>

            {/* Case Identity + Diagram (Hidden in Recognition Mode until stop/peek) */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-zinc-800/90 bg-zinc-950/70 p-4">
              <div className="flex items-center gap-4 min-w-0">
                {activeIsHiddenNow ? (
                  <button
                    type="button"
                    onClick={() => setPeekDiagram(true)}
                    className="flex h-20 w-20 shrink-0 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-zinc-700 bg-zinc-900/70 p-2 text-center transition hover:border-amber-400/60"
                  >
                    <Eye className="h-5 w-5 text-zinc-400" />
                    <span className="mt-1 text-[10px] font-semibold text-zinc-300">
                      Espiar
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onOpenDetail(effectiveActiveItem.scdbCase)}
                    title="Ver variantes e detalhes"
                    className="shrink-0 cursor-pointer rounded-xl transition hover:scale-105"
                  >
                    <MultiPuzzleDiagram
                      visual={effectiveActiveItem.scdbCase.visual}
                      code={effectiveActiveItem.scdbCase.code}
                      model={effectiveActiveItem.scdbCase.model}
                      setId={effectiveActiveItem.scdbCase.setId}
                      setup={effectiveActiveItem.scdbCase.setup}
                      standardAlg={effectiveActiveItem.scdbCase.standardAlg}
                      pllArrows={
                        effectiveActiveItem.resolved.legacyCase?.pllArrows
                      }
                      size={80}
                    />
                  </button>
                )}

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-base font-extrabold text-zinc-50">
                      {shouldHideCaseIdentity
                        ? "Caso oculto (reconhecimento)"
                        : activeIsHiddenNow
                          ? "Reconhecendo..."
                          : effectiveActiveItem.scdbCase.code}
                    </span>
                    {!activeIsHiddenNow && (
                      <span className="rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-[11px] font-medium text-zinc-400">
                        {effectiveActiveItem.scdbCase.subgroup}
                      </span>
                    )}
                    {!activeIsHiddenNow &&
                      activeReviewSignal?.needsReview &&
                      activeReviewSignal.label && (
                        <span className="rounded-md border border-amber-400/40 bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                          {activeReviewSignal.label}
                        </span>
                      )}
                  </div>
                  <p className="mt-1 text-xs text-zinc-400">
                    {activeIsHiddenNow
                      ? "Reconheça pelo cubo físico. O caso será revelado ao parar o timer."
                      : `Meta sugerida: ${formatTimeMs(suggestedTargetMs)} · ${totalAlgMoves} movs`}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {activeIsHiddenNow ? (
                  <button
                    type="button"
                    onClick={() => setPeekDiagram(true)}
                    className="inline-flex min-h-11 lg:min-h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:border-amber-400/60"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Mostrar caso
                  </button>
                ) : (
                  <StatusPills
                    value={effectiveActiveItem.resolved.status}
                    onChange={(next) =>
                      onSetStatus(
                        effectiveActiveItem.scdbCase.id,
                        next,
                        effectiveActiveItem.legacyId
                      )
                    }
                    compact
                  />
                )}
                <button
                  type="button"
                  aria-label={
                    effectiveActiveItem.ignored
                      ? "Restaurar caso no treino"
                      : "Ignorar caso (Trash)"
                  }
                  title={
                    effectiveActiveItem.ignored
                      ? "Restaurar caso"
                      : "Ignorar caso (não aparecer no treino)"
                  }
                  onClick={() => {
                    const nextIgnored = !effectiveActiveItem.ignored;
                    onToggleIgnored(
                      effectiveActiveItem.scdbCase.id,
                      nextIgnored
                    );
                    showBriefFeedback(
                      nextIgnored
                        ? `${effectiveActiveItem.scdbCase.code} ignorado`
                        : `${effectiveActiveItem.scdbCase.code} restaurado`
                    );
                    if (nextIgnored && !prefs.includeIgnored) {
                      drawNextCase(effectiveActiveItem.scdbCase.id);
                    }
                  }}
                  className={`inline-flex min-h-11 min-w-11 lg:min-h-8 lg:min-w-8 cursor-pointer items-center justify-center rounded-lg border transition ${
                    effectiveActiveItem.ignored
                      ? "border-rose-400/50 bg-rose-500/15 text-rose-200"
                      : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-rose-500/40 hover:text-rose-300"
                  }`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Progressive Hint Bar (← / →) */}
            <div className="rounded-xl border border-zinc-800/90 bg-zinc-950/80 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
                  Dica progressiva ({revealedMoves}/{totalAlgMoves})
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Esconder um movimento"
                    onClick={() =>
                      setRevealedMoves((prev) => Math.max(0, prev - 1))
                    }
                    className="inline-flex min-h-11 min-w-11 lg:min-h-8 lg:min-w-8 cursor-pointer items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700 hover:text-white"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Revelar próximo movimento"
                    onClick={() =>
                      setRevealedMoves((prev) =>
                        Math.min(totalAlgMoves, prev + 1)
                      )
                    }
                    className="inline-flex min-h-11 min-w-11 lg:min-h-8 lg:min-w-8 cursor-pointer items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700 hover:text-white"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setShow3dPreview((prev) => !prev)}
                    className={`inline-flex min-h-11 lg:min-h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-semibold transition ${
                      show3dPreview
                        ? "border-amber-400/60 bg-amber-400/15 text-amber-200"
                        : "border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-amber-400/60"
                    }`}
                  >
                    <Box className="h-3.5 w-3.5" />
                    {show3dPreview ? "Fechar 3D" : "Ver 3D"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setRevealedMoves((prev) =>
                        prev >= totalAlgMoves ? 0 : totalAlgMoves
                      )
                    }
                    className="inline-flex min-h-11 lg:min-h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1 text-xs font-semibold text-zinc-200 hover:border-amber-400/60"
                  >
                    {revealedMoves >= totalAlgMoves ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        Ocultar
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        Revelar tudo
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="mt-3 min-h-[28px] text-sm sm:text-base leading-relaxed text-emerald-200 break-words">
                <AlgDisplay
                  alg={activeAlg}
                  highlightTriggers={prefs.highlightTriggers}
                  revealedCount={revealedMoves}
                />
              </div>
              <p className="mt-2 text-[11px] text-zinc-500">
                Use as setas <kbd className="rounded bg-zinc-800 px-1 font-mono text-zinc-300">←</kbd>{" "}
                / <kbd className="rounded bg-zinc-800 px-1 font-mono text-zinc-300">→</kbd>{" "}
                para revelar o algoritmo passo a passo.
              </p>

              {show3dPreview && (
                <div className="mt-3 flex justify-center border-t border-zinc-800/80 pt-3">
                  <Scramble3DViewer
                    puzzle={scdbModelToTwistyPuzzle(
                      effectiveActiveItem.scdbCase.model
                    )}
                    scramble={effectiveScramble}
                    alg={activeAlg}
                    widthPx={320}
                    heightPx={230}
                    showControls
                    allowAnimateToggle={false}
                    hintFacelets="floating"
                  />
                </div>
              )}
            </div>

            {/* Fast J Perm Timer Pad */}
            <div
              role="button"
              tabIndex={0}
              aria-label="Cronômetro rápido de algoritmos"
              onClick={handleToggleTimer}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleToggleTimer();
              }}
              className={`flex min-h-[168px] cursor-pointer select-none flex-col items-center justify-center rounded-2xl border-2 p-6 text-center transition ${
                timerState === "running"
                  ? "border-emerald-400 bg-emerald-500/10"
                  : solvedCurrent
                    ? "border-amber-400/50 bg-amber-400/5"
                    : "border-zinc-800 bg-zinc-950 hover:border-zinc-700"
              }`}
            >
              <div
                className={`font-mono text-5xl sm:text-6xl font-bold tabular-nums tracking-tight ${
                  timerState === "running"
                    ? "text-emerald-300"
                    : latestSolve?.penalty === "DNF" && solvedCurrent
                      ? "text-rose-400"
                      : "text-zinc-50"
                }`}
              >
                {solvedCurrent && latestSolve?.penalty === "DNF"
                  ? "DNF"
                  : formatTimeMs(
                      solvedCurrent && latestSolve
                        ? latestSolve.effectiveMs
                        : displayMs
                    )}
                {solvedCurrent && latestSolve?.penalty === "+2" ? "+" : ""}
              </div>
              <div className="mt-2 text-xs font-medium text-zinc-400">
                {timerState === "running"
                  ? "Pressione Espaço ou toque para parar e salvar"
                  : solvedCurrent
                    ? "Salvo! Toque para próximo caso ou pressione Espaço para cronometrar de novo"
                    : "Pressione Espaço ou toque aqui para iniciar"}
              </div>
            </div>

            {/* Optional quick post-solve adjustments (does not block next solve!) */}
            {latestSolve && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800/80 bg-zinc-950/60 px-3.5 py-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-zinc-400">
                    Último ({latestSolve.code}):
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateLatestSolve({
                        penalty: latestSolve.penalty === "+2" ? "OK" : "+2",
                      })
                    }
                    className={`min-h-10 lg:min-h-7 cursor-pointer rounded-lg border px-2.5 py-1 font-mono font-bold transition ${
                      latestSolve.penalty === "+2"
                        ? "border-orange-400 bg-orange-500/20 text-orange-200"
                        : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700"
                    }`}
                  >
                    +2
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateLatestSolve({
                        penalty: latestSolve.penalty === "DNF" ? "OK" : "DNF",
                      })
                    }
                    className={`min-h-10 lg:min-h-7 cursor-pointer rounded-lg border px-2.5 py-1 font-mono font-bold transition ${
                      latestSolve.penalty === "DNF"
                        ? "border-rose-400 bg-rose-500/20 text-rose-200"
                        : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700"
                    }`}
                  >
                    DNF
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateLatestSolve({
                        quality:
                          latestSolve.quality === "pause" ? "clean" : "pause",
                      })
                    }
                    className={`min-h-10 lg:min-h-7 cursor-pointer rounded-lg border px-2.5 py-1 font-semibold transition ${
                      latestSolve.quality === "pause"
                        ? "border-amber-400 bg-amber-400/20 text-amber-200"
                        : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700"
                    }`}
                  >
                    Pausa
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateLatestSolve({
                        quality:
                          latestSolve.quality === "lockup" ? "clean" : "lockup",
                      })
                    }
                    className={`min-h-10 lg:min-h-7 cursor-pointer rounded-lg border px-2.5 py-1 font-semibold transition ${
                      latestSolve.quality === "lockup"
                        ? "border-rose-400 bg-rose-500/20 text-rose-200"
                        : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700"
                    }`}
                  >
                    Lockup
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleUndoLastSolve}
                  className="inline-flex min-h-10 lg:min-h-7 cursor-pointer items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 font-semibold text-zinc-300 hover:border-rose-500/40 hover:text-rose-200"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  Apagar último
                </button>
              </div>
            )}

            {statusFeedback && (
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-center text-xs font-medium text-emerald-200">
                {statusFeedback}
              </div>
            )}
          </section>

          {/* Right Sidebar: Current Case Stats + Session Times */}
          <aside className="space-y-4">
            <section className="rounded-2xl border border-zinc-800/90 bg-[#111115] p-4">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                  Caso Atual
                </h4>
                <button
                  type="button"
                  onClick={() => onOpenDetail(effectiveActiveItem.scdbCase)}
                  className="cursor-pointer text-[11px] font-semibold text-sky-400 hover:underline"
                >
                  Ver variantes
                </button>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2">
                <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-2.5 text-center">
                  <div className="text-[10px] font-semibold uppercase text-zinc-500">
                    Best
                  </div>
                  <div className="mt-1 font-mono text-sm font-bold tabular-nums text-emerald-300">
                    {formatTimeMs(effectiveActiveItem.resolved.drillStats.bestMs)}
                  </div>
                </div>
                <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-2.5 text-center">
                  <div className="text-[10px] font-semibold uppercase text-zinc-500">
                    Avg
                  </div>
                  <div className="mt-1 font-mono text-sm font-bold tabular-nums text-zinc-100">
                    {formatTimeMs(effectiveActiveItem.resolved.drillStats.avgMs)}
                  </div>
                </div>
                <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-2.5 text-center">
                  <div className="text-[10px] font-semibold uppercase text-zinc-500">
                    Reps
                  </div>
                  <div className="mt-1 font-mono text-sm font-bold tabular-nums text-amber-300">
                    {effectiveActiveItem.resolved.drillStats.attempts}
                  </div>
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-zinc-800/90 bg-[#111115] p-4">
              <div className="flex items-center justify-between">
                <h4 className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-400">
                  <Trophy className="h-3.5 w-3.5 text-amber-400" />
                  Sessão ({sessionHistory.length})
                </h4>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-2">
                  <div className="text-[10px] text-zinc-500">Best</div>
                  <div className="font-mono text-xs font-bold tabular-nums text-emerald-300">
                    {formatTimeMs(sessionStats.best)}
                  </div>
                </div>
                <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-2">
                  <div className="text-[10px] text-zinc-500">Avg</div>
                  <div className="font-mono text-xs font-bold tabular-nums text-zinc-100">
                    {formatTimeMs(sessionStats.avg)}
                  </div>
                </div>
                <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-2">
                  <div className="text-[10px] text-zinc-500">Ao5</div>
                  <div className="font-mono text-xs font-bold tabular-nums text-sky-300">
                    {formatTimeMs(sessionStats.ao5)}
                  </div>
                </div>
              </div>

              {sessionHistory.length === 0 ? (
                <p className="mt-4 text-center text-xs text-zinc-500">
                  Seus tempos aparecerão aqui.
                </p>
              ) : (
                <ul className="mt-3 max-h-72 space-y-1.5 overflow-y-auto pr-1">
                  {sessionHistory.map((entry, idx) => (
                    <li
                      key={entry.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800/80 bg-zinc-950/70 px-2.5 py-1.5 text-xs"
                    >
                      <span className="font-mono text-zinc-500">
                        #{sessionHistory.length - idx}
                      </span>
                      <span className="truncate font-mono font-semibold text-zinc-200">
                        {entry.code}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`font-mono font-bold tabular-nums ${
                            entry.penalty === "DNF"
                              ? "text-rose-400"
                              : entry.penalty === "+2"
                                ? "text-orange-300"
                                : "text-emerald-300"
                          }`}
                        >
                          {entry.penalty === "DNF"
                            ? "DNF"
                            : `${formatTimeMs(entry.effectiveMs)}${entry.penalty === "+2" ? "+" : ""}`}
                        </span>
                        {idx === 0 && (
                          <button
                            type="button"
                            aria-label="Apagar último tempo"
                            onClick={handleUndoLastSolve}
                            className="cursor-pointer rounded p-0.5 text-zinc-500 hover:text-rose-300"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </aside>
        </div>
      )}
    </div>
  );
}
