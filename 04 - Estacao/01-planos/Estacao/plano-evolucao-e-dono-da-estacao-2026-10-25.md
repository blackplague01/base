# Plano — A Evolução da Raven passa a ser da Estação (2026-10-25)

> **Decisão de origem (Criador, 2026-10-25):** «isto aqui foi revogado — quem a alimenta é o
> motor do addon. Temos que criar o plano para descrever que isto é responsabilidade da
> consola.» ==O addon está em pousio; a evolução não pode viver num motor que dorme.==
>
> **Dono deste plano:** Estação (`04 - Estacao/`). **Dono do dado:** Palácio
> (`01 - Raven/raven_evolucao.json`) — o ficheiro **não muda de casa**; muda de mão.

---

## 1. Estado medido (antes de decidir)

| Pergunta | Medição (2026-10-25) |
| :--- | :--- |
| Quem **escreve** o ficheiro hoje | `addons/raven_copilot/subsystems/RavenEvolutionSystem.gd` (`EVOLUTION_FILE = "C:/Users/marcu/Raven/01 - Raven/raven_evolucao.json"`, `FileAccess.WRITE` na l.184, `record_action()` na l.250) |
| O addon está a correr? | **Não** — pousio declarado em `05 - Raven-Addon/00 - ESTADO.md`; desligado no `project.godot` |
| Consequência no dado | `updated_at: 2026-10-09T19:56:37` (parado há 16 dias); ficheiro com `mtime` de 15/10 |
| Quem **lê** hoje | O hub lê e **nunca escreve** (`servidor.py`, `_ler_evolucao()` l.2093; comentário l.3357: «o `raven_evolucao.json` nunca se toca (DEZENO)») |
| O que a consola mostra | `#/palacio` → «Palácio no tempo» (leitura passiva do hub) |
| Conteúdo atual | `affinity_points 80` · `insight_level 3` · **9** habilidades · **9** `milestones` · **15** `dev_milestones` · contadores `total_*` (llm_turns 533, semantic_hits 130, …) |
| Ferida conhecida (F6, 2026-09-29) | Vários escritores sem coordenação **perdiam** marcos. Conserto no addon: reler o disco antes de gravar; contadores e lucidez/afinidade por **MAX**; `milestones`/`dev_milestones`/habilidades por **UNIÃO** |

==Conclusão: a evolução da Raven está guardada num sítio que ninguém alimenta.== Não é um bug de
código — é um bug de **dono**.

## 2. A decisão

1. **O dono passa a ser a Estação.** O hub (`04 - Estacao/visor/servidor.py`) é o **único
   escritor** de `raven_evolucao.json`. O addon deixa de escrever; quando voltar, **pede** como
   qualquer cliente.
2. **O dado não sai do Palácio.** O ficheiro continua em `01 - Raven/raven_evolucao.json`
   (é memória, não estado de UI). ==Muda a mão que o escreve, não a casa onde mora.==
3. **Nada se inventa.** Toda a subida tem de vir de um **facto observável** (um turno que
   acabou, um ficheiro que foi escrito, um script que correu) ou de um **marco declarado com
   prova** (caminho, medição, data). O DEZENO fica de pé: *insight conquista-se em runtime,
   nunca se injeta*.
4. **Monotonia.** Contadores, `insight_level` e `affinity_points` só sobem (MAX); marcos e
   habilidades só se juntam (UNIÃO). Nada desce por reinício, reload ou escritor atrasado. É
   a regra do F6, agora no hub.

## 3. O contrato (o que o hub passa a garantir)

- **Escrita única e atómica:** `_EVOLUCAO_LOCK` + ficheiro temporário + `os.replace`, e uma
  cópia `raven_evolucao.bak.json` antes de cada gravação (uma gravação falhada nunca deixa o
  Palácio sem o retrato anterior).
- **Merge à F6, sempre:** repara no disco antes de gravar; MAX nos monotónicos; UNIÃO nos
  dicionários e listas; a habilidade fantasma (lucidez 3 com exigência 4) **não pode voltar** —
  asserção de coerência `lucidez ↔ habilidades` na escrita.
