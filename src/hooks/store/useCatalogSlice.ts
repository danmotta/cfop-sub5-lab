"use client";

import { useCallback, useState } from "react";
import { INITIAL_CFOP_CASES } from "@/data/cfopData";
import { INITIAL_F2L_CASES } from "@/data/f2lData";
import type {
  CaseStatus,
  CfopCase,
  CustomVariant,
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
      prev.map((c) => (c.id === caseId ? { ...c, status } : c))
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

  const recordCaseAttempt = useCallback((caseId: string, timeMs: number) => {
    setCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId) return c;
        const prevAttempts = c.drillStats.attempts;
        const nextAttempts = prevAttempts + 1;
        const nextBest =
          c.drillStats.bestMs === null
            ? timeMs
            : Math.min(c.drillStats.bestMs, timeMs);
        const prevTotal = (c.drillStats.avgMs ?? 0) * prevAttempts;
        const nextAvg = Math.round((prevTotal + timeMs) / nextAttempts);
        return {
          ...c,
          drillStats: {
            attempts: nextAttempts,
            bestMs: nextBest,
            avgMs: nextAvg,
          },
        };
      })
    );
  }, []);

  const resetCaseStats = useCallback((caseId: string) => {
    setCases((prev) =>
      prev.map((c) =>
        c.id === caseId
          ? {
              ...c,
              drillStats: { attempts: 0, bestMs: null, avgMs: null },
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
      prev.map((c) => (c.id === caseId ? { ...c, status } : c))
    );
  }, []);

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
              drillStats: { attempts: 0, bestMs: null, avgMs: null },
            }
          : c
      )
    );
  }, []);

  // SpeedCubeDB overrides (synced with legacy OLL/PLL IDs when applicable)
  const updateScdbCaseOverride = useCallback(
    (
      caseId: string,
      patch: Partial<ScdbCaseOverride>,
      legacyCaseId?: string | null
    ) => {
      setScdbOverrides((prev) => ({
        ...prev,
        [caseId]: { ...(prev[caseId] ?? {}), ...patch },
      }));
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
    (caseId: string, timeMs: number, legacyCaseId?: string | null) => {
      setScdbOverrides((prev) => {
        const existing = prev[caseId] ?? {};
        const prevStats = existing.drillStats ?? {
          attempts: 0,
          bestMs: null,
          avgMs: null,
        };
        const nextAttempts = prevStats.attempts + 1;
        const nextBest =
          prevStats.bestMs === null
            ? timeMs
            : Math.min(prevStats.bestMs, timeMs);
        const prevTotal = (prevStats.avgMs ?? 0) * prevStats.attempts;
        const nextAvg = Math.round((prevTotal + timeMs) / nextAttempts);
        return {
          ...prev,
          [caseId]: {
            ...existing,
            drillStats: {
              attempts: nextAttempts,
              bestMs: nextBest,
              avgMs: nextAvg,
            },
          },
        };
      });
      if (legacyCaseId) {
        recordCaseAttempt(legacyCaseId, timeMs);
      }
    },
    [recordCaseAttempt]
  );

  const resetScdbCaseStats = useCallback(
    (caseId: string, legacyCaseId?: string | null) => {
      setScdbOverrides((prev) => {
        const existing = prev[caseId];
        if (!existing) return prev;
        return {
          ...prev,
          [caseId]: {
            ...existing,
            drillStats: { attempts: 0, bestMs: null, avgMs: null },
          },
        };
      });
      if (legacyCaseId) {
        resetCaseStats(legacyCaseId);
      }
    },
    [resetCaseStats]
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
          next[u.caseId] = { ...(next[u.caseId] ?? {}), status: u.status };
        }
        return next;
      });
      const legacyMap = new Map<string, CaseStatus>();
      for (const u of updates) {
        if (u.legacyCaseId) legacyMap.set(u.legacyCaseId, u.status);
      }
      if (legacyMap.size > 0) {
        setCases((prev) =>
          prev.map((c) => {
            const nextStatus = legacyMap.get(c.id);
            return nextStatus ? { ...c, status: nextStatus } : c;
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
    resetCaseStats,
    setActiveF2lSlot,
    updateF2lCase,
    setF2lCaseStatus,
    setF2lSlotAlg,
    addF2lVariant,
    deleteF2lVariant,
    resetF2lCaseStats,
    updateScdbCaseOverride,
    batchUpdateScdbStatus,
    addScdbCustomVariant,
    deleteScdbCustomVariant,
    recordScdbCaseAttempt,
    resetScdbCaseStats,
  };
}
