"use client";

import React, { useCallback, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  BookOpen,
  Boxes,
  Download,
  Gauge,
  HardDrive,
  History,
  Timer,
  Upload,
} from "lucide-react";
import { useLabStore } from "@/hooks/useLabStore";
import { useMetronome } from "@/hooks/useMetronome";
import { inferTargetProfileFromAvgMs } from "@/data/trainingSpecData";
import {
  computeNextPracticeOutcome,
  getSuggestedTargetExecMs,
  STATUS_PROMOTION_LABELS,
} from "@/lib/caseMastery";
import { formatTimeMs } from "@/lib/cubeUtils";
import { computeSessionStats } from "@/lib/timerUtils";
import { APP_NAME, APP_VERSION } from "@/lib/version";
import type {
  AttemptQuality,
  CaseStatus,
  CfopCase,
  CustomPuzzleId,
  DrillCategory,
  F2lCase,
  GrimoireDrillTarget,
  ScdbCase,
  ScrambleTypeId,
  TargetProfileId,
  TimerSession,
} from "@/types/cfop";
import type { CsTimerParsedSession } from "@/lib/cstimerImport";
import { PENDING_GRIMOIRE_DRILL_KEY } from "./GrimoireModelPageClient";
import { TimerTab } from "./TimerTab";

function TabSkeleton() {
  return (
    <div className="rounded-2xl border border-zinc-800/80 bg-zinc-950/60 py-16 text-center text-xs text-zinc-400">
      Carregando módulo...
    </div>
  );
}

const GrimoireTab = dynamic(
  () => import("./GrimoireTab").then((m) => m.GrimoireTab),
  { ssr: false, loading: () => <TabSkeleton /> }
);
const F2lTab = dynamic(
  () => import("./F2lTab").then((m) => m.F2lTab),
  { ssr: false, loading: () => <TabSkeleton /> }
);
const SessionTab = dynamic(
  () => import("./SessionTab").then((m) => m.SessionTab),
  { ssr: false, loading: () => <TabSkeleton /> }
);
const HistoryTab = dynamic(
  () => import("./HistoryTab").then((m) => m.HistoryTab),
  { ssr: false, loading: () => <TabSkeleton /> }
);
const NewAlgModal = dynamic(
  () => import("./NewAlgModal").then((m) => m.NewAlgModal),
  { ssr: false }
);
const CaseDrawer = dynamic(
  () => import("./CaseDrawer").then((m) => m.CaseDrawer),
  { ssr: false }
);
const F2lCaseDrawer = dynamic(
  () => import("./F2lCaseDrawer").then((m) => m.F2lCaseDrawer),
  { ssr: false }
);
const ScdbCaseDrawer = dynamic(
  () => import("./ScdbCaseDrawer").then((m) => m.ScdbCaseDrawer),
  { ssr: false }
);

type ActiveTab = "timer" | "grimoire" | "f2l" | "session" | "history";

