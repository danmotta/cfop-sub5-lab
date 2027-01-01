"use client";

import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, BookOpen, CheckCircle2, HardDrive } from "lucide-react";
import { useLabStore } from "@/hooks/useLabStore";
import { slugToModelId } from "@/lib/grimoireStructure";
import { findLegacyCaseIdForScdb } from "@/lib/speedcubedbCatalog";
import { APP_NAME, APP_VERSION } from "@/lib/version";
import type {
  CfopCase,
  CustomPuzzleId,
  GrimoireDrillTarget,
  ScdbCase,
} from "@/types/cfop";
import { GrimoireTab } from "./GrimoireTab";

const NewAlgModal = dynamic(
  () => import("./NewAlgModal").then((m) => m.NewAlgModal),
  { ssr: false }
);
const CaseDrawer = dynamic(
  () => import("./CaseDrawer").then((m) => m.CaseDrawer),
  { ssr: false }
);
const ScdbCaseDrawer = dynamic(
  () => import("./ScdbCaseDrawer").then((m) => m.ScdbCaseDrawer),
  { ssr: false }
);

export const PENDING_GRIMOIRE_DRILL_KEY = "cfop_pending_grimoire_drill_v1";

interface GrimoireModelPageClientProps {
  modelSlug: string;
}

export function GrimoireModelPageClient({
  modelSlug,
}: GrimoireModelPageClientProps) {
  const router = useRouter();
  const modelId = slugToModelId(modelSlug);

  const {
    cases,
    f2lCases,
    scdbOverrides,
    hydrated,
    updateCase,
    setCaseStatus,
    addCustomCase,
    deleteCustomCase,
    addCustomVariant,
    deleteCustomVariant,
    resetCaseStats,
    updateScdbCaseOverride,
    batchUpdateScdbStatus,
    addScdbCustomVariant,
    deleteScdbCustomVariant,
    recordScdbCaseAttempt,
    restoreScdbCaseSnapshot,
    resetScdbCaseStats,
    trainingCurriculum,
  } = useLabStore();

  const [drawerCaseId, setDrawerCaseId] = useState<string | null>(null);
  const [drawerScdbCase, setDrawerScdbCase] = useState<ScdbCase | null>(null);
  const [newAlgModalOpen, setNewAlgModalOpen] = useState(false);
  const [newAlgInitialPuzzle, setNewAlgInitialPuzzle] =
    useState<CustomPuzzleId>("3x3");
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  };

  const legacyCasesById = useMemo(() => {
    const map = new Map<string, CfopCase>();
    for (const c of cases) map.set(c.id, c);
    return map;
  }, [cases]);

  const drawerCase = useMemo(
    () => cases.find((c) => c.id === drawerCaseId) ?? null,
    [cases, drawerCaseId]
  );

  const handleTrainSet = (target: GrimoireDrillTarget) => {
    try {
      window.sessionStorage.setItem(
        PENDING_GRIMOIRE_DRILL_KEY,
        JSON.stringify(target)
      );
    } catch {
      // ignore
    }
    router.push("/?tab=session");
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100">
      {/* Compact Top Bar */}
      <header className="sticky top-0 z-30 border-b border-zinc-800/90 bg-[#09090b]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex min-h-11 lg:min-h-8 items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-200 transition hover:border-amber-400/50 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Voltar ao Timer / App
            </Link>

            <div className="hidden items-center gap-2 sm:flex">
              <BookOpen className="h-4 w-4 text-amber-400" />
              <span className="text-sm font-bold text-zinc-100">
                {APP_NAME} · Algoritmos
              </span>
              <span className="rounded border border-amber-400/30 bg-amber-400/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                {APP_VERSION}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/70 px-2.5 py-1 text-[11px]">
              <HardDrive className="h-3.5 w-3.5 text-emerald-400" />
              Salvo neste dispositivo
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {!hydrated ? (
          <div className="rounded-2xl border border-zinc-800/80 bg-zinc-950/60 py-16 text-center text-xs text-zinc-400">
            Carregando algoritmos offline...
          </div>
        ) : (
          <GrimoireTab
            key={modelId}
            cases={cases}
            f2lCases={f2lCases}
            scdbOverrides={scdbOverrides}
            initialModel={modelId}
            initialSetId={modelId === "Megaminx" ? "MegaminxPLL" : undefined}
            dedicatedPageMode
            onSetStatus={setCaseStatus}
            onSetScdbStatus={(caseId, status, legacyId) =>
              updateScdbCaseOverride(caseId, { status }, legacyId)
            }
            onBatchSetScdbStatus={batchUpdateScdbStatus}
            onUpdateScdbOverride={updateScdbCaseOverride}
            onRecordScdbAttempt={recordScdbCaseAttempt}
            onRestoreScdbSnapshot={restoreScdbCaseSnapshot}
            targetProfile={trainingCurriculum.targetProfile}
            onSelectCase={(c) => setDrawerCaseId(c.id)}
            onSelectScdbCase={(c) => setDrawerScdbCase(c)}
            onOpenNewAlgModal={(puzzle) => {
              setNewAlgInitialPuzzle(puzzle ?? "3x3");
              setNewAlgModalOpen(true);
            }}
            onTrainSet={handleTrainSet}
          />
        )}
      </main>

      {newAlgModalOpen && (
        <NewAlgModal
          open={newAlgModalOpen}
          initialPuzzle={newAlgInitialPuzzle}
          onClose={() => setNewAlgModalOpen(false)}
          onCreate={(input) => {
            const created = addCustomCase(input);
            showToast(`${created.code} adicionado em Algoritmos!`);
          }}
        />
      )}

      {drawerCase && (
        <CaseDrawer
          key={drawerCase.id}
          cfopCase={drawerCase}
          onClose={() => setDrawerCaseId(null)}
          onUpdate={updateCase}
          onResetStats={resetCaseStats}
          onAddCustomVariant={(caseId, label, alg, activate) => {
            addCustomVariant(caseId, label, alg, activate);
            showToast(`Variante "${label}" salva.`);
          }}
          onDeleteCustomVariant={(caseId, variantId) => {
            deleteCustomVariant(caseId, variantId);
            showToast("Variante removida.");
          }}
          onDeleteCustomCase={(caseId) => {
            deleteCustomCase(caseId);
            showToast("Caso customizado removido.");
          }}
        />
      )}

      {drawerScdbCase && (
        <ScdbCaseDrawer
          key={drawerScdbCase.id}
          scdbCase={drawerScdbCase}
          overrides={scdbOverrides}
          legacyCasesById={legacyCasesById}
          onClose={() => setDrawerScdbCase(null)}
          onUpdateOverride={updateScdbCaseOverride}
          onAddVariant={addScdbCustomVariant}
          onDeleteVariant={deleteScdbCustomVariant}
          onResetStats={(caseId, legacyId) => {
            resetScdbCaseStats(
              caseId,
              legacyId ?? findLegacyCaseIdForScdb(drawerScdbCase)
            );
            showToast("Estatísticas zeradas.");
          }}
        />
      )}

      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-zinc-900 px-4 py-2.5 text-xs font-semibold text-emerald-200 shadow-2xl">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          {toastMsg}
        </div>
      )}
    </div>
  );
}
