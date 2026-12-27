import {
  calculateReconstructionTps,
  parseReconstruction,
} from "@/lib/reconstructionUtils";
import type { SavedUserReconstruction } from "@/types/cfop";

export type ReconPhaseLabel =
  | "Inspeção"
  | "Cross / XXCross"
  | "F2L"
  | "OLL / OLLCP"
  | "PLL / AUF";

export interface ReconPhaseSegment {
  id: string;
  phase: ReconPhaseLabel;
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
  isCustom?: boolean;
  sourceType?: "elite" | "custom" | "timer";
  rawSolution?: string;
}

function inferPhaseFromComment(comment: string, idx: number): ReconPhaseLabel {
  const c = comment.toLowerCase();
  if (c.includes("insp") || c.includes("orient")) return "Inspeção";
  if (c.includes("cross") || c.includes("cruz")) return "Cross / XXCross";
  if (c.includes("oll") || c.includes("zbll") || c.includes("vls") || c.includes("wv")) {
    return "OLL / OLLCP";
  }
  if (c.includes("pll") || c.includes("auf") || c.includes("epll")) {
    return "PLL / AUF";
  }
  if (
    c.includes("par") ||
    c.includes("pair") ||
    c.includes("f2l") ||
    c.includes("slot") ||
    c.includes("zbls")
  ) {
    return "F2L";
  }
  if (idx === 0) return "Inspeção";
  if (idx === 1) return "Cross / XXCross";
  return "F2L";
}

export function buildCustomReconstruction(
  saved: SavedUserReconstruction,
  sourceType: "custom" | "timer" = "custom"
): EliteReconstruction {
  const parsed = parseReconstruction(saved.rawSolution, "333");
  const computedTps = calculateReconstructionTps(parsed, saved.timeSec);
  const nonEmptyLines = parsed.lines.filter((l) => l.moves.length > 0);

  const segments: ReconPhaseSegment[] =
    nonEmptyLines.length > 0
      ? nonEmptyLines.map((line, idx) => {
          const phase = inferPhaseFromComment(line.comment, idx);
          const label =
            line.comment.trim() ||
            (line.stm === 0 && line.rotations > 0
              ? "Inspeção"
              : `Etapa ${idx + 1}`);
          return {
            id: `${saved.id}-seg-${idx}`,
            phase,
            label,
            moves: line.rawMoves,
            stm: line.stm,
          };
        })
      : [
          {
            id: `${saved.id}-seg-0`,
            phase: "F2L",
            label: "Solução",
            moves: saved.rawSolution.trim(),
            stm: parsed.stm,
          },
        ];

  return {
    id: saved.id,
    cuber: saved.cuber.trim() || "Minha Solve",
    timeSec: saved.timeSec,
    title: saved.title.trim() || `${saved.timeSec.toFixed(2)} s · Minha Solve`,
    eventInfo: saved.eventInfo.trim() || "Treino Pessoal",
    stm: parsed.stm,
    tps: computedTps ? Number(computedTps.toFixed(2)) : 0,
    styleTag: saved.styleTag.trim() || "Pessoal",
    keyTakeaway:
      saved.keyTakeaway.trim() ||
      "Reconstrução pessoal salva para estudo passo a passo.",
    scramble: saved.scramble.trim(),
    segments,
    isCustom: sourceType === "custom",
    sourceType,
    rawSolution: saved.rawSolution,
  };
}