export function CfopLabApp() {
  const {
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
    customReconstructions,
    hydrated,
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
    updateScdbCaseOverride,
    batchUpdateScdbStatus,
    addScdbCustomVariant,
    deleteScdbCustomVariant,
    recordScdbCaseAttempt,
    restoreScdbCaseSnapshot,
    setScdbCaseTargetExecMs,
    resetScdbCaseStats,
    updateTrainingCurriculum,
    toggleCurriculumBlock,
    recordTwoSidedPllAttempt,
    resetTwoSidedPllStats,
    updateMetronomeSettings,
    saveCustomReconstruction,
    deleteCustomReconstruction,
    setActiveTimerSessionId,
    createTimerSession,
    updateTimerSession,
    clearTimerSession,
    deleteTimerSession,
    addTimerSolve,
    updateTimerSolve,
    deleteTimerSolve,
    importCsTimerSessions,
    reorderTimerSessions,
    setTimerSessionsOrder,
    saveSession,
    deleteSession,
    exportBackup,
    importBackup,
  } = useLabStore();

  const metronome = useMetronome(metronomeSettings, updateMetronomeSettings);

  const [activeTab, setActiveTab] = useState<ActiveTab>(() => {
    if (typeof window === "undefined") return "timer";
    const tab = new URLSearchParams(window.location.search).get("tab");
    if (
      tab === "grimoire" ||
      tab === "f2l" ||
      tab === "session" ||
      tab === "history"
    ) {
      return tab;
    }
    return "timer";
  });
  const [drawerCaseId, setDrawerCaseId] = useState<string | null>(null);
  const [drawerScdbCase, setDrawerScdbCase] = useState<ScdbCase | null>(null);
  const [f2lDrawerCaseId, setF2lDrawerCaseId] = useState<string | null>(null);
  const [newAlgModalOpen, setNewAlgModalOpen] = useState(false);
  const [newAlgInitialPuzzle, setNewAlgInitialPuzzle] =
    useState<CustomPuzzleId>("3x3");
  const [recommendedCategory, setRecommendedCategory] = useState<
    DrillCategory | undefined
  >(undefined);
  const [grimoireDrillTarget, setGrimoireDrillTarget] =
    useState<GrimoireDrillTarget | null>(() => {
      if (typeof window === "undefined") return null;
      try {
        const raw = window.sessionStorage.getItem(PENDING_GRIMOIRE_DRILL_KEY);
        if (!raw) return null;
        window.sessionStorage.removeItem(PENDING_GRIMOIRE_DRILL_KEY);
        return JSON.parse(raw) as GrimoireDrillTarget;
      } catch {
        return null;
      }
    });
  const [toast, setToast] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const legacyCasesById = useMemo(() => {
    const map = new Map<string, CfopCase>();
    for (const c of cases) map.set(c.id, c);
    return map;
  }, [cases]);

  const { active3x3AvgMs, active3x3Ao12Ms } = useMemo(() => {
    const s333 =
      timerSessions.find(
        (s) => s.id === activeTimerSessionId && (s.scrambleType ?? "333") === "333"
      ) ?? timerSessions.find((s) => (s.scrambleType ?? "333") === "333");
    if (!s333 || s333.solves.length === 0) {
      return { active3x3AvgMs: null, active3x3Ao12Ms: null };
    }
    const st = computeSessionStats(s333.solves, 5, 12);
    const meanVal = typeof st.globalMean === "number" ? st.globalMean : null;
    const ao12Val =
      typeof st.avg2.current === "number" ? st.avg2.current : meanVal;
    return { active3x3AvgMs: meanVal, active3x3Ao12Ms: ao12Val };
  }, [timerSessions, activeTimerSessionId]);

  const customCount = useMemo(
    () => cases.filter((c) => c.isCustomCase).length,
    [cases]
  );

  const drawerCase: CfopCase | null =
    drawerCaseId !== null
      ? cases.find((c) => c.id === drawerCaseId) ?? null
      : null;

  const f2lDrawerCase: F2lCase | null =
    f2lDrawerCaseId !== null
      ? f2lCases.find((c) => c.id === f2lDrawerCaseId) ?? null
      : null;

  const showToast = useCallback((type: "ok" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3200);
  }, []);

  const effectiveProfileId: TargetProfileId | null = useMemo(() => {
    if (trainingCurriculum.levelConfigured) {
      return trainingCurriculum.targetProfile;
    }
    if (active3x3AvgMs) {
      return inferTargetProfileFromAvgMs(active3x3AvgMs);
    }
    return trainingCurriculum.targetProfile ?? null;
  }, [
    trainingCurriculum.levelConfigured,
    trainingCurriculum.targetProfile,
    active3x3AvgMs,
  ]);

  const handleRecordCaseAttempt = useCallback(
    (caseId: string, timeMs: number, quality: AttemptQuality = "clean") => {
      const found = cases.find((c) => c.id === caseId);
      const suggestedTarget = found
        ? getSuggestedTargetExecMs(found.stage, effectiveProfileId)
        : undefined;
      if (found) {
        const outcome = computeNextPracticeOutcome(
          found.status,
          found.drillStats,
          timeMs,
          quality,
          undefined,
          suggestedTarget
        );
        if (outcome.promoted) {
          showToast(
            "ok",
            `${found.code} promovido para ${STATUS_PROMOTION_LABELS[outcome.nextStatus]}! (Ajuste manual no caso)`
          );
        } else if (outcome.blockedByTargetMs) {
          const targetMs = found.drillStats.targetExecMs ?? suggestedTarget;
          showToast(
            "ok",
            `${found.code}: 3 limpos! Falta baixar de ${formatTimeMs(targetMs ?? null)} para virar Dominado.`
          );
        }
      }
      recordCaseAttempt(caseId, timeMs, quality, suggestedTarget);
    },
    [cases, effectiveProfileId, recordCaseAttempt, showToast]
  );

  const handleRecordF2lAttempt = useCallback(
    (caseId: string, timeMs: number, quality: AttemptQuality = "clean") => {
      const found = f2lCases.find((c) => c.id === caseId);
      const suggestedTarget = getSuggestedTargetExecMs("F2L", effectiveProfileId);
      if (found) {
        const outcome = computeNextPracticeOutcome(
          found.status,
          found.drillStats,
          timeMs,
          quality,
          undefined,
          suggestedTarget
        );
        if (outcome.promoted) {
          showToast(
            "ok",
            `${found.code} promovido para ${STATUS_PROMOTION_LABELS[outcome.nextStatus]}! (Ajuste manual no caso)`
          );
        } else if (outcome.blockedByTargetMs) {
          const targetMs = found.drillStats.targetExecMs ?? suggestedTarget;
          showToast(
            "ok",
            `${found.code}: 3 limpos! Falta baixar de ${formatTimeMs(targetMs ?? null)} para virar Dominado.`
          );
        }
      }
      recordF2lCaseAttempt(caseId, timeMs, quality, suggestedTarget);
    },
    [f2lCases, effectiveProfileId, recordF2lCaseAttempt, showToast]
  );

  const handleRecordScdbAttempt = useCallback(
    (
      caseId: string,
      timeMs: number,
      legacyCaseId?: string | null,
      quality: AttemptQuality = "clean",
      currentResolvedStatus?: CaseStatus
    ) => {
      const existing = scdbOverrides[caseId];
      const legacy = legacyCaseId ? legacyCasesById.get(legacyCaseId) : undefined;
      const stageGuess =
        legacy?.stage ??
        (caseId.toLowerCase().includes("pll")
          ? "PLL"
          : caseId.toLowerCase().includes("f2l")
            ? "F2L"
            : caseId.toLowerCase().includes("oll")
              ? "OLL"
              : "DEFAULT");
      const suggestedTarget = getSuggestedTargetExecMs(
        stageGuess,
        effectiveProfileId
      );
      const baseStatus =
        existing?.status ?? currentResolvedStatus ?? legacy?.status ?? "nao_iniciado";
      const outcome = computeNextPracticeOutcome(
        baseStatus,
        existing?.drillStats ?? legacy?.drillStats,
        timeMs,
        quality,
        undefined,
        suggestedTarget
      );
      if (outcome.promoted) {
        showToast(
          "ok",
          `${legacy?.code ?? caseId} promovido para ${STATUS_PROMOTION_LABELS[outcome.nextStatus]}! (Ajuste manual no caso)`
        );
      } else if (outcome.blockedByTargetMs) {
        const targetMs =
          existing?.drillStats?.targetExecMs ??
          legacy?.drillStats.targetExecMs ??
          suggestedTarget;
        showToast(
          "ok",
          `${legacy?.code ?? caseId}: 3 limpos! Falta baixar de ${formatTimeMs(targetMs ?? null)} para virar Dominado.`
        );
      }
      recordScdbCaseAttempt(
        caseId,
        timeMs,
        legacyCaseId,
        quality,
        currentResolvedStatus,
        suggestedTarget
      );
    },
    [scdbOverrides, legacyCasesById, effectiveProfileId, recordScdbCaseAttempt, showToast]
  );

  const handleCreateTimerSession = useCallback(
    (name: string, scrambleType: ScrambleTypeId) => {
      const s = createTimerSession(name, scrambleType);
      showToast("ok", `Sessão "${s.name}" criada.`);
    },
    [createTimerSession, showToast]
  );

  const handleUpdateTimerSession = useCallback(
    (
      id: string,
      patch: Partial<Pick<TimerSession, "name" | "scrambleType">>
    ) => {
      updateTimerSession(id, patch);
      if (patch.name) showToast("ok", "Sessão atualizada.");
    },
    [updateTimerSession, showToast]
  );

  const handleClearTimerSession = useCallback(
    (id: string) => {
      clearTimerSession(id);
      showToast("ok", "Tempos da sessão limpos.");
    },
    [clearTimerSession, showToast]
  );

  const handleDeleteTimerSession = useCallback(
    (id: string) => {
      deleteTimerSession(id);
      showToast("ok", "Sessão removida.");
    },
    [deleteTimerSession, showToast]
  );

  const handleImportCsTimer = useCallback(
    (
      imported: CsTimerParsedSession[],
      mode: "create_new" | "merge_active",
      targetId: string
    ) => {
      importCsTimerSessions(imported, mode, targetId);
      const total = imported.reduce((a, s) => a + s.solves.length, 0);
      showToast(
        "ok",
        `Importado do csTimer: ${total} solve(s) em ${imported.length} sessão(ões).`
      );
    },
    [importCsTimerSessions, showToast]
  );

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const result = importBackup(text);
      showToast(result.ok ? "ok" : "error", result.message);
    } catch {
      showToast("error", "Erro ao ler o arquivo selecionado.");
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleStartRecommended = (cat: DrillCategory) => {
    setRecommendedCategory(cat);
    setActiveTab("session");
  };

  const handleTrainSet = useCallback(
    (target: GrimoireDrillTarget) => {
      setGrimoireDrillTarget(target);
      setActiveTab("session");
      showToast(
        "ok",
        `Treino iniciado: ${target.setLabel} (${target.cases.length} ${
          target.cases.length === 1 ? "caso" : "casos"
        })`
      );
    },
    [showToast]
  );

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100">
      {/* Top Sticky Header — synced container keyline with <main> (zero edge drift) */}
      <header className="sticky top-0 z-30 border-b border-zinc-800/90 bg-[#09090b]/90 backdrop-blur-md">
        <div
          className={`mx-auto flex flex-wrap items-center justify-between gap-3 py-3.5 ${
            activeTab === "timer"
              ? "max-w-[1600px] px-3 sm:px-4"
              : "max-w-6xl px-4 sm:px-6"
          }`}
        >
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 grid-cols-2 gap-0.5 rounded-xl border border-amber-400/40 bg-zinc-900 p-1.5 shadow-inner">
              <span className="rounded-[2px] bg-amber-400" />
              <span className="rounded-[2px] bg-zinc-700" />
              <span className="rounded-[2px] bg-zinc-700" />
              <span className="rounded-[2px] bg-amber-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-extrabold tracking-tight text-zinc-50">
                  {APP_NAME}
                </h1>
                <span className="rounded-md border border-amber-400/30 bg-amber-400/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-300">
                  v{APP_VERSION}
                </span>
              </div>
              <p className="text-[11px] tabular-nums text-zinc-400">
                Timer WCA · 41 F2L · 57 OLL · 21 PLL
                {customCount > 0 ? ` · +${customCount} Custom` : ""}
              </p>
            </div>
          </div>

          {/* Right Utilities: Local Privacy Status + Backup Export/Import */}
          <div className="flex items-center gap-2">
            <span
              title="Seus tempos, sessões e algoritmos ficam salvos de forma privada neste navegador. Use Exportar/Importar para backup ou troca de dispositivo."
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/80 px-2.5 py-1.5 text-[11px] font-medium text-zinc-400"
            >
              <HardDrive className="h-3.5 w-3.5 text-emerald-400" />
              Salvo neste dispositivo
            </span>

            <button
              type="button"
              aria-label="Exportar backup JSON"
              title="Exportar backup .json"
              onClick={() => {
                exportBackup();
                showToast("ok", "Backup .json exportado com sucesso.");
              }}
              className="inline-flex min-h-11 min-w-11 lg:min-h-9 lg:min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 lg:px-2.5 py-2 lg:py-1.5 text-xs font-medium text-zinc-300 whitespace-nowrap transition hover:border-zinc-700 hover:text-white"
            >
              <Download className="h-4 w-4 lg:h-3.5 lg:w-3.5" />
              <span className="hidden sm:inline">Exportar</span>
            </button>

            <button
              type="button"
              aria-label="Importar backup JSON"
              title="Importar backup .json"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-11 min-w-11 lg:min-h-9 lg:min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 lg:px-2.5 py-2 lg:py-1.5 text-xs font-medium text-zinc-300 whitespace-nowrap transition hover:border-zinc-700 hover:text-white"
            >
              <Upload className="h-4 w-4 lg:h-3.5 lg:w-3.5" />
              <span className="hidden sm:inline">Importar</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />
          </div>
        </div>

        {/* Main Navigation Tabs (5 tabs, Timer WCA at Position 1) */}
        <div
          className={`mx-auto ${
            activeTab === "timer"
              ? "max-w-[1600px] px-3 sm:px-4"
              : "max-w-6xl px-4 sm:px-6"
          }`}
        >
          <nav
            role="tablist"
            className="no-scrollbar flex gap-1 overflow-x-auto"
            aria-label="Navegação principal"
          >
            {(
              [
                {
                  id: "timer" as const,
                  label: "Timer WCA",
                  icon: Gauge,
                },
                {
                  id: "grimoire" as const,
                  label: "Algoritmos",
                  icon: BookOpen,
                },
                {
                  id: "f2l" as const,
                  label: "F2L (41)",
                  icon: Boxes,
                },
                {
                  id: "session" as const,
                  label: "Treino",
                  icon: Timer,
                },
                {
                  id: "history" as const,
                  label: "Histórico & Evolução",
                  icon: History,
                },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap border-b-2 px-4 py-2.5 text-xs sm:text-sm font-semibold transition ${
                    isActive
                      ? "border-amber-400 text-amber-300"
                      : "border-transparent text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50">
          <div
            className={`rounded-xl border px-4 py-2.5 text-xs font-semibold shadow-2xl ${
              toast.type === "ok"
                ? "border-emerald-500/40 bg-emerald-950/95 text-emerald-200"
                : "border-rose-500/40 bg-rose-950/95 text-rose-200"
            }`}
          >
            {toast.text}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main
        className={
          activeTab === "timer"
            ? "mx-auto max-w-[1600px] px-3 py-3 sm:px-4"
            : "mx-auto max-w-6xl px-4 py-6 sm:px-6"
        }
      >
        {!hydrated ? (
          <div className="py-20 text-center text-xs text-zinc-500">
            Carregando {APP_NAME}...
          </div>
        ) : (
          <>
            {activeTab === "timer" && (
              <TimerTab
                timerSessions={timerSessions}
                activeSessionId={activeTimerSessionId}
                onSelectSession={setActiveTimerSessionId}
                onCreateSession={handleCreateTimerSession}
                onUpdateSession={handleUpdateTimerSession}
                onClearSession={handleClearTimerSession}
                onDeleteSession={handleDeleteTimerSession}
                onAddSolve={addTimerSolve}
                onUpdateSolve={updateTimerSolve}
                onDeleteSolve={deleteTimerSolve}
                onImportCsTimer={handleImportCsTimer}
                onReorderSessions={reorderTimerSessions}
                onSetSessionsOrder={setTimerSessionsOrder}
                metronomeSettings={metronomeSettings}
                metronome={metronome}
                onUpdateMetronome={updateMetronomeSettings}
              />
            )}

            {activeTab === "grimoire" && (
              <GrimoireTab
                cases={cases}
                f2lCases={f2lCases}
                scdbOverrides={scdbOverrides}
                onSetStatus={setCaseStatus}
                onSetScdbStatus={(caseId, status, legacyId) =>
                  updateScdbCaseOverride(caseId, { status }, legacyId)
                }
                onBatchSetScdbStatus={batchUpdateScdbStatus}
                onUpdateScdbOverride={updateScdbCaseOverride}
                onRecordScdbAttempt={recordScdbCaseAttempt}
                onRestoreScdbSnapshot={restoreScdbCaseSnapshot}
                targetProfile={effectiveProfileId}
                onSelectCase={(c) => setDrawerCaseId(c.id)}
                onSelectScdbCase={(c) => setDrawerScdbCase(c)}
                onOpenNewAlgModal={(puzzle) => {
                  setNewAlgInitialPuzzle(puzzle ?? "3x3");
                  setNewAlgModalOpen(true);
                }}
                onOpenF2lTab={() => setActiveTab("f2l")}
                onTrainSet={handleTrainSet}
              />
            )}

            {activeTab === "f2l" && (
              <F2lTab
                f2lCases={f2lCases}
                activeSlot={activeF2lSlot}
                onChangeSlot={setActiveF2lSlot}
                onSetStatus={setF2lCaseStatus}
                onSelectCase={(c) => setF2lDrawerCaseId(c.id)}
                onTrainSet={handleTrainSet}
              />
            )}

            {activeTab === "session" && (
              <SessionTab
                cases={cases}
                f2lCases={f2lCases}
                activeF2lSlot={grimoireDrillTarget?.f2lSlot ?? activeF2lSlot}
                sessions={sessions}
                timerSessions={timerSessions}
                customReconstructions={customReconstructions}
                scdbOverrides={scdbOverrides}
                trainingCurriculum={trainingCurriculum}
                twoSidedPllStats={twoSidedPllStats}
                metronomeSettings={metronomeSettings}
                metronome={metronome}
                active3x3AvgMs={active3x3AvgMs}
                active3x3Ao12Ms={active3x3Ao12Ms}
                initialCategory={recommendedCategory}
                grimoireDrillTarget={grimoireDrillTarget}
                onSetCaseStatus={setCaseStatus}
                onSetScdbStatus={(caseId, status, legacyId) =>
                  updateScdbCaseOverride(caseId, { status }, legacyId)
                }
                onSetF2lCaseStatus={setF2lCaseStatus}
                onRecordCaseAttempt={handleRecordCaseAttempt}
                onRecordF2lAttempt={handleRecordF2lAttempt}
                onRecordScdbAttempt={handleRecordScdbAttempt}
                onSaveSession={(sess) => {
                  saveSession(sess);
                  showToast("ok", "Treino salvo! +XP adicionado ao seu progresso.");
                }}
                onUpdateCurriculum={updateTrainingCurriculum}
                onToggleCurriculumBlock={toggleCurriculumBlock}
                onRecordTwoSidedPll={recordTwoSidedPllAttempt}
                onResetTwoSidedPll={resetTwoSidedPllStats}
                onUpdateMetronome={updateMetronomeSettings}
                onSaveCustomReconstruction={(item) => {
                  saveCustomReconstruction(item);
                  showToast("ok", "Sua reconstrução foi salva em Estudar Solves!");
                }}
                onDeleteCustomReconstruction={(id) => {
                  deleteCustomReconstruction(id);
                  showToast("ok", "Reconstrução removida.");
                }}
                onClearGrimoireTarget={() => setGrimoireDrillTarget(null)}
              />
            )}

            {activeTab === "history" && (
              <HistoryTab
                sessions={sessions}
                cases={cases}
                f2lCases={f2lCases}
                trainingCurriculum={trainingCurriculum}
                twoSidedPllStats={twoSidedPllStats}
                timerSessions={timerSessions}
                activeTimerSessionId={activeTimerSessionId}
                onDeleteSession={deleteSession}
                onOpenCase={(c) => setDrawerCaseId(c.id)}
                onStartRecommendedSession={handleStartRecommended}
              />
            )}
          </>
        )}
      </main>

      {/* New Algorithm Modal (Multi-Puzzle Custom Algorithms) */}
      {newAlgModalOpen && (
        <NewAlgModal
          open={newAlgModalOpen}
          initialPuzzle={newAlgInitialPuzzle}
          onClose={() => setNewAlgModalOpen(false)}
          onCreate={(input) => {
            const created = addCustomCase(input);
            showToast("ok", `${created.code} adicionado em Algoritmos!`);
          }}
        />
      )}

      {/* OLL/PLL/Custom Slide-over Drawer */}
      {drawerCase && (
        <CaseDrawer
          key={drawerCase.id}
          cfopCase={drawerCase}
          onClose={() => setDrawerCaseId(null)}
          onUpdate={updateCase}
          onResetStats={resetCaseStats}
          suggestedProfileId={effectiveProfileId}
          onSetTargetExecMs={setCaseTargetExecMs}
          onAddCustomVariant={(caseId, label, alg, activate) => {
            addCustomVariant(caseId, label, alg, activate);
            showToast("ok", `Variante "${label}" salva e ativada.`);
          }}
          onDeleteCustomVariant={(caseId, variantId) => {
            deleteCustomVariant(caseId, variantId);
            showToast("ok", "Variante removida.");
          }}
          onDeleteCustomCase={(caseId) => {
            deleteCustomCase(caseId);
            showToast("ok", "Caso customizado removido.");
          }}
        />
      )}

      {/* F2L Slide-over Drawer */}
      {f2lDrawerCase && (
        <F2lCaseDrawer
          key={`${f2lDrawerCase.id}-${activeF2lSlot}`}
          f2lCase={f2lDrawerCase}
          activeSlot={activeF2lSlot}
          onChangeSlot={setActiveF2lSlot}
          onClose={() => setF2lDrawerCaseId(null)}
          onUpdate={updateF2lCase}
          onSetSlotAlg={setF2lSlotAlg}
          suggestedProfileId={effectiveProfileId}
          onSetTargetExecMs={setF2lCaseTargetExecMs}
          onAddVariant={(caseId, label, alg, slotScope, activate) => {
            addF2lVariant(caseId, label, alg, slotScope, activate);
            showToast("ok", `Variante "${label}" salva.`);
          }}
          onDeleteVariant={(caseId, variantId) => {
            deleteF2lVariant(caseId, variantId);
            showToast("ok", "Variante removida.");
          }}
        />
      )}

      {/* SpeedCubeDB Multi-Model Slide-over Drawer */}
      {drawerScdbCase && (
        <ScdbCaseDrawer
          key={drawerScdbCase.id}
          scdbCase={drawerScdbCase}
          overrides={scdbOverrides}
          legacyCasesById={legacyCasesById}
          onClose={() => setDrawerScdbCase(null)}
          onUpdateOverride={updateScdbCaseOverride}
          suggestedProfileId={effectiveProfileId}
          onSetTargetExecMs={setScdbCaseTargetExecMs}
          onAddVariant={(caseId, label, alg, activate, legacyId) => {
            addScdbCustomVariant(caseId, label, alg, activate, legacyId);
            showToast("ok", `Variante "${label}" salva.`);
          }}
          onDeleteVariant={(caseId, variantId, legacyId) => {
            deleteScdbCustomVariant(caseId, variantId, legacyId);
            showToast("ok", "Variante removida.");
          }}
          onResetStats={resetScdbCaseStats}
        />
      )}

      {/* Discreet Footer */}
      <footer className="mt-10 border-t border-zinc-900/90 py-4 text-center text-[11px] text-zinc-500">
        {APP_NAME} v{APP_VERSION} · Armazenamento local privado no navegador
      </footer>
    </div>
  );
}
