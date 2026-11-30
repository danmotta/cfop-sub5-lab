export const SCDB_COLOR_MAP: Record<string, string> = {
  y: "#FACC15", // Vivid Yellow
  Y: "#FACC15",
  w: "#F8FAFC", // Crisp White
  W: "#F8FAFC",
  g: "#22C55E", // Vivid Green
  G: "#22C55E",
  b: "#3B82F6", // Vivid Blue
  B: "#3B82F6",
  r: "#EF4444", // Vivid Red
  R: "#EF4444",
  o: "#F97316", // Vivid Orange
  O: "#F97316",
  p: "#A855F7", // Purple (Megaminx)
  P: "#A855F7",
  c: "#FEF08A", // Bright Cream (Megaminx)
  C: "#FEF08A",
  s: "#38BDF8", // Sky (Megaminx)
  k: "#F472B6", // Pink
  l: "#475569", // Contrast Slate Grey (Masked / Unoriented)
  d: "#1E293B", // Dark Slate
  "-": "#334155",
};

export function mapStickerColor(ch: string | undefined): string {
  if (!ch) return "#334155";
  return SCDB_COLOR_MAP[ch] ?? "#475569";
}

export function cellCenter(
  index: number,
  rank: number,
  origin: number,
  cellSize: number,
  gap: number
): { x: number; y: number } {
  const row = Math.floor(index / rank);
  const col = index % rank;
  return {
    x: origin + col * (cellSize + gap) + cellSize / 2,
    y: origin + row * (cellSize + gap) + cellSize / 2,
  };
}

export function invertSimpleMoves(alg: string): string {
  const toks = alg
    .replace(/[()]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .reverse();
  return toks
    .map((t) => {
      if (t === "H") return "S";
      if (t === "S") return "H";
      if (t.endsWith("2") || t.endsWith("2'")) return t;
      if (t.endsWith("'")) return t.slice(0, -1);
      return `${t}'`;
    })
    .join(" ");
}
