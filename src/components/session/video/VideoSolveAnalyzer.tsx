"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Camera,
  Check,
  CheckCircle2,
  ExternalLink,
  Flag,
  HardDrive,
  Link2,
  Loader2,
  Play,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Upload,
  Video,
} from "lucide-react";
import {
  buildCubeDbUrl,
  getReconstructionTemplate,
} from "@/lib/reconstructionUtils";
import {
  blobToBase64,
  computeVideoPhaseMetrics,
  createEmptyPhasesForPuzzle,
  deleteVideoBlob,
  extractSolveKeyframes,
  extractYouTubeVideoId,
  formatBytesPtBr,
  formatSecMs,
  getPhasePresetsForPuzzle,
  getPuzzleLabel,
  loadVideoAnalyses,
  loadVideoBlob,
  normalizeYouTubeUrl,
  PUZZLE_OPTIONS,
  saveVideoAnalyses,
  saveVideoBlob,
} from "@/lib/videoAnalysisUtils";
import { getScrambleTypeMeta } from "@/lib/wcaEvents";
import type { PuzzleKind, TimerSession } from "@/types/cfop";
import type {
  VideoAiReport,
  VideoAnalysisApiRequest,
  VideoAnalysisApiResponse,
  VideoPhaseMark,
  VideoSolveAnalysis,
} from "@/types/videoAnalysis";
import { VideoComparisonPanel } from "./VideoComparisonPanel";
import {
  VideoPlayerStage,
  type VideoPlayerStageHandle,
} from "./VideoPlayerStage";

// Vercel Serverless Functions limit request bodies to 4.5 MB.
// Base64 inflates binary size by ~33% (4/3), so 3.0 MB raw ≈ 4.0 MB JSON.
const INLINE_VIDEO_LIMIT_BYTES = 3.0 * 1024 * 1024;
const MAX_JSON_PAYLOAD_BYTES = 4.2 * 1024 * 1024;

function getUtf8ByteLength(text: string): number {
  if (typeof TextEncoder !== "undefined") {
    return new TextEncoder().encode(text).length;
  }
  return text.length;
}

function trimKeyframesToFit(
  reqPayload: VideoAnalysisApiRequest,
  maxBytes: number
): string {
  let serialized = JSON.stringify(reqPayload);
  if (
    getUtf8ByteLength(serialized) <= maxBytes ||
    !reqPayload.keyframes ||
    reqPayload.keyframes.length <= 4
  ) {
    return serialized;
  }

  let frames = reqPayload.keyframes;
  while (frames.length > 4 && getUtf8ByteLength(serialized) > maxBytes) {
    const nextCount = Math.max(4, Math.floor(frames.length * 0.75));
    const sampled = [];
    for (let i = 0; i < nextCount; i++) {
      const idx = Math.round((i * (frames.length - 1)) / (nextCount - 1));
      sampled.push(frames[idx]);
    }
    frames = sampled;
    serialized = JSON.stringify({ ...reqPayload, keyframes: frames });
  }
  return serialized;
}

interface VideoSolveAnalyzerProps {
  timerSessions: TimerSession[];
}

function getNowMs(): number {
  return Date.now();
}

function createDraftAnalysis(puzzle: PuzzleKind = "333"): VideoSolveAnalysis {
  const now = getNowMs();
  return {
    id: `vid-${now}`,
    title: "Nova análise por vídeo",
    puzzle,
    sourceKind: "file",
    scramble: "",
    solveStartSec: 0,
    solveEndSec: 0,
    totalTimeMs: 0,
    phases: createEmptyPhasesForPuzzle(puzzle),
    reconstructionText: getReconstructionTemplate(puzzle),
    hasLocalVideoBlob: false,
    createdAt: now,
    updatedAt: now,
  };
}

const PAUSE_KIND_LABEL: Record<string, string> = {
  pause: "Pausa",
  lockup: "Lockup",
  rotation: "Rotação",
  regrip: "Regrip",
};

