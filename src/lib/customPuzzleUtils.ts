import type {
  CfopCase,
  CustomPuzzleId,
  ScdbCase,
  ScdbVisual,
} from "@/types/cfop";
import {
  countMoves,
  invertAlgorithm,
  invertMove,
  parseAlgorithm,
  type NotationValidationResult,
} from "./cubeUtils";
import {
  HIGH_CONTRAST_PALETTE,
  simulateMegaminx,
  simulateNxNCube,
  simulatePyraminx,
  simulateSkewbAlg,
  simulateSquare1,
} from "./puzzleSimulators";

export interface CustomPuzzleOption {
  id: CustomPuzzleId;
  label: string;
  shortLabel: string;
  inCatalog: boolean;
  supportsAutoDiagram: boolean;
  notationHint: string;
  algPlaceholder: string;
  codePlaceholder: string;
  categoryPlaceholder: string;
}

export const CUSTOM_PUZZLE_OPTIONS: CustomPuzzleOption[] = [
  {
    id: "3x3",
    label: "3×3×3",
    shortLabel: "3×3",
    inCatalog: true,
    supportsAutoDiagram: true,
    notationHint:
      "Aceita notação padrão 3×3 (R L U D F B, wide r l u d f b / Rw, slices M E S, rotações x y z, ', 2 e parênteses).",
    algPlaceholder: "Ex: (R U R' U') R' F R F' ou U R U' R' U' F' U F",
    codePlaceholder: "Ex: F2L 23, COLL T4, WV 12",
    categoryPlaceholder: "Ex: Corner in Slot, T-Set, Triggers",
  },
  {
    id: "2x2",
    label: "2×2×2",
    shortLabel: "2×2",
    inCatalog: true,
    supportsAutoDiagram: true,
    notationHint:
      "Aceita notação 2×2 (R L U D F B, rotações x y z, modificadores ', 2, 2' e parênteses).",
    algPlaceholder: "Ex: R U R' U' R' F R2 U' R' U' R U R' F'",
    codePlaceholder: "Ex: CLL T3, EG-1 Anti-Sune 2, PBL Adj/Adj",
    categoryPlaceholder: "Ex: T-Set, Anti-Sune, Ortega",
  },
  {
    id: "4x4",
    label: "4×4×4",
    shortLabel: "4×4",
    inCatalog: true,
    supportsAutoDiagram: true,
    notationHint:
      "Aceita notação 4×4 (R L U D F B, wide Rw/2Rw/3Rw ou r l u d f b, fatias 2R/2L/M/E/S, rotações x y z, ', 2).",
    algPlaceholder: "Ex: Rw U2 x Rw U2 Rw U2 Rw' U2 Lw U2 Rw' U2 Rw U2 Rw' U2 Rw'",
    codePlaceholder: "Ex: OLL Parity, PLL Adj, L2E Flip",
    categoryPlaceholder: "Ex: Paridade, Últimas Arestas",
  },
  {
    id: "5x5",
    label: "5×5×5",
    shortLabel: "5×5",
    inCatalog: true,
    supportsAutoDiagram: true,
    notationHint:
      "Aceita notação 5×5 (R..B, wide Rw/2Rw/3Rw ou r..b, fatias 2R/3R/M/E/S, rotações x y z, ', 2).",
    algPlaceholder: "Ex: Rw' U' R' U R' F R F' Rw",
    codePlaceholder: "Ex: L2E Wing Swap, L2C T-Center",
    categoryPlaceholder: "Ex: Last 2 Edges, Last 2 Centers",
  },
  {
    id: "6x6",
    label: "6×6×6",
    shortLabel: "6×6",
    inCatalog: false,
    supportsAutoDiagram: true,
    notationHint:
      "Aceita notação 6×6 (R..B, wide até 5Rw / r..b, fatias 2R..5R, M E S, rotações x y z, ', 2).",
    algPlaceholder: "Ex: 3Rw U2 3Rw' U2 3Rw U2 3Rw'",
    codePlaceholder: "Ex: L2E Inner Wing, OLL Parity 6×6",
    categoryPlaceholder: "Ex: Paridade, Centros, Arestas",
  },
  {
    id: "7x7",
    label: "7×7×7",
    shortLabel: "7×7",
    inCatalog: false,
    supportsAutoDiagram: true,
    notationHint:
      "Aceita notação 7×7 (R..B, wide até 6Rw / r..b, fatias 2R..6R, M E S, rotações x y z, ', 2).",
    algPlaceholder: "Ex: 3Rw U2 3Rw' U2 3Rw U2 3Rw'",
    codePlaceholder: "Ex: L2C Oblique, L2E Outer",
    categoryPlaceholder: "Ex: Comutadores de Centro, Arestas",
  },
  {
    id: "Megaminx",
    label: "Megaminx",
    shortLabel: "Megaminx",
    inCatalog: true,
    supportsAutoDiagram: true,
    notationHint:
      "Aceita notação Megaminx (R L U D F B, BR BL FR FL DR DL, wide r l u f, Pochmann R++/R--/D++/D--, rotações x y z, ', 2, 2').",
    algPlaceholder: "Ex: R U R' U R U2' R' ou F R U R' U' F'",
    codePlaceholder: "Ex: Megaminx OLL 14, PLL E3",
    categoryPlaceholder: "Ex: Last Layer, Edge Orientation",
  },
  {
    id: "Pyraminx",
    label: "Pyraminx",
    shortLabel: "Pyraminx",
    inCatalog: true,
    supportsAutoDiagram: true,
    notationHint:
      "Aceita notação Pyraminx (R L U B, pontas r l u b, rotações x y z e inverso ').",
    algPlaceholder: "Ex: R' L R L' U L' U' L",
    codePlaceholder: "Ex: L4E Sledge, L3E CW",
    categoryPlaceholder: "Ex: L4E, L3E, Top First",
  },
  {
    id: "Skewb",
    label: "Skewb",
    shortLabel: "Skewb",
    inCatalog: true,
    supportsAutoDiagram: true,
    notationHint:
      "Aceita notação Skewb (R L U B, Sarah's/RubikSkewb r l u b H S, rotações x y z e modificadores ', 2).",
    algPlaceholder: "Ex: R' L R L' ou r' R r R'",
    codePlaceholder: "Ex: Sarah's Adv 12, Pure Pi",
    categoryPlaceholder: "Ex: Pi, Peanut, U-Perm",
  },
  {
    id: "SQ1",
    label: "Square-1",
    shortLabel: "SQ1",
    inCatalog: true,
    supportsAutoDiagram: true,
    notationHint:
      "Aceita notação Square-1 com pares (a,b) de -6 a 6 e slices / (ex: (1,0) / (-3,0) / (3,3) / (0,-3) /).",
    algPlaceholder: "Ex: (1,0) / (-1,-1) / (0,1)",
    codePlaceholder: "Ex: Adj/Adj EP, OLL Parity SQ1, Kite/Scallop",
    categoryPlaceholder: "Ex: Cubeshape, EP, Paridade",
  },
  {
    id: "OTHER",
    label: "Outro",
    shortLabel: "Outro",
    inCatalog: false,
    supportsAutoDiagram: false,
    notationHint:
      "Notação livre: escreva qualquer sequência de movimentos para puzzles não listados (ex: FTO, Clock, Kilominx).",
    algPlaceholder: "Ex: R U R' U' ou qualquer notação do seu puzzle",
    codePlaceholder: "Ex: FTO L3T 1, Clock Pin 4",
    categoryPlaceholder: "Ex: Última Camada, Triggers",
  },
];

