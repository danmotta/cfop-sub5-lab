/**
 * Pure Web Audio RS-232 1200 baud (8N1) decoder for QiYi Timer (Gen4 6-digit ms)
 * and Stackmat Gen3 (5-digit cs) over a 3.5mm P2 audio jack.
 *
 * Designed specifically for AC-coupled PC mic / line-in audio hardware:
 *   - Differential slope/edge detection with adaptive AGC & hysteresis (immune to
 *     DC bias and high-pass exponential droop during idle / repeated bits)
 *   - Run-length bit recovery with resync on every edge (tolerates ±5% baud drift)
 *   - Supports both Normal & Inverted RS-232 polarity in "auto" mode
 *   - Supports both 6-digit QiYi/Gen4 and 5-digit Gen3 frames with \r\n, \n\r, \r or \n
 */

export interface DecodedTimerPacket {
  statusChar: string;
  timeMs: number;
  digitsCount: 5 | 6;
  running: boolean;
  handsOn: boolean;
  stopped: boolean;
  reset: boolean;
  polarity: "normal" | "inverted";
  rawFrame: string;
}

export interface QiyiDecoderStats {
  packetCount: number;
  lastRawFrame: string | null;
  detectedPolarity: "normal" | "inverted" | null;
  recentBytesHex: string;
}

const VALID_CMDS = new Set(["I", "A", " ", "S", "L", "R", "C"]);

class UartPacketParser {
  private state: "WAIT_START" | "DATA" | "STOP" = "WAIT_START";
  private bitIdx = 0;
  private currentByte = 0;
  private consecutiveOnes = 0;
  private packetBytes: number[] = [];
  public recentBytes: number[] = [];
  public packetCount = 0;
  public lastRawFrame: string | null = null;

  constructor(private readonly polarity: "normal" | "inverted") {}

  reset() {
    this.state = "WAIT_START";
    this.bitIdx = 0;
    this.currentByte = 0;
    this.consecutiveOnes = 0;
    this.packetBytes = [];
    this.recentBytes = [];
    this.packetCount = 0;
    this.lastRawFrame = null;
  }

  feedBit(bit: 0 | 1, onPacket: (pkt: DecodedTimerPacket) => void) {
    if (bit === 1) {
      this.consecutiveOnes++;
    } else {
      this.consecutiveOnes = 0;
    }

    if (this.state === "WAIT_START") {
      if (bit === 0) {
        this.state = "DATA";
        this.bitIdx = 0;
        this.currentByte = 0;
      }
      return;
    }

    if (this.state === "DATA") {
      this.currentByte |= bit << this.bitIdx;
      this.bitIdx++;
      if (this.bitIdx >= 8) {
        this.state = "STOP";
      }
      return;
    }

    // STOP state
    if (bit === 1) {
      this.pushByte(this.currentByte, onPacket);
      this.state = "WAIT_START";
    } else {
      // Framing error: reset packet buffer and treat long lows or next idle to resync
      this.packetBytes = [];
      this.state = "WAIT_START";
    }
  }

  flushIdleIfNeeded() {
    if (this.consecutiveOnes >= 10 && this.state !== "WAIT_START") {
      this.state = "WAIT_START";
      this.packetBytes = [];
    }
  }

  private pushByte(
    byteVal: number,
    onPacket: (pkt: DecodedTimerPacket) => void
  ) {
    this.recentBytes.push(byteVal);
    if (this.recentBytes.length > 10) {
      this.recentBytes.shift();
    }

    this.packetBytes.push(byteVal);
    if (this.packetBytes.length > 18) {
      this.packetBytes.shift();
    }

    // Check packet whenever CR (13) or LF (10) terminates a frame (\r\n, \n\r, \r, \n)
    if (byteVal === 10 || byteVal === 13) {
      const len = this.packetBytes.length;

      // Try Gen4/QiYi 9-byte window: [cmd, d0..d5, checksum, term]
      if (len >= 9) {
        const pkt6 = this.tryParsePacket(this.packetBytes.slice(len - 9, len - 1), 6);
        if (pkt6) {
          this.packetCount++;
          this.lastRawFrame = pkt6.rawFrame;
          this.packetBytes = [];
          onPacket(pkt6);
          return;
        }
      }

      // Try Gen3 8-byte window: [cmd, d0..d4, checksum, term]
      if (len >= 8) {
        const pkt5 = this.tryParsePacket(this.packetBytes.slice(len - 8, len - 1), 5);
        if (pkt5) {
          this.packetCount++;
          this.lastRawFrame = pkt5.rawFrame;
          this.packetBytes = [];
          onPacket(pkt5);
        }
      }
    }
  }

