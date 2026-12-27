import type {
  CaseStatus,
  CfopCase,
  CustomVariant,
  DrillStats,
  F2lCase,
  ScdbCase,
  ScdbCaseOverride,
  ScdbManifest,
  ScdbSetData,
} from "@/types/cfop";

let manifestCache: ScdbManifest | null = null;
let manifestPromise: Promise<ScdbManifest> | null = null;
const setCache = new Map<string, ScdbSetData>();
const setPromises = new Map<string, Promise<ScdbSetData>>();

export async function fetchScdbManifest(): Promise<ScdbManifest> {
  if (manifestCache) return manifestCache;
  if (!manifestPromise) {
    manifestPromise = fetch("/data/speedcubedb/manifest.json")
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Falha ao carregar catálogo SpeedCubeDB (${res.status})`);
        }
        return res.json() as Promise<ScdbManifest>;
      })
      .then((data) => {
        manifestCache = data;
        return data;
      })
      .catch((err) => {
        manifestPromise = null;
        throw err;
      });
  }
  return manifestPromise;
}

export async function fetchScdbSet(
  model: string,
  setId: string
): Promise<ScdbSetData> {
  const key = `${model}/${setId}`;
  const cached = setCache.get(key);
  if (cached) return cached;

  const existingPromise = setPromises.get(key);
  if (existingPromise) return existingPromise;

  const promise = fetch(`/data/speedcubedb/${encodeURIComponent(model)}/${encodeURIComponent(setId)}.json`)
    .then((res) => {
      if (!res.ok) {
        throw new Error(`Falha ao carregar conjunto ${key} (${res.status})`);
      }
      return res.json() as Promise<ScdbSetData>;
    })
    .then((data) => {
      setCache.set(key, data);
      return data;
    })
    .catch((err) => {
      setPromises.delete(key);
      throw err;
    });

  setPromises.set(key, promise);
  return promise;
}

const VALID_PLL_CODES = new Set([
  "aa",
  "ab",
  "e",
  "f",
  "ga",
  "gb",
  "gc",
  "gd",
  "h",
  "ja",
  "jb",
  "na",
  "nb",
  "ra",
  "rb",
  "t",
  "ua",
  "ub",
  "v",
  "y",
  "z",
]);

/**
 * Maps a SpeedCubeDB 3x3/OLL or 3x3/PLL case to the legacy seed ID ("oll-1".."oll-57", "pll-aa".."pll-z")
 * so existing user progress, notes, and custom variants remain 100% synced.
 */
export function findLegacyCaseIdForScdb(scdbCase: ScdbCase): string | null {
  if (scdbCase.model !== "3x3") return null;

  if (scdbCase.setId === "OLL") {
    const m = scdbCase.code.match(/(\d{1,2})/);
    if (m) {
      const num = Number(m[1]);
      if (num >= 1 && num <= 57) return `oll-${num}`;
    }
    return null;
  }

  if (scdbCase.setId === "PLL") {
    const clean = scdbCase.code
      .replace(/[-\s]*perm/i, "")
      .trim()
      .toLowerCase();
    if (VALID_PLL_CODES.has(clean)) {
      return `pll-${clean}`;
    }
    return null;
  }

  return null;
}

export function findF2lCaseIdForScdbId(scdbCaseId: string): string | null {
  if (/^f2l-\d{2}$/.test(scdbCaseId)) return scdbCaseId;
  const m = scdbCaseId.match(/^scdb:3x3:F2L:f2l_(\d{1,2})$/i);
  if (!m) return null;
  const num = Number(m[1]);
  if (num >= 1 && num <= 41) {
    return `f2l-${String(num).padStart(2, "0")}`;
  }
  return null;
}

export function findF2lCaseIdForScdb(scdbCase: ScdbCase): string | null {
  const byId = findF2lCaseIdForScdbId(scdbCase.id);
  if (byId) return byId;
  if (scdbCase.model === "3x3" && scdbCase.setId === "F2L") {
    const m = scdbCase.code.match(/(\d{1,2})/);
    if (m) {
      const num = Number(m[1]);
      if (num >= 1 && num <= 41) {
        return `f2l-${String(num).padStart(2, "0")}`;
      }
    }
  }
  return null;
}

export function scdbIdFromF2lCaseId(f2lCaseId: string): string | null {
  const m = f2lCaseId.match(/^f2l-(\d{2})$/);
  if (!m) return null;
  const num = Number(m[1]);
  if (num >= 1 && num <= 41) {
    return `scdb:3x3:F2L:f2l_${num}`;
  }
  return null;
}

export interface ResolvedScdbCaseState {
  status: CaseStatus;
  selectedAlg: string;
  notes: string;
  customVariants: CustomVariant[];
  drillStats: DrillStats;
  legacyCase: CfopCase | null;
  f2lCase: F2lCase | null;
}

export function resolveScdbCaseState(
  scdbCase: ScdbCase,
  overrides: Record<string, ScdbCaseOverride>,
  legacyCasesById: Map<string, CfopCase>,
  f2lCasesById?: Map<string, F2lCase>
): ResolvedScdbCaseState {
  const legacyId = findLegacyCaseIdForScdb(scdbCase);
  const legacy = legacyId ? legacyCasesById.get(legacyId) ?? null : null;
  const f2lId = findF2lCaseIdForScdb(scdbCase);
  const f2lCase = f2lId && f2lCasesById ? f2lCasesById.get(f2lId) ?? null : null;
  const ov = overrides[scdbCase.id];

  return {
    status: ov?.status ?? legacy?.status ?? f2lCase?.status ?? "nao_iniciado",
    selectedAlg:
      ov?.selectedAlg ??
      legacy?.selectedAlg ??
      f2lCase?.selectedAlg ??
      scdbCase.standardAlg ??
      scdbCase.orientations[0]?.algs[0] ??
      "",
    notes: ov?.notes ?? legacy?.notes ?? f2lCase?.notes ?? "",
    customVariants: ov?.customVariants ?? legacy?.customVariants ?? [],
    drillStats: ov?.drillStats ??
      legacy?.drillStats ??
      f2lCase?.drillStats ?? { attempts: 0, bestMs: null, avgMs: null },
    legacyCase: legacy,
    f2lCase,
  };
}