export function VideoSolveAnalyzer({
  timerSessions,
}: VideoSolveAnalyzerProps) {
  const playerRef = useRef<VideoPlayerStageHandle | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const localBlobRef = useRef<Blob | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  const [savedAnalyses, setSavedAnalyses] = useState<VideoSolveAnalysis[]>([]);
  const [analysis, setAnalysis] = useState<VideoSolveAnalysis>(() =>
    createDraftAnalysis("333")
  );
  const [localVideoUrl, setLocalVideoUrl] = useState<string | null>(null);
  const [youtubeInput, setYoutubeInput] = useState("");
  const [recorderOpen, setRecorderOpen] = useState(false);
  const [cacheVideoLocally, setCacheVideoLocally] = useState(true);

  const [currentSec, setCurrentSec] = useState(0);
  const [activePhaseIdx, setActivePhaseIdx] = useState(0);

  const [analyzingAi, setAnalyzingAi] = useState(false);
  const [aiStatusText, setAiStatusText] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    kind: "ok" | "err" | "warn";
    text: string;
  } | null>(null);

  const showFeedback = (kind: "ok" | "err" | "warn", text: string) => {
    setFeedback({ kind, text });
  };

  // Cleanup object URL on unmount
  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
  }, []);

  // Load saved analyses from IndexedDB (async callback, React 19 ESLint clean)
  useEffect(() => {
    let cancelled = false;
    void loadVideoAnalyses().then((items) => {
      if (cancelled) return;
      setSavedAnalyses(items.sort((a, b) => b.updatedAt - a.updatedAt));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const setObjectUrlFromBlob = (blob: Blob | null) => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    localBlobRef.current = blob;
    if (blob) {
      const nextUrl = URL.createObjectURL(blob);
      objectUrlRef.current = nextUrl;
      setLocalVideoUrl(nextUrl);
    } else {
      setLocalVideoUrl(null);
    }
  };

  const recentTimerSolves = useMemo(() => {
    const rows: {
      id: string;
      sessionName: string;
      timeMs: number;
      scramble: string;
      timestamp: number;
    }[] = [];
    for (const sess of timerSessions) {
      const meta = getScrambleTypeMeta(sess.scrambleType);
      if (meta.puzzle !== analysis.puzzle) continue;
      for (const s of sess.solves) {
        if (s.penalty === "DNF") continue;
        const eff = s.penalty === "+2" ? s.timeMs + 2000 : s.timeMs;
        rows.push({
          id: s.id,
          sessionName: sess.name,
          timeMs: eff,
          scramble: s.scramble,
          timestamp: s.timestamp,
        });
      }
    }
    return rows.sort((a, b) => b.timestamp - a.timestamp).slice(0, 30);
  }, [timerSessions, analysis.puzzle]);

  const metrics = useMemo(
    () => computeVideoPhaseMetrics(analysis),
    [analysis]
  );

  const totalCachedBytes = useMemo(
    () =>
      savedAnalyses.reduce(
        (sum, item) =>
          sum + (item.hasLocalVideoBlob ? (item.localVideoSizeBytes ?? 0) : 0),
        0
      ),
    [savedAnalyses]
  );

  const handleChangePuzzle = (nextPuzzle: PuzzleKind) => {
    setActivePhaseIdx(0);
    setAnalysis((prev) => ({
      ...prev,
      puzzle: nextPuzzle,
      linkedSolveId: undefined,
      phases: createEmptyPhasesForPuzzle(nextPuzzle),
      reconstructionText: prev.reconstructionText.trim()
        ? prev.reconstructionText
        : getReconstructionTemplate(nextPuzzle),
      updatedAt: Date.now(),
    }));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setRecorderOpen(false);
    setObjectUrlFromBlob(file);
    const cleanName = file.name.replace(/\.[^.]+$/, "");
    setAnalysis((prev) => ({
      ...prev,
      title:
        prev.title === "Nova análise por vídeo" ? cleanName : prev.title,
      sourceKind: "file",
      youtubeUrl: undefined,
      youtubeVideoId: undefined,
      localVideoSizeBytes: file.size,
      updatedAt: Date.now(),
    }));
    showFeedback(
      "ok",
      `Vídeo carregado (${formatBytesPtBr(file.size)}). Marque início/fim ou use a análise com IA.`
    );
  };

  const handleRecordingComplete = (blob: Blob) => {
    setRecorderOpen(false);
    setObjectUrlFromBlob(blob);
    setAnalysis((prev) => ({
      ...prev,
      title:
        prev.title === "Nova análise por vídeo"
          ? `Gravação ${new Date().toLocaleDateString("pt-BR")}`
          : prev.title,
      sourceKind: "recording",
      youtubeUrl: undefined,
      youtubeVideoId: undefined,
      localVideoSizeBytes: blob.size,
      updatedAt: Date.now(),
    }));
    showFeedback(
      "ok",
      `Gravação finalizada (${formatBytesPtBr(blob.size)}) e pronta para análise!`
    );
  };

  const handleLoadYouTube = () => {
    const id = extractYouTubeVideoId(youtubeInput);
    if (!id) {
      showFeedback(
        "err",
        "Link inválido. Cole uma URL do YouTube (watch?v=, youtu.be/ ou shorts/)."
      );
      return;
    }
    setRecorderOpen(false);
    setObjectUrlFromBlob(null);
    const normalized = normalizeYouTubeUrl(id);
    setAnalysis((prev) => ({
      ...prev,
      sourceKind: "youtube",
      youtubeUrl: normalized,
      youtubeVideoId: id,
      hasLocalVideoBlob: false,
      localVideoSizeBytes: undefined,
      updatedAt: Date.now(),
    }));
    showFeedback(
      "ok",
      "Vídeo do YouTube carregado! Use a câmera lenta abaixo ou analise com IA."
    );
  };

  const handleLinkTimerSolve = (solveId: string) => {
    if (!solveId) {
      setAnalysis((prev) => ({ ...prev, linkedSolveId: undefined }));
      return;
    }
    const found = recentTimerSolves.find((s) => s.id === solveId);
    if (!found) return;
    setAnalysis((prev) => ({
      ...prev,
      linkedSolveId: found.id,
      scramble: found.scramble,
      totalTimeMs: found.timeMs,
      title:
        prev.title === "Nova análise por vídeo"
          ? `${formatSecMs(found.timeMs / 1000)} · ${found.sessionName}`
          : prev.title,
      updatedAt: Date.now(),
    }));
    showFeedback(
      "ok",
      `Solve vinculada (${formatSecMs(found.timeMs / 1000)}). Scramble preenchido!`
    );
  };

  const markSolveStart = () => {
    const t = Number((playerRef.current?.getCurrentTime() ?? currentSec).toFixed(2));
    setAnalysis((prev) => ({
      ...prev,
      solveStartSec: t,
      solveEndSec: prev.solveEndSec > t ? prev.solveEndSec : t,
      phases: prev.phases.map((ph, idx) =>
        idx === 0 ? { ...ph, startSec: t, endSec: Math.max(t, ph.endSec) } : ph
      ),
      updatedAt: Date.now(),
    }));
    setActivePhaseIdx(0);
  };

  const markSolveEnd = () => {
    const t = Number((playerRef.current?.getCurrentTime() ?? currentSec).toFixed(2));
    setAnalysis((prev) => {
      const start = prev.solveStartSec <= t ? prev.solveStartSec : t;
      const lastIdx = prev.phases.length - 1;
      const phases = prev.phases.map((ph, idx) =>
        idx === lastIdx && ph.startSec > 0 && ph.endSec === 0
          ? { ...ph, endSec: t }
          : ph
      );
      return {
        ...prev,
        solveStartSec: start,
        solveEndSec: t,
        totalTimeMs: Math.round(Math.max(0, t - start) * 1000),
        phases,
        updatedAt: Date.now(),
      };
    });
  };

  const markCurrentPhaseEnd = () => {
    const t = Number((playerRef.current?.getCurrentTime() ?? currentSec).toFixed(2));
    setAnalysis((prev) => {
      const idx = Math.min(activePhaseIdx, prev.phases.length - 1);
      const phases = prev.phases.map((ph, i) => {
        if (i === idx) {
          const st =
            ph.startSec > 0
              ? ph.startSec
              : idx === 0
                ? prev.solveStartSec
                : prev.phases[idx - 1].endSec || prev.solveStartSec;
          return { ...ph, startSec: st, endSec: Math.max(st, t) };
        }
        if (i === idx + 1) {
          return { ...ph, startSec: t, endSec: Math.max(t, ph.endSec) };
        }
        return ph;
      });
      const isLast = idx === prev.phases.length - 1;
      const solveEndSec = isLast ? Math.max(prev.solveStartSec, t) : prev.solveEndSec;
      return {
        ...prev,
        phases,
        solveEndSec,
        totalTimeMs:
          isLast && solveEndSec > prev.solveStartSec
            ? Math.round((solveEndSec - prev.solveStartSec) * 1000)
            : prev.totalTimeMs,
        updatedAt: Date.now(),
      };
    });
    setActivePhaseIdx((prev) => Math.min(prev + 1, analysis.phases.length - 1));
  };

  const updatePhaseField = (
    idx: number,
    patch: Partial<VideoPhaseMark>
  ) => {
    setAnalysis((prev) => ({
      ...prev,
      phases: prev.phases.map((ph, i) => (i === idx ? { ...ph, ...patch } : ph)),
      updatedAt: Date.now(),
    }));
  };

  const handleSaveAnalysis = async () => {
    const now = getNowMs();
    let hasBlob = analysis.hasLocalVideoBlob;
    let blobSize = analysis.localVideoSizeBytes;

    if (analysis.sourceKind !== "youtube" && localBlobRef.current && cacheVideoLocally) {
      const savedBlob = await saveVideoBlob(analysis.id, localBlobRef.current);
      if (savedBlob) {
        hasBlob = true;
        blobSize = localBlobRef.current.size;
      }
    }

    const updated: VideoSolveAnalysis = {
      ...analysis,
      hasLocalVideoBlob: hasBlob,
      localVideoSizeBytes: blobSize,
      updatedAt: now,
    };

    const nextList = [
      updated,
      ...savedAnalyses.filter((item) => item.id !== updated.id),
    ].sort((a, b) => b.updatedAt - a.updatedAt);

    const ok = await saveVideoAnalyses(nextList);
    if (ok) {
      setAnalysis(updated);
      setSavedAnalyses(nextList);
      showFeedback("ok", "Análise salva no dispositivo (IndexedDB).");
    } else {
      showFeedback("err", "Não foi possível salvar a análise no armazenamento local.");
    }
  };

  const handleLoadSaved = async (item: VideoSolveAnalysis) => {
    setRecorderOpen(false);
    setAnalysis(item);
    setActivePhaseIdx(0);
    setYoutubeInput(item.youtubeUrl ?? "");
    if (item.sourceKind === "youtube") {
      setObjectUrlFromBlob(null);
      return;
    }
    if (item.hasLocalVideoBlob) {
      const blob = await loadVideoBlob(item.id);
      if (blob) {
        setObjectUrlFromBlob(blob);
        showFeedback("ok", `Análise e vídeo carregados (${formatBytesPtBr(blob.size)}).`);
      } else {
        setObjectUrlFromBlob(null);
        showFeedback("warn", "Relatório carregado, mas o arquivo de vídeo não está mais no cache.");
      }
    } else {
      setObjectUrlFromBlob(null);
      showFeedback("ok", "Relatório carregado (vídeo liberado para economizar espaço).");
    }
  };

  const handleReleaseVideoBlob = async (item: VideoSolveAnalysis) => {
    await deleteVideoBlob(item.id);
    const nextList = savedAnalyses.map((row) =>
      row.id === item.id
        ? { ...row, hasLocalVideoBlob: false, localVideoSizeBytes: undefined }
        : row
    );
    await saveVideoAnalyses(nextList);
    setSavedAnalyses(nextList);
    if (analysis.id === item.id) {
      setAnalysis((prev) => ({
        ...prev,
        hasLocalVideoBlob: false,
        localVideoSizeBytes: undefined,
      }));
    }
    showFeedback("ok", "Vídeo local removido do cache; relatório e splits mantidos!");
  };

  const handleDeleteSaved = async (id: string) => {
    await deleteVideoBlob(id);
    const nextList = savedAnalyses.filter((row) => row.id !== id);
    await saveVideoAnalyses(nextList);
    setSavedAnalyses(nextList);
    if (analysis.id === id) {
      setObjectUrlFromBlob(null);
      setAnalysis(createDraftAnalysis(analysis.puzzle));
    }
    showFeedback("ok", "Análise excluída.");
  };

  const handleAnalyzeWithAi = async () => {
    setFeedback(null);
    setAnalyzingAi(true);
    setAiStatusText("Preparando mídia para análise...");

    try {
      const phasePresets = getPhasePresetsForPuzzle(analysis.puzzle);
      let reqPayload: VideoAnalysisApiRequest;

      if (analysis.sourceKind === "youtube") {
        if (!analysis.youtubeUrl) {
          throw new Error("Carregue um link público do YouTube antes de analisar.");
        }
        setAiStatusText("Enviando link público do YouTube ao Gemini...");
        reqPayload = {
          mode: "youtube",
          puzzle: analysis.puzzle,
          puzzleLabel: getPuzzleLabel(analysis.puzzle),
          phasePresets,
          scramble: analysis.scramble,
          solveStartSec: analysis.solveStartSec,
          solveEndSec: analysis.solveEndSec,
          youtubeUrl: analysis.youtubeUrl,
        };
      } else {
        const blob = localBlobRef.current;
        if (!blob) {
          throw new Error("Importe ou grave um vídeo antes de rodar a análise por IA.");
        }
        if (blob.size <= INLINE_VIDEO_LIMIT_BYTES) {
          setAiStatusText("Convertendo vídeo compacto para análise direta...");
          const base64 = await blobToBase64(blob);
          reqPayload = {
            mode: "inline_video",
            puzzle: analysis.puzzle,
            puzzleLabel: getPuzzleLabel(analysis.puzzle),
            phasePresets,
            scramble: analysis.scramble,
            solveStartSec: analysis.solveStartSec,
            solveEndSec: analysis.solveEndSec,
            videoBase64: base64,
            videoMimeType: blob.type || "video/mp4",
          };
        } else {
          const videoEl = playerRef.current?.getVideoElement();
          if (!videoEl) {
            throw new Error("Player de vídeo não está pronto para extrair quadros.");
          }
          setAiStatusText(
            `Vídeo grande (${formatBytesPtBr(blob.size)}): extraindo quadros-chave da solve...`
          );
          const keyframes = await extractSolveKeyframes(
            videoEl,
            analysis.solveStartSec,
            analysis.solveEndSec,
            24
          );
          reqPayload = {
            mode: "keyframes",
            puzzle: analysis.puzzle,
            puzzleLabel: getPuzzleLabel(analysis.puzzle),
            phasePresets,
            scramble: analysis.scramble,
            solveStartSec: analysis.solveStartSec,
            solveEndSec: analysis.solveEndSec,
            keyframes,
          };
        }
      }

      let serializedBody = "";
      if (reqPayload.mode === "inline_video") {
        serializedBody = JSON.stringify(reqPayload);
        if (getUtf8ByteLength(serializedBody) > MAX_JSON_PAYLOAD_BYTES) {
          const videoEl = playerRef.current?.getVideoElement();
          if (videoEl) {
            setAiStatusText(
              "Vídeo acima do limite de envio direto: extraindo quadros-chave da solve..."
            );
            const keyframes = await extractSolveKeyframes(
              videoEl,
              analysis.solveStartSec,
              analysis.solveEndSec,
              24
            );
            reqPayload = {
              mode: "keyframes",
              puzzle: analysis.puzzle,
              puzzleLabel: getPuzzleLabel(analysis.puzzle),
              phasePresets,
              scramble: analysis.scramble,
              solveStartSec: analysis.solveStartSec,
              solveEndSec: analysis.solveEndSec,
              keyframes,
            };
            serializedBody = trimKeyframesToFit(
              reqPayload,
              MAX_JSON_PAYLOAD_BYTES
            );
          } else {
            throw new Error(
              "O vídeo ultrapassou o limite de envio direto da Vercel (4,5 MB). Aguarde o player carregar para extrair quadros-chave."
            );
          }
        }
      } else if (reqPayload.mode === "keyframes") {
        serializedBody = trimKeyframesToFit(
          reqPayload,
          MAX_JSON_PAYLOAD_BYTES
        );
      } else {
        serializedBody = JSON.stringify(reqPayload);
      }

      if (getUtf8ByteLength(serializedBody) > MAX_JSON_PAYLOAD_BYTES) {
        throw new Error(
          "O conteúdo extraído do vídeo ainda excedeu o limite de envio (4,5 MB). Marque um trecho menor da solve e tente novamente."
        );
      }

      setAiStatusText("Aguardando diagnóstico do Gemini...");
      const res = await fetch("/api/video-analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: serializedBody,
      });

      const rawText = await res.text();
      let data: VideoAnalysisApiResponse | { error?: string } | null = null;
      if (rawText) {
        try {
          data = JSON.parse(rawText) as
            | VideoAnalysisApiResponse
            | { error?: string };
        } catch {
          data = null;
        }
      }

      if (!res.ok) {
        if (res.status === 413) {
          throw new Error(
            "O arquivo enviado excedeu o limite do servidor (4,5 MB). Marque início/fim da solve ou envie um clipe mais leve."
          );
        }
        throw new Error(
          data && "error" in data && data.error
            ? data.error
            : `Falha na análise (HTTP ${res.status}).`
        );
      }

      if (!data || !("phases" in data)) {
        throw new Error(
          "O servidor retornou uma resposta inesperada. Tente novamente em instantes."
        );
      }

      const ai = data;
      const highlights: Record<string, string> = {};
      const nextPhases: VideoPhaseMark[] = ai.phases.map((p, idx) => {
        if (p.highlight) highlights[p.key] = p.highlight;
        return {
          id: `${p.key}-${idx}`,
          key: p.key,
          label: p.label,
          startSec: p.startSec,
          endSec: p.endSec,
          notes: p.highlight,
        };
      });

      const report: VideoAiReport = {
        analyzedAt: getNowMs(),
        model: ai.model,
        confidence: ai.confidence,
        summary: ai.summary,
        primaryBottleneck: ai.primaryBottleneck,
        strengths: ai.strengths,
        improvements: ai.improvements,
        pauses: ai.pauses,
        suggestedReconstruction: ai.suggestedReconstruction || undefined,
        phaseHighlights: highlights,
      };

      setAnalysis((prev) => ({
        ...prev,
        solveStartSec: ai.solveStartSec,
        solveEndSec: ai.solveEndSec,
        totalTimeMs:
          ai.solveEndSec > ai.solveStartSec
            ? Math.round((ai.solveEndSec - ai.solveStartSec) * 1000)
            : prev.totalTimeMs,
        phases: nextPhases,
        aiReport: report,
        updatedAt: Date.now(),
      }));

      showFeedback(
        "ok",
        `Análise por IA concluída (confiança: ${ai.confidence}). Revise e ajuste os splits se necessário!`
      );
    } catch (err) {
      showFeedback(
        "err",
        err instanceof Error ? err.message : "Erro ao analisar vídeo com IA."
      );
    } finally {
      setAnalyzingAi(false);
      setAiStatusText(null);
    }
  };

  const cubeDbUrl = useMemo(() => {
    if (!analysis.reconstructionText.trim()) return null;
    return buildCubeDbUrl({
      puzzle: analysis.puzzle,
      scramble: analysis.scramble,
      reconstruction: analysis.reconstructionText,
      timeSec: metrics.effectiveTotalSec,
      title: analysis.title,
    });
  }, [analysis, metrics.effectiveTotalSec]);

  return (
    <div className="space-y-4">
      {/* Top Toolbar: Puzzle + Video Inputs + Timer Solve Link */}
      <section className="space-y-3 rounded-2xl border border-zinc-800/90 bg-zinc-950/80 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-zinc-100">
              Estúdio de Análise por Vídeo (Local + IA Gemini)
            </h3>
            <p className="text-xs text-zinc-400">
              Assista em câmera lenta, marque cada etapa, peça diagnóstico por IA e compare com seus PBs e recordistas.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setObjectUrlFromBlob(null);
                setYoutubeInput("");
                setActivePhaseIdx(0);
                setAnalysis(createDraftAnalysis(analysis.puzzle));
                setFeedback(null);
              }}
              className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-xs font-semibold text-zinc-200 hover:border-zinc-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Nova
            </button>
            <button
              type="button"
              onClick={() => void handleSaveAnalysis()}
              className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 text-xs font-bold text-zinc-950 hover:bg-amber-300"
            >
              <Save className="h-3.5 w-3.5" />
              Salvar Análise
            </button>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-12">
          <div className="md:col-span-5">
            <label className="mb-1 block text-[11px] font-semibold text-zinc-400">
              Título da análise
            </label>
            <input
              type="text"
              value={analysis.title}
              onChange={(e) =>
                setAnalysis((prev) => ({ ...prev, title: e.target.value }))
              }
              placeholder="Ex.: Meu PB 10,42s no 3×3"
              className="min-h-11 lg:min-h-9 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-base lg:text-sm text-zinc-100 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <label className="mb-1 block text-[11px] font-semibold text-zinc-400">
              Modalidade (Puzzle)
            </label>
            <select
              value={analysis.puzzle}
              onChange={(e) =>
                handleChangePuzzle(e.target.value as PuzzleKind)
              }
              className="min-h-11 lg:min-h-9 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-base lg:text-sm text-zinc-100 focus:border-amber-400 focus:outline-none"
            >
              {PUZZLE_OPTIONS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4">
            <label className="mb-1 block text-[11px] font-semibold text-zinc-400">
              Vincular solve do Timer (opcional)
            </label>
            <select
              value={analysis.linkedSolveId ?? ""}
              onChange={(e) => handleLinkTimerSolve(e.target.value)}
              className="min-h-11 lg:min-h-9 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-base lg:text-sm text-zinc-100 focus:border-amber-400 focus:outline-none"
            >
              <option value="">Selecionar solve recente...</option>
              {recentTimerSolves.map((s) => (
                <option key={s.id} value={s.id}>
                  {formatSecMs(s.timeMs / 1000)} · {s.sessionName}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Source Buttons + YouTube URL */}
        <div className="flex flex-wrap items-center gap-2 border-t border-zinc-800/80 pt-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="video/*"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-xs font-semibold text-zinc-100 hover:border-amber-400/60"
          >
            <Upload className="h-3.5 w-3.5 text-amber-400" />
            Importar Vídeo
          </button>

          <button
            type="button"
            onClick={() => setRecorderOpen((v) => !v)}
            className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-xs font-semibold text-zinc-100 hover:border-amber-400/60"
          >
            <Camera className="h-3.5 w-3.5 text-rose-400" />
            Gravar Câmera
          </button>

          <div className="flex basis-full min-w-0 items-center gap-1.5 sm:basis-auto sm:min-w-[240px] sm:flex-1">
            <div className="relative min-w-0 flex-1">
              <Video className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-rose-400" />
              <input
                type="url"
                value={youtubeInput}
                onChange={(e) => setYoutubeInput(e.target.value)}
                placeholder="Link público do YouTube..."
                className="min-h-11 lg:min-h-9 w-full rounded-xl border border-zinc-800 bg-zinc-900 pr-3 pl-9 text-base lg:text-sm text-zinc-100 focus:border-amber-400 focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={handleLoadYouTube}
              className="inline-flex min-h-11 lg:min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-xs font-semibold text-zinc-100 hover:border-rose-400/60"
            >
              <Link2 className="h-3.5 w-3.5" />
              Carregar
            </button>
          </div>
        </div>

        {/* Optional Scramble Field */}
        <div>
          <input
            type="text"
            value={analysis.scramble}
            onChange={(e) =>
              setAnalysis((prev) => ({ ...prev, scramble: e.target.value }))
            }
            placeholder="Scramble opcional (para IA e CubeDB)..."
            className="min-h-11 lg:min-h-9 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 font-mono text-base lg:text-xs text-amber-200 focus:border-amber-400 focus:outline-none"
          />
        </div>

        {feedback && (
          <div
            role="status"
            className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${
              feedback.kind === "ok"
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
                : feedback.kind === "warn"
                  ? "border-amber-400/40 bg-amber-400/10 text-amber-100"
                  : "border-rose-500/40 bg-rose-500/15 text-rose-200"
            }`}
          >
            {feedback.kind === "ok" ? (
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            ) : (
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}
      </section>

      {/* Main Workspace: Player + Phase Marking & AI */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          <VideoPlayerStage
            ref={playerRef}
            sourceKind={analysis.sourceKind}
            localVideoUrl={localVideoUrl}
            youtubeVideoId={analysis.youtubeVideoId}
            solveStartSec={analysis.solveStartSec}
            solveEndSec={analysis.solveEndSec}
            phases={analysis.phases}
            pauses={analysis.aiReport?.pauses}
            recorderOpen={recorderOpen}
            onCloseRecorder={() => setRecorderOpen(false)}
            onRecordingComplete={handleRecordingComplete}
            onTimeChange={(t) => setCurrentSec(t)}
          />

          {/* Quick Marking Strip + Gemini AI CTA */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={markSolveStart}
                className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 text-xs font-semibold text-zinc-200 hover:border-amber-400/60"
              >
                <Flag className="h-3.5 w-3.5 text-emerald-400" />
                Início
              </button>
              <button
                type="button"
                onClick={markCurrentPhaseEnd}
                className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1 rounded-lg border border-amber-400/50 bg-amber-400/15 px-3 text-xs font-bold text-amber-200 hover:bg-amber-400/25"
              >
                Fim de &ldquo;{analysis.phases[activePhaseIdx]?.label ?? "fase"}&rdquo;
              </button>
              <button
                type="button"
                onClick={markSolveEnd}
                className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 text-xs font-semibold text-zinc-200 hover:border-amber-400/60"
              >
                <Flag className="h-3.5 w-3.5 text-rose-400" />
                Fim
              </button>
            </div>

            <button
              type="button"
              disabled={analyzingAi}
              onClick={() => void handleAnalyzeWithAi()}
              className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 text-xs font-bold text-zinc-950 transition hover:bg-amber-300 disabled:cursor-wait disabled:opacity-70"
            >
              {analyzingAi ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  {aiStatusText || "Analisando..."}
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  Analisar com IA (Gemini)
                </>
              )}
            </button>
          </div>

          {/* AI Report Card */}
          {analysis.aiReport && (
            <div className="space-y-3 rounded-2xl border border-amber-400/35 bg-amber-400/5 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-amber-300" />
                  <h4 className="text-xs font-bold text-amber-200">
                    Diagnóstico da IA ({analysis.aiReport.model})
                  </h4>
                </div>
                <span className="rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-0.5 text-[10px] font-semibold uppercase text-zinc-300">
                  Confiança: {analysis.aiReport.confidence}
                </span>
              </div>

              <p className="text-xs leading-relaxed text-zinc-200">
                {analysis.aiReport.summary}
              </p>

              {analysis.aiReport.primaryBottleneck && (
                <div className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-100">
                  <strong>Gargalo principal:</strong>{" "}
                  {analysis.aiReport.primaryBottleneck}
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                {analysis.aiReport.strengths.length > 0 && (
                  <div>
                    <p className="mb-1 text-[11px] font-bold text-emerald-300">
                      Pontos fortes
                    </p>
                    <ul className="space-y-1 text-xs text-zinc-300">
                      {analysis.aiReport.strengths.map((s, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <Check className="mt-0.5 h-3 w-3 shrink-0 text-emerald-400" />
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {analysis.aiReport.improvements.length > 0 && (
                  <div>
                    <p className="mb-1 text-[11px] font-bold text-amber-300">
                      Próximos passos de treino
                    </p>
                    <ul className="space-y-1 text-xs text-zinc-300">
                      {analysis.aiReport.improvements.map((s, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <span className="font-mono text-amber-300">
                            {i + 1}.
                          </span>
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {analysis.aiReport.pauses.length > 0 && (
                <div>
                  <p className="mb-1.5 text-[11px] font-bold text-zinc-300">
                    Pausas / Lockups / Rotações detectados (clique para saltar)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {analysis.aiReport.pauses.map((ev, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => playerRef.current?.seekTo(ev.timestampSec)}
                        className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-left text-[11px] text-zinc-200 hover:border-rose-400/60"
                      >
                        <Play className="h-2.5 w-2.5 shrink-0 text-rose-400" />
                        <span className="font-mono tabular-nums text-amber-300">
                          {formatSecMs(ev.timestampSec)}
                        </span>
                        <span className="font-semibold text-zinc-400">
                          {PAUSE_KIND_LABEL[ev.kind] ?? ev.kind}:
                        </span>
                        <span>{ev.description}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {analysis.aiReport.suggestedReconstruction && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-950 p-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold text-zinc-400">
                      Rascunho de reconstrução sugerido pela IA:
                    </p>
                    <p className="truncate font-mono text-xs text-amber-200">
                      {analysis.aiReport.suggestedReconstruction}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setAnalysis((prev) => ({
                        ...prev,
                        reconstructionText:
                          prev.aiReport?.suggestedReconstruction ??
                          prev.reconstructionText,
                      }))
                    }
                    className="min-h-9 shrink-0 cursor-pointer rounded-lg border border-amber-400/50 bg-amber-400/15 px-3 text-xs font-bold text-amber-200 hover:bg-amber-400/25"
                  >
                    Usar rascunho
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Reconstruction Text + Live TPS (balanced beneath player on desktop) */}
          <div className="space-y-2.5 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                Reconstrução (opcional)
              </h4>
              {cubeDbUrl && (
                <a
                  href={cubeDbUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-8 items-center gap-1 text-[11px] font-semibold text-amber-300 hover:underline"
                >
                  Abrir no CubeDB
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>

            <textarea
              rows={5}
              value={analysis.reconstructionText}
              onChange={(e) =>
                setAnalysis((prev) => ({
                  ...prev,
                  reconstructionText: e.target.value,
                }))
              }
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 p-2.5 font-mono text-base lg:text-xs leading-relaxed text-zinc-100 focus:border-amber-400 focus:outline-none"
            />

            <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] tabular-nums text-zinc-300">
              <span>
                <strong>{metrics.stm}</strong> STM
              </span>
              <span>
                <strong>{metrics.etm}</strong> ETM
              </span>
              <span>
                Rotações: <strong>{metrics.rotations}</strong>
              </span>
              <span className="text-amber-300">
                TPS real:{" "}
                <strong>
                  {metrics.tps !== null ? metrics.tps.toFixed(2) : "—"}
                </strong>
              </span>
            </div>
          </div>
        </div>

        {/* Right Column: Phases & Splits */}
        <div className="space-y-4 lg:col-span-5">
          {/* Phase Splits List */}
          <div className="space-y-2.5 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                Etapas / Splits ({getPuzzleLabel(analysis.puzzle)})
              </h4>
              <span className="font-mono text-xs font-bold tabular-nums text-amber-300">
                Total:{" "}
                {metrics.effectiveTotalSec > 0
                  ? formatSecMs(metrics.effectiveTotalSec)
                  : "—"}
              </span>
            </div>

            <div className="space-y-2">
              {metrics.phases.map((ph, idx) => {
                const isActive = idx === activePhaseIdx;
                return (
                  <div
                    key={ph.id}
                    onClick={() => setActivePhaseIdx(idx)}
                    className={`cursor-pointer rounded-xl border p-2.5 transition ${
                      isActive
                        ? "border-amber-400/60 bg-amber-400/5"
                        : "border-zinc-800 bg-zinc-950/70"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActivePhaseIdx(idx);
                          if (ph.startSec > 0) {
                            playerRef.current?.seekTo(ph.startSec);
                          }
                        }}
                        className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 text-xs font-bold text-zinc-100 hover:text-amber-300"
                      >
                        <Play className="h-3 w-3 text-amber-400" />
                        {ph.label}
                      </button>
                      <span className="font-mono text-[11px] tabular-nums text-zinc-300">
                        {ph.durationMs > 0
                          ? `${formatSecMs(ph.durationMs / 1000)} (${ph.pct.toFixed(0)}%)`
                          : "—"}
                      </span>
                    </div>

                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <label className="text-[10px] text-zinc-400">
                        Início (s)
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={ph.startSec}
                          onChange={(e) =>
                            updatePhaseField(idx, {
                              startSec: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="mt-0.5 min-h-11 lg:min-h-8 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2 font-mono text-base lg:text-xs tabular-nums text-zinc-100 focus:border-amber-400 focus:outline-none"
                        />
                      </label>
                      <label className="text-[10px] text-zinc-400">
                        Fim (s)
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={ph.endSec}
                          onChange={(e) =>
                            updatePhaseField(idx, {
                              endSec: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="mt-0.5 min-h-11 lg:min-h-8 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2 font-mono text-base lg:text-xs tabular-nums text-zinc-100 focus:border-amber-400 focus:outline-none"
                        />
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Comparison Panel */}
      <VideoComparisonPanel
        analysis={analysis}
        savedAnalyses={savedAnalyses}
        timerSessions={timerSessions}
      />

      {/* Saved Analyses History + Local Video Cache Control */}
      <section className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HardDrive className="h-4 w-4 text-zinc-400" />
            <h3 className="text-sm font-bold text-zinc-100">
              Análises Salvas ({savedAnalyses.length})
            </h3>
            {totalCachedBytes > 0 && (
              <span className="rounded-full border border-zinc-700 bg-zinc-950 px-2 py-0.5 font-mono text-[10px] tabular-nums text-zinc-300">
                Cache de vídeos: {formatBytesPtBr(totalCachedBytes)}
              </span>
            )}
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-zinc-300">
            <input
              type="checkbox"
              checked={cacheVideoLocally}
              onChange={(e) => setCacheVideoLocally(e.target.checked)}
              className="h-4 w-4 accent-amber-400"
            />
            Salvar vídeo local no dispositivo ao guardar
          </label>
        </div>

        {savedAnalyses.length === 0 ? (
          <p className="rounded-xl border border-dashed border-zinc-800 p-4 text-center text-xs text-zinc-400">
            Nenhuma análise salva ainda. Clique em <strong>Salvar Análise</strong> para manter seus relatórios, splits e links do YouTube no IndexedDB.
          </p>
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {savedAnalyses.map((item) => {
              const active = item.id === analysis.id;
              return (
                <div
                  key={item.id}
                  className={`flex flex-col justify-between gap-2 rounded-xl border p-3 ${
                    active
                      ? "border-amber-400/60 bg-amber-400/5"
                      : "border-zinc-800 bg-zinc-950/70"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => void handleLoadSaved(item)}
                        className="cursor-pointer text-left text-xs font-bold text-zinc-100 hover:text-amber-300"
                      >
                        {item.title}
                      </button>
                      <span className="shrink-0 rounded bg-zinc-900 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-400">
                        {item.sourceKind === "youtube"
                          ? "YouTube"
                          : item.sourceKind === "recording"
                            ? "Câmera"
                            : "Arquivo"}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-[11px] tabular-nums text-zinc-400">
                      {getPuzzleLabel(item.puzzle)} ·{" "}
                      {item.totalTimeMs > 0
                        ? formatSecMs(item.totalTimeMs / 1000)
                        : "sem tempo"}
                      {item.hasLocalVideoBlob && item.localVideoSizeBytes
                        ? ` · ${formatBytesPtBr(item.localVideoSizeBytes)}`
                        : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-zinc-800/70 pt-2">
                    <button
                      type="button"
                      onClick={() => void handleLoadSaved(item)}
                      className="min-h-11 lg:min-h-8 cursor-pointer px-1 text-[11px] font-semibold text-amber-300 hover:underline"
                    >
                      Abrir
                    </button>
                    <div className="flex items-center gap-2">
                      {item.hasLocalVideoBlob && (
                        <button
                          type="button"
                          onClick={() => void handleReleaseVideoBlob(item)}
                          className="min-h-11 lg:min-h-8 cursor-pointer px-1 text-[11px] font-semibold text-zinc-300 hover:text-amber-200"
                        >
                          Liberar vídeo
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleDeleteSaved(item.id)}
                        aria-label={`Excluir análise ${item.title}`}
                        className="inline-flex min-h-11 min-w-11 lg:min-h-8 lg:min-w-8 cursor-pointer items-center justify-center rounded-lg text-rose-400 hover:bg-rose-500/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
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
