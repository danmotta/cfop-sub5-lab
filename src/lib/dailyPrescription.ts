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
  role: "1. Aquecimento" | "2. Seu Maior Gargalo" | "3. Foco da Semana";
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
  };
}

export interface DailyPrescription {
  profileLabel: string;
  styleLabel: string;
  activeWeek: 1 | 2 | 3;
  bottleneckLabel: string;
  bottleneckDetail: string;
  recommendedBpm: number;
  blocks: DailyPrescriptionBlock[];
}

function getRecommendedBpm(
  profile: TrainingCurriculumState["targetProfile"],
  week: 1 | 2 | 3
): number {
  if (week === 1) {
    return profile === "sub5" ? 150 : 105;
  }
  if (week === 2) {
    if (profile === "sub5") return 225;
    if (profile === "sub7") return 165;
    return 120;
  }
  return profile === "sub5" ? 210 : 165;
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
      summaryText: "Meta: reconhecer em menos de 0,40s com 90%+ de acerto",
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

  // 1. Find biggest CFOP bottleneck from splits
  const splits = curriculum.splits;
  const sumSplits =
    splits.crossMs +
    splits.f2lPair1Ms +
    splits.f2lPairs234Ms +
    splits.ollMs +
    splits.pllMs;
  const totalMs = Math.max(100, sumSplits || splits.totalMs);

  let worstBenchmark = CFOP_SPLIT_BENCHMARKS[2]; // default F2L 2-4
  let worstScore = -Infinity;

  for (const b of CFOP_SPLIT_BENCHMARKS) {
    const userMs = splits[b.key];
    const targetMs = b.targetsMs[curriculum.targetProfile];
    const pct = (userMs / totalMs) * 100;
    const ratioOverTarget = userMs / Math.max(1, targetMs);
    const pctExcess = Math.max(0, pct - b.maxPct) / 10;
    const score = ratioOverTarget + pctExcess;
    if (score > worstScore) {
      worstScore = score;
      worstBenchmark = b;
    }
  }

  const userBottleneckMs = splits[worstBenchmark.key];
  const targetBottleneckMs = worstBenchmark.targetsMs[curriculum.targetProfile];
  const bottleneckDetail = `Seu tempo atual nesta fase é ${(
    userBottleneckMs / 1000
  ).toFixed(2)}s (ideal para ${profile.label}: ${(
    targetBottleneckMs / 1000
  ).toFixed(2)}s).`;

  const pllMastery = computeTwoSidedPllMastery(twoSidedPllStats);

  // Block 1: Warmup based on style track
  let warmupBlock: DailyPrescriptionBlock;
  if (curriculum.styleTrack === "motor") {
    warmupBlock = {
      id: "warmup-motor",
      role: "1. Aquecimento",
      title: "M1 · Giros Duplos Rápidos (U2 e D2)",
      reason:
        "Na sua trilha de velocidade pura, aquecer os dedos sem soltar a pegada evita travadas no resto do treino.",
      durationMinutes: 5,
      masteryCriteria: "Meta: fazer U2 e D2 em menos de 0,18s sem perder a pegada",
      masteryAchieved: false,
      actionLabel: "Iniciar Aquecimento",
      action: {
        subTab: "exercises",
        category: "m1_double_flicks",
        exerciseGroup: "spec",
      },
    };
  } else if (curriculum.styleTrack === "combinatorial") {
    warmupBlock = {
      id: "warmup-comb",
      role: "1. Aquecimento",
      title: "F1 · F2L Curto (Menos de 6 Movimentos)",
      reason:
        "Na sua trilha de eficiência, começar pensando em soluções curtas reduz o total de giros da solve.",
      durationMinutes: 5,
      masteryCriteria: "Meta: resolver o par sem girar o cubo todo (0 rotações y)",
      masteryAchieved: false,
      actionLabel: "Abrir Lab F2L",
      action: {
        subTab: "exercises",
        category: "f1_f2l_efficient",
        exerciseGroup: "f1_lab",
      },
    };
  } else {
    warmupBlock = {
      id: "warmup-hybrid",
      role: "1. Aquecimento",
      title: "C2 · Ritmo no Metrônomo (1 Giro por Batida)",
      reason:
        "Aquecer no metrônomo acalma a mão e treina o olho para procurar a próxima peça enquanto você gira.",
      durationMinutes: 5,
      suggestedBpm: recommendedBpm,
      masteryCriteria: `Meta: manter ${recommendedBpm} BPM sem pausas entre os pares`,
      masteryAchieved: false,
      actionLabel: "Iniciar com Metrônomo",
      action: {
        subTab: "exercises",
        category: "c2_metronome",
        exerciseGroup: "spec",
      },
    };
  }

  // Block 2: Attack the biggest bottleneck
  let bottleneckBlock: DailyPrescriptionBlock;
  if (worstBenchmark.key === "pllMs") {
    bottleneckBlock = {
      id: "bottleneck-pll",
      role: "2. Seu Maior Gargalo",
      title: "C4 · Reconhecer PLL Olhando Só 2 Lados",
      reason:
        "A sua maior perda de tempo está na PLL. Reconhecer o caso sem girar o cubo economiza até 0,5s por solve.",
      durationMinutes: 8,
      masteryCriteria: pllMastery.summaryText,
      masteryAchieved: pllMastery.achieved,
      actionLabel: "Treinar 2-Sided PLL",
      action: {
        subTab: "two_sided_pll",
      },
    };
  } else if (worstBenchmark.key === "ollMs") {
    bottleneckBlock = {
      id: "bottleneck-oll",
      role: "2. Seu Maior Gargalo",
      title: "M4 · Sequência Rápida de 10 OLLs",
      reason:
        "A sua maior perda de tempo está na OLL. Repetir casos seguidos automatiza a mão e reduz a hesitação.",
      durationMinutes: 8,
      masteryCriteria: "Meta: média abaixo de 1,00s por caso sem pausar entre eles",
      masteryAchieved: false,
      actionLabel: "Iniciar Bloco OLL",
      action: {
        subTab: "exercises",
        category: "m4_time_attack_oll",
        exerciseGroup: "spec",
      },
    };
  } else if (worstBenchmark.key === "crossMs") {
    bottleneckBlock = {
      id: "bottleneck-cross",
      role: "2. Seu Maior Gargalo",
      title: "I2 · Escolher a Melhor Cruz (Qualquer Cor)",
      reason:
        "Sua Cruz está levando mais tempo que o ideal. Achar cruzes de 4 a 6 movimentos facilita muito o começo da solve.",
      durationMinutes: 8,
      masteryCriteria: "Meta: escolher a cor e planejar a cruz em menos de 4s",
      masteryAchieved: false,
      actionLabel: "Treinar Cruz Ótima",
      action: {
        subTab: "exercises",
        category: "i2_color_neutrality",
        exerciseGroup: "spec",
      },
    };
  } else if (worstBenchmark.key === "f2lPair1Ms") {
    bottleneckBlock = {
      id: "bottleneck-pair1",
      role: "2. Seu Maior Gargalo",
      title: "I1 · Planejar Cruz + 1º Par Sem Pressa",
      reason:
        "A transição da Cruz para o 1º Par está demorando. Treinar sem relógio de 15s ensina seu cérebro a enxergar o par antes de começar.",
      durationMinutes: 8,
      masteryCriteria: "Meta: baixar o tempo de planejamento até caber em menos de 12s",
      masteryAchieved: false,
      actionLabel: "Treinar Cross+1",
      action: {
        subTab: "exercises",
        category: "i1_unlimited_cross1",
        exerciseGroup: "spec",
      },
    };
  } else {
    bottleneckBlock = {
      id: "bottleneck-f2l",
      role: "2. Seu Maior Gargalo",
      title: "C1 · F2L às Cegas (Confiança Muscular)",
      reason:
        "Os pares 2 a 4 do F2L são o seu maior gargalo. Planejar o par e fazer sem olhar libera seus olhos para o próximo par.",
      durationMinutes: 8,
      masteryCriteria: "Meta: acertar o par sem olhar e evoluir para 2 pares seguidos",
      masteryAchieved: false,
      actionLabel: "Treinar F2L às Cegas",
      action: {
        subTab: "exercises",
        category: "c1_blind_f2l",
        exerciseGroup: "spec",
      },
    };
  }

  // Block 3: Focus of the current periodization week
  let weekBlock: DailyPrescriptionBlock;
  if (curriculum.activeWeek === 1) {
    weekBlock = {
      id: "week-1-focus",
      role: "3. Foco da Semana",
      title: "C3 · Solves Lentas Sem Nenhuma Pausa",
      reason:
        "Na Semana 1, o objetivo não é girar rápido, mas sim eliminar paradas e cortes no ritmo durante todo o F2L.",
      durationMinutes: 8,
      masteryCriteria: "Meta: 20 solves seguidas sem travar mais que 0,20s",
      masteryAchieved: false,
      actionLabel: "Iniciar Slow Solves",
      action: {
        subTab: "exercises",
        category: "c3_slow_solves",
        exerciseGroup: "spec",
      },
    };
  } else if (curriculum.activeWeek === 2) {
    weekBlock = {
      id: "week-2-focus",
      role: "3. Foco da Semana",
      title: "M3 · Encaixar Pares Atrás Sem Girar o Cubo",
      reason:
        "Na Semana 2, o foco é velocidade fluida. Resolver os cantos de trás (BR/BL) sem girar o cubo economiza muito tempo.",
      durationMinutes: 8,
      masteryCriteria: "Meta: menos de 1,20s por par traseiro com 0 rotações",
      masteryAchieved: false,
      actionLabel: "Treinar Back-Slot",
      action: {
        subTab: "exercises",
        category: "m3_back_slot",
        exerciseGroup: "spec",
      },
    };
  } else {
    weekBlock = {
      id: "week-3-focus",
      role: "3. Foco da Semana",
      title: "Simulação WCA (Ao5 / Ao12) Contra o Ghost",
      reason:
        "Na Semana 3, é hora de testar tudo sob pressão real com inspeção rígida de 15 segundos.",
      durationMinutes: 10,
      masteryCriteria: "Meta: manter seus tempos regulares (desvio padrão ≤ 0,45s)",
      masteryAchieved: false,
      actionLabel: "Abrir Simulação WCA",
      action: {
        subTab: "phase_drills",
      },
    };
  }

  return {
    profileLabel: profile.label,
    styleLabel: style.title,
    activeWeek: curriculum.activeWeek,
    bottleneckLabel: worstBenchmark.label,
    bottleneckDetail,
    recommendedBpm,
    blocks: [warmupBlock, bottleneckBlock, weekBlock],
  };
}
