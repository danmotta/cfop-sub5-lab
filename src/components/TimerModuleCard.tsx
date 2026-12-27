"use client";

import React, { useRef } from "react";
import { ArrowDown, ArrowUp, GripHorizontal, X } from "lucide-react";
import {
  clampModuleRect,
  type TimerModuleId,
  type TimerModuleRect,
} from "@/lib/timerLayout";

interface TimerModuleCardProps {
  id: TimerModuleId;
  title: string;
  rect: TimerModuleRect;
  mode: "floating" | "stacked";
  locked: boolean;
  arenaWidth: number;
  arenaHeight: number;
  headerRight?: React.ReactNode;
  onChangeRect: (id: TimerModuleId, next: Partial<TimerModuleRect>) => void;
  onFocus: (id: TimerModuleId) => void;
  onHide: (id: TimerModuleId) => void;
  onMoveMobile?: (id: TimerModuleId, dir: -1 | 1) => void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  children: React.ReactNode;
}

export function TimerModuleCard({
  id,
  title,
  rect,
  mode,
  locked,
  arenaWidth,
  arenaHeight,
  headerRight,
  onChangeRect,
  onFocus,
  onHide,
  onMoveMobile,
  canMoveUp = false,
  canMoveDown = false,
  children,
}: TimerModuleCardProps) {
  const dragOriginRef = useRef<{
    pointerX: number;
    pointerY: number;
    startX: number;
    startY: number;
  } | null>(null);

  const resizeOriginRef = useRef<{
    pointerX: number;
    pointerY: number;
    startW: number;
    startH: number;
  } | null>(null);

  if (mode === "stacked") {
    return (
      <section
        onPointerDown={(e) => e.stopPropagation()}
        className="flex flex-col overflow-hidden rounded-2xl border border-zinc-800/90 bg-[#101014] shadow-lg"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 bg-zinc-950/80 px-3 py-2">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-300">
              {title}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {headerRight}
            {!locked && onMoveMobile && (
              <>
                <button
                  type="button"
                  disabled={!canMoveUp}
                  onClick={() => onMoveMobile(id, -1)}
                  title="Mover módulo para cima"
                  aria-label={`Mover ${title} para cima`}
                  className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 p-1 text-zinc-400 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={!canMoveDown}
                  onClick={() => onMoveMobile(id, 1)}
                  title="Mover módulo para baixo"
                  aria-label={`Mover ${title} para baixo`}
                  className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 p-1 text-zinc-400 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => onHide(id)}
              title={`Ocultar ${title}`}
              aria-label={`Ocultar ${title}`}
              className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 p-1 text-zinc-500 hover:border-zinc-700 hover:text-zinc-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="p-3">{children}</div>
      </section>
    );
  }

  return (
    <section
      onPointerDown={(e) => {
        e.stopPropagation();
        onFocus(id);
      }}
      style={{
        left: `${rect.x}px`,
        top: `${rect.y}px`,
        width: `${rect.w}px`,
        height: `${rect.h}px`,
        zIndex: rect.zIndex,
      }}
      className="absolute flex flex-col overflow-hidden rounded-2xl border border-zinc-800/90 bg-[#101014]/95 shadow-2xl backdrop-blur-sm"
    >
      {/* Draggable Header */}
      <div
        onPointerDown={(e) => {
          e.stopPropagation();
          onFocus(id);
          if (locked) return;
          if ((e.target as HTMLElement).closest("button,input,select,a")) {
            return;
          }
          e.currentTarget.setPointerCapture(e.pointerId);
          dragOriginRef.current = {
            pointerX: e.clientX,
            pointerY: e.clientY,
            startX: rect.x,
            startY: rect.y,
          };
        }}
        onPointerMove={(e) => {
          if (!dragOriginRef.current || locked) return;
          const dx = e.clientX - dragOriginRef.current.pointerX;
          const dy = e.clientY - dragOriginRef.current.pointerY;
          const next = clampModuleRect(
            {
              ...rect,
              x: dragOriginRef.current.startX + dx,
              y: dragOriginRef.current.startY + dy,
            },
            arenaWidth,
            arenaHeight
          );
          onChangeRect(id, { x: next.x, y: next.y });
        }}
        onPointerUp={(e) => {
          if (dragOriginRef.current) {
            dragOriginRef.current = null;
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
          }
        }}
        onPointerCancel={() => {
          dragOriginRef.current = null;
        }}
        className={`flex shrink-0 items-center justify-between gap-2 border-b border-zinc-800/80 bg-zinc-950/85 px-3 py-1.5 ${
          locked
            ? "select-none"
            : "cursor-grab select-none touch-none active:cursor-grabbing"
        }`}
      >
        <div className="flex min-w-0 items-center gap-1.5">
          {!locked && (
            <GripHorizontal className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
          )}
          <span className="truncate text-[11px] font-bold uppercase tracking-wider text-zinc-300">
            {title}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {headerRight}
          <button
            type="button"
            onClick={() => onHide(id)}
            title={`Ocultar ${title}`}
            aria-label={`Ocultar ${title}`}
            className="cursor-pointer rounded border border-zinc-800 bg-zinc-900 p-1 text-zinc-500 hover:border-zinc-700 hover:text-zinc-200"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Scrollable Module Content */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="min-h-0 flex-1 overflow-auto p-3"
      >
        {children}
      </div>

      {/* Bottom-Right Resize Handle */}
      {!locked && (
        <div
          role="separator"
          aria-label={`Redimensionar ${title}`}
          title="Arraste para redimensionar"
          onPointerDown={(e) => {
            e.stopPropagation();
            onFocus(id);
            e.currentTarget.setPointerCapture(e.pointerId);
            resizeOriginRef.current = {
              pointerX: e.clientX,
              pointerY: e.clientY,
              startW: rect.w,
              startH: rect.h,
            };
          }}
          onPointerMove={(e) => {
            if (!resizeOriginRef.current) return;
            const dx = e.clientX - resizeOriginRef.current.pointerX;
            const dy = e.clientY - resizeOriginRef.current.pointerY;
            const next = clampModuleRect(
              {
                ...rect,
                w: resizeOriginRef.current.startW + dx,
                h: resizeOriginRef.current.startH + dy,
              },
              arenaWidth,
              arenaHeight
            );
            onChangeRect(id, { w: next.w, h: next.h });
          }}
          onPointerUp={(e) => {
            if (resizeOriginRef.current) {
              resizeOriginRef.current = null;
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                e.currentTarget.releasePointerCapture(e.pointerId);
              }
            }
          }}
          onPointerCancel={() => {
            resizeOriginRef.current = null;
          }}
          className="absolute bottom-0 right-0 z-10 flex h-5 w-5 cursor-nwse-resize touch-none items-end justify-end p-1 text-zinc-500 hover:text-amber-300"
        >
          <svg
            viewBox="0 0 12 12"
            className="h-2.5 w-2.5"
            aria-hidden="true"
          >
            <path
              d="M11 3L3 11M11 7L7 11"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
        </div>
      )}
    </section>
  );
}
