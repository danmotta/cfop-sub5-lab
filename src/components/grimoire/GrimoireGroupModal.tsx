"use client";

import React, { useEffect, useId } from "react";
import { Check, X } from "lucide-react";
import type { GrimoireGroup } from "@/lib/grimoireStructure";
import type { ResolvedScdbCaseState } from "@/lib/speedcubedbCatalog";
import type { CaseStatus, ScdbCase } from "@/types/cfop";
import { MultiPuzzleDiagram } from "../MultiPuzzleDiagram";
import { GrimoireCaseRow } from "./GrimoireCaseRow";

interface GroupItem {
  scdbCase: ScdbCase;
  legacyId: string | null;
  resolved: ResolvedScdbCaseState;
}

interface GrimoireGroupModalProps {
  group: GrimoireGroup | null;
  items: GroupItem[];
  copiedId: string | null;
  onClose: () => void;
  onToggleGroupLearned: (group: GrimoireGroup) => void;
  onCycleStatus: (
    caseId: string,
    nextStatus: CaseStatus,
    legacyCaseId?: string | null
  ) => void;
  onSavePersonalAlg: (
    caseId: string,
    nextAlg: string,
    legacyCaseId?: string | null
  ) => void;
  onCopyAlg: (e: React.MouseEvent, id: string, alg: string) => void;
  onOpenDetail: (scdbCase: ScdbCase) => void;
}

export function GrimoireGroupModal({
  group,
  items,
  copiedId,
  onClose,
  onToggleGroupLearned,
  onCycleStatus,
  onSavePersonalAlg,
  onCopyAlg,
  onOpenDetail,
}: GrimoireGroupModalProps) {
  const titleId = useId();

  useEffect(() => {
    if (!group) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [group, onClose]);

  if (!group) return null;

  const learnedCount = items.filter(
    (i) => i.resolved.status === "dominado"
  ).length;
  const allLearned = items.length > 0 && learnedCount === items.length;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-3 sm:p-6 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-[#0d0d10] shadow-2xl"
      >
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/90 bg-zinc-950/90 px-5 py-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 min-w-[44px] shrink-0 items-center justify-center rounded-xl bg-amber-400 px-2 font-mono text-lg font-extrabold text-zinc-950">
              {group.badge}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id={titleId}
                  className="text-lg font-extrabold text-zinc-50"
                >
                  {group.title}
                </h2>
                <span className="rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-[11px] font-bold text-zinc-300">
                  {group.category}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-zinc-400">
                {items.length} {items.length === 1 ? "caso" : "casos"} · Clique
                no status para alternar ou em qualquer diagrama para ampliar
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleGroupLearned(group)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                allLearned
                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25"
                  : "border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-amber-400/60"
              }`}
            >
              <Check className="h-3.5 w-3.5" />
              {allLearned ? "Desmarcar grupo" : "Marcar grupo dominado"}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar modal"
              className="cursor-pointer rounded-lg border border-zinc-800 bg-zinc-900 p-2 text-zinc-400 transition hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Diagram & Recognition Strip */}
        <div className="flex flex-col items-center justify-between gap-4 border-b border-zinc-800/80 bg-zinc-900/40 px-5 py-3 sm:flex-row">
          <div className="flex shrink-0 items-center gap-2">
            {group.representativeCases.map((rep) => (
              <MultiPuzzleDiagram
                key={rep.id}
                visual={rep.visual}
                code={rep.code}
                model={rep.model}
                setId={rep.setId}
                setup={rep.setup}
                standardAlg={rep.standardAlg}
                size={56}
              />
            ))}
          </div>
          <div className="flex-1 text-center sm:text-left">
            <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
              Dica de Reconhecimento
            </div>
            <p className="mt-0.5 text-xs leading-relaxed text-zinc-300 sm:text-sm">
              {group.recogTip}
            </p>
          </div>
        </div>

        {/* Case Rows */}
        <div className="flex-1 space-y-2.5 overflow-y-auto bg-zinc-950/50 p-4 sm:p-5">
          {items.map(({ scdbCase, legacyId, resolved }) => (
            <GrimoireCaseRow
              key={scdbCase.id}
              scdbCase={scdbCase}
              legacyId={legacyId}
              resolved={resolved}
              isCopied={copiedId === scdbCase.id}
              onCycleStatus={onCycleStatus}
              onSavePersonalAlg={onSavePersonalAlg}
              onCopyAlg={onCopyAlg}
              onOpenDetail={onOpenDetail}
            />
          ))}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-zinc-800 bg-zinc-950/90 px-5 py-3 text-xs text-zinc-400">
          <span className="font-mono tabular-nums">
            <strong className="text-emerald-400">{learnedCount}</strong> /{" "}
            {items.length} casos dominados neste grupo
          </span>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl bg-amber-400 px-4 py-1.5 text-xs font-bold text-zinc-950 transition hover:bg-amber-300"
          >
            Concluir
          </button>
        </div>
      </div>
    </div>
  );
}
