import type { SessionSubTab } from "@/components/SessionTab";
import {
  CFOP_SPLIT_BENCHMARKS,
  KINEMATIC_PROFILES,
  STYLE_TRACKS,
} from "@/data/trainingSpecData";
import type {
  DrillCategory,
  TrainingCurriculumState,
  TwoSidedPllCaseStat,
} from "@/types/cfop";

export interface DailyPrescriptionBlock {
  id: string;
  stepNumber: 1 | 2 | 3;
  role: "Passo 1 · Aquecimento" | "Passo 2 · Ponto Principal" | "Passo 3 · Foco da Semana";
  title: string;
  reason: string;
  durationMinutes: 5 | 8 | 10;
  suggestedBpm?: number;
  masteryCriteria: string;
  masteryAchieved: boolean;
  actionLabel: string;
  action: {
    subTab: SessionSubTab;
    category?: DrillCategory;
    exerciseGroup?: "spec" | "classic" | "f1_lab";
    startImmediately?: boolean;
  };
}

export interface DailyPrescription {
  profileLabel: string;
  styleLabel: string;
  activeWeek: 1 | 2 | 3;
  hasMeasuredSplits: boolean;
  bottleneckLabel: string;
  bottleneckDetail: string;
  recommendedBpm: number;
  blocks: DailyPrescriptionBlock[];
}

function getRecommendedBpm(
  profile: TrainingCurriculumState["targetProfile"],
  week: 1 | 2 | 3
): number {
  const baseByProfile: Record<TrainingCurriculumState["targetProfile"], number> = {
    sub30: 75,
    sub20: 90,
    sub15: 105,
    sub10: 120,
    sub7: 150,
    sub5: 195,
  };
  const base = baseByProfile[profile] ?? 105;
  if (week === 2) return Math.min(225, base + 15);
  if (week === 3) return Math.min(225, base + 10);
  return base;
}

function computeTwoSidedPllMastery(
  stats: Record<string, TwoSidedPllCaseStat>
): { achieved: boolean; summaryText: string } {
  const vals = Object.values(stats);
  const totalAttempts = vals.reduce((s, v) => s + v.attempts, 0);
  const totalCorrect = vals.reduce((s, v) => s + v.correct, 0);
  if (totalAttempts < 21) {
    return {
      achieved: false,
      summaryText: "Meta: acertar 90%+ dos casos sem precisar girar o cubo",
    };
  }
  const weightedAvg = Math.round(
    vals.reduce((s, v) => s + v.avgMs * v.attempts, 0) / totalAttempts
  );
  const acc = Math.round((totalCorrect / totalAttempts) * 100);
  const achieved = weightedAvg > 0 && weightedAvg <= 400 && acc >= 90;
  return {
    achieved,
    summaryText: achieved
      ? `Meta atingida: ${(weightedAvg / 1000).toFixed(2)}s e ${acc}% de acerto`
      : `Atual: ${(weightedAvg / 1000).toFixed(2)}s (${acc}%) · Meta: < 0,40s e 90%+`,
  };
}

