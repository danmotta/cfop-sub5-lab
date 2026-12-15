"use client";

import React, { useEffect, useId, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Compass,
  Lightbulb,
  Sparkles,
  X,
} from "lucide-react";
import type { SessionSubTab } from "@/components/SessionTab";
import {
  SESSION_TUTORIAL_SECTIONS,
  type SessionTutorialSectionId,
} from "@/data/sessionTutorialData";

interface SessionTutorialModalProps {
  initialSection: SessionTutorialSectionId;
  currentSubTab: SessionSubTab;
  onClose: () => void;
  onNavigateSubTab: (subTab: SessionSubTab) => void;
}

export function SessionTutorialModal({
  initialSection,
  currentSubTab,
  onClose,
  onNavigateSubTab,
}: SessionTutorialModalProps) {
  const [selectedId, setSelectedId] =
    useState<SessionTutorialSectionId>(initialSection);
  const titleId = useId();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const activeIdx = Math.max(
    0,
    SESSION_TUTORIAL_SECTIONS.findIndex((s) => s.id === selectedId)
  );
  const section = SESSION_TUTORIAL_SECTIONS[activeIdx];
  const prevSection =
    activeIdx > 0 ? SESSION_TUTORIAL_SECTIONS[activeIdx - 1] : null;
  const nextSection =
    activeIdx < SESSION_TUTORIAL_SECTIONS.length - 1
      ? SESSION_TUTORIAL_SECTIONS[activeIdx + 1]
      : null;

  const handleGoToModule = () => {
    if (section.subTab) {
      onNavigateSubTab(section.subTab);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-5"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 text-zinc-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-zinc-800/90 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300">
              <BookOpen className="h-4 w-4" />
            </span>
            <div>
              <h2 id={titleId} className="text-sm font-bold text-zinc-100">
                Guia da Sessão Focada
              </h2>
              <p className="text-[11px] text-zinc-400">
                Tutorial geral e passo a passo de cada módulo de treino
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar tutorial"
            className="cursor-pointer rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body: Sidebar / Mobile Pills + Content */}
        <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
          {/* Index */}
          <nav
            aria-label="Índice do tutorial"
            className="flex shrink-0 gap-1.5 overflow-x-auto border-b border-zinc-800/80 bg-zinc-900/40 p-2.5 lg:w-64 lg:flex-col lg:overflow-y-auto lg:border-b-0 lg:border-r lg:p-3"
          >
            {SESSION_TUTORIAL_SECTIONS.map((item) => {
              const active = item.id === section.id;
              const isCurrentTab = item.subTab === currentSubTab;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`flex shrink-0 cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold transition ${
                    active
                      ? "bg-amber-400 text-zinc-950 shadow-sm"
                      : "text-zinc-300 hover:bg-zinc-800/80 hover:text-zinc-100"
                  }`}
                >
                  <span className="whitespace-nowrap lg:whitespace-normal">
                    {item.navLabel}
                  </span>
                  {isCurrentTab && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        active
                          ? "bg-zinc-950/20 text-zinc-950"
                          : "bg-emerald-500/15 text-emerald-300"
                      }`}
                    >
                      atual
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Main Section Content */}
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                <Sparkles className="h-3 w-3" />
                {section.badge}
              </span>
              <h3 className="mt-2 text-lg font-bold tracking-tight text-zinc-50">
                {section.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-zinc-300">
                {section.subtitle}
              </p>
            </div>

            {/* When to use */}
            <div className="rounded-xl border border-sky-400/25 bg-sky-500/10 p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-sky-300">
                <Compass className="h-3.5 w-3.5" />
                Quando usar
              </div>
              <p className="mt-1 text-xs leading-relaxed text-zinc-200">
                {section.whenToUse}
              </p>
            </div>

            {/* Steps */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                Passo a passo
              </h4>
              <div className="grid gap-2.5">
                {section.steps.map((step) => (
                  <div
                    key={step.title}
                    className="rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-3.5"
                  >
                    <div className="text-xs font-bold text-zinc-100">
                      {step.title}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                      {step.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Highlights / Sub-groups */}
            {section.highlights && section.highlights.length > 0 && (
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                  {section.highlightsTitle ?? "Destaques"}
                </h4>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {section.highlights.map((hl) => (
                    <div
                      key={hl.title}
                      className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-3"
                    >
                      <span className="inline-block rounded bg-zinc-800 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                        {hl.badge}
                      </span>
                      <div className="mt-1.5 text-xs font-bold text-zinc-100">
                        {hl.title}
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
                        {hl.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tips */}
            {section.tips.length > 0 && (
              <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                  <Lightbulb className="h-3.5 w-3.5" />
                  Dicas práticas
                </div>
                <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-zinc-200">
                  {section.tips.map((tip) => (
                    <li key={tip} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-emerald-400" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800/90 bg-zinc-900/40 px-5 py-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!prevSection}
              onClick={() => prevSection && setSelectedId(prevSection.id)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-300 transition hover:border-zinc-700 hover:text-zinc-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Anterior
            </button>
            <button
              type="button"
              disabled={!nextSection}
              onClick={() => nextSection && setSelectedId(nextSection.id)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-300 transition hover:border-zinc-700 hover:text-zinc-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Próximo
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            {section.subTab && section.subTab !== currentSubTab && (
              <button
                type="button"
                onClick={handleGoToModule}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-1.5 text-xs font-bold text-zinc-950 transition hover:bg-amber-300"
              >
                Ir para este módulo
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-1.5 text-xs font-semibold text-zinc-200 transition hover:bg-zinc-800"
            >
              Fechar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