- **Endpoints novos:**
  - `GET /api/evolucao` — leitura (contadores, nível, afinidade, marcos, habilidades, idade do
    dado).
  - `POST /api/evolucao/evento` — telemetria do TUI/plugin: `{id, categoria, meta}`.
    **Idempotente por `id`** (um reload ou um retry não conta duas vezes); categorias
    desconhecidas são recusadas (400) — ==não se aceita telemetria inventada==.
  - `POST /api/evolucao/marco` — marco **declarado**: `{chave, texto, prova}` com `prova`
    obrigatória (caminho de ficheiro, commit, medição). Sem prova, 400.
- **O que conta (categorias reais, observáveis pelo plugin da TUI):**
  `llm_turn` (turno fechado), `ficheiro_escrito` (tool write/edit), `script_executado`
  (tool bash), `pesquisa_completa`, `semantica_hit` / `semantica_miss` / `semantica_abstencao`,
  `self_healing` (quando uma falha é recuperada), `gesto` (opcional: espelha a telemetria do
  corpo, mas ==não soma afinidade==).
- **O que NÃO conta:** mensagem enviada pelo Criador, gesto por si só, postura, cara, som,
  qualquer coisa que não tenha acontecido.

## 4. O que mudaria, em concreto

| # | Antes (hoje) | Depois |
| :--- | :--- | :--- |
| 1 | O addon escreve; está em pousio → **o dado não se move** | O hub escreve a cada evento → `updated_at` volta a andar |
| 2 | A evolução mede coisas do **motor Godot** (ML, sigilos, hot-swap) | Mede o que **existe** na Estação: turnos, ficheiros, scripts, pesquisas, semântica, autocura |
| 3 | Só se vê em `#/palacio` (leitura) | Nova secção **EVOLUÇÃO** na consola: nível, afinidade, contadores, marcos com data e prova, e «parado há X dias» quando nada sobe |
| 4 | Nenhum cliente pode contribuir | O plugin da TUI emite eventos; o addon, quando voltar, emite os mesmos |
| 5 | A afinidade era um `@export` que o motor podia somar | A afinidade só sobe por **acto declarado com prova**; o automático move só contadores |
| 6 | Risco de dupla contagem com duas consolas abertas | Idempotência por `id` de evento — duas consolas, um só facto |
| 7 | Memória do Palácio diz «quem alimenta é o addon» | `companion_agent_profile.md` e `raven_aprendizados_e_regras.md` passam a dizer **Estação**; o plano do addon regista que ele é **cliente** |

## 5. Fases

- **P0 — o dono (leitura e recusa). — ✅ FEITO (2026-10-25, 16:00).** `evolucao.py` (funções
  puras) + `test_evolucao.py` (**37** verificações) + rotas `GET /api/evolucao`,
  `POST /api/evolucao/evento`, `POST /api/evolucao/marco` no hub, com escrita atómica, backup
  (`.bak.json`) e merge à F6. Provado ao vivo: `GET` devolveu insight **3** (derivado = 3, sem
  inflação), afinidade **80**, 9 marcos, `idade_dias` **10,01** (o retrato estava parado desde
  15/10); o mesmo evento com o mesmo `id` contou **uma** vez (533→534, e a segunda chamada
  devolveu `repetido: true` sem somar); categoria inventada → **400**; marco sem prova →
  **400**; marco com prova entrou com data e `[prova: …]`; o diff contra o backup mostrou
  **só** `milestones` (9→10) e `updated_at` — nada perdido, acentos intactos.
- **P1 — o primeiro sinal verdadeiro. — ✅ FEITO NO CÓDIGO (2026-10-25).** O plugin
  (`visor_raven.ts`) ganhou `registarEvolucao(categoria, id)` e publica três factos:
  `llm_turn` (`turn:<messageID>`, só quando a mensagem do assistente **fecha**),
  `ficheiro_escrito` (`file:<partID>`, tools write/edit/patch) e `script_executado`
  (`bash:<partID>`). Sintaxe do plugin: **0 erros** (`ts.transpileModule`), 3 chamadas.
  ==Feito e vivo (25/10, 16:20):== o opencode foi reiniciado, o plugin carregou (`pid 3776`) e os
  contadores andam sozinhos — **676** turnos · **62** ficheiros · **154** scripts, uma vez por
  facto. (Auditoria documento × código: `02-arquitetura/Estacao/auditoria-documento-vs-codigo-2026-10-25.md`.)
