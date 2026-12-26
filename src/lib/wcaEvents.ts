import type {
  PuzzleKind,
  ScrambleGroupId,
  ScrambleTypeId,
} from "@/types/cfop";

export interface ScrambleGroupMeta {
  id: ScrambleGroupId;
  label: string;
}

export interface RelayPuzzleSpec {
  label: string;
  puzzle: PuzzleKind;
  scrambleType: ScrambleTypeId;
}

export interface ScrambleTypeMeta {
  id: ScrambleTypeId;
  group: ScrambleGroupId;
  label: string;
  shortLabel: string;
  puzzle: PuzzleKind | "relay";
  relayPuzzles?: RelayPuzzleSpec[];
}

export const SCRAMBLE_GROUPS: ScrambleGroupMeta[] = [
  { id: "wca", label: "WCA Oficial (17 Eventos)" },
  { id: "333_sub", label: "3×3 Subsets (CFOP / ZBLL / Meios / Cantos)" },
  { id: "222_sub", label: "2×2 Subsets (CLL / EG)" },
  { id: "big_sub", label: "4×4 a 7×7 Subsets (Bordas)" },
  { id: "minx_sub", label: "Megaminx Subsets" },
  { id: "pyram_sub", label: "Pyraminx Subsets" },
  { id: "skewb_sub", label: "Skewb Subsets" },
  { id: "sq1_sub", label: "Square-1 Subsets" },
  { id: "relays", label: "Relays & Guildford" },
];

