import type { DrillCategory, StyleTrackId, TargetProfileId } from "@/types/cfop";

export interface KinematicProfileSpec {
  id: TargetProfileId;
  label: string;
  targetTimeLabel: string;
  targetTotalMs: number;
  stmRange: string;
  targetStm: number;
  tpsRange: string;
  targetTps: number;
  pauseProfile: string;
  characteristics: string;
}

export const KINEMATIC_PROFILES: KinematicProfileSpec[] = [
  {
    id: "sub10",
    label: "Sub-10",
    targetTimeLabel: "9,50 s a 10,00 s",
    targetTotalMs: 9500,
    stmRange: "56 a 62 STM",
    targetStm: 58,
    tpsRange: "6,0 a 7,2 TPS",
    targetTps: 6.5,
    pauseProfile: "3 a 5 pausas (0,3s a 0,8s)",
    characteristics:
      "Resolução reativa; pausas no F2L; 2 a 4 rotações de cubo; inspeção focada apenas na Cruz.",
  },
  {
    id: "sub7",
    label: "Sub-7",
    targetTimeLabel: "6,50 s a 7,00 s",
    targetTotalMs: 6500,
    stmRange: "53 a 58 STM",
    targetStm: 55,
    tpsRange: "8,5 a 10,0 TPS",
    targetTps: 8.8,
    pauseProfile: "1 a 2 micro-pausas (<0,2s)",
    characteristics:
      "Lookahead intermediário (Tracking); 0 a 1 rotação; planejamento consistente de Cross+1.",
  },
  {
    id: "sub5",
    label: "Sub-5 (Elite)",
    targetTimeLabel: "4,20 s a 4,80 s",
    targetTotalMs: 4800,
    stmRange: "35 a 52 STM",
    targetStm: 48,
    tpsRange: "10,5 a 14,5 TPS",
    targetTps: 11.2,
    pauseProfile: "Zero pausas perceptíveis",
    characteristics:
      "Fluxo ininterrupto; Cross+1 e Cross+2 na inspeção; 0-rotation F2L; cancelamentos e ZBLL/OLLCP.",
  },
];

export const STYLE_TRACKS: {
  id: StyleTrackId;
  title: string;
  exemplars: string;
  stmTarget: string;
  tpsTarget: string;
  summary: string;
}[] = [
  {
    id: "combinatorial",
    title: "Otimização Combinatória",
    exemplars: "Estilo Tymon Kolasiński",
    stmTarget: "39–53 STM",
    tpsTarget: "9,5–10,5 TPS",
    summary:
      "Privilegia redução extrema de movimentos: XXCross, pseudoslotting, multislotting, cancelamentos e OLLCP/ZBLL.",
  },
  {
    id: "motor",
    title: "Densidade Motora Pura",
    exemplars: "Estilo Max Park / Yiheng Wang",
    stmTarget: "45–56 STM",
    tpsTarget: "12,0–14,6+ TPS",
    summary:
      "Foca em explosão de TPS com geradores ergonômicos (R, U, L) e latência zero entre pares no Homegrip.",
  },
  {
    id: "hybrid",
    title: "Trilha Híbrida Balanceada",
    exemplars: "Sub-10 → Sub-5 Progressivo",
    stmTarget: "46–52 STM",
    tpsTarget: "10,5–12,0 TPS",
    summary:
      "Combina F2L sem rotações (<6 movs nos casos chave) com lookahead em metrônomo e OLL/PLL regripless.",
  },
];

export interface CfopSplitBenchmark {
  key: "crossMs" | "f2lPair1Ms" | "f2lPairs234Ms" | "ollMs" | "pllMs";
  label: string;
  idealRatioLabel: string;
  maxPct: number;
  targetsMs: Record<TargetProfileId, number>;
  diagnosticText: string;
  recommendedCategory: DrillCategory;
  recommendedLabel: string;
}

