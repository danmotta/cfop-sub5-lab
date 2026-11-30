"use client";

import React, { useId, useMemo } from "react";
import { computeF2lStickers, type CubeColor } from "@/lib/f2lUtils";
import type { F2lPieceState, F2lSlot } from "@/types/cfop";

interface F2lIsometricDiagramProps {
  alg: string;
  slot: F2lSlot;
  code: string;
  pieceState?: F2lPieceState;
  size?: number;
  className?: string;
}

const CUBE_COLOR_HEX: Record<CubeColor, string> = {
  U: "#facc15", // Yellow top
  F: "#22c55e", // Green front
  R: "#ef4444", // Red right
  D: "#f8fafc", // White cross base
  L: "#f97316", // Orange left
  B: "#3b82f6", // Blue back
};

// Isometric projection basis vectors from UFR top-front-right vertex (CX, CY)
const CX = 90;
const CY = 86;
const UX = { x: 17.5, y: -10.1 }; // along R (front -> back)
const UY = { x: -17.5, y: -10.1 }; // along F (right -> left)
const UZ = { x: 0, y: 20.0 }; // downward (top -> bottom)

function pt(a: number, b: number, c: number): { x: number; y: number } {
  return {
    x: CX + a * UX.x + b * UY.x + c * UZ.x,
    y: CY + a * UX.y + b * UY.y + c * UZ.y,
  };
}

function polyPoints(pts: { x: number; y: number }[]): string {
  return pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
}

function quadCenter(pts: { x: number; y: number }[]): { x: number; y: number } {
  const x = pts.reduce((s, p) => s + p.x, 0) / pts.length;
  const y = pts.reduce((s, p) => s + p.y, 0) / pts.length;
  return { x, y };
}

// Mapping from 3x3 face cell (row 0..2, col 0..2) to 54-sticker indices
// U face: row 0 = Back (0,1,2 -> BL, B, BR), row 2 = Front (6,7,8 -> FL, F, FR)
// In our basis: a=0..3 (Front->Back), b=0..3 (Right->Left)
function uQuad(row: number, col: number) {
  const a0 = 2 - row + 0.08;
  const a1 = 3 - row - 0.08;
  const b0 = 2 - col + 0.08;
  const b1 = 3 - col - 0.08;
  return [pt(a0, b0, 0), pt(a1, b0, 0), pt(a1, b1, 0), pt(a0, b1, 0)];
}

// F face: row 0..2 (top->bottom), col 0..2 (left->right)
// b goes 3->0 (left->right), c goes 0..3 (top->bottom), a=0
function fQuad(row: number, col: number) {
  const b0 = 3 - col - 0.08;
  const b1 = 2 - col + 0.08;
  const c0 = row + 0.08;
  const c1 = row + 1 - 0.08;
  return [pt(0, b0, c0), pt(0, b1, c0), pt(0, b1, c1), pt(0, b0, c1)];
}

// R face: row 0..2 (top->bottom), col 0..2 (front->back)
// a goes 0..3 (front->back), c goes 0..3 (top->bottom), b=0
function rQuad(row: number, col: number) {
  const a0 = col + 0.08;
  const a1 = col + 1 - 0.08;
  const c0 = row + 0.08;
  const c1 = row + 1 - 0.08;
  return [pt(a0, 0, c0), pt(a1, 0, c0), pt(a1, 0, c1), pt(a0, 0, c1)];
}

// Subtle peek strips for hidden B (indices 47,46,45 left->right) and L (indices 36,37,38 back->front)
function bPeekQuad(col: number) {
  // col 0..2 corresponds to L->R along back edge (a=3, b=3..0)
  const b0 = 3 - col - 0.1;
  const b1 = 2 - col + 0.1;
  return [
    pt(3.15, b0, 0),
    pt(3.15, b1, 0),
    pt(3.45, b1, 0),
    pt(3.45, b0, 0),
  ];
}

