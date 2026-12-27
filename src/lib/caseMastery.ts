import type {
  AttemptQuality,
  CaseStatus,
  DrillStats,
  TargetProfileId,
} from "@/types/cfop";

export const SPACED_REVIEW_DAYS = 14;
export const MS_PER_DAY = 86_400_000;
export const CLEAN_STREAK_TO_REVIEWING = 2;
export const CLEAN_STREAK_TO_MASTERED = 3;

export const STATUS_PROMOTION_LABELS: Record<CaseStatus, string> = {
  nao_iniciado: "Não iniciado",
  aprendendo: "Aprendendo",
  revisando: "Revisando",
  dominado: "Dominado",
};

const SUGGESTED_TARGET_MS_TABLE: Record<
  "OLL" | "PLL" | "F2L" | "DEFAULT",
  Record<TargetProfileId, number>
> = {
  OLL: {
    sub30: 3600,
    sub20: 2600,
    sub15: 2000,
    sub10: 1400,
    sub7: 1000,
    sub5: 750,
  },
  PLL: {
    sub30: 4200,
    sub20: 3000,
    sub15: 2500,
    sub10: 1700,
    sub7: 1200,
    sub5: 900,
  },
  F2L: {
    sub30: 3800,
    sub20: 2900,
    sub15: 2500,
    sub10: 1600,
    sub7: 1100,
    sub5: 800,
  },
  DEFAULT: {
    sub30: 4000,
    sub20: 3000,
    sub15: 2400,
    sub10: 1700,
    sub7: 1200,
    sub5: 900,
  },
};

/**
 * Meta sugerida de tempo (em ms) para considerar o caso automático ("Dominado"),
 * derivada da faixa selecionada (ou Sub-15 como referência inicial).
 */
export function getSuggestedTargetExecMs(
  stageOrSet: string,
  profileId?: TargetProfileId | null
): number {
  const key = stageOrSet.trim().toUpperCase();
  const bucket: "OLL" | "PLL" | "F2L" | "DEFAULT" =
    key === "OLL" || key.startsWith("OLL")
      ? "OLL"
      : key === "PLL" || key.startsWith("PLL")
        ? "PLL"
        : key === "F2L" || key.startsWith("F2L")
          ? "F2L"
          : "DEFAULT";
  const resolvedProfile: TargetProfileId = profileId ?? "sub15";
  return SUGGESTED_TARGET_MS_TABLE[bucket][resolvedProfile];
}

export interface PracticeOutcome {
  nextStatus: CaseStatus;
  nextStats: DrillStats;
  promoted: boolean;
  blockedByTargetMs?: boolean;
}

/**
 * Calcula a próxima estatística e eventual promoção de status após uma tentativa.
 * Nunca rebaixa o status automaticamente (sem regressão punitiva).
 */
export function computeNextPracticeOutcome(
  currentStatus: CaseStatus,
  prevStats: DrillStats | undefined,
  timeMs: number,
  quality: AttemptQuality = "clean",
  nowIso: string = new Date().toISOString(),
  suggestedTargetExecMs?: number
): PracticeOutcome {
  const base: DrillStats = prevStats ?? {
    attempts: 0,
    bestMs: null,
    avgMs: null,
  };

  const nextAttempts = base.attempts + 1;
  const nextBest =
    base.bestMs === null ? timeMs : Math.min(base.bestMs, timeMs);
  const prevTotal = (base.avgMs ?? 0) * base.attempts;
  const nextAvg = Math.round((prevTotal + timeMs) / nextAttempts);

  let cleanStreak = base.cleanStreak ?? 0;
  let failStreak = base.failStreak ?? 0;

  if (quality === "clean") {
    cleanStreak += 1;
    failStreak = 0;
  } else if (quality === "pause") {
    cleanStreak = 0;
    failStreak = 0;
  } else {
    // lockup
    cleanStreak = 0;
    failStreak += 1;
  }

  let nextStatus: CaseStatus = currentStatus;
  let promoted = false;
  let blockedByTargetMs = false;
  let finalCleanStreak = cleanStreak;

  const effectiveTargetMs = base.targetExecMs ?? suggestedTargetExecMs;

  if (currentStatus === "nao_iniciado") {
    nextStatus = "aprendendo";
    promoted = true;
    finalCleanStreak = quality === "clean" ? 1 : 0;
  } else if (
    currentStatus === "aprendendo" &&
    cleanStreak >= CLEAN_STREAK_TO_REVIEWING
  ) {
    nextStatus = "revisando";
    promoted = true;
    // Exige 3 execuções limpas adicionais rumo a "dominado"
    finalCleanStreak = 0;
  } else if (
    currentStatus === "revisando" &&
    cleanStreak >= CLEAN_STREAK_TO_MASTERED
  ) {
    if (
      typeof effectiveTargetMs === "number" &&
      effectiveTargetMs > 0 &&
      (nextBest === null || nextBest > effectiveTargetMs)
    ) {
      nextStatus = "revisando";
      promoted = false;
      blockedByTargetMs = true;
      finalCleanStreak = cleanStreak;
    } else {
      nextStatus = "dominado";
      promoted = true;
      finalCleanStreak = cleanStreak;
    }
  }

  return {
    nextStatus,
    promoted,
    ...(blockedByTargetMs ? { blockedByTargetMs: true } : {}),
    nextStats: {
      attempts: nextAttempts,
      bestMs: nextBest,
      avgMs: nextAvg,
      lastPracticedAt: nowIso,
      cleanStreak: finalCleanStreak,
      failStreak,
      ...(typeof base.targetExecMs === "number" && base.targetExecMs > 0
        ? { targetExecMs: base.targetExecMs }
        : {}),
    },
  };
}

export interface CaseReviewSignal {
  needsReview: boolean;
  reason: "overdue_14d" | "fail_streak" | null;
  label: string | null;
  daysSincePractice: number | null;
}

/**
 * Sinaliza quando um caso já iniciado precisa de revisão espaçada (+14d)
 * ou apresentou 2+ falhas seguidas (lockups) sem alterar o status do usuário.
 */
export function getCaseReviewSignal(
  status: CaseStatus,
  stats?: DrillStats | null,
  nowMs: number = Date.now()
): CaseReviewSignal {
  if (status === "nao_iniciado") {
    return {
      needsReview: false,
      reason: null,
      label: null,
      daysSincePractice: null,
    };
  }

  const parsed = stats?.lastPracticedAt
    ? Date.parse(stats.lastPracticedAt)
    : NaN;
  const daysSincePractice = Number.isFinite(parsed)
    ? Math.max(0, Math.floor((nowMs - parsed) / MS_PER_DAY))
    : null;

  if ((stats?.failStreak ?? 0) >= 2) {
    return {
      needsReview: true,
      reason: "fail_streak",
      label: "Revisar · falhas",
      daysSincePractice,
    };
  }

  if (daysSincePractice !== null && daysSincePractice >= SPACED_REVIEW_DAYS) {
    return {
      needsReview: true,
      reason: "overdue_14d",
      label: `Revisar +${daysSincePractice}d`,
      daysSincePractice,
    };
  }

  return {
    needsReview: false,
    reason: null,
    label: null,
    daysSincePractice,
  };
}

/**
 * Indica se o caso deve entrar na fila "Revisar casos em estudo".
 */
export function isCaseInStudyQueue(
  status: CaseStatus,
  stats?: DrillStats | null,
  nowMs: number = Date.now()
): boolean {
  return (
    status === "aprendendo" ||
    status === "revisando" ||
    getCaseReviewSignal(status, stats, nowMs).needsReview
  );
}