export const CUSTOM_PUZZLE_BY_ID: Record<CustomPuzzleId, CustomPuzzleOption> =
  Object.fromEntries(
    CUSTOM_PUZZLE_OPTIONS.map((opt) => [opt.id, opt])
  ) as Record<CustomPuzzleId, CustomPuzzleOption>;

export interface StagePreset {
  id: string;
  label: string;
  hint: string;
}

const STAGE_PRESETS_BY_PUZZLE: Record<CustomPuzzleId, StagePreset[]> = {
  "3x3": [
    { id: "F2L", label: "F2L", hint: "Pares / Inserções" },
    { id: "OLL", label: "OLL", hint: "OLL Extra" },
    { id: "PLL", label: "PLL", hint: "PLL Extra" },
    { id: "COLL", label: "COLL", hint: "Cantos + OLL" },
    { id: "WV", label: "WV", hint: "Winter Variation" },
    { id: "ZBLL", label: "ZBLL", hint: "1-Look LL" },
    { id: "CUSTOM", label: "CUSTOM", hint: "Conjunto próprio" },
  ],
  "2x2": [
    { id: "CLL", label: "CLL", hint: "1-Look LL (face resolvida)" },
    { id: "EG1", label: "EG-1", hint: "1-Look (barra adjacente)" },
    { id: "EG2", label: "EG-2", hint: "1-Look (troca diagonal)" },
    { id: "OrtegaOLL", label: "Ortega OLL", hint: "Orientação da camada U" },
    { id: "OrtegaPBL", label: "Ortega PBL", hint: "Permutação das 2 camadas" },
    { id: "CUSTOM", label: "CUSTOM", hint: "Conjunto próprio" },
  ],
  "4x4": [
    { id: "OLLParity", label: "OLL Parity", hint: "Paridade de orientação" },
    { id: "PLLParity", label: "PLL Parity", hint: "Paridade de permutação" },
    { id: "L2E", label: "L2E", hint: "Últimas 2 arestas" },
    { id: "L2C", label: "L2C", hint: "Últimos 2 centros" },
    { id: "CUSTOM", label: "CUSTOM", hint: "Conjunto próprio" },
  ],
  "5x5": [
    { id: "L2E", label: "L2E", hint: "Últimas 2 arestas" },
    { id: "L2C", label: "L2C", hint: "Últimos 2 centros" },
    { id: "Parity", label: "Paridade", hint: "Flip / Paridade de wing" },
    { id: "CUSTOM", label: "CUSTOM", hint: "Conjunto próprio" },
  ],
  "6x6": [
    { id: "L2E", label: "L2E", hint: "Últimas 2 arestas" },
    { id: "L2C", label: "L2C", hint: "Últimos 2 centros" },
    { id: "Parity", label: "Paridade", hint: "OLL / PLL Parity" },
    { id: "CUSTOM", label: "CUSTOM", hint: "Conjunto próprio" },
  ],
  "7x7": [
    { id: "L2E", label: "L2E", hint: "Últimas 2 arestas" },
    { id: "L2C", label: "L2C", hint: "Últimos 2 centros" },
    { id: "Parity", label: "Paridade", hint: "Paridade de arestas" },
    { id: "CUSTOM", label: "CUSTOM", hint: "Conjunto próprio" },
  ],
  Megaminx: [
    { id: "MegaminxOLL", label: "OLL", hint: "Orientação da última camada" },
    { id: "MegaminxPLL", label: "PLL", hint: "Permutação da última camada" },
    { id: "MegaminxEO", label: "EO", hint: "Orientação de arestas" },
    { id: "MegaminxCO", label: "CO", hint: "Orientação de cantos" },
    { id: "MegaminxEP", label: "EP", hint: "Permutação de arestas" },
    { id: "MegaminxCP", label: "CP", hint: "Permutação de cantos" },
    { id: "CUSTOM", label: "CUSTOM", hint: "Conjunto próprio" },
  ],
  Pyraminx: [
    { id: "L4E", label: "L4E", hint: "Últimas 4 arestas" },
    { id: "L3E", label: "L3E", hint: "Últimas 3 arestas" },
    { id: "CUSTOM", label: "CUSTOM", hint: "Conjunto próprio" },
  ],
  Skewb: [
    { id: "SarahsAdvanced", label: "Sarah's Adv", hint: "Sarah's Advanced" },
    { id: "NS", label: "NS", hint: "NS / 1-Look" },
    { id: "EG", label: "EG", hint: "EG / Camada avançada" },
    { id: "CUSTOM", label: "CUSTOM", hint: "Conjunto próprio" },
  ],
  SQ1: [
    { id: "SQ1CS", label: "Cubeshape", hint: "Forma de cubo (CS)" },
    { id: "SQ1CO", label: "CO", hint: "Orientação de cantos" },
    { id: "SQ1EO", label: "EO", hint: "Orientação de arestas" },
    { id: "SQ1CP", label: "CP", hint: "Permutação de cantos" },
    { id: "SQ1EP", label: "EP", hint: "Permutação de arestas" },
    { id: "SQ1Parity", label: "Parity", hint: "Paridade Square-1" },
    { id: "Lin", label: "Lin", hint: "Método Lin" },
    { id: "CUSTOM", label: "CUSTOM", hint: "Conjunto próprio" },
  ],
  OTHER: [{ id: "CUSTOM", label: "CUSTOM", hint: "Conjunto próprio" }],
};

