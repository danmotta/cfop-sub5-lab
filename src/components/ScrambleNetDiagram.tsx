"use client";

import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { Box, Grid2X2 } from "lucide-react";

const Scramble3DViewer = dynamic(
  () => import("./Scramble3DViewer").then((m) => m.Scramble3DViewer),
  { ssr: false }
);
import {
  simulateClock,
  simulateMegaminx,
  simulateNxNCube,
  simulatePyraminx,
  simulateSkewb,
  simulateSquare1,
} from "@/lib/puzzleSimulators";
import {
  buildColorRemap,
  puzzleKindToColorPuzzle,
  useScrambleColorScheme,
  type ColorRemap,
} from "@/lib/scrambleColorScheme";
import type { PuzzleKind, ScrambleOrientation } from "@/types/cfop";

const identityRemap: ColorRemap = (hex) => hex;

interface ScrambleNetDiagramProps {
  puzzle?: PuzzleKind;
  scramble: string;
  orientation: ScrambleOrientation;
  zoomPercent?: number; // 100..200
  compact?: boolean;
  allow3d?: boolean;
  defaultView?: "2d" | "3d";
  className?: string;
}

const NXN_LAYOUT: {
  label: string;
  faceIdx: number; // 0=U, 1=R, 2=F, 3=D, 4=L, 5=B
  gx: number;
  gy: number;
}[] = [
  { label: "U", faceIdx: 0, gx: 1, gy: 0 },
  { label: "L", faceIdx: 4, gx: 0, gy: 1 },
  { label: "F", faceIdx: 2, gx: 1, gy: 1 },
  { label: "R", faceIdx: 1, gx: 2, gy: 1 },
  { label: "B", faceIdx: 5, gx: 3, gy: 1 },
  { label: "D", faceIdx: 3, gx: 1, gy: 2 },
];

