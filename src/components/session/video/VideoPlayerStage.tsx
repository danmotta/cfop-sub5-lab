"use client";

import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Circle,
  Pause,
  Play,
  Square,
  VideoOff,
  X,
} from "lucide-react";
import { formatSecMs } from "@/lib/videoAnalysisUtils";
import type {
  VideoPauseEvent,
  VideoPhaseMark,
  VideoSourceKind,
} from "@/types/videoAnalysis";

interface YtPlayerInstance {
  destroy?: () => void;
  getCurrentTime?: () => number;
  getDuration?: () => number;
  getPlayerState?: () => number;
  seekTo?: (seconds: number, allowSeekAhead: boolean) => void;
  setPlaybackRate?: (rate: number) => void;
  playVideo?: () => void;
  pauseVideo?: () => void;
}

interface YtNamespace {
  Player: new (
    el: HTMLElement | string,
    opts: {
      videoId: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (e: { target: YtPlayerInstance }) => void;
        onStateChange?: (e: { data: number }) => void;
      };
    }
  ) => YtPlayerInstance;
}

declare global {
  interface Window {
    YT?: YtNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<YtNamespace> | null = null;

function loadYouTubeIframeApi(): Promise<YtNamespace> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Indisponível fora do navegador."));
  }
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<YtNamespace>((resolve, reject) => {
    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevReady === "function") prevReady();
      if (window.YT?.Player) {
        resolve(window.YT);
      } else {
        reject(new Error("Falha ao inicializar API do YouTube."));
      }
    };

    const existing = document.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    if (!existing) {
      const tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      tag.async = true;
      tag.onerror = () => {
        ytApiPromise = null;
        reject(new Error("Não foi possível carregar o player do YouTube."));
      };
      document.head.appendChild(tag);
    }
  });

  return ytApiPromise;
}

export interface VideoPlayerStageHandle {
  seekTo: (sec: number) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getVideoElement: () => HTMLVideoElement | null;
}

interface VideoPlayerStageProps {
  sourceKind: VideoSourceKind;
  localVideoUrl: string | null;
  youtubeVideoId?: string;
  solveStartSec: number;
  solveEndSec: number;
  phases: VideoPhaseMark[];
  pauses?: VideoPauseEvent[];
  recorderOpen: boolean;
  onCloseRecorder: () => void;
  onRecordingComplete: (blob: Blob) => void;
  onTimeChange?: (timeSec: number, durationSec: number) => void;
}

const PHASE_COLORS = [
  "bg-amber-400/80",
  "bg-sky-400/80",
  "bg-emerald-400/80",
  "bg-orange-400/80",
  "bg-rose-400/80",
];

const SPEEDS = [0.25, 0.5, 0.75, 1] as const;

export const VideoPlayerStage = forwardRef<
  VideoPlayerStageHandle,
  VideoPlayerStageProps