export function getStagePresetsForPuzzle(puzzle: CustomPuzzleId): StagePreset[] {
  return STAGE_PRESETS_BY_PUZZLE[puzzle] ?? STAGE_PRESETS_BY_PUZZLE["3x3"];
}

export function resolveCasePuzzle(c: Pick<CfopCase, "puzzle">): CustomPuzzleId {
  return c.puzzle && c.puzzle in CUSTOM_PUZZLE_BY_ID ? c.puzzle : "3x3";
}

export function getPuzzleDisplayName(
  puzzle: CustomPuzzleId,
  customPuzzleName?: string
): string {
  if (puzzle === "OTHER" && customPuzzleName?.trim()) {
    return customPuzzleName.trim();
  }
  return CUSTOM_PUZZLE_BY_ID[puzzle]?.label ?? puzzle;
}

export function getPuzzleShortLabel(
  puzzle: CustomPuzzleId,
  customPuzzleName?: string
): string {
  if (puzzle === "OTHER" && customPuzzleName?.trim()) {
    return customPuzzleName.trim();
  }
  return CUSTOM_PUZZLE_BY_ID[puzzle]?.shortLabel ?? puzzle;
}

export function isCatalogPuzzleId(value: string): value is CustomPuzzleId {
  return (
    value in CUSTOM_PUZZLE_BY_ID &&
    CUSTOM_PUZZLE_BY_ID[value as CustomPuzzleId].inCatalog
  );
}

