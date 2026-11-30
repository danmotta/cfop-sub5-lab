import { parseAlgorithm } from "@/lib/cubeUtils";
import type {
  ScrambleOrientation,
  TimerPenalty,
  TimerSolve,
} from "@/types/cfop";

/**
 * Returns the effective time in milliseconds (including +2 penalty) or null for DNF.
 */
export function getEffectiveTimeMs(solve: TimerSolve): number | null {
  if (solve.penalty === "DNF") return null;
  if (solve.penalty === "+2") return solve.timeMs + 2000;
  return solve.timeMs;
}

/**
 * Formats a raw millisecond value with 3 decimal places (e.g. 8.425 or 1:04.250).
 */
export function formatClockMs(ms: number): string {
  const clamped = Math.max(0, ms);
  const totalSec = clamped / 1000;
  if (totalSec >= 60) {
    const mins = Math.floor(totalSec / 60);
    const secs = (totalSec % 60).toFixed(3).padStart(6, "0");
    return `${mins}:${secs}`;
  }
  return totalSec.toFixed(3);
}

/**
 * Formats a single solve respecting +2 and DNF.
 */
export function formatSolveTime(solve: TimerSolve): string {
  if (solve.penalty === "DNF") return "DNF";
  const eff = solve.penalty === "+2" ? solve.timeMs + 2000 : solve.timeMs;
  return `${formatClockMs(eff)}${solve.penalty === "+2" ? "+" : ""}`;
}

/**
 * Formats an aggregated WCA metric (number, "DNF", or null).
 */
export function formatMetricMs(val: number | "DNF" | null | undefined): string {
  if (val === null || val === undefined) return "—";
  if (val === "DNF") return "DNF";
  return formatClockMs(val);
}

/**
 * Parses manual time inputs standardized to 3 decimal places (ms):
 * - "8.425" / "8,425" -> 8425ms
 * - "8.42" -> 8420ms
 * - "8425" -> 8425ms (last 3 digits = milliseconds)
 * - "1:04.250" / "1:04,250" -> 64250ms
 * - "104250" -> 64250ms (mmssmmm)
 */
export function parseManualTimeInput(raw: string): number | null {
  const trimmed = raw.trim().replace(",", ".");
  if (!trimmed) return null;

  // Format with colon: mm:ss.mmm or mm:ss
  if (trimmed.includes(":")) {
    const parts = trimmed.split(":");
    if (parts.length !== 2) return null;
    const mins = Number(parts[0]);
    const secs = Number(parts[1]);
    if (
      !Number.isFinite(mins) ||
      !Number.isFinite(secs) ||
      mins < 0 ||
      secs < 0 ||
      secs >= 60
    ) {
      return null;
    }
    const ms = Math.round((mins * 60 + secs) * 1000);
    return ms > 0 ? ms : null;
  }

  // Format with decimal point: ss.mmm
  if (trimmed.includes(".")) {
    const secs = Number(trimmed);
    if (!Number.isFinite(secs) || secs <= 0) return null;
    return Math.round(secs * 1000);
  }

  // Pure digits: last 3 digits are ms (ssmmm / mmssmmm)
  if (/^\d+$/.test(trimmed)) {
    const padded = trimmed.padStart(4, "0");
    if (padded.length <= 5) {
      // ssmmm (e.g. "8425" -> 8425ms, "12345" -> 12345ms)
      const ms = Number(padded);
      return ms > 0 ? ms : null;
    }
    // mmssmmm (last 3 digits ms, previous 2 digits ss, rest mins)
    const msPart = Number(padded.slice(-3));
    const ss = Number(padded.slice(-5, -3));
    const mm = Number(padded.slice(0, -5));
    if (ss >= 60) return null;
    const ms = (mm * 60 + ss) * 1000 + msPart;
    return ms > 0 ? ms : null;
  }

  return null;
}

// =========================================================================
// High-Speed O(N log W) Sliding-Window WCA Statistics Engine
// =========================================================================

export type MetricValue = number | "DNF" | null;

export interface MetricForecast {
  bpa: MetricValue;
  wpa: MetricValue;
}

export interface MetricPair {
  current: MetricValue;
  best: MetricValue;
  bpa?: MetricValue;
  wpa?: MetricValue;
}

