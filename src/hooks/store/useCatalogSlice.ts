"use client";

import { useCallback, useState } from "react";
import { INITIAL_CFOP_CASES } from "@/data/cfopData";
import { INITIAL_F2L_CASES } from "@/data/f2lData";
import { computeNextPracticeOutcome } from "@/lib/caseMastery";
import {
  findF2lCaseIdForScdbId,
  scdbIdFromF2lCaseId,
} from "@/lib/speedcubedbCatalog";
import type {
  AttemptQuality,
  CaseStatus,
  CfopCase,
  CustomVariant,
  DrillStats,
  F2lCase,
  F2lSlot,
  F2lVariant,
  ScdbCaseOverride,
} from "@/types/cfop";
import type { NewCustomCaseInput } from "./defaults";

export function useCatalogSlice() {
  const [cases, setCases] = useState<CfopCase[]>(INITIAL_CFOP_CASES);
  const [f2lCases, setF2lCases] = useState<F2lCase[]>(INITIAL_F2L_CASES);
  const [activeF2lSlot, setActiveF2lSlotState] = useState<F2lSlot>("FR");
  const [scdbOverrides, setScdbOverrides] = useState<
    Record<string, ScdbCaseOverride>
  >({});

  // OLL / PLL / Custom actions
  const updateCase = useCallback(
    (
      caseId: string,
      patch: Partial<
        Pick<
          CfopCase,
          | "selectedAlg"
          | "notes"
          | "status"
          | "code"
          | "category"
          | "stage"
          | "topGrid"
          | "sideBars"
          | "hideDiagram"
          | "puzzle"
          | "customPuzzleName"
          | "autoDiagram"
          | "customVisual"
        >
      >
    ) => {
      setCases((prev) =>
        prev.map((c) => (c.id === caseId ? { ...c, ...patch } : c))
      );
    },
    []
  );

  const setCaseStatus = useCallback((caseId: string, status: CaseStatus) => {
    setCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId) return c;
        return {
          ...c,
          status,
          drillStats:
            c.drillStats.failStreak && c.drillStats.failStreak > 0
              ? { ...c.drillStats, failStreak: 0 }
              : c.drillStats,
        };
      })
    );
  }, []);

  const addCustomCase = useCallback((input: NewCustomCaseInput): CfopCase => {
    const newCase: CfopCase = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      code: input.code.trim(),
      stage: input.stage,
      category: input.category.trim() || input.stage,
      topGrid: input.topGrid,
      sideBars: input.sideBars,
      pllArrows: [],
      popularAlgs: [],
      customVariants: [
        {
          id: `var-${Date.now()}`,
          label: "Principal",
          alg: input.selectedAlg.trim(),
        },
      ],
      selectedAlg: input.selectedAlg.trim(),
      notes: input.notes.trim(),
      status: input.status,
      drillStats: { attempts: 0, bestMs: null, avgMs: null },
      isCustomCase: true,
      hideDiagram: input.hideDiagram,
      puzzle: input.puzzle ?? "3x3",
      customPuzzleName:
        input.puzzle === "OTHER" && input.customPuzzleName?.trim()
          ? input.customPuzzleName.trim()
          : undefined,
      autoDiagram: input.autoDiagram,
      customVisual: input.customVisual,
    };
    setCases((prev) => [...prev, newCase]);
    return newCase;
  }, []);

  const deleteCustomCase = useCallback((caseId: string) => {
    setCases((prev) =>
      prev.filter((c) => !(c.id === caseId && c.isCustomCase))
    );
  }, []);

  const addCustomVariant = useCallback(
    (caseId: string, label: string, alg: string, activate = true) => {
      const trimmedAlg = alg.trim();
      const trimmedLabel = label.trim() || "Variante Pessoal";
      if (!trimmedAlg) return;

      const variant: CustomVariant = {
        id: `var-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label: trimmedLabel,
        alg: trimmedAlg,
      };

      setCases((prev) =>
        prev.map((c) => {
          if (c.id !== caseId) return c;
          const nextVariants = [...(c.customVariants ?? []), variant];
          return {
            ...c,
            customVariants: nextVariants,
            selectedAlg: activate ? trimmedAlg : c.selectedAlg,
          };
        })
      );
    },
    []
  );

  const deleteCustomVariant = useCallback(
    (caseId: string, variantId: string) => {
      setCases((prev) =>
        prev.map((c) => {
          if (c.id !== caseId) return c;
          const nextVariants = (c.customVariants ?? []).filter(
            (v) => v.id !== variantId
          );
          return {
            ...c,
            customVariants: nextVariants.length > 0 ? nextVariants : undefined,
          };
        })
      );
    },
    []
  );

  const recordCaseAttempt = useCallback(
    (
      caseId: string,
      timeMs: number,
      quality: AttemptQuality = "clean",
      suggestedTargetExecMs?: number
    ) => {
      setCases((prev) =>
        prev.map((c) => {
          if (c.id !== caseId) return c;
          const { nextStatus, nextStats } = computeNextPracticeOutcome(
            c.status,
            c.drillStats,
            timeMs,
            quality,
            undefined,
            suggestedTargetExecMs
          );
          return {
            ...c,
            status: nextStatus,
            drillStats: nextStats,
          };
        })
      );
    },
    []
  );

  const setCaseTargetExecMs = useCallback(
    (caseId: string, targetExecMs: number | undefined) => {
      setCases((prev) =>
        prev.map((c) => {
          if (c.id !== caseId) return c;
          const nextStats = { ...c.drillStats };
          if (typeof targetExecMs === "number" && targetExecMs > 0) {
            nextStats.targetExecMs = Math.round(targetExecMs);
          } else {
            delete nextStats.targetExecMs;
          }
          return { ...c, drillStats: nextStats };
        })
      );
    },
    []
  );

  const resetCaseStats = useCallback((caseId: string) => {
    setCases((prev) =>
      prev.map((c) =>
        c.id === caseId
          ? {
              ...c,
              drillStats: {
                attempts: 0,
                bestMs: null,
                avgMs: null,
                ...(typeof c.drillStats.targetExecMs === "number" &&
                c.drillStats.targetExecMs > 0
                  ? { targetExecMs: c.drillStats.targetExecMs }
                  : {}),
              },
            }
          : c
      )
    );
  }, []);

  // F2L dedicated actions
  const setActiveF2lSlot = useCallback((slot: F2lSlot) => {
    setActiveF2lSlotState(slot);
  }, []);

  const updateF2lCase = useCallback(
    (
      caseId: string,
      patch: Partial<
        Pick<
          F2lCase,
          "selectedAlg" | "intuitiveNote" | "notes" | "status" | "slotOverrides"
        >
      >
    ) => {
      setF2lCases((prev) =>
        prev.map((c) => (c.id === caseId ? { ...c, ...patch } : c))
      );
    },
    []
  );

  const setF2lCaseStatus = useCallback((caseId: string, status: CaseStatus) => {
    setF2lCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId) return c;
        return {
          ...c,
          status,
          drillStats:
            c.drillStats.failStreak && c.drillStats.failStreak > 0
              ? { ...c.drillStats, failStreak: 0 }
              : c.drillStats,
        };
      })
    );
    const scdbId = scdbIdFromF2lCaseId(caseId);
    if (scdbId) {
      setScdbOverrides((prev) => {
        const existing = prev[scdbId];
        if (!existing) return prev;
        return {
          ...prev,
          [scdbId]: {
            ...existing,
            status,
            drillStats:
              existing.drillStats?.failStreak && existing.drillStats.failStreak > 0
                ? { ...existing.drillStats, failStreak: 0 }
                : existing.drillStats,
          },
        };
      });
    }
  }, []);

  const recordF2lCaseAttempt = useCallback(
    (
      caseId: string,
      timeMs: number,
      quality: AttemptQuality = "clean",
      suggestedTargetExecMs?: number
    ) => {
      const nowIso = new Date().toISOString();
      setF2lCases((prev) =>
        prev.map((c) => {
          if (c.id !== caseId) return c;
          const { nextStatus, nextStats } = computeNextPracticeOutcome(
            c.status,
            c.drillStats,
            timeMs,
            quality,
            nowIso,
            suggestedTargetExecMs
          );
          return {
            ...c,
            status: nextStatus,
            drillStats: nextStats,
          };
        })
      );
      const scdbId = scdbIdFromF2lCaseId(caseId);
      if (scdbId) {
        setScdbOverrides((prev) => {
          const existing = prev[scdbId];
          if (!existing) return prev;
          const { nextStatus, nextStats } = computeNextPracticeOutcome(
            existing.status ?? "nao_iniciado",
            existing.drillStats,
            timeMs,
            quality,
            nowIso,
            suggestedTargetExecMs
          );
          return {
            ...prev,
            [scdbId]: {
              ...existing,
              status: nextStatus,
              drillStats: nextStats,
            },
          };
        });
      }
    },
    []
  );

  const setF2lCaseTargetExecMs = useCallback(
    (caseId: string, targetExecMs: number | undefined) => {
      const cleanMs =
        typeof targetExecMs === "number" && targetExecMs > 0
          ? Math.round(targetExecMs)
          : undefined;
      setF2lCases((prev) =>
        prev.map((c) => {
          if (c.id !== caseId) return c;
          const nextStats = { ...c.drillStats };
          if (cleanMs !== undefined) nextStats.targetExecMs = cleanMs;
          else delete nextStats.targetExecMs;
          return { ...c, drillStats: nextStats };
        })
      );
      const scdbId = scdbIdFromF2lCaseId(caseId);
      if (scdbId) {
        setScdbOverrides((prev) => {
          const existing = prev[scdbId] ?? {};
          const nextStats = {
            ...(existing.drillStats ?? {
              attempts: 0,
              bestMs: null,
              avgMs: null,
            }),
          };
          if (cleanMs !== undefined) nextStats.targetExecMs = cleanMs;
          else delete nextStats.targetExecMs;
          return {
            ...prev,
            [scdbId]: { ...existing, drillStats: nextStats },
          };
        });
      }
    },
    []
  );

  const setF2lSlotAlg = useCallback(
    (caseId: string, slot: F2lSlot, alg: string | null) => {
      setF2lCases((prev) =>
        prev.map((c) => {
          if (c.id !== caseId) return c;
          if (slot === "FR" && alg !== null) {
            const nextOverrides = { ...(c.slotOverrides ?? {}) };
            delete nextOverrides.FR;
            return {
              ...c,
              selectedAlg: alg,
              slotOverrides:
                Object.keys(nextOverrides).length > 0
                  ? nextOverrides
                  : undefined,
            };
          }
          const nextOverrides = { ...(c.slotOverrides ?? {}) };
          if (alg === null || !alg.trim()) {
            delete nextOverrides[slot];
          } else {
            nextOverrides[slot] = alg;
          }
          return {
            ...c,
            slotOverrides:
              Object.keys(nextOverrides).length > 0 ? nextOverrides : undefined,
          };
        })
      );
    },
    []
  );

  const addF2lVariant = useCallback(
    (
      caseId: string,
      label: string,
      alg: string,
      slotScope: F2lSlot | "AUTO",
      activate = true
    ) => {
      const trimmedAlg = alg.trim();
      const trimmedLabel = label.trim() || "Variante F2L";
      if (!trimmedAlg) return;

      const variant: F2lVariant = {
        id: `f2lvar-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label: trimmedLabel,
        alg: trimmedAlg,
        slot: slotScope,
      };

      setF2lCases((prev) =>
        prev.map((c) => {
          if (c.id !== caseId) return c;
          const nextVariants = [...(c.customVariants ?? []), variant];
          if (!activate) {
            return { ...c, customVariants: nextVariants };
          }
          if (slotScope === "AUTO" || slotScope === "FR") {
            const nextOverrides = { ...(c.slotOverrides ?? {}) };
            delete nextOverrides.FR;
            return {
              ...c,
              customVariants: nextVariants,
              selectedAlg: trimmedAlg,
              slotOverrides:
                Object.keys(nextOverrides).length > 0
                  ? nextOverrides
                  : undefined,
            };
          }
          return {
            ...c,
            customVariants: nextVariants,
            slotOverrides: {
              ...(c.slotOverrides ?? {}),
              [slotScope]: trimmedAlg,
            },
          };
        })
      );
    },
    []
  );

  const deleteF2lVariant = useCallback(
    (caseId: string, variantId: string) => {
      setF2lCases((prev) =>
        prev.map((c) => {
          if (c.id !== caseId) return c;
          const nextVariants = (c.customVariants ?? []).filter(
            (v) => v.id !== variantId
          );
          return {
            ...c,
            customVariants: nextVariants.length > 0 ? nextVariants : undefined,
          };
        })
      );
    },
    []
  );

  const resetF2lCaseStats = useCallback((caseId: string) => {
    setF2lCases((prev) =>
      prev.map((c) =>
        c.id === caseId
          ? {
              ...c,
              drillStats: {
                attempts: 0,
                bestMs: null,
                avgMs: null,
                ...(typeof c.drillStats.targetExecMs === "number" &&
                c.drillStats.targetExecMs > 0
                  ? { targetExecMs: c.drillStats.targetExecMs }
                  : {}),
              },
            }
          : c
      )
    );
  }, []);

  // SpeedCubeDB overrides (synced with legacy OLL/PLL and F2L IDs when applicable)
  const updateScdbCaseOverride = useCallback(
    (
      caseId: string,
      patch: Partial<ScdbCaseOverride>,
      legacyCaseId?: string | null
    ) => {
      setScdbOverrides((prev) => {
        const existing = prev[caseId] ?? {};
        const clearedStats =
          patch.status !== undefined &&
          existing.drillStats?.failStreak &&
          existing.drillStats.failStreak > 0
            ? { ...existing.drillStats, failStreak: 0 }
            : existing.drillStats;
        return {
          ...prev,
          [caseId]: {
            ...existing,
            ...patch,
            ...(patch.drillStats === undefined && clearedStats !== undefined
              ? { drillStats: clearedStats }
              : {}),
          },
        };
      });
      if (legacyCaseId) {
        const legacyPatch: Partial<
          Pick<CfopCase, "selectedAlg" | "notes" | "status">
        > = {};
        if (patch.selectedAlg !== undefined) {
          legacyPatch.selectedAlg = patch.selectedAlg;
        }
        if (patch.notes !== undefined) legacyPatch.notes = patch.notes;
        if (patch.status !== undefined) legacyPatch.status = patch.status;
        if (Object.keys(legacyPatch).length > 0) {
          updateCase(legacyCaseId, legacyPatch);
        }
        if (patch.status !== undefined) {
          setCases((prev) =>
            prev.map((c) =>
              c.id === legacyCaseId &&
              c.drillStats.failStreak &&
              c.drillStats.failStreak > 0
                ? { ...c, drillStats: { ...c.drillStats, failStreak: 0 } }
                : c
            )
          );
        }
      }
      const f2lId = findF2lCaseIdForScdbId(caseId);
      if (f2lId) {
        const f2lPatch: Partial<
          Pick<F2lCase, "selectedAlg" | "notes" | "status">
        > = {};
        if (patch.selectedAlg !== undefined) {
          f2lPatch.selectedAlg = patch.selectedAlg;
        }
        if (patch.notes !== undefined) f2lPatch.notes = patch.notes;
        if (patch.status !== undefined) f2lPatch.status = patch.status;
        if (Object.keys(f2lPatch).length > 0) {
          setF2lCases((prev) =>
            prev.map((c) => {
              if (c.id !== f2lId) return c;
              const nextStats =
                patch.status !== undefined &&
                c.drillStats.failStreak &&
                c.drillStats.failStreak > 0
                  ? { ...c.drillStats, failStreak: 0 }
                  : c.drillStats;
              return { ...c, ...f2lPatch, drillStats: nextStats };
            })
          );
        }
      }
    },
    [updateCase]
  );

  const addScdbCustomVariant = useCallback(
    (
      caseId: string,
      label: string,
      alg: string,
      activate = true,
      legacyCaseId?: string | null
    ) => {
      const trimmedAlg = alg.trim();
      const trimmedLabel = label.trim() || "Variante Pessoal";
      if (!trimmedAlg) return;
      const variant: CustomVariant = {
        id: `var-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label: trimmedLabel,
        alg: trimmedAlg,
      };
      setScdbOverrides((prev) => {
        const existing = prev[caseId] ?? {};
        const nextVariants = [...(existing.customVariants ?? []), variant];
        return {
          ...prev,
          [caseId]: {
            ...existing,
            customVariants: nextVariants,
            selectedAlg: activate ? trimmedAlg : existing.selectedAlg,
          },
        };
      });
      if (legacyCaseId) {
        addCustomVariant(legacyCaseId, trimmedLabel, trimmedAlg, activate);
      }
    },
    [addCustomVariant]
  );

  const deleteScdbCustomVariant = useCallback(
    (caseId: string, variantId: string, legacyCaseId?: string | null) => {
      setScdbOverrides((prev) => {
        const existing = prev[caseId];
        if (!existing) return prev;
        const nextVariants = (existing.customVariants ?? []).filter(
          (v) => v.id !== variantId
        );
        return {
          ...prev,
          [caseId]: {
            ...existing,
            customVariants: nextVariants.length > 0 ? nextVariants : undefined,
          },
        };
      });
      if (legacyCaseId) {
        deleteCustomVariant(legacyCaseId, variantId);
      }
    },
    [deleteCustomVariant]
  );

  const recordScdbCaseAttempt = useCallback(
    (
      caseId: string,
      timeMs: number,
      legacyCaseId?: string | null,
      quality: AttemptQuality = "clean",
      currentResolvedStatus?: CaseStatus,
      suggestedTargetExecMs?: number,
      skipAutoPromote?: boolean
    ) => {
      const nowIso = new Date().toISOString();
      setScdbOverrides((prev) => {
        const existing = prev[caseId] ?? {};
        const baseStatus =
          existing.status ?? currentResolvedStatus ?? "nao_iniciado";
        const { nextStatus, nextStats } = computeNextPracticeOutcome(
          baseStatus,
          existing.drillStats,
          timeMs,
          quality,
          nowIso,
          suggestedTargetExecMs
        );
        return {
          ...prev,
          [caseId]: {
            ...existing,
            status: skipAutoPromote ? baseStatus : nextStatus,
            drillStats: nextStats,
          },
        };
      });
      if (legacyCaseId) {
        if (skipAutoPromote) {
          setCases((prev) =>
            prev.map((c) => {
              if (c.id !== legacyCaseId) return c;
              const { nextStats } = computeNextPracticeOutcome(
                c.status,
                c.drillStats,
                timeMs,
                quality,
                nowIso,
                suggestedTargetExecMs
              );
              return { ...c, drillStats: nextStats };
            })
          );
        } else {
          recordCaseAttempt(
            legacyCaseId,
            timeMs,
            quality,
            suggestedTargetExecMs
          );
        }
      }
      const f2lId = findF2lCaseIdForScdbId(caseId);
      if (f2lId) {
        setF2lCases((prev) =>
          prev.map((c) => {
            if (c.id !== f2lId) return c;
            const { nextStatus, nextStats } = computeNextPracticeOutcome(
              c.status,
              c.drillStats,
              timeMs,
              quality,
              nowIso,
              suggestedTargetExecMs
            );
            return {
              ...c,
              status: skipAutoPromote ? c.status : nextStatus,
              drillStats: nextStats,
            };
          })
        );
      }
    },
    [recordCaseAttempt]
  );

  const restoreScdbCaseSnapshot = useCallback(
    (
      caseId: string,
      prevStatus: CaseStatus,
      prevStats: DrillStats,
      legacyCaseId?: string | null
    ) => {
      setScdbOverrides((prev) => {
        const existing = prev[caseId] ?? {};
        return {
          ...prev,
          [caseId]: {
            ...existing,
            status: prevStatus,
            drillStats: prevStats,
          },
        };
      });
      if (legacyCaseId) {
        setCases((prev) =>
          prev.map((c) =>
            c.id === legacyCaseId
              ? { ...c, status: prevStatus, drillStats: prevStats }
              : c
          )
        );
      }
      const f2lId = findF2lCaseIdForScdbId(caseId);
      if (f2lId) {
        setF2lCases((prev) =>
          prev.map((c) =>
            c.id === f2lId
              ? { ...c, status: prevStatus, drillStats: prevStats }
              : c
          )
        );
      }
    },
    []
  );

  const setScdbCaseTargetExecMs = useCallback(
    (
      caseId: string,
      targetExecMs: number | undefined,
      legacyCaseId?: string | null
    ) => {
      const cleanMs =
        typeof targetExecMs === "number" && targetExecMs > 0
          ? Math.round(targetExecMs)
          : undefined;
      setScdbOverrides((prev) => {
        const existing = prev[caseId] ?? {};
        const nextStats = {
          ...(existing.drillStats ?? {
            attempts: 0,
            bestMs: null,
            avgMs: null,
          }),
        };
        if (cleanMs !== undefined) nextStats.targetExecMs = cleanMs;
        else delete nextStats.targetExecMs;
        return {
          ...prev,
          [caseId]: { ...existing, drillStats: nextStats },
        };
      });
      if (legacyCaseId) {
        setCaseTargetExecMs(legacyCaseId, cleanMs);
      }
      const f2lId = findF2lCaseIdForScdbId(caseId);
      if (f2lId) {
        setF2lCases((prev) =>
          prev.map((c) => {
            if (c.id !== f2lId) return c;
            const nextStats = { ...c.drillStats };
            if (cleanMs !== undefined) nextStats.targetExecMs = cleanMs;
            else delete nextStats.targetExecMs;
            return { ...c, drillStats: nextStats };
          })
        );
      }
    },
    [setCaseTargetExecMs]
  );

  const resetScdbCaseStats = useCallback(
    (caseId: string, legacyCaseId?: string | null) => {
      setScdbOverrides((prev) => {
        const existing = prev[caseId];
        if (!existing) return prev;
        const keepTarget =
          typeof existing.drillStats?.targetExecMs === "number" &&
          existing.drillStats.targetExecMs > 0
            ? { targetExecMs: existing.drillStats.targetExecMs }
            : {};
        return {
          ...prev,
          [caseId]: {
            ...existing,
            drillStats: {
              attempts: 0,
              bestMs: null,
              avgMs: null,
              ...keepTarget,
            },
          },
        };
      });
      if (legacyCaseId) {
        resetCaseStats(legacyCaseId);
      }
      const f2lId = findF2lCaseIdForScdbId(caseId);
      if (f2lId) {
        resetF2lCaseStats(f2lId);
      }
    },
    [resetCaseStats, resetF2lCaseStats]
  );

  const batchUpdateScdbStatus = useCallback(
    (
      updates: Array<{
        caseId: string;
        status: CaseStatus;
        legacyCaseId?: string | null;
      }>
    ) => {
      if (updates.length === 0) return;
      setScdbOverrides((prev) => {
        const next = { ...prev };
        for (const u of updates) {
          const existing = next[u.caseId] ?? {};
          const clearedStats =
            existing.drillStats?.failStreak && existing.drillStats.failStreak > 0
              ? { ...existing.drillStats, failStreak: 0 }
              : existing.drillStats;
          next[u.caseId] = {
            ...existing,
            status: u.status,
            ...(clearedStats !== undefined ? { drillStats: clearedStats } : {}),
          };
        }
        return next;
      });
      const legacyMap = new Map<string, CaseStatus>();
      const f2lMap = new Map<string, CaseStatus>();
      for (const u of updates) {
        if (u.legacyCaseId) legacyMap.set(u.legacyCaseId, u.status);
        const f2lId = findF2lCaseIdForScdbId(u.caseId);
        if (f2lId) f2lMap.set(f2lId, u.status);
      }
      if (legacyMap.size > 0) {
        setCases((prev) =>
          prev.map((c) => {
            const nextStatus = legacyMap.get(c.id);
            if (!nextStatus) return c;
            return {
              ...c,
              status: nextStatus,
              drillStats:
                c.drillStats.failStreak && c.drillStats.failStreak > 0
                  ? { ...c.drillStats, failStreak: 0 }
                  : c.drillStats,
            };
          })
        );
      }
      if (f2lMap.size > 0) {
        setF2lCases((prev) =>
          prev.map((c) => {
            const nextStatus = f2lMap.get(c.id);
            if (!nextStatus) return c;
            return {
              ...c,
              status: nextStatus,
              drillStats:
                c.drillStats.failStreak && c.drillStats.failStreak > 0
                  ? { ...c.drillStats, failStreak: 0 }
                  : c.drillStats,
            };
          })
        );
      }
    },
    []
  );

  return {
    cases,
    setCases,
    f2lCases,
    setF2lCases,
    activeF2lSlot,
    setActiveF2lSlotState,
    scdbOverrides,
    setScdbOverrides,
    updateCase,
    setCaseStatus,
    addCustomCase,
    deleteCustomCase,
    addCustomVariant,
    deleteCustomVariant,
    recordCaseAttempt,
    setCaseTargetExecMs,
    resetCaseStats,
    setActiveF2lSlot,
    updateF2lCase,
    setF2lCaseStatus,
    recordF2lCaseAttempt,
    setF2lCaseTargetExecMs,
    setF2lSlotAlg,
    addF2lVariant,
    deleteF2lVariant,
    resetF2lCaseStats,
    updateScdbCaseOverride,
    batchUpdateScdbStatus,
    addScdbCustomVariant,
    deleteScdbCustomVariant,
    recordScdbCaseAttempt,
    restoreScdbCaseSnapshot,
    setScdbCaseTargetExecMs,
    resetScdbCaseStats,
  };
}
