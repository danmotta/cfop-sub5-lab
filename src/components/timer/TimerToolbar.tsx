"use client";

import React from "react";
import {
  Cable,
  Eye,
  EyeOff,
  Keyboard,
  Lock,
  RotateCcw,
  Timer as TimerIcon,
  Unlock,
} from "lucide-react";
import type { MetronomeController } from "@/hooks/useMetronome";
import {
  MODULE_CONSTRAINTS,
  type TimerLayoutState,
  type TimerModuleId,
} from "@/lib/timerLayout";
import {
  SCRAMBLE_GROUPS,
  SCRAMBLE_TYPES,
  type ScrambleTypeMeta,
} from "@/lib/wcaEvents";
import type {
  MetronomeSettings,
  ScrambleGroupId,
  ScrambleTypeId,
  TimerSession,
} from "@/types/cfop";
import { MetronomeWidget } from "../MetronomeWidget";
import { MODULE_IDS, type InputMode } from "./types";

interface TimerToolbarProps {
  inputMode: InputMode;
  onChangeInputMode: (mode: InputMode) => void;
  activeSession: TimerSession;
  activeMeta: ScrambleTypeMeta;
  activeScrambleType: ScrambleTypeId;
  typesInCurrentGroup: ScrambleTypeMeta[];
  onUpdateSession: (
    id: string,
    patch: Partial<Pick<TimerSession, "name" | "scrambleType">>
  ) => void;
  wcaInspection: boolean;
  onToggleWcaInspection: () => void;
  focusMode: boolean;
  onToggleFocusMode: () => void;
  metronomeSettings: MetronomeSettings;
  metronome: MetronomeController;
  onUpdateMetronome: (patch: Partial<MetronomeSettings>) => void;
  layout: TimerLayoutState;
  onToggleModule: (id: TimerModuleId) => void;
  onToggleLocked: () => void;
  onResetLayout: () => void;
}

