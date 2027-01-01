export type CustomPuzzleId =
  | "3x3"
  | "2x2"
  | "4x4"
  | "5x5"
  | "6x6"
  | "7x7"
  | "Megaminx"
  | "Pyraminx"
  | "Skewb"
  | "SQ1"
  | "OTHER";

export type CaseStage =
  | "OLL"
  | "PLL"
  | "F2L"
  | "COLL"
  | "WV"
  | "ZBLL"
  | "CUSTOM"
  | (string & {});

export type CaseStatus =
  | "nao_iniciado"
  | "aprendendo"
  | "revisando"
  | "dominado";

export interface SideBars {
  top: [boolean, boolean, boolean];
  right: [boolean, boolean, boolean];
  bottom: [boolean, boolean, boolean];
  left: [boolean, boolean, boolean];
}

export interface DrillStats {
  attempts: number;
  bestMs: number | null;
  avgMs: number | null;
  lastPracticedAt?: string;
  cleanStreak?: number;
  failStreak?: number;
  targetExecMs?: number;
}

export interface CustomVariant {
  id: string;
  label: string;
  alg: string;
}

export interface CfopCase {
  id: string;
  code: string;
  stage: CaseStage;
  category: string;
  topGrid: boolean[]; // length 9, row-major 0..8 (0=ULB, 1=UB, 2=URB, 3=UL, 4=U, 5=UR, 6=ULF, 7=UF, 8=URF)
  sideBars: SideBars;
  pllArrows: [number, number][];
  popularAlgs: string[];
  customVariants?: CustomVariant[];
  selectedAlg: string;
  notes: string;
  status: CaseStatus;
  drillStats: DrillStats;
  isCustomCase?: boolean;
  hideDiagram?: boolean;
  puzzle?: CustomPuzzleId;
  customPuzzleName?: string;
  autoDiagram?: boolean;
  customVisual?: ScdbVisual;
}

export type DrillCategory =
  | "cross_planning"
  | "f2l_lookahead"
  | "alg_memorization"
  | "fingertricks_tps"
  | "last_layer_flow"
  | "m1_double_flicks"
  | "m2_push_pull"
  | "m3_back_slot"
  | "m4_time_attack_oll"
  | "m4_time_attack_pll"
  | "c1_blind_f2l"
  | "c2_metronome"
  | "c3_slow_solves"
  | "c4_two_sided_pll"
  | "i1_unlimited_cross1"
  | "i2_color_neutrality"
  | "f1_f2l_efficient"
  | "phase_drill"
  | "scdb_set_drill";

export type AttemptQuality = "clean" | "pause" | "lockup";

export interface SessionAttempt {
  id: string;
  timestamp: number;
  timeMs: number;
  inspectionMs?: number;
  planningMs?: number;
  estimatedMoves?: number;
  tps?: number;
  rotations?: number;
  pausedOver200ms?: boolean;
  quality: AttemptQuality;
  caseId?: string;
  label: string;
  scramble: string;
  mode?: string;
}

export interface TrainingSession {
  id: string;
  date: string;
  category: DrillCategory;
  durationMinutes: 5 | 8 | 10;
  actualDurationSec: number;
  attempts: SessionAttempt[];
  totalReps: number;
  avgMs: number;
  cleanRate: number; // 0..100
  avgTps?: number;
}

export type F2lSlot = "FR" | "FL" | "BR" | "BL";

export interface F2lPieceState {
  cornerLocation: "U" | "SLOT";
  cornerStickerUp: "white" | "front" | "side";
  edgeLocation: "U" | "SLOT";
  edgeFlipped: boolean;
  paired: "none" | "connected" | "pseudo" | "in_slot";
  summary: string;
  arrowHint?: "insert" | "pair_u" | "extract" | "none";
}

export interface F2lVariant {
  id: string;
  label: string;
  alg: string;
  slot: F2lSlot | "AUTO";
}

export interface F2lCase {
  id: string;
  code: string;
  category: string;
  intuitiveHint: string;
  intuitiveNote: string;
  defaultAlgs: string[];
  selectedAlg: string;
  slotOverrides?: Partial<Record<F2lSlot, string>>;
  customVariants?: F2lVariant[];
  pieceState: F2lPieceState;
  notes: string;
  status: CaseStatus;
  drillStats: DrillStats;
}

export type TimerPenalty = "OK" | "+2" | "DNF";

export type ScrambleOrientation = "wca_white_top" | "cfop_yellow_top";

export type PuzzleKind =
  | "222"
  | "333"
  | "444"
  | "555"
  | "666"
  | "777"
  | "clock"
  | "minx"
  | "pyram"
  | "skewb"
  | "sq1";

export type ScrambleGroupId =
  | "wca"
  | "333_sub"
  | "222_sub"
  | "big_sub"
  | "minx_sub"
  | "pyram_sub"
  | "skewb_sub"
  | "sq1_sub"
  | "relays";

