import type { EliteReconstruction } from "@/data/reconstructionsData";
import {
  CFOP_SPLIT_BENCHMARKS,
  inferTargetProfileFromAvgMs,
  KINEMATIC_PROFILES,
} from "@/data/trainingSpecData";
import { idbDelete, idbGet, idbSet } from "@/lib/offlineDb";
import {
  calculateReconstructionTps,
  parseReconstruction,
} from "@/lib/reconstructionUtils";
import type { PuzzleKind, TargetProfileId } from "@/types/cfop";
import type {
  VideoKeyframePayload,
  VideoPhaseMark,
  VideoPhasePreset,
  VideoSolveAnalysis,
} from "@/types/videoAnalysis";

export const VIDEO_ANALYSES_IDB_KEY = "video_analyses_v1";

export function videoBlobKey(id: string): string {
  return `video_blob_${id}`;
}

export const PUZZLE_OPTIONS: { id: PuzzleKind; label: string }[] = [
  { id: "333", label: "3×3×3 (CFOP)" },
  { id: "222", label: "2×2×2" },
  { id: "444", label: "4×4×4" },
  { id: "555", label: "5×5×5" },
  { id: "666", label: "6×6×6" },
  { id: "777", label: "7×7×7" },
  { id: "sq1", label: "Square-1" },
  { id: "pyram", label: "Pyraminx" },
  { id: "skewb", label: "Skewb" },
  { id: "minx", label: "Megaminx" },
  { id: "clock", label: "Clock" },
];

export function getPuzzleLabel(puzzle: PuzzleKind): string {
  return PUZZLE_OPTIONS.find((p) => p.id === puzzle)?.label ?? puzzle;
}

export function extractYouTubeVideoId(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./i, "").toLowerCase();

    if (host === "youtu.be") {
      const id = parsed.pathname.split("/").filter(Boolean)[0] ?? "";
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }

    if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "music.youtube.com" ||
      host === "youtube-nocookie.com"
    ) {
      const vParam = parsed.searchParams.get("v");
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) {
        return vParam;
      }

      const parts = parsed.pathname.split("/").filter(Boolean);
      const markerIdx = parts.findIndex(
        (p) => p === "shorts" || p === "embed" || p === "live"
      );
      if (markerIdx >= 0 && parts[markerIdx + 1]) {
        const candidate = parts[markerIdx + 1];
        return /^[a-zA-Z0-9_-]{11}$/.test(candidate) ? candidate : null;
      }
    }
  } catch {
    // Fallback regex for pasted strings without protocol
    const match = trimmed.match(
      /(?:youtu\.be\/|youtube\.com\/(?:watch\?.*?v=|shorts\/|embed\/|live\/))([a-zA-Z0-9_-]{11})/i
    );
    return match ? match[1] : null;
  }

  return null;
}

