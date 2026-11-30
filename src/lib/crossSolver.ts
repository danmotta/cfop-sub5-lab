import { HIGH_CONTRAST_PALETTE } from "./puzzleSimulators";
import {
  applyMoveToken3x3,
  createSolved3x3,
  isBottomCrossSolved,
  parseMoves3x3,
  type Cube3x3Faces,
} from "./cubeSim3x3Extended";

/**
 * Optimal 6-Color 3x3 Cross Solver (HTM <= 8) using IDA* backed by exact
 * 2-edge pruning tables derived directly from our 3x3 simulator.
 */

export interface CrossColorResult {
  face: "D" | "U" | "F" | "B" | "L" | "R";
  label: string;
  colorName: string;
  hex: string;
  /** Cube rotation from WCA (White top / Green front) to put this color on Bottom (D) */
  inspectionRotation: string;
  optimalMoves: number;
  solution: string;
}

const HTM_MOVES = [
  "U", "U2", "U'",
  "D", "D2", "D'",
  "R", "R2", "R'",
  "L", "L2", "L'",
  "F", "F2", "F'",
  "B", "B2", "B'",
] as const;

// Face axis index for move pruning: U=0, D=1, R=2, L=3, F=4, B=5
const MOVE_AXIS = HTM_MOVES.map((m) =>
  m[0] === "U" ? 0 : m[0] === "D" ? 1 : m[0] === "R" ? 2 : m[0] === "L" ? 3 : m[0] === "F" ? 4 : 5
);

// 12 edge slots as [faceA, idxA, faceB, idxB] on Cube3x3Faces (0=U, 1=R, 2=F, 3=D, 4=L, 5=B)
// Slots 0..3 are the bottom Cross edges: DF=0, DR=1, DB=2, DL=3
const EDGE_SLOTS: readonly [number, number, number, number][] = [
  [3, 1, 2, 7], // 0: DF (primary D sticker, secondary F)
  [3, 5, 1, 7], // 1: DR
  [3, 7, 5, 7], // 2: DB
  [3, 3, 4, 7], // 3: DL
  [0, 7, 2, 1], // 4: UF
  [0, 5, 1, 1], // 5: UR
  [0, 1, 5, 1], // 6: UB
  [0, 3, 4, 1], // 7: UL
  [2, 5, 1, 3], // 8: FR
  [5, 3, 1, 5], // 9: BR
  [5, 5, 4, 3], // 10: BL
  [2, 3, 4, 5], // 11: FL
];

// Each edge i has unique tag pair (A_i, B_i) so we can track exact slot & orientation after any move
let initialized = false;
let moveTable: Int8Array; // 18 * 24
let distPairs: Uint8Array[]; // 6 tables of 24 * 24

function buildEdgeMoveTable(): Int8Array {
  const tbl = new Int8Array(18 * 24);
  const blank: Cube3x3Faces = [
    Array(9).fill("."),
    Array(9).fill("."),
    Array(9).fill("."),
    Array(9).fill("."),
    Array(9).fill("."),
    Array(9).fill("."),
  ];

  // Put each edge state (slot * 2 + ori) onto a clean tagged cube, apply each move, find destination
  for (let s = 0; s < 12; s++) {
    for (let ori = 0; ori < 2; ori++) {
      const state = s * 2 + ori;
      for (let m = 0; m < 18; m++) {
        const test: Cube3x3Faces = blank.map((f) => [...f]) as Cube3x3Faces;
        const [fa, ia, fb, ib] = EDGE_SLOTS[s];
        test[fa][ia] = ori === 0 ? "X" : "Y";
        test[fb][ib] = ori === 0 ? "Y" : "X";
        applyMoveToken3x3(test, HTM_MOVES[m]);

        let nextState = -1;
        for (let ds = 0; ds < 12; ds++) {
          const [dfa, dia, dfb, dib] = EDGE_SLOTS[ds];
          const c1 = test[dfa][dia];
          const c2 = test[dfb][dib];
          if (c1 === "X" && c2 === "Y") {
            nextState = ds * 2;
            break;
          }
          if (c1 === "Y" && c2 === "X") {
            nextState = ds * 2 + 1;
            break;
          }
        }
        tbl[m * 24 + state] = nextState;
      }
    }
  }
  return tbl;
}

