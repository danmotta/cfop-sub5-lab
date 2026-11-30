"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { AlertTriangle, CheckSquare, FileUp, Square, Upload, X } from "lucide-react";
import {
  parseCsTimerFile,
  type CsTimerParsedSession,
  type ParsedCsTimerImport,
} from "@/lib/cstimerImport";
import { getScrambleTypeMeta } from "@/lib/wcaEvents";

interface CsTimerImportModalProps {
  open: boolean;
  activeSessionName: string;
  onClose: () => void;
  onImport: (
    sessions: CsTimerParsedSession[],
    mode: "create_new" | "merge_active"
  ) => void;
}

export function CsTimerImportModal({
  open,
  activeSessionName,
  onClose,
  onImport,
}: CsTimerImportModalProps) {
  const titleId = useId();
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [rawText, setRawText] = useState("");
  const [parsed, setParsed] = useState<ParsedCsTimerImport | null>(null);
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const [importMode, setImportMode] = useState<"create_new" | "merge_active">(
    "create_new"
  );

  useEffect(() => {
    if (!open) return;
    setRawText("");
    setParsed(null);
    setSelectedKeys(new Set());
    setImportMode("create_new");
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const analyzeContent = (text: string) => {
    setRawText(text);
    if (!text.trim()) {
      setParsed(null);
      setSelectedKeys(new Set());
      return;
    }
    const res = parseCsTimerFile(text);
    setParsed(res);
    setSelectedKeys(new Set(res.sessions.map((s) => s.sourceKey)));
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    analyzeContent(text);
    if (fileRef.current) fileRef.current.value = "";
  };

  const toggleKey = (key: string) => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const selectedSessions =
    parsed?.sessions.filter((s) => selectedKeys.has(s.sourceKey)) ?? [];
  const totalSolvesSelected = selectedSessions.reduce(
    (acc, s) => acc + s.solves.length,
    0
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-[#0d0d10] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-zinc-800/90 px-6 py-4">
          <div>
            <h2 id={titleId} className="text-lg font-bold text-zinc-50">
              Importar do csTimer.net (.txt)
            </h2>
            <p className="text-xs text-zinc-400">
              Aceita backup completo do csTimer (JSON em `.txt`) ou exportação de
              sessão única em texto/CSV.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar importação csTimer"
            className="cursor-pointer rounded-lg border border-zinc-800 bg-zinc-900 p-2 text-zinc-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {/* File upload + paste area */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-zinc-700 bg-zinc-950/80 p-4">
            <div className="text-xs text-zinc-300">
              Selecione o arquivo <strong>.txt</strong> exportado do csTimer ou
              cole o conteúdo abaixo.
            </div>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-zinc-950 hover:bg-amber-300"
            >
              <FileUp className="h-4 w-4" />
              Selecionar Arquivo .txt
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".txt,.csv,.json,text/plain"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          <div>
            <label
              htmlFor="cstimer-paste"
              className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-zinc-400"
            >
              Ou cole o conteúdo exportado do csTimer
            </label>
            <textarea
              id="cstimer-paste"
              rows={4}
              value={rawText}
              onChange={(e) => analyzeContent(e.target.value)}
              placeholder='Cole aqui o JSON do csTimer ({"session1":...}) ou lista de tempos...'
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 font-mono text-xs text-zinc-200 placeholder-zinc-600 focus:border-amber-400 focus:outline-none"
            />
          </div>

          {parsed?.warnings.map((w, i) => (
            <div
              key={i}
              className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200"
            >
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
              {w}
            </div>
          ))}

          {/* Preview of discovered sessions */}
          {parsed && parsed.sessions.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                  Sessões Encontradas ({parsed.sessions.length})
                </span>
                <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-900 p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setImportMode("create_new")}
                    className={`cursor-pointer rounded-md px-2.5 py-1 font-semibold transition ${
                      importMode === "create_new"
                        ? "bg-amber-400 text-zinc-950"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    Criar Novas Sessões
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportMode("merge_active")}
                    className={`cursor-pointer rounded-md px-2.5 py-1 font-semibold transition ${
                      importMode === "merge_active"
                        ? "bg-amber-400 text-zinc-950"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    Mesclar em &ldquo;{activeSessionName}&rdquo;
                  </button>
                </div>
              </div>

              <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
                {parsed.sessions.map((s) => {
                  const checked = selectedKeys.has(s.sourceKey);
                  const meta = getScrambleTypeMeta(s.scrambleType);
                  return (
                    <button
                      key={s.sourceKey}
                      type="button"
                      onClick={() => toggleKey(s.sourceKey)}
                      className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition ${
                        checked
                          ? "border-emerald-400/50 bg-emerald-500/10"
                          : "border-zinc-800 bg-zinc-950/70 opacity-60 hover:opacity-90"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        {checked ? (
                          <CheckSquare className="h-4 w-4 text-emerald-400" />
                        ) : (
                          <Square className="h-4 w-4 text-zinc-500" />
                        )}
                        <div>
                          <div className="text-xs font-bold text-zinc-100">
                            {s.name}
                          </div>
                          <div className="text-[11px] text-zinc-400">
                            Evento detectado: {meta.label}
                          </div>
                        </div>
                      </div>
                      <span className="rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-amber-300">
                        {s.solves.length} solves
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-zinc-800 px-6 py-4">
          <span className="text-xs tabular-nums text-zinc-400">
            {totalSolvesSelected > 0
              ? `${selectedSessions.length} sessão(ões) · ${totalSolvesSelected} solves selecionadas`
              : "Aguardando arquivo válido"}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2 text-xs font-semibold text-zinc-300 hover:text-white"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={selectedSessions.length === 0}
              onClick={() => {
                onImport(selectedSessions, importMode);
                onClose();
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-400 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Upload className="h-3.5 w-3.5" />
              Importar Selecionadas
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
