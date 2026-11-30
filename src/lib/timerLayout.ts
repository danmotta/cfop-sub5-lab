export type TimerModuleId = "times" | "scramble" | "diagram" | "chart";

export interface TimerModuleRect {
  id: TimerModuleId;
  x: number;
  y: number;
  w: number;
  h: number;
  visible: boolean;
  zIndex: number;
}

export interface TimerLayoutState {
  locked: boolean;
  mobileOrder: TimerModuleId[];
  modules: Record<TimerModuleId, TimerModuleRect>;
}

export const TIMER_LAYOUT_STORAGE_KEY = "cfop-sub5-timer-layout-v2";

export const MODULE_CONSTRAINTS: Record<
  TimerModuleId,
  { minW: number; minH: number; label: string }
> = {
  times: { minW: 230, minH: 300, label: "Tempos" },
  scramble: { minW: 320, minH: 88, label: "Scramble" },
  diagram: { minW: 220, minH: 210, label: "Diagrama" },
  chart: { minW: 280, minH: 180, label: "Gráfico" },
};

const ALL_IDS: TimerModuleId[] = ["times", "scramble", "diagram", "chart"];

export function getDefaultTimerLayout(
  arenaW: number,
  arenaH: number
): TimerLayoutState {
  const w = Math.max(960, Math.round(arenaW));
  const h = Math.max(580, Math.round(arenaH));
  const timesW = Math.min(280, Math.max(246, Math.round(w * 0.22)));
  const diagW = Math.min(308, Math.max(268, Math.round(w * 0.24)));
  const diagH = Math.min(260, Math.max(240, Math.round(h * 0.42)));
  const chartW = Math.min(400, Math.max(280, w - timesW - diagW - 48));

  return {
    locked: false,
    mobileOrder: ["scramble", "diagram", "times", "chart"],
    modules: {
      times: {
        id: "times",
        x: 12,
        y: 12,
        w: timesW,
        h: h - 24,
        visible: true,
        zIndex: 2,
      },
      scramble: {
        id: "scramble",
        x: timesW + 24,
        y: 12,
        w: Math.max(340, w - timesW - 36),
        h: 98,
        visible: true,
        zIndex: 2,
      },
      diagram: {
        id: "diagram",
        x: Math.max(timesW + 24, w - diagW - 12),
        y: Math.max(122, h - diagH - 12),
        w: diagW,
        h: diagH,
        visible: true,
        zIndex: 3,
      },
      chart: {
        id: "chart",
        x: timesW + 24,
        y: Math.max(122, h - 224),
        w: chartW,
        h: 212,
        visible: false,
        zIndex: 2,
      },
    },
  };
}

export function clampModuleRect(
  rect: TimerModuleRect,
  arenaW: number,
  arenaH: number
): TimerModuleRect {
  const limits = MODULE_CONSTRAINTS[rect.id];
  const safeW = Math.max(limits.minW, Math.round(arenaW));
  const safeH = Math.max(limits.minH, Math.round(arenaH));
  const w = Math.max(limits.minW, Math.min(safeW, Math.round(rect.w)));
  const h = Math.max(limits.minH, Math.min(safeH, Math.round(rect.h)));
  const x = Math.max(0, Math.min(safeW - w, Math.round(rect.x)));
  const y = Math.max(0, Math.min(safeH - h, Math.round(rect.y)));

  return {
    ...rect,
    x,
    y,
    w,
    h,
  };
}

export function clampLayoutToArena(
  layout: TimerLayoutState,
  arenaW: number,
  arenaH: number
): TimerLayoutState {
  const nextModules = { ...layout.modules };
  for (const id of ALL_IDS) {
    nextModules[id] = clampModuleRect(layout.modules[id], arenaW, arenaH);
  }
  return {
    ...layout,
    modules: nextModules,
  };
}

export function loadTimerLayout(
  arenaW: number,
  arenaH: number
): TimerLayoutState {
  const fallback = getDefaultTimerLayout(arenaW, arenaH);
  if (typeof window === "undefined") return fallback;

  try {
    const raw = window.localStorage.getItem(TIMER_LAYOUT_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<TimerLayoutState>;
    if (!parsed || typeof parsed !== "object" || !parsed.modules) {
      return fallback;
    }

    const modules = { ...fallback.modules };
    for (const id of ALL_IDS) {
      const candidate = parsed.modules[id];
      if (
        candidate &&
        typeof candidate.x === "number" &&
        typeof candidate.y === "number" &&
        typeof candidate.w === "number" &&
        typeof candidate.h === "number"
      ) {
        modules[id] = clampModuleRect(
          {
            id,
            x: candidate.x,
            y: candidate.y,
            w: candidate.w,
            h: candidate.h,
            visible:
              typeof candidate.visible === "boolean"
                ? candidate.visible
                : fallback.modules[id].visible,
            zIndex:
              typeof candidate.zIndex === "number"
                ? candidate.zIndex
                : fallback.modules[id].zIndex,
          },
          arenaW,
          arenaH
        );
      }
    }

    const mobileOrder =
      Array.isArray(parsed.mobileOrder) &&
      ALL_IDS.every((id) => parsed.mobileOrder!.includes(id))
        ? parsed.mobileOrder.filter((id): id is TimerModuleId =>
            ALL_IDS.includes(id as TimerModuleId)
          )
        : fallback.mobileOrder;

    return {
      locked: typeof parsed.locked === "boolean" ? parsed.locked : false,
      mobileOrder,
      modules,
    };
  } catch {
    return fallback;
  }
}

export function saveTimerLayout(layout: TimerLayoutState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      TIMER_LAYOUT_STORAGE_KEY,
      JSON.stringify(layout)
    );
  } catch {
    // ignore storage quota errors
  }
}
