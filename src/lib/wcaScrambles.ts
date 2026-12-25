import { INITIAL_CFOP_CASES } from "@/data/cfopData";
import { INITIAL_F2L_CASES } from "@/data/f2lData";
import {
  generateLastLayerScramble,
  generateScramble,
  invertAlgorithm,
  parseAlgorithm,
  simplifyMoves,
} from "@/lib/cubeUtils";
import {
  applySq1Slice,
  canSq1Slice,
  createSolvedSq1Raw,
  HIGH_CONTRAST_PALETTE,
  rotateSq1RingCW,
  simulateNxNCube,
  simulatePyraminx,
  simulateSkewb,
  simulateSquare1,
  type Sq1Unit,
} from "@/lib/puzzleSimulators";
import { getScrambleTypeMeta } from "@/lib/wcaEvents";
import type { PuzzleKind, ScrambleTypeId } from "@/types/cfop";

export interface GeneratedScrambleItem {
  label: string;
  puzzle: PuzzleKind;
  scramble: string;
}

export type ScrambleSource = "official" | "fallback" | "subset";

export interface GeneratedScramble {
  text: string;
  items: GeneratedScrambleItem[];
  source?: ScrambleSource;
  fallbackReason?: string;
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function genAxisScramble(
  faces: readonly string[],
  axes: Record<string, number>,
  mods: readonly string[],
  length: number
): string {
  const moves: string[] = [];
  let lastFace: string | null = null;
  let secondLast: string | null = null;
  for (let i = 0; i < length; i++) {
    const candidates = faces.filter((f) => {
      if (f === lastFace) return false;
      if (
        lastFace &&
        secondLast &&
        axes[f] === axes[lastFace] &&
        axes[f] === axes[secondLast]
      ) {
        return false;
      }
      return true;
    });
    const f = pick(candidates);
    const m = pick(mods);
    moves.push(`${f}${m}`);
    secondLast = lastFace;
    lastFace = f;
  }
  return moves.join(" ");
}

function gen2x2Scramble(length = 11): string {
  const faces = ["R", "U", "F"] as const;
  const axes = { R: 0, U: 1, F: 2 };
  return genAxisScramble(faces, axes, ["", "'", "2"], length);
}

function genBigCubeScramble(n: 4 | 5 | 6 | 7): string {
  const length = n === 4 ? 42 : n === 5 ? 60 : n === 6 ? 80 : 100;
  const baseFaces = ["R", "L", "U", "D", "F", "B"] as const;
  const wide2 = ["Rw", "Uw", "Fw", "Lw", "Bw", "Dw"] as const;
  const wide3 = ["3Rw", "3Uw", "3Fw", "3Lw", "3Bw", "3Dw"] as const;

  const axes: Record<string, number> = {
    R: 0, L: 0, Rw: 0, Lw: 0, "3Rw": 0, "3Lw": 0,
    U: 1, D: 1, Uw: 1, Dw: 1, "3Uw": 1, "3Dw": 1,
    F: 2, B: 2, Fw: 2, Bw: 2, "3Fw": 2, "3Bw": 2,
  };

  const pool: string[] = [...baseFaces];
  if (n === 4) {
    pool.push("Rw", "Uw", "Fw");
  } else if (n === 5) {
    pool.push(...wide2);
  } else {
    pool.push(...wide2, ...wide3);
  }

  return genAxisScramble(pool, axes, ["", "'", "2"], length);
}

function genClockScramble(): string {
  const firstPins = ["UR", "DR", "DL", "UL", "U", "R", "D", "L", "ALL"] as const;
  const secondPins = ["U", "R", "D", "L", "ALL"] as const;
  const dialTurn = () => {
    const v = Math.floor(Math.random() * 12) - 5; // -5..6
    const abs = Math.abs(v);
    return v >= 0 ? `${abs}+` : `${abs}-`;
  };
  const part1 = firstPins.map((p) => `${p}${dialTurn()}`).join(" ");
  const part2 = secondPins.map((p) => `${p}${dialTurn()}`).join(" ");
  return `${part1} y2 ${part2}`;
}

function genMegaminxWcaScramble(): string {
  const lines: string[] = [];
  for (let row = 0; row < 7; row++) {
    const seq: string[] = [];
    for (let col = 0; col < 10; col++) {
      const base = col % 2 === 0 ? "R" : "D";
      const dir = Math.random() < 0.5 ? "++" : "--";
      seq.push(`${base}${dir}`);
    }
    seq.push(Math.random() < 0.5 ? "U" : "U'");
    lines.push(seq.join(" "));
  }
  return lines.join("  ");
}

function genMegaminxSubset(kind: "minx_pll" | "minx_ll" | "minx_lsll"): string {
  const uMoves = ["U", "U'", "U2", "U2'"];
  const triggers =
    kind === "minx_pll"
      ? [
          "R U R' U' R' F R2 U' R' U' R U R' F'",
          "R U R' F' R U R' U' R' F R2 U' R'",
          "R2 U2 R2' U' R2 U2' R2'",
          "R U' R' U' R U R' U' R U' R'",
        ]
      : kind === "minx_ll"
        ? [
            "F R U R' U' F'",
            "R U R' U R U2 R'",
            "R U2 R' U' R U' R'",
            "R U R' U' R' F R F'",
          ]
        : [
            "R U R'",
            "R U' R'",
            "R U2 R'",
            "F' U' F",
            "R U R' U'",
          ];
  const reps = kind === "minx_pll" ? 2 : 3;
  const tokens: string[] = [];
  for (let i = 0; i < reps; i++) {
    tokens.push(pick(uMoves));
    tokens.push(...pick(triggers).split(" "));
  }
  tokens.push(pick(uMoves));
  return tokens.join(" ");
}

function genPyraminxScramble(withTips: boolean, noBar = false): string {
  const faces = ["U", "L", "R", "B"] as const;
  const tips = ["u", "l", "r", "b"] as const;
  const axes = { U: 0, L: 1, R: 2, B: 3 };

  for (let attempt = 0; attempt < 25; attempt++) {
    const body = genAxisScramble(faces, axes, ["", "'"], 10);
    const tipMoves: string[] = [];
    if (withTips) {
      for (const t of tips) {
        const r = Math.floor(Math.random() * 3);
        if (r === 1) tipMoves.push(t);
        else if (r === 2) tipMoves.push(`${t}'`);
      }
    }
    const full = tipMoves.length > 0 ? `${body} ${tipMoves.join(" ")}` : body;
    if (!noBar) return full;

    // Check D face (idx 3) has no adjacent bar of identical stickers on bottom row
    const sim = simulatePyraminx(full);
    const f0 = sim[0];
    if (f0[5] !== f0[6] && f0[6] !== f0[7]) return full;
  }
  return genAxisScramble(faces, axes, ["", "'"], 10);
}

function genPyraminxL4E(): string {
  const triggers = [
    "R U R'",
    "R U' R'",
    "L' U' L",
    "L' U L",
    "R' L R L'",
    "L R' L' R",
  ];
  const uMoves = ["U", "U'"];
  const tokens: string[] = [];
  for (let i = 0; i < 3; i++) {
    tokens.push(...pick(triggers).split(" "));
    tokens.push(pick(uMoves));
  }
  return tokens.join(" ");
}

function genSkewbScramble(noBar = false): string {
  const faces = ["U", "L", "R", "B"] as const;
  const axes = { U: 0, L: 1, R: 2, B: 3 };
  for (let attempt = 0; attempt < 25; attempt++) {
    const seq = genAxisScramble(faces, axes, ["", "'"], 11);
    if (!noBar) return seq;
    const sim = simulateSkewb(seq);
    const u = sim[0];
    if (u[1] !== u[2] && u[2] !== u[3] && u[3] !== u[4] && u[4] !== u[1]) {
      return seq;
    }
  }
  return genAxisScramble(faces, axes, ["", "'"], 11);
}

function genSkewbLL(): string {
  const sledges = ["R' L R L'", "L R' L' R", "R L' R' L", "L' R L R'"];
  const tokens: string[] = [];
  for (let i = 0; i < 3; i++) {
    tokens.push(...pick(sledges).split(" "));
  }
  return tokens.join(" ");
}

// Normalize a Square-1 layer turn into canonical WCA range -5..6
function normSq1Turn(n: number): number {
  return ((((n + 5) % 12) + 12) % 12) - 5;
}

// Simplify and format a Square-1 move sequence: merge adjacent (a,b) pairs,
// cancel "/ (0,0) /", and drop redundant leading/trailing (0,0).
function simplifySq1Scramble(raw: string): string {
  const tokens = raw.replace(/\s+/g, "").match(/\/|\(-?\d+,-?\d+\)/g) ?? [];
  type Item = { kind: "slice" } | { kind: "turn"; a: number; b: number };
  const stack: Item[] = [];

  for (const tok of tokens) {
    if (tok === "/") {
      const top = stack[stack.length - 1];
      if (top && top.kind === "slice") {
        // Two consecutive slashes cancel out
        stack.pop();
      } else {
        stack.push({ kind: "slice" });
      }
    } else {
      const m = tok.match(/\((-?\d+),(-?\d+)\)/);
      if (!m) continue;
      const a = normSq1Turn(Number(m[1]));
      const b = normSq1Turn(Number(m[2]));
      const prev = stack[stack.length - 1];
      if (prev && prev.kind === "turn") {
        const na = normSq1Turn(prev.a + a);
        const nb = normSq1Turn(prev.b + b);
        if (na === 0 && nb === 0) {
          stack.pop();
        } else {
          prev.a = na;
          prev.b = nb;
        }
      } else if (a !== 0 || b !== 0) {
        stack.push({ kind: "turn", a, b });
      }
    }
  }

  return stack
    .map((it) => (it.kind === "slice" ? "/" : `(${it.a},${it.b})`))
    .join(" ");
}

function getValidSq1TopTurns(top: Sq1Unit[]): number[] {
  const valid: number[] = [];
  for (let rot = -5; rot <= 6; rot++) {
    const r = rotateSq1RingCW(top, rot);
    if (r[0].part === 0 && r[6].part === 0) valid.push(rot);
  }
  return valid;
}

function getValidSq1BotTurns(bot: Sq1Unit[]): number[] {
  const valid: number[] = [];
  for (let rot = -5; rot <= 6; rot++) {
    const r = rotateSq1RingCW(bot, rot);
    if (r[11].part === 0 && r[5].part === 0) valid.push(rot);
  }
  return valid;
}

function isSq1Cubeshape(top: Sq1Unit[], bot: Sq1Unit[]): boolean {
  const shape = (arr: Sq1Unit[]) =>
    arr
      .filter((u) => u.part === 0)
      .map((u) => (u.piece.kind === "corner" ? "C" : "E"))
      .join("");
  const ts = shape(top);
  const bs = shape(bot);
  return (
    (ts === "CECECECE" || ts === "ECECECEC") &&
    (bs === "CECECECE" || bs === "ECECECEC")
  );
}

// Legal WCA Square-1 generator using the exact 3D slice simulator
function genLegalSq1Scramble(slices = 16, requireNonCubeshape = false): string {
  for (let attempt = 0; attempt < 12; attempt++) {
    let { top, bot } = createSolvedSq1Raw();
    const parts: string[] = [];

    for (let i = 0; i < slices; i++) {
      const validA = getValidSq1TopTurns(top);
      const validB = getValidSq1BotTurns(bot);

      const pairs: [number, number][] = [];
      for (const a of validA) {
        for (const b of validB) {
          if (a === 0 && b === 0) continue;
          pairs.push([a, b]);
        }
      }

      const [a, b] = pairs.length > 0 ? pick(pairs) : [0, 0];
      if (a !== 0 || b !== 0) {
        parts.push(`(${a},${b})`);
        top = rotateSq1RingCW(top, a);
        bot = rotateSq1RingCW(bot, b);
      }

      if (canSq1Slice(top, bot)) {
        const next = applySq1Slice(top, bot);
        top = next.top;
        bot = next.bot;
        parts.push("/");
      }
    }

    // Optional final layer alignment turn (as in WCA TNoodle scrambles)
    if (Math.random() < 0.8) {
      const finalA = normSq1Turn(Math.floor(Math.random() * 12) - 5);
      const finalB = normSq1Turn(Math.floor(Math.random() * 12) - 5);
      if (finalA !== 0 || finalB !== 0) {
        parts.push(`(${finalA},${finalB})`);
        top = rotateSq1RingCW(top, finalA);
        bot = rotateSq1RingCW(bot, finalB);
      }
    }

    if (!requireNonCubeshape || !isSq1Cubeshape(top, bot)) {
      return simplifySq1Scramble(parts.join(" "));
    }
  }

  return genLegalSq1Scramble(slices, false);
}

function genSq1Subset(
  kind: "sq1_cs" | "sq1_csp" | "sq1_obl" | "sq1_pbl" | "sq1_ep"
): string {
  if (kind === "sq1_cs") return genLegalSq1Scramble(14, true);
  if (kind === "sq1_csp") return genLegalSq1Scramble(16, true);

  const auf = () => pick([0, 3, -3, 6]);

  if (kind === "sq1_obl") {
    // Generators that strictly preserve cubeshape AND standard C/E alignment while mixing U/D layer colors
    const oblGenerators = [
      "(1,0) / (-1,-1) / (0,1)",
      "(0,-1) / (1,1) / (-1,0)",
      "(1,0) / (3,0) / (-1,-1) / (-3,0) / (0,1)",
      "(1,0) / (-3,0) / (-1,-1) / (3,0) / (0,1)",
      "(1,0) / (3,0) / (3,0) / (-1,-1) / (-2,1) / (-3,0) / (-1,0)",
    ];
    for (let attempt = 0; attempt < 12; attempt++) {
      const chunks: string[] = [];
      for (let i = 0; i < 4; i++) {
        chunks.push(`(${auf()},${auf()})`);
        chunks.push(pick(oblGenerators));
      }
      chunks.push(`(${auf()},${auf()})`);
      const seq = simplifySq1Scramble(chunks.join(" "));
      if (!seq) continue;
      const st = simulateSquare1(seq);
      const allTopWhite = st.top.every((p) => p.piece.topColor === HIGH_CONTRAST_PALETTE.white);
      const allBotYellow = st.bottom.every((p) => p.piece.topColor === HIGH_CONTRAST_PALETTE.yellow);
      if (!allTopWhite || !allBotYellow) return seq;
    }
    return "(1,0) / (-1,-1) / (0,1)";
  }

  // Verified orientation-preserving CP and EP generators
  const cpAlgs = [
    "/ (-3,0) / (3,3) / (0,-3) /", // J/J
    "/ (3,-3) / (-3,3) /", // N/N
    "/ (3,-3) / (3,0) / (-3,0) / (0,3) / (-3,0) /", // J/N
    "/ (3,-3) / (0,3) / (-3,0) / (3,0) / (-3,0) /", // J/Solved
    "/ (3,3) / (3,0) / (3,3) / (3,0) / (3,3) /", // N/Solved
  ];
  const epAlgs = [
    "(1,0) / (3,0) / (-1,-1) / (-2,1) / (-1,0)", // Adj/Adj
    "(1,0) / (-1,-1) / (6,0) / (1,1) / (-1,0)", // Opp/Opp
    "(1,0) / (0,3) / (-1,-1) / (1,-2) / (-1,0)", // Ua/Solved
    "/ (-3,0) / (0,3) / (0,-3) / (0,3) / (2,0) / (0,2) / (-2,0) / (4,0) / (0,-2) / (0,2) / (-1,4) / (0,-3) / (0,3)", // Parity Adj
  ];

  if (kind === "sq1_pbl") {
    const chunks = [
      `(${auf()},${auf()})`,
      pick(cpAlgs),
      `(${auf()},${auf()})`,
      pick(epAlgs),
      `(${auf()},${auf()})`,
    ];
    return simplifySq1Scramble(chunks.join(" "));
  }

  // sq1_ep: pure edge permutation (preserves cubeshape, U/D orientation, and relative corner permutation)
  const chunks = [
    `(${auf()},${auf()})`,
    pick(epAlgs),
    `(${auf()},${auf()})`,
    pick(epAlgs),
    `(${auf()},${auf()})`,
  ];
  return simplifySq1Scramble(chunks.join(" "));
}

function gen3x3Subset(
  kind:
    | "333_oll"
    | "333_pll"
    | "333_lsll"
    | "333_ll"
    | "333_zbll"
    | "333_coll"
    | "333_ell"
    | "333_edges"
    | "333_corners"
): string {
  const olls = INITIAL_CFOP_CASES.filter((c) => c.stage === "OLL");
  const plls = INITIAL_CFOP_CASES.filter((c) => c.stage === "PLL");
  const oclls = INITIAL_CFOP_CASES.filter(
    (c) => c.stage === "OLL" && c.category === "Cross"
  );
  const aufs = ["", "U", "U'", "U2"];

  if (kind === "333_oll") {
    const seq = [pick(aufs), invertAlgorithm(pick(olls).selectedAlg), pick(aufs)]
      .filter(Boolean)
      .flatMap(parseAlgorithm);
    return simplifyMoves(seq).join(" ");
  }
  if (kind === "333_pll") {
    const seq = [pick(aufs), invertAlgorithm(pick(plls).selectedAlg), pick(aufs)]
      .filter(Boolean)
      .flatMap(parseAlgorithm);
    return simplifyMoves(seq).join(" ");
  }
  if (kind === "333_ll") {
    return generateLastLayerScramble(
      pick(olls).selectedAlg,
      pick(plls).selectedAlg
    );
  }
  if (kind === "333_zbll" || kind === "333_coll") {
    return generateLastLayerScramble(
      pick(oclls).selectedAlg,
      pick(plls).selectedAlg
    );
  }
  if (kind === "333_lsll") {
    const f2l = pick(INITIAL_F2L_CASES);
    const ll = generateLastLayerScramble(
      pick(olls).selectedAlg,
      pick(plls).selectedAlg
    );
    const seq = [
      ...parseAlgorithm(ll),
      ...parseAlgorithm(invertAlgorithm(f2l.selectedAlg)),
    ];
    return simplifyMoves(seq).join(" ");
  }
  if (kind === "333_ell") {
    const ellComms = [
      "M2 U M U2 M' U M2",
      "M' U M2 U M2 U M' U2 M2",
      "r U R' U' M U R U' R'",
      "R U R' U' M' U R U' r'",
    ];
    const seq = [
      pick(aufs),
      ...parseAlgorithm(pick(ellComms)),
      pick(aufs),
      ...parseAlgorithm(pick(ellComms)),
      pick(aufs),
    ].filter(Boolean);
    return simplifyMoves(seq).join(" ");
  }
  if (kind === "333_edges") {
    // Conjugate 3-edge / flip sequences across layers preserving all 8 corners
    const edgeSetups = [
      "M2 U M U2 M' U M2",
      "M' U M' U M' U2 M U M U M U2",
      "R2 U2 R2 U2 R2",
      "D M2 U M U2 M' U M2 D'",
      "F2 M2 U M U2 M' U M2 F2",
    ];
    const seq: string[] = [];
    for (let i = 0; i < 3; i++) {
      seq.push(...parseAlgorithm(pick(edgeSetups)));
      const a = pick(aufs);
      if (a) seq.push(a);
    }
    return simplifyMoves(seq).join(" ");
  }
  // 333_corners: pure corner perms + twists preserving all 12 edges
  const cornerAlgs = [
    "x R' U R' D2 R U' R' D2 R2 x'",
    "x R2 D2 R U R' D2 R U' R x'",
    "x' R U' R' D R U R' D' R U R' D R U' R' D' x",
    "R U2 R' U' R U R' U' R U' R'",
    "R U2 R2 U' R2 U' R2 U2 R",
  ];
  const seq: string[] = [];
  for (let i = 0; i < 2; i++) {
    seq.push(...parseAlgorithm(pick(cornerAlgs)));
    const a = pick(aufs);
    if (a) seq.push(a);
  }
  return simplifyMoves(seq).join(" ");
}

function gen2x2Subset(
  kind: "222_cll" | "222_eg1" | "222_eg2" | "222_nobar"
): string {
  const ll2x2 = [
    "R U R' U R U2 R'",
    "R U2 R' U' R U' R'",
    "F R U R' U' F'",
    "R U R' U' R' F R F'",
    "R U R' F' R U R' U' R' F R2 U' R'",
    "F R U' R' U' R U R' F' R U R' U' R' F R F'",
  ];
  const aufs = ["", "U", "U'", "U2"];

  if (kind === "222_nobar") {
    for (let i = 0; i < 25; i++) {
      const s = gen2x2Scramble(11);
      const faces = simulateNxNCube(2, s, "wca_white_top");
      const d = faces[3];
      // Check D has no adjacent bar of same color on F/R/B/L
      if (d[0] !== d[1] && d[1] !== d[3] && d[3] !== d[2] && d[2] !== d[0]) {
        return s;
      }
    }
    return gen2x2Scramble(11);
  }

  const baseSeq: string[] = [];
  if (kind === "222_eg1") baseSeq.push("R2", "F2", "R2");
  if (kind === "222_eg2") baseSeq.push("R2", "U'", "R2", "U2", "F2", "U'", "R2");

  const seq = [
    ...baseSeq,
    pick(aufs),
    ...parseAlgorithm(pick(ll2x2)),
    pick(aufs),
    ...parseAlgorithm(pick(ll2x2)),
    pick(aufs),
  ].filter(Boolean);
  return simplifyMoves(seq).join(" ");
}

export function generateWcaScramble(type: ScrambleTypeId): GeneratedScramble {
  const meta = getScrambleTypeMeta(type);

  if (meta.puzzle === "relay" && meta.relayPuzzles) {
    const items: GeneratedScrambleItem[] = meta.relayPuzzles.map((spec) => {
      const sub = generateWcaScramble(spec.scrambleType);
      return {
        label: spec.label,
        puzzle: spec.puzzle,
        scramble: sub.text,
      };
    });
    const text = items.map((it) => `${it.label}: ${it.scramble}`).join("\n");
    return { text, items, source: "subset" };
  }

  const singlePuzzle = meta.puzzle as PuzzleKind;
  let scr = "";

  switch (type) {
    case "222":
      scr = gen2x2Scramble(11);
      break;
    case "333":
    case "333oh":
      scr = generateScramble(20);
      break;
    case "333bf": {
      const bldRots = ["", "Rw", "Rw'", "Rw2", "Uw", "Uw'", "Fw", "Fw'"];
      const r1 = pick(bldRots);
      const r2 = pick(bldRots);
      scr = [generateScramble(20), r1, r2].filter(Boolean).join(" ");
      break;
    }
    case "333fm":
      scr = `R' U' F ${generateScramble(18)} R' U' F`;
      break;
    case "444":
    case "444bf":
      scr = genBigCubeScramble(4);
      break;
    case "555":
    case "555bf":
      scr = genBigCubeScramble(5);
      break;
    case "666":
      scr = genBigCubeScramble(6);
      break;
    case "777":
      scr = genBigCubeScramble(7);
      break;
    case "clock":
      scr = genClockScramble();
      break;
    case "minx":
      scr = genMegaminxWcaScramble();
      break;
    case "minx_pll":
    case "minx_ll":
    case "minx_lsll":
      scr = genMegaminxSubset(type);
      break;
    case "pyram":
      scr = genPyraminxScramble(true, false);
      break;
    case "pyram_notips":
      scr = genPyraminxScramble(false, false);
      break;
    case "pyram_nobar":
      scr = genPyraminxScramble(true, true);
      break;
    case "pyram_l4e":
      scr = genPyraminxL4E();
      break;
    case "skewb":
      scr = genSkewbScramble(false);
      break;
    case "skewb_nobar":
      scr = genSkewbScramble(true);
      break;
    case "skewb_ll":
      scr = genSkewbLL();
      break;
    case "sq1":
      scr = genLegalSq1Scramble(16);
      break;
    case "sq1_cs":
    case "sq1_csp":
    case "sq1_obl":
    case "sq1_pbl":
    case "sq1_ep":
      scr = genSq1Subset(type);
      break;
    case "333_oll":
    case "333_pll":
    case "333_lsll":
    case "333_ll":
    case "333_zbll":
    case "333_coll":
    case "333_ell":
    case "333_edges":
    case "333_corners":
      scr = gen3x3Subset(type);
      break;
    case "222_cll":
    case "222_eg1":
    case "222_eg2":
    case "222_nobar":
      scr = gen2x2Subset(type);
      break;
    default:
      scr = generateScramble(20);
  }

  return {
    text: scr,
    items: [{ label: meta.shortLabel, puzzle: singlePuzzle, scramble: scr }],
    source: "subset",
  };
}

const WCA_CUBING_EVENT_IDS = new Set<ScrambleTypeId>([
  "333",
  "222",
  "444",
  "555",
  "666",
  "777",
  "333oh",
  "333bf",
  "333fm",
  "clock",
  "minx",
  "pyram",
  "skewb",
  "sq1",
  "444bf",
  "555bf",
]);

const CUBING_WORKER_URL = "/cubing/search-worker-entry.js";

interface PendingWorkerCall {
  resolve: (value: string) => void;
  reject: (reason: Error) => void;
}

let cubingWorkerPromise: Promise<Worker> | null = null;
let cubingWorkerReqSeq = 0;
const pendingWorkerCalls = new Map<string, PendingWorkerCall>();

function resetCubingWorker(reason: Error): void {
  cubingWorkerPromise = null;
  for (const [, pending] of pendingWorkerCalls) {
    pending.reject(reason);
  }
  pendingWorkerCalls.clear();
}

function getCubingWorker(): Promise<Worker> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Motor oficial disponível apenas no navegador."));
  }
  if (cubingWorkerPromise) return cubingWorkerPromise;

  cubingWorkerPromise = new Promise<Worker>((resolve, reject) => {
    let settled = false;
    const worker = new Worker(CUBING_WORKER_URL, { type: "module" });

    const failInit = (err: Error) => {
      if (!settled) {
        settled = true;
        worker.terminate();
        cubingWorkerPromise = null;
        reject(err);
      } else {
        worker.terminate();
        resetCubingWorker(err);
      }
    };

    const onMessage = (event: MessageEvent) => {
      const data = event.data;
      if (!settled) {
        if (data === "comlink-exposed") {
          settled = true;
          resolve(worker);
          return;
        }
        failInit(new Error(`Resposta inesperada ao iniciar worker cubing: ${String(data)}`));
        return;
      }

      if (!data || typeof data !== "object" || typeof data.id !== "string") return;
      const pending = pendingWorkerCalls.get(data.id);
      if (!pending) return;
      pendingWorkerCalls.delete(data.id);

      if (data.type === "THROW") {
        const errMsg =
          data.value?.isError && data.value?.value?.message
            ? String(data.value.value.message)
            : String(data.value ?? "Erro interno no worker cubing");
        pending.reject(new Error(errMsg));
        return;
      }

      const rawVal = data.type === "RAW" ? data.value : data.value ?? data;
      pending.resolve(typeof rawVal === "string" ? rawVal : String(rawVal ?? ""));
    };

    const onError = (ev: ErrorEvent) => {
      const msg = ev.message || "Falha ao carregar worker /cubing/search-worker-entry.js";
      failInit(new Error(msg));
    };

    worker.addEventListener("message", onMessage);
    worker.addEventListener("error", onError);
  });

  return cubingWorkerPromise;
}

