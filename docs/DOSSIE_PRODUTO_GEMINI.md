# CuboLab (`v1.0.0`) — Dossiê de Produto & Briefing Estratégico para Análise no Gemini

> **Finalidade deste documento:** Fornecer ao Gemini uma base **100% factual** (extraída diretamente do código-fonte real do aplicativo) sobre o que o **CuboLab** é hoje, suas funcionalidades, arquitetura, diferenciais competitivos, gaps técnicos/jurídicos e restrições operacionais do criador, para elaboração de um **plano de negócios** e uma **estratégia de vendas online** realistas.

---

## 1. Resumo Executivo & Proposta de Valor

- **Nome do Produto:** CuboLab (`v1.0.0`)
- **Tagline atual:** *Timer WCA · Grimório SpeedCubeDB · Treino Focado*
- **Formato atual:** Aplicação Web (Next.js / React) 100% em **português (`pt-BR`)**, *offline-first* e privada no navegador.
- **Problema central que resolve:** Hoje, quem treina cubo mágico (do iniciante avançado ao competidor WCA) sofre com **ferramentas fragmentadas e quase todas em inglês**:
  - Usa **csTimer** (interface datada, pouco intuitiva) para cronometrar;
  - Abre **SpeedCubeDB** ou PDFs/YouTube para consultar algoritmos;
  - Usa **planilhas manuais** ou blocos de notas para acompanhar o que já memorizou;
  - Usa um **metrônomo externo** para treinar *lookahead*;
  - Não tem um fluxo estruturado de **treino deliberado** (sessões curtas com foco em gargalos reais: cruz, F2L, reconhecimento de PLL, TPS e reconstruções).
- **Proposta de Valor do CuboLab:** Unificar em uma única interface moderna, rápida e em português todo o ciclo de evolução no speedcubing: **Cronometrar (Timer WCA) → Diagnosticar gargalos → Estudar algoritmos (Grimório + F2L) → Treinar em sessões focadas (≤ 10 min) → Analisar reconstruções (TPS) → Acompanhar evolução**.

---

## 2. Raio-X Factual das Funcionalidades (Auditoria do Código-Fonte)

O aplicativo é organizado em **5 abas principais** + **recursos transversais**:

### 2.1. Aba 1 — Timer WCA Multi-Puzzle (`TimerTab`)
Um cronômetro de nível competitivo com suporte abrangente a eventos, hardware e análise:
- **50 tipos de scramble organizados em 8 grupos:**
  - **17 eventos oficiais WCA** (3×3, 2×2, 4×4, 5×5, 6×6, 7×7, 3×3 OH, 3BLD, FMC, Clock, Megaminx, Pyraminx, Skewb, Square-1, 4BLD, 5BLD, Multi-Blind) com embaralhamentos oficiais *random-state* via biblioteca `cubing` (prefetch assíncrono).
  - **26 subsets especializados** para treino direcionado: 3×3 (9 subsets: OLL, PLL, LSLL, LL, ZBLL, COLL, ELL, Apenas Meios, Apenas Cantos), 2×2 (4 subsets: CLL, EG-1, EG-2, No Bar), Megaminx (3 subsets), Pyraminx (3 subsets), Skewb (2 subsets) e Square-1 (5 subsets: CS, CSP, OBL, PBL, EP).
  - **7 Relays & Guildford** (5× 3×3, 2×2 a 4×4, 2×2 a 5×5, 2×2 a 6×6, etc.).
- **3 modos de entrada de tempo:**
  - Teclado/toque com *hold delay* configurável, modo foco em tela cheia e penalidades WCA (`+2` / `DNF`);
  - Entrada manual rápida (`Enter`) para quem cronometra em timer físico sem cabo;
  - **Integração nativa com Hardware Timer via cabo P2 / microfone** (decodificador de áudio próprio via Web Audio API compatível com **QiYi Timer / Stackmat**, com detecção automática de polaridade, canal estéreo e monitoramento de sinal).
