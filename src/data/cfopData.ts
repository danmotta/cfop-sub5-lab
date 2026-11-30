import type { CfopCase } from "@/types/cfop";

export const OLL_CATEGORIES = [
  "Cross",
  "Dot",
  "Line",
  "L-Shape",
  "T-Shape",
  "C-Shape",
  "W-Shape",
  "P-Shape",
  "Square",
  "Fish",
  "Knight",
  "Lightning",
  "Awkward",
  "Corners",
] as const;

export const PLL_CATEGORIES = [
  "Edges Only",
  "Corners Only",
  "Adjacent Swap",
  "Diagonal Swap",
] as const;

export const INITIAL_CFOP_CASES: CfopCase[] = [
  {
    "id": "oll-1",
    "code": "OLL 1",
    "stage": "OLL",
    "category": "Dot",
    "topGrid": [
      false,
      false,
      false,
      false,
      true,
      false,
      false,
      false,
      false
    ],
    "sideBars": {
      "top": [
        false,
        true,
        false
      ],
      "right": [
        true,
        true,
        true
      ],
      "bottom": [
        false,
        true,
        false
      ],
      "left": [
        true,
        true,
        true
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "R U2 R2 F R F' U2 R' F R F'",
      "R U' R2 D' r U' r' D R2 U R'"
    ],
    "selectedAlg": "R U2 R2 F R F' U2 R' F R F'",
    "notes": "Executar o primeiro sledgehammer com indicador direito no F e polegar no F'. Evitar regrip antes do segundo F R F'.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-2",
    "code": "OLL 2",
    "stage": "OLL",
    "category": "Dot",
    "topGrid": [
      false,
      false,
      false,
      false,
      true,
      false,
      false,
      false,
      false
    ],
    "sideBars": {
      "top": [
        true,
        true,
        true
      ],
      "right": [
        false,
        true,
        true
      ],
      "bottom": [
        false,
        true,
        false
      ],
      "left": [
        false,
        true,
        true
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "r U r' U2 r U2 R' U2 R U' r'",
      "F R U R' U' F' f R U R' U' f'",
      "F R U R' U' S R U R' U' f'"
    ],
    "selectedAlg": "r U r' U2 r U2 R' U2 R U' r'",
    "notes": "A variante com S (F R U R' U' S R U R' U' f') é ultra-rápida sem regrip usando indicador direito para S.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-3",
    "code": "OLL 3",
    "stage": "OLL",
    "category": "Dot",
    "topGrid": [
      false,
      false,
      false,
      false,
      true,
      false,
      false,
      false,
      true
    ],
    "sideBars": {
      "top": [
        true,
        true,
        false
      ],
      "right": [
        true,
        true,
        false
      ],
      "bottom": [
        false,
        true,
        false
      ],
      "left": [
        false,
        true,
        true
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "f R U R' U' f' U' F R U R' U' F'",
      "r' R2 U R' U r U2 r' U M'"
    ],
    "selectedAlg": "f R U R' U' f' U' F R U R' U' F'",
    "notes": "Reconhecer pelo bloco 2x1 no canto frontal esquerdo. Transição f' U' F fluida com a mão esquerda no U'.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-4",
    "code": "OLL 4",
    "stage": "OLL",
    "category": "Dot",
    "topGrid": [
      false,
      false,
      true,
      false,
      true,
      false,
      false,
      false,
      false
    ],
    "sideBars": {
      "top": [
        false,
        true,
        false
      ],
      "right": [
        false,
        true,
        true
      ],
      "bottom": [
        true,
        true,
        false
      ],
      "left": [
        true,
        true,
        false
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "f R U R' U' f' U F R U R' U' F'",
      "r' R U' r U2 r' U' R U' R2 r"
    ],
    "selectedAlg": "f R U R' U' f' U F R U R' U' F'",
    "notes": "Espelho da OLL 3. Manter polegar direito na frente durante o f' U F.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-5",
    "code": "OLL 5",
    "stage": "OLL",
    "category": "Square",
    "topGrid": [
      false,
      false,
      false,
      false,
      true,
      true,
      false,
      true,
      true
    ],
    "sideBars": {
      "top": [
        true,
        true,
        false
      ],
      "right": [
        true,
        false,
        false
      ],
      "bottom": [
        false,
        false,
        false
      ],
      "left": [
        false,
        true,
        true
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "r' U2 R U R' U r",
      "l' U2 L U L' U l"
    ],
    "selectedAlg": "r' U2 R U R' U r",
    "notes": "Back wide antisune. Grip inicial com polegar direito em cima; U2 double-flick esquerdo.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-6",
    "code": "OLL 6",
    "stage": "OLL",
    "category": "Square",
    "topGrid": [
      false,
      true,
      true,
      false,
      true,
      true,
      false,
      false,
      false
    ],
    "sideBars": {
      "top": [
        false,
        false,
        false
      ],
      "right": [
        false,
        false,
        true
      ],
      "bottom": [
        true,
        true,
        false
      ],
      "left": [
        true,
        true,
        false
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "r U2 R' U' R U' r'",
      "R U2 R' U' R U' R' U2 F R U R' U' F'"
    ],
    "selectedAlg": "r U2 R' U' R U' r'",
    "notes": "Wide antisune frontal. Sub-0.6s fácil; empurrar o último U' com indicador esquerdo antes do r'.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-7",
    "code": "OLL 7",
    "stage": "OLL",
    "category": "Lightning",
    "topGrid": [
      false,
      true,
      false,
      true,
      true,
      false,
      true,
      false,
      false
    ],
    "sideBars": {
      "top": [
        true,
        false,
        false
      ],
      "right": [
        true,
        true,
        false
      ],
      "bottom": [
        false,
        true,
        true
      ],
      "left": [
        false,
        false,
        false
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "r U R' U R U2 r'",
      "L' U2 L U2 L F' L' F"
    ],
    "selectedAlg": "r U R' U R U2 r'",
    "notes": "Wide Sune clássico. Sem regrips; começar em home grip e fazer U2 double-flick.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-8",
    "code": "OLL 8",
    "stage": "OLL",
    "category": "Lightning",
    "topGrid": [
      true,
      false,
      false,
      true,
      true,
      false,
      false,
      true,
      false
    ],
    "sideBars": {
      "top": [
        false,
        true,
        true
      ],
      "right": [
        false,
        true,
        true
      ],
      "bottom": [
        true,
        false,
        false
      ],
      "left": [
        false,
        false,
        false
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "r' U' R U' R' U2 r",
      "R U2 R' U2 R' F R F'"
    ],
    "selectedAlg": "r' U' R U' R' U2 r",
    "notes": "Espelho traseiro da OLL 7. Polegar direito começa no topo para r' suave.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-9",
    "code": "OLL 9",
    "stage": "OLL",
    "category": "Fish",
    "topGrid": [
      false,
      true,
      false,
      true,
      true,
      false,
      false,
      false,
      true
    ],
    "sideBars": {
      "top": [
        false,
        false,
        true
      ],
      "right": [
        false,
        true,
        false
      ],
      "bottom": [
        true,
        true,
        false
      ],
      "left": [
        true,
        false,
        false
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "R U R' U' R' F R2 U R' U' F'",
      "r' R2 U2 R' U' R U' R' U' M'"
    ],
    "selectedAlg": "R U R' U' R' F R2 U R' U' F'",
    "notes": "Sexy move seguido de R' F R2 U R' U' F'. Empurrar o F' final com indicador direito.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-10",
    "code": "OLL 10",
    "stage": "OLL",
    "category": "Fish",
    "topGrid": [
      false,
      false,
      true,
      true,
      true,
      false,
      false,
      true,
      false
    ],
    "sideBars": {
      "top": [
        true,
        true,
        false
      ],
      "right": [
        false,
        true,
        false
      ],
      "bottom": [
        false,
        false,
        true
      ],
      "left": [
        false,
        false,
        true
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "R U R' U R' F R F' R U2 R'",
      "F U F' R' F R U' R' F' R"
    ],
    "selectedAlg": "R U R' U R' F R F' R U2 R'",
    "notes": "Sledgehammer no meio do algoritmo. Manter a fluidez no F' R U2 sem pausar.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-11",
    "code": "OLL 11",
    "stage": "OLL",
    "category": "Lightning",
    "topGrid": [
      false,
      false,
      false,
      false,
      true,
      true,
      true,
      true,
      false
    ],
    "sideBars": {
      "top": [
        true,
        true,
        false
      ],
      "right": [
        true,
        false,
        false
      ],
      "bottom": [
        false,
        false,
        true
      ],
      "left": [
        false,
        true,
        false
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "r' R2 U R' U R U2 R' U M'",
      "r U R' U R' F R F' R U2 r'"
    ],
    "selectedAlg": "r' R2 U R' U R U2 R' U M'",
    "notes": "A variante r U R' U (sledge) R U2 r' evita o M' final e mantém ritmo constante.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-12",
    "code": "OLL 12",
    "stage": "OLL",
    "category": "Lightning",
    "topGrid": [
      true,
      true,
      false,
      false,
      true,
      true,
      false,
      false,
      false
    ],
    "sideBars": {
      "top": [
        false,
        false,
        true
      ],
      "right": [
        false,
        false,
        true
      ],
      "bottom": [
        true,
        true,
        false
      ],
      "left": [
        false,
        true,
        false
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "M' R' U' R U' R' U2 R U' M",
      "F R U R' U' F' U F R U R' U' F'"
    ],
    "selectedAlg": "M' R' U' R U' R' U2 R U' M",
    "notes": "Usar anelar esquerdo para M' e empurrar M final; ou a variante 2-look rápida para consistência.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-13",
    "code": "OLL 13",
    "stage": "OLL",
    "category": "Knight",
    "topGrid": [
      false,
      false,
      false,
      true,
      true,
      true,
      true,
      false,
      false
    ],
    "sideBars": {
      "top": [
        true,
        true,
        false
      ],
      "right": [
        true,
        false,
        false
      ],
      "bottom": [
        false,
        true,
        true
      ],
      "left": [
        false,
        false,
        false
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "F U R U' R2 F' R U R U' R'",
      "r U' r' U' r U r' F' U F"
    ],
    "selectedAlg": "F U R U' R2 F' R U R U' R'",
    "notes": "Primeira variante é RU-gen após o F inicial. Excelente para alto TPS.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-14",
    "code": "OLL 14",
    "stage": "OLL",
    "category": "Knight",
    "topGrid": [
      false,
      false,
      false,
      true,
      true,
      true,
      false,
      false,
      true
    ],
    "sideBars": {
      "top": [
        false,
        true,
        true
      ],
      "right": [
        false,
        false,
        false
      ],
      "bottom": [
        true,
        true,
        false
      ],
      "left": [
        true,
        false,
        false
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "R' F R U R' F' R F U' F'",
      "r U R' U' r' F R2 U R' U' F'"
    ],
    "selectedAlg": "R' F R U R' F' R F U' F'",
    "notes": "F U' F' final feito com indicador direito (F), indicador esquerdo (U') e polegar direito (F').",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-15",
    "code": "OLL 15",
    "stage": "OLL",
    "category": "Knight",
    "topGrid": [
      false,
      false,
      false,
      true,
      true,
      true,
      false,
      false,
      true
    ],
    "sideBars": {
      "top": [
        true,
        true,
        false
      ],
      "right": [
        true,
        false,
        false
      ],
      "bottom": [
        false,
        true,
        false
      ],
      "left": [
        false,
        false,
        true
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "r' U' r R' U' R U r' U r",
      "l' U' l L' U' L U l' U l"
    ],
    "selectedAlg": "r' U' r R' U' R U r' U r",
    "notes": "Movimento r' U' r em bloco único, seguido de R' U' R U. Zero regrips.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-16",
    "code": "OLL 16",
    "stage": "OLL",
    "category": "Knight",
    "topGrid": [
      false,
      false,
      true,
      true,
      true,
      true,
      false,
      false,
      false
    ],
    "sideBars": {
      "top": [
        false,
        true,
        false
      ],
      "right": [
        false,
        false,
        true
      ],
      "bottom": [
        true,
        true,
        false
      ],
      "left": [
        true,
        false,
        false
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "r U r' R U R' U' r U' r'",
      "r U M U R' U' r U' r'"
    ],
    "selectedAlg": "r U r' R U R' U' r U' r'",
    "notes": "Espelho frontal da OLL 15. Muito rápido com r U r' e sexy move.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-17",
    "code": "OLL 17",
    "stage": "OLL",
    "category": "Dot",
    "topGrid": [
      true,
      false,
      false,
      false,
      true,
      false,
      false,
      false,
      true
    ],
    "sideBars": {
      "top": [
        false,
        true,
        true
      ],
      "right": [
        false,
        true,
        false
      ],
      "bottom": [
        false,
        true,
        false
      ],
      "left": [
        false,
        true,
        true
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "R U R' U R' F R F' U2 R' F R F'",
      "f R U R' U' f' U' R U R' U' R' F R F'"
    ],
    "selectedAlg": "R U R' U R' F R F' U2 R' F R F'",
    "notes": "Dois sledgehammers separados por U2. Reconhecer pelos dois cantos diagonais amarelos.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-18",
    "code": "OLL 18",
    "stage": "OLL",
    "category": "Dot",
    "topGrid": [
      true,
      false,
      true,
      false,
      true,
      false,
      false,
      false,
      false
    ],
    "sideBars": {
      "top": [
        false,
        true,
        false
      ],
      "right": [
        false,
        true,
        false
      ],
      "bottom": [
        true,
        true,
        true
      ],
      "left": [
        false,
        true,
        false
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "r U R' U R U2 r2 U' R U' R' U2 r",
      "R U2 R2 F R F' U2 M' U R U' r'"
    ],
    "selectedAlg": "r U R' U R U2 r2 U' R U' R' U2 r",
    "notes": "Wide sune seguido de wide antisune traseiro com r2 contínuo. Altíssimo TPS.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-19",
    "code": "OLL 19",
    "stage": "OLL",
    "category": "Dot",
    "topGrid": [
      true,
      false,
      true,
      false,
      true,
      false,
      false,
      false,
      false
    ],
    "sideBars": {
      "top": [
        false,
        true,
        false
      ],
      "right": [
        false,
        true,
        true
      ],
      "bottom": [
        false,
        true,
        false
      ],
      "left": [
        false,
        true,
        true
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "r' R U R U R' U' M' R' F R F'",
      "M U R U R' U' M' R' F R F'"
    ],
    "selectedAlg": "r' R U R U R' U' M' R' F R F'",
    "notes": "A versão M U R U R' U' M' + sledge é padrão de classe mundial; empurrar M com anelar.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-20",
    "code": "OLL 20",
    "stage": "OLL",
    "category": "Dot",
    "topGrid": [
      true,
      false,
      true,
      false,
      true,
      false,
      true,
      false,
      true
    ],
    "sideBars": {
      "top": [
        false,
        true,
        false
      ],
      "right": [
        false,
        true,
        false
      ],
      "bottom": [
        false,
        true,
        false
      ],
      "left": [
        false,
        true,
        false
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "r U R' U' M2 U R U' R' U' M'",
      "M U R U R' U' M2 U R U' r'"
    ],
    "selectedAlg": "r U R' U' M2 U R U' R' U' M'",
    "notes": "X-shape (4 cantos orientados, 0 meios). M2 double-flick com anelar + médio esquerdo.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-21",
    "code": "OLL 21",
    "stage": "OLL",
    "category": "Cross",
    "topGrid": [
      false,
      true,
      false,
      true,
      true,
      true,
      false,
      true,
      false
    ],
    "sideBars": {
      "top": [
        true,
        false,
        true
      ],
      "right": [
        false,
        false,
        false
      ],
      "bottom": [
        true,
        false,
        true
      ],
      "left": [
        false,
        false,
        false
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "R U2 R' U' R U R' U' R U' R'",
      "R U R' U R U' R' U R U2 R'",
      "F R U R' U' R U R' U' R U R' U' F'"
    ],
    "selectedAlg": "R U2 R' U' R U R' U' R U' R'",
    "notes": "Caso H. A variante R U2 R' U' R U R' U' R U' R' é 2-gen pura e muito fácil de prever AUF.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-22",
    "code": "OLL 22",
    "stage": "OLL",
    "category": "Cross",
    "topGrid": [
      false,
      true,
      false,
      true,
      true,
      true,
      false,
      true,
      false
    ],
    "sideBars": {
      "top": [
        false,
        false,
        true
      ],
      "right": [
        false,
        false,
        false
      ],
      "bottom": [
        false,
        false,
        true
      ],
      "left": [
        true,
        false,
        true
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "R U2 R2 U' R2 U' R2 U2 R",
      "f R U R' U' f' F R U R' U' F'"
    ],
    "selectedAlg": "R U2 R2 U' R2 U' R2 U2 R",
    "notes": "Caso Pi. 2-gen puro; atenção ao regrip suave no R2 U' R2 para manter ritmo constante.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-23",
    "code": "OLL 23",
    "stage": "OLL",
    "category": "Cross",
    "topGrid": [
      false,
      true,
      false,
      true,
      true,
      true,
      true,
      true,
      true
    ],
    "sideBars": {
      "top": [
        true,
        false,
        true
      ],
      "right": [
        false,
        false,
        false
      ],
      "bottom": [
        false,
        false,
        false
      ],
      "left": [
        false,
        false,
        false
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "R2 D' R U2 R' D R U2 R",
      "R2 D R' U2 R D' R' U2 R'"
    ],
    "selectedAlg": "R2 D' R U2 R' D R U2 R",
    "notes": "Caso Headlights (U). Fazer D' com anelar esquerdo e D com anelar esquerdo push ou direito.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-24",
    "code": "OLL 24",
    "stage": "OLL",
    "category": "Cross",
    "topGrid": [
      false,
      true,
      true,
      true,
      true,
      true,
      false,
      true,
      true
    ],
    "sideBars": {
      "top": [
        true,
        false,
        false
      ],
      "right": [
        false,
        false,
        false
      ],
      "bottom": [
        true,
        false,
        false
      ],
      "left": [
        false,
        false,
        false
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "r U R' U' r' F R F'",
      "L F R' F' L' F R F'"
    ],
    "selectedAlg": "r U R' U' r' F R F'",
    "notes": "Chameleon (T). Sub-0.6s; wide sexy seguido de r' F R F' sem soltar o cubo.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-25",
    "code": "OLL 25",
    "stage": "OLL",
    "category": "Cross",
    "topGrid": [
      false,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      false
    ],
    "sideBars": {
      "top": [
        false,
        false,
        false
      ],
      "right": [
        false,
        false,
        false
      ],
      "bottom": [
        false,
        false,
        true
      ],
      "left": [
        true,
        false,
        false
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "F' r U R' U' r' F R",
      "R' F' r U R U' r' F"
    ],
    "selectedAlg": "F' r U R' U' r' F R",
    "notes": "Bowtie (L). Começar com F' de indicador esquerdo ou polegar direito; fluxo contínuo.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-26",
    "code": "OLL 26",
    "stage": "OLL",
    "category": "Cross",
    "topGrid": [
      false,
      true,
      true,
      true,
      true,
      true,
      false,
      true,
      false
    ],
    "sideBars": {
      "top": [
        false,
        false,
        false
      ],
      "right": [
        false,
        false,
        true
      ],
      "bottom": [
        true,
        false,
        false
      ],
      "left": [
        true,
        false,
        false
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "R U2 R' U' R U' R'",
      "R' U' R U' R' U2 R"
    ],
    "selectedAlg": "R U2 R' U' R U' R'",
    "notes": "Antisune. Treinar reconhecimento de PLL (COLL/CP) durante a execução.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-27",
    "code": "OLL 27",
    "stage": "OLL",
    "category": "Cross",
    "topGrid": [
      false,
      true,
      false,
      true,
      true,
      true,
      true,
      true,
      false
    ],
    "sideBars": {
      "top": [
        true,
        false,
        false
      ],
      "right": [
        true,
        false,
        false
      ],
      "bottom": [
        false,
        false,
        true
      ],
      "left": [
        false,
        false,
        false
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "R U R' U R U2 R'",
      "L' U2 L U L' U L"
    ],
    "selectedAlg": "R U R' U R U2 R'",
    "notes": "Sune. O algoritmo mais rápido do CFOP; focar em AUF instantâneo sem pausa.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-28",
    "code": "OLL 28",
    "stage": "OLL",
    "category": "Corners",
    "topGrid": [
      true,
      true,
      true,
      true,
      true,
      false,
      true,
      false,
      true
    ],
    "sideBars": {
      "top": [
        false,
        false,
        false
      ],
      "right": [
        false,
        true,
        false
      ],
      "bottom": [
        false,
        true,
        false
      ],
      "left": [
        false,
        false,
        false
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "r U R' U' r' R U R U' R'",
      "r U R' U' M U R U' R'"
    ],
    "selectedAlg": "r U R' U' r' R U R U' R'",
    "notes": "Meios adjacentes desorientados. M com anelar esquerdo mantém o cubo estável.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-29",
    "code": "OLL 29",
    "stage": "OLL",
    "category": "Awkward",
    "topGrid": [
      false,
      true,
      true,
      true,
      true,
      false,
      false,
      false,
      true
    ],
    "sideBars": {
      "top": [
        true,
        false,
        false
      ],
      "right": [
        false,
        true,
        false
      ],
      "bottom": [
        true,
        true,
        false
      ],
      "left": [
        false,
        false,
        false
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "R U R' U' R U' R' F' U' F R U R'",
      "r2 D' r U r' D r2 U' r' U' r"
    ],
    "selectedAlg": "R U R' U' R U' R' F' U' F R U R'",
    "notes": "A variante RU+F (R U R' U' R U' R' F' U' F R U R') é super ergonômica e sem regrip.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-30",
    "code": "OLL 30",
    "stage": "OLL",
    "category": "Awkward",
    "topGrid": [
      false,
      true,
      false,
      true,
      true,
      false,
      true,
      false,
      true
    ],
    "sideBars": {
      "top": [
        false,
        false,
        false
      ],
      "right": [
        true,
        true,
        false
      ],
      "bottom": [
        false,
        true,
        false
      ],
      "left": [
        true,
        false,
        false
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "F R' F R2 U' R' U' R U R' F2",
      "f R U R2 U' R' U R2 U' R' f'"
    ],
    "selectedAlg": "F R' F R2 U' R' U' R U R' F2",
    "notes": "A variante com F2 no final ou f ... f' permite executar sem rotacionar o cubo.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-31",
    "code": "OLL 31",
    "stage": "OLL",
    "category": "P-Shape",
    "topGrid": [
      false,
      true,
      true,
      false,
      true,
      true,
      false,
      false,
      true
    ],
    "sideBars": {
      "top": [
        true,
        false,
        false
      ],
      "right": [
        false,
        false,
        false
      ],
      "bottom": [
        true,
        true,
        false
      ],
      "left": [
        false,
        true,
        false
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "R' U' F U R U' R' F' R",
      "S' L' U' L U L F' L' f"
    ],
    "selectedAlg": "R' U' F U R U' R' F' R",
    "notes": "R' U' F U R U' R' F' R: começar com polegar direito no topo; F com indicador direito.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-32",
    "code": "OLL 32",
    "stage": "OLL",
    "category": "P-Shape",
    "topGrid": [
      false,
      false,
      true,
      false,
      true,
      true,
      false,
      true,
      true
    ],
    "sideBars": {
      "top": [
        true,
        true,
        false
      ],
      "right": [
        false,
        false,
        false
      ],
      "bottom": [
        true,
        false,
        false
      ],
      "left": [
        false,
        true,
        false
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "S R U R' U' R' F R f'",
      "R U B' U' R' U R B R'"
    ],
    "selectedAlg": "S R U R' U' R' F R f'",
    "notes": "A variante com S (indicador direito) + sexy + sledge wide é uma das mais rápidas do OLL.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-33",
    "code": "OLL 33",
    "stage": "OLL",
    "category": "T-Shape",
    "topGrid": [
      false,
      false,
      true,
      true,
      true,
      true,
      false,
      false,
      true
    ],
    "sideBars": {
      "top": [
        true,
        true,
        false
      ],
      "right": [
        false,
        false,
        false
      ],
      "bottom": [
        true,
        true,
        false
      ],
      "left": [
        false,
        false,
        false
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "R U R' U' R' F R F'",
      "F R U' R' U' R U R' F'"
    ],
    "selectedAlg": "R U R' U' R' F R F'",
    "notes": "Sexy + Sledgehammer. Manter grip fixo durante os 8 movimentos.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-34",
    "code": "OLL 34",
    "stage": "OLL",
    "category": "C-Shape",
    "topGrid": [
      false,
      false,
      false,
      true,
      true,
      true,
      true,
      false,
      true
    ],
    "sideBars": {
      "top": [
        false,
        true,
        false
      ],
      "right": [
        true,
        false,
        false
      ],
      "bottom": [
        false,
        true,
        false
      ],
      "left": [
        true,
        false,
        false
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "R U R2 U' R' F R U R U' F'",
      "f R f' U' r' U' R U M'"
    ],
    "selectedAlg": "R U R2 U' R' F R U R U' F'",
    "notes": "Fluidez no R2 U' R' F com indicador direito puxando F sem perder o grip.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-35",
    "code": "OLL 35",
    "stage": "OLL",
    "category": "Fish",
    "topGrid": [
      true,
      false,
      false,
      false,
      true,
      true,
      false,
      true,
      true
    ],
    "sideBars": {
      "top": [
        false,
        true,
        false
      ],
      "right": [
        true,
        false,
        false
      ],
      "bottom": [
        true,
        false,
        false
      ],
      "left": [
        false,
        true,
        false
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "R U2 R2 F R F' R U2 R'",
      "f R U R' U' f' R U R' U R U2 R'"
    ],
    "selectedAlg": "R U2 R2 F R F' R U2 R'",
    "notes": "Muito rápido! R U2 R2 + sledge + R U2 R'. Zero rotações.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-36",
    "code": "OLL 36",
    "stage": "OLL",
    "category": "W-Shape",
    "topGrid": [
      true,
      true,
      false,
      false,
      true,
      true,
      false,
      false,
      true
    ],
    "sideBars": {
      "top": [
        false,
        false,
        true
      ],
      "right": [
        false,
        false,
        false
      ],
      "bottom": [
        false,
        true,
        false
      ],
      "left": [
        false,
        true,
        true
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "L' U' L U' L' U L U L F' L' F",
      "R U R' F' R U R' U' R' F R U' R' F R F'"
    ],
    "selectedAlg": "L' U' L U' L' U L U L F' L' F",
    "notes": "Versão canhota (L' U' L ...) é muito fluida e evita algs longos; treinar o sledge canhoto.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-37",
    "code": "OLL 37",
    "stage": "OLL",
    "category": "Fish",
    "topGrid": [
      true,
      true,
      false,
      true,
      true,
      false,
      false,
      false,
      true
    ],
    "sideBars": {
      "top": [
        false,
        false,
        false
      ],
      "right": [
        true,
        true,
        false
      ],
      "bottom": [
        true,
        true,
        false
      ],
      "left": [
        false,
        false,
        false
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "F R' F' R U R U' R'",
      "F R U' R' U' R U R' F'"
    ],
    "selectedAlg": "F R' F' R U R U' R'",
    "notes": "Inverso da OLL 33 (Hedgeslammer + Inverse Sexy). Sub-0.6s.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-38",
    "code": "OLL 38",
    "stage": "OLL",
    "category": "W-Shape",
    "topGrid": [
      false,
      true,
      true,
      true,
      true,
      false,
      true,
      false,
      false
    ],
    "sideBars": {
      "top": [
        true,
        false,
        false
      ],
      "right": [
        false,
        true,
        true
      ],
      "bottom": [
        false,
        true,
        false
      ],
      "left": [
        false,
        false,
        false
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "R U R' U R U' R' U' R' F R F'",
      "L' U' L U' L' U L U L F' L' F"
    ],
    "selectedAlg": "R U R' U R U' R' U' R' F R F'",
    "notes": "Espelho destro da OLL 36. Fluxo contínuo direto para o sledgehammer final.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-39",
    "code": "OLL 39",
    "stage": "OLL",
    "category": "Lightning",
    "topGrid": [
      false,
      false,
      true,
      true,
      true,
      true,
      true,
      false,
      false
    ],
    "sideBars": {
      "top": [
        true,
        true,
        false
      ],
      "right": [
        false,
        false,
        true
      ],
      "bottom": [
        false,
        true,
        false
      ],
      "left": [
        false,
        false,
        false
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "L F' L' U' L U F U' L'",
      "R U R' F' U' F U R U2 R'"
    ],
    "selectedAlg": "L F' L' U' L U F U' L'",
    "notes": "A variante R U R' F' U' F U R U2 R' mantém tudo na mão direita se preferir evitar L.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-40",
    "code": "OLL 40",
    "stage": "OLL",
    "category": "Lightning",
    "topGrid": [
      true,
      false,
      false,
      true,
      true,
      true,
      false,
      false,
      true
    ],
    "sideBars": {
      "top": [
        false,
        true,
        true
      ],
      "right": [
        false,
        false,
        false
      ],
      "bottom": [
        false,
        true,
        false
      ],
      "left": [
        false,
        false,
        true
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "R' F R U R' U' F' U R",
      "f R U R' U' f' U R U R' U' R' F R F'"
    ],
    "selectedAlg": "R' F R U R' U' F' U R",
    "notes": "Começar com polegar direito em cima para R' F R. Muito ergonômico.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-41",
    "code": "OLL 41",
    "stage": "OLL",
    "category": "Awkward",
    "topGrid": [
      false,
      true,
      false,
      true,
      true,
      false,
      true,
      false,
      true
    ],
    "sideBars": {
      "top": [
        true,
        false,
        true
      ],
      "right": [
        false,
        true,
        false
      ],
      "bottom": [
        false,
        true,
        false
      ],
      "left": [
        false,
        false,
        false
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "R U R' U R U2 R' F R U R' U' F'",
      "R U' R' U2 R U y R U' R' U' F'"
    ],
    "selectedAlg": "R U R' U R U2 R' F R U R' U' F'",
    "notes": "Sune + F(sexy)F'. Reconhecer pelo par de headlights atrás.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-42",
    "code": "OLL 42",
    "stage": "OLL",
    "category": "Awkward",
    "topGrid": [
      true,
      false,
      true,
      true,
      true,
      false,
      false,
      true,
      false
    ],
    "sideBars": {
      "top": [
        false,
        true,
        false
      ],
      "right": [
        false,
        true,
        false
      ],
      "bottom": [
        true,
        false,
        true
      ],
      "left": [
        false,
        false,
        false
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "R' U' R U' R' U2 R F R U R' U' F'",
      "R' F R F' R' F R F' R U R' U' R U R'"
    ],
    "selectedAlg": "R' U' R U' R' U2 R F R U R' U' F'",
    "notes": "Back Sune + F(sexy)F'. Transição R F feita em um único movimento de pulso.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-43",
    "code": "OLL 43",
    "stage": "OLL",
    "category": "P-Shape",
    "topGrid": [
      true,
      false,
      false,
      true,
      true,
      false,
      true,
      true,
      false
    ],
    "sideBars": {
      "top": [
        false,
        true,
        false
      ],
      "right": [
        true,
        true,
        true
      ],
      "bottom": [
        false,
        false,
        false
      ],
      "left": [
        false,
        false,
        false
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "f' L' U' L U f",
      "R' U' F' U F R"
    ],
    "selectedAlg": "f' L' U' L U f",
    "notes": "R' U' F' U F R evita mão esquerda; ambos são sub-0.6s.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-44",
    "code": "OLL 44",
    "stage": "OLL",
    "category": "P-Shape",
    "topGrid": [
      false,
      false,
      true,
      false,
      true,
      true,
      false,
      true,
      true
    ],
    "sideBars": {
      "top": [
        false,
        true,
        false
      ],
      "right": [
        false,
        false,
        false
      ],
      "bottom": [
        false,
        false,
        false
      ],
      "left": [
        true,
        true,
        true
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "f R U R' U' f'",
      "F U R U' R' F'"
    ],
    "selectedAlg": "f R U R' U' f'",
    "notes": "Wide F + sexy + f'. Um dos OLLs mais rápidos de todos.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-45",
    "code": "OLL 45",
    "stage": "OLL",
    "category": "T-Shape",
    "topGrid": [
      false,
      false,
      true,
      true,
      true,
      true,
      false,
      false,
      true
    ],
    "sideBars": {
      "top": [
        false,
        true,
        false
      ],
      "right": [
        false,
        false,
        false
      ],
      "bottom": [
        false,
        true,
        false
      ],
      "left": [
        true,
        false,
        true
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "F R U R' U' F'",
      "f U R U' R' f'"
    ],
    "selectedAlg": "F R U R' U' F'",
    "notes": "Clássico F (sexy) F'. Empurrar F' com polegar direito.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-46",
    "code": "OLL 46",
    "stage": "OLL",
    "category": "C-Shape",
    "topGrid": [
      true,
      true,
      false,
      false,
      true,
      false,
      true,
      true,
      false
    ],
    "sideBars": {
      "top": [
        false,
        false,
        false
      ],
      "right": [
        true,
        true,
        true
      ],
      "bottom": [
        false,
        false,
        false
      ],
      "left": [
        false,
        true,
        false
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "R' U' R' F R F' U R",
      "R' U' l' U l F' U R"
    ],
    "selectedAlg": "R' U' R' F R F' U R",
    "notes": "R' U' + sledgehammer + U R. Curto (8 movimentos) e sem regrip.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-47",
    "code": "OLL 47",
    "stage": "OLL",
    "category": "L-Shape",
    "topGrid": [
      false,
      true,
      false,
      false,
      true,
      true,
      false,
      false,
      false
    ],
    "sideBars": {
      "top": [
        true,
        false,
        false
      ],
      "right": [
        true,
        false,
        true
      ],
      "bottom": [
        true,
        true,
        false
      ],
      "left": [
        false,
        true,
        false
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "F' L' U' L U L' U' L U F",
      "R' U' R' F R F' R' F R F' U R"
    ],
    "selectedAlg": "F' L' U' L U L' U' L U F",
    "notes": "A variante com duplo sledge (R' U' + 2x sledge + U R) é excelente para destros.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-48",
    "code": "OLL 48",
    "stage": "OLL",
    "category": "L-Shape",
    "topGrid": [
      false,
      true,
      false,
      true,
      true,
      false,
      false,
      false,
      false
    ],
    "sideBars": {
      "top": [
        false,
        false,
        true
      ],
      "right": [
        false,
        true,
        false
      ],
      "bottom": [
        false,
        true,
        true
      ],
      "left": [
        true,
        false,
        true
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "F R U R' U' R U R' U' F'",
      "F U R U' R' U R U' R' F'"
    ],
    "selectedAlg": "F R U R' U' R U R' U' F'",
    "notes": "F + duplo sexy + F'. Acelerar ao máximo os dois sexys.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-49",
    "code": "OLL 49",
    "stage": "OLL",
    "category": "L-Shape",
    "topGrid": [
      false,
      true,
      false,
      false,
      true,
      true,
      false,
      false,
      false
    ],
    "sideBars": {
      "top": [
        false,
        false,
        true
      ],
      "right": [
        false,
        false,
        false
      ],
      "bottom": [
        false,
        true,
        true
      ],
      "left": [
        true,
        true,
        true
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "r U' r2 U r2 U r2 U' r",
      "R B' R2 F R2 B R2 F' R"
    ],
    "selectedAlg": "r U' r2 U r2 U r2 U' r",
    "notes": "r U' r2 U r2 U r2 U' r: ritmo de máquina, sem nenhum regrip.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-50",
    "code": "OLL 50",
    "stage": "OLL",
    "category": "L-Shape",
    "topGrid": [
      false,
      false,
      false,
      false,
      true,
      true,
      false,
      true,
      false
    ],
    "sideBars": {
      "top": [
        false,
        true,
        true
      ],
      "right": [
        false,
        false,
        false
      ],
      "bottom": [
        false,
        false,
        true
      ],
      "left": [
        true,
        true,
        true
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "r' U r2 U' r2 U' r2 U r'",
      "R' F R2 B' R2 F' R2 B R'"
    ],
    "selectedAlg": "r' U r2 U' r2 U' r2 U r'",
    "notes": "Espelho da OLL 49. Começar com polegar direito em cima.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-51",
    "code": "OLL 51",
    "stage": "OLL",
    "category": "Line",
    "topGrid": [
      false,
      false,
      false,
      true,
      true,
      true,
      false,
      false,
      false
    ],
    "sideBars": {
      "top": [
        false,
        true,
        true
      ],
      "right": [
        false,
        false,
        false
      ],
      "bottom": [
        false,
        true,
        true
      ],
      "left": [
        true,
        false,
        true
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "f R U R' U' R U R' U' f'",
      "F U R U' R' U R U' R' F'"
    ],
    "selectedAlg": "f R U R' U' R U R' U' f'",
    "notes": "Wide f + duplo sexy + f'. Manter dedo indicador esquerdo pronto para os U'.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-52",
    "code": "OLL 52",
    "stage": "OLL",
    "category": "Line",
    "topGrid": [
      false,
      true,
      false,
      false,
      true,
      false,
      false,
      true,
      false
    ],
    "sideBars": {
      "top": [
        false,
        false,
        true
      ],
      "right": [
        false,
        true,
        false
      ],
      "bottom": [
        false,
        false,
        true
      ],
      "left": [
        true,
        true,
        true
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "R' F' U' F U' R U R' U R",
      "R U R' U R U' B U' B' R'"
    ],
    "selectedAlg": "R' F' U' F U' R U R' U R",
    "notes": "A primeira variante evita movimentos B e flui muito bem com polegar direito no F'.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-53",
    "code": "OLL 53",
    "stage": "OLL",
    "category": "L-Shape",
    "topGrid": [
      false,
      false,
      false,
      false,
      true,
      true,
      false,
      true,
      false
    ],
    "sideBars": {
      "top": [
        false,
        true,
        false
      ],
      "right": [
        true,
        false,
        true
      ],
      "bottom": [
        false,
        false,
        false
      ],
      "left": [
        true,
        true,
        true
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "r' U' R U' R' U R U' R' U2 r",
      "l' U2 L U L' U' L U L' U l"
    ],
    "selectedAlg": "r' U' R U' R' U R U' R' U2 r",
    "notes": "Double wide antisune traseiro. 2-gen r/R/U super fluido.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-54",
    "code": "OLL 54",
    "stage": "OLL",
    "category": "L-Shape",
    "topGrid": [
      false,
      true,
      false,
      false,
      true,
      true,
      false,
      false,
      false
    ],
    "sideBars": {
      "top": [
        false,
        false,
        false
      ],
      "right": [
        true,
        false,
        true
      ],
      "bottom": [
        false,
        true,
        false
      ],
      "left": [
        true,
        true,
        true
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "r U R' U R U' R' U R U2 r'",
      "r U2 R' U' R U R' U' R U' r'"
    ],
    "selectedAlg": "r U R' U R U' R' U R U2 r'",
    "notes": "Double wide sune. 2-gen puro, altíssimo TPS.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-55",
    "code": "OLL 55",
    "stage": "OLL",
    "category": "Line",
    "topGrid": [
      false,
      false,
      false,
      true,
      true,
      true,
      false,
      false,
      false
    ],
    "sideBars": {
      "top": [
        true,
        true,
        true
      ],
      "right": [
        false,
        false,
        false
      ],
      "bottom": [
        true,
        true,
        true
      ],
      "left": [
        false,
        false,
        false
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "R' F R U R U' R2 F' R2 U' R' U R U R'",
      "r U2 R' U' R2 r' U R' U' r U' r'"
    ],
    "selectedAlg": "R' F R U R U' R2 F' R2 U' R' U R U R'",
    "notes": "A primeira variante é RU+F sem wide moves; treinar a cadência do R2 F' R2.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-56",
    "code": "OLL 56",
    "stage": "OLL",
    "category": "Line",
    "topGrid": [
      false,
      false,
      false,
      true,
      true,
      true,
      false,
      false,
      false
    ],
    "sideBars": {
      "top": [
        false,
        true,
        false
      ],
      "right": [
        true,
        false,
        true
      ],
      "bottom": [
        false,
        true,
        false
      ],
      "left": [
        true,
        false,
        true
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "r U r' U R U' R' U R U' R' r U' r'",
      "r' U' r U' R' U R U' R' U R r' U r"
    ],
    "selectedAlg": "r U r' U R U' R' U R U' R' r U' r'",
    "notes": "r U r' + 2x (U R U' R') + r U' r'. Reconhecer pela linha horizontal sem headlights.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "oll-57",
    "code": "OLL 57",
    "stage": "OLL",
    "category": "Corners",
    "topGrid": [
      true,
      false,
      true,
      true,
      true,
      true,
      true,
      false,
      true
    ],
    "sideBars": {
      "top": [
        false,
        true,
        false
      ],
      "right": [
        false,
        false,
        false
      ],
      "bottom": [
        false,
        true,
        false
      ],
      "left": [
        false,
        false,
        false
      ]
    },
    "pllArrows": [],
    "popularAlgs": [
      "R U R' U' M' U R U' r'",
      "R U R' U' r R' U R U' r'"
    ],
    "selectedAlg": "R U R' U' M' U R U' r'",
    "notes": "Caso H de meios. Sexy + M' + U R U' r'; empurrar M' com anelar esquerdo.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "pll-ua",
    "code": "PLL Ua",
    "stage": "PLL",
    "category": "Edges Only",
    "topGrid": [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true
    ],
    "sideBars": {
      "top": [
        false,
        false,
        false
      ],
      "right": [
        false,
        false,
        false
      ],
      "bottom": [
        false,
        false,
        false
      ],
      "left": [
        false,
        false,
        false
      ]
    },
    "pllArrows": [
      [
        5,
        3
      ],
      [
        7,
        5
      ],
      [
        3,
        7
      ]
    ],
    "popularAlgs": [
      "R U' R U R U R U' R' U' R2",
      "M2 U M U2 M' U M2",
      "R2 U' R' U' R U R U R U' R"
    ],
    "selectedAlg": "R U' R U R U R U' R' U' R2",
    "notes": "2-gen RU ou MU. Na variante MU, usar M2 double-flick esquerdo e U2 double-flick direito.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "pll-ub",
    "code": "PLL Ub",
    "stage": "PLL",
    "category": "Edges Only",
    "topGrid": [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true
    ],
    "sideBars": {
      "top": [
        false,
        false,
        false
      ],
      "right": [
        false,
        false,
        false
      ],
      "bottom": [
        false,
        false,
        false
      ],
      "left": [
        false,
        false,
        false
      ]
    },
    "pllArrows": [
      [
        7,
        3
      ],
      [
        3,
        5
      ],
      [
        5,
        7
      ]
    ],
    "popularAlgs": [
      "R2 U R U R' U' R' U' R' U R'",
      "M2 U' M U2 M' U' M2",
      "R' U R' U' R' U' R' U R U R2"
    ],
    "selectedAlg": "R2 U R U R' U' R' U' R' U R'",
    "notes": "Espelho do Ua. Na variante RU, fazer os U' com indicador esquerdo mantendo ritmo constante.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "pll-h",
    "code": "PLL H",
    "stage": "PLL",
    "category": "Edges Only",
    "topGrid": [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true
    ],
    "sideBars": {
      "top": [
        false,
        false,
        false
      ],
      "right": [
        false,
        false,
        false
      ],
      "bottom": [
        false,
        false,
        false
      ],
      "left": [
        false,
        false,
        false
      ]
    },
    "pllArrows": [
      [
        7,
        1
      ],
      [
        5,
        3
      ],
      [
        3,
        5
      ],
      [
        1,
        7
      ]
    ],
    "popularAlgs": [
      "M2 U M2 U2 M2 U M2",
      "M2 U' M2 U2 M2 U' M2"
    ],
    "selectedAlg": "M2 U M2 U2 M2 U M2",
    "notes": "Sub-0.7s com M2 double-flick (anelar + médio esquerdo) e U2 double-flick direito.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "pll-z",
    "code": "PLL Z",
    "stage": "PLL",
    "category": "Edges Only",
    "topGrid": [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true
    ],
    "sideBars": {
      "top": [
        false,
        false,
        false
      ],
      "right": [
        false,
        false,
        false
      ],
      "bottom": [
        false,
        false,
        false
      ],
      "left": [
        false,
        false,
        false
      ]
    },
    "pllArrows": [
      [
        5,
        1
      ],
      [
        7,
        3
      ],
      [
        1,
        5
      ],
      [
        3,
        7
      ]
    ],
    "popularAlgs": [
      "M' U M2 U M2 U M' U2 M2",
      "M2 U M2 U M' U2 M2 U2 M'"
    ],
    "selectedAlg": "M' U M2 U M2 U M' U2 M2",
    "notes": "A variante começando em M' termina direto no M2 sem AUF surpresa.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "pll-aa",
    "code": "PLL Aa",
    "stage": "PLL",
    "category": "Corners Only",
    "topGrid": [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true
    ],
    "sideBars": {
      "top": [
        false,
        false,
        false
      ],
      "right": [
        false,
        false,
        false
      ],
      "bottom": [
        false,
        false,
        false
      ],
      "left": [
        false,
        false,
        false
      ]
    },
    "pllArrows": [
      [
        8,
        0
      ],
      [
        0,
        2
      ],
      [
        2,
        8
      ]
    ],
    "popularAlgs": [
      "x R' U R' D2 R U' R' D2 R2 x'",
      "x L2 D2 L' U' L D2 L' U L' x'"
    ],
    "selectedAlg": "x R' U R' D2 R U' R' D2 R2 x'",
    "notes": "Headlights atrás. D2 double-flick com anelar + médio esquerdo; rotação x suave.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "pll-ab",
    "code": "PLL Ab",
    "stage": "PLL",
    "category": "Corners Only",
    "topGrid": [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true
    ],
    "sideBars": {
      "top": [
        false,
        false,
        false
      ],
      "right": [
        false,
        false,
        false
      ],
      "bottom": [
        false,
        false,
        false
      ],
      "left": [
        false,
        false,
        false
      ]
    },
    "pllArrows": [
      [
        2,
        0
      ],
      [
        8,
        2
      ],
      [
        0,
        8
      ]
    ],
    "popularAlgs": [
      "x R2 D2 R U R' D2 R U' R x'",
      "x' R U' R D2 R' U R D2 R2 x"
    ],
    "selectedAlg": "x R2 D2 R U R' D2 R U' R x'",
    "notes": "Inverso do Aa. Iniciar com polegar direito embaixo para o x R2 D2.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "pll-e",
    "code": "PLL E",
    "stage": "PLL",
    "category": "Corners Only",
    "topGrid": [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true
    ],
    "sideBars": {
      "top": [
        false,
        false,
        false
      ],
      "right": [
        false,
        false,
        false
      ],
      "bottom": [
        false,
        false,
        false
      ],
      "left": [
        false,
        false,
        false
      ]
    },
    "pllArrows": [
      [
        6,
        0
      ],
      [
        8,
        2
      ],
      [
        0,
        6
      ],
      [
        2,
        8
      ]
    ],
    "popularAlgs": [
      "x' R U' R' D R U R' D' R U R' D R U' R' D' x",
      "x' L' U L D' L' U' L D L' U' L D' L' U L D x"
    ],
    "selectedAlg": "x' R U' R' D R U R' D' R U R' D R U' R' D' x",
    "notes": "Alternar D (anelar direito/push) e D' (anelar esquerdo). Reconhecer antes da rotação x'.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "pll-t",
    "code": "PLL T",
    "stage": "PLL",
    "category": "Adjacent Swap",
    "topGrid": [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true
    ],
    "sideBars": {
      "top": [
        false,
        false,
        false
      ],
      "right": [
        false,
        false,
        false
      ],
      "bottom": [
        false,
        false,
        false
      ],
      "left": [
        false,
        false,
        false
      ]
    },
    "pllArrows": [
      [
        8,
        2
      ],
      [
        5,
        3
      ],
      [
        3,
        5
      ],
      [
        2,
        8
      ]
    ],
    "popularAlgs": [
      "R U R' U' R' F R2 U' R' U' R U R' F'",
      "L' U' L U L F' L2 U L U L' U' L F"
    ],
    "selectedAlg": "R U R' U' R' F R2 U' R' U' R U R' F'",
    "notes": "PLL de referência. Sem regrips; empurrar o F' final com polegar direito.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "pll-f",
    "code": "PLL F",
    "stage": "PLL",
    "category": "Adjacent Swap",
    "topGrid": [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true
    ],
    "sideBars": {
      "top": [
        false,
        false,
        false
      ],
      "right": [
        false,
        false,
        false
      ],
      "bottom": [
        false,
        false,
        false
      ],
      "left": [
        false,
        false,
        false
      ]
    },
    "pllArrows": [
      [
        7,
        1
      ],
      [
        8,
        2
      ],
      [
        1,
        7
      ],
      [
        2,
        8
      ]
    ],
    "popularAlgs": [
      "R' U' F' R U R' U' R' F R2 U' R' U' R U R' U R",
      "R' U2 R' d' R' F' R2 U' R' U R' F R U' F"
    ],
    "selectedAlg": "R' U' F' R U R' U' R' F R2 U' R' U' R U R' U R",
    "notes": "Setup R' U' F' seguido de T-perm modificado. Zero regrips do início ao fim.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "pll-ja",
    "code": "PLL Ja",
    "stage": "PLL",
    "category": "Adjacent Swap",
    "topGrid": [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true
    ],
    "sideBars": {
      "top": [
        false,
        false,
        false
      ],
      "right": [
        false,
        false,
        false
      ],
      "bottom": [
        false,
        false,
        false
      ],
      "left": [
        false,
        false,
        false
      ]
    },
    "pllArrows": [
      [
        5,
        1
      ],
      [
        8,
        2
      ],
      [
        1,
        5
      ],
      [
        2,
        8
      ]
    ],
    "popularAlgs": [
      "x R2 F R F' R U2 r' U r U2 x'",
      "L' U' L F L' U' L U L F' L2 U L"
    ],
    "selectedAlg": "x R2 F R F' R U2 r' U r U2 x'",
    "notes": "A variante com x R2 F R F' R U2 r' U r U2 é extremamente rápida para destros.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "pll-jb",
    "code": "PLL Jb",
    "stage": "PLL",
    "category": "Adjacent Swap",
    "topGrid": [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true
    ],
    "sideBars": {
      "top": [
        false,
        false,
        false
      ],
      "right": [
        false,
        false,
        false
      ],
      "bottom": [
        false,
        false,
        false
      ],
      "left": [
        false,
        false,
        false
      ]
    },
    "pllArrows": [
      [
        8,
        2
      ],
      [
        7,
        5
      ],
      [
        5,
        7
      ],
      [
        2,
        8
      ]
    ],
    "popularAlgs": [
      "R U R' F' R U R' U' R' F R2 U' R'",
      "R U2 R' U' R U2 L' U R' U' L"
    ],
    "selectedAlg": "R U R' F' R U R' U' R' F R2 U' R'",
    "notes": "Um dos PLLs mais rápidos (sub-0.7s). F' inicial com indicador direito ou polegar.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "pll-ra",
    "code": "PLL Ra",
    "stage": "PLL",
    "category": "Adjacent Swap",
    "topGrid": [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true
    ],
    "sideBars": {
      "top": [
        false,
        false,
        false
      ],
      "right": [
        false,
        false,
        false
      ],
      "bottom": [
        false,
        false,
        false
      ],
      "left": [
        false,
        false,
        false
      ]
    },
    "pllArrows": [
      [
        3,
        1
      ],
      [
        8,
        2
      ],
      [
        1,
        3
      ],
      [
        2,
        8
      ]
    ],
    "popularAlgs": [
      "R U' R' U' R U R D R' U' R D' R' U2 R'",
      "R U R' F' R U2 R' U2 R' F R U R U2 R'"
    ],
    "selectedAlg": "R U' R' U' R U R D R' U' R D' R' U2 R'",
    "notes": "A variante RUD é muito fluida; D com anelar esquerdo push e D' com anelar esquerdo.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "pll-rb",
    "code": "PLL Rb",
    "stage": "PLL",
    "category": "Adjacent Swap",
    "topGrid": [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true
    ],
    "sideBars": {
      "top": [
        false,
        false,
        false
      ],
      "right": [
        false,
        false,
        false
      ],
      "bottom": [
        false,
        false,
        false
      ],
      "left": [
        false,
        false,
        false
      ]
    },
    "pllArrows": [
      [
        2,
        0
      ],
      [
        0,
        2
      ],
      [
        7,
        5
      ],
      [
        5,
        7
      ]
    ],
    "popularAlgs": [
      "R' U2 R U2 R' F R U R' U' R' F' R2",
      "R2 F R U R U' R' F' R U2 R' U2 R"
    ],
    "selectedAlg": "R' U2 R U2 R' F R U R' U' R' F' R2",
    "notes": "Reconhecer pelos headlights na frente e bloco à direita. R' F' R2 final em um fluxo.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "pll-ga",
    "code": "PLL Ga",
    "stage": "PLL",
    "category": "Adjacent Swap",
    "topGrid": [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true
    ],
    "sideBars": {
      "top": [
        false,
        false,
        false
      ],
      "right": [
        false,
        false,
        false
      ],
      "bottom": [
        false,
        false,
        false
      ],
      "left": [
        false,
        false,
        false
      ]
    },
    "pllArrows": [
      [
        3,
        1
      ],
      [
        8,
        2
      ],
      [
        5,
        3
      ],
      [
        7,
        5
      ],
      [
        1,
        7
      ],
      [
        2,
        8
      ]
    ],
    "popularAlgs": [
      "R2 U R' U R' U' R U' R2 D U' R' U R D'",
      "R2 u R' U R' U' R u' R2 F' U F"
    ],
    "selectedAlg": "R2 U R' U R' U' R U' R2 D U' R' U R D'",
    "notes": "A variante RUD faz D e U' simultâneos (dedo anelar esquerdo + indicador esquerdo).",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "pll-gb",
    "code": "PLL Gb",
    "stage": "PLL",
    "category": "Adjacent Swap",
    "topGrid": [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true
    ],
    "sideBars": {
      "top": [
        false,
        false,
        false
      ],
      "right": [
        false,
        false,
        false
      ],
      "bottom": [
        false,
        false,
        false
      ],
      "left": [
        false,
        false,
        false
      ]
    },
    "pllArrows": [
      [
        7,
        1
      ],
      [
        8,
        2
      ],
      [
        1,
        3
      ],
      [
        3,
        5
      ],
      [
        5,
        7
      ],
      [
        2,
        8
      ]
    ],
    "popularAlgs": [
      "R' U' R U D' R2 U R' U R U' R U' R2 D",
      "F' U' F R2 u R' U R U' R u' R2"
    ],
    "selectedAlg": "R' U' R U D' R2 U R' U R U' R U' R2 D",
    "notes": "Inverso do Ga. Fazer U e D' simultâneos logo após R' U' R.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "pll-gc",
    "code": "PLL Gc",
    "stage": "PLL",
    "category": "Adjacent Swap",
    "topGrid": [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true
    ],
    "sideBars": {
      "top": [
        false,
        false,
        false
      ],
      "right": [
        false,
        false,
        false
      ],
      "bottom": [
        false,
        false,
        false
      ],
      "left": [
        false,
        false,
        false
      ]
    },
    "pllArrows": [
      [
        7,
        1
      ],
      [
        8,
        2
      ],
      [
        5,
        3
      ],
      [
        1,
        5
      ],
      [
        3,
        7
      ],
      [
        2,
        8
      ]
    ],
    "popularAlgs": [
      "R2 U' R U' R U R' U R2 D' U R U' R' D",
      "R2 u' R U' R U R' u R2 f R' f'"
    ],
    "selectedAlg": "R2 U' R U' R U R' U R2 D' U R U' R' D",
    "notes": "Variante RUD evita rotações e f moves; combinar D' e U simultâneos.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "pll-gd",
    "code": "PLL Gd",
    "stage": "PLL",
    "category": "Adjacent Swap",
    "topGrid": [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true
    ],
    "sideBars": {
      "top": [
        false,
        false,
        false
      ],
      "right": [
        false,
        false,
        false
      ],
      "bottom": [
        false,
        false,
        false
      ],
      "left": [
        false,
        false,
        false
      ]
    },
    "pllArrows": [
      [
        5,
        1
      ],
      [
        8,
        2
      ],
      [
        7,
        3
      ],
      [
        3,
        5
      ],
      [
        1,
        7
      ],
      [
        2,
        8
      ]
    ],
    "popularAlgs": [
      "R U R' U' D R2 U' R U' R' U R' U R2 D'",
      "R U R' y' R2 u' R U' R' U R' u R2"
    ],
    "selectedAlg": "R U R' U' D R2 U' R U' R' U R' U R2 D'",
    "notes": "Combinar U' e D simultâneos após R U R'. Excelente para manter TPS > 8.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "pll-v",
    "code": "PLL V",
    "stage": "PLL",
    "category": "Diagonal Swap",
    "topGrid": [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true
    ],
    "sideBars": {
      "top": [
        false,
        false,
        false
      ],
      "right": [
        false,
        false,
        false
      ],
      "bottom": [
        false,
        false,
        false
      ],
      "left": [
        false,
        false,
        false
      ]
    },
    "pllArrows": [
      [
        8,
        0
      ],
      [
        5,
        1
      ],
      [
        1,
        5
      ],
      [
        0,
        8
      ]
    ],
    "popularAlgs": [
      "R' U R' U' R D' R' D R' U D' R2 U' R2 D R2",
      "R' U R' d' R' F' R2 U' R' U R' F R F"
    ],
    "selectedAlg": "R' U R' U' R D' R' D R' U D' R2 U' R2 D R2",
    "notes": "A variante RUD elimina a rotação d' e mantém o cubo travado nas duas mãos.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "pll-y",
    "code": "PLL Y",
    "stage": "PLL",
    "category": "Diagonal Swap",
    "topGrid": [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true
    ],
    "sideBars": {
      "top": [
        false,
        false,
        false
      ],
      "right": [
        false,
        false,
        false
      ],
      "bottom": [
        false,
        false,
        false
      ],
      "left": [
        false,
        false,
        false
      ]
    },
    "pllArrows": [
      [
        8,
        0
      ],
      [
        3,
        1
      ],
      [
        1,
        3
      ],
      [
        0,
        8
      ]
    ],
    "popularAlgs": [
      "F R U' R' U' R U R' F' R U R' U' R' F R F'",
      "F R' F R2 U' R' U' R U R' F' R U R' U' F'"
    ],
    "selectedAlg": "F R U' R' U' R U R' F' R U R' U' R' F R F'",
    "notes": "OLL 37 + OLL 33 em sequência. Fluidez total na transição F' R U R'.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "pll-na",
    "code": "PLL Na",
    "stage": "PLL",
    "category": "Diagonal Swap",
    "topGrid": [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true
    ],
    "sideBars": {
      "top": [
        false,
        false,
        false
      ],
      "right": [
        false,
        false,
        false
      ],
      "bottom": [
        false,
        false,
        false
      ],
      "left": [
        false,
        false,
        false
      ]
    },
    "pllArrows": [
      [
        6,
        2
      ],
      [
        5,
        3
      ],
      [
        3,
        5
      ],
      [
        2,
        6
      ]
    ],
    "popularAlgs": [
      "R U R' U R U R' F' R U R' U' R' F R2 U' R' U2 R U' R'",
      "z U R' D R2 U' R D' U R' D R2 U' R D' z'"
    ],
    "selectedAlg": "R U R' U R U R' F' R U R' U' R' F R2 U' R' U2 R U' R'",
    "notes": "Setup R U R' U + Jb-perm + desfaz setup. Muito seguro contra lockups.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  },
  {
    "id": "pll-nb",
    "code": "PLL Nb",
    "stage": "PLL",
    "category": "Diagonal Swap",
    "topGrid": [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true
    ],
    "sideBars": {
      "top": [
        false,
        false,
        false
      ],
      "right": [
        false,
        false,
        false
      ],
      "bottom": [
        false,
        false,
        false
      ],
      "left": [
        false,
        false,
        false
      ]
    },
    "pllArrows": [
      [
        8,
        0
      ],
      [
        5,
        3
      ],
      [
        3,
        5
      ],
      [
        0,
        8
      ]
    ],
    "popularAlgs": [
      "R' U R U' R' F' U' F R U R' F R' F' R U' R",
      "r' D' F r U' r' F' D r2 U r' U' r' F r F'"
    ],
    "selectedAlg": "R' U R U' R' F' U' F R U R' F R' F' R U' R",
    "notes": "A primeira variante evita wide moves e mantém a mão direita dominante.",
    "status": "nao_iniciado",
    "drillStats": {
      "attempts": 0,
      "bestMs": null,
      "avgMs": null
    }
  }
];
