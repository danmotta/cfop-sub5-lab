"use client";

import React, { useEffect, useId, useMemo, useState } from "react";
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
import { countMoves, formatTimeMs, invertAlgorithm, validateCubeNotation } from "@/lib/cubeUtils";
import {
  findLegacyCaseIdForScdb,
  resolveScdbCaseState,
} from "@/lib/speedcubedbCatalog";
import type {
  CaseStatus,
  CfopCase,
  ScdbCase,
  ScdbCaseOverride,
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
}

export function ScdbCaseDrawer({
  scdbCase,
  overrides,
  legacyCasesById,
  onClose,
  onUpdateOverride,
  onAddVariant,
  onDeleteVariant,
  onResetStats,
}: ScdbCaseDrawerProps) {
  const titleId = useId();
  const [algInput, setAlgInput] = useState("");
  const [notesInput, setNotesInput] = useState("");
  const [activeOriIndex, setActiveOriIndex] = useState(0);
  const [copiedField, setCopiedField] = useState<"alg" | "setup" | null>(null);
  const [variantLabel, setVariantLabel] = useState("");
  const [variantAlg, setVariantAlg] = useState("");
  const [variantError, setVariantError] = useState<string | null>(null);

  const legacyId = useMemo(
    () => (scdbCase ? findLegacyCaseIdForScdb(scdbCase) : null),
    [scdbCase]
  );

  const resolved = useMemo(() => {
    if (!scdbCase) return null;
    return resolveScdbCaseState(scdbCase, overrides, legacyCasesById);
  }, [scdbCase, overrides, legacyCasesById]);

  useEffect(() => {
    if (scdbCase && resolved) {
      setAlgInput(resolved.selectedAlg);
      setNotesInput(resolved.notes);
      setActiveOriIndex(0);
      setVariantLabel("");
      setVariantAlg("");
      setVariantError(null);
    }
  }, [scdbCase?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!scdbCase) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [scdbCase, onClose]);

  if (!scdbCase || !resolved) return null;

  const currentAlg = algInput || resolved.selectedAlg;
  const setupText =
    scdbCase.setup ||
    (scdbCase.model === "3x3" || scdbCase.model === "2x2"
      ? invertAlgorithm(currentAlg)
      : "");
  const moveCount = countMoves(currentAlg);
  const orientations = scdbCase.orientations ?? [];
  const activeOri = orientations[activeOriIndex] ?? orientations[0];
  const communityAlgs = activeOri?.algs ?? (scdbCase.standardAlg ? [scdbCase.standardAlg] : []);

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
    if (scdbCase.model === "3x3" || scdbCase.model === "2x2") {
      const check = validateCubeNotation(variantAlg);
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
            <MultiPuzzleDiagram
              visual={scdbCase.visual}
              code={scdbCase.code}
              model={scdbCase.model}
              setId={scdbCase.setId}
              setup={scdbCase.setup}
              standardAlg={scdbCase.standardAlg}
              pllArrows={resolved.legacyCase?.pllArrows}
              size={92}
            />
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded border border-sky-400/30 bg-sky-400/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-sky-300">
                  {scdbCase.model}
                </span>
                <span className="rounded border border-amber-400/30 bg-amber-400/15 px-2 py-0.5 font-mono text-xs font-semibold text-amber-300">
                  {scdbCase.setId}
                </span>
                <span className="text-xs font-medium text-zinc-400">
                  {scdbCase.subgroup}
                </span>
              </div>
              <h2
                id={titleId}
                className="mt-1 text-2xl font-bold tracking-tight text-zinc-50"
              >
                {scdbCase.code}
              </h2>
              <p className="mt-0.5 text-xs tabular-nums text-zinc-400">
                {moveCount} movimentos · SpeedCubeDB Import
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-zinc-800 bg-zinc-900 p-2 text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-100"
            aria-label="Fechar drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          <section>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Status de Domínio (Confirmação Manual)
            </label>
            <StatusPills
              value={resolved.status}
              onChange={handleStatusChange}
            />
          </section>

          <section>
            <div className="mb-2 flex items-center justify-between">
              <label
                htmlFor="scdb-alg-input"
                className="text-xs font-semibold uppercase tracking-wider text-zinc-400"
              >
                Algoritmo Ativo
              </label>
              <button
                type="button"
                onClick={() => handleCopy(currentAlg, "alg")}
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
              id="scdb-alg-input"
              type="text"
              value={algInput}
              onChange={(e) => handleSelectAlg(e.target.value)}
              className="w-full rounded-xl border border-zinc-700/80 bg-zinc-950 px-4 py-3 font-mono text-sm font-medium text-amber-200 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
            />
          </section>

          {/* Community SpeedCubeDB variants + Orientation Tabs */}
          {orientations.length > 0 && (
            <section>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    Algoritmos SpeedCubeDB ({communityAlgs.length})
                  </span>
                </div>
                {orientations.length > 1 && (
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

              <div className="space-y-2">
                {communityAlgs.map((variant, index) => {
                  const isSelected = currentAlg.trim() === variant.trim();
                  return (
                    <button
                      key={`${activeOriIndex}-${variant}`}
                      type="button"
                      onClick={() => handleSelectAlg(variant)}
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

          {/* Personal Variants */}
          <section className="rounded-xl border border-zinc-800/90 bg-zinc-900/40 p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <UserCheck className="h-3.5 w-3.5 text-emerald-400" />
                <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                  + Variantes Pessoais
                </span>
              </div>
              <span className="font-mono text-[11px] tabular-nums text-zinc-500">
                {resolved.customVariants.length} salva(s)
              </span>
            </div>

            {resolved.customVariants.length > 0 && (
              <div className="mb-3 space-y-2">
                {resolved.customVariants.map((v) => {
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
                })}
              </div>
            )}

            <form onSubmit={handleSaveVariant} className="space-y-2">
              <div className="grid gap-2 sm:grid-cols-3">
                <input
                  type="text"
                  value={variantLabel}
                  onChange={(e) => setVariantLabel(e.target.value)}
                  placeholder="Rótulo (ex: OH)"
                  className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-amber-400 focus:outline-none"
                />
                <input
                  type="text"
                  value={variantAlg}
                  onChange={(e) => {
                    setVariantAlg(e.target.value);
                    setVariantError(null);
                  }}
                  placeholder="Algoritmo personalizado..."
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

          {/* Setup */}
          {setupText && (
            <section className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <RotateCcw className="h-3.5 w-3.5 text-sky-400" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                    Setup do Caso
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(setupText, "setup")}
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
                {setupText}
              </p>
            </section>
          )}

          {/* Notes */}
          <section>
            <label
              htmlFor="scdb-notes"
              className="mb-2 block text-xs font-semibold uppercase tracking-wider text-zinc-400"
            >
              Notas de Grip, Fingertricks & Reconhecimento
            </label>
            <textarea
              id="scdb-notes"
              rows={3}
              value={notesInput}
              onChange={(e) => handleNotesChange(e.target.value)}
              placeholder="Anote fingertricks, AUF, ou dicas de reconhecimento..."
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-3 text-sm text-zinc-200 placeholder-zinc-600 focus:border-amber-400 focus:outline-none"
            />
          </section>

          {/* Drill Stats */}
          <section className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Estatísticas de Treino
              </span>
              {resolved.drillStats.attempts > 0 && (
                <button
                  type="button"
                  onClick={() => onResetStats(scdbCase.id, legacyId)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
                >
                  <Trash2 className="h-3 w-3" />
                  Resetar
                </button>
              )}
            </div>
            <div className="grid grid-cols-3 gap-3 tabular-nums">
              <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-3 text-center">
                <div className="text-[11px] text-zinc-500">Tentativas</div>
                <div className="mt-0.5 font-mono text-lg font-bold text-zinc-100">
                  {resolved.drillStats.attempts}
                </div>
              </div>
              <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-3 text-center">
                <div className="text-[11px] text-zinc-500">Melhor</div>
                <div className="mt-0.5 font-mono text-lg font-bold text-emerald-400">
                  {formatTimeMs(resolved.drillStats.bestMs)}
                </div>
              </div>
              <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-3 text-center">
                <div className="text-[11px] text-zinc-500">Média</div>
                <div className="mt-0.5 font-mono text-lg font-bold text-amber-300">
                  {formatTimeMs(resolved.drillStats.avgMs)}
                </div>
              </div>
            </div>
          </section>
        </div>
      </aside>
    </div>
  );
}
