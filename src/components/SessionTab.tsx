"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Activity, BookOpen, Film, Layers, Target, Zap } from "lucide-react";
import {
  DRILL_CATEGORIES,
  generateDrillForCategory,
  type GeneratedDrill,
  type MemoFilter,
  type TpsPoolFilter,
} from "@/data/drillsData";
import type { ColorNeutralityMode } from "@/data/colorNeutralityGuideData";
import type { SessionTutorialSectionId } from "@/data/sessionTutorialData";
import {
  buildDailyPrescription,
  type DailyPrescriptionBlock,
} from "@/lib/dailyPrescription";
import {
  computeGamificationSummary,
  computeSessionComparison,
} from "@/lib/gamification";
import type { MetronomeController } from "@/hooks/useMetronome";
import { solveAllSixCrosses } from "@/lib/crossSolver";
import { findLegacyCaseIdForScdb } from "@/lib/speedcubedbCatalog";
import { generate3x3WcaScrambleAsync } from "@/lib/wcaScrambles";
import type {
  AttemptQuality,
  CaseStatus,
  CfopCase,
  DrillCategory,
  F2lCase,
  GrimoireDrillTarget,
  MetronomeSettings,
  ScdbCaseOverride,
  SessionAttempt,
  TrainingCurriculumState,
  TrainingSession,
  TwoSidedPllCaseStat,
} from "@/types/cfop";
import { MetronomeWidget } from "./MetronomeWidget";
import { ActiveExerciseRunner } from "./session/ActiveExerciseRunner";
import { GamificationHeaderStrip } from "./session/GamificationHeaderStrip";
import { SessionExerciseConfig } from "./session/SessionExerciseConfig";
import { SessionSummaryView } from "./session/SessionSummaryView";

function SubTabSkeleton() {
  return (
    <div className="rounded-2xl border border-zinc-800/80 bg-zinc-950/60 py-14 text-center text-xs text-zinc-400">
      Carregando módulo de treino...
    </div>
  );
}

const CfopDiagnosticsPanel = dynamic(
  () =>
    import("./session/CfopDiagnosticsPanel").then(
      (m) => m.CfopDiagnosticsPanel
    ),
  { ssr: false, loading: () => <SubTabSkeleton /> }
);
const PhaseDrillPanel = dynamic(
  () => import("./session/PhaseDrillPanel").then((m) => m.PhaseDrillPanel),
  { ssr: false, loading: () => <SubTabSkeleton /> }
);
const ReconStudio = dynamic(
  () => import("./session/ReconStudio").then((m) => m.ReconStudio),
  { ssr: false, loading: () => <SubTabSkeleton /> }
);
const TwoSidedPllTrainer = dynamic(
  () =>
    import("./session/TwoSidedPllTrainer").then((m) => m.TwoSidedPllTrainer),
  { ssr: false, loading: () => <SubTabSkeleton /> }
);
const SessionTutorialModal = dynamic(
  () =>
    import("./session/SessionTutorialModal").then(
      (m) => m.SessionTutorialModal
    ),
  { ssr: false }
);

export type SessionSubTab =
  | "diagnostics"
  | "exercises"
  | "two_sided_pll"
  | "recon_studio"
  | "phase_drills";

interface SessionTabProps {
  cases: CfopCase[];
  f2lCases?: F2lCase[];
  sessions?: TrainingSession[];
  scdbOverrides: Record<string, ScdbCaseOverride>;
  trainingCurriculum: TrainingCurriculumState;
  twoSidedPllStats: Record<string, TwoSidedPllCaseStat>;
  metronomeSettings: MetronomeSettings;
  metronome: MetronomeController;
  active3x3AvgMs: number | null;
  active3x3Ao12Ms: number | null;
  initialCategory?: DrillCategory;
  grimoireDrillTarget?: GrimoireDrillTarget | null;
  onSetCaseStatus: (caseId: string, status: CaseStatus) => void;
  onRecordCaseAttempt: (caseId: string, timeMs: number) => void;
  onRecordScdbAttempt: (
    caseId: string,
    timeMs: number,
    legacyCaseId?: string | null
  ) => void;
  onSaveSession: (session: TrainingSession) => void;
  onUpdateCurriculum: (patch: Partial<TrainingCurriculumState>) => void;
  onToggleCurriculumBlock: (blockKey: string) => void;
  onRecordTwoSidedPll: (
    pllCode: string,
    correct: boolean,
    reactionMs: number
  ) => void;
  onResetTwoSidedPll: () => void;
  onUpdateMetronome: (patch: Partial<MetronomeSettings>) => void;
  onClearGrimoireTarget?: () => void;
}