async function randomScrambleStringFromWorker(eventID: ScrambleTypeId): Promise<string> {
  const worker = await getCubingWorker();
  const id = `scr_${++cubingWorkerReqSeq}`;

  return new Promise<string>((resolve, reject) => {
    pendingWorkerCalls.set(id, { resolve, reject });
    worker.postMessage({
      id,
      type: "APPLY",
      path: ["randomScrambleStringForEvent"],
      argumentList: [{ type: "RAW", value: eventID }],
    });
  });
}

export function isAsyncWcaScrambleType(type: ScrambleTypeId): boolean {
  if (WCA_CUBING_EVENT_IDS.has(type)) return true;
  const meta = getScrambleTypeMeta(type);
  if (meta.puzzle === "relay" && meta.relayPuzzles) {
    return meta.relayPuzzles.some((spec) =>
      WCA_CUBING_EVENT_IDS.has(spec.scrambleType)
    );
  }
  return false;
}

function formatCubingScrambleText(type: ScrambleTypeId, raw: string): string {
  const trimmed = raw.trim();
  if (type === "sq1") {
    return trimmed.replace(/\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\)/g, "($1,$2)");
  }
  if (type === "minx") {
    return trimmed
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .join("  ");
  }
  return trimmed.replace(/\s+/g, " ");
}

