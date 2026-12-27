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
- **TPS de Reconstruções:** Sempre calcular/exibir TPS via `calculateReconstructionTps` (e `isCubeRotationToken`) de `src/lib/reconstructionUtils.ts`, excluindo rotações de cubo (`x`, `y`, `z` e variações como `'`, `2`, `2'`) e preservando o tempo efetivo (`+2` soma 2s; `DNF` retorna `null` / `—`).
- **Scrambles WCA (Random-State):** Modalidades WCA oficiais, subsets compatíveis, Relays/Guildford e scrambles 3×3 completos em drills devem usar `generateWcaScrambleAsync` / `generate3x3WcaScrambleAsync` (`cstimer_module` — `min2phase`, `threephase` e `sq12phase` de Shuang Chen / TNoodle via Web Worker `/workers/cstimer-scramble-worker.js` + buffer de prefetch). Proteger chamadas em componentes React com contador de sequência (`reqSeqRef`) contra race conditions ao trocar de evento rapidamente, mantendo `generateWcaScramble` síncrono apenas para subsets sem equivalente e fallback.
- **Fluxo de Treino em 1 Clique & Onboarding Honesto:** Botões de ação de treino (`Treino de Hoje`, `Praticar por Etapa`, revisão de algoritmos) devem abrir o exercício ativo imediatamente em 1 clique (sem cair em catálogos intermediários de configuração oculta) e oferecer encadeamento contínuo ao salvar (`Salvar e ir para o Passo X →`, sem ejetar o usuário para `Histórico`). Nunca exibir splits ou metas de fábrica não medidas como dados do usuário — exibir onboarding claro (`Sub-30` a `Sub-5` ou importação da média do Timer 3×3) até que o nível seja configurado.
- **Paleta Semântica (`DESIGN.md` / Sem Violeta Genérico):** Nunca usar classes `violet-*`, `purple-*` ou `indigo-*` na UI (evitando violações do hook `[ai-color-palette]`); manter estritamente os acentos semânticos do `DESIGN.md` (`amber`/`orange` para ação primária e foco, `emerald` para concluído/recorde/TPS alto, `sky`/`cyan` para informação e `zinc` para superfícies neutras).

## Fluxo de Trabalho e Organização (Cubo)

- **Pasta única + branches por tarefa:** Trabalhar na pasta principal do repositório (`C:\Users\danmo\Projetos\cubo_magico_heitor`) criando uma branch por feature/correção (`git checkout -b feat/...` ou `fix/...`) e fazendo merge na `main` ao concluir. Evitar worktrees ociosos (duplicam `node_modules` e consomem memória/disco).
- **Arquivos-chave por módulo:**
  - Reconstrução: `src/components/timer/TimerSolveDetailModal.tsx`, `src/lib/reconstructionUtils.ts`, `src/data/reconstructionsData.ts`, `src/hooks/store/useTimerSessionsSlice.ts`, `src/components/session/ReconStudio.tsx`.
  - Square-1 e simuladores: `src/lib/wcaScrambles.ts`, `src/lib/puzzleSimulators.ts`, `src/components/diagrams/Sq1Svg.tsx`.
- **Verificação no código real:** Antes de afirmar que algo "já foi implementado", confirme lendo o código-fonte diretamente — nunca confie apenas em documentos ou resumos anexados.
- **Critério de conclusão:** Ao finalizar alterações, rode `tsc --noEmit` e `.\node_modules\.bin\eslint.cmd <arquivos-alterados>` garantindo `0` novos erros/warnings (o `npm.cmd run lint` global contém erros pré-existentes em arquivos não tocados; em React 19, evite `setState` síncrono direto em `useEffect`, preferindo atualizar estado dentro de `.then(...)`), além de `next build` quando alterar rotas/build, respeitando os limites de memória das regras globais.
