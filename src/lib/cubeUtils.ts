const FACES = ["R", "L", "U", "D", "F", "B"] as const;
type Face = (typeof FACES)[number];

const AXIS: Record<Face, number> = {
  R: 0,
  L: 0,
  U: 1,
  D: 1,
  F: 2,
  B: 2,
};

const MODIFIERS = ["", "'", "2"] as const;

/**
 * Generates a valid WCA-style 3x3 scramble:
 * - Never two consecutive moves on the same face (e.g. R R')
 * - Never redundant opposite-face triples (e.g. U D U, R L R, F B F)
 */
export function generateScramble(length = 20): string {
  const moves: string[] = [];
  let lastFace: Face | null = null;
  let secondLastFace: Face | null = null;

  for (let i = 0; i < length; i++) {
    const candidates = FACES.filter((face) => {
      if (face === lastFace) return false;
      if (
        lastFace !== null &&
        secondLastFace !== null &&
        AXIS[face] === AXIS[lastFace] &&
        AXIS[face] === AXIS[secondLastFace]
      ) {
        return false;
      }
      return true;
    });

    const face = candidates[Math.floor(Math.random() * candidates.length)];
    const mod = MODIFIERS[Math.floor(Math.random() * MODIFIERS.length)];
    moves.push(`${face}${mod}`);
    secondLastFace = lastFace;
    lastFace = face;
  }

  return moves.join(" ");
}

/**
 * Generates a cross-preserving F2L scramble by applying valid slot-breaking triggers
 * mixed with U-layer moves, or returns a full 3x3 scramble if fullCube=true.
 */
export function generateF2LScramble(fullCube = false): string {
  if (fullCube) {
    return generateScramble(20);
  }

  // Triggers that preserve the D-layer cross while scrambling all 4 F2L slots and LL
  const slotTriggers = [
    "R U R'",
    "R U' R'",
    "R U2 R'",
    "L' U' L",
    "L' U L",
    "L' U2 L",
    "R' U' R",
    "R' U R",
    "R' U2 R",
    "L U L'",
    "L U' L'",
    "L U2 L'",
  ];
  const uMoves = ["U", "U'", "U2"];

  const tokens: string[] = [];
  let lastTriggerIdx = -1;
  for (let i = 0; i < 6; i++) {
    let idx = Math.floor(Math.random() * slotTriggers.length);
    while (idx === lastTriggerIdx) {
      idx = Math.floor(Math.random() * slotTriggers.length);
    }
    lastTriggerIdx = idx;
    tokens.push(...slotTriggers[idx].split(" "));
    if (i < 5) {
      tokens.push(uMoves[Math.floor(Math.random() * uMoves.length)]);
    }
  }

  return simplifyMoves(tokens).join(" ");
}

/**
 * Parses an algorithm string into individual move tokens, stripping parentheses/brackets.
 */
