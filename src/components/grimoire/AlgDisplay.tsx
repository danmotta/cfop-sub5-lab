"use client";

import React, { useMemo } from "react";
import { parseAlgSegments } from "@/lib/algTrainerUtils";

interface AlgDisplayProps {
  alg: string;
  highlightTriggers?: boolean;
  /**
   * Quando definido (0..totalMoves), exibe apenas os primeiros `revealedCount`
   * movimentos e mascara o restante para dica progressiva (← / →).
   */
  revealedCount?: number;
  className?: string;
}

export const AlgDisplay = React.memo(function AlgDisplay({
  alg,
  highlightTriggers = true,
  revealedCount,
  className = "",
}: AlgDisplayProps) {
  const parsed = useMemo(() => parseAlgSegments(alg), [alg]);

  if (!alg.trim()) return null;

  const isProgressive = typeof revealedCount === "number";
  let seenMoves = 0;

  return (
    <span className={`font-mono ${className}`}>
      {parsed.segments.map((seg, segIdx) => {
        const segStart = seenMoves;
        seenMoves += seg.tokens.length;

        const isFullyHidden = isProgressive && segStart >= revealedCount;
        const isPartial =
          isProgressive &&
          segStart < revealedCount &&
          seenMoves > revealedCount;

        const content = isProgressive
          ? (() => {
              const inner = seg.tokens.map((tok, tokIdx) => {
                const absIdx = segStart + tokIdx;
                const shown = absIdx < revealedCount;
                return (
                  <React.Fragment key={`${segIdx}-${tokIdx}`}>
                    {tokIdx > 0 ? " " : ""}
                    {shown ? (
                      <span>{tok}</span>
                    ) : (
                      <span
                        aria-hidden="true"
                        className="select-none rounded bg-zinc-800/70 px-1 text-transparent"
                      >
                        {tok}
                      </span>
                    )}
                  </React.Fragment>
                );
              });
              return seg.isTrigger ? (
                <>
                  <span className={isFullyHidden ? "opacity-30" : ""}>(</span>
                  {inner}
                  <span className={isFullyHidden || isPartial ? "opacity-30" : ""}>
                    )
                  </span>
                </>
              ) : (
                inner
              );
            })()
          : seg.text;

        if (seg.isTrigger && highlightTriggers) {
          return (
            <React.Fragment key={segIdx}>
              {segIdx > 0 ? " " : ""}
              <span
                className={`rounded-md border px-1 py-0.5 ${
                  isFullyHidden
                    ? "border-zinc-800 bg-zinc-900/50 text-zinc-500"
                    : "border-amber-400/25 bg-amber-400/10 text-amber-200"
                }`}
              >
                {content}
              </span>
            </React.Fragment>
          );
        }

        return (
          <React.Fragment key={segIdx}>
            {segIdx > 0 ? " " : ""}
            <span>{content}</span>
          </React.Fragment>
        );
      })}
    </span>
  );
});