function NxNNetSvg({
  n,
  scramble,
  orientation,
  widthPx,
  remap,
}: {
  n: number;
  scramble: string;
  orientation: ScrambleOrientation;
  widthPx: number;
  remap: ColorRemap;
}) {
  const faces = useMemo(
    () =>
      simulateNxNCube(n, scramble, orientation).map((f) => f.map(remap)),
    [n, scramble, orientation, remap]
  );

  const faceSize = 58;
  const gap = n >= 6 ? 0.9 : n >= 4 ? 1.3 : 2;
  const sticker = (faceSize - gap * (n - 1)) / n;
  const faceGap = 6;
  const pad = 10;
  const totalW = pad * 2 + faceSize * 4 + faceGap * 3;
  const totalH = pad * 2 + faceSize * 3 + faceGap * 2;

  return (
    <svg
      viewBox={`0 0 ${totalW} ${totalH}`}
      style={{ width: `${widthPx}px`, maxWidth: "100%" }}
      role="img"
      aria-label={`Diagrama 2D ${n}x${n}`}
      className="h-auto select-none"
    >
      <rect
        x="1"
        y="1"
        width={totalW - 2}
        height={totalH - 2}
        rx="14"
        fill="#070709"
        stroke="#27272a"
        strokeWidth="1.5"
      />
      {NXN_LAYOUT.map((meta) => {
        const fx = pad + meta.gx * (faceSize + faceGap);
        const fy = pad + meta.gy * (faceSize + faceGap);
        const faceStickers = faces[meta.faceIdx];
        return (
          <g key={meta.label} transform={`translate(${fx}, ${fy})`}>
            <rect
              x="-1.5"
              y="-1.5"
              width={faceSize + 3}
              height={faceSize + 3}
              rx="4"
              fill="#000000"
            />
            {faceStickers.map((fill, i) => {
              const r = Math.floor(i / n);
              const c = i % n;
              return (
                <rect
                  key={i}
                  x={c * (sticker + gap)}
                  y={r * (sticker + gap)}
                  width={sticker}
                  height={sticker}
                  rx={n >= 6 ? 1 : 2.2}
                  fill={fill}
                  stroke="#050507"
                  strokeWidth={n >= 6 ? 0.5 : 0.9}
                />
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

function PyraminxSvg({
  scramble,
  widthPx,
  remap,
}: {
  scramble: string;
  widthPx: number;
  remap: ColorRemap;
}) {
  const faces = useMemo(
    () => simulatePyraminx(scramble).map((f) => f.map(remap)),
    [scramble, remap]
  );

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

  // Left: True 3D Tetrahedron showing L (faces[1]), R (faces[2]), and F (faces[0])
  const vU = { x: 82, y: 74 };
  const vB = { x: 82, y: 18 };
  const vFL = { x: 24, y: 132 };
  const vFR = { x: 140, y: 132 };
  const fTris = buildFaceTris(vU, vFL, vFR);
  const lTris = buildFaceTris(vU, vB, vFL);
  const rTris = buildFaceTris(vU, vFR, vB);

  // Right: Base D face (faces[3]) pointing down
  const dTris = buildFaceTris(
    { x: 206, y: 121 },
    { x: 164, y: 48 },
    { x: 248, y: 48 }
  );

  const fmt = (arr: { x: number; y: number }[]) =>
    arr.map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(" ");

  return (
    <svg
      viewBox="0 0 268 172"
      style={{ width: `${widthPx}px`, maxWidth: "100%" }}
      role="img"
      aria-label="Diagrama 3D Pyraminx"
      className="h-auto select-none"
    >
      <rect
        x="1"
        y="1"
        width="266"
        height="170"
        rx="14"
        fill="#070709"
        stroke="#27272a"
        strokeWidth="1.5"
      />
      {lTris.map((t, i) => (
        <polygon
          key={`pl-${i}`}
          points={fmt(t)}
          fill={faces[1][i] ?? "#EF4444"}
          stroke="#09090b"
          strokeWidth={1.3}
          strokeLinejoin="round"
        />
      ))}
      {rTris.map((t, i) => (
        <polygon
          key={`pr-${i}`}
          points={fmt(t)}
          fill={faces[2][i] ?? "#3B82F6"}
          stroke="#09090b"
          strokeWidth={1.3}
          strokeLinejoin="round"
        />
      ))}
      {fTris.map((t, i) => (
        <polygon
          key={`pf-${i}`}
          points={fmt(t)}
          fill={faces[0][i] ?? "#22C55E"}
          stroke="#09090b"
          strokeWidth={1.3}
          strokeLinejoin="round"
        />
      ))}
      <path
        d={`M ${vB.x} ${vB.y} L ${vFL.x} ${vFL.y} L ${vFR.x} ${vFR.y} Z M ${vU.x} ${vU.y} L ${vB.x} ${vB.y} M ${vU.x} ${vU.y} L ${vFL.x} ${vFL.y} M ${vU.x} ${vU.y} L ${vFR.x} ${vFR.y}`}
        fill="none"
        stroke="#09090b"
        strokeWidth={2.2}
        strokeLinejoin="round"
      />
      {dTris.map((t, i) => (
        <polygon
          key={`pd-${i}`}
          points={fmt(t)}
          fill={faces[3][i] ?? "#FACC15"}
          stroke="#09090b"
          strokeWidth={1.3}
          strokeLinejoin="round"
        />
      ))}
      <text
        x="82"
        y="156"
        textAnchor="middle"
        fill="#a1a1aa"
        fontSize="9.5"
        fontWeight="700"
        fontFamily="var(--font-jetbrains-mono), monospace"
      >
        3D (F · L · R)
      </text>
      <text
        x="206"
        y="156"
        textAnchor="middle"
        fill="#a1a1aa"
        fontSize="9.5"
        fontWeight="700"
        fontFamily="var(--font-jetbrains-mono), monospace"
      >
        BASE (D)
      </text>
    </svg>
  );
}

function SkewbSvg({
  scramble,
  widthPx,
  remap,
}: {
  scramble: string;
  widthPx: number;
  remap: ColorRemap;
}) {
  const faces = useMemo(
    () => simulateSkewb(scramble).map((f) => f.map(remap)),
    [scramble, remap]
  );

  const renderIsoSkewb = (
    originX: number,
    originY: number,
    topFace: string[],
    leftFace: string[],
    rightFace: string[],
    prefix: string
  ) => {
    const unit = 44;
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
      keyPrefix: string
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
        <g key={keyPrefix}>
          <polygon points={fmt([cTL, cTM, cLM])} fill={faceColors[1]} stroke="#09090b" strokeWidth={1.3} strokeLinejoin="round" />
          <polygon points={fmt([cTM, cTR, cRM])} fill={faceColors[2]} stroke="#09090b" strokeWidth={1.3} strokeLinejoin="round" />
          <polygon points={fmt([cRM, cBR, cBM])} fill={faceColors[3]} stroke="#09090b" strokeWidth={1.3} strokeLinejoin="round" />
          <polygon points={fmt([cLM, cBM, cBL])} fill={faceColors[4]} stroke="#09090b" strokeWidth={1.3} strokeLinejoin="round" />
          <polygon points={fmt([cTM, cRM, cBM, cLM])} fill={faceColors[0]} stroke="#09090b" strokeWidth={1.3} strokeLinejoin="round" />
        </g>
      );
    };

    return (
      <g key={prefix}>
        {drawSkewbFace(topFace, (u, v) => pt(1 - v, 1 - u, 0), `${prefix}-t`)}
        {drawSkewbFace(leftFace, (u, v) => pt(0, 1 - u, v), `${prefix}-l`)}
        {drawSkewbFace(rightFace, (u, v) => pt(u, 0, v), `${prefix}-r`)}
      </g>
    );
  };

  return (
    <svg
      viewBox="0 0 280 172"
      style={{ width: `${widthPx}px`, maxWidth: "100%" }}
      role="img"
      aria-label="Diagrama 3D Skewb"
      className="h-auto select-none"
    >
      <rect
        x="1"
        y="1"
        width="278"
        height="170"
        rx="14"
        fill="#070709"
        stroke="#27272a"
        strokeWidth="1.5"
      />
      {renderIsoSkewb(76, 78, faces[0], faces[2], faces[1], "sk-front")}
      {renderIsoSkewb(204, 78, faces[3], faces[5], faces[4], "sk-back")}
      <text
        x="76"
        y="156"
        textAnchor="middle"
        fill="#a1a1aa"
        fontSize="9.5"
        fontWeight="700"
        fontFamily="var(--font-jetbrains-mono), monospace"
      >
        FRENTE (U · F · R)
      </text>
      <text
        x="204"
        y="156"
        textAnchor="middle"
        fill="#a1a1aa"
        fontSize="9.5"
        fontWeight="700"
        fontFamily="var(--font-jetbrains-mono), monospace"
      >
        VERSO (D · B · L)
      </text>
    </svg>
  );
}

function ClockSvg({
  scramble,
  widthPx,
  clockColors,
}: {
  scramble: string;
  widthPx: number;
  clockColors: string[];
}) {
  const { front, back } = useMemo(() => simulateClock(scramble), [scramble]);
  const [
    frontBg = "#0f3d7a",
    backBg = "#1e293b",
    handFront = "#f8fafc",
    handBack = "#f8fafc",
    twelveHand = "#facc15",
    axisColor = "#facc15",
    markerColor = "#ef4444",
  ] = clockColors;

  const renderFace = (
    cx: number,
    cy: number,
    dials: number[],
    title: string,
    bg: string,
    dialBg: string,
    handColor: string
  ) => (
    <g>
      <circle cx={cx} cy={cy} r="58" fill={bg} stroke="#3f3f46" strokeWidth="2" />
      <text
        x={cx}
        y={cy + 74}
        textAnchor="middle"
        fill="#a1a1aa"
        fontSize="10"
        fontWeight="700"
        fontFamily="var(--font-jetbrains-mono), monospace"
      >
        {title}
      </text>
      {dials.map((hour, idx) => {
        const r = Math.floor(idx / 3) - 1;
        const c = (idx % 3) - 1;
        const dx = cx + c * 33;
        const dy = cy + r * 33;
        const angleRad = ((hour * 30 - 90) * Math.PI) / 180;
        const hx = dx + Math.cos(angleRad) * 10;
        const hy = dy + Math.sin(angleRad) * 10;
        const isTwelve = hour === 0;
        return (
          <g key={idx}>
            <circle cx={dx} cy={dy} r="13.5" fill={dialBg} stroke="#09090b" strokeWidth="1.5" />
            <circle cx={dx} cy={dy - 10.5} r="1.6" fill={markerColor} />
            <line
              x1={dx}
              y1={dy}
              x2={hx}
              y2={hy}
              stroke={isTwelve ? twelveHand : handColor}
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <circle cx={dx} cy={dy} r="2.3" fill={axisColor} />
          </g>
        );
      })}
    </g>
  );

  return (
    <svg
      viewBox="0 0 280 165"
      style={{ width: `${widthPx}px`, maxWidth: "100%" }}
      role="img"
      aria-label="Diagrama 2D Clock"
      className="h-auto select-none"
    >
      <rect x="1" y="1" width="278" height="163" rx="14" fill="#070709" stroke="#27272a" strokeWidth="1.5" />
      {renderFace(74, 72, front, "FRENTE", frontBg, backBg, handFront)}
      {renderFace(206, 72, back, "VERSO", backBg, frontBg, handBack)}
    </svg>
  );
}

function Square1Svg({
  scramble,
  widthPx,
  remap,
}: {
  scramble: string;
  widthPx: number;
  remap: ColorRemap;
}) {
  const state = useMemo(() => simulateSquare1(scramble), [scramble]);

  const halfSide = 32;
  const stripThick = 7.5;
  const rEdge = halfSide / Math.cos((15 * Math.PI) / 180);
  const rCorner = halfSide * Math.SQRT2;
  const rOuterEdge = (halfSide + stripThick) / Math.cos((15 * Math.PI) / 180);
  const rOuterCorner = (halfSide + stripThick) * Math.SQRT2;

  const ptAt = (cx: number, cy: number, r: number, deg: number) => {
    const rad = (deg * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  };
  const fmt = (p: { x: number; y: number }) =>
    `${p.x.toFixed(1)},${p.y.toFixed(1)}`;

  const renderLayer = (
    cx: number,
    cy: number,
    pieces: typeof state.top,
    title: string,
    prefix: string,
    sliceStartDeg: number
  ) => (
    <g>
      {pieces.map((item, idx) => {
        const a0 = -75 + item.startUnit * 30;
        if (item.piece.kind === "corner") {
          const aMid = a0 + 30;
          const a1 = a0 + 60;
          const p0 = ptAt(cx, cy, rEdge, a0);
          const pTip = ptAt(cx, cy, rCorner, aMid);
          const p1 = ptAt(cx, cy, rEdge, a1);
          const o0 = ptAt(cx, cy, rOuterEdge, a0);
          const oTip = ptAt(cx, cy, rOuterCorner, aMid);
          const o1 = ptAt(cx, cy, rOuterEdge, a1);
          return (
            <g key={`${prefix}-c-${idx}`}>
              <polygon
                points={`${cx},${cy} ${fmt(p0)} ${fmt(pTip)} ${fmt(p1)}`}
                fill={remap(item.piece.topColor)}
                stroke="#09090b"
                strokeWidth="1.3"
                strokeLinejoin="round"
              />
              <polygon
                points={`${fmt(p0)} ${fmt(o0)} ${fmt(oTip)} ${fmt(pTip)}`}
                fill={remap(item.piece.sideColors[0])}
                stroke="#09090b"
                strokeWidth="1.1"
                strokeLinejoin="round"
              />
              <polygon
                points={`${fmt(pTip)} ${fmt(oTip)} ${fmt(o1)} ${fmt(p1)}`}
                fill={remap(item.piece.sideColors[1])}
                stroke="#09090b"
                strokeWidth="1.1"
                strokeLinejoin="round"
              />
            </g>
          );
        }

        const a1 = a0 + 30;
        const p0 = ptAt(cx, cy, rEdge, a0);
        const p1 = ptAt(cx, cy, rEdge, a1);
        const o0 = ptAt(cx, cy, rOuterEdge, a0);
        const o1 = ptAt(cx, cy, rOuterEdge, a1);
        return (
          <g key={`${prefix}-e-${idx}`}>
            <polygon
              points={`${cx},${cy} ${fmt(p0)} ${fmt(p1)}`}
              fill={remap(item.piece.topColor)}
              stroke="#09090b"
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
            <polygon
              points={`${fmt(p0)} ${fmt(o0)} ${fmt(o1)} ${fmt(p1)}`}
              fill={remap(item.piece.sideColors[0])}
              stroke="#09090b"
              strokeWidth="1.1"
              strokeLinejoin="round"
            />
          </g>
        );
      })}
      {/* Exact WCA slice line: U = -75deg..105deg, D (viewed from bottom via x2) = -105deg..75deg */}
      <line
        x1={ptAt(cx, cy, 58, sliceStartDeg).x}
        y1={ptAt(cx, cy, 58, sliceStartDeg).y}
        x2={ptAt(cx, cy, 58, sliceStartDeg + 180).x}
        y2={ptAt(cx, cy, 58, sliceStartDeg + 180).y}
        stroke="#FACC15"
        strokeWidth="1.5"
        strokeDasharray="3.5 2.5"
      />
      <text
        x={cx}
        y={156}
        textAnchor="middle"
        fill="#a1a1aa"
        fontSize="10"
        fontWeight="700"
        fontFamily="var(--font-jetbrains-mono), monospace"
      >
        {title}
      </text>
    </g>
  );

  return (
    <svg
      viewBox="0 0 280 174"
      style={{ width: `${widthPx}px`, maxWidth: "100%" }}
      role="img"
      aria-label="Diagrama 2D Square-1"
      className="h-auto select-none"
    >
      <rect
        x="1"
        y="1"
        width="278"
        height="172"
        rx="14"
        fill="#070709"
        stroke="#27272a"
        strokeWidth="1.5"
      />
      {renderLayer(74, 76, state.top, "TOPO (U)", "sq-top", -75)}
      {renderLayer(206, 76, state.bottom, "BASE (D)", "sq-bot", -105)}
    </svg>
  );
}

function MegaminxSvg({
  scramble,
  widthPx,
  remap,
}: {
  scramble: string;
  widthPx: number;
  remap: ColorRemap;
}) {
  const faces = useMemo(
    () => simulateMegaminx(scramble).map((f) => f.map(remap)),
    [scramble, remap]
  );

  const pentPt = (
    cx: number,
    cy: number,
    r: number,
    idx: number,
    rotDeg: number
  ) => {
    const rad = ((idx * 72 + rotDeg - 90) * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  };

  const lerp = (
    a: { x: number; y: number },
    b: { x: number; y: number },
    t: number
  ) => ({
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
  });

  const ptsStr = (arr: { x: number; y: number }[]) =>
    arr.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

  const renderPentFace = (
    cx: number,
    cy: number,
    r: number,
    rotDeg: number,
    stickers: string[],
    centerLabel?: string
  ) => {
    const rCenter = r * 0.44;
    const cPts = Array.from({ length: 5 }, (_, i) =>
      pentPt(cx, cy, rCenter, i, rotDeg)
    );
    const oPts = Array.from({ length: 5 }, (_, i) =>
      pentPt(cx, cy, r, i, rotDeg)
    );

    return (
      <g>
        {Array.from({ length: 5 }, (_, i) => {
          const next = (i + 1) % 5;
          const prev = (i + 4) % 5;
          const oA = lerp(oPts[i], oPts[next], 0.28);
          const oB = lerp(oPts[i], oPts[next], 0.72);
          const prevB = lerp(oPts[prev], oPts[i], 0.72);
          return (
            <g key={`p-${i}`}>
              <polygon
                points={ptsStr([cPts[i], oA, oB, cPts[next]])}
                fill={stickers[1 + i]}
                stroke="#09090b"
                strokeWidth="0.9"
                strokeLinejoin="round"
              />
              <polygon
                points={ptsStr([cPts[i], prevB, oPts[i], oA])}
                fill={stickers[6 + i]}
                stroke="#09090b"
                strokeWidth="0.9"
                strokeLinejoin="round"
              />
            </g>
          );
        })}
        <polygon
          points={ptsStr(cPts)}
          fill={stickers[0]}
          stroke="#09090b"
          strokeWidth="1"
          strokeLinejoin="round"
        />
        {centerLabel && (
          <text
            x={cx}
            y={cy}
            textAnchor="middle"
            dominantBaseline="central"
            fill="#09090b"
            fontSize="10"
            fontWeight="900"
            fontFamily="var(--font-jetbrains-mono), monospace"
          >
            {centerLabel}
          </text>
        )}
      </g>
    );
  };

  // Two 6-face star hemispheres with outer pentagons strictly aligned parallel to center edges
  const rCenter = 21.5;
  const rOuter = 20.0;
  const apothemFactor = Math.cos((36 * Math.PI) / 180);
  const dist = (rCenter + rOuter) * apothemFactor + 3.0;
  const topCx = 76;
  const topCy = 76;
  const botCx = 224;
  const botCy = 84;

  return (
    <svg
      viewBox="0 0 300 178"
      style={{ width: `${widthPx}px`, maxWidth: "100%" }}
      role="img"
      aria-label="Diagrama 2D Megaminx"
      className="h-auto select-none"
    >
      <rect
        x="1"
        y="1"
        width="298"
        height="176"
        rx="14"
        fill="#070709"
        stroke="#27272a"
        strokeWidth="1.5"
      />
      {/* Top hemisphere (U=0 + F..L = 1..5, with F=1 directly at bottom front) */}
      {renderPentFace(topCx, topCy, rCenter, 0, faces[0], "U")}
      {[1, 2, 3, 4, 5].map((fIdx, i) => {
        const thetaDeg = 90 - i * 72;
        const rad = (thetaDeg * Math.PI) / 180;
        const x = topCx + dist * Math.cos(rad);
        const y = topCy + dist * Math.sin(rad);
        return (
          <g key={fIdx}>
            {renderPentFace(
              x,
              y,
              rOuter,
              thetaDeg + 90,
              faces[fIdx],
              fIdx === 1 ? "F" : undefined
            )}
          </g>
        );
      })}
      {/* Bottom hemisphere (D=6 + 7..11) */}
      {renderPentFace(botCx, botCy, rCenter, 180, faces[6])}
      {[7, 8, 9, 10, 11].map((fIdx, i) => {
        const thetaDeg = 126 + i * 72;
        const rad = (thetaDeg * Math.PI) / 180;
        const x = botCx + dist * Math.cos(rad);
        const y = botCy + dist * Math.sin(rad);
        return (
          <g key={fIdx}>
            {renderPentFace(x, y, rOuter, thetaDeg + 90, faces[fIdx])}
          </g>
        );
      })}
      <text
        x={topCx}
        y="162"
        textAnchor="middle"
        fill="#a1a1aa"
        fontSize="9.5"
        fontWeight="700"
        fontFamily="var(--font-jetbrains-mono), monospace"
      >
        HEMISFÉRIO U
      </text>
      <text
        x={botCx}
        y="162"
        textAnchor="middle"
        fill="#a1a1aa"
        fontSize="9.5"
        fontWeight="700"
        fontFamily="var(--font-jetbrains-mono), monospace"
      >
        HEMISFÉRIO D
      </text>
    </svg>
  );
}

export const ScrambleNetDiagram = React.memo(function ScrambleNetDiagram({
  puzzle = "333",
  scramble,
  orientation,
  zoomPercent = 100,
  compact = false,
  allow3d = true,
  defaultView = "2d",
  className = "",
}: ScrambleNetDiagramProps) {
  const [viewMode, setViewMode] = useState<"2d" | "3d">(defaultView);
  const baseWidth = compact ? 196 : 265;
  const widthPx = Math.round((baseWidth * zoomPercent) / 100);
  const height3dPx = compact ? Math.round((165 * zoomPercent) / 100) : Math.round((220 * zoomPercent) / 100);

  // Cores personalizadas (Configurações › Cores do embaralhamento)
  const colorScheme = useScrambleColorScheme();
  const colorPuzzle = puzzleKindToColorPuzzle(puzzle);
  const puzzleColors = colorPuzzle ? colorScheme[colorPuzzle] : null;
  const remap = useMemo(
    () =>
      colorPuzzle && puzzleColors
        ? buildColorRemap(colorPuzzle, puzzleColors)
        : identityRemap,
    [colorPuzzle, puzzleColors]
  );

  return (
    <div className={`flex flex-col items-center justify-center gap-1.5 ${className}`}>
      {allow3d && (
        <div
          className="inline-flex rounded-lg border border-zinc-800 bg-zinc-950 p-0.5 text-[11px]"
          role="group"
          aria-label="Modo de visualização do embaralhamento"
        >
          <button
            type="button"
            aria-pressed={viewMode === "2d"}
            onClick={() => setViewMode("2d")}
            className={`inline-flex min-h-11 lg:min-h-6 cursor-pointer items-center gap-1 rounded-md px-2.5 lg:px-2 py-0.5 font-semibold transition ${
              viewMode === "2d"
                ? "bg-amber-400 text-zinc-950"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <Grid2X2 className="h-3 w-3" />
            2D
          </button>
          <button
            type="button"
            aria-pressed={viewMode === "3d"}
            onClick={() => setViewMode("3d")}
            className={`inline-flex min-h-11 lg:min-h-6 cursor-pointer items-center gap-1 rounded-md px-2.5 lg:px-2 py-0.5 font-semibold transition ${
              viewMode === "3d"
                ? "bg-amber-400 text-zinc-950"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <Box className="h-3 w-3" />
            3D
          </button>
        </div>
      )}

      {viewMode === "3d" && allow3d ? (
        <Scramble3DViewer
          puzzle={puzzle}
          scramble={scramble}
          widthPx={widthPx}
          heightPx={height3dPx}
          showControls={!compact}
          allowAnimateToggle={!compact}
        />
      ) : (
        <>
          {(puzzle === "222" ||
            puzzle === "333" ||
            puzzle === "444" ||
            puzzle === "555" ||
            puzzle === "666" ||
            puzzle === "777") && (
            <NxNNetSvg
              n={Number(puzzle[0])}
              scramble={scramble}
              orientation={orientation}
              widthPx={widthPx}
              remap={remap}
            />
          )}
          {puzzle === "pyram" && (
            <PyraminxSvg scramble={scramble} widthPx={widthPx} remap={remap} />
          )}
          {puzzle === "skewb" && (
            <SkewbSvg scramble={scramble} widthPx={widthPx} remap={remap} />
          )}
          {puzzle === "clock" && (
            <ClockSvg
              scramble={scramble}
              widthPx={widthPx}
              clockColors={colorScheme.clock}
            />
          )}
          {puzzle === "sq1" && (
            <Square1Svg scramble={scramble} widthPx={widthPx} remap={remap} />
          )}
          {puzzle === "minx" && (
            <MegaminxSvg scramble={scramble} widthPx={widthPx} remap={remap} />
          )}
        </>
      )}
    </div>
  );
});
