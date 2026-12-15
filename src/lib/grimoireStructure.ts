import type { ScdbCase, ScdbSetData } from "@/types/cfop";

export const GRIMOIRE_MODEL_SLUGS = [
  "3x3",
  "2x2",
  "4x4",
  "5x5",
  "megaminx",
  "pyraminx",
  "skewb",
  "sq1",
  "custom",
] as const;

export type GrimoireRouteSlug = (typeof GRIMOIRE_MODEL_SLUGS)[number];

export const SLUG_TO_MODEL_ID: Record<string, string> = {
  "3x3": "3x3",
  "2x2": "2x2",
  "4x4": "4x4",
  "5x5": "5x5",
  megaminx: "Megaminx",
  pyraminx: "Pyraminx",
  skewb: "Skewb",
  sq1: "SQ1",
  custom: "__CUSTOM__",
};

export function modelIdToSlug(modelId: string): GrimoireRouteSlug {
  if (modelId === "__CUSTOM__") return "custom";
  const lower = modelId.toLowerCase();
  if ((GRIMOIRE_MODEL_SLUGS as readonly string[]).includes(lower)) {
    return lower as GrimoireRouteSlug;
  }
  return "3x3";
}

export function slugToModelId(slug: string | undefined): string {
  if (!slug) return "3x3";
  return SLUG_TO_MODEL_ID[slug.toLowerCase()] ?? "3x3";
}

export interface GrimoireCategoryMeta {
  id: string;
  name: string;
  desc: string;
}

export interface GrimoireGroup {
  id: string;
  badge: string;
  title: string;
  category: string;
  recogTip: string;
  cases: ScdbCase[];
  representativeCases: ScdbCase[];
}

export interface GrimoirePresetConfig {
  label: string;
  description: string;
  /** Returns true if a case in the active set belongs to this preset */
  matchesCase: (c: ScdbCase) => boolean;
}

interface MegaminxSetRule {
  badge: string;
  category: string;
  recogTip: string;
}

