"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Play,
  SlidersHorizontal,
  Zap,
} from "lucide-react";
import type {
  DailyPrescription,
  DailyPrescriptionBlock,
} from "@/lib/dailyPrescription";
import { DailyPrescriptionCard } from "./DailyPrescriptionCard";
import { ColorNeutralityGuideCard } from "./ColorNeutralityGuideCard";
import {
  COLOR_NEUTRALITY_MODES,
  getColorNeutralityModeConfig,
  type ColorNeutralityMode,
} from "@/data/colorNeutralityGuideData";
import type {
  DrillCategoryMeta,
  MemoFilter,
  TpsPoolFilter,
} from "@/data/drillsData";
import { SPEC_EXERCISES } from "@/data/trainingSpecData";
import type { DrillCategory, GrimoireDrillTarget } from "@/types/cfop";

const F2lCombinatorialLab = dynamic(
  () =>
    import("./F2lCombinatorialLab").then((m) => m.F2lCombinatorialLab),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-2xl border border-zinc-800/80 bg-zinc-950/60 py-14 text-center text-xs text-zinc-400">
        Carregando Laboratório F2L...
      </div>
    ),
  }
);

interface SessionExerciseConfigProps {
  grimoireDrillTarget?: GrimoireDrillTarget | null;
  onClearGrimoireTarget?: () => void;
  exerciseGroup: "spec" | "classic" | "f1_lab";
  onChangeExerciseGroup: (group: "spec" | "classic" | "f1_lab") => void;
  selectedCategory: DrillCategory;
  onSelectCategory: (cat: DrillCategory) => void;
  classicCategories: DrillCategoryMeta[];
  categoryMeta: DrillCategoryMeta;
  blindTwoLook: boolean;
  onChangeBlindTwoLook: (val: boolean) => void;
  crossInspectionMode: "unlimited" | "15s";
  onChangeCrossInspectionMode: (mode: "unlimited" | "15s") => void;
  colorNeutralityMode?: ColorNeutralityMode;
  onChangeColorNeutralityMode?: (mode: ColorNeutralityMode) => void;
  f2lFullScramble: boolean;
  onChangeF2lFullScramble: (val: boolean) => void;
  memoFilter: MemoFilter;
  onChangeMemoFilter: (val: MemoFilter) => void;
  tpsPool: TpsPoolFilter;
  onChangeTpsPool: (val: TpsPoolFilter) => void;
  customCasesCount: number;
  totalCasesCount: number;
  durationMinutes: 5 | 8 | 10;
  onChangeDurationMinutes: (min: 5 | 8 | 10) => void;
  onStartSession: () => void;
  onTrainGrimoireNow: () => void;
  dailyPrescription: DailyPrescription;
  completedDailyBlockIds?: string[];
  onLaunchPrescriptionBlock: (block: DailyPrescriptionBlock) => void;
  onOpenMethodGuide: () => void;
  onOpenTutorial?: () => void;
}

