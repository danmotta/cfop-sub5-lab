"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  Copy,
  Grid3X3,
  Plus,
  RotateCcw,
  Type,
  X,
} from "lucide-react";
import {
  createEmptySideBars,
  createEmptyTopGrid,
  invertAlgorithm,
  validateCubeNotation,
} from "@/lib/cubeUtils";
import type { CaseStage, CaseStatus, SideBars } from "@/types/cfop";
import type { NewCustomCaseInput } from "@/hooks/useLabStore";
import { CaseDiagram } from "./CaseDiagram";
import { StatusPills } from "./StatusPill";

interface NewAlgModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (input: NewCustomCaseInput) => void;
}

const STAGE_OPTIONS: { id: CaseStage; label: string; hint: string }[] = [
  { id: "F2L", label: "F2L", hint: "Pares / Inserções" },
  { id: "COLL", label: "COLL", hint: "Cantos + OLL" },
  { id: "WV", label: "WV", hint: "Winter Variation" },
  { id: "ZBLL", label: "ZBLL", hint: "1-Look LL" },
  { id: "OLL", label: "OLL", hint: "OLL Extra" },
  { id: "PLL", label: "PLL", hint: "PLL Extra" },
  { id: "CUSTOM", label: "CUSTOM", hint: "Conjunto próprio" },
];