// =========================================================================
// Per-Puzzle Strict Notation Validation & Inverse Setup
// =========================================================================

const REGEX_BY_PUZZLE: Partial<Record<CustomPuzzleId, RegExp>> = {
  "3x3": /^([RLUDFBrludfbMESxyz]w?)(2'|2|')?$/,
  "2x2": /^([RLUDFBxyz])(2'|2|')?$/,
  "4x4": /^([2-3]?[RLUDFB]w?|[2-3]?[rludfb]|[MESxyz])(2'|2|')?$/,
  "5x5": /^([2-4]?[RLUDFB]w?|[2-4]?[rludfb]|[MESxyz])(2'|2|')?$/,
  "6x6": /^([2-5]?[RLUDFB]w?|[2-5]?[rludfb]|[MESxyz])(2'|2|')?$/,
  "7x7": /^([2-6]?[RLUDFB]w?|[2-6]?[rludfb]|[MESxyz])(2'|2|')?$/,
  Pyraminx: /^([RLUBrlubxyz])(')?$/,
  Skewb: /^([RLUBrlubHSxyz])(2'|2|')?$/,
  Megaminx:
    /^((R|D)(\+\+|--)|([RLUDFB]|BR|BL|FR|FL|DR|DL|[rlufdb]|[xyz])(2'|2|')?)$/,
};

interface Sq1ParseResult {
  valid: boolean;
  tokens: string[];
  invalidTokens: string[];
  sliceCount: number;
}

function parseSq1Algorithm(alg: string): Sq1ParseResult {
  const trimmed = alg.trim();
  if (!trimmed) {
    return { valid: false, tokens: [], invalidTokens: [], sliceCount: 0 };
  }

  // Match slices "/" or pairs "(a,b)" or bare "a,b"
  const tokenRegex = /\/|\(\s*-?\d+\s*,\s*-?\d+\s*\)|-?\d+\s*,\s*-?\d+/g;
  const tokens: string[] = [];
  const invalidTokens: string[] = [];
  let sliceCount = 0;

  let cursor = 0;
  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(trimmed)) !== null) {
    const gap = trimmed.slice(cursor, match.index).trim();
    if (gap) {
      invalidTokens.push(...gap.split(/\s+/).filter(Boolean));
    }
    const raw = match[0];
    if (raw === "/") {
      tokens.push("/");
      sliceCount += 1;
    } else {
      const m = raw.match(/(-?\d+)\s*,\s*(-?\d+)/);
      if (m) {
        const a = Number(m[1]);
        const b = Number(m[2]);
        if (a < -6 || a > 6 || b < -6 || b > 6) {
          invalidTokens.push(raw);
        } else {
          tokens.push(`(${a},${b})`);
        }
      }
    }
    cursor = match.index + raw.length;
  }

  const tail = trimmed.slice(cursor).trim();
  if (tail) {
    invalidTokens.push(...tail.split(/\s+/).filter(Boolean));
  }

  return {
    valid: tokens.length > 0 && invalidTokens.length === 0,
    tokens,
    invalidTokens,
    sliceCount,
  };
}

