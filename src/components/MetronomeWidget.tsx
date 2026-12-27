"use client";

import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Link2,
  Minus,
  Pause,
  Play,
  Plus,
  TrendingUp,
  Volume2,
  X,
} from "lucide-react";
import type { MetronomeController } from "@/hooks/useMetronome";
import type { MetronomeSettings } from "@/types/cfop";

interface MetronomeWidgetProps {
  settings: MetronomeSettings;
  onUpdate: (patch: Partial<MetronomeSettings>) => void;
  controller: MetronomeController;
  compact?: boolean;
}

const PRESETS = [
  { label: "Nível 1 · 105", bpm: 105, range: "90–120" },
  { label: "Nível 2 · 165", bpm: 165, range: "150–180" },
  { label: "Nível 3 · 225", bpm: 225, range: "210–240" },
] as const;

export function MetronomeWidget({
  settings,
  onUpdate,
  controller,
  compact = false,
}: MetronomeWidgetProps) {
  const [expanded, setExpanded] = useState(!compact);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [popoverLeftPx, setPopoverLeftPx] = useState(0);
  const [guideOpen, setGuideOpen] = useState(false);
  const compactContainerRef = useRef<HTMLDivElement | null>(null);
  const guideTitleId = useId();

  const updatePopoverAlignment = useCallback(() => {
    const el = compactContainerRef.current;
    if (!el || typeof window === "undefined") return;
    const rect = el.getBoundingClientRect();
    const popW = Math.min(288, window.innerWidth - 16);
    const minLeft = 8 - rect.left;
    const maxLeft = window.innerWidth - 8 - popW - rect.left;
    setPopoverLeftPx(Math.round(Math.max(minLeft, Math.min(0, maxLeft))));
  }, []);

  useEffect(() => {
    if (!popoverOpen) return;
    updatePopoverAlignment();
    window.addEventListener("resize", updatePopoverAlignment);
    return () => window.removeEventListener("resize", updatePopoverAlignment);
  }, [popoverOpen, updatePopoverAlignment]);

  useEffect(() => {
    if (!guideOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setGuideOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [guideOpen]);

  const clampBpm = (v: number) => Math.max(60, Math.min(240, Math.round(v)));

  const renderGuideModal = () => {
    if (!guideOpen) return null;
    const levels = [
      { label: "Base / Reset", range: "60–90 BPM", tps: "1,0–1,5 TPS", applyBpm: 75, goal: "Zerar travadas no F2L e treinar BR/BL sem rotações." },
      { label: "Nível 1", range: "90–120 BPM", tps: "1,5–2,0 TPS", applyBpm: 105, goal: "Erradicar pausas e tirar o olho do par em execução." },
      { label: "Nível 2", range: "150–180 BPM", tps: "2,5–3,0 TPS", applyBpm: 165, goal: "Transição contínua Cruz → Par 1 e Tracking entre pares." },
      { label: "Nível 3", range: "210–240 BPM", tps: "3,5–4,0 TPS", applyBpm: 225, goal: "Lookahead avançado antes de liberar 10+ TPS." },
    ];
    const techniques = [
      {
        title: "1. One Beat, One Turn (Cruz + F2L)",
        text: "Faça da Cruz ao 4º par cravando 1 giro por clique. Assim que identificar o Par 1, tire o olho dele e busque o Par 2 durante as batidas.",
      },
      {
        title: "2. Rampa Progressiva (BPM Ladder)",
        text: "Comece num BPM onde consiga 100% sem perder batidas. Ative a Rampa Progressiva (+5 ou +10 BPM a cada 3–5 solves limpos).",
      },
      {
        title: "3. Chunking com Acento 4/4 (TÁ-ta-ta-ta)",
        text: "Ligue o Acento 4/4 e sincronize o início de triggers de 4 movimentos (R U R' U', R' F R F') com o tempo forte para pensar em blocos.",
      },
      {
        title: "4. Ponte Cruz → Par 1 (Sync c/ Timer)",
        text: "Com Sync c/ Timer ativo, planeje a Cruz + 1 peça do Par 1 na inspeção e entre no Par 1 na batida imediatamente seguinte ao fim da cruz.",
      },
      {
        title: "5. Treino de Contraste (5 Metrônomo ↔ 5 Livres)",
        text: "Faça 5 solves no metrônomo (150–180 BPM) e logo em seguida 5 solves livres no Timer WCA mantendo a mesma fluidez contínua sem pausas.",
      },
    ];

    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
        onClick={() => setGuideOpen(false)}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={guideTitleId}
          onClick={(e) => e.stopPropagation()}
          className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-[#0d0d11] shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
            <div>
              <h2
                id={guideTitleId}
                className="text-base font-bold tracking-tight text-zinc-50"
              >
                Como Utilizar o Metrônomo (Sub-10 → Sub-5)
              </h2>
              <p className="text-xs text-zinc-400">
                Regra de Ouro: 1 batida = 1 giro exato (U2/R2 contam como 1 batida em double-flick).
              </p>
            </div>
            <button
              type="button"
              onClick={() => setGuideOpen(false)}
              aria-label="Fechar guia do metrônomo"
              className="cursor-pointer rounded-lg border border-zinc-800 bg-zinc-900 p-2 text-zinc-400 hover:border-zinc-700 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4 text-xs leading-relaxed text-zinc-300">
            <div className="rounded-xl border border-amber-400/30 bg-amber-400/5 p-3.5">
              <div className="font-bold text-amber-300">
                Objetivo Cognitivo · Spotting → Tracking → Knowing
              </div>
              <p className="mt-1 text-zinc-300">
                Quebra o vício de &ldquo;arranca e trava&rdquo; (girar rápido um par e pausar 0,5s procurando o próximo).{" "}
                <strong>Proibido acelerar</strong> trechos fáceis ou pular batidas: se precisar pausar, baixe 15–20 BPM.
              </p>
            </div>

            <div>
              <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                Faixas de BPM ↔ TPS (clique para aplicar)
              </h3>
              <div className="grid gap-2 sm:grid-cols-2">
                {levels.map((lv) => (
                  <div
                    key={lv.label}
                    className="flex items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900/60 p-3"
                  >
                    <div>
                      <div className="font-bold text-zinc-100">
                        {lv.label} ·{" "}
                        <span className="font-mono text-amber-300">{lv.range}</span>
                      </div>
                      <div className="font-mono text-[10px] text-emerald-300">
                        {lv.tps}
                      </div>
                      <p className="mt-0.5 text-[11px] text-zinc-400">{lv.goal}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onUpdate({ bpm: lv.applyBpm });
                        setGuideOpen(false);
                      }}
                      className="shrink-0 cursor-pointer rounded-lg border border-amber-400/40 bg-amber-400/15 px-2.5 py-1 font-mono text-[11px] font-bold text-amber-200 hover:bg-amber-400/25"
                    >
                      {lv.applyBpm}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                5 Técnicas Práticas de Treino
              </h3>
              <div className="space-y-2">
                {techniques.map((t) => (
                  <div
                    key={t.title}
                    className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-3"
                  >
                    <div className="font-bold text-sky-300">{t.title}</div>
                    <p className="mt-0.5 text-[11px] text-zinc-300">{t.text}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-3.5">
              <div className="font-bold text-rose-300">Erros Comuns para Evitar</div>
              <ul className="mt-1 list-disc space-y-1 pl-4 text-[11px] text-zinc-300">
                <li>Começar rápido demais (180+ BPM logo de início reforça pulos de batida).</li>
                <li>Executar R U R&apos; rápido e ficar parado esperando os próximos 2 cliques.</li>
                <li>Usar só metrônomo o dia inteiro — use em blocos de 5 a 10 min e faça treino de contraste livre.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    );
  };

  if (compact) {
    return (
      <div
        ref={compactContainerRef}
        className="relative inline-flex items-center gap-1"
      >
        <button
          type="button"
          onClick={controller.toggle}
          title="Ligar/Desligar Metrônomo"
          className={`inline-flex min-h-11 lg:min-h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-3 lg:px-2.5 py-1.5 text-xs font-semibold tabular-nums transition ${
            controller.isPlaying
              ? "border-emerald-400/60 bg-emerald-500/15 text-emerald-200"
              : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700"
          }`}
        >
          {controller.isPlaying ? (
            <Pause className="h-3.5 w-3.5 fill-current" />
          ) : (
            <Play className="h-3.5 w-3.5 fill-current" />
          )}
          <span>{settings.bpm} BPM</span>
          {controller.isPlaying && (
            <span
              className={`h-2 w-2 rounded-full transition ${
                controller.currentBeat === 0 && settings.accentEvery4
                  ? "bg-amber-400"
                  : "bg-emerald-400"
              }`}
            />
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            if (!popoverOpen) updatePopoverAlignment();
            setPopoverOpen((p) => !p);
          }}
          title="Ajustar BPM e modos do Metrônomo"
          aria-label="Ajustar BPM e modos do Metrônomo"
          className="inline-flex min-h-11 min-w-11 lg:min-h-8 lg:min-w-8 cursor-pointer items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 hover:border-zinc-700 hover:text-zinc-100"
        >
          {popoverOpen ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setGuideOpen(true)}
          title="Como usar o metrônomo"
          aria-label="Como usar o metrônomo"
          className="inline-flex min-h-11 min-w-11 lg:min-h-8 lg:min-w-8 cursor-pointer items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-amber-300 hover:border-amber-400/60"
        >
          <HelpCircle className="h-3.5 w-3.5" />
        </button>

        {popoverOpen && (
          <div
            style={{ left: `${popoverLeftPx}px` }}
            className="absolute top-full z-40 mt-2 w-72 max-w-[calc(100vw-1rem)] rounded-2xl border border-zinc-800 bg-[#0d0d11] p-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-zinc-100">
                Metrônomo ({controller.tpsEquivalent} TPS)
              </span>
              <div className="flex items-center gap-2">
                <div className="flex gap-1">
                  {[0, 1, 2, 3].map((b) => (
                    <span
                      key={b}
                      className={`h-2 w-2 rounded-full transition ${
                        controller.isPlaying && controller.currentBeat === b
                          ? b === 0 && settings.accentEvery4
                            ? "scale-125 bg-amber-400"
                            : "scale-110 bg-emerald-400"
                          : "bg-zinc-800"
                      }`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPopoverOpen(false);
                    setGuideOpen(true);
                  }}
                  title="Como usar o metrônomo"
                  aria-label="Como usar o metrônomo"
                  className="cursor-pointer rounded-md border border-zinc-800 bg-zinc-900 p-1 text-zinc-400 hover:border-amber-400/60 hover:text-amber-200"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => onUpdate({ bpm: clampBpm(settings.bpm - 5) })}
                className="cursor-pointer rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-300 hover:border-zinc-700"
              >
                <Minus className="h-3 w-3" />
              </button>
              <input
                type="range"
                min={60}
                max={240}
                value={settings.bpm}
                onChange={(e) => onUpdate({ bpm: clampBpm(Number(e.target.value)) })}
                className="flex-1 accent-amber-400"
              />
              <button
                type="button"
                onClick={() => onUpdate({ bpm: clampBpm(settings.bpm + 5) })}
                className="cursor-pointer rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-300 hover:border-zinc-700"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>

            <div className="mt-2.5 grid grid-cols-3 gap-1">
              {PRESETS.map((p) => (
                <button
                  key={p.bpm}
                  type="button"
                  onClick={() => onUpdate({ bpm: p.bpm })}
                  className={`cursor-pointer rounded-lg border px-1.5 py-1 text-[10px] font-semibold transition ${
                    settings.bpm === p.bpm
                      ? "border-amber-400 bg-amber-400/15 text-amber-200"
                      : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {p.bpm} BPM
                </button>
              ))}
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
              <button
                type="button"
                onClick={() => onUpdate({ accentEvery4: !settings.accentEvery4 })}
                className={`cursor-pointer rounded-md border px-2 py-1 font-medium ${
                  settings.accentEvery4
                    ? "border-amber-400/50 bg-amber-400/15 text-amber-200"
                    : "border-zinc-800 bg-zinc-900 text-zinc-400"
                }`}
              >
                Acento 4/4
              </button>
              <button
                type="button"
                onClick={() => onUpdate({ syncWithTimer: !settings.syncWithTimer })}
                className={`cursor-pointer rounded-md border px-2 py-1 font-medium ${
                  settings.syncWithTimer
                    ? "border-sky-400/50 bg-sky-400/15 text-sky-200"
                    : "border-zinc-800 bg-zinc-900 text-zinc-400"
                }`}
              >
                Sync Timer
              </button>
              <button
                type="button"
                onClick={() => onUpdate({ rampEnabled: !settings.rampEnabled })}
                className={`cursor-pointer rounded-md border px-2 py-1 font-medium ${
                  settings.rampEnabled
                    ? "border-emerald-400/50 bg-emerald-400/15 text-emerald-200"
                    : "border-zinc-800 bg-zinc-900 text-zinc-400"
                }`}
              >
                Rampa +{settings.rampStep}
              </button>
            </div>
          </div>
        )}
        {renderGuideModal()}
      </div>
    );
  }

  return (
    <section className="rounded-2xl border border-zinc-800/90 bg-zinc-950/90 p-3.5 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={controller.toggle}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              controller.isPlaying
                ? "bg-emerald-400 text-zinc-950 shadow-sm hover:bg-emerald-300"
                : "border border-zinc-700 bg-zinc-900 text-zinc-100 hover:border-amber-400/60"
            }`}
          >
            {controller.isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5 fill-current" />
                Pausar Metrônomo
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current" />
                Ligar Metrônomo
              </>
            )}
          </button>

          {/* 4-Beat Visual Pulse */}
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {[0, 1, 2, 3].map((b) => {
              const lit = controller.isPlaying && controller.currentBeat === b;
              const isAccent = b === 0 && settings.accentEvery4;
              return (
                <span
                  key={b}
                  className={`h-3 w-3 rounded-full border transition-transform duration-75 ${
                    lit
                      ? isAccent
                        ? "scale-125 border-amber-300 bg-amber-400 shadow-[0_0_10px_rgba(250,204,21,0.75)]"
                        : "scale-110 border-emerald-300 bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.65)]"
                      : "border-zinc-700 bg-zinc-900"
                  }`}
                />
              );
            })}
          </div>

          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="font-mono text-lg font-extrabold text-amber-300">
              {settings.bpm} BPM
            </span>
            <span className="font-mono text-xs text-zinc-400">
              ({controller.tpsEquivalent} TPS)
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {controller.rampNotice && (
            <span className="rounded-lg border border-emerald-400/50 bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-200">
              {controller.rampNotice}
            </span>
          )}
          {settings.rampEnabled && (
            <span className="rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-1 font-mono text-[11px] text-emerald-300">
              Rampa {controller.cleanStreak}/{settings.rampEveryClean}
            </span>
          )}
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-300 hover:border-zinc-700"
          >
            {expanded ? "Recolher" : "Ajustes"}
            {expanded ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            title="Como usar o metrônomo"
            aria-label="Como usar o metrônomo"
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-semibold text-amber-300 hover:border-amber-400/60"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Guia</span>
          </button>
        </div>
      </div>

      {renderGuideModal()}

      {expanded && (
        <div className="mt-3.5 grid gap-3 border-t border-zinc-800/80 pt-3.5 lg:grid-cols-3">
          {/* BPM Slider + Presets */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onUpdate({ bpm: clampBpm(settings.bpm - 5) })}
                className="cursor-pointer rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-1 font-mono text-xs font-bold text-zinc-300 hover:border-zinc-700"
              >
                -5
              </button>
              <input
                type="range"
                min={60}
                max={240}
                value={settings.bpm}
                onChange={(e) => onUpdate({ bpm: clampBpm(Number(e.target.value)) })}
                aria-label="BPM do Metrônomo"
                className="flex-1 accent-amber-400"
              />
              <button
                type="button"
                onClick={() => onUpdate({ bpm: clampBpm(settings.bpm + 5) })}
                className="cursor-pointer rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-1 font-mono text-xs font-bold text-zinc-300 hover:border-zinc-700"
              >
                +5
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PRESETS.map((p) => (
                <button
                  key={p.bpm}
                  type="button"
                  onClick={() => onUpdate({ bpm: p.bpm })}
                  className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                    settings.bpm === p.bpm
                      ? "border-amber-400 bg-amber-400/15 text-amber-200"
                      : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Sync, Accent & Sound */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onUpdate({ syncWithTimer: !settings.syncWithTimer })}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                settings.syncWithTimer
                  ? "border-sky-400/60 bg-sky-400/15 text-sky-200"
                  : "border-zinc-800 bg-zinc-900 text-zinc-400"
              }`}
            >
              <Link2 className="h-3.5 w-3.5" />
              Sync c/ Timer
            </button>

            <button
              type="button"
              onClick={() => onUpdate({ accentEvery4: !settings.accentEvery4 })}
              className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                settings.accentEvery4
                  ? "border-amber-400/60 bg-amber-400/15 text-amber-200"
                  : "border-zinc-800 bg-zinc-900 text-zinc-400"
              }`}
            >
              Acento 4/4
            </button>

            <select
              value={settings.soundType}
              onChange={(e) =>
                onUpdate({
                  soundType: e.target.value as MetronomeSettings["soundType"],
                })
              }
              aria-label="Timbre do metrônomo"
              className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-200 focus:outline-none"
            >
              <option value="click">Click Seco</option>
              <option value="woodblock">Woodblock</option>
              <option value="beep">Beep Suave</option>
            </select>

            <div className="flex items-center gap-1.5">
              <Volume2 className="h-3.5 w-3.5 text-zinc-500" />
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={settings.volume}
                onChange={(e) => onUpdate({ volume: Number(e.target.value) })}
                aria-label="Volume do metrônomo"
                className="w-16 accent-amber-400"
              />
            </div>
          </div>

          {/* Progressive Ramp Settings */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onUpdate({ rampEnabled: !settings.rampEnabled })}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                settings.rampEnabled
                  ? "border-emerald-400/60 bg-emerald-500/15 text-emerald-200"
                  : "border-zinc-800 bg-zinc-900 text-zinc-400"
              }`}
            >
              <TrendingUp className="h-3.5 w-3.5" />
              Rampa Progressiva
            </button>

            {settings.rampEnabled && (
              <>
                <select
                  value={settings.rampStep}
                  onChange={(e) =>
                    onUpdate({ rampStep: Number(e.target.value) as 5 | 10 })
                  }
                  className="rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-1 text-xs text-zinc-200"
                >
                  <option value={5}>+5 BPM</option>
                  <option value={10}>+10 BPM</option>
                </select>
                <select
                  value={settings.rampEveryClean}
                  onChange={(e) =>
                    onUpdate({
                      rampEveryClean: Number(e.target.value) as 3 | 5,
                    })
                  }
                  className="rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-1 text-xs text-zinc-200"
                >
                  <option value={3}>a cada 3 limpas</option>
                  <option value={5}>a cada 5 limpas</option>
                </select>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
