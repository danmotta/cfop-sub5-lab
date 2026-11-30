"use client";

import React from "react";
import { formatClockMs } from "@/lib/timerUtils";
import type { GeneratedScrambleItem } from "@/lib/wcaScrambles";
import type { TimerSolveSplit } from "@/types/cfop";
import type { InputMode, RelayTimingMode } from "./types";

interface TimerFocusOverlayProps {
  inputMode: InputMode;
  displayMs: number;
  isRelayEvent: boolean;
  relayTimingMode: RelayTimingMode;
  currentRelayItem: GeneratedScrambleItem | null;
  totalRelayItems: number;
  relayStageSplits: TimerSolveSplit[];
  onPointerDown?: () => void;
}

export const TimerFocusOverlay = React.memo(function TimerFocusOverlay({
  inputMode,
  displayMs,
  isRelayEvent,
  relayTimingMode,
  currentRelayItem,
  totalRelayItems,
  relayStageSplits,
  onPointerDown,
}: TimerFocusOverlayProps) {
  return (
    <div
      onPointerDown={onPointerDown}
      role="button"
      tabIndex={0}
      aria-label="Modo Foco ativo"
      className="fixed inset-0 z-50 flex cursor-pointer select-none flex-col items-center justify-center bg-[#09090b] p-6"
    >
      <div className="font-mono text-8xl font-black tabular-nums tracking-tight text-zinc-50 sm:text-9xl">
        {formatClockMs(displayMs)}
      </div>
      {inputMode === "timer" &&
      isRelayEvent &&
      relayTimingMode === "continuous" &&
      currentRelayItem ? (
        <div className="mt-5 flex flex-col items-center gap-2">
          <span className="rounded-full bg-amber-400/20 px-3 py-1 text-xs font-bold text-amber-200">
            Etapa {relayStageSplits.length + 1}/{totalRelayItems}:{" "}
            {currentRelayItem.label}
          </span>
          {relayStageSplits.length > 0 && (
            <div className="flex flex-wrap justify-center gap-1.5">
              {relayStageSplits.map((sp, i) => (
                <span
                  key={`${sp.label}-${i}`}
                  className="rounded border border-zinc-800 bg-zinc-900 px-2 py-0.5 font-mono text-[11px] text-zinc-300"
                >
                  {sp.label}: {formatClockMs(sp.timeMs)}s
                </span>
              ))}
            </div>
          )}
          <p className="mt-1 text-xs font-medium text-zinc-500">
            {relayStageSplits.length < totalRelayItems - 1
              ? "Pressione Espaço ou toque na tela para marcar a etapa"
              : "Última etapa · Pressione Espaço ou toque para finalizar"}
          </p>
        </div>
      ) : (
        <p className="mt-6 text-xs font-medium text-zinc-500">
          {inputMode === "qiyi"
            ? "Timer QiYi P2 rodando · Coloque as mãos nos pads para parar"
            : "Modo Foco · Pressione qualquer tecla ou toque na tela para parar"}
        </p>
      )}
    </div>
  );
});
