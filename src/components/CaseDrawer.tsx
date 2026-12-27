"use client";

import React, { useEffect, useId, useState } from "react";
import {
  Check,
  Copy,
  FileText,
  Paintbrush,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Type,
  UserCheck,
  X,
} from "lucide-react";
import type {
  CaseStatus,
  CfopCase,
  CustomPuzzleId,
  ScdbVisual,
  TargetProfileId,
} from "@/types/cfop";
import { getSuggestedTargetExecMs } from "@/lib/caseMastery";
import { countMoves, formatTimeMs } from "@/lib/cubeUtils";
import {
  buildCustomPuzzleVisual,
  createDefaultEditableVisual,
  CUSTOM_PUZZLE_BY_ID,
  CUSTOM_PUZZLE_OPTIONS,
  getPuzzleShortLabel,
  getStagePresetsForPuzzle,
  invertPuzzleAlgorithm,
  resolveCasePuzzle,
  validatePuzzleNotation,
} from "@/lib/customPuzzleUtils";
import { CaseDiagram } from "./CaseDiagram";
import { InteractivePuzzleDiagramEditor } from "./diagrams/InteractivePuzzleDiagramEditor";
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
        | "customVisual"
      >
    >
  ) => void;
  onResetStats: (caseId: string) => void;
  suggestedProfileId?: TargetProfileId | null;
  onSetTargetExecMs?: (caseId: string, targetExecMs: number | undefined) => void;
  onAddCustomVariant: (
    caseId: string,
    label: string,
    alg: string,
    activate?: boolean
  ) => void;
  onDeleteCustomVariant: (caseId: string, variantId: string) => void;
  onDeleteCustomCase: (caseId: string) => void;
}

type DrawerTab = "variants" | "notes" | "edit";