export const SCRAMBLE_TYPES: ScrambleTypeMeta[] = [
  // WCA Official 17 Events
  { id: "333", group: "wca", label: "3×3×3", shortLabel: "3×3", puzzle: "333" },
  { id: "222", group: "wca", label: "2×2×2", shortLabel: "2×2", puzzle: "222" },
  { id: "444", group: "wca", label: "4×4×4", shortLabel: "4×4", puzzle: "444" },
  { id: "555", group: "wca", label: "5×5×5", shortLabel: "5×5", puzzle: "555" },
  { id: "666", group: "wca", label: "6×6×6", shortLabel: "6×6", puzzle: "666" },
  { id: "777", group: "wca", label: "7×7×7", shortLabel: "7×7", puzzle: "777" },
  { id: "333oh", group: "wca", label: "3×3×3 One-Handed (OH)", shortLabel: "3×3 OH", puzzle: "333" },
  { id: "333bf", group: "wca", label: "3×3×3 Blindfolded (3BLD)", shortLabel: "3BLD", puzzle: "333" },
  { id: "333fm", group: "wca", label: "3×3×3 Fewest Moves (FMC)", shortLabel: "FMC", puzzle: "333" },
  { id: "clock", group: "wca", label: "Clock", shortLabel: "Clock", puzzle: "clock" },
  { id: "minx", group: "wca", label: "Megaminx", shortLabel: "Megaminx", puzzle: "minx" },
  { id: "pyram", group: "wca", label: "Pyraminx", shortLabel: "Pyraminx", puzzle: "pyram" },
  { id: "skewb", group: "wca", label: "Skewb", shortLabel: "Skewb", puzzle: "skewb" },
  { id: "sq1", group: "wca", label: "Square-1", shortLabel: "Sq-1", puzzle: "sq1" },
  { id: "444bf", group: "wca", label: "4×4×4 Blindfolded (4BLD)", shortLabel: "4BLD", puzzle: "444" },
  { id: "555bf", group: "wca", label: "5×5×5 Blindfolded (5BLD)", shortLabel: "5BLD", puzzle: "555" },
  {
    id: "333mbf",
    group: "wca",
    label: "3×3×3 Multi-Blind (MBLD)",
    shortLabel: "MBLD",
    puzzle: "relay",
    relayPuzzles: [
      { label: "Cubo 1", puzzle: "333", scrambleType: "333bf" },
      { label: "Cubo 2", puzzle: "333", scrambleType: "333bf" },
      { label: "Cubo 3", puzzle: "333", scrambleType: "333bf" },
    ],
  },

  // 3x3 Subsets
  { id: "333_oll", group: "333_sub", label: "3×3 · OLL", shortLabel: "3×3 OLL", puzzle: "333" },
  { id: "333_pll", group: "333_sub", label: "3×3 · PLL", shortLabel: "3×3 PLL", puzzle: "333" },
  { id: "333_lsll", group: "333_sub", label: "3×3 · Last Slot + Last Layer (LSLL)", shortLabel: "3×3 LSLL", puzzle: "333" },
  { id: "333_ll", group: "333_sub", label: "3×3 · Last Layer (LL)", shortLabel: "3×3 LL", puzzle: "333" },
  { id: "333_zbll", group: "333_sub", label: "3×3 · ZBLL", shortLabel: "3×3 ZBLL", puzzle: "333" },
  { id: "333_coll", group: "333_sub", label: "3×3 · COLL", shortLabel: "3×3 COLL", puzzle: "333" },
  { id: "333_ell", group: "333_sub", label: "3×3 · ELL", shortLabel: "3×3 ELL", puzzle: "333" },
  { id: "333_edges", group: "333_sub", label: "3×3 · Apenas Meios", shortLabel: "3×3 Meios", puzzle: "333" },
  { id: "333_corners", group: "333_sub", label: "3×3 · Apenas Cantos", shortLabel: "3×3 Cantos", puzzle: "333" },

  // 2x2 Subsets
  { id: "222_cll", group: "222_sub", label: "2×2 · CLL", shortLabel: "2×2 CLL", puzzle: "222" },
  { id: "222_eg1", group: "222_sub", label: "2×2 · EG-1", shortLabel: "2×2 EG-1", puzzle: "222" },
  { id: "222_eg2", group: "222_sub", label: "2×2 · EG-2", shortLabel: "2×2 EG-2", puzzle: "222" },
  { id: "222_nobar", group: "222_sub", label: "2×2 · No Bar", shortLabel: "2×2 No Bar", puzzle: "222" },

  // 4x4-7x7 Subsets (Edge Pairing)
  { id: "444_edges", group: "big_sub", label: "4×4 · Bordas (Edge Pairing)", shortLabel: "4×4 Bordas", puzzle: "444" },
  { id: "555_edges", group: "big_sub", label: "5×5 · Bordas (Edge Pairing)", shortLabel: "5×5 Bordas", puzzle: "555" },
  { id: "666_edges", group: "big_sub", label: "6×6 · Bordas (Edge Pairing)", shortLabel: "6×6 Bordas", puzzle: "666" },
  { id: "777_edges", group: "big_sub", label: "7×7 · Bordas (Edge Pairing)", shortLabel: "7×7 Bordas", puzzle: "777" },

  // Megaminx Subsets
  { id: "minx_pll", group: "minx_sub", label: "Megaminx · PLL", shortLabel: "Minx PLL", puzzle: "minx" },
  { id: "minx_ll", group: "minx_sub", label: "Megaminx · Last Layer (LL)", shortLabel: "Minx LL", puzzle: "minx" },
  { id: "minx_lsll", group: "minx_sub", label: "Megaminx · Last Slot + Last Layer", shortLabel: "Minx LSLL", puzzle: "minx" },

  // Pyraminx Subsets
  { id: "pyram_l4e", group: "pyram_sub", label: "Pyraminx · L4E", shortLabel: "Pyram L4E", puzzle: "pyram" },
  { id: "pyram_notips", group: "pyram_sub", label: "Pyraminx · No Tips", shortLabel: "Pyram No Tips", puzzle: "pyram" },
  { id: "pyram_nobar", group: "pyram_sub", label: "Pyraminx · No Bar", shortLabel: "Pyram No Bar", puzzle: "pyram" },

  // Skewb Subsets
  { id: "skewb_nobar", group: "skewb_sub", label: "Skewb · No Bar", shortLabel: "Skewb No Bar", puzzle: "skewb" },
  { id: "skewb_ll", group: "skewb_sub", label: "Skewb · Last Layer (LL)", shortLabel: "Skewb LL", puzzle: "skewb" },

  // Square-1 Subsets
  { id: "sq1_cs", group: "sq1_sub", label: "Square-1 · Cube Shape", shortLabel: "Sq-1 CS", puzzle: "sq1" },
  { id: "sq1_csp", group: "sq1_sub", label: "Square-1 · CSP (Cube Shape Parity)", shortLabel: "Sq-1 CSP", puzzle: "sq1" },
  { id: "sq1_obl", group: "sq1_sub", label: "Square-1 · OBL", shortLabel: "Sq-1 OBL", puzzle: "sq1" },
  { id: "sq1_pbl", group: "sq1_sub", label: "Square-1 · PBL", shortLabel: "Sq-1 PBL", puzzle: "sq1" },
  { id: "sq1_ep", group: "sq1_sub", label: "Square-1 · EP", shortLabel: "Sq-1 EP", puzzle: "sq1" },

  // Relays & Guildford
  {
    id: "relay_5x333",
    group: "relays",
    label: "Relay · 5× 3×3",
    shortLabel: "5× 3×3",
    puzzle: "relay",
    relayPuzzles: [
      { label: "3×3 #1", puzzle: "333", scrambleType: "333" },
      { label: "3×3 #2", puzzle: "333", scrambleType: "333" },
      { label: "3×3 #3", puzzle: "333", scrambleType: "333" },
      { label: "3×3 #4", puzzle: "333", scrambleType: "333" },
      { label: "3×3 #5", puzzle: "333", scrambleType: "333" },
    ],
  },
  {
    id: "relay_234",
    group: "relays",
    label: "Relay · 2×2 + 3×3 + 4×4",
    shortLabel: "Relay 2-4",
    puzzle: "relay",
    relayPuzzles: [
      { label: "2×2", puzzle: "222", scrambleType: "222" },
      { label: "3×3", puzzle: "333", scrambleType: "333" },
      { label: "4×4", puzzle: "444", scrambleType: "444" },
    ],
  },
  {
    id: "relay_2345",
    group: "relays",
    label: "Relay · 2×2 a 5×5",
    shortLabel: "Relay 2-5",
    puzzle: "relay",
    relayPuzzles: [
      { label: "2×2", puzzle: "222", scrambleType: "222" },
      { label: "3×3", puzzle: "333", scrambleType: "333" },
      { label: "4×4", puzzle: "444", scrambleType: "444" },
      { label: "5×5", puzzle: "555", scrambleType: "555" },
    ],
  },
  {
    id: "relay_23456",
    group: "relays",
    label: "Relay · 2×2 a 6×6",
    shortLabel: "Relay 2-6",
    puzzle: "relay",
    relayPuzzles: [
      { label: "2×2", puzzle: "222", scrambleType: "222" },
      { label: "3×3", puzzle: "333", scrambleType: "333" },
      { label: "4×4", puzzle: "444", scrambleType: "444" },
      { label: "5×5", puzzle: "555", scrambleType: "555" },
      { label: "6×6", puzzle: "666", scrambleType: "666" },
    ],
  },
  {
    id: "relay_234567",
    group: "relays",
    label: "Relay · 2×2 a 7×7",
    shortLabel: "Relay 2-7",
    puzzle: "relay",
    relayPuzzles: [
      { label: "2×2", puzzle: "222", scrambleType: "222" },
      { label: "3×3", puzzle: "333", scrambleType: "333" },
      { label: "4×4", puzzle: "444", scrambleType: "444" },
      { label: "5×5", puzzle: "555", scrambleType: "555" },
      { label: "6×6", puzzle: "666", scrambleType: "666" },
      { label: "7×7", puzzle: "777", scrambleType: "777" },
    ],
  },
  {
    id: "relay_mini_guildford",
    group: "relays",
    label: "Mini Guildford Challenge (10 eventos)",
    shortLabel: "Mini Guildford",
    puzzle: "relay",
    relayPuzzles: [
      { label: "2×2", puzzle: "222", scrambleType: "222" },
      { label: "3×3", puzzle: "333", scrambleType: "333" },
      { label: "4×4", puzzle: "444", scrambleType: "444" },
      { label: "5×5", puzzle: "555", scrambleType: "555" },
      { label: "3×3 OH", puzzle: "333", scrambleType: "333oh" },
      { label: "Clock", puzzle: "clock", scrambleType: "clock" },
      { label: "Megaminx", puzzle: "minx", scrambleType: "minx" },
      { label: "Pyraminx", puzzle: "pyram", scrambleType: "pyram" },
      { label: "Skewb", puzzle: "skewb", scrambleType: "skewb" },
      { label: "Square-1", puzzle: "sq1", scrambleType: "sq1" },
    ],
  },
  {
    id: "relay_guildford",
    group: "relays",
    label: "Guildford Challenge Completo (12 eventos)",
    shortLabel: "Guildford",
    puzzle: "relay",
    relayPuzzles: [
      { label: "2×2", puzzle: "222", scrambleType: "222" },
      { label: "3×3", puzzle: "333", scrambleType: "333" },
      { label: "4×4", puzzle: "444", scrambleType: "444" },
      { label: "5×5", puzzle: "555", scrambleType: "555" },
      { label: "6×6", puzzle: "666", scrambleType: "666" },
      { label: "7×7", puzzle: "777", scrambleType: "777" },
      { label: "3×3 OH", puzzle: "333", scrambleType: "333oh" },
      { label: "Clock", puzzle: "clock", scrambleType: "clock" },
      { label: "Megaminx", puzzle: "minx", scrambleType: "minx" },
      { label: "Pyraminx", puzzle: "pyram", scrambleType: "pyram" },
      { label: "Skewb", puzzle: "skewb", scrambleType: "skewb" },
      { label: "Square-1", puzzle: "sq1", scrambleType: "sq1" },
    ],
  },
];

