"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  GripVertical,
  Plus,
  Search,
  X,
} from "lucide-react";
import { getScrambleTypeMeta, SCRAMBLE_GROUPS } from "@/lib/wcaEvents";
import type { ScrambleGroupId, TimerSession } from "@/types/cfop";

interface TimerSessionPickerModalProps {
  sessions: TimerSession[];
  activeSessionId: string;
  onSelectSession: (id: string) => void;
  onReorderSessions: (sourceId: string, targetId: string) => void;
  onSetSessionsOrder: (orderedIds: string[]) => void;
  onCreateNewClick: () => void;
  onClose: () => void;
}

function normalizeSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export const TimerSessionPickerModal = React.memo(
  function TimerSessionPickerModal({
    sessions,
    activeSessionId,
    onSelectSession,
    onReorderSessions,
    onSetSessionsOrder,
    onCreateNewClick,
    onClose,
  }: TimerSessionPickerModalProps) {
    const [searchQuery, setSearchQuery] = useState("");
    const [groupFilter, setGroupFilter] = useState<ScrambleGroupId | "ALL">(
      "ALL"
    );
    const [onlyWithSolves, setOnlyWithSolves] = useState(false);
    const [draggingId, setDraggingId] = useState<string | null>(null);
    const [dragOverId, setDragOverId] = useState<string | null>(null);

    useEffect(() => {
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") onClose();
      };
      window.addEventListener("keydown", onKeyDown);
      return () => window.removeEventListener("keydown", onKeyDown);
    }, [onClose]);

    const groupMetaById = useMemo(
      () => new Map(SCRAMBLE_GROUPS.map((g) => [g.id, g.label])),
      []
    );

    const masterIndexById = useMemo(() => {
      const map = new Map<string, number>();
      sessions.forEach((s, i) => map.set(s.id, i + 1));
      return map;
    }, [sessions]);

    const groupCounts = useMemo(() => {
      const counts = new Map<ScrambleGroupId, number>();
      for (const s of sessions) {
        const g = getScrambleTypeMeta(s.scrambleType).group;
        counts.set(g, (counts.get(g) ?? 0) + 1);
      }
      return counts;
    }, [sessions]);

    const availableGroups = useMemo(
      () => SCRAMBLE_GROUPS.filter((g) => (groupCounts.get(g.id) ?? 0) > 0),
      [groupCounts]
    );

    const filteredSessions = useMemo(() => {
      const q = normalizeSearch(searchQuery);
      return sessions.filter((s) => {
        const meta = getScrambleTypeMeta(s.scrambleType);
        if (groupFilter !== "ALL" && meta.group !== groupFilter) return false;
        if (onlyWithSolves && s.solves.length === 0) return false;
        if (q) {
          const groupLabel = groupMetaById.get(meta.group) ?? "";
          const hay = normalizeSearch(
            `${s.name} ${meta.label} ${meta.shortLabel} ${groupLabel}`
          );
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    }, [sessions, searchQuery, groupFilter, onlyWithSolves, groupMetaById]);

    const handleSortAlphabetical = () => {
      const sorted = [...sessions]
        .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))
        .map((s) => s.id);
      onSetSessionsOrder(sorted);
    };

    const handleSortByMostSolves = () => {
      const sorted = [...sessions]
        .sort((a, b) => b.solves.length - a.solves.length)
        .map((s) => s.id);
      onSetSessionsOrder(sorted);
    };

    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
        onClick={onClose}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Selecionar, filtrar e ordenar sessões"
          onClick={(e) => e.stopPropagation()}
          className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-[#0d0d11] shadow-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
            <div>
              <h2 className="text-base font-bold tracking-tight text-zinc-50">
                Sessões do Timer ({sessions.length})
              </h2>
              <p className="text-[11px] text-zinc-400">
                Filtre por nome/evento e arraste ou use as setas para definir a
                ordem do pop-up.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar seletor de sessões"
              className="cursor-pointer rounded-lg border border-zinc-800 bg-zinc-900 p-2 text-zinc-400 hover:border-zinc-700 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Search & Filters */}
          <div className="space-y-2.5 border-b border-zinc-800/80 bg-zinc-950/60 px-5 py-3.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filtrar sessões por nome ou evento..."
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 py-2 pl-9 pr-8 text-xs text-zinc-100 placeholder-zinc-500 focus:border-amber-400 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Limpar busca de sessões"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded p-0.5 text-zinc-400 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setGroupFilter("ALL")}
                className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                  groupFilter === "ALL"
                    ? "border-amber-400 bg-amber-400/15 text-amber-200"
                    : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200"
                }`}
              >
                Todas ({sessions.length})
              </button>

              {availableGroups.map((g) => {
                const count = groupCounts.get(g.id) ?? 0;
                const shortTitle = g.label.split(" (")[0];
                const active = groupFilter === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setGroupFilter(active ? "ALL" : g.id)}
                    className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                      active
                        ? "border-amber-400 bg-amber-400/15 text-amber-200"
                        : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {shortTitle} ({count})
                  </button>
                );
              })}

              <button
                type="button"
                aria-pressed={onlyWithSolves}
                onClick={() => setOnlyWithSolves((v) => !v)}
                className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                  onlyWithSolves
                    ? "border-emerald-400/60 bg-emerald-500/15 text-emerald-200"
                    : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200"
                }`}
              >
                Com solves
              </button>
            </div>

            {sessions.length > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px] text-zinc-400">
                <span>
                  Exibindo {filteredSessions.length} de {sessions.length}
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="text-zinc-500">Ordenar rápido:</span>
                  <button
                    type="button"
                    onClick={handleSortAlphabetical}
                    className="cursor-pointer rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5 font-semibold text-zinc-300 hover:border-zinc-700 hover:text-white"
                  >
                    A–Z
                  </button>
                  <button
                    type="button"
                    onClick={handleSortByMostSolves}
                    className="cursor-pointer rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5 font-semibold text-zinc-300 hover:border-zinc-700 hover:text-white"
                  >
                    Mais solves
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Reorderable Sessions List */}
          <div className="flex-1 space-y-1.5 overflow-y-auto px-5 py-3.5">
            {filteredSessions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-zinc-800 py-10 text-center text-xs text-zinc-500">
                Nenhuma sessão encontrada para este filtro.
              </div>
            ) : (
              filteredSessions.map((s, idx) => {
                const meta = getScrambleTypeMeta(s.scrambleType);
                const isActive = s.id === activeSessionId;
                const isDragTarget = dragOverId === s.id && draggingId !== s.id;
                const masterOrder = masterIndexById.get(s.id) ?? idx + 1;

                return (
                  <div
                    key={s.id}
                    draggable={sessions.length > 1}
                    onDragStart={(e) => {
                      setDraggingId(s.id);
                      e.dataTransfer.effectAllowed = "move";
                      e.dataTransfer.setData("text/plain", s.id);
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = "move";
                      if (dragOverId !== s.id) setDragOverId(s.id);
                    }}
                    onDragLeave={() => {
                      if (dragOverId === s.id) setDragOverId(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const src =
                        draggingId || e.dataTransfer.getData("text/plain");
                      if (src && src !== s.id) {
                        onReorderSessions(src, s.id);
                      }
                      setDraggingId(null);
                      setDragOverId(null);
                    }}
                    onDragEnd={() => {
                      setDraggingId(null);
                      setDragOverId(null);
                    }}
                    className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 transition ${
                      isDragTarget
                        ? "border-amber-400 bg-amber-400/15"
                        : isActive
                          ? "border-emerald-400/50 bg-emerald-500/10"
                          : "border-zinc-800/90 bg-zinc-950/80 hover:border-zinc-700 hover:bg-zinc-900/70"
                    } ${draggingId === s.id ? "opacity-50" : ""}`}
                  >
                    <span
                      title="Arrastar para reordenar"
                      className={`shrink-0 text-zinc-500 ${
                        sessions.length > 1 ? "cursor-grab active:cursor-grabbing" : "opacity-40"
                      }`}
                    >
                      <GripVertical className="h-4 w-4" />
                    </span>

                    <span className="w-6 shrink-0 text-center font-mono text-[11px] font-bold text-zinc-500">
                      #{masterOrder}
                    </span>

                    <button
                      type="button"
                      onClick={() => {
                        onSelectSession(s.id);
                        onClose();
                      }}
                      className="flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 text-left"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-xs font-bold text-zinc-100">
                            {s.name}
                          </span>
                          {isActive && (
                            <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-emerald-400/50 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                              <Check className="h-2.5 w-2.5" />
                              Ativa
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex items-center gap-2 text-[11px] text-zinc-400">
                          <span className="rounded border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                            {meta.shortLabel}
                          </span>
                          <span className="font-mono tabular-nums">
                            {s.solves.length} solve
                            {s.solves.length === 1 ? "" : "s"}
                          </span>
                        </div>
                      </div>
                    </button>

                    {/* Up / Down Reorder Buttons */}
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (idx > 0) {
                            onReorderSessions(s.id, filteredSessions[idx - 1].id);
                          }
                        }}
                        title="Mover para cima"
                        aria-label={`Mover ${s.name} para cima`}
                        className="cursor-pointer rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-300 transition hover:border-amber-400/50 hover:text-amber-200 disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === filteredSessions.length - 1}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (idx < filteredSessions.length - 1) {
                            onReorderSessions(s.id, filteredSessions[idx + 1].id);
                          }
                        }}
                        title="Mover para baixo"
                        aria-label={`Mover ${s.name} para baixo`}
                        className="cursor-pointer rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-300 transition hover:border-amber-400/50 hover:text-amber-200 disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between border-t border-zinc-800 px-5 py-3.5">
            <button
              type="button"
              onClick={onCreateNewClick}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-400/15 px-3 py-1.5 text-xs font-bold text-amber-200 transition hover:bg-amber-400/25"
            >
              <Plus className="h-3.5 w-3.5" />
              Nova Sessão
            </button>
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl bg-zinc-800 px-4 py-1.5 text-xs font-bold text-zinc-100 transition hover:bg-zinc-700"
            >
              Fechar
            </button>
          </div>
        </div>
      </div>
    );
  }
);
