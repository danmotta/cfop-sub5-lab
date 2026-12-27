"use client";

import React, { useEffect, useId, useState } from "react";
import {
  Check,
  Copy,
  Lightbulb,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Undo2,
  UserCheck,
  X,
} from "lucide-react";
import { getSuggestedTargetExecMs } from "@/lib/caseMastery";
import { countMoves, formatTimeMs, validateCubeNotation } from "@/lib/cubeUtils";
import {
  adaptAlgToSlot,
  getActiveAlgForSlot,
  getF2lSetupScramble,
} from "@/lib/f2lUtils";
import type {
  CaseStatus,
  F2lCase,
  F2lSlot,
  TargetProfileId,
} from "@/types/cfop";
import { F2lIsometricDiagram } from "./F2lIsometricDiagram";
import { SLOT_OPTIONS } from "./F2lTab";
import { StatusPills } from "./StatusPill";

interface F2lCaseDrawerProps {
  f2lCase: F2lCase | null;
  activeSlot: F2lSlot;
  onChangeSlot: (slot: F2lSlot) => void;
  onClose: () => void;
  onUpdate: (
    caseId: string,
    patch: Partial<Pick<F2lCase, "intuitiveNote" | "notes" | "status">>
  ) => void;
  onSetSlotAlg: (caseId: string, slot: F2lSlot, alg: string | null) => void;
  suggestedProfileId?: TargetProfileId | null;
  onSetTargetExecMs?: (caseId: string, targetExecMs: number | undefined) => void;
  onAddVariant: (
    caseId: string,
    label: string,
    alg: string,
    slotScope: F2lSlot | "AUTO",
    activate?: boolean
  ) => void;
  onDeleteVariant: (caseId: string, variantId: string) => void;
}