export function buildDailyPrescription(
  curriculum: TrainingCurriculumState,
  twoSidedPllStats: Record<string, TwoSidedPllCaseStat>
): DailyPrescription {
  const profile =
    KINEMATIC_PROFILES.find((p) => p.id === curriculum.targetProfile) ??
    KINEMATIC_PROFILES[1];
  const style =
    STYLE_TRACKS.find((s) => s.id === curriculum.styleTrack) ?? STYLE_TRACKS[2];
  const recommendedBpm = getRecommendedBpm(
    curriculum.targetProfile,
    curriculum.activeWeek
  );

  const hasMeasuredSplits = Boolean(curriculum.splits.updatedAt);

  // 1. Find biggest CFOP bottleneck from splits (only if actually measured; otherwise default to F2L flow)
  const splits = curriculum.splits;
  const sumSplits =
    splits.crossMs +
    splits.f2lPair1Ms +
    splits.f2lPairs234Ms +
    splits.ollMs +
    splits.pllMs;
  const totalMs = Math.max(100, sumSplits || splits.totalMs);

  let worstBenchmark = CFOP_SPLIT_BENCHMARKS[2]; // F2L 2-4 is universal highest-leverage default
  if (hasMeasuredSplits) {
    let worstScore = -Infinity;
    for (const b of CFOP_SPLIT_BENCHMARKS) {
      const userMs = splits[b.key];
      const targetMs = b.targetsMs[curriculum.targetProfile] ?? b.targetsMs.sub20;
      const pct = (userMs / totalMs) * 100;
      const ratioOverTarget = userMs / Math.max(1, targetMs);
      const pctExcess = Math.max(0, pct - b.maxPct) / 10;
      const score = ratioOverTarget + pctExcess;
      if (score > worstScore) {
        worstScore = score;
        worstBenchmark = b;
      }
    }
  }

  const userBottleneckMs = splits[worstBenchmark.key];
  const targetBottleneckMs =
    worstBenchmark.targetsMs[curriculum.targetProfile] ??
    worstBenchmark.targetsMs.sub20;

  const bottleneckDetail = hasMeasuredSplits
    ? `Na sua medição, ${worstBenchmark.label} levou ${(
        userBottleneckMs / 1000
      ).toFixed(2)}s (alvo para ${profile.label}: ${(
        targetBottleneckMs / 1000
      ).toFixed(2)}s).`
    : `Roteiro equilibrado para ${profile.label}. Quando quiser descobrir sua fase mais lenta exata, meça na aba Meu Nível.`;

  const pllMastery = computeTwoSidedPllMastery(twoSidedPllStats);

  // Block 1: Warmup
  let warmupBlock: DailyPrescriptionBlock;
  if (curriculum.styleTrack === "motor") {
    warmupBlock = {
      id: "warmup-motor",
      stepNumber: 1,
      role: "Passo 1 · Aquecimento",
      title: "Soltar os Dedos: Giros Duplos (U2 e D2)",
      reason:
        "Aquece os dedos mantendo os polegares firmes na frente do cubo para evitar travadas.",
      durationMinutes: 5,
      masteryCriteria: "Meta: giros limpos sem soltar a pegada principal",
      masteryAchieved: false,
      actionLabel: "Começar Passo 1 (5 min)",
      action: {
        subTab: "today",
        category: "m1_double_flicks",
        exerciseGroup: "spec",
        startImmediately: true,
      },
    };
  } else if (curriculum.styleTrack === "combinatorial") {
    warmupBlock = {
      id: "warmup-comb",
      stepNumber: 1,
      role: "Passo 1 · Aquecimento",
      title: "Atalhos de F2L (Menos Movimentos)",
      reason:
        "Treina soluções curtas para encaixar pares sem precisar girar o cubo inteiro.",
      durationMinutes: 5,
      masteryCriteria: "Meta: resolver o par com 0 rotações do cubo",
      masteryAchieved: false,
      actionLabel: "Abrir Atalhos F2L",
      action: {
        subTab: "practice",
        category: "f1_f2l_efficient",
        exerciseGroup: "f1_lab",
        startImmediately: false,
      },
    };
  } else {
    warmupBlock = {
      id: "warmup-hybrid",
      stepNumber: 1,
      role: "Passo 1 · Aquecimento",
      title: "Ritmo no Metrônomo (1 Giro por Batida)",
      reason:
        "Acalma a mão e ensina seus olhos a procurarem o próximo par enquanto os dedos giram.",
      durationMinutes: 5,
      suggestedBpm: recommendedBpm,
      masteryCriteria: `Meta: seguir ${recommendedBpm} BPM sem parar entre os pares`,
      masteryAchieved: false,
      actionLabel: "Começar Passo 1 (5 min)",
      action: {
        subTab: "today",
        category: "c2_metronome",
        exerciseGroup: "spec",
        startImmediately: true,
      },
    };
  }

  // Block 2: Main focus / Bottleneck
  let bottleneckBlock: DailyPrescriptionBlock;
  if (worstBenchmark.key === "pllMs") {
    bottleneckBlock = {
      id: "bottleneck-pll",
      stepNumber: 2,
      role: "Passo 2 · Ponto Principal",
      title: "Reconhecer a PLL Olhando Só 2 Lados",
      reason:
        "Evita perder tempo girando o cubo ou o topo várias vezes no final da solve.",
      durationMinutes: 8,
      masteryCriteria: pllMastery.summaryText,
      masteryAchieved: pllMastery.achieved,
      actionLabel: "Começar Quiz de PLL",
      action: {
        subTab: "two_sided_pll",
        startImmediately: false,
      },
    };
  } else if (worstBenchmark.key === "ollMs") {
    bottleneckBlock = {
      id: "bottleneck-oll",
      stepNumber: 2,
      role: "Passo 2 · Ponto Principal",
      title: "Sequência Rápida de OLL",
      reason:
        "Repetir casos em sequência deixa o reconhecimento e a mão automáticos.",
      durationMinutes: 8,
      masteryCriteria: "Meta: executar os casos seguidos sem hesitar",
      masteryAchieved: false,
      actionLabel: "Começar Passo 2 (8 min)",
      action: {
        subTab: "today",
        category: "m4_time_attack_oll",
        exerciseGroup: "spec",
        startImmediately: true,
      },
    };
  } else if (worstBenchmark.key === "crossMs") {
    bottleneckBlock = {
      id: "bottleneck-cross",
      stepNumber: 2,
      role: "Passo 2 · Ponto Principal",
      title: "Achar a Melhor Cruz na Inspeção",
      reason:
        "Cruzes curtas (4 a 6 movimentos) deixam o começo da solve muito mais tranquilo.",
      durationMinutes: 8,
      masteryCriteria: "Meta: escolher a cor e planejar a cruz antes de girar",
      masteryAchieved: false,
      actionLabel: "Começar Passo 2 (8 min)",
      action: {
        subTab: "today",
        category: "i2_color_neutrality",
        exerciseGroup: "spec",
        startImmediately: true,
      },
    };
  } else if (worstBenchmark.key === "f2lPair1Ms") {
    bottleneckBlock = {
      id: "bottleneck-pair1",
      stepNumber: 2,
      role: "Passo 2 · Ponto Principal",
      title: "Planejar Cruz + 1º Par Sem Pressa",
      reason:
        "Elimina aquela travada clássica que acontece logo depois de terminar a cruz.",
      durationMinutes: 8,
      masteryCriteria: "Meta: enxergar a cruz e o 1º par antes de soltar o timer",
      masteryAchieved: false,
      actionLabel: "Começar Passo 2 (8 min)",
      action: {
        subTab: "today",
        category: "i1_unlimited_cross1",
        exerciseGroup: "spec",
        startImmediately: true,
      },
    };
  } else {
    bottleneckBlock = {
      id: "bottleneck-f2l",
      stepNumber: 2,
      role: "Passo 2 · Ponto Principal",
      title: "F2L Sem Olhar (Confiança nos Dedos)",
      reason:
        "Olhe o par, feche os olhos e encaixe. Isso libera sua visão para achar o próximo par.",
      durationMinutes: 8,
      masteryCriteria: "Meta: acertar o par de olhos fechados sem travar",
      masteryAchieved: false,
      actionLabel: "Começar Passo 2 (8 min)",
      action: {
        subTab: "today",
        category: "c1_blind_f2l",
        exerciseGroup: "spec",
        startImmediately: true,
      },
    };
  }

  // Block 3: Focus of the current week
  let weekBlock: DailyPrescriptionBlock;
  if (curriculum.activeWeek === 1) {
    weekBlock = {
      id: "week-1-focus",
      stepNumber: 3,
      role: "Passo 3 · Foco da Semana",
      title: "Solves Calmas Sem Nenhuma Parada",
      reason:
        "Gire na metade da sua velocidade máxima, mas proíba suas mãos de pararem durante o F2L.",
      durationMinutes: 8,
      masteryCriteria: "Meta: emendar um par no outro sem pausas bruscas",
      masteryAchieved: false,
      actionLabel: "Começar Passo 3 (8 min)",
      action: {
        subTab: "today",
        category: "c3_slow_solves",
        exerciseGroup: "spec",
        startImmediately: true,
      },
    };
  } else if (curriculum.activeWeek === 2) {
    weekBlock = {
      id: "week-2-focus",
      stepNumber: 3,
      role: "Passo 3 · Foco da Semana",
      title: "Encaixar Pares Atrás Sem Virar o Cubo",
      reason:
        "Aprender a encaixar nos cantos de trás (BR e BL) economiza rotações inteiras.",
      durationMinutes: 8,
      masteryCriteria: "Meta: resolver o par traseiro com 0 rotações do cubo",
      masteryAchieved: false,
      actionLabel: "Começar Passo 3 (8 min)",
      action: {
        subTab: "today",
        category: "m3_back_slot",
        exerciseGroup: "spec",
        startImmediately: true,
      },
    };
  } else {
    weekBlock = {
      id: "week-3-focus",
      stepNumber: 3,
      role: "Passo 3 · Foco da Semana",
      title: "Simulado de Campeonato (Ao5 / Ao12)",
      reason:
        "Hora de testar tudo o que você treinou respeitando os 15 segundos de inspeção.",
      durationMinutes: 10,
      masteryCriteria: "Meta: manter regularidade sem estourar os 15s",
      masteryAchieved: false,
      actionLabel: "Abrir Simulado WCA",
      action: {
        subTab: "phase_drills",
        startImmediately: false,
      },
    };
  }

  return {
    profileLabel: profile.label,
    styleLabel: style.title,
    activeWeek: curriculum.activeWeek,
    hasMeasuredSplits,
    bottleneckLabel: hasMeasuredSplits ? worstBenchmark.label : "Fluidez no F2L",
    bottleneckDetail,
    recommendedBpm,
    blocks: [warmupBlock, bottleneckBlock, weekBlock],
  };
}
