"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  HelpCircle,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Sparkles,
} from "lucide-react";
import { ELITE_RECONSTRUCTIONS } from "@/data/reconstructionsData";
import {
  parseMoves3x3,
  simulate3x3Extended,
  type Cube3x3Faces,
} from "@/lib/cubeSim3x3Extended";
import {
  calculateReconstructionTps,
  parseReconstruction,
} from "@/lib/reconstructionUtils";

function ReconNetSvg({ faces }: { faces: Cube3x3Faces }) {
  // Net positions: [colBlock, rowBlock, faceIndex]
  // 0=U, 1=R, 2=F, 3=D, 4=L, 5=B
  const layout: [number, number, number][] = [
    [1, 0, 0], // U
    [0, 1, 4], // L
    [1, 1, 2], // F
    [2, 1, 1], // R
    [3, 1, 5], // B
    [1, 2, 3], // D
  ];

  const sticker = 18;
  const gap = 2;
  const faceGap = 6;
  const faceSize = 3 * sticker + 2 * gap;
  const pad = 10;
  const totalW = pad * 2 + 4 * faceSize + 3 * faceGap;
  const totalH = pad * 2 + 3 * faceSize + 2 * faceGap;

  return (
    <svg
      width={Math.min(340, totalW)}
      viewBox={`0 0 ${totalW} ${totalH}`}
      role="img"
      aria-label="Estado 3x3 da Reconstrução"
      className="mx-auto select-none"
    >
      <rect
        x="2"
        y="2"
        width={totalW - 4}
        height={totalH - 4}
        rx="12"
        fill="#0d0d11"
        stroke="#27272a"
        strokeWidth="1.5"
      />
      {layout.map(([colB, rowB, fIdx]) => {
        const fx = pad + colB * (faceSize + faceGap);
        const fy = pad + rowB * (faceSize + faceGap);
        const f = faces[fIdx];
        return f.map((colHex, idx) => {
          const r = Math.floor(idx / 3);
          const c = idx % 3;
          return (
            <rect
              key={`${fIdx}-${idx}`}
              x={fx + c * (sticker + gap)}
              y={fy + r * (sticker + gap)}
              width={sticker}
              height={sticker}
              rx={3}
              fill={colHex}
              stroke="#09090b"
              strokeWidth={1}
            />
          );
        });
      })}
    </svg>
  );
}

interface ReconStudioProps {
  onOpenTutorial?: () => void;
}