export function NewAlgModal({ open, onClose, onCreate }: NewAlgModalProps) {
  const titleId = useId();
  const codeInputRef = useRef<HTMLInputElement | null>(null);

  const [stage, setStage] = useState<CaseStage>("F2L");
  const [customStageName, setCustomStageName] = useState("");
  const [code, setCode] = useState("");
  const [category, setCategory] = useState("");
  const [selectedAlg, setSelectedAlg] = useState("");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState<CaseStatus>("aprendendo");

  const [hideDiagram, setHideDiagram] = useState(false);
  const [topGrid, setTopGrid] = useState<boolean[]>(createEmptyTopGrid);
  const [sideBars, setSideBars] = useState<SideBars>(createEmptySideBars);
  const [copiedSetup, setCopiedSetup] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Reset and autofocus on open (UI Skills accessibility pattern)
  useEffect(() => {
    if (!open) return;
    setStage("F2L");
    setCustomStageName("");
    setCode("");
    setCategory("");
    setSelectedAlg("");
    setNotes("");
    setStatus("aprendendo");
    setHideDiagram(false);
    setTopGrid(createEmptyTopGrid());
    setSideBars(createEmptySideBars());
    setSubmitError(null);

    const t = setTimeout(() => {
      codeInputRef.current?.focus();
    }, 30);
    return () => clearTimeout(t);
  }, [open]);

  // Escape to close
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const notation = validateCubeNotation(selectedAlg);
  const setupPreview = notation.valid ? invertAlgorithm(selectedAlg) : "";

  const toggleTopCell = (idx: number) => {
    setTopGrid((prev) => prev.map((v, i) => (i === idx ? !v : v)));
  };

  const toggleSideBar = (side: keyof SideBars, idx: 0 | 1 | 2) => {
    setSideBars((prev) => {
      const nextSide: [boolean, boolean, boolean] = [...prev[side]] as [
        boolean,
        boolean,
        boolean,
      ];
      nextSide[idx] = !nextSide[idx];
      return { ...prev, [side]: nextSide };
    });
  };

  const applyPreset = (preset: "clear" | "cross" | "all") => {
    if (preset === "clear") {
      setTopGrid(createEmptyTopGrid());
      setSideBars(createEmptySideBars());
    } else if (preset === "cross") {
      setTopGrid([false, true, false, true, true, true, false, true, false]);
    } else {
      setTopGrid(Array(9).fill(true));
      setSideBars(createEmptySideBars());
    }
  };

  const handleCopySetup = async () => {
    if (!setupPreview) return;
    try {
      await navigator.clipboard.writeText(setupPreview);
      setCopiedSetup(true);
      setTimeout(() => setCopiedSetup(false), 1400);
    } catch {
      // ignore
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) {
      setSubmitError("Informe o código ou nome do caso (ex: F2L 23, COLL T4).");
      codeInputRef.current?.focus();
      return;
    }
    if (!selectedAlg.trim()) {
      setSubmitError("Informe o algoritmo principal.");
      return;
    }
    if (!notation.valid) {
      setSubmitError(
        `Notação inválida encontrada: ${notation.invalidTokens.join(", ")}`
      );
      return;
    }

    const resolvedCategory =
      category.trim() ||
      (stage === "CUSTOM" ? customStageName.trim() || "Personalizado" : stage);

    onCreate({
      code: code.trim(),
      stage,
      category: resolvedCategory,
      selectedAlg: selectedAlg.trim(),
      notes: notes.trim(),
      status,
      topGrid,
      sideBars,
      hideDiagram,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-[#0d0d10] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800/90 px-6 py-4">
          <div>
            <h2
              id={titleId}
              className="text-lg font-bold tracking-tight text-zinc-50"
            >
              Adicionar Novo Algoritmo
            </h2>
            <p className="text-xs text-zinc-400">
              Cadastre casos de F2L, COLL, WV, ZBLL, OLL/PLL extras ou triggers
              personalizados.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            className="cursor-pointer rounded-lg border border-zinc-800 bg-zinc-900 p-2 text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 space-y-5 overflow-y-auto px-6 py-5"
        >
          {/* 1. Stage */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Etapa / Conjunto
            </label>
            <div className="flex flex-wrap gap-1.5">
              {STAGE_OPTIONS.map((opt) => {
                const active = stage === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setStage(opt.id)}
                    className={`cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 ${
                      active
                        ? "border-amber-400 bg-amber-400 text-zinc-950"
                        : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {stage === "CUSTOM" && (
              <div className="mt-2.5">
                <input
                  type="text"
                  value={customStageName}
                  onChange={(e) => setCustomStageName(e.target.value)}
                  placeholder="Nome do conjunto personalizado (ex: CLS, VLS, Triggers)"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
                />
              </div>
            )}
          </div>

          {/* 2. Code & Category */}
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="new-alg-code"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-400"
              >
                Código / Nome do Caso *
              </label>
              <input
                ref={codeInputRef}
                id="new-alg-code"
                type="text"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  setSubmitError(null);
                }}
                placeholder="Ex: F2L 23, COLL T4, WV 12"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
              />
            </div>

            <div>
              <label
                htmlFor="new-alg-category"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-400"
              >
                Categoria / Subgrupo
              </label>
              <input
                id="new-alg-category"
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Ex: Corner in Slot, T-Set, Triggers"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
              />
            </div>
          </div>

          {/* 3. Main Algorithm + Validation */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="new-alg-sequence"
                className="text-xs font-semibold uppercase tracking-wider text-zinc-400"
              >
                Algoritmo Principal *
              </label>
              {selectedAlg.trim().length > 0 && (
                <span
                  className={`font-mono text-[11px] font-semibold tabular-nums ${
                    notation.valid ? "text-emerald-400" : "text-rose-400"
                  }`}
                >
                  {notation.valid
                    ? `${notation.moveCount} movimentos (ETM) · Válido`
                    : `Tokens inválidos: ${notation.invalidTokens.join(", ")}`}
                </span>
              )}
            </div>
            <input
              id="new-alg-sequence"
              type="text"
              value={selectedAlg}
              onChange={(e) => {
                setSelectedAlg(e.target.value);
                setSubmitError(null);
              }}
              placeholder="Ex: (R U R' U') R' F R F' ou U R U' R' U' F' U F"
              className="w-full rounded-xl border border-zinc-700/80 bg-zinc-950 px-4 py-3 font-mono text-sm font-medium text-amber-200 placeholder-zinc-600 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
            />
            <p className="mt-1 text-[11px] text-zinc-500">
              Aceita notação padrão (R L U D F B, wide r l u d f b / Rw, slices M
              E S, rotações x y z, &apos;, 2 e parênteses de agrupamento).
            </p>
          </div>

          {/* 4. Real-time Inverse Setup Preview */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-3.5">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-300">
                <RotateCcw className="h-3.5 w-3.5 text-sky-400" />
                Preview do Setup Inverso (Automático)
              </span>
              {setupPreview && (
                <button
                  type="button"
                  onClick={handleCopySetup}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-zinc-700 bg-zinc-950 px-2 py-0.5 text-[11px] font-medium text-zinc-300 hover:text-white"
                >
                  {copiedSetup ? (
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
              )}
            </div>
            <p className="rounded-lg border border-zinc-800/80 bg-zinc-950 px-3 py-2 font-mono text-xs sm:text-sm text-sky-300">
              {setupPreview || "Digite um algoritmo válido acima para gerar o setup..."}
            </p>
          </div>

          {/* 5. Optional 3x3 Visual Pattern Builder */}
          <div className="rounded-xl border border-zinc-800/90 bg-zinc-900/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                Diagrama Visual (Opcional)
              </span>
              <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-950 p-0.5">
                <button
                  type="button"
                  onClick={() => setHideDiagram(false)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                    !hideDiagram
                      ? "bg-amber-400 text-zinc-950"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  <Grid3X3 className="h-3 w-3" />
                  Desenhar 3×3 Topo
                </button>
                <button
                  type="button"
                  onClick={() => setHideDiagram(true)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                    hideDiagram
                      ? "bg-amber-400 text-zinc-950"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  <Type className="h-3 w-3" />
                  Sem diagrama (apenas código)
                </button>
              </div>
            </div>

            {!hideDiagram ? (
              <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row sm:items-start">
                {/* Interactive 3x3 + 4 Side Bars Grid */}
                <div className="flex flex-col items-center gap-1.5">
                  {/* Top Bar */}
                  <div className="flex gap-1.5">
                    {[0, 1, 2].map((i) => {
                      const idx = i as 0 | 1 | 2;
                      const lit = sideBars.top[idx];
                      return (
                        <button
                          key={`top-${i}`}
                          type="button"
                          aria-label={`Barra superior ${i + 1}`}
                          aria-pressed={lit}
                          onClick={() => toggleSideBar("top", idx)}
                          className={`h-3 w-9 cursor-pointer rounded-sm border transition ${
                            lit
                              ? "border-amber-300 bg-[#FACC15]"
                              : "border-zinc-700 bg-[#27272A] hover:border-zinc-500"
                          }`}
                        />
                      );
                    })}
                  </div>

                  {/* Middle: Left Bar + 3x3 Grid + Right Bar */}
                  <div className="flex items-center gap-1.5">
                    <div className="flex flex-col gap-1.5">
                      {[0, 1, 2].map((i) => {
                        const idx = i as 0 | 1 | 2;
                        const lit = sideBars.left[idx];
                        return (
                          <button
                            key={`left-${i}`}
                            type="button"
                            aria-label={`Barra esquerda ${i + 1}`}
                            aria-pressed={lit}
                            onClick={() => toggleSideBar("left", idx)}
                            className={`h-9 w-3 cursor-pointer rounded-sm border transition ${
                              lit
                                ? "border-amber-300 bg-[#FACC15]"
                                : "border-zinc-700 bg-[#27272A] hover:border-zinc-500"
                            }`}
                          />
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-3 gap-1.5">
                      {topGrid.map((lit, idx) => (
                        <button
                          key={idx}
                          type="button"
                          aria-label={`Célula topo ${idx + 1}`}
                          aria-pressed={lit}
                          onClick={() => toggleTopCell(idx)}
                          className={`h-9 w-9 cursor-pointer rounded-md border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                            lit
                              ? "border-yellow-500 bg-[#FACC15]"
                              : "border-zinc-700 bg-[#27272A] hover:border-zinc-500"
                          }`}
                        />
                      ))}
                    </div>

                    <div className="flex flex-col gap-1.5">
                      {[0, 1, 2].map((i) => {
                        const idx = i as 0 | 1 | 2;
                        const lit = sideBars.right[idx];
                        return (
                          <button
                            key={`right-${i}`}
                            type="button"
                            aria-label={`Barra direita ${i + 1}`}
                            aria-pressed={lit}
                            onClick={() => toggleSideBar("right", idx)}
                            className={`h-9 w-3 cursor-pointer rounded-sm border transition ${
                              lit
                                ? "border-amber-300 bg-[#FACC15]"
                                : "border-zinc-700 bg-[#27272A] hover:border-zinc-500"
                            }`}
                          />
                        );
                      })}
                    </div>
                  </div>

                  {/* Bottom Bar */}
                  <div className="flex gap-1.5">
                    {[0, 1, 2].map((i) => {
                      const idx = i as 0 | 1 | 2;
                      const lit = sideBars.bottom[idx];
                      return (
                        <button
                          key={`bot-${i}`}
                          type="button"
                          aria-label={`Barra inferior ${i + 1}`}
                          aria-pressed={lit}
                          onClick={() => toggleSideBar("bottom", idx)}
                          className={`h-3 w-9 cursor-pointer rounded-sm border transition ${
                            lit
                              ? "border-amber-300 bg-[#FACC15]"
                              : "border-zinc-700 bg-[#27272A] hover:border-zinc-500"
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Live Preview + Quick Presets */}
                <div className="flex flex-1 flex-col items-start gap-3">
                  <div className="flex items-center gap-3">
                    <CaseDiagram
                      cfopCase={{
                        stage,
                        code: code || stage,
                        topGrid,
                        sideBars,
                        pllArrows: [],
                        hideDiagram: false,
                      }}
                      size={74}
                    />
                    <div className="text-xs text-zinc-400">
                      Clique nos quadrados ou barras laterais para alternar entre
                      amarelo e cinza.
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => applyPreset("clear")}
                      className="cursor-pointer rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-[11px] font-medium text-zinc-300 hover:border-zinc-700"
                    >
                      Limpar
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPreset("cross")}
                      className="cursor-pointer rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-[11px] font-medium text-zinc-300 hover:border-zinc-700"
                    >
                      Cruz (COLL/ZBLL)
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPreset("all")}
                      className="cursor-pointer rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-[11px] font-medium text-zinc-300 hover:border-zinc-700"
                    >
                      Tudo Amarelo
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-3 flex items-center gap-3 rounded-lg border border-zinc-800/80 bg-zinc-950/70 p-3">
                <CaseDiagram
                  cfopCase={{
                    stage,
                    code: code || stage,
                    topGrid,
                    sideBars,
                    pllArrows: [],
                    hideDiagram: true,
                  }}
                  size={58}
                />
                <p className="text-xs text-zinc-400">
                  Ideal para casos de <strong>F2L</strong>,{" "}
                  <strong>Triggers</strong> ou exercícios de{" "}
                  <strong>TPS</strong> onde apenas o código e o algoritmo são
                  necessários.
                </p>
              </div>
            )}
          </div>

          {/* 6. Notes */}
          <div>
            <label
              htmlFor="new-alg-notes"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-400"
            >
              Notas de Execução / Fingertricks (Opcional)
            </label>
            <textarea
              id="new-alg-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Grip inicial, dedo de push/flick, regrips a evitar, reconhecimento..."
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-200 placeholder-zinc-600 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
            />
          </div>

          {/* 7. Initial Status */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Status Inicial
            </label>
            <StatusPills value={status} onChange={setStatus} />
          </div>

          {submitError && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-200">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
              {submitError}
            </div>
          )}

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 border-t border-zinc-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2 text-xs font-semibold text-zinc-300 transition hover:text-white"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-400 px-5 py-2 text-xs font-bold text-zinc-950 transition hover:bg-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <Plus className="h-4 w-4" />
              Salvar no Grimório
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
