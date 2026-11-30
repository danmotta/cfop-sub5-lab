import type {
  CaseStatus,
  CfopCase,
  CustomVariant,
  DrillStats,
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

export interface ResolvedScdbCaseState {
  status: CaseStatus;
  selectedAlg: string;
  notes: string;
  customVariants: CustomVariant[];
  drillStats: DrillStats;
  legacyCase: CfopCase | null;
}

export function resolveScdbCaseState(
  scdbCase: ScdbCase,
  overrides: Record<string, ScdbCaseOverride>,
  legacyCasesById: Map<string, CfopCase>
): ResolvedScdbCaseState {
  const legacyId = findLegacyCaseIdForScdb(scdbCase);
  const legacy = legacyId ? legacyCasesById.get(legacyId) ?? null : null;
  const ov = overrides[scdbCase.id];

  return {
    status: ov?.status ?? legacy?.status ?? "nao_iniciado",
    selectedAlg:
      ov?.selectedAlg ??
      legacy?.selectedAlg ??
      scdbCase.standardAlg ??
      scdbCase.orientations[0]?.algs[0] ??
      "",
    notes: ov?.notes ?? legacy?.notes ?? "",
    customVariants: ov?.customVariants ?? legacy?.customVariants ?? [],
    drillStats: ov?.drillStats ??
      legacy?.drillStats ?? { attempts: 0, bestMs: null, avgMs: null },
    legacyCase: legacy,
  };
}