async function generateRawWcaScrambleAsync(
  type: ScrambleTypeId
): Promise<GeneratedScramble> {
  const meta = getScrambleTypeMeta(type);

  if (meta.puzzle === "relay" && meta.relayPuzzles) {
    const subResults = await Promise.all(
      meta.relayPuzzles.map((spec) => generateRawWcaScrambleAsync(spec.scrambleType))
    );
    const items: GeneratedScrambleItem[] = meta.relayPuzzles.map((spec, idx) => ({
      label: spec.label,
      puzzle: spec.puzzle,
      scramble: subResults[idx].text,
    }));
    const text = items.map((it) => `${it.label}: ${it.scramble}`).join("\n");
    const fallbackSub = subResults.find((r) => r.source === "fallback");
    const allSubset = subResults.every((r) => r.source === "subset");
    return {
      text,
      items,
      source: fallbackSub ? "fallback" : allSubset ? "subset" : "official",
      fallbackReason: fallbackSub?.fallbackReason,
    };
  }

  if (!WCA_CUBING_EVENT_IDS.has(type)) {
    return generateWcaScramble(type);
  }

  try {
    const raw = await randomScrambleStringFromWorker(type);
    const scr = formatCubingScrambleText(type, raw);
    if (!scr) {
      return {
        ...generateWcaScramble(type),
        source: "fallback",
        fallbackReason: `cubing/scramble retornou vazio para ${type}.`,
      };
    }
    return {
      text: scr,
      items: [
        {
          label: meta.shortLabel,
          puzzle: meta.puzzle as PuzzleKind,
          scramble: scr,
        },
      ],
      source: "official",
    };
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    console.warn(`[wcaScrambles] Falha em cubing/scramble (${type}), usando reserva:`, err);
    return {
      ...generateWcaScramble(type),
      source: "fallback",
      fallbackReason: reason,
    };
  }
}