export const TimerToolbar = React.memo(function TimerToolbar({
  inputMode,
  onChangeInputMode,
  activeSession,
  activeMeta,
  activeScrambleType,
  typesInCurrentGroup,
  onUpdateSession,
  wcaInspection,
  onToggleWcaInspection,
  focusMode,
  onToggleFocusMode,
  metronomeSettings,
  metronome,
  onUpdateMetronome,
  layout,
  onToggleModule,
  onToggleLocked,
  onResetLayout,
}: TimerToolbarProps) {
  return (
    <section className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-zinc-800/90 bg-zinc-950/85 px-3.5 py-2.5">
      {/* Input Mode + WCA Event */}
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-900 p-0.5">
          <button
            type="button"
            onClick={() => onChangeInputMode("timer")}
            className={`inline-flex min-h-11 lg:min-h-7 cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              inputMode === "timer"
                ? "bg-amber-400 text-zinc-950"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <TimerIcon className="h-3.5 w-3.5" />
            Timer
          </button>
          <button
            type="button"
            onClick={() => onChangeInputMode("manual")}
            className={`inline-flex min-h-11 lg:min-h-7 cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              inputMode === "manual"
                ? "bg-amber-400 text-zinc-950"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <Keyboard className="h-3.5 w-3.5" />
            Manual
          </button>
          <button
            type="button"
            onClick={() => onChangeInputMode("qiyi")}
            className={`inline-flex min-h-11 lg:min-h-7 cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              inputMode === "qiyi"
                ? "bg-emerald-400 text-emerald-950"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <Cable className="h-3.5 w-3.5" />
            QiYi P2
          </button>
        </div>

        <select
          value={activeMeta.group}
          onChange={(e) => {
            const nextGroup = e.target.value as ScrambleGroupId;
            const firstInGroup = SCRAMBLE_TYPES.find(
              (t) => t.group === nextGroup
            );
            if (firstInGroup) {
              onUpdateSession(activeSession.id, {
                scrambleType: firstInGroup.id,
              });
            }
          }}
          aria-label="Grupo de eventos WCA"
          className="min-h-11 lg:min-h-8 w-full sm:w-auto max-w-full min-w-0 rounded-xl border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-base lg:text-xs font-semibold text-amber-200 focus:border-amber-400 focus:outline-none"
        >
          {SCRAMBLE_GROUPS.map((g) => (
            <option key={g.id} value={g.id}>
              {g.label}
            </option>
          ))}
        </select>

        <select
          value={activeScrambleType}
          onChange={(e) =>
            onUpdateSession(activeSession.id, {
              scrambleType: e.target.value as ScrambleTypeId,
            })
          }
          aria-label="Modalidade / Subset de embaralhamento"
          className="min-h-11 lg:min-h-8 w-full sm:w-auto max-w-full min-w-0 rounded-xl border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-base lg:text-xs font-semibold text-zinc-100 focus:border-amber-400 focus:outline-none"
        >
          {typesInCurrentGroup.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>

        <button
          type="button"
          aria-pressed={wcaInspection}
          onClick={onToggleWcaInspection}
          className={`min-h-11 lg:min-h-8 cursor-pointer rounded-xl border px-3 lg:px-2.5 py-1.5 text-xs font-semibold transition ${
            wcaInspection
              ? "border-sky-400/50 bg-sky-500/15 text-sky-200"
              : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200"
          }`}
        >
          Inspeção 15s: {wcaInspection ? "ON" : "OFF"}
        </button>

        <button
          type="button"
          aria-pressed={focusMode}
          onClick={onToggleFocusMode}
          className={`inline-flex min-h-11 lg:min-h-8 cursor-pointer items-center gap-1 rounded-xl border px-3 lg:px-2.5 py-1.5 text-xs font-semibold transition ${
            focusMode
              ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-200"
              : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200"
          }`}
        >
          {focusMode ? (
            <Eye className="h-3.5 w-3.5" />
          ) : (
            <EyeOff className="h-3.5 w-3.5" />
          )}
          Foco
        </button>

        <MetronomeWidget
          compact
          settings={metronomeSettings}
          onUpdate={onUpdateMetronome}
          controller={metronome}
        />
      </div>

      {/* Modular Layout Controls */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-0.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
          Módulos:
        </span>
        {MODULE_IDS.map((id) => {
          const visible = layout.modules[id].visible;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={visible}
              onClick={() => onToggleModule(id)}
              className={`min-h-11 lg:min-h-7 cursor-pointer rounded-lg border px-2.5 lg:px-2 py-1 text-xs lg:text-[11px] font-semibold transition ${
                visible
                  ? "border-amber-400/45 bg-amber-400/15 text-amber-200"
                  : "border-zinc-800 bg-zinc-900 text-zinc-500 hover:text-zinc-200"
              }`}
            >
              {MODULE_CONSTRAINTS[id].label}
            </button>
          );
        })}

        <button
          type="button"
          aria-pressed={layout.locked}
          onClick={onToggleLocked}
          title={
            layout.locked
              ? "Destravar módulos para mover e redimensionar"
              : "Travar posições dos módulos"
          }
          className={`inline-flex min-h-11 lg:min-h-7 cursor-pointer items-center gap-1 rounded-lg border px-2.5 lg:px-2 py-1 text-xs lg:text-[11px] font-semibold transition ${
            layout.locked
              ? "border-rose-400/40 bg-rose-500/15 text-rose-200"
              : "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
          }`}
        >
          {layout.locked ? (
            <>
              <Lock className="h-3 w-3" />
              Travado
            </>
          ) : (
            <>
              <Unlock className="h-3 w-3" />
              Móvel
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onResetLayout}
          title="Restaurar disposição padrão (csTimer)"
          className="inline-flex min-h-11 lg:min-h-7 cursor-pointer items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 lg:px-2 py-1 text-xs lg:text-[11px] font-semibold text-zinc-300 hover:border-zinc-700 hover:text-white"
        >
          <RotateCcw className="h-3 w-3" />
          Resetar
        </button>
      </div>
    </section>
  );
});
