import { parseAlgorithm } from "@/lib/cubeUtils";
import type { ScrambleOrientation } from "@/types/cfop";

export const HIGH_CONTRAST_PALETTE = {
  white: "#F8FAFC",
  yellow: "#FACC15",
  green: "#22C55E",
  red: "#EF4444",
  orange: "#F97316",
  blue: "#3B82F6",
  purple: "#A855F7",
  darkGreen: "#15803D",
  pink: "#F472B6",
  cream: "#FEF08A",
  sky: "#38BDF8",
  gray: "#94A3B8",
} as const;

// =========================================================================
// 1. NxN Cube Simulator (2x2 through 7x7)
// Faces: 0=U, 1=R, 2=F, 3=D, 4=L, 5=B
// =========================================================================

function rotFaceCW(face: string[], n: number) {
  const copy = [...face];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      face[c * n + (n - 1 - r)] = copy[r * n + c];
    }
  }
}

function rotFaceCCW(face: string[], n: number) {
  const copy = [...face];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      face[(n - 1 - c) * n + r] = copy[r * n + c];
    }
  }
}

export function turnNxNSlice(faces: string[][], n: number, axisFace: string, depth: number) {
  const [U, R, F, D, L, B] = faces;

  if (depth === 0) {
    if (axisFace === "U") rotFaceCW(U, n);
    if (axisFace === "D") rotFaceCW(D, n);
    if (axisFace === "R") rotFaceCW(R, n);
    if (axisFace === "L") rotFaceCW(L, n);
    if (axisFace === "F") rotFaceCW(F, n);
    if (axisFace === "B") rotFaceCW(B, n);
  }
  if (depth === n - 1) {
    if (axisFace === "U") rotFaceCCW(D, n);
    if (axisFace === "D") rotFaceCCW(U, n);
    if (axisFace === "R") rotFaceCCW(L, n);
    if (axisFace === "L") rotFaceCCW(R, n);
    if (axisFace === "F") rotFaceCCW(B, n);
    if (axisFace === "B") rotFaceCCW(F, n);
  }

  for (let i = 0; i < n; i++) {
    if (axisFace === "U") {
      const idx = depth * n + i;
      const tmp = F[idx];
      F[idx] = R[idx];
      R[idx] = B[idx];
      B[idx] = L[idx];
      L[idx] = tmp;
    } else if (axisFace === "D") {
      const idx = (n - 1 - depth) * n + i;
      const tmp = F[idx];
      F[idx] = L[idx];
      L[idx] = B[idx];
      B[idx] = R[idx];
      R[idx] = tmp;
    } else if (axisFace === "R") {
      const col = n - 1 - depth;
      const bCol = depth;
      const uIdx = i * n + col;
      const fIdx = i * n + col;
      const dIdx = i * n + col;
      const bIdx = (n - 1 - i) * n + bCol;
      const tmp = U[uIdx];
      U[uIdx] = F[fIdx];
      F[fIdx] = D[dIdx];
      D[dIdx] = B[bIdx];
      B[bIdx] = tmp;
    } else if (axisFace === "L") {
      const col = depth;
      const bCol = n - 1 - depth;
      const uIdx = i * n + col;
      const fIdx = i * n + col;
      const dIdx = i * n + col;
      const bIdx = (n - 1 - i) * n + bCol;
      const tmp = U[uIdx];
      U[uIdx] = B[bIdx];
      B[bIdx] = D[dIdx];
      D[dIdx] = F[fIdx];
      F[fIdx] = tmp;
    } else if (axisFace === "F") {
      const uIdx = (n - 1 - depth) * n + i;
      const rIdx = i * n + depth;
      const dIdx = depth * n + (n - 1 - i);
      const lIdx = (n - 1 - i) * n + (n - 1 - depth);
      const tmp = U[uIdx];
      U[uIdx] = L[lIdx];
      L[lIdx] = D[dIdx];
      D[dIdx] = R[rIdx];
      R[rIdx] = tmp;
    } else if (axisFace === "B") {
      const uIdx = depth * n + (n - 1 - i);
      const lIdx = i * n + depth;
      const dIdx = (n - 1 - depth) * n + i;
      const rIdx = (n - 1 - i) * n + (n - 1 - depth);
      const tmp = U[uIdx];
      U[uIdx] = R[rIdx];
      R[rIdx] = D[dIdx];
      D[dIdx] = L[lIdx];
      L[lIdx] = tmp;
    }
  }
}

