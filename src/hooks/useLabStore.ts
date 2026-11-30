"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { idbGet, idbSet } from "@/lib/offlineDb";
import {
  isSupabaseConfigured,
  pullLabStateFromSupabase,
  pushLabStateToSupabase,
} from "@/lib/supabase";
import type { LabBackupData } from "@/types/cfop";
import {
  DEFAULT_METRONOME_SETTINGS,
  DEFAULT_TRAINING_CURRICULUM,
  IDB_CATALOG_KEY,
  IDB_TIMER_KEY,
  mergeWithSeedCases,
  mergeWithSeedF2lCases,
  sanitizeTimerSessions,
  STORAGE_KEY,
  VALID_SLOTS,
  type CatalogPersistedState,
  type NewCustomCaseInput,
  type PersistedState,
  type TimerPersistedState,
} from "./store/defaults";
import { useCatalogSlice } from "./store/useCatalogSlice";
import { useTimerSessionsSlice } from "./store/useTimerSessionsSlice";
import { useTrainingSlice } from "./store/useTrainingSlice";

export type { NewCustomCaseInput };

export function useLabStore() {
  const catalog = useCatalogSlice();
  const timer = useTimerSessionsSlice();
  const training = useTrainingSlice();

  const {
    cases,
    setCases,
    f2lCases,
    setF2lCases,
    activeF2lSlot,
    setActiveF2lSlotState,
    scdbOverrides,
    setScdbOverrides,
  } = catalog;
  const {
    timerSessions,
    setTimerSessions,
    activeTimerSessionId,
    setActiveTimerSessionIdState,
  } = timer;
  const {
    sessions,
    setSessions,
    trainingCurriculum,
    setTrainingCurriculum,
    twoSidedPllStats,
    setTwoSidedPllStats,
    metronomeSettings,
    setMetronomeSettings,
  } = training;

  const [hydrated, setHydrated] = useState(false);
  const [syncStatus, setSyncStatus] = useState<
    "local" | "syncing" | "synced" | "error"
  >(isSupabaseConfigured ? "syncing" : "local");
  const syncTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const timerSaveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const catalogSaveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingTimerFlushRef = useRef<TimerPersistedState | null>(null);
  const pendingCatalogFlushRef = useRef<CatalogPersistedState | null>(null);

  // Hydrate from IndexedDB offline mirror first, falling back & migrating from localStorage
  useEffect(() => {
    let cancelled = false;

    const hydrateOffline = async () => {
      try {
        const [idbCatalog, idbTimer] = await Promise.all([
          idbGet<CatalogPersistedState>(IDB_CATALOG_KEY),
          idbGet<TimerPersistedState>(IDB_TIMER_KEY),
        ]);

        let lsParsed: Partial<PersistedState> | null = null;
        if (!idbCatalog || !idbTimer) {
          try {
            const raw = window.localStorage.getItem(STORAGE_KEY);
            if (raw) {
              lsParsed = JSON.parse(raw) as Partial<PersistedState>;
            }
          } catch {
            // ignore corrupted localStorage
          }
        }

        if (cancelled) return;

        const catSource = idbCatalog ?? lsParsed;
        if (catSource) {
          const nextCases = mergeWithSeedCases(catSource.cases);
          const nextF2l = mergeWithSeedF2lCases(catSource.f2lCases);
          const nextSlot =
            catSource.activeF2lSlot && VALID_SLOTS.has(catSource.activeF2lSlot)
              ? catSource.activeF2lSlot
              : "FR";
          const nextSessions = Array.isArray(catSource.sessions)
            ? catSource.sessions
            : [];
          const nextOverrides =
            catSource.scdbOverrides && typeof catSource.scdbOverrides === "object"
              ? catSource.scdbOverrides
              : {};
          const nextCurriculum =
            catSource.trainingCurriculum &&
            typeof catSource.trainingCurriculum === "object"
              ? {
                  ...DEFAULT_TRAINING_CURRICULUM,
                  ...catSource.trainingCurriculum,
                  splits: {
                    ...DEFAULT_TRAINING_CURRICULUM.splits,
                    ...(catSource.trainingCurriculum.splits ?? {}),
                  },
                }
              : DEFAULT_TRAINING_CURRICULUM;
          const nextTwoSided =
            catSource.twoSidedPllStats &&
            typeof catSource.twoSidedPllStats === "object"
              ? catSource.twoSidedPllStats
              : {};
          const nextMetronome =
            catSource.metronomeSettings &&
            typeof catSource.metronomeSettings === "object"
              ? {
                  ...DEFAULT_METRONOME_SETTINGS,
                  ...catSource.metronomeSettings,
                }
              : DEFAULT_METRONOME_SETTINGS;

          setCases(nextCases);
          setF2lCases(nextF2l);
          setActiveF2lSlotState(nextSlot);
          setSessions(nextSessions);
          setScdbOverrides(nextOverrides);
          setTrainingCurriculum(nextCurriculum);
          setTwoSidedPllStats(nextTwoSided);
          setMetronomeSettings(nextMetronome);

          if (!idbCatalog && lsParsed) {
            void idbSet(IDB_CATALOG_KEY, {
              version: 5,
              cases: nextCases,
              f2lCases: nextF2l,
              activeF2lSlot: nextSlot,
              sessions: nextSessions,
              scdbOverrides: nextOverrides,
              trainingCurriculum: nextCurriculum,
              twoSidedPllStats: nextTwoSided,
              metronomeSettings: nextMetronome,
            });
          }
        }

        const timerSource = idbTimer ?? lsParsed;
        if (timerSource) {
          const loadedTimer = sanitizeTimerSessions(timerSource.timerSessions);
          const nextActiveId =
            timerSource.activeTimerSessionId &&
            loadedTimer.some((s) => s.id === timerSource.activeTimerSessionId)
              ? timerSource.activeTimerSessionId
              : loadedTimer[0].id;
          setTimerSessions(loadedTimer);
          setActiveTimerSessionIdState(nextActiveId);

          if (!idbTimer && lsParsed) {
            void idbSet(IDB_TIMER_KEY, {
              version: 4,
              timerSessions: loadedTimer,
              activeTimerSessionId: nextActiveId,
            });
          }
        }
      } finally {
        if (!cancelled) {
          setHydrated(true);
        }
      }
    };

    void hydrateOffline();

    if (isSupabaseConfigured) {
      pullLabStateFromSupabase().then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          setSyncStatus("error");
          return;
        }
        if (data) {
          setCases(mergeWithSeedCases(data.cases, data.customCases));
          setF2lCases(mergeWithSeedF2lCases(data.f2lCases));
          if (data.activeF2lSlot && VALID_SLOTS.has(data.activeF2lSlot)) {
            setActiveF2lSlotState(data.activeF2lSlot);
          }
          if (Array.isArray(data.timerSessions)) {
            const loadedTimer = sanitizeTimerSessions(data.timerSessions);
            setTimerSessions(loadedTimer);
            if (
              data.activeTimerSessionId &&
              loadedTimer.some((s) => s.id === data.activeTimerSessionId)
            ) {
              setActiveTimerSessionIdState(data.activeTimerSessionId);
            } else {
              setActiveTimerSessionIdState(loadedTimer[0].id);
            }
          }
          setSessions(Array.isArray(data.sessions) ? data.sessions : []);
          if (data.scdbOverrides && typeof data.scdbOverrides === "object") {
            setScdbOverrides(data.scdbOverrides);
          }
          if (data.trainingCurriculum) {
            setTrainingCurriculum({
              ...DEFAULT_TRAINING_CURRICULUM,
              ...data.trainingCurriculum,
              splits: {
                ...DEFAULT_TRAINING_CURRICULUM.splits,
                ...(data.trainingCurriculum.splits ?? {}),
              },
            });
          }
          if (data.twoSidedPllStats) {
            setTwoSidedPllStats(data.twoSidedPllStats);
          }
          if (data.metronomeSettings) {
            setMetronomeSettings({
              ...DEFAULT_METRONOME_SETTINGS,
              ...data.metronomeSettings,
            });
          }
        }
        setSyncStatus("synced");
      });
    }

    return () => {
      cancelled = true;
    };
  }, [
    setActiveF2lSlotState,
    setActiveTimerSessionIdState,
    setCases,
    setF2lCases,
    setMetronomeSettings,
    setScdbOverrides,
    setSessions,
    setTimerSessions,
    setTrainingCurriculum,
    setTwoSidedPllStats,
  ]);

  // Persist Timer sessions asynchronously to IndexedDB
  useEffect(() => {
    if (!hydrated) return;
    const snapshot: TimerPersistedState = {
      version: 4,
      timerSessions,
      activeTimerSessionId,
    };
    pendingTimerFlushRef.current = snapshot;
    if (timerSaveTimeoutRef.current) clearTimeout(timerSaveTimeoutRef.current);
    timerSaveTimeoutRef.current = setTimeout(() => {
      pendingTimerFlushRef.current = null;
      void idbSet(IDB_TIMER_KEY, snapshot).then((ok) => {
        if (!ok) {
          try {
            const raw = window.localStorage.getItem(STORAGE_KEY);
            const prevObj = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
            window.localStorage.setItem(
              STORAGE_KEY,
              JSON.stringify({ ...prevObj, ...snapshot })
            );
          } catch {
            // ignore quota errors
          }
        }
      });
    }, 250);
  }, [timerSessions, activeTimerSessionId, hydrated]);

  // Persist Catalog & Focused Training state asynchronously to IndexedDB
  useEffect(() => {
    if (!hydrated) return;
    const snapshot: CatalogPersistedState = {
      version: 5,
      cases,
      f2lCases,
      activeF2lSlot,
      sessions,
      scdbOverrides,
      trainingCurriculum,
      twoSidedPllStats,
      metronomeSettings,
    };
    pendingCatalogFlushRef.current = snapshot;
    if (catalogSaveTimeoutRef.current) clearTimeout(catalogSaveTimeoutRef.current);
    catalogSaveTimeoutRef.current = setTimeout(() => {
      pendingCatalogFlushRef.current = null;
      void idbSet(IDB_CATALOG_KEY, snapshot).then((ok) => {
        if (!ok) {
          try {
            const raw = window.localStorage.getItem(STORAGE_KEY);
            const prevObj = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
            window.localStorage.setItem(
              STORAGE_KEY,
              JSON.stringify({ ...prevObj, ...snapshot })
            );
          } catch {
            // ignore quota errors
          }
        }
      });
    }, 300);
  }, [
    cases,
    f2lCases,
    activeF2lSlot,
    sessions,
    scdbOverrides,
    trainingCurriculum,
    twoSidedPllStats,
    metronomeSettings,
    hydrated,
  ]);

  // Flush any pending IndexedDB write if user closes/navigates away within debounce
  useEffect(() => {
    const flushNow = () => {
      if (pendingTimerFlushRef.current) {
        const data = pendingTimerFlushRef.current;
        pendingTimerFlushRef.current = null;
        void idbSet(IDB_TIMER_KEY, data);
      }
      if (pendingCatalogFlushRef.current) {
        const data = pendingCatalogFlushRef.current;
        pendingCatalogFlushRef.current = null;
        void idbSet(IDB_CATALOG_KEY, data);
      }
    };
    const onVis = () => {
      if (document.visibilityState === "hidden") flushNow();
    };
    window.addEventListener("pagehide", flushNow);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      flushNow();
      window.removeEventListener("pagehide", flushNow);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  // Optional debounced Supabase cloud push
  useEffect(() => {
    if (!hydrated || !isSupabaseConfigured) return;
    setSyncStatus("syncing");
    if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
    syncTimeoutRef.current = setTimeout(() => {
      const customCases = cases.filter((c) => c.isCustomCase);
      const payload: LabBackupData = {
        version: 5,
        exportedAt: new Date().toISOString(),
        cases,
        customCases,
        f2lCases,
        activeF2lSlot,
        timerSessions,
        activeTimerSessionId,
        sessions,
        scdbOverrides,
        trainingCurriculum,
        twoSidedPllStats,
        metronomeSettings,
      };
      pushLabStateToSupabase(payload).then(({ ok }) => {
        setSyncStatus(ok ? "synced" : "error");
      });
    }, 1200);
  }, [
    cases,
    f2lCases,
    activeF2lSlot,
    timerSessions,
    activeTimerSessionId,
    sessions,
    scdbOverrides,
    trainingCurriculum,
    twoSidedPllStats,
    metronomeSettings,
    hydrated,
  ]);

  // Backup Export / Import (backwards compatible with v1/v2/v3/v4/v5)
  const exportBackup = useCallback(() => {
    const customCases = cases.filter((c) => c.isCustomCase);
    const payload: LabBackupData = {
      version: 5,
      exportedAt: new Date().toISOString(),
      cases,
      customCases,
      f2lCases,
      activeF2lSlot,
      timerSessions,
      activeTimerSessionId,
      sessions,
      scdbOverrides,
      trainingCurriculum,
      twoSidedPllStats,
      metronomeSettings,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `cfop-sub5-lab-backup-${dateStamp}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [
    cases,
    f2lCases,
    activeF2lSlot,
    timerSessions,
    activeTimerSessionId,
    sessions,
    scdbOverrides,
    trainingCurriculum,
    twoSidedPllStats,
    metronomeSettings,
  ]);

  const importBackup = useCallback(
    (jsonString: string): { ok: boolean; message: string } => {
      try {
        const parsed = JSON.parse(jsonString) as Partial<LabBackupData>;
        if (!Array.isArray(parsed.cases)) {
          return {
            ok: false,
            message: "Arquivo inválido: lista de casos (cases) não encontrada.",
          };
        }
        const mergedCases = mergeWithSeedCases(parsed.cases, parsed.customCases);
        const mergedF2l = mergeWithSeedF2lCases(parsed.f2lCases);
        const importedSessions = Array.isArray(parsed.sessions)
          ? parsed.sessions
          : [];
        const customCount = mergedCases.filter((c) => c.isCustomCase).length;
        setCases(mergedCases);
        setF2lCases(mergedF2l);
        if (parsed.activeF2lSlot && VALID_SLOTS.has(parsed.activeF2lSlot)) {
          setActiveF2lSlotState(parsed.activeF2lSlot);
        }
        if (Array.isArray(parsed.timerSessions)) {
          const loadedTimer = sanitizeTimerSessions(parsed.timerSessions);
          setTimerSessions(loadedTimer);
          if (
            parsed.activeTimerSessionId &&
            loadedTimer.some((s) => s.id === parsed.activeTimerSessionId)
          ) {
            setActiveTimerSessionIdState(parsed.activeTimerSessionId);
          } else {
            setActiveTimerSessionIdState(loadedTimer[0].id);
          }
        }
        setSessions(importedSessions);
        if (parsed.scdbOverrides && typeof parsed.scdbOverrides === "object") {
          setScdbOverrides(parsed.scdbOverrides);
        }
        if (parsed.trainingCurriculum) {
          setTrainingCurriculum({
            ...DEFAULT_TRAINING_CURRICULUM,
            ...parsed.trainingCurriculum,
            splits: {
              ...DEFAULT_TRAINING_CURRICULUM.splits,
              ...(parsed.trainingCurriculum.splits ?? {}),
            },
          });
        }
        if (parsed.twoSidedPllStats) {
          setTwoSidedPllStats(parsed.twoSidedPllStats);
        }
        if (parsed.metronomeSettings) {
          setMetronomeSettings({
            ...DEFAULT_METRONOME_SETTINGS,
            ...parsed.metronomeSettings,
          });
        }
        return {
          ok: true,
          message: `Backup restaurado: ${mergedCases.length} OLL/PLL (${customCount} custom), ${mergedF2l.length} F2L e ${importedSessions.length} sessões.`,
        };
      } catch {
        return {
          ok: false,
          message: "Não foi possível ler o arquivo JSON de backup.",
        };
      }
    },
    [
      setActiveF2lSlotState,
      setActiveTimerSessionIdState,
      setCases,
      setF2lCases,
      setMetronomeSettings,
      setScdbOverrides,
      setSessions,
      setTimerSessions,
      setTrainingCurriculum,
      setTwoSidedPllStats,
    ]
  );

  return {
    cases,
    f2lCases,
    activeF2lSlot,
    timerSessions,
    activeTimerSessionId,
    sessions,
    scdbOverrides,
    trainingCurriculum,
    twoSidedPllStats,
    metronomeSettings,
    hydrated,
    syncStatus,
    isSupabaseConfigured,
    updateCase: catalog.updateCase,
    setCaseStatus: catalog.setCaseStatus,
    addCustomCase: catalog.addCustomCase,
    deleteCustomCase: catalog.deleteCustomCase,
    addCustomVariant: catalog.addCustomVariant,
    deleteCustomVariant: catalog.deleteCustomVariant,
    recordCaseAttempt: catalog.recordCaseAttempt,
    resetCaseStats: catalog.resetCaseStats,
    setActiveF2lSlot: catalog.setActiveF2lSlot,
    updateF2lCase: catalog.updateF2lCase,
    setF2lCaseStatus: catalog.setF2lCaseStatus,
    setF2lSlotAlg: catalog.setF2lSlotAlg,
    addF2lVariant: catalog.addF2lVariant,
    deleteF2lVariant: catalog.deleteF2lVariant,
    resetF2lCaseStats: catalog.resetF2lCaseStats,
    updateScdbCaseOverride: catalog.updateScdbCaseOverride,
    addScdbCustomVariant: catalog.addScdbCustomVariant,
    deleteScdbCustomVariant: catalog.deleteScdbCustomVariant,
    recordScdbCaseAttempt: catalog.recordScdbCaseAttempt,
    resetScdbCaseStats: catalog.resetScdbCaseStats,
    updateTrainingCurriculum: training.updateTrainingCurriculum,
    toggleCurriculumBlock: training.toggleCurriculumBlock,
    recordTwoSidedPllAttempt: training.recordTwoSidedPllAttempt,
    resetTwoSidedPllStats: training.resetTwoSidedPllStats,
    updateMetronomeSettings: training.updateMetronomeSettings,
    setActiveTimerSessionId: timer.setActiveTimerSessionId,
    createTimerSession: timer.createTimerSession,
    updateTimerSession: timer.updateTimerSession,
    renameTimerSession: timer.renameTimerSession,
    clearTimerSession: timer.clearTimerSession,
    deleteTimerSession: timer.deleteTimerSession,
    addTimerSolve: timer.addTimerSolve,
    updateTimerSolve: timer.updateTimerSolve,
    deleteTimerSolve: timer.deleteTimerSolve,
    importCsTimerSessions: timer.importCsTimerSessions,
    reorderTimerSessions: timer.reorderTimerSessions,
    setTimerSessionsOrder: timer.setTimerSessionsOrder,
    saveSession: training.saveSession,
    deleteSession: training.deleteSession,
    exportBackup,
    importBackup,
  };
}
