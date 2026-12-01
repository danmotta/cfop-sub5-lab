import type { PuzzleKind } from "@/types/cfop";

export interface ReconMoveToken {
  index: number; // 1-based global index across reconstruction
  token: string;
  isRotation: boolean;
  lineIndex: number;
}

export interface ReconLine {
  lineIndex: number;
  rawMoves: string;
  comment: string;
  moves: ReconMoveToken[];
  stm: number;
  etm: number;
  rotations: number;
}

export interface ParsedReconstruction {
  lines: ReconLine[];
  flatMoves: ReconMoveToken[];
  stm: number;
  etm: number;
  rotations: number;
}

const ROTATION_RE = /^([xyz])(2'|2|')?$/i;

export function isCubeRotationToken(
  token: string,
  puzzle?: PuzzleKind
): boolean {
  if (puzzle === "sq1" || puzzle === "clock") return false;
  return ROTATION_RE.test(token.trim());
}

export function countRealReconstructionMoves(
  parsed: Pick<ParsedReconstruction, "flatMoves">
): number {
  return parsed.flatMoves.reduce(
    (count, move) => (move.isRotation ? count : count + 1),
    0
  );
}

export function calculateReconstructionTps(
  parsed: Pick<ParsedReconstruction, "flatMoves">,
  timeSec: number
): number | null {
  if (!Number.isFinite(timeSec) || timeSec <= 0) return null;
  const realMoves = countRealReconstructionMoves(parsed);
  if (realMoves <= 0) return null;
  return realMoves / timeSec;
}

function tokenizeMoveSegment(raw: string, puzzle: PuzzleKind): string[] {
  const cleaned = raw.trim();
  if (!cleaned) return [];

  if (puzzle === "sq1") {
    const matches = cleaned.replace(/\s+/g, "").match(/\/|\(-?\d+,-?\d+\)/g);
    return matches ?? [];
  }

  return cleaned
    .replace(/[()[\]]/g, " ")
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean);
}

export function parseReconstruction(
  text: string,
  puzzle: PuzzleKind
): ParsedReconstruction {
  const rawLines = text.split(/\r?\n/);
  const lines: ReconLine[] = [];
  const flatMoves: ReconMoveToken[] = [];
  let totalStm = 0;
  let totalEtm = 0;
  let totalRotations = 0;

  rawLines.forEach((rawLine, lineIndex) => {
    const slashIdx = rawLine.indexOf("//");
    const rawMoves =
      slashIdx >= 0 ? rawLine.slice(0, slashIdx).trim() : rawLine.trim();
    const comment = slashIdx >= 0 ? rawLine.slice(slashIdx + 2).trim() : "";

    const tokens = tokenizeMoveSegment(rawMoves, puzzle);
    const lineMoves: ReconMoveToken[] = [];
    let lineStm = 0;
    let lineEtm = 0;
    let lineRots = 0;

    for (const tok of tokens) {
      const isRotation = isCubeRotationToken(tok, puzzle);
      const item: ReconMoveToken = {
        index: flatMoves.length + 1,
        token: tok,
        isRotation,
        lineIndex,
      };
      flatMoves.push(item);
      lineMoves.push(item);

      lineEtm += 1;
      if (isRotation) {
        lineRots += 1;
      } else {
        lineStm += 1;
      }
    }

    totalStm += lineStm;
    totalEtm += lineEtm;
    totalRotations += lineRots;

    lines.push({
      lineIndex,
      rawMoves,
      comment,
      moves: lineMoves,
      stm: lineStm,
      etm: lineEtm,
      rotations: lineRots,
    });
  });

  return {
    lines,
    flatMoves,
    stm: totalStm,
    etm: totalEtm,
    rotations: totalRotations,
  };
}

export function getReconstructionTemplate(puzzle: PuzzleKind): string {
  switch (puzzle) {
    case "333":
      return [
        "x2 // inspeção",
        " // cruz",
        " // 1º par",
        " // 2º par",
        " // 3º par",
        " // 4º par",
        " // OLL",
        " // PLL",
      ].join("\n");
    case "222":
      return [
        " // inspeção",
        " // primeira face / camada",
        " // CLL / EG",
        " // AUF",
      ].join("\n");
    case "444":
    case "555":
    case "666":
    case "777":
      return [
        " // centros",
        " // arestas",
        " // 3x3 (cruz + F2L)",
        " // OLL / paridade",
        " // PLL / paridade",
      ].join("\n");
    case "sq1":
      return [
        " // Cube Shape (CS)",
        " // CO",
        " // EO",
        " // CP",
        " // EP",
      ].join("\n");
    case "pyram":
      return [
        " // V / primeira camada",
        " // L4E",
        " // pontas (tips)",
      ].join("\n");
    case "skewb":
      return [
        " // primeira face",
        " // última camada (Sarah / NS)",
      ].join("\n");
    case "minx":
      return [
        " // estrela + F2L",
        " // S2L",
        " // OLL",
        " // PLL",
      ].join("\n");
    default:
      return [
        " // etapa 1",
        " // etapa 2",
        " // etapa 3",
      ].join("\n");
  }
}

export function buildCubeDbUrl(params: {
  puzzle: PuzzleKind;
  scramble: string;
  reconstruction: string;
  timeSec: number;
  title?: string;
}): string {
  const puzzleMap: Partial<Record<PuzzleKind, string>> = {
    "222": "2x2",
    "333": "3x3",
    "444": "4x4",
    "555": "5x5",
    "666": "6x6",
    "777": "7x7",
    pyram: "pyram",
    skewb: "skewb",
    minx: "minx",
    sq1: "sq1",
  };
  const q = new URLSearchParams();
  q.set("puzzle", puzzleMap[params.puzzle] ?? "3x3");
  if (params.title) q.set("title", params.title);
  if (params.timeSec > 0) q.set("time", params.timeSec.toFixed(2));
  q.set("scramble", params.scramble.trim());
  q.set("alg", params.reconstruction.trim());
  return `https://cubedb.net/?${q.toString()}`;
}

export function formatCubeDbExportText(params: {
  solveNumber: number;
  timeLabel: string;
  puzzleLabel: string;
  scramble: string;
  reconstruction: string;
  comment: string;
  stm: number;
  etm: number;
  tps: number | null;
}): string {
  const lines: string[] = [
    `Solve #${params.solveNumber} — ${params.timeLabel} (${params.puzzleLabel})`,
    `Scramble: ${params.scramble.trim()}`,
  ];
  if (params.reconstruction.trim()) {
    lines.push("", params.reconstruction.trim());
    const statsParts = [`${params.stm} STM`, `${params.etm} ETM`];
    if (params.tps !== null) statsParts.push(`${params.tps.toFixed(2)} TPS`);
    lines.push("", `// ${statsParts.join(" · ")}`);
  }
  if (params.comment.trim()) {
    lines.push("", `Notas: ${params.comment.trim()}`);
  }
  return lines.join("\n");
}
