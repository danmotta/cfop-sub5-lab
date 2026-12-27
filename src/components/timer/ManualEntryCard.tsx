"use client";

import React, { useRef, useState } from "react";
import {
  formatClockMs,
  formatMetricMs,
  parseManualTimeInput,
  type MetricValue,
} from "@/lib/timerUtils";
import type { TimerPenalty } from "@/types/cfop";

export const ManualEntryCard = React.memo(function ManualEntryCard({
  avg1Label,
  avg1,
  avg2Label,
  avg2,
  relayHint,
  onSubmit,
}: {
  avg1Label: string;
  avg1: MetricValue;
  avg2Label: string;
  avg2: MetricValue;
  relayHint?: string | null;
  onSubmit: (timeMs: number, penalty: TimerPenalty) => void;
}) {
  const [manualText, setManualText] = useState("");
  const [manualPenalty, setManualPenalty] = useState<TimerPenalty>("OK");
  const inputRef = useRef<HTMLInputElement | null>(null);

  const parsedManualMs = parseManualTimeInput(manualText);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsedManualMs) return;
    onSubmit(parsedManualMs, manualPenalty);
    setManualText("");
    setManualPenalty("OK");
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      className="w-full max-w-md space-y-3"
    >
      <form
        onSubmit={handleSubmit}
        className="flex flex-col justify-between rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl"
      >
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="manual-solve-input"
              className="text-xs font-semibold uppercase tracking-wider text-zinc-400"
            >
              {relayHint ? `Entrada · ${relayHint}` : "Entrada Manual (3 casas · ms)"}
            </label>
            <span className="font-mono text-xs tabular-nums text-emerald-400">
              {parsedManualMs
                ? `Preview: ${formatClockMs(
                    manualPenalty === "+2"
                      ? parsedManualMs + 2000
                      : parsedManualMs
                  )}${manualPenalty === "+2" ? "+" : "s"}`
                : "Ex: 8.425, 8425 ou 1:04.250"}
            </span>
          </div>
          <input
            ref={inputRef}
            id="manual-solve-input"
            type="text"
            autoFocus
            value={manualText}
            onChange={(e) => setManualText(e.target.value)}
            placeholder="Digite o tempo (ex: 8425 ou 8.425)"
            className="mt-3 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-center font-mono text-3xl font-bold text-amber-200 placeholder-zinc-600 focus:border-amber-400 focus:outline-none"
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-900 p-0.5">
            {(["OK", "+2", "DNF"] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setManualPenalty(p)}
                className={`cursor-pointer rounded-md px-3 py-1 text-xs font-bold transition ${
                  manualPenalty === p
                    ? p === "DNF"
                      ? "bg-rose-500 text-white"
                      : p === "+2"
                        ? "bg-orange-400 text-zinc-950"
                        : "bg-emerald-400 text-zinc-950"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={!parsedManualMs}
            className="cursor-pointer rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-zinc-950 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Registrar (Enter)
          </button>
        </div>
      </form>

      <div className="flex justify-center gap-6 font-mono text-base font-bold tabular-nums text-sky-300">
        <span>
          {avg1Label}: {formatMetricMs(avg1)}
        </span>
        {avg2Label !== avg1Label && (
          <span>
            {avg2Label}: {formatMetricMs(avg2)}
          </span>
        )}
      </div>
    </div>
  );
});
