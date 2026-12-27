import { INITIAL_CFOP_CASES } from "@/data/cfopData";
import { INITIAL_F2L_CASES } from "@/data/f2lData";
import { isValidScrambleTypeId } from "@/lib/wcaEvents";
import type {
  CaseStage,
  CaseStatus,
  CfopCase,
  CustomPuzzleId,
  CustomVariant,
  F2lCase,
  F2lSlot,
  F2lVariant,
  MetronomeSettings,
  SavedUserReconstruction,
  ScdbCaseOverride,
  ScdbVisual,
  SideBars,
  TimerSession,
  TimerSolve,
  TrainingCurriculumState,
  TrainingSession,
  TwoSidedPllCaseStat,
} from "@/types/cfop";

export const STORAGE_KEY = "cfop_sub5_lab_v1";
export const IDB_CATALOG_KEY = "catalog_state_v1";
export const IDB_TIMER_KEY = "timer_state_v1";

export const DEFAULT_TRAINING_CURRICULUM: TrainingCurriculumState = {
  activeWeek: 1,
  targetProfile: "sub20",
  styleTrack: "hybrid",
  levelConfigured: false,
  splits: {
    totalMs: 18500,
    crossMs: 2200,
    f2lPair1Ms: 2400,
    f2lPairs234Ms: 7200,
    ollMs: 3200,
    pllMs: 3500,
    estimatedStm: 66,
  },
  completedBlocks: {},
};

export const DEFAULT_METRONOME_SETTINGS: MetronomeSettings = {
  bpm: 120,
  accentEvery4: true,
  soundType: "click",
  volume: 0.75,
  rampEnabled: false,
  rampStep: 5,
  rampEveryClean: 5,
  syncWithTimer: true,
};

export interface CatalogPersistedState {
  version: number;
  cases: CfopCase[];
  f2lCases?: F2lCase[];
  activeF2lSlot?: F2lSlot;
  sessions: TrainingSession[];
  scdbOverrides?: Record<string, ScdbCaseOverride>;
  trainingCurriculum?: TrainingCurriculumState;
  twoSidedPllStats?: Record<string, TwoSidedPllCaseStat>;
  metronomeSettings?: MetronomeSettings;
  customReconstructions?: SavedUserReconstruction[];
}

export interface TimerPersistedState {
  version: number;
  timerSessions: TimerSession[];
  activeTimerSessionId: string;
}

export interface PersistedState {
  version: number;
  cases: CfopCase[];
  f2lCases?: F2lCase[];
  activeF2lSlot?: F2lSlot;
  timerSessions?: TimerSession[];
  activeTimerSessionId?: string;
  sessions: TrainingSession[];
  scdbOverrides?: Record<string, ScdbCaseOverride>;
  trainingCurriculum?: TrainingCurriculumState;
  twoSidedPllStats?: Record<string, TwoSidedPllCaseStat>;
  metronomeSettings?: MetronomeSettings;
  customReconstructions?: SavedUserReconstruction[];
}

export interface NewCustomCaseInput {
  code: string;
  puzzle?: CustomPuzzleId;
  customPuzzleName?: string;
  stage: CaseStage;
  category: string;
  selectedAlg: string;
  notes: string;
  status: CaseStatus;
  topGrid: boolean[];
  sideBars: SideBars;
  hideDiagram: boolean;
  autoDiagram?: boolean;
  customVisual?: ScdbVisual;
}

export const SEED_IDS = new Set(INITIAL_CFOP_CASES.map((c) => c.id));
export const VALID_SLOTS = new Set<F2lSlot>(["FR", "FL", "BR", "BL"]);

export function createDefaultTimerSession(): TimerSession {
  return {
    id: "timer-main",
    name: "Sessão 1",
    scrambleType: "333",
    createdAt: "2026-01-01T00:00:00.000Z",
    solves: [],
  };
}

export function sanitizeTimerSessions(raw: unknown): TimerSession[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return [createDefaultTimerSession()];
  }
  const cleaned: TimerSession[] = raw
    .filter(
      (s): s is TimerSession =>
        Boolean(s) &&
        typeof (s as TimerSession).id === "string" &&
        typeof (s as TimerSession).name === "string"
    )
    .map((s) => ({
      id: s.id,
      name: s.name || "Sessão 1",
      scrambleType: isValidScrambleTypeId(s.scrambleType)
        ? s.scrambleType
        : "333",
      createdAt:
        typeof s.createdAt === "string"
          ? s.createdAt
          : "2026-01-01T00:00:00.000Z",
      solves: Array.isArray(s.solves)
        ? s.solves
            .filter(
              (sv): sv is TimerSolve =>
                Boolean(sv) &&
                typeof sv.id === "string" &&
                typeof sv.timeMs === "number" &&
                typeof sv.scramble === "string"
            )
            .map((sv) => ({
              ...sv,
              splits: Array.isArray(sv.splits)
                ? sv.splits.filter(
                    (sp) =>
                      Boolean(sp) &&
                      typeof sp.label === "string" &&
                      typeof sp.timeMs === "number" &&
                      typeof sp.scramble === "string"
                  )
                : undefined,
            }))
        : [],
    }));
  return cleaned.length > 0 ? cleaned : [createDefaultTimerSession()];
}

