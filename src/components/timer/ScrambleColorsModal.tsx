"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Check, Palette, RotateCcw, X } from "lucide-react";
import {
  applyScrambleColorPreset,
  getDefaultColors,
  isSchemeCustomized,
  normalizeHex,
  parseColorCode,
  resetScrambleColors,
  SCRAMBLE_COLOR_PRESETS,
  SCRAMBLE_COLOR_PUZZLES,
  serializeColorCode,
  setPuzzleColors,
  setSlotColor,
  useScrambleColorScheme,
  type ScrambleColorPuzzle,
} from "@/lib/scrambleColorScheme";
import type { PuzzleKind, ScrambleOrientation } from "@/types/cfop";
import { ScrambleNetDiagram } from "../ScrambleNetDiagram";

interface ScrambleColorsModalProps {
  orientation: ScrambleOrientation;
  initialPuzzle?: ScrambleColorPuzzle;
  onClose: () => void;
}

const PREVIEW: Record<
  ScrambleColorPuzzle,
  { kind: PuzzleKind; scramble: string }
> = {
  cube: { kind: "333", scramble: "R U R' U' F2 D L' B U2 R" },
  pyram: { kind: "pyram", scramble: "U L R' B U' l r'" },
  skewb: { kind: "skewb", scramble: "R U L' B R' U' L" },
  sq1: { kind: "sq1", scramble: "(1,0)/(3,3)/(-1,2)/(0,-3)/" },
  minx: { kind: "minx", scramble: "R++ D-- R-- D++ R++ D++ U" },
  clock: { kind: "clock", scramble: "UR3+ DR2- DL1+ UL4- U2+ R1- ALL3+" },
};