export function validatePuzzleNotation(
  puzzle: CustomPuzzleId,
  alg: string
): NotationValidationResult {
  const trimmed = alg.trim();
  if (!trimmed) {
    return { valid: false, invalidTokens: [], moveCount: 0 };
  }

  if (puzzle === "OTHER") {
    const tokens = trimmed.split(/\s+/).filter(Boolean);
    return { valid: tokens.length > 0, invalidTokens: [], moveCount: tokens.length };
  }

  if (puzzle === "SQ1") {
    const parsed = parseSq1Algorithm(trimmed);
    return {
      valid: parsed.valid,
      invalidTokens: parsed.invalidTokens,
      moveCount: parsed.sliceCount > 0 ? parsed.sliceCount : parsed.tokens.length,
    };
  }

  const tokens = parseAlgorithm(trimmed);
  if (tokens.length === 0) {
    return { valid: false, invalidTokens: [], moveCount: 0 };
  }

  const regex = REGEX_BY_PUZZLE[puzzle] ?? REGEX_BY_PUZZLE["3x3"]!;
  const invalidTokens = tokens.filter((t) => !regex.test(t));

  return {
    valid: invalidTokens.length === 0,
    invalidTokens,
    moveCount:
      puzzle === "3x3"
        ? countMoves(trimmed)
        : tokens.filter((t) => !/^[xyz]/.test(t)).length,
  };
}

export function invertPuzzleAlgorithm(
  puzzle: CustomPuzzleId,
  alg: string
): string {
  const trimmed = alg.trim();
  if (!trimmed || puzzle === "OTHER") return "";

  if (puzzle === "SQ1") {
    const parsed = parseSq1Algorithm(trimmed);
    if (!parsed.valid) return "";
    return [...parsed.tokens]
      .reverse()
      .map((tok) => {
        if (tok === "/") return "/";
        const m = tok.match(/\((-?\d+),(-?\d+)\)/);
        if (!m) return tok;
        const a = Number(m[1]);
        const b = Number(m[2]);
        const invA = a === 0 ? 0 : a === 6 || a === -6 ? 6 : -a;
        const invB = b === 0 ? 0 : b === 6 || b === -6 ? 6 : -b;
        return `(${invA},${invB})`;
      })
      .join(" ");
  }

  if (puzzle === "Megaminx") {
    const tokens = parseAlgorithm(trimmed);
    if (tokens.length === 0) return "";
    return [...tokens]
      .reverse()
      .map((t) => {
        if (t.endsWith("++")) return `${t.slice(0, -2)}--`;
        if (t.endsWith("--")) return `${t.slice(0, -2)}++`;
        if (t.endsWith("2'")) return t.slice(0, -1); // 2' -> 2
        if (t.endsWith("2")) return `${t}'`; // on pentagon, inverse of 2 is 2'
        if (t.endsWith("'")) return t.slice(0, -1);
        return `${t}'`;
      })
      .join(" ");
  }

  if (puzzle === "Skewb") {
    const tokens = parseAlgorithm(trimmed);
    if (tokens.length === 0) return "";
    return [...tokens]
      .reverse()
      .map((t) => {
        if (t === "H") return "S";
        if (t === "S") return "H";
        return invertMove(t);
      })
      .join(" ");
  }

  if (puzzle === "Pyraminx") {
    const tokens = parseAlgorithm(trimmed);
    if (tokens.length === 0) return "";
    return [...tokens].reverse().map(invertMove).join(" ");
  }

  // NxN (2x2..7x7)
  if (puzzle === "3x3" || puzzle === "2x2") {
    return invertAlgorithm(trimmed);
  }

  // Big cubes (4x4..7x7): preserve exact slice prefixes without 3x3 simplification collisions
  const tokens = parseAlgorithm(trimmed);
  if (tokens.length === 0) return "";
  return [...tokens].reverse().map(invertMove).join(" ");
}

// =========================================================================
// Auto SVG Visual Generator for Custom Multi-Puzzle Cases
// =========================================================================