export const CFOP_SPLIT_BENCHMARKS: CfopSplitBenchmark[] = [
  {
    key: "crossMs",
    label: "Cruz (Cross)",
    idealRatioLabel: "10% a 12%",
    maxPct: 12.5,
    targetsMs: { sub10: 1140, sub7: 780, sub5: 550 },
    diagnosticText:
      "Falha de pré-planejamento na inspeção; execução com pausas ou excesso de movimentos (>8 STM).",
    recommendedCategory: "i2_color_neutrality",
    recommendedLabel: "I2 · Neutralidade & Cruz Ótima",
  },
  {
    key: "f2lPair1Ms",
    label: "Par F2L 1",
    idealRatioLabel: "~12%",
    maxPct: 13.0,
    targetsMs: { sub10: 1150, sub7: 750, sub5: 500 },
    diagnosticText:
      "Ausência de previsão de Cross+1 durante os 15 segundos regulamentares (transição Cruz→Par 1 > 0,10s).",
    recommendedCategory: "i1_unlimited_cross1",
    recommendedLabel: "I1 · Cross+1 Sem Limite",
  },
  {
    key: "f2lPairs234Ms",
    label: "Pares F2L 2 a 4 (soma)",
    idealRatioLabel: "36% a 39% (~12–13% cada)",
    maxPct: 40.0,
    targetsMs: { sub10: 3600, sub7: 2500, sub5: 1900 },
    diagnosticText:
      "Déficit de lookahead (Spotting em vez de Tracking/Knowing), excesso de rotações y/y' e hesitação entre pares.",
    recommendedCategory: "c1_blind_f2l",
    recommendedLabel: "C1 · Blind F2L & C2 Metrônomo",
  },
  {
    key: "ollMs",
    label: "OLL",
    idealRatioLabel: "16% a 18%",
    maxPct: 18.5,
    targetsMs: { sub10: 1710, sub7: 1170, sub5: 860 },
    diagnosticText:
      "Reconhecimento multi-face lento; falta de domínio de algoritmos regripless em alto TPS.",
    recommendedCategory: "m4_time_attack_oll",
    recommendedLabel: "M4 · Time Attack OLL (10x)",
  },
  {
    key: "pllMs",
    label: "PLL",
    idealRatioLabel: "18% a 20%",
    maxPct: 20.5,
    targetsMs: { sub10: 1900, sub7: 1300, sub5: 960 },
    diagnosticText:
      "Falta de reconhecimento em 2 faces (2-sided PLL); demora no cálculo do ajuste final da camada U (AUF).",
    recommendedCategory: "c4_two_sided_pll",
    recommendedLabel: "C4 · 2-Sided PLL (<0,40s)",
  },
];

export interface SpecExerciseMeta {
  id: DrillCategory;
  code: string;
  pillar: "Biomecânica" | "Cognição" | "Inspeção" | "F2L Combinatório";
  title: string;
  subtitle: string;
  targetMetric: string;
  mechanics: string[];
}

