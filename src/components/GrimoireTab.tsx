"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  Copy,
  Database,
  Loader2,
  Play,
  Plus,
  Search,
  SlidersHorizontal,
  Timer,
  X,
} from "lucide-react";
import { formatTimeMs } from "@/lib/cubeUtils";
import {
  fetchScdbManifest,
  fetchScdbSet,
  findLegacyCaseIdForScdb,
  resolveScdbCaseState,
} from "@/lib/speedcubedbCatalog";
import type {
  CaseStatus,
  CfopCase,
  GrimoireDrillTarget,
  ScdbCase,
  ScdbCaseOverride,
  ScdbManifest,
  ScdbSetData,
} from "@/types/cfop";
import { CaseDiagram } from "./CaseDiagram";
import { ScdbCaseCard } from "./grimoire/ScdbCaseCard";
import { STATUS_CONFIG, StatusPills } from "./StatusPill";

interface GrimoireTabProps {
  cases: CfopCase[];
  scdbOverrides: Record<string, ScdbCaseOverride>;
  onSetStatus: (caseId: string, status: CaseStatus) => void;
  onSetScdbStatus: (
    caseId: string,
    status: CaseStatus,
    legacyCaseId?: string | null
  ) => void;
  onSelectCase: (cfopCase: CfopCase) => void;
  onSelectScdbCase: (scdbCase: ScdbCase) => void;
  onOpenNewAlgModal: () => void;
  onTrainSet: (target: GrimoireDrillTarget) => void;
}

type StatusFilter = "ALL" | CaseStatus;
type CaseSortMode = "default" | "study";
const CUSTOM_MODEL_ID = "__CUSTOM__";
const PAGE_SIZE = 60;
const SORT_PREF_KEY = "cfop-sub5-grimoire-sort-v1";

// Ordem de estudo: Aprendendo → Revisando → Não iniciado → Dominado
const STUDY_ORDER: Record<CaseStatus, number> = {
  aprendendo: 0,
  revisando: 1,
  nao_iniciado: 2,
  dominado: 3,
};

function sortByStudyOrder<T>(items: T[], getStatus: (item: T) => CaseStatus): T[] {
  return items
    .map((item, idx) => ({ item, idx }))
    .sort(
      (a, b) =>
        STUDY_ORDER[getStatus(a.item)] - STUDY_ORDER[getStatus(b.item)] ||
        a.idx - b.idx
    )
    .map((x) => x.item);
}

