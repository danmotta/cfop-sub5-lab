# Changelog

Todas as mudanças relevantes do **CuboLab** são documentadas neste arquivo.
O projeto segue o padrão [Semantic Versioning](https://semver.org/lang/pt-BR/).

## [1.1.0] - 2026-12-28

Atualização com novos fluxos de treino, reconstrução com IA, scrambles oficiais `cstimer_module`, aba **Algoritmos** renovada e paleta **Cubo Refinada**.

### Adicionado
- **Algoritmos (antes Grimório) & Progressão:** layout de referência em grade de 4 colunas com categorias, presets e páginas dedicadas `/grimorio/[model]`; suporte multi-puzzle para algoritmos customizados com notação estrita, editor interativo de diagramas e modal ampliado em 2 colunas; divulgação progressiva, revisão espaçada (`+14d`) e metas sugeridas (`targetExecMs`) com toasts de promoção.
- **Treino Focado & Reconstruções:** fluxo de treino redesenhado com níveis, prescrição diária guiada, tutoriais por módulo, guia de neutralidade de cores (`2/4/6`), gamificação offline, **11 reconstruções de WR** e reconstruções customizadas do usuário.
- **Analisador Híbrido de Vídeo com Gemini AI:** análise de solves por vídeo com comparações, cadeia de fallback de modelos, mensagens de erro amigáveis em `pt-BR`, proteção contra limite de payload (`413`) e tratamento de respostas não-JSON.
- **Scrambles WCA & Personalização:** migração para `cstimer_module` via Web Worker oficial (incluindo subsets de big cubes), personalização de cores do embaralhamento (estilo csTimer) e cores independentes para ponteiros/eixo/12h no Clock.

### Alterado e Corrigido
- **Paleta Cubo Refinada (6 faces WCA):** remoção de cores violeta/roxo residuais, ajustes de layout do cabeçalho/metrônomo e atualização do `DESIGN.md` (Fluent 2 + Carbon).
- **Acessibilidade Mobile/Tablet:** ampliação dos alvos de toque para `44px` no Timer e nos cards de módulo.
- **Square-1:** correção no mapeamento dos campos de forma e cor em diagramas customizados.
- **Documentação interna:** atualização de `AGENTS.md` e `puzzle-diagrams-and-verify` `SKILL.md`.
- Compatibilidade total preservada com as chaves offline existentes (`cfop_sub5_lab_v1`, `catalog_state_v1`, `timer_state_v1`).

## [1.0.0] - 2026-12-02

Primeira versão pública estável do **CuboLab**.

### Adicionado
- **Timer WCA Multi-Puzzle** com embaralhamentos *random-state* (`cubing/scramble`), diagramas SVG, inspeção WCA, entrada manual, suporte a Timer QiYi/Stackmat via áudio P2, importação de sessões do csTimer e reconstrução por solve com cálculo de TPS (excluindo rotações de cubo) e replay passo a passo.
- **Grimório SpeedCubeDB** multi-puzzle carregado sob demanda com variantes, notas, controle de domínio por caso e criação de algoritmos customizados.
- **Laboratório F2L (41 casos)** com diagramas isométricos e suporte multi-slot (`FR`, `FL`, `BR`, `BL`).
- **Sessão Focada (≤ 10 min)** com drills cronometrados, Diagnóstico CFOP por splits, Treinador de PLL 2 Lados, Recon Studio e Metrônomo integrado.
- **Histórico & Evolução** com gráficos de tendência e lista de casos prioritários.
- **Armazenamento 100% offline e privado no navegador** (IndexedDB + `localStorage`) com exportação e importação completa em `.json`.
- Documentação pública (`README.md`, `CHANGELOG.md`), licença `MIT`, metadados OpenGraph e badge de versão `v1.0.0`.

### Alterado e Higienizado
- Rebranding completo para **CuboLab `v1.0.0`** preservando integralmente a compatibilidade das chaves de armazenamento offline existentes.
- Remoção do rascunho de sincronização Supabase single-user (`@supabase/supabase-js`) para garantir privacidade individual na publicação pública.
- Correção de todos os 33 alertas de ESLint / React 19 Compiler e limpeza de assets boilerplate e arquivos de configuração.
