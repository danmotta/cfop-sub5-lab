"use client";

import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import {
  ArrowLeft,
  BookOpen,
  Compass,
  Gauge,
  Layers,
  Play,
  Sparkles,
  Target,
} from "lucide-react";
import type { DrillCategory, GrimoireDrillTarget } from "@/types/cfop";

const F2lCombinatorialLab = dynamic(
  () =>
    import("./F2lCombinatorialLab").then((m) => m.F2lCombinatorialLab),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-2xl border border-zinc-800/80 bg-zinc-950/60 py-14 text-center text-xs text-zinc-400">
        Carregando Atalhos de F2L...
      </div>
    ),
  }
);

export type CubeStageFilter =
  | "all"
  | "cross"
  | "f2l"
  | "last_layer"
  | "speed_sim";

interface StagePracticeItem {
  id: string;
  stage: Exclude<CubeStageFilter, "all">;
  stageLabel: string;
  title: string;
  summary: string;
  goal: string;
  defaultMinutes: 5 | 8 | 10;
  kind:
    | { type: "drill"; category: DrillCategory; suggestedBpm?: number }
    | { type: "two_sided_pll" }
    | { type: "phase_drills"; mode: "isolation" | "wca_ghost" }
    | { type: "f1_lab" };
}

const STAGE_ITEMS: StagePracticeItem[] = [
  // 1. CRUZ & INSPEÇÃO
  {
    id: "st-best-cross",
    stage: "cross",
    stageLabel: "Cruz & Inspeção",
    title: "Escolher a Melhor Cruz",
    summary:
      "Compare as cores e descubra qual lado entrega a cruz mais curta (4 a 6 movimentos).",
    goal: "Achar cruzes fáceis sem ficar preso a uma cor só",
    defaultMinutes: 5,
    kind: { type: "drill", category: "i2_color_neutrality" },
  },
  {
    id: "st-cross-plus-1",
    stage: "cross",
    stageLabel: "Cruz & Inspeção",
    title: "Planejar Cruz + 1º Par Sem Pressa",
    summary:
      "Planeje com calma sem limite de 15s e depois faça de olhos fechados para zerar a parada após a cruz.",
    goal: "Emendar a cruz direto no primeiro par",
    defaultMinutes: 8,
    kind: { type: "drill", category: "i1_unlimited_cross1" },
  },
  {
    id: "st-cross-15s",
    stage: "cross",
    stageLabel: "Cruz & Inspeção",
    title: "Cruz com Inspeção de 15 Segundos",
    summary:
      "Treine planejar toda a cruz dentro do tempo oficial de campeonato.",
    goal: "Resolver a cruz em menos de 2 segundos",
    defaultMinutes: 5,
    kind: { type: "drill", category: "cross_planning" },
  },
  {
    id: "st-phase-isolation",
    stage: "cross",
    stageLabel: "Cruz & Inspeção",
    title: "Treinar Só Uma Fase Isolada",
    summary:
      "Cronometre apenas a Cruz, apenas o 1º Par ou apenas o final da solve com gabarito ótimo.",
    goal: "Repetir várias vezes a mesma etapa em poucos minutos",
    defaultMinutes: 5,
    kind: { type: "phase_drills", mode: "isolation" },
  },

  // 2. F2L & FLUIDEZ
  {
    id: "st-slow-solves",
    stage: "f2l",
    stageLabel: "F2L & Fluidez",
    title: "Solves Calmas Sem Nenhuma Parada",
    summary:
      "Gire mais devagar (50–60% da velocidade), mas sem deixar as mãos pararem procurando peças.",
    goal: "Fazer 20 resoluções seguidas sem travar",
    defaultMinutes: 8,
    kind: { type: "drill", category: "c3_slow_solves" },
  },
  {
    id: "st-metronome",
    stage: "f2l",
    stageLabel: "F2L & Fluidez",
    title: "Ritmo no Metrônomo (1 Giro por Batida)",
    summary:
      "Siga o clique constante do metrônomo para acostumar os olhos a buscarem o próximo par.",
    goal: "Zero paradas entre os 4 pares do F2L",
    defaultMinutes: 5,
    kind: { type: "drill", category: "c2_metronome", suggestedBpm: 105 },
  },
  {
    id: "st-blind-f2l",
    stage: "f2l",
    stageLabel: "F2L & Fluidez",
    title: "F2L Sem Olhar (Memória Muscular)",
    summary:
      "Olhe o par, feche os olhos e encaixe. Quando seus dedos sabem o caminho, seus olhos ficam livres.",
    goal: "Encaixar 1 (ou 2) pares de olhos fechados",
    defaultMinutes: 8,
    kind: { type: "drill", category: "c1_blind_f2l" },
  },
  {
    id: "st-back-slot",
    stage: "f2l",
    stageLabel: "F2L & Fluidez",
    title: "Encaixar nos Cantos de Trás Sem Virar o Cubo",
    summary:
      "Aprenda a resolver os pares traseiros (BR e BL) sem perder tempo girando o cubo todo.",
    goal: "0 rotações do cubo durante o encaixe",
    defaultMinutes: 8,
    kind: { type: "drill", category: "m3_back_slot" },
  },
  {
    id: "st-f2l-shortcuts",
    stage: "f2l",
    stageLabel: "F2L & Fluidez",
    title: "Atalhos Inteligentes de F2L (<6 Movimentos)",
    summary:
      "Compare o jeito longo com atalhos curtos (Keyhole, Sledgehammer e slots livres).",
    goal: "Economizar giros nos casos mais chatos",
    defaultMinutes: 5,
    kind: { type: "f1_lab" },
  },

  // 3. OLL & PLL (ÚLTIMA CAMADA)
  {
    id: "st-2sided-pll",
    stage: "last_layer",
    stageLabel: "OLL & PLL",
    title: "Quiz: Reconhecer PLL Olhando Só 2 Lados",
    summary:
      "Identifique qual é a PLL sem precisar girar o cubo nem rodar a camada de cima.",
    goal: "Acertar rápido com 90%+ de precisão",
    defaultMinutes: 5,
    kind: { type: "two_sided_pll" },
  },
  {
    id: "st-grimorio-memo",
    stage: "last_layer",
    stageLabel: "OLL & PLL",
    title: "Fixar Casos em Aprendizado (Grimório)",
    summary:
      "Sorteia os algoritmos que você marcou como 'Aprendendo' ou 'Revisando' para testar de memória.",
    goal: "Lembrar e executar sem precisar espiar a cola",
    defaultMinutes: 8,
    kind: { type: "drill", category: "alg_memorization" },
  },
  {
    id: "st-oll-attack",
    stage: "last_layer",
    stageLabel: "OLL & PLL",
    title: "Sequência Rápida de 10 OLLs",
    summary:
      "Execute 10 casos de OLL em sequência para deixar as mãos no piloto automático.",
    goal: "Diminuir a hesitação antes de começar o algoritmo",
    defaultMinutes: 5,
    kind: { type: "drill", category: "m4_time_attack_oll" },
  },
  {
    id: "st-pll-attack",
    stage: "last_layer",
    stageLabel: "OLL & PLL",
    title: "Sequência Completa das 21 PLLs",
    summary:
      "Passe por todas as 21 PLLs seguidas medindo seu ritmo e limpeza de execução.",
    goal: "Fechar todas as PLLs sem travar os dedos",
    defaultMinutes: 8,
    kind: { type: "drill", category: "m4_time_attack_pll" },
  },
  {
    id: "st-ll-flow",
    stage: "last_layer",
    stageLabel: "OLL & PLL",
    title: "Última Camada Completa (OLL + PLL)",
    summary:
      "Receba o cubo já com o F2L pronto e resolva OLL + PLL + ajuste final de uma vez.",
    goal: "Transição limpa entre OLL e PLL",
    defaultMinutes: 8,
    kind: { type: "drill", category: "last_layer_flow" },
  },

  // 4. DEDOS & SIMULADO
  {
    id: "st-double-flicks",
    stage: "speed_sim",
    stageLabel: "Dedos & Campeonato",
    title: "Giros Duplos Rápidos (U2 e D2)",
    summary:
      "Treine o movimento indicador + médio para fazer giros duplos num único toque.",
    goal: "Manter os polegares firmes na frente do cubo",
    defaultMinutes: 5,
    kind: { type: "drill", category: "m1_double_flicks" },
  },
  {
    id: "st-push-pull",
    stage: "speed_sim",
    stageLabel: "Dedos & Campeonato",
    title: "Velocidade de Dedos Sem Soltar a Pegada",
    summary:
      "Ciclos contínuos de R U R' U' e R' F R F' para ganhar agilidade e precisão.",
    goal: "Girar rápido sem reposicionar a mão toda",
    defaultMinutes: 5,
    kind: { type: "drill", category: "m2_push_pull" },
  },
  {
    id: "st-5x-tps",
    stage: "speed_sim",
    stageLabel: "Dedos & Campeonato",
    title: "Explosão: 5x o Mesmo Algoritmo",
    summary:
      "Repita o mesmo caso 5 vezes seguidas o mais rápido e limpo que conseguir.",
    goal: "Descobrir sua velocidade máxima nos algoritmos que já domina",
    defaultMinutes: 5,
    kind: { type: "drill", category: "fingertricks_tps" },
  },
  {
    id: "st-wca-sim",
    stage: "speed_sim",
    stageLabel: "Dedos & Campeonato",
    title: "Simulado de Campeonato (Ao5 / Ao12)",
    summary:
      "Média oficial com inspeção rígida de 15 segundos (+2 / DNF) disputando contra um ritmo alvo (Ghost).",
    goal: "Testar sua média sob pressão real de torneio",
    defaultMinutes: 10,
    kind: { type: "phase_drills", mode: "wca_ghost" },
  },
];

