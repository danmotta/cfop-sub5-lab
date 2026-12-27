"use client";

import React, { useState } from "react";
import { Award, CheckCircle2, Flame, Sparkles, Trophy, X } from "lucide-react";
import type { GamificationSummary } from "@/lib/gamification";

interface GamificationHeaderStripProps {
  summary: GamificationSummary;
}

export const GamificationHeaderStrip = React.memo(
  function GamificationHeaderStrip({ summary }: GamificationHeaderStripProps) {
    const [badgesOpen, setBadgesOpen] = useState(false);

    return (
      <>
        <section
          aria-label="Resumo de progresso e conquistas"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800/90 bg-zinc-950/90 px-4 py-3"
        >
          <div className="flex flex-wrap items-center gap-4 sm:gap-5">
            {/* Streak */}
            <div className="flex items-center gap-2">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                  summary.currentStreak > 0
                    ? "border-amber-400/40 bg-amber-400/15 text-amber-300"
                    : "border-zinc-800 bg-zinc-900 text-zinc-500"
                }`}
              >
                <Flame className="h-4 w-4" />
              </div>
              <div>
                <div className="text-[11px] font-medium text-zinc-400">
                  Sequência
                </div>
                <div className="font-mono text-sm font-bold tabular-nums text-zinc-100">
                  {summary.currentStreak}{" "}
                  {summary.currentStreak === 1 ? "dia" : "dias"}
                </div>
              </div>
            </div>

            {/* Daily Mission */}
            <div className="flex items-center gap-2">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                  summary.dailyCompletedCount >= summary.dailyTotalCount
                    ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                    : "border-zinc-800 bg-zinc-900 text-zinc-400"
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
              </div>
              <div>
                <div className="text-[11px] font-medium text-zinc-400">
                  Treino de Hoje
                </div>
                <div className="font-mono text-sm font-bold tabular-nums text-zinc-100">
                  {summary.dailyCompletedCount}/{summary.dailyTotalCount} passos
                </div>
              </div>
            </div>

            {/* Level & XP */}
            <div className="min-w-[155px] flex-1 sm:flex-none">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1 font-semibold text-amber-300">
                  <Sparkles className="h-3 w-3" />
                  Nv. {summary.level.level} · {summary.level.title}
                </span>
                <span className="font-mono tabular-nums text-zinc-400">
                  {summary.totalXp} XP
                </span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-zinc-800">
                <div
                  className="h-full rounded-full bg-amber-400 transition-all duration-300"
                  style={{ width: `${summary.level.progressPct}%` }}
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setBadgesOpen(true)}
            className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-200 whitespace-nowrap transition hover:border-amber-400/50 hover:text-amber-200"
          >
            <Trophy className="h-4 w-4 text-amber-400" />
            <span>
              Conquistas ({summary.unlockedBadgeCount}/{summary.badges.length})
            </span>
          </button>
        </section>

        {badgesOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Conquistas e selos do CuboLab"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
            onClick={() => setBadgesOpen(false)}
          >
            <div
              className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-zinc-800 bg-[#111115] p-5 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3 border-b border-zinc-800 pb-3.5">
                <div>
                  <div className="flex items-center gap-2">
                    <Trophy className="h-5 w-5 text-amber-400" />
                    <h2 className="text-base font-bold text-zinc-100">
                      Suas Conquistas ({summary.unlockedBadgeCount}/
                      {summary.badges.length})
                    </h2>
                  </div>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    Nível {summary.level.level} ({summary.level.title}) ·{" "}
                    {summary.totalXp} XP · Melhor sequência:{" "}
                    {summary.bestStreak}{" "}
                    {summary.bestStreak === 1 ? "dia" : "dias"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setBadgesOpen(false)}
                  aria-label="Fechar conquistas"
                  className="inline-flex min-h-11 min-w-11 lg:min-h-9 lg:min-w-9 cursor-pointer items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {summary.badges.map((badge) => (
                  <div
                    key={badge.id}
                    className={`rounded-xl border p-3.5 ${
                      badge.unlocked
                        ? "border-emerald-500/40 bg-emerald-500/10"
                        : "border-zinc-800 bg-zinc-900/50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Award
                          className={`h-4 w-4 shrink-0 ${
                            badge.unlocked
                              ? "text-emerald-400"
                              : "text-zinc-500"
                          }`}
                        />
                        <h3
                          className={`text-xs font-bold ${
                            badge.unlocked ? "text-emerald-200" : "text-zinc-200"
                          }`}
                        >
                          {badge.title}
                        </h3>
                      </div>
                      <span
                        className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                          badge.unlocked
                            ? "bg-emerald-500/20 text-emerald-300"
                            : "bg-zinc-800 text-zinc-400"
                        }`}
                      >
                        {badge.progressText}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-400">
                      {badge.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </>
    );
  }
);