const TYPE_MAP = new Map<ScrambleTypeId, ScrambleTypeMeta>(
  SCRAMBLE_TYPES.map((t) => [t.id, t])
);

export function getScrambleTypeMeta(
  id: ScrambleTypeId | undefined
): ScrambleTypeMeta {
  return TYPE_MAP.get(id ?? "333") ?? SCRAMBLE_TYPES[0];
}

export function isValidScrambleTypeId(val: unknown): val is ScrambleTypeId {
  return typeof val === "string" && TYPE_MAP.has(val as ScrambleTypeId);
}

const CSTIMER_MAP: Record<string, ScrambleTypeId> = {
  "333": "333",
  "333o": "333",
  "222so": "222",
  "222o": "222",
  "444wca": "444",
  "444m": "444",
  "555wca": "555",
  "666wca": "666",
  "777wca": "777",
  "333ni": "333bf",
  "333fm": "333fm",
  "333oh": "333oh",
  clkwca: "clock",
  clk: "clock",
  mgmp: "minx",
  mgmo: "minx",
  pyrso: "pyram",
  pyro: "pyram",
  skbso: "skewb",
  skbo: "skewb",
  sqrs: "sq1",
  sqrcsp: "sq1_csp",
  "444bld": "444bf",
  "555bld": "555bf",
  r3ni: "333mbf",
  oll: "333_oll",
  pll: "333_pll",
  zbll: "333_zbll",
  coll: "333_coll",
  ell: "333_ell",
  lsll2: "333_lsll",
  ll: "333_ll",
  edges: "333_edges",
  corners: "333_corners",
  "222cll": "222_cll",
  "222eg0": "222_cll",
  "222eg1": "222_eg1",
  "222eg2": "222_eg2",
  "222nb": "222_nobar",
  "4edge": "444_edges",
  "5edge": "555_edges",
  "6edge": "666_edges",
  "7edge": "777_edges",
  mgmll: "minx_ll",
  mgmpll: "minx_pll",
  mlsll: "minx_lsll",
  pyrl4e: "pyram_l4e",
  pyrnb: "pyram_nobar",
  skbnb: "skewb_nobar",
  sq1cs: "sq1_cs",
  sq1pbl: "sq1_pbl",
  sq1pll: "sq1_pbl",
  r234w: "relay_234",
  r2345w: "relay_2345",
  r23456w: "relay_23456",
  r234567w: "relay_234567",
  r3: "relay_5x333",
};

export function mapCsTimerScrambleType(csType?: string): ScrambleTypeId {
  if (!csType) return "333";
  const key = csType.toLowerCase();
  if (CSTIMER_MAP[key]) return CSTIMER_MAP[key];
  if (isValidScrambleTypeId(key)) return key;
  return "333";
}