export const ELITE_RECONSTRUCTIONS: EliteReconstruction[] = [
  {
    id: "xuanyi-geng-305",
    cuber: "Xuanyi Geng",
    timeSec: 3.05,
    title: "3,05 s · Recorde Mundial Single",
    eventInfo: "Shenyang Spring 2025",
    stm: 33,
    tps: 10.82,
    styleTag: "Zero Rotações + ZBLL",
    keyTakeaway:
      "Cruz de 5 movimentos, quatro pares de F2L sem nenhuma rotação do cubo (apenas R, U e L) entrando direto em ZBLL curto.",
    scramble: "R2 D2 R2 D2 U' F2 D L2 B2 R' D R B2 U2 L R2 D U2 F R2",
    segments: [
      {
        id: "xg-insp",
        phase: "Inspeção",
        label: "Inspeção",
        moves: "x2",
        stm: 0,
        highlight: "Cruz branca posicionada na base mantendo frente fixa.",
      },
      {
        id: "xg-cross",
        phase: "Cross / XXCross",
        label: "Cruz (5 movimentos)",
        moves: "l2 F L' U' R",
        stm: 5,
        highlight: "Cruz enxuta que já preserva o primeiro par visível no topo.",
      },
      {
        id: "xg-f2l1",
        phase: "F2L",
        label: "1º Par (Traseiro direito)",
        moves: "U R' U2' R",
        stm: 4,
        highlight: "Encaixe direto no slot de trás sem girar o cubo.",
      },
      {
        id: "xg-f2l2",
        phase: "F2L",
        label: "2º Par (Frontal esquerdo)",
        moves: "U L U' L'",
        stm: 4,
        highlight: "Troca imediata da mão direita para a esquerda sem pausa.",
      },
      {
        id: "xg-f2l3",
        phase: "F2L",
        label: "3º Par (Traseiro esquerdo)",
        moves: "U L' U' L",
        stm: 4,
        highlight: "Terceiro par consecutivo de apenas 4 movimentos.",
      },
      {
        id: "xg-f2l4",
        phase: "F2L",
        label: "4º Par / ZBLS",
        moves: "R U2' R' U' R U R'",
        stm: 7,
        highlight: "Último par mantendo todas as arestas do topo orientadas.",
      },
      {
        id: "xg-zbll",
        phase: "OLL / OLLCP",
        label: "ZBLL + AUF",
        moves: "F R' F' r U R U' r' U",
        stm: 9,
        highlight: "Finaliza toda a última camada de uma só vez em 9 movimentos.",
      },
    ],
  },
  {
    id: "yiheng-wang-308",
    cuber: "Yiheng Wang",
    timeSec: 3.08,
    title: "3,08 s · Ex-Recorde Mundial Single",
    eventInfo: "XMUM Cube Open 2025",
    stm: 45,
    tps: 14.61,
    styleTag: "Velocidade Extrema (14,6 TPS)",
    keyTakeaway:
      "Movimentos simultâneos U' D' na cruz + transição instantânea ao 1º par (R U R'), sustentando impressionantes 14,61 giros por segundo.",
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
        label: "Cruz + Preparo do 1º Par",
        moves: "D' U' r R' D U' R' U' D",
        stm: 9,
        highlight: "Giros simultâneos de topo e base já deixam o 1º par pronto.",
      },
      {
        id: "yw-f2l1",
        phase: "F2L",
        label: "1º Par (3 movimentos)",
        moves: "R U R'",
        stm: 3,
        highlight: "Zero hesitação entre o fim da cruz e o 1º par.",
      },
      {
        id: "yw-f2l2",
        phase: "F2L",
        label: "2º Par → Cancelamento",
        moves: "L U L' U' L U L2'",
        stm: 7,
        highlight: "Emenda o final do 2º par direto no início do 3º par (L2').",
      },
      {
        id: "yw-f2l3",
        phase: "F2L",
        label: "3º Par (Emendado)",
        moves: "U' L",
        stm: 2,
        highlight: "Apenas 2 movimentos graças ao cancelamento anterior.",
      },
      {
        id: "yw-f2l4",
        phase: "F2L",
        label: "4º Par + OLL Skip",
        moves: "U2 R' U R U' R' U R",
        stm: 8,
        highlight: "Encaixe limpo que já deixa o topo amarelo orientado.",
      },
      {
        id: "yw-pll",
        phase: "PLL / AUF",
        label: "PLL (Ub-Perm) + AUF",
        moves: "U' R' U R' U' R3 U' R' U R U R' U' U R' U'",
        stm: 16,
        highlight: "Execução explosiva fechando o antigo recorde mundial em 3,08s.",
      },
    ],
  },
  {
    id: "max-park-313",
    cuber: "Max Park",
    timeSec: 3.13,
    title: "3,13 s · Ex-Recorde Mundial Single",
    eventInfo: "Pride in Long Beach 2023",
    stm: 31,
    tps: 9.9,
    styleTag: "XXCross + 0 Rotações",
    keyTakeaway:
      "Cruz + 2 pares planejados inteiros na inspeção (XXCross), zero rotações de cubo durante toda a solve e OLLCP forçando PLL Skip.",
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
        label: "XXCross (Cruz + 2 pares)",
        moves: "R' D2 R' D L' U L D R' U' R D",
        stm: 12,
        highlight: "Resolve a cruz e dois pares vizinhos nos primeiros 12 movimentos.",
      },
      {
        id: "mp-f2l3",
        phase: "F2L",
        label: "3º Par (Esquerda)",
        moves: "L U' L'",
        stm: 3,
        highlight: "Inserção direta em 3 movimentos sem girar o cubo.",
      },
      {
        id: "mp-f2l4",
        phase: "F2L",
        label: "4º Par (Giro largo d)",
        moves: "U' R U R' d R' U' R",
        stm: 8,
        highlight: "Usa o giro largo d para encaixar atrás sem pausar.",
      },
      {
        id: "mp-oll",
        phase: "OLL / OLLCP",
        label: "OLLCP (PLL Skip)",
        moves: "r' U' R U' R' U2 r",
        stm: 7,
        highlight: "Antisune largo que já resolve os cantos e pula a PLL.",
      },
      {
        id: "mp-auf",
        phase: "PLL / AUF",
        label: "Ajuste Final (AUF)",
        moves: "U",
        stm: 1,
        highlight: "Um único giro U fecha o histórico 3,13s.",
      },
    ],
  },
  {
    id: "yiheng-wang-338",
    cuber: "Yiheng Wang",
    timeSec: 3.38,
    title: "3,38 s · Ex-Recorde Asiático Single",
    eventInfo: "WCA Official",
    stm: 39,
    tps: 11.54,
    styleTag: "XCross + Ergonomia R/U/L",
    keyTakeaway:
      "XCross de apenas 5 movimentos na inspeção seguida por três pares sem nenhuma rotação do cubo e transição direta de OLL para U-Perm.",
    scramble: "B2 U' F2 D' U2 L2 D' U2 B2 L2 R D B2 F' L' R F' L2 R U",
    segments: [
      {
        id: "yw338-insp",
        phase: "Inspeção",
        label: "Inspeção",
        moves: "x",
        stm: 0,
        highlight: "Prepara o bloco já formado para entrar em XCross curta.",
      },
      {
        id: "yw338-xcross",
        phase: "Cross / XXCross",
        label: "XCross (5 movimentos)",
        moves: "r' U2' B' R2 F'",
        stm: 5,
        highlight: "Cruz + 1º par prontos em menos de meio segundo.",
      },
      {
        id: "yw338-f2l2",
        phase: "F2L",
        label: "2º Par",
        moves: "L U L'",
        stm: 3,
        highlight: "Par livre encaixado em 3 movimentos com a mão esquerda.",
      },
      {
        id: "yw338-f2l3",
        phase: "F2L",
        label: "3º Par",
        moves: "U2' L' U L U' L' U' L",
        stm: 8,
        highlight: "Sequência limpa em L e U sem girar o cubo.",
      },
      {
        id: "yw338-f2l4",
        phase: "F2L",
        label: "4º Par",
        moves: "U R U' R' U R U' R'",
        stm: 8,
        highlight: "Duplo trigger R U' R' em velocidade máxima.",
      },
      {
        id: "yw338-oll",
        phase: "OLL / OLLCP",
        label: "OLL (Duplo Sexy Move)",
        moves: "U' F R U R' U' R U R' U' F'",
        stm: 11,
        highlight: "Reconhecimento instantâneo preserva os cantos resolvidos.",
      },
      {
        id: "yw338-pll",
        phase: "PLL / AUF",
        label: "PLL (Ua-Perm) + AUF",
        moves: "R2' U R U R' U' R3 U' R' U R' U'",
        stm: 12,
        highlight: "Permutação de arestas em altíssimo TPS.",
      },
    ],
  },
  {
    id: "luke-garrett-344",
    cuber: "Luke Garrett",
    timeSec: 3.44,
    title: "3,44 s · Ex-Recorde Norte-Americano (WR2)",
    eventInfo: "Flag City Summer 2023",
    stm: 38,
    tps: 11.05,
    styleTag: "XCross + OLL Curta",
    keyTakeaway:
      "XCross planejada em 10 movimentos que já deixa o 2º par pronto em 3 giros, finalizando com OLL de 8 movimentos e PLL Skip.",
    scramble: "F2 R2 U B2 U' L2 U L2 F2 L B D2 F U F' R' D' F2 L B'",
    segments: [
      {
        id: "lg-insp",
        phase: "Inspeção",
        label: "Inspeção",
        moves: "y x'",
        stm: 0,
        highlight: "Alinha o bloco principal para iniciar pela direita.",
      },
      {
        id: "lg-xcross",
        phase: "Cross / XXCross",
        label: "XCross (10 movimentos)",
        moves: "R' F R2 D F2 U R U2 R' D'",
        stm: 10,
        highlight: "Constrói a cruz já encaixando o primeiro par completo.",
      },
      {
        id: "lg-f2l2",
        phase: "F2L",
        label: "2º Par",
        moves: "R' U' R",
        stm: 3,
        highlight: "Par preservado durante a XCross entra direto.",
      },
      {
        id: "lg-f2l3",
        phase: "F2L",
        label: "3º Par",
        moves: "y2 R U R' U R U' R'",
        stm: 7,
        highlight: "Rotação única para resolver os dois últimos pares só com R e U.",
      },
      {
        id: "lg-f2l4",
        phase: "F2L",
        label: "4º Par",
        moves: "U' R' U R U' R' U R",
        stm: 8,
        highlight: "Encaixe traseiro fluido preparando OLL curta.",
      },
      {
        id: "lg-oll",
        phase: "OLL / OLLCP",
        label: "OLL + PLL Skip",
        moves: "F R' F' R U R U' R' U U2",
        stm: 10,
        highlight: "OLL de 8 movimentos seguida do ajuste final U'.",
      },
    ],
  },
  {
    id: "yusheng-du-347",
    cuber: "Yusheng Du",
    timeSec: 3.47,
    title: "3,47 s · Ex-Recorde Mundial (1º Sub-3,5 da História)",
    eventInfo: "Wuhu Open 2018",
    stm: 27,
    tps: 7.78,
    styleTag: "Eficiência Extrema (27 STM)",
    keyTakeaway:
      "A prova de que eficiência vence força bruta: apenas 27 movimentos totais a 7,78 TPS — um ritmo alcançável por milhares de cubistas!",
    scramble: "F U2 L2 B2 F' U L2 U R2 D2 L' B L2 B' R2 U2",
    segments: [
      {
        id: "yd-insp",
        phase: "Inspeção",
        label: "Inspeção",
        moves: "z y",
        stm: 0,
        highlight: "Identifica o bloco enorme na cruz amarela.",
      },
      {
        id: "yd-xxcross",
        phase: "Cross / XXCross",
        label: "XXCross (Cruz + 2 pares em 8 movs)",
        moves: "U R2 U' F' L F' U' L'",
        stm: 8,
        highlight: "Metade do cubo resolvida em apenas 8 movimentos!",
      },
      {
        id: "yd-f2l3",
        phase: "F2L",
        label: "3º Par + Preparo do 4º",
        moves: "U' R U R2 U R",
        stm: 6,
        highlight: "Cancela a inserção do 3º par preparando o 4º par.",
      },
      {
        id: "yd-f2l4",
        phase: "F2L",
        label: "4º Par",
        moves: "U2 R' U R",
        stm: 4,
        highlight: "Fecha todo o F2L com apenas 18 movimentos acumulados.",
      },
      {
        id: "yd-oll",
        phase: "OLL / OLLCP",
        label: "OLL (Antisune) + PLL Skip",
        moves: "U R' U' R U' R' U2 R U",
        stm: 9,
        highlight: "Antisune clássico com PLL Skip quebrando a barreira dos 3,5s.",
      },
    ],
  },
  {
    id: "tymon-kolasinski-397",
    cuber: "Tymon Kolasiński",
    timeSec: 3.97,
    title: "3,97 s · Ex-Recorde Europeu Single",
    eventInfo: "Cubers Eve Lubartów 2021",
    stm: 39,
    tps: 9.82,
    styleTag: "Otimização Combinatória",
    keyTakeaway:
      "XXCross planejada em 14 movimentos na inspeção combinando r e D, levando a OLLCP curto e PLL Skip com menos de 10 TPS.",
    scramble: "D2 B2 U B2 R2 D U2 R2 F2 U B' L F2 L2 D R2 F' L' D B R' U2",
    segments: [
      {
        id: "tk-xxcross",
        phase: "Cross / XXCross",
        label: "XXCross (14 movs planejados)",
        moves: "D2 R' U D' R2 D r U' r' U L' U L D",
        stm: 14,
        highlight: "Pré-calculada inteira nos 15s combinando camada D e giro largo r.",
      },
      {
        id: "tk-f2l3",
        phase: "F2L",
        label: "3º Par (Mão esquerda)",
        moves: "L' U L U2' L' U L",
        stm: 7,
        highlight: "Execução limpa em L/U preparando o último par.",
      },
      {
        id: "tk-f2l4",
        phase: "F2L",
        label: "4º Par",
        moves: "y U R U' R' U' R U R'",
        stm: 8,
        highlight: "Única rotação seguida por R/U contínuo sem pausa.",
      },
      {
        id: "tk-oll",
        phase: "OLL / OLLCP",
        label: "OLLCP + PLL Skip",
        moves: "r U' r2' U r2 U r2' U' r",
        stm: 9,
        highlight: "Algoritmo de fatia larga r que resolve OLL preservando os cantos.",
      },
      {
        id: "tk-auf",
        phase: "PLL / AUF",
        label: "Ajuste Final (AUF)",
        moves: "U'",
        stm: 1,
        highlight: "39 movimentos totais · 9,82 TPS.",
      },
    ],
  },
  {
    id: "feliks-zemdegs-422",
    cuber: "Feliks Zemdegs",
    timeSec: 4.22,
    title: "4,22 s · Ex-Recorde Mundial Single",
    eventInfo: "Cube for Cambodia 2018",
    stm: 35,
    tps: 8.29,
    styleTag: "XCross de 4 Movs + Fluidez",
    keyTakeaway:
      "XCross genial em apenas 4 movimentos na cruz amarela seguida de pares clássicos muito limpos e PLL Skip.",
    scramble: "L U2 D R' F2 R2 L2 U R' F' D2 F2 D2 B U L2 B2 F' R' D' R",
    segments: [
      {
        id: "fz422-insp",
        phase: "Inspeção",
        label: "Inspeção",
        moves: "y",
        stm: 0,
        highlight: "Neutralidade de cor: escolhe a cruz amarela quase pronta.",
      },
      {
        id: "fz422-xcross",
        phase: "Cross / XXCross",
        label: "XCross (4 movimentos!)",
        moves: "R U' R' u'",
        stm: 4,
        highlight: "Um simples trigger seguido de u' monta a cruz e o 1º par.",
      },
      {
        id: "fz422-f2l2",
        phase: "F2L",
        label: "2º Par",
        moves: "U' R U R'",
        stm: 4,
        highlight: "Segundo par imediato em 4 movimentos.",
      },
      {
        id: "fz422-f2l3",
        phase: "F2L",
        label: "3º Par",
        moves: "y' L' U2 L U' L' U L",
        stm: 7,
        highlight: "Par clássico executado sem hesitação.",
      },
      {
        id: "fz422-f2l4",
        phase: "F2L",
        label: "4º Par",
        moves: "U y' U R' U' R U R' U' R",
        stm: 9,
        highlight: "Encaixe traseiro preparando a última camada.",
      },
      {
        id: "fz422-oll",
        phase: "OLL / OLLCP",
        label: "OLL 38 + PLL Skip",
        moves: "U' R U2 R2' F R F' R U2 R'",
        stm: 11,
        highlight: "Finalização limpa sem necessidade de AUF.",
      },
    ],
  },
  {
    id: "seungbeom-cho-459",
    cuber: "SeungBeom Cho",
    timeSec: 4.59,
    title: "4,59 s · Ex-Recorde Mundial Single",
    eventInfo: "ChicaGhosts 2017",
    stm: 29,
    tps: 6.32,
    styleTag: "Neutralidade + 29 Movimentos",
    keyTakeaway:
      "Recorde mundial feito a apenas 6,32 TPS! Mostra o poder da neutralidade de cores para encontrar blocos prontos na inspeção.",
    scramble: "U2 L' D2 L D2 R F2 D2 R' D2 U2 B U L U L' R D L2 F2 U2 R'",
    segments: [
      {
        id: "sc-insp",
        phase: "Inspeção",
        label: "Inspeção",
        moves: "x2",
        stm: 0,
        highlight: "Aproveita o bloco gigante já formado na inspeção.",
      },
      {
        id: "sc-xxcross",
        phase: "Cross / XXCross",
        label: "XXCross (10 movimentos)",
        moves: "D' R' L2' U' F U' F' D' U' U' R'",
        stm: 11,
        highlight: "Cruz + dois pares resolvidos logo na largada.",
      },
      {
        id: "sc-f2l3",
        phase: "F2L",
        label: "3º Par",
        moves: "y' R' U' R",
        stm: 3,
        highlight: "Inserção direta de 3 movimentos no slot traseiro.",
      },
      {
        id: "sc-f2l4",
        phase: "F2L",
        label: "4º Par",
        moves: "y' R U' R' U' R U R'",
        stm: 7,
        highlight: "Último par fluido em R e U.",
      },
      {
        id: "sc-oll",
        phase: "OLL / OLLCP",
        label: "OLL Curta + PLL Skip",
        moves: "U' R' U' F' U F R U'",
        stm: 9,
        highlight: "OLL de 7 movimentos seguida de U' fecha em 29 STM!",
      },
    ],
  },
  {
    id: "feliks-zemdegs-473",
    cuber: "Feliks Zemdegs",
    timeSec: 4.73,
    title: "4,73 s · Ex-Recorde Mundial Single",
    eventInfo: "POPS Open 2016",
    stm: 41,
    tps: 8.67,
    styleTag: "Multislotting Clássico",
    keyTakeaway:
      "Solve histórica ao lado de Mats Valk: XCross de 6 movimentos e encaixe dos pares 2 e 3 juntos em apenas 4 movimentos.",
    scramble: "U2 F L2 U2 R2 F L2 F2 L' D' B2 R D2 R' B' U' L' B'",
    segments: [
      {
        id: "fz473-insp",
        phase: "Inspeção",
        label: "Inspeção",
        moves: "x' y'",
        stm: 0,
        highlight: "Posiciona a face laranja/azul para explorar os blocos prontos.",
      },
      {
        id: "fz473-xcross",
        phase: "Cross / XXCross",
        label: "XCross (6 movimentos)",
        moves: "U' R F R' U' D",
        stm: 6,
        highlight: "Cruz e primeiro par concluídos rapidamente.",
      },
      {
        id: "fz473-f2l23",
        phase: "F2L",
        label: "2º e 3º Pares Juntos",
        moves: "L' U2 L2 U' L'",
        stm: 4,
        highlight: "Cancela L com L' (L2) resolvendo dois pares em 4 movimentos!",
      },
      {
        id: "fz473-f2l4",
        phase: "F2L",
        label: "4º Par",
        moves: "U R' U R R' U R U R' U' R",
        stm: 11,
        highlight: "Pequena hesitação recuperada instantaneamente no último slot.",
      },
      {
        id: "fz473-oll",
        phase: "OLL / OLLCP",
        label: "OLL",
        moves: "F R U' R' U' R U R' F'",
        stm: 9,
        highlight: "OLL rápida sem regrip.",
      },
      {
        id: "fz473-pll",
        phase: "PLL / AUF",
        label: "PLL (A-Perm) + AUF",
        moves: "R U' R U R U R U' R' U' R2 U",
        stm: 11,
        highlight: "Permutação final batendo o recorde por 0,01s.",
      },
    ],
  },
  {
    id: "lucas-etter-490",
    cuber: "Lucas Etter",
    timeSec: 4.9,
    title: "4,90 s · 1º Sub-5 Oficial da História",
    eventInfo: "River Hill Fall 2015",
    stm: 40,
    tps: 8.16,
    styleTag: "Marco Histórico · CFOP Puro",
    keyTakeaway:
      "A primeira resolução oficial abaixo de 5 segundos na história da WCA: cruz branca clássica, F2L direto e OLL que preservou os cantos.",
    scramble: "R2 B D2 F2 U2 R D2 L' B L' B D R' F' U B2 F L",
    segments: [
      {
        id: "le-insp",
        phase: "Inspeção",
        label: "Inspeção",
        moves: "z2",
        stm: 0,
        highlight: "Cruz branca tradicional na base.",
      },
      {
        id: "le-cross",
        phase: "Cross / XXCross",
        label: "Cruz Branca (6 movimentos)",
        moves: "D' L' R' F R D2'",
        stm: 6,
        highlight: "Cruz sólida já acompanhando o primeiro par no topo.",
      },
      {
        id: "le-f2l1",
        phase: "F2L",
        label: "1º Par",
        moves: "U2 L' U' L",
        stm: 4,
        highlight: "Transição limpa para a mão esquerda.",
      },
      {
        id: "le-f2l2",
        phase: "F2L",
        label: "2º Par",
        moves: "U' U' U' F' U' F U R U' R'",
        stm: 10,
        highlight: "Orienta a aresta com F' U' F e insere em R U' R'.",
      },
      {
        id: "le-f2l3",
        phase: "F2L",
        label: "3º Par",
        moves: "y R U R'",
        stm: 3,
        highlight: "Par de 3 movimentos logo após a rotação.",
      },
      {
        id: "le-f2l4",
        phase: "F2L",
        label: "4º Par",
        moves: "U' y U' U' R U R'",
        stm: 5,
        highlight: "Fecha o F2L pronto para uma OLL curta.",
      },
      {
        id: "le-oll",
        phase: "OLL / OLLCP",
        label: "OLL + PLL Skip",
        moves: "U r U r' R U R' U' r U' r'",
        stm: 11,
        highlight: "PLL Skip sem AUF inaugurando a era Sub-5 no cubo mágico!",
      },
    ],
  },
];