const prefetchedQueue = new Map<ScrambleTypeId, GeneratedScramble[]>();
const inflightPrefetch = new Map<ScrambleTypeId, Promise<void>>();

export function prefetchWcaScramble(type: ScrambleTypeId): void {
  if (typeof window === "undefined") return;
  if (!isAsyncWcaScrambleType(type)) return;

  const queued = prefetchedQueue.get(type);
  if (queued && queued.length >= 1) return;
  if (inflightPrefetch.has(type)) return;

  const task = generateRawWcaScrambleAsync(type)
    .then((result) => {
      if (result.source === "fallback") return;
      const list = prefetchedQueue.get(type) ?? [];
      if (list.length < 2) {
        list.push(result);
        prefetchedQueue.set(type, list);
      }
    })
    .catch(() => {
      // Fallback handled on demand
    })
    .finally(() => {
      inflightPrefetch.delete(type);
    });

  inflightPrefetch.set(type, task);
}

export async function generateWcaScrambleAsync(
  type: ScrambleTypeId
): Promise<GeneratedScramble> {
  if (!isAsyncWcaScrambleType(type)) {
    return generateWcaScramble(type);
  }

  const queued = prefetchedQueue.get(type);
  if (queued && queued.length > 0) {
    const next = queued.shift()!;
    prefetchWcaScramble(type);
    return next;
  }

  const fresh = await generateRawWcaScrambleAsync(type);
  prefetchWcaScramble(type);
  return fresh;
}

export async function generate3x3WcaScrambleAsync(): Promise<string> {
  const res = await generateWcaScrambleAsync("333");
  return res.text;
}
