"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  Cable,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Edit3,
  FileUp,
  Palette,
  Plus,
  RefreshCw,
  ShieldAlert,
  Sliders,
  Trash2,
  Volume2,
} from "lucide-react";
import type { MetronomeController } from "@/hooks/useMetronome";
import { useQiyiTimer } from "@/hooks/useQiyiTimer";
import type { CsTimerParsedSession } from "@/lib/cstimerImport";
import { puzzleKindToColorPuzzle } from "@/lib/scrambleColorScheme";
import {
  clampLayoutToArena,
  getDefaultTimerLayout,
  loadTimerLayout,
  saveTimerLayout,
  type TimerLayoutState,
  type TimerModuleId,
  type TimerModuleRect,
} from "@/lib/timerLayout";
import {
  computeSessionStats,
  formatClockMs,
  formatMetricMs,
  formatSolveTime,
  getAvgLabel,
  getEffectiveTimeMs,
  type MetricValue,
} from "@/lib/timerUtils";
import {
  getScrambleTypeMeta,
  SCRAMBLE_GROUPS,
  SCRAMBLE_TYPES,
} from "@/lib/wcaEvents";
import {
  generateWcaScramble,
  generateWcaScrambleAsync,
  isAsyncWcaScrambleType,
  type GeneratedScramble,
} from "@/lib/wcaScrambles";
import type {
  MetronomeSettings,
  PuzzleKind,
  ScrambleOrientation,
  ScrambleTypeId,
  TimerPenalty,
  TimerSession,
  TimerSolve,
  TimerSolveSplit,
} from "@/types/cfop";
import { ScrambleNetDiagram } from "./ScrambleNetDiagram";
import { TimerModuleCard } from "./TimerModuleCard";
import { TimerTrendChart } from "./TimerTrendChart";
import { ManualEntryCard } from "./timer/ManualEntryCard";
import { TimerFocusOverlay } from "./timer/TimerFocusOverlay";
import { TimerSolveDetailModal } from "./timer/TimerSolveDetailModal";
import { TimerToolbar } from "./timer/TimerToolbar";
import {
  AVG_PREFS_STORAGE_KEY,
  AVG_PRESETS,
  HOLD_DELAY_MS,
  MODULE_IDS,
  type InputMode,
  type RelayTimingMode,
  type ReversedSolveRow,
  type SolveSortKey,
  type SortDir,
  type TimerPhase,
} from "./timer/types";
import { VirtualizedSolveList } from "./timer/VirtualizedSolveList";

const CsTimerImportModal = dynamic(
  () => import("./CsTimerImportModal").then((m) => m.CsTimerImportModal),
  { ssr: false }
);
const ScrambleColorsModal = dynamic(
  () =>
    import("./timer/ScrambleColorsModal").then((m) => m.ScrambleColorsModal),
  { ssr: false }
);
const TimerSessionPickerModal = dynamic(
  () =>
    import("./timer/TimerSessionPickerModal").then(
      (m) => m.TimerSessionPickerModal
    ),
  { ssr: false }
);

interface TimerTabProps {
  timerSessions: TimerSession[];
  activeSessionId: string;
  onSelectSession: (id: string) => void;
  onCreateSession: (name: string, scrambleType: ScrambleTypeId) => void;
  onUpdateSession: (
    id: string,
    patch: Partial<Pick<TimerSession, "name" | "scrambleType">>
  ) => void;
  onClearSession: (id: string) => void;
  onDeleteSession: (id: string) => void;
  onAddSolve: (sessionId: string, solve: Omit<TimerSolve, "id">) => TimerSolve;
  onUpdateSolve: (
    sessionId: string,
    solveId: string,
    patch: Partial<Pick<TimerSolve, "penalty" | "comment" | "reconstruction">>
  ) => void;
  onDeleteSolve: (sessionId: string, solveId: string) => void;
  onImportCsTimer: (
    sessions: CsTimerParsedSession[],
    mode: "create_new" | "merge_active",
    targetSessionId: string
  ) => void;
  onReorderSessions: (sourceId: string, targetId: string) => void;
  onSetSessionsOrder: (orderedIds: string[]) => void;
  metronomeSettings?: MetronomeSettings;
  metronome: MetronomeController;
  onUpdateMetronome?: (patch: Partial<MetronomeSettings>) => void;
}