  private tryParsePacket(
    bytes: number[],
    digitsCount: 5 | 6
  ): DecodedTimerPacket | null {
    if (bytes.length !== digitsCount + 2) return null;
    const cmd = String.fromCharCode(bytes[0]);
    if (!VALID_CMDS.has(cmd)) return null;

    let digitSum = 0;
    const digits: number[] = [];
    let digitsStr = "";
    for (let i = 1; i <= digitsCount; i++) {
      const ch = bytes[i];
      if (ch < 48 || ch > 57) return null;
      const d = ch - 48;
      digits.push(d);
      digitsStr += String(d);
      digitSum += d;
    }

    const checksumByte = bytes[1 + digitsCount];
    if (checksumByte !== 64 + digitSum) return null;

    const mins = digits[0];
    const secs = digits[1] * 10 + digits[2];
    const sub =
      digitsCount === 6
        ? digits[3] * 100 + digits[4] * 10 + digits[5]
        : (digits[3] * 10 + digits[4]) * 10;

    const timeMs = mins * 60000 + secs * 1000 + sub;

    return {
      statusChar: cmd,
      timeMs,
      digitsCount,
      running: cmd === " ",
      handsOn: cmd === "A" || cmd === "L" || cmd === "R" || cmd === "C",
      stopped: cmd === "S",
      reset: cmd === "I" && timeMs === 0,
      polarity: this.polarity,
      rawFrame: `${cmd === " " ? "_" : cmd} ${digitsStr}`,
    };
  }
}

class AdaptiveEdgeDemodulator {
  private ringBuf: Float32Array = new Float32Array(16);
  private ringSize = 6;
  private ringIdx = 0;
  private s1 = 0;
  private s2 = 0;
  private noiseEst = 0.001;
  private peakDelta = 0.002;
  private curBit: 0 | 1 = 1;
  private runSamples = 0;
  private idleFlushed = true;

  reset() {
    this.ringBuf.fill(0);
    this.ringIdx = 0;
    this.s1 = 0;
    this.s2 = 0;
    this.noiseEst = 0.001;
    this.peakDelta = 0.002;
    this.curBit = 1;
    this.runSamples = 0;
    this.idleFlushed = true;
  }

  feedSample(
    rawSample: number,
    samplesPerBit: number,
    emitBits: (bit: 0 | 1, count: number, isIdleFlush: boolean) => void
  ) {
    // 3-sample moving average suppresses white-noise spikes without distorting 1200 baud (~37 samples/bit)
    const s = (rawSample + this.s1 + this.s2) / 3;
    this.s2 = this.s1;
    this.s1 = rawSample;

    const lag = Math.min(
      this.ringBuf.length - 1,
      Math.max(2, Math.round(samplesPerBit * 0.14))
    );
    if (lag !== this.ringSize) {
      this.ringSize = lag;
      this.ringIdx = 0;
      this.ringBuf.fill(s);
    }

    const prev = this.ringBuf[this.ringIdx];
    this.ringBuf[this.ringIdx] = s;
    this.ringIdx = (this.ringIdx + 1) % this.ringSize;

    const delta = s - prev;
    const absDelta = Math.abs(delta);

    // Slow peak decay holds threshold steady across ~80ms inter-packet gaps
    this.peakDelta = Math.max(0.0005, this.peakDelta * 0.99992, absDelta);
    if (absDelta < Math.max(0.05, this.noiseEst * 3.5)) {
      this.noiseEst = this.noiseEst * 0.985 + absDelta * 0.015;
    }

    const thresh = Math.max(0.0006, this.peakDelta * 0.3, this.noiseEst * 3.8);
    const minRunSamples = Math.max(2, Math.round(samplesPerBit * 0.35));
    const idleFlushSamples = Math.round(samplesPerBit * 12);

    this.runSamples++;

    // After idle silence (>= 12 bit-periods), trust the physical polarity of the incoming edge
    if (this.idleFlushed) {
      if (delta > thresh) {
        emitBits(0, 12, true);
        this.curBit = 1;
        this.runSamples = 1;
        this.idleFlushed = false;
        return;
      }
      if (delta < -thresh) {
        emitBits(1, 12, true);
        this.curBit = 0;
        this.runSamples = 1;
        this.idleFlushed = false;
        return;
      }
      return;
    }

    if (
      this.curBit === 0 &&
      delta > thresh &&
      this.runSamples >= minRunSamples
    ) {
      const bitCount = Math.min(
        20,
        Math.max(1, Math.round(this.runSamples / samplesPerBit))
      );
      emitBits(0, bitCount, false);
      this.curBit = 1;
      this.runSamples = 1;
      return;
    }

    if (
      this.curBit === 1 &&
      delta < -thresh &&
      this.runSamples >= minRunSamples
    ) {
      const bitCount = Math.min(
        20,
        Math.max(1, Math.round(this.runSamples / samplesPerBit))
      );
      emitBits(1, bitCount, false);
      this.curBit = 0;
      this.runSamples = 1;
      return;
    }

    // Flush trailing stop-bit + idle bits immediately after a packet ends
    if (this.runSamples >= idleFlushSamples) {
      emitBits(this.curBit, 12, true);
      this.idleFlushed = true;
    }
  }
}

