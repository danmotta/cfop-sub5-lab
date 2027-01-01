"use client";

import React, { useEffect, useRef, useState } from "react";
import { Loader2, Play, RotateCcw } from "lucide-react";
import type { PuzzleKind } from "@/types/cfop";

export type TwistyPuzzleId =
  | "2x2x2"
  | "3x3x3"
  | "4x4x4"
  | "5x5x5"
  | "6x6x6"
  | "7x7x7"
  | "clock"
  | "megaminx"
  | "pyraminx"
  | "skewb"
  | "square1";

const PUZZLE_MAP: Record<PuzzleKind, TwistyPuzzleId> = {
  "222": "2x2x2",
  "333": "3x3x3",
  "444": "4x4x4",
  "555": "5x5x5",
  "666": "6x6x6",
  "777": "7x7x7",
  clock: "clock",
  minx: "megaminx",
  pyram: "pyraminx",
  skewb: "skewb",
  sq1: "square1",
};

export interface Scramble3DViewerProps {
  puzzle?: PuzzleKind | TwistyPuzzleId;
  scramble: string;
  /** Algoritmo opcional a executar após o setup (ex.: solução ou OLL/PLL) */
  alg?: string;
  widthPx?: number;
  heightPx?: number;
  /** Quando true, exibe controles de play/pause/step estilo CubeDB */
  showControls?: boolean;
  /** Permite alternar entre estado final embaralhado e animação dos movimentos */
  allowAnimateToggle?: boolean;
  /** Mostra stickers laterais flutuantes (útil para última camada) */
  hintFacelets?: "none" | "floating";
  className?: string;
}

function resolveTwistyPuzzle(
  puzzle: PuzzleKind | TwistyPuzzleId
): TwistyPuzzleId {
  if (puzzle in PUZZLE_MAP) {
    return PUZZLE_MAP[puzzle as PuzzleKind];
  }
  return puzzle as TwistyPuzzleId;
}

type TwistyPlayerInstance = HTMLElement & {
  puzzle: TwistyPuzzleId;
  alg: string;
  experimentalSetupAlg: string;
  controlPanel: "bottom-row" | "none";
  hintFacelets: "none" | "floating";
  background: "none" | "checkered";
  backView: "none" | "top-right" | "side-by-side";
  timestamp: string | number;
  play?: () => void;
  pause?: () => void;
};

export const Scramble3DViewer = React.memo(function Scramble3DViewer({
  puzzle = "333",
  scramble,
  alg = "",
  widthPx = 280,
  heightPx = 240,
  showControls = true,
  allowAnimateToggle = true,
  hintFacelets = "none",
  className = "",
}: Scramble3DViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<TwistyPlayerInstance | null>(null);
  const [animateMode, setAnimateMode] = useState<boolean>(Boolean(alg));
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const twistyPuzzle = resolveTwistyPuzzle(puzzle);
  const effectiveSetup = alg
    ? scramble
    : animateMode
      ? ""
      : scramble;
  const effectiveAlg = alg ? alg : animateMode ? scramble : "";

  useEffect(() => {
    let cancelled = false;
    const host = containerRef.current;
    if (!host) return;

    import("cubing/twisty")
      .then(({ TwistyPlayer }) => {
        if (cancelled) return;
        const player = new TwistyPlayer({
          puzzle: twistyPuzzle,
          experimentalSetupAlg: effectiveSetup,
          alg: effectiveAlg,
          background: "none",
          controlPanel: showControls && (animateMode || Boolean(alg))
            ? "bottom-row"
            : "none",
          hintFacelets,
          backView: "none",
          tempoScale: 1.4,
        }) as unknown as TwistyPlayerInstance;

        player.style.width = "100%";
        player.style.height = "100%";
        player.style.display = "block";
        player.style.maxWidth = "100%";

        host.innerHTML = "";
        host.appendChild(player);
        playerRef.current = player;
        setLoading(false);
        setLoadError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoading(false);
        setLoadError(
          err instanceof Error
            ? err.message
            : "Não foi possível carregar o visualizador 3D."
        );
      });

    return () => {
      cancelled = true;
      playerRef.current = null;
      host.innerHTML = "";
    };
  }, [twistyPuzzle, hintFacelets, showControls, animateMode, alg, effectiveAlg, effectiveSetup]);

  return (
    <div
      className={`flex flex-col items-center gap-2 ${className}`}
      style={{ width: `${widthPx}px`, maxWidth: "100%" }}
    >
      <div
        className="relative flex w-full items-center justify-center overflow-hidden rounded-2xl border border-zinc-800 bg-[#070709]"
        style={{ height: `${heightPx}px` }}
      >
        <div
          ref={containerRef}
          className="h-full w-full"
          aria-label={`Visualização 3D ${twistyPuzzle}`}
        />

        {loading && !loadError && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#070709]/90 text-xs text-zinc-400">
            <Loader2 className="h-5 w-5 animate-spin text-amber-400" />
            Carregando cubo 3D...
          </div>
        )}

        {loadError && (
          <div className="absolute inset-0 flex items-center justify-center p-4 text-center text-xs text-rose-300">
            {loadError}
          </div>
        )}
      </div>

      {allowAnimateToggle && !alg && (
        <div className="flex items-center gap-1.5 text-[11px]">
          <button
            type="button"
            onClick={() => setAnimateMode(false)}
            className={`inline-flex min-h-11 lg:min-h-7 cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 font-semibold transition ${
              !animateMode
                ? "border-amber-400/60 bg-amber-400/15 text-amber-200"
                : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <RotateCcw className="h-3 w-3" />
            Estado final
          </button>
          <button
            type="button"
            onClick={() => setAnimateMode(true)}
            className={`inline-flex min-h-11 lg:min-h-7 cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 font-semibold transition ${
              animateMode
                ? "border-emerald-400/60 bg-emerald-500/15 text-emerald-200"
                : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <Play className="h-3 w-3" />
            Animar scramble
          </button>
        </div>
      )}
    </div>
  );
});