export function ReconStudio({ onOpenTutorial }: ReconStudioProps) {
  const [selectedId, setSelectedId] = useState(ELITE_RECONSTRUCTIONS[0].id);
  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState<700 | 450 | 250>(450);
  const [copiedScramble, setCopiedScramble] = useState(false);

  const recon = useMemo(
    () =>
      ELITE_RECONSTRUCTIONS.find((r) => r.id === selectedId) ??
      ELITE_RECONSTRUCTIONS[0],
    [selectedId]
  );

  const reconMetricsById = useMemo(() => {
    const map = new Map<
      string,
      { stm: number; tps: number | null; segmentStm: Map<string, number> }
    >();
    for (const item of ELITE_RECONSTRUCTIONS) {
      const parsed = parseReconstruction(
        item.segments.map((s) => s.moves).join("\n"),
        "333"
      );
      const segmentStm = new Map<string, number>();
      item.segments.forEach((seg, idx) => {
        segmentStm.set(seg.id, parsed.lines[idx]?.stm ?? 0);
      });
      map.set(item.id, {
        stm: parsed.stm,
        tps: calculateReconstructionTps(parsed, item.timeSec),
        segmentStm,
      });
    }
    return map;
  }, []);

  // Flatten all tokens with segment metadata
  const flatMoves = useMemo(() => {
    const out: {
      index: number;
      token: string;
      segmentId: string;
      phase: string;
    }[] = [];
    for (const seg of recon.segments) {
      for (const tok of parseMoves3x3(seg.moves)) {
        out.push({
          index: out.length + 1,
          token: tok,
          segmentId: seg.id,
          phase: seg.phase,
        });
      }
    }
    return out;
  }, [recon]);

  useEffect(() => {
    if (!playing || stepIndex >= flatMoves.length) return;
    const id = setTimeout(() => {
      setStepIndex((s) => {
        const next = Math.min(flatMoves.length, s + 1);
        if (next >= flatMoves.length) setPlaying(false);
        return next;
      });
    }, speedMs);
    return () => clearTimeout(id);
  }, [playing, stepIndex, flatMoves.length, speedMs]);

  const currentFaces = useMemo(() => {
    const applied = flatMoves
      .slice(0, stepIndex)
      .map((m) => m.token)
      .join(" ");
    return simulate3x3Extended(`${recon.scramble} ${applied}`, "wca_white_top");
  }, [recon.scramble, flatMoves, stepIndex]);

  const activeSegment = useMemo(() => {
    if (stepIndex === 0) return recon.segments[0];
    const currentMove = flatMoves[stepIndex - 1];
    return (
      recon.segments.find((s) => s.id === currentMove?.segmentId) ??
      recon.segments[recon.segments.length - 1]
    );
  }, [recon.segments, flatMoves, stepIndex]);

  const handleCopyScramble = async () => {
    try {
      await navigator.clipboard.writeText(recon.scramble);
      setCopiedScramble(true);
      setTimeout(() => setCopiedScramble(false), 1500);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-zinc-800/90 bg-zinc-950/80 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/30 bg-sky-400/10 px-2.5 py-0.5 text-[11px] font-semibold text-sky-300">
              <Sparkles className="h-3 w-3" />
              Modo Laboratório de Reconstrução (Recon Studio)
            </span>
            <h2 className="mt-1 text-base font-bold text-zinc-100">
              Análise Passo a Passo de Recordes Mundiais
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {ELITE_RECONSTRUCTIONS.map((r) => {
              const active = r.id === recon.id;
              const metrics = reconMetricsById.get(r.id);
              const displayStm = metrics?.stm ?? r.stm;
              const displayTps =
                metrics && metrics.tps !== null ? metrics.tps.toFixed(2) : "—";
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(r.id);
                    setStepIndex(0);
                    setPlaying(false);
                  }}
                  className={`cursor-pointer rounded-xl border px-3 py-2 text-left transition ${
                    active
                      ? "border-amber-400 bg-amber-400 text-zinc-950"
                      : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700"
                  }`}
                >
                  <div className="text-xs font-extrabold">{r.cuber}</div>
                  <div
                    className={`font-mono text-[11px] ${
                      active ? "text-zinc-800" : "text-zinc-400"
                    }`}
                  >
                    {r.timeSec.toFixed(2)}s · {displayStm} STM ·{" "}
                    <span title="Movimentos reais por segundo (exclui rotações x, y, z)">
                      {displayTps} TPS
                    </span>
                  </div>
                </button>
              );
            })}
            {onOpenTutorial && (
              <button
                type="button"
                onClick={onOpenTutorial}
                aria-label="Tutorial do Recon Studio"
                title="Como usar o Recon Studio"
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-900 px-2.5 py-2 text-xs font-semibold text-zinc-300 transition hover:border-amber-400/50 hover:text-amber-300"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                <span>?</span>
              </button>
            )}
          </div>
        </div>

        {/* Summary & Scramble Bar */}
        <div className="mt-4 rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-sm font-bold text-amber-300">{recon.title}</span>
              <span className="ml-2 text-xs text-zinc-400">
                {recon.eventInfo} · {recon.styleTag}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopyScramble}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:border-sky-400/60"
            >
              {copiedScramble ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  Scramble Copiado
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-sky-400" />
                  Copiar Scramble
                </>
              )}
            </button>
          </div>
          <div className="mt-2 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-xs text-sky-300">
            Scramble: {recon.scramble}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-zinc-300">
            {recon.keyTakeaway}
          </p>
        </div>

        {/* Interactive Player */}
        <div className="mt-5 grid gap-5 lg:grid-cols-12">
          <div className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4 lg:col-span-5">
            <ReconNetSvg faces={currentFaces} />

            {/* Playback Controls */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setStepIndex(0);
                }}
                aria-label="Reiniciar reconstrução"
                className="cursor-pointer rounded-lg border border-zinc-800 bg-zinc-900 p-2 text-zinc-300 hover:text-white"
              >
                <SkipBack className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setStepIndex((s) => Math.max(0, s - 1));
                }}
                aria-label="Passo anterior"
                className="cursor-pointer rounded-lg border border-zinc-800 bg-zinc-900 p-2 text-zinc-300 hover:text-white"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (stepIndex >= flatMoves.length) setStepIndex(0);
                  setPlaying((p) => !p);
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-400 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-emerald-300"
              >
                {playing ? (
                  <>
                    <Pause className="h-3.5 w-3.5 fill-current" /> Pausar
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 fill-current" /> Reproduzir
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setStepIndex((s) => Math.min(flatMoves.length, s + 1));
                }}
                aria-label="Próximo passo"
                className="cursor-pointer rounded-lg border border-zinc-800 bg-zinc-900 p-2 text-zinc-300 hover:text-white"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setStepIndex(flatMoves.length);
                }}
                aria-label="Ir para o final"
                className="cursor-pointer rounded-lg border border-zinc-800 bg-zinc-900 p-2 text-zinc-300 hover:text-white"
              >
                <SkipForward className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span className="font-mono">
                Lance {stepIndex}/{flatMoves.length}
              </span>
              <div className="flex items-center gap-1">
                <span>Vel:</span>
                {(
                  [
                    { label: "0.5x", val: 700 as const },
                    { label: "1x", val: 450 as const },
                    { label: "2x", val: 250 as const },
                  ] as const
                ).map((sp) => (
                  <button
                    key={sp.label}
                    type="button"
                    onClick={() => setSpeedMs(sp.val)}
                    className={`cursor-pointer rounded px-2 py-0.5 font-mono text-[11px] ${
                      speedMs === sp.val
                        ? "bg-amber-400 font-bold text-zinc-950"
                        : "bg-zinc-900 text-zinc-400"
                    }`}
                  >
                    {sp.label}
                  </button>
                ))}
              </div>
            </div>

            {activeSegment && (
              <div className="rounded-xl border border-amber-400/30 bg-amber-400/5 p-3 text-xs">
                <div className="font-bold text-amber-300">
                  {activeSegment.phase} · {activeSegment.label}
                </div>
                {activeSegment.highlight && (
                  <p className="mt-1 text-[11px] leading-relaxed text-zinc-300">
                    {activeSegment.highlight}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Right: Segment Timeline & Clickable Move Tokens */}
          <div className="space-y-2.5 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4 lg:col-span-7">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                Sequência Completa (clique em qualquer movimento para saltar)
              </span>
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setStepIndex(0);
                }}
                className="cursor-pointer text-xs text-sky-400 hover:underline"
              >
                <RotateCcw className="mr-1 inline h-3 w-3" />
                Início
              </button>
            </div>

            <div className="space-y-2.5">
              {recon.segments.map((seg) => {
                const segMoves = flatMoves.filter((m) => m.segmentId === seg.id);
                const isActiveSeg = activeSegment?.id === seg.id && stepIndex > 0;
                const segStm =
                  reconMetricsById.get(recon.id)?.segmentStm.get(seg.id) ??
                  seg.stm;
                return (
                  <div
                    key={seg.id}
                    className={`rounded-xl border p-3 transition ${
                      isActiveSeg
                        ? "border-amber-400/60 bg-amber-400/5"
                        : "border-zinc-800 bg-zinc-950/70"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-zinc-200">
                        {seg.label}
                      </span>
                      <span className="font-mono text-[10px] text-zinc-500">
                        {segStm} STM
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {segMoves.map((mv) => {
                        const executed = mv.index <= stepIndex;
                        const current = mv.index === stepIndex;
                        return (
                          <button
                            key={mv.index}
                            type="button"
                            onClick={() => {
                              setPlaying(false);
                              setStepIndex(mv.index);
                            }}
                            className={`cursor-pointer rounded-md border px-2 py-1 font-mono text-xs font-bold transition ${
                              current
                                ? "border-emerald-300 bg-emerald-400 text-zinc-950"
                                : executed
                                  ? "border-amber-400/40 bg-amber-400/15 text-amber-200"
                                  : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700"
                            }`}
                          >
                            {mv.token}
                          </button>
                        );
                      })}
                    </div>
                    {seg.highlight && (
                      <p className="mt-1.5 text-[11px] text-zinc-400">
                        {seg.highlight}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
