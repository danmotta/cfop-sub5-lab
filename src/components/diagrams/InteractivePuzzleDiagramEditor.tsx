"use client";

import React, { useState } from "react";
import { Eraser, RotateCcw, Sparkles } from "lucide-react";
import type { CustomPuzzleId, ScdbVisual } from "@/types/cfop";
import { createDefaultEditableVisual } from "@/lib/customPuzzleUtils";
import { mapStickerColor } from "./scdbColors";

interface BrushColor {
  ch: string;
  hex: string;
  label: string;
}

const STANDARD_PALETTE: BrushColor[] = [
  { ch: "y", hex: "#FACC15", label: "Amarelo" },
  { ch: "w", hex: "#F8FAFC", label: "Branco" },
  { ch: "g", hex: "#22C55E", label: "Verde" },
  { ch: "b", hex: "#3B82F6", label: "Azul" },
  { ch: "r", hex: "#EF4444", label: "Vermelho" },
  { ch: "o", hex: "#F97316", label: "Laranja" },
  { ch: "l", hex: "#475569", label: "Cinza (Mascarado)" },
];

const MEGAMINX_EXTRAS: BrushColor[] = [
  { ch: "p", hex: "#A855F7", label: "Roxo" },
  { ch: "c", hex: "#FEF08A", label: "Creme" },
  { ch: "s", hex: "#38BDF8", label: "Ciano" },
  { ch: "k", hex: "#F472B6", label: "Rosa" },
];

interface InteractivePuzzleDiagramEditorProps {
  puzzle: CustomPuzzleId;
  visual: ScdbVisual;
  onChange: (next: ScdbVisual) => void;
  onFillFromAlg?: () => void;
  canFillFromAlg?: boolean;
  size?: number;
}

function replaceCharAt(str: string, index: number, ch: string): string {
  const arr = str.split("");
  while (arr.length <= index) arr.push("l");
  arr[index] = ch;
  return arr.join("");
}