const MEGAMINX_PLL_RULES: Record<string, MegaminxSetRule> = {
  "3 corner CP": {
    badge: "A",
    category: "CPLL",
    recogTip:
      "Todas as 5 arestas estão resolvidas entre si; 3 cantos ciclam enquanto 2 permanecem resolvidos.",
  },
  "Double R block": {
    badge: "B",
    category: "R Block",
    recogTip:
      "Dois blocos R (canto-aresta-canto formando envoltório 2×1+canto) aparecem simultaneamente.",
  },
  "2 2x1s touching": {
    badge: "C",
    category: "2x1s Touching",
    recogTip:
      "Dois blocos 2×1 compartilham o mesmo canto, formando um V sem completar linha 3×1.",
  },
  "3x1 and 2x2": {
    badge: "D",
    category: "3x1 Line",
    recogTip:
      "Uma linha completa 3×1 (aresta-canto-aresta) de um lado somada a um bloco 2×2 adjacente.",
  },
  "4 corner CP": {
    badge: "E",
    category: "CPLL",
    recogTip:
      "Todas as arestas estão resolvidas; 1 canto está no lugar e os outros 4 cantos permutam.",
  },
  "3x1 and 2x1s": {
    badge: "F",
    category: "3x1 Line",
    recogTip:
      "Contém uma única linha 3×1 combinada com um ou dois blocos 2×1 (ou R-block).",
  },
  "2x1 and headlights": {
    badge: "G",
    category: "2x1",
    recogTip:
      "Apenas um bloco 2×1 visível acompanhado de faróis (headlights) de cantos do lado oposto.",
  },
  "5 piece EP/CP": {
    badge: "H",
    category: "CPLL",
    recogTip:
      "Todos os 5 cantos deslocados em padrão estrela ou ciclo simétrico estilo H-Perm.",
  },
  "2x1": {
    badge: "I",
    category: "2x1",
    recogTip:
      "Apenas um único bloco 2×1 em toda a última camada e nenhum par de faróis.",
  },
  "J Block": {
    badge: "J",
    category: "3x1 Line",
    recogTip:
      "Uma linha 3×1 conectada a um bloco 2×1 em uma das pontas formando um L/J (família J-Perm).",
  },
  "5 corner CP": {
    badge: "K",
    category: "CPLL",
    recogTip:
      "Todas as arestas resolvidas; nenhum canto resolvido (ciclo de 5 cantos).",
  },
  "Double headlights, no blocks": {
    badge: "L",
    category: "No Blocks",
    recogTip:
      "Zero blocos (nem 2×1, nem 2×2, nem 3×1), mas há dois pares de faróis de cantos visíveis.",
  },
  "2 3x1s": {
    badge: "M",
    category: "3x1 Line",
    recogTip:
      "Duas barras 3×1 separadas por um único canto resolvido (caso único e simétrico).",
  },
  "5 2x1s": {
    badge: "N",
    category: "2x1s Touching",
    recogTip:
      "Cada aresta está pareada com um canto, formando 5 blocos 2×1 em cata-vento ao redor do pentágono.",
  },
  "R Block": {
    badge: "P",
    category: "R Block",
    recogTip:
      "Um único R-block sem outros blocos 2×1 ou 3×1.",
  },
  "5 edge EP": {
    badge: "Q",
    category: "EPLL",
    recogTip:
      "Todos os 5 cantos resolvidos; todas as 5 arestas permutam em ciclo de 5.",
  },
  "R block and 2x1": {
    badge: "R",
    category: "R Block",
    recogTip:
      "Um R-block combinado com um bloco 2×1 separado.",
  },
  "2 2x1s, not touching": {
    badge: "S",
    category: "2x1s Not Touching",
    recogTip:
      "Exatamente dois blocos 2×1 que NÃO compartilham canto entre si.",
  },
  "2,3 or 4 2x1s in these patterns": {
    badge: "T",
    category: "2x1s Not Touching",
    recogTip:
      "Múltiplos blocos 2×1 em padrões separados ou semissimétricos.",
  },
  "3 edge EP": {
    badge: "U",
    category: "EPLL",
    recogTip:
      "Todos os 5 cantos resolvidos e 2 arestas resolvidas; apenas 3 arestas ciclam (família U-Perm).",
  },
  "2x2 and 2x1": {
    badge: "V",
    category: "2x2 Block",
    recogTip:
      "Um bloco 2×2 (canto + 2 arestas adjacentes) mais um bloco 2×1 separado (análogo ao V-Perm).",
  },
  "2 2x2s": {
    badge: "W",
    category: "2x2 Block",
    recogTip:
      "Dois blocos 2×2 distintos na última camada (apenas casos espelhados).",
  },
  "No blocks or headlights": {
    badge: "X",
    category: "No Blocks",
    recogTip:
      "Perímetro sem nenhum bloco 2×1/2×2/3×1 e sem faróis de cantos.",
  },
  "2 2x1s in Y pattern and other stuff": {
    badge: "Y",
    category: "2x2 Block",
    recogTip:
      "Bloco 2×2 com cantos em padrão Y-Perm (faróis divididos).",
  },
  "4 edge EP": {
    badge: "Z",
    category: "EPLL",
    recogTip:
      "Todos os 5 cantos resolvidos e 1 aresta resolvida; 4 arestas trocam (família Z-Perm).",
  },
};

const MEGAMINX_CATEGORY_ORDER: GrimoireCategoryMeta[] = [
  { id: "CPLL", name: "CPLL", desc: "A, E, K e H" },
  { id: "EPLL", name: "EPLL", desc: "U, Z e Q" },
  { id: "3x1 Line", name: "3x1 Line", desc: "J, D, M e F" },
  { id: "2x2 Block", name: "2x2 Block", desc: "Y, W e V" },
  { id: "R Block", name: "R Block", desc: "B, R e P" },
  { id: "2x1s Touching", name: "2x1s Touching", desc: "N e C" },
  { id: "2x1s Not Touching", name: "2x1s Not Touching", desc: "T e S" },
  { id: "2x1", name: "2x1", desc: "G e I" },
  { id: "No Blocks", name: "No Blocks", desc: "L e X" },
];

