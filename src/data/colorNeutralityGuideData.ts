export type ColorNeutralityMode = "dual_2" | "quad_4" | "full_6";

export interface ColorNeutralityModeConfig {
  id: ColorNeutralityMode;
  label: string;
  shortLabel: string;
  faces: readonly string[];
  targetMs: number;
  targetLabel: string;
  accuracyGoal: string;
  stageHint: string;
}

export const COLOR_NEUTRALITY_MODES: readonly ColorNeutralityModeConfig[] = [
  {
    id: "dual_2",
    label: "2 Cores (Dual)",
    shortLabel: "2 Cores",
    faces: ["D", "U"],
    targetMs: 2500,
    targetLabel: "< 2,5s",
    accuracyGoal: "≥ 85% acerto",
    stageHint: "Branca ↔ Amarela",
  },
  {
    id: "quad_4",
    label: "4 Cores (2 Pares)",
    shortLabel: "4 Cores",
    faces: ["D", "U", "F", "B"],
    targetMs: 3500,
    targetLabel: "< 3,5s",
    accuracyGoal: "≥ 75% acerto",
    stageHint: "Branca/Amarela + Verde/Azul",
  },
  {
    id: "full_6",
    label: "6 Cores (Total)",
    shortLabel: "6 Cores",
    faces: ["D", "U", "F", "B", "R", "L"],
    targetMs: 4000,
    targetLabel: "< 4,0s",
    accuracyGoal: "≥ 75% acerto",
    stageHint: "Todas as faces (WCA)",
  },
] as const;

export function getColorNeutralityModeConfig(
  mode: ColorNeutralityMode
): ColorNeutralityModeConfig {
  return (
    COLOR_NEUTRALITY_MODES.find((m) => m.id === mode) ??
    COLOR_NEUTRALITY_MODES[2]
  );
}

export interface GradualGoalStep {
  level: string;
  title: string;
  mode: ColorNeutralityMode;
  timeGoal: string;
  accuracyGoal: string;
  focus: string;
}

export const I2_GRADUAL_GOALS: readonly GradualGoalStep[] = [
  {
    level: "Etapa 1",
    title: "Dual sem pressa",
    mode: "dual_2",
    timeGoal: "< 5,0s",
    accuracyGoal: "≥ 80% acerto",
    focus: "Conte peças já alinhadas ou a 1 giro na Branca e Amarela.",
  },
  {
    level: "Etapa 2",
    title: "Dual ágil",
    mode: "dual_2",
    timeGoal: "< 2,5s",
    accuracyGoal: "≥ 85% acerto",
    focus: "Descarte rápido a face ruim e use ordem relativa (D/D' no fim).",
  },
  {
    level: "Etapa 3",
    title: "Expansão 4 Cores",
    mode: "quad_4",
    timeGoal: "< 3,5s",
    accuracyGoal: "≥ 75% acerto",
    focus: "Inclua Verde ↔ Azul mantendo o mesmo reflexo de varredura.",
  },
  {
    level: "Etapa 4",
    title: "Meta I2 (6 Cores)",
    mode: "full_6",
    timeGoal: "< 4,0s",
    accuracyGoal: "≥ 75% acerto",
    focus: "Compare os 3 pares de opostas e revise a solução #1 ao errar.",
  },
] as const;

export const I2_RECOGNITION_TIPS: readonly string[] = [
  "Busque peças grátis primeiro (1–2s): conte quantos meios já estão no centro correto ou a apenas 1 giro (R/L/F/B).",
  "Pense na ordem relativa das 4 laterais: montar a cruz fora de alinhamento e fechar com D, D' ou D2 costuma economizar 1 a 2 movimentos.",
  "Varra por pares opostos: se uma face tem 0 meios fáceis, pule logo para a próxima em vez de calcular a cruz inteira.",
  "Ao errar a cor, execute no cubo os 2 primeiros movimentos da solução #1 do solver para entender qual atalho encurtou a cruz.",
] as const;

export interface ColorCycleInfo {
  color: string;
  opposite: string;
  hex: string;
  clockwiseSides: string;
}

/**
 * Ciclo horário olhando diretamente para a face da cruz (orientação WCA padrão:
 * Branca em U, Amarela em D, Verde em F, Azul em B, Vermelha em R, Laranja em L).
 */
export const I2_COLOR_CYCLES: readonly ColorCycleInfo[] = [
  {
    color: "Amarela",
    opposite: "Branca",
    hex: "#facc15",
    clockwiseSides: "Verde → Vermelha → Azul → Laranja",
  },
  {
    color: "Branca",
    opposite: "Amarela",
    hex: "#f8fafc",
    clockwiseSides: "Verde → Laranja → Azul → Vermelha",
  },
  {
    color: "Verde",
    opposite: "Azul",
    hex: "#22c55e",
    clockwiseSides: "Branca → Vermelha → Amarela → Laranja",
  },
  {
    color: "Azul",
    opposite: "Verde",
    hex: "#3b82f6",
    clockwiseSides: "Branca → Laranja → Amarela → Vermelha",
  },
  {
    color: "Vermelha",
    opposite: "Laranja",
    hex: "#ef4444",
    clockwiseSides: "Branca → Azul → Amarela → Verde",
  },
  {
    color: "Laranja",
    opposite: "Vermelha",
    hex: "#f97316",
    clockwiseSides: "Branca → Verde → Amarela → Azul",
  },
] as const;
