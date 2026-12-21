import type { SessionSubTab } from "@/components/SessionTab";

export type SessionTutorialSectionId = "overview" | "method" | SessionSubTab;

export interface TutorialHighlight {
  badge: string;
  title: string;
  description: string;
}

export interface SessionTutorialSection {
  id: SessionTutorialSectionId;
  subTab?: SessionSubTab;
  navLabel: string;
  badge: string;
  title: string;
  subtitle: string;
  whenToUse: string;
  steps: {
    title: string;
    detail: string;
  }[];
  highlightsTitle?: string;
  highlights?: TutorialHighlight[];
  tips: string[];
}

export const SESSION_TUTORIAL_SECTIONS: SessionTutorialSection[] = [
  {
    id: "overview",
    navLabel: "Visão Geral & Metrônomo",
    badge: "Guia Geral",
    title: "Como funciona a Sessão Focada",
    subtitle:
      "Um ciclo completo de treino deliberado: diagnostique gargalos, treine com blocos cronometrados, estude reconstruções de elite e valide em simulação WCA.",
    whenToUse:
      "Use a Sessão Focada sempre que quiser evoluir de forma direcionada em vez de apenas fazer solves aleatórias no timer.",
    steps: [
      {
        title: "1. Diagnostique seu gargalo atual",
        detail:
          "Comece em Diagnóstico & Plano (3 Sem). Meça seus splits reais (Cruz, Par 1, Pares 2–4, OLL e PLL) ou estime pela sua média 3×3 para descobrir qual fase está consumindo mais tempo.",
      },
      {
        title: "2. Execute blocos curtos e focados (5 a 10 min)",
        detail:
          "Nos Exercícios ou no 2-Sided PLL, escolha o protocolo que ataca o seu gargalo. Avalie cada repetição com honestidade (Limpo, Pausa ou Erro) para gerar estatísticas reais.",
      },
      {
        title: "3. Ajuste o Metrônomo Compartilhado",
        detail:
          "A barra do Metrônomo fica visível em toda a Sessão Focada e permanece sincronizada mesmo quando você troca de sub-aba. Use-a para forçar giro contínuo sem pausas (Lookahead).",
      },
      {
        title: "4. Estude soluções eficientes e valide sob pressão",
        detail:
          "No Recon Studio, analise solves de recordistas mundiais movimento a movimento. Depois, vá para Phase Drills & WCA para isolar fases ou simular um Ao5/Ao12 contra um Ghost.",
      },
    ],
    highlightsTitle: "Metrônomo Compartilhado (Visível em toda a aba)",
    highlights: [
      {
        badge: "60–90 BPM",
        title: "Base / Reset (1,0–1,5 TPS)",
        description:
          "Ideal para zerar travadas no F2L e treinar inserções nos slots traseiros (BR/BL) sem rotações.",
      },
      {
        badge: "90–180 BPM",
        title: "Níveis 1 e 2 (1,5–3,0 TPS)",
        description:
          "Erradica pausas entre pares e treina a transição contínua da Cruz para o primeiro par do F2L.",
      },
      {
        badge: "210–240 BPM",
        title: "Nível 3 (3,5–4,0 TPS)",
        description:
          "Lookahead avançado em alta cadência antes de liberar velocidade máxima (10+ TPS).",
      },
    ],
    tips: [
      "Você pode clicar no ícone '?' dentro de qualquer módulo para abrir o tutorial já na seção correspondente.",
      "Blocos curtos de 8 minutos com alta concentração geram mais evolução do que 1 hora de solves no piloto automático.",
      "Ao finalizar um bloco de Exercícios, sempre salve a sessão no resumo final para acompanhar seu histórico na aba Histórico.",
    ],
  },
  {
    id: "method",
    navLabel: "Método Sub-10 → Sub-5",
    badge: "Metodologia de Treino",
    title: "O Método Para Baixar Seus Tempos (Sub-10 → Sub-5)",
    subtitle:
      "Entenda de forma simples por que apenas fazer solves no timer não resolve pausas, e como usar o roteiro diário em 3 blocos para evoluir de verdade.",
    whenToUse:
      "Leia esta guia antes de montar sua rotina semanal ou quando quiser entender qual trilha escolher e como saber a hora certa de subir de nível.",
    steps: [
      {
        title: "1. A fórmula do tempo: Menos giros ou giros mais rápidos",
        detail:
          "Seu tempo final depende de duas coisas: quantos movimentos você faz (STM) e quantos giros por segundo sua mão consegue manter sem parar (TPS). Por isso existem dois caminhos igualmente fortes: fazer soluções bem curtas e inteligentes (estilo Tymon) ou girar muito rápido sem nenhuma pausa entre os pares (estilo Max Park e Yiheng Wang).",
      },
      {
        title: "2. Pare de correr no F2L: evolua seu olhar em 3 estágios",
        detail:
          "No começo, você termina um par, para tudo e procura o próximo (Estágio 1). Depois, você aprende a olhar para as próximas peças enquanto sua mão já está encaixando o par atual (Estágio 2). No nível avançado, você já prevê onde o próximo par vai cair antes mesmo de terminar o anterior (Estágio 3).",
      },
      {
        title: "3. Use os 15 segundos de inspeção em 4 degraus",
        detail:
          "Degrau 1: planejar só a Cruz. Degrau 2: planejar a Cruz e achar 1 peça do 1º par. Degrau 3 (Cross+1): saber de cor a Cruz e o 1º par inteiro antes de soltar o cubo. Degrau 4 (Elite): juntar a Cruz com 1 ou 2 pares já na inspeção.",
      },
      {
        title: "4. Siga o roteiro diário em 3 blocos (Treino de Hoje)",
        detail:
          "No topo da aba Exercícios, o card 'Treino Recomendado de Hoje' monta seu dia automaticamente: (1) Aquecimento de 5 min para soltar os dedos ou o ritmo; (2) 8 min atacando exatamente a fase em que você mais perde tempo nos Splits; (3) 8 a 10 min no foco da sua semana atual.",
      },
    ],
    highlightsTitle: "Quando você está pronto para avançar? (Metas Claras)",
    highlights: [
      {
        badge: "M1 · Dedos",
        title: "Giros duplos (U2 / D2) < 0,18s",
        description:
          "Sem levantar os polegares da frente do cubo. Se a pegada escorregar, treine mais 5 min antes de acelerar.",
      },
      {
        badge: "C2 · Ritmo",
        title: "Subir o metrônomo aos poucos",
        description:
          "Só passe de 105 BPM para 165 BPM (e depois 225 BPM) quando conseguir fazer o F2L inteiro sem nenhuma pausa fora da batida.",
      },
      {
        badge: "C3 · Fluidez",
        title: "20 solves seguidas sem travar",
        description:
          "Gire a 50%–60% da sua velocidade máxima. Se não houver nenhuma parada maior que 0,20s por 20 vezes seguidas, seu olho já está acompanhando.",
      },
      {
        badge: "C4 & I1 · Visão",
        title: "2-Sided PLL < 0,40s · Cross+1 < 12s",
        description:
          "Reconheça a PLL olhando só 2 lados em menos de 400 ms e reduza o planejamento do Cross+1 até caber na inspeção oficial de 15s.",
      },
    ],
    tips: [
      "Semana 1 é para limpar movimentos e zerar pausas (não se preocupe se o tempo subir um pouco). Semana 2 é para acelerar com ritmo. Semana 3 é para testar tudo em formato de campeonato (Ao5/Ao12).",
      "Sempre que sentir que está travando muito no F2L, diminua a velocidade no Metrônomo (60–105 BPM) em vez de tentar girar mais rápido.",
    ],
  },
  {
    id: "diagnostics",
    subTab: "diagnostics",
    navLabel: "1. Diagnóstico & Plano",
    badge: "Módulo 1 · Planejamento",
    title: "Diagnóstico & Plano (3 Semanas)",
    subtitle:
      "Mapeie sua equação T = STM / TPS, descubra desvios por fase do CFOP e siga o cronograma estruturado de 3 semanas.",
    whenToUse:
      "No início de um ciclo de treino ou sempre que sua média estagnar e você não souber exatamente qual fase atacar.",
    steps: [
      {
        title: "1. Escolha seu Perfil Alvo e Trilha de Estilo",
        detail:
          "Selecione entre os perfis cinemáticos (Sub-10, Sub-7, Sub-5) e a trilha de estilo que melhor combina com seu perfil de TPS e eficiência (STM).",
      },
      {
        title: "2. Preencha ou meça seus Splits CFOP",
        detail:
          "Clique em 'Estimar da Média 3×3' para preencher proporcionalmente, edite os tempos manualmente ou use 'Medir Splits Reais (Espaço)' para cronometrar Cruz, Par 1, Pares 2–4, OLL e PLL em sequência.",
      },
      {
        title: "3. Leia os desvios na Matriz de Telemetria",
        detail:
          "Fases marcadas com desvio positivo indicam onde você perde mais tempo em relação à porcentagem ideal (ex.: F2L ideal entre 48% e 52%).",
      },
      {
        title: "4. Execute e marque os blocos das 3 Semanas",
        detail:
          "Navegue pelas Semanas 1, 2 e 3, marque os blocos concluídos e clique no botão de atalho de cada bloco para abrir o exercício já configurado com duração e BPM sugeridos.",
      },
    ],
    highlightsTitle: "Como funciona o Cronômetro Multi-Split",
    highlights: [
      {
        badge: "Espaço",
        title: "5 estágios em uma única solve",
        description:
          "Inicie o cronômetro e pressione Espaço ao terminar cada fase: Cruz → Par F2L 1 → Pares 2–4 → OLL → PLL.",
      },
      {
        badge: "Média",
        title: "Calibração realista",
        description:
          "Faça de 3 a 5 solves no Multi-Split e aplique a média diretamente na matriz de telemetria para um diagnóstico fiel.",
      },
    ],
    tips: [
      "Mantenha o STM estimado atualizado se você usa muitas rotações ou inserções longas no F2L.",
      "Use os botões de lançamento direto nos cards da semana para pular direto ao treino certo sem perder tempo configurando.",
    ],
  },
  {
    id: "exercises",
    subTab: "exercises",
    navLabel: "2. Exercícios Guiados",
    badge: "Módulo 2 · Execução",
    title: "Exercícios (M1–M4 · C1–C3 · I1–I2 · F1 · Clássicos)",
    subtitle:
      "Treinos cronometrados por protocolo técnico, laboratório combinatório F2L e conjuntos personalizados do Grimório.",
    whenToUse:
      "Diariamente, para construir hábitos específicos (cruz às cegas, lookahead no metrônomo, memorização de OLL/PLL ou redução de movimentos).",
    steps: [
      {
        title: "1. Escolha o grupo de treino",
        detail:
          "Alterne entre 'Protocolos Sub-10→Sub-5' (M1–M4, C1–C3, I1–I2), 'F1 · Laboratório F2L <6 Movs' (estudo combinatório interativo) e 'Modos Clássicos & Grimório'.",
      },
      {
        title: "2. Ajuste duração e filtros específicos",
        detail:
          "Defina blocos de 5, 8 ou 10 minutos e configure opções do protocolo escolhido (como inspeção de cruz 15s ou ilimitada, modo Blind 2-Look ou filtro de casos do Grimório).",
      },
      {
        title: "3. Execute cada repetição com o timer integrado",
        detail:
          "Embaralhe conforme o scramble exibido, segure e solte a Barra de Espaço (ou toque no pad) para cronometrar a execução e pressione novamente para parar.",
      },
      {
        title: "4. Classifique a qualidade e revise o resumo",
        detail:
          "Após cada tentativa, marque se foi Limpo, com Pausa ou com Erro. Ao final do tempo, salve a sessão no resumo para registrar repetições, média e taxa limpa.",
      },
    ],
    highlightsTitle: "Grupos de Exercícios & Mecânicas Especiais",
    highlights: [
      {
        badge: "M1–M4",
        title: "Motor & Lookahead",
        description:
          "Foco em continuidade, redução de pausas entre pares F2L e manutenção de ritmo estável sob metrônomo.",
      },
      {
        badge: "C1–C3",
        title: "Cruz & Antecipação (Blind)",
        description:
          "Inclui inspeção cronometrada (15s ou ilimitada), modo Blind 2-Look (resolver sem olhar após planejar) e registro da cor de cruz escolhida e rotações.",
      },
      {
        badge: "I1–I2 & F1",
        title: "Inspeção & Lab Combinatório",
        description:
          "I1 treina planejamento sem teto de 15s (Cruz + 1º Par); I2 treina neutralidade de cores progressiva (2 → 4 → 6 faces) com solver exato e meta < 4,0s; F1 é o Laboratório F2L com menos de 6 movimentos.",
      },
      {
        badge: "Clássicos & Grimório",
        title: "Treino sob medida",
        description:
          "Inclui os 5 drills clássicos (Cruz, Lookahead F2L, Memorização, TPS/Fingertricks, Fluxo de Última Camada) e conjuntos enviados direto da aba Grimório.",
      },
    ],
    tips: [
      "Nunca esconda pausas: marcar 'Pausa' ou 'Erro' quando houver hesitação ajuda o app a alertar se o ritmo estiver caindo.",
      "Em treinos de memorização, use o botão de revelar/ocultar algoritmo para testar sua memória antes de conferir a fórmula.",
    ],
  },
  {
    id: "two_sided_pll",
    subTab: "two_sided_pll",
    navLabel: "3. 2-Sided PLL (C4)",
    badge: "Módulo 3 · Reconhecimento",
    title: "2-Sided PLL (C4)",
    subtitle:
      "Treine o reconhecimento instantâneo das 21 PLLs vendo apenas o topo (U) e duas faces laterais (F e R), sem girar o cubo.",
    whenToUse:
      "Quando você ainda precisa dar giros y ou U/U' para identificar qual PLL caiu antes de executar.",
    steps: [
      {
        title: "1. Observe apenas as 2 faces visíveis",
        detail:
          "O diagrama isométrico mostra o topo (U), a faixa superior da Frente (F) e da Direita (R). As demais faces ficam ocultas propositalmente.",
      },
      {
        title: "2. Configure AUF e foco nos casos lentos",
        detail:
          "Ative 'Exigir AUF' se quiser também acertar o ajuste final (Sem AUF, U, U', U2). Depois de acumular tentativas, ative 'Focar 5 Mais Lentas' para atacar seus pontos fracos.",
      },
      {
        title: "3. Identifique a PLL o mais rápido possível",
        detail:
          "O cronômetro de reação mede em milissegundos quanto tempo você leva para clicar no caso correto (meta Sub-5: abaixo de 400 ms). Use o filtro ou busque pelo nome.",
      },
      {
        title: "4. Acompanhe precisão e ranking por caso",
        detail:
          "Confira na tabela lateral sua taxa de acerto, tempo médio e quais PLLs ainda estão acima da meta. Você pode zerar as estatísticas quando quiser iniciar um novo ciclo.",
      },
    ],
    tips: [
      "Procure blocos 2×1, headlights (dois cantos iguais) e padrões de cores opostas/adjacentes entre F e R.",
      "Treine primeiro sem exigir AUF até bater < 600 ms com 95%+ de acerto; depois ligue 'Exigir AUF'.",
    ],
  },
  {
    id: "recon_studio",
    subTab: "recon_studio",
    navLabel: "4. Recon Studio",
    badge: "Módulo 4 · Análise",
    title: "Recon Studio",
    subtitle:
      "Estude reconstruções de recordes mundiais movimento por movimento, observando o estado 2D do cubo, STM e TPS real.",
    whenToUse:
      "Para aprender soluções avançadas de X-Cross, multislotting, cancelamentos de movimentos e como cubistas de elite evitam rotações.",
    steps: [
      {
        title: "1. Selecione uma reconstrução de elite",
        detail:
          "Escolha no topo uma das solves históricas disponíveis; cada botão já exibe o STM total e o TPS efetivo (calculado sem contar rotações x/y/z).",
      },
      {
        title: "2. Navegue passo a passo ou use o Play automático",
        detail:
          "Use os controles de avançar/voltar um movimento, ir para o início/fim ou aperte Play escolhendo a velocidade de reprodução (Lento 700ms, Médio 450ms ou Rápido 250ms).",
      },
      {
        title: "3. Acompanhe o segmento ativo e o diagrama 2D",
        detail:
          "Veja em qual fase da solve o movimento atual está (Cruz, F2L 1–4, OLL, PLL) e observe como as peças se alinham no net planificado do cubo.",
      },
      {
        title: "4. Copie o scramble para testar no seu cubo físico",
        detail:
          "Clique em copiar scramble para reproduzir a mesma situação no seu cubo real e comparar sua própria solução com a do recordista.",
      },
    ],
    tips: [
      "Preste atenção especial em quantas rotações (y/y') ocorrem no F2L — quase sempre há no máximo 1 ou 2 na solve inteira.",
      "Compare o STM de cada par F2L na lista de segmentos para identificar soluções curtas que você pode incorporar ao seu repertório.",
    ],
  },
  {
    id: "phase_drills",
    subTab: "phase_drills",
    navLabel: "5. Phase Drills & WCA",
    badge: "Módulo 5 · Isolamento & Prova",
    title: "Phase Drills & Simulação WCA / Ghost",
    subtitle:
      "Isole uma única fase do CFOP para fazer até 5× mais repetições por minuto ou enfrente um Ghost em formato oficial WCA.",
    whenToUse:
      "Quando quiser volume puro em uma fase específica (ex.: só Cruz ou Último Par + LL) ou testar consistência sob regras de campeonato.",
    steps: [
      {
        title: "1. Escolha entre Isolamento ou Simulação WCA & Ghost",
        detail:
          "No topo do módulo, alterne entre 'Phase Drill Trainer (Isolamento)' e 'Simulação WCA (Ao5 / Ao12) & Ghost'.",
      },
      {
        title: "2. No modo Isolamento, selecione a fase alvo",
        detail:
          "Escolha 'Apenas Cruz', 'Cruz + Par 1', 'Last Two Pairs (L2P)' ou 'LS + LL (Último Par + U)'. No modo Apenas Cruz, você também pode abrir o Solver das 6 cores para comparar soluções ótimas.",
      },
      {
        title: "3. No modo WCA & Ghost, defina formato e adversário",
        detail:
          "Escolha Ao5 ou Ao12 e selecione um Ghost alvo (Sub-10, Sub-7, Sub-5 ou sua própria Ao12 ativa do Timer).",
      },
      {
        title: "4. Cronometre com inspeção WCA rígida de 15s",
        detail:
          "Use a Barra de Espaço para iniciar a inspeção de 15s (com avisos e penalidade +2 / DNF automática se estourar) e depois iniciar/parar a solve, acompanhando seu placar contra o Ghost e o desvio padrão (SD).",
      },
    ],
    highlightsTitle: "Modos de Isolamento Disponíveis",
    highlights: [
      {
        badge: "Cruz",
        title: "Apenas Cruz + Solver 6 Cores",
        description:
          "Scrambles WCA completos com opção de conferir a solução ótima de Cruz em todas as 6 cores.",
      },
      {
        badge: "F2L",
        title: "Cruz + Par 1 · L2P · LS + LL",
        description:
          "Scrambles direcionados que pulam etapas para você repetir exatamente a transição ou finalização desejada.",
      },
    ],
    tips: [
      "Na Simulação WCA, busque manter o desvio padrão (SD) baixo (≤ 0,45s na Semana 3) — regularidade vale tanto quanto um single rápido.",
      "Use 'Ghost Minha Ao12' para transformar sua média atual do Timer em um rival direto em séries de 5 ou 12 solves.",
    ],
  },
];