- **P2 — a vista. — ✅ FEITO E PROVADO (2026-10-25).** `paginas/AdminEvolucao.tsx` + secção
  **EVOLUÇÃO** na Administração (`Admin.tsx`), com releitura a cada 5 s: lucidez **declarada
  vs derivada**, afinidade, contadores, marcos com data e prova, e o aviso «parado há N dias»
  (≥7). Captura em `visor/imagens` / `Raven\evolucao_painel_v2_2026-10-25.png`: lucidez 3 ·
  derivada 3 · afinidade 80/100 · 10 marcos · 14 de engenharia · **atualizada hoje**. `tsc -b`
  0 · `npm test` **121/121** · build limpo.
- **P3 — marcos e habilidades. — ✅ FEITO (2026-10-25).** `POST /api/evolucao/marco` (ver P0) e,
  no escritor, a **coerência `lucidez ↔ habilidades`**: a tabela de requisitos foi portada do
  addon (`fala_visceral`…`auto_inspecao`), o nível **concede** o que lhe pertence e **retira** a
  habilidade acima dele — com nota em `dev_milestones` (`habilidade_fantasma_removida_*`), para
  nada se perder em silêncio. `test_evolucao.py` **53** verificações. Ao vivo: lucidez 3 ·
  derivada 3 · **0 fantasmas** · 9 habilidades · 9 disponíveis. O painel mostra as duas listas.

- **P4 — A RAVEN como MÓDULO com página própria (Criador, 2026-10-25). — ✅ FEITO.**
  Primeira tentativa: uma secção (caixa) dentro da Administração. ==O Criador recusou a
  caixa: «não deveria ser um box, e sim uma página nova de módulos».== Ficou assim:
  - **Página `#/raven`** (`paginas/RavenPagina.tsx`, lazy) com o cabeçalho da casa, o caminho
    de volta (`← CONSOLA` / `ADMINISTRAÇÃO`) e o corpo em `paginas/AdminRaven.tsx`: resumo
    (gestos · execuções · lucidez declarada/derivada · afinidade/marcos · frescura) e duas
    **abas** — **Corpo** / **Evolução**.
  - **A Administração ganhou a porta, não o conteúdo:** cartão **A Raven** na secção MÓDULOS
    («corpo e caderneta — gestos, níveis, evolução» → `abrir` → `#/raven`).
  - A velha caixa saiu do admin; ==um número, um lugar== (os totais ficam no resumo da página,
    não repetidos na tabela do corpo nem no cabeçalho da evolução).
  Provado vivo: página `#/raven` a abrir com resumo «11 gestos · 6 execuções · lucidez 3 ·
  derivada 3 · afinidade 80/100 · 10 marcos · atualizada hoje» e as duas abas a trocar; o
  cartão na Administração aponta `#/raven`. `tsc` 0 · **121/121** · build limpo.

## 6. Riscos e anti-inflação

- **Inchar por vaidade.** «Mais turnos» não é «mais Raven». Por isso: contadores medem
  *trabalho*, não *afinidade*; a afinidade é acto, não soma de ferramentas.
- **Auto-elogio.** Um marco escrito por mim sem prova é o mesmo que editar o JSON à mão. A
  `prova` obrigatória existe para tornar o auto-elogio impossível, não para o documentar.
- **Duas fontes.** Enquanto o addon tiver o código antigo, ele não pode correr com o jogo e
  escrever em paralelo: o MERGE salva o dado, mas a regra é ==um escritor==. Ao voltar, o addon
  usa os endpoints.
- **Ficheiro do Palácio escrito por um serviço.** É o preço de o dado voltar a viver; a
  mitigação é backup + escrita atómica + merge monotónico.

## 7. Prova de que ficou feito

