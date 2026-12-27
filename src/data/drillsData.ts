import type { CfopCase, DrillCategory, GrimoireDrillTarget, ScdbCase } from "@/types/cfop";
import {
  countMoves,
  generateF2LScramble,
  generateLastLayerScramble,
  generateScramble,
  invertAlgorithm,
} from "@/lib/cubeUtils";
import { solveAllSixCrosses, type CrossColorResult } from "@/lib/crossSolver";

export interface DrillCategoryMeta {
  id: DrillCategory;
  title: string;
  shortTitle: string;
  subtitle: string;
  description: string;
  accent: string;
  feedbackLabels: {
    clean: string;
    pause: string;
    lockup: string;
  };
}

export const DRILL_CATEGORIES: DrillCategoryMeta[] = [
  {
    id: "cross_planning",
    title: "Cross & Cross+1",
    shortTitle: "Cross+1",
    subtitle: "Eficiência e Inspeção",
    description:
      "Scrambles 3x3 completos com fase de inspeção (Ilimitada ou 15s) para planejar Cruz + 1º Par de olhos fechados, seguido de execução blindfolded.",
    accent: "emerald",
    feedbackLabels: {
      clean: "Cruz+1 Limpa / 0 Pausas",
      pause: "Houve Pausa",
      lockup: "Errou / Excesso de Movs",
    },
  },
  {
    id: "f2l_lookahead",
    title: "F2L Lookahead & Eficiência",
    shortTitle: "F2L Flow",
    subtitle: "Sem Pausas & Menos Rotações",
    description:
      "Scrambles focados em F2L (cruz pronta ou completo) com modos sorteados: Slow Turning, Metrônomo, Back-Slot First e Sem Rotação.",
    accent: "sky",
    feedbackLabels: {
      clean: "Sem pausas",
      pause: "Pausou",
      lockup: "Excesso de rotações",
    },
  },
  {
    id: "alg_memorization",
    title: "Memorização OLL/PLL",
    shortTitle: "Memo OLL/PLL",
    subtitle: "Reconhecimento & Consolidação",
    description:
      "Sorteia casos do seu Grimório (Aprendendo/Revisando ou filtro escolhido), exibe diagrama + setup e oculta o algoritmo até você finalizar.",
    accent: "amber",
    feedbackLabels: {
      clean: "Lembrou Instantâneo",
      pause: "Hesitou / Pausou",
      lockup: "Esqueceu / Lockup",
    },
  },
  {
    id: "fingertricks_tps",
    title: "Fingertricks & TPS",
    shortTitle: "TPS & Grip",
    subtitle: "Séries de 5x Limpas & TPS",
    description:
      "Sorteia algoritmos do repertório ativo ou triggers fundamentais para séries de 5 execuções limpas sem lockup, medindo tempo médio e TPS.",
    accent: "violet",
    feedbackLabels: {
      clean: "5x Limpo / Sem Lockup",
      pause: "Perdeu Ritmo",
      lockup: "Lockup / Regrip",
    },
  },
  {
    id: "last_layer_flow",
    title: "Fluxo Última Camada",
    shortTitle: "LL Flow",
    subtitle: "Transição F2L → OLL → PLL + AUF",
    description:
      "Scrambles reais de Última Camada para treinar reconhecimento imediato e transição sem pausa entre OLL, PLL e ajuste final (AUF).",
    accent: "rose",
    feedbackLabels: {
      clean: "Transição 0 Pausas",
      pause: "Pausou no OLL→PLL",
      lockup: "Errou AUF / Lockup",
    },
  },
  {
    id: "m1_double_flicks",
    title: "M1 · Duplos Flicks (U2 e D2)",
    shortTitle: "M1 Flicks",
    subtitle: "50 reps · Meta < 0,18s/flick",
    description:
      "Séries de 50 execuções de U2 (indicador→médio) e D2 (anelar→médio) mantendo a pegada Homegrip frontal fixa.",
    accent: "violet",
    feedbackLabels: {
      clean: "Fluido (<0,18s/flick)",
      pause: "Perdeu Homegrip",
      lockup: "Lockup / Regrip",
    },
  },
  {
    id: "m2_push_pull",
    title: "M2 · Push-Pull Regripless",
    shortTitle: "M2 Push-Pull",
    subtitle: "30 ciclos · Meta > 11,0 TPS",
    description:
      "30 ciclos alternando R U R' U' e R' F R F' (240 movimentos) com indicador esquerdo empurrando U' sem girar o punho.",
    accent: "violet",
    feedbackLabels: {
      clean: "> 11 TPS / 0 Regrip",
      pause: "Caiu Ritmo",
      lockup: "Regrip / Travou",
    },
  },
  {
    id: "m3_back_slot",
    title: "M3 · Back-Slot Mastery (BR / BL)",
    shortTitle: "M3 Back-Slot",
    subtitle: "20 casos · Meta < 1,20s · 0 rotações",
    description:
      "Scrambles com cruz pronta direcionando pares aos slots traseiros BR e BL (R' U' R, L U L', u R U' R' u').",
    accent: "sky",
    feedbackLabels: {
      clean: "0 Rotações (<1,20s)",
      pause: "Hesitou / Pausa",
      lockup: "Rotacionou (y/y')",
    },
  },
  {
    id: "m4_time_attack_oll",
    title: "M4 · Time Attack OLL (10x)",
    shortTitle: "M4 OLL 10x",
    subtitle: "10 OLLs contínuos · Meta < 1,00s/caso",
    description:
      "Fila contínua de 10 casos aleatórios de OLL focando reconhecimento instantâneo e algoritmos regripless.",
    accent: "amber",
    feedbackLabels: {
      clean: "Sub-1,00s / Regripless",
      pause: "Hesitou no Caso",
      lockup: "Lockup / Errou",
    },
  },
  {
    id: "m4_time_attack_pll",
    title: "M4 · Time Attack PLL (21x)",
    shortTitle: "M4 PLL 21x",
    subtitle: "21 PLLs · T/Jb/Ub < 0,75s",
    description:
      "Ciclo completo dos 21 algoritmos de PLL com meta média < 1,10s (destaque especial < 0,75s em T, Jb e Ub).",
    accent: "emerald",
    feedbackLabels: {
      clean: "Sub-1,10s (T/Jb/Ub <0,75s)",
      pause: "Demorou AUF/Recog",
      lockup: "Lockup / Errou",
    },
  },
  {
    id: "c1_blind_f2l",
    title: "C1 · Blind F2L & Two-Look F2L",
    shortTitle: "C1 Blind F2L",
    subtitle: "Desacoplamento visual-motor",
    description:
      "Planeje 1 par (ou 2 pares no Two-Look F2L) com cruz montada; o diagrama é ocultado ao iniciar o timer para execução 100% cega.",
    accent: "sky",
    feedbackLabels: {
      clean: "Par Cego Exato",
      pause: "Abriu Olhos / Dúvida",
      lockup: "Errou Inserção",
    },
  },
  {
    id: "c2_metronome",
    title: "C2 · Cadência no Metrônomo",
    shortTitle: "C2 Metrônomo",
    subtitle: "One Beat, One Turn (90–240 BPM)",
    description:
      "Resoluções em cadência fixa com o Metrônomo Web Audio sincronizado para consolidar rastreamento dinâmico sem arrancadas.",
    accent: "emerald",
    feedbackLabels: {
      clean: "Cravou na Batida",
      pause: "Atrasou / Pausou",
      lockup: "Acelerou Demais",
    },
  },
  {
    id: "c3_slow_solves",
    title: "C3 · Slow Solves Sem Pausa",
    shortTitle: "C3 Slow 0/20",
    subtitle: "50–60% velocidade · Meta 20 seguidas",
    description:
      "Fluidez contínua sem nenhuma parada > 0,20s no F2L. Pausas disparam alerta sonoro e reiniciam a sequência.",
    accent: "emerald",
    feedbackLabels: {
      clean: "100% Pauseless (+1)",
      pause: "Pausa > 0,20s (Zera)",
      lockup: "Rotação / Trava",
    },
  },
  {
    id: "i1_unlimited_cross1",
    title: "I1 · Inspeção Ilimitada Cross+1",
    shortTitle: "I1 Cross+1",
    subtitle: "Planejamento sem limite → Execução cega",
    description:
      "Cronometre seu planejamento sem limite até dominar Cross+1 (meta progressiva < 12s) e execute os dois blocos às cegas.",
    accent: "sky",
    feedbackLabels: {
      clean: "Cross+1 Cega Perfeita",
      pause: "Perdeu Rastreio Par 1",
      lockup: "Errou Peça",
    },
  },
  {
    id: "i2_color_neutrality",
    title: "I2 · Neutralidade de Cores (6 Faces)",
    shortTitle: "I2 Cores",
    subtitle: "Escolha ótima < 4,0s + Solver 6 cores",
    description:
      "Identifique rapidamente a melhor cor de cruz entre as 6 faces e compare com o solver matemático exato.",
    accent: "amber",
    feedbackLabels: {
      clean: "Escolheu Ótima (<4s)",
      pause: "Passou de 4s",
      lockup: "Cor Sub-ótima",
    },
  },
  {
    id: "scdb_set_drill",
    title: "Treino de Algoritmos (10 min)",
    shortTitle: "Conjunto",
    subtitle: "Revisão focada dos casos selecionados",
    description:
      "Prática cronometrada dos casos enviados de Algoritmos ou F2L com promoção automática sem regressão.",
    accent: "amber",
    feedbackLabels: {
      clean: "Execução Limpa",
      pause: "Hesitou / Pausou",
      lockup: "Lockup / Errou",
    },
  },
];

