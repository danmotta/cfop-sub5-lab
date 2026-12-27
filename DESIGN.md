# DESIGN.md — CuboLab (CFOP Sub-5 Lab)

## 0. Posicionamento, Público, Stack e Sistema Escolhido
- **Posicionamento do produto:** Laboratório web de alta precisão para treinamento de speedcubing (Timer WCA multi-puzzle, Grimório SpeedCubeDB, F2L, Sessões Focadas e Recon Studio TPS) em `pt-BR`.
- **Público-alvo & cenário real:** Praticantes competitivos e metódicos usando teclado/Espaço no desktop (`1440×900`), tablet na bancada (`768×1024`) e celular em treino rápido (`390×844`).
- **Stack tecnológica:** Next.js `16.4` · React `19.3` · Tailwind CSS v4 (`@theme inline`) · `lucide-react` · `cubing`.
- **Sistema Primário:** **Microsoft Fluent 2** — rampa estrita de `4px`, raios técnicos (`4/8/12/16px`), controles nítidos e máquina de estados explícita (`Rest`, `Hover`, `Focus-Visible`, `Pressed`, `Selected`, `Disabled`).
- **Sistema Secundário:** **IBM Carbon Design System (Productive)** — densidade tabular compacta e `font-variant-numeric: tabular-nums` obrigatório em tempos, Ao5/Ao12/BPA/WPA e TPS.
- **Modo de superfície:** `Operate`.

## 1. Fontes & Escala Tipográfica
| Papel | Token | Família | Tamanho / Line-Height | Peso | Variantes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Cronômetro Display | `--font-mono` | `JetBrains Mono` | `clamp(48px, 8vw, 96px) / 1.0` | `700` | `tabular-nums` |
| Título de App (`h1`) | `--text-h1` | `Inter` | `16px / 22px` | `800` | `-0.02em` |
| Título de Módulo (`h2`) | `--text-h2` | `Inter` | `14px / 20px` | `700` | — |
| Aba / Controle | `--text-control` | `Inter` | `12px–14px / 18px` | `600` | `whitespace-nowrap` |
| Corpo / Tabela | `--text-body` | `Inter` | `14px / 20px` | `400` | `tabular-nums` em métricas |
| Metadado / Tag | `--text-meta` | `Inter` | `11px–12px / 16px` | `500` | `tabular-nums` |

## 2. Cores Semânticas & Contraste WCAG AA
| Token | Hex | Uso | Contraste vs. `#09090b` |
| :--- | :--- | :--- | :--- |
| `--color-background` | `#09090b` | Canvas raiz | — |
| `--color-surface-1` | `#111115` | Cards, cabeçalho e painéis | — |
| `--color-surface-2` | `#18181b` | Botões, inputs e hover | — |
| `--color-border` | `#27272a` | Divisórias sutis `1px` | — |
| `--color-border-strong` | `#3f3f46` | Hover / destaque estrutural | — |
| `--color-foreground` | `#f4f4f5` | Texto principal | `17.9:1` |
| `--color-text-secondary` | `#a1a1aa` | Metadados e abas inativas | `7.9:1` |
| `--color-accent` | `#fbbf24` | Âmbar CuboLab (aba ativa, marca, foco) | `12.0:1` |
| `--color-on-accent` | `#09090b` | Texto sobre `--color-accent` | `12.0:1` |
| `--color-focus-ring` | `#fcd34d` | Anel `:focus-visible` `2px` | `13.6:1` |
| `--color-success` | `#34d399` | Status local/PB/confirmação | `10.1:1` |
| `--color-danger` | `#fb7185` | DNF / erro / alerta destrutivo | `7.1:1` |

## 3. Espaçamentos (Rampa Fluent 2 `4px`)
`--space-1: 4px` · `--space-2: 8px` · `--space-3: 12px` · `--space-4: 16px` · `--space-5: 20px` · `--space-6: 24px` · `--space-8: 32px` (micro-ajuste `2px`/`6px` apenas em ícones).

## 4. Grades, Containers & Alinhamento
- **Alinhamento `<header>` ↔ `<main>` obrigatório:** ambos usam **exatamente** o mesmo container ativo (`max-w-[1600px] px-3 sm:px-4` na aba `timer` e `max-w-6xl px-4 sm:px-6` nas demais abas), eliminando `container-edge-drift` em Desktop `1440×900`.
- **Coluna de Tempos WCA:** preservar largura compacta (nunca alargar a coluna de tempos para acomodar novas estatísticas).

## 5. Cantos Arredondados (Shape Tokens Fluent 2)
`--radius-xs: 4px` · `--radius-sm: 6px` · `--radius-md: 8px` · `--radius-lg: 12px` · `--radius-xl: 16px` · `--radius-pill: 9999px`.

## 6. Sombras & Elevação
- Nível 0: canvas `#09090b`
- Nível 1: superfície `#111115` + borda `1px solid #27272a`
- Nível 2 (popovers/toasts): `0 4px 12px rgba(0,0,0,0.45), 0 12px 28px rgba(0,0,0,0.35)`

## 7. Dimensões de Componentes & Estados
- **Touch (`mobile`/`tablet < 1024px`):** altura mínima `44px` (`min-h-11`), botões só-ícone com `min-w-11` e `aria-label` obrigatório.
- **Desktop (`>= 1024px`):** altura compacta `36–40px` (`sm:min-h-9`).
- **Formulários:** `font-size: 16px` em `<input>`, `<select>` e `<textarea>` no mobile/tablet (`text-base lg:text-sm`).
- **Estados:** `:focus-visible` global com `outline: 2px solid var(--color-focus-ring); outline-offset: 2px`. Abas usam `role="tablist"`, `role="tab"`, `aria-selected`.

## 8. Pontos de Quebra & Verificação
- **Mobile:** `390×844` · **Tablet:** `768×1024` · **Desktop:** `1440×900`.
- Após editar UI: `tsc --noEmit` (`384 MB`) → `next build` (`512 MB`) → `next start` (`256 MB`) → `node C:/Users/danmo/.gemini/config/skills/ui-design-systems/scripts/verify-ui.mjs --url http://127.0.0.1:3105 --out <DIR> --strict-touch`.

## 9. Anti-Padrões Proibidos
- Alterar chaves de persistência (`cfop_sub5_lab_v1`, `catalog_state_v1`, `timer_state_v1`).
- Alargar a coluna de tempos WCA no `TimerTab`.
- Botões sem `aria-label` quando o texto oculta em `< 640px`.
- Deixar `<header>` em `max-w-6xl` enquanto `<main>` está em `max-w-[1600px]`.
