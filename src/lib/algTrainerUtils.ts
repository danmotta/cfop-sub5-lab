import { invertAlgorithm } from "@/lib/cubeUtils";
import type {
  AlgTrainerDistribution,
  AlgTrainerPrefs,
  DrillStats,
  ScdbCase,
} from "@/types/cfop";

export const ALG_TRAINER_PREFS_KEY = "cfop_grimoire_trainer_prefs_v1";

export const DEFAULT_ALG_TRAINER_PREFS: AlgTrainerPrefs = {
  distribution: "balanced",
  randomAuf: true,
  hideDiagramWhileSolving: true,
  autoPromoteStatus: true,
  includeIgnored: false,
  highlightTriggers: true,
  moveLearningUp: false,
  moveMasteredDown: false,
};

export function loadAlgTrainerPrefs(): AlgTrainerPrefs {
  if (typeof window === "undefined") return DEFAULT_ALG_TRAINER_PREFS;
  try {
    const raw = window.localStorage.getItem(ALG_TRAINER_PREFS_KEY);
    if (!raw) return DEFAULT_ALG_TRAINER_PREFS;
    const parsed = JSON.parse(raw) as Partial<AlgTrainerPrefs>;
    const distribution: AlgTrainerDistribution =
      parsed.distribution === "realistic" || parsed.distribution === "slowest"
        ? parsed.distribution
        : "balanced";
    return {
      distribution,
      randomAuf:
        typeof parsed.randomAuf === "boolean"
          ? parsed.randomAuf
          : DEFAULT_ALG_TRAINER_PREFS.randomAuf,
      hideDiagramWhileSolving:
        typeof parsed.hideDiagramWhileSolving === "boolean"
          ? parsed.hideDiagramWhileSolving
          : DEFAULT_ALG_TRAINER_PREFS.hideDiagramWhileSolving,
      autoPromoteStatus:
        typeof parsed.autoPromoteStatus === "boolean"
          ? parsed.autoPromoteStatus
          : DEFAULT_ALG_TRAINER_PREFS.autoPromoteStatus,
      includeIgnored:
        typeof parsed.includeIgnored === "boolean"
          ? parsed.includeIgnored
          : DEFAULT_ALG_TRAINER_PREFS.includeIgnored,
      highlightTriggers:
        typeof parsed.highlightTriggers === "boolean"
          ? parsed.highlightTriggers
          : DEFAULT_ALG_TRAINER_PREFS.highlightTriggers,
      moveLearningUp:
        typeof parsed.moveLearningUp === "boolean"
          ? parsed.moveLearningUp
          : DEFAULT_ALG_TRAINER_PREFS.moveLearningUp,
      moveMasteredDown:
        typeof parsed.moveMasteredDown === "boolean"
          ? parsed.moveMasteredDown
          : DEFAULT_ALG_TRAINER_PREFS.moveMasteredDown,
    };
  } catch {
    return DEFAULT_ALG_TRAINER_PREFS;
  }
}

export function saveAlgTrainerPrefs(prefs: AlgTrainerPrefs): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ALG_TRAINER_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Pesos reais de ocorrência em solves 3×3 (OLL soma 216, PLL soma 72).
 * Casos não mapeados usam peso padrão compatível.
 */
const OLL_WEIGHTS: Record<number, number> = {
  // H-shape (20) e simétricos 2x / 1x
  1: 2,
  20: 1,
  21: 2,
  27: 4,
  26: 4,
  55: 2,
  56: 2,
  57: 2,
  // Maioria dos OLLs tem simetria de ordem 1 (4/216)
};

const PLL_WEIGHTS: Record<string, number> = {
  AA: 4,
  AB: 4,
  E: 2,
  F: 4,
  GA: 4,
  GB: 4,
  GC: 4,
  GD: 4,
  H: 1,
  JA: 4,
  JB: 4,
  NA: 1,
  NB: 1,
  RA: 4,
  RB: 4,
  T: 4,
  UA: 4,
  UB: 4,
  V: 4,
  Y: 4,
  Z: 2,
};