function inferCategoryForSubgroup(
  modelId: string,
  setId: string,
  subgroup: string
): string {
  if (modelId === "Megaminx" && setId === "MegaminxPLL") {
    return MEGAMINX_PLL_RULES[subgroup]?.category ?? "Outros";
  }

  if (modelId === "3x3" && setId === "OLL") {
    if (subgroup.includes("Dot") || subgroup.includes("Square")) return "Dot & Square";
    if (subgroup.includes("Lightning") || subgroup.includes("Fish")) return "Lightning & Fish";
    if (subgroup.includes("Knight") || subgroup.includes("Awkward")) return "Knight & Awkward";
    if (subgroup.includes("OCLL") || subgroup.includes("All Corners")) return "Cruz / OCLL";
    return "Shapes (P/T/C/W/L/Line)";
  }

  if (modelId === "3x3" && (setId === "ZBLL" || setId === "1LLL")) {
    if (subgroup.startsWith("PLL")) return "PLL";
    if (subgroup.startsWith("ZBLL U")) return "ZBLL U";
    if (subgroup.startsWith("ZBLL L")) return "ZBLL L";
    if (subgroup.startsWith("ZBLL T")) return "ZBLL T";
    if (subgroup.startsWith("ZBLL H")) return "ZBLL H";
    if (subgroup.startsWith("ZBLL Pi")) return "ZBLL Pi";
    if (subgroup.startsWith("ZBLL S ")) return "ZBLL S";
    if (subgroup.startsWith("ZBLL AS")) return "ZBLL AS";
    if (subgroup.startsWith("Anti")) return "Anti PLL";
    return "1LLL";
  }

  if (modelId === "3x3" && setId === "OLLCP") {
    const match = subgroup.match(/OLLCP\s+(\d+)/i);
    if (match) {
      const n = Number(match[1]);
      if (n <= 10) return "OLLCP 1–10";
      if (n <= 20) return "OLLCP 11–20";
      if (n <= 30) return "OLLCP 21–30";
      if (n <= 40) return "OLLCP 31–40";
      if (n <= 50) return "OLLCP 41–50";
      return "OLLCP 51–57";
    }
  }

  if (modelId === "Megaminx" && setId === "MegaminxOLL") {
    if (subgroup.includes("Corner") || subgroup === "EO") return "EO & Corners";
    if (subgroup.includes("Shape") || subgroup.includes("Line")) return "Shapes";
    return "Outros OLL";
  }

  if (modelId === "Skewb" && setId === "SarahsAdvanced") {
    if (subgroup.startsWith("Pi")) return "Pi Cases";
    if (subgroup.startsWith("Peanut")) return "Peanut Cases";
    if (subgroup.startsWith("Pure")) return "Pure / Swirl";
    return "Outros Skewb";
  }

  return subgroup || setId;
}

function makeShortBadge(subgroup: string, fallbackIndex: number): string {
  const cleaned = subgroup.replace(/[^a-zA-Z0-9+]/g, " ").trim();
  if (!cleaned) return String(fallbackIndex + 1);
  if (cleaned.length <= 4) return cleaned.toUpperCase();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    const initials = words
      .slice(0, 3)
      .map((w) => w[0].toUpperCase())
      .join("");
    return initials;
  }
  return cleaned.slice(0, 3).toUpperCase();
}