export function simulateNxNCube(
  n: number,
  scramble: string,
  orientation: ScrambleOrientation
): string[][] {
  const palette =
    orientation === "wca_white_top"
      ? [
          HIGH_CONTRAST_PALETTE.white, // U
          HIGH_CONTRAST_PALETTE.red, // R
          HIGH_CONTRAST_PALETTE.green, // F
          HIGH_CONTRAST_PALETTE.yellow, // D
          HIGH_CONTRAST_PALETTE.orange, // L
          HIGH_CONTRAST_PALETTE.blue, // B
        ]
      : [
          HIGH_CONTRAST_PALETTE.yellow, // U
          HIGH_CONTRAST_PALETTE.orange, // R
          HIGH_CONTRAST_PALETTE.green, // F
          HIGH_CONTRAST_PALETTE.white, // D
          HIGH_CONTRAST_PALETTE.red, // L
          HIGH_CONTRAST_PALETTE.blue, // B
        ];

  const faces = palette.map((col) => Array(n * n).fill(col));

  for (const token of parseAlgorithm(scramble)) {
    // Rotations x, y, z
    const rotMatch = token.match(/^([xyz])(2'|2|')?$/);
    if (rotMatch) {
      const axis = rotMatch[1];
      const mod = rotMatch[2] ?? "";
      const reps = mod === "" ? 1 : mod === "'" ? 3 : 2;
      const face = axis === "x" ? "R" : axis === "y" ? "U" : "F";
      for (let r = 0; r < reps; r++) {
        for (let d = 0; d < n; d++) turnNxNSlice(faces, n, face, d);
      }
      continue;
    }

    // Middle slices M, E, S (for odd cubes / 3x3 subsets)
    const sliceMatch = token.match(/^([MES])(2'|2|')?$/);
    if (sliceMatch && n >= 3) {
      const sl = sliceMatch[1];
      const mod = sliceMatch[2] ?? "";
      const reps = mod === "" ? 1 : mod === "'" ? 3 : 2;
      const face = sl === "M" ? "L" : sl === "E" ? "D" : "F";
      const mid = Math.floor(n / 2);
      for (let r = 0; r < reps; r++) {
        turnNxNSlice(faces, n, face, mid);
      }
      continue;
    }

    // Standard & wide moves: e.g. R, R', R2, Rw, r, 3Rw, 3Rw', U3, U3'
    const m = token.match(/^(\d*)([RLUDFBrludfb])(w?)(3'|3|2'|2|')?$/);
    if (!m) continue;
    const prefixNum = m[1] ? Number(m[1]) : 0;
    const rawFace = m[2];
    const hasW = Boolean(m[3]) || rawFace === rawFace.toLowerCase();
    const mod = m[4] ?? "";
    const reps =
      mod === "" || mod === "3'"
        ? 1
        : mod === "'" || mod === "3"
          ? 3
          : 2;
    const face = rawFace.toUpperCase();
    const layers = hasW ? Math.min(n, prefixNum > 0 ? prefixNum : 2) : 1;

    for (let r = 0; r < reps; r++) {
      for (let d = 0; d < layers; d++) {
        turnNxNSlice(faces, n, face, d);
      }
    }
  }

  return faces;
}

// =========================================================================
// 2. Pyraminx Simulator (4 faces x 9 triangles: F=0, L=1, R=2, D=3)
// Indices per face:
//       0
//     1 2 3
//   4 5 6 7 8
// =========================================================================

function cyc3(arr: string[][], a: [number, number], b: [number, number], c: [number, number]) {
  const tmp = arr[c[0]][c[1]];
  arr[c[0]][c[1]] = arr[b[0]][b[1]];
  arr[b[0]][b[1]] = arr[a[0]][a[1]];
  arr[a[0]][a[1]] = tmp;
}

export function simulatePyraminx(scramble: string): string[][] {
  // F=Green, L=Red, R=Blue, D=Yellow
  const faces = [
    Array(9).fill(HIGH_CONTRAST_PALETTE.green), // 0: F
    Array(9).fill(HIGH_CONTRAST_PALETTE.red), // 1: L
    Array(9).fill(HIGH_CONTRAST_PALETTE.blue), // 2: R
    Array(9).fill(HIGH_CONTRAST_PALETTE.yellow), // 3: D
  ];

  const tipU = () => cyc3(faces, [0, 0], [1, 0], [2, 0]);
  const tipL = () => cyc3(faces, [0, 4], [3, 4], [1, 8]);
  const tipR = () => cyc3(faces, [0, 8], [2, 4], [3, 8]);
  const tipB = () => cyc3(faces, [1, 4], [3, 0], [2, 8]);

  const bodyU = () => {
    tipU();
    cyc3(faces, [0, 1], [1, 1], [2, 1]);
    cyc3(faces, [0, 2], [1, 2], [2, 2]);
    cyc3(faces, [0, 3], [1, 3], [2, 3]);
  };
  const bodyL = () => {
    tipL();
    cyc3(faces, [0, 1], [3, 5], [1, 7]);
    cyc3(faces, [0, 5], [3, 1], [1, 6]);
    cyc3(faces, [0, 6], [3, 6], [1, 3]);
  };
  const bodyR = () => {
    tipR();
    cyc3(faces, [0, 3], [2, 5], [3, 7]);
    cyc3(faces, [0, 7], [2, 6], [3, 3]);
    cyc3(faces, [0, 6], [2, 1], [3, 6]);
  };
  const bodyB = () => {
    tipB();
    cyc3(faces, [1, 1], [3, 1], [2, 7]);
    cyc3(faces, [1, 5], [3, 2], [2, 6]);
    cyc3(faces, [1, 6], [3, 3], [2, 3]);
  };

  for (const token of parseAlgorithm(scramble)) {
    const m = token.match(/^([ULRBulrb])(')?$/);
    if (!m) continue;
    const mv = m[1];
    const reps = m[2] === "'" ? 2 : 1;
    for (let i = 0; i < reps; i++) {
      if (mv === "U") bodyU();
      else if (mv === "L") bodyL();
      else if (mv === "R") bodyR();
      else if (mv === "B") bodyB();
      else if (mv === "u") tipU();
      else if (mv === "l") tipL();
      else if (mv === "r") tipR();
      else if (mv === "b") tipB();
    }
  }

  return faces;
}

// =========================================================================
// 3. Skewb Simulator (6 faces x 5 stickers: 0=center, 1=TL, 2=TR, 3=BR, 4=BL)
// Faces: 0=U, 1=R, 2=F, 3=D, 4=L, 5=B
// =========================================================================

function rotSkewbFaceCW(face: string[], steps = 1) {
  const s = ((steps % 4) + 4) % 4;
  for (let k = 0; k < s; k++) {
    const tmp = face[4];
    face[4] = face[3];
    face[3] = face[2];
    face[2] = face[1];
    face[1] = tmp;
  }
}

export function simulateSkewbAlg(
  scramble: string,
  yellowTop = true
): string[][] {
  const faces = yellowTop
    ? [
        Array(5).fill(HIGH_CONTRAST_PALETTE.yellow), // 0: U
        Array(5).fill(HIGH_CONTRAST_PALETTE.red), // 1: R
        Array(5).fill(HIGH_CONTRAST_PALETTE.green), // 2: F
        Array(5).fill(HIGH_CONTRAST_PALETTE.white), // 3: D
        Array(5).fill(HIGH_CONTRAST_PALETTE.orange), // 4: L
        Array(5).fill(HIGH_CONTRAST_PALETTE.blue), // 5: B
      ]
    : [
        Array(5).fill(HIGH_CONTRAST_PALETTE.white), // 0: U
        Array(5).fill(HIGH_CONTRAST_PALETTE.red), // 1: R
        Array(5).fill(HIGH_CONTRAST_PALETTE.green), // 2: F
        Array(5).fill(HIGH_CONTRAST_PALETTE.yellow), // 3: D
        Array(5).fill(HIGH_CONTRAST_PALETTE.orange), // 4: L
        Array(5).fill(HIGH_CONTRAST_PALETTE.blue), // 5: B
      ];

  // Exact CW 120-degree Skewb corner turns (3 faces meet at each corner):
  // Corner sticks cycle a->b->c along the 3 adjacent faces + 3 center pieces + far-side triangle corners
  const turnUFR = () => {
    // UFR corner (U3, R1, F2): CW looking at UFR cycles U -> R -> F
    cyc3(faces, [0, 0], [1, 0], [2, 0]);
    cyc3(faces, [0, 3], [1, 1], [2, 2]);
    cyc3(faces, [0, 2], [1, 4], [2, 1]);
    cyc3(faces, [0, 4], [1, 2], [2, 3]);
    cyc3(faces, [5, 1], [3, 2], [4, 2]);
  };
  const turnUFL = () => {
    // UFL corner (U4, F1, L2): CW cycles U -> F -> L
    cyc3(faces, [0, 0], [2, 0], [4, 0]);
    cyc3(faces, [0, 4], [2, 1], [4, 2]);
    cyc3(faces, [0, 3], [2, 4], [4, 1]);
    cyc3(faces, [0, 1], [2, 2], [4, 3]);
    cyc3(faces, [1, 1], [3, 1], [5, 2]);
  };
  const turnUBR = () => {
    // UBR corner (U2, B1, R2): CW cycles U -> B -> R
    cyc3(faces, [0, 0], [5, 0], [1, 0]);
    cyc3(faces, [0, 2], [5, 1], [1, 2]);
    cyc3(faces, [0, 1], [5, 4], [1, 1]);
    cyc3(faces, [0, 3], [5, 2], [1, 3]);
    cyc3(faces, [4, 1], [3, 3], [2, 2]);
  };
  const turnULB = () => {
    // ULB corner (U1, L1, B2): CW cycles U -> L -> B
    cyc3(faces, [0, 0], [4, 0], [5, 0]);
    cyc3(faces, [0, 1], [4, 1], [5, 2]);
    cyc3(faces, [0, 4], [4, 4], [5, 1]);
    cyc3(faces, [0, 2], [4, 2], [5, 3]);
    cyc3(faces, [2, 1], [3, 4], [1, 2]);
  };
  const turnDFR = () => {
    // DFR corner (F3, R4, D2): CW cycles F -> R -> D
    cyc3(faces, [2, 0], [1, 0], [3, 0]);
    cyc3(faces, [2, 3], [1, 4], [3, 2]);
    cyc3(faces, [2, 2], [1, 3], [3, 1]);
    cyc3(faces, [2, 4], [1, 1], [3, 3]);
    cyc3(faces, [0, 3], [5, 4], [4, 3]);
  };
  const turnDLF = () => {
    // DLF corner (F4, D1, L3): CW cycles F -> D -> L
    cyc3(faces, [2, 0], [3, 0], [4, 0]);
    cyc3(faces, [2, 4], [3, 1], [4, 3]);
    cyc3(faces, [2, 3], [3, 4], [4, 2]);
    cyc3(faces, [2, 1], [3, 2], [4, 4]);
    cyc3(faces, [0, 4], [1, 4], [5, 3]);
  };
  const turnDRB = () => {
    // DRB corner (R3, B4, D3): CW cycles R -> B -> D
    cyc3(faces, [1, 0], [5, 0], [3, 0]);
    cyc3(faces, [1, 3], [5, 4], [3, 3]);
    cyc3(faces, [1, 2], [5, 3], [3, 2]);
    cyc3(faces, [1, 4], [5, 1], [3, 4]);
    cyc3(faces, [0, 2], [4, 4], [2, 3]);
  };
  const turnDBL = () => {
    // DBL corner (B3, L4, D4): CW cycles B -> L -> D
    cyc3(faces, [5, 0], [4, 0], [3, 0]);
    cyc3(faces, [5, 3], [4, 4], [3, 4]);
    cyc3(faces, [5, 2], [4, 3], [3, 3]);
    cyc3(faces, [5, 4], [4, 1], [3, 1]);
    cyc3(faces, [0, 1], [2, 4], [1, 3]);
  };

  const rotX = () => {
    // U -> B -> D -> F (following R)
    const tmp = faces[0];
    faces[0] = faces[2];
    faces[2] = faces[3];
    faces[3] = faces[5];
    faces[5] = tmp;
    rotSkewbFaceCW(faces[1], 1);
    rotSkewbFaceCW(faces[4], 3);
    rotSkewbFaceCW(faces[5], 2);
    rotSkewbFaceCW(faces[3], 2);
  };
  const rotY = () => {
    // F -> L -> B -> R (following U)
    const tmp = faces[2];
    faces[2] = faces[1];
    faces[1] = faces[5];
    faces[5] = faces[4];
    faces[4] = tmp;
    rotSkewbFaceCW(faces[0], 1);
    rotSkewbFaceCW(faces[3], 3);
  };
  const rotZ = () => {
    // U -> R -> D -> L (following F)
    const tmp = faces[0];
    faces[0] = faces[4];
    faces[4] = faces[3];
    faces[3] = faces[1];
    faces[1] = tmp;
    rotSkewbFaceCW(faces[2], 1);
    rotSkewbFaceCW(faces[5], 3);
    rotSkewbFaceCW(faces[0], 1);
    rotSkewbFaceCW(faces[1], 1);
    rotSkewbFaceCW(faces[3], 1);
    rotSkewbFaceCW(faces[4], 1);
  };

  // Expand Sarah's Advanced shorthand (H = Sledgehammer, S = Hedgeslammer)
  const expanded = scramble
    .replace(/[()]/g, " ")
    .replace(/\bH\b/g, "r' l r l'")
    .replace(/\bS\b/g, "l r' l' r");

  for (const token of expanded.trim().split(/\s+/).filter(Boolean)) {
    const rot = token.match(/^([xyz])(2'|2|')?$/);
    if (rot) {
      const reps = rot[2] === "'" ? 3 : rot[2]?.startsWith("2") ? 2 : 1;
      for (let i = 0; i < reps; i++) {
        if (rot[1] === "x") rotX();
        else if (rot[1] === "y") rotY();
        else rotZ();
      }
      continue;
    }

    const m = token.match(/^([ULRBulrb])(2'|2|')?$/);
    if (!m) continue;
    const mv = m[1];
    const mod = m[2] ?? "";
    const reps = mod === "'" || mod.startsWith("2") ? 2 : 1;
    for (let i = 0; i < reps; i++) {
      if (mv === "r") turnDFR();
      else if (mv === "l") turnDLF();
      else if (mv === "b") turnDBL();
      else if (mv === "u") turnUFL();
      else if (mv === "R") turnUBR();
      else if (mv === "L") turnUFL();
      else if (mv === "B") turnDRB();
      else if (mv === "U") turnULB();
    }
  }

  return faces;
}

export function simulateSkewb(scramble: string): string[][] {
  const faces = [
    Array(5).fill(HIGH_CONTRAST_PALETTE.white), // 0: U
    Array(5).fill(HIGH_CONTRAST_PALETTE.red), // 1: R
    Array(5).fill(HIGH_CONTRAST_PALETTE.green), // 2: F
    Array(5).fill(HIGH_CONTRAST_PALETTE.yellow), // 3: D
    Array(5).fill(HIGH_CONTRAST_PALETTE.orange), // 4: L
    Array(5).fill(HIGH_CONTRAST_PALETTE.blue), // 5: B
  ];

  // FCN Skewb axes (U, L, R, B)
  // U = UBL corner, R = DBR corner, L = DFL corner, B = DBL corner
  const moveR = () => {
    // R rotates DBR corner (R3, D3, B4) -> actually R: DBR touches R, B, D
    cyc3(faces, [1, 0], [3, 0], [5, 0]);
    cyc3(faces, [1, 3], [3, 2], [5, 4]);
    cyc3(faces, [1, 2], [3, 3], [5, 1]);
    cyc3(faces, [1, 4], [3, 1], [5, 3]);
    cyc3(faces, [0, 2], [2, 3], [4, 4]);
  };
  const moveL = () => {
    // L rotates DFL corner (F4, L3, D1)
    cyc3(faces, [2, 0], [4, 0], [3, 0]);
    cyc3(faces, [2, 4], [4, 3], [3, 1]);
    cyc3(faces, [2, 1], [4, 2], [3, 2]);
    cyc3(faces, [2, 3], [4, 4], [3, 4]);
    cyc3(faces, [0, 4], [5, 3], [1, 4]);
  };
  const moveU = () => {
    // U rotates UBL corner (U1, L1, B2)
    cyc3(faces, [0, 0], [4, 0], [5, 0]);
    cyc3(faces, [0, 1], [4, 1], [5, 2]);
    cyc3(faces, [0, 2], [4, 4], [5, 3]);
    cyc3(faces, [0, 4], [4, 2], [5, 1]);
    cyc3(faces, [2, 1], [3, 4], [1, 2]);
  };
  const moveB = () => {
    // B rotates DBL corner (B3, L4, D4)
    cyc3(faces, [5, 0], [4, 0], [3, 0]);
    cyc3(faces, [5, 3], [4, 4], [3, 4]);
    cyc3(faces, [5, 2], [4, 1], [3, 3]);
    cyc3(faces, [5, 4], [4, 3], [3, 1]);
    cyc3(faces, [0, 1], [1, 3], [2, 4]);
  };

  for (const token of parseAlgorithm(scramble)) {
    const m = token.match(/^([ULRB])(')?$/);
    if (!m) continue;
    const reps = m[2] === "'" ? 2 : 1;
    for (let i = 0; i < reps; i++) {
      if (m[1] === "R") moveR();
      else if (m[1] === "L") moveL();
      else if (m[1] === "U") moveU();
      else if (m[1] === "B") moveB();
    }
  }

  return faces;
}

// =========================================================================
// 4. Clock Simulator (9 front dials + 9 back dials, 0..11)
// =========================================================================

export function simulateClock(scramble: string): {
  front: number[];
  back: number[];
} {
  const front = Array(9).fill(0);
  const back = Array(9).fill(0);

  // Dials affected on active face per move
  const FRONT_MAP: Record<string, number[]> = {
    UR: [1, 2, 4, 5],
    DR: [4, 5, 7, 8],
    DL: [3, 4, 6, 7],
    UL: [0, 1, 3, 4],
    U: [0, 1, 2, 3, 4, 5],
    R: [1, 2, 4, 5, 7, 8],
    D: [3, 4, 5, 6, 7, 8],
    L: [0, 1, 3, 4, 6, 7],
    ALL: [0, 1, 2, 3, 4, 5, 6, 7, 8],
  };

  // Back corner dials coupled with front pins (always corners: UR->back UL(0), DR->back DL(6), DL->back DR(8), UL->back UR(2))
  const BACK_CORNERS: Record<string, number[]> = {
    UR: [0],
    DR: [6],
    DL: [8],
    UL: [2],
    U: [0, 2],
    R: [0, 6],
    D: [6, 8],
    L: [2, 8],
    ALL: [0, 2, 6, 8],
  };

  let flipped = false;
  for (const token of scramble.trim().split(/\s+/).filter(Boolean)) {
    if (token === "y2") {
      flipped = !flipped;
      continue;
    }
    const m = token.match(/^(UR|DR|DL|UL|ALL|U|R|D|L)(\d+)([+-])$/);
    if (!m) continue;
    const pin = m[1];
    const hours = Number(m[2]);
    const delta = m[3] === "+" ? hours : -hours;

    const activeDials = flipped ? back : front;
    const oppositeDials = flipped ? front : back;

    for (const idx of FRONT_MAP[pin] ?? []) {
      activeDials[idx] = (((activeDials[idx] + delta) % 12) + 12) % 12;
    }
    for (const idx of BACK_CORNERS[pin] ?? []) {
      oppositeDials[idx] = (((oppositeDials[idx] - delta) % 12) + 12) % 12;
    }
  }

  return { front, back };
}

// =========================================================================
// 5. Square-1 Simulator (12 30-degree units on Top and Bottom)
// =========================================================================

export interface Sq1Piece {
  kind: "edge" | "corner";
  topColor: string;
  sideColors: string[]; // [outer] for edge, [left, right] for corner
}

export interface Sq1Unit {
  piece: Sq1Piece;
  part: 0 | 1; // corners span 2 units (part 0, part 1)
}

export interface Sq1State {
  top: { piece: Sq1Piece; startUnit: number }[];
  bottom: { piece: Sq1Piece; startUnit: number }[];
  flippedMiddle: boolean;
}

export const SQ1_BOT_RIGHT_INDICES = [11, 0, 1, 2, 3, 4] as const;

export function createSolvedSq1Raw(): {
  top: Sq1Unit[];
  bot: Sq1Unit[];
  flippedMiddle: boolean;
} {
  // Top (U = White, F = Green, R = Red, B = Blue, L = Orange, D = Yellow)
  const W = HIGH_CONTRAST_PALETTE.white;
  const Y = HIGH_CONTRAST_PALETTE.yellow;
  const G = HIGH_CONTRAST_PALETTE.green;
  const R = HIGH_CONTRAST_PALETTE.red;
  const B = HIGH_CONTRAST_PALETTE.blue;
  const O = HIGH_CONTRAST_PALETTE.orange;

  const makeCorner = (topColor: string, s1: string, s2: string): Sq1Unit[] => {
    const p: Sq1Piece = { kind: "corner", topColor, sideColors: [s1, s2] };
    return [
      { piece: p, part: 0 },
      { piece: p, part: 1 },
    ];
  };
  const makeEdge = (topColor: string, s: string): Sq1Unit[] => {
    const p: Sq1Piece = { kind: "edge", topColor, sideColors: [s] };
    return [{ piece: p, part: 0 }];
  };

  // U layer (viewed from top, CW starting at -75deg = Back-Right slice boundary):
  // Right half of slice: indices 0..5 (UBR, UR, UFR, UF)
  const top: Sq1Unit[] = [
    ...makeCorner(W, B, R), // UBR (0..1)
    ...makeEdge(W, R),      // UR (2)
    ...makeCorner(W, R, G), // UFR (3..4)
    ...makeEdge(W, G),      // UF (5)
    ...makeCorner(W, G, O), // UFL (6..7)
    ...makeEdge(W, O),      // UL (8)
    ...makeCorner(W, O, B), // ULB (9..10)
    ...makeEdge(W, B),      // UB (11)
  ];

  // D layer (viewed from bottom via x2: F at top, R at right, B at bottom, L at left; CW starting at -75deg):
  // In 3D, the slice plane cuts between DLF(9..10)/DF(11) at -105deg and DRB(3..4)/DB(5) at +75deg.
  // Right half of slice: indices [11, 0, 1, 2, 3, 4] (DF, DFR, DR, DRB)
  const bot: Sq1Unit[] = [
    ...makeCorner(Y, G, R), // DFR (0..1)
    ...makeEdge(Y, R),      // DR (2)
    ...makeCorner(Y, R, B), // DRB (3..4)
    ...makeEdge(Y, B),      // DB (5)
    ...makeCorner(Y, B, O), // DBL (6..7)
    ...makeEdge(Y, O),      // DL (8)
    ...makeCorner(Y, O, G), // DLF (9..10)
    ...makeEdge(Y, G),      // DF (11)
  ];

  return { top, bot, flippedMiddle: false };
}

export function rotateSq1RingCW(arr: Sq1Unit[], steps: number): Sq1Unit[] {
  const s = ((steps % 12) + 12) % 12;
  if (s === 0) return arr;
  return [...arr.slice(12 - s), ...arr.slice(0, 12 - s)];
}

export function canSq1Slice(top: Sq1Unit[], bot: Sq1Unit[]): boolean {
  return (
    top[0].part === 0 &&
    top[6].part === 0 &&
    bot[11].part === 0 &&
    bot[5].part === 0
  );
}

export function applySq1Slice(
  top: Sq1Unit[],
  bot: Sq1Unit[]
): { top: Sq1Unit[]; bot: Sq1Unit[] } {
  const newTop = [...top];
  const newBot = [...bot];
  for (let k = 0; k < 6; k++) {
    const bIdx = SQ1_BOT_RIGHT_INDICES[k];
    newTop[k] = bot[bIdx];
    newBot[bIdx] = top[k];
  }
  return { top: newTop, bot: newBot };
}

function extractRingPieces(units: Sq1Unit[]): { piece: Sq1Piece; startUnit: number }[] {
  const out: { piece: Sq1Piece; startUnit: number }[] = [];
  for (let i = 0; i < 12; i++) {
    if (units[i].part === 0) {
      out.push({ piece: units[i].piece, startUnit: i });
    }
  }
  return out;
}

export function simulateSquare1(scramble: string): Sq1State {
  let { top, bot, flippedMiddle } = createSolvedSq1Raw();

  // Split by "/" and "(a,b)"
  const tokens = scramble
    .replace(/\s+/g, "")
    .match(/\/|\(-?\d+,-?\d+\)/g);

  if (tokens) {
    for (const tok of tokens) {
      if (tok === "/") {
        if (canSq1Slice(top, bot)) {
          const next = applySq1Slice(top, bot);
          top = next.top;
          bot = next.bot;
          flippedMiddle = !flippedMiddle;
        }
      } else {
        const m = tok.match(/\((-?\d+),(-?\d+)\)/);
        if (m) {
          const a = Number(m[1]);
          const b = Number(m[2]);
          top = rotateSq1RingCW(top, a);
          bot = rotateSq1RingCW(bot, b);
        }
      }
    }
  }

  return {
    top: extractRingPieces(top),
    bottom: extractRingPieces(bot),
    flippedMiddle,
  };
}

// =========================================================================
// 6. Megaminx Simulator (12 pentagonal faces x 11 stickers)
// Faces: 0=U, 1=F, 2=R, 3=BR, 4=BL, 5=L, 6=D, 7=DFR, 8=DBR, 9=DB, 10=DBL, 11=DFL
// =========================================================================

export function simulateMegaminx(scramble: string): string[][] {
  const P = HIGH_CONTRAST_PALETTE;
  const palette = [
    P.white,     // 0: U
    P.green,     // 1: F
    P.red,       // 2: R
    P.cream,     // 3: BR
    P.sky,       // 4: BL
    P.purple,    // 5: L
    P.gray,      // 6: D
    P.blue,      // 7: DFR
    P.orange,    // 8: DBR
    P.darkGreen, // 9: DB
    P.pink,      // 10: DBL
    P.yellow,    // 11: DFL
  ];

  // Each face has 11 stickers: 0=center, 1..5=edges, 6..10=corners
  const faces = palette.map((c) => Array(11).fill(c));

  const rotFace = (fIdx: number, cwSteps: number) => {
    const f = faces[fIdx];
    const s = ((cwSteps % 5) + 5) % 5;
    if (s === 0) return;
    const edges = f.slice(1, 6);
    const corners = f.slice(6, 11);
    for (let i = 0; i < 5; i++) {
      f[1 + ((i + s) % 5)] = edges[i];
      f[6 + ((i + s) % 5)] = corners[i];
    }
  };

  // Cycle 5 stickers across faces
  const cyc5 = (coords: [number, number][]) => {
    const tmp = faces[coords[4][0]][coords[4][1]];
    for (let i = 4; i >= 1; i--) {
      faces[coords[i][0]][coords[i][1]] =
        faces[coords[i - 1][0]][coords[i - 1][1]];
    }
    faces[coords[0][0]][coords[0][1]] = tmp;
  };

  const turnU = (cw = true) => {
    rotFace(0, cw ? 1 : 4);
    const ring = cw ? [1, 5, 4, 3, 2] : [1, 2, 3, 4, 5];
    cyc5(ring.map((f) => [f, 1]));
    cyc5(ring.map((f) => [f, 6]));
    cyc5(ring.map((f) => [f, 7]));
  };

  const turnR = (cw = true) => {
    rotFace(2, cw ? 1 : 4);
    const seq: [number, number][] = cw
      ? [[0, 2], [3, 5], [8, 1], [7, 2], [1, 2]]
      : [[1, 2], [7, 2], [8, 1], [3, 5], [0, 2]];
    cyc5(seq);
    const c1: [number, number][] = cw
      ? [[0, 7], [3, 10], [8, 6], [7, 7], [1, 7]]
      : [[1, 7], [7, 7], [8, 6], [3, 10], [0, 7]];
    cyc5(c1);
    const c2: [number, number][] = cw
      ? [[0, 8], [3, 6], [8, 7], [7, 8], [1, 8]]
      : [[1, 8], [7, 8], [8, 7], [3, 6], [0, 8]];
    cyc5(c2);
  };

  const turnF = (cw = true) => {
    rotFace(1, cw ? 1 : 4);
    const seq: [number, number][] = cw
      ? [[0, 3], [2, 5], [7, 1], [11, 2], [5, 2]]
      : [[5, 2], [11, 2], [7, 1], [2, 5], [0, 3]];
    cyc5(seq);
    const c1: [number, number][] = cw
      ? [[0, 8], [2, 10], [7, 6], [11, 7], [5, 7]]
      : [[5, 7], [11, 7], [7, 6], [2, 10], [0, 8]];
    cyc5(c1);
    const c2: [number, number][] = cw
      ? [[0, 9], [2, 6], [7, 7], [11, 8], [5, 8]]
      : [[5, 8], [11, 8], [7, 7], [2, 6], [0, 9]];
    cyc5(c2);
  };

  // Pochmann wide hemisphere turns R++ / R-- / D++ / D--
  const pochmannR = (plus: boolean) => {
    // Rotates R hemisphere (2,3,8,7 + U/F/D/DB) by 2/5 turn (visual scramble mixing)
    const reps = plus ? 2 : 3;
    for (let k = 0; k < reps; k++) {
      rotFace(2, 1);
      rotFace(3, 1);
      rotFace(8, 1);
      turnR(true);
      cyc5([[0, 0], [9, 0], [6, 0], [11, 0], [1, 0]].map(([f]) => [f, 3]));
      cyc5([[0, 0], [9, 0], [6, 0], [11, 0], [1, 0]].map(([f]) => [f, 8]));
      cyc5([[0, 0], [9, 0], [6, 0], [11, 0], [1, 0]].map(([f]) => [f, 4]));
      cyc5([[0, 0], [9, 0], [6, 0], [11, 0], [1, 0]].map(([f]) => [f, 9]));
    }
  };

  const pochmannD = (plus: boolean) => {
    const reps = plus ? 2 : 3;
    for (let k = 0; k < reps; k++) {
      rotFace(6, 1);
      const ring = [1, 2, 3, 4, 5];
      cyc5(ring.map((f) => [f, 3]));
      cyc5(ring.map((f) => [f, 4]));
      cyc5(ring.map((f) => [f, 8]));
      cyc5(ring.map((f) => [f, 9]));
      cyc5(ring.map((f) => [f, 10]));
      const dRing = [7, 8, 9, 10, 11];
      cyc5(dRing.map((f) => [f, 1]));
      cyc5(dRing.map((f) => [f, 2]));
      cyc5(dRing.map((f) => [f, 6]));
      cyc5(dRing.map((f) => [f, 7]));
    }
  };

  for (const token of scramble.trim().split(/\s+/).filter(Boolean)) {
    if (token === "R++") pochmannR(true);
    else if (token === "R--") pochmannR(false);
    else if (token === "D++") pochmannD(true);
    else if (token === "D--") pochmannD(false);
    else if (token === "U") turnU(true);
    else if (token === "U'") turnU(false);
    else if (token === "U2") { turnU(true); turnU(true); }
    else if (token === "U2'") { turnU(false); turnU(false); }
    else if (token === "R") turnR(true);
    else if (token === "R'") turnR(false);
    else if (token === "R2") { turnR(true); turnR(true); }
    else if (token === "F") turnF(true);
    else if (token === "F'") turnF(false);
    else if (token === "F2") { turnF(true); turnF(true); }
  }

  return faces;
}