export function GrimoireTab({
  cases,
  scdbOverrides,
  onSetStatus,
  onSetScdbStatus,
  onSelectCase,
  onSelectScdbCase,
  onOpenNewAlgModal,
  onTrainSet,
}: GrimoireTabProps) {
  const [manifest, setManifest] = useState<ScdbManifest | null>(null);
  const [manifestError, setManifestError] = useState<string | null>(null);

  const [selectedModel, setSelectedModel] = useState<string>("3x3");
  const [selectedSetId, setSelectedSetId] = useState<string>("OLL");
  const [activeSetData, setActiveSetData] = useState<ScdbSetData | null>(null);
  const [loadedSetKey, setLoadedSetKey] = useState<string | null>(null);
  const [setError, setSetError] = useState<string | null>(null);

  const [subgroupFilter, setSubgroupFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sortMode, setSortMode] = useState<CaseSortMode>(() => {
    if (typeof window === "undefined") return "default";
    try {
      const saved = window.localStorage.getItem(SORT_PREF_KEY);
      return saved === "study" || saved === "default" ? saved : "default";
    } catch {
      return "default";
    }
  });

  const handleSortModeChange = (mode: CaseSortMode) => {
    setSortMode(mode);
    setVisibleLimit(PAGE_SIZE);
    try {
      window.localStorage.setItem(SORT_PREF_KEY, mode);
    } catch {
      // ignore
    }
  };

  const legacyCasesById = useMemo(() => {
    const map = new Map<string, CfopCase>();
    for (const c of cases) map.set(c.id, c);
    return map;
  }, [cases]);

  const customCases = useMemo(
    () => cases.filter((c) => c.isCustomCase),
    [cases]
  );

  // Load SpeedCubeDB manifest once
  useEffect(() => {
    let cancelled = false;
    fetchScdbManifest()
      .then((m) => {
        if (!cancelled) setManifest(m);
      })
      .catch((err) => {
        if (!cancelled) {
          setManifestError(
            err instanceof Error ? err.message : "Erro ao carregar catálogo."
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Ensure valid default set when switching model
  const activeModelMeta = useMemo(() => {
    if (!manifest || selectedModel === CUSTOM_MODEL_ID) return null;
    return manifest.models.find((m) => m.id === selectedModel) ?? manifest.models[0] ?? null;
  }, [manifest, selectedModel]);

  const effectiveSetId = useMemo(() => {
    if (selectedModel === CUSTOM_MODEL_ID || !activeModelMeta) return "";
    return activeModelMeta.sets.some((s) => s.id === selectedSetId)
      ? selectedSetId
      : activeModelMeta.sets[0]?.id ?? "";
  }, [selectedModel, activeModelMeta, selectedSetId]);

  const currentSetKey =
    activeModelMeta && effectiveSetId
      ? `${activeModelMeta.id}:${effectiveSetId}`
      : null;

  const loadingSet =
    selectedModel !== CUSTOM_MODEL_ID &&
    !manifestError &&
    !setError &&
    (!currentSetKey || loadedSetKey !== currentSetKey);

  useEffect(() => {
    if (selectedModel === CUSTOM_MODEL_ID || !activeModelMeta || !effectiveSetId) {
      return;
    }
    const targetKey = `${activeModelMeta.id}:${effectiveSetId}`;
    let cancelled = false;
    fetchScdbSet(activeModelMeta.id, effectiveSetId)
      .then((data) => {
        if (!cancelled) {
          setActiveSetData(data);
          setSetError(null);
          setLoadedSetKey(targetKey);
          setVisibleLimit(PAGE_SIZE);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setSetError(
            err instanceof Error ? err.message : "Erro ao carregar conjunto."
          );
          setLoadedSetKey(targetKey);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [selectedModel, effectiveSetId, activeModelMeta]);

  const resolvedScdbItems = useMemo(() => {
    if (!activeSetData || selectedModel === CUSTOM_MODEL_ID) return [];
    return activeSetData.cases.map((scdbCase) => {
      const legacyId = findLegacyCaseIdForScdb(scdbCase);
      const resolved = resolveScdbCaseState(
        scdbCase,
        scdbOverrides,
        legacyCasesById
      );
      return { scdbCase, legacyId, resolved };
    });
  }, [activeSetData, selectedModel, scdbOverrides, legacyCasesById]);

  const setStats = useMemo(() => {
    const counts: Record<StatusFilter, number> = {
      ALL: 0,
      dominado: 0,
      revisando: 0,
      aprendendo: 0,
      nao_iniciado: 0,
    };
    if (selectedModel === CUSTOM_MODEL_ID) {
      counts.ALL = customCases.length;
      for (const c of customCases) counts[c.status] += 1;
      return counts;
    }
    counts.ALL = resolvedScdbItems.length;
    for (const item of resolvedScdbItems) {
      counts[item.resolved.status] += 1;
    }
    return counts;
  }, [selectedModel, customCases, resolvedScdbItems]);

  const availableSubgroups = useMemo(() => {
    if (selectedModel === CUSTOM_MODEL_ID) {
      return [...new Set(customCases.map((c) => c.category).filter(Boolean))];
    }
    return activeSetData?.subgroups ?? [];
  }, [selectedModel, customCases, activeSetData]);

  const filteredScdbItems = useMemo(() => {
    if (selectedModel === CUSTOM_MODEL_ID) return [];
    const q = searchQuery.trim().toLowerCase();
    const filtered = resolvedScdbItems.filter(({ scdbCase, resolved }) => {
      if (statusFilter !== "ALL" && resolved.status !== statusFilter) return false;
      if (subgroupFilter !== "ALL" && scdbCase.subgroup !== subgroupFilter) {
        return false;
      }
      if (q) {
        const altText = scdbCase.orientations
          .flatMap((o) => o.algs)
          .join(" ");
        const hay =
          `${scdbCase.code} ${scdbCase.subgroup} ${resolved.selectedAlg} ${resolved.notes} ${altText}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return sortMode === "study"
      ? sortByStudyOrder(filtered, (i) => i.resolved.status)
      : filtered;
  }, [
    selectedModel,
    resolvedScdbItems,
    statusFilter,
    subgroupFilter,
    searchQuery,
    sortMode,
  ]);

  const filteredCustomCases = useMemo(() => {
    if (selectedModel !== CUSTOM_MODEL_ID) return [];
    const q = searchQuery.trim().toLowerCase();
    const filtered = customCases.filter((c) => {
      if (statusFilter !== "ALL" && c.status !== statusFilter) return false;
      if (subgroupFilter !== "ALL" && c.category !== subgroupFilter) {
        return false;
      }
      if (q) {
        const hay = `${c.code} ${c.stage} ${c.category} ${c.selectedAlg} ${c.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return sortMode === "study"
      ? sortByStudyOrder(filtered, (c) => c.status)
      : filtered;
  }, [selectedModel, customCases, statusFilter, subgroupFilter, searchQuery, sortMode]);

  const handleModelSwitch = (modelId: string) => {
    setSelectedModel(modelId);
    setSubgroupFilter("ALL");
    setStatusFilter("ALL");
    setSearchQuery("");
    setVisibleLimit(PAGE_SIZE);
    if (modelId !== CUSTOM_MODEL_ID && manifest) {
      const m = manifest.models.find((x) => x.id === modelId);
      if (m && m.sets.length > 0) {
        setSelectedSetId(m.sets[0].id);
      }
    }
  };

  const handleSetSwitch = (setId: string) => {
    setSelectedSetId(setId);
    setSubgroupFilter("ALL");
    setStatusFilter("ALL");
    setVisibleLimit(PAGE_SIZE);
  };

  const handleCopyAlg = useCallback(
    async (e: React.MouseEvent, id: string, alg: string) => {
      e.stopPropagation();
      try {
        await navigator.clipboard.writeText(alg);
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 1400);
      } catch {
        // ignore
      }
    },
    []
  );

  const masteredPct =
    setStats.ALL > 0 ? Math.round((setStats.dominado / setStats.ALL) * 100) : 0;

  const displayedScdb = filteredScdbItems.slice(0, visibleLimit);
  const totalFilteredCount =
    selectedModel === CUSTOM_MODEL_ID
      ? filteredCustomCases.length
      : filteredScdbItems.length;

  return (
    <div className="space-y-5">
      {/* Header & SpeedCubeDB Catalog Overview */}
      <section className="rounded-2xl border border-zinc-800/90 bg-zinc-950/80 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold tracking-tight text-zinc-100">
                Grimório Multi-Modelo
              </h2>
              {manifest && (
                <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/30 bg-sky-400/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-sky-300">
                  <Database className="h-3 w-3" />
                  SpeedCubeDB · {manifest.totalCases.toLocaleString("pt-BR")} casos ({manifest.totalSets} sets)
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-zinc-500">
              Todos os puzzles e conjuntos do SpeedCubeDB carregados sob demanda, com variantes da comunidade e progresso salvo offline.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {selectedModel !== CUSTOM_MODEL_ID && filteredScdbItems.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  onTrainSet({
                    model: selectedModel,
                    setId: selectedSetId,
                    setLabel: activeSetData?.label || selectedSetId,
                    subgroup: subgroupFilter !== "ALL" ? subgroupFilter : undefined,
                    cases: filteredScdbItems.map((i) => i.scdbCase),
                  })
                }
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/25"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Treinar este conjunto ({filteredScdbItems.length})
              </button>
            )}
            <button
              type="button"
              onClick={onOpenNewAlgModal}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-zinc-950 shadow-sm transition hover:bg-amber-300"
            >
              <Plus className="h-4 w-4" />
              Novo Algoritmo
            </button>
          </div>
        </div>

        {/* Model Selector */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          {manifest?.models.map((m) => {
            const active = selectedModel === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => handleModelSwitch(m.id)}
                className={`cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-bold tabular-nums transition ${
                  active
                    ? "border-amber-400 bg-amber-400 text-zinc-950 shadow-sm"
                    : "border-zinc-800 bg-zinc-900/70 text-zinc-300 hover:border-zinc-700 hover:text-white"
                }`}
              >
                {m.label}{" "}
                <span className={active ? "text-zinc-800" : "text-zinc-500"}>
                  ({m.totalCases})
                </span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => handleModelSwitch(CUSTOM_MODEL_ID)}
            className={`cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-bold tabular-nums transition ${
              selectedModel === CUSTOM_MODEL_ID
                ? "border-violet-400 bg-violet-500 text-white shadow-sm"
                : "border-zinc-800 bg-zinc-900/70 text-violet-300 hover:border-violet-500/40"
            }`}
          >
            Meus Customizados ({customCases.length})
          </button>
        </div>

        {/* Set Pills for active Model */}
        {activeModelMeta && selectedModel !== CUSTOM_MODEL_ID && (
          <div className="mt-3 flex flex-wrap gap-1.5 border-t border-zinc-800/80 pt-3">
            {activeModelMeta.sets.map((s) => {
              const active = selectedSetId === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleSetSwitch(s.id)}
                  className={`cursor-pointer rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold tabular-nums transition ${
                    active
                      ? "border-sky-400/70 bg-sky-400/15 text-sky-200"
                      : "border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                  }`}
                >
                  {s.label} <span className="text-zinc-500">({s.caseCount})</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Active Set Progress Bar */}
        <div className="mt-4 rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                {selectedModel === CUSTOM_MODEL_ID
                  ? "Algoritmos Personalizados"
                  : `${activeModelMeta?.label ?? selectedModel} · ${activeSetData?.label ?? selectedSetId}`}
              </span>
              <span className="ml-2 text-xs text-zinc-500">
                Progresso manual de domínio
              </span>
            </div>
            <div className="font-mono text-sm font-bold tabular-nums text-zinc-100">
              {setStats.dominado}
              <span className="text-zinc-500">/{setStats.ALL}</span>
              <span className="ml-2 text-xs text-amber-300">{masteredPct}%</span>
            </div>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-zinc-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all duration-300"
              style={{ width: `${masteredPct}%` }}
            />
          </div>

          {/* Clickable Status Counters */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {(
              [
                { key: "ALL" as const, label: "Todos" },
                { key: "dominado" as const, label: "Dominado" },
                { key: "revisando" as const, label: "Revisando" },
                { key: "aprendendo" as const, label: "Aprendendo" },
                { key: "nao_iniciado" as const, label: "Não iniciado" },
              ] as const
            ).map(({ key, label }) => {
              const active = statusFilter === key;
              const dotClass =
                key === "ALL" ? "bg-zinc-200" : STATUS_CONFIG[key].dotClass;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setStatusFilter(key);
                    setVisibleLimit(PAGE_SIZE);
                  }}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                    active
                      ? "border-amber-400/70 bg-amber-400/15 text-amber-100"
                      : "border-zinc-800 bg-zinc-950/70 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${dotClass}`} />
                  <span>{label}</span>
                  <span className="font-mono text-[11px] tabular-nums text-zinc-300">
                    {setStats[key]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <section className="flex flex-col gap-3 rounded-2xl border border-zinc-800/80 bg-zinc-950/60 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={subgroupFilter}
            onChange={(e) => {
              setSubgroupFilter(e.target.value);
              setVisibleLimit(PAGE_SIZE);
            }}
            aria-label="Filtrar por subgrupo"
            className="max-w-xs rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-200 focus:border-amber-400 focus:outline-none"
          >
            <option value="ALL">Todos os subgrupos ({availableSubgroups.length})</option>
            {availableSubgroups.map((sg) => (
              <option key={sg} value={sg}>
                {sg}
              </option>
            ))}
          </select>

          <select
            value={sortMode}
            onChange={(e) => handleSortModeChange(e.target.value as CaseSortMode)}
            aria-label="Ordenar casos"
            title="Ordem de estudo: Aprendendo → Revisando → Não iniciado → Dominado"
            className={`rounded-xl border px-3 py-2 text-xs font-medium focus:border-amber-400 focus:outline-none ${
              sortMode === "study"
                ? "border-amber-400/60 bg-amber-400/10 text-amber-200"
                : "border-zinc-800 bg-zinc-900 text-zinc-200"
            }`}
          >
            <option value="default">Ordem: padrão do conjunto</option>
            <option value="study">
              Ordem de estudo (Aprendendo → Revisando → Não iniciado → Dominado)
            </option>
          </select>

          <span className="text-xs tabular-nums text-zinc-500">
            <strong className="text-zinc-200">{totalFilteredCount}</strong>{" "}
            {totalFilteredCount === 1 ? "caso" : "casos"}
          </span>
        </div>

        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setVisibleLimit(PAGE_SIZE);
            }}
            placeholder="Buscar código, subgrupo ou alg..."
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900 py-2 pl-9 pr-8 text-xs text-zinc-100 placeholder-zinc-500 focus:border-amber-400 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-zinc-500 hover:text-zinc-200"
              aria-label="Limpar busca"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </section>

      {/* Error / Loading states */}
      {(manifestError || setError) && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs text-rose-200">
          {manifestError || setError}
        </div>
      )}

      {selectedModel !== CUSTOM_MODEL_ID && loadingSet && (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-950/60 py-14 text-xs text-zinc-400">
          <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
          Carregando conjunto {selectedModel}/{selectedSetId}...
        </div>
      )}

      {/* Custom Cases Grid */}
      {selectedModel === CUSTOM_MODEL_ID &&
        (filteredCustomCases.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-950/60 py-14 text-center">
            <p className="text-sm font-medium text-zinc-300">
              {customCases.length === 0
                ? "Você ainda não cadastrou nenhum algoritmo customizado."
                : "Nenhum caso encontrado com os filtros atuais."}
            </p>
            {customCases.length === 0 && (
              <button
                type="button"
                onClick={onOpenNewAlgModal}
                className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-amber-300"
              >
                <Plus className="h-3.5 w-3.5" />
                Adicionar Primeiro Algoritmo
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-3.5 md:grid-cols-2">
            {filteredCustomCases.map((cfopCase) => {
              const isCopied = copiedId === cfopCase.id;
              return (
                <article
                  key={cfopCase.id}
                  onClick={() => onSelectCase(cfopCase)}
                  className="group flex cursor-pointer flex-col justify-between gap-3 rounded-2xl border border-zinc-800/90 bg-[#101014] p-4 transition hover:border-zinc-700 hover:bg-[#131318]"
                >
                  <div className="flex items-start gap-4">
                    <CaseDiagram cfopCase={cfopCase} size={76} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="text-base font-bold text-zinc-50">
                            {cfopCase.code}
                          </h3>
                          <span className="rounded-md border border-violet-400/35 bg-violet-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-violet-300">
                            Custom · {cfopCase.stage}
                          </span>
                        </div>
                        {cfopCase.drillStats.attempts > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5 font-mono text-[11px] text-zinc-400">
                            <Timer className="h-3 w-3 text-amber-400" />
                            {formatTimeMs(cfopCase.drillStats.avgMs)}
                          </span>
                        )}
                      </div>
                      <div className="mt-2 flex items-center gap-2 rounded-xl border border-zinc-800/90 bg-zinc-950 px-3 py-2">
                        <code className="min-w-0 flex-1 break-words font-mono text-xs font-medium text-amber-200">
                          {cfopCase.selectedAlg}
                        </code>
                        <button
                          type="button"
                          onClick={(e) =>
                            handleCopyAlg(e, cfopCase.id, cfopCase.selectedAlg)
                          }
                          className="shrink-0 cursor-pointer rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 hover:text-white"
                        >
                          {isCopied ? (
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800/70 pt-3">
                    <StatusPills
                      value={cfopCase.status}
                      onChange={(next) => onSetStatus(cfopCase.id, next)}
                      compact
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectCase(cfopCase);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-700/80 bg-zinc-900 px-2.5 py-1 text-xs font-medium text-zinc-200 hover:border-amber-400/60"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                      Editar
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        ))}

      {/* SpeedCubeDB Multi-Model Cases Grid */}
      {selectedModel !== CUSTOM_MODEL_ID && !loadingSet && !setError && (
        <>
          {displayedScdb.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-950/60 py-14 text-center text-sm text-zinc-400">
              Nenhum algoritmo encontrado neste filtro.
            </div>
          ) : (
            <div className="grid gap-3.5 md:grid-cols-2">
              {displayedScdb.map(({ scdbCase, legacyId, resolved }) => (
                <ScdbCaseCard
                  key={scdbCase.id}
                  scdbCase={scdbCase}
                  legacyId={legacyId}
                  resolved={resolved}
                  isCopied={copiedId === scdbCase.id}
                  onSelect={onSelectScdbCase}
                  onSetStatus={onSetScdbStatus}
                  onCopyAlg={handleCopyAlg}
                />
              ))}
            </div>
          )}

          {/* Progressive Pagination Footer for Large Sets (e.g. ZBLL 472, 1LLL 3914) */}
          {filteredScdbItems.length > displayedScdb.length && (
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setVisibleLimit((v) => v + PAGE_SIZE)}
                className="cursor-pointer rounded-xl border border-zinc-700 bg-zinc-900 px-5 py-2.5 text-xs font-bold text-zinc-100 transition hover:border-amber-400/60 hover:text-amber-200"
              >
                Carregar mais (+
                {Math.min(
                  PAGE_SIZE,
                  filteredScdbItems.length - displayedScdb.length
                )}
                ) · Exibindo {displayedScdb.length} de {filteredScdbItems.length}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
