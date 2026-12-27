"use client";

import React, { useState } from "react";
import { Check, Copy, Maximize2 } from "lucide-react";
import { getCaseReviewSignal } from "@/lib/caseMastery";
import { formatTimeMs } from "@/lib/cubeUtils";
import type { ResolvedScdbCaseState } from "@/lib/speedcubedbCatalog";
import type { CaseStatus, ScdbCase } from "@/types/cfop";
import { MultiPuzzleDiagram } from "../MultiPuzzleDiagram";
import { STATUS_CONFIG } from "../StatusPill";

interface GrimoireCaseRowProps {
  scdbCase: ScdbCase;
  legacyId: string | null;
  resolved: ResolvedScdbCaseState;
  isCopied: boolean;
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

const NEXT_STATUS: Record<CaseStatus, CaseStatus> = {
  nao_iniciado: "aprendendo",
  aprendendo: "revisando",
  revisando: "dominado",
  dominado: "nao_iniciado",
};

export const GrimoireCaseRow = React.memo(function GrimoireCaseRow({
  scdbCase,
  legacyId,
  resolved,
  isCopied,
  onCycleStatus,
  onSavePersonalAlg,
  onCopyAlg,
  onOpenDetail,
}: GrimoireCaseRowProps) {
  const [personalInput, setPersonalInput] = useState(
    resolved.selectedAlg !== scdbCase.standardAlg ? resolved.selectedAlg : ""
  );

  const cfg = STATUS_CONFIG[resolved.status];
  const reviewSignal = getCaseReviewSignal(
    resolved.status,
    resolved.drillStats
  );
  const hasCustomAlg =
    resolved.selectedAlg && resolved.selectedAlg !== scdbCase.standardAlg;
  const activeAlg = resolved.selectedAlg || scdbCase.standardAlg;

  const commitPersonalAlg = () => {
    const trimmed = personalInput.trim();
    const target = trimmed || scdbCase.standardAlg;
    if (target !== resolved.selectedAlg) {
      onSavePersonalAlg(scdbCase.id, target, legacyId);
    }
  };

  return (
    <div
      className={`rounded-xl border p-3.5 transition ${
        resolved.status === "dominado"
          ? "border-emerald-500/35 bg-emerald-500/5"
          : resolved.status === "aprendendo" || resolved.status === "revisando"
            ? "border-amber-400/30 bg-amber-400/5"
            : "border-zinc-800/90 bg-[#0d0d10]"
      }`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Left: Individual SVG Diagram + Status Cycle + Case Identity */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => onOpenDetail(scdbCase)}
            title="Ampliar diagrama e ver variantes"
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
              size={58}
            />
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onCycleStatus(
                    scdbCase.id,
                    NEXT_STATUS[resolved.status],
                    legacyId
                  )
                }
                title="Clique para alternar status"
                className={`inline-flex min-h-11 lg:min-h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold transition ${cfg.badgeClass}`}
              >
                <span className={`h-2 w-2 rounded-full ${cfg.dotClass}`} />
                {cfg.label}
              </button>

              <span className="font-mono text-sm font-extrabold text-zinc-50">
                {scdbCase.code}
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

              {hasCustomAlg && (
                <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-sky-300">
                  Alg Pessoal
                </span>
              )}

              {resolved.drillStats.attempts > 0 && (
                <span className="rounded-md border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-zinc-400">
                  {resolved.drillStats.attempts}x ·{" "}
                  {formatTimeMs(resolved.drillStats.avgMs)}
                </span>
              )}
            </div>

            <p className="mt-1 truncate text-xs text-zinc-500">
              {scdbCase.subgroup}
              {scdbCase.orientations.length > 0 &&
                ` · ${scdbCase.orientations.reduce((a, o) => a + o.algs.length, 0)} variantes`}
            </p>
          </div>
        </div>

        {/* Right: Copy & Magnify Actions */}
        <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-center">
          <button
            type="button"
            onClick={(e) => onCopyAlg(e, scdbCase.id, activeAlg)}
            className="inline-flex min-h-11 lg:min-h-8 cursor-pointer items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-semibold text-zinc-300 transition hover:border-zinc-700 hover:text-white"
          >
            {isCopied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Copiado
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copiar
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => onOpenDetail(scdbCase)}
            className="inline-flex min-h-11 lg:min-h-8 cursor-pointer items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-semibold text-amber-300 transition hover:border-amber-400/50 hover:bg-amber-400/10"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            Ampliar
          </button>
        </div>
      </div>

      {/* Standard Algorithm */}
      <div className="mt-2.5 flex items-center justify-between gap-2 overflow-x-auto rounded-lg border border-zinc-800/80 bg-zinc-950 px-3 py-2 font-mono text-xs text-amber-200 sm:text-sm">
        <span className="select-all break-words">{scdbCase.standardAlg}</span>
        <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
          Padrão
        </span>
      </div>

      {/* Inline Editable Personal Algorithm */}
      <div className="mt-2 flex items-center gap-2">
        <input
          type="text"
          value={personalInput}
          onChange={(e) => setPersonalInput(e.target.value)}
          onBlur={commitPersonalAlg}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.currentTarget.blur();
            }
          }}
          placeholder="Adicione seu fingertrick / algoritmo pessoal aqui..."
          className="min-h-11 lg:min-h-8 flex-1 rounded-lg border border-zinc-800/90 bg-zinc-950/70 px-2.5 py-1.5 font-mono text-base lg:text-xs text-zinc-200 placeholder:font-sans placeholder:text-zinc-600 focus:border-amber-400 focus:outline-none"
        />
      </div>
    </div>
  );
});
