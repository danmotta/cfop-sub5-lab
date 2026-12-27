"use client";

import React, { useMemo, useState } from "react";
import {
  Check,
  Copy,
  Lightbulb,
  Play,
  Search,
  SlidersHorizontal,
  Timer,
  X,
} from "lucide-react";
import { F2L_CATEGORIES } from "@/data/f2lData";
import { getCaseReviewSignal, isCaseInStudyQueue } from "@/lib/caseMastery";
import { formatTimeMs } from "@/lib/cubeUtils";
import { f2lCaseToScdbCase, getActiveAlgForSlot } from "@/lib/f2lUtils";
import type {
  CaseStatus,
  F2lCase,
  F2lSlot,
  GrimoireDrillTarget,
} from "@/types/cfop";
import { F2lIsometricDiagram } from "./F2lIsometricDiagram";
import { STATUS_CONFIG, StatusPills } from "./StatusPill";

interface F2lTabProps {
  f2lCases: F2lCase[];
  activeSlot: F2lSlot;
  onChangeSlot: (slot: F2lSlot) => void;
  onSetStatus: (caseId: string, status: CaseStatus) => void;
  onSelectCase: (f2lCase: F2lCase) => void;
  onTrainSet?: (target: GrimoireDrillTarget) => void;
}

type StatusFilter = "ALL" | "STUDY_QUEUE" | CaseStatus;

export const SLOT_OPTIONS: {
  id: F2lSlot;
  label: string;
  desc: string;
}[] = [
  { id: "FR", label: "FR", desc: "Front-Right" },
  { id: "FL", label: "FL", desc: "Front-Left" },
  { id: "BR", label: "BR", desc: "Back-Right" },
  { id: "BL", label: "BL", desc: "Back-Left" },
];