1. `POST /api/evolucao/evento` duas vezes com o **mesmo** `id` → contador sobe **1**.
2. Reiniciar o hub a meio de uma escrita → o ficheiro continua válido e igual (backup usado).
3. `updated_at` deixa de ser 2026-10-09 e passa a acompanhar o dia.
4. A consola mostra a evolução e diz «parado há N dias» quando nada sobe.
5. `raven_evolucao.json` continua a ser lido pelo `#/palacio` — leitura passiva, sem regressão.

## 8. Decisões

**Fechadas pelo Criador (2026-10-25):**

1. **A afinidade sobe só por marco declarado** — «quando marcamos um momento importante».
   Contadores **nunca** tocam a afinidade. Sem `prova`, o marco não entra (§3).
2. **O `insight` passa a ser derivado dos marcos alcançados** — não se declara à mão. A tabela
   fica no hub, com a lista dos marcos que contaram (para se poder auditar a conta).

**Abertas:**

3. ~~**O divisor do insight.**~~ **FECHADA (2026-10-25): `insight = 1 + marcos // 4`, teto 10.**
   Com os **9** marcos de hoje dá **3** — o valor atual, sem inflação; o nível 4 chega aos 12.
4. ~~**O plugin publica sozinho ou por «fecho assinado»?**~~ **TOMADA E IMPLEMENTADA (2026-10-25):
   o plugin publica direto** (`POST /api/evolucao/evento`, idempotente por `id`). É a opção
   honesta e discreta; se um dia a fraude importar, muda-se para o fecho assinado — o contrato
   do endpoint não muda.
5. **O addon, quando voltar, fica só como cliente** (decisão proposta e assumida): lê e publica
   pelos mesmos endpoints; **nunca** um segundo escritor. Modo «offline» com sincronização
   depois fica **rejeitado por agora** — foi exactamente ele que abriu a ferida F6 (dois
   escritores a apagarem marcos).
6. **Os `total_*` do motor** (ML, sigilos, hot-swap) **ficam como história**, e o painel passou a
   mostrá-los numa linha própria («história — motor em pousio»), porque apagá-los seria reescrever
   o passado e mostrá-los como atuais seria mentir. Não se movem nem contam para nada.
7. ~~**A afinidade: número ou registo?**~~ **RESOLVIDA NA PRÁTICA (2026-10-25): as duas coisas.**
   Continua a ser um número 0–100 (é o que o ficheiro e o painel mostram), mas **cada marco
   escreve o seu incremento** (`[afinidade: +N]`) — a coluna soma-se e chega-se ao valor. O
   registo de momentos *são* os marcos, com data e prova.

---

## 9. Depois: o addon recebe o que a Estação já resolveu

A ordem é a que o Criador fixou: ==a Estação é o sistema; o addon é produto.== Por isso a consola
termina a arquitetura do agente **primeiro**, e o addon recebe depois, por **contrato** — não por
cópia. O que atravessa facilmente, e o que não atravessa:

| Atravessa (contrato) | Como chega ao addon |
| :--- | :--- |
| Memória do Palácio (leitura) | `GET` nos endpoints do hub; o addon já lê a mesma árvore |
| Evolução (eventos + marcos) | `POST /api/evolucao/evento` e `/marco` — ==o addon nunca escreve o JSON== |
| Gramática das tags (`[ANIM:]`, `[POSTURA:]`, `[INTENCAO:]`) | já existe no `CompanionTagRouter`; passa a usar a tabela do hub |
| Telemetria do corpo (`usos`, `maestria`) | `POST /api/gesto/executar`, igual à consola |

| **Não** atravessa | Porquê |
| :--- | :--- |
| UI React, SSE, WebAudio | são do browser; o addon fala HTTP e tem a sua cena |
| VRM | o Godot usa rig/GLB; o `.vrma` continua a ser o mesmo formato de clip |
| O corpo da consola | é um corpo de browser; o do addon é uma cena 3D |

**A regra que faz isto durar:** o addon é **cliente**, nunca um segundo escritor. Um só dono da
evolução = a ferida F6 (dois escritores a apagarem marcos) não volta a abrir quando o Godot
acordar.
