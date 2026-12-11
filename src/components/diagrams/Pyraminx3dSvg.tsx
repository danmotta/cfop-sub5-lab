"use client";

import React from "react";
import { simulatePyraminx } from "@/lib/puzzleSimulators";

export function renderPyraminxFromSetup(
  setupStr: string,
  code: string,
  size: number,
  className: string,
  customFaces?: string[][]
) {
  const faces = customFaces ?? simulatePyraminx(setupStr);
  // 3D Tetrahedron Top-Front view showing 3 faces simultaneously:
  // faces[0]=Front (Green), faces[1]=Left (Red), faces[2]=Right (Blue)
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
    const tris: { x: number; y: number }[][] = [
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
    return tris;
  };

  const fTris = buildFaceTris(vU, vFL, vFR);
  const lTris = buildFaceTris(vU, vB, vFL);
  const rTris = buildFaceTris(vU, vFR, vB);

  const fmt = (arr: { x: number; y: number }[]) =>
    arr.map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(" ");

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      role="img"
      aria-label={`Diagrama 3D Pyraminx ${code}`}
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
      {lTris.map((t, i) => (
        <polygon
          key={`pl-${i}`}
          points={fmt(t)}
          fill={faces[1][i] ?? "#EF4444"}
          stroke="#09090b"
          strokeWidth={1.1}
          strokeLinejoin="round"
        />
      ))}
      {rTris.map((t, i) => (
        <polygon
          key={`pr-${i}`}
          points={fmt(t)}
          fill={faces[2][i] ?? "#3B82F6"}
          stroke="#09090b"
          strokeWidth={1.1}
          strokeLinejoin="round"
        />
      ))}
      {fTris.map((t, i) => (
        <polygon
          key={`pf-${i}`}
          points={fmt(t)}
          fill={faces[0][i] ?? "#22C55E"}
          stroke="#09090b"
          strokeWidth={1.1}
          strokeLinejoin="round"
        />
      ))}
      <path
        d={`M ${vB.x} ${vB.y} L ${vFL.x} ${vFL.y} L ${vFR.x} ${vFR.y} Z M ${vU.x} ${vU.y} L ${vB.x} ${vB.y} M ${vU.x} ${vU.y} L ${vFL.x} ${vFL.y} M ${vU.x} ${vU.y} L ${vFR.x} ${vFR.y}`}
        fill="none"
        stroke="#09090b"
        strokeWidth={2}
        strokeLinejoin="round"
      />
    </svg>
  );
}
