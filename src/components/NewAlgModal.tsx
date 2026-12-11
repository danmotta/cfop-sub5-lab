"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import {
  AlertTriangle,
  Box,
  Check,
  Copy,
  Grid3X3,
  Plus,
  RotateCcw,
  Sparkles,
  Type,
  X,
} from "lucide-react";
import { createEmptySideBars, createEmptyTopGrid } from "@/lib/cubeUtils";
import {
  CUSTOM_PUZZLE_BY_ID,
  CUSTOM_PUZZLE_OPTIONS,
  getStagePresetsForPuzzle,
  invertPuzzleAlgorithm,
  validatePuzzleNotation,
} from "@/lib/customPuzzleUtils";
import type {
  CaseStage,
  CaseStatus,
  CustomPuzzleId,
  SideBars,
} from "@/types/cfop";
import type { NewCustomCaseInput } from "@/hooks/useLabStore";
import { CaseDiagram } from "./CaseDiagram";
import { StatusPills } from "./StatusPill";

interface NewAlgModalProps {
  open: boolean;
  initialPuzzle?: CustomPuzzleId;
  onClose: () => void;
  onCreate: (input: NewCustomCaseInput) => void;
}

type DiagramMode = "auto" | "manual3x3" | "none";

export function NewAlgModal(props: NewAlgModalProps) {
  if (!props.open) return null;
  return <NewAlgModalContent {...props} />;
}