type SessionPhase = "config" | "active" | "summary";
type TimerState = "idle" | "holding" | "ready" | "running" | "stopped";

const HOLD_DELAY_MS = 280;

const CLASSIC_IDS: DrillCategory[] = [
  "cross_planning",
  "f2l_lookahead",
  "alg_memorization",
  "fingertricks_tps",
  "last_layer_flow",
];

export function SessionTab({
  cases,
  f2lCases = [],
  sessions = [],
  trainingCurriculum,
  twoSidedPllStats,
  metronomeSettings,
  metronome,
  active3x3AvgMs,
  active3x3Ao12Ms,
  initialCategory,
  grimoireDrillTarget,
  onSetCaseStatus,
  onRecordCaseAttempt,
  onRecordScdbAttempt,
  onSaveSession,
  onUpdateCurriculum,
  onToggleCurriculumBlock,
  onRecordTwoSidedPll,
  onResetTwoSidedPll,
  onUpdateMetronome,
  onClearGrimoireTarget,
}: SessionTabProps) {
  const [subTab, setSubTab] = useState<SessionSubTab>(
    grimoireDrillTarget ? "exercises" : "exercises"
  );
  const [exerciseGroup, setExerciseGroup] = useState<
    "spec" | "classic" | "f1_lab"
  >("spec");
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [tutorialSection, setTutorialSection] =
    useState<SessionTutorialSectionId>("overview");

  const openTutorial = useCallback((section: SessionTutorialSectionId = "overview") => {
    setTutorialSection(section);
    setTutorialOpen(true);
  }, []);

  // Config state
  const [selectedCategory, setSelectedCategory] = useState<DrillCategory>(
    grimoireDrillTarget ? "scdb_set_drill" : initialCategory ?? "c1_blind_f2l"
  );
  const [durationMinutes, setDurationMinutes] = useState<5 | 8 | 10>(8);
  const [crossInspectionMode, setCrossInspectionMode] = useState<
    "unlimited" | "15s"
  >("15s");
  const [colorNeutralityMode, setColorNeutralityMode] =
    useState<ColorNeutralityMode>("full_6");
  const [f2lFullScramble, setF2lFullScramble] = useState(false);
  const [blindTwoLook, setBlindTwoLook] = useState(false);
  const [memoFilter, setMemoFilter] = useState<MemoFilter>(
    "aprendendo_revisando"
  );
  const [tpsPool, setTpsPool] = useState<TpsPoolFilter>("all");

  // Active session state
  const [phase, setPhase] = useState<SessionPhase>("config");

  const customCasesCount = useMemo(
    () => cases.filter((c) => c.isCustomCase).length,
    [cases]
  );

  // Sync incoming initialCategory or Grimoire drill target without setState in useEffect
  const [prevGrimoireTarget, setPrevGrimoireTarget] = useState(grimoireDrillTarget);
  if (grimoireDrillTarget !== prevGrimoireTarget) {
    setPrevGrimoireTarget(grimoireDrillTarget);
    if (grimoireDrillTarget && grimoireDrillTarget.cases.length > 0) {
      setSubTab("exercises");
      setExerciseGroup("classic");
      setSelectedCategory("scdb_set_drill");
      setPhase("config");
    }
  }

  const [prevInitialCategory, setPrevInitialCategory] = useState(initialCategory);
  if (initialCategory !== prevInitialCategory) {
    setPrevInitialCategory(initialCategory);
    if (initialCategory) {
      setSubTab("exercises");
      setExerciseGroup(
        CLASSIC_IDS.includes(initialCategory) ? "classic" : "spec"
      );
      setSelectedCategory(initialCategory);
    }
  }

  const [remainingSec, setRemainingSec] = useState(480);
  const [sessionPaused, setSessionPaused] = useState(false);
  const [sessionEndedAlert, setSessionEndedAlert] = useState(false);
  const [startedAtMs, setStartedAtMs] = useState<number>(0);

  const [currentDrill, setCurrentDrill] = useState<GeneratedDrill | null>(null);
  const [algRevealed, setAlgRevealed] = useState(false);
  const [attempts, setAttempts] = useState<SessionAttempt[]>([]);
  const [estimatedCrossMoves, setEstimatedCrossMoves] = useState<number>(7);
  const [queueIndex, setQueueIndex] = useState(0);

  // Protocol-specific live trackers
  const [slowStreak, setSlowStreak] = useState(0);
  const [slowAlertMsg, setSlowAlertMsg] = useState<string | null>(null);
  const [selectedRotations, setSelectedRotations] = useState<number>(0);
  const [pickedCrossColor, setPickedCrossColor] = useState<{
    face: string;
    decisionMs: number;
  } | null>(null);
  const drillShownAtRef = useRef<number>(0);

  // Inspection sub-timer (for cross_planning / i1_unlimited_cross1)
  const [inspecting, setInspecting] = useState(false);
  const [inspectionMs, setInspectionMs] = useState(0);
  const inspectionStartRef = useRef<number>(0);

  // Main execution timer (Spacebar hold-to-green)
  const [timerState, setTimerState] = useState<TimerState>("idle");
  const [displayMs, setDisplayMs] = useState(0);
  const [pendingTimeMs, setPendingTimeMs] = useState<number | null>(null);

  const timerStateRef = useRef<TimerState>("idle");
  const startTimeRef = useRef<number>(0);
  const holdTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rafRef = useRef<number | null>(null);
  const ignoreNextKeyUpRef = useRef<boolean>(false);

  const categoryMeta = useMemo(
    () =>
      DRILL_CATEGORIES.find((c) => c.id === selectedCategory) ??
      DRILL_CATEGORIES[0],
    [selectedCategory]
  );

  const liveCase = useMemo(() => {
    if (!currentDrill?.caseRef) return null;
    return (
      cases.find((c) => c.id === currentDrill.caseRef?.id) ?? currentDrill.caseRef
    );
  }, [cases, currentDrill]);

  const setTimerStateSync = useCallback((next: TimerState) => {
    timerStateRef.current = next;
    setTimerState(next);
  }, []);

  const drillScrambleSeqRef = useRef<number>(0);

  const drawNextDrill = useCallback(
    (lastCaseId?: string, nextIdx?: number) => {
      const idx = nextIdx ?? queueIndex;
      const next = generateDrillForCategory(selectedCategory, cases, {
        f2lFullScramble,
        memoFilter,
        tpsPool,
        lastCaseId,
        blindTwoLook,
        scdbTarget: grimoireDrillTarget,
        queueIndex: idx,
      });
      const reqId = ++drillScrambleSeqRef.current;
      setCurrentDrill(next);
      setAlgRevealed(false);
      setPendingTimeMs(null);
      setDisplayMs(0);
      setTimerStateSync("idle");
      setInspecting(false);
      setInspectionMs(0);
      setSelectedRotations(0);
      setPickedCrossColor(null);
      drillShownAtRef.current = performance.now();

      if (next.usesFull3x3Scramble) {
        void generate3x3WcaScrambleAsync().then((wcaScramble) => {
          if (drillScrambleSeqRef.current !== reqId) return;
          setCurrentDrill((prev) =>
            prev
              ? {
                  ...prev,
                  scramble: wcaScramble,
                  crossOptions: prev.crossOptions
                    ? solveAllSixCrosses(wcaScramble)
                    : undefined,
                }
              : prev
          );
        });
      }
    },
    [
      selectedCategory,
      cases,
      f2lFullScramble,
      memoFilter,
      tpsPool,
      blindTwoLook,
      grimoireDrillTarget,
      queueIndex,
      setTimerStateSync,
    ]
  );

  const handleStartSession = () => {
    setPhase("active");
    setRemainingSec(durationMinutes * 60);
    setSessionPaused(false);
    setSessionEndedAlert(false);
    setStartedAtMs(Date.now());
    setAttempts([]);
    setQueueIndex(0);
    setSlowStreak(0);
    setSlowAlertMsg(null);
    drawNextDrill(undefined, 0);
  };

  useEffect(() => {
    if (phase !== "active" || sessionPaused || remainingSec <= 0) return;
    const id = setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          setSessionEndedAlert(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [phase, sessionPaused, remainingSec]);

  useEffect(() => {
    if (!inspecting || phase !== "active") return;
    inspectionStartRef.current = performance.now();
    const id = setInterval(() => {
      setInspectionMs(Math.round(performance.now() - inspectionStartRef.current));
    }, 50);
    return () => clearInterval(id);
  }, [inspecting, phase]);

  const startExecutionTimer = useCallback(() => {
    setInspecting(false);
    startTimeRef.current = performance.now();
    setTimerStateSync("running");
    metronome.onTimerStart();

    const tick = () => {
      const elapsed = performance.now() - startTimeRef.current;
      setDisplayMs(elapsed);
      if (timerStateRef.current === "running") {
        rafRef.current = requestAnimationFrame(tick);
      }
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [setTimerStateSync, metronome]);

  const stopExecutionTimer = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const finalMs = Math.max(
      10,
      Math.round(performance.now() - startTimeRef.current)
    );
    setDisplayMs(finalMs);
    setPendingTimeMs(finalMs);
    setTimerStateSync("stopped");
    metronome.onTimerStop();

    if (
      selectedCategory === "alg_memorization" ||
      selectedCategory === "scdb_set_drill" ||
      selectedCategory === "m4_time_attack_oll" ||
      selectedCategory === "m4_time_attack_pll"
    ) {
      setAlgRevealed(true);
    }
  }, [selectedCategory, setTimerStateSync, metronome]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (holdTimeoutRef.current !== null) clearTimeout(holdTimeoutRef.current);
    };
  }, []);

  // Spacebar timer active only during exercises active view
  useEffect(() => {
    if (subTab !== "exercises" || phase !== "active") return;

    const isEditable = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        target.isContentEditable
      );
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isEditable(e.target)) return;

      if (timerStateRef.current === "running") {
        e.preventDefault();
        ignoreNextKeyUpRef.current = true;
        stopExecutionTimer();
        return;
      }

      if (e.code === "Space") {
        e.preventDefault();
        if (e.repeat) return;
        if (
          timerStateRef.current === "idle" ||
          timerStateRef.current === "stopped"
        ) {
          setPendingTimeMs(null);
          setDisplayMs(0);
          setTimerStateSync("holding");
          if (holdTimeoutRef.current) clearTimeout(holdTimeoutRef.current);
          holdTimeoutRef.current = setTimeout(() => {
            if (timerStateRef.current === "holding") {
              setTimerStateSync("ready");
            }
          }, HOLD_DELAY_MS);
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (isEditable(e.target)) return;
      if (ignoreNextKeyUpRef.current) {
        ignoreNextKeyUpRef.current = false;
        return;
      }

      if (e.code === "Space") {
        e.preventDefault();
        if (holdTimeoutRef.current) {
          clearTimeout(holdTimeoutRef.current);
          holdTimeoutRef.current = null;
        }
        if (timerStateRef.current === "ready") {
          startExecutionTimer();
        } else if (timerStateRef.current === "holding") {
          setTimerStateSync("idle");
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [subTab, phase, startExecutionTimer, stopExecutionTimer, setTimerStateSync]);

  const handlePadPointerDown = () => {
    if (timerStateRef.current === "running") {
      stopExecutionTimer();
      return;
    }
    if (timerStateRef.current === "idle" || timerStateRef.current === "stopped") {
      setPendingTimeMs(null);
      setDisplayMs(0);
      setTimerStateSync("holding");
      if (holdTimeoutRef.current) clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = setTimeout(() => {
        if (timerStateRef.current === "holding") {
          setTimerStateSync("ready");
        }
      }, HOLD_DELAY_MS);
    }
  };

  const handlePadPointerUp = () => {
    if (holdTimeoutRef.current) {
      clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = null;
    }
    if (timerStateRef.current === "ready") {
      startExecutionTimer();
    } else if (timerStateRef.current === "holding") {
      setTimerStateSync("idle");
    }
  };

  const handleRecordFeedback = (quality: AttemptQuality) => {
    if (pendingTimeMs === null || !currentDrill) return;

    const tps =
      currentDrill.moveCount && pendingTimeMs > 0
        ? Number((currentDrill.moveCount / (pendingTimeMs / 1000)).toFixed(2))
        : undefined;

    const hasPlanning =
      selectedCategory === "cross_planning" ||
      selectedCategory === "i1_unlimited_cross1";

    // Slow solves streak logic (C3)
    if (selectedCategory === "c3_slow_solves") {
      if (quality === "clean") {
        setSlowAlertMsg(null);
        setSlowStreak((s) => s + 1);
      } else {
        metronome.playAlertTone();
        setSlowAlertMsg("Pausa detectada (>0,20s) — Sequência reiniciada em 0/20!");
        setSlowStreak(0);
      }
    }

    metronome.recordSolveQuality(quality === "clean");

    const attempt: SessionAttempt = {
      id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
      timeMs: pendingTimeMs,
      inspectionMs: hasPlanning && inspectionMs > 0 ? inspectionMs : undefined,
      planningMs:
        selectedCategory === "i1_unlimited_cross1" && inspectionMs > 0
          ? inspectionMs
          : undefined,
      estimatedMoves:
        selectedCategory === "cross_planning" ? estimatedCrossMoves : undefined,
      tps,
      rotations:
        selectedCategory === "m3_back_slot" ? selectedRotations : undefined,
      pausedOver200ms:
        selectedCategory === "c3_slow_solves" ? quality !== "clean" : undefined,
      quality,
      caseId: currentDrill.caseRef?.id ?? currentDrill.scdbCaseRef?.id,
      label: currentDrill.label,
      scramble: currentDrill.scramble,
      mode: currentDrill.mode,
    };

    setAttempts((prev) => [attempt, ...prev]);

    if (currentDrill.caseRef) {
      const perExecMs =
        currentDrill.repsPerAttempt && currentDrill.repsPerAttempt > 1
          ? Math.round(pendingTimeMs / currentDrill.repsPerAttempt)
          : pendingTimeMs;
      onRecordCaseAttempt(currentDrill.caseRef.id, perExecMs);
    } else if (currentDrill.scdbCaseRef) {
      const legacyId = findLegacyCaseIdForScdb(currentDrill.scdbCaseRef);
      onRecordScdbAttempt(currentDrill.scdbCaseRef.id, pendingTimeMs, legacyId);
    }

    const nextIdx = queueIndex + 1;
    setQueueIndex(nextIdx);
    drawNextDrill(
      currentDrill.caseRef?.id ?? currentDrill.scdbCaseRef?.id,
      nextIdx
    );
  };

  const sessionStats = useMemo(() => {
    const totalReps = attempts.length;
    const avgMs =
      totalReps > 0
        ? Math.round(
            attempts.reduce((acc, a) => acc + a.timeMs, 0) / totalReps
          )
        : 0;
    const cleanCount = attempts.filter((a) => a.quality === "clean").length;
    const cleanRate =
      totalReps > 0 ? Math.round((cleanCount / totalReps) * 100) : 0;
    const tpsAttempts = attempts.filter((a) => typeof a.tps === "number");
    const avgTps =
      tpsAttempts.length > 0
        ? Number(
            (
              tpsAttempts.reduce((acc, a) => acc + (a.tps ?? 0), 0) /
              tpsAttempts.length
            ).toFixed(2)
          )
        : undefined;
    return { totalReps, avgMs, cleanRate, avgTps };
  }, [attempts]);

  const handleFinishToSummary = () => {
    if (timerStateRef.current === "running") stopExecutionTimer();
    metronome.stop();
    setInspecting(false);
    setPhase("summary");
  };

  const handleSaveAndExit = () => {
    const actualDurationSec = Math.max(
      1,
      Math.round((Date.now() - startedAtMs) / 1000)
    );
    const session: TrainingSession = {
      id: `sess-${Date.now()}`,
      date: new Date().toISOString(),
      category: selectedCategory,
      durationMinutes,
      actualDurationSec: Math.min(actualDurationSec, durationMinutes * 60),
      attempts,
      totalReps: sessionStats.totalReps,
      avgMs: sessionStats.avgMs,
      cleanRate: sessionStats.cleanRate,
      avgTps: sessionStats.avgTps,
    };
    onSaveSession(session);
    setPhase("config");
  };

  const handleLaunchFromDiagnostics = (
    cat: DrillCategory,
    opts?: {
      durationMinutes?: 5 | 8 | 10;
      suggestedBpm?: number;
      subTab?: "exercises" | "two_sided_pll" | "phase_drills";
    }
  ) => {
    if (opts?.suggestedBpm) {
      onUpdateMetronome({ bpm: opts.suggestedBpm });
    }
    if (opts?.durationMinutes) {
      setDurationMinutes(opts.durationMinutes);
    }
    if (opts?.subTab === "two_sided_pll") {
      setSubTab("two_sided_pll");
      return;
    }
    if (opts?.subTab === "phase_drills") {
      setSubTab("phase_drills");
      return;
    }
    setSubTab("exercises");
    setExerciseGroup(CLASSIC_IDS.includes(cat) ? "classic" : "spec");
    setSelectedCategory(cat);
    setPhase("config");
  };

  const classicCategories = useMemo(
    () => DRILL_CATEGORIES.filter((c) => CLASSIC_IDS.includes(c.id)),
    []
  );

  const dailyPrescription = useMemo(
    () => buildDailyPrescription(trainingCurriculum, twoSidedPllStats),
    [trainingCurriculum, twoSidedPllStats]
  );

  const gamification = useMemo(
    () =>
      computeGamificationSummary({
        sessions,
        cases,
        f2lCases,
        trainingCurriculum,
        twoSidedPllStats,
        prescription: dailyPrescription,
      }),
    [
      sessions,
      cases,
      f2lCases,
      trainingCurriculum,
      twoSidedPllStats,
      dailyPrescription,
    ]
  );

  const sessionComparison = useMemo(
    () =>
      computeSessionComparison(
        selectedCategory,
        attempts,
        sessionStats.cleanRate,
        sessionStats.avgTps,
        sessions
      ),
    [
      selectedCategory,
      attempts,
      sessionStats.cleanRate,
      sessionStats.avgTps,
      sessions,
    ]
  );

  const handleLaunchPrescriptionBlock = useCallback(
    (block: DailyPrescriptionBlock) => {
      if (block.suggestedBpm) {
        onUpdateMetronome({ bpm: block.suggestedBpm });
      }
      setDurationMinutes(block.durationMinutes);
      const { subTab: targetSubTab, category, exerciseGroup: nextGroup } =
        block.action;
      if (targetSubTab !== "exercises") {
        setSubTab(targetSubTab);
        return;
      }
      setSubTab("exercises");
      if (nextGroup) setExerciseGroup(nextGroup);
      if (category) setSelectedCategory(category);
      setPhase("config");
    },
    [onUpdateMetronome]
  );

  // =========================================================
  // RENDER ROOT WITH 5 SUB-TABS + DOCKABLE METRONOME
  // =========================================================
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {/* Sub-Tab Bar */}
      <nav
        aria-label="Módulos da Sessão Focada"
        className="flex flex-wrap gap-1.5 rounded-2xl border border-zinc-800/90 bg-zinc-950/90 p-1.5"
      >
        {(
          [
            {
              id: "diagnostics" as const,
              label: "Plano & Metas",
              icon: Activity,
            },
            {
              id: "exercises" as const,
              label: "Treino Guiado",
              icon: Zap,
            },
            {
              id: "two_sided_pll" as const,
              label: "Reconhecer PLL",
              icon: Target,
            },
            {
              id: "recon_studio" as const,
              label: "Recon Studio",
              icon: Film,
            },
            {
              id: "phase_drills" as const,
              label: "Fases & Simulação",
              icon: Layers,
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`inline-flex min-h-11 lg:min-h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold whitespace-nowrap transition ${
                active
                  ? "bg-amber-400 text-zinc-950 shadow-sm"
                  : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => openTutorial("overview")}
          className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900/90 px-3 py-2 text-xs font-bold whitespace-nowrap text-amber-300 transition hover:border-amber-400/50 hover:bg-zinc-900"
          title="Abrir guia simples do método e dos módulos"
        >
          <BookOpen className="h-3.5 w-3.5 shrink-0" />
          <span>Guia</span>
        </button>
      </nav>

      {/* Gamification Overview Strip */}
      <GamificationHeaderStrip summary={gamification} />

      {/* Dockable Shared Metronome Widget (compact by default to reduce clutter) */}
      <MetronomeWidget
        settings={metronomeSettings}
        onUpdate={onUpdateMetronome}
        controller={metronome}
        compact
      />

      {/* SUB-TAB 1: DIAGNOSTICS & 3-WEEK CURRICULUM */}
      {subTab === "diagnostics" && (
        <CfopDiagnosticsPanel
          curriculum={trainingCurriculum}
          active3x3AvgMs={active3x3AvgMs}
          onUpdateCurriculum={onUpdateCurriculum}
          onToggleBlock={onToggleCurriculumBlock}
          onLaunchExercise={handleLaunchFromDiagnostics}
          onOpenTutorial={() => openTutorial("diagnostics")}
        />
      )}

      {/* SUB-TAB 3: 2-SIDED PLL (C4) */}
      {subTab === "two_sided_pll" && (
        <TwoSidedPllTrainer
          stats={twoSidedPllStats}
          onRecordAttempt={onRecordTwoSidedPll}
          onResetStats={onResetTwoSidedPll}
          onOpenTutorial={() => openTutorial("two_sided_pll")}
        />
      )}

      {/* SUB-TAB 4: RECON STUDIO */}
      {subTab === "recon_studio" && (
        <ReconStudio onOpenTutorial={() => openTutorial("recon_studio")} />
      )}

      {/* SUB-TAB 5: PHASE DRILLS & WCA / GHOST */}
      {subTab === "phase_drills" && (
        <PhaseDrillPanel
          active3x3Ao12Ms={active3x3Ao12Ms}
          onOpenTutorial={() => openTutorial("phase_drills")}
        />
      )}

      {/* SUB-TAB 2: EXERCISES (SPEC + CLASSIC + F1 LAB) */}
      {subTab === "exercises" && phase === "config" && (
        <SessionExerciseConfig
          grimoireDrillTarget={grimoireDrillTarget}
          onClearGrimoireTarget={onClearGrimoireTarget}
          exerciseGroup={exerciseGroup}
          onChangeExerciseGroup={setExerciseGroup}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          classicCategories={classicCategories}
          categoryMeta={categoryMeta}
          blindTwoLook={blindTwoLook}
          onChangeBlindTwoLook={setBlindTwoLook}
          crossInspectionMode={crossInspectionMode}
          onChangeCrossInspectionMode={setCrossInspectionMode}
          colorNeutralityMode={colorNeutralityMode}
          onChangeColorNeutralityMode={setColorNeutralityMode}
          f2lFullScramble={f2lFullScramble}
          onChangeF2lFullScramble={setF2lFullScramble}
          memoFilter={memoFilter}
          onChangeMemoFilter={setMemoFilter}
          tpsPool={tpsPool}
          onChangeTpsPool={setTpsPool}
          customCasesCount={customCasesCount}
          totalCasesCount={cases.length}
          durationMinutes={durationMinutes}
          onChangeDurationMinutes={setDurationMinutes}
          onStartSession={handleStartSession}
          onTrainGrimoireNow={() => {
            setSelectedCategory("scdb_set_drill");
            handleStartSession();
          }}
          dailyPrescription={dailyPrescription}
          completedDailyBlockIds={gamification.completedDailyBlockIds}
          onLaunchPrescriptionBlock={handleLaunchPrescriptionBlock}
          onOpenMethodGuide={() => openTutorial("method")}
          onOpenTutorial={() => openTutorial("exercises")}
        />
      )}

      {/* SUB-TAB 2 SUMMARY */}
      {subTab === "exercises" && phase === "summary" && (
        <SessionSummaryView
          categoryMeta={categoryMeta}
          durationMinutes={durationMinutes}
          sessionStats={sessionStats}
          attempts={attempts}
          comparison={sessionComparison}
          onDiscard={() => setPhase("config")}
          onSaveAndExit={handleSaveAndExit}
        />
      )}

      {/* SUB-TAB 2 ACTIVE EXECUTION */}
      {subTab === "exercises" && phase === "active" && currentDrill && (
        <ActiveExerciseRunner
          selectedCategory={selectedCategory}
          categoryMeta={categoryMeta}
          currentDrill={currentDrill}
          liveCase={liveCase}
          remainingSec={remainingSec}
          sessionPaused={sessionPaused}
          onTogglePause={() => setSessionPaused((p) => !p)}
          sessionEndedAlert={sessionEndedAlert}
          slowAlertMsg={slowAlertMsg}
          slowStreak={slowStreak}
          attemptsCount={attempts.length}
          avgMs={sessionStats.avgMs}
          cleanRate={sessionStats.cleanRate}
          timerState={timerState}
          displayMs={displayMs}
          pendingTimeMs={pendingTimeMs}
          algRevealed={algRevealed}
          onToggleAlgRevealed={() => setAlgRevealed((r) => !r)}
          inspecting={inspecting}
          onToggleInspecting={() => setInspecting((x) => !x)}
          inspectionMs={inspectionMs}
          estimatedCrossMoves={estimatedCrossMoves}
          onChangeEstimatedCrossMoves={setEstimatedCrossMoves}
          pickedCrossColor={pickedCrossColor}
          onPickCrossColor={(face) => {
            if (!pickedCrossColor) {
              setPickedCrossColor({
                face,
                decisionMs: Math.round(
                  performance.now() - drillShownAtRef.current
                ),
              });
            }
          }}
          colorNeutralityMode={colorNeutralityMode}
          onChangeColorNeutralityMode={setColorNeutralityMode}
          selectedRotations={selectedRotations}
          onSelectRotations={setSelectedRotations}
          onSetCaseStatus={onSetCaseStatus}
          onSkipDrill={() =>
            drawNextDrill(
              currentDrill.caseRef?.id ?? currentDrill.scdbCaseRef?.id
            )
          }
          onFinishToSummary={handleFinishToSummary}
          onPadPointerDown={handlePadPointerDown}
          onPadPointerUp={handlePadPointerUp}
          onRecordFeedback={handleRecordFeedback}
        />
      )}

      {tutorialOpen && (
        <SessionTutorialModal
          initialSection={tutorialSection}
          currentSubTab={subTab}
          onClose={() => setTutorialOpen(false)}
          onNavigateSubTab={(nextTab) => setSubTab(nextTab)}
        />
      )}
    </div>
  );
}
