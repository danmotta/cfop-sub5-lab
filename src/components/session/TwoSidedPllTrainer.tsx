"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, CheckCircle2, HelpCircle, RotateCcw, Target, Trash2, XCircle } from "lucide-react";
import {
  AUF_OPTIONS,
  TWO_SIDED_PLL_CASES,
  generateTwoSidedPllQuiz,
  type AufOption,
  type TwoSidedPllQuizItem,
} from "@/lib/twoSidedPll";
import type { TwoSidedPllCaseStat } from "@/types/cfop";

interface TwoSidedPllTrainerProps {
  stats: Record<string, TwoSidedPllCaseStat>;
  onRecordAttempt: (pllCode: string, correct: boolean, reactionMs: number) => void;
  onResetStats: () => void;
  onOpenTutorial?: () => void;
}

function IsometricTwoSidedSvg({ quiz }: { quiz: TwoSidedPllQuizItem }) {
  // True isometric top face (U) + Front top strip (3 stickers) + Right top strip (3 stickers) ONLY.
  const cx = 110;
  const cy = 115;
  const u = 22;
  const vx = { x: 0.866 * u, y: -0.5 * u };
  const vy = { x: -0.866 * u, y: -0.5 * u };
  const vz = { x: 0, y: u * 0.92 };

  const pt = (ax: number, ay: number, az: number) => ({
    x: cx + ax * vx.x + ay * vy.x + az * vz.x,
    y: cy + ax * vx.y + ay * vy.y + az * vz.y,
  });
  const poly = (pts: { x: number; y: number }[]) =>
    pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

  const shrink = 0.06;
  const tiles: { points: string; fill: string; key: string }[] = [];

  // U face (row 0=UB..row 2=UF, col 0=UL..col 2=UR)
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const ax0 = 2 - r + shrink;
      const ax1 = 3 - r - shrink;
      const ay0 = 2 - c + shrink;
      const ay1 = 3 - c - shrink;
      tiles.push({
        key: `u-${r}-${c}`,
        points: poly([
          pt(ax0, ay0, 0),
          pt(ax1, ay0, 0),
          pt(ax1, ay1, 0),
          pt(ax0, ay1, 0),
        ]),
        fill: quiz.topFace[r * 3 + c] ?? "#FFE600",
      });
    }
  }

  // Front Top row ONLY (visible side 1)
  for (let c = 0; c < 3; c++) {
    const ay0 = 2 - c + shrink;
    const ay1 = 3 - c - shrink;
    tiles.push({
      key: `f-${c}`,
      points: poly([
        pt(0, ay0, shrink),
        pt(0, ay1, shrink),
        pt(0, ay1, 1 - shrink),
        pt(0, ay0, 1 - shrink),
      ]),
      fill: quiz.frontTop[c] ?? "#22C55E",
    });
  }

  // Right Top row ONLY (visible side 2)
  for (let c = 0; c < 3; c++) {
    const ax0 = c + shrink;
    const ax1 = c + 1 - shrink;
    tiles.push({
      key: `r-${c}`,
      points: poly([
        pt(ax0, 0, shrink),
        pt(ax1, 0, shrink),
        pt(ax1, 0, 1 - shrink),
        pt(ax0, 0, 1 - shrink),
      ]),
      fill: quiz.rightTop[c] ?? "#F97316",
    });
  }

  // Neutral dark base silhouette below top layer so F2L centers give subtle orientation cues without spoiling hidden faces
  for (let c = 0; c < 3; c++) {
    const ay0 = 2 - c + shrink;
    const ay1 = 3 - c - shrink;
    tiles.push({
      key: `f-base-${c}`,
      points: poly([
        pt(0, ay0, 1 + shrink),
        pt(0, ay1, 1 + shrink),
        pt(0, ay1, 2.2),
        pt(0, ay0, 2.2),
      ]),
      fill: "#1f1f27",
    });
    const ax0 = c + shrink;
    const ax1 = c + 1 - shrink;
    tiles.push({
      key: `r-base-${c}`,
      points: poly([
        pt(ax0, 0, 1 + shrink),
        pt(ax1, 0, 1 + shrink),
        pt(ax1, 0, 2.2),
        pt(ax0, 0, 2.2),
      ]),
      fill: "#18181f",
    });
  }

  return (
    <svg
      width={220}
      height={180}
      viewBox="0 0 220 180"
      role="img"
      aria-label="Reconhecimento PLL em 2 faces"
      className="mx-auto select-none"
    >
      <rect
        x="4"
        y="4"
        width="212"
        height="172"
        rx="16"
        fill="#0d0d11"
        stroke="#27272a"
        strokeWidth="1.5"
      />
      {tiles.map((t) => (
        <polygon
          key={t.key}
          points={t.points}
          fill={t.fill}
          stroke="#09090b"
          strokeWidth={1.4}
          strokeLinejoin="round"
        />
      ))}
      <text x="58" y="160" textAnchor="middle" fill="#a1a1aa" fontSize="10" fontWeight="700">
        FRENTE (F)
      </text>
      <text x="162" y="160" textAnchor="middle" fill="#a1a1aa" fontSize="10" fontWeight="700">
        DIREITA (R)
      </text>
    </svg>
  );
}