const HEX_TO_SCDB_CHAR: Record<string, string> = {
  [HIGH_CONTRAST_PALETTE.yellow]: "y",
  [HIGH_CONTRAST_PALETTE.white]: "w",
  [HIGH_CONTRAST_PALETTE.green]: "g",
  [HIGH_CONTRAST_PALETTE.blue]: "b",
  [HIGH_CONTRAST_PALETTE.red]: "r",
  [HIGH_CONTRAST_PALETTE.orange]: "o",
  [HIGH_CONTRAST_PALETTE.purple]: "p",
  [HIGH_CONTRAST_PALETTE.cream]: "c",
  [HIGH_CONTRAST_PALETTE.sky]: "s",
  [HIGH_CONTRAST_PALETTE.pink]: "k",
  [HIGH_CONTRAST_PALETTE.gray]: "l",
  [HIGH_CONTRAST_PALETTE.darkGreen]: "g",
};

function hexToScdb(hex: string | undefined): string {
  if (!hex) return "l";
  return HEX_TO_SCDB_CHAR[hex] ?? "l";
}

export function buildCustomPuzzleVisual(
  puzzle: CustomPuzzleId,
  alg: string
): { visual: ScdbVisual; setup: string } {
  const setup = invertPuzzleAlgorithm(puzzle, alg);
  if (!setup) {
    return { visual: { kind: "badge" }, setup: "" };
  }

  if (
    puzzle === "2x2" ||
    puzzle === "3x3" ||
    puzzle === "4x4" ||
    puzzle === "5x5" ||
    puzzle === "6x6" ||
    puzzle === "7x7"
  ) {
    const rank = Number(puzzle[0]);
    const faces = simulateNxNCube(rank, setup, "cfop_yellow_top");
    // faces: 0=U, 1=R, 2=F, 3=D, 4=L, 5=B
    const us = faces[0].map(hexToScdb).join("");
    const ur = faces[1].slice(0, rank).map(hexToScdb).join("");
    const uf = faces[2].slice(0, rank).map(hexToScdb).join("");
    const ul = faces[4].slice(0, rank).map(hexToScdb).join("");
    const ub = faces[5].slice(0, rank).map(hexToScdb).join("");
    return {
      visual: { kind: "jcube", rank, us, ub, uf, ul, ur },
      setup,
    };
  }

  if (puzzle === "Pyraminx") {
    return {
      visual: {
        kind: "pcube",
        display: "3d",
        alg: setup,
        faces: simulatePyraminx(setup),
      },
      setup,
    };
  }

  if (puzzle === "Skewb") {
    return {
      visual: {
        kind: "skewb",
        faces: simulateSkewbAlg(setup, true),
      },
      setup,
    };
  }

  if (puzzle === "SQ1") {
    const state = simulateSquare1(setup);
    const formatRing = (pieces: typeof state.top) => {
      const shape = pieces
        .map(({ piece }) => {
          const isTop = piece.topColor === HIGH_CONTRAST_PALETTE.white;
          const ch = piece.kind === "corner" ? "C" : "E";
          return isTop ? ch : ch.toLowerCase();
        })
        .join("");
      const colors = pieces
        .flatMap(({ piece }) => piece.sideColors.map(hexToScdb))
        .join("");
      return { shape, colors };
    };
    const topRing = formatRing(state.top);
    const botRing = formatRing(state.bottom);
    return {
      visual: {
        kind: "sqcube",
        display: "2d",
        tr: topRing.shape,
        br: botRing.shape,
        t: topRing.colors,
        b: botRing.colors,
      },
      setup,
    };
  }

  if (puzzle === "Megaminx") {
    const faces = simulateMegaminx(setup);
    const u = faces[0];
    // SpeedCubeDB Megaminx indexing: top[0]=center, odd 1,3,5,7,9=corners, even 2,4,6,8,10=edges
    const top = [
      u[0],
      u[6],
      u[1],
      u[7],
      u[2],
      u[8],
      u[3],
      u[9],
      u[4],
      u[10],
      u[5],
    ]
      .map(hexToScdb)
      .join("");
    // Side faces around U starting from top-right edge: BR(3), R(2), F(1), L(5), BL(4)
    const sideFaceOrder = [3, 2, 1, 5, 4];
    const sides = sideFaceOrder
      .flatMap((fIdx) => {
        const f = faces[fIdx];
        return [f[7], f[1], f[6]].map(hexToScdb);
      })
      .join("");
    return {
      visual: { kind: "megaminx", top, sides },
      setup,
    };
  }

  return { visual: { kind: "badge" }, setup };
}

