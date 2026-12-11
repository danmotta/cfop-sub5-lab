"use client";

import React from "react";
import type { ScdbVisual } from "@/types/cfop";
import { mapStickerColor } from "./scdbColors";

export function renderSqcube(
  visual: Extract<ScdbVisual, { kind: "sqcube" }>,
  code: string,
  size: number,
  className: string
) {
  // Exact square-based Square-1 radial geometry:
  // A half-side `s` gives 30deg edge vertices at rEdge = s / cos(15deg) and 60deg corner tips at rCorner = s * sqrt(2).
  // Starting at -75 deg keeps an upright square (vertical/horizontal flat edges) for solved cube shape (CECECECE).
  const drawLayer = (
    shapeStr: string,
    ringColors: string,
    cx: number,
    cy: number,
    halfSide: number,
    stripThick: number,
    prefix: string
  ) => {
    const pieces: { isCorner: boolean; isTopColor: boolean; colors: string[] }[] = [];
    let colorIdx = 0;
    for (let i = 0; i < shapeStr.length; i++) {
      const ch = shapeStr[i];
      const isCorner = ch === "C" || ch === "c";
      const isTopColor = ch === "C" || ch === "E";
      const span = isCorner ? 2 : 1;
      const cols = [];
      for (let k = 0; k < span; k++) {
        cols.push(mapStickerColor(ringColors[colorIdx + k]));
      }
      colorIdx += span;
      pieces.push({ isCorner, isTopColor, colors: cols });
    }

    const rEdge = halfSide / Math.cos((15 * Math.PI) / 180);
    const rCorner = halfSide * Math.SQRT2;
    const rOuterEdge = (halfSide + stripThick) / Math.cos((15 * Math.PI) / 180);
    const rOuterCorner = (halfSide + stripThick) * Math.SQRT2;

    const ptAt = (r: number, deg: number) => {
      const rad = (deg * Math.PI) / 180;
      return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
    };
    const fmt = (p: { x: number; y: number }) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`;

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
          <polygon
            key={`${prefix}-in-${idx}`}
            points={`${cx},${cy} ${fmt(p0)} ${fmt(pTip)} ${fmt(p1)}`}
            fill={topFill}
            stroke="#09090b"
            strokeWidth={1.1}
            strokeLinejoin="round"
          />
        );
        els.push(
          <polygon
            key={`${prefix}-c1-${idx}`}
            points={`${fmt(p0)} ${fmt(o0)} ${fmt(oTip)} ${fmt(pTip)}`}
            fill={p.colors[0]}
            stroke="#09090b"
            strokeWidth={0.9}
            strokeLinejoin="round"
          />
        );
        els.push(
          <polygon
            key={`${prefix}-c2-${idx}`}
            points={`${fmt(pTip)} ${fmt(oTip)} ${fmt(o1)} ${fmt(p1)}`}
            fill={p.colors[1]}
            stroke="#09090b"
            strokeWidth={0.9}
            strokeLinejoin="round"
          />
        );
      } else {
        const a0 = angleDeg;
        const a1 = angleDeg + 30;
        const p0 = ptAt(rEdge, a0);
        const p1 = ptAt(rEdge, a1);
        const o0 = ptAt(rOuterEdge, a0);
        const o1 = ptAt(rOuterEdge, a1);

        els.push(
          <polygon
            key={`${prefix}-in-${idx}`}
            points={`${cx},${cy} ${fmt(p0)} ${fmt(p1)}`}
            fill={topFill}
            stroke="#09090b"
            strokeWidth={1.1}
            strokeLinejoin="round"
          />
        );
        els.push(
          <polygon
            key={`${prefix}-e-${idx}`}
            points={`${fmt(p0)} ${fmt(o0)} ${fmt(o1)} ${fmt(p1)}`}
            fill={p.colors[0]}
            stroke="#09090b"
            strokeWidth={0.9}
            strokeLinejoin="round"
          />
        );
      }
      angleDeg += spanDeg;
    });
    return els;
  };

  const isSwapped =
    /^[CEce]+$/.test(visual.tr) && !/^[CEce]+$/.test(visual.t);
  const topShape = isSwapped ? visual.tr : visual.t;
  const botShape = isSwapped ? visual.br : visual.b;
  const topRing = isSwapped ? visual.t : visual.tr;
  const botRing = isSwapped ? visual.b : visual.br;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      role="img"
      aria-label={`Diagrama Square-1 ${code}`}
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
      {drawLayer(topShape, topRing, 35, 65, 15, 4.2, "sq-t")}
      {drawLayer(botShape, botRing, 85, 65, 15, 4.2, "sq-b")}
      <text x="35" y="24" textAnchor="middle" fill="#cbd5e1" fontSize="8.5" fontWeight="700">
        TOP
      </text>
      <text x="85" y="24" textAnchor="middle" fill="#cbd5e1" fontSize="8.5" fontWeight="700">
        BOT
      </text>
    </svg>
  );
}
