"use client";

import React, { useId, useMemo } from "react";
import type { CfopCase } from "@/types/cfop";
import {
  buildCustomPuzzleVisual,
  CUSTOM_PUZZLE_BY_ID,
  getPuzzleShortLabel,
  resolveCasePuzzle,
} from "@/lib/customPuzzleUtils";
import { MultiPuzzleDiagram } from "./MultiPuzzleDiagram";

interface CaseDiagramProps {
  cfopCase: Pick<
    CfopCase,
    "stage" | "topGrid" | "sideBars" | "pllArrows" | "code" | "hideDiagram"
  > &
    Partial<
      Pick<
        CfopCase,
        | "puzzle"
        | "customPuzzleName"
        | "selectedAlg"
        | "autoDiagram"
        | "customVisual"
      >
    >;
  size?: number;
  className?: string;
}

const CELL_SIZE = 24;
const GAP = 3;
const GRID_ORIGIN = 21; // (120 - (24*3 + 3*2)) / 2 = (120 - 78) / 2 = 21

function cellCenter(index: number): { x: number; y: number } {
  const row = Math.floor(index / 3);
  const col = index % 3;
  return {
    x: GRID_ORIGIN + col * (CELL_SIZE + GAP) + CELL_SIZE / 2,
    y: GRID_ORIGIN + row * (CELL_SIZE + GAP) + CELL_SIZE / 2,
  };
}

