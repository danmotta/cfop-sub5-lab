# CuboLab `v1.0.0`

**CuboLab** é um laboratório completo de speedcubing em português (`pt-BR`) focado em treino deliberado, acompanhamento de médias WCA e domínio de algoritmos — funcionando **100% offline no navegador**, com total privacidade para cada usuário.

---

## Principais Funcionalidades

- **Timer WCA Multi-Puzzle**
  - Embaralhamentos oficiais *random-state* via `cubing/scramble` para todas as modalidades WCA (`2×2` a `7×7`, `3×3 OH`, `BLD`, `Megaminx`, `Pyraminx`, `Skewb`, `Square-1`, `Clock`), além de Relays/Guildford e subconjuntos customizados.
  - Visualização 2D/SVG dos embaralhamentos, inspeção WCA (15s), entrada por espaço, digitação manual ou **Timer QiYi / Stackmat via cabo P2 (áudio)**.
  - Estatísticas em tempo real (`Single`, `Ao5`, `Ao12`, `Ao50`, `Ao100`, `BPA`/`WPA`, gráficos de tendência), múltiplas sessões organizáveis e **importação de sessões do csTimer**.
  - **Reconstrução por solve estilo CubeDB.net** com contagem de movimentos (STM), cálculo de **TPS sem rotações de cubo** e replay interativo passo a passo.

- **Grimório Completo (SpeedCubeDB)**
  - Catálogo multi-puzzle carregado sob demanda com conjuntos de `2×2`, `3×3`, `4×4`, `5×5`, `Megaminx`, `Pyraminx`, `Skewb` e `Square-1`.
  - Variantes da comunidade, variantes pessoais, notas, marcação de status (`Novo`, `Aprendendo`, `Revisando`, `Dominado`) e envio direto de conjuntos para treino focado.

- **Laboratório F2L (41 Casos)**
  - Diagramas isométricos multi-slot (`FR`, `FL`, `BR`, `BL`), adaptação automática de algoritmos por slot e notas intuitivas.

- **Sessão Focada (≤ 10 min)**
  - Micro-sessões estruturadas para eliminar pausas e evoluir consistência: drills de Cross, F2L blind/lookahead, OLL/PLL/conjuntos do Grimório, **Reconhecimento de PLL 2 Lados**, **Diagnóstico CFOP por splits**, **Recon Studio** (análise de reconstruções de elite) e **Metrônomo integrado** compartilhado entre abas.

- **Histórico & Evolução**
  - Acompanhamento de sessões focadas, evolução de recordes pessoais (PB) no Timer 3×3 e priorização automática de casos que precisam de revisão.

---

## Privacidade & Armazenamento Offline

Cada pessoa que acessa o CuboLab tem seus tempos, sessões e algoritmos salvos **exclusivamente no próprio navegador** (IndexedDB com fallback em `localStorage`). Nenhum dado pessoal é enviado para servidores externos e o progresso de um usuário nunca interfere no de outro.

Para fazer backup ou levar seus dados para outro dispositivo, use os botões **Exportar** e **Importar** (`.json`) no cabeçalho.

---

## Rodando Localmente

Requisitos: **Node.js 20+** e **npm**.

```bash
npm install
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000) no navegador.

### Build de Produção

```bash
npm run build
npm start
```

---

## Créditos

- Embaralhamentos WCA: [`cubing.js`](https://js.cubing.net/cubing/)
- Catálogo base de algoritmos: [SpeedCubeDB](https://speedcubedb.com/)

## Licença

Distribuído sob a licença [MIT](./LICENSE).
