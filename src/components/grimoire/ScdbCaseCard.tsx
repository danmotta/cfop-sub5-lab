"use client";

import React from "react";
import { Check, Copy, Layers, SlidersHorizontal, Timer, Trash2 } from "lucide-react";
import { formatTimeMs } from "@/lib/cubeUtils";
import type { ResolvedScdbCaseState } from "@/lib/speedcubedbCatalog";
import type { CaseStatus, ScdbCase } from "@/types/cfop";
import { MultiPuzzleDiagram } from "../MultiPuzzleDiagram";
import { StatusPills } from "../StatusPill";
import { AlgDisplay } from "./AlgDisplay";

const NEXT_STATUS: Record<CaseStatus, CaseStatus> = {
  nao_iniciado: "aprendendo",
  aprendendo: "revisando",
  revisando: "dominado",
  dominado: "nao_iniciado",
};

interface ScdbCaseCardProps {
  scdbCase: ScdbCase;
  legacyId: string | null;
  resolved: ResolvedScdbCaseState;
  isCopied: boolean;
  ignored?: boolean;
  highlightTriggers?: boolean;
  onSelect: (scdbCase: ScdbCase) => void;
  onSetStatus: (
    caseId: string,
    status: CaseStatus,
    legacyCaseId?: string | null
  ) => void;
  onToggleIgnored?: (caseId: string, ignored: boolean) => void;
  onCopyAlg: (e: React.MouseEvent, id: string, alg: string) => void;
}

export const ScdbCaseCard = React.memo(function ScdbCaseCard({
  scdbCase,
  legacyId,
  resolved,
  isCopied,
  ignored = false,
  highlightTriggers = true,
  onSelect,
  onSetStatus,
  onToggleIgnored,
  onCopyAlg,
}: ScdbCaseCardProps) {
  const altsCount = scdbCase.orientations.reduce(
    (acc, o) => acc + o.algs.length,
    0
  );

  return (
    <article
      onClick={() => onSelect(scdbCase)}
      className={`group flex cursor-pointer flex-col justify-between gap-3 rounded-2xl border p-4 transition ${
        ignored
          ? "border-zinc-800/60 bg-zinc-950/60 opacity-65 hover:opacity-100"
          : "border-zinc-800/90 bg-[#101014] hover:border-zinc-700 hover:bg-[#131318]"
      }`}
    >
      <div className="flex items-start gap-4">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSetStatus(scdbCase.id, NEXT_STATUS[resolved.status], legacyId);
          }}
          title="Clique no diagrama para alternar status"
          aria-label={`Alternar status de ${scdbCase.code}`}
          className="shrink-0 cursor-pointer rounded-xl transition hover:scale-105"
        >
          <MultiPuzzleDiagram
            visual={scdbCase.visual}
            code={scdbCase.code}
            model={scdbCase.model}
            setId={scdbCase.setId}
            setup={scdbCase.setup}
            standardAlg={scdbCase.standardAlg}
            pllArrows={resolved.legacyCase?.pllArrows}
            size={78}
          />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3 className="text-base font-bold tracking-tight text-zinc-50">
                {scdbCase.code}
              </h3>
              <span className="rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-[11px] font-medium text-zinc-400">
                {scdbCase.subgroup}
              </span>
              {ignored && (
                <span className="rounded-md border border-rose-500/40 bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-bold text-rose-200">
                  Ignorado
                </span>
              )}
            </div>

            {resolved.drillStats.attempts > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5 font-mono text-[11px] tabular-nums text-zinc-400">
                <Timer className="h-3 w-3 text-amber-400" />
                <span className="text-emerald-300">
                  B {formatTimeMs(resolved.drillStats.bestMs)}
                </span>
                <span>·</span>
                <span>A {formatTimeMs(resolved.drillStats.avgMs)}</span>
              </span>
            )}
          </div>

          <div className="mt-2 flex items-center gap-2 rounded-xl border border-zinc-800/90 bg-zinc-950 px-3 py-2">
            <code className="min-w-0 flex-1 break-words text-xs sm:text-[13px] font-medium text-amber-200">
              <AlgDisplay
                alg={resolved.selectedAlg}
                highlightTriggers={highlightTriggers}
              />
            </code>
            <button
              type="button"
              onClick={(e) => onCopyAlg(e, scdbCase.id, resolved.selectedAlg)}
              title="Copiar algoritmo"
              className="shrink-0 cursor-pointer rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-100"
            >
              {isCopied ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          <div className="mt-2 flex items-center justify-between gap-2">
            <p className="line-clamp-1 text-xs text-zinc-400">
              {resolved.notes ||
                (scdbCase.setup
                  ? `Setup: ${scdbCase.setup}`
                  : `${altsCount} algoritmo(s) no SpeedCubeDB`)}
            </p>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-zinc-800 bg-zinc-900/80 px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-zinc-400">
              <Layers className="h-3 w-3 text-sky-400" />
              {altsCount + resolved.customVariants.length} algs
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800/70 pt-3">
        <StatusPills
          value={resolved.status}
          onChange={(next) => onSetStatus(scdbCase.id, next, legacyId)}
          compact
        />
        <div className="flex items-center gap-1.5">
          {onToggleIgnored && (
            <button
              type="button"
              aria-label={
                ignored
                  ? `Restaurar ${scdbCase.code}`
                  : `Ignorar ${scdbCase.code}`
              }
              title={ignored ? "Restaurar no treino" : "Ignorar no treino"}
              onClick={(e) => {
                e.stopPropagation();
                onToggleIgnored(scdbCase.id, !ignored);
              }}
              className={`inline-flex cursor-pointer items-center justify-center rounded-lg border p-1.5 transition ${
                ignored
                  ? "border-rose-400/50 bg-rose-500/15 text-rose-200"
                  : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-rose-500/40 hover:text-rose-300"
              }`}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect(scdbCase);
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-700/80 bg-zinc-900 px-2.5 py-1 text-xs font-medium text-zinc-200 transition hover:border-amber-400/60 hover:text-amber-200"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Ver Variantes
          </button>
        </div>
      </div>
    </article>
  );
});