export function CaseDrawer({
  cfopCase,
  onClose,
  onUpdate,
  onResetStats,
  suggestedProfileId,
  onSetTargetExecMs,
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
  const [activeTab, setActiveTab] = useState<DrawerTab>("variants");
  const [copiedField, setCopiedField] = useState<"alg" | "setup" | null>(null);

  // New personal variant form
  const [variantLabel, setVariantLabel] = useState("");
  const [variantAlg, setVariantAlg] = useState("");
  const [variantError, setVariantError] = useState<string | null>(null);

  // Inline 2-step delete confirmation for custom cases
  const [confirmingDeleteCase, setConfirmingDeleteCase] = useState(false);

  const suggestedTargetMs = cfopCase
    ? getSuggestedTargetExecMs(cfopCase.stage, suggestedProfileId)
    : 2400;
  const effectiveTargetMs = cfopCase?.drillStats.targetExecMs ?? suggestedTargetMs;
  const hasCustomTarget =
    typeof cfopCase?.drillStats.targetExecMs === "number" &&
    cfopCase.drillStats.targetExecMs > 0;
  const [targetSecInput, setTargetSecInput] = useState(() =>
    (effectiveTargetMs / 1000).toFixed(1)
  );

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

  const currentDiagramMode: "draw" | "auto" | "none" = cfopCase.hideDiagram
    ? "none"
    : cfopCase.customVisual && cfopCase.customVisual.kind !== "badge"
      ? "draw"
      : cfopCase.autoDiagram || puzzle !== "3x3"
        ? "auto"
        : "draw";

  const editableVisual: ScdbVisual =
    cfopCase.customVisual && cfopCase.customVisual.kind !== "badge"
      ? cfopCase.customVisual
      : activeNotation.valid && puzzle !== "OTHER"
        ? buildCustomPuzzleVisual(puzzle, activeAlgStr).visual
        : createDefaultEditableVisual(puzzle);

  const handleCopy = async (text: string, field: "alg" | "setup") => {
    if (!text) return;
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

  const handleDiagramModeChange = (mode: "draw" | "auto" | "none") => {
    if (mode === "none") {
      onUpdate(cfopCase.id, { hideDiagram: true, autoDiagram: false });
    } else if (mode === "auto") {
      onUpdate(cfopCase.id, {
        hideDiagram: false,
        autoDiagram: true,
        customVisual: undefined,
      });
    } else {
      const nextVis =
        cfopCase.customVisual && cfopCase.customVisual.kind !== "badge"
          ? cfopCase.customVisual
          : activeNotation.valid && puzzle !== "OTHER"
            ? buildCustomPuzzleVisual(puzzle, activeAlgStr).visual
            : createDefaultEditableVisual(puzzle);
      onUpdate(cfopCase.id, {
        hideDiagram: false,
        autoDiagram: false,
        customVisual: nextVis,
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-5 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-[#0d0d10] shadow-2xl lg:h-[min(86vh,680px)]"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        {/* Top Compact Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/90 px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id={titleId}
              className="text-xl font-bold tracking-tight text-zinc-50"
            >
              {cfopCase.code}
            </h2>
            <span className="rounded border border-sky-400/35 bg-sky-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-sky-200">
              {puzzleShort}
            </span>
            <span className="rounded border border-amber-400/30 bg-amber-400/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-300">
              {cfopCase.stage}
            </span>
            {cfopCase.isCustomCase && (
              <span className="rounded border border-violet-400/35 bg-violet-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-violet-300">
                Custom
              </span>
            )}
            {cfopCase.category && (
              <span className="text-xs font-medium text-zinc-400">
                · {cfopCase.category}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <StatusPills
              value={cfopCase.status}
              onChange={handleStatusChange}
              compact
            />
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-100"
              aria-label="Fechar janela"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Main 2-Column Split */}
        <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-12 lg:overflow-hidden">
          {/* LEFT COLUMN: Fixed Alg + Setup + Compact Tabs */}
          <div className="flex min-h-0 flex-col gap-3.5 border-b border-zinc-800/80 p-5 lg:col-span-7 lg:border-b-0 lg:border-r">
            {/* Active Algorithm */}
            <section className="shrink-0">
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="custom-alg-input"
                  className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400"
                >
                  Algoritmo Ativo
                </label>
                <button
                  type="button"
                  onClick={() => handleCopy(algInput, "alg")}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-[11px] font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-white"
                >
                  {copiedField === "alg" ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-400" />
                      Copiado
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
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
                className="w-full rounded-xl border border-zinc-700/80 bg-zinc-950 px-3.5 py-2.5 font-mono text-sm font-medium text-amber-200 placeholder-zinc-600 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
              />
              {algInput.trim() && !activeNotation.valid && (
                <p className="mt-1 text-[11px] font-medium text-rose-400">
                  Notação inválida para {puzzleMeta.label}:{" "}
                  {activeNotation.invalidTokens.join(", ")}
                </p>
              )}
            </section>

            {/* Setup */}
            {setupScramble && (
              <section className="shrink-0 rounded-xl border border-zinc-800/90 bg-zinc-900/50 px-3.5 py-2.5">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    <RotateCcw className="h-3 w-3 text-sky-400" />
                    Setup Inverso
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(setupScramble, "setup")}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-zinc-700 bg-zinc-950 px-2 py-0.5 text-[11px] font-medium text-zinc-300 transition hover:border-zinc-600 hover:text-white"
                  >
                    {copiedField === "setup" ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" />
                        Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        Copiar Setup
                      </>
                    )}
                  </button>
                </div>
                <p className="break-words font-mono text-xs text-sky-300">
                  {setupScramble}
                </p>
              </section>
            )}

            {/* Compact Tab Bar */}
            <div className="flex shrink-0 flex-wrap items-center gap-1 border-b border-zinc-800/80 pb-2">
              <div className="inline-flex flex-wrap gap-1 rounded-xl border border-zinc-800 bg-zinc-950 p-1">
                <button
                  type="button"
                  onClick={() => setActiveTab("variants")}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    activeTab === "variants"
                      ? "bg-emerald-400 text-zinc-950"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  Variantes ({customVariants.length + cfopCase.popularAlgs.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("notes")}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    activeTab === "notes"
                      ? "bg-sky-400 text-zinc-950"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  <FileText className="h-3.5 w-3.5" />
                  Notas{notesInput.trim() ? " ●" : ""}
                </button>
                {cfopCase.isCustomCase && (
                  <button
                    type="button"
                    onClick={() => setActiveTab("edit")}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      activeTab === "edit"
                        ? "bg-amber-400 text-zinc-950"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    Editar Caso & Diagrama
                  </button>
                )}
              </div>
            </div>

            {/* Tab Content (internal scroll only) */}
            <div className="min-h-0 flex-1 overflow-y-auto pr-1">
              {activeTab === "variants" && (
                <div className="flex flex-col gap-3">
                  {cfopCase.popularAlgs.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                        <Sparkles className="h-3 w-3 text-amber-400" />
                        Populares
                      </div>
                      {cfopCase.popularAlgs.map((variant, index) => {
                        const isSelected =
                          algInput.trim() === variant.trim();
                        return (
                          <button
                            key={variant}
                            type="button"
                            onClick={() => handleSelectVariant(variant)}
                            className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left transition ${
                              isSelected
                                ? "border-amber-400/70 bg-amber-400/10 text-amber-100"
                                : "border-zinc-800 bg-zinc-900/60 text-zinc-300 hover:border-zinc-700 hover:bg-zinc-900"
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <span className="mr-2 font-sans text-[11px] font-semibold text-zinc-500">
                                #{index + 1}
                              </span>
                              <span className="break-words font-mono text-xs">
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
                  )}

                  {customVariants.length > 0 && (
                    <div className="space-y-1.5">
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
                                  {validatePuzzleNotation(puzzle, v.alg).moveCount}m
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
                              onClick={() =>
                                onDeleteCustomVariant(cfopCase.id, v.id)
                              }
                              aria-label={`Excluir variante ${v.label}`}
                              className="shrink-0 cursor-pointer rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-500 transition hover:border-rose-500/40 hover:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Add Personal Variant Form */}
                  <form
                    onSubmit={handleSaveNewVariant}
                    className="space-y-2 rounded-xl border border-zinc-800/90 bg-zinc-900/40 p-3"
                  >
                    <div className="grid gap-2 sm:grid-cols-3">
                      <input
                        type="text"
                        value={variantLabel}
                        onChange={(e) => setVariantLabel(e.target.value)}
                        placeholder="Rótulo (ex: OH, Back)"
                        className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 placeholder-zinc-600 focus:border-amber-400 focus:outline-none"
                      />
                      <input
                        type="text"
                        value={variantAlg}
                        onChange={(e) => {
                          setVariantAlg(e.target.value);
                          setVariantError(null);
                        }}
                        placeholder={puzzleMeta.algPlaceholder}
                        className="sm:col-span-2 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 font-mono text-xs text-amber-200 placeholder-zinc-600 focus:border-amber-400 focus:outline-none"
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
                </div>
              )}

              {activeTab === "notes" && (
                <textarea
                  id="case-notes-input"
                  value={notesInput}
                  onChange={(e) => handleNotesChange(e.target.value)}
                  placeholder="Grip inicial, dedo de push/flick, regrips a evitar, reconhecimento..."
                  className="h-full min-h-[150px] w-full resize-none rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-3 text-sm text-zinc-200 placeholder-zinc-600 focus:border-amber-400 focus:outline-none"
                />
              )}

              {activeTab === "edit" && cfopCase.isCustomCase && (
                <div className="space-y-3">
                  {/* Identity Fields */}
                  <div className="grid gap-2.5 sm:grid-cols-2">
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
                          const nextPresets =
                            getStagePresetsForPuzzle(nextPuzzle);
                          const nextStage = nextPresets.some(
                            (p) => p.id === stageInput
                          )
                            ? stageInput
                            : nextPresets[0]?.id ?? "CUSTOM";
                          setStageInput(nextStage);
                          onUpdate(cfopCase.id, {
                            puzzle: nextPuzzle,
                            customPuzzleName:
                              nextPuzzle === "OTHER"
                                ? customPuzzleNameInput.trim() || undefined
                                : undefined,
                            stage: nextStage,
                            hideDiagram: nextPuzzle === "OTHER",
                            autoDiagram: false,
                            customVisual:
                              nextPuzzle === "OTHER"
                                ? undefined
                                : createDefaultEditableVisual(nextPuzzle),
                          });
                        }}
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs font-medium text-zinc-100 focus:border-amber-400 focus:outline-none"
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
                            onUpdate(cfopCase.id, {
                              stage: e.target.value.trim(),
                            });
                          }
                        }}
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs font-medium text-zinc-100 focus:border-amber-400 focus:outline-none"
                      />
                    </div>

                    {puzzle === "OTHER" && (
                      <div className="sm:col-span-2">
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
                              customPuzzleName:
                                e.target.value.trim() || undefined,
                            });
                          }}
                          placeholder="Ex: FTO, Clock, Kilominx"
                          className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs font-medium text-zinc-100 placeholder-zinc-600 focus:border-amber-400 focus:outline-none"
                        />
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="drawer-custom-code"
                        className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-zinc-400"
                      >
                        Código / Nome
                      </label>
                      <input
                        id="drawer-custom-code"
                        type="text"
                        value={codeInput}
                        onChange={(e) => {
                          setCodeInput(e.target.value);
                          if (e.target.value.trim()) {
                            onUpdate(cfopCase.id, {
                              code: e.target.value.trim(),
                            });
                          }
                        }}
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs font-medium text-zinc-100 focus:border-amber-400 focus:outline-none"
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
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs font-medium text-zinc-100 focus:border-amber-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Interactive Diagram Editor */}
                  {puzzle !== "OTHER" && (
                    <div className="rounded-xl border border-zinc-800/90 bg-zinc-900/40 p-3">
                      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-300">
                          Diagrama ({puzzleShort})
                        </span>
                        <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-950 p-0.5">
                          <button
                            type="button"
                            onClick={() => handleDiagramModeChange("draw")}
                            className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold transition ${
                              currentDiagramMode === "draw"
                                ? "bg-amber-400 text-zinc-950"
                                : "text-zinc-400 hover:text-zinc-200"
                            }`}
                          >
                            <Paintbrush className="h-3 w-3" />
                            Clicável
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDiagramModeChange("auto")}
                            className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold transition ${
                              currentDiagramMode === "auto"
                                ? "bg-amber-400 text-zinc-950"
                                : "text-zinc-400 hover:text-zinc-200"
                            }`}
                          >
                            <Sparkles className="h-3 w-3" />
                            Automático
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDiagramModeChange("none")}
                            className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold transition ${
                              currentDiagramMode === "none"
                                ? "bg-amber-400 text-zinc-950"
                                : "text-zinc-400 hover:text-zinc-200"
                            }`}
                          >
                            <Type className="h-3 w-3" />
                            Sem
                          </button>
                        </div>
                      </div>

                      {currentDiagramMode === "draw" && (
                        <InteractivePuzzleDiagramEditor
                          puzzle={puzzle}
                          visual={editableVisual}
                          onChange={(nextVisual) =>
                            onUpdate(cfopCase.id, {
                              hideDiagram: false,
                              autoDiagram: false,
                              customVisual: nextVisual,
                            })
                          }
                          onFillFromAlg={() => {
                            if (!activeNotation.valid) return;
                            const built = buildCustomPuzzleVisual(
                              puzzle,
                              activeAlgStr
                            );
                            if (built.visual.kind !== "badge") {
                              onUpdate(cfopCase.id, {
                                hideDiagram: false,
                                autoDiagram: false,
                                customVisual: built.visual,
                              });
                            }
                          }}
                          canFillFromAlg={activeNotation.valid}
                          size={146}
                        />
                      )}
                    </div>
                  )}

                  {/* Delete Custom Case */}
                  <div className="flex items-center justify-end border-t border-zinc-800/80 pt-2">
                    {!confirmingDeleteCase ? (
                      <button
                        type="button"
                        onClick={() => setConfirmingDeleteCase(true)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Excluir Caso
                      </button>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-rose-300">
                          Confirmar exclusão?
                        </span>
                        <button
                          type="button"
                          onClick={() => setConfirmingDeleteCase(false)}
                          className="cursor-pointer rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-300"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteCustomCase(cfopCase.id);
                            onClose();
                          }}
                          className="cursor-pointer rounded-lg bg-rose-500 px-3 py-1 text-xs font-bold text-white hover:bg-rose-400"
                        >
                          Sim, excluir
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN: Large Magnified Diagram + Summary & Stats */}
          <div className="flex flex-col items-center justify-between gap-4 bg-zinc-950/60 p-5 lg:col-span-5">
            <div className="flex flex-1 flex-col items-center justify-center gap-3">
              <div className="rounded-3xl border border-zinc-800/90 bg-[#0d0d10] p-4 shadow-xl">
                <CaseDiagram cfopCase={cfopCase} size={248} />
              </div>
              <div className="text-center">
                <div className="text-sm font-bold text-zinc-100">
                  {cfopCase.code}{" "}
                  <span className="font-mono text-xs font-medium text-zinc-400">
                    · {moveCount}{" "}
                    {puzzle === "SQ1"
                      ? "slices"
                      : puzzle === "OTHER"
                        ? "tokens"
                        : "movimentos"}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-zinc-500">
                  Visualização ampliada · Salvo automaticamente
                </p>
              </div>
            </div>

            {/* Compact Drill Stats */}
            <div className="w-full rounded-xl border border-zinc-800/90 bg-zinc-900/40 p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Estatísticas de Treino
                </span>
                {cfopCase.drillStats.attempts > 0 && (
                  <button
                    type="button"
                    onClick={() => onResetStats(cfopCase.id)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[11px] font-medium text-rose-300 hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-3 w-3" />
                    Resetar
                  </button>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2 tabular-nums">
                <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-2 text-center">
                  <div className="text-[10px] text-zinc-500">Tentativas</div>
                  <div className="font-mono text-sm font-bold text-zinc-100">
                    {cfopCase.drillStats.attempts}
                  </div>
                </div>
                <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-2 text-center">
                  <div className="text-[10px] text-zinc-500">Melhor</div>
                  <div className="font-mono text-sm font-bold text-emerald-400">
                    {formatTimeMs(cfopCase.drillStats.bestMs)}
                  </div>
                </div>
                <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-2 text-center">
                  <div className="text-[10px] text-zinc-500">Média</div>
                  <div className="font-mono text-sm font-bold text-amber-300">
                    {formatTimeMs(cfopCase.drillStats.avgMs)}
                  </div>
                </div>
              </div>
              {onSetTargetExecMs && (
                <div className="mt-2.5 flex flex-wrap items-end gap-2 border-t border-zinc-800/80 pt-2.5">
                  <label className="min-w-[140px] flex-1 text-[10px] font-medium text-zinc-400">
                    {hasCustomTarget
                      ? "Meta personalizada p/ Dominado (s)"
                      : `Meta sugerida (${(suggestedProfileId ?? "sub15").toUpperCase().replace("SUB", "Sub-")})`}
                    <input
                      type="number"
                      step="0.1"
                      min="0.3"
                      max="30"
                      value={targetSecInput}
                      onChange={(e) => setTargetSecInput(e.target.value)}
                      className="mt-1 min-h-11 lg:min-h-8 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 font-mono text-base lg:text-xs tabular-nums text-zinc-100 focus:border-amber-400 focus:outline-none"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const val = Number(targetSecInput.replace(",", "."));
                      if (Number.isFinite(val) && val >= 0.3 && val <= 30) {
                        onSetTargetExecMs(cfopCase.id, Math.round(val * 1000));
                      }
                    }}
                    className="inline-flex min-h-11 lg:min-h-8 cursor-pointer items-center rounded-lg border border-amber-400/50 bg-amber-400/15 px-3 text-xs font-bold text-amber-200 hover:bg-amber-400/25"
                  >
                    Salvar
                  </button>
                  {hasCustomTarget && (
                    <button
                      type="button"
                      onClick={() => {
                        onSetTargetExecMs(cfopCase.id, undefined);
                        setTargetSecInput((suggestedTargetMs / 1000).toFixed(1));
                      }}
                      className="inline-flex min-h-11 lg:min-h-8 cursor-pointer items-center rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 text-[11px] font-semibold text-zinc-300 hover:text-white"
                    >
                      Usar sugerida
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
