<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## CFOP Sub-5 Lab — Project Guardrails

- **Idioma:** Toda a interface do usuário, labels, mensagens de toast e respostas ao usuário devem estar em português (`pt-BR`).
- **Compatibilidade de Persistência Offline:** Nunca alterar `STORAGE_KEY` (`cfop_sub5_lab_v1`), `IDB_CATALOG_KEY` (`catalog_state_v1`) ou `IDB_TIMER_KEY` (`timer_state_v1`). Manter gravações do timer assíncronas em IndexedDB (com debounce e flush em `pagehide`/`visibilitychange`) para que a entrada manual (`Enter`) nunca trave a main thread.
- **Layout da Lista de Tempos (Timer WCA):** Nunca alargar a coluna de tempos para acomodar novas estatísticas (como BPA/WPA ou médias customizadas); prefira ajustar o tamanho da fonte ou compactar o cabeçalho.
- **Popovers Responsivos:** Popovers ancorados em barras de ferramentas (ex.: `MetronomeWidget`) devem calcular/fazer clamping de posição horizontal em relação a `window.innerWidth` para não cortar fora da viewport em telas estreitas (~860px).
- **Metrônomo Compartilhado:** Manter uma única instância de `useMetronome` no topo (`CfopLabApp.tsx`) compartilhada entre `TimerTab` e `SessionTab`, evitando `AudioContext` duplicado e preservando o pulso ao trocar de aba.
- **Code-Splitting & Performance:** Manter `TimerTab` estático na entrada inicial e carregar abas secundárias (`GrimoireTab`, `F2lTab`, `SessionTab`, `HistoryTab`), drawers, modais e sub-abas de `SessionTab` via `next/dynamic(..., { ssr: false })` (usando `.then((m) => m.NamedExport)`). Manter `MultiPuzzleDiagram` e cards de grade em `React.memo`.
- **Motor 3×3 Único:** Toda simulação de fatias 3×3 deve reutilizar `turnNxNSlice` de `src/lib/puzzleSimulators.ts` (sem duplicar lógica de rotação em outros arquivos).

## Contexto de Trabalho Paralelo (Cubo)

- **Conversas/worktrees:** `main` (desenvolvimento principal), `reconstrucao_resolucoes_historico` (aba Reconstrução do `TimerSolveDetailModal`: `reconstructionUtils.ts`, `reconstructionsData.ts`, `useTimerSessionsSlice.ts`) e `square_one_shuffling` (gerador de scramble do Square-1: `wcaScrambles.ts`, `puzzleSimulators.ts`, `Sq1Svg.tsx`).
- **Antes de afirmar que algo "já foi implementado":** confirme lendo o código dos arquivos acima, nunca apenas por documentos anexados.
- **Setup de worktree:** rode `npm.cmd install` (não há `node_modules` em worktrees novos) e use os limites de memória das regras globais ao rodar `tsc`/`next build`.
- **Tarefas:** descreva objetivo, arquivos envolvidos, restrições e verificação (`npm.cmd run lint` + build).
