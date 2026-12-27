import { invertAlgorithm, parseAlgorithm } from "@/lib/cubeUtils";
import type { F2lCase, F2lSlot, ScdbCase } from "@/types/cfop";

export type CubeColor = "U" | "R" | "F" | "D" | "L" | "B";

const FL_FACE_MAP: Record<string, string> = {
  R: "L",
  L: "R",
  r: "l",
  l: "r",
  Rw: "Lw",
  Lw: "Rw",
};

const BR_FACE_MAP: Record<string, string> = {
  F: "B",
  B: "F",
  f: "b",
  b: "f",
  Fw: "Bw",
  Bw: "Fw",
};

const BL_FACE_MAP: Record<string, string> = {
  R: "L",
  L: "R",
  r: "l",
  l: "r",
  Rw: "Lw",
  Lw: "Rw",
  F: "B",
  B: "F",
  f: "b",
  b: "f",
  Fw: "Bw",
  Bw: "Fw",
};

// Axes whose direction does NOT invert under each slot transform
const FL_KEEP_DIR = new Set(["M", "x"]);
const BR_KEEP_DIR = new Set(["S", "z"]);
const BL_INVERT_DIR = new Set(["M", "S", "x", "z"]);

function transformMove(token: string, slot: F2lSlot): string {
  if (slot === "FR") return token;
  const match = token.match(/^([RLUDFBrludfbMESxyz]w?)(2'|2|')?$/);
  if (!match) return token;
  const base = match[1];
  const mod = match[2] ?? "";

  let nextBase = base;
  let invert = false;

  if (slot === "FL") {
    nextBase = FL_FACE_MAP[base] ?? base;
    invert = !FL_KEEP_DIR.has(base);
  } else if (slot === "BR") {
    nextBase = BR_FACE_MAP[base] ?? base;
    invert = !BR_KEEP_DIR.has(base);
  } else if (slot === "BL") {
    nextBase = BL_FACE_MAP[base] ?? base;
    invert = BL_INVERT_DIR.has(base);
  }

  let nextMod = mod;
  if (invert && mod !== "2" && mod !== "2'") {
    nextMod = mod === "'" ? "" : "'";
  }
  return `${nextBase}${nextMod}`;
}

/**
 * Adapts a canonical FR F2L algorithm to any of the 4 slots (FR, FL, BR, BL):
 * - FR: identity
 * - FL: horizontal mirror (R <-> L, F <-> F', U <-> U')
 * - BR: front-back mirror (F <-> B, R <-> R', U <-> U') keeping fast R/U right-hand execution
 * - BL: y2 rotation (R <-> L, F <-> B, direction preserved on outer/U/D/y)
 */
export function adaptAlgToSlot(alg: string, targetSlot: F2lSlot): string {
  const tokens = parseAlgorithm(alg);
  if (tokens.length === 0) return "";
  if (targetSlot === "FR") return tokens.join(" ");
  return tokens.map((t) => transformMove(t, targetSlot)).join(" ");
}

/**
 * Resolves the active algorithm for a given F2L case and slot,
 * respecting user per-slot overrides or adapting the base FR algorithm.
 */
export function getActiveAlgForSlot(f2lCase: F2lCase, slot: F2lSlot): string {
  const override = f2lCase.slotOverrides?.[slot];
  if (override && override.trim().length > 0) {
    return override.trim();
  }
  return adaptAlgToSlot(f2lCase.selectedAlg, slot);
}

/**
 * Generates the inverse setup scramble for the selected slot.
 */
export function getF2lSetupScramble(alg: string): string {
  return invertAlgorithm(alg);
}

/**
 * Adapts an F2lCase into a ScdbCase so it can be launched directly in
 * SessionTab's scdb_set_drill flow while preserving the active slot.
 */
export function f2lCaseToScdbCase(f2lCase: F2lCase, slot: F2lSlot): ScdbCase {
  const activeAlg = getActiveAlgForSlot(f2lCase, slot);
  const setup = getF2lSetupScramble(activeAlg);
  return {
    id: f2lCase.id,
    code: f2lCase.code,
    model: "3x3",
    setId: "F2L",
    subgroup: `${f2lCase.category} · Slot ${slot}`,
    setup,
    standardAlg: activeAlg,
    orientations: [
      {
        index: 0,
        label: `Slot ${slot}`,
        algs: [activeAlg],
      },
    ],
    visual: { kind: "badge" },
  };
}

