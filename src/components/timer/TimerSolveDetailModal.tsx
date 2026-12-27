"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  FileText,
  NotebookPen,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { simulateNxNCube } from "@/lib/puzzleSimulators";
import {
  buildCubeDbUrl,
  calculateReconstructionTps,
  formatCubeDbExportText,
  getReconstructionTemplate,
  parseReconstruction,
} from "@/lib/reconstructionUtils";
import {
  formatClockMs,
  formatMetricMs,
  formatSolveTime,
  getEffectiveTimeMs,
  type MetricValue,
} from "@/lib/timerUtils";
import type { ScrambleTypeMeta } from "@/lib/wcaEvents";
import type {
  PuzzleKind,
  ScrambleOrientation,
  TimerPenalty,
  TimerSolve,
} from "@/types/cfop";
import { ScrambleNetDiagram } from "../ScrambleNetDiagram";

interface TimerSolveDetailModalProps {
  solve: TimerSolve;
  solveNumber: number;
  avg1: MetricValue;
  avg2: MetricValue;
  avg1Label: string;
  avg2Label: string;
  detailMeta: ScrambleTypeMeta;
  detailPuzzle: PuzzleKind;
  detailFirstLineScramble: string;
  orientation: ScrambleOrientation;
  modalSplitIdx: number;
  onChangeSplitIdx: (idx: number) => void;
  copiedDetailScramble: boolean;
  onCopyScramble: (text: string) => void;
  onUpdatePenalty: (penalty: TimerPenalty) => void;
  onUpdateNotes: (patch: { comment?: string; reconstruction?: string }) => void;
  onDeleteSolve: () => void;
  onClose: () => void;
}

type DetailTab = "summary" | "recon";

