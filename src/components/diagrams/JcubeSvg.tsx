"use client";

import React from "react";
import type { ScdbVisual } from "@/types/cfop";
import { cellCenter, mapStickerColor } from "./scdbColors";

export function renderJcube(
  visual: Extract<ScdbVisual, { kind: "jcube" }>,
  code: string,
  size: number,
  className: string,
  markerId: string,
  pllArrows?: [number, number][]
) {
  const rank = Math.max(2, Math.min(7, visual.rank || 3));
  const boxSize = 120;
  const sideThick = 6.5;
  const pad = 16;
  const gridSpan = boxSize - pad * 2; // 88
  const gap = rank >= 6 ? 1.2 : rank >= 4 ? 2 : 3;
  const cellSize = (gridSpan - gap * (rank - 1)) / rank;

  const ubTop = visual.ub.slice(0, rank);
  const ufTop = visual.uf.slice(0, rank);
  const ulTop = visual.ul.slice(0, rank);
  const urTop = visual.ur.slice(0, rank);

  // Deduplicate mutual 2-swaps for 3x3 PLL arrows
  const renderedArrows: { from: number; to: number; bidirectional: boolean }[] = [];
  if (rank === 3 && pllArrows && pllArrows.length > 0) {
    const pairSet = new Set(pllArrows.map(([a, b]) => `${a}-${b}`));
    const visited = new Set<string>();
    for (const [from, to] of pllArrows) {
      const key = `${from}-${to}`;
      const rev = `${to}-${from}`;
      if (visited.has(key)) continue;
      if (pairSet.has(rev)) {
        visited.add(key);
        visited.add(rev);
        renderedArrows.push({ from, to, bidirectional: true });
      } else {
        visited.add(key);
        renderedArrows.push({ from, to, bidirectional: false });
      }
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      role="img"
      aria-label={`Diagrama ${code}`}
      className={`shrink-0 select-none ${className}`}
    >
      <defs>
        <marker
          id={`scdb-arrow-${markerId}`}
          viewBox="0 0 10 10"
          refX="7.5"
          refY="5"
          markerWidth="5"
          markerHeight="5"
          orient="auto-start-reverse"
        >
          <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="#09090b" />
        </marker>
      </defs>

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

      {/* Top (UB) — oriented looking at B face from behind: index 0 = URB (right), rank-1 = ULB (left) */}
      {Array.from({ length: rank }).map((_, i) => (
        <rect
          key={`ub-${i}`}
          x={pad + i * (cellSize + gap) + 1}
          y={8}
          width={Math.max(4, cellSize - 2)}
          height={sideThick - 1}
          rx={2}
          fill={mapStickerColor(ubTop[rank - 1 - i])}
        />
      ))}

      {/* Bottom (UF) — index 0 = ULF (left), rank-1 = URF (right) */}
      {Array.from({ length: rank }).map((_, i) => (
        <rect
          key={`uf-${i}`}
          x={pad + i * (cellSize + gap) + 1}
          y={boxSize - 8 - (sideThick - 1)}
          width={Math.max(4, cellSize - 2)}
          height={sideThick - 1}
          rx={2}
          fill={mapStickerColor(ufTop[i])}
        />
      ))}

      {/* Left (UL) — index 0 = ULB (top), rank-1 = ULF (bottom) */}
      {Array.from({ length: rank }).map((_, i) => (
        <rect
          key={`ul-${i}`}
          x={8}
          y={pad + i * (cellSize + gap) + 1}
          width={sideThick - 1}
          height={Math.max(4, cellSize - 2)}
          rx={2}
          fill={mapStickerColor(ulTop[i])}
        />
      ))}

      {/* Right (UR) — index 0 = URF (bottom), rank-1 = URB (top) */}
      {Array.from({ length: rank }).map((_, i) => (
        <rect
          key={`ur-${i}`}
          x={boxSize - 8 - (sideThick - 1)}
          y={pad + i * (cellSize + gap) + 1}
          width={sideThick - 1}
          height={Math.max(4, cellSize - 2)}
          rx={2}
          fill={mapStickerColor(urTop[rank - 1 - i])}
        />
      ))}

      {/* NxN Top Face */}
      {Array.from({ length: rank * rank }).map((_, idx) => {
        const row = Math.floor(idx / rank);
        const col = idx % rank;
        const x = pad + col * (cellSize + gap);
        const y = pad + row * (cellSize + gap);
        const colHex = mapStickerColor(visual.us[idx]);
        return (
          <rect
            key={idx}
            x={x}
            y={y}
            width={cellSize}
            height={cellSize}
            rx={rank >= 4 ? 2.2 : 3.8}
            fill={colHex}
            stroke="#09090b"
            strokeOpacity={0.5}
            strokeWidth={0.9}
          />
        );
      })}

      {/* PLL Arrows overlay */}
      {renderedArrows.map(({ from, to, bidirectional }, idx) => {
        const p1 = cellCenter(from, 3, pad, cellSize, gap);
        const p2 = cellCenter(to, 3, pad, cellSize, gap);
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;
        const startPad = bidirectional ? 6 : 4;
        const endPad = 6.5;
        return (
          <line
            key={idx}
            x1={p1.x + ux * startPad}
            y1={p1.y + uy * startPad}
            x2={p2.x - ux * endPad}
            y2={p2.y - uy * endPad}
            stroke="#09090b"
            strokeWidth={2.9}
            strokeLinecap="round"
            markerEnd={`url(#scdb-arrow-${markerId})`}
            markerStart={bidirectional ? `url(#scdb-arrow-${markerId})` : undefined}
          />
        );
      })}
    </svg>
  );
}

export function renderIcube(
  visual: Extract<ScdbVisual, { kind: "icube" }>,
  code: string,
  size: number,
  className: string
) {
  const rank = Math.max(2, Math.min(4, visual.rank || 3));
  const fl = visual.fl || "";
  const faceLen = rank * rank;
  const uFace = fl.slice(0, faceLen);
  const fFace = fl.slice(faceLen, faceLen * 2);
  const rFace = fl.slice(faceLen * 2, faceLen * 3);

  const originX = 60;
  const originY = 58;
  const unit = 38 / rank;
  const vx = { x: 0.866 * unit, y: -0.5 * unit };
  const vy = { x: -0.866 * unit, y: -0.5 * unit };
  const vz = { x: 0, y: 1.0 * unit };

  const pt = (ax: number, ay: number, az: number) => ({
    x: originX + ax * vx.x + ay * vy.x + az * vz.x,
    y: originY + ax * vx.y + ay * vy.y + az * vz.y,
  });

  const polyStr = (pts: { x: number; y: number }[]) =>
    pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

  const shrink = 0.08;
  const polygons: { points: string; fill: string; key: string }[] = [];

  for (let r = 0; r < rank; r++) {
    for (let c = 0; c < rank; c++) {
      const ch = uFace[r * rank + c];
      const ax0 = rank - 1 - r + shrink;
      const ax1 = rank - r - shrink;
      const ay0 = rank - 1 - c + shrink;
      const ay1 = rank - c - shrink;
      polygons.push({
        key: `u-${r}-${c}`,
        points: polyStr([
          pt(ax0, ay0, 0),
          pt(ax1, ay0, 0),
          pt(ax1, ay1, 0),
          pt(ax0, ay1, 0),
        ]),
        fill: mapStickerColor(ch),
      });
    }
  }

  for (let r = 0; r < rank; r++) {
    for (let c = 0; c < rank; c++) {
      const ch = fFace[r * rank + c];
      const ay0 = rank - 1 - c + shrink;
      const ay1 = rank - c - shrink;
      const az0 = r + shrink;
      const az1 = r + 1 - shrink;
      polygons.push({
        key: `f-${r}-${c}`,
        points: polyStr([
          pt(0, ay0, az0),
          pt(0, ay1, az0),
          pt(0, ay1, az1),
          pt(0, ay0, az1),
        ]),
        fill: mapStickerColor(ch),
      });
    }
  }

  for (let r = 0; r < rank; r++) {
    for (let c = 0; c < rank; c++) {
      const ch = rFace[r * rank + c];
      const ax0 = c + shrink;
      const ax1 = c + 1 - shrink;
      const az0 = r + shrink;
      const az1 = r + 1 - shrink;
      polygons.push({
        key: `r-${r}-${c}`,
        points: polyStr([
          pt(ax0, 0, az0),
          pt(ax1, 0, az0),
          pt(ax1, 0, az1),
          pt(ax0, 0, az1),
        ]),
        fill: mapStickerColor(ch),
      });
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      role="img"
      aria-label={`Diagrama isométrico ${code}`}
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
      {polygons.map((p) => (
        <polygon
          key={p.key}
          points={p.points}
          fill={p.fill}
          stroke="#09090b"
          strokeWidth={1.1}
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}
