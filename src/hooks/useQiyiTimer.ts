"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  QiyiAudioDecoder,
  type DecodedTimerPacket,
} from "@/lib/qiyiAudioDecoder";

export type QiyiConnectionStatus =
  | "disconnected"
  | "connecting"
  | "waiting_signal"
  | "idle"
  | "hands_ready"
  | "running"
  | "stopped"
  | "error";

export interface AudioInputDevice {
  deviceId: string;
  label: string;
}

interface UseQiyiTimerOptions {
  onSolveFinished: (timeMs: number) => void;
  onSolveStarted?: () => void;
}

export function useQiyiTimer({
  onSolveFinished,
  onSolveStarted,
}: UseQiyiTimerOptions) {
  const [devices, setDevices] = useState<AudioInputDevice[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("");
  const [status, setStatus] = useState<QiyiConnectionStatus>("disconnected");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [signalLevel, setSignalLevel] = useState<number>(0);
  const [liveTimeMs, setLiveTimeMs] = useState<number>(0);
  const [polarityMode, setPolarityMode] = useState<
    "auto" | "normal" | "inverted"
  >("auto");
  const [protocolLabel, setProtocolLabel] = useState<string>("Aguardando sinal");
  const [sampleRate, setSampleRate] = useState<number | null>(null);
  const [activeChannel, setActiveChannel] = useState<"Mono" | "L" | "R" | null>(
    null
  );
  const [packetCount, setPacketCount] = useState<number>(0);
  const [lastRawFrame, setLastRawFrame] = useState<string | null>(null);
  const [recentBytesHex, setRecentBytesHex] = useState<string>("");

  const audioCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const watchdogRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const decoderRef = useRef<QiyiAudioDecoder>(new QiyiAudioDecoder());
  const polarityRef = useRef(polarityMode);
  const statusRef = useRef<QiyiConnectionStatus>(status);
  const preferredStereoChannelRef = useRef<0 | 1>(0);
  const lastUiTickRef = useRef<number>(0);
  const lastPacketAtRef = useRef<number>(0);
  const prevTimeMsRef = useRef<number>(0);
  const frozenCountRef = useRef<number>(0);
  const wasRunningRef = useRef<boolean>(false);
  const recordedCurrentStopRef = useRef<boolean>(false);

  const onSolveFinishedRef = useRef(onSolveFinished);
  const onSolveStartedRef = useRef(onSolveStarted);

  useEffect(() => {
    polarityRef.current = polarityMode;
    statusRef.current = status;
    onSolveFinishedRef.current = onSolveFinished;
    onSolveStartedRef.current = onSolveStarted;
  }, [polarityMode, status, onSolveFinished, onSolveStarted]);

  const refreshDevices = useCallback(async () => {
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.enumerateDevices
    ) {
      return;
    }
    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      const inputs = list
        .filter((d) => d.kind === "audioinput")
        .map((d, i) => ({
          deviceId: d.deviceId,
          label: d.label || `Entrada P2 / Mic ${i + 1}`,
        }));
      setDevices(inputs);
      setSelectedDeviceId((prev) => {
        if (prev && inputs.some((d) => d.deviceId === prev)) return prev;
        return inputs[0]?.deviceId ?? "";
      });
    } catch {
      // ignore permission-restricted enumeration errors
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(() => refreshDevices());
  }, [refreshDevices]);

  const clearAudioResources = useCallback(() => {
    if (watchdogRef.current !== null) {
      clearInterval(watchdogRef.current);
      watchdogRef.current = null;
    }
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  }, []);

  const disconnect = useCallback(() => {
    clearAudioResources();
    wasRunningRef.current = false;
    recordedCurrentStopRef.current = false;
    prevTimeMsRef.current = 0;
    frozenCountRef.current = 0;
    lastPacketAtRef.current = 0;
    setSignalLevel(0);
    setSampleRate(null);
    setActiveChannel(null);
    setPacketCount(0);
    setLastRawFrame(null);
    setRecentBytesHex("");
    setProtocolLabel("Aguardando sinal");
    setStatus("disconnected");
  }, [clearAudioResources]);

  useEffect(() => {
    return () => clearAudioResources();
  }, [clearAudioResources]);

  const handlePacket = useCallback((pkt: DecodedTimerPacket) => {
    lastPacketAtRef.current = Date.now();
    const stats = decoderRef.current.getStats();
    setPacketCount(stats.packetCount);
    setLastRawFrame(pkt.rawFrame);
    setRecentBytesHex(stats.recentBytesHex);
    setLiveTimeMs(pkt.timeMs);
    setProtocolLabel(
      `${pkt.digitsCount === 6 ? "QiYi / Gen4 (ms)" : "Stackmat Gen3 (cs)"} · ${
        pkt.polarity === "inverted" ? "Invertida" : "Normal"
      }`
    );

    const prevTime = prevTimeMsRef.current;
    const isAdvancing = pkt.timeMs > prevTime && prevTime >= 0 && pkt.timeMs > 0;
    const isFrozenNonZero = pkt.timeMs > 0 && pkt.timeMs === prevTime;

    if (isFrozenNonZero) {
      frozenCountRef.current++;
    } else {
      frozenCountRef.current = 0;
    }
    prevTimeMsRef.current = pkt.timeMs;

    // Reset detection
    if (
      pkt.timeMs === 0 &&
      (pkt.reset ||
        pkt.statusChar === "I" ||
        pkt.statusChar === "C" ||
        pkt.statusChar === "A")
    ) {
      wasRunningRef.current = false;
      recordedCurrentStopRef.current = false;
      frozenCountRef.current = 0;
      if (pkt.handsOn) {
        setStatus("hands_ready");
      } else {
        setStatus("idle");
      }
      return;
    }

    // Running detection (either ' ' command OR time actively incrementing)
    if (pkt.running || (!pkt.stopped && isAdvancing)) {
      if (!wasRunningRef.current) {
        wasRunningRef.current = true;
        recordedCurrentStopRef.current = false;
        onSolveStartedRef.current?.();
      }
      setStatus("running");
      return;
    }

    // Stopped detection (either 'S' command, non-running non-zero after running, or frozen non-zero)
    if (
      pkt.stopped ||
      (wasRunningRef.current &&
        pkt.timeMs > 0 &&
        (!pkt.running || frozenCountRef.current >= 2))
    ) {
      if (
        wasRunningRef.current &&
        !recordedCurrentStopRef.current &&
        pkt.timeMs > 0
      ) {
        recordedCurrentStopRef.current = true;
        wasRunningRef.current = false;
        onSolveFinishedRef.current(pkt.timeMs);
      }
      setStatus("stopped");
      return;
    }

    if (pkt.handsOn) {
      setStatus("hands_ready");
      return;
    }

    setStatus("idle");
  }, []);

  const connect = useCallback(
    async (deviceIdOverride?: string) => {
      clearAudioResources();
      wasRunningRef.current = false;
      recordedCurrentStopRef.current = false;
      prevTimeMsRef.current = 0;
      frozenCountRef.current = 0;
      lastPacketAtRef.current = 0;
      setErrorMsg(null);
      setPacketCount(0);
      setLastRawFrame(null);
      setRecentBytesHex("");
      setProtocolLabel("Aguardando sinal");
      setStatus("connecting");

      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices?.getUserMedia
      ) {
        setStatus("error");
        setErrorMsg(
          "Web Audio / Microfone não disponível neste navegador ou contexto HTTP."
        );
        return;
      }

      const targetDeviceId =
        deviceIdOverride !== undefined ? deviceIdOverride : selectedDeviceId;

      try {
        const constraints: MediaStreamConstraints = {
          audio: {
            deviceId: targetDeviceId ? { ideal: targetDeviceId } : undefined,
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
            channelCount: { ideal: 2 },
          },
        };
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        streamRef.current = stream;

        const ctx = new AudioContext();
        audioCtxRef.current = ctx;
        if (ctx.state === "suspended") {
          await ctx.resume();
        }
        setSampleRate(ctx.sampleRate);

        const source = ctx.createMediaStreamSource(stream);
        const processor = ctx.createScriptProcessor(4096, 2, 1);
        processorRef.current = processor;

        decoderRef.current.reset();
        preferredStereoChannelRef.current = 0;

        processor.onaudioprocess = (ev) => {
          const buf = ev.inputBuffer;
          let inputData = buf.getChannelData(0);
          let chLabel: "Mono" | "L" | "R" = "Mono";

          if (buf.numberOfChannels >= 2) {
            const ch0 = buf.getChannelData(0);
            const ch1 = buf.getChannelData(1);
            let peak0 = 0;
            let peak1 = 0;
            for (let i = 0; i < ch0.length; i += 4) {
              const a0 = Math.abs(ch0[i]);
              const a1 = Math.abs(ch1[i]);
              if (a0 > peak0) peak0 = a0;
              if (a1 > peak1) peak1 = a1;
            }
            if (preferredStereoChannelRef.current === 0) {
              if (peak1 > peak0 * 1.25 && peak1 > 0.005) {
                preferredStereoChannelRef.current = 1;
              }
            } else if (peak0 > peak1 * 1.25 && peak0 > 0.005) {
              preferredStereoChannelRef.current = 0;
            }
            if (preferredStereoChannelRef.current === 1) {
              inputData = ch1;
              chLabel = "R";
            } else {
              inputData = ch0;
              chLabel = "L";
            }
          }

          const level = decoderRef.current.processBuffer(
            inputData,
            ctx.sampleRate,
            polarityRef.current,
            handlePacket
          );

          const now = performance.now();
          if (now - lastUiTickRef.current >= 100) {
            lastUiTickRef.current = now;
            setSignalLevel(level);
            setActiveChannel(chLabel);
            const stats = decoderRef.current.getStats();
            if (stats.recentBytesHex) {
              setRecentBytesHex(stats.recentBytesHex);
            }
          }
        };

        const muteGain = ctx.createGain();
        muteGain.gain.value = 0;
        source.connect(processor);
        processor.connect(muteGain);
        muteGain.connect(ctx.destination);

        setStatus("waiting_signal");

        watchdogRef.current = setInterval(() => {
          if (
            lastPacketAtRef.current > 0 &&
            Date.now() - lastPacketAtRef.current > 2500 &&
            statusRef.current !== "waiting_signal" &&
            statusRef.current !== "disconnected" &&
            statusRef.current !== "error"
          ) {
            setStatus("waiting_signal");
            setProtocolLabel("Sem pacotes (aguardando sinal...)");
          }
        }, 1500);

        await refreshDevices();
      } catch (err) {
        setStatus("error");
        setErrorMsg(
          err instanceof Error
            ? `Permissão ou dispositivo P2 indisponível: ${err.message}`
            : "Não foi possível abrir a entrada de áudio P2."
        );
      }
    },
    [clearAudioResources, handlePacket, refreshDevices, selectedDeviceId]
  );

  const selectDevice = useCallback(
    (deviceId: string) => {
      setSelectedDeviceId(deviceId);
      if (
        statusRef.current !== "disconnected" &&
        statusRef.current !== "error"
      ) {
        void connect(deviceId);
      }
    },
    [connect]
  );

  const toggleInvertPolarity = useCallback(() => {
    setPolarityMode((prev) =>
      prev === "auto" ? "inverted" : prev === "inverted" ? "normal" : "auto"
    );
  }, []);

  return {
    devices,
    selectedDeviceId,
    setSelectedDeviceId,
    selectDevice,
    status,
    errorMsg,
    signalLevel,
    liveTimeMs,
    polarityMode,
    protocolLabel,
    sampleRate,
    activeChannel,
    packetCount,
    lastRawFrame,
    recentBytesHex,
    connect,
    disconnect,
    refreshDevices,
    toggleInvertPolarity,
  };
}
