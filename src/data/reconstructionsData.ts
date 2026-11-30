export interface ReconPhaseSegment {
  id: string;
  phase: "Inspeção" | "Cross / XXCross" | "F2L" | "OLL / OLLCP" | "PLL / AUF";
  label: string;
  moves: string;
  stm: number;
  highlight?: string;
}

export interface EliteReconstruction {
  id: string;
  cuber: string;
  timeSec: number;
  title: string;
  eventInfo: string;
  stm: number;
  tps: number;
  styleTag: string;
  keyTakeaway: string;
  scramble: string;
  segments: ReconPhaseSegment[];
}

export const ELITE_RECONSTRUCTIONS: EliteReconstruction[] = [
  {
    id: "max-park-313",
    cuber: "Max Park",
    timeSec: 3.13,
    title: "3,13 s · Ex-Recorde Mundial Single",
    eventInfo: "Pride in Long Beach 2023",
    stm: 33,
    tps: 10.54,
    styleTag: "XXCross + 0 Rotações",
    keyTakeaway:
      "XXCross completa na inspeção, quatro pares resolvidos com zero rotações verticais (y/y') em apenas 33 STM e skip de PLL após OLLCP.",
    scramble: "D U F2 L2 U' B2 F2 D L2 U R' F' D R' F' U L D' F' D R2",
    segments: [
      {
        id: "mp-insp",
        phase: "Inspeção",
        label: "Inspeção",
        moves: "x2",
        stm: 0,
        highlight: "Cruz branca posicionada na base (D) mantendo orientação fixa.",
      },
      {
        id: "mp-xxcross",
        phase: "Cross / XXCross",
        label: "XXCross (2 slots simultâneos)",
        moves: "R' D2 R' D L' U L D R' U' R D",
        stm: 12,
        highlight:
          "Constrói a Cruz + dois slots adjacentes logo nos primeiros 12 movimentos pré-calculados.",
      },
      {
        id: "mp-f2l3",
        phase: "F2L",
        label: "3º Par (BL / L-gen)",
        moves: "L U' L'",
        stm: 3,
        highlight: "Inserção direta em 3 movimentos sem nenhuma rotação de cubo.",
      },
      {
        id: "mp-f2l4",
        phase: "F2L",
        label: "4º Par (Wide d)",
        moves: "U' R U R' d R' U' R",
        stm: 8,
        highlight:
          "Uso fluido de giro largo d para finalizar o último slot em back-right sem pausas.",
      },
      {
        id: "mp-oll",
        phase: "OLL / OLLCP",
        label: "OLLCP (Wide Antisune + PLL Skip)",
        moves: "r' U' R U' R' U2 r",
        stm: 7,
        highlight: "Algoritmo de fatia larga r que preserva os cantos e força PLL Skip.",
      },
      {
        id: "mp-auf",
        phase: "PLL / AUF",
        label: "AUF Final",
        moves: "U",
        stm: 1,
        highlight: "Ajuste único final (3,13s totais).",
      },
    ],
  },
  {
    id: "tymon-kolasinski-397",
    cuber: "Tymon Kolasiński",
    timeSec: 3.97,
    title: "3,97 s · Recorde Europeu Single",
    eventInfo: "WCA Official 2022",
    stm: 39,
    tps: 9.82,
    styleTag: "Otimização Combinatória",
    keyTakeaway:
      "XXCross de alta complexidade em 14 movimentos na inspeção combinando r e D, levando a OLLCP curto e PLL Skip a apenas 9,82 TPS.",
    scramble: "D2 B2 U B2 R2 D U2 R2 F2 U B' L F2 L2 D R2 F' L' D B R' U2",
    segments: [
      {
        id: "tk-xxcross",
        phase: "Cross / XXCross",
        label: "XXCross (14 movs planejados)",
        moves: "D2 R' U D' R2 D r U' r' U L' U L D",
        stm: 14,
        highlight:
          "Pré-calculada integralmente nos 15s combinando giros de camada D e fatia larga r.",
      },
      {
        id: "tk-f2l3",
        phase: "F2L",
        label: "3º Par (L-gen puro)",
        moves: "L' U L U2' L' U L",
        stm: 7,
        highlight: "Execução ergonômica em L/U preparando o último par.",
      },
      {
        id: "tk-f2l4",
        phase: "F2L",
        label: "4º Par",
        moves: "y U R U' R' U' R U R'",
        stm: 8,
        highlight: "Única rotação seguida por R/U contínua em fluxo zero-pausa.",
      },
      {
        id: "tk-oll",
        phase: "OLL / OLLCP",
        label: "OLLCP (Wide r2 + PLL Skip)",
        moves: "r U' r2' U r2 U r2' U' r",
        stm: 9,
        highlight: "OLLCP em r/U com altíssima fluidez que força PLL Skip direto.",
      },
      {
        id: "tk-auf",
        phase: "PLL / AUF",
        label: "AUF",
        moves: "U'",
        stm: 1,
        highlight: "39 STM totais · 9,82 TPS.",
      },
    ],
  },
  {
    id: "yiheng-wang-308",
    cuber: "Yiheng Wang",
    timeSec: 3.08,
    title: "3,08 s · Recorde Mundial Single",
    eventInfo: "XMUM Cube Open 2025",
    stm: 45,
    tps: 14.61,
    styleTag: "Densidade Motora (14,61 TPS)",
    keyTakeaway:
      "Movimentos duplos simultâneos U' D' na cruz + transição instantânea ao Par 1 (R U R'), sustentando 14,61 TPS em 45 STM.",
    scramble: "F U B2 L' B R2 U2 B' R' B' L2 U2 L' D R U2 B U2",
    segments: [
      {
        id: "yw-insp",
        phase: "Inspeção",
        label: "Inspeção",
        moves: "x z'",
        stm: 0,
        highlight: "Posicionamento da cruz branca na face inferior.",
      },
      {
        id: "yw-cross",
        phase: "Cross / XXCross",
        label: "Cruz + Setup do 1º Par",
        moves: "D' U' r R' D U' R' U' D",
        stm: 9,
        highlight:
          "Disparos simultâneos de indicador e anelar (D' U', D U') configuram o 1º par direto.",
      },
      {
        id: "yw-f2l1",
        phase: "F2L",
        label: "1º Par (3-mover)",
        moves: "R U R'",
        stm: 3,
        highlight: "Latência zero entre Cruz e Par 1.",
      },
      {
        id: "yw-f2l2",
        phase: "F2L",
        label: "2º Par → Cancelamento",
        moves: "L U L' U' L U L2'",
        stm: 7,
        highlight: "Prepara o cancelamento L2' -> U' L na transição ao 3º par.",
      },
      {
        id: "yw-f2l3",
        phase: "F2L",
        label: "3º Par (Cancelado)",
        moves: "U' L",
        stm: 2,
        highlight: "Transição imediata sem perda mecânica.",
      },
      {
        id: "yw-f2l4",
        phase: "F2L",
        label: "4º Par + OLL Skip",
        moves: "U2 R' U R U' R' U R",
        stm: 8,
        highlight: "Inserção combinada orientando toda a última camada (OLL Skip).",
      },
      {
        id: "yw-pll",
        phase: "PLL / AUF",
        label: "PLL (Ub-Perm explosivo + AUF)",
        moves: "U' R' U R' U' R3 U' R' U R U R' U' U R' U'",
        stm: 16,
        highlight: "Execução em ~14,6 TPS fechando o antigo WR em 3,08s.",
      },
    ],
  },
];