function NewAlgModalContent({
  initialPuzzle = "3x3",
  onClose,
  onCreate,
}: NewAlgModalProps) {
  const titleId = useId();
  const codeInputRef = useRef<HTMLInputElement | null>(null);

  const resolvedInitialPuzzle: CustomPuzzleId =
    initialPuzzle in CUSTOM_PUZZLE_BY_ID ? initialPuzzle : "3x3";

  const [puzzle, setPuzzle] = useState<CustomPuzzleId>(resolvedInitialPuzzle);
  const [customPuzzleName, setCustomPuzzleName] = useState("");
  const [stage, setStage] = useState<CaseStage>(
    () => getStagePresetsForPuzzle(resolvedInitialPuzzle)[0]?.id ?? "CUSTOM"
  );
  const [customStageName, setCustomStageName] = useState("");
  const [code, setCode] = useState("");
  const [category, setCategory] = useState("");
  const [selectedAlg, setSelectedAlg] = useState("");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState<CaseStatus>("aprendendo");

  const [diagramMode, setDiagramMode] = useState<DiagramMode>(() => {
    if (resolvedInitialPuzzle === "3x3") return "manual3x3";
    return CUSTOM_PUZZLE_BY_ID[resolvedInitialPuzzle].supportsAutoDiagram
      ? "auto"
      : "none";
  });
  const [topGrid, setTopGrid] = useState<boolean[]>(createEmptyTopGrid);
  const [sideBars, setSideBars] = useState<SideBars>(createEmptySideBars);
  const [copiedSetup, setCopiedSetup] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const puzzleMeta = CUSTOM_PUZZLE_BY_ID[puzzle];
  const stagePresets = getStagePresetsForPuzzle(puzzle);

  // Autofocus on mount
  useEffect(() => {
    const t = setTimeout(() => {
      codeInputRef.current?.focus();
    }, 30);
    return () => clearTimeout(t);
  }, []);

  // Escape to close
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const handlePuzzleChange = (nextPuzzle: CustomPuzzleId) => {
    setPuzzle(nextPuzzle);
    const nextPresets = getStagePresetsForPuzzle(nextPuzzle);
    setStage(nextPresets[0]?.id ?? "CUSTOM");
    setCustomStageName("");
    setSubmitError(null);
    if (nextPuzzle === "3x3") {
      setDiagramMode((prev) => (prev === "none" ? "none" : "manual3x3"));
    } else if (CUSTOM_PUZZLE_BY_ID[nextPuzzle].supportsAutoDiagram) {
      setDiagramMode("auto");
    } else {
      setDiagramMode("none");
    }
  };

  const notation = validatePuzzleNotation(puzzle, selectedAlg);
  const setupPreview =
    notation.valid && puzzle !== "OTHER"
      ? invertPuzzleAlgorithm(puzzle, selectedAlg)
      : "";

  const effectiveHideDiagram =
    diagramMode === "none" ||
    (puzzle !== "3x3" && !puzzleMeta.supportsAutoDiagram);
  const effectiveAutoDiagram =
    !effectiveHideDiagram &&
    (diagramMode === "auto" || (puzzle !== "3x3" && puzzleMeta.supportsAutoDiagram));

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
    if (puzzle === "OTHER" && !customPuzzleName.trim()) {
      setSubmitError("Informe o nome do cubo/puzzle personalizado (ex: FTO, Clock).");
      return;
    }
    if (!code.trim()) {
      setSubmitError("Informe o código ou nome do caso.");
      codeInputRef.current?.focus();
      return;
    }
    if (!selectedAlg.trim()) {
      setSubmitError("Informe o algoritmo principal.");
      return;
    }
    if (!notation.valid) {
      setSubmitError(
        `Notação inválida para ${puzzleMeta.label}: ${notation.invalidTokens.join(", ")}`
      );
      return;
    }

    const resolvedStage: CaseStage =
      stage === "CUSTOM" && customStageName.trim()
        ? customStageName.trim()
        : stage;

    const resolvedCategory =
      category.trim() ||
      (stage === "CUSTOM"
        ? customStageName.trim() || "Personalizado"
        : stagePresets.find((s) => s.id === stage)?.label || stage);

    onCreate({
      code: code.trim(),
      puzzle,
      customPuzzleName:
        puzzle === "OTHER" ? customPuzzleName.trim() : undefined,
      stage: resolvedStage,
      category: resolvedCategory,
      selectedAlg: selectedAlg.trim(),
      notes: notes.trim(),
      status,
      topGrid,
      sideBars,
      hideDiagram: effectiveHideDiagram,
      autoDiagram: effectiveAutoDiagram,
    });
    onClose();
  };

  const moveUnitLabel =
    puzzle === "SQ1"
      ? notation.moveCount === 1
        ? "slice"
        : "slices"
      : puzzle === "OTHER"
        ? "tokens"
        : "movimentos";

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
              Cadastre algoritmos personalizados para 3×3, 2×2, 4×4–7×7,
              Megaminx, Pyraminx, Skewb, Square-1 ou outros puzzles.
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
          {/* 1. Puzzle / Cubo Selector */}
          <div>
            <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
              <Box className="h-3.5 w-3.5 text-amber-400" />
              Cubo / Puzzle
            </label>
            <div className="flex flex-wrap gap-1.5">
              {CUSTOM_PUZZLE_OPTIONS.map((opt) => {
                const active = puzzle === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handlePuzzleChange(opt.id)}
                    className={`cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 ${
                      active
                        ? "border-amber-400 bg-amber-400 text-zinc-950 shadow-sm"
                        : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700 hover:text-white"
                    }`}
                  >
                    {opt.shortLabel}
                  </button>
                );
              })}
            </div>

            {puzzle === "OTHER" && (
              <div className="mt-2.5">
                <input
                  type="text"
                  value={customPuzzleName}
                  onChange={(e) => {
                    setCustomPuzzleName(e.target.value);
                    setSubmitError(null);
                  }}
                  placeholder="Nome do puzzle (ex: FTO, Clock, Kilominx, Mastermorphix)"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
                />
              </div>
            )}
          </div>

          {/* 2. Dynamic Stage / Set */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Etapa / Conjunto ({puzzleMeta.shortLabel})
            </label>
            <div className="flex flex-wrap gap-1.5">
              {stagePresets.map((opt) => {
                const active = stage === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    title={opt.hint}
                    onClick={() => setStage(opt.id)}
                    className={`cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 ${
                      active
                        ? "border-sky-400 bg-sky-400/20 text-sky-100"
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
                  placeholder="Nome do conjunto personalizado (ex: CLS, VLS, Paridade, Triggers)"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
                />
              </div>
            )}
          </div>

          {/* 3. Code & Category */}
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
                placeholder={puzzleMeta.codePlaceholder}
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
                placeholder={puzzleMeta.categoryPlaceholder}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
              />
            </div>
          </div>

          {/* 4. Main Algorithm + Strict Per-Puzzle Validation */}
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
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
                    ? `${notation.moveCount} ${moveUnitLabel} · Válido`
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
              placeholder={puzzleMeta.algPlaceholder}
              className="w-full rounded-xl border border-zinc-700/80 bg-zinc-950 px-4 py-3 font-mono text-sm font-medium text-amber-200 placeholder-zinc-600 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
            />
            <p className="mt-1 text-[11px] text-zinc-500">
              {puzzleMeta.notationHint}
            </p>
          </div>

          {/* 5. Real-time Inverse Setup Preview */}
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
              {puzzle === "OTHER"
                ? "Notação livre: o setup inverso automático fica desativado para puzzles personalizados."
                : setupPreview ||
                  "Digite um algoritmo válido acima para gerar o setup..."}
            </p>
          </div>

          {/* 6. Visual Diagram Builder / Auto Preview */}
          <div className="rounded-xl border border-zinc-800/90 bg-zinc-900/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                Diagrama Visual
              </span>

              {puzzle === "3x3" ? (
                <div className="inline-flex flex-wrap rounded-lg border border-zinc-800 bg-zinc-950 p-0.5">
                  <button
                    type="button"
                    onClick={() => setDiagramMode("manual3x3")}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                      diagramMode === "manual3x3"
                        ? "bg-amber-400 text-zinc-950"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    <Grid3X3 className="h-3 w-3" />
                    Desenhar 3×3
                  </button>
                  <button
                    type="button"
                    onClick={() => setDiagramMode("auto")}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                      diagramMode === "auto"
                        ? "bg-amber-400 text-zinc-950"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    <Sparkles className="h-3 w-3" />
                    Automático
                  </button>
                  <button
                    type="button"
                    onClick={() => setDiagramMode("none")}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                      diagramMode === "none"
                        ? "bg-amber-400 text-zinc-950"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    <Type className="h-3 w-3" />
                    Sem diagrama
                  </button>
                </div>
              ) : puzzleMeta.supportsAutoDiagram ? (
                <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-950 p-0.5">
                  <button
                    type="button"
                    onClick={() => setDiagramMode("auto")}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                      diagramMode === "auto"
                        ? "bg-amber-400 text-zinc-950"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    <Sparkles className="h-3 w-3" />
                    Automático ({puzzleMeta.shortLabel})
                  </button>
                  <button
                    type="button"
                    onClick={() => setDiagramMode("none")}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                      diagramMode === "none"
                        ? "bg-amber-400 text-zinc-950"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    <Type className="h-3 w-3" />
                    Sem diagrama
                  </button>
                </div>
              ) : (
                <span className="rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-[11px] font-medium text-zinc-400">
                  Selo visual ({puzzleMeta.shortLabel})
                </span>
              )}
            </div>

            {puzzle === "3x3" && diagramMode === "manual3x3" ? (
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
                        puzzle: "3x3",
                        stage,
                        code: code || stage,
                        topGrid,
                        sideBars,
                        pllArrows: [],
                        hideDiagram: false,
                        autoDiagram: false,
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
            ) : effectiveAutoDiagram ? (
              <div className="mt-3 flex items-center gap-4 rounded-lg border border-zinc-800/80 bg-zinc-950/70 p-3">
                <CaseDiagram
                  cfopCase={{
                    puzzle,
                    customPuzzleName,
                    stage:
                      stage === "CUSTOM" && customStageName.trim()
                        ? customStageName.trim()
                        : stage,
                    code: code || stage,
                    selectedAlg: notation.valid ? selectedAlg : "",
                    topGrid,
                    sideBars,
                    pllArrows: [],
                    hideDiagram: false,
                    autoDiagram: true,
                  }}
                  size={78}
                />
                <div className="text-xs text-zinc-400">
                  {notation.valid ? (
                    <>
                      Preview gerado automaticamente simulando o setup inverso no{" "}
                      <strong className="text-zinc-200">{puzzleMeta.label}</strong>.
                    </>
                  ) : (
                    <>
                      Digite um algoritmo válido de{" "}
                      <strong className="text-zinc-200">{puzzleMeta.label}</strong>{" "}
                      acima para gerar o diagrama automaticamente.
                    </>
                  )}
                </div>
              </div>
            ) : (
              <div className="mt-3 flex items-center gap-3 rounded-lg border border-zinc-800/80 bg-zinc-950/70 p-3">
                <CaseDiagram
                  cfopCase={{
                    puzzle,
                    customPuzzleName,
                    stage:
                      stage === "CUSTOM" && customStageName.trim()
                        ? customStageName.trim()
                        : stage,
                    code: code || stage,
                    topGrid,
                    sideBars,
                    pllArrows: [],
                    hideDiagram: true,
                  }}
                  size={64}
                />
                <p className="text-xs text-zinc-400">
                  Exibe um selo limpo com o cubo{" "}
                  <strong>
                    {puzzle === "OTHER" && customPuzzleName.trim()
                      ? customPuzzleName.trim()
                      : puzzleMeta.label}
                  </strong>{" "}
                  e o código do caso — ideal para triggers, big cubes ou puzzles
                  personalizados.
                </p>
              </div>
            )}
          </div>

          {/* 7. Notes */}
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

          {/* 8. Initial Status */}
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
