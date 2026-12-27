---
name: puzzle-diagrams-and-verify
description: >-
  Use when editing multi-puzzle SVG diagram renderers (2x2-5x5 jcube/icube,
  Megaminx, Pyraminx, Skewb, Square-1) or puzzle simulators in CFOP Sub-5 Lab,
  or before releasing changes to verify engines, typecheck, production build,
  browser E2E diagrams, and Vercel deploy.
---

# Puzzle Diagrams & Release Verification Runbook

## 1. SpeedCubeDB SVG Diagram Invariants (`src/components/diagrams/`)

- **NxN Top-Layer (`JcubeSvg.tsx` — `2x2` a `5x5`):**
  - SpeedCubeDB stores adjacent side bars looking from each face outward. Preserve exact orientation reversal:
    - `ub` (top bar): `ubTop[rank - 1 - i]`
    - `uf` (bottom bar): `ufTop[i]`
    - `ul` (left bar): `ulTop[i]`
    - `ur` (right bar): `urTop[rank - 1 - i]`
  - Regression guard: On `2x2` (`CLL`, `OrtegaOLL`, `EG1`, `EG2`), a corner must never display two adjacent side stickers of the same color (`0` corner violations).
- **Megaminx (`MegaminxSvg.tsx`):**
  - Keep identical `-90deg` angular offset (`(-90 + idx * 72)`) for both inner and outer pentagons so edges remain parallel.
  - Keep SpeedCubeDB indexing: `top[0]` = center, odd `1,3,5,7,9` = corners, even `2,4,6,8,10` = edges, `sides` = 5 groups of 3 outer trapezoids.
- **Pyraminx (`Pyraminx3dSvg.tsx`):**
  - Render true 3D tetrahedron showing 3 visible faces (`L` = `faces[1]`, `R` = `faces[2]`, `F` = `faces[0]`) with 27 barycentric triangles from `simulatePyraminx(setupAlg)`.
- **Skewb (`Skewb3dSvg.tsx` + `simulateSkewbAlg` in `src/lib/puzzleSimulators.ts`):**
  - Parse full RubikSkewb / Sarah's notation (`r/l/b/R/L/B/U/H/S/x/y/z`) with yellow top orientation and render 3D isometric `U`, `F`, and `R` faces. Never fall back to uniform white stickers.
- **Square-1 (`Sq1Svg.tsx`):**
  - Preserve exact square radial geometry (`rEdge = halfSide / cos(15°)`, `rCorner = halfSide * Math.SQRT2`, starting at `-75°`) so cube-shape `CECECECE` renders as an upright sharp-cornered square, never a circle.
- **Dark-Mode Palette (`scdbColors.ts`):**
  - Keep high-contrast stickers (`#FACC15`, `#F8FAFC`, `#22C55E`, `#3B82F6`, `#EF4444`, `#F97316`, masked `l = #475569`) against `#111114` card background and `#09090b` strokes.

## 2. Verification & Deploy Sequence

1. **Kill active local `next start` / `next dev` daemon** before compiling (`manage_task` `kill` + `Get-CimInstance Win32_Process -Filter "Name = 'node.exe'"`) so virtual memory stays within budget.
2. **Engine & Catalog checks:**
   - Run Cross Solver (`120/120`), Two-Sided PLL (`84/84`), and Official WCA Reconstructions (`11/11` solved `100%` using `ELITE_RECONSTRUCTIONS` from `src/data/reconstructionsData.ts` with moves in `r.segments || r.steps`, verified via `simulateNxNCube(3, seq)` from `src/lib/puzzleSimulators.ts` checking `faces.every(f => f.every(s => s === f[0]))`) using a `typescript.transpileModule` loader in Node v26+.
   - Run catalog check (`8 models, 43 sets, 6576 cases, 0 errors`).
   - Validate all 16 base WCA events from `cubing/scramble` against `src/lib/puzzleSimulators.ts` and preserve `formatCubingScrambleText` normalization (`sq1` `(a, b)` -> `(a,b)`, `minx` newlines -> double spaces). **Node gotcha:** never run `cubing/scramble` with `node --input-type=module` (spawned worker threads fail with `ERR_INPUT_TYPE_NOT_ALLOWED`); use a CJS async IIFE with dynamic `await import("cubing/scramble")` piped to `node`.
3. **TypeScript, Lint & Production Build (PowerShell caps):**
   - `.\node_modules\.bin\tsc.cmd --noEmit` (`NODE_OPTIONS="--max-old-space-size=384 --v8-pool-size=1"`)
   - `.\node_modules\.bin\eslint.cmd <changed-files>` (`0` errors, `0` warnings)
   - `npm.cmd run build` (`NODE_OPTIONS="--max-old-space-size=512 --v8-pool-size=1"` and `RAYON_NUM_THREADS="1"`)
4. **Multi-Viewport UI Audit & Browser E2E (`Model: "flash"`):**
   - Start `node node_modules/next/dist/bin/next start -p <PORT>` (`NODE_OPTIONS="--max-old-space-size=256 --v8-pool-size=1"`).
   - Run `node C:/Users/danmo/.gemini/config/skills/ui-design-systems/scripts/verify-ui.mjs --url http://127.0.0.1:<PORT>/<route> --out <artifactDir>/ui-verify --strict-touch` explicitly against `?tab=grimoire` (**Algoritmos**) and `?tab=f2l` (**F2L (41)**), and inspect both JSON (`0` errors, `0` `<44px` touch violations; note `r.viewports` in `visual-audit-report.json` is an object keyed by `desktop`/`tablet`/`mobile`, not an array) and Desktop (`1440×900`), Tablet (`768×1024`), and Mobile (`390×844`) PNGs.
   - **UI target & spacing gotchas:** Keep compact interactive pills/badges on desktop at `lg:min-h-7` (`28px >= 26px`) to avoid tight-target warnings (e.g., `StatusPills` on `F2L (41)`), and always add `gap-1` on `inline-flex` pill buttons so adjacent text and `<span>(count)</span>` do not collapse together (avoiding `3×3×3(5486)`).
   - Verify `0` console errors and `0` uncaught page errors across `Timer WCA`, `Treino`, `Algoritmos` (`2x2 CLL` 0 corner errors + `Megaminx`/`Pyraminx`/`Skewb`/`SQ1`), `F2L (41)`, and `Histórico`.
5. **Production Deploy:**
   - Run `npx.cmd vercel --prod --yes` (or export a clean `main` snapshot via `git archive --format=tar -o` into `<artifactDir>\scratch\deploy-main` + `.vercel\project.json` if the workspace has parallel branch WIP) and verify `https://cfop-sub5-lab.vercel.app` returns HTTP `200`.
