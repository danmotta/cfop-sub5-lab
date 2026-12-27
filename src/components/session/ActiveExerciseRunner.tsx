"use client";

import React from "react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Coffee,
  Eye,
  EyeOff,
  Flag,
  Gauge,
  Pause,
  Play,
  RefreshCw,
  Sparkles,
  Square,
  Timer,
} from "lucide-react";
import type { MetronomeController } from "@/hooks/useMetronome";
import type { MetronomeSettings } from "@/types/cfop";
import { MetronomeWidget } from "../MetronomeWidget";
import {
  COLOR_NEUTRALITY_MODES,
  getColorNeutralityModeConfig,
  type ColorNeutralityMode,
} from "@/data/colorNeutralityGuideData";
import type { DrillCategoryMeta, GeneratedDrill } from "@/data/drillsData";
import { formatCountdown, formatTimeMs } from "@/lib/cubeUtils";
import type {
  AttemptQuality,
  CaseStatus,
  CfopCase,
  DrillCategory,
  F2lSlot,
} from "@/types/cfop";
import { CaseDiagram } from "../CaseDiagram";
import { F2lIsometricDiagram } from "../F2lIsometricDiagram";
import { MultiPuzzleDiagram } from "../MultiPuzzleDiagram";
import { ScrambleNetDiagram } from "../ScrambleNetDiagram";
import { StatusPills } from "../StatusPill";
import { ColorNeutralityGuideCard } from "./ColorNeutralityGuideCard";

interface ActiveExerciseRunnerProps {
  selectedCategory: DrillCategory;
  categoryMeta: DrillCategoryMeta;
  currentDrill: GeneratedDrill;
  liveCase: CfopCase | null;
  remainingSec: number;
  sessionPaused: boolean;
  onTogglePause: () => void;
  sessionEndedAlert: boolean;
  slowAlertMsg: string | null;
  slowStreak: number;
  attemptsCount: number;
  avgMs: number;
  cleanRate: number;
  timerState: "idle" | "holding" | "ready" | "running" | "stopped";
  displayMs: number;
  pendingTimeMs: number | null;
  algRevealed: boolean;
  onToggleAlgRevealed: () => void;
  inspecting: boolean;
  onToggleInspecting: () => void;
  inspectionMs: number;
  estimatedCrossMoves: number;
  onChangeEstimatedCrossMoves: (val: number) => void;
  pickedCrossColor: { face: string; decisionMs: number } | null;
  onPickCrossColor: (face: string) => void;
  colorNeutralityMode?: ColorNeutralityMode;
  onChangeColorNeutralityMode?: (mode: ColorNeutralityMode) => void;
  selectedRotations: number;
  onSelectRotations: (val: number) => void;
  onSetCaseStatus: (caseId: string, status: CaseStatus) => void;
  activeF2lSlot?: F2lSlot;
  activeCaseStatus?: CaseStatus | null;
  onSetActiveCaseStatus?: (status: CaseStatus) => void;
  onSkipDrill: () => void;
  onBackToMenu?: () => void;
  onFinishToSummary: () => void;
  onPadPointerDown: () => void;
  onPadPointerUp: () => void;
  onRecordFeedback: (quality: AttemptQuality) => void;
  metronomeSettings?: MetronomeSettings;
  metronome?: MetronomeController;
  onUpdateMetronome?: (patch: Partial<MetronomeSettings>) => void;
}

