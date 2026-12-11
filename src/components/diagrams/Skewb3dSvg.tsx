"use client";

import React from "react";
import { simulateSkewbAlg } from "@/lib/puzzleSimulators";

export function renderSkewbFromAlg(
  setupStr: string,
  code: string,
  size: number,
  className: string,
  customFaces?: string[][]
) {
  const faces = customFaces ?? simulateSkewbAlg(setupStr, true);
  // 3D Isometric projection showing U (top), F (front-left), and R (front-right)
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

  const drawSkewbFace = (
    faceColors: string[],
    cornerFn: (u: number, v: number) => { x: number; y: number },
    prefix: string
  ) => {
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
        <polygon points={fmt([cTL, cTM, cLM])} fill={faceColors[1]} stroke="#09090b" strokeWidth={1.2} strokeLinejoin="round" />
        <polygon points={fmt([cTM, cTR, cRM])} fill={faceColors[2]} stroke="#09090b" strokeWidth={1.2} strokeLinejoin="round" />
        <polygon points={fmt([cRM, cBR, cBM])} fill={faceColors[3]} stroke="#09090b" strokeWidth={1.2} strokeLinejoin="round" />
        <polygon points={fmt([cLM, cBM, cBL])} fill={faceColors[4]} stroke="#09090b" strokeWidth={1.2} strokeLinejoin="round" />
        <polygon points={fmt([cTM, cRM, cBM, cLM])} fill={faceColors[0]} stroke="#09090b" strokeWidth={1.2} strokeLinejoin="round" />
      </g>
    );
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      role="img"
      aria-label={`Diagrama 3D Skewb ${code}`}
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
      {/* U face: TL=ULB(1,1,0), TR=UBR(1,0,0), BR=URF(0,0,0), BL=UFL(0,1,0) -> ax=1-v, ay=1-u */}
      {drawSkewbFace(faces[0], (u, v) => pt(1 - v, 1 - u, 0), "sk-u")}
      {/* F face (front-left): TL=UFL(0,1,0), TR=UFR(0,0,0), BR=DFR(0,0,1), BL=DLF(0,1,1) -> ay=1-u, az=v */}
      {drawSkewbFace(faces[2], (u, v) => pt(0, 1 - u, v), "sk-f")}
      {/* R face (front-right): TL=UFR(0,0,0), TR=UBR(1,0,0), BR=DRB(1,0,1), BL=DFR(0,0,1) -> ax=u, az=v */}
      {drawSkewbFace(faces[1], (u, v) => pt(u, 0, v), "sk-r")}
    </svg>
  );
}
