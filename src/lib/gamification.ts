import { PERIODIZATION_WEEKS } from "@/data/trainingSpecData";
import type { DailyPrescription } from "@/lib/dailyPrescription";
import type {
  CfopCase,
  DrillCategory,
  F2lCase,
  SessionAttempt,
  TrainingCurriculumState,
  TrainingSession,
  TwoSidedPllCaseStat,
} from "@/types/cfop";

export interface GamificationBadge {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  progressText: string;
  category: "habito" | "tecnica" | "dominio";
}

export interface GamificationLevel {
  level: number;
  title: string;
  currentXp: number;
  levelMinXp: number;
  nextLevelXp: number;
  progressPct: number;
}

export interface GamificationSummary {
  totalXp: number;
  level: GamificationLevel;
  currentStreak: number;
  bestStreak: number;
  trainedToday: boolean;
  completedDailyBlockIds: string[];
  dailyCompletedCount: number;
  dailyTotalCount: number;
  badges: GamificationBadge[];
  unlockedBadgeCount: number;
}

export interface SessionComparison {
  sessionXp: number;
  cleanDeltaPct: number | null;
  tpsDelta: number | null;
  isNewBestTps: boolean;
  hasPrevious: boolean;
}

const LEVEL_THRESHOLDS: { level: number; minXp: number; title: string }[] = [
  { level: 1, minXp: 0, title: "Iniciante" },
  { level: 2, minXp: 150, title: "Aprendiz" },
  { level: 3, minXp: 400, title: "Praticante" },
  { level: 4, minXp: 800, title: "Consistente" },
  { level: 5, minXp: 1400, title: "Avançado" },
  { level: 6, minXp: 2300, title: "Especialista" },
  { level: 7, minXp: 3500, title: "Elite" },
];

export function computeLevelFromXp(totalXp: number): GamificationLevel {
  const safeXp = Math.max(0, Math.round(totalXp));
  let current = LEVEL_THRESHOLDS[0];
  let next = LEVEL_THRESHOLDS[1];

  for (let i = 0; i < LEVEL_THRESHOLDS.length; i++) {
    if (safeXp >= LEVEL_THRESHOLDS[i].minXp) {
      current = LEVEL_THRESHOLDS[i];
      next = LEVEL_THRESHOLDS[i + 1] ?? {
        level: current.level + 1,
        minXp: current.minXp + 1500,
        title: current.title,
      };
    }
  }

  const span = Math.max(1, next.minXp - current.minXp);
  const progressPct = Math.min(
    100,
    Math.max(0, Math.round(((safeXp - current.minXp) / span) * 100))
  );

  return {
    level: current.level,
    title: current.title,
    currentXp: safeXp,
    levelMinXp: current.minXp,
    nextLevelXp: next.minXp,
    progressPct,
  };
}

