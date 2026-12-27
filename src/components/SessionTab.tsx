"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Film,
  Layers,
  Sparkles,
  Trophy,
} from "lucide-react";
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
  buildEstimatedSplitsForTotalMs,
  inferTargetProfileFromAvgMs,
  KINEMATIC_PROFILES,
} from "@/data/trainingSpecData";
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
import {
  findF2lCaseIdForScdb,
  findLegacyCaseIdForScdb,
} from "@/lib/speedcubedbCatalog";
import { generate3x3WcaScrambleAsync } from "@/lib/wcaScrambles";
import type {
  AttemptQuality,
  CaseStatus,
  CfopCase,
  DrillCategory,
  F2lCase,
  F2lSlot,
  GrimoireDrillTarget,
  MetronomeSettings,
  SavedUserReconstruction,
  ScdbCaseOverride,
  SessionAttempt,
  TargetProfileId,
  TimerSession,
  TrainingCurriculumState,
  TrainingSession,
  TwoSidedPllCaseStat,
} from "@/types/cfop";
import { ActiveExerciseRunner } from "./session/ActiveExerciseRunner";
import { DailyPrescriptionCard } from "./session/DailyPrescriptionCard";
import { GamificationHeaderStrip } from "./session/GamificationHeaderStrip";
import { PracticeByStageView } from "./session/PracticeByStageView";
import { SessionSummaryView } from "./session/SessionSummaryView";

