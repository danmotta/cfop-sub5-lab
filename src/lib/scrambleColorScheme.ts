import { useSyncExternalStore } from "react";
import { HIGH_CONTRAST_PALETTE as P } from "@/lib/puzzleSimulators";
import type { PuzzleKind } from "@/types/cfop";

/**
 * Personalização das cores dos diagramas de embaralhamento.
 * Inspirado em csTimer › Configurações › Embaralhamento › "Cores"
 * (colcube / colpyr / colskb / colsq1 / colmgm / colclk).
 *
 * Os simuladores continuam gerando a paleta padrão (HIGH_CONTRAST_PALETTE);
 * a troca acontece apenas na renderização, via remapeamento hex → hex por
 * puzzle. Assim a lógica dos simuladores (e o motor 3×3 único) não muda.
 *
 * Persistência em chave própria do localStorage (não altera as chaves
 * principais do app).
 */

export const SCRAMBLE_COLORS_STORAGE_KEY = "cfop_sub5_scramble_colors_v1";

export type ScrambleColorPuzzle =
  | "cube"
  | "pyram"
  | "skewb"
  | "sq1"
  | "minx"
  | "clock";

export interface ScrambleColorSlot {
  key: string;
  label: string;
  /** Cor padrão gerada pelo simulador (usada como chave de remapeamento). */
  base: string;
}

export interface ScrambleColorPuzzleMeta {
  id: ScrambleColorPuzzle;
  label: string;
  description: string;
  slots: ScrambleColorSlot[];
}

const CUBE_SLOTS: ScrambleColorSlot[] = [
  { key: "U", label: "U · Cima", base: P.white },
  { key: "R", label: "R · Direita", base: P.red },
  { key: "F", label: "F · Frente", base: P.green },
  { key: "D", label: "D · Baixo", base: P.yellow },
  { key: "L", label: "L · Esquerda", base: P.orange },
  { key: "B", label: "B · Trás", base: P.blue },
];

export const SCRAMBLE_COLOR_PUZZLES: ScrambleColorPuzzleMeta[] = [
  {
    id: "cube",
    label: "Cubos NxN",
    description:
      "2×2 a 7×7. Cores definidas na orientação WCA (branco em cima, verde na frente); a orientação CFOP apenas gira o cubo.",
    slots: CUBE_SLOTS,
  },
  {
    id: "pyram",
    label: "Pyraminx",
    description: "Faces F, L, R e base D.",
    slots: [
      { key: "F", label: "F · Frente", base: P.green },
      { key: "L", label: "L · Esquerda", base: P.red },
      { key: "R", label: "R · Direita", base: P.blue },
      { key: "D", label: "D · Base", base: P.yellow },
    ],
  },
  {
    id: "skewb",
    label: "Skewb",
    description: "Seis faces na orientação WCA.",
    slots: CUBE_SLOTS,
  },
  {
    id: "sq1",
    label: "Square-1",
    description: "Topo, base e laterais das peças.",
    slots: CUBE_SLOTS,
  },
  {
    id: "minx",
    label: "Megaminx",
    description: "Doze faces: hemisfério U (U, F, R, BR, BL, L) e hemisfério D.",
    slots: [
      { key: "U", label: "U", base: P.white },
      { key: "F", label: "F", base: P.green },
      { key: "R", label: "R", base: P.red },
      { key: "BR", label: "BR", base: P.cream },
      { key: "BL", label: "BL", base: P.sky },
      { key: "L", label: "L", base: P.purple },
      { key: "D", label: "D", base: P.gray },
      { key: "DFR", label: "DFR", base: P.blue },
      { key: "DBR", label: "DBR", base: P.orange },
      { key: "DB", label: "DB", base: P.darkGreen },
      { key: "DBL", label: "DBL", base: P.pink },
      { key: "DFL", label: "DFL", base: P.yellow },
    ],
  },
  {
    id: "clock",
    label: "Clock",
    description:
      "Faces, ponteiros independentes (frente, verso e 12h), eixo central e marcador.",
    slots: [
      { key: "front", label: "Face frontal", base: "#0f3d7a" },
      { key: "back", label: "Face traseira", base: "#1e293b" },
      { key: "handFront", label: "Ponteiros · Frente", base: "#F8FAFC" },
      { key: "handBack", label: "Ponteiros · Verso", base: "#F8FAFC" },
      { key: "twelve", label: "Ponteiro em 12h", base: "#FACC15" },
      { key: "axis", label: "Eixo central", base: "#FACC15" },
      { key: "marker", label: "Marcador de 12h", base: "#EF4444" },
    ],
  },
];