export function getRealisticCaseWeight(scdbCase: ScdbCase): number {
  const setUpper = scdbCase.setId.toUpperCase();
  if (setUpper === "OLL") {
    const match = scdbCase.code.match(/\d+/);
    const num = match ? Number(match[0]) : NaN;
    if (Number.isFinite(num) && num in OLL_WEIGHTS) {
      return OLL_WEIGHTS[num];
    }
    return 4;
  }
  if (setUpper === "PLL") {
    const normalized = scdbCase.code
      .toUpperCase()
      .replace(/PLL|PERM|\s+/g, "");
    if (normalized in PLL_WEIGHTS) return PLL_WEIGHTS[normalized];
    // Handle codes like "U(a)" -> "UA", "A(b)" -> "AB"
    const stripped = normalized.replace(/[^A-Z]/g, "");
    if (stripped in PLL_WEIGHTS) return PLL_WEIGHTS[stripped];
    return 4;
  }
  return 1;
}

export interface PickNextCaseInput {
  pool: ScdbCase[];
  distribution: AlgTrainerDistribution;
  lastCaseId: string | null;
  bagIds: string[];
  getStats: (caseId: string) => DrillStats | undefined;
}

export interface PickNextCaseResult {
  chosen: ScdbCase | null;
  nextBagIds: string[];
}