function toLocalDayKey(dateInput: string | number | Date): string {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function diffDaysBetweenKeys(a: string, b: string): number {
  const [ay, am, ad] = a.split("-").map(Number);
  const [by, bm, bd] = b.split("-").map(Number);
  const da = Date.UTC(ay, (am || 1) - 1, ad || 1);
  const db = Date.UTC(by, (bm || 1) - 1, bd || 1);
  return Math.round((db - da) / 86_400_000);
}

export function computeStreaks(sessions: TrainingSession[]): {
  currentStreak: number;
  bestStreak: number;
  trainedToday: boolean;
} {
  const uniqueDays = Array.from(
    new Set(sessions.map((s) => toLocalDayKey(s.date)).filter(Boolean))
  ).sort();

  if (uniqueDays.length === 0) {
    return { currentStreak: 0, bestStreak: 0, trainedToday: false };
  }

  let bestStreak = 1;
  let running = 1;
  for (let i = 1; i < uniqueDays.length; i++) {
    if (diffDaysBetweenKeys(uniqueDays[i - 1], uniqueDays[i]) === 1) {
      running += 1;
      if (running > bestStreak) bestStreak = running;
    } else {
      running = 1;
    }
  }

  const todayKey = toLocalDayKey(new Date());
  const trainedToday = uniqueDays[uniqueDays.length - 1] === todayKey;

  let currentStreak = 0;
  const lastDay = uniqueDays[uniqueDays.length - 1];
  const gapFromToday = diffDaysBetweenKeys(lastDay, todayKey);
  if (gapFromToday <= 1) {
    currentStreak = 1;
    for (let i = uniqueDays.length - 2; i >= 0; i--) {
      if (diffDaysBetweenKeys(uniqueDays[i], uniqueDays[i + 1]) === 1) {
        currentStreak += 1;
      } else {
        break;
      }
    }
  }

  return { currentStreak, bestStreak, trainedToday };
}

export function computeSessionXp(attempts: SessionAttempt[]): number {
  const cleanCount = attempts.filter((a) => a.quality === "clean").length;
  return 40 + attempts.length * 10 + cleanCount * 5;
}

export function computeSessionComparison(
  category: DrillCategory,
  currentAttempts: SessionAttempt[],
  currentCleanRate: number,
  currentAvgTps: number | undefined,
  pastSessions: TrainingSession[]
): SessionComparison {
  const sessionXp = computeSessionXp(currentAttempts);
  const sameCategory = pastSessions.filter((s) => s.category === category);

  if (sameCategory.length === 0) {
    return {
      sessionXp,
      cleanDeltaPct: null,
      tpsDelta: null,
      isNewBestTps: Boolean(currentAvgTps && currentAvgTps > 0),
      hasPrevious: false,
    };
  }

  const last = sameCategory[0];
  const cleanDeltaPct = currentCleanRate - last.cleanRate;

  let tpsDelta: number | null = null;
  let isNewBestTps = false;
  if (typeof currentAvgTps === "number" && currentAvgTps > 0) {
    if (typeof last.avgTps === "number" && last.avgTps > 0) {
      tpsDelta = Number((currentAvgTps - last.avgTps).toFixed(2));
    }
    const prevBestTps = sameCategory.reduce(
      (max, s) => (typeof s.avgTps === "number" && s.avgTps > max ? s.avgTps : max),
      0
    );
    isNewBestTps = prevBestTps > 0 && currentAvgTps > prevBestTps;
  }

  return {
    sessionXp,
    cleanDeltaPct,
    tpsDelta,
    isNewBestTps,
    hasPrevious: true,
  };
}

export function getCompletedDailyBlockIds(
  prescription: DailyPrescription | null,
  sessions: TrainingSession[],
  twoSidedPllStats: Record<string, TwoSidedPllCaseStat>
): string[] {
  if (!prescription) return [];
  const todayKey = toLocalDayKey(new Date());
  const todayCategories = new Set(
    sessions
      .filter((s) => toLocalDayKey(s.date) === todayKey)
      .map((s) => s.category)
  );

  const completed: string[] = [];
  for (const block of prescription.blocks) {
    const targetCat = block.action.category;
    if (targetCat && todayCategories.has(targetCat)) {
      completed.push(block.id);
      continue;
    }
    if (block.action.subTab === "two_sided_pll") {
      const total = Object.values(twoSidedPllStats).reduce(
        (sum, v) => sum + v.attempts,
        0
      );
      if (block.masteryAchieved && total >= 21) {
        completed.push(block.id);
      }
    }
  }
  return completed;
}

export function computeGamificationSummary(params: {
  sessions: TrainingSession[];
  cases: CfopCase[];
  f2lCases?: F2lCase[];
  trainingCurriculum: TrainingCurriculumState;
  twoSidedPllStats: Record<string, TwoSidedPllCaseStat>;
  prescription?: DailyPrescription | null;
}): GamificationSummary {
  const {
    sessions,
    cases,
    f2lCases = [],
    trainingCurriculum,
    twoSidedPllStats,
    prescription = null,
  } = params;

  const { currentStreak, bestStreak, trainedToday } = computeStreaks(sessions);

  const completedDailyBlockIds = getCompletedDailyBlockIds(
    prescription,
    sessions,
    twoSidedPllStats
  );
  const dailyTotalCount = prescription?.blocks.length ?? 3;
  const dailyCompletedCount = completedDailyBlockIds.length;

  const masteredCasesCount = cases.filter((c) => c.status === "dominado").length;
  const masteredF2lCount = f2lCases.filter((c) => c.status === "dominado").length;
  const completedCurriculumBlocks = Object.values(
    trainingCurriculum.completedBlocks
  ).filter(Boolean).length;

  const sessionsXp = sessions.reduce((sum, s) => sum + computeSessionXp(s.attempts), 0);
  const totalXp =
    sessionsXp +
    completedCurriculumBlocks * 60 +
    (masteredCasesCount + masteredF2lCount) * 25;

  const level = computeLevelFromXp(totalXp);

  // Two-sided PLL mastery
  const pllVals = Object.values(twoSidedPllStats);
  const pllAttempts = pllVals.reduce((s, v) => s + v.attempts, 0);
  const pllCorrect = pllVals.reduce((s, v) => s + v.correct, 0);
  const pllAvgMs =
    pllAttempts > 0
      ? Math.round(
          pllVals.reduce((s, v) => s + v.avgMs * v.attempts, 0) / pllAttempts
        )
      : 0;
  const pllAcc =
    pllAttempts > 0 ? Math.round((pllCorrect / pllAttempts) * 100) : 0;
  const eagleEyeUnlocked = pllAttempts >= 21 && pllAvgMs > 0 && pllAvgMs <= 400 && pllAcc >= 90;

  // Slow solves mastery
  const noPauseSession = sessions.some(
    (s) => s.category === "c3_slow_solves" && s.totalReps >= 20 && s.cleanRate >= 95
  );

  // Complete week check
  const completedAnyWeek = PERIODIZATION_WEEKS.some((w) =>
    w.blocks.every((b) => Boolean(trainingCurriculum.completedBlocks[b.id]))
  );

  const badges: GamificationBadge[] = [
    {
      id: "first_session",
      title: "Primeiro Passo",
      description: "Salve sua primeira micro-sessão de treino guiado.",
      unlocked: sessions.length >= 1,
      progressText: sessions.length >= 1 ? "Concluído" : `${sessions.length}/1 sessão`,
      category: "habito",
    },
    {
      id: "streak_3",
      title: "Ritmo Constante",
      description: "Treine 3 dias seguidos com sessões salvas.",
      unlocked: bestStreak >= 3,
      progressText: `${Math.min(bestStreak, 3)}/3 dias`,
      category: "habito",
    },
    {
      id: "streak_7",
      title: "Consistência de Ferro",
      description: "Mantenha uma sequência de 7 dias treinando.",
      unlocked: bestStreak >= 7,
      progressText: `${Math.min(bestStreak, 7)}/7 dias`,
      category: "habito",
    },
    {
      id: "daily_3",
      title: "Dia Fechado (3/3)",
      description: "Conclua os 3 blocos recomendados no mesmo dia.",
      unlocked: dailyCompletedCount >= dailyTotalCount && dailyTotalCount > 0,
      progressText: `${dailyCompletedCount}/${dailyTotalCount} blocos`,
      category: "habito",
    },
    {
      id: "f2l_10",
      title: "Base do F2L",
      description: "Marque 10 casos de F2L como dominados.",
      unlocked: masteredF2lCount >= 10,
      progressText: `${Math.min(masteredF2lCount, 10)}/10 casos`,
      category: "dominio",
    },
    {
      id: "f2l_41",
      title: "Mestre do F2L",
      description: "Domine todos os 41 casos canônicos de F2L.",
      unlocked: masteredF2lCount >= 41,
      progressText: `${Math.min(masteredF2lCount, 41)}/41 casos`,
      category: "dominio",
    },
    {
      id: "eagle_eye",
      title: "Olho de Águia",
      description: "Reconheça PLL por 2 faces em ≤ 0,40s com 90%+ de acerto.",
      unlocked: eagleEyeUnlocked,
      progressText: eagleEyeUnlocked
        ? `${(pllAvgMs / 1000).toFixed(2)}s (${pllAcc}%)`
        : `${Math.min(pllAttempts, 21)}/21 tentativas`,
      category: "tecnica",
    },
    {
      id: "no_pauses",
      title: "Fluxo Contínuo",
      description: "Complete 20 reps de Solves Lentas com 95%+ sem pausas.",
      unlocked: noPauseSession,
      progressText: noPauseSession ? "Concluído" : "Meta: 20 reps · 95%",
      category: "tecnica",
    },
    {
      id: "week_done",
      title: "Semana Completa",
      description: "Finalize todos os blocos de uma semana do plano.",
      unlocked: completedAnyWeek,
      progressText: completedAnyWeek ? "Concluído" : "0/1 semana",
      category: "dominio",
    },
  ];

  const unlockedBadgeCount = badges.filter((b) => b.unlocked).length;

  return {
    totalXp,
    level,
    currentStreak,
    bestStreak,
    trainedToday,
    completedDailyBlockIds,
    dailyCompletedCount,
    dailyTotalCount,
    badges,
    unlockedBadgeCount,
  };
}