export const TimerSolveDetailModal = React.memo(function TimerSolveDetailModal({
  solve,
  solveNumber,
  avg1,
  avg2,
  avg1Label,
  avg2Label,
  detailMeta,
  detailPuzzle,
  detailFirstLineScramble,
  orientation,
  modalSplitIdx,
  onChangeSplitIdx,
  copiedDetailScramble,
  onCopyScramble,
  onUpdatePenalty,
  onUpdateNotes,
  onDeleteSolve,
  onClose,
}: TimerSolveDetailModalProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [activeTab, setActiveTab] = useState<DetailTab>("summary");
  const [reconDraft, setReconDraft] = useState(solve.reconstruction ?? "");
  const [commentDraft, setCommentDraft] = useState(solve.comment ?? "");
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");
  const [copiedRecon, setCopiedRecon] = useState(false);

  // CubeDB-style playback state
  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState<700 | 420 | 220>(420);

  const reconRef = useRef(reconDraft);
  const commentRef = useRef(commentDraft);
  const dirtyRef = useRef(false);
  const onUpdateNotesRef = useRef(onUpdateNotes);
  useEffect(() => {
    onUpdateNotesRef.current = onUpdateNotes;
  }, [onUpdateNotes]);

  const [prevSolveId, setPrevSolveId] = useState(solve.id);
  if (solve.id !== prevSolveId) {
    setPrevSolveId(solve.id);
    setConfirmDelete(false);
    setReconDraft(solve.reconstruction ?? "");
    setCommentDraft(solve.comment ?? "");
    setSaveState("idle");
    setStepIndex(0);
    setPlaying(false);
  }

  useEffect(() => {
    reconRef.current = solve.reconstruction ?? "";
    commentRef.current = solve.comment ?? "";
    dirtyRef.current = false;
  }, [solve.id, solve.reconstruction, solve.comment]);

  // Debounced auto-save for reconstruction & notes
  useEffect(() => {
    if (!dirtyRef.current) return;
    setSaveState("saving");
    const timer = setTimeout(() => {
      onUpdateNotesRef.current({
        reconstruction: reconRef.current,
        comment: commentRef.current,
      });
      dirtyRef.current = false;
      setSaveState("saved");
    }, 350);
    return () => clearTimeout(timer);
  }, [reconDraft, commentDraft]);

  const flushNotesNow = () => {
    if (!dirtyRef.current) return;
    onUpdateNotesRef.current({
      reconstruction: reconRef.current,
      comment: commentRef.current,
    });
    dirtyRef.current = false;
    setSaveState("saved");
  };

  const handleClose = () => {
    flushNotesNow();
    onClose();
  };

  const splits = solve.splits && solve.splits.length > 0 ? solve.splits : null;
  const rawLines = solve.scramble
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const hasMultiLineScramble = !splits && rawLines.length > 1;
  const activeSplit = splits
    ? splits[Math.min(modalSplitIdx, splits.length - 1)]
    : null;
  const activeMultiLine = hasMultiLineScramble
    ? rawLines[Math.min(modalSplitIdx, rawLines.length - 1)]
    : null;

  const popupScrambleForDiagram = activeSplit
    ? activeSplit.scramble
    : activeMultiLine
      ? activeMultiLine.replace(/^[^:]+:\s*/, "")
      : detailFirstLineScramble;
  const popupPuzzle: PuzzleKind = activeSplit
    ? activeSplit.puzzle
    : hasMultiLineScramble && detailMeta.relayPuzzles
      ? detailMeta.relayPuzzles[
          Math.min(modalSplitIdx, detailMeta.relayPuzzles.length - 1)
        ]?.puzzle ?? detailPuzzle
      : detailPuzzle;

  const parsedRecon = useMemo(
    () => parseReconstruction(reconDraft, popupPuzzle),
    [reconDraft, popupPuzzle]
  );

  // Clamp stepIndex when user edits reconstruction
  useEffect(() => {
    setStepIndex((prev) => Math.min(prev, parsedRecon.flatMoves.length));
  }, [parsedRecon.flatMoves.length]);

  // Playback timer
  useEffect(() => {
    if (!playing) return;
    if (stepIndex >= parsedRecon.flatMoves.length) {
      setPlaying(false);
      return;
    }
    const id = setTimeout(() => {
      setStepIndex((s) => Math.min(parsedRecon.flatMoves.length, s + 1));
    }, speedMs);
    return () => clearTimeout(id);
  }, [playing, stepIndex, parsedRecon.flatMoves.length, speedMs]);

  // Keyboard shortcuts (Escape to close, Left/Right arrows for playback when not typing)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable;

      if (e.key === "Escape") {
        if (isTyping) {
          target.blur();
        } else {
          flushNotesNow();
          onClose();
        }
        return;
      }

      if (activeTab === "recon" && !isTyping && parsedRecon.flatMoves.length > 0) {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          setPlaying(false);
          setStepIndex((s) => Math.max(0, s - 1));
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          setPlaying(false);
          setStepIndex((s) => Math.min(parsedRecon.flatMoves.length, s + 1));
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeTab, onClose, parsedRecon.flatMoves.length]);

  const appliedMovesStr = useMemo(() => {
    if (stepIndex <= 0) return "";
    return parsedRecon.flatMoves
      .slice(0, stepIndex)
      .map((m) => m.token)
      .join(" ");
  }, [parsedRecon.flatMoves, stepIndex]);

  const combinedScrambleForRecon = useMemo(() => {
    if (!appliedMovesStr) return popupScrambleForDiagram;
    return `${popupScrambleForDiagram} ${appliedMovesStr}`;
  }, [popupScrambleForDiagram, appliedMovesStr]);

  const isNxN =
    popupPuzzle === "222" ||
    popupPuzzle === "333" ||
    popupPuzzle === "444" ||
    popupPuzzle === "555" ||
    popupPuzzle === "666" ||
    popupPuzzle === "777";

  const isSolvedAtStep = useMemo(() => {
    if (!isNxN || stepIndex === 0) return false;
    const n = Number(popupPuzzle[0]);
    const faces = simulateNxNCube(n, combinedScrambleForRecon, orientation);
    return faces.every((face) => face.every((c) => c === face[0]));
  }, [isNxN, stepIndex, popupPuzzle, combinedScrambleForRecon, orientation]);

  const effectiveMs = getEffectiveTimeMs(solve);
  const effectiveSec = typeof effectiveMs === "number" ? effectiveMs / 1000 : 0;
  const tps = calculateReconstructionTps(parsedRecon, effectiveSec);

  const hasSavedRecon = reconDraft.trim().length > 0;
  const hasSavedComment = commentDraft.trim().length > 0;

  const handleReconChange = (val: string) => {
    reconRef.current = val;
    dirtyRef.current = true;
    setReconDraft(val);
  };

  const handleCommentChange = (val: string) => {
    commentRef.current = val;
    dirtyRef.current = true;
    setCommentDraft(val);
  };

  const handleInsertTemplate = () => {
    const tpl = getReconstructionTemplate(popupPuzzle);
    const next = reconDraft.trim() ? `${reconDraft.trimEnd()}\n${tpl}` : tpl;
    handleReconChange(next);
  };

  const handleCopyRecon = async () => {
    const text = formatCubeDbExportText({
      solveNumber,
      timeLabel: `${formatSolveTime(solve)}${solve.penalty === "OK" ? "s" : ""}`,
      puzzleLabel: activeSplit?.label ?? detailMeta.shortLabel,
      scramble: popupScrambleForDiagram,
      reconstruction: reconDraft,
      comment: commentDraft,
      stm: parsedRecon.stm,
      etm: parsedRecon.etm,
      tps,
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopiedRecon(true);
      setTimeout(() => setCopiedRecon(false), 1500);
    } catch {
      // ignore
    }
  };

  const cubeDbUrl = useMemo(
    () =>
      buildCubeDbUrl({
        puzzle: popupPuzzle,
        scramble: popupScrambleForDiagram,
        reconstruction: reconDraft,
        timeSec: effectiveSec,
        title: `Solve #${solveNumber}`,
      }),
    [popupPuzzle, popupScrambleForDiagram, reconDraft, effectiveSec, solveNumber]
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-xs sm:p-4"
      onClick={handleClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Detalhes da Solve #${solveNumber}`}
        onClick={(e) => e.stopPropagation()}
        className={`max-h-[92vh] w-full space-y-4 overflow-y-auto rounded-2xl border border-zinc-800 bg-[#0d0d10] p-5 shadow-2xl transition-all sm:p-6 ${
          activeTab === "recon" ? "max-w-4xl" : "max-w-lg"
        }`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="font-mono text-xs text-zinc-400">
              Solve #{solveNumber} ·{" "}
              {new Date(solve.timestamp).toLocaleString("pt-BR")}
            </span>
            <h3
              className={`mt-1 font-mono text-4xl font-black tabular-nums ${
                solve.penalty === "DNF"
                  ? "text-rose-400"
                  : solve.penalty === "+2"
                    ? "text-orange-400"
                    : "text-zinc-50"
              }`}
            >
              {formatSolveTime(solve)}
              {solve.penalty === "OK" ? "s" : ""}
            </h3>
            <p className="mt-1 font-mono text-xs tabular-nums text-zinc-400">
              {avg1Label}: {formatMetricMs(avg1)}
              {avg2Label !== avg1Label &&
                ` · ${avg2Label}: ${formatMetricMs(avg2)}`}
              {solve.penalty !== "OK" && (
                <span className="ml-2 text-zinc-500">
                  (tempo base: {formatClockMs(solve.timeMs)}s)
                </span>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Fechar detalhes"
            className="cursor-pointer rounded-lg border border-zinc-800 bg-zinc-900 p-2 text-zinc-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Switcher Tabs + Penalty Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800/90 bg-zinc-900/40 px-3 py-2">
          <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-950 p-0.5">
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setActiveTab("summary");
              }}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition ${
                activeTab === "summary"
                  ? "bg-amber-400 text-zinc-950"
                  : "text-zinc-400 hover:text-zinc-100"
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              Resumo
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("recon")}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition ${
                activeTab === "recon"
                  ? "bg-sky-400 text-zinc-950"
                  : "text-zinc-400 hover:text-zinc-100"
              }`}
            >
              <NotebookPen className="h-3.5 w-3.5" />
              Reconstrução & Notas
              {(hasSavedRecon || hasSavedComment) && (
                <span
                  className={`rounded-full px-1.5 py-0.2 font-mono text-[10px] font-bold ${
                    activeTab === "recon"
                      ? "bg-zinc-950/20 text-zinc-950"
                      : "bg-sky-400/20 text-sky-300"
                  }`}
                >
                  {parsedRecon.stm > 0 ? `${parsedRecon.stm} STM` : "nota"}
                </span>
              )}
            </button>
          </div>

          {/* Penalty Selector (OK | +2 | DNF) */}
          <div className="inline-flex items-center gap-2">
            <span className="hidden text-[11px] font-semibold uppercase tracking-wider text-zinc-500 sm:inline">
              Penalidade
            </span>
            <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-950 p-0.5">
              <button
                type="button"
                aria-pressed={solve.penalty === "OK"}
                onClick={() => onUpdatePenalty("OK")}
                className={`cursor-pointer rounded-md px-2.5 py-1 font-mono text-xs font-bold transition ${
                  solve.penalty === "OK"
                    ? "bg-emerald-400 text-zinc-950"
                    : "text-zinc-400 hover:text-zinc-100"
                }`}
              >
                OK
              </button>
              <button
                type="button"
                aria-pressed={solve.penalty === "+2"}
                onClick={() =>
                  onUpdatePenalty(solve.penalty === "+2" ? "OK" : "+2")
                }
                className={`cursor-pointer rounded-md px-2.5 py-1 font-mono text-xs font-bold transition ${
                  solve.penalty === "+2"
                    ? "bg-orange-400 text-zinc-950"
                    : "text-zinc-400 hover:text-orange-300"
                }`}
              >
                +2
              </button>
              <button
                type="button"
                aria-pressed={solve.penalty === "DNF"}
                onClick={() =>
                  onUpdatePenalty(solve.penalty === "DNF" ? "OK" : "DNF")
                }
                className={`cursor-pointer rounded-md px-2.5 py-1 font-mono text-xs font-bold transition ${
                  solve.penalty === "DNF"
                    ? "bg-rose-500 text-white"
                    : "text-zinc-400 hover:text-rose-300"
                }`}
              >
                DNF
              </button>
            </div>
          </div>
        </div>

        {/* Relay stage breakdown if recorded in stages */}
        {splits && (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-3">
            <div className="mb-2 flex items-center justify-between text-[11px]">
              <span className="font-semibold uppercase tracking-wider text-zinc-400">
                Etapas do Relay ({splits.length})
              </span>
              <span className="font-mono font-bold text-amber-300">
                Soma:{" "}
                {formatClockMs(
                  splits.reduce((acc, item) => acc + item.timeMs, 0)
                )}
                s
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {splits.map((sp, idx) => (
                <button
                  key={`${sp.label}-${idx}`}
                  type="button"
                  onClick={() => onChangeSplitIdx(idx)}
                  className={`cursor-pointer rounded-lg border px-2.5 py-1 font-mono text-xs transition ${
                    modalSplitIdx === idx
                      ? "border-amber-400 bg-amber-400/15 text-amber-200"
                      : "border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700"
                  }`}
                >
                  {sp.label}: <strong>{formatClockMs(sp.timeMs)}s</strong>
                </button>
              ))}
            </div>
          </div>
        )}

        {hasMultiLineScramble && (
          <div className="flex flex-wrap gap-1.5">
            {rawLines.map((line, idx) => {
              const lbl = line.split(":")[0] || `#${idx + 1}`;
              return (
                <button
                  key={`${lbl}-${idx}`}
                  type="button"
                  onClick={() => onChangeSplitIdx(idx)}
                  className={`cursor-pointer rounded-lg border px-2 py-1 font-mono text-[11px] transition ${
                    modalSplitIdx === idx
                      ? "border-amber-400 bg-amber-400/15 text-amber-200"
                      : "border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700"
                  }`}
                >
                  {lbl}
                </button>
              );
            })}
          </div>
        )}

        {/* TAB 1: SUMMARY */}
        {activeTab === "summary" && (
          <>
            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3.5">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Embaralhamento ({activeSplit?.label ?? detailMeta.shortLabel})
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onCopyScramble(
                      activeSplit ? activeSplit.scramble : solve.scramble
                    )
                  }
                  className="inline-flex cursor-pointer items-center gap-1 rounded border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-[11px] text-zinc-300 hover:text-white"
                >
                  {copiedDetailScramble ? (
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
              <p className="max-h-28 overflow-y-auto whitespace-pre-wrap font-mono text-xs leading-relaxed text-amber-200">
                {activeSplit ? activeSplit.scramble : solve.scramble}
              </p>
              {popupScrambleForDiagram && (
                <div className="mt-4 flex justify-center">
                  <ScrambleNetDiagram
                    puzzle={popupPuzzle}
                    scramble={popupScrambleForDiagram}
                    orientation={orientation}
                    zoomPercent={95}
                  />
                </div>
              )}
            </div>

            {/* Quick preview / CTA to Reconstruction & Notes */}
            <div className="rounded-xl border border-zinc-800/90 bg-zinc-900/40 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Reconstrução & Anotações
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab("recon")}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-sky-400/40 bg-sky-400/10 px-2.5 py-1 text-[11px] font-semibold text-sky-300 transition hover:bg-sky-400/20"
                >
                  <NotebookPen className="h-3 w-3" />
                  {hasSavedRecon || hasSavedComment
                    ? "Editar reconstrução"
                    : "Fazer reconstrução"}
                </button>
              </div>
              {hasSavedRecon || hasSavedComment ? (
                <div className="mt-2 space-y-1.5 text-xs">
                  {hasSavedRecon && (
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-zinc-300">
                      <span className="rounded bg-zinc-950 px-2 py-0.5 text-amber-300">
                        {parsedRecon.stm} STM
                      </span>
                      <span className="rounded bg-zinc-950 px-2 py-0.5 text-zinc-400">
                        {parsedRecon.etm} ETM
                      </span>
                      {tps !== null && (
                        <span
                          title="Movimentos reais por segundo (exclui rotações x, y, z)"
                          className="rounded bg-zinc-950 px-2 py-0.5 text-emerald-300"
                        >
                          {tps.toFixed(2)} TPS
                        </span>
                      )}
                    </div>
                  )}
                  {hasSavedComment && (
                    <p className="line-clamp-2 text-zinc-300">{commentDraft}</p>
                  )}
                </div>
              ) : (
                <p className="mt-1.5 text-xs text-zinc-500">
                  Registre sua solução passo a passo estilo CubeDB.net (com{" "}
                  <code className="font-mono text-zinc-400">{"// comentários"}</code>
                  , STM, TPS e replay interativo) e salve anotações desta solve.
                </p>
              )}
            </div>
          </>
        )}

        {/* TAB 2: CUBEDB-STYLE RECONSTRUCTION & NOTES */}
        {activeTab === "recon" && (
          <div className="grid gap-4 lg:grid-cols-12">
            {/* Left column: Live 2D Player + Stats */}
            <div className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/90 p-3.5 lg:col-span-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Simulador ({activeSplit?.label ?? detailMeta.shortLabel})
                </span>
                {isSolvedAtStep ? (
                  <span className="rounded-full border border-emerald-400/40 bg-emerald-400/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                    Resolvido!
                  </span>
                ) : (
                  <span className="font-mono text-[11px] text-zinc-500">
                    Lance {stepIndex}/{parsedRecon.flatMoves.length}
                  </span>
                )}
              </div>

              {popupScrambleForDiagram && (
                <div className="flex justify-center">
                  <ScrambleNetDiagram
                    puzzle={popupPuzzle}
                    scramble={combinedScrambleForRecon}
                    orientation={orientation}
                    zoomPercent={95}
                  />
                </div>
              )}

              {/* Playback controls */}
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setStepIndex(0);
                  }}
                  disabled={stepIndex === 0}
                  aria-label="Início da reconstrução"
                  className="cursor-pointer rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-300 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <SkipBack className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setStepIndex((s) => Math.max(0, s - 1));
                  }}
                  disabled={stepIndex === 0}
                  aria-label="Passo anterior"
                  className="cursor-pointer rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-300 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (parsedRecon.flatMoves.length === 0) return;
                    if (stepIndex >= parsedRecon.flatMoves.length) {
                      setStepIndex(0);
                    }
                    setPlaying((p) => !p);
                  }}
                  disabled={parsedRecon.flatMoves.length === 0}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-emerald-400 px-3 py-1.5 text-xs font-bold text-zinc-950 hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {playing ? (
                    <>
                      <Pause className="h-3.5 w-3.5 fill-current" /> Pausar
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5 fill-current" /> Replay
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setStepIndex((s) =>
                      Math.min(parsedRecon.flatMoves.length, s + 1)
                    );
                  }}
                  disabled={stepIndex >= parsedRecon.flatMoves.length}
                  aria-label="Próximo passo"
                  className="cursor-pointer rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-300 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setStepIndex(parsedRecon.flatMoves.length);
                  }}
                  disabled={stepIndex >= parsedRecon.flatMoves.length}
                  aria-label="Ir para o final"
                  className="cursor-pointer rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-300 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <SkipForward className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Speed selector */}
              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <span className="truncate font-mono text-[10px] text-zinc-500">
                  Setas ← / → navegam lances
                </span>
                <div className="flex items-center gap-1">
                  {(
                    [
                      { label: "0.5x", val: 700 as const },
                      { label: "1x", val: 420 as const },
                      { label: "2x", val: 220 as const },
                    ] as const
                  ).map((sp) => (
                    <button
                      key={sp.label}
                      type="button"
                      onClick={() => setSpeedMs(sp.val)}
                      className={`cursor-pointer rounded px-1.5 py-0.5 font-mono text-[10px] ${
                        speedMs === sp.val
                          ? "bg-amber-400 font-bold text-zinc-950"
                          : "bg-zinc-900 text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      {sp.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* CubeDB-style Metrics Grid */}
              <div className="grid grid-cols-4 gap-1.5">
                <div className="rounded-lg border border-zinc-800/80 bg-zinc-900/60 p-2 text-center">
                  <div className="text-[9px] font-semibold uppercase tracking-wider text-zinc-500">
                    STM
                  </div>
                  <div className="font-mono text-sm font-black text-amber-300">
                    {parsedRecon.stm}
                  </div>
                </div>
                <div className="rounded-lg border border-zinc-800/80 bg-zinc-900/60 p-2 text-center">
                  <div className="text-[9px] font-semibold uppercase tracking-wider text-zinc-500">
                    ETM
                  </div>
                  <div className="font-mono text-sm font-black text-zinc-100">
                    {parsedRecon.etm}
                  </div>
                </div>
                <div
                  title="Movimentos reais por segundo (exclui rotações x, y, z)"
                  className="rounded-lg border border-zinc-800/80 bg-zinc-900/60 p-2 text-center"
                >
                  <div className="text-[9px] font-semibold uppercase tracking-wider text-zinc-500">
                    TPS
                  </div>
                  <div className="font-mono text-sm font-black text-emerald-300">
                    {tps !== null ? tps.toFixed(2) : "—"}
                  </div>
                </div>
                <div className="rounded-lg border border-zinc-800/80 bg-zinc-900/60 p-2 text-center">
                  <div className="text-[9px] font-semibold uppercase tracking-wider text-zinc-500">
                    Rots
                  </div>
                  <div className="font-mono text-sm font-black text-sky-300">
                    {parsedRecon.rotations}
                  </div>
                </div>
              </div>

              {/* Compact Scramble reference */}
              <div className="rounded-lg border border-zinc-800/80 bg-zinc-900/40 p-2.5">
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    Scramble
                  </span>
                  <button
                    type="button"
                    onClick={() => onCopyScramble(popupScrambleForDiagram)}
                    className="cursor-pointer font-mono text-[10px] text-zinc-400 hover:text-white"
                  >
                    {copiedDetailScramble ? "Copiado ✓" : "Copiar"}
                  </button>
                </div>
                <p className="max-h-16 overflow-y-auto font-mono text-[11px] leading-relaxed text-amber-200/90">
                  {popupScrambleForDiagram}
                </p>
              </div>
            </div>

            {/* Right column: CubeDB Editor + Interactive Step Tokens + Notes */}
            <div className="space-y-3 lg:col-span-7">
              {/* Editor card */}
              <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3.5">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-300">
                      Reconstrução (estilo CubeDB)
                    </span>
                    {saveState === "saving" && (
                      <span className="font-mono text-[10px] text-amber-300">
                        Salvando...
                      </span>
                    )}
                    {saveState === "saved" && (
                      <span className="font-mono text-[10px] text-emerald-400">
                        Salvo ✓
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleInsertTemplate}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1 text-[11px] font-medium text-zinc-200 hover:border-amber-400/60 hover:text-amber-200"
                    >
                      <Sparkles className="h-3 w-3 text-amber-400" />
                      Modelo
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyRecon}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1 text-[11px] font-medium text-zinc-200 hover:text-white"
                    >
                      {copiedRecon ? (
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
                    <a
                      href={cubeDbUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-sky-400/40 bg-sky-400/10 px-2 py-1 text-[11px] font-semibold text-sky-300 hover:bg-sky-400/20"
                    >
                      CubeDB.net
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>

                <textarea
                  value={reconDraft}
                  onChange={(e) => handleReconChange(e.target.value)}
                  onBlur={flushNotesNow}
                  rows={6}
                  spellCheck={false}
                  placeholder={`Ex.:\nx2 y // inspeção\nD R' F D2 // cruz\nU' R U R' // 1º par\n...`}
                  aria-label="Editor de reconstrução da solve"
                  className="w-full resize-y rounded-lg border border-zinc-800 bg-[#08080b] p-2.5 font-mono text-xs leading-relaxed text-zinc-100 placeholder:text-zinc-600 focus:border-sky-400/70 focus:outline-none"
                />
              </div>

              {/* Interactive CubeDB-style clickable step breakdown */}
              {parsedRecon.lines.some((l) => l.moves.length > 0 || l.comment) && (
                <div className="max-h-48 space-y-1.5 overflow-y-auto rounded-xl border border-zinc-800 bg-zinc-900/40 p-3">
                  <div className="mb-1 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    <span>Passo a passo (clique em um movimento)</span>
                    <button
                      type="button"
                      onClick={() => {
                        setPlaying(false);
                        setStepIndex(0);
                      }}
                      className="cursor-pointer font-mono text-sky-400 hover:underline"
                    >
                      Início
                    </button>
                  </div>
                  {parsedRecon.lines.map((line) => {
                    if (line.moves.length === 0 && !line.comment) return null;
                    return (
                      <div
                        key={line.lineIndex}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-800/70 bg-zinc-950/70 px-2.5 py-1.5"
                      >
                        <div className="flex flex-wrap items-center gap-1">
                          {line.moves.map((mv) => {
                            const executed = mv.index <= stepIndex;
                            const current = mv.index === stepIndex;
                            return (
                              <button
                                key={mv.index}
                                type="button"
                                onClick={() => {
                                  setPlaying(false);
                                  setStepIndex(mv.index);
                                }}
                                className={`cursor-pointer rounded border px-1.5 py-0.5 font-mono text-[11px] font-bold transition ${
                                  current
                                    ? "border-emerald-300 bg-emerald-400 text-zinc-950"
                                    : executed
                                      ? "border-amber-400/40 bg-amber-400/15 text-amber-200"
                                      : mv.isRotation
                                        ? "border-zinc-800 bg-zinc-900 text-sky-300 hover:border-zinc-700"
                                        : "border-zinc-800 bg-zinc-900 text-zinc-200 hover:border-zinc-700"
                                }`}
                              >
                                {mv.token}
                              </button>
                            );
                          })}
                          {line.comment && (
                            <span className="ml-1 font-mono text-[11px] text-emerald-400/90">
                              {"//"} {line.comment}
                            </span>
                          )}
                        </div>
                        {line.stm > 0 && (
                          <span className="font-mono text-[10px] text-zinc-500">
                            {line.stm} STM
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* General Solve Notes */}
              <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3.5">
                <label
                  htmlFor={`solve-notes-${solve.id}`}
                  className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-zinc-400"
                >
                  Anotações da resolução
                </label>
                <textarea
                  id={`solve-notes-${solve.id}`}
                  value={commentDraft}
                  onChange={(e) => handleCommentChange(e.target.value)}
                  onBlur={flushNotesNow}
                  rows={2}
                  placeholder="Ex.: Lockup no OLL, bom lookahead na transição cruz → F2L, PB single..."
                  className="w-full resize-y rounded-lg border border-zinc-800 bg-[#08080b] p-2.5 text-xs leading-relaxed text-zinc-100 placeholder:text-zinc-600 focus:border-amber-400/70 focus:outline-none"
                />
              </div>
            </div>
          </div>
        )}

        {/* Footer actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 hover:text-rose-200"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Excluir tempo
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-semibold text-rose-300">
                Excluir solve?
              </span>
              <button
                type="button"
                onClick={onDeleteSolve}
                className="cursor-pointer rounded-lg bg-rose-500 px-3 py-1 text-xs font-bold text-white transition hover:bg-rose-400"
              >
                Confirmar
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="cursor-pointer rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs font-medium text-zinc-300 hover:text-white"
              >
                Cancelar
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleClose}
            className="cursor-pointer rounded-xl bg-amber-400 px-4 py-1.5 text-xs font-bold text-zinc-950 hover:bg-amber-300"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
});