// =========================================================================
// Lightweight 54-sticker 3x3 simulator for accurate isometric F2L rendering
// Layout: U:0..8, R:9..17, F:18..26, D:27..35, L:36..44, B:45..53
// =========================================================================

function solvedStickers(): CubeColor[] {
  const colors: CubeColor[] = ["U", "R", "F", "D", "L", "B"];
  const out: CubeColor[] = [];
  for (let f = 0; f < 6; f++) {
    for (let i = 0; i < 9; i++) out.push(colors[f]);
  }
  return out;
}

function cycle4<T>(arr: T[], a: number, b: number, c: number, d: number) {
  const tmp = arr[d];
  arr[d] = arr[c];
  arr[c] = arr[b];
  arr[b] = arr[a];
  arr[a] = tmp;
}

function rotFaceCW<T>(arr: T[], off: number) {
  cycle4(arr, off + 0, off + 2, off + 8, off + 6);
  cycle4(arr, off + 1, off + 5, off + 7, off + 3);
}

function moveU<T>(c: T[]) {
  rotFaceCW(c, 0);
  cycle4(c, 18, 36, 45, 9);
  cycle4(c, 19, 37, 46, 10);
  cycle4(c, 20, 38, 47, 11);
}

function moveD<T>(c: T[]) {
  rotFaceCW(c, 27);
  cycle4(c, 24, 15, 51, 42);
  cycle4(c, 25, 16, 52, 43);
  cycle4(c, 26, 17, 53, 44);
}

function moveR<T>(c: T[]) {
  rotFaceCW(c, 9);
  cycle4(c, 2, 51, 29, 20);
  cycle4(c, 5, 48, 32, 23);
  cycle4(c, 8, 45, 35, 26);
}

function moveL<T>(c: T[]) {
  rotFaceCW(c, 36);
  cycle4(c, 0, 18, 27, 53);
  cycle4(c, 3, 21, 30, 50);
  cycle4(c, 6, 24, 33, 47);
}

function moveF<T>(c: T[]) {
  rotFaceCW(c, 18);
  cycle4(c, 6, 9, 29, 44);
  cycle4(c, 7, 12, 28, 41);
  cycle4(c, 8, 15, 27, 38);
}

function moveB<T>(c: T[]) {
  rotFaceCW(c, 45);
  cycle4(c, 2, 36, 33, 17);
  cycle4(c, 1, 39, 34, 14);
  cycle4(c, 0, 42, 35, 11);
}

function moveM<T>(c: T[]) {
  cycle4(c, 1, 19, 28, 52);
  cycle4(c, 4, 22, 31, 49);
  cycle4(c, 7, 25, 34, 46);
}

function moveE<T>(c: T[]) {
  cycle4(c, 21, 12, 48, 39);
  cycle4(c, 22, 13, 49, 40);
  cycle4(c, 23, 14, 50, 41);
}

function moveS<T>(c: T[]) {
  cycle4(c, 3, 10, 32, 43);
  cycle4(c, 4, 13, 31, 40);
  cycle4(c, 5, 16, 30, 37);
}

function applyBase<T>(c: T[], base: string) {
  switch (base) {
    case "U": moveU(c); break;
    case "D": moveD(c); break;
    case "R": moveR(c); break;
    case "L": moveL(c); break;
    case "F": moveF(c); break;
    case "B": moveB(c); break;
    case "M": moveM(c); break;
    case "E": moveE(c); break;
    case "S": moveS(c); break;
    case "u": case "Uw": moveU(c); moveE(c); moveE(c); moveE(c); break;
    case "d": case "Dw": moveD(c); moveE(c); break;
    case "r": case "Rw": moveR(c); moveM(c); moveM(c); moveM(c); break;
    case "l": case "Lw": moveL(c); moveM(c); break;
    case "f": case "Fw": moveF(c); moveS(c); break;
    case "b": case "Bw": moveB(c); moveS(c); moveS(c); moveS(c); break;
    case "x": moveR(c); moveM(c); moveM(c); moveM(c); moveL(c); moveL(c); moveL(c); break;
    case "y": moveU(c); moveE(c); moveE(c); moveE(c); moveD(c); moveD(c); moveD(c); break;
    case "z": moveF(c); moveS(c); moveB(c); moveB(c); moveB(c); break;
  }
}