function lPeekQuad(col: number) {
  // col 0..2 corresponds to Back->Front along left edge (b=3, a=3..0)
  const a0 = 3 - col - 0.1;
  const a1 = 2 - col + 0.1;
  return [
    pt(a0, 3.15, 0),
    pt(a1, 3.15, 0),
    pt(a1, 3.45, 0),
    pt(a0, 3.45, 0),
  ];
}

export function F2lIsometricDiagram({
  alg,
  slot,
  code,
  pieceState,
  size = 96,
  className = "",
}: F2lIsometricDiagramProps) {
  const markerId = useId();

  const { stickers, cornerStickerIndices, edgeStickerIndices } = useMemo(
    () => computeF2lStickers(alg, slot),
    [alg, slot]
  );

  const isTargetSticker = (idx: number) =>
    cornerStickerIndices.has(idx) || edgeStickerIndices.has(idx);

  // Neutral dark plastic colors for non-target stickers; white cross base stays highlighted
  const getFill = (idx: number, isCrossPiece: boolean): string => {
    if (isTargetSticker(idx)) {
      return CUBE_COLOR_HEX[stickers[idx]];
    }
    if (isCrossPiece) {
      // Solved cross pieces on F (idx 25) and R (idx 16)
      return CUBE_COLOR_HEX[stickers[idx]];
    }
    // Centers (22 on F, 13 on R, 4 on U) get subtle muted hint; others stay dark slate
    if (idx === 4) return "#30303a";
    if (idx === 22) return "#1b3a28";
    if (idx === 13) return "#3d1e20";
    return "#222229";
  };

  // Highlight coordinates for the active slot pillar (FR, FL, BR, BL)
  const slotIndicatorPos = useMemo(() => {
    switch (slot) {
      case "FR":
        return pt(0.2, 0.2, 2.3);
      case "FL":
        return pt(0.2, 2.8, 2.3);
      case "BR":
        return pt(2.8, 0.2, 2.3);
      case "BL":
        return pt(2.8, 2.8, 2.3);
    }
  }, [slot]);

  // Target slot pillar line coordinates on isometric cube
  const slotEdgeLine = useMemo(() => {
    if (slot === "FR") return { p1: pt(0, 0, 1.05), p2: pt(0, 0, 2.95) };
    if (slot === "FL") return { p1: pt(0, 3, 1.05), p2: pt(0, 3, 2.95) };
    if (slot === "BR") return { p1: pt(3, 0, 1.05), p2: pt(3, 0, 2.95) };
    return { p1: pt(3, 3, 1.05), p2: pt(3, 3, 2.95) };
  }, [slot]);

  // Subtle arrow hint for direct insert / pair
  const arrowPath = useMemo(() => {
    if (!pieceState?.arrowHint || pieceState.arrowHint === "none") return null;
    if (pieceState.arrowHint === "insert") {
      if (slot === "FR") return "M 92 50 Q 108 60 98 92";
      if (slot === "FL") return "M 64 56 Q 50 74 44 96";
      if (slot === "BR") return "M 116 44 Q 132 58 136 86";
      return "M 90 36 Q 74 30 60 44";
    }
    if (pieceState.arrowHint === "extract") {
      if (slot === "FR") return "M 96 98 Q 112 72 96 48";
      if (slot === "FL") return "M 42 98 Q 48 70 66 52";
      if (slot === "BR") return "M 136 86 Q 130 56 112 42";
      return null;
    }
    return null;
  }, [pieceState?.arrowHint, slot]);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 180 180"
      role="img"
      aria-label={`Diagrama isométrico ${code} no slot ${slot}`}
      className={`shrink-0 select-none ${className}`}
    >
      <defs>
        <marker
          id={`f2l-arrow-${markerId}`}
          viewBox="0 0 10 10"
          refX="7"
          refY="5"
          markerWidth="5"
          markerHeight="5"
          orient="auto-start-reverse"
        >
          <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="#facc15" />
        </marker>
      </defs>

      {/* Plate background */}
      <rect
        x="4"
        y="4"
        width="172"
        height="172"
        rx="16"
        fill="#0d0d11"
        stroke="#27272a"
        strokeWidth="1.5"
      />

      {/* Slot Badge Top-Left */}
      <rect
        x="12"
        y="12"
        width="32"
        height="18"
        rx="6"
        fill="#1e1b11"
        stroke="#facc15"
        strokeOpacity="0.45"
        strokeWidth="1"
      />
      <text
        x="28"
        y="24.5"
        textAnchor="middle"
        fill="#fde047"
        fontSize="10"
        fontWeight="700"
        fontFamily="var(--font-jetbrains-mono), monospace"
      >
        {slot}
      </text>

      {/* Peek strips for B & L top-layer target stickers */}
      {[0, 1, 2].map((col) => {
        const bIdx = 47 - col; // 47 (BL), 46 (B), 45 (BR)
        const target = isTargetSticker(bIdx);
        return (
          <polygon
            key={`bpeek-${col}`}
            points={polyPoints(bPeekQuad(col))}
            fill={target ? CUBE_COLOR_HEX[stickers[bIdx]] : "#1b1b22"}
            stroke={target ? "#facc15" : "#27272a"}
            strokeWidth={target ? 1 : 0.6}
            opacity={target ? 0.95 : 0.55}
          />
        );
      })}
      {[0, 1, 2].map((col) => {
        const lIdx = 36 + col; // 36 (BL), 37 (L), 38 (FL)
        const target = isTargetSticker(lIdx);
        return (
          <polygon
            key={`lpeek-${col}`}
            points={polyPoints(lPeekQuad(col))}
            fill={target ? CUBE_COLOR_HEX[stickers[lIdx]] : "#1b1b22"}
            stroke={target ? "#facc15" : "#27272a"}
            strokeWidth={target ? 1 : 0.6}
            opacity={target ? 0.95 : 0.55}
          />
        );
      })}

      {/* Cube silhouette backdrop */}
      <polygon
        points={polyPoints([
          pt(3, 3, 0),
          pt(3, 0, 0),
          pt(3, 0, 3),
          pt(0, 0, 3),
          pt(0, 3, 3),
          pt(0, 3, 0),
        ])}
        fill="#111116"
        stroke="#3f3f46"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />

      {/* U Face (0..8) */}
      {Array.from({ length: 9 }, (_, i) => {
        const row = Math.floor(i / 3);
        const col = i % 3;
        const pts = uQuad(row, col);
        const center = quadCenter(pts);
        const target = isTargetSticker(i);
        const isCorner = cornerStickerIndices.has(i);
        return (
          <g key={`u-${i}`}>
            <polygon
              points={polyPoints(pts)}
              fill={getFill(i, false)}
              stroke={target ? "#09090b" : "#141418"}
              strokeWidth={target ? 1.3 : 0.9}
              strokeLinejoin="round"
            />
            {target && (
              <circle
                cx={center.x}
                cy={center.y}
                r={isCorner ? 2.5 : 2.1}
                fill={isCorner ? "#09090b" : "none"}
                stroke={isCorner ? "#ffffff" : "#09090b"}
                strokeWidth="1.2"
              />
            )}
          </g>
        );
      })}

      {/* F Face (18..26) */}
      {Array.from({ length: 9 }, (_, i) => {
        const idx = 18 + i;
        const row = Math.floor(i / 3);
        const col = i % 3;
        const pts = fQuad(row, col);
        const center = quadCenter(pts);
        const target = isTargetSticker(idx);
        const isCorner = cornerStickerIndices.has(idx);
        const isCrossEdge = idx === 25;
        return (
          <g key={`f-${i}`}>
            <polygon
              points={polyPoints(pts)}
              fill={getFill(idx, isCrossEdge)}
              stroke={target ? "#09090b" : "#141418"}
              strokeWidth={target ? 1.3 : 0.9}
              strokeLinejoin="round"
            />
            {target && (
              <circle
                cx={center.x}
                cy={center.y}
                r={isCorner ? 2.5 : 2.1}
                fill={isCorner ? "#09090b" : "none"}
                stroke={isCorner ? "#ffffff" : "#09090b"}
                strokeWidth="1.2"
              />
            )}
          </g>
        );
      })}

      {/* R Face (9..17) */}
      {Array.from({ length: 9 }, (_, i) => {
        const idx = 9 + i;
        const row = Math.floor(i / 3);
        const col = i % 3;
        const pts = rQuad(row, col);
        const center = quadCenter(pts);
        const target = isTargetSticker(idx);
        const isCorner = cornerStickerIndices.has(idx);
        const isCrossEdge = idx === 16;
        return (
          <g key={`r-${i}`}>
            <polygon
              points={polyPoints(pts)}
              fill={getFill(idx, isCrossEdge)}
              stroke={target ? "#09090b" : "#141418"}
              strokeWidth={target ? 1.3 : 0.9}
              strokeLinejoin="round"
            />
            {target && (
              <circle
                cx={center.x}
                cy={center.y}
                r={isCorner ? 2.5 : 2.1}
                fill={isCorner ? "#09090b" : "none"}
                stroke={isCorner ? "#ffffff" : "#09090b"}
                strokeWidth="1.2"
              />
            )}
          </g>
        );
      })}

      {/* White Base Cross highlight along DF & DR bottom edges */}
      <line
        x1={pt(0, 1.05, 3.08).x}
        y1={pt(0, 1.05, 3.08).y}
        x2={pt(0, 1.95, 3.08).x}
        y2={pt(0, 1.95, 3.08).y}
        stroke="#f8fafc"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <line
        x1={pt(1.05, 0, 3.08).x}
        y1={pt(1.05, 0, 3.08).y}
        x2={pt(1.95, 0, 3.08).x}
        y2={pt(1.95, 0, 3.08).y}
        stroke="#f8fafc"
        strokeWidth="2.8"
        strokeLinecap="round"
      />

      {/* Active Slot Indicator Pillar / Beacon */}
      <line
        x1={slotEdgeLine.p1.x}
        y1={slotEdgeLine.p1.y}
        x2={slotEdgeLine.p2.x}
        y2={slotEdgeLine.p2.y}
        stroke="#facc15"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeOpacity="0.85"
      />
      <circle
        cx={slotIndicatorPos.x}
        cy={slotIndicatorPos.y}
        r="3.2"
        fill="#facc15"
        stroke="#09090b"
        strokeWidth="1"
      />

      {/* Soft pairing/insertion arrow */}
      {arrowPath && (
        <path
          d={arrowPath}
          fill="none"
          stroke="#facc15"
          strokeWidth="2"
          strokeDasharray="3 2.5"
          strokeLinecap="round"
          markerEnd={`url(#f2l-arrow-${markerId})`}
          opacity="0.9"
        />
      )}

      {/* Legend footer: Base D Cross + Corner/Edge markers */}
      <g transform="translate(12, 154)">
        <rect x="0" y="0" width="8" height="8" rx="2" fill="#f8fafc" />
        <text
          x="12"
          y="7"
          fill="#a1a1aa"
          fontSize="8.5"
          fontWeight="600"
          fontFamily="var(--font-inter), sans-serif"
        >
          Cruz D
        </text>
        <circle
          cx="62"
          cy="4"
          r="2.6"
          fill="#09090b"
          stroke="#ffffff"
          strokeWidth="1.2"
        />
        <text
          x="68"
          y="7"
          fill="#a1a1aa"
          fontSize="8.5"
          fontWeight="600"
          fontFamily="var(--font-inter), sans-serif"
        >
          Quina
        </text>
        <circle
          cx="109"
          cy="4"
          r="2.4"
          fill="none"
          stroke="#facc15"
          strokeWidth="1.3"
        />
        <text
          x="115"
          y="7"
          fill="#a1a1aa"
          fontSize="8.5"
          fontWeight="600"
          fontFamily="var(--font-inter), sans-serif"
        >
          Meio
        </text>
      </g>
    </svg>
  );
}