interface PracticeByStageViewProps {
  durationMinutes: 5 | 8 | 10;
  onChangeDurationMinutes: (min: 5 | 8 | 10) => void;
  grimoireDrillTarget?: GrimoireDrillTarget | null;
  onClearGrimoireTarget?: () => void;
  onStartGrimoireDrill: () => void;
  onLaunchDrill: (
    category: DrillCategory,
    minutes: 5 | 8 | 10,
    suggestedBpm?: number
  ) => void;
  onOpenTwoSidedPll: () => void;
  onOpenPhaseDrills: () => void;
}

export const PracticeByStageView = React.memo(function PracticeByStageView({
  durationMinutes,
  onChangeDurationMinutes,
  grimoireDrillTarget,
  onClearGrimoireTarget,
  onStartGrimoireDrill,
  onLaunchDrill,
  onOpenTwoSidedPll,
  onOpenPhaseDrills,
}: PracticeByStageViewProps) {
  const [stageFilter, setStageFilter] = useState<CubeStageFilter>("all");
  const [showingF1Lab, setShowingF1Lab] = useState(false);

  const visibleItems = useMemo(() => {
    if (stageFilter === "all") return STAGE_ITEMS;
    return STAGE_ITEMS.filter((item) => item.stage === stageFilter);
  }, [stageFilter]);

  if (showingF1Lab) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => setShowingF1Lab(false)}
          className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs font-bold text-zinc-200 transition hover:border-amber-400/50 hover:text-amber-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar para Praticar por Etapa
        </button>
        <F2lCombinatorialLab />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Active Grimório Set Banner (1-click start) */}
      {grimoireDrillTarget && grimoireDrillTarget.cases.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-400/40 bg-emerald-500/10 p-4">
          <div className="flex items-center gap-2.5 text-xs">
            <BookOpen className="h-4 w-4 shrink-0 text-emerald-400" />
            <div>
              <strong className="text-emerald-200">
                Conjunto vindo do Grimório: {grimoireDrillTarget.model} ·{" "}
                {grimoireDrillTarget.setLabel}
                {grimoireDrillTarget.subgroup
                  ? ` (${grimoireDrillTarget.subgroup})`
                  : ""}
              </strong>
              <span className="ml-2 font-mono text-zinc-300">
                {grimoireDrillTarget.cases.length} casos prontos
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onStartGrimoireDrill}
              className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-400 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-emerald-300"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Treinar Conjunto Agora
            </button>
            {onClearGrimoireTarget && (
              <button
                type="button"
                onClick={onClearGrimoireTarget}
                className="min-h-11 lg:min-h-9 cursor-pointer rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-300"
              >
                Remover
              </button>
            )}
          </div>
        </div>
      )}

      {/* Stage Filter Bar + Global Session Duration */}
      <section className="rounded-2xl border border-zinc-800/90 bg-zinc-950/80 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-zinc-100">
              Escolha qual parte do cubo você quer melhorar agora
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              Clique em <strong>Começar</strong> em qualquer card para abrir o cronômetro na hora.
            </p>
          </div>

          {/* Quick Duration Picker */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-zinc-400">Tempo:</span>
            <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-900 p-1">
              {([5, 8, 10] as const).map((min) => (
                <button
                  key={min}
                  type="button"
                  onClick={() => onChangeDurationMinutes(min)}
                  className={`min-h-9 cursor-pointer rounded-lg px-2.5 py-1 font-mono text-xs font-bold transition ${
                    durationMinutes === min
                      ? "bg-amber-400 text-zinc-950"
                      : "text-zinc-400 hover:text-zinc-100"
                  }`}
                >
                  {min}m
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Stage Pills */}
        <div className="mt-4 flex flex-wrap gap-2">
          {(
            [
              { id: "all" as const, label: "Todas as Etapas", icon: Sparkles },
              { id: "cross" as const, label: "1. Cruz & Inspeção", icon: Compass },
              { id: "f2l" as const, label: "2. F2L & Fluidez", icon: Layers },
              { id: "last_layer" as const, label: "3. OLL & PLL", icon: Target },
              {
                id: "speed_sim" as const,
                label: "4. Dedos & Campeonato",
                icon: Gauge,
              },
            ] as const
          ).map((pill) => {
            const Icon = pill.icon;
            const active = stageFilter === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => setStageFilter(pill.id)}
                className={`inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                  active
                    ? "border-amber-400 bg-amber-400 text-zinc-950 shadow-sm"
                    : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700 hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{pill.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Cards Grid */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {visibleItems.map((item) => {
          const isInteractiveTool = item.kind.type !== "drill";
          return (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-zinc-800/90 bg-[#111115] p-4 transition hover:border-zinc-700"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                    {item.stageLabel}
                  </span>
                  <span className="font-mono text-[11px] text-zinc-400">
                    {isInteractiveTool ? "Livre" : `${durationMinutes} min`}
                  </span>
                </div>

                <h3 className="mt-2.5 text-sm font-bold text-zinc-100">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                  {item.summary}
                </p>
              </div>

              <div className="mt-4 space-y-3 border-t border-zinc-800/80 pt-3">
                <div className="text-[11px] font-medium text-emerald-300">
                  Objetivo: {item.goal}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (item.kind.type === "drill") {
                      onLaunchDrill(
                        item.kind.category,
                        durationMinutes,
                        item.kind.suggestedBpm
                      );
                    } else if (item.kind.type === "two_sided_pll") {
                      onOpenTwoSidedPll();
                    } else if (item.kind.type === "phase_drills") {
                      onOpenPhaseDrills();
                    } else if (item.kind.type === "f1_lab") {
                      setShowingF1Lab(true);
                    }
                  }}
                  className="inline-flex min-h-11 lg:min-h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-zinc-950 transition hover:bg-amber-300"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Começar
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
});