export type ScrambleColorScheme = Record<ScrambleColorPuzzle, string[]>;

const META_BY_ID = new Map(SCRAMBLE_COLOR_PUZZLES.map((m) => [m.id, m]));

export function getScrambleColorMeta(
  id: ScrambleColorPuzzle
): ScrambleColorPuzzleMeta {
  return META_BY_ID.get(id)!;
}

export function getDefaultColors(id: ScrambleColorPuzzle): string[] {
  return getScrambleColorMeta(id).slots.map((s) => s.base.toLowerCase());
}

export function getDefaultScrambleColorScheme(): ScrambleColorScheme {
  return {
    cube: getDefaultColors("cube"),
    pyram: getDefaultColors("pyram"),
    skewb: getDefaultColors("skewb"),
    sq1: getDefaultColors("sq1"),
    minx: getDefaultColors("minx"),
    clock: getDefaultColors("clock"),
  };
}

/* ---------------------------- Presets ---------------------------- */

export interface ScrambleColorPreset {
  id: string;
  label: string;
  colors: Partial<Record<ScrambleColorPuzzle, string[]>>;
}

// Cores "puras" do csTimer (#fff, #f00, #0d0, #ff0, #fa0, #00f).
const CSTIMER_CUBE = ["#ffffff", "#ff0000", "#00dd00", "#ffff00", "#ffaa00", "#0000ff"];

export const SCRAMBLE_COLOR_PRESETS: ScrambleColorPreset[] = [
  {
    id: "cubolab",
    label: "Padrão CuboLab",
    colors: getDefaultScrambleColorScheme(),
  },
  {
    id: "cstimer",
    label: "Clássico csTimer",
    colors: {
      cube: CSTIMER_CUBE,
      skewb: CSTIMER_CUBE,
      sq1: CSTIMER_CUBE,
      pyram: ["#00dd00", "#ff0000", "#0000ff", "#ffff00"],
      minx: [
        "#ffffff", "#008800", "#ff0000", "#ffffbb", "#88ddff", "#8800ff",
        "#999999", "#0000ff", "#ff8800", "#00ff00", "#ff88ff", "#ffff00",
      ],
      clock: [
        "#3375b2",
        "#55ccff",
        "#ffffff",
        "#ffffff",
        "#ffff00",
        "#ffff00",
        "#ff0000",
      ],
    },
  },
  {
    id: "contrast",
    label: "Alto contraste (daltonismo)",
    colors: {
      // Paleta Okabe-Ito adaptada: separa vermelho/laranja e verde/azul.
      cube: ["#ffffff", "#d55e00", "#009e73", "#f0e442", "#e69f00", "#0072b2"],
      skewb: ["#ffffff", "#d55e00", "#009e73", "#f0e442", "#e69f00", "#0072b2"],
      sq1: ["#ffffff", "#d55e00", "#009e73", "#f0e442", "#e69f00", "#0072b2"],
      pyram: ["#009e73", "#d55e00", "#0072b2", "#f0e442"],
    },
  },
];

/* ------------------------- Validação / código ------------------------- */

const HEX_RE = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