export function buildGrimoireStructure(
  modelId: string,
  setData: ScdbSetData | null
): {
  categories: GrimoireCategoryMeta[];
  groups: GrimoireGroup[];
} {
  if (!setData) {
    return { categories: [], groups: [] };
  }

  const bySubgroup = new Map<string, ScdbCase[]>();
  for (const c of setData.cases) {
    const sg = c.subgroup || "Geral";
    const list = bySubgroup.get(sg);
    if (list) list.push(c);
    else bySubgroup.set(sg, [c]);
  }

  // If a set has only 1 subgroup ("Geral") and > 12 cases (e.g. SQ1 EP 49, WV 27, SV 27),
  // split into readable chunks of ~8 cases so the 4-column card grid remains meaningful.
  const entries: { title: string; cases: ScdbCase[]; category: string; badge: string; tip: string }[] = [];

  if (bySubgroup.size === 1 && setData.cases.length > 12) {
    const chunkSize = 8;
    const totalChunks = Math.ceil(setData.cases.length / chunkSize);
    for (let i = 0; i < totalChunks; i++) {
      const slice = setData.cases.slice(i * chunkSize, (i + 1) * chunkSize);
      const firstCode = slice[0]?.code ?? `${i * chunkSize + 1}`;
      const lastCode = slice[slice.length - 1]?.code ?? `${(i + 1) * chunkSize}`;
      entries.push({
        title: `${setData.label} (${firstCode} – ${lastCode})`,
        cases: slice,
        category: setData.label,
        badge: `G${i + 1}`,
        tip: `Grupo ${i + 1} de ${totalChunks} do conjunto ${setData.label} (${slice.length} casos).`,
      });
    }
  } else {
    let idx = 0;
    for (const [sg, list] of bySubgroup.entries()) {
      const megaRule =
        modelId === "Megaminx" && setData.setId === "MegaminxPLL"
          ? MEGAMINX_PLL_RULES[sg]
          : undefined;
      const category = inferCategoryForSubgroup(modelId, setData.setId, sg);
      const badge = megaRule?.badge ?? makeShortBadge(sg, idx);
      const tip =
        megaRule?.recogTip ??
        `Subgrupo ${sg} (${list.length} ${list.length === 1 ? "caso" : "casos"}) em ${setData.label}.`;

      entries.push({
        title: sg,
        cases: list,
        category,
        badge,
        tip,
      });
      idx++;
    }
  }

  // For Megaminx PLL, sort groups alphabetically by Macdiarmid Set A..Z
  if (modelId === "Megaminx" && setData.setId === "MegaminxPLL") {
    entries.sort((a, b) => a.badge.localeCompare(b.badge));
  }

  const groups: GrimoireGroup[] = entries.map((e, i) => {
    const step = Math.max(1, Math.floor(e.cases.length / 3));
    const reps: ScdbCase[] = [];
    for (let k = 0; k < e.cases.length && reps.length < 3; k += step) {
      reps.push(e.cases[k]);
    }
    return {
      id: `${setData.setId}::${e.badge}::${i}`,
      badge: e.badge,
      title: e.title,
      category: e.category,
      recogTip: e.tip,
      cases: e.cases,
      representativeCases: reps.length > 0 ? reps : e.cases.slice(0, 1),
    };
  });

  // Build ordered category strip
  let categories: GrimoireCategoryMeta[] = [];
  if (modelId === "Megaminx" && setData.setId === "MegaminxPLL") {
    categories = MEGAMINX_CATEGORY_ORDER;
  } else {
    const catMap = new Map<string, Set<string>>();
    for (const g of groups) {
      const set = catMap.get(g.category) ?? new Set<string>();
      set.add(g.badge);
      catMap.set(g.category, set);
    }
    categories = [...catMap.entries()].map(([name, badges]) => ({
      id: name,
      name,
      desc: [...badges].slice(0, 4).join(", "),
    }));
  }

  return { categories, groups };
}

export function getPresetForModelSet(
  modelId: string,
  setId: string
): GrimoirePresetConfig | null {
  if (modelId === "Megaminx" && setId === "MegaminxPLL") {
    const twoLook = new Set(["3 corner CP", "4 corner CP", "5 corner CP", "5 piece EP/CP", "3 edge EP", "4 edge EP", "5 edge EP"]);
    return {
      label: "Preset 2-Look PLL",
      description: "Marca os sets de 2-Look PLL (CPLL: A, E, K, H + EPLL: U, Z, Q) como Dominado.",
      matchesCase: (c) => twoLook.has(c.subgroup),
    };
  }
  if (modelId === "3x3" && setId === "OLL") {
    return {
      label: "Preset 2-Look OLL",
      description: "Marca os 7 casos essenciais de OCLL (cruz amarela) como Dominado.",
      matchesCase: (c) => c.subgroup === "OCLL",
    };
  }
  if (modelId === "3x3" && setId === "PLL") {
    const twoLookPll = new Set(["T", "Y", "Ua", "Ub", "H", "Z"]);
    return {
      label: "Preset 2-Look PLL",
      description: "Marca os 6 casos essenciais de 2-Look PLL (T, Y, Ua, Ub, H, Z) como Dominado.",
      matchesCase: (c) =>
        twoLookPll.has(c.code.replace(/[-\s]*perm/i, "").trim()),
    };
  }
  if (modelId === "2x2" && (setId === "OrtegaOLL" || setId === "OrtegaPBL")) {
    return {
      label: "Marcar Ortega",
      description: "Marca todos os casos deste conjunto Ortega como Dominado.",
      matchesCase: () => true,
    };
  }
  if (modelId === "4x4" && (setId === "OLLParity" || setId === "PLLParity")) {
    return {
      label: "Essenciais 4×4",
      description: "Marca os casos fundamentais de paridade do 4×4 como Dominado.",
      matchesCase: () => true,
    };
  }
  if (modelId === "SQ1" && (setId === "SQ1CO" || setId === "SQ1EO" || setId === "SQ1CP")) {
    return {
      label: "Essenciais SQ1",
      description: "Marca todos os casos básicos deste estágio de Square-1 como Dominado.",
      matchesCase: () => true,
    };
  }
  return {
    label: "Marcar Tudo",
    description: "Marca todos os casos visíveis deste conjunto como Dominado.",
    matchesCase: () => true,
  };
}
