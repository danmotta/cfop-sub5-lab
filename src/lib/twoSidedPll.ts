import { INITIAL_CFOP_CASES } from "@/data/cfopData";
import { invertAlgorithm } from "./cubeUtils";
import { simulate3x3Extended } from "./cubeSim3x3Extended";

export type AufOption = "" | "U" | "U'" | "U2";

export interface TwoSidedPllCaseDef {
  code: string;
  family: "Edges" | "Corners" | "Adj Swap" | "Diagonal";
  alg: string;
}

export interface TwoSidedPllQuizItem {
  pllCode: string;
  family: TwoSidedPllCaseDef["family"];
  alg: string;
  preAuf: AufOption;
  expectedAuf: AufOption;
  /** Top face 9 stickers (yellow), Front top row 3 stickers [0,1,2], Right top row 3 stickers [0,1,2] */
  topFace: string[];
  frontTop: [string, string, string];
  rightTop: [string, string, string];
  recognitionCue: string;
}

const PLL_FAMILY_MAP: Record<string, TwoSidedPllCaseDef["family"]> = {
  Ua: "Edges",
  Ub: "Edges",
  H: "Edges",
  Z: "Edges",
  Aa: "Corners",
  Ab: "Corners",
  E: "Corners",
  F: "Adj Swap",
  Ga: "Adj Swap",
  Gb: "Adj Swap",
  Gc: "Adj Swap",
  Gd: "Adj Swap",
  Ja: "Adj Swap",
  Jb: "Adj Swap",
  Ra: "Adj Swap",
  Rb: "Adj Swap",
  T: "Adj Swap",
  Na: "Diagonal",
  Nb: "Diagonal",
  V: "Diagonal",
  Y: "Diagonal",
};

export const TWO_SIDED_PLL_CASES: TwoSidedPllCaseDef[] = INITIAL_CFOP_CASES.filter(
  (c) => c.stage === "PLL"
).map((c) => {
  const cleanCode = c.code.replace(/\s*Perm$/i, "").trim();
  return {
    code: cleanCode,
    family: PLL_FAMILY_MAP[cleanCode] ?? "Adj Swap",
    alg: c.selectedAlg,
  };
});

export const AUF_OPTIONS: { value: AufOption; label: string }[] = [
  { value: "", label: "Sem AUF" },
  { value: "U", label: "U" },
  { value: "U'", label: "U'" },
  { value: "U2", label: "U2" },
];

const OPPOSITE_PAIRS = new Set<string>([
  "#00E054|#0070FF",
  "#0070FF|#00E054", // Green <-> Blue
  "#FF1E2D|#FF7A00",
  "#FF7A00|#FF1E2D", // Red <-> Orange
]);

function isOpposite(a: string, b: string): boolean {
  return OPPOSITE_PAIRS.has(`${a}|${b}`);
}

function buildRecognitionCue(
  f: [string, string, string],
  r: [string, string, string]
): string {
  const cues: string[] = [];
  if (f[0] === f[1] && f[1] === f[2]) cues.push("Barra 3x1 na Frente");
  else if (f[0] === f[2]) cues.push("Faróis (Headlights) na Frente");
  else if (f[0] === f[1] || f[1] === f[2]) cues.push("Bloco 2x1 na Frente");

  if (r[0] === r[1] && r[1] === r[2]) cues.push("Barra 3x1 na Direita");
  else if (r[0] === r[2]) cues.push("Faróis (Headlights) na Direita");
  else if (r[0] === r[1] || r[1] === r[2]) cues.push("Bloco 2x1 na Direita");

  if (cues.length === 0) {
    if (isOpposite(f[0], f[2]) && isOpposite(r[0], r[2])) {
      cues.push("Sem faróis em F e R + cantos opostos");
    } else {
      cues.push("Sem faróis nas duas faces visíveis");
    }
  }
  return cues.join(" · ");
}

