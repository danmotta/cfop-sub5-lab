"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  AlertTriangle,
  Boxes,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  LayoutGrid,
  List,
  Loader2,
  Play,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Timer,
  X,
  Zap,
} from "lucide-react";
import {
  DEFAULT_ALG_TRAINER_PREFS,
  loadAlgTrainerPrefs,
  saveAlgTrainerPrefs,
} from "@/lib/algTrainerUtils";
import { getCaseReviewSignal, isCaseInStudyQueue } from "@/lib/caseMastery";
import { formatTimeMs } from "@/lib/cubeUtils";
import {
  customCaseToScdbCase,
  getPuzzleDisplayName,
  getPuzzleShortLabel,
  isCatalogPuzzleId,
  resolveCasePuzzle,
} from "@/lib/customPuzzleUtils";
import {
  buildGrimoireStructure,
  getPresetForModelSet,
  getSetPurposeDescription,
  isAdvancedSet,
  modelIdToSlug,
  type GrimoireGroup,
} from "@/lib/grimoireStructure";
import {
  fetchScdbManifest,
  fetchScdbSet,
  findLegacyCaseIdForScdb,
  resolveScdbCaseState,
} from "@/lib/speedcubedbCatalog";
import type {
  AlgTrainerPrefs,
  AttemptQuality,
  CaseStatus,
  CfopCase,
  CustomPuzzleId,
  DrillStats,
  F2lCase,
  GrimoireDrillTarget,
  ScdbCase,
  ScdbCaseOverride,
  ScdbManifest,
  ScdbSetData,
  TargetProfileId,
} from "@/types/cfop";
import { CaseDiagram } from "./CaseDiagram";
import { GrimoireCaseRow } from "./grimoire/GrimoireCaseRow";
import { GrimoireGroupCard } from "./grimoire/GrimoireGroupCard";
import { GrimoireGroupModal } from "./grimoire/GrimoireGroupModal";
import type {
  TrainerCatalogItem,
  TrainerQuickPreset,
} from "./grimoire/GrimoireAlgTrainerView";
import { MultiPuzzleDiagram } from "./MultiPuzzleDiagram";
import { StatusPills } from "./StatusPill";

const GrimoireAlgTrainerView = dynamic(
  () =>
    import("./grimoire/GrimoireAlgTrainerView").then(
      (m) => m.GrimoireAlgTrainerView
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-950/60 py-14 text-xs text-zinc-400">
        <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
        Carregando treinador...
      </div>
    ),
  }
);

export interface GrimoireTabProps {
  cases: CfopCase[];
  f2lCases?: F2lCase[];
  scdbOverrides: Record<string, ScdbCaseOverride>;
  onSetStatus: (caseId: string, status: CaseStatus) => void;
  onSetScdbStatus: (
    caseId: string,
    status: CaseStatus,
    legacyCaseId?: string | null
  ) => void;
  onBatchSetScdbStatus?: (
    updates: Array<{
      caseId: string;
      status: CaseStatus;
      legacyCaseId?: string | null;
    }>
  ) => void;
  onUpdateScdbOverride?: (
    caseId: string,
    patch: Partial<ScdbCaseOverride>,
    legacyCaseId?: string | null
  ) => void;
  onRecordScdbAttempt?: (
    caseId: string,
    timeMs: number,
    legacyCaseId?: string | null,
    quality?: AttemptQuality,
    currentResolvedStatus?: CaseStatus,
    suggestedTargetExecMs?: number,
    skipAutoPromote?: boolean
  ) => void;
  onRestoreScdbSnapshot?: (
    caseId: string,
    prevStatus: CaseStatus,
    prevStats: DrillStats,
    legacyCaseId?: string | null
  ) => void;
  targetProfile?: TargetProfileId;
  onSelectCase: (cfopCase: CfopCase) => void;
  onSelectScdbCase: (scdbCase: ScdbCase) => void;
  onOpenNewAlgModal: (initialPuzzle?: CustomPuzzleId) => void;
  onOpenF2lTab?: () => void;
  onTrainSet?: (target: GrimoireDrillTarget) => void;
  initialModel?: string;
  initialSetId?: string;
  dedicatedPageMode?: boolean;
}

type StatusFilter = "ALL" | "STUDY_QUEUE" | CaseStatus;
const CUSTOM_MODEL_ID = "__CUSTOM__";
const CUSTOM_SET_ID = "__CUSTOM_SET__";
const PAGE_SIZE = 60;

function PuzzleBadgeSvg({ modelId }: { modelId: string }) {
  if (modelId === "Megaminx") {
    return (
      <svg viewBox="0 0 100 100" className="h-8 w-8">
        <polygon
          points="50,4 77,13 94,36 94,64 77,87 50,96 23,87 6,64 6,36 23,13"
          fill="#232629"
          stroke="#94a3b8"
          strokeWidth="3"
        />
        <polygon
          points="50,24 74,41 65,69 35,69 26,41"
          fill="#e2e8f0"
          stroke="#181a1c"
          strokeWidth="2.5"
        />
        <polygon points="50,4 77,13 74,41 50,24" fill="#ef4444" stroke="#181a1c" strokeWidth="2" />
        <polygon points="77,13 94,36 94,64 74,41" fill="#3b82f6" stroke="#181a1c" strokeWidth="2" />
        <polygon points="94,64 77,87 50,96 65,69 74,41" fill="#facc15" stroke="#181a1c" strokeWidth="2" />
        <polygon points="50,96 23,87 6,64 35,69 65,69" fill="#22c55e" stroke="#181a1c" strokeWidth="2" />
        <polygon points="6,64 6,36 23,13 50,4 50,24 26,41 35,69" fill="#a855f7" stroke="#181a1c" strokeWidth="2" />
      </svg>
    );
  }
  if (modelId === "Pyraminx") {
    return (
      <svg viewBox="0 0 100 100" className="h-8 w-8">
        <polygon points="50,10 90,85 10,85" fill="#22c55e" stroke="#09090b" strokeWidth="4" strokeLinejoin="round" />
        <polygon points="50,10 90,85 50,62" fill="#3b82f6" stroke="#09090b" strokeWidth="3" strokeLinejoin="round" />
        <polygon points="50,10 10,85 50,62" fill="#ef4444" stroke="#09090b" strokeWidth="3" strokeLinejoin="round" />
      </svg>
    );
  }
  if (modelId === "SQ1") {
    return (
      <svg viewBox="0 0 100 100" className="h-8 w-8">
        <rect x="14" y="14" width="72" height="72" rx="10" fill="#facc15" stroke="#09090b" strokeWidth="4" />
        <line x1="14" y1="50" x2="86" y2="50" stroke="#09090b" strokeWidth="4" />
        <line x1="38" y1="14" x2="62" y2="86" stroke="#09090b" strokeWidth="4" />
      </svg>
    );
  }
  if (modelId === "Skewb") {
    return (
      <svg viewBox="0 0 100 100" className="h-8 w-8">
        <rect x="14" y="14" width="72" height="72" rx="12" fill="#facc15" stroke="#09090b" strokeWidth="4" />
        <polygon points="50,14 86,50 50,86 14,50" fill="#3b82f6" stroke="#09090b" strokeWidth="4" />
      </svg>
    );
  }
  // NxN (2x2..5x5) or Custom
  const n = modelId === "2x2" ? 2 : modelId === "4x4" ? 4 : modelId === "5x5" ? 5 : 3;
  const cells = n * n;
  return (
    <div
      className="grid h-8 w-8 gap-0.5 rounded-md bg-zinc-950 p-1"
      style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: cells }).map((_, i) => (
        <span
          key={i}
          className={`rounded-[2px] ${
            i % 3 === 0 ? "bg-amber-400" : i % 2 === 0 ? "bg-emerald-400" : "bg-sky-400"
          }`}
        />
      ))}
    </div>
  );
}