>(function VideoPlayerStage(
  {
    sourceKind,
    localVideoUrl,
    youtubeVideoId,
    solveStartSec,
    solveEndSec,
    phases,
    pauses = [],
    recorderOpen,
    onCloseRecorder,
    onRecordingComplete,
    onTimeChange,
  },
  ref
) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const ytContainerRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YtPlayerInstance | null>(null);

  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSec, setCurrentSec] = useState(0);
  const [durationSec, setDurationSec] = useState(0);
  const [ytError, setYtError] = useState<string | null>(null);

  // Camera Recorder state
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const [recording, setRecording] = useState(false);
  const [recElapsedSec, setRecElapsedSec] = useState(0);
  const [recError, setRecError] = useState<string | null>(null);

  const stopCameraTracks = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (previewVideoRef.current) {
      previewVideoRef.current.srcObject = null;
    }
  }, []);

  // Initialize / cleanup camera when recorderOpen changes
  useEffect(() => {
    if (!recorderOpen) {
      stopCameraTracks();
      return;
    }

    let cancelled = false;
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      Promise.resolve().then(() => {
        if (!cancelled) {
          setRecError(
            "Este navegador não oferece suporte à gravação pela câmera."
          );
        }
      });
      return;
    }

    navigator.mediaDevices
      .getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        setRecError(null);
        if (previewVideoRef.current) {
          previewVideoRef.current.srcObject = stream;
          void previewVideoRef.current.play().catch(() => {});
        }
      })
      .catch(() => {
        if (!cancelled) {
          setRecError(
            "Permissão da câmera negada ou câmera não encontrada neste dispositivo."
          );
        }
      });

    return () => {
      cancelled = true;
      stopCameraTracks();
    };
  }, [recorderOpen, stopCameraTracks]);

  // Recording elapsed timer
  useEffect(() => {
    if (!recording) return;
    const id = window.setInterval(() => {
      setRecElapsedSec((prev) => Number((prev + 0.1).toFixed(1)));
    }, 100);
    return () => window.clearInterval(id);
  }, [recording]);

  // YouTube IFrame API setup
  useEffect(() => {
    if (sourceKind !== "youtube" || !youtubeVideoId) {
      if (ytPlayerRef.current?.destroy) {
        ytPlayerRef.current.destroy();
        ytPlayerRef.current = null;
      }
      return;
    }

    let cancelled = false;
    let pollId: number | null = null;

    loadYouTubeIframeApi()
      .then((YT) => {
        if (cancelled || !ytContainerRef.current) return;
        setYtError(null);
        if (ytPlayerRef.current?.destroy) {
          ytPlayerRef.current.destroy();
        }
        ytPlayerRef.current = new YT.Player(ytContainerRef.current, {
          videoId: youtubeVideoId,
          playerVars: {
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: (e) => {
              if (cancelled) return;
              const dur = e.target.getDuration?.() ?? 0;
              setDurationSec(dur);
              e.target.setPlaybackRate?.(playbackRate);
            },
            onStateChange: (e) => {
              if (cancelled) return;
              // 1 = playing
              setIsPlaying(e.data === 1);
            },
          },
        });

        pollId = window.setInterval(() => {
          const p = ytPlayerRef.current;
          if (!p) return;
          const t = p.getCurrentTime?.() ?? 0;
          const d = p.getDuration?.() ?? 0;
          if (Number.isFinite(t)) setCurrentSec(t);
          if (Number.isFinite(d) && d > 0) setDurationSec(d);
          onTimeChange?.(t, d);
        }, 120);
      })
      .catch((err) => {
        if (!cancelled) {
          setYtError(
            err instanceof Error
              ? err.message
              : "Não foi possível carregar o vídeo do YouTube."
          );
        }
      });

    return () => {
      cancelled = true;
      if (pollId !== null) window.clearInterval(pollId);
      if (ytPlayerRef.current?.destroy) {
        ytPlayerRef.current.destroy();
        ytPlayerRef.current = null;
      }
    };
    // Intentionally only recreate when youtubeVideoId or sourceKind changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceKind, youtubeVideoId]);

  const seekTo = useCallback(
    (sec: number) => {
      const clamped = Math.max(0, durationSec > 0 ? Math.min(durationSec, sec) : sec);
      if (sourceKind === "youtube") {
        ytPlayerRef.current?.seekTo?.(clamped, true);
      } else if (videoRef.current) {
        videoRef.current.currentTime = clamped;
      }
      setCurrentSec(clamped);
      onTimeChange?.(clamped, durationSec);
    },
    [durationSec, onTimeChange, sourceKind]
  );

  useImperativeHandle(
    ref,
    () => ({
      seekTo,
      getCurrentTime: () =>
        sourceKind === "youtube"
          ? (ytPlayerRef.current?.getCurrentTime?.() ?? currentSec)
          : (videoRef.current?.currentTime ?? currentSec),
      getDuration: () =>
        sourceKind === "youtube"
          ? (ytPlayerRef.current?.getDuration?.() ?? durationSec)
          : (videoRef.current?.duration ?? durationSec),
      getVideoElement: () => videoRef.current,
    }),
    [currentSec, durationSec, seekTo, sourceKind]
  );

  const togglePlay = () => {
    if (sourceKind === "youtube") {
      if (isPlaying) {
        ytPlayerRef.current?.pauseVideo?.();
      } else {
        ytPlayerRef.current?.playVideo?.();
      }
      return;
    }
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      void v.play().catch(() => {});
    } else {
      v.pause();
    }
  };

  const applySpeed = (rate: number) => {
    setPlaybackRate(rate);
    if (sourceKind === "youtube") {
      ytPlayerRef.current?.setPlaybackRate?.(rate);
    } else if (videoRef.current) {
      videoRef.current.playbackRate = rate;
    }
  };

  const nudge = (deltaSec: number) => {
    if (sourceKind !== "youtube" && videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause();
    }
    seekTo(currentSec + deltaSec);
  };

  const startRecording = () => {
    const stream = streamRef.current;
    if (!stream) return;
    chunksRef.current = [];
    setRecElapsedSec(0);
    setRecError(null);
    try {
      const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
        ? "video/webm;codecs=vp9"
        : MediaRecorder.isTypeSupported("video/webm")
          ? "video/webm"
          : "";
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "video/webm",
        });
        setRecording(false);
        stopCameraTracks();
        if (blob.size > 0) {
          onRecordingComplete(blob);
        }
      };
      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setRecording(true);
    } catch {
      setRecError("Não foi possível iniciar a gravação neste navegador.");
    }
  };

  const stopRecording = () => {
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== "inactive") {
      rec.stop();
    }
  };

  const hasVideo =
    (sourceKind === "youtube" && Boolean(youtubeVideoId)) ||
    (sourceKind !== "youtube" && Boolean(localVideoUrl));

  return (
    <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-3 sm:p-4">
      {/* Camera Recorder View */}
      {recorderOpen ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300">
              <Camera className="h-4 w-4" />
              Gravar Solve pela Câmera
            </span>
            <button
              type="button"
              onClick={() => {
                if (recording) stopRecording();
                else {
                  stopCameraTracks();
                  onCloseRecorder();
                }
              }}
              aria-label="Fechar gravador de câmera"
              className="inline-flex min-h-11 min-w-11 lg:min-h-9 lg:min-w-9 cursor-pointer items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="relative aspect-video overflow-hidden rounded-xl border border-zinc-800 bg-black">
            <video
              ref={previewVideoRef}
              muted
              playsInline
              className="h-full w-full object-cover"
            />
            {recording && (
              <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-rose-600/90 px-2.5 py-1 font-mono text-xs font-bold tabular-nums text-white">
                <Circle className="h-2.5 w-2.5 fill-current" />
                REC {formatSecMs(recElapsedSec)}
              </div>
            )}
          </div>

          {recError && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
              {recError}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-2">
            {!recording ? (
              <button
                type="button"
                disabled={Boolean(recError)}
                onClick={startRecording}
                className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-rose-500 px-4 py-2 text-xs font-bold text-white transition hover:bg-rose-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Circle className="h-3.5 w-3.5 fill-current" />
                Iniciar Gravação
              </button>
            ) : (
              <button
                type="button"
                onClick={stopRecording}
                className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-zinc-950 transition hover:bg-amber-300"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                Parar e Analisar
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Video Display Stage */}
          <div className="relative aspect-video overflow-hidden rounded-xl border border-zinc-800 bg-black">
            {sourceKind === "youtube" && youtubeVideoId ? (
              <div ref={ytContainerRef} className="h-full w-full" />
            ) : localVideoUrl ? (
              <video
                ref={videoRef}
                src={localVideoUrl}
                playsInline
                controls
                preload="metadata"
                onLoadedMetadata={(e) => {
                  const d = e.currentTarget.duration;
                  if (Number.isFinite(d)) {
                    setDurationSec(d);
                    e.currentTarget.playbackRate = playbackRate;
                  }
                }}
                onTimeUpdate={(e) => {
                  const t = e.currentTarget.currentTime;
                  const d = e.currentTarget.duration || durationSec;
                  setCurrentSec(t);
                  onTimeChange?.(t, d);
                }}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                className="h-full w-full object-contain"
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
                <VideoOff className="h-8 w-8 text-zinc-600" />
                <p className="text-sm font-semibold text-zinc-300">
                  Nenhum vídeo carregado
                </p>
                <p className="max-w-sm text-xs text-zinc-500">
                  Importe um arquivo (.mp4/.webm/.mov), grave pela câmera ou
                  cole um link público do YouTube acima para iniciar a análise.
                </p>
              </div>
            )}
          </div>

          {ytError && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
              {ytError}
            </div>
          )}

          {/* Timeline with phase bands & pause markers */}
          {hasVideo && durationSec > 0 && (
            <div className="space-y-1.5">
              <div
                role="slider"
                tabIndex={0}
                aria-label="Linha do tempo do vídeo"
                aria-valuemin={0}
                aria-valuemax={Number(durationSec.toFixed(2))}
                aria-valuenow={Number(currentSec.toFixed(2))}
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const ratio = Math.max(
                    0,
                    Math.min(1, (e.clientX - rect.left) / rect.width)
                  );
                  seekTo(ratio * durationSec);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowLeft") nudge(-0.2);
                  if (e.key === "ArrowRight") nudge(0.2);
                }}
                className="relative h-5 w-full cursor-pointer overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950"
              >
                {/* Solve window highlight */}
                {solveEndSec > solveStartSec && (
                  <div
                    className="absolute inset-y-0 bg-zinc-800/70"
                    style={{
                      left: `${(solveStartSec / durationSec) * 100}%`,
                      width: `${Math.min(100, ((solveEndSec - solveStartSec) / durationSec) * 100)}%`,
                    }}
                  />
                )}

                {/* Phase segments */}
                {phases.map((ph, idx) => {
                  if (ph.endSec <= ph.startSec) return null;
                  const left = Math.max(0, (ph.startSec / durationSec) * 100);
                  const width = Math.max(
                    0.8,
                    Math.min(100 - left, ((ph.endSec - ph.startSec) / durationSec) * 100)
                  );
                  return (
                    <div
                      key={ph.id}
                      title={`${ph.label}: ${formatSecMs(ph.startSec)} – ${formatSecMs(ph.endSec)}`}
                      className={`absolute top-1 bottom-1 rounded-sm ${PHASE_COLORS[idx % PHASE_COLORS.length]}`}
                      style={{ left: `${left}%`, width: `${width}%` }}
                    />
                  );
                })}

                {/* Pause pins */}
                {pauses.map((ev, idx) => {
                  const left = Math.max(
                    0,
                    Math.min(99, (ev.timestampSec / durationSec) * 100)
                  );
                  return (
                    <div
                      key={`${ev.timestampSec}-${idx}`}
                      title={`${ev.kind}: ${ev.description}`}
                      className="absolute top-0 h-2 w-1 bg-rose-400"
                      style={{ left: `${left}%` }}
                    />
                  );
                })}

                {/* Playhead */}
                <div
                  className="absolute inset-y-0 w-0.5 bg-white shadow"
                  style={{
                    left: `${Math.max(0, Math.min(100, (currentSec / durationSec) * 100))}%`,
                  }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] tabular-nums text-zinc-400">
                <span>
                  Posição: <strong className="text-zinc-200">{formatSecMs(currentSec)}</strong> / {formatSecMs(durationSec)}
                </span>
                {solveEndSec > solveStartSec && (
                  <span className="text-amber-300">
                    Janela: {formatSecMs(solveStartSec)} → {formatSecMs(solveEndSec)} ({formatSecMs(solveEndSec - solveStartSec)})
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Playback & Frame-by-Frame Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={!hasVideo}
                onClick={togglePlay}
                className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-400 px-3.5 py-2 text-xs font-bold text-zinc-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isPlaying ? (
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
                disabled={!hasVideo}
                onClick={() => nudge(-0.2)}
                aria-label="Voltar 0,2 segundos"
                className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 font-mono text-xs tabular-nums text-zinc-300 hover:border-zinc-700 disabled:opacity-40"
              >
                −0,2s
              </button>

              <button
                type="button"
                disabled={!hasVideo}
                onClick={() => nudge(-0.033)}
                aria-label="Voltar 1 quadro"
                className="inline-flex min-h-11 min-w-11 lg:min-h-9 lg:min-w-9 cursor-pointer items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700 disabled:opacity-40"
                title="-1 frame"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <button
                type="button"
                disabled={!hasVideo}
                onClick={() => nudge(0.033)}
                aria-label="Avançar 1 quadro"
                className="inline-flex min-h-11 min-w-11 lg:min-h-9 lg:min-w-9 cursor-pointer items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700 disabled:opacity-40"
                title="+1 frame"
              >
                <ChevronRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                disabled={!hasVideo}
                onClick={() => nudge(0.2)}
                aria-label="Avançar 0,2 segundos"
                className="inline-flex min-h-11 lg:min-h-9 cursor-pointer items-center rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 font-mono text-xs tabular-nums text-zinc-300 hover:border-zinc-700 disabled:opacity-40"
              >
                +0,2s
              </button>
            </div>

            {/* Speed Selector */}
            <div className="flex items-center gap-1" role="group" aria-label="Velocidade de reprodução">
              {SPEEDS.map((sp) => (
                <button
                  key={sp}
                  type="button"
                  disabled={!hasVideo}
                  onClick={() => applySpeed(sp)}
                  className={`min-h-11 lg:min-h-9 cursor-pointer rounded-lg border px-2.5 font-mono text-xs tabular-nums transition disabled:opacity-40 ${
                    playbackRate === sp
                      ? "border-amber-400 bg-amber-400 font-bold text-zinc-950"
                      : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {sp}x
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
});
