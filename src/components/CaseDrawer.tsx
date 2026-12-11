"use client";

import React, { useEffect, useId, useState } from "react";
import {
  Check,
  Copy,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import type { CaseStatus, CfopCase, CustomPuzzleId } from "@/types/cfop";
import { countMoves, formatTimeMs } from "@/lib/cubeUtils";
import {
  CUSTOM_PUZZLE_BY_ID,
  CUSTOM_PUZZLE_OPTIONS,
  getPuzzleShortLabel,
  getStagePresetsForPuzzle,
  invertPuzzleAlgorithm,
  resolveCasePuzzle,
  validatePuzzleNotation,
} from "@/lib/customPuzzleUtils";
import { CaseDiagram } from "./CaseDiagram";
import { StatusPills } from "./StatusPill";

interface CaseDrawerProps {
  cfopCase: CfopCase | null;
  onClose: () => void;
  onUpdate: (
    caseId: string,
    patch: Partial<
      Pick<
        CfopCase,
        | "selectedAlg"
        | "notes"
        | "status"
        | "code"
        | "category"
        | "stage"
        | "hideDiagram"
        | "puzzle"
        | "customPuzzleName"
        | "autoDiagram"
      >
    >
  ) => void;
  onResetStats: (caseId: string) => void;
  onAddCustomVariant: (
    caseId: string,
    label: string,
    alg: string,
    activate?: boolean
  ) => void;
  onDeleteCustomVariant: (caseId: string, variantId: string) => void;
  onDeleteCustomCase: (caseId: string) => void;
}

export function CaseDrawer({
  cfopCase,
  onClose,
  onUpdate,
  onResetStats,
  onAddCustomVariant,
  onDeleteCustomVariant,
  onDeleteCustomCase,
}: CaseDrawerProps) {
  const titleId = useId();
  const [algInput, setAlgInput] = useState(cfopCase?.selectedAlg ?? "");
  const [notesInput, setNotesInput] = useState(cfopCase?.notes ?? "");
  const [codeInput, setCodeInput] = useState(cfopCase?.code ?? "");
  const [categoryInput, setCategoryInput] = useState(cfopCase?.category ?? "");
  const [stageInput, setStageInput] = useState(cfopCase?.stage ?? "CUSTOM");
  const [customPuzzleNameInput, setCustomPuzzleNameInput] = useState(
    cfopCase?.customPuzzleName ?? ""
  );
  const [copiedField, setCopiedField] = useState<"alg" | "setup" | null>(null);

  // New personal variant form
  const [variantLabel, setVariantLabel] = useState("");
  const [variantAlg, setVariantAlg] = useState("");
  const [variantError, setVariantError] = useState<string | null>(null);

  // Inline 2-step delete confirmation for custom cases
  const [confirmingDeleteCase, setConfirmingDeleteCase] = useState(false);

  useEffect(() => {
    if (!cfopCase) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cfopCase, onClose]);

  if (!cfopCase) return null;

  const puzzle = resolveCasePuzzle(cfopCase);
  const puzzleMeta = CUSTOM_PUZZLE_BY_ID[puzzle];
  const puzzleShort = getPuzzleShortLabel(puzzle, cfopCase.customPuzzleName);
  const activeAlgStr = algInput || cfopCase.selectedAlg;
  const activeNotation = validatePuzzleNotation(puzzle, activeAlgStr);
  const setupScramble =
    activeNotation.valid && puzzle !== "OTHER"
      ? invertPuzzleAlgorithm(puzzle, activeAlgStr)
      : "";
  const moveCount = activeNotation.moveCount;
  const customVariants = cfopCase.customVariants ?? [];

  const handleCopy = async (text: string, field: "alg" | "setup") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 1500);
    } catch {
      // ignore
    }
  };

  const handleSelectVariant = (variantAlgStr: string) => {
    setAlgInput(variantAlgStr);
    onUpdate(cfopCase.id, { selectedAlg: variantAlgStr });
  };

  const handleAlgChange = (value: string) => {
    setAlgInput(value);
    onUpdate(cfopCase.id, { selectedAlg: value });
  };

  const handleNotesChange = (value: string) => {
    setNotesInput(value);
    onUpdate(cfopCase.id, { notes: value });
  };

  const handleStatusChange = (status: CaseStatus) => {
    onUpdate(cfopCase.id, { status });
  };

  const handleSaveNewVariant = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validatePuzzleNotation(puzzle, variantAlg);
    if (!variantAlg.trim()) {
      setVariantError("Digite a sequência de movimentos da variante.");
      return;
    }
    if (!check.valid) {
      setVariantError(
        `Notação inválida para ${puzzleMeta.label}: ${check.invalidTokens.join(", ")}`
      );
      return;
    }
    const cleanAlg = variantAlg.trim();
    const cleanLabel =
      variantLabel.trim() || `Variante ${customVariants.length + 1}`;
    onAddCustomVariant(cfopCase.id, cleanLabel, cleanAlg, true);
    setAlgInput(cleanAlg);
    setVariantLabel("");
    setVariantAlg("");
    setVariantError(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-xs"
      onClick={onClose}
    >
      <aside
        className="relative flex h-full w-full max-w-xl flex-col border-l border-zinc-800 bg-[#0d0d10] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-zinc-800/90 px-6 py-5">
          <div className="flex items-center gap-4">
            <CaseDiagram cfopCase={cfopCase} size={92} />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                {puzzle !== "3x3" && (
                  <span className="rounded border border-sky-400/35 bg-sky-500/15 px-2 py-0.5 font-mono text-xs font-bold text-sky-200">
                    {puzzleShort}
                  </span>
                )}
                <span className="rounded border border-amber-400/30 bg-amber-400/15 px-2 py-0.5 font-mono text-xs font-semibold text-amber-300">
                  {cfopCase.stage}
                </span>
                <span className="text-xs font-medium text-zinc-400">
                  {cfopCase.category}
                </span>
                {cfopCase.isCustomCase && (
                  <span className="rounded border border-violet-400/35 bg-violet-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-violet-300">
                    Custom
                  </span>
                )}
              </div>
              <h2
                id={titleId}
                className="mt-1 text-2xl font-bold tracking-tight text-zinc-50"
              >
                {cfopCase.code}
              </h2>
              <p className="mt-0.5 text-xs tabular-nums text-zinc-400">
                {moveCount} movimentos (ETM) · Salvo automaticamente
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-zinc-800 bg-zinc-900 p-2 text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
            aria-label="Fechar drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* Custom Case Identity Fields (if custom) */}
          {cfopCase.isCustomCase && (
            <section className="space-y-3 rounded-xl border border-zinc-800/90 bg-zinc-900/40 p-3.5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="drawer-custom-puzzle"
                    className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-zinc-400"
                  >
                    Cubo / Puzzle
                  </label>
                  <select
                    id="drawer-custom-puzzle"
                    value={puzzle}
                    onChange={(e) => {
                      const nextPuzzle = e.target.value as CustomPuzzleId;
                      const nextPresets = getStagePresetsForPuzzle(nextPuzzle);
                      const supportsAuto =
                        CUSTOM_PUZZLE_BY_ID[nextPuzzle].supportsAutoDiagram;
                      onUpdate(cfopCase.id, {
                        puzzle: nextPuzzle,
                        customPuzzleName:
                          nextPuzzle === "OTHER"
                            ? customPuzzleNameInput.trim() || undefined
                            : undefined,
                        autoDiagram: nextPuzzle === "3x3" ? cfopCase.autoDiagram : supportsAuto,
                        hideDiagram:
                          nextPuzzle !== "3x3" && !supportsAuto
                            ? true
                            : cfopCase.hideDiagram,
                        stage: nextPresets.some((p) => p.id === stageInput)
                          ? stageInput
                          : nextPresets[0]?.id ?? "CUSTOM",
                      });
                      if (!nextPresets.some((p) => p.id === stageInput)) {
                        setStageInput(nextPresets[0]?.id ?? "CUSTOM");
                      }
                    }}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-100 focus:border-amber-400 focus:outline-none"
                  >
                    {CUSTOM_PUZZLE_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="drawer-custom-stage"
                    className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-zinc-400"
                  >
                    Etapa / Conjunto
                  </label>
                  <input
                    id="drawer-custom-stage"
                    type="text"
                    value={stageInput}
                    onChange={(e) => {
                      setStageInput(e.target.value);
                      if (e.target.value.trim()) {
                        onUpdate(cfopCase.id, { stage: e.target.value.trim() });
                      }
                    }}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-100 focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              {puzzle === "OTHER" && (
                <div>
                  <label
                    htmlFor="drawer-custom-puzzle-name"
                    className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-zinc-400"
                  >
                    Nome do Puzzle Personalizado
                  </label>
                  <input
                    id="drawer-custom-puzzle-name"
                    type="text"
                    value={customPuzzleNameInput}
                    onChange={(e) => {
                      setCustomPuzzleNameInput(e.target.value);
                      onUpdate(cfopCase.id, {
                        customPuzzleName: e.target.value.trim() || undefined,
                      });
                    }}
                    placeholder="Ex: FTO, Clock, Kilominx"
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-100 placeholder-zinc-600 focus:border-amber-400 focus:outline-none"
                  />
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="drawer-custom-code"
                    className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-zinc-400"
                  >
                    Nome / Código do Caso
                  </label>
                  <input
                    id="drawer-custom-code"
                    type="text"
                    value={codeInput}
                    onChange={(e) => {
                      setCodeInput(e.target.value);
                      if (e.target.value.trim()) {
                        onUpdate(cfopCase.id, { code: e.target.value.trim() });
                      }
                    }}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-100 focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="drawer-custom-category"
                    className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-zinc-400"
                  >
                    Categoria / Subgrupo
                  </label>
                  <input
                    id="drawer-custom-category"
                    type="text"
                    value={categoryInput}
                    onChange={(e) => {
                      setCategoryInput(e.target.value);
                      onUpdate(cfopCase.id, {
                        category: e.target.value.trim() || cfopCase.stage,
                      });
                    }}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-100 focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              {puzzleMeta.supportsAutoDiagram && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800/70 pt-2.5">
                  <span className="text-[11px] font-medium text-zinc-400">
                    Diagrama visual
                  </span>
                  <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-950 p-0.5">
                    {puzzle === "3x3" && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdate(cfopCase.id, {
                            hideDiagram: false,
                            autoDiagram: false,
                          })
                        }
                        className={`cursor-pointer rounded-md px-2 py-0.5 text-[11px] font-semibold transition ${
                          !cfopCase.hideDiagram && !cfopCase.autoDiagram
                            ? "bg-amber-400 text-zinc-950"
                            : "text-zinc-400 hover:text-zinc-200"
                        }`}
                      >
                        Manual 3×3
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        onUpdate(cfopCase.id, {
                          hideDiagram: false,
                          autoDiagram: true,
                        })
                      }
                      className={`cursor-pointer rounded-md px-2 py-0.5 text-[11px] font-semibold transition ${
                        !cfopCase.hideDiagram &&
                        (cfopCase.autoDiagram || puzzle !== "3x3")
                          ? "bg-amber-400 text-zinc-950"
                          : "text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      Automático
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdate(cfopCase.id, { hideDiagram: true })
                      }
                      className={`cursor-pointer rounded-md px-2 py-0.5 text-[11px] font-semibold transition ${
                        cfopCase.hideDiagram
                          ? "bg-amber-400 text-zinc-950"
                          : "text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      Sem diagrama
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Manual Status */}
          <section>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Status de Domínio (Confirmação Manual)
            </label>
            <StatusPills
              value={cfopCase.status}
              onChange={handleStatusChange}
            />
          </section>

          {/* Active Algorithm */}
          <section>
            <div className="mb-2 flex items-center justify-between">
              <label
                htmlFor="custom-alg-input"
                className="text-xs font-semibold uppercase tracking-wider text-zinc-400"
              >
                Algoritmo Ativo (SpeedCubeDB / Personalizado)
              </label>
              <button
                type="button"
                onClick={() => handleCopy(algInput, "alg")}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-white"
              >
                {copiedField === "alg" ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    Copiado
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copiar
                  </>
                )}
              </button>
            </div>
            <input
              id="custom-alg-input"
              type="text"
              value={algInput}
              onChange={(e) => handleAlgChange(e.target.value)}
              placeholder={puzzleMeta.algPlaceholder}
              className="w-full rounded-xl border border-zinc-700/80 bg-zinc-950 px-4 py-3 font-mono text-sm font-medium text-amber-200 placeholder-zinc-600 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
            />
            {algInput.trim() && !activeNotation.valid && (
              <p className="mt-1.5 text-[11px] font-medium text-rose-400">
                Notação inválida para {puzzleMeta.label}:{" "}
                {activeNotation.invalidTokens.join(", ")}
              </p>
            )}
          </section>

          {/* Popular Variants (1-click) */}
          {cfopCase.popularAlgs.length > 0 && (
            <section>
              <div className="mb-2 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Variantes Populares (1 clique)
                </span>
              </div>
              <div className="space-y-2">
                {cfopCase.popularAlgs.map((variant, index) => {
                  const isSelected = algInput.trim() === variant.trim();
                  return (
                    <button
                      key={variant}
                      type="button"
                      onClick={() => handleSelectVariant(variant)}
                      className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition ${
                        isSelected
                          ? "border-amber-400/70 bg-amber-400/10 text-amber-100"
                          : "border-zinc-800 bg-zinc-900/60 text-zinc-300 hover:border-zinc-700 hover:bg-zinc-900"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <span className="mr-2 font-sans text-[11px] font-semibold text-zinc-500">
                          #{index + 1}
                        </span>
                        <span className="break-words font-mono text-xs sm:text-sm">
                          {variant}
                        </span>
                      </div>
                      <span className="shrink-0 rounded-md border border-zinc-800 bg-zinc-950/80 px-2 py-0.5 font-mono text-[11px] tabular-nums text-zinc-400">
                        {countMoves(variant)}m
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Personal Variants (+ Adicionar Variante Pessoal) */}
          <section className="rounded-xl border border-zinc-800/90 bg-zinc-900/40 p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <UserCheck className="h-3.5 w-3.5 text-emerald-400" />
                <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                  + Adicionar Variante Pessoal
                </span>
              </div>
              <span className="font-mono text-[11px] tabular-nums text-zinc-500">
                {customVariants.length} salva
                {customVariants.length === 1 ? "" : "s"}
              </span>
            </div>

            {customVariants.length > 0 && (
              <div className="mb-3.5 space-y-2">
                {customVariants.map((v) => {
                  const isSelected = algInput.trim() === v.alg.trim();
                  return (
                    <div
                      key={v.id}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 transition ${
                        isSelected
                          ? "border-emerald-400/60 bg-emerald-500/10"
                          : "border-zinc-800 bg-zinc-950/70 hover:border-zinc-700"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectVariant(v.alg)}
                        className="min-w-0 flex-1 cursor-pointer text-left"
                      >
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-200">
                            {v.label}
                          </span>
                          <span className="font-mono text-[11px] tabular-nums text-zinc-500">
                            {countMoves(v.alg)}m
                          </span>
                          {isSelected && (
                            <span className="text-[10px] font-bold text-emerald-400">
                              ● Ativa
                            </span>
                          )}
                        </div>
                        <div className="mt-1 break-words font-mono text-xs text-amber-200">
                          {v.alg}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteCustomVariant(cfopCase.id, v.id)}
                        aria-label={`Excluir variante ${v.label}`}
                        title="Remover variante"
                        className="shrink-0 cursor-pointer rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-500 transition hover:border-rose-500/40 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            <form onSubmit={handleSaveNewVariant} className="space-y-2">
              <div className="grid gap-2 sm:grid-cols-3">
                <input
                  type="text"
                  value={variantLabel}
                  onChange={(e) => setVariantLabel(e.target.value)}
                  placeholder="Rótulo (ex: Sem regrip)"
                  className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-amber-400 focus:outline-none"
                />
                <input
                  type="text"
                  value={variantAlg}
                  onChange={(e) => {
                    setVariantAlg(e.target.value);
                    setVariantError(null);
                  }}
                  placeholder="Sequência (ex: R U2 R' U' R U' R')"
                  className="sm:col-span-2 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-xs text-amber-200 placeholder-zinc-600 focus:border-amber-400 focus:outline-none"
                />
              </div>
              {variantError && (
                <p className="text-[11px] font-medium text-rose-400">
                  {variantError}
                </p>
              )}
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/25"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Salvar Variante
                </button>
              </div>
            </form>
          </section>

          {/* Inverse Setup Scramble */}
          <section className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <RotateCcw className="h-3.5 w-3.5 text-sky-400" />
                <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                  Scramble Inverso (Setup no Cubo Físico)
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(setupScramble, "setup")}
                className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-xs font-medium text-zinc-300 transition hover:border-zinc-600 hover:text-white"
              >
                {copiedField === "setup" ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    Copiado
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copiar Setup
                  </>
                )}
              </button>
            </div>
            <p className="rounded-lg border border-zinc-800/80 bg-zinc-950 px-3 py-2.5 font-mono text-sm text-sky-300">
              {setupScramble || "—"}
            </p>
            <p className="mt-1.5 text-[11px] text-zinc-500">
              Aplique esta sequência com o cubo resolvido (amarelo em cima) para
              montar exatamente {cfopCase.code}.
            </p>
          </section>

          {/* Fingertrick / Grip Notes */}
          <section>
            <label
              htmlFor="case-notes"
              className="mb-2 block text-xs font-semibold uppercase tracking-wider text-zinc-400"
            >
              Notas de Grip, Fingertricks, Regrips & AUF
            </label>
            <textarea
              id="case-notes"
              rows={4}
              value={notesInput}
              onChange={(e) => handleNotesChange(e.target.value)}
              placeholder="Anote posição dos polegares, double-flicks, regrips a evitar e reconhecimento de AUF..."
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-3 text-sm text-zinc-200 placeholder-zinc-600 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
            />
          </section>

          {/* Case Drill Stats */}
          <section className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Estatísticas de Treino do Caso
              </span>
              {cfopCase.drillStats.attempts > 0 && (
                <button
                  type="button"
                  onClick={() => onResetStats(cfopCase.id)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-300 transition hover:bg-rose-500/20"
                >
                  <Trash2 className="h-3 w-3" />
                  Resetar Estatísticas
                </button>
              )}
            </div>
            <div className="grid grid-cols-3 gap-3 tabular-nums">
              <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-3 text-center">
                <div className="text-[11px] text-zinc-500">Tentativas</div>
                <div className="mt-0.5 font-mono text-lg font-bold text-zinc-100">
                  {cfopCase.drillStats.attempts}
                </div>
              </div>
              <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-3 text-center">
                <div className="text-[11px] text-zinc-500">Melhor</div>
                <div className="mt-0.5 font-mono text-lg font-bold text-emerald-400">
                  {formatTimeMs(cfopCase.drillStats.bestMs)}
                </div>
              </div>
              <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-3 text-center">
                <div className="text-[11px] text-zinc-500">Média</div>
                <div className="mt-0.5 font-mono text-lg font-bold text-amber-300">
                  {formatTimeMs(cfopCase.drillStats.avgMs)}
                </div>
              </div>
            </div>
          </section>

          {/* Delete Custom Case (Inline Confirmation) */}
          {cfopCase.isCustomCase && (
            <section className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-4">
              {!confirmingDeleteCase ? (
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-rose-200">
                      Remover Caso Customizado
                    </div>
                    <div className="text-[11px] text-zinc-400">
                      Remove permanentemente este algoritmo personalizado do seu
                      Grimório.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setConfirmingDeleteCase(true)}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-200 transition hover:bg-rose-500/25"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Excluir Caso
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-rose-200">
                    Confirmar exclusão de {cfopCase.code}?
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmingDeleteCase(false)}
                      className="cursor-pointer rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:text-white"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteCustomCase(cfopCase.id);
                        onClose();
                      }}
                      className="cursor-pointer rounded-lg bg-rose-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-400"
                    >
                      Confirmar Exclusão
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      </aside>
    </div>
  );
}