const FAMILIES = ["Edges", "Corners", "Adj Swap", "Diagonal"] as const;

export function TwoSidedPllTrainer({
  stats,
  onRecordAttempt,
  onResetStats,
  onOpenTutorial,
}: TwoSidedPllTrainerProps) {
  const [requireAuf, setRequireAuf] = useState(false);
  const [slowestOnly, setSlowestOnly] = useState(false);
  const [quiz, setQuiz] = useState<TwoSidedPllQuizItem | null>(() =>
    generateTwoSidedPllQuiz(TWO_SIDED_PLL_CASES)
  );
  const [selectedAuf, setSelectedAuf] = useState<AufOption>("");
  const [liveMs, setLiveMs] = useState(0);
  const [result, setResult] = useState<{
    correct: boolean;
    chosenPll: string;
    reactionMs: number;
  } | null>(null);
  const [searchKey, setSearchKey] = useState("");

  const startRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);

  const slowestCodes = useMemo(() => {
    const entries = Object.entries(stats)
      .filter(([, s]) => s.attempts > 0)
      .sort((a, b) => b[1].avgMs - a[1].avgMs)
      .slice(0, 5)
      .map(([code]) => code);
    return entries;
  }, [stats]);

  const stopTimer = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  const nextQuestion = useCallback(() => {
    stopTimer();
    const pool =
      slowestOnly && slowestCodes.length > 0
        ? TWO_SIDED_PLL_CASES.filter((c) => slowestCodes.includes(c.code))
        : TWO_SIDED_PLL_CASES;

    const next = generateTwoSidedPllQuiz(pool);
    setQuiz(next);
    setResult(null);
    setSelectedAuf("");
    setSearchKey("");
    setLiveMs(0);
    startRef.current = performance.now();
    const tick = () => {
      setLiveMs(Math.round(performance.now() - startRef.current));
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [slowestOnly, slowestCodes]);

  useEffect(() => {
    startRef.current = performance.now();
    const tick = () => {
      setLiveMs(Math.round(performance.now() - startRef.current));
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => stopTimer();
  }, []);

  const handleAnswer = useCallback(
    (pllCode: string) => {
      if (!quiz || result) return;
      stopTimer();
      const reactionMs = Math.max(
        50,
        Math.round(performance.now() - startRef.current)
      );
      setLiveMs(reactionMs);

      const pllOk = pllCode === quiz.pllCode;
      const aufOk = !requireAuf || selectedAuf === quiz.expectedAuf;
      const correct = pllOk && aufOk;

      onRecordAttempt(quiz.pllCode, correct, reactionMs);
      setResult({ correct, chosenPll: pllCode, reactionMs });
    },
    [quiz, result, requireAuf, selectedAuf, onRecordAttempt]
  );

  // Global stats summary
  const summary = useMemo(() => {
    const vals = Object.values(stats);
    const totalAttempts = vals.reduce((s, v) => s + v.attempts, 0);
    const totalCorrect = vals.reduce((s, v) => s + v.correct, 0);
    const weightedAvg =
      totalAttempts > 0
        ? Math.round(
            vals.reduce((s, v) => s + v.avgMs * v.attempts, 0) / totalAttempts
          )
        : 0;
    const acc = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;
    const masteryAchieved =
      totalAttempts >= 21 && weightedAvg > 0 && weightedAvg <= 400 && acc >= 90;
    return { totalAttempts, acc, weightedAvg, masteryAchieved };
  }, [stats]);

  const rankedStats = useMemo(() => {
    return TWO_SIDED_PLL_CASES.map((c) => ({
      code: c.code,
      ...(stats[c.code] ?? { attempts: 0, correct: 0, avgMs: 0, bestMs: null }),
    }))
      .filter((s) => s.attempts > 0)
      .sort((a, b) => b.avgMs - a.avgMs);
  }, [stats]);

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-zinc-800/90 bg-zinc-950/80 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                <Target className="h-3 w-3" />
                Exercício C4 · Meta Sub-5: &lt; 0,40s (400 ms)
              </span>
              {summary.masteryAchieved && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
                  <CheckCircle2 className="h-3 w-3" />
                  Meta atingida ({summary.weightedAvg} ms · {summary.acc}%)
                </span>
              )}
            </div>
            <h2 className="mt-1 text-base font-bold text-zinc-100">
              Reconhecimento PLL em Duas Faces (2-Sided PLL)
            </h2>
            <p className="text-xs text-zinc-400">
              Apenas faces Frontal (F) e Direita (R) visíveis. Elimine rotações y para escanear o cubo antes do PLL.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setRequireAuf((v) => !v)}
              className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                requireAuf
                  ? "border-amber-400 bg-amber-400/15 text-amber-200"
                  : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Exigir AUF: {requireAuf ? "ON" : "OFF"}
            </button>
            <button
              type="button"
              onClick={() => setSlowestOnly((v) => !v)}
              disabled={slowestCodes.length === 0}
              className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition disabled:opacity-40 ${
                slowestOnly
                  ? "border-rose-400 bg-rose-500/15 text-rose-200"
                  : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Focar 5 Mais Lentas ({slowestCodes.length})
            </button>
            {onOpenTutorial && (
              <button
                type="button"
                onClick={onOpenTutorial}
                aria-label="Tutorial do módulo 2-Sided PLL"
                title="Como usar o 2-Sided PLL (C4)"
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-semibold text-zinc-300 transition hover:border-amber-400/50 hover:text-amber-300"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                <span>?</span>
              </button>
            )}
          </div>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-12">
          {/* Left: 2-Sided Cube + Reaction Timer + Feedback */}
          <div className="flex flex-col items-center justify-between space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 lg:col-span-5">
            {quiz && <IsometricTwoSidedSvg quiz={quiz} />}

            <div className="text-center tabular-nums">
              <div className="text-[11px] uppercase tracking-wider text-zinc-500">
                Tempo de Reação
              </div>
              <div
                className={`font-mono text-3xl font-black ${
                  liveMs <= 400
                    ? "text-emerald-400"
                    : liveMs <= 900
                      ? "text-amber-300"
                      : "text-rose-400"
                }`}
              >
                {liveMs} ms
              </div>
            </div>

            {requireAuf && (
              <div className="w-full space-y-1.5">
                <div className="text-center text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  1. Selecione o AUF final (opcional)
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {AUF_OPTIONS.map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      disabled={Boolean(result)}
                      onClick={() => setSelectedAuf(opt.value)}
                      className={`cursor-pointer rounded-lg border py-1.5 font-mono text-xs font-bold transition ${
                        selectedAuf === opt.value
                          ? "border-sky-400 bg-sky-400/20 text-sky-200"
                          : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {result && quiz && (
              <div
                className={`w-full rounded-xl border p-3 text-xs ${
                  result.correct
                    ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-200"
                    : "border-rose-500/50 bg-rose-500/10 text-rose-200"
                }`}
              >
                <div className="flex items-center justify-between gap-2 font-bold">
                  <span className="inline-flex items-center gap-1.5">
                    {result.correct ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <XCircle className="h-4 w-4 text-rose-400" />
                    )}
                    {result.correct
                      ? `Exato: ${quiz.pllCode}!`
                      : `Era ${quiz.pllCode} (você marcou ${result.chosenPll})`}
                  </span>
                  <span className="font-mono">{result.reactionMs} ms</span>
                </div>
                {requireAuf && (
                  <div className="mt-1 font-mono text-[11px]">
                    AUF esperado:{" "}
                    <strong>{quiz.expectedAuf || "Sem AUF"}</strong>
                  </div>
                )}
                <p className="mt-1 text-[11px] text-zinc-300">
                  Padrão: {quiz.recognitionCue}
                </p>
                <button
                  type="button"
                  onClick={nextQuestion}
                  className="mt-2.5 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-amber-400 py-2 text-xs font-bold text-zinc-950 hover:bg-amber-300"
                >
                  Próximo Caso
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Right: 21 PLL Choice Grid */}
          <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                Clique no PLL correspondente (21 casos)
              </span>
              <input
                type="text"
                value={searchKey}
                onChange={(e) => setSearchKey(e.target.value)}
                placeholder="Filtrar (ex: Ga, T, Jb)..."
                className="w-40 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-xs text-zinc-100 placeholder-zinc-600 focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div className="space-y-3">
              {FAMILIES.map((fam) => {
                const items = TWO_SIDED_PLL_CASES.filter(
                  (c) =>
                    c.family === fam &&
                    (!searchKey.trim() ||
                      c.code.toLowerCase().includes(searchKey.trim().toLowerCase()))
                );
                if (items.length === 0) return null;
                return (
                  <div key={fam}>
                    <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                      {fam}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {items.map((c) => {
                        const isAnswer = result && quiz?.pllCode === c.code;
                        const isWrongChosen =
                          result && !result.correct && result.chosenPll === c.code;
                        return (
                          <button
                            key={c.code}
                            type="button"
                            disabled={Boolean(result)}
                            onClick={() => handleAnswer(c.code)}
                            className={`min-w-[46px] cursor-pointer rounded-lg border px-2.5 py-2 font-mono text-xs font-bold transition ${
                              isAnswer
                                ? "border-emerald-400 bg-emerald-400 text-zinc-950"
                                : isWrongChosen
                                  ? "border-rose-400 bg-rose-500/20 text-rose-200"
                                  : "border-zinc-800 bg-zinc-950 text-zinc-200 hover:border-amber-400/70 hover:text-amber-200"
                            }`}
                          >
                            {c.code}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {!result && (
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={nextQuestion}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-300 hover:text-white"
                >
                  <RotateCcw className="h-3 w-3" />
                  Pular Caso
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Performance Ranking */}
      <section className="rounded-2xl border border-zinc-800/90 bg-zinc-950/80 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-zinc-100">
              Ranking de Velocidade 2-Sided PLL
            </h3>
            <p className="text-xs text-zinc-500">
              {summary.totalAttempts} tentativas · {summary.acc}% acertos · Média global:{" "}
              <strong className="font-mono text-amber-300">
                {summary.weightedAvg > 0 ? `${summary.weightedAvg} ms` : "—"}
              </strong>
            </p>
          </div>
          {summary.totalAttempts > 0 && (
            <button
              type="button"
              onClick={onResetStats}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
            >
              <Trash2 className="h-3 w-3" />
              Limpar Ranking
            </button>
          )}
        </div>

        {rankedStats.length === 0 ? (
          <p className="mt-3 text-xs text-zinc-500">
            Responda alguns casos acima para mapear seus PLLs mais lentos.
          </p>
        ) : (
          <div className="mt-3 grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {rankedStats.map((s) => {
              const acc = Math.round((s.correct / s.attempts) * 100);
              return (
                <div
                  key={s.code}
                  className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/60 px-3 py-2 font-mono text-xs"
                >
                  <div>
                    <div className="font-bold text-zinc-100">{s.code}</div>
                    <div className="text-[10px] text-zinc-500">
                      {acc}% ({s.attempts}x)
                    </div>
                  </div>
                  <div
                    className={`font-bold ${
                      s.avgMs <= 400
                        ? "text-emerald-400"
                        : s.avgMs <= 800
                          ? "text-amber-300"
                          : "text-rose-400"
                    }`}
                  >
                    {s.avgMs} ms
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