export const SPEC_EXERCISES: SpecExerciseMeta[] = [
  {
    id: "m1_double_flicks",
    code: "M1",
    pillar: "Biomecânica",
    title: "Duplos Flicks (U2 e D2)",
    subtitle: "50 repetições · Homegrip estável",
    targetMetric: "< 0,18s por flick (< 9,0s total)",
    mechanics: [
      "Mantenha os polegares fixos na face frontal (Homegrip neutra).",
      "U2: disparo sequencial com indicador seguido do dedo médio.",
      "D2: tracionamento com anelar seguido do dedo médio na face inferior traseira.",
    ],
  },
  {
    id: "m2_push_pull",
    code: "M2",
    pillar: "Biomecânica",
    title: "Push-Pull U/U' Regripless",
    subtitle: "30 ciclos · Sexy Move + Sledgehammer",
    targetMetric: "> 11,0 TPS sem regrip",
    mechanics: [
      "Execute U' empurrando a quina traseira superior com o indicador esquerdo.",
      "Alterne R U R' U' com R' F R F' por 30 ciclos (240 movimentos).",
    ],
  },
  {
    id: "m3_back_slot",
    code: "M3",
    pillar: "Biomecânica",
    title: "Back-Slot Mastery (BR / BL)",
    subtitle: "20 casos · 0 rotações (y/y')",
    targetMetric: "< 1,20s por par · 0 rotações",
    mechanics: [
      "Inserção BR: R' U' R ou R' U2 R.",
      "Inserção BL: L U L' ou L U2 L'.",
      "Conjugadas com camada inferior larga: u R U' R' u'.",
    ],
  },
  {
    id: "m4_time_attack_oll",
    code: "M4 · OLL",
    pillar: "Biomecânica",
    title: "Time Attack OLL (10x)",
    subtitle: "Sequência contínua de 10 casos aleatórios",
    targetMetric: "Média < 1,00s por OLL",
    mechanics: [
      "Execute os 10 casos sem pausa de hesitação entre eles.",
      "Priorize algoritmos regripless com duplo flick U2.",
    ],
  },
  {
    id: "m4_time_attack_pll",
    code: "M4 · PLL",
    pillar: "Biomecânica",
    title: "Time Attack PLL (21x)",
    subtitle: "Todos os 21 PLLs em sequência",
    targetMetric: "Média < 1,10s · T/Jb/Ub < 0,75s",
    mechanics: [
      "Destaque de velocidade máxima em T-Perm, Jb-Perm e Ub-Perm (< 0,75s).",
      "Antecipe o AUF final antes do último giro do algoritmo.",
    ],
  },
  {
    id: "c1_blind_f2l",
    code: "C1",
    pillar: "Cognição",
    title: "Blind F2L Pairs & Two-Look F2L",
    subtitle: "Desacoplamento visual-motor",
    targetMetric: "Execução 100% cega sem confirmação visual",
    mechanics: [
      "Inspecione com cruz montada e planeje toda a inserção do par (ou 2 pares no Two-Look F2L).",
      "Ao soltar o timer, o diagrama é ocultado automaticamente: feche os olhos e execute!",
    ],
  },
  {
    id: "c2_metronome",
    code: "C2",
    pillar: "Cognição",
    title: "Metrônomo (One Beat, One Turn)",
    subtitle: "Nível 1 (90–120) · Nível 2 (150–180) · Nível 3 (210–240 BPM)",
    targetMetric: "1 giro exato por batida · 0 pausas",
    mechanics: [
      "Proibido acelerar trechos fáceis ou pausar na busca de peças.",
      "Use o intervalo fixo entre batidas para rastrear o próximo par (Tracking).",
    ],
  },
  {
    id: "c3_slow_solves",
    code: "C3",
    pillar: "Cognição",
    title: "Slow Solves Sem Pausa (50–60%)",
    subtitle: "Fluidez contínua · Alerta em pausa > 0,20s",
    targetMetric: "20 resoluções consecutivas limpas",
    mechanics: [
      "Gire a 50–60% da sua velocidade máxima, sem parar as mãos nenhuma vez.",
      "Qualquer pausa > 0,20s emite alerta sonoro e reinicia a contagem de 20.",
    ],
  },
  {
    id: "i1_unlimited_cross1",
    code: "I1",
    pillar: "Inspeção",
    title: "Inspeção Progressiva Cross+1",
    subtitle: "Sem teto de 15s → execução cega",
    targetMetric: "Reduzir planejamento até < 12,0s",
    mechanics: [
      "Leve o tempo necessário para calcular mentalmente Cruz + 1º Par completos.",
      "Inicie a execução às cegas e acompanhe a evolução do tempo de cálculo até < 12s.",
    ],
  },
  {
    id: "i2_color_neutrality",
    code: "I2",
    pillar: "Inspeção",
    title: "Neutralidade de Cores (6 Faces)",
    subtitle: "Solver exato de Cruz ótima nas 6 cores",
    targetMetric: "Escolha + mapeamento em < 4,0s",
    mechanics: [
      "Analise o scramble e clique rapidamente na face que entrega a cruz mais curta.",
      "O solver compara sua decisão com a contagem mínima real das 6 cores.",
    ],
  },
];

export interface PeriodizationWeekSpec {
  week: 1 | 2 | 3;
  title: string;
  dailyVolume: string;
  primaryFocus: string;
  validationGoal: string;
  blocks: {
    id: string;
    label: string;
    detail: string;
    category: DrillCategory;
    durationMinutes: 5 | 8 | 10;
    suggestedBpm?: number;
  }[];
}