function applyAlg(c: CubeColor[], alg: string) {
  for (const token of parseAlgorithm(alg)) {
    const match = token.match(/^([RLUDFBrludfbMESxyz]w?)(2'|2|')?$/);
    if (!match) continue;
    const base = match[1];
    const mod = match[2] ?? "";
    const reps = mod === "" ? 1 : mod === "'" ? 3 : 2;
    for (let i = 0; i < reps; i++) applyBase(c, base);
  }
}

const SLOT_CORNER_INDICES: Record<F2lSlot, [number, number, number]> = {
  FR: [29, 26, 15], // DFR: D, F, R
  FL: [27, 24, 44], // DFL: D, F, L
  BR: [35, 51, 17], // DBR: D, B, R
  BL: [33, 53, 42], // DBL: D, B, L
};

const SLOT_EDGE_INDICES: Record<F2lSlot, [number, number]> = {
  FR: [23, 12], // FR: F, R
  FL: [21, 41], // FL: F, L
  BR: [48, 14], // BR: B, R
  BL: [50, 39], // BL: B, L
};

export interface ComputedF2lStickers {
  stickers: CubeColor[];
  cornerStickerIndices: Set<number>;
  edgeStickerIndices: Set<number>;
}

/**
 * Computes the exact pre-algorithm 54-sticker state for an F2L algorithm
 * and identifies which stickers belong to the target corner & edge of `slot`.
 */
export function computeF2lStickers(
  alg: string,
  slot: F2lSlot
): ComputedF2lStickers {
  // Determine net center rotation of alg so pre-state keeps standard orientation
  const c0 = solvedStickers();
  applyAlg(c0, alg);

  const xRots = ["", "x", "x'", "x2"];
  const yRots = ["", "y", "y'", "y2"];
  const zRots = ["", "z", "z'", "z2"];
  let netRot = "";

  outer: for (const xr of xRots) {
    for (const yr of yRots) {
      for (const zr of zRots) {
        const seq = [xr, yr, zr].filter(Boolean).join(" ");
        const t = solvedStickers();
        if (seq) applyAlg(t, seq);
        if (
          t[4] === c0[4] &&
          t[13] === c0[13] &&
          t[22] === c0[22] &&
          t[31] === c0[31] &&
          t[40] === c0[40] &&
          t[49] === c0[49]
        ) {
          netRot = seq;
          break outer;
        }
      }
    }
  }

  // Track piece IDs (0..53) through the exact same pre-state transform
  const ids = Array.from({ length: 54 }, (_, i) => i);
  const inv = invertAlgorithm(alg);

  const applyIds = (seq: string) => {
    for (const token of parseAlgorithm(seq)) {
      const match = token.match(/^([RLUDFBrludfbMESxyz]w?)(2'|2|')?$/);
      if (!match) continue;
      const base = match[1];
      const mod = match[2] ?? "";
      const reps = mod === "" ? 1 : mod === "'" ? 3 : 2;
      for (let i = 0; i < reps; i++) applyBase(ids, base);
    }
  };

  if (netRot) applyIds(netRot);
  if (inv) applyIds(inv);

  const baseSolved = solvedStickers();
  const stickers = ids.map((origIdx) => baseSolved[origIdx]);

  const cornerTargets = new Set<number>(SLOT_CORNER_INDICES[slot]);
  const edgeTargets = new Set<number>(SLOT_EDGE_INDICES[slot]);

  const cornerStickerIndices = new Set<number>();
  const edgeStickerIndices = new Set<number>();

  for (let pos = 0; pos < 54; pos++) {
    if (cornerTargets.has(ids[pos])) cornerStickerIndices.add(pos);
    if (edgeTargets.has(ids[pos])) edgeStickerIndices.add(pos);
  }

  return { stickers, cornerStickerIndices, edgeStickerIndices };
}