export const F2L_MODES = [
  {
    name: "Slow Turning (60-70% velocidade, 0 pausas)",
    tip: "Gire devagar e continuamente. Seus olhos devem estar sempre no PRÓXIMO par, nunca no par que está sendo inserido.",
  },
  {
    name: "Metrônomo / Ritmo Constante",
    tip: "Mantenha 2 a 3 giros por segundo constantes (como um metrônomo), sem acelerar em pares fáceis nem frear nos difíceis.",
  },
  {
    name: "Inserção Back-Slot First (priorizar slots traseiros)",
    tip: "Resolva obrigatoriamente os dois slots de trás (BL e BR) primeiro para abrir toda a visão frontal do cubo.",
  },
  {
    name: "Sem Rotação (máximo 1 rotação y/y' no F2L inteiro)",
    tip: "Use inserções com F/f ou sledgehammer quando necessário. Limite absoluto: no máximo 1 rotação y ou y' em todo o F2L.",
  },
] as const;

export interface FundamentalTrigger {
  id: string;
  name: string;
  alg: string;
  reps: number;
  tip: string;
}

export const FUNDAMENTAL_TRIGGERS: FundamentalTrigger[] = [
  {
    id: "trig-sexy",
    name: "Sexy Move (5x)",
    alg: "R U R' U'",
    reps: 5,
    tip: "Indicador direito no U, indicador esquerdo no U'. Zero movimento de punho desnecessário.",
  },
  {
    id: "trig-sledge",
    name: "Sledgehammer (5x)",
    alg: "R' F R F'",
    reps: 5,
    tip: "Indicador direito puxa F, polegar direito empurra F'. Mantenha a mão esquerda estável.",
  },
  {
    id: "trig-u2",
    name: "U2 Double-Flick Combo (5x)",
    alg: "R U2 R' U2",
    reps: 5,
    tip: "Use indicador + dedo médio em sequência rápida para o U2 sem perder o grip.",
  },
  {
    id: "trig-d-push",
    name: "D / D' Ring-Finger Drill (5x)",
    alg: "R U' R' D R U R' D'",
    reps: 5,
    tip: "Treino essencial para PLL E, G-perms e OLL 23. Use anelar esquerdo para D' e push para D.",
  },
  {
    id: "trig-mu",
    name: "MU-Gen Flow (5x)",
    alg: "M2 U M2 U'",
    reps: 5,
    tip: "M2 com anelar + médio esquerdo em double-flick; evite desalinhar a camada do meio.",
  },
];