- **Visualização e organização:**
  - Diagrama 2D/3D do estado embaralhado;
  - **Layout modular personalizável** (módulos arrastáveis e redimensionáveis);
  - Múltiplas sessões (criar, renomear, reordenar, limpar, excluir);
  - Lista de tempos virtualizada (suporta milhares de solves sem travar);
  - **Importação direta de arquivos do csTimer** (criando novas sessões ou mesclando na sessão ativa — reduz drasticamente a fricção de migração).
- **Estatísticas e Reconstrução por Solve:**
  - Single, Mo3, Ao5, Ao12, Ao50, Ao100, médias customizáveis, BPA/WPA (Best/Worst Possible Average) e gráfico de tendência;
  - Modal de detalhes por solve com comentário e **reconstrução completa com cálculo automático de TPS** (excluindo rotações `x/y/z` e respeitando `+2`/`DNF`).

### 2.2. Aba 2 — Grimório Multi-Puzzle (`GrimoireTab`)
Biblioteca interativa de algoritmos com rastreamento de domínio individual:
- **Catálogo embutido (base SpeedCubeDB):** **8 puzzles**, **43 conjuntos de algoritmos** e **6.576 casos** disponíveis localmente:
  - **3×3:** 18 conjuntos / 5.486 casos (OLL, PLL, F2L, Advanced F2L, ZBLL, 1LLL, OLLCP, COLL, CMLL, VLS, WV, CLS, ELL, AntiPLL, EO4A, FRUF, SBLS, SV);
  - **2×2:** 5 conjuntos / 133 casos (Ortega OLL, Ortega PBL, CLL, EG-1, EG-2);
  - **4×4:** 2 conjuntos / 25 casos (Paridades OLL e PLL);
  - **5×5:** 2 conjuntos / 31 casos (L2C, L2E);
  - **Megaminx:** 6 conjuntos / 368 casos (CO, CP, EO, EP, OLL, PLL);
  - **Pyraminx:** 2 conjuntos / 42 casos (L3E, L4E);
  - **Skewb:** 1 conjunto / 131 casos (Sarah's Advanced);
  - **Square-1:** 7 conjuntos / 360 casos (CS, CO, CP, EO, EP, Lin, Parity).
- **Renderizadores SVG próprios** para todos os puzzles (cubos NxN, Megaminx, Pyraminx 3D, Skewb 3D e Square-1).
- **Gestão pessoal de estudo:** marcação de status de domínio por caso (`não iniciado`, `em progresso`, `dominado`, etc.), escolha do algoritmo preferido, cadastro de variantes customizadas e notas pessoais, criação de novos algoritmos e **botão para enviar o conjunto/caso direto para treino na aba de Sessões**.

### 2.3. Aba 3 — Laboratório de F2L (`F2lTab`)
Módulo dedicado à etapa mais crítica do método CFOP:
- **41 casos padrão de F2L** organizados em **7 categorias** (Inserções Básicas, Camada U Separados/Juntos/Branco no Topo, Quina no Slot, Meio no Slot, Ambos no Slot).
- **Dicas intuitivas em português** para cada caso (grande diferencial pedagógico para quem está saindo do método de camadas ou evoluindo do Sub-30 para Sub-15).
- **Diagramas isométricos 3D** do par quina+meio.
- **Gestão multi-slot (FR / FL / BR / BL):** permite escolher e salvar algoritmos específicos por slot, além de variantes customizadas e notas.

### 2.4. Aba 4 — Treino Focado (`SessionTab`)
O maior diferencial do produto frente a timers comuns — transforma treino aleatório em **prática deliberada** com **5 sub-abas**:
1. **Diagnóstico CFOP (`CfopDiagnosticsPanel`):**
   - Perfis cinemáticos estruturados (**Sub-10**, **Sub-7** e **Sub-5 Elite**) com metas de tempo, contagem de movimentos (STM), velocidade (TPS) e perfil de pausas;
   - **3 trilhas de estilo:** *Otimização Combinatória* (estilo Tymon Kolasiński), *Densidade Motora Pura* (estilo Max Park / Yiheng Wang) e *Trilha Híbrida Balanceada*;
   - Benchmark de splits por fase (Cruz, 1º Par F2L, Pares 2-3-4, OLL, PLL) e currículo de blocos de treino marcáveis.
2. **Sessões Focadas (≤ 10 min):**
   - **16 modalidades de drills** divididas em:
     - *5 clássicos:* Planejamento de Cruz (com **Solver automático de Cruz nas 6 cores**), F2L Lookahead, Memorização de Algoritmos, Fingertricks/TPS e Fluxo de Última Camada;
     - *5 motores:* Double Flicks, Push/Pull, Back Slot, Time Attack OLL, Time Attack PLL;
     - *3 cognitivos:* Blind F2L, Treino com Metrônomo, Slow Solves;
     - *2 de inspeção:* Cross+1 ilimitado, Neutralidade de Cores;
     - *1 dinâmico:* Drill direto de qualquer conjunto do Grimório SpeedCubeDB.
   - Avaliação de qualidade por repetição e resumo automático ao final da sessão.
3. **Treinador de PLL de 2 Lados (`TwoSidedPllTrainer`):**
   - Treino de reconhecimento rápido de PLL olhando apenas 2 faces, com estatísticas de **acurácia (%)** e **tempo médio de reação (ms)** por caso.
4. **Recon Studio (`ReconStudio`):**
   - Estúdio interativo de reconstruções passo a passo com cálculo de **TPS líquido** (descontando rotações de cubo);
   - Já inclui **3 reconstruções oficiais comentadas** (Max Park 3,13s, Tymon Kolasiński 3,97s e Yiheng Wang 3,08s) + permite estudar as próprias reconstruções salvas no Timer.
5. **Drills por Fase & F2L Combinatorial Lab (`PhaseDrillPanel` / `F2lCombinatorialLab`):**
   - Laboratório de treino segmentado por fase do CFOP e combinações de F2L.

### 2.5. Aba 5 — Histórico & Evolução (`HistoryTab`)
- Painel consolidado de todas as sessões de treino realizadas (total de sessões, repetições, tempo investido e taxa média de execuções limpas);
- Gráficos de tendência integrados (sessões de treino + sessão selecionada do Timer WCA);
- **Recomendação inteligente** da próxima categoria de treino com botão de início rápido.

### 2.6. Recursos Transversais
- **Metrônomo Integrado (Web Audio API):** Instância única compartilhada entre o Timer WCA e as Sessões de Treino (mantém o pulso ativo mesmo ao trocar de aba, essencial para treinos de *lookahead*).
- **Privacidade Local-First & Backup Portátil:** Todos os dados ficam salvos localmente no navegador do usuário (IndexedDB assíncrono + localStorage) com **exportação e importação completa em JSON** em 1 clique.

---

## 3. Arquitetura Técnica & Estrutura de Custos Atual

| Dimensão | Estado Atual (Verificado no Código) | Implicação de Negócio |
| :--- | :--- | :--- |
| **Stack** | Next.js 16, React 19, TypeScript 5, Tailwind CSS 4, `cubing` (`^0.66.1`), `lucide-react` | Base moderna, rápida e fácil de manter por 1 pessoa. |
| **Backend / Banco de Dados** | **Nenhum** (100% *client-side* / estático) | **Custo fixo de servidor ~US\$ 0** (plano gratuito/hobby da Vercel suporta alto volume de usuários). |
| **Persistência** | IndexedDB assíncrono (`cfop_sub5_lab_offline_v1`) + `localStorage` + Backup JSON | Funciona offline e sem latência, mas **não sincroniza automaticamente entre celular e PC**. |
| **Performance** | `TimerTab` imediato; demais abas, modais e drawers com *lazy-loading* (`next/dynamic`) | Carregamento inicial leve mesmo com 6.576 casos no catálogo. |
| **Autenticação & Pagamentos** | **Não implementados** | Não há barreira de entrada (bom para aquisição viral), mas hoje não existe paywall nativo. |

---

## 4. Panorama Competitivo (Onde o CuboLab Ganha e Onde Perde Hoje)

| Concorrente | Ponto Forte do Concorrente | Limitação do Concorrente | Como o CuboLab se Diferencia |
| :--- | :--- | :--- | :--- |
| **csTimer** (Gratuito) | Padrão da comunidade; suporte a cubos Bluetooth (*smart cubes*) e sync básico. | UI antiga e intimidadora; foco só em cronômetro; zero treino estruturado de CFOP/F2L/Recon. | UX moderna em **PT-BR**, importação direta do csTimer + Grimório + F2L + Treino Focado + Recon Studio no mesmo lugar. |
| **CubeDesk** (Freemium / Pro pago) | UX moderna, login/nuvem, comunidade, *smart cubes* e app web/mobile. | Em inglês; não tem catálogo multi-puzzle de 6.576 casos nem laboratório de drills CFOP/Recon Studio tão aprofundado. | Profundidade pedagógica (Diagnóstico Sub-10/7/5, 16 drills, 2-Sided PLL, Recon Studio, Solver de Cruz) + idioma PT-BR. |
| **SpeedCubeDB** (Gratuito / Ads) | Referência mundial em banco de algoritmos votados pela comunidade. | Apenas consulta de algoritmos; sem timer WCA, sem sessões focadas, sem histórico unificado. | Integra o catálogo direto com o **motor de treino**, status pessoal de domínio e timer WCA. |
| **Twisty Timer / ChaoTimer** (Mobile) | Conveniência nativa no celular (Android/iOS). | Focados apenas em cronometragem simples. | Ecossistema completo de estudo + treino (porém CuboLab ainda é focado em Web/Desktop). |
| **J Perm / Cursos no YouTube** | Grande audiência, didática em vídeo e treinadores simples de OLL/PLL. | Conteúdo passivo/disperso; majoritariamente em inglês; ferramentas separadas. | Ambiente ativo de prática deliberada com métricas reais de evolução. |

---

## 5. Prontidão Comercial: Gaps Técnicos e Riscos Jurídicos (Transparência Crítica)

> **Importante para a análise do Gemini:** Não assuma que o produto já está pronto para cobrar assinatura mensal amanhã. Considere explicitamente os 5 gaps abaixo:

1. **⚠️ Risco Jurídico / Propriedade Intelectual (Catálogo SpeedCubeDB):**
   - Os arquivos JSON em `public/data/speedcubedb/` (6.576 casos) foram importados do SpeedCubeDB.
   - **Atenção:** Vender diretamente acesso pago a um banco de algoritmos raspado/importado de terceiros sem permissão ou verificação de licença gera risco jurídico e reputacional na comunidade de cubistas.
   - *Caminho seguro a avaliar:* Manter a consulta básica de algoritmos gratuita (com créditos/atribuição ou reconstrução própria curada) e **monetizar o que é 100% autoral** (motor de Treino Focado, Diagnóstico CFOP, Recon Studio, 2-Sided PLL, F2L didático em PT-BR, sync em nuvem, cursos/planos de treino guiados).
2. **Sem Autenticação, Cloud Sync e Paywall:**
   - Para um modelo **SaaS/Assinatura**, será necessário adicionar login (ex.: Supabase/Clerk), banco de dados para sincronização PC ↔ Celular e checkout (Stripe, Mercado Pago, Kiwify/Hotmart ou Lemon Squeezy).
   - *Alternativa enxuta (sem backend pesado):* Licenças/códigos de desbloqueio, venda de **pacotes educacionais / guias / mentoria / desafios 30 dias** usando o CuboLab como ferramenta oficial, ou modelo *open-core* / patrocínio / afiliados de lojas de cubos mágicos.
3. **Experiência Mobile & PWA:**
   - Hoje não há `manifest.webmanifest`/Service Worker configurados como PWA instalável nem app nativo nas lojas (Google Play / App Store), embora grande parte dos cubistas jovens treine pelo celular.
4. **Sem Smart Cubes (Bluetooth) ainda:**
   - O app já tem suporte avançado a **Timer físico via cabo P2 (QiYi/Stackmat)**, mas ainda não integra cubos Bluetooth (GAN/MoYu/QiYi Smart), recurso valorizado em planos Pro de concorrentes.
5. **Sem Landing Page de Conversão, Analytics ou SEO de Conteúdo:**
   - O app abre direto na ferramenta (ótimo para retenção, mas sem página de vendas, captura de e-mail/lead, prova social ou telemetria de funil).

---

## 6. Contexto Operacional & Premissas do Criador

Para que o plano seja executável na prática, considere estritamente estas restrições:
- **Equipe:** **Projeto solo / enxuto** (1 pessoa gerenciando produto, eventuais ajustes técnicos e divulgação).
- **Tempo disponível:** Poucas horas por semana (priorizar ações de alta alavancagem e baixa manutenção operacional).
- **Orçamento inicial de marketing:** **Baixo ou zero** em mídia paga no início — foco em **crescimento orgânico** (TikTok, Instagram Reels, YouTube Shorts, comunidades de cubo mágico no Discord/WhatsApp/Reddit, SEO) e **parcerias estratégicas** (lojas brasileiras de cubo mágico, criadores/youtubers de speedcubing, clubes e delegados WCA).
- **Nicho prioritário:** **Em aberto** — queremos sua recomendação fundamentada sobre qual segmento traz retorno mais rápido e sustentável (ex.: iniciantes/intermediários no Brasil buscando Sub-20/Sub-15, competidores WCA buscando Sub-10/Sub-5, pais/jovens, ou expansão global em inglês).
- **Modelo de monetização:** **Em aberto** — queremos comparar desde modelos de implementação rápida/enxuta (pagamento único/vitalício, combo com método/ebook/desafio, afiliados/patrocínio de lojas de cubos) até SaaS Freemium (assinatura mensal/anual com sync em nuvem) e B2B (escolas/clubes/lojas).

---

## 7. Questões Estratégicas que o Plano Deve Responder

1. **Escolha de Nicho (ICP):** Qual perfil de cubista tem maior dor e maior disposição a pagar hoje? Vale começar 100% no Brasil (`pt-BR`) ou traduzir logo para o inglês (mercado global em dólar)?
2. **Modelo de Monetização Faseado:** Qual o melhor caminho em 2 etapas — (a) validar vendas rápido sem construir um backend complexo e (b) escalar para receita recorrente (se fizer sentido)?
3. **Fronteira Grátis vs. Pago (e Mitigação do SpeedCubeDB):** O que deve ficar 100% gratuito para gerar tração viral/boca a boca (ex.: Timer WCA + importação csTimer + consulta básica) e o que compõe a oferta paga de alto valor percebido?
4. **Precificação:** Qual faixa de preço realista em **BRL** (e em **USD**, se global) considerando que o público de cubo mágico tem grande participação de adolescentes/jovens e universitários (e pais comprando para filhos)?
5. **Estratégia de Vendas Online & Aquisição Orgânica:** Quais canais, formatos de conteúdo, parcerias (ex.: lojas de cubo mágico no Brasil, YouTubers, competições WCA) e iscas digitais funcionam melhor para um criador solo?
6. **Roadmap Técnico Mínimo para Vender:** Qual é o *menor* conjunto de mudanças técnicas necessárias antes de fazer a primeira venda (ex.: landing page + checkout externo vs. auth + Stripe)?

---

## 8. Prompt Mestre — Copie e Cole no Gemini (com este arquivo anexado)

> **Como usar:** Anexe este arquivo (`DOSSIE_PRODUTO_GEMINI.md`) em uma nova conversa do Gemini (ou configure-o como base de conhecimento de um **Gem** dedicado ao CuboLab) e envie o prompt abaixo.

```text
Você é um estrategista sênior de produtos digitais (SaaS, micro-SaaS e infoprodutos) especializado em negócios solo/enxutos (bootstrapped) e mercados de nicho/hobbies competitivos.

Analise cuidadosamente o documento anexado ("CuboLab v1.0.0 — Dossiê de Produto & Briefing Estratégico").

REGRAS ESTRITAS PARA SUA ANÁLISE:
1. Baseie-se APENAS nas funcionalidades reais descritas no dossiê. Não invente recursos que o app ainda não possui como se já estivessem prontos.
2. Respeite rigorosamente as restrições operacionais: criador solo, poucas horas por semana, orçamento baixo/zero para anúncios pagos no início.
3. Trate com seriedade os gaps técnicos (sem backend/login/paywall/PWA hoje) e o risco jurídico/reputacional do catálogo importado do SpeedCubeDB.
4. Seja direto, pragmático e específico para o ecossistema real de speedcubing (Brasil e Global). Evite conselhos genéricos de marketing.

ENTREGUE UM PLANO DE NEGÓCIOS E ESTRATÉGIA DE VENDAS ONLINE ESTRUTURADO EM 6 PARTES:

1. ANÁLISE DE NICHO E POSICIONAMENTO (ICP)
   - Compare 3 a 4 segmentos possíveis (ex.: Iniciante/Sub-30 BR, Intermediário Sub-20→Sub-10 BR, Competidor WCA avançado, Mercado Global em Inglês, Pais/Escolas).
   - Recomende 1 segmento prioritário para começar e justifique com base em tamanho de mercado, dor real, poder de compra e encaixe com o que o CuboLab já tem pronto.

2. MODELO DE MONETIZAÇÃO COMPARADO E RECOMENDADO
   - Compare objetivamente: (A) Modelo Enxuto/Rápido sem backend complexo (ex.: acesso vitalício, combo com método/desafio 30 dias, patrocínio/afiliados de lojas de cubos), (B) SaaS Freemium (assinatura mensal/anual com login + cloud sync) e (C) B2B/Parcerias (lojas, clubes, treinadores).
   - Defina o que fica GRÁTIS (motor de aquisição) vs. o que fica PAGO (motor de receita), resolvendo explicitamente a questão do licenciamento do SpeedCubeDB.
   - Sugira faixas de preço realistas (BRL e, se aplicável, USD) e metas financeiras conservadoras/realistas para os primeiros 6 meses.

3. PROPOSTA DE VALOR E PÁGINA DE VENDAS (COPYWRITING)
   - Headline principal, subheadline, 3 a 5 bullets de benefícios (focados em resultado, não só em lista técnica) e principal objeção + quebra de objeção ("por que pagar se o csTimer é grátis?").

4. ESTRATÉGIA DE AQUISIÇÃO E VENDAS ONLINE (ORÇAMENTO ZERO/BAIXO)
   - Canais prioritários para um criador solo e 5 ideias concretas de conteúdos virais/educativos usando telas reais do próprio CuboLab (ex.: Recon Studio, Diagnóstico Sub-10, 2-Sided PLL, importação do csTimer).
   - Plano prático de parcerias no ecossistema (lojas de cubos mágicos, canais do YouTube/TikTok de speedcubing, grupos de Discord/WhatsApp, campeonatos WCA) com modelo de proposta ganha-ganha.

5. ROADMAP TÉCNICO E JURÍDICO MÍNIMO (ANTES DA 1ª VENDA)
   - Liste em ordem de prioridade o mínimo indispensável para colocar o produto à venda sem cair em over-engineering.

6. PLANO DE AÇÃO 30 / 60 / 90 DIAS
   - Ações semanais concretas, viáveis em poucas horas por semana, com métricas claras de validação (ex.: usuários ativos, importações do csTimer, leads, primeiras vendas).

Ao final, faça no máximo 3 perguntas críticas caso falte alguma informação minha para refinar os números ou a estratégia na próxima rodada.
```