export const SessionExerciseConfig = React.memo(function SessionExerciseConfig({
  grimoireDrillTarget,
  onClearGrimoireTarget,
  exerciseGroup,
  onChangeExerciseGroup,
  selectedCategory,
  onSelectCategory,
  classicCategories,
  categoryMeta,
  blindTwoLook,
  onChangeBlindTwoLook,
  crossInspectionMode,
  onChangeCrossInspectionMode,
  colorNeutralityMode = "full_6",
  onChangeColorNeutralityMode,
  f2lFullScramble,
  onChangeF2lFullScramble,
  memoFilter,
  onChangeMemoFilter,
  tpsPool,
  onChangeTpsPool,
  customCasesCount,
  totalCasesCount,
  durationMinutes,
  onChangeDurationMinutes,
  onStartSession,
  onTrainGrimoireNow,
  dailyPrescription,
  completedDailyBlockIds = [],
  onLaunchPrescriptionBlock,
  onOpenMethodGuide,
  onOpenTutorial,
}: SessionExerciseConfigProps) {
  const [catalogExpanded, setCatalogExpanded] = useState(
    Boolean(grimoireDrillTarget && grimoireDrillTarget.cases.length > 0)
  );

  return (
    <div className="space-y-5">
      <DailyPrescriptionCard
        prescription={dailyPrescription}
        completedBlockIds={completedDailyBlockIds}
        onLaunchBlock={onLaunchPrescriptionBlock}
        onOpenMethodGuide={onOpenMethodGuide}
      />
      {/* Active Grimório Drill Banner */}
      {grimoireDrillTarget && grimoireDrillTarget.cases.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-400/40 bg-emerald-500/10 p-4">
          <div className="flex items-center gap-2.5 text-xs">
            <BookOpen className="h-4 w-4 text-emerald-400" />
            <div>
              <strong className="text-emerald-200">
                Conjunto carregado do Grimório: {grimoireDrillTarget.model} ·{" "}
                {grimoireDrillTarget.setLabel}
                {grimoireDrillTarget.subgroup
                  ? ` (${grimoireDrillTarget.subgroup})`
                  : ""}
              </strong>
              <span className="ml-2 font-mono text-zinc-300">
                {grimoireDrillTarget.cases.length} casos
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onTrainGrimoireNow}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-400 px-3 py-1.5 text-xs font-bold text-zinc-950 hover:bg-emerald-300"
            >
              <Play className="h-3 w-3 fill-current" />
              Treinar Agora
            </button>
            {onClearGrimoireTarget && (
              <button
                type="button"
                onClick={onClearGrimoireTarget}
                className="cursor-pointer rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-300"
              >
                Limpar
              </button>
            )}
          </div>
        </div>
      )}

      {/* Collapsible Full Exercise Catalog */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-zinc-800/80 bg-zinc-950/60 px-4 py-3">
        <button
          type="button"
          onClick={() => setCatalogExpanded((v) => !v)}
          aria-expanded={catalogExpanded}
          className="flex min-h-11 lg:min-h-9 flex-1 cursor-pointer items-center gap-2 text-left text-xs font-bold text-zinc-200 transition hover:text-amber-300"
        >
          <SlidersHorizontal className="h-4 w-4 shrink-0 text-amber-400" />
          <span>
            Explorar todos os exercícios e modos (opcional)
          </span>
          {catalogExpanded ? (
            <ChevronUp className="h-4 w-4 shrink-0 text-zinc-400" />
          ) : (
            <ChevronDown className="h-4 w-4 shrink-0 text-zinc-400" />
          )}
        </button>
        {onOpenTutorial && (
          <button
            type="button"
            onClick={onOpenTutorial}
            aria-label="Guia do módulo Treino Guiado"
            title="Como usar os exercícios"
            className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-300 transition hover:border-amber-400/50 hover:text-amber-300"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            <span>Ajuda</span>
          </button>
        )}
      </div>

      {catalogExpanded && (
        <>
          {/* Mode Pills inside Exercises */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onChangeExerciseGroup("spec")}
              className={`min-h-11 lg:min-h-9 cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                exerciseGroup === "spec"
                  ? "border-amber-400 bg-amber-400/15 text-amber-200"
                  : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Habilidades (Dedos · Olhar · Inspeção)
            </button>
            <button
              type="button"
              onClick={() => onChangeExerciseGroup("f1_lab")}
              className={`min-h-11 lg:min-h-9 cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                exerciseGroup === "f1_lab"
                  ? "border-violet-400 bg-violet-500/15 text-violet-200"
                  : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Eficiência F2L (&lt;6 movs)
            </button>
            <button
              type="button"
              onClick={() => onChangeExerciseGroup("classic")}
              className={`min-h-11 lg:min-h-9 cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                exerciseGroup === "classic"
                  ? "border-sky-400 bg-sky-400/15 text-sky-200"
                  : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Modos Clássicos &amp; Grimório
            </button>
          </div>

      {exerciseGroup === "f1_lab" ? (
        <F2lCombinatorialLab />
      ) : (
        <div className="rounded-2xl border border-zinc-800/90 bg-zinc-950/80 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-zinc-50">
                {exerciseGroup === "spec"
                  ? "Exercícios Técnicos de Alto Rendimento"
                  : "Modos Clássicos CFOP & Grimório"}
              </h2>
              <p className="mt-0.5 text-xs text-zinc-400">
                Selecione o protocolo, ajuste a duração e inicie o bloco cronometrado.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-semibold text-amber-300">
              <Zap className="h-3.5 w-3.5" />
              Treino Deliberado
            </span>
          </div>

          {exerciseGroup === "spec" ? (
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {SPEC_EXERCISES.map((ex) => {
                const active = selectedCategory === ex.id;
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => onSelectCategory(ex.id)}
                    className={`flex cursor-pointer flex-col justify-between rounded-2xl border p-4 text-left transition ${
                      active
                        ? "border-amber-400 bg-amber-400/10 ring-1 ring-amber-400/40"
                        : "border-zinc-800 bg-zinc-900/60 hover:border-zinc-700 hover:bg-zinc-900"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded bg-zinc-800 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                          {ex.code} · {ex.pillar}
                        </span>
                      </div>
                      <div
                        className={`mt-2 text-sm font-bold ${
                          active ? "text-amber-200" : "text-zinc-100"
                        }`}
                      >
                        {ex.title}
                      </div>
                      <div className="mt-0.5 text-[11px] font-medium text-emerald-300">
                        {ex.targetMetric}
                      </div>
                      <ul className="mt-2 space-y-1 text-[11px] leading-relaxed text-zinc-400">
                        {ex.mechanics.map((m) => (
                          <li key={m}>• {m}</li>
                        ))}
                      </ul>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {classicCategories.map((cat) => {
                const active = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => onSelectCategory(cat.id)}
                    className={`flex cursor-pointer flex-col justify-between rounded-2xl border p-4 text-left transition ${
                      active
                        ? "border-amber-400 bg-amber-400/10 ring-1 ring-amber-400/40"
                        : "border-zinc-800 bg-zinc-900/60 hover:border-zinc-700 hover:bg-zinc-900"
                    }`}
                  >
                    <div>
                      <span
                        className={`text-sm font-bold ${
                          active ? "text-amber-200" : "text-zinc-100"
                        }`}
                      >
                        {cat.title}
                      </span>
                      <p className="mt-0.5 text-[11px] font-medium text-zinc-400">
                        {cat.subtitle}
                      </p>
                      <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                        {cat.description}
                      </p>
                    </div>
                  </button>
                );
              })}
              {grimoireDrillTarget && (
                <button
                  type="button"
                  onClick={() => onSelectCategory("scdb_set_drill")}
                  className={`flex cursor-pointer flex-col justify-between rounded-2xl border p-4 text-left transition ${
                    selectedCategory === "scdb_set_drill"
                      ? "border-emerald-400 bg-emerald-500/10"
                      : "border-zinc-800 bg-zinc-900/60 hover:border-zinc-700"
                  }`}
                >
                  <div>
                    <span className="text-sm font-bold text-emerald-300">
                      Conjunto Grimório ({grimoireDrillTarget.setLabel})
                    </span>
                    <p className="mt-1 text-xs text-zinc-400">
                      Treinar {grimoireDrillTarget.cases.length} casos de{" "}
                      {grimoireDrillTarget.model}/{grimoireDrillTarget.setId}.
                    </p>
                  </div>
                </button>
              )}
            </div>
          )}

          {/* Protocol Options */}
          <div className="mt-5 rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-4">
            {selectedCategory === "c1_blind_f2l" && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-zinc-200">
                    Progressão C1 (Desacoplamento Visual-Motor)
                  </div>
                  <div className="text-[11px] text-zinc-500">
                    Evolua de 1 par cego para o protocolo Two-Look F2L (2 pares consecutivos às cegas).
                  </div>
                </div>
                <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-950 p-1">
                  <button
                    type="button"
                    onClick={() => onChangeBlindTwoLook(false)}
                    className={`cursor-pointer rounded-md px-3 py-1 text-xs font-semibold ${
                      !blindTwoLook
                        ? "bg-amber-400 text-zinc-950"
                        : "text-zinc-400"
                    }`}
                  >
                    1 Par Cego
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeBlindTwoLook(true)}
                    className={`cursor-pointer rounded-md px-3 py-1 text-xs font-semibold ${
                      blindTwoLook
                        ? "bg-amber-400 text-zinc-950"
                        : "text-zinc-400"
                    }`}
                  >
                    Two-Look F2L (2+2)
                  </button>
                </div>
              </div>
            )}

            {selectedCategory === "cross_planning" && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-zinc-200">
                    Modo de Inspeção (Cross + 1º Par)
                  </div>
                </div>
                <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-950 p-1">
                  {(
                    [
                      { id: "15s" as const, label: "15s (WCA)" },
                      { id: "unlimited" as const, label: "Ilimitada" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeCrossInspectionMode(opt.id)}
                      className={`cursor-pointer rounded-md px-3 py-1 text-xs font-semibold ${
                        crossInspectionMode === opt.id
                          ? "bg-amber-400 text-zinc-950"
                          : "text-zinc-400"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {selectedCategory === "i2_color_neutrality" && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-zinc-200">
                      Progressão de Neutralidade de Cores
                    </div>
                    <div className="text-[11px] text-zinc-400">
                      {getColorNeutralityModeConfig(colorNeutralityMode).stageHint}{" "}
                      · Meta{" "}
                      <span className="font-mono text-emerald-300">
                        {
                          getColorNeutralityModeConfig(colorNeutralityMode)
                            .targetLabel
                        }
                      </span>{" "}
                      (
                      {
                        getColorNeutralityModeConfig(colorNeutralityMode)
                          .accuracyGoal
                      }
                      )
                    </div>
                  </div>
                  {onChangeColorNeutralityMode && (
                    <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-950 p-1">
                      {COLOR_NEUTRALITY_MODES.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onChangeColorNeutralityMode(opt.id)}
                          className={`cursor-pointer rounded-md px-3 py-1 text-xs font-semibold transition ${
                            colorNeutralityMode === opt.id
                              ? "bg-amber-400 text-zinc-950"
                              : "text-zinc-400 hover:text-zinc-200"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <ColorNeutralityGuideCard activeMode={colorNeutralityMode} />
              </div>
            )}

            {selectedCategory === "f2l_lookahead" && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs font-semibold text-zinc-200">
                  Tipo de Scramble F2L
                </div>
                <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-950 p-1">
                  <button
                    type="button"
                    onClick={() => onChangeF2lFullScramble(false)}
                    className={`cursor-pointer rounded-md px-3 py-1 text-xs font-semibold ${
                      !f2lFullScramble
                        ? "bg-amber-400 text-zinc-950"
                        : "text-zinc-400"
                    }`}
                  >
                    Cruz Resolvida
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeF2lFullScramble(true)}
                    className={`cursor-pointer rounded-md px-3 py-1 text-xs font-semibold ${
                      f2lFullScramble
                        ? "bg-amber-400 text-zinc-950"
                        : "text-zinc-400"
                    }`}
                  >
                    Scramble 3×3 Completo
                  </button>
                </div>
              </div>
            )}

            {selectedCategory === "alg_memorization" && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs font-semibold text-zinc-200">
                  Filtro de Casos do Grimório
                </div>
                <select
                  value={memoFilter}
                  onChange={(e) =>
                    onChangeMemoFilter(e.target.value as MemoFilter)
                  }
                  className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-200"
                >
                  <option value="aprendendo_revisando">
                    Aprendendo &amp; Revisando (Recomendado)
                  </option>
                  <option value="nao_iniciado">Apenas Não Iniciados</option>
                  <option value="oll">Todos os OLL (57)</option>
                  <option value="pll">Todos os PLL (21)</option>
                  <option value="custom">
                    Apenas Customizados ({customCasesCount})
                  </option>
                  <option value="todos">Todos os Casos ({totalCasesCount})</option>
                </select>
              </div>
            )}

            {selectedCategory === "fingertricks_tps" && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-zinc-400">
                  <strong className="text-zinc-200">Modo 5x TPS</strong>
                </div>
                <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-950 p-1">
                  {(
                    [
                      { id: "all" as const, label: "Todos" },
                      { id: "oll_pll" as const, label: "OLL/PLL" },
                      { id: "custom" as const, label: `Custom (${customCasesCount})` },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeTpsPool(opt.id)}
                      className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold ${
                        tpsPool === opt.id
                          ? "bg-amber-400 text-zinc-950"
                          : "text-zinc-400"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {![
              "c1_blind_f2l",
              "cross_planning",
              "f2l_lookahead",
              "alg_memorization",
              "fingertricks_tps",
            ].includes(selectedCategory) && (
              <div className="text-xs text-zinc-400">
                <strong className="text-zinc-200">{categoryMeta.title}:</strong>{" "}
                {categoryMeta.description}
              </div>
            )}
          </div>

          {/* Duration + Start */}
          <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Duração Máxima da Sessão
              </label>
              <div className="inline-flex gap-2">
                {([5, 8, 10] as const).map((min) => (
                  <button
                    key={min}
                    type="button"
                    onClick={() => onChangeDurationMinutes(min)}
                    className={`cursor-pointer rounded-xl border px-4 py-2 font-mono text-sm font-bold transition ${
                      durationMinutes === min
                        ? "border-amber-400 bg-amber-400 text-zinc-950"
                        : "border-zinc-800 bg-zinc-900 text-zinc-300"
                    }`}
                  >
                    {min} min
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={onStartSession}
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-400 px-6 py-3 text-sm font-bold text-zinc-950 shadow-lg shadow-emerald-500/15 transition hover:bg-emerald-300"
            >
              <Play className="h-4 w-4 fill-current" />
              Iniciar Sessão ({durationMinutes} min)
            </button>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
});
