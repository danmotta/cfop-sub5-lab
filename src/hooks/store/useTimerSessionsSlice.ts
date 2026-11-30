"use client";

import { useCallback, useState } from "react";
import type { CsTimerParsedSession } from "@/lib/cstimerImport";
import type { ScrambleTypeId, TimerSession, TimerSolve } from "@/types/cfop";
import { createDefaultTimerSession } from "./defaults";

export function useTimerSessionsSlice() {
  const [timerSessions, setTimerSessions] = useState<TimerSession[]>([
    createDefaultTimerSession(),
  ]);
  const [activeTimerSessionId, setActiveTimerSessionIdState] =
    useState<string>("timer-main");

  const setActiveTimerSessionId = useCallback((id: string) => {
    setActiveTimerSessionIdState(id);
  }, []);

  const createTimerSession = useCallback(
    (name: string, scrambleType: ScrambleTypeId = "333"): TimerSession => {
      const newSession: TimerSession = {
        id: `timer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: name.trim() || "Nova Sessão",
        scrambleType,
        createdAt: new Date().toISOString(),
        solves: [],
      };
      setTimerSessions((prev) => [...prev, newSession]);
      setActiveTimerSessionIdState(newSession.id);
      return newSession;
    },
    []
  );

  const updateTimerSession = useCallback(
    (
      id: string,
      patch: Partial<Pick<TimerSession, "name" | "scrambleType">>
    ) => {
      setTimerSessions((prev) =>
        prev.map((s) => {
          if (s.id !== id) return s;
          return {
            ...s,
            name:
              typeof patch.name === "string" && patch.name.trim()
                ? patch.name.trim()
                : s.name,
            scrambleType: patch.scrambleType ?? s.scrambleType,
          };
        })
      );
    },
    []
  );

  const renameTimerSession = useCallback((id: string, name: string) => {
    const clean = name.trim();
    if (!clean) return;
    setTimerSessions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, name: clean } : s))
    );
  }, []);

  const importCsTimerSessions = useCallback(
    (
      imported: CsTimerParsedSession[],
      mode: "create_new" | "merge_active",
      targetSessionId: string
    ) => {
      if (imported.length === 0) return;
      if (mode === "merge_active") {
        const allSolves = imported.flatMap((s) => s.solves);
        setTimerSessions((prev) =>
          prev.map((s) =>
            s.id === targetSessionId
              ? { ...s, solves: [...s.solves, ...allSolves] }
              : s
          )
        );
        return;
      }

      const created: TimerSession[] = imported.map((s, idx) => ({
        id: `timer-cst-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        name: s.name,
        scrambleType: s.scrambleType,
        createdAt: new Date().toISOString(),
        solves: s.solves,
      }));
      setTimerSessions((prev) => [...prev, ...created]);
      if (created.length > 0) {
        setActiveTimerSessionIdState(created[0].id);
      }
    },
    []
  );

  const clearTimerSession = useCallback((id: string) => {
    setTimerSessions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, solves: [] } : s))
    );
  }, []);

  const deleteTimerSession = useCallback(
    (id: string) => {
      setTimerSessions((prev) => {
        if (prev.length <= 1) return prev;
        const remaining = prev.filter((s) => s.id !== id);
        if (activeTimerSessionId === id && remaining.length > 0) {
          setActiveTimerSessionIdState(remaining[0].id);
        }
        return remaining;
      });
    },
    [activeTimerSessionId]
  );

  const addTimerSolve = useCallback(
    (sessionId: string, solve: Omit<TimerSolve, "id">): TimerSolve => {
      const created: TimerSolve = {
        ...solve,
        id: `solve-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      };
      setTimerSessions((prev) =>
        prev.map((s) =>
          s.id === sessionId ? { ...s, solves: [...s.solves, created] } : s
        )
      );
      return created;
    },
    []
  );

  const updateTimerSolve = useCallback(
    (
      sessionId: string,
      solveId: string,
      patch: Partial<Pick<TimerSolve, "penalty" | "comment" | "reconstruction">>
    ) => {
      setTimerSessions((prev) =>
        prev.map((s) => {
          if (s.id !== sessionId) return s;
          return {
            ...s,
            solves: s.solves.map((sv) =>
              sv.id === solveId ? { ...sv, ...patch } : sv
            ),
          };
        })
      );
    },
    []
  );

  const deleteTimerSolve = useCallback((sessionId: string, solveId: string) => {
    setTimerSessions((prev) =>
      prev.map((s) => {
        if (s.id !== sessionId) return s;
        return {
          ...s,
          solves: s.solves.filter((sv) => sv.id !== solveId),
        };
      })
    );
  }, []);

  const reorderTimerSessions = useCallback(
    (sourceId: string, targetId: string) => {
      setTimerSessions((prev) => {
        const fromIdx = prev.findIndex((s) => s.id === sourceId);
        const toIdx = prev.findIndex((s) => s.id === targetId);
        if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return prev;
        const next = [...prev];
        const [moved] = next.splice(fromIdx, 1);
        next.splice(toIdx, 0, moved);
        return next;
      });
    },
    []
  );

  const setTimerSessionsOrder = useCallback((orderedIds: string[]) => {
    setTimerSessions((prev) => {
      const byId = new Map(prev.map((s) => [s.id, s]));
      const seen = new Set<string>();
      const next: TimerSession[] = [];
      for (const id of orderedIds) {
        const item = byId.get(id);
        if (item && !seen.has(id)) {
          seen.add(id);
          next.push(item);
        }
      }
      for (const s of prev) {
        if (!seen.has(s.id)) next.push(s);
      }
      return next;
    });
  }, []);

  return {
    timerSessions,
    setTimerSessions,
    activeTimerSessionId,
    setActiveTimerSessionIdState,
    setActiveTimerSessionId,
    createTimerSession,
    updateTimerSession,
    renameTimerSession,
    importCsTimerSessions,
    clearTimerSession,
    deleteTimerSession,
    addTimerSolve,
    updateTimerSolve,
    deleteTimerSolve,
    reorderTimerSessions,
    setTimerSessionsOrder,
  };
}