export function CaseDiagram({
  cfopCase,
  size = 76,
  className = "",
}: CaseDiagramProps) {
  const markerId = useId();
  const isPLL = cfopCase.stage === "PLL";
  const puzzle = resolveCasePuzzle({ puzzle: cfopCase.puzzle });
  const puzzleMeta = CUSTOM_PUZZLE_BY_ID[puzzle];
  const puzzleShort = getPuzzleShortLabel(puzzle, cfopCase.customPuzzleName);

  const hasCustomVisual =
    !cfopCase.hideDiagram &&
    Boolean(cfopCase.customVisual && cfopCase.customVisual.kind !== "badge");

  const useMultiPuzzleAuto =
    !cfopCase.hideDiagram &&
    !hasCustomVisual &&
    (puzzle !== "3x3" || Boolean(cfopCase.autoDiagram));

  const autoVisualData = useMemo(() => {
    if (!useMultiPuzzleAuto || !puzzleMeta.supportsAutoDiagram) return null;
    const alg = cfopCase.selectedAlg?.trim() ?? "";
    if (!alg) return null;
    return buildCustomPuzzleVisual(puzzle, alg);
  }, [useMultiPuzzleAuto, puzzleMeta.supportsAutoDiagram, puzzle, cfopCase.selectedAlg]);

  if (hasCustomVisual && cfopCase.customVisual) {
    return (
      <MultiPuzzleDiagram
        visual={cfopCase.customVisual}
        code={cfopCase.code}
        model={puzzleShort}
        setId={cfopCase.stage}
        standardAlg={cfopCase.selectedAlg}
        size={size}
        className={className}
      />
    );
  }

  if (useMultiPuzzleAuto) {
    if (autoVisualData && autoVisualData.visual.kind !== "badge") {
      return (
        <MultiPuzzleDiagram
          visual={autoVisualData.visual}
          code={cfopCase.code}
          model={puzzleShort}
          setId={cfopCase.stage}
          setup={autoVisualData.setup}
          standardAlg={cfopCase.selectedAlg}
          size={size}
          className={className}
        />
      );
    }
    return (
      <MultiPuzzleDiagram
        visual={{ kind: "badge" }}
        code={cfopCase.code}
        model={puzzleShort}
        setId={cfopCase.stage}
        size={size}
        className={className}
      />
    );
  }

  if (cfopCase.hideDiagram) {
    const shortCode =
      cfopCase.code.length > 10
        ? `${cfopCase.code.slice(0, 9)}…`
        : cfopCase.code;
    const badgeTop =
      puzzle !== "3x3"
        ? `${puzzleShort} · ${cfopCase.stage}`.slice(0, 14)
        : cfopCase.stage.slice(0, 12);
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 120 120"
        role="img"
        aria-label={`Cartão ${cfopCase.code}`}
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
          x="14"
          y="24"
          width="92"
          height="22"
          rx="6"
          fill="#1e1b11"
          stroke="#facc15"
          strokeOpacity="0.35"
          strokeWidth="1"
        />
        <text
          x="60"
          y="39"
          textAnchor="middle"
          fill="#fde047"
          fontSize="10"
          fontWeight="700"
          fontFamily="var(--font-jetbrains-mono), monospace"
        >
          {badgeTop}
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
        <text
          x="60"
          y="94"
          textAnchor="middle"
          fill="#71717a"
          fontSize="9.5"
          fontWeight="600"
          fontFamily="var(--font-inter), sans-serif"
        >
          SEM DIAGRAMA
        </text>
      </svg>
    );
  }

  // Deduplicate mutual 2-swaps for PLL arrows
  const renderedArrows: { from: number; to: number; bidirectional: boolean }[] = [];
  if (isPLL && cfopCase.pllArrows.length > 0) {
    const pairSet = new Set(cfopCase.pllArrows.map(([a, b]) => `${a}-${b}`));
    const visited = new Set<string>();
    for (const [from, to] of cfopCase.pllArrows) {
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
      aria-label={`Diagrama ${cfopCase.code}`}
      className={`shrink-0 select-none ${className}`}
    >
      <defs>
        <marker
          id={`arrow-end-${markerId}`}
          viewBox="0 0 10 10"
          refX="7.5"
          refY="5"
          markerWidth="5.5"
          markerHeight="5.5"
          orient="auto-start-reverse"
        >
          <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="#09090b" />
        </marker>
      </defs>

      {/* Dark container plate */}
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

      {/* OLL Side Bars */}
      {!isPLL && (
        <g>
          {/* Top (B face) */}
          {cfopCase.sideBars.top.map((lit, i) => (
            <rect
              key={`top-${i}`}
              x={GRID_ORIGIN + i * (CELL_SIZE + GAP) + 2}
              y={11}
              width={CELL_SIZE - 4}
              height={5.5}
              rx={2.5}
              fill={lit ? "#facc15" : "#27272a"}
            />
          ))}

          {/* Bottom (F face) */}
          {cfopCase.sideBars.bottom.map((lit, i) => (
            <rect
              key={`bottom-${i}`}
              x={GRID_ORIGIN + i * (CELL_SIZE + GAP) + 2}
              y={103.5}
              width={CELL_SIZE - 4}
              height={5.5}
              rx={2.5}
              fill={lit ? "#facc15" : "#27272a"}
            />
          ))}

          {/* Left (L face) */}
          {cfopCase.sideBars.left.map((lit, i) => (
            <rect
              key={`left-${i}`}
              x={11}
              y={GRID_ORIGIN + i * (CELL_SIZE + GAP) + 2}
              width={5.5}
              height={CELL_SIZE - 4}
              rx={2.5}
              fill={lit ? "#facc15" : "#27272a"}
            />
          ))}

          {/* Right (R face) */}
          {cfopCase.sideBars.right.map((lit, i) => (
            <rect
              key={`right-${i}`}
              x={103.5}
              y={GRID_ORIGIN + i * (CELL_SIZE + GAP) + 2}
              width={5.5}
              height={CELL_SIZE - 4}
              rx={2.5}
              fill={lit ? "#facc15" : "#27272a"}
            />
          ))}
        </g>
      )}

      {/* 3x3 Top Face Grid */}
      <g>
        {cfopCase.topGrid.map((lit, idx) => {
          const row = Math.floor(idx / 3);
          const col = idx % 3;
          const x = GRID_ORIGIN + col * (CELL_SIZE + GAP);
          const y = GRID_ORIGIN + row * (CELL_SIZE + GAP);
          return (
            <rect
              key={idx}
              x={x}
              y={y}
              width={CELL_SIZE}
              height={CELL_SIZE}
              rx={4.5}
              fill={lit ? "#facc15" : "#232329"}
              stroke={lit ? "#ca8a04" : "#32323a"}
              strokeWidth={1.2}
            />
          );
        })}
      </g>

      {/* PLL Permutation Arrows */}
      {isPLL &&
        renderedArrows.map(({ from, to, bidirectional }, idx) => {
          const p1 = cellCenter(from);
          const p2 = cellCenter(to);
          const dx = p2.x - p1.x;
          const dy = p2.y - p1.y;
          const len = Math.hypot(dx, dy) || 1;
          const ux = dx / len;
          const uy = dy / len;
          const startPad = bidirectional ? 6 : 4;
          const endPad = 6.5;
          const x1 = p1.x + ux * startPad;
          const y1 = p1.y + uy * startPad;
          const x2 = p2.x - ux * endPad;
          const y2 = p2.y - uy * endPad;

          // Subtle curve for long edge/corner arrows that pass over the center or another arrow
          return (
            <line
              key={idx}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#09090b"
              strokeWidth={3.1}
              strokeLinecap="round"
              markerEnd={`url(#arrow-end-${markerId})`}
              markerStart={
                bidirectional ? `url(#arrow-end-${markerId})` : undefined
              }
            />
          );
        })}
    </svg>
  );
}
