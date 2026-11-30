import { HIGH_CONTRAST_PALETTE, turnNxNSlice } from "./puzzleSimulators";

/**
 * Extended 3x3 cube state simulator supporting standard, wide (r/Rw/u/Uw/d/Dw/l/Lw/f/Fw/b/Bw),
 * slice (M/E/S), and full cube rotations (x/y/z), with "'" and "2"/"2'" modifiers.
 *
 * Face order: 0=U, 1=R, 2=F, 3=D, 4=L, 5=B (each 9 stickers row-major).
 */

export type Cube3x3Faces = [
  string[],
  string[],
  string[],
  string[],
  string[],
  string[],
];

export type OrientationTheme = "wca_white_top" | "cfop_yellow_top";

export function createSolved3x3(
  orientation: OrientationTheme = "cfop_yellow_top"
): Cube3x3Faces {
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
          HIGH_CONTRAST_PALETTE.orange, // R (note: wait! check standard CFOP WCA Y-top rotation: x2 from WCA keeps Green F, Blue B, Red L, Orange R)
          HIGH_CONTRAST_PALETTE.green, // F
          HIGH_CONTRAST_PALETTE.white, // D
          HIGH_CONTRAST_PALETTE.red, // L
          HIGH_CONTRAST_PALETTE.blue, // B
        ];

  return [
    Array(9).fill(palette[0]),
    Array(9).fill(palette[1]),
    Array(9).fill(palette[2]),
    Array(9).fill(palette[3]),
    Array(9).fill(palette[4]),
    Array(9).fill(palette[5]),
  ];
}

export function cloneFaces3x3(faces: Cube3x3Faces): Cube3x3Faces {
  return [
    [...faces[0]],
    [...faces[1]],
    [...faces[2]],
    [...faces[3]],
    [...faces[4]],
    [...faces[5]],
  ];
}

export function parseMoves3x3(alg: string): string[] {
  return alg
    .replace(/[()]/g, " ")
    .replace(/WIDE-([RLUDFBrludfb])/gi, (_, f: string) => f.toLowerCase())
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

export function applyMoveToken3x3(faces: Cube3x3Faces, token: string): Cube3x3Faces {
  const clean = token.trim();
  if (!clean) return faces;

  const rotMatch = clean.match(/^([xyz])(2'|2|')?$/);
  if (rotMatch) {
    const axis = rotMatch[1];
    const mod = rotMatch[2] ?? "";
    const reps = mod === "" ? 1 : mod === "'" ? 3 : 2;
    const face = axis === "x" ? "R" : axis === "y" ? "U" : "F";
    for (let r = 0; r < reps; r++) {
      for (let d = 0; d < 3; d++) turnNxNSlice(faces, 3, face, d);
    }
    return faces;
  }

  const sliceMatch = clean.match(/^([MES])(2'|2|')?$/);
  if (sliceMatch) {
    const sl = sliceMatch[1];
    const mod = sliceMatch[2] ?? "";
    const reps = mod === "" ? 1 : mod === "'" ? 3 : 2;
    const face = sl === "M" ? "L" : sl === "E" ? "D" : "F";
    for (let r = 0; r < reps; r++) {
      turnNxNSlice(faces, 3, face, 1);
    }
    return faces;
  }

  const m = clean.match(/^([RLUDFBrludfb])(w?)(3'|3|2'|2|')?$/);
  if (!m) return faces;
  const rawFace = m[1];
  const hasW = Boolean(m[2]) || rawFace === rawFace.toLowerCase();
  const mod = m[3] ?? "";
  const reps =
    mod === "" || mod === "3'"
      ? 1
      : mod === "'" || mod === "3"
        ? 3
        : 2;
  const face = rawFace.toUpperCase();
  const layers = hasW ? 2 : 1;

  for (let r = 0; r < reps; r++) {
    for (let d = 0; d < layers; d++) {
      turnNxNSlice(faces, 3, face, d);
    }
  }
  return faces;
}

export function simulate3x3Extended(
  alg: string,
  orientation: OrientationTheme = "cfop_yellow_top"
): Cube3x3Faces {
  const faces = createSolved3x3(orientation);
  for (const token of parseMoves3x3(alg)) {
    applyMoveToken3x3(faces, token);
  }
  return faces;
}

export function isSolved3x3Faces(faces: Cube3x3Faces): boolean {
  return faces.every((face) => face.every((sticker) => sticker === face[4]));
}

export function isBottomCrossSolved(faces: Cube3x3Faces): boolean {
  // Check D face cross edges [1, 3, 5, 7] match D center [4],
  // and adjacent F[7]==F[4], L[7]==L[4], R[7]==R[4], B[7]==B[4]
  const [_, R, F, D, L, B] = faces;
  return (
    D[1] === D[4] &&
    D[3] === D[4] &&
    D[5] === D[4] &&
    D[7] === D[4] &&
    F[7] === F[4] &&
    R[7] === R[4] &&
    B[7] === B[4] &&
    L[7] === L[4]
  );
}
