"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Edit3,
  HelpCircle,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  SkipBack,
  SkipForward,
  Sparkles,
  Trash2,
  User,
  Video,
  X,
} from "lucide-react";
import {
  buildCustomReconstruction,
  ELITE_RECONSTRUCTIONS,
  type EliteReconstruction,
} from "@/data/reconstructionsData";
import {
  isSolved3x3Faces,
  parseMoves3x3,
  simulate3x3Extended,
  type Cube3x3Faces,
} from "@/lib/cubeSim3x3Extended";
import {
  calculateReconstructionTps,
  getReconstructionTemplate,
  parseReconstruction,
} from "@/lib/reconstructionUtils";
import { generate3x3WcaScrambleAsync } from "@/lib/wcaScrambles";
import type { SavedUserReconstruction, TimerSession } from "@/types/cfop";

function ReconNetSvg({ faces }: { faces: Cube3x3Faces }) {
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
  customReconstructions?: SavedUserReconstruction[];
  timerSessions?: TimerSession[];
  onSaveCustomReconstruction?: (item: SavedUserReconstruction) => void;
  onDeleteCustomReconstruction?: (id: string) => void;
  onOpenTutorial?: () => void;
}

const VideoSolveAnalyzer = dynamic(
  () => import("./video/VideoSolveAnalyzer").then((m) => m.VideoSolveAnalyzer),
  { ssr: false }
);

type ReconStudioMode = "recons" | "video";
type ReconFilterTab = "all" | "elite" | "mine";