export interface TimerSeriesPoint {
  index: number; // 1-based solve index
  solveId: string;
  singleMs: number | null; // null if DNF
  ao5Ms: number | null;
  ao12Ms: number | null;
  penalty: TimerPenalty;
}

export interface SessionStats {
  totalCount: number;
  validCount: number;
  globalMean: number | null;
  single: MetricPair;
  mo3: MetricPair;
  ao5: MetricPair;
  ao12: MetricPair;
  ao50: MetricPair;
  ao100: MetricPair;
  ao1000: MetricPair;
  avg1N: number;
  avg2N: number;
  avg1: MetricPair;
  avg2: MetricPair;
  perSolveAo5: MetricValue[];
  perSolveAo12: MetricValue[];
  perSolveAvg1: MetricValue[];
  perSolveAvg2: MetricValue[];
  series: TimerSeriesPoint[];
}

export function getAvgLabel(n: number): string {
  return n === 3 ? "mo3" : `ao${n}`;
}

const DNF_SENTINEL = 1e12;

function compareMetric(a: number | "DNF", b: number | "DNF"): number {
  if (a === "DNF" && b === "DNF") return 0;
  if (a === "DNF") return 1;
  if (b === "DNF") return -1;
  return a - b;
}

function lowerBound(arr: Float64Array, len: number, target: number): number {
  let lo = 0;
  let hi = len;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (arr[mid] < target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/**
 * Exact WCA trimmed average for a single window of size N (kept for direct tests & compatibility).
 */
export function calcWcaWindow(
  effTimes: (number | null)[],
  endIdxInclusive: number,
  n: number
): number | "DNF" | null {
  if (endIdxInclusive + 1 < n) return null;
  const start = endIdxInclusive - n + 1;

  if (n === 3) {
    let sum = 0;
    for (let i = start; i <= endIdxInclusive; i++) {
      const v = effTimes[i];
      if (v === null) return "DNF";
      sum += v;
    }
    return Math.round(sum / 3);
  }

  const trim = Math.ceil(n * 0.05); // 1 for 5/12, 3 for 50, 5 for 100, 50 for 1000
  let dnfCount = 0;
  const vals: number[] = [];
  for (let i = start; i <= endIdxInclusive; i++) {
    const v = effTimes[i];
    if (v === null) {
      dnfCount++;
      if (dnfCount > trim) return "DNF";
      vals.push(Number.POSITIVE_INFINITY);
    } else {
      vals.push(v);
    }
  }
  vals.sort((a, b) => a - b);
  let sum = 0;
  const kept = n - 2 * trim;
  for (let i = trim; i < n - trim; i++) {
    sum += vals[i];
  }
  return Math.round(sum / kept);
}

/**
 * Computes { current, best } (and optionally the full per-solve array) for window size N
 * in O(N log W) using a maintained sorted Float64Array + O(1) incremental middle sum.
 */
function computeSlidingWcaWindow(
  effTimes: (number | null)[],
  n: number,
  capturePerSolve = false
): { pair: MetricPair; perSolve?: MetricValue[] } {
  const len = effTimes.length;
  const perSolve: MetricValue[] | undefined = capturePerSolve
    ? new Array<MetricValue>(len).fill(null)
    : undefined;

  if (len < n) {
    return { pair: { current: null, best: null }, perSolve };
  }

  if (n === 3) {
    let sum = 0;
    let dnfCount = 0;
    let best: number | "DNF" | null = null;
    let current: number | "DNF" | null = null;

    for (let i = 0; i < len; i++) {
      const v = effTimes[i];
      if (v === null) dnfCount++;
      else sum += v;

      if (i >= 3) {
        const old = effTimes[i - 3];
        if (old === null) dnfCount--;
        else sum -= old;
      }

      if (i >= 2) {
        const val: number | "DNF" =
          dnfCount > 0 ? "DNF" : Math.round(sum / 3);
        if (perSolve) perSolve[i] = val;
        if (i === len - 1) current = val;
        if (best === null || compareMetric(val, best) < 0) {
          best = val;
        }
      }
    }
    return { pair: { current, best }, perSolve };
  }

  const trim = Math.ceil(n * 0.05);
  const lo = trim;
  const hi = n - trim - 1;
  const kept = n - 2 * trim;

  const sorted = new Float64Array(n);
  let dnfCount = 0;
  for (let i = 0; i < n; i++) {
    const v = effTimes[i];
    if (v === null) {
      dnfCount++;
      sorted[i] = DNF_SENTINEL;
    } else {
      sorted[i] = v;
    }
  }
  sorted.sort();

  let midSum = 0;
  for (let k = lo; k <= hi; k++) {
    midSum += sorted[k];
  }

  let val: number | "DNF" =
    dnfCount > trim ? "DNF" : Math.round(midSum / kept);
  if (perSolve) perSolve[n - 1] = val;
  let best: number | "DNF" = val;
  let current: number | "DNF" = val;

  for (let i = n; i < len; i++) {
    const oldVal = effTimes[i - n] ?? DNF_SENTINEL;
    const newVal = effTimes[i] ?? DNF_SENTINEL;

    if (oldVal !== newVal) {
      if (oldVal >= DNF_SENTINEL) dnfCount--;
      if (newVal >= DNF_SENTINEL) dnfCount++;

      // Remove oldVal (shrink [0..n-1] -> [0..n-2], midSum tracks [lo..hi-1])
      const rmIdx = lowerBound(sorted, n, oldVal);
      if (rmIdx < lo) {
        midSum -= sorted[lo];
      } else if (rmIdx <= hi) {
        midSum -= sorted[rmIdx];
      } else {
        midSum -= sorted[hi];
      }
      if (rmIdx < n - 1) {
        sorted.copyWithin(rmIdx, rmIdx + 1, n);
      }

      // Insert newVal (grow [0..n-2] -> [0..n-1], midSum restores [lo..hi])
      const insIdx = lowerBound(sorted, n - 1, newVal);
      if (insIdx < lo) {
        midSum += sorted[lo - 1];
      } else if (insIdx <= hi) {
        midSum += newVal;
      } else {
        midSum += sorted[hi];
      }
      if (insIdx < n - 1) {
        sorted.copyWithin(insIdx + 1, insIdx, n - 1);
      }
      sorted[insIdx] = newVal;

      val = dnfCount > trim ? "DNF" : Math.round(midSum / kept);
    }

    if (perSolve) perSolve[i] = val;
    if (i === len - 1) current = val;
    if (compareMetric(val, best) < 0) {
      best = val;
    }
  }

  return { pair: { current, best }, perSolve };
}

/**
 * Computes WCA Best Possible Average (BPA, next solve = 0) and Worst Possible
 * Average (WPA, next solve = DNF) from the trailing N - 1 solves.
 */
export function computeWcaBpaWpa(
  effTimes: (number | null)[],
  n: number
): MetricForecast {
  if (n < 3 || effTimes.length < n - 1) {
    return { bpa: null, wpa: null };
  }
  if (n === 3) {
    return { bpa: null, wpa: "DNF" };
  }

  const trim = Math.ceil(n * 0.05);
  const kept = n - 2 * trim;
  const start = effTimes.length - (n - 1);
  const sorted = new Float64Array(n - 1);
  let dnfCount = 0;
  for (let i = 0; i < n - 1; i++) {
    const v = effTimes[start + i];
    if (v === null) {
      dnfCount++;
      sorted[i] = DNF_SENTINEL;
    } else {
      sorted[i] = v;
    }
  }
  sorted.sort();

  let bpa: MetricValue = "DNF";
  if (dnfCount <= trim) {
    let sum = 0;
    for (let i = trim - 1; i <= n - trim - 2; i++) {
      sum += sorted[i];
    }
    bpa = Math.round(sum / kept);
  }

  let wpa: MetricValue = "DNF";
  if (dnfCount < trim) {
    let sum = 0;
    for (let i = trim; i <= n - trim - 1; i++) {
      sum += sorted[i];
    }
    wpa = Math.round(sum / kept);
  }

  return { bpa, wpa };
}

/**
 * Computes all WCA metrics (Single, Mo3, Ao5, Ao12, Ao50, Ao100, Ao1000, plus
 * 2 customizable averages avg1N/avg2N and BPA/WPA forecasts) in a single pass.
 */
export function computeSessionStats(
  solves: TimerSolve[],
  avg1N = 5,
  avg2N = 12
): SessionStats {
  const n1 = Math.max(3, Math.min(1000, Math.round(avg1N || 5)));
  const n2 = Math.max(3, Math.min(1000, Math.round(avg2N || 12)));

  const totalCount = solves.length;
  const effTimes = new Array<number | null>(totalCount);

  let validCount = 0;
  let validSum = 0;
  let bestSingle: number | "DNF" | null = null;

  for (let i = 0; i < totalCount; i++) {
    const t = getEffectiveTimeMs(solves[i]);
    effTimes[i] = t;
    if (t !== null) {
      validCount++;
      validSum += t;
      if (bestSingle === null || bestSingle === "DNF" || t < bestSingle) {
        bestSingle = t;
      }
    } else if (bestSingle === null) {
      bestSingle = "DNF";
    }
  }

  const withForecast = (
    pair: MetricPair,
    n: number
  ): MetricPair => {
    const { bpa, wpa } = computeWcaBpaWpa(effTimes, n);
    return { ...pair, bpa, wpa };
  };

  const mo3Res = computeSlidingWcaWindow(effTimes, 3, n1 === 3 || n2 === 3);
  const ao5Res = computeSlidingWcaWindow(effTimes, 5, true);
  const ao12Res = computeSlidingWcaWindow(effTimes, 12, true);
  const ao50Res = computeSlidingWcaWindow(effTimes, 50, n1 === 50 || n2 === 50);
  const ao100Res = computeSlidingWcaWindow(
    effTimes,
    100,
    n1 === 100 || n2 === 100
  );
  const ao1000Res = computeSlidingWcaWindow(
    effTimes,
    1000,
    n1 === 1000 || n2 === 1000
  );

  const byN = new Map<number, { pair: MetricPair; perSolve?: MetricValue[] }>([
    [3, mo3Res],
    [5, ao5Res],
    [12, ao12Res],
    [50, ao50Res],
    [100, ao100Res],
    [1000, ao1000Res],
  ]);

  const avg1Res = byN.get(n1) ?? computeSlidingWcaWindow(effTimes, n1, true);
  const avg2Res =
    n2 === n1
      ? avg1Res
      : byN.get(n2) ?? computeSlidingWcaWindow(effTimes, n2, true);

  const perSolveAo5 = ao5Res.perSolve!;
  const perSolveAo12 = ao12Res.perSolve!;
  const perSolveAvg1 = avg1Res.perSolve!;
  const perSolveAvg2 = avg2Res.perSolve!;

  const seriesStart = Math.max(0, totalCount - 80);
  const series: TimerSeriesPoint[] = [];
  for (let i = seriesStart; i < totalCount; i++) {
    const ao5 = perSolveAo5[i];
    const ao12 = perSolveAo12[i];
    series.push({
      index: i + 1,
      solveId: solves[i].id,
      singleMs: effTimes[i],
      ao5Ms: typeof ao5 === "number" ? ao5 : null,
      ao12Ms: typeof ao12 === "number" ? ao12 : null,
      penalty: solves[i].penalty,
    });
  }

  const lastEff = totalCount > 0 ? effTimes[totalCount - 1] : null;
  const currentSingle: MetricValue =
    totalCount === 0 ? null : lastEff === null ? "DNF" : lastEff;

  return {
    totalCount,
    validCount,
    globalMean: validCount > 0 ? Math.round(validSum / validCount) : null,
    single: {
      current: currentSingle,
      best: totalCount === 0 ? null : bestSingle,
    },
    mo3: withForecast(mo3Res.pair, 3),
    ao5: withForecast(ao5Res.pair, 5),
    ao12: withForecast(ao12Res.pair, 12),
    ao50: withForecast(ao50Res.pair, 50),
    ao100: withForecast(ao100Res.pair, 100),
    ao1000: withForecast(ao1000Res.pair, 1000),
    avg1N: n1,
    avg2N: n2,
    avg1: withForecast(avg1Res.pair, n1),
    avg2: withForecast(avg2Res.pair, n2),
    perSolveAo5,
    perSolveAo12,
    perSolveAvg1,
    perSolveAvg2,
    series,
  };
}

/**
 * Computes Ao5 for every solve index (chronological) in O(N).
 */
export function computePerSolveAo5(solves: TimerSolve[]): MetricValue[] {
  const effTimes = solves.map(getEffectiveTimeMs);
  return computeSlidingWcaWindow(effTimes, 5, true).perSolve!;
}

/**
 * Computes Ao12 for every solve index (chronological) in O(N).
 */
export function computePerSolveAo12(solves: TimerSolve[]): MetricValue[] {
  const effTimes = solves.map(getEffectiveTimeMs);
  return computeSlidingWcaWindow(effTimes, 12, true).perSolve!;
}

// =========================================================================
// 54-Sticker 6-Face Scramble Net Simulator
// Layout: U:0..8, R:9..17, F:18..26, D:27..35, L:36..44, B:45..53
// =========================================================================

export type NetFace = "U" | "R" | "F" | "D" | "L" | "B";

function cycle4(c: NetFace[], a: number, b: number, d: number, e: number) {
  const tmp = c[e];
  c[e] = c[d];
  c[d] = c[b];
  c[b] = c[a];
  c[a] = tmp;
}

function rotFaceCW(c: NetFace[], off: number) {
  cycle4(c, off + 0, off + 2, off + 8, off + 6);
  cycle4(c, off + 1, off + 5, off + 7, off + 3);
}

function moveU(c: NetFace[]) {
  rotFaceCW(c, 0);
  cycle4(c, 18, 36, 45, 9);
  cycle4(c, 19, 37, 46, 10);
  cycle4(c, 20, 38, 47, 11);
}

function moveD(c: NetFace[]) {
  rotFaceCW(c, 27);
  cycle4(c, 24, 15, 51, 42);
  cycle4(c, 25, 16, 52, 43);
  cycle4(c, 26, 17, 53, 44);
}

function moveR(c: NetFace[]) {
  rotFaceCW(c, 9);
  cycle4(c, 2, 51, 29, 20);
  cycle4(c, 5, 48, 32, 23);
  cycle4(c, 8, 45, 35, 26);
}

function moveL(c: NetFace[]) {
  rotFaceCW(c, 36);
  cycle4(c, 0, 18, 27, 53);
  cycle4(c, 3, 21, 30, 50);
  cycle4(c, 6, 24, 33, 47);
}

function moveF(c: NetFace[]) {
  rotFaceCW(c, 18);
  cycle4(c, 6, 9, 29, 44);
  cycle4(c, 7, 12, 28, 41);
  cycle4(c, 8, 15, 27, 38);
}

function moveB(c: NetFace[]) {
  rotFaceCW(c, 45);
  cycle4(c, 2, 36, 33, 17);
  cycle4(c, 1, 39, 34, 14);
  cycle4(c, 0, 42, 35, 11);
}

export const WCA_COLOR_MAP: Record<NetFace, string> = {
  U: "#f8fafc", // White
  F: "#22c55e", // Green
  R: "#ef4444", // Red
  L: "#f97316", // Orange
  B: "#3b82f6", // Blue
  D: "#facc15", // Yellow
};

export const CFOP_COLOR_MAP: Record<NetFace, string> = {
  U: "#facc15", // Yellow
  F: "#22c55e", // Green
  R: "#f97316", // Orange
  L: "#ef4444", // Red
  B: "#3b82f6", // Blue
  D: "#f8fafc", // White
};

/**
 * Applies a 3x3 scramble and returns 54 hex color strings in [U, R, F, D, L, B] order.
 */
export function computeScrambleNet(
  scramble: string,
  orientation: ScrambleOrientation
): string[] {
  const faces: NetFace[] = ["U", "R", "F", "D", "L", "B"];
  const c: NetFace[] = [];
  for (const f of faces) {
    for (let i = 0; i < 9; i++) c.push(f);
  }

  for (const token of parseAlgorithm(scramble)) {
    const match = token.match(/^([RLUDFB])(2'|2|')?$/);
    if (!match) continue;
    const base = match[1];
    const mod = match[2] ?? "";
    const reps = mod === "" ? 1 : mod === "'" ? 3 : 2;
    for (let i = 0; i < reps; i++) {
      if (base === "U") moveU(c);
      else if (base === "D") moveD(c);
      else if (base === "R") moveR(c);
      else if (base === "L") moveL(c);
      else if (base === "F") moveF(c);
      else if (base === "B") moveB(c);
    }
  }

  const palette =
    orientation === "wca_white_top" ? WCA_COLOR_MAP : CFOP_COLOR_MAP;
  return c.map((face) => palette[face]);
}
