import type { TimerModuleId } from "@/lib/timerLayout";
import type { MetricValue } from "@/lib/timerUtils";
import type { TimerSolve } from "@/types/cfop";

export type InputMode = "timer" | "manual" | "qiyi";
export type TimerPhase =
  | "idle"
  | "holding_inspection"
  | "inspecting"
  | "holding"
  | "ready"
  | "running";

export const HOLD_DELAY_MS = 280;
export const MODULE_IDS: TimerModuleId[] = [
  "times",
  "scramble",
  "diagram",
  "chart",
];
export const SOLVE_ROW_HEIGHT = 28;
export const SOLVE_LIST_HEIGHT = 308;
export const AVG_PREFS_STORAGE_KEY = "cfop-sub5-timer-avgs-v1";
export const AVG_PRESETS = [3, 5, 12, 25, 50, 100];

export type SolveSortKey = "index" | "time" | "avg1" | "avg2";
export type SortDir = "asc" | "desc";
export type RelayTimingMode = "single" | "per_stage" | "continuous";

export interface ReversedSolveRow {
  solve: TimerSolve;
  number: number;
  avg1: MetricValue;
  avg2: MetricValue;
}