export function F2lTab({
  f2lCases,
  activeSlot,
  onChangeSlot,
  onSetStatus,
  onSelectCase,
  onTrainSet,
}: F2lTabProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const f2lProgress = useMemo(() => {
    const mastered = f2lCases.filter((c) => c.status === "dominado").length;
    return { total: f2lCases.length, mastered };
  }, [f2lCases]);

  const { studyF2lCases, overdueF2lCount } = useMemo(() => {
    const queue = f2lCases.filter((c) =>
      isCaseInStudyQueue(c.status, c.drillStats)
    );
    const overdue = queue.filter(
      (c) => getCaseReviewSignal(c.status, c.drillStats).needsReview
    ).length;
    return { studyF2lCases: queue, overdueF2lCount: overdue };
  }, [f2lCases]);

  const statusCounts = useMemo(() => {
    const counts: Record<StatusFilter, number> = {
      ALL: f2lCases.length,
      STUDY_QUEUE: studyF2lCases.length,
      dominado: 0,
      revisando: 0,
      aprendendo: 0,
      nao_iniciado: 0,
    };
    for (const c of f2lCases) {
      counts[c.status] += 1;
    }
    return counts;
  }, [f2lCases, studyF2lCases.length]);

  const filteredCases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return f2lCases.filter((c) => {
      if (statusFilter === "STUDY_QUEUE") {
        if (!isCaseInStudyQueue(c.status, c.drillStats)) return false;
      } else if (statusFilter !== "ALL" && c.status !== statusFilter) {
        return false;
      }
      if (categoryFilter !== "ALL" && c.category !== categoryFilter) return false;
      if (q) {
        const activeAlg = getActiveAlgForSlot(c, activeSlot);
        const hay =
          `${c.code} ${c.category} ${c.intuitiveHint} ${c.intuitiveNote} ${activeAlg} ${c.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [f2lCases, statusFilter, categoryFilter, searchQuery, activeSlot]);

  const handleCopyAlg = async (
    e: React.MouseEvent,
    caseId: string,
    alg: string
  ) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(alg);
      setCopiedId(caseId);
      setTimeout(() => setCopiedId(null), 1400);
    } catch {
      // ignore
    }
  };

  const pct = Math.round(
    (f2lProgress.mastered / (f2lProgress.total || 1)) * 100
  );

  return (
    <div className="space-y-6">
      {/* Progress & 4-Slot Selector Header */}
      <section className="rounded-2xl border border-zinc-800/90 bg-zinc-950/80 p-5">
        <div className="grid gap-5 lg:grid-cols-2 lg:items-center">
          {/* F2L Progress Bar */}
          <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-sky-400">
                  Progresso F2L (41 Casos Canônicos)
                </span>
                <p className="text-xs text-zinc-500">
                  Emparelhamento & inserção nos 4 slots sem pausas
                </p>
              </div>
              <div className="text-right tabular-nums">
                <span className="font-mono text-xl font-bold text-zinc-100">
                  {f2lProgress.mastered}
                  <span className="text-zinc-500">/{f2lProgress.total}</span>
                </span>
                <span className="ml-2 font-mono text-xs text-sky-300">
                  {pct}%
                </span>
              </div>
            </div>
            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-zinc-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-300 transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          {/* 4-Slot Global Selector */}
          <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                Slot Alvo Ativo (Adaptação Automática)
              </span>
              <span className="text-[11px] text-zinc-500">
                Cruz na base (D)
              </span>
            </div>
            <div
              role="radiogroup"
              aria-label="Selecionar slot de F2L"
              className="grid grid-cols-2 gap-2 sm:grid-cols-4"
            >
              {SLOT_OPTIONS.map((slot) => {
                const active = activeSlot === slot.id;
                return (
                  <button
                    key={slot.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => onChangeSlot(slot.id)}
                    className={`flex min-h-11 cursor-pointer flex-col items-center justify-center rounded-xl border px-2.5 py-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 ${
                      active
                        ? "border-amber-400 bg-amber-400 text-zinc-950 shadow-sm"
                        : "border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700 hover:text-white"
                    }`}
                  >
                    <span className="font-mono text-sm font-extrabold">
                      {slot.label}
                    </span>
                    <span
                      className={`text-[10px] font-medium ${
                        active ? "text-zinc-900" : "text-zinc-500"
                      }`}
                    >
                      {slot.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Status Counters + 1-Click Practice Actions */}
        <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { key: "ALL" as const, label: "Todos" },
                ...(studyF2lCases.length > 0
                  ? [
                      {
                        key: "STUDY_QUEUE" as const,
                        label:
                          overdueF2lCount > 0 ? "Revisar" : "Em estudo",
                      },
                    ]
                  : []),
                { key: "dominado" as const, label: "Dominado" },
                { key: "revisando" as const, label: "Revisando" },
                { key: "aprendendo" as const, label: "Aprendendo" },
                { key: "nao_iniciado" as const, label: "Não iniciado" },
              ] as const
            ).map(({ key, label }) => {
              const active = statusFilter === key;
              const dotClass =
                key === "ALL"
                  ? "bg-zinc-200"
                  : key === "STUDY_QUEUE"
                    ? "bg-amber-400"
                    : STATUS_CONFIG[key].dotClass;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setStatusFilter(key)}
                  className={`inline-flex min-h-11 lg:min-h-8 cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 ${
                    active
                      ? "border-amber-400/70 bg-amber-400/15 text-amber-100"
                      : "border-zinc-800 bg-zinc-900/70 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${dotClass}`} />
                  <span>{label}</span>
                  <span className="rounded-full bg-zinc-950/90 px-1.5 py-0.2 font-mono text-[11px] tabular-nums text-zinc-300">
                    {statusCounts[key]}
                  </span>
                </button>
              );
            })}
          </div>

          {onTrainSet && (
            <div className="flex flex-wrap items-center gap-2">
              {studyF2lCases.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    onTrainSet({
                      model: "3x3",
                      setId: "F2L",
                      setLabel: `F2L (${activeSlot}) · Em estudo`,
                      f2lSlot: activeSlot,
                      cases: studyF2lCases.map((c) =>
                        f2lCaseToScdbCase(c, activeSlot)
                      ),
                    })
                  }
                  className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-3.5 py-2 text-xs font-bold text-emerald-200 whitespace-nowrap transition hover:bg-emerald-500/25"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Revisar casos em estudo ({studyF2lCases.length})
                </button>
              )}
              {filteredCases.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    onTrainSet({
                      model: "3x3",
                      setId: "F2L",
                      setLabel: `F2L (${activeSlot})`,
                      subgroup:
                        categoryFilter !== "ALL" ? categoryFilter : undefined,
                      f2lSlot: activeSlot,
                      cases: filteredCases.map((c) =>
                        f2lCaseToScdbCase(c, activeSlot)
                      ),
                    })
                  }
                  className={`inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold whitespace-nowrap transition ${
                    studyF2lCases.length > 0
                      ? "border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-zinc-600 hover:text-white"
                      : "border-emerald-400/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25"
                  }`}
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Treinar F2L ({filteredCases.length})
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Filter Bar */}
      <section className="flex flex-col gap-3 rounded-2xl border border-zinc-800/80 bg-zinc-950/60 p-4 lg:flex-row lg:items-center lg:justify-between">
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filtrar casos F2L por categoria"
          className="min-h-11 lg:min-h-9 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-base lg:text-xs font-medium text-zinc-200 focus:border-amber-400 focus:outline-none"
        >
          <option value="ALL">Todas as categorias (7 grupos)</option>
          {F2L_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <div className="relative flex-1 lg:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar F2L 12, branco no topo, R U' R'..."
            className="min-h-11 lg:min-h-9 w-full rounded-xl border border-zinc-800 bg-zinc-900 py-2 pl-9 pr-11 text-base lg:text-xs text-zinc-100 placeholder-zinc-500 focus:border-amber-400 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-1 top-1/2 flex min-h-11 min-w-11 lg:min-h-7 lg:min-w-7 -translate-y-1/2 cursor-pointer items-center justify-center text-zinc-500 hover:text-zinc-200"
              aria-label="Limpar busca"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </section>

      {/* Results count */}
      <div className="flex items-center justify-between text-xs text-zinc-500">
        <span className="tabular-nums">
          Exibindo <strong className="text-zinc-200">{filteredCases.length}</strong>{" "}
          {filteredCases.length === 1 ? "caso F2L" : "casos F2L"} no slot{" "}
          <strong className="font-mono text-amber-300">{activeSlot}</strong>
        </span>
        {(statusFilter !== "ALL" ||
          categoryFilter !== "ALL" ||
          searchQuery.trim() !== "") && (
          <button
            type="button"
            onClick={() => {
              setStatusFilter("ALL");
              setCategoryFilter("ALL");
              setSearchQuery("");
            }}
            className="cursor-pointer text-amber-400 hover:underline"
          >
            Limpar filtros
          </button>
        )}
      </div>

      {/* Scannable Cards Grid */}
      {filteredCases.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-950/60 py-14 text-center">
          <p className="text-sm font-medium text-zinc-300">
            Nenhum caso de F2L encontrado com os filtros atuais.
          </p>
        </div>
      ) : (
        <div className="grid gap-3.5 md:grid-cols-2">
          {filteredCases.map((f2lCase) => {
            const activeAlg = getActiveAlgForSlot(f2lCase, activeSlot);
            const hasSlotOverride = Boolean(f2lCase.slotOverrides?.[activeSlot]);
            const isCopied = copiedId === f2lCase.id;
            const intuitiveDisplay =
              f2lCase.intuitiveNote.trim() || f2lCase.intuitiveHint;
            const reviewSignal = getCaseReviewSignal(
              f2lCase.status,
              f2lCase.drillStats
            );

            return (
              <article
                key={f2lCase.id}
                onClick={() => onSelectCase(f2lCase)}
                className="group flex cursor-pointer flex-col justify-between gap-3 rounded-2xl border border-zinc-800/90 bg-[#101014] p-4 transition hover:border-zinc-700 hover:bg-[#131318]"
              >
                <div className="flex items-start gap-4">
                  <F2lIsometricDiagram
                    alg={activeAlg}
                    slot={activeSlot}
                    code={f2lCase.code}
                    pieceState={f2lCase.pieceState}
                    size={98}
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="text-base font-bold tracking-tight text-zinc-50">
                          {f2lCase.code}
                        </h3>
                        <span className="rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-[11px] font-medium text-zinc-400">
                          {f2lCase.category}
                        </span>
                        {reviewSignal.needsReview && reviewSignal.label && (
                          <span
                            className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold whitespace-nowrap ${
                              reviewSignal.reason === "fail_streak"
                                ? "border-rose-400/40 bg-rose-500/15 text-rose-200"
                                : "border-amber-400/40 bg-amber-500/15 text-amber-200"
                            }`}
                          >
                            {reviewSignal.label}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {f2lCase.drillStats.attempts > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-zinc-400">
                            <Timer className="h-3 w-3 text-amber-400" />
                            {formatTimeMs(f2lCase.drillStats.avgMs)}
                          </span>
                        )}
                        <span
                          className={`rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                            hasSlotOverride
                              ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                              : "border-amber-400/30 bg-amber-400/10 text-amber-300"
                          }`}
                        >
                          {activeSlot}
                          {hasSlotOverride ? " · Custom" : ""}
                        </span>
                      </div>
                    </div>

                    {/* Active Algorithm in Selected Slot */}
                    <div className="mt-2 flex items-center gap-2 rounded-xl border border-zinc-800/90 bg-zinc-950 px-3 py-2">
                      <code className="min-w-0 flex-1 break-words font-mono text-xs sm:text-[13px] font-medium text-amber-200">
                        {activeAlg}
                      </code>
                      <button
                        type="button"
                        onClick={(e) =>
                          handleCopyAlg(e, f2lCase.id, activeAlg)
                        }
                        title="Copiar algoritmo"
                        aria-label={`Copiar algoritmo de ${f2lCase.code}`}
                        className="flex min-h-11 min-w-11 lg:min-h-8 lg:min-w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-100"
                      >
                        {isCopied ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>

                    {/* Intuitive Solution / Note Summary */}
                    <div className="mt-2 flex items-start gap-1.5">
                      <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-400" />
                      <p className="line-clamp-2 text-xs leading-relaxed text-zinc-400">
                        {intuitiveDisplay}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Footer: Status Pills + Details Button */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800/70 pt-3">
                  <StatusPills
                    value={f2lCase.status}
                    onChange={(next) => onSetStatus(f2lCase.id, next)}
                    compact
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectCase(f2lCase);
                    }}
                    className="inline-flex min-h-11 lg:min-h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-700/80 bg-zinc-900 px-2.5 py-1 text-xs font-medium text-zinc-200 whitespace-nowrap transition hover:border-amber-400/60 hover:text-amber-200"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    Detalhes / Variantes
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