export function F2lCaseDrawer({
  f2lCase,
  activeSlot,
  onChangeSlot,
  onClose,
  onUpdate,
  onSetSlotAlg,
  suggestedProfileId,
  onSetTargetExecMs,
  onAddVariant,
  onDeleteVariant,
}: F2lCaseDrawerProps) {
  const titleId = useId();

  const [algInput, setAlgInput] = useState(() =>
    f2lCase ? getActiveAlgForSlot(f2lCase, activeSlot) : ""
  );
  const [intuitiveNoteInput, setIntuitiveNoteInput] = useState(
    f2lCase?.intuitiveNote ?? ""
  );
  const [notesInput, setNotesInput] = useState(f2lCase?.notes ?? "");
  const [copiedField, setCopiedField] = useState<"alg" | "setup" | null>(null);

  // Add personal variant state
  const [varLabel, setVarLabel] = useState("");
  const [varAlg, setVarAlg] = useState("");
  const [varSlotScope, setVarSlotScope] = useState<F2lSlot | "AUTO">(
    activeSlot === "FR" ? "AUTO" : activeSlot
  );
  const [varError, setVarError] = useState<string | null>(null);

  const suggestedTargetMs = getSuggestedTargetExecMs("F2L", suggestedProfileId);
  const hasCustomTarget =
    typeof f2lCase?.drillStats.targetExecMs === "number" &&
    f2lCase.drillStats.targetExecMs > 0;
  const effectiveTargetMs = f2lCase?.drillStats.targetExecMs ?? suggestedTargetMs;
  const [targetSecInput, setTargetSecInput] = useState(() =>
    (effectiveTargetMs / 1000).toFixed(1)
  );

  useEffect(() => {
    if (!f2lCase) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [f2lCase, onClose]);

  if (!f2lCase) return null;

  const activeAlg = algInput || getActiveAlgForSlot(f2lCase, activeSlot);
  const setupScramble = getF2lSetupScramble(activeAlg);
  const moveCount = countMoves(activeAlg);
  const hasSlotOverride = Boolean(f2lCase.slotOverrides?.[activeSlot]);
  const customVariants = f2lCase.customVariants ?? [];

  const handleCopy = async (text: string, field: "alg" | "setup") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 1500);
    } catch {
      // ignore
    }
  };

  const handleAlgChange = (next: string) => {
    setAlgInput(next);
    onSetSlotAlg(f2lCase.id, activeSlot, next);
  };

  const handleSelectSuggested = (frAlg: string) => {
    const adapted = adaptAlgToSlot(frAlg, activeSlot);
    setAlgInput(adapted);
    if (activeSlot === "FR") {
      onSetSlotAlg(f2lCase.id, "FR", frAlg);
    } else {
      onSetSlotAlg(f2lCase.id, activeSlot, adapted);
    }
  };

  const handleResetSlotOverride = () => {
    onSetSlotAlg(f2lCase.id, activeSlot, null);
    setAlgInput(adaptAlgToSlot(f2lCase.selectedAlg, activeSlot));
  };

  const handleSaveVariant = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateCubeNotation(varAlg);
    if (!varAlg.trim()) {
      setVarError("Informe a sequência de movimentos da variante.");
      return;
    }
    if (!check.valid) {
      setVarError(`Notação inválida: ${check.invalidTokens.join(", ")}`);
      return;
    }
    const cleanLabel =
      varLabel.trim() ||
      (varSlotScope === "AUTO" ? "Personalizada" : `Slot ${varSlotScope}`);
    onAddVariant(f2lCase.id, cleanLabel, varAlg.trim(), varSlotScope, true);
    setVarLabel("");
    setVarAlg("");
    setVarError(null);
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
            <F2lIsometricDiagram
              alg={activeAlg}
              slot={activeSlot}
              code={f2lCase.code}
              pieceState={f2lCase.pieceState}
              size={128}
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded border border-sky-400/30 bg-sky-400/15 px-2 py-0.5 font-mono text-xs font-semibold text-sky-300">
                  F2L · {activeSlot}
                </span>
                <span className="text-xs font-medium text-zinc-400">
                  {f2lCase.category}
                </span>
              </div>
              <h2
                id={titleId}
                className="mt-1 text-2xl font-bold tracking-tight text-zinc-50"
              >
                {f2lCase.code}
              </h2>
              <p className="mt-0.5 text-xs text-zinc-400">
                {f2lCase.pieceState.summary}
              </p>
              <p className="mt-1 font-mono text-[11px] tabular-nums text-zinc-500">
                {moveCount} movimentos (ETM)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar detalhes do F2L"
            className="cursor-pointer rounded-lg border border-zinc-800 bg-zinc-900 p-2 text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* 4-Slot Selector inside Drawer */}
          <section>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Slot Alvo (FR / FL / BR / BL)
            </label>
            <div
              role="radiogroup"
              aria-label="Slot no drawer F2L"
              className="grid grid-cols-4 gap-2"
            >
              {SLOT_OPTIONS.map((slot) => {
                const active = activeSlot === slot.id;
                return (
                  <button
                    key={slot.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => onChangeSlot(slot.id)}
                    className={`cursor-pointer rounded-xl border py-2 text-center font-mono text-xs font-bold transition ${
                      active
                        ? "border-amber-400 bg-amber-400 text-zinc-950"
                        : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700"
                    }`}
                  >
                    {slot.label}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Manual Status */}
          <section>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Status de Domínio
            </label>
            <StatusPills
              value={f2lCase.status}
              onChange={(status: CaseStatus) =>
                onUpdate(f2lCase.id, { status })
              }
            />
          </section>

          {/* Active Algorithm in Selected Slot */}
          <section>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="f2l-active-alg"
                className="text-xs font-semibold uppercase tracking-wider text-zinc-400"
              >
                Algoritmo Ativo no Slot {activeSlot}
              </label>
              <div className="flex items-center gap-2">
                {hasSlotOverride && activeSlot !== "FR" && (
                  <button
                    type="button"
                    onClick={handleResetSlotOverride}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-zinc-800 bg-zinc-900 px-2 py-1 text-[11px] font-medium text-zinc-300 hover:text-white"
                  >
                    <Undo2 className="h-3 w-3" />
                    Auto-adaptar
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleCopy(activeAlg, "alg")}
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
            </div>
            <input
              id="f2l-active-alg"
              type="text"
              value={algInput}
              onChange={(e) => handleAlgChange(e.target.value)}
              className="w-full rounded-xl border border-zinc-700/80 bg-zinc-950 px-4 py-3 font-mono text-sm font-medium text-amber-200 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
            />
          </section>

          {/* Setup Scramble for Selected Slot */}
          <section className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <RotateCcw className="h-3.5 w-3.5 text-sky-400" />
                <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                  Scramble Inverso (Setup para {activeSlot})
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
          </section>

          {/* Suggested Algorithms adapted to slot */}
          <section>
            <div className="mb-2 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Algoritmos de Referência ({activeSlot})
              </span>
            </div>
            <div className="space-y-2">
              {f2lCase.defaultAlgs.map((frAlg, idx) => {
                const adapted = adaptAlgToSlot(frAlg, activeSlot);
                const isSelected = activeAlg.trim() === adapted.trim();
                return (
                  <button
                    key={frAlg}
                    type="button"
                    onClick={() => handleSelectSuggested(frAlg)}
                    className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition ${
                      isSelected
                        ? "border-amber-400/70 bg-amber-400/10 text-amber-100"
                        : "border-zinc-800 bg-zinc-900/60 text-zinc-300 hover:border-zinc-700 hover:bg-zinc-900"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <span className="mr-2 font-sans text-[11px] font-semibold text-zinc-500">
                        #{idx + 1}
                      </span>
                      <span className="break-words font-mono text-xs sm:text-sm">
                        {adapted}
                      </span>
                    </div>
                    <span className="shrink-0 rounded-md border border-zinc-800 bg-zinc-950/80 px-2 py-0.5 font-mono text-[11px] tabular-nums text-zinc-400">
                      {countMoves(adapted)}m
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Personal Variants per Slot / Angle */}
          <section className="rounded-xl border border-zinc-800/90 bg-zinc-900/40 p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <UserCheck className="h-3.5 w-3.5 text-emerald-400" />
                <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                  Variantes Pessoais (Ângulo / Slot / Keyhole)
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
                  const resolvedAlg =
                    v.slot === "AUTO" ? adaptAlgToSlot(v.alg, activeSlot) : v.alg;
                  const isSelected = activeAlg.trim() === resolvedAlg.trim();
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
                        onClick={() => {
                          setAlgInput(resolvedAlg);
                          if (v.slot === "AUTO") {
                            onSetSlotAlg(f2lCase.id, "FR", v.alg);
                          } else {
                            onChangeSlot(v.slot);
                            onSetSlotAlg(f2lCase.id, v.slot, v.alg);
                          }
                        }}
                        className="min-w-0 flex-1 cursor-pointer text-left"
                      >
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-200">
                            {v.label}
                          </span>
                          <span className="rounded border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                            {v.slot === "AUTO" ? "Todos os slots" : v.slot}
                          </span>
                          <span className="font-mono text-[11px] tabular-nums text-zinc-500">
                            {countMoves(resolvedAlg)}m
                          </span>
                        </div>
                        <div className="mt-1 break-words font-mono text-xs text-amber-200">
                          {resolvedAlg}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteVariant(f2lCase.id, v.id)}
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

            <form onSubmit={handleSaveVariant} className="space-y-2">
              <div className="grid gap-2 sm:grid-cols-4">
                <input
                  type="text"
                  value={varLabel}
                  onChange={(e) => setVarLabel(e.target.value)}
                  placeholder="Rótulo (ex: Keyhole)"
                  className="sm:col-span-2 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-amber-400 focus:outline-none"
                />
                <select
                  value={varSlotScope}
                  onChange={(e) =>
                    setVarSlotScope(e.target.value as F2lSlot | "AUTO")
                  }
                  aria-label="Slot da variante"
                  className="sm:col-span-2 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs text-zinc-200 focus:border-amber-400 focus:outline-none"
                >
                  <option value="AUTO">Base FR (adapta p/ todos)</option>
                  <option value="FR">Específica p/ FR</option>
                  <option value="FL">Específica p/ FL</option>
                  <option value="BR">Específica p/ BR</option>
                  <option value="BL">Específica p/ BL</option>
                </select>
              </div>
              <input
                type="text"
                value={varAlg}
                onChange={(e) => {
                  setVarAlg(e.target.value);
                  setVarError(null);
                }}
                placeholder="Sequência (ex: D' R U' R' D)"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-xs text-amber-200 placeholder-zinc-600 focus:border-amber-400 focus:outline-none"
              />
              {varError && (
                <p className="text-[11px] font-medium text-rose-400">
                  {varError}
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

          {/* Intuitive Solution & Pair Observation */}
          <section className="space-y-3 rounded-xl border border-zinc-800/90 bg-zinc-900/40 p-4">
            <div className="flex items-center gap-1.5">
              <Lightbulb className="h-4 w-4 text-sky-400" />
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                Solução Intuitiva & Observação do Par
              </span>
            </div>
            <p className="rounded-lg border border-sky-500/20 bg-sky-500/5 px-3 py-2.5 text-xs leading-relaxed text-sky-100">
              {f2lCase.intuitiveHint}
            </p>
            <div>
              <label
                htmlFor="f2l-intuitive-note"
                className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-zinc-400"
              >
                Sua Observação Intuitiva / Lookahead
              </label>
              <textarea
                id="f2l-intuitive-note"
                rows={3}
                value={intuitiveNoteInput}
                onChange={(e) => {
                  setIntuitiveNoteInput(e.target.value);
                  onUpdate(f2lCase.id, { intuitiveNote: e.target.value });
                }}
                placeholder="Como você identifica este par rápido sem rotacionar, onde olhar para o próximo par..."
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-200 placeholder-zinc-600 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
              />
            </div>
          </section>

          {/* Fingertrick Notes */}
          <section>
            <label
              htmlFor="f2l-notes"
              className="mb-2 block text-xs font-semibold uppercase tracking-wider text-zinc-400"
            >
              Notas de Grip & Fingertricks
            </label>
            <textarea
              id="f2l-notes"
              rows={3}
              value={notesInput}
              onChange={(e) => {
                setNotesInput(e.target.value);
                onUpdate(f2lCase.id, { notes: e.target.value });
              }}
              placeholder="Grip inicial, push de F', regrips a evitar, inserção back-slot..."
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-200 placeholder-zinc-600 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
            />
          </section>

          {/* Drill Stats & Suggested Target */}
          <section className="rounded-xl border border-zinc-800/90 bg-zinc-900/40 p-3">
            <span className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Estatísticas de Treino
            </span>
            <div className="grid grid-cols-3 gap-2 tabular-nums">
              <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-2 text-center">
                <div className="text-[10px] text-zinc-500">Tentativas</div>
                <div className="font-mono text-sm font-bold text-zinc-100">
                  {f2lCase.drillStats.attempts}
                </div>
              </div>
              <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-2 text-center">
                <div className="text-[10px] text-zinc-500">Melhor</div>
                <div className="font-mono text-sm font-bold text-emerald-400">
                  {formatTimeMs(f2lCase.drillStats.bestMs)}
                </div>
              </div>
              <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-2 text-center">
                <div className="text-[10px] text-zinc-500">Média</div>
                <div className="font-mono text-sm font-bold text-amber-300">
                  {formatTimeMs(f2lCase.drillStats.avgMs)}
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
                      onSetTargetExecMs(f2lCase.id, Math.round(val * 1000));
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
                      onSetTargetExecMs(f2lCase.id, undefined);
                      setTargetSecInput((suggestedTargetMs / 1000).toFixed(1));
                    }}
                    className="inline-flex min-h-11 lg:min-h-8 cursor-pointer items-center rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 text-[11px] font-semibold text-zinc-300 hover:text-white"
                  >
                    Usar sugerida
                  </button>
                )}
              </div>
            )}
          </section>
        </div>
      </aside>
    </div>
  );
}
