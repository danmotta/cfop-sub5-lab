import type { F2lCase } from "@/types/cfop";

export const F2L_CATEGORIES = [
  "Inserções Básicas",
  "Camada U — Separados (Branco na Lateral)",
  "Camada U — Juntos (Branco na Lateral)",
  "Camada U — Branco no Topo",
  "Quina no Slot / Meio no Topo",
  "Quina no Topo / Meio no Slot",
  "Ambos no Slot"
] as const;

export const INITIAL_F2L_CASES: F2lCase[] = [
  {
    "id": "f2l-01",
    "code": "F2L 1",
    "category": "Inserções Básicas",
    "intuitiveHint": "Par separado pronto para inserção em 4 movimentos. Traga o canto de U para R com U, alinhe com o meio e feche R'.",
    "intuitiveNote": "",
    "defaultAlgs": [
      "U R U' R'",
      "R' F R F'"
    ],
    "selectedAlg": "U R U' R'",
    "pieceState": {
      "cornerLocation": "U",
      "cornerStickerUp": "front",
      "edgeLocation": "U",
      "edgeFlipped": false,
      "paired": "connected",
      "summary": "Quina em U (branco lateral) · Meio na camada U",
      "arrowHint": "insert"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "f2l-02",
    "code": "F2L 2",
    "category": "Inserções Básicas",
    "intuitiveHint": "Espelho frontal do F2L 1. A versão F R' F' R (hedgeslammer) ou U' F' U F evita rotação y'.",
    "intuitiveNote": "",
    "defaultAlgs": [
      "U' F' U F",
      "y' U' R' U R",
      "F R' F' R"
    ],
    "selectedAlg": "U' F' U F",
    "pieceState": {
      "cornerLocation": "U",
      "cornerStickerUp": "side",
      "edgeLocation": "U",
      "edgeFlipped": false,
      "paired": "connected",
      "summary": "Quina em U (branco lateral) · Meio na camada U",
      "arrowHint": "insert"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "f2l-03",
    "code": "F2L 3",
    "category": "Inserções Básicas",
    "intuitiveHint": "Par já formado na camada U sobre a face F. Insira diretamente em 3 movimentos sem precisar rotacionar com F' U' F.",
    "intuitiveNote": "",
    "defaultAlgs": [
      "F' U' F",
      "y' R' U' R"
    ],
    "selectedAlg": "F' U' F",
    "pieceState": {
      "cornerLocation": "U",
      "cornerStickerUp": "front",
      "edgeLocation": "U",
      "edgeFlipped": false,
      "paired": "none",
      "summary": "Quina em U (branco lateral) · Meio na camada U",
      "arrowHint": "insert"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "f2l-04",
    "code": "F2L 4",
    "category": "Inserções Básicas",
    "intuitiveHint": "Par já conectado pronto para inserção direta em R. Execute R U R' em um único trigger fluido.",
    "intuitiveNote": "",
    "defaultAlgs": [
      "R U R'",
      "r U R' U' r' F R F' R U R'"
    ],
    "selectedAlg": "R U R'",
    "pieceState": {
      "cornerLocation": "U",
      "cornerStickerUp": "side",
      "edgeLocation": "U",
      "edgeFlipped": false,
      "paired": "none",
      "summary": "Quina em U (branco lateral) · Meio na camada U",
      "arrowHint": "insert"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "f2l-05",
    "code": "F2L 5",
    "category": "Camada U — Separados (Branco na Lateral)",
    "intuitiveHint": "Esconda a quina no slot traseiro (R U R'), traga o meio com U2 para formar o par e insira com R U' R'.",
    "intuitiveNote": "",
    "defaultAlgs": [
      "U' R U R' U2 R U' R'",
      "U' R U R' U R' F R F'"
    ],
    "selectedAlg": "U' R U R' U2 R U' R'",
    "pieceState": {
      "cornerLocation": "U",
      "cornerStickerUp": "front",
      "edgeLocation": "U",
      "edgeFlipped": false,
      "paired": "none",
      "summary": "Quina em U (branco lateral) · Meio na camada U",
      "arrowHint": "pair_u"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "f2l-06",
    "code": "F2L 6",
    "category": "Camada U — Separados (Branco na Lateral)",
    "intuitiveHint": "Espelho do F2L 5. Esconda a quina na frente com F' U' F, alinhe o meio em U2 e insira; ou use d com mão esquerda.",
    "intuitiveNote": "",
    "defaultAlgs": [
      "U F' U' F U2 F' U F",
      "d R' U' R U2 R' U R",
      "y' U R' U' R U2 R' U R"
    ],
    "selectedAlg": "U F' U' F U2 F' U F",
    "pieceState": {
      "cornerLocation": "U",
      "cornerStickerUp": "side",
      "edgeLocation": "U",
      "edgeFlipped": false,
      "paired": "none",
      "summary": "Quina em U (branco lateral) · Meio na camada U",
      "arrowHint": "pair_u"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "f2l-07",
    "code": "F2L 7",
    "category": "Camada U — Separados (Branco na Lateral)",
    "intuitiveHint": "Meio está no lado oposto com topo diferente da quina: abra espaço (U' R U2 R') já posicionando o meio para encaixar em seguida.",
    "intuitiveNote": "",
    "defaultAlgs": [
      "U' R U2 R' U2 R U' R'",
      "U' R U2 R' U R' F R F'"
    ],
    "selectedAlg": "U' R U2 R' U2 R U' R'",
    "pieceState": {
      "cornerLocation": "U",
      "cornerStickerUp": "front",
      "edgeLocation": "U",
      "edgeFlipped": false,
      "paired": "none",
      "summary": "Quina em U (branco lateral) · Meio na camada U",
      "arrowHint": "pair_u"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "f2l-08",
    "code": "F2L 8",
    "category": "Camada U — Separados (Branco na Lateral)",
    "intuitiveHint": "Espelho do F2L 7. A variante sem rotação (U F' U2 F...) mantém a orientação da cruz; d R' U2 R... é mais 2-gen.",
    "intuitiveNote": "",
    "defaultAlgs": [
      "U F' U2 F U2 F' U F",
      "d R' U2 R U2 R' U R"
    ],
    "selectedAlg": "U F' U2 F U2 F' U F",
    "pieceState": {
      "cornerLocation": "U",
      "cornerStickerUp": "side",
      "edgeLocation": "U",
      "edgeFlipped": false,
      "paired": "none",
      "summary": "Quina em U (branco lateral) · Meio na camada U",
      "arrowHint": "pair_u"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "f2l-09",
    "code": "F2L 9",
    "category": "Camada U — Separados (Branco na Lateral)",
    "intuitiveHint": "Cores do topo diferentes e meio longe: afaste a quina com U' R U' R' para separar e finalize inserindo pela frente (U F' U' F).",
    "intuitiveNote": "",
    "defaultAlgs": [
      "U' R U' R' U F' U' F",
      "d R' U' R U' R' U' R"
    ],
    "selectedAlg": "U' R U' R' U F' U' F",
    "pieceState": {
      "cornerLocation": "U",
      "cornerStickerUp": "front",
      "edgeLocation": "U",
      "edgeFlipped": false,
      "paired": "none",
      "summary": "Quina em U (branco lateral) · Meio na camada U",
      "arrowHint": "pair_u"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "f2l-10",
    "code": "F2L 10",
    "category": "Camada U — Separados (Branco na Lateral)",
    "intuitiveHint": "Cores do topo iguais (se juntarem errado). Esconda a quina com U' R U R' e traga o meio com U antes de fechar o par.",
    "intuitiveNote": "",
    "defaultAlgs": [
      "U' R U R' U R U R'",
      "U R U F' U2 F U F' U F R'"
    ],
    "selectedAlg": "U' R U R' U R U R'",
    "pieceState": {
      "cornerLocation": "U",
      "cornerStickerUp": "side",
      "edgeLocation": "U",
      "edgeFlipped": false,
      "paired": "none",
      "summary": "Quina em U (branco lateral) · Meio na camada U",
      "arrowHint": "pair_u"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "f2l-11",
    "code": "F2L 11",
    "category": "Camada U — Juntos (Branco na Lateral)",
    "intuitiveHint": "Par colado errado (cores invertidas): quebre com U' R U2 R' jogando o meio para trás e insira pela frente com U F' U' F.",
    "intuitiveNote": "",
    "defaultAlgs": [
      "U' R U2 R' U F' U' F",
      "y' R U2 R2 U' R2 U' R'"
    ],
    "selectedAlg": "U' R U2 R' U F' U' F",
    "pieceState": {
      "cornerLocation": "U",
      "cornerStickerUp": "front",
      "edgeLocation": "U",
      "edgeFlipped": false,
      "paired": "pseudo",
      "summary": "Quina em U (branco lateral) · Meio na camada U",
      "arrowHint": "pair_u"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "f2l-12",
    "code": "F2L 12",
    "category": "Camada U — Juntos (Branco na Lateral)",
    "intuitiveHint": "Truque avançado sem rotação: R' U2 R2 U R2 U R resolve o par usando o slot traseiro livre (ou com setup simples) em 7 movimentos!",
    "intuitiveNote": "",
    "defaultAlgs": [
      "R U' R' U R U' R' U2 R U' R'",
      "R' U2 R2 U R2 U R"
    ],
    "selectedAlg": "R U' R' U R U' R' U2 R U' R'",
    "pieceState": {
      "cornerLocation": "U",
      "cornerStickerUp": "side",
      "edgeLocation": "U",
      "edgeFlipped": false,
      "paired": "pseudo",
      "summary": "Quina em U (branco lateral) · Meio na camada U",
      "arrowHint": "pair_u"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "f2l-13",
    "code": "F2L 13",
    "category": "Camada U — Juntos (Branco na Lateral)",
    "intuitiveHint": "Par colado com branco na frente e meio ao lado: separe trazendo a quina sobre F e forme o par com U' antes de inserir.",
    "intuitiveNote": "",
    "defaultAlgs": [
      "y' U R' U R U' R' U' R",
      "U F' U F U' F' U' F"
    ],
    "selectedAlg": "y' U R' U R U' R' U' R",
    "pieceState": {
      "cornerLocation": "U",
      "cornerStickerUp": "front",
      "edgeLocation": "U",
      "edgeFlipped": false,
      "paired": "pseudo",
      "summary": "Quina em U (branco lateral) · Meio na camada U",
      "arrowHint": "pair_u"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "f2l-14",
    "code": "F2L 14",
    "category": "Camada U — Juntos (Branco na Lateral)",
    "intuitiveHint": "Separe o par mal alinhado puxando a quina (U' R U' R') e reconecte no sentido certo com U R U R'.",
    "intuitiveNote": "",
    "defaultAlgs": [
      "U' R U' R' U R U R'",
      "F R' F' U' R F' R' U R F"
    ],
    "selectedAlg": "U' R U' R' U R U R'",
    "pieceState": {
      "cornerLocation": "U",
      "cornerStickerUp": "side",
      "edgeLocation": "U",
      "edgeFlipped": false,
      "paired": "pseudo",
      "summary": "Quina em U (branco lateral) · Meio na camada U",
      "arrowHint": "pair_u"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "f2l-15",
    "code": "F2L 15",
    "category": "Camada U — Juntos (Branco na Lateral)",
    "intuitiveHint": "Extraia/separe com R U R' U2 R U' R' deixando o par pronto para inserção em U R U' R'. A opção com D' evita regrip.",
    "intuitiveNote": "",
    "defaultAlgs": [
      "R U R' U2 R U' R' U R U' R'",
      "R' D' R U' R' D R U R U' R'"
    ],
    "selectedAlg": "R U R' U2 R U' R' U R U' R'",
    "pieceState": {
      "cornerLocation": "U",
      "cornerStickerUp": "front",
      "edgeLocation": "U",
      "edgeFlipped": false,
      "paired": "pseudo",
      "summary": "Quina em U (branco lateral) · Meio na camada U",
      "arrowHint": "pair_u"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "f2l-16",
    "code": "F2L 16",
    "category": "Camada U — Juntos (Branco na Lateral)",
    "intuitiveHint": "R U' R' separa o par conectado errado e joga o meio diretamente para a inserção frontal U2 F' U' F sem rotação.",
    "intuitiveNote": "",
    "defaultAlgs": [
      "R U' R' U2 F' U' F",
      "R U' R' y' U2 R' U' R"
    ],
    "selectedAlg": "R U' R' U2 F' U' F",
    "pieceState": {
      "cornerLocation": "U",
      "cornerStickerUp": "side",
      "edgeLocation": "U",
      "edgeFlipped": false,
      "paired": "pseudo",
      "summary": "Quina em U (branco lateral) · Meio na camada U",
      "arrowHint": "pair_u"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "f2l-17",
    "code": "F2L 17",
    "category": "Camada U — Branco no Topo",
    "intuitiveHint": "Branco no topo: alinhe a cor frontal do meio com o centro, gire a quina com R U2 R' para ficar ao lado do meio e insira (U' R U R').",
    "intuitiveNote": "",
    "defaultAlgs": [
      "R U2 R' U' R U R'",
      "R U2 R' F R' F' R U F' U' F"
    ],
    "selectedAlg": "R U2 R' U' R U R'",
    "pieceState": {
      "cornerLocation": "U",
      "cornerStickerUp": "white",
      "edgeLocation": "U",
      "edgeFlipped": false,
      "paired": "pseudo",
      "summary": "Quina em U (branco no topo) · Meio na camada U",
      "arrowHint": "pair_u"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "f2l-18",
    "code": "F2L 18",
    "category": "Camada U — Branco no Topo",
    "intuitiveHint": "Espelho do F2L 17. F' U2 F U F' U' F evita rotação y' usando indicador e polegar direito no F/F'.",
    "intuitiveNote": "",
    "defaultAlgs": [
      "y' R' U2 R U R' U' R",
      "F' U2 F U F' U' F"
    ],
    "selectedAlg": "y' R' U2 R U R' U' R",
    "pieceState": {
      "cornerLocation": "U",
      "cornerStickerUp": "white",
      "edgeLocation": "U",
      "edgeFlipped": false,
      "paired": "pseudo",
      "summary": "Quina em U (branco no topo) · Meio na camada U",
      "arrowHint": "pair_u"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "f2l-19",
    "code": "F2L 19",
    "category": "Camada U — Branco no Topo",
    "intuitiveHint": "Leve a quina com branco no topo sobre o meio com U R U2 R' para montar o bloco 2x1, depois U R U' R'.",
    "intuitiveNote": "",
    "defaultAlgs": [
      "U R U2 R' U R U' R'",
      "U R U2 R2 F R F'"
    ],
    "selectedAlg": "U R U2 R' U R U' R'",
    "pieceState": {
      "cornerLocation": "U",
      "cornerStickerUp": "white",
      "edgeLocation": "U",
      "edgeFlipped": false,
      "paired": "none",
      "summary": "Quina em U (branco no topo) · Meio na camada U",
      "arrowHint": "pair_u"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "f2l-20",
    "code": "F2L 20",
    "category": "Camada U — Branco no Topo",
    "intuitiveHint": "Espelho do F2L 19. Com U' F' U2 F formamos o par na frente e inserimos em 3 movimentos sem rotacionar.",
    "intuitiveNote": "",
    "defaultAlgs": [
      "U' F' U2 F U' F' U F",
      "y' U' R' U2 R U' R' U R"
    ],
    "selectedAlg": "U' F' U2 F U' F' U F",
    "pieceState": {
      "cornerLocation": "U",
      "cornerStickerUp": "white",
      "edgeLocation": "U",
      "edgeFlipped": false,
      "paired": "none",
      "summary": "Quina em U (branco no topo) · Meio na camada U",
      "arrowHint": "pair_u"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "f2l-21",
    "code": "F2L 21",
    "category": "Camada U — Branco no Topo",
    "intuitiveHint": "Quina longe do meio: posicione com U2 para que R U R' junte a quina com o meio e finalize com U R U' R'.",
    "intuitiveNote": "",
    "defaultAlgs": [
      "U2 R U R' U R U' R'",
      "R U F' U2 F U F' U F U2 R'"
    ],
    "selectedAlg": "U2 R U R' U R U' R'",
    "pieceState": {
      "cornerLocation": "U",
      "cornerStickerUp": "white",
      "edgeLocation": "U",
      "edgeFlipped": false,
      "paired": "none",
      "summary": "Quina em U (branco no topo) · Meio na camada U",
      "arrowHint": "pair_u"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "f2l-22",
    "code": "F2L 22",
    "category": "Camada U — Branco no Topo",
    "intuitiveHint": "r U' r' U2 r U r' é o algoritmo moderno sem rotação mais rápido (wide R + U)! F' L' U2 L F usa keyhole curto.",
    "intuitiveNote": "",
    "defaultAlgs": [
      "F' L' U2 L F",
      "r U' r' U2 r U r'",
      "y' U2 R' U' R U' R' U R"
    ],
    "selectedAlg": "F' L' U2 L F",
    "pieceState": {
      "cornerLocation": "U",
      "cornerStickerUp": "white",
      "edgeLocation": "U",
      "edgeFlipped": false,
      "paired": "none",
      "summary": "Quina em U (branco no topo) · Meio na camada U",
      "arrowHint": "pair_u"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "f2l-23",
    "code": "F2L 23",
    "category": "Camada U — Branco no Topo",
    "intuitiveHint": "U2 R2 U2 R' U' R U' R2 é puro 2-gen R/U ultra-rápido! Excelente para eliminar o duplo sexy move.",
    "intuitiveNote": "",
    "defaultAlgs": [
      "U2 R2 U2 R' U' R U' R2",
      "R U R' U2 R U R' U' R U R'"
    ],
    "selectedAlg": "U2 R2 U2 R' U' R U' R2",
    "pieceState": {
      "cornerLocation": "U",
      "cornerStickerUp": "white",
      "edgeLocation": "U",
      "edgeFlipped": false,
      "paired": "pseudo",
      "summary": "Quina em U (branco no topo) · Meio na camada U",
      "arrowHint": "pair_u"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "f2l-24",
    "code": "F2L 24",
    "category": "Camada U — Branco no Topo",
    "intuitiveHint": "F U R U' R' F' posiciona o par para inserção R U' R', mantendo o cubo estável sem rotações.",
    "intuitiveNote": "",
    "defaultAlgs": [
      "F U R U' R' F' R U' R'",
      "R U R' d R' U R U' R' U R",
      "y' U2 R2 U2 R U R' U R2"
    ],
    "selectedAlg": "F U R U' R' F' R U' R'",
    "pieceState": {
      "cornerLocation": "U",
      "cornerStickerUp": "white",
      "edgeLocation": "U",
      "edgeFlipped": false,
      "paired": "pseudo",
      "summary": "Quina em U (branco no topo) · Meio na camada U",
      "arrowHint": "pair_u"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "f2l-25",
    "code": "F2L 25",
    "category": "Quina no Slot / Meio no Topo",
    "intuitiveHint": "Quina já está no slot correta, só falta o meio! U' F' U F esconde e junta sem quebrar a cruz, ou use R' F' R U R U' R' F.",
    "intuitiveNote": "",
    "defaultAlgs": [
      "R' F' R U R U' R' F",
      "U' F' U F U R U' R'"
    ],
    "selectedAlg": "R' F' R U R U' R' F",
    "pieceState": {
      "cornerLocation": "SLOT",
      "cornerStickerUp": "side",
      "edgeLocation": "U",
      "edgeFlipped": false,
      "paired": "none",
      "summary": "Quina no slot · Meio na camada U",
      "arrowHint": "pair_u"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "f2l-26",
    "code": "F2L 26",
    "category": "Quina no Slot / Meio no Topo",
    "intuitiveHint": "Espelho do F2L 25: afaste o meio com U R U' R' e insira pela frente com F R' F' R (hedgeslammer).",
    "intuitiveNote": "",
    "defaultAlgs": [
      "U R U' R' U' F' U F",
      "U R U' R' F R' F' R"
    ],
    "selectedAlg": "U R U' R' U' F' U F",
    "pieceState": {
      "cornerLocation": "SLOT",
      "cornerStickerUp": "side",
      "edgeLocation": "U",
      "edgeFlipped": false,
      "paired": "none",
      "summary": "Quina no slot · Meio na camada U",
      "arrowHint": "pair_u"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "f2l-27",
    "code": "F2L 27",
    "category": "Quina no Slot / Meio no Topo",
    "intuitiveHint": "Quina no slot com branco na frente: R U' R' extrai formando o par pronto em U, depois U R U' R'.",
    "intuitiveNote": "",
    "defaultAlgs": [
      "R U' R' U R U' R'",
      "y F U' F' U F U' F'"
    ],
    "selectedAlg": "R U' R' U R U' R'",
    "pieceState": {
      "cornerLocation": "SLOT",
      "cornerStickerUp": "side",
      "edgeLocation": "U",
      "edgeFlipped": false,
      "paired": "none",
      "summary": "Quina no slot · Meio na camada U",
      "arrowHint": "pair_u"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "f2l-28",
    "code": "F2L 28",
    "category": "Quina no Slot / Meio no Topo",
    "intuitiveHint": "Quina no slot com branco à direita: sexy move (R U R' U') seguido de hedgeslammer (F R' F' R) evita rotação.",
    "intuitiveNote": "",
    "defaultAlgs": [
      "R U R' U' F R' F' R",
      "y' R' U R U' R' U R"
    ],
    "selectedAlg": "R U R' U' F R' F' R",
    "pieceState": {
      "cornerLocation": "SLOT",
      "cornerStickerUp": "side",
      "edgeLocation": "U",
      "edgeFlipped": false,
      "paired": "none",
      "summary": "Quina no slot · Meio na camada U",
      "arrowHint": "pair_u"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "f2l-29",
    "code": "F2L 29",
    "category": "Quina no Slot / Meio no Topo",
    "intuitiveHint": "Duplo sledgehammer (R' F R F' 2x) resolve sem rotacionar o cubo e orienta a última camada favoravelmente!",
    "intuitiveNote": "",
    "defaultAlgs": [
      "R' F R F' R' F R F'",
      "y' R' U' R U R' U' R"
    ],
    "selectedAlg": "R' F R F' R' F R F'",
    "pieceState": {
      "cornerLocation": "SLOT",
      "cornerStickerUp": "side",
      "edgeLocation": "U",
      "edgeFlipped": false,
      "paired": "none",
      "summary": "Quina no slot · Meio na camada U",
      "arrowHint": "pair_u"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "f2l-30",
    "code": "F2L 30",
    "category": "Quina no Slot / Meio no Topo",
    "intuitiveHint": "Quina no slot com branco à direita e meio alinhado: sexy move + R U R' resolve em 7 movimentos puros 2-gen.",
    "intuitiveNote": "",
    "defaultAlgs": [
      "R U R' U' R U R'",
      "R U R' F R' F' R U F' U' F"
    ],
    "selectedAlg": "R U R' U' R U R'",
    "pieceState": {
      "cornerLocation": "SLOT",
      "cornerStickerUp": "side",
      "edgeLocation": "U",
      "edgeFlipped": false,
      "paired": "none",
      "summary": "Quina no slot · Meio na camada U",
      "arrowHint": "pair_u"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "f2l-31",
    "code": "F2L 31",
    "category": "Quina no Topo / Meio no Slot",
    "intuitiveHint": "Quina com branco no topo e meio no slot invertido: sledgehammer + R U' R' desembaraça e já insere sem rotacionar.",
    "intuitiveNote": "",
    "defaultAlgs": [
      "U' R' F R F' R U' R'",
      "R U' R' U F' U F"
    ],
    "selectedAlg": "U' R' F R F' R U' R'",
    "pieceState": {
      "cornerLocation": "U",
      "cornerStickerUp": "white",
      "edgeLocation": "SLOT",
      "edgeFlipped": false,
      "paired": "none",
      "summary": "Quina em U (branco no topo) · Meio no slot",
      "arrowHint": "pair_u"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "f2l-32",
    "code": "F2L 32",
    "category": "Quina no Topo / Meio no Slot",
    "intuitiveHint": "Triplo sexy move (R U R' U' ... R U R') quando o branco está no topo e o meio já está orientado dentro do slot.",
    "intuitiveNote": "",
    "defaultAlgs": [
      "R U R' U' R U R' U' R U R'",
      "U R U' R' U R U' R' U R U' R'"
    ],
    "selectedAlg": "R U R' U' R U R' U' R U R'",
    "pieceState": {
      "cornerLocation": "U",
      "cornerStickerUp": "white",
      "edgeLocation": "SLOT",
      "edgeFlipped": false,
      "paired": "none",
      "summary": "Quina em U (branco no topo) · Meio no slot",
      "arrowHint": "pair_u"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "f2l-33",
    "code": "F2L 33",
    "category": "Quina no Topo / Meio no Slot",
    "intuitiveHint": "Meio orientado no slot: traga a quina sobre o slot (U' R U' R'), faça U2 para conectar e feche R U' R'.",
    "intuitiveNote": "",
    "defaultAlgs": [
      "U' R U' R' U2 R U' R'",
      "U' R U' R' U R' F R F'"
    ],
    "selectedAlg": "U' R U' R' U2 R U' R'",
    "pieceState": {
      "cornerLocation": "U",
      "cornerStickerUp": "front",
      "edgeLocation": "SLOT",
      "edgeFlipped": false,
      "paired": "none",
      "summary": "Quina em U (branco lateral) · Meio no slot",
      "arrowHint": "pair_u"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "f2l-34",
    "code": "F2L 34",
    "category": "Quina no Topo / Meio no Slot",
    "intuitiveHint": "Espelho do F2L 33: U R U R' extrai o meio conectando o par na camada U, depois U2 R U R'.",
    "intuitiveNote": "",
    "defaultAlgs": [
      "U R U R' U2 R U R'",
      "U R U R' F' r' F r U2 F"
    ],
    "selectedAlg": "U R U R' U2 R U R'",
    "pieceState": {
      "cornerLocation": "U",
      "cornerStickerUp": "side",
      "edgeLocation": "SLOT",
      "edgeFlipped": false,
      "paired": "none",
      "summary": "Quina em U (branco lateral) · Meio no slot",
      "arrowHint": "pair_u"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "f2l-35",
    "code": "F2L 35",
    "category": "Quina no Topo / Meio no Slot",
    "intuitiveHint": "Meio flipado no slot: extraia com U' R U R' e insira imediatamente pela frente (U F' U' F).",
    "intuitiveNote": "",
    "defaultAlgs": [
      "U' R U R' U F' U' F",
      "U' R U R' d R' U' R"
    ],
    "selectedAlg": "U' R U R' U F' U' F",
    "pieceState": {
      "cornerLocation": "U",
      "cornerStickerUp": "front",
      "edgeLocation": "SLOT",
      "edgeFlipped": false,
      "paired": "none",
      "summary": "Quina em U (branco lateral) · Meio no slot",
      "arrowHint": "pair_u"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "f2l-36",
    "code": "F2L 36",
    "category": "Quina no Topo / Meio no Slot",
    "intuitiveHint": "Espelho do F2L 35: U F' U' F libera o meio já orientado para o lado direito e finaliza com U' R U R'.",
    "intuitiveNote": "",
    "defaultAlgs": [
      "U F' U' F U' R U R'",
      "U F' r U' r' F U' F"
    ],
    "selectedAlg": "U F' U' F U' R U R'",
    "pieceState": {
      "cornerLocation": "U",
      "cornerStickerUp": "side",
      "edgeLocation": "SLOT",
      "edgeFlipped": false,
      "paired": "none",
      "summary": "Quina em U (branco lateral) · Meio no slot",
      "arrowHint": "pair_u"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "f2l-37",
    "code": "F2L 37",
    "category": "Ambos no Slot",
    "intuitiveHint": "Quina resolvida e meio invertido no slot: use R2 U2 F R2 F' U2 R' U R' sem rotação ou extraia quebrando para resolver o par limpo.",
    "intuitiveNote": "",
    "defaultAlgs": [
      "R2 U2 F R2 F' U2 R' U R'",
      "R U' R' d R' U2 R U2 R' U R",
      "R U R' U2 R U2 R' U F' U' F"
    ],
    "selectedAlg": "R2 U2 F R2 F' U2 R' U R'",
    "pieceState": {
      "cornerLocation": "SLOT",
      "cornerStickerUp": "side",
      "edgeLocation": "SLOT",
      "edgeFlipped": true,
      "paired": "in_slot",
      "summary": "Quina no slot · Meio no slot",
      "arrowHint": "extract"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "f2l-38",
    "code": "F2L 38",
    "category": "Ambos no Slot",
    "intuitiveHint": "Meio orientado e quina torcida com branco à direita: extraia com R U' R' U R U2 R' e insira em U R U' R'.",
    "intuitiveNote": "",
    "defaultAlgs": [
      "R U' R' U R U2 R' U R U' R'",
      "R U R' U2 R U' R' U R U R'"
    ],
    "selectedAlg": "R U' R' U R U2 R' U R U' R'",
    "pieceState": {
      "cornerLocation": "SLOT",
      "cornerStickerUp": "side",
      "edgeLocation": "SLOT",
      "edgeFlipped": false,
      "paired": "in_slot",
      "summary": "Quina no slot · Meio no slot",
      "arrowHint": "extract"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "f2l-39",
    "code": "F2L 39",
    "category": "Ambos no Slot",
    "intuitiveHint": "Meio orientado e quina torcida com branco na frente: R2 U2 R' U' R U' R' U2 R' ou extraia em 2-gen R/U.",
    "intuitiveNote": "",
    "defaultAlgs": [
      "R U' R' U' R U R' U2 R U' R'",
      "R2 U2 R' U' R U' R' U2 R'"
    ],
    "selectedAlg": "R U' R' U' R U R' U2 R U' R'",
    "pieceState": {
      "cornerLocation": "SLOT",
      "cornerStickerUp": "side",
      "edgeLocation": "SLOT",
      "edgeFlipped": false,
      "paired": "in_slot",
      "summary": "Quina no slot · Meio no slot",
      "arrowHint": "extract"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "f2l-40",
    "code": "F2L 40",
    "category": "Ambos no Slot",
    "intuitiveHint": "Quina torcida (branco à frente) e meio invertido: r U' r' U2 r U r' + R U R' resolve rápido sem rotacionar o cubo.",
    "intuitiveNote": "",
    "defaultAlgs": [
      "r U' r' U2 r U r' R U R'",
      "F' L' U2 L F R U R'",
      "R U' R' U' R U' R' U F' U' F"
    ],
    "selectedAlg": "r U' r' U2 r U r' R U R'",
    "pieceState": {
      "cornerLocation": "SLOT",
      "cornerStickerUp": "side",
      "edgeLocation": "SLOT",
      "edgeFlipped": true,
      "paired": "in_slot",
      "summary": "Quina no slot · Meio no slot",
      "arrowHint": "extract"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "f2l-41",
    "code": "F2L 41",
    "category": "Ambos no Slot",
    "intuitiveHint": "Quina torcida (branco à direita) e meio invertido: R U R' U' R U' R' extrai tudo limpo para finalizar com U2 F' U' F.",
    "intuitiveNote": "",
    "defaultAlgs": [
      "R U R' U' R U' R' U2 F' U' F",
      "R U R' U' R U' R' y' U2 R' U' R"
    ],
    "selectedAlg": "R U R' U' R U' R' U2 F' U' F",
    "pieceState": {
      "cornerLocation": "SLOT",
      "cornerStickerUp": "side",
      "edgeLocation": "SLOT",
      "edgeFlipped": true,
      "paired": "in_slot",
      "summary": "Quina no slot · Meio no slot",
      "arrowHint": "extract"
    },
    "notes": "",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  }
];