export const ActiveExerciseRunner = React.memo(function ActiveExerciseRunner({
  selectedCategory,
  categoryMeta,
  currentDrill,
  liveCase,
  remainingSec,
  sessionPaused,
  onTogglePause,
  sessionEndedAlert,
  slowAlertMsg,
  slowStreak,
  attemptsCount,
  avgMs,
  cleanRate,
  timerState,
  displayMs,
  pendingTimeMs,
  algRevealed,
  onToggleAlgRevealed,
  inspecting,
  onToggleInspecting,
  inspectionMs,
  estimatedCrossMoves,
  onChangeEstimatedCrossMoves,
  pickedCrossColor,
  onPickCrossColor,
  colorNeutralityMode = "full_6",
  onChangeColorNeutralityMode,
  selectedRotations,
  onSelectRotations,
  onSetCaseStatus,
  activeF2lSlot = "FR",
  activeCaseStatus,
  onSetActiveCaseStatus,
  onSkipDrill,
  onBackToMenu,
  onFinishToSummary,
  onPadPointerDown,
  onPadPointerUp,
  onRecordFeedback,
  metronomeSettings,
  metronome,
  onUpdateMetronome,
}: ActiveExerciseRunnerProps) {
  return (
    <div className="space-y-4">
      {/* Top Session Countdown Bar */}
      <section className="rounded-2xl border border-zinc-800/90 bg-zinc-950/90 p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {onBackToMenu && (
              <button
                type="button"
                onClick={onBackToMenu}
                aria-label="Voltar para escolha de treino"
                className="inline-flex min-h-11 min-w-11 lg:min-h-9 lg:min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-300 hover:text-white"
              >
                <ArrowLeft className="h-4 w-4" />
                <span className="hidden sm:inline">Voltar</span>
              </button>
            )}
            <div className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2 font-mono text-2xl font-bold tabular-nums text-zinc-50">
              <Clock className="h-5 w-5 text-amber-400" />
              {formatCountdown(remainingSec)}
            </div>
            <div>
              <div className="text-sm font-bold text-zinc-100">
                {categoryMeta.title}
              </div>
              <div className="text-xs text-zinc-400">
                {attemptsCount} reps · Média{" "}
                <span className="font-mono text-zinc-200">
                  {formatTimeMs(avgMs || null)}
                </span>{" "}
                · Limpas{" "}
                <span className="font-mono text-emerald-400">{cleanRate}%</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {selectedCategory === "c3_slow_solves" && (
              <span className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 font-mono text-xs font-bold text-emerald-200">
                Sequência: {slowStreak}/20
              </span>
            )}
            <button
              type="button"
              onClick={onTogglePause}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-300"
            >
              {sessionPaused ? (
                <>
                  <Play className="h-3.5 w-3.5" /> Retomar
                </>
              ) : (
                <>
                  <Pause className="h-3.5 w-3.5" /> Pausar
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onFinishToSummary}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-400/15 px-3.5 py-2 text-xs font-bold text-amber-200"
            >
              <Flag className="h-3.5 w-3.5" /> Encerrar &amp; Resumo
            </button>
          </div>
        </div>

        {sessionEndedAlert && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/40 bg-amber-400/10 px-4 py-2.5 text-xs text-amber-100">
            <span className="flex items-center gap-2">
              <Coffee className="h-4 w-4 text-amber-300" /> Tempo concluído! Descanse 2–3 minutos ou finalize abaixo.
            </span>
            <button
              type="button"
              onClick={onFinishToSummary}
              className="cursor-pointer rounded-lg bg-amber-400 px-3 py-1 font-bold text-zinc-950"
            >
              Ver Resumo
            </button>
          </div>
        )}

        {slowAlertMsg && (
          <div className="mt-3 rounded-xl border border-rose-500/50 bg-rose-500/15 px-4 py-2 text-xs font-bold text-rose-200">
            {slowAlertMsg}
          </div>
        )}
      </section>

      {/* Metronome shown ONLY inside active drill execution */}
      {metronomeSettings && metronome && onUpdateMetronome && (
        <MetronomeWidget
          settings={metronomeSettings}
          onUpdate={onUpdateMetronome}
          controller={metronome}
          compact={selectedCategory !== "c2_metronome"}
        />
      )}

      {/* Main Active Drill Card */}
      <section className="rounded-2xl border border-zinc-800/90 bg-[#101014] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            {/* Auto-hide cube preview in Blind F2L (C1) or Unlimited Cross+1 (I1) while running */}
            {(selectedCategory === "c1_blind_f2l" ||
              selectedCategory === "i1_unlimited_cross1") &&
            timerState === "running" ? (
              <div className="flex h-24 w-24 shrink-0 flex-col items-center justify-center rounded-2xl border border-amber-400/50 bg-amber-400/10 p-2 text-center">
                <EyeOff className="h-6 w-6 text-amber-300" />
                <span className="mt-1 text-[10px] font-bold uppercase text-amber-200">
                  Modo Cego Ativo
                </span>
              </div>
            ) : liveCase ? (
              <CaseDiagram cfopCase={liveCase} size={96} />
            ) : currentDrill.scdbCaseRef &&
              /^f2l-\d{2}$/.test(currentDrill.scdbCaseRef.id) ? (
              <F2lIsometricDiagram
                alg={
                  currentDrill.targetAlg ||
                  currentDrill.scdbCaseRef.standardAlg
                }
                slot={activeF2lSlot}
                code={currentDrill.scdbCaseRef.code}
                size={96}
              />
            ) : currentDrill.scdbCaseRef ? (
              <MultiPuzzleDiagram
                visual={currentDrill.scdbCaseRef.visual}
                code={currentDrill.scdbCaseRef.code}
                model={currentDrill.scdbCaseRef.model}
                setId={currentDrill.scdbCaseRef.setId}
                setup={currentDrill.scdbCaseRef.setup}
                standardAlg={currentDrill.scdbCaseRef.standardAlg}
                size={96}
              />
            ) : (selectedCategory === "c1_blind_f2l" ||
                selectedCategory === "i1_unlimited_cross1" ||
                selectedCategory === "i2_color_neutrality") && (
              <ScrambleNetDiagram
                scramble={currentDrill.scramble}
                puzzle="333"
                orientation={
                  selectedCategory === "c1_blind_f2l"
                    ? "cfop_yellow_top"
                    : "wca_white_top"
                }
                compact
              />
            )}

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md border border-zinc-700 bg-zinc-900 px-2.5 py-0.5 text-xs font-bold text-zinc-100">
                  {currentDrill.label}
                </span>
                {currentDrill.mode && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-sky-400/30 bg-sky-400/10 px-2.5 py-0.5 text-xs font-semibold text-sky-300">
                    <Sparkles className="h-3 w-3" />
                    {currentDrill.mode}
                  </span>
                )}
              </div>
              <p className="mt-2 max-w-2xl text-xs leading-relaxed text-zinc-300">
                {currentDrill.instruction}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onSkipDrill}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-300 hover:text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Pular
          </button>
        </div>

        {/* Scramble */}
        <div className="mt-4 rounded-xl border border-zinc-800 bg-zinc-950 p-4">
          <div className="mb-1 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            <span>Setup / Scramble</span>
            {currentDrill.moveCount && (
              <span className="font-mono text-zinc-400">
                {currentDrill.moveCount} movs
              </span>
            )}
          </div>
          <p className="font-mono text-base sm:text-lg font-semibold leading-relaxed text-amber-200">
            {currentDrill.scramble}
          </p>
        </div>

        {/* I2 Color Neutrality Progressive Chooser + Optimal Cross Solver Reveal */}
        {selectedCategory === "i2_color_neutrality" &&
          currentDrill.crossOptions &&
          (() => {
            const modeCfg = getColorNeutralityModeConfig(colorNeutralityMode);
            const visibleOptions = currentDrill.crossOptions.filter((opt) =>
              modeCfg.faces.includes(opt.face)
            );
            const bestMoves =
              visibleOptions.length > 0
                ? visibleOptions[0].optimalMoves
                : currentDrill.crossOptions[0].optimalMoves;

            return (
              <div className="mt-4 space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-zinc-200">
                      1. Qual face tem a cruz mais curta? (Meta{" "}
                      {modeCfg.targetLabel})
                    </span>
                    {onChangeColorNeutralityMode && (
                      <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-950 p-0.5">
                        {COLOR_NEUTRALITY_MODES.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => onChangeColorNeutralityMode(m.id)}
                            className={`cursor-pointer rounded-md px-2 py-0.5 text-[11px] font-semibold transition ${
                              colorNeutralityMode === m.id
                                ? "bg-amber-400 text-zinc-950"
                                : "text-zinc-400 hover:text-zinc-200"
                            }`}
                          >
                            {m.shortLabel}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  {pickedCrossColor && (
                    <span
                      className={`font-mono font-bold ${
                        pickedCrossColor.decisionMs <= modeCfg.targetMs
                          ? "text-emerald-400"
                          : "text-amber-300"
                      }`}
                    >
                      Decisão: {(pickedCrossColor.decisionMs / 1000).toFixed(2)}s
                    </span>
                  )}
                </div>
                <div
                  className={`grid gap-2 ${
                    visibleOptions.length <= 2
                      ? "sm:grid-cols-2"
                      : visibleOptions.length <= 4
                        ? "sm:grid-cols-2 lg:grid-cols-4"
                        : "sm:grid-cols-3 lg:grid-cols-6"
                  }`}
                >
                  {visibleOptions.map((opt, idx) => {
                    const picked = pickedCrossColor?.face === opt.face;
                    const isBest = opt.optimalMoves === bestMoves;
                    return (
                      <button
                        key={opt.face}
                        type="button"
                        onClick={() => onPickCrossColor(opt.face)}
                        className={`cursor-pointer rounded-xl border p-2.5 text-left text-xs transition ${
                          pickedCrossColor
                            ? isBest
                              ? "border-emerald-400 bg-emerald-500/15"
                              : picked
                                ? "border-rose-400 bg-rose-500/10"
                                : "border-zinc-800 bg-zinc-950/60"
                            : "border-zinc-800 bg-zinc-950 hover:border-amber-400/70"
                        }`}
                      >
                        <div className="flex items-center gap-1.5 font-bold text-zinc-100">
                          <span
                            className="h-3 w-3 rounded-sm border border-black/40"
                            style={{ backgroundColor: opt.hex }}
                          />
                          {opt.colorName}
                        </div>
                        {pickedCrossColor && (
                          <div className="mt-1 font-mono text-[10px] text-amber-300">
                            #{idx + 1} · {opt.optimalMoves}m: {opt.solution}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
                <ColorNeutralityGuideCard activeMode={colorNeutralityMode} />
              </div>
            );
          })()}

        {/* I1 & Cross Planning Inspection sub-timer */}
        {(selectedCategory === "cross_planning" ||
          selectedCategory === "i1_unlimited_cross1") && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-3.5">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onToggleInspecting}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
                  inspecting
                    ? "bg-amber-400 text-zinc-950"
                    : "border border-zinc-700 bg-zinc-950 text-zinc-200"
                }`}
              >
                <Timer className="h-3.5 w-3.5" />
                {inspecting ? "Parar Planejamento" : "1. Cronometrar Planejamento"}
              </button>
              <span
                className={`font-mono text-lg font-bold ${
                  selectedCategory === "i1_unlimited_cross1" &&
                  inspectionMs > 0 &&
                  inspectionMs <= 12000
                    ? "text-emerald-400"
                    : "text-zinc-200"
                }`}
              >
                {(inspectionMs / 1000).toFixed(1)}s
              </span>
              {selectedCategory === "i1_unlimited_cross1" && (
                <span className="text-[11px] text-zinc-400">
                  (Meta progressiva: &lt; 12,0s)
                </span>
              )}
            </div>
            {selectedCategory === "cross_planning" && (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-zinc-400">Movs Cruz:</span>
                <input
                  type="number"
                  min={1}
                  max={16}
                  value={estimatedCrossMoves}
                  onChange={(e) =>
                    onChangeEstimatedCrossMoves(
                      Math.max(1, Number(e.target.value) || 1)
                    )
                  }
                  className="w-14 rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1 text-center font-mono text-xs text-amber-300"
                />
              </div>
            )}
          </div>
        )}

        {/* Revealed Algorithm Box for Memo / Attack / SCDB Set */}
        {(selectedCategory === "alg_memorization" ||
          selectedCategory === "m4_time_attack_oll" ||
          selectedCategory === "m4_time_attack_pll" ||
          selectedCategory === "scdb_set_drill") &&
          currentDrill.targetAlg && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900/50 p-3.5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                    Algoritmo
                  </span>
                  <button
                    type="button"
                    onClick={onToggleAlgRevealed}
                    className="inline-flex cursor-pointer items-center gap-1 rounded border border-zinc-700 bg-zinc-950 px-2 py-0.5 text-[11px] text-zinc-300"
                  >
                    {algRevealed ? (
                      <>
                        <EyeOff className="h-3 w-3" /> Ocultar
                      </>
                    ) : (
                      <>
                        <Eye className="h-3 w-3" /> Revelar
                      </>
                    )}
                  </button>
                </div>
                <p
                  className={`mt-1 font-mono text-sm ${
                    algRevealed
                      ? "text-emerald-300"
                      : "select-none blur-sm text-zinc-500"
                  }`}
                >
                  {currentDrill.targetAlg}
                </p>
              </div>
              {activeCaseStatus && onSetActiveCaseStatus ? (
                <StatusPills
                  value={activeCaseStatus}
                  onChange={onSetActiveCaseStatus}
                  compact
                />
              ) : (
                liveCase && (
                  <StatusPills
                    value={liveCase.status}
                    onChange={(st) => onSetCaseStatus(liveCase.id, st)}
                    compact
                  />
                )
              )}
            </div>
          )}

        {/* Timer Pad */}
        <div
          onPointerDown={onPadPointerDown}
          onPointerUp={onPadPointerUp}
          role="button"
          tabIndex={0}
          aria-label="Cronômetro de execução"
          className={`mt-5 flex min-h-[164px] cursor-pointer select-none flex-col items-center justify-center rounded-2xl border-2 p-6 transition ${
            timerState === "ready"
              ? "border-emerald-400 bg-emerald-500/15"
              : timerState === "holding"
                ? "border-amber-400 bg-amber-500/10"
                : timerState === "running"
                  ? "border-sky-400/70 bg-sky-500/10"
                  : "border-zinc-800 bg-zinc-950 hover:border-zinc-700"
          }`}
        >
          <div
            className={`font-mono text-5xl sm:text-6xl font-extrabold tabular-nums ${
              timerState === "ready"
                ? "text-emerald-400"
                : timerState === "holding"
                  ? "text-amber-300"
                  : "text-zinc-100"
            }`}
          >
            {(displayMs / 1000).toFixed(2)}
            <span className="ml-1 text-2xl font-semibold text-zinc-500">s</span>
          </div>

          {pendingTimeMs !== null && timerState === "stopped" && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {currentDrill.moveCount && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-400/15 px-3 py-0.5 font-mono text-xs font-bold text-amber-200">
                  <Gauge className="h-3.5 w-3.5" />
                  {(currentDrill.moveCount / (pendingTimeMs / 1000)).toFixed(2)} TPS
                </span>
              )}
              {selectedCategory === "m1_double_flicks" && (
                <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-0.5 font-mono text-xs font-bold text-emerald-200">
                  {(pendingTimeMs / 50).toFixed(0)} ms / flick (meta &lt;180 ms)
                </span>
              )}
            </div>
          )}

          <p className="mt-3 text-center text-xs text-zinc-400">
            {timerState === "idle" &&
              "Segure Espaço (ou toque aqui) até ficar verde e solte para iniciar."}
            {timerState === "holding" && "Segurando... aguarde ficar verde"}
            {timerState === "ready" && "PRONTO! Solte para iniciar"}
            {timerState === "running" && "Pressione qualquer tecla para PARAR"}
            {timerState === "stopped" && "Marque sua avaliação rápida abaixo."}
          </p>
        </div>

        {/* M3 Rotation marker + 1-click Feedback */}
        <div
          className={`mt-4 rounded-xl border p-4 transition ${
            pendingTimeMs !== null
              ? "border-amber-400/40 bg-amber-400/5"
              : "border-zinc-800/60 bg-zinc-900/30 opacity-50 pointer-events-none"
          }`}
        >
          {selectedCategory === "m3_back_slot" && (
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-2.5 text-xs">
              <span className="font-semibold text-zinc-300">
                Rotações Verticais (y / y&apos;) usadas:
              </span>
              <div className="inline-flex gap-1.5">
                {[
                  { val: 0, label: "0 Rotações (Meta ✓)" },
                  { val: 1, label: "1 Rotação" },
                  { val: 2, label: "2+ Rotações" },
                ].map((r) => (
                  <button
                    key={r.val}
                    type="button"
                    onClick={() => onSelectRotations(r.val)}
                    className={`cursor-pointer rounded-lg border px-2.5 py-1 font-mono text-xs font-bold ${
                      selectedRotations === r.val
                        ? r.val === 0
                          ? "border-emerald-400 bg-emerald-400/20 text-emerald-200"
                          : "border-rose-400 bg-rose-500/20 text-rose-200"
                        : "border-zinc-800 bg-zinc-900 text-zinc-400"
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid gap-2.5 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => onRecordFeedback("clean")}
              className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2.5 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25"
            >
              <CheckCircle2 className="h-4 w-4" />
              {categoryMeta.feedbackLabels.clean}
            </button>
            <button
              type="button"
              onClick={() => onRecordFeedback("pause")}
              className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-2.5 text-xs font-bold text-amber-200 hover:bg-amber-500/25"
            >
              <AlertCircle className="h-4 w-4" />
              {categoryMeta.feedbackLabels.pause}
            </button>
            <button
              type="button"
              onClick={() => onRecordFeedback("lockup")}
              className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2.5 text-xs font-bold text-rose-200 hover:bg-rose-500/25"
            >
              <Square className="h-3.5 w-3.5" />
              {categoryMeta.feedbackLabels.lockup}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
});
