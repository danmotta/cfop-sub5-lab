"use client";

import React from "react";
import type { ScdbVisual } from "@/types/cfop";
import { mapStickerColor } from "./scdbColors";

export function renderMegaminx(
  visual: Extract<ScdbVisual, { kind: "megaminx" }>,
  code: string,
  size: number,
  className: string
) {
  const cx = 60;
  const cy = 60;
  // SpeedCubeDB Megaminx indexing:
  // top[0] = center; odd indices 1,3,5,7,9 = corners; even indices 2,4,6,8,10 = edges
  // sides: 5 groups of 3 stickers [cornerA, edge, cornerB] matching outer pentagon faces
  const top = visual.top || "yyyyyyyyyyy";
  const sides = visual.sides || "lllllllllllllll";
  const R = 34;
  const rMid = 16;
  const darkCenters = new Set(["b", "B", "r", "R", "p", "P", "l", "d", "-"]);
  const uLabelColor = darkCenters.has(top[0]) ? "#F8FAFC" : "#09090b";

  // Same -90deg offset for both outer and inner pentagons guarantees 100% symmetrical, parallel sides!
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

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      role="img"
      aria-label={`Diagrama Megaminx ${code}`}
      className={`shrink-0 select-none ${className}`}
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

      {/* Symmetrical outer side strips (3 stickers aligned cleanly with corner / edge / corner) */}
      {Array.from({ length: 5 }).map((_, s) => {
        const nextS = (s + 1) % 5;
        const stops = [0, 0.28, 0.72, 1];
        return [0, 1, 2].map((k) => {
          const a = lerp(bandInner[s], bandInner[nextS], stops[k]);
          const b = lerp(bandInner[s], bandInner[nextS], stops[k + 1]);
          const c = lerp(bandOuter[s], bandOuter[nextS], stops[k + 1]);
          const d = lerp(bandOuter[s], bandOuter[nextS], stops[k]);
          return (
            <polygon
              key={`ms-${s}-${k}`}
              points={pts([a, b, c, d])}
              fill={mapStickerColor(sides[s * 3 + k])}
              stroke="#09090b"
              strokeWidth={0.9}
              strokeLinejoin="round"
            />
          );
        });
      })}

      {/* 5 symmetrical trapezoidal Edges & 5 kite Corners */}
      {Array.from({ length: 5 }).map((_, i) => {
        const nextI = (i + 1) % 5;
        const prevI = (i + 4) % 5;
        const pa = lerp(outerV[i], outerV[nextI], 0.28);
        const pb = lerp(outerV[i], outerV[nextI], 0.72);
        const prevPb = lerp(outerV[prevI], outerV[i], 0.72);

        const cornerCh = top[1 + i * 2];
        const edgeCh = top[2 + i * 2];

        return (
          <g key={`mp-${i}`}>
            <polygon
              points={pts([innerM[i], pa, pb, innerM[nextI]])}
              fill={mapStickerColor(edgeCh)}
              stroke="#09090b"
              strokeWidth={1.1}
              strokeLinejoin="round"
            />
            <polygon
              points={pts([innerM[i], prevPb, outerV[i], pa])}
              fill={mapStickerColor(cornerCh)}
              stroke="#09090b"
              strokeWidth={1.1}
              strokeLinejoin="round"
            />
          </g>
        );
      })}

      {/* Symmetrical Center Pentagon + U / F orientation labels */}
      <polygon
        points={pts(innerM)}
        fill={mapStickerColor(top[0])}
        stroke="#09090b"
        strokeWidth={1.2}
        strokeLinejoin="round"
      />
      <text
        x={cx}
        y={cy}
        textAnchor="middle"
        dominantBaseline="central"
        fill={uLabelColor}
        fontSize="11"
        fontWeight="900"
        fontFamily="var(--font-jetbrains-mono), monospace"
      >
        U
      </text>
      <text
        x={cx}
        y={108.5}
        textAnchor="middle"
        fill="#cbd5e1"
        fontSize="9.5"
        fontWeight="800"
        fontFamily="var(--font-jetbrains-mono), monospace"
      >
        F
      </text>
    </svg>
  );
}