export function ReconStudio({
  customReconstructions = [],
  timerSessions = [],
  onSaveCustomReconstruction,
  onDeleteCustomReconstruction,
  onOpenTutorial,
}: ReconStudioProps) {
  const [studioMode, setStudioMode] = useState<ReconStudioMode>("recons");
  const [filterTab, setFilterTab] = useState<ReconFilterTab>("all");
  const [selectedId, setSelectedId] = useState(ELITE_RECONSTRUCTIONS[0].id);
  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState<700 | 450 | 250>(450);
  const [copiedScramble, setCopiedScramble] = useState(false);

  // Editor Modal State
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formCuber, setFormCuber] = useState("Minha Solve");
  const [formTimeSec, setFormTimeSec] = useState("12.50");
  const [formTitle, setFormTitle] = useState("");
  const [formEvent, setFormEvent] = useState("Treino em Casa");
  const [formScramble, setFormScramble] = useState("");
  const [formSolution, setFormSolution] = useState(() =>
    getReconstructionTemplate("333")
  );
  const [formNotes, setFormNotes] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const scrambleReqRef = useRef(0);

  // Convert saved custom reconstructions + 3x3 Timer solves that have reconstructions
  const userReconList = useMemo(() => {
    const customItems = customReconstructions.map((item) =>
      buildCustomReconstruction(item, "custom")
    );
    const timerItems: EliteReconstruction[] = [];
    for (const sess of timerSessions) {
      if ((sess.scrambleType ?? "333") !== "333") continue;
      for (const solve of sess.solves) {
        if (!solve.reconstruction?.trim() || solve.penalty === "DNF") continue;
        const effectiveMs =
          solve.penalty === "+2" ? solve.timeMs + 2000 : solve.timeMs;
        const timeSec = Number((effectiveMs / 1000).toFixed(2));
        timerItems.push(
          buildCustomReconstruction(
            {
              id: `timer-${solve.id}`,
              cuber: "Meu Timer 3×3",
              timeSec,
              title: `${timeSec.toFixed(2)} s · ${sess.name}`,
              eventInfo: new Date(solve.timestamp).toLocaleDateString("pt-BR"),
              styleTag: "Timer WCA",
              keyTakeaway:
                solve.comment?.trim() ||
                "Solve reconstruída diretamente na aba Timer WCA.",
              scramble: solve.scramble,
              rawSolution: solve.reconstruction,
              createdAt: new Date(solve.timestamp).toISOString(),
            },
            "timer"
          )
        );
      }
    }
    return [...customItems, ...timerItems];
  }, [customReconstructions, timerSessions]);

  const allReconstructions = useMemo(
    () => [...userReconList, ...ELITE_RECONSTRUCTIONS],
    [userReconList]
  );

  const visibleReconstructions = useMemo(() => {
    if (filterTab === "elite") return ELITE_RECONSTRUCTIONS;
    if (filterTab === "mine") return userReconList;
    return allReconstructions;
  }, [filterTab, userReconList, allReconstructions]);

  const recon = useMemo(() => {
    return (
      visibleReconstructions.find((r) => r.id === selectedId) ??
      allReconstructions.find((r) => r.id === selectedId) ??
      visibleReconstructions[0] ??
      ELITE_RECONSTRUCTIONS[0]
    );
  }, [visibleReconstructions, allReconstructions, selectedId]);

  const reconMetricsById = useMemo(() => {
    const map = new Map<
      string,
      { stm: number; tps: number | null; segmentStm: Map<string, number> }
    >();
    for (const item of allReconstructions) {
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
  }, [allReconstructions]);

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

  const endSolved = useMemo(() => {
    const fullMoves = flatMoves.map((m) => m.token).join(" ");
    return isSolved3x3Faces(
      simulate3x3Extended(`${recon.scramble} ${fullMoves}`, "wca_white_top")
    );
  }, [recon.scramble, flatMoves]);

  const activeSegment = useMemo(() => {
    if (stepIndex === 0) return recon.segments[0];
    const currentMove = flatMoves[stepIndex - 1];
    return (
      recon.segments.find((s) => s.id === currentMove?.segmentId) ??
      recon.segments[recon.segments.length - 1]
    );
  }, [recon.segments, flatMoves, stepIndex]);

  // Live preview metrics inside Editor modal
  const editorPreview = useMemo(() => {
    const timeNum = Number(formTimeSec.replace(",", "."));
    const parsed = parseReconstruction(formSolution, "333");
    const tps = calculateReconstructionTps(parsed, timeNum);
    const hasMoves = parsed.flatMoves.length > 0 && formScramble.trim().length > 0;
    const allTokens = parsed.flatMoves.map((m) => m.token).join(" ");
    const solved = hasMoves
      ? isSolved3x3Faces(
          simulate3x3Extended(`${formScramble} ${allTokens}`, "wca_white_top")
        )
      : false;
    return {
      stm: parsed.stm,
      rotations: parsed.rotations,
      tps,
      hasMoves,
      solved,
    };
  }, [formTimeSec, formSolution, formScramble]);

  const handleCopyScramble = async () => {
    try {
      await navigator.clipboard.writeText(recon.scramble);
      setCopiedScramble(true);
      setTimeout(() => setCopiedScramble(false), 1500);
    } catch {
      // ignore
    }
  };

  const openNewModal = () => {
    setEditingId(null);
    setFormCuber("Minha Solve");
    setFormTimeSec("12.50");
    setFormTitle("");
    setFormEvent("Treino Pessoal");
    setFormScramble("");
    setFormSolution(getReconstructionTemplate("333"));
    setFormNotes("");
    setFormError(null);
    setEditorOpen(true);
  };

  const openEditModal = (targetId: string) => {
    const found = customReconstructions.find((r) => r.id === targetId);
    if (!found) return;
    setEditingId(found.id);
    setFormCuber(found.cuber);
    setFormTimeSec(found.timeSec.toFixed(2));
    setFormTitle(found.title);
    setFormEvent(found.eventInfo);
    setFormScramble(found.scramble);
    setFormSolution(found.rawSolution);
    setFormNotes(found.keyTakeaway);
    setFormError(null);
    setEditorOpen(true);
  };

  const handleGenerateWcaScramble = () => {
    const reqId = ++scrambleReqRef.current;
    void generate3x3WcaScrambleAsync().then((scr) => {
      if (scrambleReqRef.current !== reqId) return;
      setFormScramble(scr);
    });
  };

  const handleSaveEditor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveCustomReconstruction) return;
    const timeNum = Number(formTimeSec.replace(",", "."));
    if (!Number.isFinite(timeNum) || timeNum <= 0) {
      setFormError("Informe um tempo válido em segundos (ex.: 11.45).");
      return;
    }
    if (!formScramble.trim()) {
      setFormError("Cole o scramble da solve (ou clique em Gerar Scramble).");
      return;
    }
    const parsed = parseReconstruction(formSolution, "333");
    if (parsed.flatMoves.length === 0) {
      setFormError("Digite os movimentos da sua solução.");
      return;
    }

    const id = editingId ?? `my-recon-${Date.now()}`;
    const item: SavedUserReconstruction = {
      id,
      cuber: formCuber.trim() || "Minha Solve",
      timeSec: Number(timeNum.toFixed(2)),
      title:
        formTitle.trim() ||
        `${timeNum.toFixed(2).replace(".", ",")} s · ${formCuber.trim() || "Minha Solve"}`,
      eventInfo: formEvent.trim() || "Treino Pessoal",
      styleTag: editorPreview.solved ? "Cubo Resolvido ✓" : "Rascunho / Parcial",
      keyTakeaway:
        formNotes.trim() || "Reconstrução pessoal salva no CuboLab.",
      scramble: formScramble.trim(),
      rawSolution: formSolution,
      createdAt: new Date().toISOString(),
    };

    onSaveCustomReconstruction(item);
    setSelectedId(id);
    setStepIndex(0);
    setPlaying(false);
    setEditorOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Studio Mode Tabs: Elite Reconstructions vs Video Solve Analyzer */}
      <div
        role="tablist"
        aria-label="Modo do Estúdio de Reconstrução"
        className="flex flex-wrap items-center gap-2 rounded-2xl border border-zinc-800/90 bg-zinc-950/80 p-2"
      >
        <button
          type="button"
          role="tab"
          aria-selected={studioMode === "recons"}
          onClick={() => setStudioMode("recons")}
          className={`inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
            studioMode === "recons"
              ? "border-amber-400 bg-amber-400 text-zinc-950"
              : "border-transparent bg-transparent text-zinc-300 hover:bg-zinc-900 hover:text-zinc-100"
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          Reconstruções de Elite
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={studioMode === "video"}
          onClick={() => setStudioMode("video")}
          className={`inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
            studioMode === "video"
              ? "border-amber-400 bg-amber-400 text-zinc-950"
              : "border-transparent bg-transparent text-zinc-300 hover:bg-zinc-900 hover:text-zinc-100"
          }`}
        >
          <Video className="h-3.5 w-3.5" />
          Análise por Vídeo (IA + Splits)
        </button>
      </div>

      {studioMode === "video" ? (
        <VideoSolveAnalyzer timerSessions={timerSessions} />
      ) : (
      <>
      <section className="rounded-2xl border border-zinc-800/90 bg-zinc-950/80 p-5">
        {/* Top Bar: Title + Add Own Recon */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
              <Sparkles className="h-3 w-3" />
              Estudo Passo a Passo · {ELITE_RECONSTRUCTIONS.length} Recordes + Suas Solves
            </span>
            <h2 className="mt-1 text-base font-bold text-zinc-100">
              Veja como recordistas pensam ou estude suas próprias resoluções
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              Avance movimento por movimento para enxergar como a cruz se conecta aos pares sem pausas.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onSaveCustomReconstruction && (
              <button
                type="button"
                onClick={openNewModal}
                className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-zinc-950 shadow-sm transition hover:bg-amber-300"
              >
                <Plus className="h-4 w-4" />
                Adicionar Minha Solve
              </button>
            )}
            {onOpenTutorial && (
              <button
                type="button"
                onClick={onOpenTutorial}
                aria-label="Como usar o estudo de solves"
                title="Como usar o estudo de solves"
                className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-300 transition hover:border-amber-400/50 hover:text-amber-300"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                <span>Ajuda</span>
              </button>
            )}
          </div>
        </div>

        {/* Filter Pills: Todas / Recordistas / Minhas Solves */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-zinc-800/80 pt-4">
          {(
            [
              {
                id: "all" as const,
                label: `Todas (${allReconstructions.length})`,
              },
              {
                id: "elite" as const,
                label: `Recordistas (${ELITE_RECONSTRUCTIONS.length})`,
              },
              {
                id: "mine" as const,
                label: `Minhas Solves (${userReconList.length})`,
              },
            ] as const
          ).map((tab) => {
            const active = filterTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterTab(tab.id)}
                className={`min-h-11 lg:min-h-8 cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                  active
                    ? "border-amber-400/70 bg-amber-400/15 text-amber-200"
                    : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Empty state when filtering "Minhas Solves" with 0 items */}
        {filterTab === "mine" && userReconList.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/40 p-6 text-center">
            <p className="text-sm font-semibold text-zinc-200">
              Você ainda não cadastrou nenhuma reconstrução própria.
            </p>
            <p className="mt-1 text-xs text-zinc-400">
              Clique em <strong>Adicionar Minha Solve</strong> acima (ou salve uma reconstrução em qualquer tempo 3×3 lá no Timer WCA).
            </p>
          </div>
        ) : (
          <>
            {/* Reconstructions Selector Strip */}
            <div className="mt-3 grid gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {visibleReconstructions.map((r) => {
                const active = r.id === recon.id;
                const metrics = reconMetricsById.get(r.id);
                const displayStm = metrics?.stm ?? r.stm;
                const displayTps =
                  metrics && metrics.tps !== null ? metrics.tps.toFixed(2) : "—";
                const isMine = r.sourceType === "custom" || r.sourceType === "timer";

                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(r.id);
                      setStepIndex(0);
                      setPlaying(false);
                    }}
                    className={`flex min-h-11 cursor-pointer flex-col justify-between rounded-xl border px-3 py-2.5 text-left transition ${
                      active
                        ? "border-amber-400 bg-amber-400 text-zinc-950"
                        : "border-zinc-800 bg-zinc-900/80 text-zinc-300 hover:border-zinc-700"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="truncate text-xs font-extrabold">
                        {r.cuber}
                      </span>
                      {isMine && (
                        <span
                          className={`inline-flex shrink-0 items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            active
                              ? "bg-zinc-950/15 text-zinc-900"
                              : "bg-emerald-500/15 text-emerald-300"
                          }`}
                        >
                          <User className="h-2.5 w-2.5" />
                          Minha
                        </span>
                      )}
                    </div>
                    <div
                      className={`mt-1 font-mono text-[11px] tabular-nums ${
                        active ? "text-zinc-900 font-semibold" : "text-zinc-400"
                      }`}
                    >
                      {r.timeSec.toFixed(2)}s · {displayStm} movs · {displayTps} TPS
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Solve Summary & Scramble Bar */}
            <div className="mt-4 rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-amber-300">
                    {recon.title}
                  </span>
                  <span className="text-xs text-zinc-400">
                    {recon.eventInfo} · {recon.styleTag}
                  </span>
                  {endSolved ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" />
                      Solução verificada
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-400/10 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                      Parcial / Em edição
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {recon.isCustom && onSaveCustomReconstruction && (
                    <button
                      type="button"
                      onClick={() => openEditModal(recon.id)}
                      className="inline-flex min-h-11 lg:min-h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:border-amber-400/60"
                    >
                      <Edit3 className="h-3.5 w-3.5 text-amber-400" />
                      Editar
                    </button>
                  )}
                  {recon.isCustom && onDeleteCustomReconstruction && (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteCustomReconstruction(recon.id);
                        setSelectedId(ELITE_RECONSTRUCTIONS[0].id);
                        setStepIndex(0);
                      }}
                      className="inline-flex min-h-11 lg:min-h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:border-rose-400/60"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Excluir
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleCopyScramble}
                    className="inline-flex min-h-11 lg:min-h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:border-amber-400/60"
                  >
                    {copiedScramble ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                        Scramble Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-amber-400" />
                        Copiar Scramble
                      </>
                    )}
                  </button>
                </div>
              </div>
              <div className="mt-2 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-xs text-amber-200">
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
                    className="inline-flex min-h-11 min-w-11 lg:min-h-9 lg:min-w-9 cursor-pointer items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 p-2 text-zinc-300 hover:text-white"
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
                    className="inline-flex min-h-11 min-w-11 lg:min-h-9 lg:min-w-9 cursor-pointer items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 p-2 text-zinc-300 hover:text-white"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (stepIndex >= flatMoves.length) setStepIndex(0);
                      setPlaying((p) => !p);
                    }}
                    className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-400 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-emerald-300"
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
                    className="inline-flex min-h-11 min-w-11 lg:min-h-9 lg:min-w-9 cursor-pointer items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 p-2 text-zinc-300 hover:text-white"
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
                    className="inline-flex min-h-11 min-w-11 lg:min-h-9 lg:min-w-9 cursor-pointer items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 p-2 text-zinc-300 hover:text-white"
                  >
                    <SkipForward className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex items-center justify-between text-xs text-zinc-400">
                  <span className="font-mono tabular-nums">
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
                        className={`min-h-9 cursor-pointer rounded px-2.5 py-1 font-mono text-[11px] ${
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
                    Etapas da Solução (toque em qualquer movimento para ver o cubo)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setPlaying(false);
                      setStepIndex(0);
                    }}
                    className="min-h-9 cursor-pointer px-2 text-xs text-amber-300 hover:underline"
                  >
                    <RotateCcw className="mr-1 inline h-3 w-3" />
                    Voltar ao início
                  </button>
                </div>

                <div className="space-y-2.5">
                  {recon.segments.map((seg) => {
                    const segMoves = flatMoves.filter(
                      (m) => m.segmentId === seg.id
                    );
                    const isActiveSeg =
                      activeSegment?.id === seg.id && stepIndex > 0;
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
                          <span className="font-mono text-[10px] tabular-nums text-zinc-400">
                            {segStm} movs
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
                                className={`min-h-9 min-w-9 cursor-pointer rounded-md border px-2 py-1 font-mono text-xs font-bold transition ${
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
          </>
        )}
      </section>

      {/* Modal: Create / Edit User Reconstruction */}
      {editorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Adicionar ou editar minha reconstrução"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setEditorOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-zinc-800 bg-[#111115] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-zinc-800 pb-3.5">
              <div>
                <h3 className="text-base font-bold text-zinc-100">
                  {editingId
                    ? "Editar Minha Reconstrução"
                    : "Adicionar Minha Reconstrução"}
                </h3>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Escreva cada etapa em uma linha usando{" "}
                  <code className="text-amber-300">{"// nome da etapa"}</code>{" "}
                  (ex.:{" "}
                  <code className="text-zinc-300">{"R U R' // 1º par"}</code>).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="Fechar janela"
                className="inline-flex min-h-11 min-w-11 lg:min-h-9 lg:min-w-9 cursor-pointer items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditor} className="mt-4 space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-300">
                    Autor / Cubista
                  </label>
                  <input
                    type="text"
                    value={formCuber}
                    onChange={(e) => setFormCuber(e.target.value)}
                    placeholder="Ex.: Meu PB"
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-base lg:text-sm text-zinc-100 focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-300">
                    Tempo (segundos)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={formTimeSec}
                    onChange={(e) => setFormTimeSec(e.target.value)}
                    placeholder="11.42"
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-base lg:text-sm text-amber-200 focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-300">
                    Ocasião / Sessão
                  </label>
                  <input
                    type="text"
                    value={formEvent}
                    onChange={(e) => setFormEvent(e.target.value)}
                    placeholder="Ex.: PB Single em Casa"
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-base lg:text-sm text-zinc-100 focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-300">
                  Título curto (opcional)
                </label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Ex.: 11,42 s · Meu novo recorde com PLL Skip"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-base lg:text-sm text-zinc-100 focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-zinc-300">
                    Scramble (embaralhamento 3×3)
                  </label>
                  <button
                    type="button"
                    onClick={handleGenerateWcaScramble}
                    className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs font-semibold text-amber-300 hover:border-amber-400/60"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Gerar Scramble WCA
                  </button>
                </div>
                <input
                  type="text"
                  value={formScramble}
                  onChange={(e) => setFormScramble(e.target.value)}
                  placeholder="Ex.: R U R' U' F2 D L2 B2 ..."
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-base lg:text-sm text-amber-200 focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-zinc-300">
                    Solução passo a passo
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setFormSolution(getReconstructionTemplate("333"))
                    }
                    className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs font-semibold text-zinc-300 hover:text-white"
                  >
                    Inserir modelo CFOP
                  </button>
                </div>
                <textarea
                  rows={8}
                  value={formSolution}
                  onChange={(e) => setFormSolution(e.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 p-3 font-mono text-base lg:text-sm leading-relaxed text-zinc-100 focus:border-amber-400 focus:outline-none"
                />
              </div>

              {/* Live Mathematical Verification & TPS Preview */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-950/90 px-3.5 py-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
                  <span className="text-zinc-300">
                    Movimentos: <strong className="text-zinc-100">{editorPreview.stm} STM</strong>
                  </span>
                  <span className="text-zinc-400">
                    Rotações: {editorPreview.rotations}
                  </span>
                  <span className="text-amber-300">
                    Ritmo:{" "}
                    <strong>
                      {editorPreview.tps !== null
                        ? `${editorPreview.tps.toFixed(2)} TPS`
                        : "—"}
                    </strong>
                  </span>
                </div>
                {editorPreview.hasMoves && (
                  <span
                    className={`inline-flex items-center gap-1 font-semibold ${
                      editorPreview.solved
                        ? "text-emerald-400"
                        : "text-amber-300"
                    }`}
                  >
                    {editorPreview.solved ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Cubo termina 100% montado!
                      </>
                    ) : (
                      <>
                        <AlertCircle className="h-3.5 w-3.5" />
                        Ainda não fecha o cubo (pode salvar como rascunho)
                      </>
                    )}
                  </span>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-300">
                  O que aprendi nesta solve (opcional)
                </label>
                <input
                  type="text"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="Ex.: Achei XCross fácil, mas travei antes da OLL."
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-base lg:text-sm text-zinc-100 focus:border-amber-400 focus:outline-none"
                />
              </div>

              {formError && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2 text-xs font-semibold text-rose-200">
                  {formError}
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-2 border-t border-zinc-800 pt-4">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="min-h-11 lg:min-h-9 cursor-pointer rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2 text-xs font-semibold text-zinc-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="min-h-11 lg:min-h-9 cursor-pointer rounded-xl bg-amber-400 px-5 py-2 text-xs font-bold text-zinc-950 hover:bg-amber-300"
                >
                  Salvar Reconstrução
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      </>
      )}
    </div>
  );
}
