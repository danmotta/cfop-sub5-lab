"use client";

import React, { useId } from "react";
import type { ScdbVisual } from "@/types/cfop";
import { renderIcube, renderJcube } from "./diagrams/JcubeSvg";
import { renderMegaminx } from "./diagrams/MegaminxSvg";
import { renderPyraminxFromSetup } from "./diagrams/Pyraminx3dSvg";
import { invertSimpleMoves } from "./diagrams/scdbColors";
import { renderSkewbFromAlg } from "./diagrams/Skewb3dSvg";
import { renderSqcube } from "./diagrams/Sq1Svg";

export interface MultiPuzzleDiagramProps {
  visual: ScdbVisual;
  code: string;
  model: string;
  setId: string;
  setup?: string;
  standardAlg?: string;
  pllArrows?: [number, number][];
  size?: number;
  className?: string;
}

export const MultiPuzzleDiagram = React.memo(function MultiPuzzleDiagram({
  visual,
  code,
  model,
  setId,
  setup,
  standardAlg,
  pllArrows,
  size = 76,
  className = "",
}: MultiPuzzleDiagramProps) {
  const markerId = useId();

  if (visual.kind === "jcube") {
    return renderJcube(visual, code, size, className, markerId, pllArrows);
  }
  if (visual.kind === "icube") {
    return renderIcube(visual, code, size, className);
  }
  if (visual.kind === "sqcube") {
    return renderSqcube(visual, code, size, className);
  }
  if (visual.kind === "megaminx") {
    return renderMegaminx(visual, code, size, className);
  }
  if (visual.kind === "pcube") {
    const setupAlg = visual.alg || setup || invertSimpleMoves(standardAlg || "");
    return renderPyraminxFromSetup(
      setupAlg,
      code,
      size,
      className,
      visual.faces
    );
  }
  if (visual.kind === "skewb") {
    const setupAlg = setup || invertSimpleMoves(standardAlg || "");
    return renderSkewbFromAlg(setupAlg, code, size, className, visual.faces);
  }

  const shortCode = code.length > 10 ? `${code.slice(0, 9)}…` : code;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      role="img"
      aria-label={`${model} ${setId} ${code}`}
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
      <rect
        x="18"
        y="22"
        width="84"
        height="20"
        rx="6"
        fill="#1e1b11"
        stroke="#facc15"
        strokeOpacity="0.35"
        strokeWidth="1"
      />
      <text
        x="60"
        y="36"
        textAnchor="middle"
        fill="#fde047"
        fontSize="10"
        fontWeight="700"
        fontFamily="var(--font-jetbrains-mono), monospace"
      >
        {model} · {setId.slice(0, 8)}
      </text>
      <text
        x="60"
        y="74"
        textAnchor="middle"
        fill="#f4f4f5"
        fontSize="13"
        fontWeight="700"
        fontFamily="var(--font-jetbrains-mono), monospace"
      >
        {shortCode}
      </text>
    </svg>
  );
});