export function sanitizeCustomVariants(
  variants: unknown
): CustomVariant[] | undefined {
  if (!Array.isArray(variants) || variants.length === 0) return undefined;
  const cleaned = variants.filter(
    (v): v is CustomVariant =>
      Boolean(v) &&
      typeof (v as CustomVariant).id === "string" &&
      typeof (v as CustomVariant).label === "string" &&
      typeof (v as CustomVariant).alg === "string"
  );
  return cleaned.length > 0 ? cleaned : undefined;
}

export function sanitizeF2lVariants(variants: unknown): F2lVariant[] | undefined {
  if (!Array.isArray(variants) || variants.length === 0) return undefined;
  const cleaned = variants.filter(
    (v): v is F2lVariant =>
      Boolean(v) &&
      typeof (v as F2lVariant).id === "string" &&
      typeof (v as F2lVariant).label === "string" &&
      typeof (v as F2lVariant).alg === "string" &&
      ((v as F2lVariant).slot === "AUTO" ||
        VALID_SLOTS.has((v as F2lVariant).slot as F2lSlot))
  );
  return cleaned.length > 0 ? cleaned : undefined;
}

export function mergeWithSeedCases(
  storedCases: CfopCase[] | undefined,
  extraCustomCases?: CfopCase[]
): CfopCase[] {
  const incoming = [
    ...(Array.isArray(storedCases) ? storedCases : []),
    ...(Array.isArray(extraCustomCases) ? extraCustomCases : []),
  ];

  if (incoming.length === 0) {
    return INITIAL_CFOP_CASES;
  }

  const byId = new Map<string, CfopCase>();
  for (const c of incoming) {
    if (c && typeof c.id === "string") {
      byId.set(c.id, c);
    }
  }

  const mergedSeeds = INITIAL_CFOP_CASES.map((seed) => {
    const existing = byId.get(seed.id);
    if (!existing) return seed;
    return {
      ...seed,
      selectedAlg: existing.selectedAlg || seed.selectedAlg,
      notes: typeof existing.notes === "string" ? existing.notes : seed.notes,
      status: existing.status || seed.status,
      drillStats: existing.drillStats ?? seed.drillStats,
      customVariants: sanitizeCustomVariants(existing.customVariants),
    };
  });

  const customCases: CfopCase[] = [];
  for (const c of byId.values()) {
    if (c.isCustomCase || !SEED_IDS.has(c.id)) {
      customCases.push({
        ...c,
        isCustomCase: true,
        popularAlgs: Array.isArray(c.popularAlgs) ? c.popularAlgs : [],
        pllArrows: Array.isArray(c.pllArrows) ? c.pllArrows : [],
        topGrid:
          Array.isArray(c.topGrid) && c.topGrid.length === 9
            ? c.topGrid
            : Array(9).fill(false),
        sideBars: c.sideBars ?? {
          top: [false, false, false],
          right: [false, false, false],
          bottom: [false, false, false],
          left: [false, false, false],
        },
        customVariants: sanitizeCustomVariants(c.customVariants),
        drillStats: c.drillStats ?? { attempts: 0, bestMs: null, avgMs: null },
      });
    }
  }

  return [...mergedSeeds, ...customCases];
}

export function mergeWithSeedF2lCases(
  storedF2lCases: F2lCase[] | undefined
): F2lCase[] {
  if (!Array.isArray(storedF2lCases) || storedF2lCases.length === 0) {
    return INITIAL_F2L_CASES;
  }
  const byId = new Map(storedF2lCases.map((c) => [c.id, c]));
  return INITIAL_F2L_CASES.map((seed) => {
    const existing = byId.get(seed.id);
    if (!existing) return seed;
    return {
      ...seed,
      selectedAlg: existing.selectedAlg || seed.selectedAlg,
      intuitiveNote:
        typeof existing.intuitiveNote === "string"
          ? existing.intuitiveNote
          : seed.intuitiveNote,
      slotOverrides:
        existing.slotOverrides && typeof existing.slotOverrides === "object"
          ? existing.slotOverrides
          : undefined,
      customVariants: sanitizeF2lVariants(existing.customVariants),
      notes: typeof existing.notes === "string" ? existing.notes : seed.notes,
      status: existing.status || seed.status,
      drillStats: existing.drillStats ?? seed.drillStats,
    };
  });
}