export function GrimoireTab({
  cases,
  f2lCases,
  scdbOverrides,
  onSetStatus,
  onSetScdbStatus,
  onBatchSetScdbStatus,
  onUpdateScdbOverride,
  onRecordScdbAttempt,
  onRestoreScdbSnapshot,
  targetProfile,
  onSelectCase,
  onSelectScdbCase,
  onOpenNewAlgModal,
  onOpenF2lTab,
  initialModel,
  initialSetId,
  dedicatedPageMode = false,
}: GrimoireTabProps) {
  const [manifest, setManifest] = useState<ScdbManifest | null>(null);
  const [manifestError, setManifestError] = useState<string | null>(null);

  const [selectedModel, setSelectedModel] = useState<string>(
    initialModel ?? "3x3"
  );
  const [selectedSetId, setSelectedSetId] = useState<string>(
    initialSetId ?? (initialModel === "Megaminx" ? "MegaminxPLL" : "OLL")
  );
  const [activeSetData, setActiveSetData] = useState<ScdbSetData | null>(null);
  const [loadedSetKey, setLoadedSetKey] = useState<string | null>(null);
  const [setError, setSetError] = useState<string | null>(null);

  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [customPuzzleFilter, setCustomPuzzleFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [flatView, setFlatView] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [subPage, setSubPage] = useState<"algorithms" | "trainer">("algorithms");
  const [trainerLaunchPreset, setTrainerLaunchPreset] = useState<{
    key: number;
    statuses?: CaseStatus[];
    subgroup?: string | null;
    quickPreset: TrainerQuickPreset;
  }>({ key: 0, quickPreset: "all" });
  const [trainerPrefs, setTrainerPrefs] = useState<AlgTrainerPrefs>(() =>
    typeof window === "undefined"
      ? DEFAULT_ALG_TRAINER_PREFS
      : loadAlgTrainerPrefs()
  );

  const handleUpdateTrainerPrefs = useCallback(
    (patch: Partial<AlgTrainerPrefs>) => {
      setTrainerPrefs((prev) => {
        const next = { ...prev, ...patch };
        saveAlgTrainerPrefs(next);
        return next;
      });
    },
    []
  );

  const handleToggleScdbIgnored = useCallback(
    (caseId: string, ignored: boolean) => {
      onUpdateScdbOverride?.(caseId, { ignored });
    },
    [onUpdateScdbOverride]
  );

  const openTrainerSubPage = useCallback(
    (config: {
      statuses?: CaseStatus[];
      subgroup?: string | null;
      quickPreset: TrainerQuickPreset;
    }) => {
      setTrainerLaunchPreset((prev) => ({
        key: prev.key + 1,
        ...config,
      }));
      setSubPage("trainer");
    },
    []
  );

  const [showAdvancedSets, setShowAdvancedSets] = useState<boolean>(() =>
    Boolean(
      initialModel &&
        initialSetId &&
        isAdvancedSet(initialModel, initialSetId)
    )
  );

  const legacyCasesById = useMemo(() => {
    const map = new Map<string, CfopCase>();
    for (const c of cases) map.set(c.id, c);
    return map;
  }, [cases]);

  const f2lCasesById = useMemo(() => {
    const map = new Map<string, F2lCase>();
    for (const c of f2lCases ?? []) map.set(c.id, c);
    return map;
  }, [f2lCases]);

  const customCases = useMemo(
    () => cases.filter((c) => c.isCustomCase),
    [cases]
  );

  const customCasesByModel = useMemo(() => {
    const map = new Map<string, CfopCase[]>();
    for (const c of customCases) {
      const p = resolveCasePuzzle(c);
      const list = map.get(p);
      if (list) list.push(c);
      else map.set(p, [c]);
    }
    return map;
  }, [customCases]);

  const availableCustomPuzzles = useMemo(() => {
    const seen = new Map<string, { id: string; label: string; count: number }>();
    for (const c of customCases) {
      const p = resolveCasePuzzle(c);
      const key =
        p === "OTHER" && c.customPuzzleName ? `OTHER:${c.customPuzzleName}` : p;
      const existing = seen.get(key);
      if (existing) existing.count += 1;
      else {
        seen.set(key, {
          id: key,
          label: getPuzzleDisplayName(p, c.customPuzzleName),
          count: 1,
        });
      }
    }
    return [...seen.values()];
  }, [customCases]);

  // Load SpeedCubeDB manifest once
  useEffect(() => {
    let cancelled = false;
    fetchScdbManifest()
      .then((m) => {
        if (!cancelled) setManifest(m);
      })
      .catch((err) => {
        if (!cancelled) {
          setManifestError(
            err instanceof Error ? err.message : "Erro ao carregar catálogo."
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const activeModelMeta = useMemo(() => {
    if (!manifest || selectedModel === CUSTOM_MODEL_ID) return null;
    return (
      manifest.models.find((m) => m.id === selectedModel) ??
      manifest.models[0] ??
      null
    );
  }, [manifest, selectedModel]);

  const effectiveSetId = useMemo(() => {
    if (selectedModel === CUSTOM_MODEL_ID || !activeModelMeta) return "";
    if (selectedSetId === CUSTOM_SET_ID) return CUSTOM_SET_ID;
    return activeModelMeta.sets.some((s) => s.id === selectedSetId)
      ? selectedSetId
      : activeModelMeta.sets[0]?.id ?? "";
  }, [selectedModel, activeModelMeta, selectedSetId]);

  const isViewingCustomView =
    selectedModel === CUSTOM_MODEL_ID || effectiveSetId === CUSTOM_SET_ID;

  const activeCustomSource = useMemo(() => {
    if (selectedModel === CUSTOM_MODEL_ID) return customCases;
    if (effectiveSetId === CUSTOM_SET_ID) {
      return customCasesByModel.get(selectedModel) ?? [];
    }
    return [];
  }, [selectedModel, effectiveSetId, customCases, customCasesByModel]);

  const currentSetKey =
    activeModelMeta && effectiveSetId && effectiveSetId !== CUSTOM_SET_ID
      ? `${activeModelMeta.id}:${effectiveSetId}`
      : null;

  const loadingSet =
    !isViewingCustomView &&
    !manifestError &&
    !setError &&
    (!currentSetKey || loadedSetKey !== currentSetKey);

  useEffect(() => {
    if (isViewingCustomView || !activeModelMeta || !effectiveSetId) return;
    const targetKey = `${activeModelMeta.id}:${effectiveSetId}`;
    let cancelled = false;
    fetchScdbSet(activeModelMeta.id, effectiveSetId)
      .then((data) => {
        if (!cancelled) {
          setActiveSetData(data);
          setSetError(null);
          setLoadedSetKey(targetKey);
          setVisibleLimit(PAGE_SIZE);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setSetError(
            err instanceof Error ? err.message : "Erro ao carregar conjunto."
          );
          setLoadedSetKey(targetKey);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isViewingCustomView, effectiveSetId, activeModelMeta]);

  // Build Reference Structure (Categories + Groups) for active SpeedCubeDB set
  const { categories, groups } = useMemo(
    () =>
      buildGrimoireStructure(
        activeModelMeta?.id ?? selectedModel,
        isViewingCustomView ? null : activeSetData
      ),
    [activeModelMeta, selectedModel, isViewingCustomView, activeSetData]
  );

  // Map each scdbCase by ID to its resolved state
  const resolvedByCaseId = useMemo(() => {
    const map = new Map<
      string,
      {
        scdbCase: ScdbCase;
        legacyId: string | null;
        resolved: ReturnType<typeof resolveScdbCaseState>;
      }
    >();
    if (!activeSetData || isViewingCustomView) return map;
    for (const scdbCase of activeSetData.cases) {
      const legacyId = findLegacyCaseIdForScdb(scdbCase);
      const resolved = resolveScdbCaseState(
        scdbCase,
        scdbOverrides,
        legacyCasesById,
        f2lCasesById
      );
      map.set(scdbCase.id, { scdbCase, legacyId, resolved });
    }
    return map;
  }, [activeSetData, isViewingCustomView, scdbOverrides, legacyCasesById, f2lCasesById]);

  const getScdbStatus = useCallback(
    (c: ScdbCase): CaseStatus =>
      resolvedByCaseId.get(c.id)?.resolved.status ?? "nao_iniciado",
    [resolvedByCaseId]
  );

  const getScdbReviewNeeded = useCallback(
    (c: ScdbCase): boolean => {
      const entry = resolvedByCaseId.get(c.id);
      if (!entry) return false;
      return getCaseReviewSignal(entry.resolved.status, entry.resolved.drillStats)
        .needsReview;
    },
    [resolvedByCaseId]
  );

  const { studyQueueCases, overdueCount } = useMemo(() => {
    if (isViewingCustomView) {
      const due = activeCustomSource.filter((c) =>
        isCaseInStudyQueue(c.status, c.drillStats)
      );
      const overdue = due.filter(
        (c) => getCaseReviewSignal(c.status, c.drillStats).needsReview
      ).length;
      return {
        studyQueueCases: due.map(customCaseToScdbCase),
        overdueCount: overdue,
      };
    }
    const queue: ScdbCase[] = [];
    let overdue = 0;
    for (const item of resolvedByCaseId.values()) {
      if (isCaseInStudyQueue(item.resolved.status, item.resolved.drillStats)) {
        queue.push({
          ...item.scdbCase,
          standardAlg: item.resolved.selectedAlg || item.scdbCase.standardAlg,
        });
        if (
          getCaseReviewSignal(item.resolved.status, item.resolved.drillStats)
            .needsReview
        ) {
          overdue += 1;
        }
      }
    }
    return { studyQueueCases: queue, overdueCount: overdue };
  }, [isViewingCustomView, activeCustomSource, resolvedByCaseId]);

  const setStats = useMemo(() => {
    const counts: Record<StatusFilter, number> = {
      ALL: 0,
      STUDY_QUEUE: 0,
      dominado: 0,
      revisando: 0,
      aprendendo: 0,
      nao_iniciado: 0,
    };
    if (isViewingCustomView) {
      counts.ALL = activeCustomSource.length;
      for (const c of activeCustomSource) {
        counts[c.status] += 1;
        if (isCaseInStudyQueue(c.status, c.drillStats)) {
          counts.STUDY_QUEUE += 1;
        }
      }
      return counts;
    }
    counts.ALL = resolvedByCaseId.size;
    for (const item of resolvedByCaseId.values()) {
      counts[item.resolved.status] += 1;
      if (isCaseInStudyQueue(item.resolved.status, item.resolved.drillStats)) {
        counts.STUDY_QUEUE += 1;
      }
    }
    return counts;
  }, [isViewingCustomView, activeCustomSource, resolvedByCaseId]);

  // Filtered groups for 4-column grid
  const filteredGroups = useMemo(() => {
    if (!selectedCategory) return groups;
    return groups.filter((g) => g.category === selectedCategory);
  }, [groups, selectedCategory]);

  // Filtered cases for Flat / Expanded view and "Treinar este conjunto"
  const filteredScdbItems = useMemo(() => {
    if (isViewingCustomView) return [];
    const q = searchQuery.trim().toLowerCase();
    const allowedIds = selectedCategory
      ? new Set(filteredGroups.flatMap((g) => g.cases.map((c) => c.id)))
      : null;

    const result = [];
    for (const item of resolvedByCaseId.values()) {
      const isIgnored = Boolean(scdbOverrides[item.scdbCase.id]?.ignored);
      if (isIgnored && !trainerPrefs.includeIgnored) continue;
      if (allowedIds && !allowedIds.has(item.scdbCase.id)) continue;
      if (statusFilter === "STUDY_QUEUE") {
        if (!isCaseInStudyQueue(item.resolved.status, item.resolved.drillStats)) {
          continue;
        }
      } else if (statusFilter !== "ALL" && item.resolved.status !== statusFilter) {
        continue;
      }
      if (q) {
        const altText = item.scdbCase.orientations
          .flatMap((o) => o.algs)
          .join(" ");
        const hay =
          `${item.scdbCase.code} ${item.scdbCase.subgroup} ${item.resolved.selectedAlg} ${item.resolved.notes} ${altText}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }
      result.push(item);
    }

    if (trainerPrefs.moveLearningUp || trainerPrefs.moveMasteredDown) {
      const rank = (status: CaseStatus): number => {
        if (
          trainerPrefs.moveLearningUp &&
          (status === "aprendendo" || status === "revisando")
        ) {
          return -1;
        }
        if (trainerPrefs.moveMasteredDown && status === "dominado") {
          return 1;
        }
        return 0;
      };
      result.sort((a, b) => rank(a.resolved.status) - rank(b.resolved.status));
    }

    return result;
  }, [
    isViewingCustomView,
    resolvedByCaseId,
    scdbOverrides,
    trainerPrefs.includeIgnored,
    trainerPrefs.moveLearningUp,
    trainerPrefs.moveMasteredDown,
    selectedCategory,
    filteredGroups,
    statusFilter,
    searchQuery,
  ]);

  const filteredCustomCases = useMemo(() => {
    if (!isViewingCustomView) return [];
    const q = searchQuery.trim().toLowerCase();
    return activeCustomSource.filter((c) => {
      if (statusFilter === "STUDY_QUEUE") {
        if (!isCaseInStudyQueue(c.status, c.drillStats)) return false;
      } else if (statusFilter !== "ALL" && c.status !== statusFilter) {
        return false;
      }
      if (selectedModel === CUSTOM_MODEL_ID && customPuzzleFilter !== "ALL") {
        const p = resolveCasePuzzle(c);
        const key =
          p === "OTHER" && c.customPuzzleName
            ? `OTHER:${c.customPuzzleName}`
            : p;
        if (key !== customPuzzleFilter) return false;
      }
      if (q) {
        const p = resolveCasePuzzle(c);
        const puzzleName = getPuzzleDisplayName(p, c.customPuzzleName);
        const hay =
          `${c.code} ${puzzleName} ${c.stage} ${c.category} ${c.selectedAlg} ${c.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    isViewingCustomView,
    activeCustomSource,
    selectedModel,
    customPuzzleFilter,
    statusFilter,
    searchQuery,
  ]);

  const handleModelSwitch = (modelId: string) => {
    setSelectedModel(modelId);
    setSelectedCategory(null);
    setCustomPuzzleFilter("ALL");
    setStatusFilter("ALL");
    setSearchQuery("");
    setActiveGroupId(null);
    setVisibleLimit(PAGE_SIZE);
    if (modelId !== CUSTOM_MODEL_ID && manifest) {
      const m = manifest.models.find((x) => x.id === modelId);
      if (m && m.sets.length > 0) {
        setSelectedSetId(
          modelId === "Megaminx" &&
            m.sets.some((s) => s.id === "MegaminxPLL")
            ? "MegaminxPLL"
            : m.sets[0].id
        );
      }
    }
  };

  const handleSetSwitch = (setId: string) => {
    setSelectedSetId(setId);
    setSelectedCategory(null);
    setStatusFilter("ALL");
    setActiveGroupId(null);
    setVisibleLimit(PAGE_SIZE);
  };

  const handleCopyAlg = useCallback(
    async (e: React.MouseEvent, id: string, alg: string) => {
      e.stopPropagation();
      try {
        await navigator.clipboard.writeText(alg);
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 1400);
      } catch {
        // ignore
      }
    },
    []
  );

  const handleToggleGroupLearned = useCallback(
    (group: GrimoireGroup) => {
      const allLearned = group.cases.every(
        (c) => getScdbStatus(c) === "dominado"
      );
      const nextStatus: CaseStatus = allLearned ? "nao_iniciado" : "dominado";
      const updates = group.cases.map((c) => ({
        caseId: c.id,
        status: nextStatus,
        legacyCaseId: findLegacyCaseIdForScdb(c),
      }));
      if (onBatchSetScdbStatus) {
        onBatchSetScdbStatus(updates);
      } else {
        for (const u of updates) {
          onSetScdbStatus(u.caseId, u.status, u.legacyCaseId);
        }
      }
    },
    [getScdbStatus, onBatchSetScdbStatus, onSetScdbStatus]
  );

  const activePreset = useMemo(() => {
    if (isViewingCustomView || !activeModelMeta) return null;
    return getPresetForModelSet(activeModelMeta.id, effectiveSetId);
  }, [isViewingCustomView, activeModelMeta, effectiveSetId]);

  const handleApplyPreset = () => {
    if (!activePreset || !activeSetData) return;
    const updates = activeSetData.cases
      .filter((c) => activePreset.matchesCase(c))
      .map((c) => ({
        caseId: c.id,
        status: "dominado" as CaseStatus,
        legacyCaseId: findLegacyCaseIdForScdb(c),
      }));
    if (onBatchSetScdbStatus) {
      onBatchSetScdbStatus(updates);
    } else {
      for (const u of updates) {
        onSetScdbStatus(u.caseId, u.status, u.legacyCaseId);
      }
    }
  };

  const handleConfirmResetSet = () => {
    if (isViewingCustomView) {
      for (const c of activeCustomSource) {
        onSetStatus(c.id, "nao_iniciado");
      }
    } else if (activeSetData) {
      const updates = activeSetData.cases.map((c) => ({
        caseId: c.id,
        status: "nao_iniciado" as CaseStatus,
        legacyCaseId: findLegacyCaseIdForScdb(c),
      }));
      if (onBatchSetScdbStatus) {
        onBatchSetScdbStatus(updates);
      } else {
        for (const u of updates) {
          onSetScdbStatus(u.caseId, u.status, u.legacyCaseId);
        }
      }
    }
    setConfirmResetOpen(false);
  };

  const getSuggestedNewAlgPuzzle = (): CustomPuzzleId => {
    if (selectedModel !== CUSTOM_MODEL_ID && isCatalogPuzzleId(selectedModel)) {
      return selectedModel;
    }
    if (selectedModel === CUSTOM_MODEL_ID && customPuzzleFilter !== "ALL") {
      if (customPuzzleFilter.startsWith("OTHER:")) return "OTHER";
      if (isCatalogPuzzleId(customPuzzleFilter)) return customPuzzleFilter;
      if (customPuzzleFilter === "6x6" || customPuzzleFilter === "7x7") {
        return customPuzzleFilter;
      }
    }
    return "3x3";
  };

  const isExpandedListMode =
    flatView || searchQuery.trim() !== "" || statusFilter !== "ALL";

  const activeGroup = useMemo(
    () => groups.find((g) => g.id === activeGroupId) ?? null,
    [groups, activeGroupId]
  );

  const activeGroupItems = useMemo(() => {
    if (!activeGroup) return [];
    return activeGroup.cases
      .map((c) => resolvedByCaseId.get(c.id))
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [activeGroup, resolvedByCaseId]);

  const totalCount = setStats.ALL;
  const masteredPct =
    totalCount > 0 ? ((setStats.dominado / totalCount) * 100).toFixed(1) : "0.0";
  const reviewingPct =
    totalCount > 0 ? ((setStats.revisando / totalCount) * 100).toFixed(1) : "0.0";
  const learningPct =
    totalCount > 0 ? ((setStats.aprendendo / totalCount) * 100).toFixed(1) : "0.0";

  const displayedScdb = filteredScdbItems.slice(0, visibleLimit);

  // Group displayed expanded items by subgroup for clean headers
  const groupedExpandedItems = useMemo(() => {
    const map = new Map<string, typeof displayedScdb>();
    for (const item of displayedScdb) {
      const key = item.scdbCase.subgroup || "Geral";
      const list = map.get(key);
      if (list) list.push(item);
      else map.set(key, [item]);
    }
    return [...map.entries()];
  }, [displayedScdb]);

  const trainerCatalogItems = useMemo<TrainerCatalogItem[]>(() => {
    if (isViewingCustomView) {
      return activeCustomSource.map((c) => {
        const scdbCase = customCaseToScdbCase(c);
        return {
          scdbCase,
          legacyId: c.id,
          ignored: Boolean(scdbOverrides[scdbCase.id]?.ignored),
          resolved: {
            status: c.status,
            selectedAlg: c.selectedAlg,
            notes: c.notes,
            customVariants: c.customVariants ?? [],
            drillStats: c.drillStats,
            legacyCase: c,
            f2lCase: null,
          },
        };
      });
    }
    return [...resolvedByCaseId.values()].map((item) => ({
      ...item,
      ignored: Boolean(scdbOverrides[item.scdbCase.id]?.ignored),
    }));
  }, [
    isViewingCustomView,
    activeCustomSource,
    resolvedByCaseId,
    scdbOverrides,
  ]);

  const trainerSubgroups = useMemo(() => {
    const seen = new Set<string>();
    for (const item of trainerCatalogItems) {
      if (item.scdbCase.subgroup) seen.add(item.scdbCase.subgroup);
    }
    return [...seen];
  }, [trainerCatalogItems]);

  const activeTitle =
    selectedModel === CUSTOM_MODEL_ID
      ? "Meus Algoritmos Customizados"
      : effectiveSetId === CUSTOM_SET_ID
        ? `${activeModelMeta?.label ?? selectedModel} · Meus Customizados`
        : `${activeModelMeta?.label ?? selectedModel} · ${activeSetData?.label ?? effectiveSetId}`;

  const activePurpose =
    selectedModel === CUSTOM_MODEL_ID || effectiveSetId === CUSTOM_SET_ID
      ? "Algoritmos pessoais criados por você, salvos de forma privada neste dispositivo."
      : getSetPurposeDescription(
          activeModelMeta?.id ?? selectedModel,
          effectiveSetId,
          activeSetData?.label
        );

  const { coreSets, advancedSets } = useMemo(() => {
    if (!activeModelMeta || selectedModel === CUSTOM_MODEL_ID) {
      return { coreSets: [], advancedSets: [] };
    }
    const core = [];
    const advanced = [];
    for (const s of activeModelMeta.sets) {
      if (isAdvancedSet(activeModelMeta.id, s.id)) {
        advanced.push(s);
      } else {
        core.push(s);
      }
    }
    return { coreSets: core, advancedSets: advanced };
  }, [activeModelMeta, selectedModel]);

  return (
    <div className="space-y-5">
      {/* 1. Reference-Style Top Dashboard Header */}
      <section className="rounded-2xl border border-zinc-800/90 bg-[#0d0d10] p-5 shadow-lg">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Brand + Title */}
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-zinc-700 bg-zinc-900 p-1.5 shadow-md">
              <PuzzleBadgeSvg modelId={selectedModel} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-extrabold tracking-tight text-zinc-50">
                  {activeTitle}
                </h2>
                <span className="rounded-full bg-zinc-800 px-2.5 py-0.5 font-mono text-xs font-bold text-amber-300">
                  {totalCount} {totalCount === 1 ? "caso" : "casos"}
                </span>
                {manifest && !dedicatedPageMode && (
                  <Link
                    href={`/grimorio/${modelIdToSlug(selectedModel)}`}
                    className="inline-flex min-h-11 lg:min-h-7 items-center gap-1 rounded-full border border-sky-400/30 bg-sky-400/10 px-3 lg:px-2.5 py-1 lg:py-0.5 font-mono text-xs lg:text-[11px] font-semibold text-sky-300 transition hover:bg-sky-400/20"
                  >
                    <ExternalLink className="h-3.5 w-3.5 lg:h-3 lg:w-3" />
                    Página do cubo
                  </Link>
                )}
              </div>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-zinc-300">
                {activePurpose}
              </p>
            </div>
          </div>

          {/* Global Progress Bar + Action Buttons */}
          <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
            <div className="min-w-[250px] flex-1 rounded-xl border border-zinc-800 bg-zinc-950/90 px-4 py-2.5">
              <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
                <span className="text-zinc-400">Progresso Total</span>
                <div className="flex items-center gap-2 font-mono tabular-nums">
                  {setStats.aprendendo > 0 && (
                    <span className="hidden text-[11px] text-amber-400 sm:inline">
                      {setStats.aprendendo} aprendendo
                    </span>
                  )}
                  <span className="font-bold text-zinc-100">
                    {setStats.dominado} / {totalCount} ({masteredPct}%)
                  </span>
                </div>
              </div>
              <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-zinc-800">
                <div
                  className="h-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${masteredPct}%` }}
                />
                <div
                  className="h-full bg-sky-400 transition-all duration-300"
                  style={{ width: `${reviewingPct}%` }}
                />
                <div
                  className="h-full bg-amber-400 transition-all duration-300"
                  style={{ width: `${learningPct}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {activePreset && !isViewingCustomView && (
                <button
                  type="button"
                  onClick={handleApplyPreset}
                  title={activePreset.description}
                  className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-400/15 px-3 py-2 text-xs font-semibold text-amber-200 whitespace-nowrap transition hover:bg-amber-400/25"
                >
                  <Zap className="h-3.5 w-3.5 text-amber-400" />
                  {activePreset.label}
                </button>
              )}

              <button
                type="button"
                onClick={() => setConfirmResetOpen(true)}
                className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-300 whitespace-nowrap transition hover:border-rose-500/40 hover:text-rose-300"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>

              {studyQueueCases.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    openTrainerSubPage({
                      quickPreset: "study_queue",
                      subgroup: selectedCategory,
                    });
                  }}
                  className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-3.5 py-2 text-xs font-bold text-emerald-200 whitespace-nowrap transition hover:bg-emerald-500/25"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Revisar casos em estudo ({studyQueueCases.length})
                </button>
              )}

              {((!isViewingCustomView && filteredScdbItems.length > 0) ||
                (isViewingCustomView && filteredCustomCases.length > 0)) && (
                <button
                  type="button"
                  onClick={() => {
                    if (statusFilter === "STUDY_QUEUE") {
                      openTrainerSubPage({
                        quickPreset: "study_queue",
                        subgroup: selectedCategory,
                      });
                    } else if (statusFilter !== "ALL") {
                      openTrainerSubPage({
                        quickPreset: "custom",
                        statuses: [statusFilter],
                        subgroup: selectedCategory,
                      });
                    } else {
                      openTrainerSubPage({
                        quickPreset: "all",
                        subgroup: selectedCategory,
                      });
                    }
                  }}
                  className={`inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold whitespace-nowrap transition ${
                    studyQueueCases.length > 0
                      ? "border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-zinc-600 hover:text-white"
                      : "border-emerald-400/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25"
                  }`}
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  {selectedCategory || statusFilter !== "ALL" || searchQuery.trim()
                    ? "Treinar filtro"
                    : "Treinar conjunto"}{" "}
                  (
                  {isViewingCustomView
                    ? filteredCustomCases.length
                    : filteredScdbItems.length}
                  )
                </button>
              )}

              <button
                type="button"
                onClick={() => onOpenNewAlgModal(getSuggestedNewAlgPuzzle())}
                className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-zinc-950 whitespace-nowrap shadow-sm transition hover:bg-amber-300"
              >
                <Plus className="h-4 w-4" />
                Novo Algoritmo
              </button>
            </div>
          </div>
        </div>

        {/* Subpage Switcher: Algoritmos vs Treino */}
        <div
          role="tablist"
          aria-label="Subpáginas do Grimório"
          className="mt-4 flex flex-wrap items-center gap-2 border-t border-zinc-800/80 pt-3.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subPage === "algorithms"}
            onClick={() => setSubPage("algorithms")}
            className={`inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border px-4 py-1.5 text-xs font-bold whitespace-nowrap transition ${
              subPage === "algorithms"
                ? "border-amber-400 bg-amber-400 text-zinc-950 shadow-sm"
                : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700 hover:text-white"
            }`}
          >
            <List className="h-3.5 w-3.5" />
            Algoritmos ({totalCount})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subPage === "trainer"}
            onClick={() => setSubPage("trainer")}
            className={`inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border px-4 py-1.5 text-xs font-bold whitespace-nowrap transition ${
              subPage === "trainer"
                ? "border-emerald-400 bg-emerald-400 text-zinc-950 shadow-sm"
                : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700 hover:text-white"
            }`}
          >
            <Timer className="h-3.5 w-3.5" />
            Treino
          </button>
        </div>

        {/* Model Selector Pills */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-zinc-800/80 pt-3.5">
          {manifest?.models.map((m) => {
            const active = selectedModel === m.id;
            const slug = modelIdToSlug(m.id);
            if (dedicatedPageMode) {
              return (
                <Link
                  key={m.id}
                  href={`/grimorio/${slug}`}
                  className={`inline-flex min-h-11 lg:min-h-8 items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-bold tabular-nums transition ${
                    active
                      ? "border-amber-400 bg-amber-400 text-zinc-950 shadow-sm"
                      : "border-zinc-800 bg-zinc-900/70 text-zinc-300 hover:border-zinc-700 hover:text-white"
                  }`}
                >
                  {m.label}{" "}
                  <span className={active ? "text-zinc-800" : "text-zinc-500"}>
                    ({m.totalCases})
                  </span>
                </Link>
              );
            }
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => handleModelSwitch(m.id)}
                className={`inline-flex min-h-11 lg:min-h-8 cursor-pointer items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-bold tabular-nums transition ${
                  active
                    ? "border-amber-400 bg-amber-400 text-zinc-950 shadow-sm"
                    : "border-zinc-800 bg-zinc-900/70 text-zinc-300 hover:border-zinc-700 hover:text-white"
                }`}
              >
                {m.label}{" "}
                <span className={active ? "text-zinc-800" : "text-zinc-500"}>
                  ({m.totalCases})
                </span>
              </button>
            );
          })}

          {dedicatedPageMode ? (
            <Link
              href="/grimorio/custom"
              className={`inline-flex min-h-11 lg:min-h-8 items-center rounded-xl border px-3 py-1.5 text-xs font-bold tabular-nums transition ${
                selectedModel === CUSTOM_MODEL_ID
                  ? "border-sky-400 bg-sky-500 text-zinc-950 shadow-sm"
                  : "border-zinc-800 bg-zinc-900/70 text-sky-300 hover:border-sky-500/40"
              }`}
            >
              Meus Customizados ({customCases.length})
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => handleModelSwitch(CUSTOM_MODEL_ID)}
              className={`inline-flex min-h-11 lg:min-h-8 cursor-pointer items-center rounded-xl border px-3 py-1.5 text-xs font-bold tabular-nums transition ${
                selectedModel === CUSTOM_MODEL_ID
                  ? "border-sky-400 bg-sky-500 text-zinc-950 shadow-sm"
                  : "border-zinc-800 bg-zinc-900/70 text-sky-300 hover:border-sky-500/40"
              }`}
            >
              Meus Customizados ({customCases.length})
            </button>
          )}
        </div>

        {/* Set Pills for Active Model (Progressive Disclosure for 3x3) */}
        {activeModelMeta && selectedModel !== CUSTOM_MODEL_ID && (
          <div className="mt-3 space-y-2 border-t border-zinc-800/80 pt-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {coreSets.map((s) => {
                const active = effectiveSetId === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleSetSwitch(s.id)}
                    className={`min-h-11 lg:min-h-8 cursor-pointer rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold tabular-nums whitespace-nowrap transition ${
                      active
                        ? "border-sky-400/70 bg-sky-400/15 text-sky-200"
                        : "border-zinc-800 bg-zinc-900/50 text-zinc-300 hover:border-zinc-700 hover:text-white"
                    }`}
                  >
                    {s.label}{" "}
                    <span className="text-zinc-500">({s.caseCount})</span>
                  </button>
                );
              })}

              {selectedModel === "3x3" && onOpenF2lTab && (
                <button
                  type="button"
                  onClick={onOpenF2lTab}
                  title="Abrir a aba F2L (41) com os 4 slots (FR, FL, BR, BL)"
                  className="inline-flex min-h-11 lg:min-h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-amber-400/35 bg-amber-400/10 px-2.5 py-1.5 text-xs font-semibold text-amber-200 whitespace-nowrap transition hover:bg-amber-400/20"
                >
                  <Boxes className="h-3.5 w-3.5 text-amber-400" />
                  Abrir F2L 4 Slots →
                </button>
              )}

              <button
                type="button"
                onClick={() => handleSetSwitch(CUSTOM_SET_ID)}
                className={`min-h-11 lg:min-h-8 cursor-pointer rounded-lg border px-2.5 py-1.5 font-mono text-xs font-semibold tabular-nums whitespace-nowrap transition ${
                  effectiveSetId === CUSTOM_SET_ID
                    ? "border-sky-400/80 bg-sky-500/20 text-sky-100"
                    : "border-zinc-800 bg-zinc-900/50 text-zinc-300 hover:border-sky-500/40 hover:text-sky-200"
                }`}
              >
                Meus Customizados{" "}
                <span className="text-zinc-500">
                  ({(customCasesByModel.get(activeModelMeta.id) ?? []).length})
                </span>
              </button>

              {advancedSets.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowAdvancedSets((v) => !v)}
                  aria-expanded={showAdvancedSets}
                  className={`inline-flex min-h-11 lg:min-h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
                    showAdvancedSets || isAdvancedSet(activeModelMeta.id, effectiveSetId)
                      ? "border-zinc-600 bg-zinc-800 text-zinc-100"
                      : "border-dashed border-zinc-700 bg-zinc-950 text-zinc-400 hover:border-zinc-500 hover:text-zinc-200"
                  }`}
                >
                  {showAdvancedSets ? (
                    <>
                      <ChevronUp className="h-3.5 w-3.5" />
                      Ocultar Avançados
                    </>
                  ) : (
                    <>
                      <ChevronDown className="h-3.5 w-3.5" />
                      + Conjuntos Avançados ({advancedSets.length})
                    </>
                  )}
                </button>
              )}
            </div>

            {advancedSets.length > 0 && showAdvancedSets && (
              <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/70 p-2.5">
                <p className="mb-2 text-[11px] font-medium text-zinc-400">
                  Conjuntos opcionais para quem já domina F2L, OLL e PLL:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {advancedSets.map((s) => {
                    const active = effectiveSetId === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => handleSetSwitch(s.id)}
                        title={getSetPurposeDescription(activeModelMeta.id, s.id, s.label)}
                        className={`cursor-pointer rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold tabular-nums transition ${
                          active
                            ? "border-sky-400/70 bg-sky-400/15 text-sky-200"
                            : "border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                        }`}
                      >
                        {s.label}{" "}
                        <span className="text-zinc-500">({s.caseCount})</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Category Breakdown Strip (Mirrors "Main Feature Categories" in Reference HTML) */}
        {!isViewingCustomView && categories.length > 0 && (
          <div className="mt-3.5 border-t border-zinc-800/80 pt-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                Categorias Principais (Clique para filtrar)
              </span>
              {selectedCategory && (
                <button
                  type="button"
                  onClick={() => setSelectedCategory(null)}
                  className="cursor-pointer text-xs font-semibold text-sky-400 hover:text-sky-300"
                >
                  Mostrar todas
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-9">
              {categories.map((cat) => {
                const catCases = groups
                  .filter((g) => g.category === cat.id)
                  .flatMap((g) => g.cases);
                const catTotal = catCases.length;
                const catLearned = catCases.filter(
                  (c) => getScdbStatus(c) === "dominado"
                ).length;
                const isComplete = catTotal > 0 && catLearned === catTotal;
                const isSelected = selectedCategory === cat.id;

                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() =>
                      setSelectedCategory(isSelected ? null : cat.id)
                    }
                    className={`flex min-h-11 cursor-pointer flex-col justify-between rounded-xl border px-2.5 py-2 lg:py-1.5 text-left text-xs transition ${
                      isSelected
                        ? "border-amber-400 bg-amber-400 text-zinc-950 shadow-sm"
                        : isComplete
                          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-100 hover:bg-emerald-500/20"
                          : "border-zinc-800 bg-zinc-900/70 text-zinc-200 hover:border-zinc-700 hover:bg-zinc-900"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-1">
                      <span className="truncate font-bold">{cat.name}</span>
                      <span
                        className={`shrink-0 rounded px-1.5 py-0.2 font-mono text-[10px] font-bold tabular-nums ${
                          isSelected
                            ? "bg-zinc-950 text-amber-300"
                            : isComplete
                              ? "bg-emerald-500/25 text-emerald-300"
                              : "bg-zinc-800 text-zinc-300"
                        }`}
                      >
                        {catLearned}/{catTotal}
                      </span>
                    </div>
                    <span
                      className={`mt-0.5 truncate text-[10px] ${
                        isSelected ? "text-zinc-800" : "text-zinc-500"
                      }`}
                    >
                      {cat.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Subpage: Dedicated J Perm Style Algorithm Trainer */}
      {subPage === "trainer" && !loadingSet && (
        <GrimoireAlgTrainerView
          key={`${selectedModel}:${effectiveSetId}:${trainerLaunchPreset.key}`}
          items={trainerCatalogItems}
          setLabel={activeTitle}
          subgroups={trainerSubgroups}
          initialStatuses={trainerLaunchPreset.statuses}
          initialSubgroup={trainerLaunchPreset.subgroup}
          initialQuickPreset={trainerLaunchPreset.quickPreset}
          prefs={trainerPrefs}
          targetProfile={targetProfile}
          onUpdatePrefs={handleUpdateTrainerPrefs}
          onSetStatus={onSetScdbStatus}
          onToggleIgnored={handleToggleScdbIgnored}
          onRecordAttempt={(
            caseId,
            timeMs,
            legacyCaseId,
            quality,
            currentStatus,
            suggestedTargetMs,
            skipAutoPromote
          ) => {
            if (onRecordScdbAttempt) {
              onRecordScdbAttempt(
                caseId,
                timeMs,
                legacyCaseId,
                quality,
                currentStatus,
                suggestedTargetMs,
                skipAutoPromote
              );
            }
          }}
          onRestoreSnapshot={(caseId, prevStatus, prevStats, legacyCaseId) => {
            onRestoreScdbSnapshot?.(caseId, prevStatus, prevStats, legacyCaseId);
          }}
          onOpenDetail={onSelectScdbCase}
          onBackToCatalog={() => setSubPage("algorithms")}
        />
      )}

      {/* 2. Search & Status Filter Toolbar (Algorithms Subpage) */}
      {subPage === "algorithms" && (
      <section className="flex flex-col items-stretch justify-between gap-3 rounded-2xl border border-zinc-800/80 bg-zinc-950/80 p-3.5 sm:p-4 lg:flex-row lg:items-center">
        {/* Search Input */}
        <div className="relative flex-1 lg:max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setVisibleLimit(PAGE_SIZE);
            }}
            placeholder="Buscar conjunto, caso, subgrupo ou movimento (R U R')..."
            className="min-h-11 lg:min-h-9 w-full rounded-xl border border-zinc-800 bg-zinc-900 py-2 pl-10 pr-9 text-base lg:text-sm text-zinc-100 placeholder-zinc-500 focus:border-amber-400 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer p-1 text-zinc-500 hover:text-zinc-200"
              aria-label="Limpar busca"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Status Filter Pills + Expand Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
          {selectedModel === CUSTOM_MODEL_ID &&
            availableCustomPuzzles.length > 0 && (
              <select
                value={customPuzzleFilter}
                onChange={(e) => setCustomPuzzleFilter(e.target.value)}
                aria-label="Filtrar por cubo"
                className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 focus:border-amber-400 focus:outline-none"
              >
                <option value="ALL">
                  Todos os cubos ({availableCustomPuzzles.length})
                </option>
                {availableCustomPuzzles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label} ({p.count})
                  </option>
                ))}
              </select>
            )}

          <div
            className="inline-flex flex-wrap rounded-xl border border-zinc-800 bg-zinc-900 p-1"
            role="group"
          >
            {(
              [
                { key: "ALL" as const, label: "Todos" },
                ...(studyQueueCases.length > 0
                  ? [
                      {
                        key: "STUDY_QUEUE" as const,
                        label:
                          overdueCount > 0
                            ? `Revisar (${studyQueueCases.length})`
                            : `Em estudo (${studyQueueCases.length})`,
                      },
                    ]
                  : []),
                { key: "dominado" as const, label: "Dominado" },
                { key: "revisando" as const, label: "Revisando" },
                { key: "aprendendo" as const, label: "Aprendendo" },
                { key: "nao_iniciado" as const, label: "Não iniciado" },
              ] as const
            ).map(({ key, label }) => {
              const active = statusFilter === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setStatusFilter(key);
                    setVisibleLimit(PAGE_SIZE);
                  }}
                  className={`min-h-11 lg:min-h-8 cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition ${
                    active
                      ? "bg-amber-400 text-zinc-950 shadow-sm"
                      : "text-zinc-400 hover:text-zinc-100"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {!isViewingCustomView && (
            <button
              type="button"
              onClick={() => setFlatView((v) => !v)}
              className={`inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold whitespace-nowrap transition ${
                flatView
                  ? "border-amber-400/60 bg-amber-400/15 text-amber-200"
                  : "border-zinc-800 bg-zinc-900 text-zinc-200 hover:border-zinc-700"
              }`}
            >
              {flatView ? (
                <>
                  <LayoutGrid className="h-4 w-4" />
                  Grade de Grupos
                </>
              ) : (
                <>
                  <List className="h-4 w-4" />
                  Expandir Todos os Casos
                </>
              )}
            </button>
          )}
        </div>
      </section>
      )}

      {/* Display / Ordering Toggles (Algorithms Subpage) */}
      {subPage === "algorithms" && !isViewingCustomView && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {(
            [
              {
                key: "moveLearningUp" as const,
                label: "Aprendendo no topo",
                checked: trainerPrefs.moveLearningUp,
                expandOnEnable: true,
              },
              {
                key: "moveMasteredDown" as const,
                label: "Dominados no fim",
                checked: trainerPrefs.moveMasteredDown,
                expandOnEnable: true,
              },
              {
                key: "highlightTriggers" as const,
                label: "Destacar triggers",
                checked: trainerPrefs.highlightTriggers,
                expandOnEnable: false,
              },
              {
                key: "includeIgnored" as const,
                label: "Mostrar ignorados",
                checked: trainerPrefs.includeIgnored,
                expandOnEnable: false,
              },
            ] as const
          ).map((toggle) => (
            <button
              key={toggle.key}
              type="button"
              role="checkbox"
              aria-checked={toggle.checked}
              onClick={() => {
                const next = !toggle.checked;
                handleUpdateTrainerPrefs({ [toggle.key]: next });
                if (toggle.expandOnEnable && next) setFlatView(true);
              }}
              className={`inline-flex min-h-11 lg:min-h-8 cursor-pointer items-center gap-2 rounded-xl border px-3 py-1.5 font-semibold whitespace-nowrap transition ${
                toggle.checked
                  ? "border-amber-400/60 bg-amber-400/15 text-amber-200"
                  : "border-zinc-800 bg-zinc-950/70 text-zinc-300 hover:border-zinc-700 hover:text-zinc-100"
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${
                  toggle.checked ? "bg-amber-400" : "bg-zinc-600"
                }`}
              />
              {toggle.label}
            </button>
          ))}
        </div>
      )}

      {/* Error / Loading states */}
      {(manifestError || setError) && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs text-rose-200">
          {manifestError || setError}
        </div>
      )}

      {!isViewingCustomView && loadingSet && (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-950/60 py-14 text-xs text-zinc-400">
          <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
          Carregando conjunto {selectedModel}/{effectiveSetId}...
        </div>
      )}

      {/* 3. Custom Cases View */}
      {subPage === "algorithms" && isViewingCustomView &&
        (filteredCustomCases.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-950/60 py-14 text-center">
            <p className="text-sm font-medium text-zinc-300">
              {activeCustomSource.length === 0
                ? selectedModel === CUSTOM_MODEL_ID
                  ? "Você ainda não cadastrou nenhum algoritmo customizado."
                  : `Você ainda não cadastrou algoritmos customizados para ${activeModelMeta?.label ?? selectedModel}.`
                : "Nenhum caso encontrado com os filtros atuais."}
            </p>
            {activeCustomSource.length === 0 && (
              <button
                type="button"
                onClick={() => onOpenNewAlgModal(getSuggestedNewAlgPuzzle())}
                className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-amber-300"
              >
                <Plus className="h-3.5 w-3.5" />
                Adicionar Algoritmo
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-3.5 md:grid-cols-2">
            {filteredCustomCases.map((cfopCase) => {
              const isCopied = copiedId === cfopCase.id;
              const casePuzzle = resolveCasePuzzle(cfopCase);
              const casePuzzleShort = getPuzzleShortLabel(
                casePuzzle,
                cfopCase.customPuzzleName
              );
              const reviewSignal = getCaseReviewSignal(
                cfopCase.status,
                cfopCase.drillStats
              );
              return (
                <article
                  key={cfopCase.id}
                  onClick={() => onSelectCase(cfopCase)}
                  className="group flex cursor-pointer flex-col justify-between gap-3 rounded-2xl border border-zinc-800/90 bg-[#101014] p-4 transition hover:border-zinc-700 hover:bg-[#131318]"
                >
                  <div className="flex items-start gap-4">
                    <CaseDiagram cfopCase={cfopCase} size={76} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="text-base font-bold text-zinc-50">
                            {cfopCase.code}
                          </h3>
                          <span className="rounded-md border border-sky-400/35 bg-sky-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-200">
                            {casePuzzleShort}
                          </span>
                          <span className="rounded-md border border-amber-400/35 bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-200">
                            {cfopCase.stage}
                          </span>
                          {reviewSignal.needsReview && reviewSignal.label && (
                            <span
                              className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold whitespace-nowrap ${
                                reviewSignal.reason === "fail_streak"
                                  ? "border-rose-400/40 bg-rose-500/15 text-rose-200"
                                  : "border-amber-400/40 bg-amber-500/15 text-amber-200"
                              }`}
                            >
                              {reviewSignal.label}
                            </span>
                          )}
                        </div>
                        {cfopCase.drillStats.attempts > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5 font-mono text-[11px] text-zinc-400">
                            <Timer className="h-3 w-3 text-amber-400" />
                            {formatTimeMs(cfopCase.drillStats.avgMs)}
                          </span>
                        )}
                      </div>
                      <div className="mt-2 flex items-center gap-2 rounded-xl border border-zinc-800/90 bg-zinc-950 px-3 py-2">
                        <code className="min-w-0 flex-1 break-words font-mono text-xs font-medium text-amber-200">
                          {cfopCase.selectedAlg}
                        </code>
                        <button
                          type="button"
                          onClick={(e) =>
                            handleCopyAlg(e, cfopCase.id, cfopCase.selectedAlg)
                          }
                          className="shrink-0 cursor-pointer rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 hover:text-white"
                        >
                          {isCopied ? (
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800/70 pt-3">
                    <StatusPills
                      value={cfopCase.status}
                      onChange={(next) => onSetStatus(cfopCase.id, next)}
                      compact
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectCase(cfopCase);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-700/80 bg-zinc-900 px-2.5 py-1 text-xs font-medium text-zinc-200 hover:border-amber-400/60"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                      Editar
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        ))}

      {/* 4. SpeedCubeDB 4-Column Subgroup Grid (Default Reference View) */}
      {subPage === "algorithms" &&
        !isViewingCustomView &&
        !loadingSet &&
        !setError &&
        !isExpandedListMode &&
        (filteredGroups.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-950/60 py-14 text-center text-sm text-zinc-400">
            Nenhum grupo encontrado neste filtro.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {filteredGroups.map((grp) => (
              <GrimoireGroupCard
                key={grp.id}
                group={grp}
                getStatus={getScdbStatus}
                getReviewNeeded={getScdbReviewNeeded}
                onOpenGroup={(g) => setActiveGroupId(g.id)}
                onToggleGroupLearned={handleToggleGroupLearned}
              />
            ))}
          </div>
        ))}

      {/* 5. SpeedCubeDB Expanded / Search Flat List (with SVG diagrams for every case) */}
      {subPage === "algorithms" &&
        !isViewingCustomView &&
        !loadingSet &&
        !setError &&
        isExpandedListMode &&
        (displayedScdb.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-950/60 py-14 text-center">
            <p className="text-sm font-medium text-zinc-300">
              Nenhum caso encontrado com os filtros atuais.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory(null);
                setStatusFilter("ALL");
              }}
              className="mt-4 cursor-pointer rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-amber-300"
            >
              Limpar Filtros
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {groupedExpandedItems.map(([subgroupName, items]) => {
              const first = items[0]?.scdbCase;
              return (
                <div
                  key={subgroupName}
                  className="overflow-hidden rounded-2xl border border-zinc-800/90 bg-[#101014]"
                >
                  <div className="flex items-center justify-between gap-3 border-b border-zinc-800/80 bg-zinc-950/80 px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-8 min-w-[32px] items-center justify-center rounded-lg bg-amber-400 px-2 font-mono text-xs font-extrabold text-zinc-950">
                        {items.length}
                      </span>
                      <div>
                        <h3 className="text-sm font-bold text-zinc-100">
                          {subgroupName}
                        </h3>
                        <span className="text-xs text-zinc-500">
                          {activeModelMeta?.label} · {activeSetData?.label}
                        </span>
                      </div>
                    </div>
                    {first && (
                      <MultiPuzzleDiagram
                        visual={first.visual}
                        code={first.code}
                        model={first.model}
                        setId={first.setId}
                        setup={first.setup}
                        standardAlg={first.standardAlg}
                        size={38}
                      />
                    )}
                  </div>

                  <div className="space-y-2.5 p-3 sm:p-4">
                    {items.map(({ scdbCase, legacyId, resolved }) => (
                      <GrimoireCaseRow
                        key={scdbCase.id}
                        scdbCase={scdbCase}
                        legacyId={legacyId}
                        resolved={resolved}
                        isCopied={copiedId === scdbCase.id}
                        ignored={Boolean(scdbOverrides[scdbCase.id]?.ignored)}
                        highlightTriggers={trainerPrefs.highlightTriggers}
                        onCycleStatus={onSetScdbStatus}
                        onToggleIgnored={handleToggleScdbIgnored}
                        onSavePersonalAlg={(caseId, nextAlg, legId) =>
                          onUpdateScdbOverride?.(
                            caseId,
                            { selectedAlg: nextAlg },
                            legId
                          )
                        }
                        onCopyAlg={handleCopyAlg}
                        onOpenDetail={onSelectScdbCase}
                      />
                    ))}
                  </div>
                </div>
              );
            })}

            {filteredScdbItems.length > displayedScdb.length && (
              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={() => setVisibleLimit((v) => v + PAGE_SIZE)}
                  className="cursor-pointer rounded-xl border border-zinc-700 bg-zinc-900 px-5 py-2.5 text-xs font-bold text-zinc-100 transition hover:border-amber-400/60 hover:text-amber-200"
                >
                  Carregar mais (+
                  {Math.min(
                    PAGE_SIZE,
                    filteredScdbItems.length - displayedScdb.length
                  )}
                  ) · Exibindo {displayedScdb.length} de{" "}
                  {filteredScdbItems.length}
                </button>
              </div>
            )}
          </div>
        ))}

      {/* Group Modal */}
      <GrimoireGroupModal
        group={activeGroup}
        items={activeGroupItems}
        copiedId={copiedId}
        onClose={() => setActiveGroupId(null)}
        onToggleGroupLearned={handleToggleGroupLearned}
        onCycleStatus={onSetScdbStatus}
        onSavePersonalAlg={(caseId, nextAlg, legId) =>
          onUpdateScdbOverride?.(caseId, { selectedAlg: nextAlg }, legId)
        }
        onCopyAlg={handleCopyAlg}
        onOpenDetail={onSelectScdbCase}
      />

      {/* Reset Confirmation Modal */}
      {confirmResetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
          onClick={() => setConfirmResetOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-zinc-800 bg-[#0d0d10] p-5 shadow-2xl"
          >
            <div className="flex items-center gap-2.5 text-rose-300">
              <AlertTriangle className="h-5 w-5" />
              <h3 className="text-base font-bold text-zinc-50">
                Resetar progresso deste conjunto?
              </h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-zinc-400">
              Todos os casos de <strong>{activeTitle}</strong> voltarão para{" "}
              <strong>Não iniciado</strong>. Seus algoritmos pessoais e notas
              serão mantidos.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="cursor-pointer rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2 text-xs font-semibold text-zinc-300 hover:text-white"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmResetSet}
                className="cursor-pointer rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500"
              >
                Confirmar Reset
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Optional Footer Attribution */}
      {selectedModel === "Megaminx" && effectiveSetId === "MegaminxPLL" && (
        <footer className="rounded-xl border border-zinc-800/70 bg-zinc-950/60 px-4 py-3 text-center text-[11px] text-zinc-500">
          Sistema de reconhecimento por blocos de{" "}
          <strong className="text-zinc-300">James Macdiarmid</strong> · Layout
          A–Z inspirado na folha de referência de{" "}
          <strong className="text-zinc-300">Raúl Low Beattie</strong>
        </footer>
      )}
    </div>
  );
}