function SubTabSkeleton() {
  return (
    <div className="rounded-2xl border border-zinc-800/80 bg-zinc-950/60 py-14 text-center text-xs text-zinc-400">
      Carregando...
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
  | "today"
  | "practice"
  | "diagnostics"
  | "recon_studio"
  | "two_sided_pll"
  | "phase_drills";

interface SessionTabProps {
  cases: CfopCase[];
  f2lCases?: F2lCase[];
  activeF2lSlot?: F2lSlot;
  sessions?: TrainingSession[];
  timerSessions?: TimerSession[];
  customReconstructions?: SavedUserReconstruction[];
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
  onSetScdbStatus?: (
    caseId: string,
    status: CaseStatus,
    legacyCaseId?: string | null
  ) => void;
  onSetF2lCaseStatus?: (caseId: string, status: CaseStatus) => void;
  onRecordCaseAttempt: (
    caseId: string,
    timeMs: number,
    quality?: AttemptQuality
  ) => void;
  onRecordF2lAttempt?: (
    caseId: string,
    timeMs: number,
    quality?: AttemptQuality
  ) => void;
  onRecordScdbAttempt: (
    caseId: string,
    timeMs: number,
    legacyCaseId?: string | null,
    quality?: AttemptQuality,
    currentStatus?: CaseStatus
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
  onSaveCustomReconstruction?: (item: SavedUserReconstruction) => void;
  onDeleteCustomReconstruction?: (id: string) => void;
  onClearGrimoireTarget?: () => void;
}

type SessionPhase = "idle" | "active" | "summary";
type TimerState = "idle" | "holding" | "ready" | "running" | "stopped";

const HOLD_DELAY_MS = 280;

export function SessionTab({
  cases,
  f2lCases = [],
  activeF2lSlot = "FR",
  sessions = [],
  timerSessions = [],
  customReconstructions = [],
  scdbOverrides,
  trainingCurriculum,
  twoSidedPllStats,
  metronomeSettings,
  metronome,
  active3x3AvgMs,
  active3x3Ao12Ms,
  initialCategory,
  grimoireDrillTarget,
  onSetCaseStatus,
  onSetScdbStatus,
  onSetF2lCaseStatus,
  onRecordCaseAttempt,
  onRecordF2lAttempt,
  onRecordScdbAttempt,
  onSaveSession,
  onUpdateCurriculum,
  onToggleCurriculumBlock,
  onRecordTwoSidedPll,
  onResetTwoSidedPll,
  onUpdateMetronome,
  onSaveCustomReconstruction,
  onDeleteCustomReconstruction,
  onClearGrimoireTarget,
}: SessionTabProps) {
  const [subTab, setSubTab] = useState<SessionSubTab>(
    grimoireDrillTarget ? "practice" : "today"
  );
  const [returnSubTab, setReturnSubTab] = useState<"today" | "practice">(
    "today"
  );
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [tutorialSection, setTutorialSection] =
    useState<SessionTutorialSectionId>("overview");

  const openTutorial = useCallback(
    (section: SessionTutorialSectionId = "overview") => {
      setTutorialSection(section);
      setTutorialOpen(true);
    },
    []
  );

  // Drill config state
  const [selectedCategory, setSelectedCategory] = useState<DrillCategory>(
    grimoireDrillTarget ? "scdb_set_drill" : initialCategory ?? "c1_blind_f2l"
  );
  const [durationMinutes, setDurationMinutes] = useState<5 | 8 | 10>(5);
  const [colorNeutralityMode, setColorNeutralityMode] =
    useState<ColorNeutralityMode>("full_6");
  const [f2lFullScramble] = useState(false);
  const [blindTwoLook] = useState(false);
  const [memoFilter] = useState<MemoFilter>("aprendendo_revisando");
  const [tpsPool] = useState<TpsPoolFilter>("all");

  // Active execution state
  const [phase, setPhase] = useState<SessionPhase>("idle");
  const [remainingSec, setRemainingSec] = useState(300);
  const [sessionPaused, setSessionPaused] = useState(false);
  const [sessionEndedAlert, setSessionEndedAlert] = useState(false);
  const [startedAtMs, setStartedAtMs] = useState<number>(0);

  const [currentDrill, setCurrentDrill] = useState<GeneratedDrill | null>(null);
  const [algRevealed, setAlgRevealed] = useState(false);
  const [attempts, setAttempts] = useState<SessionAttempt[]>([]);
  const [estimatedCrossMoves, setEstimatedCrossMoves] = useState<number>(7);
  const [queueIndex, setQueueIndex] = useState(0);

  const [slowStreak, setSlowStreak] = useState(0);
  const [slowAlertMsg, setSlowAlertMsg] = useState<string | null>(null);
  const [selectedRotations, setSelectedRotations] = useState<number>(0);
  const [pickedCrossColor, setPickedCrossColor] = useState<{
    face: string;
    decisionMs: number;
  } | null>(null);
  const drillShownAtRef = useRef<number>(0);

  const [inspecting, setInspecting] = useState(false);
  const [inspectionMs, setInspectionMs] = useState(0);
  const inspectionStartRef = useRef<number>(0);

  const [timerState, setTimerState] = useState<TimerState>("idle");
  const [displayMs, setDisplayMs] = useState(0);
  const [pendingTimeMs, setPendingTimeMs] = useState<number | null>(null);

  const timerStateRef = useRef<TimerState>("idle");
  const startTimeRef = useRef<number>(0);
  const holdTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rafRef = useRef<number | null>(null);
  const ignoreNextKeyUpRef = useRef<boolean>(false);
  const drillScrambleSeqRef = useRef<number>(0);
  const launchedGrimoireTargetRef = useRef<GrimoireDrillTarget | null>(null);

  const categoryMeta = useMemo(
    () =>
      DRILL_CATEGORIES.find((c) => c.id === selectedCategory) ??
      DRILL_CATEGORIES[0],
    [selectedCategory]
  );

  const liveCase = useMemo(() => {
    if (!currentDrill?.caseRef) return null;
    return (
      cases.find((c) => c.id === currentDrill.caseRef?.id) ??
      currentDrill.caseRef
    );
  }, [cases, currentDrill]);

  const setTimerStateSync = useCallback((next: TimerState) => {
    timerStateRef.current = next;
    setTimerState(next);
  }, []);

  const drawDrillForCategory = useCallback(
    (
      cat: DrillCategory,
      lastCaseId?: string,
      nextIdx?: number,
      scdbTargetOverride?: GrimoireDrillTarget | null
    ) => {
      const idx = nextIdx ?? queueIndex;
      const next = generateDrillForCategory(cat, cases, {
        f2lFullScramble,
        memoFilter,
        tpsPool,
        lastCaseId,
        blindTwoLook,
        scdbTarget: scdbTargetOverride ?? grimoireDrillTarget,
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

  // 1-Click Immediate Drill Starter!
  const startDrillImmediately = useCallback(
    (
      cat: DrillCategory,
      opts?: {
        durationMinutes?: 5 | 8 | 10;
        suggestedBpm?: number;
        originTab?: "today" | "practice";
        scdbTargetOverride?: GrimoireDrillTarget | null;
      }
    ) => {
      const mins = opts?.durationMinutes ?? durationMinutes;
      if (opts?.suggestedBpm) {
        onUpdateMetronome({ bpm: opts.suggestedBpm });
      }
      setDurationMinutes(mins);
      setSelectedCategory(cat);
      setReturnSubTab(opts?.originTab ?? "today");
      setSubTab(opts?.originTab ?? "today");
      setPhase("active");
      setRemainingSec(mins * 60);
      setSessionPaused(false);
      setSessionEndedAlert(false);
      setStartedAtMs(Date.now());
      setAttempts([]);
      setQueueIndex(0);
      setSlowStreak(0);
      setSlowAlertMsg(null);
      drawDrillForCategory(cat, undefined, 0, opts?.scdbTargetOverride);
    },
    [durationMinutes, onUpdateMetronome, drawDrillForCategory]
  );

  // Auto-launch 1-click drill when arriving from Algoritmos or F2L with a target set
  useEffect(() => {
    if (
      !grimoireDrillTarget ||
      grimoireDrillTarget.cases.length === 0 ||
      launchedGrimoireTargetRef.current === grimoireDrillTarget
    ) {
      return;
    }
    launchedGrimoireTargetRef.current = grimoireDrillTarget;
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      startDrillImmediately("scdb_set_drill", {
        durationMinutes: 10,
        originTab: "practice",
        scdbTargetOverride: grimoireDrillTarget,
      });
    });
    return () => {
      cancelled = true;
    };
  }, [grimoireDrillTarget, startDrillImmediately]);

  const [prevInitialCategory, setPrevInitialCategory] =
    useState(initialCategory);
  if (initialCategory !== prevInitialCategory) {
    setPrevInitialCategory(initialCategory);
    if (initialCategory) {
      setSelectedCategory(initialCategory);
      setSubTab("practice");
      setPhase("idle");
    }
  }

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
      setInspectionMs(
        Math.round(performance.now() - inspectionStartRef.current)
      );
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

  // Spacebar timer active ONLY during active drill execution
  useEffect(() => {
    if (phase !== "active") return;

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
  }, [phase, startExecutionTimer, stopExecutionTimer, setTimerStateSync]);

  const handlePadPointerDown = () => {
    if (timerStateRef.current === "running") {
      stopExecutionTimer();
      return;
    }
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

    if (selectedCategory === "c3_slow_solves") {
      if (quality === "clean") {
        setSlowAlertMsg(null);
        setSlowStreak((s) => s + 1);
      } else {
        metronome.playAlertTone();
        setSlowAlertMsg("Pausa detectada — sequência reiniciada em 0/20.");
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
      onRecordCaseAttempt(currentDrill.caseRef.id, perExecMs, quality);
    } else if (currentDrill.scdbCaseRef) {
      const scdbRef = currentDrill.scdbCaseRef;
      const customMatch = cases.find((c) => c.id === scdbRef.id);
      if (customMatch) {
        onRecordCaseAttempt(scdbRef.id, pendingTimeMs, quality);
      } else if (/^f2l-\d{2}$/.test(scdbRef.id)) {
        onRecordF2lAttempt?.(scdbRef.id, pendingTimeMs, quality);
      } else {
        const legacyId = findLegacyCaseIdForScdb(scdbRef);
        const legacyMatch = legacyId
          ? cases.find((c) => c.id === legacyId)
          : undefined;
        const f2lId = findF2lCaseIdForScdb(scdbRef);
        const f2lMatch = f2lId
          ? f2lCases.find((c) => c.id === f2lId)
          : undefined;
        const currentStatus =
          scdbOverrides[scdbRef.id]?.status ??
          legacyMatch?.status ??
          f2lMatch?.status ??
          "nao_iniciado";
        onRecordScdbAttempt(
          scdbRef.id,
          pendingTimeMs,
          legacyId,
          quality,
          currentStatus
        );
      }
    }

    const nextIdx = queueIndex + 1;
    setQueueIndex(nextIdx);
    drawDrillForCategory(
      selectedCategory,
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

  const handleBackFromRunner = () => {
    if (timerStateRef.current === "running") stopExecutionTimer();
    metronome.stop();
    setInspecting(false);
    setPhase("idle");
    setSubTab(returnSubTab);
  };

  const handleFinishToSummary = () => {
    if (timerStateRef.current === "running") stopExecutionTimer();
    metronome.stop();
    setInspecting(false);
    setPhase("summary");
  };

  const buildCompletedSessionPayload = (): TrainingSession => {
    const actualDurationSec = Math.max(
      1,
      Math.round((Date.now() - startedAtMs) / 1000)
    );
    return {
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
  };

  const handleSaveAndExit = () => {
    onSaveSession(buildCompletedSessionPayload());
    setPhase("idle");
    setSubTab(returnSubTab);
  };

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
      const { subTab: targetSubTab, category, startImmediately } = block.action;
      if (targetSubTab === "two_sided_pll") {
        setReturnSubTab("today");
        setSubTab("two_sided_pll");
        setPhase("idle");
        return;
      }
      if (targetSubTab === "phase_drills") {
        setReturnSubTab("today");
        setSubTab("phase_drills");
        setPhase("idle");
        return;
      }
      if (category && startImmediately !== false) {
        startDrillImmediately(category, {
          durationMinutes: block.durationMinutes,
          suggestedBpm: block.suggestedBpm,
          originTab: "today",
        });
        return;
      }
      setSubTab("practice");
      setPhase("idle");
    },
    [startDrillImmediately]
  );

  const nextDailyBlock = useMemo(() => {
    const doneSet = new Set(gamification.completedDailyBlockIds);
    for (const blk of dailyPrescription.blocks) {
      if (doneSet.has(blk.id)) continue;
      if (blk.action.category === selectedCategory) continue;
      return blk;
    }
    return null;
  }, [
    gamification.completedDailyBlockIds,
    dailyPrescription.blocks,
    selectedCategory,
  ]);

  const handleSaveAndNextBlock = (nextBlk: DailyPrescriptionBlock) => {
    onSaveSession(buildCompletedSessionPayload());
    handleLaunchPrescriptionBlock(nextBlk);
  };

  const handleSelectQuickLevel = useCallback(
    (profileId: TargetProfileId) => {
      const prof =
        KINEMATIC_PROFILES.find((p) => p.id === profileId) ??
        KINEMATIC_PROFILES[1];
      onUpdateCurriculum({
        targetProfile: profileId,
        levelConfigured: true,
        splits: trainingCurriculum.splits.updatedAt
          ? trainingCurriculum.splits
          : {
              ...trainingCurriculum.splits,
              ...buildEstimatedSplitsForTotalMs(prof.targetTotalMs),
              estimatedStm: prof.targetStm,
            },
      });
    },
    [onUpdateCurriculum, trainingCurriculum.splits]
  );

  const handleApplyTimerAverage = useCallback(() => {
    if (!active3x3AvgMs || active3x3AvgMs <= 0) return;
    const inferred = inferTargetProfileFromAvgMs(active3x3AvgMs);
    onUpdateCurriculum({
      targetProfile: inferred,
      levelConfigured: true,
      splits: {
        ...trainingCurriculum.splits,
        ...buildEstimatedSplitsForTotalMs(active3x3AvgMs),
        updatedAt: new Date().toISOString(),
      },
    });
  }, [active3x3AvgMs, onUpdateCurriculum, trainingCurriculum.splits]);

  const handleLaunchFromDiagnostics = (
    cat: DrillCategory,
    opts?: {
      durationMinutes?: 5 | 8 | 10;
      suggestedBpm?: number;
      subTab?: "today" | "practice" | "two_sided_pll" | "phase_drills";
      startImmediately?: boolean;
    }
  ) => {
    if (opts?.subTab === "two_sided_pll") {
      setReturnSubTab("today");
      setSubTab("two_sided_pll");
      setPhase("idle");
      return;
    }
    if (opts?.subTab === "phase_drills") {
      setReturnSubTab("today");
      setSubTab("phase_drills");
      setPhase("idle");
      return;
    }
    startDrillImmediately(cat, {
      durationMinutes: opts?.durationMinutes ?? 8,
      suggestedBpm: opts?.suggestedBpm,
      originTab: "today",
    });
  };

  const activeDrillCaseStatus = useMemo<CaseStatus | null>(() => {
    if (liveCase) return liveCase.status;
    const scdbRef = currentDrill?.scdbCaseRef;
    if (!scdbRef) return null;
    const customMatch = cases.find((c) => c.id === scdbRef.id);
    if (customMatch) return customMatch.status;
    if (/^f2l-\d{2}$/.test(scdbRef.id)) {
      return f2lCases.find((c) => c.id === scdbRef.id)?.status ?? "nao_iniciado";
    }
    const legacyId = findLegacyCaseIdForScdb(scdbRef);
    const legacyMatch = legacyId
      ? cases.find((c) => c.id === legacyId)
      : undefined;
    const f2lId = findF2lCaseIdForScdb(scdbRef);
    const f2lMatch = f2lId
      ? f2lCases.find((c) => c.id === f2lId)
      : undefined;
    return (
      scdbOverrides[scdbRef.id]?.status ??
      legacyMatch?.status ??
      f2lMatch?.status ??
      "nao_iniciado"
    );
  }, [liveCase, currentDrill, cases, f2lCases, scdbOverrides]);

  const handleChangeActiveDrillCaseStatus = useCallback(
    (nextStatus: CaseStatus) => {
      if (liveCase) {
        onSetCaseStatus(liveCase.id, nextStatus);
        return;
      }
      const scdbRef = currentDrill?.scdbCaseRef;
      if (!scdbRef) return;
      if (cases.some((c) => c.id === scdbRef.id)) {
        onSetCaseStatus(scdbRef.id, nextStatus);
        return;
      }
      if (/^f2l-\d{2}$/.test(scdbRef.id)) {
        onSetF2lCaseStatus?.(scdbRef.id, nextStatus);
        return;
      }
      const legacyId = findLegacyCaseIdForScdb(scdbRef);
      onSetScdbStatus?.(scdbRef.id, nextStatus, legacyId);
    },
    [
      liveCase,
      currentDrill,
      cases,
      onSetCaseStatus,
      onSetF2lCaseStatus,
      onSetScdbStatus,
    ]
  );

  const levelConfigured = Boolean(
    trainingCurriculum.levelConfigured || trainingCurriculum.splits.updatedAt
  );

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      {/* Clean 4-Area Sub-Navigation Bar */}
      <nav
        aria-label="Áreas de Treino"
        className="flex flex-wrap gap-1.5 rounded-2xl border border-zinc-800/90 bg-zinc-950/90 p-1.5"
      >
        {(
          [
            {
              id: "today" as const,
              label: "Hoje",
              icon: Sparkles,
              isActive: subTab === "today",
            },
            {
              id: "practice" as const,
              label: "Praticar por Etapa",
              icon: Layers,
              isActive:
                subTab === "practice" ||
                subTab === "two_sided_pll" ||
                subTab === "phase_drills",
            },
            {
              id: "diagnostics" as const,
              label: "Meu Nível",
              icon: Activity,
              isActive: subTab === "diagnostics",
            },
            {
              id: "recon_studio" as const,
              label: "Estudar Solves",
              icon: Film,
              isActive: subTab === "recon_studio",
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                if (phase === "active") {
                  if (timerStateRef.current === "running") stopExecutionTimer();
                  metronome.stop();
                }
                setPhase("idle");
                setSubTab(tab.id);
              }}
              className={`inline-flex min-h-11 lg:min-h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold whitespace-nowrap transition ${
                tab.isActive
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
          onClick={() => openTutorial("method")}
          className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900/90 px-3 py-2 text-xs font-bold whitespace-nowrap text-amber-300 transition hover:border-amber-400/50 hover:bg-zinc-900"
          title="Abrir guia rápido de como treinar"
        >
          <BookOpen className="h-3.5 w-3.5 shrink-0" />
          <span>Ajuda</span>
        </button>
      </nav>

      {/* Single Compact Progress & Gamification Bar (hidden while executing an active drill) */}
      {phase === "idle" && <GamificationHeaderStrip summary={gamification} />}

      {/* ACTIVE EXERCISE RUNNER (1-Click Launch from Today, Practice, or Level) */}
      {phase === "active" && currentDrill && (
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
          activeF2lSlot={grimoireDrillTarget?.f2lSlot ?? activeF2lSlot}
          activeCaseStatus={activeDrillCaseStatus}
          onSetActiveCaseStatus={handleChangeActiveDrillCaseStatus}
          onSkipDrill={() =>
            drawDrillForCategory(
              selectedCategory,
              currentDrill.caseRef?.id ?? currentDrill.scdbCaseRef?.id
            )
          }
          onBackToMenu={handleBackFromRunner}
          onFinishToSummary={handleFinishToSummary}
          onPadPointerDown={handlePadPointerDown}
          onPadPointerUp={handlePadPointerUp}
          onRecordFeedback={handleRecordFeedback}
          metronomeSettings={metronomeSettings}
          metronome={metronome}
          onUpdateMetronome={onUpdateMetronome}
        />
      )}

      {/* SESSION SUMMARY VIEW (with 1-click chaining to next step!) */}
      {phase === "summary" && (
        <SessionSummaryView
          categoryMeta={categoryMeta}
          durationMinutes={durationMinutes}
          sessionStats={sessionStats}
          attempts={attempts}
          comparison={sessionComparison}
          nextDailyBlock={returnSubTab === "today" ? nextDailyBlock : null}
          onDiscard={() => {
            setPhase("idle");
            setSubTab(returnSubTab);
          }}
          onSaveAndExit={handleSaveAndExit}
          onSaveAndNextBlock={handleSaveAndNextBlock}
        />
      )}

      {/* TAB 1: HOJE (Clean, uncluttered daily routine) */}
      {phase === "idle" && subTab === "today" && (
        <div className="space-y-4">
          <DailyPrescriptionCard
            prescription={dailyPrescription}
            completedBlockIds={gamification.completedDailyBlockIds}
            levelConfigured={levelConfigured}
            activeProfileId={trainingCurriculum.targetProfile}
            active3x3AvgMs={active3x3AvgMs}
            onSelectQuickLevel={handleSelectQuickLevel}
            onApplyTimerAverage={handleApplyTimerAverage}
            onOpenLevelTab={() => setSubTab("diagnostics")}
            onLaunchBlock={handleLaunchPrescriptionBlock}
            onOpenMethodGuide={() => openTutorial("method")}
          />

          {/* Discreet Bottom Shortcuts */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800/80 bg-zinc-950/70 px-4 py-3.5">
            <div className="text-xs text-zinc-400">
              Quer treinar uma parte específica do cubo ou simular um campeonato?
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setReturnSubTab("today");
                  setSubTab("phase_drills");
                }}
                className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-zinc-200 transition hover:border-amber-400/50 hover:text-amber-200"
              >
                <Trophy className="h-3.5 w-3.5 text-amber-400" />
                Simulado Oficial (Ao5 / Ao12)
              </button>
              <button
                type="button"
                onClick={() => setSubTab("practice")}
                className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-amber-300 transition hover:border-amber-400/50"
              >
                <span>Escolher por Etapa do Cubo</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PRATICAR POR ETAPA (Organized by Cruz, F2L, OLL/PLL, Dedos & Simulado) */}
      {phase === "idle" && subTab === "practice" && (
        <PracticeByStageView
          durationMinutes={durationMinutes}
          onChangeDurationMinutes={setDurationMinutes}
          grimoireDrillTarget={grimoireDrillTarget}
          onClearGrimoireTarget={onClearGrimoireTarget}
          onStartGrimoireDrill={() =>
            startDrillImmediately("scdb_set_drill", {
              durationMinutes,
              originTab: "practice",
            })
          }
          onLaunchDrill={(cat, mins, bpm) =>
            startDrillImmediately(cat, {
              durationMinutes: mins,
              suggestedBpm: bpm,
              originTab: "practice",
            })
          }
          onOpenTwoSidedPll={() => {
            setReturnSubTab("practice");
            setSubTab("two_sided_pll");
          }}
          onOpenPhaseDrills={() => {
            setReturnSubTab("practice");
            setSubTab("phase_drills");
          }}
        />
      )}

      {/* EMBEDDED TOOL: 2-SIDED PLL QUIZ */}
      {phase === "idle" && subTab === "two_sided_pll" && (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => setSubTab(returnSubTab)}
            className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs font-bold text-zinc-200 transition hover:border-amber-400/50 hover:text-amber-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar
          </button>
          <TwoSidedPllTrainer
            stats={twoSidedPllStats}
            onRecordAttempt={onRecordTwoSidedPll}
            onResetStats={onResetTwoSidedPll}
            onOpenTutorial={() => openTutorial("two_sided_pll")}
          />
        </div>
      )}

      {/* EMBEDDED TOOL: ISOLATED PHASES & WCA GHOST SIMULATOR */}
      {phase === "idle" && subTab === "phase_drills" && (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => setSubTab(returnSubTab)}
            className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs font-bold text-zinc-200 transition hover:border-amber-400/50 hover:text-amber-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar
          </button>
          <PhaseDrillPanel
            active3x3Ao12Ms={active3x3Ao12Ms}
            onOpenTutorial={() => openTutorial("phase_drills")}
          />
        </div>
      )}

      {/* TAB 3: MEU NÍVEL & DIAGNÓSTICO */}
      {phase === "idle" && subTab === "diagnostics" && (
        <CfopDiagnosticsPanel
          curriculum={trainingCurriculum}
          sessions={sessions}
          active3x3AvgMs={active3x3AvgMs}
          onUpdateCurriculum={onUpdateCurriculum}
          onToggleBlock={onToggleCurriculumBlock}
          onLaunchExercise={handleLaunchFromDiagnostics}
          onOpenTutorial={() => openTutorial("method")}
        />
      )}

      {/* TAB 4: ESTUDAR SOLVES (11 Recordes + Minhas Solves) */}
      {phase === "idle" && subTab === "recon_studio" && (
        <ReconStudio
          customReconstructions={customReconstructions}
          timerSessions={timerSessions}
          onSaveCustomReconstruction={onSaveCustomReconstruction}
          onDeleteCustomReconstruction={onDeleteCustomReconstruction}
          onOpenTutorial={() => openTutorial("recon_studio")}
        />
      )}

      {tutorialOpen && (
        <SessionTutorialModal
          initialSection={tutorialSection}
          currentSubTab={subTab}
          onClose={() => setTutorialOpen(false)}
          onNavigateSubTab={(nextTab) => {
            setPhase("idle");
            setSubTab(nextTab);
          }}
        />
      )}
    </div>
  );
}