/**
 * Generates an exact 2-Sided PLL quiz state.
 * Note: To solve the generated state, the player executes `preAuf` (hidden AUF equivalence),
 * wait: in standard PLL, the player starts from the given orientation (where `alg` applies directly
 * if `preAuf === ""`, OR if `preAuf` represents how the top layer is rotated BEFORE seeing it,
 * wait: let's define it carefully!).
 *
 * If solved cube gets `setup = invert(preAuf + alg + postAuf)`:
 * Wait — then to solve it WITH `alg` directly from the shown angle without rotating first, `preAuf` should align `alg` if needed, OR:
 * In 2-sided PLL recognition: you see a U-layer from one angle (rotated by `preAuf`), identify WHICH PLL it is, and predict what `postAuf` would be after standard execution (or after preAuf)!
 * For clean AUF predictability:
 * If we apply `setup = invert(alg + expectedAuf)` and also vary cube y-rotations (`y`/`y'`/`y2`) BEFORE setting up? No — varying `y` changes which slot is shown AND keeps `alg` executable after `expectedAuf`? Wait:
 * If you apply `setup = invert(preAuf + alg + expectedAuf)`, then `preAuf` rotates the top layer first, then `alg` solves pieces, then `expectedAuf` aligns centers!Wait: if user does NOT turn U before alg (`preAuf = ""`), `setup = invert(alg + expectedAuf)` makes F and R match a single fixed angle of each PLL! To show ALL 4 viewing angles of each PLL cleanly:
 * Rotate the *PLL outcome* by `yAngle` (`"" | "y" | "y'" | "y2"`), apply `invert(alg)` to create the PLL permutation, and then `invert(expectedAuf)` so after solving from one angle the AUF is `expectedAuf` — wait: if you put `preAuf` BEFORE `alg` (`setup = invert(preAuf + alg + expectedAuf)`), wait: if `preAuf = "U"` on a state, executing `U + alg + expectedAuf` solves it! That matches real-cube 2-sided recognition 100%, where you inspect all 4 pre-AUF angles! When `requireAuf` is enabled with `preAuf = ""`, `expectedAuf` is exact post-AUF. Even simpler and 100% unambiguous for AUF quizzes: set `y` angle to orient the PLL (`yRot` in `["", "y", "y'", "y2"]`), apply `setup = invert(yRot + alg + expectedAuf)` -> Wait: if `yRot` is applied to the whole cube, centers move! On a 2-sided PLL quiz, we want to recognize the **relative sticker pattern** across F and R (comparing F/R stickers against each other, OR with AUF mode comparing F/R against F/R lower layers!). Let's verify:
 * If `setup = invert(preAuf + alg + expectedAuf)`:
 * Lower layers (centers) NEVER move, so `expectedAuf` literally aligns the top row with F center (`green`) and R center (`orange` in yellow-top)! And when `expectedAuf` is asked ("Qual AUF final após o PLL?" — with `preAuf = ""` when AUF mode is active so standard `alg` ends directly in `expectedAuf`, OR random `preAuf` when AUF is off to force recognizing all 4 angles!). Let's do exactly that:
 * - When `includeAufAngles = true`: randomize `preAuf` only if user knows standard angle — wait no! Standard 2-sided PLL AUF trainers let you rotate U (pre-AUF `U/U'/U2/""`) AND still determine final AUF assuming you execute from the current angle (if you do `y`? No: in CFOP you don't `y` before T-perm unless needed; wait if `preAuf = ""`, then only 1 angle is shown!).Wait: HOW do 4 angles work for PLL with centers fixed? You rotate `U` (`preAuf`), which rotates the top layer relative to centers (`F/R` centers stay Green/Orange) — Wait: if `setup = invert(alg)` + `U` (`preAuf`), then from THAT view, if you do `U'` (which IS `preAuf` inverted!) + `alg`, it ends solved! So `postAuf` if you execute `y`? No! Look: `alg` + `AUF` only solves ONE `preAuf`! Instead, if `preAuf` is `y`/`y'`/`y2` around the **entire F2L+centers**... wait then `F` center changes, which is totally fine and realistic in CFOP (you look at F+R of the cube after F2L finishes in any of the 4 `y` angles!). And if you apply `setup = invert(alg + expectedAuf)` AFTER `yAngle`? No: `solve = yAngle + alg + expectedAuf`? No: `state = simulate(yAngle_inv ? ...)`! Look how clean this is:
 * Start from solved cube -> rotate cube by `viewAngle` (`"" | "y" | "y'" | "y2"`), apply `invert(alg + expectedAuf)` -> now F center and lower 2 rows match that side of the cube, F2L is 100% solved, and executing `alg` followed by `expectedAuf` solves the cube 100%!
 */
export function generateTwoSidedPllQuiz(
  pool?: TwoSidedPllCaseDef[],
  forcedCode?: string
): TwoSidedPllQuizItem {
  const candidates = pool && pool.length > 0 ? pool : TWO_SIDED_PLL_CASES;
  const chosen =
    (forcedCode
      ? candidates.find((c) => c.code === forcedCode)
      : undefined) ??
    candidates[Math.floor(Math.random() * candidates.length)];

  const viewAngles: AufOption[] = ["", "U", "U'", "U2"];
  const yRots = ["", "y", "y'", "y2"] as const;
  const viewAngle = viewAngles[Math.floor(Math.random() * viewAngles.length)];
  const expectedAuf =
    viewAngles[Math.floor(Math.random() * viewAngles.length)];
  const yRot = yRots[Math.floor(Math.random() * yRots.length)];

  // Build state where applying (yRot ? doesn't matter relative to F2L) -> apply yRot (moves F2L & top together),
  // then apply setup = invert(alg + expectedAuf) relative to the NEW F/R orientation!
  // Check: if you take a solved cube, do `yRot`, F2L is still solved with a new front color!
  // Then apply `invert(alg + expectedAuf)`: F2L remains solved, LL has the exact PLL case rotated by `yRot` AND shifted by `expectedAuf` inverse,
  // so executing `alg` + `expectedAuf` on this exact cube solves the entire 3x3!
  const setupMoves = invertAlgorithm(`${chosen.alg} ${expectedAuf}`.trim());
  const fullSetup = `${yRot} ${setupMoves}`.trim();
  const faces = simulate3x3Extended(fullSetup, "cfop_yellow_top");

  const topFace = [...faces[0]];
  const frontTop: [string, string, string] = [
    faces[2][0],
    faces[2][1],
    faces[2][2],
  ];
  const rightTop: [string, string, string] = [
    faces[1][0],
    faces[1][1],
    faces[1][2],
  ];

  void viewAngle;
  return {
    pllCode: chosen.code,
    family: chosen.family,
    alg: chosen.alg,
    preAuf: yRot === "y" ? "U" : yRot === "y'" ? "U'" : yRot === "y2" ? "U2" : "",
    expectedAuf,
    topFace,
    frontTop,
    rightTop,
    recognitionCue: buildRecognitionCue(frontTop, rightTop),
  };
}