export type ScrambleTypeId =
  // 17 official WCA events
  | "333"
  | "222"
  | "444"
  | "555"
  | "666"
  | "777"
  | "333bf"
  | "333fm"
  | "333oh"
  | "clock"
  | "minx"
  | "pyram"
  | "skewb"
  | "sq1"
  | "444bf"
  | "555bf"
  | "333mbf"
  // 3x3 subsets
  | "333_edges"
  | "333_corners"
  | "333_oll"
  | "333_pll"
  | "333_lsll"
  | "333_ll"
  | "333_zbll"
  | "333_coll"
  | "333_ell"
  // 2x2 subsets
  | "222_cll"
  | "222_eg1"
  | "222_eg2"
  | "222_nobar"
  // 4x4-7x7 subsets
  | "444_edges"
  | "555_edges"
  | "666_edges"
  | "777_edges"
  // Megaminx subsets
  | "minx_pll"
  | "minx_ll"
  | "minx_lsll"
  // Pyraminx subsets
  | "pyram_l4e"
  | "pyram_notips"
  | "pyram_nobar"
  // Skewb subsets
  | "skewb_nobar"
  | "skewb_ll"
  // Square-1 subsets
  | "sq1_cs"
  | "sq1_csp"
  | "sq1_obl"
  | "sq1_pbl"
  | "sq1_ep"
  // Relays & Guildford
  | "relay_5x333"
  | "relay_234"
  | "relay_2345"
  | "relay_23456"
  | "relay_234567"
  | "relay_mini_guildford"
  | "relay_guildford";

export interface TimerSolveSplit {
  label: string;
  timeMs: number;
  scramble: string;
  puzzle: PuzzleKind;
}

export interface TimerSolve {
  id: string;
  timeMs: number;
  penalty: TimerPenalty;
  scramble: string;
  scrambleType?: ScrambleTypeId;
  timestamp: number;
  comment?: string;
  reconstruction?: string;
  inspectionMs?: number;
  splits?: TimerSolveSplit[];
}

export interface TimerSession {
  id: string;
  name: string;
  scrambleType?: ScrambleTypeId;
  createdAt: string;
  solves: TimerSolve[];
}

// =========================================================
// SpeedCubeDB Multi-Model Catalog Types
// =========================================================

export type ScdbVisual =
  | {
      kind: "jcube";
      rank: number;
      us: string;
      ub: string;
      uf: string;
      ul: string;
      ur: string;
    }
  | {
      kind: "icube";
      rank: number;
      fl: string;
    }
  | {
      kind: "sqcube";
      display: string;
      tr: string;
      br: string;
      t: string;
      b: string;
    }
  | {
      kind: "pcube";
      display: string;
      alg: string;
      faces?: string[][];
    }
  | {
      kind: "megaminx";
      top: string;
      sides: string;
    }
  | {
      kind: "skewb";
      faces?: string[][];
    }
  | {
      kind: "badge";
    };

export interface ScdbOrientationAlgs {
  index: number;
  label: string;
  algs: string[];
}

export interface ScdbCase {
  id: string;
  code: string;
  model: string;
  setId: string;
  subgroup: string;
  setup: string;
  standardAlg: string;
  orientations: ScdbOrientationAlgs[];
  visual: ScdbVisual;
}

export interface ScdbSetData {
  model: string;
  setId: string;
  label: string;
  totalCases: number;
  subgroups: string[];
  cases: ScdbCase[];
}

export interface ScdbManifestSet {
  id: string;
  label: string;
  file: string;
  caseCount: number;
  subgroups: string[];
}

export interface ScdbManifestModel {
  id: string;
  label: string;
  totalCases: number;
  sets: ScdbManifestSet[];
}

export interface ScdbManifest {
  generatedAt: string;
  source: string;
  totalModels: number;
  totalSets: number;
  totalCases: number;
  models: ScdbManifestModel[];
}

export interface ScdbCaseOverride {
  status?: CaseStatus;
  selectedAlg?: string;
  notes?: string;
  customVariants?: CustomVariant[];
  drillStats?: DrillStats;
  ignored?: boolean;
}

export type AlgTrainerDistribution = "balanced" | "realistic" | "slowest";

export interface AlgTrainerPrefs {
  distribution: AlgTrainerDistribution;
  randomAuf: boolean;
  hideDiagramWhileSolving: boolean;
  autoPromoteStatus: boolean;
  includeIgnored: boolean;
  highlightTriggers: boolean;
  moveLearningUp: boolean;
  moveMasteredDown: boolean;
}

export interface GrimoireDrillTarget {
  model: string;
  setId: string;
  setLabel: string;
  subgroup?: string;
  f2lSlot?: F2lSlot;
  cases: ScdbCase[];
}

// =========================================================
// High-Performance Training Curriculum, Diagnostics & Metronome
// =========================================================

export type TargetProfileId =
  | "sub30"
  | "sub20"
  | "sub15"
  | "sub10"
  | "sub7"
  | "sub5";
export type StyleTrackId = "combinatorial" | "motor" | "hybrid";

export interface CfopSplitsData {
  totalMs: number;
  crossMs: number;
  f2lPair1Ms: number;
  f2lPairs234Ms: number;
  ollMs: number;
  pllMs: number;
  estimatedStm: number;
  updatedAt?: string;
}

export interface TrainingCurriculumState {
  activeWeek: 1 | 2 | 3;
  targetProfile: TargetProfileId;
  styleTrack: StyleTrackId;
  levelConfigured?: boolean;
  splits: CfopSplitsData;
  completedBlocks: Record<string, boolean>;
}

export interface SavedUserReconstruction {
  id: string;
  title: string;
  cuber: string;
  timeSec: number;
  eventInfo: string;
  styleTag: string;
  keyTakeaway: string;
  scramble: string;
  rawSolution: string;
  createdAt: string;
}

export interface TwoSidedPllCaseStat {
  attempts: number;
  correct: number;
  avgMs: number;
  bestMs: number | null;
}

export interface MetronomeSettings {
  bpm: number;
  accentEvery4: boolean;
  soundType: "click" | "woodblock" | "beep";
  volume: number;
  rampEnabled: boolean;
  rampStep: 5 | 10;
  rampEveryClean: 3 | 5;
  syncWithTimer: boolean;
}

export interface LabBackupData {
  version: number;
  exportedAt: string;
  cases: CfopCase[];
  customCases?: CfopCase[];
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
