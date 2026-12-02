"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { MetronomeSettings } from "@/types/cfop";

export type MetronomeController = ReturnType<typeof useMetronome>;

export function useMetronome(
  settings: MetronomeSettings,
  onUpdateSettings: (patch: Partial<MetronomeSettings>) => void
) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentBeat, setCurrentBeat] = useState(0); // 0..3
  const [cleanStreak, setCleanStreak] = useState(0);
  const [rampNotice, setRampNotice] = useState<string | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const nextNoteTimeRef = useRef<number>(0);
  const beatCounterRef = useRef<number>(0);
  const timerIdRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const settingsRef = useRef(settings);
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  const ensureAudioContext = useCallback(() => {
    if (typeof window === "undefined") return null;
    if (!audioCtxRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        audioCtxRef.current = new AudioCtx();
      }
    }
    if (audioCtxRef.current && audioCtxRef.current.state === "suspended") {
      void audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  }, []);

  const scheduleClick = useCallback((time: number, beatIdx: number) => {
    const ctx = audioCtxRef.current;
    if (!ctx) return;
    const s = settingsRef.current;
    const isAccent = s.accentEvery4 && beatIdx % 4 === 0;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const vol = Math.max(0.05, Math.min(1, s.volume));

    if (s.soundType === "woodblock") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(isAccent ? 1280 : 880, time);
      osc.frequency.exponentialRampToValueAtTime(isAccent ? 760 : 520, time + 0.035);
      gain.gain.setValueAtTime(vol * (isAccent ? 0.55 : 0.35), time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.045);
    } else if (s.soundType === "beep") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(isAccent ? 1100 : 760, time);
      gain.gain.setValueAtTime(vol * (isAccent ? 0.42 : 0.26), time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.055);
    } else {
      // crisp click
      osc.type = "square";
      osc.frequency.setValueAtTime(isAccent ? 1450 : 980, time);
      gain.gain.setValueAtTime(vol * (isAccent ? 0.32 : 0.18), time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.024);
    }

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(time);
    osc.stop(time + 0.065);
  }, []);

  const stop = useCallback(() => {
    if (timerIdRef.current) {
      clearInterval(timerIdRef.current);
      timerIdRef.current = null;
    }
    setIsPlaying(false);
    setCurrentBeat(0);
    beatCounterRef.current = 0;
  }, []);

  const start = useCallback(() => {
    const ctx = ensureAudioContext();
    if (!ctx) return;
    if (timerIdRef.current) clearInterval(timerIdRef.current);

    beatCounterRef.current = 0;
    nextNoteTimeRef.current = ctx.currentTime + 0.03;
    setIsPlaying(true);

    timerIdRef.current = setInterval(() => {
      const c = audioCtxRef.current;
      if (!c) return;
      const lookaheadSec = 0.1;
      while (nextNoteTimeRef.current < c.currentTime + lookaheadSec) {
        const beatNum = beatCounterRef.current % 4;
        scheduleClick(nextNoteTimeRef.current, beatNum);
        const scheduledBeat = beatNum;
        setCurrentBeat(scheduledBeat);
        const secPerBeat = 60 / Math.max(40, Math.min(260, settingsRef.current.bpm));
        nextNoteTimeRef.current += secPerBeat;
        beatCounterRef.current += 1;
      }
    }, 25);
  }, [ensureAudioContext, scheduleClick]);

  const toggle = useCallback(() => {
    if (isPlaying) stop();
    else start();
  }, [isPlaying, start, stop]);

  // Play an alert tone (e.g. >0.20s pause detected in Slow Solves)
  const playAlertTone = useCallback(() => {
    const ctx = ensureAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.setValueAtTime(220, now + 0.09);
    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.23);
  }, [ensureAudioContext]);

  const onTimerStart = useCallback(() => {
    if (settingsRef.current.syncWithTimer) {
      start();
    }
  }, [start]);

  const onTimerStop = useCallback(() => {
    if (settingsRef.current.syncWithTimer) {
      stop();
    }
  }, [stop]);

  const recordSolveQuality = useCallback(
    (isClean: boolean) => {
      if (!settingsRef.current.rampEnabled) return;
      if (!isClean) {
        setCleanStreak(0);
        return;
      }
      setCleanStreak((prev) => {
        const next = prev + 1;
        if (next >= settingsRef.current.rampEveryClean) {
          const nextBpm = Math.min(
            240,
            settingsRef.current.bpm + settingsRef.current.rampStep
          );
          if (nextBpm > settingsRef.current.bpm) {
            onUpdateSettings({ bpm: nextBpm });
            setRampNotice(
              `Rampa: +${settingsRef.current.rampStep} BPM → ${nextBpm} BPM!`
            );
            setTimeout(() => setRampNotice(null), 2800);
          }
          return 0;
        }
        return next;
      });
    },
    [onUpdateSettings]
  );

  useEffect(() => {
    return () => {
      if (timerIdRef.current) clearInterval(timerIdRef.current);
    };
  }, []);

  return {
    isPlaying,
    currentBeat,
    cleanStreak,
    rampNotice,
    tpsEquivalent: Number((settings.bpm / 60).toFixed(2)),
    start,
    stop,
    toggle,
    onTimerStart,
    onTimerStop,
    recordSolveQuality,
    playAlertTone,
  };
}
