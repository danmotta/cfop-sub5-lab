"use client";

import React, { useEffect, useId, useMemo, useState } from "react";
import {
  Check,
  Copy,
  FileText,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import { getSuggestedTargetExecMs } from "@/lib/caseMastery";
import { countMoves, formatTimeMs } from "@/lib/cubeUtils";
import {
  invertPuzzleAlgorithm,
  isCatalogPuzzleId,
  validatePuzzleNotation,
} from "@/lib/customPuzzleUtils";
import {
  findLegacyCaseIdForScdb,
  resolveScdbCaseState,
} from "@/lib/speedcubedbCatalog";
import type {
  CaseStatus,
  CfopCase,
  CustomPuzzleId,
  ScdbCase,
  ScdbCaseOverride,
  TargetProfileId,
} from "@/types/cfop";
import { MultiPuzzleDiagram } from "./MultiPuzzleDiagram";
import { StatusPills } from "./StatusPill";

interface ScdbCaseDrawerProps {
  scdbCase: ScdbCase | null;
  overrides: Record<string, ScdbCaseOverride>;
  legacyCasesById: Map<string, CfopCase>;
  onClose: () => void;
  onUpdateOverride: (
    caseId: string,
    patch: Partial<ScdbCaseOverride>,
    legacyCaseId?: string | null
  ) => void;
  onAddVariant: (
    caseId: string,
    label: string,
    alg: string,
    activate?: boolean,
    legacyCaseId?: string | null
  ) => void;
  onDeleteVariant: (
    caseId: string,
    variantId: string,
    legacyCaseId?: string | null
  ) => void;
  onResetStats: (caseId: string, legacyCaseId?: string | null) => void;
  suggestedProfileId?: TargetProfileId | null;
  onSetTargetExecMs?: (
    caseId: string,
    targetExecMs: number | undefined,
    legacyCaseId?: string | null
  ) => void;
}

type LeftTab = "community" | "personal" | "notes";

export function ScdbCaseDrawer({
  scdbCase,
  overrides,
  legacyCasesById,
  onClose,
  onUpdateOverride,
  onAddVariant,
  onDeleteVariant,
  onResetStats,
  suggestedProfileId,
  onSetTargetExecMs,
}: ScdbCaseDrawerProps) {
  const titleId = useId();

  const legacyId = useMemo(
    () => (scdbCase ? findLegacyCaseIdForScdb(scdbCase) : null),
    [scdbCase]
  );

  const resolved = useMemo(() => {
    if (!scdbCase) return null;
    return resolveScdbCaseState(scdbCase, overrides, legacyCasesById);
  }, [scdbCase, overrides, legacyCasesById]);

  const [algInput, setAlgInput] = useState(resolved?.selectedAlg ?? "");
  const [notesInput, setNotesInput] = useState(resolved?.notes ?? "");
  const [activeOriIndex, setActiveOriIndex] = useState(0);
  const [activeTab, setActiveTab] = useState<LeftTab>("community");
  const [copiedField, setCopiedField] = useState<"alg" | "setup" | null>(null);
  const [variantLabel, setVariantLabel] = useState("");
  const [variantAlg, setVariantAlg] = useState("");
  const [variantError, setVariantError] = useState<string | null>(null);

  const stageForTarget =
    resolved?.legacyCase?.stage ??
    (scdbCase?.setId ?? "DEFAULT");
  const suggestedTargetMs = getSuggestedTargetExecMs(
    stageForTarget,
    suggestedProfileId
  );
  const hasCustomTarget =
    typeof resolved?.drillStats.targetExecMs === "number" &&
    resolved.drillStats.targetExecMs > 0;
  const effectiveTargetMs =
    resolved?.drillStats.targetExecMs ?? suggestedTargetMs;
  const [targetSecInput, setTargetSecInput] = useState(() =>
    (effectiveTargetMs / 1000).toFixed(1)
  );

  useEffect(() => {
    if (!scdbCase) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [scdbCase, onClose]);

  if (!scdbCase || !resolved) return null;

  const puzzleId: CustomPuzzleId = isCatalogPuzzleId(scdbCase.model)
    ? scdbCase.model
    : "OTHER";

  const currentAlg = algInput || resolved.selectedAlg;
  const setupText =
    scdbCase.setup || invertPuzzleAlgorithm(puzzleId, currentAlg);
  const moveCount = validatePuzzleNotation(puzzleId, currentAlg).moveCount;
  const orientations = scdbCase.orientations ?? [];
  const activeOri = orientations[activeOriIndex] ?? orientations[0];
  const communityAlgs =
    activeOri?.algs ?? (scdbCase.standardAlg ? [scdbCase.standardAlg] : []);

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

  const handleSelectAlg = (nextAlg: string) => {
    setAlgInput(nextAlg);
    onUpdateOverride(scdbCase.id, { selectedAlg: nextAlg }, legacyId);
  };

  const handleStatusChange = (status: CaseStatus) => {
    onUpdateOverride(scdbCase.id, { status }, legacyId);
  };

  const handleNotesChange = (value: string) => {
    setNotesInput(value);
    onUpdateOverride(scdbCase.id, { notes: value }, legacyId);
  };

  const handleSaveVariant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!variantAlg.trim()) {
      setVariantError("Digite a sequência de movimentos da variante.");
      return;
    }
    if (puzzleId !== "OTHER") {
      const check = validatePuzzleNotation(puzzleId, variantAlg);
      if (!check.valid) {
        setVariantError(`Notação inválida: ${check.invalidTokens.join(", ")}`);
        return;
      }
    }
    const cleanAlg = variantAlg.trim();
    const cleanLabel =
      variantLabel.trim() || `Variante ${resolved.customVariants.length + 1}`;
    onAddVariant(scdbCase.id, cleanLabel, cleanAlg, true, legacyId);
    setAlgInput(cleanAlg);
    setVariantLabel("");
    setVariantAlg("");
    setVariantError(null);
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
        {/* Top Compact Bar: Identity + Status + Close */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/90 px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id={titleId}
              className="text-xl font-bold tracking-tight text-zinc-50"
            >
              {scdbCase.code}
            </h2>
            <span className="rounded border border-sky-400/30 bg-sky-400/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-sky-300">
              {scdbCase.model}
            </span>
            <span className="rounded border border-amber-400/30 bg-amber-400/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-300">
              {scdbCase.setId}
            </span>
            {scdbCase.subgroup && (
              <span className="text-xs font-medium text-zinc-400">
                · {scdbCase.subgroup}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <StatusPills
              value={resolved.status}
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

        {/* Main 2-Column Split (No outer scroll on desktop!) */}
        <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-12 lg:overflow-hidden">
          {/* LEFT COLUMN: Active Alg + Setup (fixed) + Compact Tabs */}
          <div className="flex min-h-0 flex-col gap-3.5 border-b border-zinc-800/80 p-5 lg:col-span-7 lg:border-b-0 lg:border-r">
            {/* Active Algorithm */}
            <section className="shrink-0">
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="scdb-alg-input"
                  className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400"
                >
                  Algoritmo Ativo
                </label>
                <button
                  type="button"
                  onClick={() => handleCopy(currentAlg, "alg")}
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
                id="scdb-alg-input"
                type="text"
                value={algInput}
                onChange={(e) => handleSelectAlg(e.target.value)}
                className="w-full rounded-xl border border-zinc-700/80 bg-zinc-950 px-3.5 py-2.5 font-mono text-sm font-medium text-amber-200 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
              />
            </section>

            {/* Setup */}
            {setupText && (
              <section className="shrink-0 rounded-xl border border-zinc-800/90 bg-zinc-900/50 px-3.5 py-2.5">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    <RotateCcw className="h-3 w-3 text-sky-400" />
                    Setup do Caso
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(setupText, "setup")}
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
                  {setupText}
                </p>
              </section>
            )}

            {/* Compact Tab Bar */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 pb-2">
              <div className="inline-flex gap-1 rounded-xl border border-zinc-800 bg-zinc-950 p-1">
                <button
                  type="button"
                  onClick={() => setActiveTab("community")}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    activeTab === "community"
                      ? "bg-amber-400 text-zinc-950"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Comunidade ({communityAlgs.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("personal")}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    activeTab === "personal"
                      ? "bg-emerald-400 text-zinc-950"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  Pessoais ({resolved.customVariants.length})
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
              </div>

              {activeTab === "community" && orientations.length > 1 && (
                <div className="inline-flex flex-wrap gap-1 rounded-lg border border-zinc-800 bg-zinc-900 p-0.5">
                  {orientations.map((ori, idx) => (
                    <button
                      key={ori.index}
                      type="button"
                      onClick={() => setActiveOriIndex(idx)}
                      className={`cursor-pointer rounded-md px-2 py-0.5 text-[11px] font-semibold transition ${
                        idx === activeOriIndex
                          ? "bg-amber-400 text-zinc-950"
                          : "text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      {ori.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Tab Content (only this inner list scrolls when needed) */}
            <div className="min-h-0 flex-1 overflow-y-auto pr-1">
              {activeTab === "community" && (
                <div className="space-y-1.5">
                  {communityAlgs.length === 0 ? (
                    <p className="py-6 text-center text-xs text-zinc-500">
                      Nenhuma variante da comunidade disponível.
                    </p>
                  ) : (
                    communityAlgs.map((variant, index) => {
                      const isSelected = currentAlg.trim() === variant.trim();
                      return (
                        <button
                          key={`${activeOriIndex}-${variant}`}
                          type="button"
                          onClick={() => handleSelectAlg(variant)}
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
                    })
                  )}
                </div>
              )}

              {activeTab === "personal" && (
                <div className="flex h-full flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    {resolved.customVariants.length === 0 ? (
                      <p className="py-4 text-center text-xs text-zinc-500">
                        Nenhuma variante pessoal salva ainda. Adicione abaixo.
                      </p>
                    ) : (
                      resolved.customVariants.map((v) => {
                        const isSelected = currentAlg.trim() === v.alg.trim();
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
                              onClick={() => handleSelectAlg(v.alg)}
                              className="min-w-0 flex-1 cursor-pointer text-left"
                            >
                              <div className="flex items-center gap-2">
                                <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-200">
                                  {v.label}
                                </span>
                                <span className="font-mono text-[11px] text-zinc-500">
                                  {countMoves(v.alg)}m
                                </span>
                              </div>
                              <div className="mt-1 break-words font-mono text-xs text-amber-200">
                                {v.alg}
                              </div>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onDeleteVariant(scdbCase.id, v.id, legacyId)
                              }
                              aria-label={`Remover variante ${v.label}`}
                              className="shrink-0 cursor-pointer rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-500 hover:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>

                  <form
                    onSubmit={handleSaveVariant}
                    className="space-y-2 rounded-xl border border-zinc-800/90 bg-zinc-900/40 p-3"
                  >
                    <div className="grid gap-2 sm:grid-cols-3">
                      <input
                        type="text"
                        value={variantLabel}
                        onChange={(e) => setVariantLabel(e.target.value)}
                        placeholder="Rótulo (ex: OH)"
                        className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 placeholder-zinc-600 focus:border-amber-400 focus:outline-none"
                      />
                      <input
                        type="text"
                        value={variantAlg}
                        onChange={(e) => {
                          setVariantAlg(e.target.value);
                          setVariantError(null);
                        }}
                        placeholder="Algoritmo personalizado..."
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
                  id="scdb-notes"
                  value={notesInput}
                  onChange={(e) => handleNotesChange(e.target.value)}
                  placeholder="Anote fingertricks, grip inicial, AUF ou dicas de reconhecimento..."
                  className="h-full min-h-[150px] w-full resize-none rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-3 text-sm text-zinc-200 placeholder-zinc-600 focus:border-amber-400 focus:outline-none"
                />
              )}
            </div>
          </div>

          {/* RIGHT COLUMN: Large Magnified Diagram + Quick Summary & Stats */}
          <div className="flex flex-col items-center justify-between gap-4 bg-zinc-950/60 p-5 lg:col-span-5">
            <div className="flex flex-1 flex-col items-center justify-center gap-3">
              <div className="rounded-3xl border border-zinc-800/90 bg-[#0d0d10] p-4 shadow-xl">
                <MultiPuzzleDiagram
                  visual={scdbCase.visual}
                  code={scdbCase.code}
                  model={scdbCase.model}
                  setId={scdbCase.setId}
                  setup={scdbCase.setup}
                  standardAlg={scdbCase.standardAlg}
                  pllArrows={resolved.legacyCase?.pllArrows}
                  size={248}
                />
              </div>
              <div className="text-center">
                <div className="text-sm font-bold text-zinc-100">
                  {scdbCase.code}{" "}
                  <span className="font-mono text-xs font-medium text-zinc-400">
                    · {moveCount}{" "}
                    {puzzleId === "SQ1" ? "slices" : "movimentos"}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-zinc-500">
                  Visualização ampliada · SpeedCubeDB
                </p>
              </div>
            </div>

            {/* Compact Drill Stats */}
            <div className="w-full rounded-xl border border-zinc-800/90 bg-zinc-900/40 p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Estatísticas de Treino
                </span>
                {resolved.drillStats.attempts > 0 && (
                  <button
                    type="button"
                    onClick={() => onResetStats(scdbCase.id, legacyId)}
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
                    {resolved.drillStats.attempts}
                  </div>
                </div>
                <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-2 text-center">
                  <div className="text-[10px] text-zinc-500">Melhor</div>
                  <div className="font-mono text-sm font-bold text-emerald-400">
                    {formatTimeMs(resolved.drillStats.bestMs)}
                  </div>
                </div>
                <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-2 text-center">
                  <div className="text-[10px] text-zinc-500">Média</div>
                  <div className="font-mono text-sm font-bold text-amber-300">
                    {formatTimeMs(resolved.drillStats.avgMs)}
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
                        onSetTargetExecMs(
                          scdbCase.id,
                          Math.round(val * 1000),
                          legacyId
                        );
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
                        onSetTargetExecMs(scdbCase.id, undefined, legacyId);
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