export const PERIODIZATION_WEEKS: PeriodizationWeekSpec[] = [
  {
    week: 1,
    title: "Semana 1: Eficiência e Técnica",
    dailyVolume: "40 a 60 resoluções deliberadas",
    primaryFocus: "Minimização de movimentos (STM); soluções de F2L sem rotação.",
    validationGoal: "Média ≤ 52 STM · PLL Time Attack dominante.",
    blocks: [
      {
        id: "w1-slow",
        label: "20 Slow Solves sem pausas",
        detail: "50–60% da velocidade máxima, zerando paradas >0,20s.",
        category: "c3_slow_solves",
        durationMinutes: 10,
      },
      {
        id: "w1-cross1",
        label: "15 Cross+1 às cegas (I1)",
        detail: "Inspeção ilimitada até mapear os dois blocos mentalmente.",
        category: "i1_unlimited_cross1",
        durationMinutes: 8,
      },
      {
        id: "w1-f2l",
        label: "30 reps Back-Slot & F2L <6 movs",
        detail: "Consolidar BR/BL (0 rotações) + casos avançados.",
        category: "m3_back_slot",
        durationMinutes: 8,
      },
    ],
  },
  {
    week: 2,
    title: "Semana 2: TPS e Fluidez Motora",
    dailyVolume: "50 a 70 resoluções",
    primaryFocus: "Pico de velocidade mecânica; cadência rítmica no metrônomo.",
    validationGoal: "Sustentar TPS médio > 10,5 sem regrips; OLL < 1,00s.",
    blocks: [
      {
        id: "w2-metro",
        label: "10 solves no Metrônomo (150–180 BPM)",
        detail: "One Beat, One Turn focado em transição Cruz → Par 1.",
        category: "c2_metronome",
        durationMinutes: 5,
        suggestedBpm: 165,
      },
      {
        id: "w2-pushpull",
        label: "Push-Pull Regripless (M2 · >11 TPS)",
        detail: "30 ciclos alternando R U R' U' e R' F R F' no Homegrip.",
        category: "m2_push_pull",
        durationMinutes: 5,
      },
      {
        id: "w2-oll",
        label: "Time Attack OLL (M4 · <1,00s média)",
        detail: "Séries de 10 casos contínuos em explosão.",
        category: "m4_time_attack_oll",
        durationMinutes: 8,
      },
    ],
  },
  {
    week: 3,
    title: "Semana 3: Simulação de Competição WCA",
    dailyVolume: "30 a 45 resoluções cronometradas",
    primaryFocus: "Gestão de estresse e aplicação rígida dos 15s de inspeção WCA.",
    validationGoal: "Consistência sob pressão · Desvio padrão da sessão ≤ 0,45s.",
    blocks: [
      {
        id: "w3-warmup",
        label: "Aquecimento Double Flicks & PLL 21x",
        detail: "Ativação motora M1 + PLL Attack completo.",
        category: "m4_time_attack_pll",
        durationMinutes: 5,
      },
      {
        id: "w3-cn",
        label: "Inspeção Rápida & Neutralidade (<4s)",
        detail: "Identificação instantânea de melhor cruz nas 6 faces.",
        category: "i2_color_neutrality",
        durationMinutes: 5,
      },
      {
        id: "w3-ao5",
        label: "3x Ao5 + 2x Ao12 Formais (WCA / Ghost)",
        detail: "Abra a sub-aba Phase Drills & WCA para rodar as sessões formais.",
        category: "phase_drill",
        durationMinutes: 10,
      },
    ],
  },
];

export type F2lTechniqueTag =
  | "Keyhole"
  | "Pseudoslotting"
  | "Multislotting"
  | "EO / Sledgehammer"
  | "Back-Slot / Wide";

export interface F2lCombinatorialCase {
  id: string;
  technique: F2lTechniqueTag;
  title: string;
  setup: string;
  intuitiveAlg: string;
  intuitiveMoves: number;
  intuitiveRotations: number;
  optimalAlg: string;
  optimalMoves: number;
  optimalRotations: number;
  explanation: string;
}