export function InteractivePuzzleDiagramEditor({
  puzzle,
  visual,
  onChange,
  onFillFromAlg,
  canFillFromAlg = false,
  size = 188,
}: InteractivePuzzleDiagramEditorProps) {
  const palette =
    puzzle === "Megaminx"
      ? [...STANDARD_PALETTE, ...MEGAMINX_EXTRAS]
      : STANDARD_PALETTE;

  const [brush, setBrush] = useState<BrushColor>(STANDARD_PALETTE[0]);

  const activeBrush = palette.some((c) => c.ch === brush.ch)
    ? brush
    : STANDARD_PALETTE[0];

  const renderInteractiveSvg = () => {
    // 1. NxN (2x2 through 7x7) — exact JcubeSvg layout
    if (visual.kind === "jcube") {
      const rank = Math.max(2, Math.min(7, visual.rank || 3));
      const boxSize = 120;
      const sideThick = 7.5;
      const pad = 16;
      const gridSpan = boxSize - pad * 2;
      const gap = rank >= 6 ? 1.2 : rank >= 4 ? 2 : 3;
      const cellSize = (gridSpan - gap * (rank - 1)) / rank;

      const paintTop = (idx: number) => {
        onChange({
          ...visual,
          us: replaceCharAt(visual.us, idx, activeBrush.ch),
        });
      };

      const paintBar = (bar: "ub" | "uf" | "ul" | "ur", rawIndex: number) => {
        onChange({
          ...visual,
          [bar]: replaceCharAt(visual[bar], rawIndex, activeBrush.ch),
        });
      };

      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 120 120"
          className="shrink-0 select-none"
        >
          <rect
            x="4"
            y="4"
            width="112"
            height="112"
            rx="14"
            fill="#111114"
            stroke="#27272a"
            strokeWidth="1.5"
          />

          {/* Top bar (UB — reversed index: rank - 1 - i) */}
          {Array.from({ length: rank }).map((_, i) => {
            const rawIdx = rank - 1 - i;
            return (
              <rect
                key={`ub-${i}`}
                x={pad + i * (cellSize + gap) + 0.8}
                y={7.5}
                width={Math.max(4, cellSize - 1.6)}
                height={sideThick - 1}
                rx={2}
                fill={mapStickerColor(visual.ub[rawIdx])}
                stroke="#09090b"
                strokeWidth={0.9}
                className="cursor-pointer transition-opacity hover:opacity-80"
                onClick={() => paintBar("ub", rawIdx)}
              />
            );
          })}

          {/* Bottom bar (UF) */}
          {Array.from({ length: rank }).map((_, i) => (
            <rect
              key={`uf-${i}`}
              x={pad + i * (cellSize + gap) + 0.8}
              y={boxSize - 7.5 - (sideThick - 1)}
              width={Math.max(4, cellSize - 1.6)}
              height={sideThick - 1}
              rx={2}
              fill={mapStickerColor(visual.uf[i])}
              stroke="#09090b"
              strokeWidth={0.9}
              className="cursor-pointer transition-opacity hover:opacity-80"
              onClick={() => paintBar("uf", i)}
            />
          ))}

          {/* Left bar (UL) */}
          {Array.from({ length: rank }).map((_, i) => (
            <rect
              key={`ul-${i}`}
              x={7.5}
              y={pad + i * (cellSize + gap) + 0.8}
              width={sideThick - 1}
              height={Math.max(4, cellSize - 1.6)}
              rx={2}
              fill={mapStickerColor(visual.ul[i])}
              stroke="#09090b"
              strokeWidth={0.9}
              className="cursor-pointer transition-opacity hover:opacity-80"
              onClick={() => paintBar("ul", i)}
            />
          ))}

          {/* Right bar (UR — reversed index: rank - 1 - i) */}
          {Array.from({ length: rank }).map((_, i) => {
            const rawIdx = rank - 1 - i;
            return (
              <rect
                key={`ur-${i}`}
                x={boxSize - 7.5 - (sideThick - 1)}
                y={pad + i * (cellSize + gap) + 0.8}
                width={sideThick - 1}
                height={Math.max(4, cellSize - 1.6)}
                rx={2}
                fill={mapStickerColor(visual.ur[rawIdx])}
                stroke="#09090b"
                strokeWidth={0.9}
                className="cursor-pointer transition-opacity hover:opacity-80"
                onClick={() => paintBar("ur", rawIdx)}
              />
            );
          })}

          {/* Top face cells */}
          {Array.from({ length: rank * rank }).map((_, idx) => {
            const r = Math.floor(idx / rank);
            const c = idx % rank;
            return (
              <rect
                key={`u-${idx}`}
                x={pad + c * (cellSize + gap)}
                y={pad + r * (cellSize + gap)}
                width={cellSize}
                height={cellSize}
                rx={rank >= 6 ? 1.5 : rank >= 4 ? 2.5 : 4}
                fill={mapStickerColor(visual.us[idx])}
                stroke="#09090b"
                strokeWidth={rank >= 6 ? 0.8 : 1.1}
                className="cursor-pointer transition-opacity hover:opacity-80"
                onClick={() => paintTop(idx)}
              />
            );
          })}
        </svg>
      );
    }

    // 2. Square-1 — exact square radial geometry from Sq1Svg (never round!)
    // Note: SpeedCubeDB schema uses `t`/`b` for layer SHAPE (e.g. "CECECECE")
    // and `tr`/`br` for outer RING COLORS (12 chars).
    if (visual.kind === "sqcube") {
      // Auto-heal any earlier custom case saved with swapped t/tr fields
      const isSwapped =
        /^[CEce]+$/.test(visual.tr) && !/^[CEce]+$/.test(visual.t);
      const normVisual = isSwapped
        ? {
            ...visual,
            t: visual.tr,
            b: visual.br,
            tr: visual.t,
            br: visual.b,
          }
        : visual;

      const togglePieceFace = (layer: "t" | "b", pieceIdx: number) => {
        const str = normVisual[layer];
        const ch = str[pieceIdx];
        if (!ch) return;
        const isCorner = ch === "C" || ch === "c";
        let nextCh: string;
        if (activeBrush.ch === "y") {
          nextCh = isCorner ? "C" : "E";
        } else if (activeBrush.ch === "w") {
          nextCh = isCorner ? "c" : "e";
        } else {
          // Toggle yellow/white
          nextCh = ch === ch.toUpperCase() ? ch.toLowerCase() : ch.toUpperCase();
        }
        onChange({
          ...normVisual,
          [layer]: replaceCharAt(str, pieceIdx, nextCh),
        });
      };

      const paintSide = (layer: "tr" | "br", colorIdx: number) => {
        onChange({
          ...normVisual,
          [layer]: replaceCharAt(normVisual[layer], colorIdx, activeBrush.ch),
        });
      };

      const drawSq1Layer = (
        shapeKey: "t" | "b",
        colorKey: "tr" | "br",
        cx: number,
        cy: number,
        halfSide: number,
        stripThick: number,
        prefix: string
      ) => {
        const shapeStr = normVisual[shapeKey];
        const ringColors = normVisual[colorKey];
        const pieces: {
          isCorner: boolean;
          isTopColor: boolean;
          startColorIdx: number;
          colors: string[];
        }[] = [];
        let colorIdx = 0;
        for (let i = 0; i < shapeStr.length; i++) {
          const ch = shapeStr[i];
          const isCorner = ch === "C" || ch === "c";
          const isTopColor = ch === "C" || ch === "E";
          const span = isCorner ? 2 : 1;
          const cols: string[] = [];
          for (let k = 0; k < span; k++) {
            cols.push(mapStickerColor(ringColors[colorIdx + k]));
          }
          pieces.push({
            isCorner,
            isTopColor,
            startColorIdx: colorIdx,
            colors: cols,
          });
          colorIdx += span;
        }

        const rEdge = halfSide / Math.cos((15 * Math.PI) / 180);
        const rCorner = halfSide * Math.SQRT2;
        const rOuterEdge = (halfSide + stripThick) / Math.cos((15 * Math.PI) / 180);
        const rOuterCorner = (halfSide + stripThick) * Math.SQRT2;

        const ptAt = (r: number, deg: number) => {
          const rad = (deg * Math.PI) / 180;
          return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
        };
        const fmt = (p: { x: number; y: number }) =>
          `${p.x.toFixed(1)},${p.y.toFixed(1)}`;

        const els: React.ReactNode[] = [];
        let angleDeg = -75;
        pieces.forEach((p, idx) => {
          const spanDeg = p.isCorner ? 60 : 30;
          const topFill = p.isTopColor ? "#FACC15" : "#F8FAFC";

          if (p.isCorner) {
            const a0 = angleDeg;
            const aMid = angleDeg + 30;
            const a1 = angleDeg + 60;
            const p0 = ptAt(rEdge, a0);
            const pTip = ptAt(rCorner, aMid);
            const p1 = ptAt(rEdge, a1);
            const o0 = ptAt(rOuterEdge, a0);
            const oTip = ptAt(rOuterCorner, aMid);
            const o1 = ptAt(rOuterEdge, a1);

            els.push(
              <g key={`${prefix}-${idx}`}>
                <polygon
                  points={`${cx.toFixed(1)},${cy.toFixed(1)} ${fmt(p0)} ${fmt(pTip)} ${fmt(p1)}`}
                  fill={topFill}
                  stroke="#09090b"
                  strokeWidth={1.1}
                  strokeLinejoin="round"
                  className="cursor-pointer transition-opacity hover:opacity-80"
                  onClick={() => togglePieceFace(shapeKey, idx)}
                />
                <polygon
                  points={`${fmt(p0)} ${fmt(o0)} ${fmt(oTip)} ${fmt(pTip)}`}
                  fill={p.colors[0]}
                  stroke="#09090b"
                  strokeWidth={0.9}
                  strokeLinejoin="round"
                  className="cursor-pointer transition-opacity hover:opacity-80"
                  onClick={() => paintSide(colorKey, p.startColorIdx)}
                />
                <polygon
                  points={`${fmt(pTip)} ${fmt(oTip)} ${fmt(o1)} ${fmt(p1)}`}
                  fill={p.colors[1]}
                  stroke="#09090b"
                  strokeWidth={0.9}
                  strokeLinejoin="round"
                  className="cursor-pointer transition-opacity hover:opacity-80"
                  onClick={() => paintSide(colorKey, p.startColorIdx + 1)}
                />
              </g>
            );
          } else {
            const a0 = angleDeg;
            const a1 = angleDeg + 30;
            const p0 = ptAt(rEdge, a0);
            const p1 = ptAt(rEdge, a1);
            const o0 = ptAt(rOuterEdge, a0);
            const o1 = ptAt(rOuterEdge, a1);

            els.push(
              <g key={`${prefix}-${idx}`}>
                <polygon
                  points={`${cx.toFixed(1)},${cy.toFixed(1)} ${fmt(p0)} ${fmt(p1)}`}
                  fill={topFill}
                  stroke="#09090b"
                  strokeWidth={1.1}
                  strokeLinejoin="round"
                  className="cursor-pointer transition-opacity hover:opacity-80"
                  onClick={() => togglePieceFace(shapeKey, idx)}
                />
                <polygon
                  points={`${fmt(p0)} ${fmt(o0)} ${fmt(o1)} ${fmt(p1)}`}
                  fill={p.colors[0]}
                  stroke="#09090b"
                  strokeWidth={0.9}
                  strokeLinejoin="round"
                  className="cursor-pointer transition-opacity hover:opacity-80"
                  onClick={() => paintSide(colorKey, p.startColorIdx)}
                />
              </g>
            );
          }
          angleDeg += spanDeg;
        });

        const slA = ptAt(rOuterCorner + 1.5, -75);
        const slB = ptAt(rOuterCorner + 1.5, 105);
        els.push(
          <line
            key={`${prefix}-slice`}
            x1={slA.x}
            y1={slA.y}
            x2={slB.x}
            y2={slB.y}
            stroke="#f59e0b"
            strokeOpacity={0.75}
            strokeWidth={1.2}
            strokeDasharray="2.5 2"
            pointerEvents="none"
          />
        );
        return els;
      };

      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 120 120"
          className="shrink-0 select-none"
        >
          <rect
            x="4"
            y="4"
            width="112"
            height="112"
            rx="14"
            fill="#111114"
            stroke="#27272a"
            strokeWidth="1.5"
          />
          <text
            x="33"
            y="17"
            textAnchor="middle"
            fill="#94a3b8"
            fontSize="7.5"
            fontWeight="700"
            fontFamily="var(--font-jetbrains-mono), monospace"
          >
            TOP
          </text>
          <text
            x="87"
            y="17"
            textAnchor="middle"
            fill="#94a3b8"
            fontSize="7.5"
            fontWeight="700"
            fontFamily="var(--font-jetbrains-mono), monospace"
          >
            BOT
          </text>
          {drawSq1Layer("t", "tr", 33, 62, 16, 4.5, "esqt")}
          {drawSq1Layer("b", "br", 87, 62, 16, 4.5, "esqb")}
        </svg>
      );
    }

    // 3. Megaminx — exact MegaminxSvg pentagon geometry
    if (visual.kind === "megaminx") {
      const cx = 60;
      const cy = 60;
      const top = visual.top || "yyyyyyyyyyy";
      const sides = visual.sides || "lllllllllllllll";
      const R = 34;
      const rMid = 16;

      const pentPt = (radius: number, idx: number) => {
        const rad = ((-90 + idx * 72) * Math.PI) / 180;
        return { x: cx + radius * Math.cos(rad), y: cy + radius * Math.sin(rad) };
      };
      const lerp = (
        a: { x: number; y: number },
        b: { x: number; y: number },
        t: number
      ) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      const pts = (arr: { x: number; y: number }[]) =>
        arr.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

      const outerV = Array.from({ length: 5 }, (_, i) => pentPt(R, i));
      const innerM = Array.from({ length: 5 }, (_, i) => pentPt(rMid, i));
      const bandInner = Array.from({ length: 5 }, (_, i) => pentPt(R + 3, i));
      const bandOuter = Array.from({ length: 5 }, (_, i) => pentPt(R + 9.5, i));

      const paintTop = (idx: number) =>
        onChange({ ...visual, top: replaceCharAt(top, idx, activeBrush.ch) });
      const paintSide = (idx: number) =>
        onChange({ ...visual, sides: replaceCharAt(sides, idx, activeBrush.ch) });

      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 120 120"
          className="shrink-0 select-none"
        >
          <rect
            x="4"
            y="4"
            width="112"
            height="112"
            rx="14"
            fill="#111114"
            stroke="#27272a"
            strokeWidth="1.5"
          />

          {Array.from({ length: 5 }).map((_, s) => {
            const nextS = (s + 1) % 5;
            const stops = [0, 0.28, 0.72, 1];
            return [0, 1, 2].map((k) => {
              const a = lerp(bandInner[s], bandInner[nextS], stops[k]);
              const b = lerp(bandInner[s], bandInner[nextS], stops[k + 1]);
              const c = lerp(bandOuter[s], bandOuter[nextS], stops[k + 1]);
              const d = lerp(bandOuter[s], bandOuter[nextS], stops[k]);
              const sideIdx = s * 3 + k;
              return (
                <polygon
                  key={`ems-${s}-${k}`}
                  points={pts([a, b, c, d])}
                  fill={mapStickerColor(sides[sideIdx])}
                  stroke="#09090b"
                  strokeWidth={0.9}
                  strokeLinejoin="round"
                  className="cursor-pointer transition-opacity hover:opacity-80"
                  onClick={() => paintSide(sideIdx)}
                />
              );
            });
          })}

          {Array.from({ length: 5 }).map((_, i) => {
            const nextI = (i + 1) % 5;
            const prevI = (i + 4) % 5;
            const pa = lerp(outerV[i], outerV[nextI], 0.28);
            const pb = lerp(outerV[i], outerV[nextI], 0.72);
            const prevPb = lerp(outerV[prevI], outerV[i], 0.72);
            const cornerIdx = 1 + i * 2;
            const edgeIdx = 2 + i * 2;

            return (
              <g key={`emp-${i}`}>
                <polygon
                  points={pts([innerM[i], pa, pb, innerM[nextI]])}
                  fill={mapStickerColor(top[edgeIdx])}
                  stroke="#09090b"
                  strokeWidth={1.1}
                  strokeLinejoin="round"
                  className="cursor-pointer transition-opacity hover:opacity-80"
                  onClick={() => paintTop(edgeIdx)}
                />
                <polygon
                  points={pts([innerM[i], prevPb, outerV[i], pa])}
                  fill={mapStickerColor(top[cornerIdx])}
                  stroke="#09090b"
                  strokeWidth={1.1}
                  strokeLinejoin="round"
                  className="cursor-pointer transition-opacity hover:opacity-80"
                  onClick={() => paintTop(cornerIdx)}
                />
              </g>
            );
          })}

          <polygon
            points={pts(innerM)}
            fill={mapStickerColor(top[0])}
            stroke="#09090b"
            strokeWidth={1.2}
            strokeLinejoin="round"
            className="cursor-pointer transition-opacity hover:opacity-80"
            onClick={() => paintTop(0)}
          />
        </svg>
      );
    }

    // 4. Pyraminx 3D — exact Pyraminx3dSvg 27 barycentric triangles
    if (visual.kind === "pcube") {
      const faces =
        visual.faces ??
        (createDefaultEditableVisual("Pyraminx") as Extract<
          ScdbVisual,
          { kind: "pcube" }
        >).faces!;

      const vU = { x: 60, y: 56 };
      const vB = { x: 60, y: 12 };
      const vFL = { x: 14, y: 98 };
      const vFR = { x: 106, y: 98 };

      const bary = (
        A: { x: number; y: number },
        B: { x: number; y: number },
        C: { x: number; y: number },
        u: number,
        v: number,
        w: number
      ) => ({
        x: (A.x * u + B.x * v + C.x * w) / 3,
        y: (A.y * u + B.y * v + C.y * w) / 3,
      });

      const buildFaceTris = (
        A: { x: number; y: number },
        B: { x: number; y: number },
        C: { x: number; y: number }
      ) => {
        const p = (u: number, v: number, w: number) => bary(A, B, C, u, v, w);
        return [
          [p(3, 0, 0), p(2, 1, 0), p(2, 0, 1)],
          [p(2, 1, 0), p(1, 2, 0), p(1, 1, 1)],
          [p(2, 1, 0), p(2, 0, 1), p(1, 1, 1)],
          [p(2, 0, 1), p(1, 1, 1), p(1, 0, 2)],
          [p(1, 2, 0), p(0, 3, 0), p(0, 2, 1)],
          [p(1, 2, 0), p(1, 1, 1), p(0, 2, 1)],
          [p(1, 1, 1), p(0, 2, 1), p(0, 1, 2)],
          [p(1, 1, 1), p(1, 0, 2), p(0, 1, 2)],
          [p(1, 0, 2), p(0, 1, 2), p(0, 0, 3)],
        ];
      };

      const fTris = buildFaceTris(vU, vFL, vFR);
      const lTris = buildFaceTris(vU, vB, vFL);
      const rTris = buildFaceTris(vU, vFR, vB);
      const fmt = (arr: { x: number; y: number }[]) =>
        arr.map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(" ");

      const paintTri = (faceIdx: number, triIdx: number) => {
        const nextFaces = faces.map((f, idx) =>
          idx === faceIdx
            ? f.map((col, ti) => (ti === triIdx ? activeBrush.hex : col))
            : [...f]
        );
        onChange({ ...visual, faces: nextFaces });
      };

      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 120 120"
          className="shrink-0 select-none"
        >
          <rect
            x="4"
            y="4"
            width="112"
            height="112"
            rx="14"
            fill="#111114"
            stroke="#27272a"
            strokeWidth="1.5"
          />
          {lTris.map((t, i) => (
            <polygon
              key={`epl-${i}`}
              points={fmt(t)}
              fill={faces[1]?.[i] ?? "#EF4444"}
              stroke="#09090b"
              strokeWidth={1.1}
              strokeLinejoin="round"
              className="cursor-pointer transition-opacity hover:opacity-80"
              onClick={() => paintTri(1, i)}
            />
          ))}
          {rTris.map((t, i) => (
            <polygon
              key={`epr-${i}`}
              points={fmt(t)}
              fill={faces[2]?.[i] ?? "#3B82F6"}
              stroke="#09090b"
              strokeWidth={1.1}
              strokeLinejoin="round"
              className="cursor-pointer transition-opacity hover:opacity-80"
              onClick={() => paintTri(2, i)}
            />
          ))}
          {fTris.map((t, i) => (
            <polygon
              key={`epf-${i}`}
              points={fmt(t)}
              fill={faces[0]?.[i] ?? "#22C55E"}
              stroke="#09090b"
              strokeWidth={1.1}
              strokeLinejoin="round"
              className="cursor-pointer transition-opacity hover:opacity-80"
              onClick={() => paintTri(0, i)}
            />
          ))}
          <path
            d={`M ${vB.x} ${vB.y} L ${vFL.x} ${vFL.y} L ${vFR.x} ${vFR.y} Z M ${vU.x} ${vU.y} L ${vB.x} ${vB.y} M ${vU.x} ${vU.y} L ${vFL.x} ${vFL.y} M ${vU.x} ${vU.y} L ${vFR.x} ${vFR.y}`}
            fill="none"
            stroke="#09090b"
            strokeWidth={2}
            strokeLinejoin="round"
            pointerEvents="none"
          />
        </svg>
      );
    }

    // 5. Skewb 3D — exact Skewb3dSvg isometric projection
    if (visual.kind === "skewb") {
      const faces =
        visual.faces ??
        (createDefaultEditableVisual("Skewb") as Extract<
          ScdbVisual,
          { kind: "skewb" }
        >).faces!;

      const originX = 60;
      const originY = 58;
      const unit = 38;
      const vx = { x: 0.866 * unit, y: -0.5 * unit };
      const vy = { x: -0.866 * unit, y: -0.5 * unit };
      const vz = { x: 0, y: 1.0 * unit };

      const pt = (ax: number, ay: number, az: number) => ({
        x: originX + ax * vx.x + ay * vy.x + az * vz.x,
        y: originY + ax * vx.y + ay * vy.y + az * vz.y,
      });
      const fmt = (arr: { x: number; y: number }[]) =>
        arr.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

      const paintSticker = (faceIdx: number, stickerIdx: number) => {
        const nextFaces = faces.map((f, idx) =>
          idx === faceIdx
            ? f.map((col, si) => (si === stickerIdx ? activeBrush.hex : col))
            : [...f]
        );
        onChange({ ...visual, faces: nextFaces });
      };

      const drawFace = (
        faceIdx: number,
        cornerFn: (u: number, v: number) => { x: number; y: number },
        prefix: string
      ) => {
        const faceColors = faces[faceIdx] ?? Array(5).fill("#475569");
        const cTL = cornerFn(0, 0);
        const cTM = cornerFn(0.5, 0);
        const cTR = cornerFn(1, 0);
        const cRM = cornerFn(1, 0.5);
        const cBR = cornerFn(1, 1);
        const cBM = cornerFn(0.5, 1);
        const cBL = cornerFn(0, 1);
        const cLM = cornerFn(0, 0.5);

        return (
          <g key={prefix}>
            <polygon
              points={fmt([cTL, cTM, cLM])}
              fill={faceColors[1]}
              stroke="#09090b"
              strokeWidth={1.2}
              strokeLinejoin="round"
              className="cursor-pointer transition-opacity hover:opacity-80"
              onClick={() => paintSticker(faceIdx, 1)}
            />
            <polygon
              points={fmt([cTM, cTR, cRM])}
              fill={faceColors[2]}
              stroke="#09090b"
              strokeWidth={1.2}
              strokeLinejoin="round"
              className="cursor-pointer transition-opacity hover:opacity-80"
              onClick={() => paintSticker(faceIdx, 2)}
            />
            <polygon
              points={fmt([cRM, cBR, cBM])}
              fill={faceColors[3]}
              stroke="#09090b"
              strokeWidth={1.2}
              strokeLinejoin="round"
              className="cursor-pointer transition-opacity hover:opacity-80"
              onClick={() => paintSticker(faceIdx, 3)}
            />
            <polygon
              points={fmt([cLM, cBM, cBL])}
              fill={faceColors[4]}
              stroke="#09090b"
              strokeWidth={1.2}
              strokeLinejoin="round"
              className="cursor-pointer transition-opacity hover:opacity-80"
              onClick={() => paintSticker(faceIdx, 4)}
            />
            <polygon
              points={fmt([cTM, cRM, cBM, cLM])}
              fill={faceColors[0]}
              stroke="#09090b"
              strokeWidth={1.2}
              strokeLinejoin="round"
              className="cursor-pointer transition-opacity hover:opacity-80"
              onClick={() => paintSticker(faceIdx, 0)}
            />
          </g>
        );
      };

      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 120 120"
          className="shrink-0 select-none"
        >
          <rect
            x="4"
            y="4"
            width="112"
            height="112"
            rx="14"
            fill="#111114"
            stroke="#27272a"
            strokeWidth="1.5"
          />
          {drawFace(0, (u, v) => pt(1 - v, 1 - u, 0), "esk-u")}
          {drawFace(2, (u, v) => pt(0, 1 - u, v), "esk-f")}
          {drawFace(1, (u, v) => pt(u, 0, v), "esk-r")}
        </svg>
      );
    }

    return null;
  };

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
      {/* Interactive SVG Canvas */}
      <div className="shrink-0 rounded-2xl border border-zinc-800/90 bg-zinc-950/70 p-2">
        {renderInteractiveSvg()}
      </div>

      {/* Palette + Presets */}
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div>
          <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Cor ativa:{" "}
            <span className="text-zinc-100">{activeBrush.label}</span>
          </span>
          <div className="flex flex-wrap gap-1.5">
            {palette.map((c) => {
              const selected = c.ch === activeBrush.ch;
              return (
                <button
                  key={c.ch}
                  type="button"
                  title={c.label}
                  aria-label={`Selecionar cor ${c.label}`}
                  aria-pressed={selected}
                  onClick={() => setBrush(c)}
                  className={`h-7 w-7 cursor-pointer rounded-lg border-2 transition ${
                    selected
                      ? "scale-110 border-white ring-2 ring-amber-400/70"
                      : "border-zinc-700 hover:scale-105 hover:border-zinc-400"
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              );
            })}
          </div>
          <p className="mt-1.5 text-[11px] text-zinc-400">
            Escolha uma cor acima e clique diretamente nos adesivos do diagrama
            para pintar.
            {puzzle === "SQ1" &&
              " No centro do Square-1, clicar alterna entre topo amarelo e base branca."}
          </p>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap gap-1.5">
          {onFillFromAlg && (
            <button
              type="button"
              disabled={!canFillFromAlg}
              onClick={onFillFromAlg}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-400/15 px-2.5 py-1.5 text-[11px] font-semibold text-amber-200 transition hover:bg-amber-400/25 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Preencher do Algoritmo
            </button>
          )}
          <button
            type="button"
            onClick={() => onChange(createDefaultEditableVisual(puzzle, false))}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-[11px] font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-white"
          >
            <RotateCcw className="h-3 w-3" />
            Resolvido
          </button>
          <button
            type="button"
            onClick={() => onChange(createDefaultEditableVisual(puzzle, true))}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-[11px] font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-white"
          >
            <Eraser className="h-3 w-3" />
            Mascarar tudo
          </button>
        </div>
      </div>
    </div>
  );
}
