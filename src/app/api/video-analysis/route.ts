import { NextRequest, NextResponse } from "next/server";
import {
  extractYouTubeVideoId,
  getPuzzleLabel,
  normalizeYouTubeUrl,
} from "@/lib/videoAnalysisUtils";
import type {
  VideoAnalysisApiRequest,
  VideoAnalysisApiResponse,
  VideoPauseEvent,
  VideoPauseKind,
} from "@/types/videoAnalysis";

export const maxDuration = 60;

const DEFAULT_MODEL_CHAIN = [
  "gemini-3.6-flash",
  "gemini-3.5-flash",
  "gemini-flash-latest",
];

function getModelCandidates(): string[] {
  const configured = process.env.GEMINI_MODEL?.trim();
  const list = configured
    ? [configured, ...DEFAULT_MODEL_CHAIN]
    : [...DEFAULT_MODEL_CHAIN];
  return Array.from(new Set(list));
}

function buildGeminiEndpoint(model: string): string {
  return `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
}

const RETRYABLE_MODEL_STATUSES = new Set([404, 500, 503]);

const ALLOWED_PAUSE_KINDS = new Set<VideoPauseKind>([
  "pause",
  "lockup",
  "rotation",
  "regrip",
]);

const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    solveStartSec: { type: "NUMBER" },
    solveEndSec: { type: "NUMBER" },
    confidence: {
      type: "STRING",
      enum: ["alta", "media", "baixa"],
    },
    summary: { type: "STRING" },
    primaryBottleneck: { type: "STRING" },
    strengths: {
      type: "ARRAY",
      items: { type: "STRING" },
    },
    improvements: {
      type: "ARRAY",
      items: { type: "STRING" },
    },
    suggestedReconstruction: { type: "STRING" },
    phases: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          key: { type: "STRING" },
          label: { type: "STRING" },
          startSec: { type: "NUMBER" },
          endSec: { type: "NUMBER" },
          highlight: { type: "STRING" },
        },
        required: ["key", "label", "startSec", "endSec"],
      },
    },
    pauses: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          timestampSec: { type: "NUMBER" },
          durationSec: { type: "NUMBER" },
          kind: {
            type: "STRING",
            enum: ["pause", "lockup", "rotation", "regrip"],
          },
          description: { type: "STRING" },
        },
        required: ["timestampSec", "durationSec", "kind", "description"],
      },
    },
  },
  required: [
    "solveStartSec",
    "solveEndSec",
    "confidence",
    "summary",
    "primaryBottleneck",
    "strengths",
    "improvements",
    "phases",
    "pauses",
  ],
};

function buildPrompt(body: VideoAnalysisApiRequest): string {
  const puzzleName = body.puzzleLabel || getPuzzleLabel(body.puzzle);
  const phaseList = body.phasePresets
    .map((p) => `- key="${p.key}" label="${p.label}"`)
    .join("\n");

  const windowNote =
    typeof body.solveStartSec === "number" &&
    typeof body.solveEndSec === "number" &&
    body.solveEndSec > body.solveStartSec
      ? `Janela estimada da solve indicada pelo usuário: de ${body.solveStartSec.toFixed(2)}s até ${body.solveEndSec.toFixed(2)}s.`
      : "Identifique você mesmo o instante exato de início (primeiro movimento após soltar o timer) e término (cubo resolvido / mãos no timer).";

  const scrambleNote = body.scramble?.trim()
    ? `Scramble informado: ${body.scramble.trim()}`
    : "Scramble não informado.";

  const modeNote =
    body.mode === "keyframes"
      ? "Você recebeu uma sequência de quadros (keyframes) extraídos do vídeo, cada um precedido pelo timestamp [t=X.XXs]. Use esses timestamps reais para estimar fases e pausas e seja honesto na confiança (normalmente 'media' ou 'baixa' para movimentos finos)."
      : "Você recebeu o vídeo completo. Estime os timestamps em segundos com precisão decimal (ex.: 4.25).";

  return [
    `Você é um treinador especialista em speedcubing (${puzzleName}) analisando uma resolução em vídeo.`,
    "Responda EXCLUSIVAMENTE em português do Brasil (pt-BR), de forma objetiva, técnica e prática.",
    modeNote,
    windowNote,
    scrambleNote,
    "As fases que você DEVE preencher em `phases` (na ordem lógica, mantendo exatamente `key` e `label`):",
    phaseList,
    "Regras importantes:",
    "1. Use segundos decimais coerentes e crescentes (`startSec` <= `endSec`, `solveStartSec` <= `solveEndSec`).",
    "2. Em `pauses`, liste apenas hesitações, pausas de lookahead, lockups, rotações excessivas ou regrips realmente visíveis (se não houver certeza, retorne lista curta).",
    "3. Em `suggestedReconstruction`, forneça notação WCA SOMENTE se os giros estiverem visualmente claros; caso contrário deixe string vazia \"\" e reduza `confidence` para 'media' ou 'baixa'. Nunca invente giros sem suporte visual.",
    "4. Em `strengths`, traga 2–3 pontos fortes reais observados.",
    "5. Em `improvements`, traga 3 ações práticas e específicas de treino para melhorar a solve.",
    "6. Em `primaryBottleneck`, resuma em 1 frase curta qual foi o maior gargalo técnico ou de tempo.",
  ].join("\n\n");
}

function sanitizeFinite(val: unknown, fallback = 0): number {
  const n = typeof val === "number" ? val : Number(val);
  return Number.isFinite(n) && n >= 0 ? Number(n.toFixed(2)) : fallback;
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "Chave GEMINI_API_KEY não configurada no servidor. Defina GEMINI_API_KEY em .env.local (local) ou nas variáveis de ambiente da Vercel para ativar a análise automática por IA.",
      },
      { status: 503 }
    );
  }

  let body: VideoAnalysisApiRequest;
  try {
    body = (await req.json()) as VideoAnalysisApiRequest;
  } catch {
    return NextResponse.json(
      { error: "Corpo da requisição inválido (JSON esperado)." },
      { status: 400 }
    );
  }

  if (
    !body ||
    (body.mode !== "youtube" &&
      body.mode !== "inline_video" &&
      body.mode !== "keyframes")
  ) {
    return NextResponse.json(
      { error: "Modo de análise inválido. Use youtube, inline_video ou keyframes." },
      { status: 400 }
    );
  }

  if (!body.puzzle || !Array.isArray(body.phasePresets) || body.phasePresets.length === 0) {
    return NextResponse.json(
      { error: "Modalidade (puzzle) e lista de fases são obrigatórios." },
      { status: 400 }
    );
  }

  const parts: Array<Record<string, unknown>> = [];

  if (body.mode === "youtube") {
    const videoId = extractYouTubeVideoId(body.youtubeUrl ?? "");
    if (!videoId) {
      return NextResponse.json(
        { error: "Informe um link público válido do YouTube." },
        { status: 400 }
      );
    }
    parts.push({
      fileData: {
        fileUri: normalizeYouTubeUrl(videoId),
      },
    });
  } else if (body.mode === "inline_video") {
    if (!body.videoBase64 || typeof body.videoBase64 !== "string") {
      return NextResponse.json(
        { error: "Dados do vídeo ausentes para análise inline." },
        { status: 400 }
      );
    }
    const mime =
      typeof body.videoMimeType === "string" &&
      body.videoMimeType.startsWith("video/")
        ? body.videoMimeType
        : "video/mp4";
    parts.push({
      inlineData: {
        mimeType: mime,
        data: body.videoBase64,
      },
    });
  } else {
    if (!Array.isArray(body.keyframes) || body.keyframes.length === 0) {
      return NextResponse.json(
        { error: "Nenhum quadro (keyframe) enviado para análise." },
        { status: 400 }
      );
    }
    const limited = body.keyframes.slice(0, 28);
    for (const frame of limited) {
      if (!frame || typeof frame.dataBase64 !== "string" || !frame.dataBase64) {
        continue;
      }
      const ts = sanitizeFinite(frame.timestampSec, 0);
      parts.push({ text: `[t=${ts.toFixed(2)}s]` });
      parts.push({
        inlineData: {
          mimeType: "image/jpeg",
          data: frame.dataBase64,
        },
      });
    }
  }

  parts.push({ text: buildPrompt(body) });

  const models = getModelCandidates();
  const deadlineMs = Date.now() + 55000;

  try {
    let geminiRes: Response | null = null;
    let usedModel = models[0];
    let lastStatus = 502;

    for (let i = 0; i < models.length; i++) {
      const candidateModel = models[i];
      const remainingMs = deadlineMs - Date.now();
      if (remainingMs <= 1500) {
        const timeoutErr = new Error("Timeout total atingido.");
        timeoutErr.name = "AbortError";
        throw timeoutErr;
      }

      const controller = new AbortController();
      const attemptTimeoutId = setTimeout(
        () => controller.abort(),
        remainingMs
      );

      let res: Response;
      try {
        res = await fetch(`${buildGeminiEndpoint(candidateModel)}?key=${apiKey}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ role: "user", parts }],
            generationConfig: {
              responseMimeType: "application/json",
              responseSchema: RESPONSE_SCHEMA,
              temperature: 0.2,
            },
          }),
        });
      } finally {
        clearTimeout(attemptTimeoutId);
      }

      if (res.ok) {
        geminiRes = res;
        usedModel = candidateModel;
        break;
      }

      const errText = await res.text().catch(() => "");
      lastStatus = res.status;
      console.error(
        `[video-analysis] Gemini error (${candidateModel}, HTTP ${res.status}):`,
        errText
      );

      if (res.status === 429) {
        return NextResponse.json(
          {
            error:
              "Limite de requisições da API do Gemini atingido (429). Aguarde alguns instantes e tente novamente.",
          },
          { status: 429 }
        );
      }

      if (
        body.mode === "youtube" &&
        (res.status === 400 ||
          res.status === 403 ||
          /youtube|video|access|private|unavailable|fetch/i.test(errText))
      ) {
        return NextResponse.json(
          {
            error:
              "Não foi possível acessar esse vídeo do YouTube. Verifique se ele é público (não privado) ou envie o arquivo local.",
          },
          { status: 422 }
        );
      }

      const hasNext = i < models.length - 1;
      if (RETRYABLE_MODEL_STATUSES.has(res.status) && hasNext) {
        continue;
      }

      if (res.status === 503) {
        return NextResponse.json(
          {
            error:
              "Os modelos de IA do Gemini estão com alta demanda temporária. Aguarde alguns segundos e tente novamente.",
          },
          { status: 503 }
        );
      }

      if (res.status === 404) {
        return NextResponse.json(
          {
            error:
              "Nenhum modelo de IA configurado está disponível no momento. Revise GEMINI_MODEL nas variáveis de ambiente.",
          },
          { status: 502 }
        );
      }

      return NextResponse.json(
        {
          error: `Erro na API do Gemini (${lastStatus}). Tente novamente em instantes.`,
        },
        { status: 502 }
      );
    }

    if (!geminiRes) {
      return NextResponse.json(
        {
          error:
            "Não foi possível obter resposta dos modelos de IA do Gemini no momento. Tente novamente.",
        },
        { status: 503 }
      );
    }

    const payload = (await geminiRes.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const rawText =
      payload.candidates?.[0]?.content?.parts
        ?.map((p) => p.text ?? "")
        .join("")
        .trim() ?? "";

    if (!rawText) {
      return NextResponse.json(
        {
          error:
            "A IA não retornou dados estruturados para este vídeo. Tente marcar a janela da solve ou enviar outro clipe.",
        },
        { status: 422 }
      );
    }

    const parsed = JSON.parse(rawText) as Partial<VideoAnalysisApiResponse>;

    const solveStartSec = sanitizeFinite(
      parsed.solveStartSec,
      body.solveStartSec ?? 0
    );
    const solveEndSec = Math.max(
      solveStartSec,
      sanitizeFinite(parsed.solveEndSec, body.solveEndSec ?? solveStartSec)
    );

    const presetKeys = new Set(body.phasePresets.map((p) => p.key));
    const rawPhases = Array.isArray(parsed.phases) ? parsed.phases : [];
    const phases = body.phasePresets.map((preset) => {
      const found = rawPhases.find(
        (ph) =>
          ph &&
          (ph.key === preset.key ||
            (!presetKeys.has(ph.key) &&
              ph.label?.toLowerCase() === preset.label.toLowerCase()))
      );
      const st = sanitizeFinite(found?.startSec, 0);
      const en = Math.max(st, sanitizeFinite(found?.endSec, st));
      return {
        key: preset.key,
        label: preset.label,
        startSec: st,
        endSec: en,
        highlight:
          typeof found?.highlight === "string" ? found.highlight.trim() : "",
      };
    });

    const pauses: VideoPauseEvent[] = (
      Array.isArray(parsed.pauses) ? parsed.pauses : []
    )
      .filter((p) => p && typeof p.description === "string")
      .slice(0, 15)
      .map((p) => ({
        timestampSec: sanitizeFinite(p.timestampSec, 0),
        durationSec: sanitizeFinite(p.durationSec, 0),
        kind: ALLOWED_PAUSE_KINDS.has(p.kind as VideoPauseKind)
          ? (p.kind as VideoPauseKind)
          : "pause",
        description: p.description.trim(),
      }));

    const confidence =
      parsed.confidence === "alta" ||
      parsed.confidence === "media" ||
      parsed.confidence === "baixa"
        ? parsed.confidence
        : "media";

    const response: VideoAnalysisApiResponse = {
      solveStartSec,
      solveEndSec,
      phases,
      pauses,
      confidence,
      summary:
        typeof parsed.summary === "string"
          ? parsed.summary.trim()
          : "Análise concluída.",
      primaryBottleneck:
        typeof parsed.primaryBottleneck === "string"
          ? parsed.primaryBottleneck.trim()
          : "",
      strengths: Array.isArray(parsed.strengths)
        ? parsed.strengths.filter((s): s is string => typeof s === "string" && s.trim().length > 0).slice(0, 5)
        : [],
      improvements: Array.isArray(parsed.improvements)
        ? parsed.improvements.filter((s): s is string => typeof s === "string" && s.trim().length > 0).slice(0, 5)
        : [],
      suggestedReconstruction:
        typeof parsed.suggestedReconstruction === "string"
          ? parsed.suggestedReconstruction.trim()
          : "",
      model: usedModel,
    };

    return NextResponse.json(response);
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      return NextResponse.json(
        {
          error:
            "Tempo esgotado ao analisar o vídeo na IA (timeout de 55s). Tente marcar um trecho menor ou usar keyframes.",
        },
        { status: 504 }
      );
    }
    return NextResponse.json(
      {
        error:
          "Falha inesperada ao processar a análise por vídeo. Tente novamente.",
      },
      { status: 500 }
    );
  }
}
