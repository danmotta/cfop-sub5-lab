"use client";

import React from "react";
import type { CaseStatus } from "@/types/cfop";

export const STATUS_CONFIG: Record<
  CaseStatus,
  {
    label: string;
    shortLabel: string;
    activeClass: string;
    badgeClass: string;
    dotClass: string;
  }
> = {
  nao_iniciado: {
    label: "Não iniciado",
    shortLabel: "Novo",
    activeClass:
      "bg-zinc-700/80 text-zinc-100 border-zinc-500 ring-1 ring-zinc-400/30",
    badgeClass: "bg-zinc-800/90 text-zinc-400 border-zinc-700/80",
    dotClass: "bg-zinc-500",
  },
  aprendendo: {
    label: "Aprendendo",
    shortLabel: "Aprendendo",
    activeClass:
      "bg-amber-500/20 text-amber-300 border-amber-400/70 ring-1 ring-amber-400/30",
    badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/40",
    dotClass: "bg-amber-400",
  },
  revisando: {
    label: "Revisando",
    shortLabel: "Revisando",
    activeClass:
      "bg-sky-500/20 text-sky-300 border-sky-400/70 ring-1 ring-sky-400/30",
    badgeClass: "bg-sky-500/15 text-sky-300 border-sky-500/40",
    dotClass: "bg-sky-400",
  },
  dominado: {
    label: "Dominado",
    shortLabel: "Dominado",
    activeClass:
      "bg-emerald-500/20 text-emerald-300 border-emerald-400/70 ring-1 ring-emerald-400/30",
    badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40",
    dotClass: "bg-emerald-400",
  },
};

export const STATUS_ORDER: CaseStatus[] = [
  "nao_iniciado",
  "aprendendo",
  "revisando",
  "dominado",
];

interface StatusPillsProps {
  value: CaseStatus;
  onChange: (next: CaseStatus) => void;
  compact?: boolean;
}

export function StatusPills({
  value,
  onChange,
  compact = false,
}: StatusPillsProps) {
  return (
    <div
      className="flex flex-wrap items-center gap-1"
      role="group"
      aria-label="Status de domínio manual"
    >
      {STATUS_ORDER.map((status) => {
        const cfg = STATUS_CONFIG[status];
        const isActive = value === status;
        return (
          <button
            key={status}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange(status);
            }}
            className={`inline-flex min-h-11 lg:min-h-7 cursor-pointer items-center rounded-full border transition-all font-medium ${
              compact ? "px-2.5 py-1 lg:px-2 lg:py-0.5 text-[11px]" : "px-3 py-1.5 lg:px-2.5 lg:py-1 text-xs"
            } ${
              isActive
                ? cfg.activeClass
                : "border-zinc-800 bg-zinc-900/70 text-zinc-500 hover:border-zinc-700 hover:text-zinc-300"
            }`}
          >
            {compact ? cfg.shortLabel : cfg.label}
          </button>
        );
      })}
    </div>
  );
}
