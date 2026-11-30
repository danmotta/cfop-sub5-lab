import { parseManualTimeInput } from "@/lib/timerUtils";
import { mapCsTimerScrambleType } from "@/lib/wcaEvents";
import type { ScrambleTypeId, TimerPenalty, TimerSolve } from "@/types/cfop";

export interface CsTimerParsedSession {
  sourceKey: string;
  name: string;
  scrambleType: ScrambleTypeId;
  solves: TimerSolve[];
}

export interface ParsedCsTimerImport {
  format: "json_full" | "text_session";
  sessions: CsTimerParsedSession[];
  warnings: string[];
}

function parseCsTimerJsonSolve(
  entry: unknown,
  idx: number,
  scrambleType: ScrambleTypeId
): TimerSolve | null {
  if (!Array.isArray(entry) || entry.length < 2) return null;
  const timePair = entry[0];
  if (!Array.isArray(timePair) || timePair.length < 2) return null;

  const rawPen = Number(timePair[0]);
  const rawTimeMs = Number(timePair[1]);
  if (!Number.isFinite(rawTimeMs) || rawTimeMs <= 0) return null;

  let penalty: TimerPenalty = "OK";
  if (rawPen === -1) penalty = "DNF";
  else if (rawPen === 2000) penalty = "+2";

  const scramble = typeof entry[1] === "string" ? entry[1].trim() : "";
  const comment =
    typeof entry[2] === "string" && entry[2].trim() ? entry[2].trim() : undefined;
  const tsSec = Number(entry[3]);
  const timestamp =
    Number.isFinite(tsSec) && tsSec > 0 ? tsSec * 1000 : Date.now() + idx;

  return {
    id: `cst-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    timeMs: Math.round(rawTimeMs),
    penalty,
    scramble,
    scrambleType,
    timestamp,
    comment,
  };
}

function parseTimeToken(token: string): {
  timeMs: number;
  penalty: TimerPenalty;
} | null {
  const clean = token.trim();
  if (!clean) return null;

  // DNF(12.345) or DNF
  const dnfMatch = clean.match(/^DNF(?:\(([^)]+)\))?$/i);
  if (dnfMatch) {
    const innerMs = dnfMatch[1] ? parseManualTimeInput(dnfMatch[1]) : 1000;
    return { timeMs: innerMs ?? 1000, penalty: "DNF" };
  }

  // 12.345+ (+2 already included in csTimer text export, subtract 2000ms if >2000 so effective time stays exact!)
  if (clean.endsWith("+")) {
    const totalMs = parseManualTimeInput(clean.slice(0, -1));
    if (!totalMs) return null;
    const baseMs = totalMs > 2000 ? totalMs - 2000 : totalMs;
    return { timeMs: baseMs, penalty: "+2" };
  }

  const ms = parseManualTimeInput(clean);
  if (!ms) return null;
  return { timeMs: ms, penalty: "OK" };
}

function splitCsvLine(line: string, sep: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === sep && !inQuotes) {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

/**
 * Parses either a full csTimer JSON backup (.txt) or a single-session CSV/text export (.txt).
 */
export function parseCsTimerFile(content: string): ParsedCsTimerImport {
  const trimmed = content.trim();
  const warnings: string[] = [];

  if (!trimmed) {
    return { format: "text_session", sessions: [], warnings: ["Arquivo vazio."] };
  }

  // 1. Full JSON csTimer export
  if (trimmed.startsWith("{")) {
    try {
      const obj = JSON.parse(trimmed) as Record<string, unknown>;
      let sessionMetaMap: Record<
        string,
        { name?: string | number; opt?: { scrType?: string } }
      > = {};

      if (
        obj.properties &&
        typeof obj.properties === "object" &&
        typeof (obj.properties as Record<string, unknown>).sessionData === "string"
      ) {
        try {
          sessionMetaMap = JSON.parse(
            (obj.properties as Record<string, string>).sessionData
          );
        } catch {
          warnings.push("Não foi possível ler metadados de sessão (properties.sessionData).");
        }
      }

      const sessions: CsTimerParsedSession[] = [];
      const sessionKeys = Object.keys(obj)
        .filter((k) => /^session\d+$/.test(k))
        .sort((a, b) => Number(a.slice(7)) - Number(b.slice(7)));

      for (const key of sessionKeys) {
        const rawArr = obj[key];
        if (!Array.isArray(rawArr) || rawArr.length === 0) continue;
        const numKey = key.slice(7);
        const meta = sessionMetaMap[numKey];
        const rawName = meta?.name ? String(meta.name) : `csTimer Sessão ${numKey}`;
        const scrambleType = mapCsTimerScrambleType(meta?.opt?.scrType);

        const solves: TimerSolve[] = [];
        for (let i = 0; i < rawArr.length; i++) {
          const parsed = parseCsTimerJsonSolve(rawArr[i], i, scrambleType);
          if (parsed) solves.push(parsed);
        }
        if (solves.length > 0) {
          sessions.push({
            sourceKey: key,
            name: rawName,
            scrambleType,
            solves,
          });
        }
      }

      if (sessions.length === 0) {
        warnings.push("Nenhuma sessão com tempos válidos encontrada no JSON do csTimer.");
      }

      return { format: "json_full", sessions, warnings };
    } catch {
      warnings.push("O arquivo começa com '{' mas não é um JSON válido do csTimer.");
      return { format: "json_full", sessions: [], warnings };
    }
  }

  // 2. Single-session CSV / Plain text export
  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const solves: TimerSolve[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^(no\.|#|session|time list)/i.test(line)) continue;

    // CSV style: No.;Time;Comment;Scramble;Date;Time
    if (line.includes(";")) {
      const cols = splitCsvLine(line, ";");
      const timeToken = cols[1] ?? cols[0];
      const parsedTime = parseTimeToken(timeToken);
      if (!parsedTime) continue;
      const comment = cols[2] || undefined;
      const scramble = cols[3] || "";
      const dateMs = cols[4] ? Date.parse(cols[4]) : NaN;
      solves.push({
        id: `cst-csv-${Date.now()}-${i}`,
        timeMs: parsedTime.timeMs,
        penalty: parsedTime.penalty,
        scramble,
        scrambleType: "333",
        timestamp: Number.isFinite(dateMs) ? dateMs : Date.now() + i,
        comment,
      });
      continue;
    }

    // Numbered csTimer text line: "1. 10.425   R U R' ..." or "1) 10.42+   F R U..."
    const lineMatch = line.match(/^(?:\d+[.)]\s*)?(\S+)(?:\s+(.*))?$/);
    if (lineMatch) {
      const parsedTime = parseTimeToken(lineMatch[1]);
      if (!parsedTime) continue;
      let rest = (lineMatch[2] ?? "").trim();
      let comment: string | undefined = undefined;
      const commentMatch = rest.match(/\[([^\]]+)\]/);
      if (commentMatch) {
        comment = commentMatch[1].trim();
        rest = rest.replace(commentMatch[0], "").trim();
      }
      solves.push({
        id: `cst-txt-${Date.now()}-${i}`,
        timeMs: parsedTime.timeMs,
        penalty: parsedTime.penalty,
        scramble: rest,
        scrambleType: "333",
        timestamp: Date.now() + i,
        comment,
      });
    }
  }

  if (solves.length === 0) {
    warnings.push("Não foram encontrados tempos válidos no texto importado.");
  }

  return {
    format: "text_session",
    sessions:
      solves.length > 0
        ? [
            {
              sourceKey: "text-1",
              name: "csTimer Importada",
              scrambleType: "333",
              solves,
            },
          ]
        : [],
    warnings,
  };
}
