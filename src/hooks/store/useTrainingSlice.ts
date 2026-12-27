"use client";

import { useCallback, useState } from "react";
import type {
  MetronomeSettings,
  SavedUserReconstruction,
  TrainingCurriculumState,
  TrainingSession,
  TwoSidedPllCaseStat,
} from "@/types/cfop";
import {
  DEFAULT_METRONOME_SETTINGS,
  DEFAULT_TRAINING_CURRICULUM,
} from "./defaults";

export function useTrainingSlice() {
  const [sessions, setSessions] = useState<TrainingSession[]>([]);
  const [trainingCurriculum, setTrainingCurriculum] =
    useState<TrainingCurriculumState>(DEFAULT_TRAINING_CURRICULUM);
  const [twoSidedPllStats, setTwoSidedPllStats] = useState<
    Record<string, TwoSidedPllCaseStat>
  >({});
  const [metronomeSettings, setMetronomeSettings] =
    useState<MetronomeSettings>(DEFAULT_METRONOME_SETTINGS);
  const [customReconstructions, setCustomReconstructions] = useState<
    SavedUserReconstruction[]
  >([]);

  const saveCustomReconstruction = useCallback(
    (item: SavedUserReconstruction) => {
      setCustomReconstructions((prev) => {
        const exists = prev.some((r) => r.id === item.id);
        if (exists) {
          return prev.map((r) => (r.id === item.id ? item : r));
        }
        return [item, ...prev];
      });
    },
    []
  );

  const deleteCustomReconstruction = useCallback((id: string) => {
    setCustomReconstructions((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const saveSession = useCallback((session: TrainingSession) => {
    setSessions((prev) => [session, ...prev]);
  }, []);

  const deleteSession = useCallback((sessionId: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
  }, []);

  const updateTrainingCurriculum = useCallback(
    (patch: Partial<TrainingCurriculumState>) => {
      setTrainingCurriculum((prev) => ({
        ...prev,
        ...patch,
        splits: patch.splits
          ? { ...prev.splits, ...patch.splits }
          : prev.splits,
      }));
    },
    []
  );

  const toggleCurriculumBlock = useCallback((blockKey: string) => {
    setTrainingCurriculum((prev) => ({
      ...prev,
      completedBlocks: {
        ...prev.completedBlocks,
        [blockKey]: !prev.completedBlocks[blockKey],
      },
    }));
  }, []);

  const recordTwoSidedPllAttempt = useCallback(
    (pllCode: string, correct: boolean, reactionMs: number) => {
      setTwoSidedPllStats((prev) => {
        const existing = prev[pllCode] ?? {
          attempts: 0,
          correct: 0,
          avgMs: 0,
          bestMs: null,
        };
        const nextAttempts = existing.attempts + 1;
        const nextCorrect = existing.correct + (correct ? 1 : 0);
        const nextAvg = Math.round(
          (existing.avgMs * existing.attempts + reactionMs) / nextAttempts
        );
        const nextBest =
          correct && (existing.bestMs === null || reactionMs < existing.bestMs)
            ? reactionMs
            : existing.bestMs;
        return {
          ...prev,
          [pllCode]: {
            attempts: nextAttempts,
            correct: nextCorrect,
            avgMs: nextAvg,
            bestMs: nextBest,
          },
        };
      });
    },
    []
  );

  const resetTwoSidedPllStats = useCallback(() => {
    setTwoSidedPllStats({});
  }, []);

  const updateMetronomeSettings = useCallback(
    (patch: Partial<MetronomeSettings>) => {
      setMetronomeSettings((prev) => ({ ...prev, ...patch }));
    },
    []
  );

  return {
    sessions,
    setSessions,
    trainingCurriculum,
    setTrainingCurriculum,
    twoSidedPllStats,
    setTwoSidedPllStats,
    metronomeSettings,
    setMetronomeSettings,
    customReconstructions,
    setCustomReconstructions,
    saveSession,
    deleteSession,
    updateTrainingCurriculum,
    toggleCurriculumBlock,
    recordTwoSidedPllAttempt,
    resetTwoSidedPllStats,
    updateMetronomeSettings,
    saveCustomReconstruction,
    deleteCustomReconstruction,
  };
}