function shuffleIds(ids: string[]): string[] {
  const copy = [...ids];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function pickNextTrainerCase({
  pool,
  distribution,
  lastCaseId,
  bagIds,
  getStats,
}: PickNextCaseInput): PickNextCaseResult {
  if (pool.length === 0) {
    return { chosen: null, nextBagIds: [] };
  }
  if (pool.length === 1) {
    return { chosen: pool[0], nextBagIds: [] };
  }

  const poolById = new Map<string, ScdbCase>();
  for (const c of pool) poolById.set(c.id, c);

  if (distribution === "balanced") {
    let remaining = bagIds.filter((id) => poolById.has(id));
    if (remaining.length === 0) {
      remaining = shuffleIds(pool.map((c) => c.id));
      // Evita repetir o último caso na virada do bag
      if (remaining[0] === lastCaseId && remaining.length > 1) {
        const swapIdx = 1 + Math.floor(Math.random() * (remaining.length - 1));
        [remaining[0], remaining[swapIdx]] = [remaining[swapIdx], remaining[0]];
      }
    }
    const nextId = remaining[0];
    const nextBagIds = remaining.slice(1);
    return {
      chosen: poolById.get(nextId) ?? pool[0],
      nextBagIds,
    };
  }

  const candidates =
    pool.length > 1 && lastCaseId
      ? pool.filter((c) => c.id !== lastCaseId)
      : pool;

  if (distribution === "realistic") {
    const weights = candidates.map((c) => Math.max(1, getRealisticCaseWeight(c)));
    const total = weights.reduce((acc, w) => acc + w, 0);
    let r = Math.random() * total;
    for (let i = 0; i < candidates.length; i += 1) {
      r -= weights[i];
      if (r <= 0) {
        return { chosen: candidates[i], nextBagIds: bagIds };
      }
    }
    return { chosen: candidates[candidates.length - 1], nextBagIds: bagIds };
  }

  // "slowest": prioriza maior avgMs; casos sem tentativa recebem peso de descoberta alto
  let maxAvg = 0;
  for (const c of candidates) {
    const avg = getStats(c.id)?.avgMs ?? 0;
    if (avg > maxAvg) maxAvg = avg;
  }
  const baseWeight = maxAvg > 0 ? maxAvg : 2000;
  const weights = candidates.map((c) => {
    const avg = getStats(c.id)?.avgMs;
    if (avg === null || avg === undefined || avg <= 0) {
      return baseWeight * 1.15;
    }
    return Math.pow(avg, 1.6);
  });
  const total = weights.reduce((acc, w) => acc + w, 0);
  let r = Math.random() * total;
  for (let i = 0; i < candidates.length; i += 1) {
    r -= weights[i];
    if (r <= 0) {
      return { chosen: candidates[i], nextBagIds: bagIds };
    }
  }
  return { chosen: candidates[candidates.length - 1], nextBagIds: bagIds };
}

const AUF_OPTIONS = ["", "U", "U'", "U2"] as const;

const LAST_LAYER_AUF_SETS = new Set([
  "OLL",
  "PLL",
  "COLL",
  "ZBLL",
  "WV",
  "VLS",
  "CMLL",
  "ELL",
  "OLLCP",
  "2LOOKOLL",
  "2LOOKPLL",
]);

function uMoveToQuarterTurns(token: string): number | null {
  if (token === "U") return 1;
  if (token === "U'") return 3;
  if (token === "U2" || token === "U2'") return 2;
  return null;
}

function quarterTurnsToUMove(turns: number): string {
  const m = ((turns % 4) + 4) % 4;
  if (m === 1) return "U";
  if (m === 2) return "U2";
  if (m === 3) return "U'";
  return "";
}

export function canApplyRandomAuf(scdbCase: ScdbCase): boolean {
  const setUpper = scdbCase.setId.toUpperCase();
  if (LAST_LAYER_AUF_SETS.has(setUpper)) return true;
  if (scdbCase.model === "2x2" && (setUpper === "CLL" || setUpper.startsWith("EG") || setUpper === "OLL" || setUpper === "PBL")) {
    return true;
  }
  return false;
}

export function buildTrainerScramble(
  scdbCase: ScdbCase,
  activeAlg: string,
  randomAuf: boolean
): string {
  const baseSetup =
    scdbCase.setup?.trim() ||
    (scdbCase.model === "3x3" || scdbCase.model === "2x2"
      ? invertAlgorithm(activeAlg)
      : activeAlg);

  if (!randomAuf || !canApplyRandomAuf(scdbCase)) {
    return baseSetup;
  }

  const auf = AUF_OPTIONS[Math.floor(Math.random() * AUF_OPTIONS.length)];
  if (!auf) return baseSetup;

  const tokens = baseSetup.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return auf;

  const last = tokens[tokens.length - 1];
  const lastQ = uMoveToQuarterTurns(last);
  const aufQ = uMoveToQuarterTurns(auf);
  if (lastQ !== null && aufQ !== null) {
    const merged = quarterTurnsToUMove(lastQ + aufQ);
    if (!merged) tokens.pop();
    else tokens[tokens.length - 1] = merged;
    return tokens.join(" ");
  }

  return `${baseSetup} ${auf}`.trim();
}

export interface AlgToken {
  text: string;
  isTrigger: boolean;
  /** índice acumulativo de movimento para dica progressiva */
  moveIndex: number;
}

/**
 * Divide um algoritmo preservando grupos entre parênteses como triggers.
 * Exemplo: "R U2 (R' U' R U') (R' F R F')"
 */
export function parseAlgSegments(alg: string): {
  segments: Array<{ text: string; isTrigger: boolean; tokens: string[] }>;
  totalMoves: number;
} {
  const trimmed = alg.trim();
  if (!trimmed) return { segments: [], totalMoves: 0 };

  const segments: Array<{ text: string; isTrigger: boolean; tokens: string[] }> = [];
  const regex = /\(([^()]+)\)|([^()]+)/g;
  let totalMoves = 0;
  let match: RegExpExecArray | null = null;

  while ((match = regex.exec(trimmed)) !== null) {
    if (match[1] !== undefined) {
      const inner = match[1].trim();
      if (!inner) continue;
      const tokens = inner.split(/\s+/).filter(Boolean);
      totalMoves += tokens.length;
      segments.push({ text: `(${inner})`, isTrigger: true, tokens });
    } else if (match[2] !== undefined) {
      const outer = match[2].trim();
      if (!outer) continue;
      const tokens = outer.split(/\s+/).filter(Boolean);
      totalMoves += tokens.length;
      segments.push({ text: outer, isTrigger: false, tokens });
    }
  }

  return { segments, totalMoves };
}

export function countAlgMoves(alg: string): number {
  const clean = alg.replace(/[()[\]]/g, " ");
  return clean.split(/\s+/).filter(Boolean).length;
}