function SlotRow({
  puzzle,
  idx,
  label,
  color,
  defaultColor,
}: {
  puzzle: ScrambleColorPuzzle;
  idx: number;
  label: string;
  color: string;
  defaultColor: string;
}) {
  const [draft, setDraft] = useState(color);
  const [prevColor, setPrevColor] = useState(color);
  // Mantém o campo de texto sincronizado quando a cor muda por preset/reset.
  if (prevColor !== color) {
    setPrevColor(color);
    setDraft(color);
  }
  const invalid = normalizeHex(draft) === null;
  const inputId = `sc-${puzzle}-${idx}`;

  return (
    <div className="flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950/60 px-2 py-1.5">
      <label
        htmlFor={inputId}
        className="relative flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-md border border-zinc-700 lg:h-9 lg:w-9"
        style={{ backgroundColor: color }}
        title={`Escolher cor — ${label}`}
      >
        <input
          id={inputId}
          type="color"
          value={color}
          onChange={(e) => setSlotColor(puzzle, idx, e.target.value)}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          aria-label={`Cor da face ${label}`}
        />
      </label>
      <span className="min-w-0 flex-1 truncate text-xs font-semibold text-zinc-200">
        {label}
      </span>
      <input
        type="text"
        value={draft}
        spellCheck={false}
        maxLength={7}
        onChange={(e) => {
          setDraft(e.target.value);
          const hex = normalizeHex(e.target.value);
          if (hex && e.target.value.replace("#", "").length === 6) {
            setSlotColor(puzzle, idx, hex);
          }
        }}
        onBlur={() => {
          const hex = normalizeHex(draft);
          if (hex) setSlotColor(puzzle, idx, hex);
          else setDraft(color);
        }}
        aria-label={`Código hexadecimal da face ${label}`}
        aria-invalid={invalid}
        className={`h-11 w-[5.75rem] rounded-md border bg-zinc-900 px-2 font-mono text-base uppercase text-zinc-100 lg:h-9 lg:text-xs ${
          invalid ? "border-rose-400/70" : "border-zinc-800"
        }`}
      />
      <button
        type="button"
        onClick={() => setSlotColor(puzzle, idx, defaultColor)}
        disabled={color === defaultColor}
        aria-label={`Restaurar cor padrão da face ${label}`}
        title="Restaurar padrão"
        className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-md border border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-white disabled:cursor-default disabled:opacity-30 lg:h-9 lg:w-9"
      >
        <RotateCcw className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export const ScrambleColorsModal = React.memo(function ScrambleColorsModal({
  orientation,
  initialPuzzle = "cube",
  onClose,
}: ScrambleColorsModalProps) {
  const scheme = useScrambleColorScheme();
  const [active, setActive] = useState<ScrambleColorPuzzle>(initialPuzzle);
  const [previewMode, setPreviewMode] = useState<"solved" | "scrambled">(
    "scrambled"
  );
  const [codeDraft, setCodeDraft] = useState<string | null>(null);
  const [codeStatus, setCodeStatus] = useState<"idle" | "ok" | "error">(
    "idle"
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const meta = useMemo(
    () => SCRAMBLE_COLOR_PUZZLES.find((m) => m.id === active)!,
    [active]
  );
  const colors = scheme[active];
  const defaults = useMemo(() => getDefaultColors(active), [active]);
  const code = serializeColorCode(colors);
  const preview = PREVIEW[active];

  const applyCode = () => {
    const parsed = parseColorCode(codeDraft ?? code, meta.slots.length);
    if (!parsed) {
      setCodeStatus("error");
      return;
    }
    setPuzzleColors(active, parsed);
    setCodeDraft(null);
    setCodeStatus("ok");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-xs sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="scramble-colors-title"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-[#111115] shadow-[0_4px_12px_rgba(0,0,0,0.45),0_12px_28px_rgba(0,0,0,0.35)]"
      >
        {/* Cabeçalho */}
        <div className="flex items-start justify-between gap-3 border-b border-zinc-800 px-4 py-3">
          <div className="min-w-0">
            <h2
              id="scramble-colors-title"
              className="flex items-center gap-2 text-sm font-bold text-zinc-100"
            >
              <Palette className="h-4 w-4 text-amber-400" />
              Cores do embaralhamento
            </h2>
            <p className="mt-0.5 text-[11px] text-zinc-400">
              Personalize as cores dos diagramas de scramble por puzzle — como
              em csTimer › Configurações › Embaralhamento › Cores.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-white lg:h-9 lg:w-9"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Abas de puzzle */}
        <div
          role="tablist"
          aria-label="Puzzle"
          className="flex gap-1 overflow-x-auto border-b border-zinc-800 px-3 py-2"
        >
          {SCRAMBLE_COLOR_PUZZLES.map((p) => {
            const selected = p.id === active;
            const custom = isSchemeCustomized(p.id, scheme[p.id]);
            return (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => {
                  setActive(p.id);
                  setCodeDraft(null);
                  setCodeStatus("idle");
                }}
                className={`relative flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition lg:min-h-9 ${
                  selected
                    ? "bg-amber-400 text-zinc-950"
                    : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100"
                }`}
              >
                {p.label}
                {custom && (
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      selected ? "bg-zinc-950" : "bg-amber-400"
                    }`}
                    aria-label="personalizado"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Corpo */}
        <div className="grid flex-1 gap-4 overflow-y-auto p-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          {/* Pré-visualização */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                Pré-visualização
              </span>
              <div
                role="tablist"
                aria-label="Estado da pré-visualização"
                className="flex rounded-lg border border-zinc-800 p-0.5"
              >
                {(
                  [
                    ["scrambled", "Embaralhado"],
                    ["solved", "Resolvido"],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    role="tab"
                    aria-selected={previewMode === mode}
                    onClick={() => setPreviewMode(mode)}
                    className={`min-h-11 cursor-pointer whitespace-nowrap rounded-md px-2.5 lg:min-h-9 text-[11px] font-semibold ${
                      previewMode === mode
                        ? "bg-zinc-800 text-zinc-100"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-center rounded-xl border border-zinc-800 bg-[#09090b] p-3">
              <ScrambleNetDiagram
                puzzle={preview.kind}
                scramble={previewMode === "solved" ? "" : preview.scramble}
                orientation={orientation}
              />
            </div>
            <p className="text-[11px] leading-relaxed text-zinc-500">
              {meta.description}
            </p>
            {previewMode === "scrambled" && (
              <p className="break-words font-mono text-[11px] text-zinc-500">
                {preview.scramble}
              </p>
            )}
          </div>

          {/* Faces */}
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              {meta.slots.map((slot, i) => (
                <SlotRow
                  key={`${active}-${slot.key}`}
                  puzzle={active}
                  idx={i}
                  label={slot.label}
                  color={colors[i]}
                  defaultColor={defaults[i]}
                />
              ))}
            </div>

            {/* Presets */}
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                Esquemas prontos
              </span>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {SCRAMBLE_COLOR_PRESETS.filter(
                  (pr) => pr.id === "cubolab" || pr.colors[active]
                ).map((pr) => (
                  <button
                    key={pr.id}
                    type="button"
                    onClick={() => applyScrambleColorPreset(pr, active)}
                    className="flex min-h-11 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 text-xs font-semibold text-zinc-300 hover:border-zinc-700 hover:text-white lg:min-h-9"
                  >
                    <span className="flex">
                      {(pr.colors[active] ?? defaults)
                        .slice(0, 6)
                        .map((c, i) => (
                          <span
                            key={i}
                            className="-ml-0.5 h-3 w-3 rounded-sm border border-black/60 first:ml-0"
                            style={{ backgroundColor: c }}
                          />
                        ))}
                    </span>
                    {pr.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Código no estilo csTimer */}
            <div>
              <label
                htmlFor="scramble-colors-code"
                className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400"
              >
                Código de cores ({meta.slots.length} cores)
              </label>
              <div className="mt-1.5 flex gap-1.5">
                <input
                  id="scramble-colors-code"
                  type="text"
                  spellCheck={false}
                  value={codeDraft ?? code}
                  onChange={(e) => {
                    setCodeDraft(e.target.value);
                    setCodeStatus("idle");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") applyCode();
                  }}
                  aria-invalid={codeStatus === "error"}
                  aria-describedby="scramble-colors-code-hint"
                  className={`h-11 min-w-0 flex-1 rounded-md border bg-zinc-900 px-2 font-mono text-base text-zinc-100 lg:h-9 lg:text-xs ${
                    codeStatus === "error"
                      ? "border-rose-400/70"
                      : "border-zinc-800"
                  }`}
                />
                <button
                  type="button"
                  onClick={applyCode}
                  className="flex h-11 shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-md bg-amber-400 px-3 text-xs font-bold text-zinc-950 hover:bg-amber-300 lg:h-9"
                >
                  <Check className="h-3.5 w-3.5" />
                  Aplicar
                </button>
              </div>
              <p
                id="scramble-colors-code-hint"
                className={`mt-1 text-[11px] ${
                  codeStatus === "error"
                    ? "text-rose-400"
                    : codeStatus === "ok"
                      ? "text-emerald-400"
                      : "text-zinc-500"
                }`}
                role={codeStatus === "error" ? "alert" : undefined}
              >
                {codeStatus === "error"
                  ? `Código inválido: informe exatamente ${meta.slots.length} cores hex (ex.: #ffffff#ff0000…).`
                  : codeStatus === "ok"
                    ? "Cores aplicadas."
                    : "Cores hex concatenadas na ordem acima — copie para compartilhar ou cole para importar."}
              </p>
            </div>
          </div>
        </div>

        {/* Rodapé */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800 px-4 py-3">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => resetScrambleColors(active)}
              className="flex min-h-11 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-zinc-800 px-3 text-xs font-semibold text-zinc-300 hover:border-zinc-700 hover:text-white lg:min-h-9"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restaurar {meta.label}
            </button>
            <button
              type="button"
              onClick={() => resetScrambleColors()}
              className="flex min-h-11 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-zinc-800 px-3 text-xs font-semibold text-zinc-400 hover:border-rose-400/50 hover:text-rose-300 lg:min-h-9"
            >
              Restaurar todos
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-11 cursor-pointer items-center whitespace-nowrap rounded-lg bg-amber-400 px-4 text-xs font-bold text-zinc-950 hover:bg-amber-300 lg:min-h-9"
          >
            Concluir
          </button>
        </div>
      </div>
    </div>
  );
});