export function normalizeYouTubeUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}`;
}

export function getPhasePresetsForPuzzle(
  puzzle: PuzzleKind
): VideoPhasePreset[] {
  switch (puzzle) {
    case "333":
      return [
        { key: "cross", label: "Cruz" },
        { key: "f2l_pair_1", label: "Par F2L 1" },
        { key: "f2l_pairs_234", label: "Pares F2L 2–4" },
        { key: "oll", label: "OLL" },
        { key: "pll", label: "PLL" },
      ];
    case "222":
      return [
        { key: "first_layer", label: "Face / Camada" },
        { key: "cll_eg", label: "CLL / EG" },
        { key: "auf", label: "AUF" },
      ];
    case "444":
    case "555":
    case "666":
    case "777":
      return [
        { key: "centers", label: "Centros" },
        { key: "edges", label: "Arestas" },
        { key: "stage_333", label: "Etapa 3×3" },
        { key: "ll_parity", label: "LL / Paridade" },
      ];
    case "sq1":
      return [
        { key: "cs", label: "Cube Shape" },
        { key: "co", label: "CO" },
        { key: "eo", label: "EO" },
        { key: "cp", label: "CP" },
        { key: "ep", label: "EP" },
      ];
    case "pyram":
      return [
        { key: "v_layer", label: "V / 1ª Camada" },
        { key: "l4e", label: "L4E" },
        { key: "tips", label: "Pontas" },
      ];
    case "skewb":
      return [
        { key: "first_face", label: "1ª Face" },
        { key: "last_layer", label: "Última Camada" },
      ];
    case "minx":
      return [
        { key: "star_f2l", label: "Estrela + F2L" },
        { key: "s2l", label: "S2L" },
        { key: "oll", label: "OLL" },
        { key: "pll", label: "PLL" },
      ];
    case "clock":
      return [
        { key: "front", label: "Face Frontal" },
        { key: "back", label: "Face Traseira" },
      ];
    default:
      return [
        { key: "stage_1", label: "Etapa 1" },
        { key: "stage_2", label: "Etapa 2" },
        { key: "stage_3", label: "Etapa 3" },
      ];
  }
}

export function createEmptyPhasesForPuzzle(
  puzzle: PuzzleKind
): VideoPhaseMark[] {
  return getPhasePresetsForPuzzle(puzzle).map((preset, idx) => ({
    id: `${preset.key}-${idx}`,
    key: preset.key,
    label: preset.label,
    startSec: 0,
    endSec: 0,
  }));
}

export interface ComputedPhaseMetric {
  id: string;
  key: string;
  label: string;
  startSec: number;
  endSec: number;
  durationMs: number;
  pct: number;
  stm: number;
  tps: number | null;
}

export interface ComputedVideoMetrics {
  effectiveTotalMs: number;
  effectiveTotalSec: number;
  phases: ComputedPhaseMetric[];
  stm: number;
  etm: number;
  rotations: number;
  tps: number | null;
}

export function computeVideoPhaseMetrics(
  analysis: VideoSolveAnalysis
): ComputedVideoMetrics {
  const spanSec = analysis.solveEndSec - analysis.solveStartSec;
  const effectiveTotalMs =
    Number.isFinite(spanSec) && spanSec > 0
      ? Math.round(spanSec * 1000)
      : Math.max(0, Math.round(analysis.totalTimeMs));
  const effectiveTotalSec = effectiveTotalMs / 1000;

  const parsed = parseReconstruction(
    analysis.reconstructionText ?? "",
    analysis.puzzle
  );
  const tps = calculateReconstructionTps(parsed, effectiveTotalSec);

  const phases: ComputedPhaseMetric[] = analysis.phases.map((ph) => {
    const rawDurSec = ph.endSec > ph.startSec ? ph.endSec - ph.startSec : 0;
    const durationMs = Math.round(rawDurSec * 1000);
    const pct =
      effectiveTotalMs > 0 ? (durationMs / effectiveTotalMs) * 100 : 0;
    const phParsed = parseReconstruction(ph.moves ?? "", analysis.puzzle);
    const phTps = calculateReconstructionTps(phParsed, rawDurSec);
    return {
      id: ph.id,
      key: ph.key,
      label: ph.label,
      startSec: ph.startSec,
      endSec: ph.endSec,
      durationMs,
      pct,
      stm: phParsed.stm,
      tps: phTps,
    };
  });

  return {
    effectiveTotalMs,
    effectiveTotalSec,
    phases,
    stm: parsed.stm,
    etm: parsed.etm,
    rotations: parsed.rotations,
    tps,
  };
}

export interface CfopBenchmarkComparisonRow {
  key: "crossMs" | "f2lPair1Ms" | "f2lPairs234Ms" | "ollMs" | "pllMs";
  label: string;
  actualMs: number;
  actualPct: number;
  targetMs: number;
  targetPct: number;
  deltaMs: number;
  deltaPctPoints: number;
  status: "good" | "warn" | "bottleneck";
  idealRatioLabel: string;
  diagnosticText: string;
}

export interface CfopBenchmarkComparison {
  profileId: TargetProfileId;
  profileLabel: string;
  targetTotalMs: number;
  effectiveTotalMs: number;
  hasMarkedSplits: boolean;
  rows: CfopBenchmarkComparisonRow[];
  worstPhase: CfopBenchmarkComparisonRow | null;
}

const PHASE_KEY_TO_BENCHMARK: Record<
  string,
  "crossMs" | "f2lPair1Ms" | "f2lPairs234Ms" | "ollMs" | "pllMs"
> = {
  cross: "crossMs",
  f2l_pair_1: "f2lPair1Ms",
  f2l_pairs_234: "f2lPairs234Ms",
  oll: "ollMs",
  pll: "pllMs",
};

export function compareWithCfopBenchmarks(
  analysis: VideoSolveAnalysis,
  overrideProfileId?: TargetProfileId
): CfopBenchmarkComparison | null {
  if (analysis.puzzle !== "333") return null;

  const metrics = computeVideoPhaseMetrics(analysis);
  const profileId =
    overrideProfileId ??
    inferTargetProfileFromAvgMs(metrics.effectiveTotalMs || 15000);
  const profile =
    KINEMATIC_PROFILES.find((p) => p.id === profileId) ?? KINEMATIC_PROFILES[2];

  const actualByKey: Record<
    "crossMs" | "f2lPair1Ms" | "f2lPairs234Ms" | "ollMs" | "pllMs",
    number
  > = {
    crossMs: 0,
    f2lPair1Ms: 0,
    f2lPairs234Ms: 0,
    ollMs: 0,
    pllMs: 0,
  };

  let markedTotalMs = 0;
  for (const ph of metrics.phases) {
    const benchKey = PHASE_KEY_TO_BENCHMARK[ph.key];
    if (!benchKey) continue;
    actualByKey[benchKey] += ph.durationMs;
    markedTotalMs += ph.durationMs;
  }

  const denomMs =
    metrics.effectiveTotalMs > 0 ? metrics.effectiveTotalMs : markedTotalMs;

  const rows: CfopBenchmarkComparisonRow[] = CFOP_SPLIT_BENCHMARKS.map(
    (bench) => {
      const targetMs = bench.targetsMs[profileId];
      const targetPct =
        profile.targetTotalMs > 0
          ? (targetMs / profile.targetTotalMs) * 100
          : bench.maxPct;
      const actualMs = actualByKey[bench.key];
      const actualPct = denomMs > 0 ? (actualMs / denomMs) * 100 : 0;
      const deltaMs = actualMs - targetMs;
      const deltaPctPoints = actualPct - targetPct;

      let status: "good" | "warn" | "bottleneck" = "good";
      if (markedTotalMs > 0) {
        if (actualPct > bench.maxPct + 3 || deltaMs > targetMs * 0.35) {
          status = "bottleneck";
        } else if (actualPct > bench.maxPct || deltaMs > targetMs * 0.15) {
          status = "warn";
        }
      }

      return {
        key: bench.key,
        label: bench.label,
        actualMs,
        actualPct,
        targetMs,
        targetPct,
        deltaMs,
        deltaPctPoints,
        status,
        idealRatioLabel: bench.idealRatioLabel,
        diagnosticText: bench.diagnosticText,
      };
    }
  );

  const worstPhase =
    markedTotalMs > 0
      ? rows.reduce<CfopBenchmarkComparisonRow | null>((worst, curr) => {
          if (!worst) return curr;
          return curr.deltaPctPoints > worst.deltaPctPoints ? curr : worst;
        }, null)
      : null;

  return {
    profileId,
    profileLabel: profile.label,
    targetTotalMs: profile.targetTotalMs,
    effectiveTotalMs: denomMs,
    hasMarkedSplits: markedTotalMs > 0,
    rows,
    worstPhase,
  };
}

export interface ComparisonSummary {
  refLabel: string;
  refSource: "elite" | "video" | "timer_pb";
  userTimeSec: number;
  refTimeSec: number;
  deltaTimeSec: number;
  userStm: number;
  refStm: number | null;
  deltaStm: number | null;
  userTps: number | null;
  refTps: number | null;
  deltaTps: number | null;
  userRotations: number;
  refRotations: number | null;
}

export function compareWithReference(
  analysis: VideoSolveAnalysis,
  reference:
    | { kind: "elite"; data: EliteReconstruction }
    | { kind: "video"; data: VideoSolveAnalysis }
    | { kind: "timer_pb"; label: string; timeMs: number }
): ComparisonSummary {
  const user = computeVideoPhaseMetrics(analysis);

  if (reference.kind === "timer_pb") {
    const refTimeSec = reference.timeMs / 1000;
    return {
      refLabel: reference.label,
      refSource: "timer_pb",
      userTimeSec: user.effectiveTotalSec,
      refTimeSec,
      deltaTimeSec: user.effectiveTotalSec - refTimeSec,
      userStm: user.stm,
      refStm: null,
      deltaStm: null,
      userTps: user.tps,
      refTps: null,
      deltaTps: null,
      userRotations: user.rotations,
      refRotations: null,
    };
  }

  if (reference.kind === "elite") {
    const eliteText = reference.data.segments.map((s) => s.moves).join("\n");
    const eliteParsed = parseReconstruction(eliteText, "333");
    const refTps = calculateReconstructionTps(
      eliteParsed,
      reference.data.timeSec
    );
    return {
      refLabel: `${reference.data.cuber} (${reference.data.timeSec.toFixed(2)}s)`,
      refSource: "elite",
      userTimeSec: user.effectiveTotalSec,
      refTimeSec: reference.data.timeSec,
      deltaTimeSec: user.effectiveTotalSec - reference.data.timeSec,
      userStm: user.stm,
      refStm: eliteParsed.stm,
      deltaStm: user.stm > 0 ? user.stm - eliteParsed.stm : null,
      userTps: user.tps,
      refTps,
      deltaTps: user.tps !== null && refTps !== null ? user.tps - refTps : null,
      userRotations: user.rotations,
      refRotations: eliteParsed.rotations,
    };
  }

  const ref = computeVideoPhaseMetrics(reference.data);
  return {
    refLabel: reference.data.title,
    refSource: "video",
    userTimeSec: user.effectiveTotalSec,
    refTimeSec: ref.effectiveTotalSec,
    deltaTimeSec: user.effectiveTotalSec - ref.effectiveTotalSec,
    userStm: user.stm,
    refStm: ref.stm > 0 ? ref.stm : null,
    deltaStm: user.stm > 0 && ref.stm > 0 ? user.stm - ref.stm : null,
    userTps: user.tps,
    refTps: ref.tps,
    deltaTps:
      user.tps !== null && ref.tps !== null ? user.tps - ref.tps : null,
    userRotations: user.rotations,
    refRotations: ref.stm > 0 ? ref.rotations : null,
  };
}

function waitForSeek(
  video: HTMLVideoElement,
  targetSec: number
): Promise<void> {
  return new Promise((resolve) => {
    const clamped = Math.max(
      0,
      Math.min(
        Number.isFinite(video.duration) && video.duration > 0
          ? Math.max(0, video.duration - 0.02)
          : targetSec,
        targetSec
      )
    );
    if (Math.abs(video.currentTime - clamped) < 0.02) {
      resolve();
      return;
    }
    const timer = window.setTimeout(() => {
      video.removeEventListener("seeked", onSeeked);
      resolve();
    }, 1500);
    const onSeeked = () => {
      window.clearTimeout(timer);
      video.removeEventListener("seeked", onSeeked);
      resolve();
    };
    video.addEventListener("seeked", onSeeked, { once: true });
    video.currentTime = clamped;
  });
}

export async function extractSolveKeyframes(
  videoEl: HTMLVideoElement,
  startSec: number,
  endSec: number,
  maxFrames = 24
): Promise<VideoKeyframePayload[]> {
  if (!videoEl.videoWidth || !videoEl.videoHeight) {
    throw new Error("Vídeo ainda não carregou dimensões válidas.");
  }

  const duration =
    Number.isFinite(videoEl.duration) && videoEl.duration > 0
      ? videoEl.duration
      : 0;
  const safeStart = Math.max(0, Math.min(startSec, Math.max(0, duration - 0.1)));
  const rawEnd = endSec > safeStart ? endSec : duration > 0 ? duration : safeStart + 10;
  const safeEnd =
    duration > 0 ? Math.min(duration, Math.max(safeStart + 0.2, rawEnd)) : rawEnd;

  const count = Math.max(4, Math.min(maxFrames, 28));
  const step = count > 1 ? (safeEnd - safeStart) / (count - 1) : 0;

  const maxW = 480;
  const maxH = 640;
  const scale = Math.min(1, maxW / videoEl.videoWidth, maxH / videoEl.videoHeight);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(160, Math.round(videoEl.videoWidth * scale));
  canvas.height = Math.max(90, Math.round(videoEl.videoHeight * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Não foi possível inicializar o canvas para extração de quadros.");
  }

  const wasPaused = videoEl.paused;
  const previousTime = videoEl.currentTime;
  if (!wasPaused) videoEl.pause();

  const frames: VideoKeyframePayload[] = [];
  try {
    for (let i = 0; i < count; i++) {
      const ts = Number((safeStart + i * step).toFixed(2));
      await waitForSeek(videoEl, ts);
      ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.68);
      const commaIdx = dataUrl.indexOf(",");
      if (commaIdx < 0) continue;
      frames.push({
        timestampSec: ts,
        mimeType: "image/jpeg",
        dataBase64: dataUrl.slice(commaIdx + 1),
      });
    }
  } finally {
    await waitForSeek(videoEl, previousTime);
  }

  return frames;
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIdx = result.indexOf(",");
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error("Falha ao ler arquivo de vídeo."));
    reader.readAsDataURL(blob);
  });
}

export function formatSecMs(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0,00s";
  const mins = Math.floor(sec / 60);
  const rem = sec - mins * 60;
  if (mins > 0) {
    return `${mins}:${rem.toFixed(2).padStart(5, "0").replace(".", ",")}`;
  }
  return `${rem.toFixed(2).replace(".", ",")}s`;
}

export function formatBytesPtBr(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

export async function loadVideoAnalyses(): Promise<VideoSolveAnalysis[]> {
  const data = await idbGet<VideoSolveAnalysis[]>(VIDEO_ANALYSES_IDB_KEY);
  return Array.isArray(data) ? data : [];
}

export async function saveVideoAnalyses(
  list: VideoSolveAnalysis[]
): Promise<boolean> {
  return idbSet(VIDEO_ANALYSES_IDB_KEY, list);
}

export async function saveVideoBlob(id: string, blob: Blob): Promise<boolean> {
  return idbSet(videoBlobKey(id), blob);
}

export async function loadVideoBlob(id: string): Promise<Blob | null> {
  return idbGet<Blob>(videoBlobKey(id));
}

export async function deleteVideoBlob(id: string): Promise<boolean> {
  return idbDelete(videoBlobKey(id));
}