function buildPairDistTable(targetA: number, targetB: number): Uint8Array {
  const dist = new Uint8Array(576);
  dist.fill(255);
  const start = targetA * 24 + targetB;
  dist[start] = 0;
  const queue = new Int16Array(576);
  let head = 0;
  let tail = 0;
  queue[tail++] = start;

  while (head < tail) {
    const cur = queue[head++];
    const d = dist[cur];
    const sa = Math.floor(cur / 24);
    const sb = cur % 24;
    for (let m = 0; m < 18; m++) {
      const na = moveTable[m * 24 + sa];
      const nb = moveTable[m * 24 + sb];
      const nxt = na * 24 + nb;
      if (dist[nxt] === 255) {
        dist[nxt] = d + 1;
        queue[tail++] = nxt;
      }
    }
  }
  return dist;
}

function ensureInit() {
  if (initialized) return;
  moveTable = buildEdgeMoveTable();
  // Solved states for DF=0, DR=2, DB=4, DL=6
  distPairs = [
    buildPairDistTable(0, 2), // DF + DR
    buildPairDistTable(0, 4), // DF + DB
    buildPairDistTable(0, 6), // DF + DL
    buildPairDistTable(2, 4), // DR + DB
    buildPairDistTable(2, 6), // DR + DL
    buildPairDistTable(4, 6), // DB + DL
  ];
  initialized = true;
}

function heuristic(e0: number, e1: number, e2: number, e3: number): number {
  let h = distPairs[0][e0 * 24 + e1];
  const h1 = distPairs[1][e0 * 24 + e2];
  if (h1 > h) h = h1;
  const h2 = distPairs[2][e0 * 24 + e3];
  if (h2 > h) h = h2;
  const h3 = distPairs[3][e1 * 24 + e2];
  if (h3 > h) h = h3;
  const h4 = distPairs[4][e1 * 24 + e3];
  if (h4 > h) h = h4;
  const h5 = distPairs[5][e2 * 24 + e3];
  if (h5 > h) h = h5;
  return h;
}

function extractCrossEdgesFromFaces(faces: Cube3x3Faces): [number, number, number, number] {
  // Bottom center color D[4] and side centers [F, R, B, L] determine the 4 cross edges
  const dCol = faces[3][4];
  const sideCenters = [faces[2][4], faces[1][4], faces[5][4], faces[4][4]]; // F, R, B, L

  const found: [number, number, number, number] = [-1, -1, -1, -1];
  for (let i = 0; i < 4; i++) {
    const sCol = sideCenters[i];
    for (let slot = 0; slot < 12; slot++) {
      const [fa, ia, fb, ib] = EDGE_SLOTS[slot];
      const a = faces[fa][ia];
      const b = faces[fb][ib];
      if (a === dCol && b === sCol) {
        found[i] = slot * 2;
        break;
      }
      if (b === dCol && a === sCol) {
        found[i] = slot * 2 + 1;
        break;
      }
    }
  }
  return found;
}