export const TimerTab = React.memo(function TimerTab({
  timerSessions,
  activeSessionId,
  onSelectSession,
  onCreateSession,
  onUpdateSession,
  onClearSession,
  onDeleteSession,
  onAddSolve,
  onUpdateSolve,
  onDeleteSolve,
  onImportCsTimer,
  onReorderSessions,
  onSetSessionsOrder,
  metronomeSettings,
  metronome,
  onUpdateMetronome,
}: TimerTabProps) {
  const effectiveMetroSettings: MetronomeSettings = metronomeSettings ?? {
    bpm: 120,
    accentEvery4: true,
    soundType: "click",
    volume: 0.75,
    rampEnabled: false,
    rampStep: 5,
    rampEveryClean: 5,
    syncWithTimer: false,
  };
  const noopMetro = useCallback(() => {}, []);
  const activeSession = useMemo(
    () =>
      timerSessions.find((s) => s.id === activeSessionId) ?? timerSessions[0],
    [timerSessions, activeSessionId]
  );

  const activeScrambleType: ScrambleTypeId =
    activeSession.scrambleType ?? "333";
  const activeMeta = useMemo(
    () => getScrambleTypeMeta(activeScrambleType),
    [activeScrambleType]
  );

  // Controls state
  const [inputMode, setInputMode] = useState<InputMode>("timer");
  const [wcaInspection, setWcaInspection] = useState<boolean>(false);
  const [focusMode, setFocusMode] = useState<boolean>(true);
  const [orientation, setOrientation] =
    useState<ScrambleOrientation>("wca_white_top");
  const [showAllAverages, setShowAllAverages] = useState<boolean>(false);
  const [showAvgConfig, setShowAvgConfig] = useState<boolean>(false);
  const [avg1N, setAvg1N] = useState<number>(5);
  const [avg2N, setAvg2N] = useState<number>(12);
  const [avgPrefsLoaded, setAvgPrefsLoaded] = useState(false);

  // Solve list sorting
  const [sortKey, setSortKey] = useState<SolveSortKey>("index");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  // Relay stage timing (Tempo Único | Por Etapa | Contínuo Split)
  const [relayTimingMode, setRelayTimingMode] =
    useState<RelayTimingMode>("single");
  const [relayStageSplits, setRelayStageSplits] = useState<TimerSolveSplit[]>(
    []
  );
  const relayStageSplitsRef = useRef<TimerSolveSplit[]>([]);
  relayStageSplitsRef.current = relayStageSplits;
  const relaySplitStartPerfRef = useRef<number>(0);

  // Scramble history (Anterior / Próximo)
  const [scrambleHistory, setScrambleHistory] = useState<GeneratedScramble[]>(
    () =>
      isAsyncWcaScrambleType(activeScrambleType)
        ? []
        : [generateWcaScramble(activeScrambleType)]
  );
  const [scrambleIdx, setScrambleIdx] = useState<number>(0);
  const [isGeneratingScramble, setIsGeneratingScramble] = useState<boolean>(
    () => isAsyncWcaScrambleType(activeScrambleType)
  );
  const scrambleReqSeqRef = useRef<number>(0);

  const emptyScrambleFallback = useMemo<GeneratedScramble>(() => {
    const meta = getScrambleTypeMeta(activeScrambleType);
    if (meta.puzzle === "relay" && meta.relayPuzzles) {
      return {
        text: "",
        items: meta.relayPuzzles.map((spec) => ({
          label: spec.label,
          puzzle: spec.puzzle,
          scramble: "",
        })),
      };
    }
    return {
      text: "",
      items: [
        {
          label: meta.shortLabel,
          puzzle: meta.puzzle as PuzzleKind,
          scramble: "",
        },
      ],
    };
  }, [activeScrambleType]);

  const generated =
    scrambleHistory[scrambleIdx] ?? scrambleHistory[0] ?? emptyScrambleFallback;
  const isRelayEvent = generated.items.length > 1;
  const [relayPreviewIdx, setRelayPreviewIdx] = useState<number>(0);
  const [copiedScramble, setCopiedScramble] = useState(false);

  // Diagram zoom multiplier
  const [diagramZoom, setDiagramZoom] = useState<number>(100);

  // Modular layout state + Arena resize measurement
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const [arenaSize, setArenaSize] = useState<{ width: number; height: number }>({
    width: 1200,
    height: 640,
  });
  const [layoutHydrated, setLayoutHydrated] = useState(false);
  const [layout, setLayout] = useState<TimerLayoutState>(() =>
    getDefaultTimerLayout(1200, 640)
  );
  const isDesktop = arenaSize.width >= 960;

  // Session manager inline controls & csTimer import modal
  const [sessionAction, setSessionAction] = useState<
    "none" | "new" | "edit" | "confirm_clear" | "confirm_delete"
  >("none");
  const [sessionNameDraft, setSessionNameDraft] = useState("");
  const [sessionDraftType, setSessionDraftType] =
    useState<ScrambleTypeId>("333");
  const [csImportOpen, setCsImportOpen] = useState(false);
  const [sessionPickerOpen, setSessionPickerOpen] = useState(false);
  const [scrambleColorsOpen, setScrambleColorsOpen] = useState(false);

  // Lean Solve detail popup state
  const [selectedSolveId, setSelectedSolveId] = useState<string | null>(null);
  const [modalSplitIdx, setModalSplitIdx] = useState<number>(0);
  const [copiedDetailScramble, setCopiedDetailScramble] = useState(false);

  // Timer / WCA inspection state
  const [phase, setPhase] = useState<TimerPhase>("idle");
  const [displayMs, setDisplayMs] = useState<number>(0);
  const [inspectionElapsedMs, setInspectionElapsedMs] = useState<number>(0);
  const [lastSolveId, setLastSolveId] = useState<string | null>(null);

  const phaseRef = useRef<TimerPhase>("idle");
  const startPerfRef = useRef<number>(0);
  const inspPerfRef = useRef<number>(0);
  const inspRafRef = useRef<number | null>(null);
  const runRafRef = useRef<number | null>(null);
  const holdTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ignoreNextKeyUpRef = useRef<boolean>(false);

  const generatedRef = useRef<GeneratedScramble>(generated);
  generatedRef.current = generated;
  const activeScrambleTypeRef = useRef<ScrambleTypeId>(activeScrambleType);
  activeScrambleTypeRef.current = activeScrambleType;
  const wcaInspectionRef = useRef<boolean>(wcaInspection);
  wcaInspectionRef.current = wcaInspection;
  const activeSessionIdRef = useRef<string>(activeSession.id);
  activeSessionIdRef.current = activeSession.id;
  const isRelayEventRef = useRef<boolean>(isRelayEvent);
  isRelayEventRef.current = isRelayEvent;
  const relayTimingModeRef = useRef<RelayTimingMode>(relayTimingMode);
  relayTimingModeRef.current = relayTimingMode;

  // Load persisted custom average sizes
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(AVG_PREFS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { avg1N?: number; avg2N?: number };
        if (typeof parsed.avg1N === "number" && parsed.avg1N >= 3) {
          setAvg1N(Math.min(1000, Math.round(parsed.avg1N)));
        }
        if (typeof parsed.avg2N === "number" && parsed.avg2N >= 3) {
          setAvg2N(Math.min(1000, Math.round(parsed.avg2N)));
        }
      }
    } catch {
      // ignore
    }
    setAvgPrefsLoaded(true);
  }, []);

  useEffect(() => {
    if (!avgPrefsLoaded) return;
    try {
      window.localStorage.setItem(
        AVG_PREFS_STORAGE_KEY,
        JSON.stringify({ avg1N, avg2N })
      );
    } catch {
      // ignore
    }
  }, [avg1N, avg2N, avgPrefsLoaded]);

  // Load persisted modular layout once on mount & observe arena dimensions
  useEffect(() => {
    const el = arenaRef.current;
    const initW = el
      ? Math.round(el.getBoundingClientRect().width)
      : window.innerWidth - 32;
    const initH = el
      ? Math.max(580, Math.round(el.getBoundingClientRect().height))
      : Math.max(580, window.innerHeight - 195);

    setArenaSize({ width: initW, height: initH });
    setLayout(loadTimerLayout(Math.max(960, initW), Math.max(580, initH)));
    setLayoutHydrated(true);

    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const nextW = Math.round(entry.contentRect.width);
      const nextH = Math.max(580, Math.round(entry.contentRect.height));
      setArenaSize((prev) => {
        if (
          Math.abs(prev.width - nextW) < 4 &&
          Math.abs(prev.height - nextH) < 4
        ) {
          return prev;
        }
        return { width: nextW, height: nextH };
      });
      if (nextW >= 960) {
        setLayout((prev) => clampLayoutToArena(prev, nextW, nextH));
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!layoutHydrated) return;
    saveTimerLayout(layout);
  }, [layout, layoutHydrated]);

  const handleChangeRect = useCallback(
    (id: TimerModuleId, next: Partial<TimerModuleRect>) => {
      setLayout((prev) => ({
        ...prev,
        modules: {
          ...prev.modules,
          [id]: { ...prev.modules[id], ...next },
        },
      }));
    },
    []
  );

  const handleFocusModule = useCallback((id: TimerModuleId) => {
    setLayout((prev) => {
      let maxZ = 2;
      for (const mId of MODULE_IDS) {
        if (prev.modules[mId].zIndex > maxZ) {
          maxZ = prev.modules[mId].zIndex;
        }
      }
      if (prev.modules[id].zIndex === maxZ && maxZ > 2) return prev;
      const nextZ = maxZ >= 20 ? 3 : maxZ + 1;
      const nextModules = { ...prev.modules };
      if (maxZ >= 20) {
        for (const mId of MODULE_IDS) {
          nextModules[mId] = { ...nextModules[mId], zIndex: 2 };
        }
      }
      nextModules[id] = { ...nextModules[id], zIndex: nextZ };
      return { ...prev, modules: nextModules };
    });
  }, []);

  const handleToggleModule = useCallback((id: TimerModuleId) => {
    setLayout((prev) => ({
      ...prev,
      modules: {
        ...prev.modules,
        [id]: {
          ...prev.modules[id],
          visible: !prev.modules[id].visible,
        },
      },
    }));
  }, []);

  const handleHideModule = useCallback((id: TimerModuleId) => {
    setLayout((prev) => ({
      ...prev,
      modules: {
        ...prev.modules,
        [id]: {
          ...prev.modules[id],
          visible: false,
        },
      },
    }));
  }, []);

  const handleMoveMobile = useCallback((id: TimerModuleId, dir: -1 | 1) => {
    setLayout((prev) => {
      const idx = prev.mobileOrder.indexOf(id);
      if (idx === -1) return prev;
      const target = idx + dir;
      if (target < 0 || target >= prev.mobileOrder.length) return prev;
      const nextOrder = [...prev.mobileOrder];
      const tmp = nextOrder[idx];
      nextOrder[idx] = nextOrder[target];
      nextOrder[target] = tmp;
      return { ...prev, mobileOrder: nextOrder };
    });
  }, []);

  const handleResetLayout = useCallback(() => {
    const w = Math.max(960, arenaSize.width);
    const h = Math.max(580, arenaSize.height);
    setLayout(getDefaultTimerLayout(w, h));
  }, [arenaSize.height, arenaSize.width]);

  const setPhaseSync = useCallback((next: TimerPhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const pushNextScramble = useCallback((typeToUse: ScrambleTypeId) => {
    relayStageSplitsRef.current = [];
    setRelayStageSplits([]);
    setRelayPreviewIdx(0);

    if (!isAsyncWcaScrambleType(typeToUse)) {
      const fresh = generateWcaScramble(typeToUse);
      setScrambleHistory((prev) => {
        const next = [...prev.slice(-29), fresh];
        setScrambleIdx(next.length - 1);
        return next;
      });
      setIsGeneratingScramble(false);
      return;
    }

    const reqId = ++scrambleReqSeqRef.current;
    setIsGeneratingScramble(true);
    void generateWcaScrambleAsync(typeToUse).then((fresh) => {
      if (scrambleReqSeqRef.current !== reqId) return;
      setScrambleHistory((prev) => {
        const next = [...prev.slice(-29), fresh];
        setScrambleIdx(next.length - 1);
        return next;
      });
      setIsGeneratingScramble(false);
    });
  }, []);

  const goPrevScramble = useCallback(() => {
    setScrambleIdx((idx) => Math.max(0, idx - 1));
    relayStageSplitsRef.current = [];
    setRelayStageSplits([]);
    setRelayPreviewIdx(0);
  }, []);

  const goNextScramble = useCallback(() => {
    if (scrambleIdx < scrambleHistory.length - 1) {
      setScrambleIdx((idx) => idx + 1);
      relayStageSplitsRef.current = [];
      setRelayStageSplits([]);
      setRelayPreviewIdx(0);
    } else {
      pushNextScramble(activeScrambleTypeRef.current);
    }
  }, [pushNextScramble, scrambleHistory.length, scrambleIdx]);

  // Reset scramble history & in-progress relay splits when switching session or event
  useEffect(() => {
    relayStageSplitsRef.current = [];
    setRelayStageSplits([]);
    setRelayPreviewIdx(0);

    const reqId = ++scrambleReqSeqRef.current;
    if (!isAsyncWcaScrambleType(activeScrambleType)) {
      setScrambleHistory([generateWcaScramble(activeScrambleType)]);
      setScrambleIdx(0);
      setIsGeneratingScramble(false);
      return;
    }

    setScrambleHistory([]);
    setScrambleIdx(0);
    setIsGeneratingScramble(true);
    void generateWcaScrambleAsync(activeScrambleType).then((fresh) => {
      if (scrambleReqSeqRef.current !== reqId) return;
      setScrambleHistory([fresh]);
      setScrambleIdx(0);
      setIsGeneratingScramble(false);
    });
  }, [activeSession.id, activeScrambleType]);

  // Unified completion handler supporting both single solves & Per-Stage Relay solves
  const recordCompletedTime = useCallback(
    (timeMs: number, penalty: TimerPenalty, inspMs?: number) => {
      if (isRelayEventRef.current && relayTimingModeRef.current === "per_stage") {
        const items = generatedRef.current.items;
        const currentSplits = relayStageSplitsRef.current;
        const stageIdx = currentSplits.length;
        const item = items[stageIdx];

        if (!item) {
          relayStageSplitsRef.current = [];
          setRelayStageSplits([]);
          return;
        }

        const effectiveStageMs = penalty === "+2" ? timeMs + 2000 : timeMs;
        const nextSplits: TimerSolveSplit[] = [
          ...currentSplits,
          {
            label: item.label,
            timeMs: effectiveStageMs,
            scramble: item.scramble,
            puzzle: item.puzzle,
          },
        ];

        // If any stage is DNF, close relay immediately as DNF
        if (penalty === "DNF") {
          const partialSum = currentSplits.reduce((acc, s) => acc + s.timeMs, 0);
          const created = onAddSolve(activeSessionIdRef.current, {
            timeMs: partialSum > 0 ? partialSum : timeMs,
            penalty: "DNF",
            scramble: generatedRef.current.text,
            scrambleType: activeScrambleTypeRef.current,
            timestamp: Date.now(),
            splits: nextSplits,
          });
          relayStageSplitsRef.current = [];
          setRelayStageSplits([]);
          setDisplayMs(created.timeMs);
          setLastSolveId(created.id);
          pushNextScramble(activeScrambleTypeRef.current);
          return;
        }

        if (nextSplits.length < items.length) {
          relayStageSplitsRef.current = nextSplits;
          setRelayStageSplits(nextSplits);
          setRelayPreviewIdx(nextSplits.length);
          setDisplayMs(effectiveStageMs);
          return;
        }

        // Final stage completed -> sum all stages as the final solve time
        const totalMs = nextSplits.reduce((acc, s) => acc + s.timeMs, 0);
        const created = onAddSolve(activeSessionIdRef.current, {
          timeMs: totalMs,
          penalty: "OK",
          scramble: generatedRef.current.text,
          scrambleType: activeScrambleTypeRef.current,
          timestamp: Date.now(),
          splits: nextSplits,
        });
        relayStageSplitsRef.current = [];
        setRelayStageSplits([]);
        setDisplayMs(totalMs);
        setLastSolveId(created.id);
        pushNextScramble(activeScrambleTypeRef.current);
        return;
      }

      const created = onAddSolve(activeSessionIdRef.current, {
        timeMs,
        penalty,
        scramble: generatedRef.current.text,
        scrambleType: activeScrambleTypeRef.current,
        timestamp: Date.now(),
        inspectionMs: inspMs,
      });
      setDisplayMs(timeMs);
      setLastSolveId(created.id);
      pushNextScramble(activeScrambleTypeRef.current);
    },
    [onAddSolve, pushNextScramble]
  );

  const stopInspectionLoop = useCallback(() => {
    if (inspRafRef.current !== null) {
      cancelAnimationFrame(inspRafRef.current);
      inspRafRef.current = null;
    }
  }, []);

  const startInspection = useCallback(() => {
    stopInspectionLoop();
    inspPerfRef.current = performance.now();
    setInspectionElapsedMs(0);
    setPhaseSync("inspecting");

    const tick = () => {
      if (
        phaseRef.current !== "inspecting" &&
        phaseRef.current !== "holding" &&
        phaseRef.current !== "ready"
      ) {
        return;
      }
      setInspectionElapsedMs(performance.now() - inspPerfRef.current);
      inspRafRef.current = requestAnimationFrame(tick);
    };
    inspRafRef.current = requestAnimationFrame(tick);
  }, [setPhaseSync, stopInspectionLoop]);

  // QiYi / Stackmat P2 Audio Hook
  const handleQiyiSolveFinished = useCallback(
    (timeMs: number) => {
      stopInspectionLoop();
      let penalty: TimerPenalty = "OK";
      let inspMs: number | undefined = undefined;
      if (wcaInspectionRef.current && inspPerfRef.current > 0) {
        inspMs = Math.round(performance.now() - inspPerfRef.current);
        if (inspMs > 17000) penalty = "DNF";
        else if (inspMs > 15000) penalty = "+2";
      }
      inspPerfRef.current = 0;
      setInspectionElapsedMs(0);
      setPhaseSync("idle");
      recordCompletedTime(timeMs, penalty, inspMs);
    },
    [recordCompletedTime, setPhaseSync, stopInspectionLoop]
  );

  const handleQiyiSolveStarted = useCallback(() => {
    stopInspectionLoop();
    if (phaseRef.current === "inspecting") {
      setPhaseSync("idle");
    }
  }, [setPhaseSync, stopInspectionLoop]);

  const qiyi = useQiyiTimer({
    onSolveFinished: handleQiyiSolveFinished,
    onSolveStarted: handleQiyiSolveStarted,
  });
  const { status: qiyiStatus, disconnect: disconnectQiyi } = qiyi;

  // Disconnect P2 stream automatically if switching away from QiYi mode
  useEffect(() => {
    if (inputMode !== "qiyi" && qiyiStatus !== "disconnected") {
      disconnectQiyi();
    }
  }, [inputMode, qiyiStatus, disconnectQiyi]);

  const stats = useMemo(
    () => computeSessionStats(activeSession.solves, avg1N, avg2N),
    [activeSession.solves, avg1N, avg2N]
  );

  const avg1Label = getAvgLabel(stats.avg1N);
  const avg2Label = getAvgLabel(stats.avg2N);
  const perSolveAvg1 = stats.perSolveAvg1;
  const perSolveAvg2 = stats.perSolveAvg2;

  const toggleSort = useCallback((key: SolveSortKey) => {
    setSortKey((prevKey) => {
      if (prevKey === key) {
        setSortDir((d) => (d === "asc" ? "desc" : "asc"));
        return prevKey;
      }
      setSortDir(key === "index" ? "desc" : "asc");
      return key;
    });
  }, []);

  const sortedSolves = useMemo(() => {
    const len = activeSession.solves.length;
    const rows: ReversedSolveRow[] = new Array(len);
    for (let i = 0; i < len; i++) {
      rows[i] = {
        solve: activeSession.solves[i],
        number: i + 1,
        avg1: perSolveAvg1[i],
        avg2: perSolveAvg2[i],
      };
    }

    if (sortKey === "index") {
      return sortDir === "desc" ? rows.reverse() : rows;
    }

    const dirMul = sortDir === "asc" ? 1 : -1;
    rows.sort((a, b) => {
      if (sortKey === "time") {
        const ea = getEffectiveTimeMs(a.solve);
        const eb = getEffectiveTimeMs(b.solve);
        const va = ea === null ? Number.POSITIVE_INFINITY : ea;
        const vb = eb === null ? Number.POSITIVE_INFINITY : eb;
        if (va !== vb) return (va - vb) * dirMul;
        return b.number - a.number;
      }

      const ma = sortKey === "avg1" ? a.avg1 : a.avg2;
      const mb = sortKey === "avg1" ? b.avg1 : b.avg2;
      // Undefined averages ('—') always stay at the bottom regardless of asc/desc
      if (ma === null && mb === null) return b.number - a.number;
      if (ma === null) return 1;
      if (mb === null) return -1;

      const va = ma === "DNF" ? Number.POSITIVE_INFINITY : ma;
      const vb = mb === "DNF" ? Number.POSITIVE_INFINITY : mb;
      if (va !== vb) return (va - vb) * dirMul;
      return b.number - a.number;
    });

    return rows;
  }, [activeSession.solves, perSolveAvg1, perSolveAvg2, sortDir, sortKey]);

  const latestSolve = useMemo(() => {
    if (lastSolveId) {
      const found = activeSession.solves.find((s) => s.id === lastSolveId);
      if (found) return found;
    }
    if (activeSession.solves.length === 0) return null;
    return activeSession.solves[activeSession.solves.length - 1];
  }, [activeSession.solves, lastSolveId]);

  const latestDeltaMs = useMemo(() => {
    const len = activeSession.solves.length;
    if (len < 2) return null;
    const curr = getEffectiveTimeMs(activeSession.solves[len - 1]);
    const prev = getEffectiveTimeMs(activeSession.solves[len - 2]);
    if (curr === null || prev === null) return null;
    return curr - prev;
  }, [activeSession.solves]);

  const selectedSolveObj = useMemo(() => {
    if (!selectedSolveId) return null;
    const idx = activeSession.solves.findIndex((s) => s.id === selectedSolveId);
    if (idx === -1) return null;
    return {
      solve: activeSession.solves[idx],
      number: idx + 1,
      avg1: perSolveAvg1[idx],
      avg2: perSolveAvg2[idx],
    };
  }, [activeSession.solves, selectedSolveId, perSolveAvg1, perSolveAvg2]);

  useEffect(() => {
    setModalSplitIdx(0);
  }, [selectedSolveId]);

  useEffect(() => {
    if (!selectedSolveId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedSolveId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedSolveId]);

  const startRunTimer = useCallback(() => {
    stopInspectionLoop();
    const now = performance.now();
    startPerfRef.current = now;
    if (isRelayEventRef.current && relayTimingModeRef.current === "continuous") {
      relayStageSplitsRef.current = [];
      setRelayStageSplits([]);
      relaySplitStartPerfRef.current = now;
      setRelayPreviewIdx(0);
    }
    setDisplayMs(0);
    setPhaseSync("running");
    metronome.onTimerStart();

    const tick = () => {
      if (phaseRef.current !== "running") return;
      setDisplayMs(performance.now() - startPerfRef.current);
      runRafRef.current = requestAnimationFrame(tick);
    };
    runRafRef.current = requestAnimationFrame(tick);
  }, [metronome, setPhaseSync, stopInspectionLoop]);

  const recordContinuousSplit = useCallback(() => {
    const now = performance.now();
    const items = generatedRef.current.items;
    const current = relayStageSplitsRef.current;
    const stageIdx = current.length;
    const item = items[stageIdx];
    if (!item) return;

    const stageMs = Math.max(1, Math.round(now - relaySplitStartPerfRef.current));
    relaySplitStartPerfRef.current = now;
    const nextSplits: TimerSolveSplit[] = [
      ...current,
      {
        label: item.label,
        timeMs: stageMs,
        scramble: item.scramble,
        puzzle: item.puzzle,
      },
    ];
    relayStageSplitsRef.current = nextSplits;
    setRelayStageSplits(nextSplits);
    setRelayPreviewIdx(Math.min(nextSplits.length, items.length - 1));
  }, []);

  const stopRunTimer = useCallback(() => {
    if (runRafRef.current !== null) {
      cancelAnimationFrame(runRafRef.current);
      runRafRef.current = null;
    }
    const stopNow = performance.now();
    const finalMs = Math.max(1, Math.round(stopNow - startPerfRef.current));
    setDisplayMs(finalMs);
    setPhaseSync("idle");
    metronome.onTimerStop();

    let penalty: TimerPenalty = "OK";
    let inspMs: number | undefined = undefined;
    if (wcaInspectionRef.current && inspPerfRef.current > 0) {
      inspMs = Math.round(startPerfRef.current - inspPerfRef.current);
      if (inspMs > 17000) penalty = "DNF";
      else if (inspMs > 15000) penalty = "+2";
    }
    inspPerfRef.current = 0;

    if (isRelayEventRef.current && relayTimingModeRef.current === "continuous") {
      const items = generatedRef.current.items;
      const current = relayStageSplitsRef.current;
      const lastItem = items[current.length] ?? items[items.length - 1];
      const lastStageMs = Math.max(
        1,
        Math.round(stopNow - relaySplitStartPerfRef.current)
      );
      const finalSplits: TimerSolveSplit[] = lastItem
        ? [
            ...current,
            {
              label: lastItem.label,
              timeMs: lastStageMs,
              scramble: lastItem.scramble,
              puzzle: lastItem.puzzle,
            },
          ]
        : current;
      const created = onAddSolve(activeSessionIdRef.current, {
        timeMs: finalMs,
        penalty,
        scramble: generatedRef.current.text,
        scrambleType: activeScrambleTypeRef.current,
        timestamp: Date.now(),
        inspectionMs: inspMs,
        splits: finalSplits,
      });
      relayStageSplitsRef.current = [];
      setRelayStageSplits([]);
      setLastSolveId(created.id);
      pushNextScramble(activeScrambleTypeRef.current);
      return;
    }

    recordCompletedTime(finalMs, penalty, inspMs);
  }, [metronome, onAddSolve, pushNextScramble, recordCompletedTime, setPhaseSync]);

  useEffect(() => {
    return () => {
      if (runRafRef.current !== null) cancelAnimationFrame(runRafRef.current);
      if (inspRafRef.current !== null) cancelAnimationFrame(inspRafRef.current);
      if (holdTimeoutRef.current !== null) clearTimeout(holdTimeoutRef.current);
    };
  }, []);

  // Keyboard handling (Timer mode + Spacebar inspection in QiYi P2 mode)
  useEffect(() => {
    if (
      (inputMode !== "timer" && inputMode !== "qiyi") ||
      selectedSolveId !== null ||
      csImportOpen ||
      sessionPickerOpen ||
      scrambleColorsOpen
    ) {
      return;
    }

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

      if (inputMode === "qiyi") {
        if (e.code === "Space" && !e.repeat && wcaInspectionRef.current) {
          e.preventDefault();
          if (phaseRef.current === "idle") {
            startInspection();
          } else if (phaseRef.current === "inspecting") {
            stopInspectionLoop();
            inspPerfRef.current = 0;
            setInspectionElapsedMs(0);
            setPhaseSync("idle");
          }
        }
        return;
      }

      if (phaseRef.current === "running") {
        e.preventDefault();
        ignoreNextKeyUpRef.current = true;
        if (
          isRelayEventRef.current &&
          relayTimingModeRef.current === "continuous" &&
          relayStageSplitsRef.current.length <
            generatedRef.current.items.length - 1
        ) {
          recordContinuousSplit();
        } else {
          stopRunTimer();
        }
        return;
      }

      if (
        e.code === "Escape" &&
        (phaseRef.current === "inspecting" ||
          phaseRef.current === "holding" ||
          phaseRef.current === "ready")
      ) {
        e.preventDefault();
        stopInspectionLoop();
        inspPerfRef.current = 0;
        setInspectionElapsedMs(0);
        setPhaseSync("idle");
        return;
      }

      if (e.code === "Space") {
        e.preventDefault();
        if (e.repeat) return;

        if (phaseRef.current === "idle") {
          if (wcaInspectionRef.current) {
            setPhaseSync("holding_inspection");
          } else {
            setDisplayMs(0);
            setPhaseSync("holding");
            if (holdTimeoutRef.current) clearTimeout(holdTimeoutRef.current);
            holdTimeoutRef.current = setTimeout(() => {
              if (phaseRef.current === "holding") {
                setPhaseSync("ready");
              }
            }, HOLD_DELAY_MS);
          }
        } else if (phaseRef.current === "inspecting") {
          setPhaseSync("holding");
          if (holdTimeoutRef.current) clearTimeout(holdTimeoutRef.current);
          holdTimeoutRef.current = setTimeout(() => {
            if (phaseRef.current === "holding") {
              setPhaseSync("ready");
            }
          }, HOLD_DELAY_MS);
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (inputMode !== "timer") return;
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
        if (phaseRef.current === "holding_inspection") {
          startInspection();
        } else if (phaseRef.current === "ready") {
          startRunTimer();
        } else if (phaseRef.current === "holding") {
          if (wcaInspectionRef.current && inspPerfRef.current > 0) {
            setPhaseSync("inspecting");
          } else {
            setPhaseSync("idle");
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [
    inputMode,
    selectedSolveId,
    csImportOpen,
    sessionPickerOpen,
    scrambleColorsOpen,
    startInspection,
    startRunTimer,
    stopInspectionLoop,
    stopRunTimer,
    recordContinuousSplit,
    setPhaseSync,
  ]);

  const handlePadPointerDown = () => {
    if (phaseRef.current === "running") {
      if (
        isRelayEventRef.current &&
        relayTimingModeRef.current === "continuous" &&
        relayStageSplitsRef.current.length <
          generatedRef.current.items.length - 1
      ) {
        recordContinuousSplit();
      } else {
        stopRunTimer();
      }
      return;
    }
    if (phaseRef.current === "idle") {
      if (wcaInspectionRef.current) {
        setPhaseSync("holding_inspection");
      } else {
        setDisplayMs(0);
        setPhaseSync("holding");
        if (holdTimeoutRef.current) clearTimeout(holdTimeoutRef.current);
        holdTimeoutRef.current = setTimeout(() => {
          if (phaseRef.current === "holding") setPhaseSync("ready");
        }, HOLD_DELAY_MS);
      }
    } else if (phaseRef.current === "inspecting") {
      setPhaseSync("holding");
      if (holdTimeoutRef.current) clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = setTimeout(() => {
        if (phaseRef.current === "holding") setPhaseSync("ready");
      }, HOLD_DELAY_MS);
    }
  };

  const handlePadPointerUp = () => {
    if (holdTimeoutRef.current) {
      clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = null;
    }
    if (phaseRef.current === "holding_inspection") {
      startInspection();
    } else if (phaseRef.current === "ready") {
      startRunTimer();
    } else if (phaseRef.current === "holding") {
      if (wcaInspectionRef.current && inspPerfRef.current > 0) {
        setPhaseSync("inspecting");
      } else {
        setPhaseSync("idle");
      }
    }
  };

  // Manual submission callback (isolated inside Memoized ManualEntryCard)
  const handleManualRecord = useCallback(
    (timeMs: number, penalty: TimerPenalty) => {
      recordCompletedTime(timeMs, penalty);
    },
    [recordCompletedTime]
  );

  const handleCopy = async (text: string, target: "main" | "detail") => {
    try {
      await navigator.clipboard.writeText(text);
      if (target === "main") {
        setCopiedScramble(true);
        setTimeout(() => setCopiedScramble(false), 1400);
      } else {
        setCopiedDetailScramble(true);
        setTimeout(() => setCopiedDetailScramble(false), 1400);
      }
    } catch {
      // ignore
    }
  };

  // Inspection display helpers
  const inspSec = inspectionElapsedMs / 1000;
  const inspRemaining = Math.ceil(15 - inspSec);
  const inspStateLabel =
    inspSec > 17
      ? "DNF"
      : inspSec > 15
        ? "+2"
        : String(Math.max(1, inspRemaining));
  const inspAlertBadge =
    inspSec >= 12 && inspSec <= 15
      ? "12 segundos!"
      : inspSec >= 8 && inspSec < 12
        ? "8 segundos!"
        : null;

  const isInspectingGroup =
    phase === "inspecting" ||
    ((phase === "holding" || phase === "ready") &&
      wcaInspection &&
      inspPerfRef.current > 0);

  const visibleWcaRows = useMemo(() => {
    const rows: {
      label: string;
      current: MetricValue;
      best: MetricValue;
      bpa?: MetricValue;
      wpa?: MetricValue;
    }[] = [
      {
        label: "tempo",
        current: stats.single.current,
        best: stats.single.best,
      },
    ];

    const shownSizes = new Set<number>();
    if (stats.avg1N !== 3 && stats.avg2N !== 3) {
      rows.push({
        label: "mo3",
        current: stats.mo3.current,
        best: stats.mo3.best,
        bpa: stats.mo3.bpa,
        wpa: stats.mo3.wpa,
      });
      shownSizes.add(3);
    }

    rows.push({
      label: avg1Label,
      current: stats.avg1.current,
      best: stats.avg1.best,
      bpa: stats.avg1.bpa,
      wpa: stats.avg1.wpa,
    });
    shownSizes.add(stats.avg1N);

    if (!shownSizes.has(stats.avg2N)) {
      rows.push({
        label: avg2Label,
        current: stats.avg2.current,
        best: stats.avg2.best,
        bpa: stats.avg2.bpa,
        wpa: stats.avg2.wpa,
      });
      shownSizes.add(stats.avg2N);
    }

    if (showAllAverages) {
      for (const [n, pair] of [
        [50, stats.ao50],
        [100, stats.ao100],
        [1000, stats.ao1000],
      ] as const) {
        if (!shownSizes.has(n)) {
          rows.push({
            label: `ao${n}`,
            current: pair.current,
            best: pair.best,
            bpa: pair.bpa,
            wpa: pair.wpa,
          });
        }
      }
    }
    return rows;
  }, [avg1Label, avg2Label, showAllAverages, stats]);

  const isFocusOverlayActive =
    focusMode &&
    ((inputMode === "timer" && phase === "running") ||
      (inputMode === "qiyi" && qiyi.status === "running"));

  const currentFocusDisplayMs =
    inputMode === "qiyi" ? qiyi.liveTimeMs : displayMs;

  const activeDiagramItem =
    generated.items[relayPreviewIdx] ?? generated.items[0];
  const typesInCurrentGroup = useMemo(
    () => SCRAMBLE_TYPES.filter((t) => t.group === activeMeta.group),
    [activeMeta.group]
  );

  // Solve detail diagram puzzle resolution
  const detailMeta = selectedSolveObj
    ? getScrambleTypeMeta(
        selectedSolveObj.solve.scrambleType ?? activeScrambleType
      )
    : activeMeta;
  const detailPuzzle: PuzzleKind =
    detailMeta.puzzle === "relay" ? "333" : detailMeta.puzzle;
  const detailFirstLineScramble = selectedSolveObj
    ? selectedSolveObj.solve.scramble.split("\n")[0].replace(/^[^:]+:\s*/, "")
    : "";

  // Dynamic centering offset so the giant timer sits cleanly in the free central canvas
  const centerOffsets = useMemo(() => {
    if (!isDesktop) return { paddingLeft: 0, paddingTop: 0, paddingBottom: 0 };
    const tRect = layout.modules.times;
    const sRect = layout.modules.scramble;
    const dRect = layout.modules.diagram;
    const paddingLeft =
      tRect.visible && tRect.x < arenaSize.width * 0.3
        ? Math.min(tRect.x + tRect.w + 16, Math.round(arenaSize.width * 0.36))
        : 0;
    const paddingTop =
      sRect.visible && sRect.y < 140
        ? Math.min(sRect.y + sRect.h + 8, 150)
        : 0;
    const paddingBottom =
      dRect.visible && dRect.y > arenaSize.height * 0.45
        ? Math.min(110, Math.round(dRect.h * 0.42))
        : 0;
    return { paddingLeft, paddingTop, paddingBottom };
  }, [
    arenaSize.height,
    arenaSize.width,
    isDesktop,
    layout.modules.diagram,
    layout.modules.scramble,
    layout.modules.times,
  ]);

  // Adaptive diagram zoom inside floating card
  const diagramEffectiveZoom = isDesktop
    ? Math.max(
        70,
        Math.min(
          220,
          Math.round(((layout.modules.diagram.w - 32) / 260) * diagramZoom)
        )
      )
    : diagramZoom;

  // Render module bodies cleanly so desktop floating and mobile stacked reuse the exact same UI
  const renderModuleBody = (id: TimerModuleId) => {
    if (id === "times") {
      return (
        <div className="space-y-3">
          {/* Compact Session Controls */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setSessionPickerOpen(true);
                setSessionAction("none");
              }}
              aria-label="Selecionar sessão do timer"
              title="Abrir seletor para filtrar e reordenar sessões"
              className="flex min-h-11 lg:min-h-0 min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-left text-xs font-semibold text-zinc-100 transition hover:border-amber-400/60 focus:border-amber-400 focus:outline-none"
            >
              <span className="truncate">
                {activeSession.name} ({activeSession.solves.length}) ·{" "}
                {activeMeta.shortLabel}
              </span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
            </button>

            <button
              type="button"
              onClick={() => {
                setSessionNameDraft(`Sessão ${timerSessions.length + 1}`);
                setSessionDraftType(activeScrambleType);
                setSessionAction(sessionAction === "new" ? "none" : "new");
              }}
              title="Nova sessão"
              className="inline-flex min-h-11 lg:min-h-0 cursor-pointer items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-3 lg:px-2 py-1.5 text-xs lg:text-[11px] font-semibold text-zinc-300 hover:border-zinc-700 hover:text-white"
            >
              <Plus className="h-3 w-3 text-amber-400" />
              Nova
            </button>

            <button
              type="button"
              onClick={() => {
                setSessionNameDraft(activeSession.name);
                setSessionDraftType(activeScrambleType);
                setSessionAction(sessionAction === "edit" ? "none" : "edit");
              }}
              title="Editar sessão"
              aria-label="Editar sessão"
              className="inline-flex min-h-11 min-w-11 lg:min-h-0 lg:min-w-0 cursor-pointer items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-300 hover:border-zinc-700 hover:text-white"
            >
              <Edit3 className="h-3.5 w-3.5 lg:h-3 lg:w-3" />
            </button>

            {activeSession.solves.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  setSessionAction(
                    sessionAction === "confirm_clear" ? "none" : "confirm_clear"
                  )
                }
                title="Limpar tempos da sessão"
                className="inline-flex min-h-11 lg:min-h-0 cursor-pointer items-center rounded-lg border border-zinc-800 bg-zinc-900 px-3 lg:px-2 py-1.5 text-xs lg:text-[11px] font-medium text-zinc-400 hover:border-amber-400/50 hover:text-amber-300"
              >
                Limpar
              </button>
            )}

            {timerSessions.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setSessionAction(
                    sessionAction === "confirm_delete"
                      ? "none"
                      : "confirm_delete"
                  )
                }
                title="Excluir sessão"
                aria-label="Excluir sessão"
                className="inline-flex min-h-11 min-w-11 lg:min-h-0 lg:min-w-0 cursor-pointer items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 hover:border-rose-500/40 hover:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5 lg:h-3 lg:w-3" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setCsImportOpen(true)}
            className="flex min-h-11 lg:min-h-0 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-sky-400/35 bg-sky-500/10 px-2.5 py-1.5 text-xs lg:text-[11px] font-semibold text-sky-200 transition hover:bg-sky-500/20"
          >
            <FileUp className="h-3.5 w-3.5" />
            Importar csTimer (.txt)
          </button>

          {/* Inline Session Action Strip */}
          {sessionAction !== "none" && (
            <div className="rounded-xl border border-amber-400/40 bg-amber-400/5 p-2.5 text-xs">
              {(sessionAction === "new" || sessionAction === "edit") && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!sessionNameDraft.trim()) return;
                    if (sessionAction === "new") {
                      onCreateSession(sessionNameDraft, sessionDraftType);
                    } else {
                      onUpdateSession(activeSession.id, {
                        name: sessionNameDraft,
                        scrambleType: sessionDraftType,
                      });
                    }
                    setSessionAction("none");
                  }}
                  className="space-y-2"
                >
                  <input
                    type="text"
                    autoFocus
                    value={sessionNameDraft}
                    onChange={(e) => setSessionNameDraft(e.target.value)}
                    placeholder="Nome da sessão"
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-xs text-zinc-100 focus:border-amber-400 focus:outline-none"
                  />
                  <select
                    value={sessionDraftType}
                    onChange={(e) =>
                      setSessionDraftType(e.target.value as ScrambleTypeId)
                    }
                    aria-label="Evento da sessão"
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-xs text-zinc-100 focus:border-amber-400 focus:outline-none"
                  >
                    {SCRAMBLE_GROUPS.map((g) => (
                      <optgroup key={g.id} label={g.label}>
                        {SCRAMBLE_TYPES.filter((t) => t.group === g.id).map(
                          (t) => (
                            <option key={t.id} value={t.id}>
                              {t.label}
                            </option>
                          )
                        )}
                      </optgroup>
                    ))}
                  </select>
                  <div className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSessionAction("none")}
                      className="cursor-pointer rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[11px] text-zinc-300"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="cursor-pointer rounded-lg bg-amber-400 px-2.5 py-1 text-[11px] font-bold text-zinc-950"
                    >
                      Salvar
                    </button>
                  </div>
                </form>
              )}

              {sessionAction === "confirm_clear" && (
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold text-amber-200">
                    Limpar {activeSession.solves.length} solve(s) de &ldquo;
                    {activeSession.name}&rdquo;?
                  </p>
                  <div className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSessionAction("none")}
                      className="cursor-pointer rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1 text-[11px] text-zinc-300"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClearSession(activeSession.id);
                        setLastSolveId(null);
                        setSessionAction("none");
                      }}
                      className="cursor-pointer rounded-lg bg-rose-500 px-2 py-1 text-[11px] font-bold text-white"
                    >
                      Confirmar
                    </button>
                  </div>
                </div>
              )}

              {sessionAction === "confirm_delete" && (
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold text-rose-200">
                    Excluir sessão &ldquo;{activeSession.name}&rdquo;?
                  </p>
                  <div className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSessionAction("none")}
                      className="cursor-pointer rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1 text-[11px] text-zinc-300"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteSession(activeSession.id);
                        setLastSolveId(null);
                        setSessionAction("none");
                      }}
                      className="cursor-pointer rounded-lg bg-rose-500 px-2 py-1 text-[11px] font-bold text-white"
                    >
                      Excluir
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Compact 5-column Summary Averages (atual | melhor | BPA | WPA) without widening panel */}
          <div className="overflow-hidden rounded-xl border border-zinc-800/80 bg-zinc-950/60">
            <div className="flex items-center justify-between border-b border-zinc-800/80 bg-zinc-950 px-2 py-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                Resumo WCA
              </span>
              <button
                type="button"
                onClick={() => setShowAvgConfig((v) => !v)}
                className={`inline-flex min-h-11 lg:min-h-0 cursor-pointer items-center gap-1 rounded px-2 lg:px-1.5 py-1 lg:py-0.5 text-xs lg:text-[10px] font-semibold transition ${
                  showAvgConfig
                    ? "bg-amber-400/20 text-amber-200"
                    : "text-zinc-400 hover:text-amber-300"
                }`}
              >
                <Sliders className="h-2.5 w-2.5" />
                Médias ({avg1Label}/{avg2Label})
              </button>
            </div>

            {showAvgConfig && (
              <div className="space-y-2 border-b border-zinc-800/80 bg-zinc-900/50 p-2 text-[10px]">
                {[
                  {
                    title: "Média 1",
                    val: avg1N,
                    setVal: setAvg1N,
                  },
                  {
                    title: "Média 2",
                    val: avg2N,
                    setVal: setAvg2N,
                  },
                ].map((cfg) => (
                  <div key={cfg.title} className="space-y-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-semibold text-zinc-300">
                        {cfg.title} ({getAvgLabel(cfg.val)})
                      </span>
                      <input
                        type="number"
                        min={3}
                        max={1000}
                        value={cfg.val}
                        onChange={(e) => {
                          const num = Number(e.target.value);
                          if (Number.isFinite(num) && num >= 3) {
                            cfg.setVal(Math.min(1000, Math.round(num)));
                          }
                        }}
                        aria-label={`Tamanho da ${cfg.title}`}
                        className="w-14 rounded border border-zinc-700 bg-zinc-950 px-1.5 py-0.5 text-right font-mono text-[10px] text-amber-200 focus:border-amber-400 focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {AVG_PRESETS.map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => cfg.setVal(p)}
                          className={`cursor-pointer rounded border px-1.5 py-0.5 font-mono text-[10px] transition ${
                            cfg.val === p
                              ? "border-amber-400 bg-amber-400/20 font-bold text-amber-200"
                              : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200"
                          }`}
                        >
                          {getAvgLabel(p)}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <table className="w-full table-fixed text-[10px]">
              <thead>
                <tr className="border-b border-zinc-800 bg-zinc-950/90 uppercase tracking-tight text-zinc-500">
                  <th className="w-[48px] px-1 py-1 text-left font-semibold" />
                  <th className="px-1 py-1 text-right font-semibold">atual</th>
                  <th className="px-1 py-1 text-right font-semibold">melhor</th>
                  <th
                    title="Melhor Média Possível (Best Possible Average)"
                    className="px-1 py-1 text-right font-semibold text-emerald-400/80"
                  >
                    BPA
                  </th>
                  <th
                    title="Pior Média Possível (Worst Possible Average)"
                    className="px-1 py-1 text-right font-semibold text-amber-400/80"
                  >
                    WPA
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60 font-mono tabular-nums">
                {visibleWcaRows.map((row) => (
                  <tr key={row.label} className="hover:bg-zinc-900/50">
                    <td className="whitespace-nowrap px-1 py-1 font-sans font-semibold text-zinc-400">
                      {row.label}
                    </td>
                    <td
                      className={`px-1 py-1 text-right font-semibold ${
                        row.current === "DNF"
                          ? "text-rose-400"
                          : row.current !== null
                            ? "text-sky-300"
                            : "text-zinc-600"
                      }`}
                    >
                      {formatMetricMs(row.current)}
                    </td>
                    <td
                      className={`px-1 py-1 text-right font-bold ${
                        row.best === "DNF"
                          ? "text-rose-400"
                          : row.best !== null
                            ? "text-emerald-400"
                            : "text-zinc-600"
                      }`}
                    >
                      {formatMetricMs(row.best)}
                    </td>
                    <td
                      className={`px-1 py-1 text-right ${
                        row.bpa === "DNF"
                          ? "text-rose-400"
                          : row.bpa !== null && row.bpa !== undefined
                            ? "text-emerald-300"
                            : "text-zinc-600"
                      }`}
                    >
                      {row.bpa === undefined ? "—" : formatMetricMs(row.bpa)}
                    </td>
                    <td
                      className={`px-1 py-1 text-right ${
                        row.wpa === "DNF"
                          ? "text-rose-400"
                          : row.wpa !== null && row.wpa !== undefined
                            ? "text-amber-300"
                            : "text-zinc-600"
                      }`}
                    >
                      {row.wpa === undefined ? "—" : formatMetricMs(row.wpa)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex items-center justify-between border-t border-zinc-800/80 bg-zinc-950 px-2 py-1.5 text-[10.5px]">
              <button
                type="button"
                onClick={() => setShowAllAverages((v) => !v)}
                className="inline-flex min-h-11 lg:min-h-0 cursor-pointer items-center font-medium text-zinc-400 hover:text-amber-300"
              >
                {showAllAverages ? "Menos" : "+ Ao50/100/1000"}
              </button>
              <span className="font-mono tabular-nums text-zinc-300">
                {stats.validCount}/{stats.totalCount} ·{" "}
                <strong className="text-amber-300">
                  {stats.globalMean !== null
                    ? formatClockMs(stats.globalMean)
                    : "—"}
                </strong>
              </span>
            </div>
          </div>

          {/* Sort Quick Selector */}
          <div className="flex items-center justify-between gap-2 text-[10.5px]">
            <span className="font-semibold uppercase tracking-wider text-zinc-500">
              Ordenar:
            </span>
            <select
              value={`${sortKey}-${sortDir}`}
              onChange={(e) => {
                const [k, d] = e.target.value.split("-") as [
                  SolveSortKey,
                  SortDir,
                ];
                setSortKey(k);
                setSortDir(d);
              }}
              aria-label="Ordenação da lista de tempos"
              className="min-h-11 lg:min-h-0 min-w-0 flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 lg:px-2 py-1.5 lg:py-1 text-base lg:text-[10.5px] font-medium text-zinc-200 focus:border-amber-400 focus:outline-none"
            >
              <option value="index-desc">Mais recentes (↓)</option>
              <option value="index-asc">Mais antigos (↑)</option>
              <option value="time-asc">Melhor tempo (↑)</option>
              <option value="time-desc">Pior tempo (↓)</option>
              <option value="avg1-asc">Melhor {avg1Label} (↑)</option>
              <option value="avg1-desc">Pior {avg1Label} (↓)</option>
              <option value="avg2-asc">Melhor {avg2Label} (↑)</option>
              <option value="avg2-desc">Pior {avg2Label} (↓)</option>
            </select>
          </div>

          {/* Virtualized 4-column Sortable Solve Table (# | tempo | avg1 | avg2) */}
          <VirtualizedSolveList
            rows={sortedSolves}
            latestSolveId={latestSolve?.id ?? null}
            bestSingle={stats.single.best}
            bestAvg1={stats.avg1.best}
            bestAvg2={stats.avg2.best}
            avg1Label={avg1Label}
            avg2Label={avg2Label}
            sortKey={sortKey}
            sortDir={sortDir}
            onToggleSort={toggleSort}
            onSelectSolve={setSelectedSolveId}
          />
        </div>
      );
    }

    if (id === "scramble") {
      if (isGeneratingScramble && !generated.text) {
        return (
          <div className="flex h-full items-center justify-center">
            <p className="animate-pulse text-center font-mono text-sm font-medium text-zinc-400">
              Gerando scramble oficial WCA...
            </p>
          </div>
        );
      }
      const fallbackBadge =
        generated.source === "fallback" ? (
          <span
            title={generated.fallbackReason ?? "Motor oficial indisponível no momento"}
            className="mt-1 inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-300"
          >
            Reserva local · motor oficial indisponível
          </span>
        ) : null;
      if (generated.items.length === 1) {
        const len = generated.text.length;
        const sizeCls =
          len > 220
            ? "text-xs sm:text-sm xl:text-base"
            : len > 125
              ? "text-sm sm:text-base xl:text-lg"
              : "text-base sm:text-lg xl:text-xl";
        return (
          <div className="flex min-h-full flex-col items-center">
            <div className="my-auto flex flex-col items-center gap-1 py-0.5">
              <p
                className={`select-all text-center font-mono font-semibold leading-snug tracking-wide text-amber-200 ${sizeCls}`}
              >
                {generated.text}
              </p>
              {fallbackBadge}
            </div>
          </div>
        );
      }
      return (
        <div className="space-y-1.5">
          {generated.items.map((it, idx) => (
            <button
              key={`${it.label}-${idx}`}
              type="button"
              onClick={() => setRelayPreviewIdx(idx)}
              className={`flex w-full cursor-pointer items-start gap-2 rounded-lg border px-2.5 py-1 text-left font-mono text-xs transition ${
                relayPreviewIdx === idx
                  ? "border-amber-400/60 bg-amber-400/10 text-amber-100"
                  : "border-zinc-800/80 bg-zinc-950/60 text-zinc-300 hover:border-zinc-700"
              }`}
            >
              <span className="shrink-0 font-bold text-amber-400">
                {it.label}:
              </span>
              <span className="break-words">{it.scramble}</span>
            </button>
          ))}
          {fallbackBadge && (
            <div className="flex justify-center">{fallbackBadge}</div>
          )}
        </div>
      );
    }

    if (id === "diagram") {
      return (
        <div className="flex h-full flex-col items-center justify-between gap-2">
          <div className="flex w-full flex-1 items-center justify-center overflow-auto">
            {activeDiagramItem && (
              <ScrambleNetDiagram
                puzzle={activeDiagramItem.puzzle}
                scramble={activeDiagramItem.scramble}
                orientation={orientation}
                zoomPercent={diagramEffectiveZoom}
              />
            )}
          </div>
          <div className="flex w-full flex-wrap items-center justify-between gap-2 border-t border-zinc-800/70 pt-2 text-[11px] text-zinc-400">
            <label className="flex items-center gap-1.5">
              <Sliders className="h-3 w-3 text-amber-400" />
              <input
                type="range"
                min={75}
                max={175}
                step={5}
                value={diagramZoom}
                onChange={(e) => setDiagramZoom(Number(e.target.value))}
                aria-label="Zoom do diagrama 2D"
                className="h-11 lg:h-1 w-24 lg:w-20 cursor-pointer accent-amber-400"
              />
              <span className="font-mono tabular-nums text-zinc-200">
                {diagramZoom}%
              </span>
            </label>

            <button
              type="button"
              onClick={() =>
                setOrientation((o) =>
                  o === "wca_white_top" ? "cfop_yellow_top" : "wca_white_top"
                )
              }
              className="min-h-11 cursor-pointer whitespace-nowrap rounded border border-zinc-800 bg-zinc-900 px-3 text-[11px] font-semibold text-zinc-300 hover:border-zinc-700 hover:text-white lg:min-h-7 lg:px-2 lg:text-[10px]"
            >
              {orientation === "wca_white_top"
                ? "WCA (Branco ↑)"
                : "CFOP (Amarelo ↑)"}
            </button>

            <button
              type="button"
              onClick={() => setScrambleColorsOpen(true)}
              aria-label="Personalizar cores do embaralhamento"
              title="Cores do embaralhamento"
              className="flex min-h-11 cursor-pointer items-center gap-1 whitespace-nowrap rounded border border-zinc-800 bg-zinc-900 px-3 text-[11px] font-semibold text-zinc-300 hover:border-zinc-700 hover:text-white lg:min-h-7 lg:px-2 lg:text-[10px]"
            >
              <Palette className="h-3 w-3 text-amber-400" />
              Cores
            </button>
          </div>
        </div>
      );
    }

    return (
      <TimerTrendChart
        series={stats.series}
        title={`Evolução · ${activeSession.name}`}
      />
    );
  };

  const getModuleHeaderRight = (id: TimerModuleId) => {
    if (id === "scramble") {
      return (
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={scrambleIdx === 0}
            onClick={goPrevScramble}
            title="Embaralhamento anterior"
            className="inline-flex min-h-11 lg:min-h-0 cursor-pointer items-center gap-0.5 rounded-lg lg:rounded border border-zinc-800 bg-zinc-900 px-2.5 lg:px-1.5 py-1 lg:py-0.5 text-xs lg:text-[10px] font-medium text-zinc-300 hover:border-zinc-700 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ChevronLeft className="h-3.5 w-3.5 lg:h-3 lg:w-3" />
            Anterior
          </button>
          <button
            type="button"
            disabled={isGeneratingScramble}
            onClick={goNextScramble}
            title="Próximo embaralhamento"
            className="inline-flex min-h-11 lg:min-h-0 cursor-pointer items-center gap-0.5 rounded-lg lg:rounded border border-zinc-800 bg-zinc-900 px-2.5 lg:px-1.5 py-1 lg:py-0.5 text-xs lg:text-[10px] font-medium text-zinc-300 hover:border-amber-400/50 hover:text-amber-200 disabled:cursor-not-allowed disabled:opacity-35"
          >
            Próximo
            <ChevronRight className="h-3.5 w-3.5 lg:h-3 lg:w-3" />
          </button>
          <button
            type="button"
            disabled={!generated.text}
            onClick={() => handleCopy(generated.text, "main")}
            title="Copiar embaralhamento"
            aria-label="Copiar embaralhamento"
            className="inline-flex min-h-11 min-w-11 lg:min-h-0 lg:min-w-0 cursor-pointer items-center justify-center gap-1 rounded-lg lg:rounded border border-zinc-800 bg-zinc-900 px-2 lg:px-1.5 py-1 lg:py-0.5 text-xs lg:text-[10px] font-medium text-zinc-300 hover:border-zinc-700 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
          >
            {copiedScramble ? (
              <Check className="h-3.5 w-3.5 lg:h-3 lg:w-3 text-emerald-400" />
            ) : (
              <Copy className="h-3.5 w-3.5 lg:h-3 lg:w-3" />
            )}
          </button>
        </div>
      );
    }
    if (id === "diagram") {
      return (
        <span className="rounded bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
          {generated.items.length > 1
            ? activeDiagramItem?.label
            : activeMeta.shortLabel}
        </span>
      );
    }
    if (id === "times") {
      return (
        <span className="font-mono text-[10px] text-zinc-400">
          {activeSession.name}
        </span>
      );
    }
    return null;
  };

  const getModuleTitle = (id: TimerModuleId) => {
    if (id === "times") return "Sessão & Tempos";
    if (id === "scramble") return `Embaralhamento · ${activeMeta.label}`;
    if (id === "diagram") return "Diagrama 2D";
    return "Evolução";
  };

  // Relay UI bar (shown inside central display when event is a multi-stage Relay)
  const currentRelayItem = isRelayEvent
    ? generated.items[
        Math.min(relayStageSplits.length, generated.items.length - 1)
      ]
    : null;
  const relayPartialSumMs = relayStageSplits.reduce(
    (acc, s) => acc + s.timeMs,
    0
  );

  const renderRelayStageBanner = () => {
    if (!isRelayEvent) return null;
    return (
      <div
        onPointerDown={(e) => e.stopPropagation()}
        onPointerUp={(e) => e.stopPropagation()}
        className="mb-3 flex max-w-xl flex-col items-center gap-2 rounded-xl border border-zinc-800/90 bg-zinc-950/90 px-3 py-2 text-xs"
      >
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          <span className="mr-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
            Relay:
          </span>
          {(
            [
              { id: "single", label: "Tempo Único" },
              { id: "per_stage", label: "Por Etapa" },
              { id: "continuous", label: "Contínuo (Split)" },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setRelayTimingMode(m.id);
                relayStageSplitsRef.current = [];
                setRelayStageSplits([]);
                setRelayPreviewIdx(0);
              }}
              className={`cursor-pointer rounded-lg border px-2 py-0.5 text-[11px] font-semibold transition ${
                relayTimingMode === m.id
                  ? "border-amber-400/60 bg-amber-400/20 text-amber-200"
                  : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {relayTimingMode !== "single" && currentRelayItem && (
          <div className="flex flex-wrap items-center justify-center gap-1.5 text-[11px]">
            <span className="rounded-md bg-sky-500/15 px-2 py-0.5 font-semibold text-sky-200">
              Etapa {Math.min(relayStageSplits.length + 1, generated.items.length)}/
              {generated.items.length}: {currentRelayItem.label}
            </span>

            {relayStageSplits.map((sp, i) => (
              <span
                key={`${sp.label}-${i}`}
                className="rounded border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300"
              >
                {sp.label}: {formatClockMs(sp.timeMs)}s
              </span>
            ))}

            {relayStageSplits.length > 0 && (
              <>
                <span className="font-mono text-[11px] font-bold text-amber-300">
                  Soma: {formatClockMs(relayPartialSumMs)}s
                </span>
                {relayTimingMode === "per_stage" && phase === "idle" && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        const next = relayStageSplits.slice(0, -1);
                        relayStageSplitsRef.current = next;
                        setRelayStageSplits(next);
                        setRelayPreviewIdx(next.length);
                      }}
                      className="cursor-pointer rounded border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 text-[10px] text-zinc-300 hover:text-white"
                    >
                      Desfazer
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        relayStageSplitsRef.current = [];
                        setRelayStageSplits([]);
                        setRelayPreviewIdx(0);
                      }}
                      className="cursor-pointer rounded border border-rose-500/40 bg-rose-500/10 px-1.5 py-0.5 text-[10px] text-rose-300 hover:bg-rose-500/20"
                    >
                      Reiniciar
                    </button>
                  </>
                )}
              </>
            )}

            {relayTimingMode === "continuous" && inputMode !== "timer" && (
              <span className="text-[10px] text-amber-300">
                (Modo Contínuo funciona no Cronômetro; use &ldquo;Por Etapa&rdquo; no Manual/QiYi)
              </span>
            )}
          </div>
        )}
      </div>
    );
  };

  // Idle clock resolves to the latest solve in the active session (like csTimer)
  const idleDisplayMs =
    isRelayEvent &&
    relayTimingMode === "per_stage" &&
    relayStageSplits.length > 0
      ? relayPartialSumMs
      : latestSolve
        ? latestSolve.timeMs
        : displayMs;

  // Central Timer / Manual / QiYi P2 component
  const renderCentralDisplay = () => {
    if (inputMode === "timer") {
      const shownClockMs = phase === "idle" ? idleDisplayMs : displayMs;
      const showLatestBadges =
        phase === "idle" &&
        !(
          isRelayEvent &&
          relayTimingMode === "per_stage" &&
          relayStageSplits.length > 0
        );
      return (
        <div
          onPointerDown={handlePadPointerDown}
          onPointerUp={handlePadPointerUp}
          role="button"
          tabIndex={0}
          aria-label="Cronômetro WCA"
          className={`flex h-full w-full cursor-pointer select-none flex-col items-center justify-center rounded-2xl p-4 transition ${
            phase === "ready"
              ? "bg-emerald-500/10"
              : phase === "holding" || phase === "holding_inspection"
                ? "bg-amber-500/5"
                : isInspectingGroup
                  ? "bg-sky-500/5"
                  : ""
          }`}
        >
          {phase === "idle" && renderRelayStageBanner()}

          {isInspectingGroup ? (
            <>
              <div
                className={`font-mono text-7xl font-black tabular-nums leading-none tracking-tight sm:text-8xl xl:text-[8.5rem] ${
                  phase === "ready"
                    ? "text-emerald-400"
                    : inspSec > 17
                      ? "text-rose-400"
                      : inspSec > 15
                        ? "text-orange-400"
                        : inspSec >= 12
                          ? "text-rose-400"
                          : inspSec >= 8
                            ? "text-orange-400"
                            : "text-sky-200"
                }`}
              >
                {inspStateLabel}
              </div>
              {inspAlertBadge && (
                <span
                  className={`mt-3 inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-xs font-bold ${
                    inspSec >= 12
                      ? "bg-rose-500/20 text-rose-300"
                      : "bg-orange-500/20 text-orange-300"
                  }`}
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  {inspAlertBadge}
                </span>
              )}
              <p className="mt-4 text-center text-xs text-zinc-400">
                {phase === "ready"
                  ? "PRONTO! Solte para iniciar"
                  : "Inspeção WCA · Segure Espaço (ou toque) até ficar verde e solte (Esc cancela)"}
              </p>
            </>
          ) : (
            <>
              {/* Giant csTimer-style Central Clock + Delta */}
              <div className="flex items-baseline justify-center gap-2 sm:gap-3">
                <div
                  className={`font-mono text-7xl font-black tabular-nums leading-none tracking-tight sm:text-8xl xl:text-[8.5rem] ${
                    phase === "ready"
                      ? "text-emerald-400"
                      : phase === "holding" || phase === "holding_inspection"
                        ? "text-amber-300"
                        : showLatestBadges &&
                            latestSolve?.penalty === "DNF" &&
                            shownClockMs > 0
                          ? "text-rose-400"
                          : "text-zinc-50"
                  }`}
                >
                  {showLatestBadges &&
                  shownClockMs > 0 &&
                  latestSolve?.penalty === "DNF"
                    ? "DNF"
                    : formatClockMs(
                        showLatestBadges &&
                          shownClockMs > 0 &&
                          latestSolve?.penalty === "+2"
                          ? shownClockMs + 2000
                          : shownClockMs
                      )}
                  {showLatestBadges &&
                    shownClockMs > 0 &&
                    latestSolve?.penalty === "+2" && (
                      <span className="ml-1 text-3xl font-bold text-orange-400 sm:text-5xl">
                        +
                      </span>
                    )}
                </div>

                {showLatestBadges &&
                  shownClockMs > 0 &&
                  latestDeltaMs !== null && (
                    <span
                      className={`font-mono text-lg font-bold tabular-nums sm:text-2xl ${
                        latestDeltaMs <= 0 ? "text-emerald-400" : "text-rose-400"
                      }`}
                    >
                      ({latestDeltaMs <= 0 ? "-" : "+"}
                      {formatClockMs(Math.abs(latestDeltaMs))})
                    </span>
                  )}
              </div>

              {/* Live Custom Averages + BPA / WPA right under the giant clock */}
              <div className="mt-4 flex flex-col items-center gap-0.5 font-mono font-bold tabular-nums">
                <span className="text-xl text-sky-300 sm:text-2xl">
                  {avg1Label}: {formatMetricMs(stats.avg1.current)}
                </span>
                {avg2Label !== avg1Label && (
                  <span className="text-xl text-sky-400/90 sm:text-2xl">
                    {avg2Label}: {formatMetricMs(stats.avg2.current)}
                  </span>
                )}
                {(stats.avg1.bpa !== null && stats.avg1.bpa !== undefined) ||
                (stats.avg1.wpa !== null && stats.avg1.wpa !== undefined) ? (
                  <span className="mt-0.5 text-xs font-semibold text-zinc-400">
                    BPA ({avg1Label}):{" "}
                    <strong className="text-emerald-300">
                      {formatMetricMs(stats.avg1.bpa)}
                    </strong>{" "}
                    · WPA ({avg1Label}):{" "}
                    <strong
                      className={
                        stats.avg1.wpa === "DNF"
                          ? "text-rose-400"
                          : "text-amber-300"
                      }
                    >
                      {formatMetricMs(stats.avg1.wpa)}
                    </strong>
                  </span>
                ) : null}
              </div>

              <p className="mt-3 max-w-sm text-center text-xs text-zinc-500">
                {phase === "idle" && wcaInspection && (
                  <>
                    Pressione{" "}
                    <kbd className="rounded border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 font-mono text-[11px] text-zinc-300">
                      Espaço
                    </kbd>{" "}
                    (ou toque) para iniciar os 15s de inspeção WCA.
                  </>
                )}
                {phase === "idle" && !wcaInspection && (
                  <>
                    Segure{" "}
                    <kbd className="rounded border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 font-mono text-[11px] text-zinc-300">
                      Espaço
                    </kbd>{" "}
                    (ou toque na tela) e solte para iniciar.
                  </>
                )}
                {phase === "holding_inspection" &&
                  "Solte para iniciar a inspeção WCA (15s)"}
                {phase === "holding" && "Segurando... aguarde ficar verde"}
                {phase === "ready" && "PRONTO! Solte para iniciar"}
              </p>

              {/* Quick Actions for Latest Solve (stopPropagation prevents timer trigger) */}
              {latestSolve && phase === "idle" && (
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  onPointerUp={(e) => e.stopPropagation()}
                  className="mt-3 flex max-w-sm flex-wrap items-center justify-center gap-1.5 rounded-xl border border-zinc-800/80 bg-zinc-950/90 px-2.5 py-1.5 text-xs"
                >
                  <span className="mr-1 text-[11px] text-zinc-500">
                    Última ({formatSolveTime(latestSolve)}):
                  </span>
                  {(["OK", "+2", "DNF"] as const).map((pen) => (
                    <button
                      key={pen}
                      type="button"
                      onClick={() =>
                        onUpdateSolve(activeSession.id, latestSolve.id, {
                          penalty: pen,
                        })
                      }
                      className={`cursor-pointer rounded-md border px-2 py-0.5 text-[11px] font-bold transition ${
                        latestSolve.penalty === pen
                          ? pen === "DNF"
                            ? "border-rose-400 bg-rose-500/20 text-rose-200"
                            : pen === "+2"
                              ? "border-amber-400 bg-amber-400/20 text-amber-200"
                              : "border-emerald-400 bg-emerald-500/20 text-emerald-200"
                          : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      {pen}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteSolve(activeSession.id, latestSolve.id);
                      setLastSolveId(null);
                    }}
                    title="Excluir última solve"
                    className="cursor-pointer rounded-md border border-zinc-800 bg-zinc-900 p-1 text-zinc-400 hover:border-rose-500/40 hover:text-rose-400"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      );
    }

    if (inputMode === "manual") {
      return (
        <div className="flex flex-col items-center justify-center">
          {renderRelayStageBanner()}
          <ManualEntryCard
            avg1Label={avg1Label}
            avg1={stats.avg1.current}
            avg2Label={avg2Label}
            avg2={stats.avg2.current}
            relayHint={
              isRelayEvent &&
              relayTimingMode === "per_stage" &&
              currentRelayItem
                ? `Etapa ${relayStageSplits.length + 1}/${generated.items.length} (${currentRelayItem.label})`
                : null
            }
            onSubmit={handleManualRecord}
          />
        </div>
      );
    }

    // QiYi / Stackmat (P2) central panel
    return (
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="w-full max-w-lg space-y-3 rounded-2xl border border-zinc-800 bg-zinc-950/95 p-4 shadow-xl"
      >
        {renderRelayStageBanner()}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <select
              value={qiyi.selectedDeviceId}
              onChange={(e) => qiyi.selectDevice(e.target.value)}
              aria-label="Entrada de áudio P2 do Timer QiYi"
              className="max-w-[190px] rounded-xl border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-200 focus:border-emerald-400 focus:outline-none"
            >
              {qiyi.devices.length === 0 ? (
                <option value="">Entrada Padrão / Mic</option>
              ) : (
                qiyi.devices.map((d) => (
                  <option key={d.deviceId} value={d.deviceId}>
                    {d.label}
                  </option>
                ))
              )}
            </select>

            <button
              type="button"
              onClick={() => void qiyi.refreshDevices()}
              title="Atualizar lista de microfones/entradas P2"
              aria-label="Atualizar entradas de áudio"
              className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>

            {qiyi.status === "disconnected" || qiyi.status === "error" ? (
              <button
                type="button"
                onClick={() => void qiyi.connect()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-400 px-3 py-1.5 text-xs font-bold text-zinc-950 hover:bg-emerald-300"
              >
                <Cable className="h-3.5 w-3.5" />
                Conectar QiYi
              </button>
            ) : (
              <button
                type="button"
                onClick={qiyi.disconnect}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-200 hover:bg-rose-500/25"
              >
                Desconectar
              </button>
            )}

            <button
              type="button"
              onClick={qiyi.toggleInvertPolarity}
              className="cursor-pointer rounded-xl border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-[11px] font-medium text-zinc-300 hover:border-zinc-700"
            >
              Pol.:{" "}
              <strong className="text-amber-300">
                {qiyi.polarityMode === "auto"
                  ? "Auto"
                  : qiyi.polarityMode === "inverted"
                    ? "Inv"
                    : "Norm"}
              </strong>
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <Volume2 className="h-3.5 w-3.5 text-zinc-400" />
            <div className="h-2 w-16 overflow-hidden rounded-full bg-zinc-800">
              <div
                className="h-full bg-emerald-400 transition-all duration-75"
                style={{ width: `${qiyi.signalLevel}%` }}
              />
            </div>
          </div>
        </div>

        {qiyi.errorMsg && (
          <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
            {qiyi.errorMsg}
          </p>
        )}

        <div className="flex flex-col items-center justify-center rounded-xl border border-zinc-800/80 bg-[#0d0d11] py-6">
          {phase === "inspecting" ? (
            <>
              <div
                className={`font-mono text-7xl font-black tabular-nums ${
                  inspSec > 17
                    ? "text-rose-400"
                    : inspSec > 15
                      ? "text-amber-300"
                      : inspSec >= 12
                        ? "text-rose-400"
                        : inspSec >= 8
                          ? "text-amber-300"
                          : "text-sky-200"
                }`}
              >
                {inspStateLabel}
              </div>
              {inspAlertBadge && (
                <span className="mt-1 rounded-full bg-amber-500/20 px-3 py-0.5 text-xs font-bold text-amber-300">
                  {inspAlertBadge}
                </span>
              )}
            </>
          ) : (
            <>
              <div
                className={`font-mono text-7xl font-black tabular-nums tracking-tight ${
                  qiyi.status === "hands_ready"
                    ? "text-emerald-400"
                    : qiyi.status === "running"
                      ? "text-sky-300"
                      : "text-zinc-50"
                }`}
              >
                {formatClockMs(
                  qiyi.status === "idle" ||
                    qiyi.status === "hands_ready" ||
                    qiyi.status === "running" ||
                    qiyi.status === "stopped"
                    ? qiyi.liveTimeMs
                    : displayMs
                )}
              </div>
              <div className="mt-3 flex gap-5 font-mono text-lg font-bold tabular-nums text-sky-300">
                <span>
                  {avg1Label}: {formatMetricMs(stats.avg1.current)}
                </span>
                {avg2Label !== avg1Label && (
                  <span>
                    {avg2Label}: {formatMetricMs(stats.avg2.current)}
                  </span>
                )}
              </div>
              <p className="mt-2 text-center text-xs text-zinc-400">
                {qiyi.status === "disconnected" && "Desconectado"}
                {qiyi.status === "connecting" && "Conectando..."}
                {qiyi.status === "waiting_signal" &&
                  "Aguardando sinal do cabo P2..."}
                {qiyi.status === "idle" &&
                  "Conectado · Pronto no Timer QiYi"}
                {qiyi.status === "hands_ready" &&
                  "Mãos nos pads do QiYi — solte para iniciar"}
                {qiyi.status === "running" && "Cronômetro QiYi rodando"}
                {qiyi.status === "stopped" && "Solve registrada automaticamente!"}
                {qiyi.status === "error" && "Erro na conexão P2"}
              </p>
            </>
          )}
        </div>

        {qiyi.status !== "disconnected" && (
          <div className="space-y-2 rounded-xl border border-zinc-800/80 bg-zinc-900/50 px-3 py-2 text-[11px] text-zinc-400">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono">
              <span>
                Sinal: <strong className="text-zinc-200">{qiyi.signalLevel}%</strong> ·{" "}
                <strong className="text-zinc-200">{qiyi.activeChannel ?? "—"}</strong> ·{" "}
                <strong className="text-zinc-200">
                  {qiyi.sampleRate ? `${qiyi.sampleRate} Hz` : "—"}
                </strong>
              </span>
              <span>
                Pacotes: <strong className="text-emerald-300">{qiyi.packetCount}</strong> ·{" "}
                Frame: <strong className="text-zinc-200">{qiyi.lastRawFrame ?? "—"}</strong>
              </span>
            </div>

            {qiyi.status === "waiting_signal" && qiyi.signalLevel < 2 && (
              <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-amber-200">
                Nenhum áudio chegando no momento. Em notebooks com P2 combo TRRS,
                use divisor TRRS → Mic+Fone ou placa de som USB P2.
              </p>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-3">
      {/* Focus Mode Fullscreen Overlay */}
      {isFocusOverlayActive && (
        <TimerFocusOverlay
          inputMode={inputMode}
          displayMs={currentFocusDisplayMs}
          isRelayEvent={isRelayEvent}
          relayTimingMode={relayTimingMode}
          currentRelayItem={currentRelayItem}
          totalRelayItems={generated.items.length}
          relayStageSplits={relayStageSplits}
          onPointerDown={
            inputMode === "timer" ? handlePadPointerDown : undefined
          }
        />
      )}

      {/* Compact Top Workspace Toolbar */}
      <TimerToolbar
        inputMode={inputMode}
        onChangeInputMode={setInputMode}
        activeSession={activeSession}
        activeMeta={activeMeta}
        activeScrambleType={activeScrambleType}
        typesInCurrentGroup={typesInCurrentGroup}
        onUpdateSession={onUpdateSession}
        wcaInspection={wcaInspection}
        onToggleWcaInspection={() => setWcaInspection((v) => !v)}
        focusMode={focusMode}
        onToggleFocusMode={() => setFocusMode((v) => !v)}
        metronomeSettings={effectiveMetroSettings}
        metronome={metronome}
        onUpdateMetronome={onUpdateMetronome ?? noopMetro}
        layout={layout}
        onToggleModule={handleToggleModule}
        onToggleLocked={() =>
          setLayout((prev) => ({ ...prev, locked: !prev.locked }))
        }
        onResetLayout={handleResetLayout}
      />

      {/* Main Modular Arena (Desktop floating canvas + Mobile responsive stack) */}
      <div
        ref={arenaRef}
        className={
          isDesktop
            ? "relative min-h-[calc(100vh-195px)] w-full overflow-hidden rounded-2xl border border-zinc-800/80 bg-[#0b0b0f]"
            : "space-y-4"
        }
      >
        {isDesktop ? (
          <>
            {/* Background Central Giant Timer Canvas */}
            <div
              style={{
                paddingLeft: `${centerOffsets.paddingLeft}px`,
                paddingTop: `${centerOffsets.paddingTop}px`,
                paddingBottom: `${centerOffsets.paddingBottom}px`,
              }}
              className="flex min-h-[calc(100vh-195px)] w-full items-center justify-center p-4"
            >
              {renderCentralDisplay()}
            </div>

            {/* Draggable & Resizable Floating Modules */}
            {MODULE_IDS.map((id) => {
              const rect = layout.modules[id];
              if (!rect.visible) return null;
              return (
                <TimerModuleCard
                  key={id}
                  id={id}
                  title={getModuleTitle(id)}
                  rect={rect}
                  mode="floating"
                  locked={layout.locked}
                  arenaWidth={arenaSize.width}
                  arenaHeight={arenaSize.height}
                  headerRight={getModuleHeaderRight(id)}
                  onChangeRect={handleChangeRect}
                  onFocus={handleFocusModule}
                  onHide={handleHideModule}
                >
                  {renderModuleBody(id)}
                </TimerModuleCard>
              );
            })}
          </>
        ) : (
          <>
            {/* Mobile / Tablet Central Timer */}
            <div className="min-h-[240px] rounded-2xl border border-zinc-800/80 bg-[#0b0b0f] p-3">
              <div className="flex min-h-[220px] items-center justify-center">
                {renderCentralDisplay()}
              </div>
            </div>

            {/* Mobile Stacked Reorderable Modules */}
            {layout.mobileOrder.map((id, idx) => {
              const rect = layout.modules[id];
              if (!rect.visible) return null;
              return (
                <TimerModuleCard
                  key={id}
                  id={id}
                  title={getModuleTitle(id)}
                  rect={rect}
                  mode="stacked"
                  locked={layout.locked}
                  arenaWidth={arenaSize.width}
                  arenaHeight={arenaSize.height}
                  headerRight={getModuleHeaderRight(id)}
                  onChangeRect={handleChangeRect}
                  onFocus={handleFocusModule}
                  onHide={handleHideModule}
                  onMoveMobile={handleMoveMobile}
                  canMoveUp={idx > 0}
                  canMoveDown={idx < layout.mobileOrder.length - 1}
                >
                  {renderModuleBody(id)}
                </TimerModuleCard>
              );
            })}
          </>
        )}
      </div>

      {/* csTimer Import Modal */}
      {csImportOpen && (
        <CsTimerImportModal
          open={csImportOpen}
          activeSessionName={activeSession.name}
          onClose={() => setCsImportOpen(false)}
          onImport={(sessionsToImport, mode) =>
            onImportCsTimer(sessionsToImport, mode, activeSession.id)
          }
        />
      )}

      {/* Scramble colors (csTimer › Embaralhamento › Cores) */}
      {scrambleColorsOpen && (
        <ScrambleColorsModal
          orientation={orientation}
          initialPuzzle={
            (activeDiagramItem &&
              puzzleKindToColorPuzzle(activeDiagramItem.puzzle)) ||
            "cube"
          }
          onClose={() => setScrambleColorsOpen(false)}
        />
      )}

      {/* Session Picker, Filter & Reorder Popup */}
      {sessionPickerOpen && (
        <TimerSessionPickerModal
          sessions={timerSessions}
          activeSessionId={activeSession.id}
          onSelectSession={(id) => {
            onSelectSession(id);
            setSessionAction("none");
            setLastSolveId(null);
          }}
          onReorderSessions={onReorderSessions}
          onSetSessionsOrder={onSetSessionsOrder}
          onCreateNewClick={() => {
            setSessionPickerOpen(false);
            setSessionNameDraft(`Sessão ${timerSessions.length + 1}`);
            setSessionDraftType(activeScrambleType);
            setSessionAction("new");
          }}
          onClose={() => setSessionPickerOpen(false)}
        />
      )}

      {/* Lean Solve Detail Popup (Time, Date, Scramble, Relay Splits & 2D Diagram) */}
      {selectedSolveObj && (
        <TimerSolveDetailModal
          solve={selectedSolveObj.solve}
          solveNumber={selectedSolveObj.number}
          avg1={selectedSolveObj.avg1}
          avg2={selectedSolveObj.avg2}
          avg1Label={avg1Label}
          avg2Label={avg2Label}
          detailMeta={detailMeta}
          detailPuzzle={detailPuzzle}
          detailFirstLineScramble={detailFirstLineScramble}
          orientation={orientation}
          modalSplitIdx={modalSplitIdx}
          onChangeSplitIdx={setModalSplitIdx}
          copiedDetailScramble={copiedDetailScramble}
          onCopyScramble={(text) => handleCopy(text, "detail")}
          onUpdatePenalty={(penalty) =>
            onUpdateSolve(activeSession.id, selectedSolveObj.solve.id, {
              penalty,
            })
          }
          onUpdateNotes={(patch) =>
            onUpdateSolve(activeSession.id, selectedSolveObj.solve.id, patch)
          }
          onDeleteSolve={() => {
            const id = selectedSolveObj.solve.id;
            onDeleteSolve(activeSession.id, id);
            if (lastSolveId === id) setLastSolveId(null);
            setSelectedSolveId(null);
          }}
          onClose={() => setSelectedSolveId(null)}
        />
      )}
    </div>
  );
});