export class QiyiAudioDecoder {
  private demod = new AdaptiveEdgeDemodulator();
  private normalParser = new UartPacketParser("normal");
  private invertedParser = new UartPacketParser("inverted");
  public detectedPolarity: "normal" | "inverted" | null = null;

  reset() {
    this.demod.reset();
    this.normalParser.reset();
    this.invertedParser.reset();
    this.detectedPolarity = null;
  }

  getStats(): QiyiDecoderStats {
    const activeParser =
      this.detectedPolarity === "inverted"
        ? this.invertedParser
        : this.detectedPolarity === "normal"
          ? this.normalParser
          : this.normalParser.packetCount >= this.invertedParser.packetCount
            ? this.normalParser
            : this.invertedParser;

    const bytesSource =
      activeParser.recentBytes.length > 0
        ? activeParser.recentBytes
        : this.normalParser.recentBytes.length > 0
          ? this.normalParser.recentBytes
          : this.invertedParser.recentBytes;

    return {
      packetCount:
        this.normalParser.packetCount + this.invertedParser.packetCount,
      lastRawFrame:
        activeParser.lastRawFrame ??
        this.normalParser.lastRawFrame ??
        this.invertedParser.lastRawFrame,
      detectedPolarity: this.detectedPolarity,
      recentBytesHex: bytesSource
        .slice(-8)
        .map((b) => b.toString(16).toUpperCase().padStart(2, "0"))
        .join(" "),
    };
  }

  processBuffer(
    samples: Float32Array,
    sampleRate: number,
    polarityMode: "auto" | "normal" | "inverted",
    onPacket: (pkt: DecodedTimerPacket) => void
  ): number {
    const samplesPerBit = sampleRate / 1200;
    let peak = 0;

    for (let i = 0; i < samples.length; i++) {
      const s = samples[i];
      const abs = Math.abs(s);
      if (abs > peak) peak = abs;

      this.demod.feedSample(s, samplesPerBit, (bit, count, isIdleFlush) => {
        const invBit: 0 | 1 = bit === 1 ? 0 : 1;

        if (polarityMode === "normal" || polarityMode === "auto") {
          for (let k = 0; k < count; k++) {
            this.normalParser.feedBit(bit, (pkt) => {
              if (polarityMode === "auto") {
                this.detectedPolarity = "normal";
              }
              onPacket(pkt);
            });
          }
          if (isIdleFlush) {
            this.normalParser.flushIdleIfNeeded();
          }
        }

        if (polarityMode === "inverted" || polarityMode === "auto") {
          for (let k = 0; k < count; k++) {
            this.invertedParser.feedBit(invBit, (pkt) => {
              if (polarityMode === "auto") {
                this.detectedPolarity = "inverted";
              }
              onPacket(pkt);
            });
          }
          if (isIdleFlush) {
            this.invertedParser.flushIdleIfNeeded();
          }
        }
      });
    }

    // Nonlinear meter curve so quiet 1-5% mic inputs remain clearly visible
    return Math.min(100, Math.round(Math.pow(peak, 0.65) * 120));
  }
}