function solveBottomCrossEdges(edges: [number, number, number, number]): string[] {
  ensureInit();
  const [e0, e1, e2, e3] = edges;
  if (e0 === 0 && e1 === 2 && e2 === 4 && e3 === 6) {
    return [];
  }

  const path: number[] = [];

  function dfs(
    a: number,
    b: number,
    c: number,
    d: number,
    depthLeft: number,
    lastAxis: number,
    prevAxis: number
  ): boolean {
    const h = heuristic(a, b, c, d);
    if (h > depthLeft) return false;
    if (h === 0) return a === 0 && b === 2 && c === 4 && d === 6;

    for (let m = 0; m < 18; m++) {
      const axis = MOVE_AXIS[m];
      if (axis === lastAxis) continue;
      // Canonical order for commuting opposite faces (U<D -> 0/1, R<L -> 2/3, F<B -> 4/5)
      if ((axis ^ 1) === lastAxis) {
        if ((axis & 1) === 0) continue; // enforce even after odd? wait: if lastAxis=1 (D) and axis=0 (U), allow; if lastAxis=0 (U) and axis=1 (D), allow; prune the other way:
        // Wait: (axis & 1) === 1 && lastAxis === axis - 1 => enforce e.g. D before U, skip U->D? Actually skip if axis < lastAxis and axis^1 === lastAxis, AND prune U -> D -> U via prevAxis === axis!
        if (axis < lastAxis) continue;
      }
      if (prevAxis === axis && (lastAxis ^ 1) === axis) continue;

      const na = moveTable[m * 24 + a];
      const nb = moveTable[m * 24 + b];
      const nc = moveTable[m * 24 + c];
      const nd = moveTable[m * 24 + d];

      path.push(m);
      if (dfs(na, nb, nc, nd, depthLeft - 1, axis, lastAxis)) {
        return true;
      }
      path.pop();
    }
    return false;
  }

  const startH = heuristic(e0, e1, e2, e3);
  for (let maxD = startH; maxD <= 8; maxD++) {
    if (dfs(e0, e1, e2, e3, maxD, -1, -1)) {
      return path.map((mIdx) => HTM_MOVES[mIdx]);
    }
  }
  return [];
}

const CROSS_ORIENTATIONS: {
  face: CrossColorResult["face"];
  label: string;
  colorName: string;
  hex: string;
  inspectionRotation: string;
}[] = [
  {
    face: "D",
    label: "Amarela (D)",
    colorName: "Amarela",
    hex: HIGH_CONTRAST_PALETTE.yellow,
    inspectionRotation: "",
  },
  {
    face: "U",
    label: "Branca (x2)",
    colorName: "Branca",
    hex: HIGH_CONTRAST_PALETTE.white,
    inspectionRotation: "x2",
  },
  {
    face: "F",
    label: "Verde (x')",
    colorName: "Verde",
    hex: HIGH_CONTRAST_PALETTE.green,
    inspectionRotation: "x'",
  },
  {
    face: "B",
    label: "Azul (x)",
    colorName: "Azul",
    hex: HIGH_CONTRAST_PALETTE.blue,
    inspectionRotation: "x",
  },
  {
    face: "R",
    label: "Vermelha (z)",
    colorName: "Vermelha",
    hex: HIGH_CONTRAST_PALETTE.red,
    inspectionRotation: "z",
  },
  {
    face: "L",
    label: "Laranja (z')",
    colorName: "Laranja",
    hex: HIGH_CONTRAST_PALETTE.orange,
    inspectionRotation: "z'",
  },
];

/**
 * Solves the 3x3 cross across all 6 faces starting from WCA scramble orientation
 * (White on U, Green on F, Red on R).
 */
export function solveAllSixCrosses(scramble: string): CrossColorResult[] {
  const baseScrambled = createSolved3x3("wca_white_top");
  for (const tok of parseMoves3x3(scramble)) {
    applyMoveToken3x3(baseScrambled, tok);
  }

  const results: CrossColorResult[] = CROSS_ORIENTATIONS.map((ori) => {
    const oriented: Cube3x3Faces = baseScrambled.map((f) => [...f]) as Cube3x3Faces;
    if (ori.inspectionRotation) {
      applyMoveToken3x3(oriented, ori.inspectionRotation);
    }

    if (isBottomCrossSolved(oriented)) {
      return {
        ...ori,
        optimalMoves: 0,
        solution: "(Cruz já montada!)",
      };
    }

    const edges = extractCrossEdgesFromFaces(oriented);
    const moves = solveBottomCrossEdges(edges);
    return {
      ...ori,
      optimalMoves: moves.length,
      solution: moves.join(" "),
    };
  });

  return results.sort((a, b) => a.optimalMoves - b.optimalMoves);
}
