"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronUp, Compass, Lightbulb, Target } from "lucide-react";
import {
  I2_COLOR_CYCLES,
  I2_GRADUAL_GOALS,
  I2_RECOGNITION_TIPS,
  type ColorNeutralityMode,
} from "@/data/colorNeutralityGuideData";

interface ColorNeutralityGuideCardProps {
  activeMode: ColorNeutralityMode;
  defaultOpen?: boolean;
}

export const ColorNeutralityGuideCard = React.memo(
  function ColorNeutralityGuideCard({
    activeMode,
    defaultOpen = false,
  }: ColorNeutralityGuideCardProps) {
    const [open, setOpen] = useState(defaultOpen);

    return (
      <div className="rounded-xl border border-amber-400/25 bg-zinc-950/70">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex w-full cursor-pointer items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-bold text-amber-200 transition hover:bg-amber-400/5"
        >
          <span className="inline-flex items-center gap-2">
            <Lightbulb className="h-3.5 w-3.5 text-amber-400" />
            Guia &amp; Dicas de Reconhecimento (Metas graduais até &lt; 4,0s)
          </span>
          {open ? (
            <ChevronUp className="h-4 w-4 text-zinc-400" />
          ) : (
            <ChevronDown className="h-4 w-4 text-zinc-400" />
          )}
        </button>

        {open && (
          <div className="space-y-4 border-t border-zinc-800/80 p-3.5 text-xs">
            {/* Gradual goals */}
            <div>
              <div className="mb-2 flex items-center gap-1.5 font-bold text-zinc-100">
                <Target className="h-3.5 w-3.5 text-emerald-400" />
                Objetivos Graduais até &lt; 4,0s
              </div>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {I2_GRADUAL_GOALS.map((step) => {
                  const isActive = step.mode === activeMode;
                  return (
                    <div
                      key={step.level}
                      className={`rounded-lg border p-2.5 ${
                        isActive
                          ? "border-amber-400/60 bg-amber-400/10"
                          : "border-zinc-800 bg-zinc-900/50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono text-[10px] font-bold uppercase text-amber-300">
                          {step.level}
                        </span>
                        <span className="font-mono text-[10px] font-bold text-emerald-300">
                          {step.timeGoal}
                        </span>
                      </div>
                      <div className="mt-1 font-bold text-zinc-100">
                        {step.title}
                      </div>
                      <div className="text-[10px] text-zinc-400">
                        {step.accuracyGoal}
                      </div>
                      <p className="mt-1 text-[11px] leading-snug text-zinc-300">
                        {step.focus}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Fast recognition tips */}
            <div>
              <div className="mb-1.5 font-bold text-zinc-100">
                Como reconhecer a cruz mais rápido
              </div>
              <ul className="space-y-1 text-[11px] leading-relaxed text-zinc-300">
                {I2_RECOGNITION_TIPS.map((tip, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-0.5 font-mono text-[10px] font-bold text-amber-400">
                      {i + 1}.
                    </span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Color scheme & clockwise cycle */}
            <div>
              <div className="mb-1.5 flex items-center gap-1.5 font-bold text-zinc-100">
                <Compass className="h-3.5 w-3.5 text-sky-400" />
                Esquema de opostas e ciclo horário (olhando para a face da cruz)
              </div>
              <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                {I2_COLOR_CYCLES.map((item) => (
                  <div
                    key={item.color}
                    className="rounded-lg border border-zinc-800 bg-zinc-900/50 px-2.5 py-1.5 text-[11px]"
                  >
                    <div className="flex items-center gap-1.5 font-bold text-zinc-100">
                      <span
                        className="h-2.5 w-2.5 rounded-sm border border-black/40"
                        style={{ backgroundColor: item.hex }}
                      />
                      <span>{item.color}</span>
                      <span className="text-[10px] font-normal text-zinc-400">
                        (oposta: {item.opposite})
                      </span>
                    </div>
                    <div className="mt-0.5 font-mono text-[10px] text-zinc-300">
                      {item.clockwiseSides}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }
);