export function normalizeHex(value: string): string | null {
  const v = value.trim().toLowerCase();
  const withHash = v.startsWith("#") ? v : `#${v}`;
  if (!HEX_RE.test(withHash)) return null;
  if (withHash.length === 4) {
    const [, r, g, b] = withHash;
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return withHash;
}

/** Código no estilo csTimer: cores hex concatenadas (ex.: "#fff#f00#0d0..."). */
export function serializeColorCode(colors: string[]): string {
  return colors.join("");
}

export function parseColorCode(
  code: string,
  expected: number
): string[] | null {
  const matches = code.match(/#?[0-9a-f]{6}(?![0-9a-f])|#[0-9a-f]{3}(?![0-9a-f])/gi);
  if (!matches || matches.length !== expected) return null;
  const out: string[] = [];
  for (const m of matches) {
    const n = normalizeHex(m);
    if (!n) return null;
    out.push(n);
  }
  return out;
}

function sanitizeScheme(raw: unknown): ScrambleColorScheme {
  const def = getDefaultScrambleColorScheme();
  if (!raw || typeof raw !== "object") return def;
  const obj = raw as Record<string, unknown>;
  for (const meta of SCRAMBLE_COLOR_PUZZLES) {
    const arr = obj[meta.id];
    if (!Array.isArray(arr)) continue;
    // Migra esquemas antigos de Clock (5 cores) para o novo formato (7 cores).
    const source =
      meta.id === "clock" && arr.length === 5
        ? [arr[0], arr[1], arr[2], arr[2], arr[3], arr[3], arr[4]]
        : arr;
    if (source.length !== meta.slots.length) continue;
    const cleaned = source.map((c) =>
      typeof c === "string" ? normalizeHex(c) : null
    );
    if (cleaned.every((c): c is string => Boolean(c))) {
      def[meta.id] = cleaned as string[];
    }
  }
  return def;
}

/* ----------------------------- Store ----------------------------- */

let current: ScrambleColorScheme | null = null;
const SERVER_SNAPSHOT = getDefaultScrambleColorScheme();
const listeners = new Set<() => void>();

function load(): ScrambleColorScheme {
  if (typeof window === "undefined") return SERVER_SNAPSHOT;
  try {
    const raw = window.localStorage.getItem(SCRAMBLE_COLORS_STORAGE_KEY);
    return sanitizeScheme(raw ? JSON.parse(raw) : null);
  } catch {
    return getDefaultScrambleColorScheme();
  }
}

function getSnapshot(): ScrambleColorScheme {
  if (!current) current = load();
  return current;
}

function getServerSnapshot(): ScrambleColorScheme {
  return SERVER_SNAPSHOT;
}

function emit() {
  for (const l of listeners) l();
}

// Sincroniza entre abas do navegador (um único listener global).
function onStorage(e: StorageEvent) {
  if (e.key === SCRAMBLE_COLORS_STORAGE_KEY) {
    current = load();
    emit();
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1 && typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

function persist(next: ScrambleColorScheme) {
  current = next;
  try {
    window.localStorage.setItem(SCRAMBLE_COLORS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Armazenamento indisponível (modo privado/cota): mantém em memória.
  }
  emit();
}

export function setPuzzleColors(id: ScrambleColorPuzzle, colors: string[]) {
  const meta = getScrambleColorMeta(id);
  if (colors.length !== meta.slots.length) return;
  persist({ ...getSnapshot(), [id]: colors.map((c) => normalizeHex(c) ?? c) });
}

export function setSlotColor(
  id: ScrambleColorPuzzle,
  slotIdx: number,
  color: string
) {
  const hex = normalizeHex(color);
  if (!hex) return;
  const next = [...getSnapshot()[id]];
  next[slotIdx] = hex;
  persist({ ...getSnapshot(), [id]: next });
}

export function applyScrambleColorPreset(
  preset: ScrambleColorPreset,
  only?: ScrambleColorPuzzle
) {
  const next = { ...getSnapshot() };
  for (const meta of SCRAMBLE_COLOR_PUZZLES) {
    if (only && meta.id !== only) continue;
    next[meta.id] = preset.colors[meta.id]
      ? [...preset.colors[meta.id]!]
      : getDefaultColors(meta.id);
  }
  persist(next);
}

export function resetScrambleColors(only?: ScrambleColorPuzzle) {
  if (only) {
    persist({ ...getSnapshot(), [only]: getDefaultColors(only) });
  } else {
    persist(getDefaultScrambleColorScheme());
  }
}

export function useScrambleColorScheme(): ScrambleColorScheme {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/* -------------------------- Remapeamento -------------------------- */

export function puzzleKindToColorPuzzle(
  kind: PuzzleKind
): ScrambleColorPuzzle | null {
  switch (kind) {
    case "222":
    case "333":
    case "444":
    case "555":
    case "666":
    case "777":
      return "cube";
    case "pyram":
    case "skewb":
    case "sq1":
    case "minx":
    case "clock":
      return kind;
    default:
      return null;
  }
}

export type ColorRemap = (hex: string) => string;

const IDENTITY: ColorRemap = (hex) => hex;

/** Cria uma função que troca as cores padrão do simulador pelas escolhidas. */
export function buildColorRemap(
  id: ScrambleColorPuzzle,
  colors: string[]
): ColorRemap {
  const meta = getScrambleColorMeta(id);
  const map = new Map<string, string>();
  let changed = false;
  meta.slots.forEach((slot, i) => {
    const target = colors[i] ?? slot.base;
    const key = slot.base.toLowerCase();
    if (target.toLowerCase() !== key) changed = true;
    map.set(key, target);
  });
  if (!changed) return IDENTITY;
  return (hex) => map.get(hex.toLowerCase()) ?? hex;
}

export function isSchemeCustomized(
  id: ScrambleColorPuzzle,
  colors: string[]
): boolean {
  const def = getDefaultColors(id);
  return colors.some((c, i) => c.toLowerCase() !== def[i]);
}