export interface GeneratedDrill {
  label: string;
  scramble: string;
  instruction: string;
  mode?: string;
  caseRef?: CfopCase;
  scdbCaseRef?: ScdbCase;
  targetAlg?: string;
  repsPerAttempt?: number;
  moveCount?: number;
  secondaryTag?: string;
  crossOptions?: CrossColorResult[];
  usesFull3x3Scramble?: boolean;
}

export type MemoFilter =
  | "aprendendo_revisando"
  | "nao_iniciado"
  | "oll"
  | "pll"
  | "custom"
  | "todos";

export type TpsPoolFilter = "all" | "oll_pll" | "custom";

export function generateDrillForCategory(
  category: DrillCategory,
  cases: CfopCase[],
  options?: {
    f2lFullScramble?: boolean;
    memoFilter?: MemoFilter;
    tpsPool?: TpsPoolFilter;
    lastCaseId?: string;
    blindTwoLook?: boolean;
    scdbTarget?: GrimoireDrillTarget | null;
    queueIndex?: number;
  }
): GeneratedDrill {
  const ollCases = cases.filter((c) => c.stage === "OLL" && !c.isCustomCase);
  const pllCases = cases.filter((c) => c.stage === "PLL" && !c.isCustomCase);
  const customCases = cases.filter((c) => c.isCustomCase);

  switch (category) {
    case "cross_planning": {
      const scramble = generateScramble(20);
      return {
        label: "Cross + 1º Par (Blindfolded)",
        scramble,
        instruction:
          "Planeje toda a cruz (<= 8 movimentos) e acompanhe as peças do 1º par F2L durante a inspeção. Execute de olhos fechados sem pausar.",
        mode: "Inspeção → Execução Blindfolded",
        usesFull3x3Scramble: true,
      };
    }

    case "f2l_lookahead": {
      const mode = F2L_MODES[Math.floor(Math.random() * F2L_MODES.length)];
      const fullCube = options?.f2lFullScramble ?? false;
      const scramble = generateF2LScramble(fullCube);
      return {
        label: fullCube ? "F2L Completo (Scramble 3x3)" : "F2L (Cruz Resolvida)",
        usesFull3x3Scramble: fullCube,
        scramble,
        instruction: mode.tip,
        mode: mode.name,
      };
    }

    case "alg_memorization": {
      const filter = options?.memoFilter ?? "aprendendo_revisando";
      let pool = cases;
      if (filter === "aprendendo_revisando") {
        pool = cases.filter(
          (c) => c.status === "aprendendo" || c.status === "revisando"
        );
        if (pool.length === 0) {
          pool = cases.filter((c) => c.status !== "dominado");
        }
        if (pool.length === 0) pool = cases;
      } else if (filter === "nao_iniciado") {
        pool = cases.filter((c) => c.status === "nao_iniciado");
        if (pool.length === 0) pool = cases;
      } else if (filter === "oll") {
        pool = cases.filter((c) => c.stage === "OLL");
      } else if (filter === "pll") {
        pool = cases.filter((c) => c.stage === "PLL");
      } else if (filter === "custom") {
        pool = customCases.length > 0 ? customCases : cases;
      }

      const filteredPool =
        pool.length > 1 && options?.lastCaseId
          ? pool.filter((c) => c.id !== options.lastCaseId)
          : pool;
      const chosen =
        filteredPool[Math.floor(Math.random() * filteredPool.length)];
      const setup = invertAlgorithm(chosen.selectedAlg);

      return {
        label: `${chosen.code} · ${chosen.category}`,
        scramble: setup,
        instruction:
          "Aplique o setup no cubo resolvido, reconheça o caso pelo diagrama/cubo e execute sem consultar o algoritmo.",
        caseRef: chosen,
        targetAlg: chosen.selectedAlg,
        moveCount: countMoves(chosen.selectedAlg),
        secondaryTag: chosen.stage,
      };
    }

    case "fingertricks_tps": {
      const tpsPool = options?.tpsPool ?? "all";
      const scopedCases =
        tpsPool === "oll_pll"
          ? cases.filter((c) => !c.isCustomCase)
          : tpsPool === "custom"
            ? customCases
            : cases;

      const activeCases = scopedCases.filter((c) => c.status !== "nao_iniciado");
      const candidateCases =
        tpsPool === "custom"
          ? customCases.length > 0
            ? activeCases.length > 0
              ? activeCases
              : customCases
            : []
          : activeCases;

      const useTrigger =
        tpsPool !== "custom"
          ? Math.random() < 0.35 || candidateCases.length === 0
          : candidateCases.length === 0;

      if (useTrigger) {
        const trig =
          FUNDAMENTAL_TRIGGERS[
            Math.floor(Math.random() * FUNDAMENTAL_TRIGGERS.length)
          ];
        return {
          label: trig.name,
          scramble: trig.alg,
          instruction:
            tpsPool === "custom" && customCases.length === 0
              ? `Nenhum caso customizado cadastrado ainda — sorteando trigger fundamental. ${trig.tip}`
              : `${trig.tip} Faça ${trig.reps} repetições seguidas limpas em uma única cronometragem.`,
          targetAlg: trig.alg,
          repsPerAttempt: trig.reps,
          moveCount: countMoves(trig.alg) * trig.reps,
          mode: "Trigger Fundamental · 5x",
        };
      }

      const poolWithoutLast =
        candidateCases.length > 1 && options?.lastCaseId
          ? candidateCases.filter((c) => c.id !== options.lastCaseId)
          : candidateCases;

      const chosen =
        poolWithoutLast[Math.floor(Math.random() * poolWithoutLast.length)];
      const reps = 5;
      return {
        label: `${chosen.code} · Série ${reps}x TPS`,
        scramble: chosen.selectedAlg,
        instruction: `Execute ${chosen.code} ${reps} vezes seguidas sem lockups.${chosen.notes ? ` ${chosen.notes}` : ""}`,
        caseRef: chosen,
        targetAlg: chosen.selectedAlg,
        repsPerAttempt: reps,
        moveCount: countMoves(chosen.selectedAlg) * reps,
        mode: `${chosen.isCustomCase ? `Custom (${chosen.stage})` : chosen.stage} Drill · ${reps}x`,
      };
    }

    case "last_layer_flow": {
      const ollPool = ollCases.length > 0 ? ollCases : cases;
      const pllPool = pllCases.length > 0 ? pllCases : cases;
      const oll = ollPool[Math.floor(Math.random() * ollPool.length)];
      const pll = pllPool[Math.floor(Math.random() * pllPool.length)];
      const scramble = generateLastLayerScramble(
        oll.selectedAlg,
        pll.selectedAlg
      );
      return {
        label: "Última Camada Completa (OLL → PLL + AUF)",
        scramble,
        instruction:
          "Aplique o scramble no cubo resolvido (F2L intacto). Execute OLL → PLL → AUF em fluxo único, mirando reconhecimento < 0.3s entre OLL e PLL.",
        mode: `${oll.code} → ${pll.code} + AUF`,
        secondaryTag: "LL Flow",
      };
    }

    case "m1_double_flicks": {
      const isD2 = (options?.queueIndex ?? 0) % 2 === 1;
      return {
        label: isD2
          ? "M1 · Série 50x Double Flick D2"
          : "M1 · Série 50x Double Flick U2",
        scramble: isD2 ? "D2 (x50)" : "U2 (x50)",
        instruction: isD2
          ? "Execute 50 repetições de D2 usando anelar → dedo médio na face inferior traseira sem soltar os polegares da frente. Meta total < 9,0s (<0,18s/flick)."
          : "Execute 50 repetições de U2 usando indicador → dedo médio direito (ou esquerdo) mantendo Homegrip estável. Meta total < 9,0s (<0,18s/flick).",
        targetAlg: isD2 ? "D2" : "U2",
        repsPerAttempt: 50,
        moveCount: 50,
        mode: "Biomecânica · Meta <0,18s/flick",
      };
    }

    case "m2_push_pull": {
      return {
        label: "M2 · Push-Pull Regripless (30 ciclos)",
        scramble: "R U R' U' R' F R F' (x30)",
        instruction:
          "Alterne Sexy Move (R U R' U' com push de indicador esquerdo em U') e Sledgehammer (R' F R F') por 30 ciclos contínuos (240 movs). Meta > 11,0 TPS.",
        targetAlg: "R U R' U' R' F R F'",
        repsPerAttempt: 30,
        moveCount: 240,
        mode: "Regripless · Meta >11,0 TPS",
      };
    }

    case "m3_back_slot": {
      const brTemplates = [
        { code: "BR Direto", setup: "R' U R", alg: "R' U' R" },
        { code: "BL Direto", setup: "L U' L'", alg: "L U L'" },
        { code: "BR Conjugado (wide u)", setup: "u R U R' u'", alg: "u R U' R' u'" },
        { code: "BR U2 Setup", setup: "R' U2' R", alg: "R' U2 R" },
        { code: "BL U2 Setup", setup: "L U2' L'", alg: "L U2 L'" },
      ];
      const pick = brTemplates[Math.floor(Math.random() * brTemplates.length)];
      return {
        label: `M3 · ${pick.code} (0 rotações)`,
        scramble: `U2 ${pick.setup} U2`,
        instruction:
          "Cruz já montada (amarelo no topo). Resolva apenas o slot traseiro (BR ou BL) em < 1,20s com ZERO rotações y/y'.",
        targetAlg: pick.alg,
        moveCount: countMoves(pick.alg),
        mode: "Back-Slot Mastery · <1,20s",
      };
    }

    case "m4_time_attack_oll": {
      const pool = ollCases.length > 0 ? ollCases : cases;
      const qIdx = options?.queueIndex ?? 0;
      const chosen = pool[Math.floor(Math.random() * pool.length)];
      return {
        label: `M4 · OLL Attack (${(qIdx % 10) + 1}/10) · ${chosen.code}`,
        scramble: invertAlgorithm(chosen.selectedAlg),
        instruction:
          "Execute 10 OLLs em sequência contínua mirando < 1,00s por caso sem pause entre reconhecimento e gatilho.",
        caseRef: chosen,
        targetAlg: chosen.selectedAlg,
        moveCount: countMoves(chosen.selectedAlg),
        mode: "OLL Attack · Meta <1,00s",
      };
    }

    case "m4_time_attack_pll": {
      const pool = pllCases.length > 0 ? pllCases : cases;
      const qIdx = (options?.queueIndex ?? 0) % pool.length;
      const chosen = pool[qIdx];
      const isSpeedBadge = /^(T|Jb|Ub)/i.test(chosen.code);
      return {
        label: `M4 · PLL Attack (${qIdx + 1}/${pool.length}) · ${chosen.code}`,
        scramble: invertAlgorithm(chosen.selectedAlg),
        instruction: isSpeedBadge
          ? "CASO ELITE (T/Jb/Ub): execute abaixo de 0,75s mantendo postura Homegrip e previsão de AUF!"
          : "Execute os 21 PLLs em sequência com média < 1,10s.",
        caseRef: chosen,
        targetAlg: chosen.selectedAlg,
        moveCount: countMoves(chosen.selectedAlg),
        mode: isSpeedBadge ? "Alvo Speed <0,75s" : "PLL Attack · Meta <1,10s",
      };
    }

    case "c1_blind_f2l": {
      const scramble = generateF2LScramble(false);
      const isTwoLook = options?.blindTwoLook ?? false;
      return {
        label: isTwoLook
          ? "C1 · Two-Look F2L (2+2 Pares Cegos)"
          : "C1 · Blind F2L Pairs (1 Par às Cegas)",
        scramble,
        instruction: isTwoLook
          ? "Planeje 2 pares consecutivos antes de soltar o timer. A tela oculta o diagrama durante a execução para forçar memória motora pura."
          : "Com a cruz montada, planeje todo o próximo par. Ao iniciar o timer, o diagrama é ocultado automaticamente: feche os olhos e execute!",
        mode: isTwoLook ? "Two-Look F2L" : "1 Par Cego",
      };
    }

    case "c2_metronome": {
      const scramble = generateF2LScramble(true);
      return {
        label: "C2 · One Beat, One Turn (Metrônomo)",
        scramble,
        instruction:
          "Execute exatamente 1 giro a cada batida do metrônomo. Proibido acelerar trechos fáceis ou pausar na transição Cruz → Par 1.",
        mode: "Cadência Rítmica Fixa",
      };
    }

    case "c3_slow_solves": {
      const scramble = generateF2LScramble(false);
      return {
        label: "C3 · Slow Solve Sem Pausa (50–60%)",
        scramble,
        instruction:
          "Gire a 50–60% da velocidade máxima mantendo fluidez ininterrupta. Qualquer parada > 0,20s reinicia a sequência de 20.",
        mode: "Pauseless Turning · 0/20",
      };
    }

    case "i1_unlimited_cross1": {
      const scramble = generateScramble(20);
      return {
        label: "I1 · Cross+1 Sem Limite → Execução Cega",
        scramble,
        instruction:
          "Use o cronômetro de planejamento (sem teto de 15s) até mapear Cruz + 1º Par completos. Em seguida execute ambos às cegas e mire cair abaixo de 12s.",
        mode: "Planejamento Progressivo",
        usesFull3x3Scramble: true,
      };
    }

    case "i2_color_neutrality": {
      const scramble = generateScramble(20);
      const crossOptions = solveAllSixCrosses(scramble);
      return {
        label: "I2 · Neutralidade de Cores (6 Faces)",
        scramble,
        instruction:
          "Inspecione e escolha em menos de 4 segundos qual face possui a cruz mais curta. Clique na cor antes de executar para validar contra o solver.",
        mode: "Decisão <4,0s · 6 Cores",
        crossOptions,
        usesFull3x3Scramble: true,
      };
    }

    case "scdb_set_drill": {
      const target = options?.scdbTarget;
      const pool = target?.cases ?? [];
      if (pool.length === 0) {
        const chosen = cases[Math.floor(Math.random() * cases.length)];
        return {
          label: `${chosen.code}`,
          scramble: invertAlgorithm(chosen.selectedAlg),
          instruction: "Execute o algoritmo ativo com suavidade e precisão.",
          caseRef: chosen,
          targetAlg: chosen.selectedAlg,
          moveCount: countMoves(chosen.selectedAlg),
          mode: chosen.stage,
        };
      }
      const filtered =
        pool.length > 1 && options?.lastCaseId
          ? pool.filter((c) => c.id !== options.lastCaseId)
          : pool;
      const chosen = filtered[Math.floor(Math.random() * filtered.length)];
      const alg = chosen.standardAlg || chosen.orientations[0]?.algs[0] || "";
      const setup =
        chosen.setup ||
        (chosen.model === "3x3" || chosen.model === "2x2"
          ? invertAlgorithm(alg)
          : alg);
      return {
        label: `${chosen.model} · ${chosen.setId} · ${chosen.code}`,
        scramble: setup,
        instruction: `Caso ${chosen.code} (${chosen.subgroup}). Aplique o setup/caso e cronometre a execução.`,
        scdbCaseRef: chosen,
        targetAlg: alg,
        moveCount: countMoves(alg),
        mode: target?.subgroup
          ? `${target.setLabel} · ${target.subgroup}`
          : target?.setLabel,
      };
    }

    default: {
      const scramble = generateScramble(20);
      return {
        label: "3×3 Completo",
        scramble,
        instruction: "Resolva o cubo completo mantendo foco no exercício ativo.",
        usesFull3x3Scramble: true,
      };
    }
  }
}