export function parseAlgorithm(alg: string): string[] {
  const cleaned = alg
    .replace(/[()[\],]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return [];
  return cleaned.split(" ").filter(Boolean);
}

/**
 * Inverts a single move token (e.g. R -> R', R' -> R, R2 -> R2, R2' -> R2, r -> r').
 */
export function invertMove(move: string): string {
  if (!move) return "";
  if (move.endsWith("2'")) {
    return move.slice(0, -1); // R2' -> R2
  }
  if (move.endsWith("2")) {
    return move;
  }
  if (move.endsWith("'")) {
    return move.slice(0, -1);
  }
  return `${move}'`;
}

/**
 * Returns the exact inverse algorithm (Setup Scramble) to set up a case on a solved cube.
 */
export function invertAlgorithm(alg: string): string {
  const tokens = parseAlgorithm(alg);
  if (tokens.length === 0) return "";
  const inverted = [...tokens].reverse().map(invertMove);
  return simplifyMoves(inverted).join(" ");
}

/**
 * Simplifies consecutive moves on the same base face (e.g. U U -> U2, R R' -> removed).
 */
export function simplifyMoves(tokens: string[]): string[] {
  const stack: string[] = [];

  const getBaseAndAmount = (m: string): [string, number] | null => {
    const match = m.match(/^([RLUDFBrludfbMESxyz]w?)(2'|2|')?$/);
    if (!match) return null;
    const base = match[1];
    const mod = match[2] ?? "";
    if (mod === "") return [base, 1];
    if (mod === "2" || mod === "2'") return [base, 2];
    if (mod === "'") return [base, 3];
    return null;
  };

  const formatMove = (base: string, amount: number): string | null => {
    const norm = ((amount % 4) + 4) % 4;
    if (norm === 0) return null;
    if (norm === 1) return base;
    if (norm === 2) return `${base}2`;
    return `${base}'`;
  };

  for (const token of tokens) {
    const parsed = getBaseAndAmount(token);
    if (!parsed) {
      stack.push(token);
      continue;
    }
    const [base, amt] = parsed;
    if (stack.length > 0) {
      const prev = getBaseAndAmount(stack[stack.length - 1]);
      if (prev && prev[0] === base) {
        stack.pop();
        const combined = formatMove(base, prev[1] + amt);
        if (combined) stack.push(combined);
        continue;
      }
    }
    stack.push(token);
  }

  return stack;
}

/**
 * Counts execution moves (ETM excluding cube rotations x/y/z) for TPS calculation.
 */
export function countMoves(alg: string): number {
  const tokens = parseAlgorithm(alg);
  return tokens.filter((t) => !/^[xyz]/.test(t)).length;
}

/**
 * Generates a realistic Last Layer scramble (AUF + inv(PLL) + AUF + inv(OLL) + AUF)
 * so F2L remains intact and the user trains OLL -> PLL -> AUF transition.
 */
export function generateLastLayerScramble(
  ollAlg: string,
  pllAlg: string
): string {
  const aufs = ["", "U", "U'", "U2"];
  const pickAuf = () => aufs[Math.floor(Math.random() * aufs.length)];

  const parts = [
    pickAuf(),
    invertAlgorithm(pllAlg),
    pickAuf(),
    invertAlgorithm(ollAlg),
    pickAuf(),
  ].filter(Boolean);

  const tokens = parts.flatMap((p) => parseAlgorithm(p));
  return simplifyMoves(tokens).join(" ");
}

/**
 * Formats milliseconds into speedcubing format (e.g. 1.42s or 12.08s or 1:04.22).
 */
export function formatTimeMs(ms: number | null | undefined): string {
  if (ms === null || ms === undefined || Number.isNaN(ms)) return "—";
  const totalSeconds = ms / 1000;
  if (totalSeconds >= 60) {
    const mins = Math.floor(totalSeconds / 60);
    const secs = (totalSeconds % 60).toFixed(2).padStart(5, "0");
    return `${mins}:${secs}`;
  }
  return `${totalSeconds.toFixed(2)}s`;
}

/**
 * Formats remaining countdown seconds as MM:SS.
 */
export function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60)
    .toString()
    .padStart(2, "0");
  const secs = (clamped % 60).toString().padStart(2, "0");
  return `${mins}:${secs}`;
}

const MOVE_TOKEN_REGEX = /^([RLUDFBrludfbMESxyz]w?)(2'|2|')?$/;

export interface NotationValidationResult {
  valid: boolean;
  invalidTokens: string[];
  moveCount: number;
}

/**
 * Validates standard 3x3 speedcubing notation (R L U D F B, wide r l u d f b / Rw,
 * slices M E S, rotations x y z, modifiers ', 2, 2', and grouping parentheses).
 */
export function validateCubeNotation(alg: string): NotationValidationResult {
  const tokens = parseAlgorithm(alg);
  if (tokens.length === 0) {
    return { valid: false, invalidTokens: [], moveCount: 0 };
  }
  const invalidTokens = tokens.filter((t) => !MOVE_TOKEN_REGEX.test(t));
  return {
    valid: invalidTokens.length === 0,
    invalidTokens,
    moveCount: countMoves(alg),
  };
}

export function createEmptyTopGrid(): boolean[] {
  return [false, false, false, false, true, false, false, false, false];
}

export function createEmptySideBars() {
  return {
    top: [false, false, false] as [boolean, boolean, boolean],
    right: [false, false, false] as [boolean, boolean, boolean],
    bottom: [false, false, false] as [boolean, boolean, boolean],
    left: [false, false, false] as [boolean, boolean, boolean],
  };
}

