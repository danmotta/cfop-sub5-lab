"use client";

import React, { useMemo, useRef, useState } from "react";
import { ArrowRight, Eye, EyeOff, Play, RotateCcw, Sparkles, Square } from "lucide-react";
import {
  F2L_COMBINATORIAL_CASES,
  type F2lTechniqueTag,
} from "@/data/trainingSpecData";
import { ScrambleNetDiagram } from "../ScrambleNetDiagram";

const TECHNIQUES: ("Todos" | F2lTechniqueTag)[] = [
  "Todos",
  "Keyhole",
  "Pseudoslotting",
  "Multislotting",
  "EO / Sledgehammer",
  "Back-Slot / Wide",
];

export function F2lCombinatorialLab() {
  const [technique, setTechnique] = useState<"Todos" | F2lTechniqueTag>("Todos");
  const [caseIndex, setCaseIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);

  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const startRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);

  const filtered = useMemo(() => {
    if (technique === "Todos") return F2L_COMBINATORIAL_CASES;
    return F2L_COMBINATORIAL_CASES.filter((c) => c.technique === technique);
  }, [technique]);

  const activeCase = filtered[caseIndex % filtered.length] ?? F2L_COMBINATORIAL_CASES[0];

  const togglePracticeTimer = () => {
    if (timerRunning) {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      setElapsedMs(Math.round(performance.now() - startRef.current));
      setTimerRunning(false);
      return;
    }
    startRef.current = performance.now();
    setElapsedMs(0);
    setTimerRunning(true);
    const tick = () => {
      setElapsedMs(Math.round(performance.now() - startRef.current));
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  const handleNext = () => {
    setCaseIndex((i) => (i + 1) % filtered.length);
    setRevealed(false);
    setElapsedMs(0);
  };

  const savedMoves = activeCase.intuitiveMoves - activeCase.optimalMoves;

  return (
    <div className="space-y-4 rounded-2xl border border-zinc-800/90 bg-zinc-950/80 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
            <Sparkles className="h-3 w-3" />
            Exercício F1 · Otimização Combinatória F2L
          </span>
          <h3 className="mt-1.5 text-base font-bold text-zinc-100">
            Laboratório F2L &lt; 6 Movimentos (Modo Desafio)
          </h3>
          <p className="text-xs text-zinc-400">
            Monte o setup no cubo físico, tente descobrir a solução curta sem rotações antes de revelar a rota ótima.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {TECHNIQUES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setTechnique(t);
                setCaseIndex(0);
                setRevealed(false);
              }}
              className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                technique === t
                  ? "border-amber-400 bg-amber-400 text-zinc-950"
                  : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        {/* Left: Diagram + Setup + Challenge Timer */}
        <div className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <span className="rounded bg-zinc-800 px-2 py-0.5 text-[11px] font-bold text-amber-300">
              {activeCase.technique}
            </span>
            <span className="font-mono text-xs text-zinc-500">
              Caso {(caseIndex % filtered.length) + 1}/{filtered.length}
            </span>
          </div>

          <h4 className="text-sm font-bold text-zinc-100">{activeCase.title}</h4>

          <div className="flex justify-center">
            <ScrambleNetDiagram
              scramble={activeCase.setup}
              puzzle="333"
              orientation="cfop_yellow_top"
              compact
            />
          </div>

          <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              Setup (amarelo em cima):
            </div>
            <div className="mt-0.5 font-mono text-xs font-bold text-sky-300">
              {activeCase.setup}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="font-mono text-lg font-extrabold tabular-nums text-emerald-400">
              {(elapsedMs / 1000).toFixed(2)}s
            </div>
            <button
              type="button"
              onClick={togglePracticeTimer}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
                timerRunning
                  ? "bg-rose-500 text-white"
                  : "border border-zinc-700 bg-zinc-900 text-zinc-100 hover:border-emerald-400/60"
              }`}
            >
              {timerRunning ? (
                <>
                  <Square className="h-3 w-3 fill-current" /> Parar
                </>
              ) : (
                <>
                  <Play className="h-3 w-3 fill-current" /> Testar Tempo
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right: Intuitive Route vs Hidden Optimal Route */}
        <div className="flex flex-col justify-between space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 lg:col-span-3">
          <div className="space-y-3">
            {/* Intuitive */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-zinc-400">
                  Solução Intuitiva Padrão (Mais Longa)
                </span>
                <span className="font-mono text-rose-300">
                  {activeCase.intuitiveMoves} movs · {activeCase.intuitiveRotations} rotação(ões)
                </span>
              </div>
              <div className="mt-1.5 font-mono text-sm text-zinc-300">
                {activeCase.intuitiveAlg}
              </div>
            </div>

            {/* Optimal (Hidden until Revealed) */}
            {!revealed ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-amber-400/40 bg-amber-400/5 p-6 text-center">
                <EyeOff className="h-6 w-6 text-amber-400" />
                <p className="mt-2 text-xs font-semibold text-amber-100">
                  Solução Ótima Oculta ({activeCase.optimalMoves} movs ·{" "}
                  {activeCase.optimalRotations} rotações)
                </p>
                <p className="mt-0.5 text-[11px] text-zinc-400">
                  Encontre a rota curta de {activeCase.technique} no cubo antes de revelar!
                </p>
                <button
                  type="button"
                  onClick={() => setRevealed(true)}
                  className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-amber-300"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Revelar Solução Ótima
                </button>
              </div>
            ) : (
              <div className="rounded-xl border border-emerald-400/50 bg-emerald-500/10 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-emerald-300">
                    Solução Ótima de Elite ({activeCase.technique})
                  </span>
                  <span className="rounded-md bg-emerald-400/20 px-2 py-0.5 font-mono font-bold text-emerald-200">
                    {activeCase.optimalMoves} movs · 0 rotações{" "}
                    {savedMoves > 0 ? `(−${savedMoves} STM)` : ""}
                  </span>
                </div>
                <div className="mt-2 font-mono text-lg font-extrabold text-amber-200">
                  {activeCase.optimalAlg}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-zinc-300">
                  {activeCase.explanation}
                </p>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-zinc-800 pt-3">
            <button
              type="button"
              onClick={() => setRevealed((r) => !r)}
              className="cursor-pointer rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:text-white"
            >
              <RotateCcw className="mr-1 inline h-3 w-3" />
              {revealed ? "Ocultar Novamente" : "Mostrar Gabarito"}
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-sky-400 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-sky-300"
            >
              Próximo Caso
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
