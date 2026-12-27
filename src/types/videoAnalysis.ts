import type { PuzzleKind } from "@/types/cfop";

export type VideoSourceKind = "file" | "recording" | "youtube";

export interface VideoPhasePreset {
  key: string;
  label: string;
}

export interface VideoPhaseMark {
  id: string;
  key: string;
  label: string;
  startSec: number;
  endSec: number;
  moves?: string;
  notes?: string;
}

export type VideoPauseKind = "pause" | "lockup" | "rotation" | "regrip";

export interface VideoPauseEvent {
  timestampSec: number;
  durationSec: number;
  kind: VideoPauseKind;
  description: string;
}

export type VideoAiConfidence = "alta" | "media" | "baixa";

export interface VideoAiReport {
  analyzedAt: number;
  model: string;
  confidence: VideoAiConfidence;
  summary: string;
  primaryBottleneck: string;
  strengths: string[];
  improvements: string[];
  pauses: VideoPauseEvent[];
  suggestedReconstruction?: string;
  phaseHighlights: Record<string, string>;
}

export interface VideoSolveAnalysis {
  id: string;
  title: string;
  puzzle: PuzzleKind;
  sourceKind: VideoSourceKind;
  youtubeUrl?: string;
  youtubeVideoId?: string;
  linkedSolveId?: string;
  scramble: string;
  solveStartSec: number;
  solveEndSec: number;
  totalTimeMs: number;
  phases: VideoPhaseMark[];
  reconstructionText: string;
  aiReport?: VideoAiReport;
  hasLocalVideoBlob: boolean;
  localVideoSizeBytes?: number;
  createdAt: number;
  updatedAt: number;
}

export type VideoAnalysisMode = "youtube" | "inline_video" | "keyframes";

export interface VideoKeyframePayload {
  timestampSec: number;
  mimeType: "image/jpeg";
  dataBase64: string;
}

export interface VideoAnalysisApiRequest {
  mode: VideoAnalysisMode;
  puzzle: PuzzleKind;
  puzzleLabel?: string;
  phasePresets: VideoPhasePreset[];
  scramble?: string;
  solveStartSec?: number;
  solveEndSec?: number;
  youtubeUrl?: string;
  videoBase64?: string;
  videoMimeType?: string;
  keyframes?: VideoKeyframePayload[];
}

export interface VideoAnalysisApiPhase {
  key: string;
  label: string;
  startSec: number;
  endSec: number;
  highlight?: string;
}

export interface VideoAnalysisApiResponse {
  solveStartSec: number;
  solveEndSec: number;
  phases: VideoAnalysisApiPhase[];
  pauses: VideoPauseEvent[];
  confidence: VideoAiConfidence;
  summary: string;
  primaryBottleneck: string;
  strengths: string[];
  improvements: string[];
  suggestedReconstruction?: string;
  model: string;
}
