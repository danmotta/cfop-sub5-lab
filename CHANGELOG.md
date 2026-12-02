# Changelog

Todas as mudanças relevantes do **CuboLab** são documentadas neste arquivo.
O projeto segue o padrão [Semantic Versioning](https://semver.org/lang/pt-BR/).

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