/**
 * Creates a clean solved-state ScdbVisual ready for interactive sticker painting.
 */
export function createDefaultEditableVisual(
  puzzle: CustomPuzzleId,
  masked = false
): ScdbVisual {
  if (
    puzzle === "2x2" ||
    puzzle === "3x3" ||
    puzzle === "4x4" ||
    puzzle === "5x5" ||
    puzzle === "6x6" ||
    puzzle === "7x7"
  ) {
    const rank = Number(puzzle[0]);
    if (masked) {
      return {
        kind: "jcube",
        rank,
        us: "l".repeat(rank * rank),
        ub: "l".repeat(rank),
        uf: "l".repeat(rank),
        ul: "l".repeat(rank),
        ur: "l".repeat(rank),
      };
    }
    return {
      kind: "jcube",
      rank,
      us: "y".repeat(rank * rank),
      ub: "b".repeat(rank),
      uf: "g".repeat(rank),
      ul: "r".repeat(rank),
      ur: "o".repeat(rank),
    };
  }

  if (puzzle === "SQ1") {
    if (masked) {
      return {
        kind: "sqcube",
        display: "2d",
        tr: "CECECECE",
        br: "cececece",
        t: "llllllllllll",
        b: "llllllllllll",
      };
    }
    return {
      kind: "sqcube",
      display: "2d",
      tr: "CECECECE",
      br: "cececece",
      t: "brrrgggooobb",
      b: "grrrbbbooogg",
    };
  }

  if (puzzle === "Megaminx") {
    if (masked) {
      return {
        kind: "megaminx",
        top: "y" + "l".repeat(10),
        sides: "l".repeat(15),
      };
    }
    return {
      kind: "megaminx",
      top: "y".repeat(11),
      sides: "cccrrrgggpppsss",
    };
  }

  if (puzzle === "Pyraminx") {
    const gray = "#475569";
    if (masked) {
      return {
        kind: "pcube",
        display: "3d",
        alg: "",
        faces: [
          Array(9).fill(gray),
          Array(9).fill(gray),
          Array(9).fill(gray),
          Array(9).fill(gray),
        ],
      };
    }
    return {
      kind: "pcube",
      display: "3d",
      alg: "",
      faces: simulatePyraminx(""),
    };
  }

  if (puzzle === "Skewb") {
    const gray = "#475569";
    if (masked) {
      return {
        kind: "skewb",
        faces: Array.from({ length: 6 }, () => Array(5).fill(gray)),
      };
    }
    return {
      kind: "skewb",
      faces: simulateSkewbAlg("", true),
    };
  }

  return { kind: "badge" };
}

/**
 * Adapts a custom CfopCase to ScdbCase so it can be practiced in SessionTab's
 * "Treinar este conjunto" (scdb_set_drill) flow seamlessly.
 */
export function customCaseToScdbCase(c: CfopCase): ScdbCase {
  const puzzle = resolveCasePuzzle(c);
  const modelLabel = getPuzzleDisplayName(puzzle, c.customPuzzleName);
  const { visual, setup } = c.hideDiagram
    ? {
        visual: { kind: "badge" as const },
        setup: invertPuzzleAlgorithm(puzzle, c.selectedAlg),
      }
    : c.customVisual
      ? {
          visual: c.customVisual,
          setup: invertPuzzleAlgorithm(puzzle, c.selectedAlg),
        }
      : buildCustomPuzzleVisual(puzzle, c.selectedAlg);

  return {
    id: c.id,
    code: c.code,
    model: modelLabel,
    setId: c.stage || "CUSTOM",
    subgroup: c.category || c.stage || "Custom",
    setup: setup || invertPuzzleAlgorithm(puzzle, c.selectedAlg),
    standardAlg: c.selectedAlg,
    orientations: [
      {
        index: 0,
        label: "Principal",
        algs: [
          c.selectedAlg,
          ...(c.customVariants ?? [])
            .map((v) => v.alg)
            .filter((a) => a && a !== c.selectedAlg),
        ],
      },
    ],
    visual,
  };
}