export const F2L_COMBINATORIAL_CASES: F2lCombinatorialCase[] = [
  {
    id: "f1-keyhole-1",
    technique: "Keyhole",
    title: "Canto FR já orientado na base + Aresta em U",
    setup: "D' R U' R' D",
    intuitiveAlg: "U' R U R' y U' L' U L",
    intuitiveMoves: 8,
    intuitiveRotations: 1,
    optimalAlg: "D' R U R' D",
    optimalMoves: 5,
    optimalRotations: 0,
    explanation:
      "Com um slot frontal aberto, gire a base D' para alinhar o canto vazio, insira a aresta em 3 movimentos (R U R') e restaure D.",
  },
  {
    id: "f1-keyhole-2",
    technique: "Keyhole",
    title: "Aresta FR encaixada + Canto branco em UFL",
    setup: "R U R' D U' R U' R' D'",
    intuitiveAlg: "U R U' R' U R U' R' U R U' R'",
    intuitiveMoves: 12,
    intuitiveRotations: 0,
    optimalAlg: "D R U R' D'",
    optimalMoves: 5,
    optimalRotations: 0,
    explanation:
      "Aproveite outro slot livre girando D antes de inserir o canto em 3 giros sem desmanchar a aresta que já estava correta.",
  },
  {
    id: "f1-pseudo-1",
    technique: "Pseudoslotting",
    title: "Pseudo-par direto com desalinhamento D'",
    setup: "D' F' U F D",
    intuitiveAlg: "U2 R U' R' y' U R' U' R",
    intuitiveMoves: 8,
    intuitiveRotations: 1,
    optimalAlg: "D' R' U R D",
    optimalMoves: 5,
    optimalRotations: 0,
    explanation:
      "Em vez de parear na camada U por 9 movimentos e rotacionar, alinhe o slot vizinho com D' e feche o pseudo-par em 3 giros.",
  },
  {
    id: "f1-pseudo-2",
    technique: "Pseudoslotting",
    title: "Desalinhamento D2 para inserção de 4 movimentos",
    setup: "D2 R U' R' D2",
    intuitiveAlg: "U' R U2 R' U y' R' U' R",
    intuitiveMoves: 8,
    intuitiveRotations: 1,
    optimalAlg: "D2 R U R' D2",
    optimalMoves: 5,
    optimalRotations: 0,
    explanation:
      "Quando a aresta já forma bloco com um canto oposto pelo eixo D2, use o slot diagonal sem rotacionar o cubo.",
  },
  {
    id: "f1-multislot-1",
    technique: "Multislotting",
    title: "Inserir FR preservando/pareando BR simultaneamente",
    setup: "U R U' R' U' R' U2 R",
    intuitiveAlg: "U R U R' U2 R U' R' U' R' U R",
    intuitiveMoves: 12,
    intuitiveRotations: 0,
    optimalAlg: "R' U2 R U R U R' U'",
    optimalMoves: 8,
    optimalRotations: 0,
    explanation:
      "Ao alterar a ordem de inserção para R' U2 R antes de R U R', você já posiciona o segundo par pronto para entrada imediata.",
  },
  {
    id: "f1-multislot-2",
    technique: "Multislotting",
    title: "Cancelamento entre Par 1 (FR) e Par 2 (BR)",
    setup: "R' U' R2 U R'",
    intuitiveAlg: "R U' R' U' R' U' R",
    intuitiveMoves: 7,
    intuitiveRotations: 0,
    optimalAlg: "R U' R2' U R",
    optimalMoves: 5,
    optimalRotations: 0,
    explanation:
      "Inserir FR terminando em R' cancela diretamente com o início R' U' R do par traseiro direito (virou R2').",
  },
  {
    id: "f1-eo-1",
    technique: "EO / Sledgehammer",
    title: "Inserção FR com Sledgehammer para orientar última aresta",
    setup: "F R' F' R",
    intuitiveAlg: "R U' R' y' U R' U' R",
    intuitiveMoves: 7,
    intuitiveRotations: 1,
    optimalAlg: "R' F R F'",
    optimalMoves: 4,
    optimalRotations: 0,
    explanation:
      "Substituir U R U' R' ou uma rotação pelo Sledgehammer (R' F R F') insere o par e orienta 2 arestas da camada superior de uma vez.",
  },
  {
    id: "f1-eo-2",
    technique: "EO / Sledgehammer",
    title: "Hedgeslammer para evitar cruz zero-aresta (Dot OLL)",
    setup: "R' F R F'",
    intuitiveAlg: "y' R' U R y U R U' R'",
    intuitiveMoves: 7,
    intuitiveRotations: 2,
    optimalAlg: "F R' F' R",
    optimalMoves: 4,
    optimalRotations: 0,
    explanation:
      "Use F R' F' R quando restarem zero arestas amarelas orientadas no topo: evita OLL de ponto e entrega OLL em L ou Linha.",
  },
  {
    id: "f1-back-1",
    technique: "Back-Slot / Wide",
    title: "Par BR desorientado sem rotação y/y'",
    setup: "u R U R' u'",
    intuitiveAlg: "y U R U' R' y'",
    intuitiveMoves: 5,
    intuitiveRotations: 2,
    optimalAlg: "u R U' R' u'",
    optimalMoves: 5,
    optimalRotations: 0,
    explanation:
      "Conjugado de fatia inferior larga (u ... u'): traz o slot traseiro para a mão direita mantendo o olhar e a Homegrip intactos.",
  },
  {
    id: "f1-back-2",
    technique: "Back-Slot / Wide",
    title: "Inserção rápida de par pronto no BL sem y'",
    setup: "L U' L' U'",
    intuitiveAlg: "y2 U R U' R'",
    intuitiveMoves: 5,
    intuitiveRotations: 1,
    optimalAlg: "U L U L'",
    optimalMoves: 4,
    optimalRotations: 0,
    explanation:
      "Resolver BL com indicador e polegar esquerdos economiza 0,35s de rotação y2 e libera sua visão para os slots frontais.",
  },
];
