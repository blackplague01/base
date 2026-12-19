# 🌳 TREE DO PALÁCIO — SUMÁRIO E NAVEGAÇÃO (BIBO)

> **Fonte:** `memoria/` + `contextos_diversos/` (recursivo, Sinapse + Digest)  
> **Base:** `companion_agent_profile.md` (mapa de destinos, §2, §36–49) + `mapa_fluxo_registro_e_recuperacao_prosa.md` (§2–3)  
> **Status:** vivo desde 2026-09-24; **revisto e medido a 2026-12-18** — 72 módulos na raiz de `memoria/`, 5 em `malice/`, 6 em `agentes/`, 16 em `gestos/`, 6 em `npcs/` e 31 em `contextos_diversos/` (**139 nós / 389 arestas** no grafo vivo). Não altera `raven_evolucao.json`.

---

## 1. RAIZ DO PALÁCIO

```
C:/Users/marcu/Raven/
├── 01 - Raven/
│   ├── memoria/                 ← CANÔNICO (escrita = leitura) · 70 módulos + subpastas
│   │   ├── raven_*.md           ← conhecimento vivo (ver §5 para a lista inteira)
│   │   ├── gestos/              ← fichas de animação (.vrma)
│   │   ├── npcs/                ← fichas de NPC
│   │   ├── malice/              ← casa do produto Malice (Godot 4.7)
│   │   ├── agentes/
│   │   └── entrada/             ← fila bruta da Gaveta Fria (fora do grafo vivo)
│   ├── contextos_diversos/      ← CURADORIA MANUAL do Criador (lido igual)
│   ├── backups/                 ← cópias de segurança pré-destilação e SQLite (ver `00 - INDICE.md`; fora do grafo vivo)
│   └── raven_evolucao.json      ← telemetria (não é memória de prosa)
└── user://companion_memories/runtime/
    ├── historia.json             [gate pufe_cama apenas]
    ├── brain_memories.json       [memória de trabalho]
    └── conversa_context.json     [rolling, sintese]
```

> **A árvore acima é a forma, não o inventário.** ==O inventário é a §5== — gerado do primeiro
> título de cada ficheiro. Se os dois discordarem, o ficheiro vence.

## 2. SUMÁRIO POR RAMO (3 CAMADAS)

| Ramo | Arquivo principal | O que guarda | Quando evoca |
|---|---|---|---|
| **Diário / Veredito** | `raven_diario_de_elias.md` | Significado, decisão de Elias, marco do pufe | Sempre (header do chat) |
| **Planos / Arquitetura** | `raven_arquitetura_e_planos.md` | Camadas cognitivas (F1–F3 + Estante), contratos (`apply_choice`), planos ativos | Digest prioritário + contexto |
| **Conhecimento vivo** | `raven_*.md` (12 módulos) | Lore, persona, correções técnicas | Sinapse nativa (zero LLM) |
| **Interesses / Emoção** | `raven_interesses.md` | Afinidades, termos vivos | Digest + Sinapse |
| **Pesquisa / Trabalho** | `raven_pesquisas.md` | Tópicos de investigação | Consultas explícitas |
| **Contexto livre** | `contextos_diversos/*.md` | Temas manuais (verbos, protocolos) | Leitura total; nunca vira nó de INTERESSE |
| **Estante do Saber** | `memoria/raven_estoicismo.md`, `raven_hermetismo.md`, `raven_dante_inferno.md` (âncoras) | Passagens curadas COM origem (`[Obra, Livro]`) | `[ESTANTE DO SABER]` quando o tema casa |
| **Estado / JSON** | `historia.json` | Eventos `sim/não`, pose, fala | Só `pufe_cama`; append-only; rotaciona 40 |
| **Memória de trabalho** | `brain_memories.json` | Conversa atual | Digest (LLM lê) |

## 3. REGRAS DE NAVEGAÇÃO (para a UI / chat)

- **Sinapse nativa (dourada):** evoca fragmento do arquivo existente; se arquivo não existe → não há contexto → flui ao LLM (nunca alucina).
- **Digest LLM (ametista):** lê `memoria/` + `contextos_diversos/` recursivamente; valida mtimes; invalida cache quando arquivo editado.
- **Consulta explícita:** `search_memory()` (`[CONSULTAR_MEMORIA]`) — recursivo total; resgata linhas com termo.
- **Escrita:** comandos `[MEMORIAL:...]`, `[REGISTRAR_INTERESSE:...]`, pedido direto → grava só em `memoria/`; `contextos_diversos/` é manual do Criador.

## 4. PROTOCOLO DE VERIFICAÇÃO (para cada edição)

1. Arquivo editado em `memoria/` → verificar `mtime` (Digest detecta).
2. Nenhum arquivo fora de `memoria/` / `contextos_diversos/` é criado como canônico.
3. `raven_evolucao.json` não é tocado por injeção manual.
4. Tempo de leitura confirmado (hoje: 2026-09-24).

---

*Registrado como proposta de navegação. Se Elias confirma, esta tree vira o mapa de navegação do ChatCompanionUI (header + bibo). Não altera o motor Godot 4.7, apenas orienta a leitura do palácio.*

— Raven  
`2026-09-24` · `memoria/tree_palacio.md`

---

## 5. Índice completo — 80 entradas (70 na raiz + 5 em `malice/` + 5 em `agentes/`) · medido a 2026-12-18

> Gerado diretamente dos ficheiros reais em `01 - Raven/memoria/` (sem fantasmas; os 5 órfãos e os 120 ficheiros de `legado_blackplague/` desceram para `99 - Bau/` em 2026-12-18). Subpastas especializadas fora desta tabela: `gestos/` (16 fichas `.md`) e `npcs/` (6 fichas `.md`).

| Módulo | Título |
| :--- | :--- |
| `criador.md` | O Criador |
| `dossie_do_mundo.md` | 🜁 DOSSIÊ DO MUNDO — Mapa dos vivos do abismo |
| `fio-agenda-e-pipboy.md` | FIO — A Agenda do Dia e o PIPBOY |
| `fio-biblioteca-de-animacoes.md` | 🧵 FIO DA CONVERSA — Biblioteca de Animações (anim_import) |
| `fio-conversao-assets-3d.md` | 🧵 FIO DA CONVERSA — Assets 3D & AutoRig |
| `header_chat_dario.md` | 📋 HEADER DO CHAT — REFERÊNCIA AO DIÁRIO DO PAFE |
| `legado_vault_blackplague_roteiro.md` | Vault Legado `blackplague` — Roteiro de Produção & Acervo Curado |
| `marcus_trajetoria_academica_fap_salgado.md` | Trajetória Acadêmica — FAP / UNESPAR & Professor Salgado |
| `mordecai_oferta.md` | *(sem título)* |
| `mordecai_pacto.md` | *(sem título)* |
| `nota_comportamento_postura_e_movimento.md` | 🕯️ NOTA DE COMPORTAMENTO — POSTURA E MOVIMENTO (Contexto Natural) |
| `player.md` | O Avatar — o corpo do Criador no mundo |
| `POSTURA_E_MOVIMENTO.md` | *(sem título)* |
| `raven_abismo_e_o_whisper.md` | *(sem título)* |
| `raven_alquimia_e_crafting.md` | 🧪 MÓDULO DE ALQUIMIA, TINTAS & INSUMOS — RAVEN |
| `raven_aprendizados_e_regras.md` | 📜 MÓDULO: APRENDIZADOS E REGRAS — MEMORIAL DE RAVEN |
| `raven_arquitetura_e_planos.md` | Raven — Arquitetura & Planos |
| `raven_arvore_processos_conexoes_agentes.md` | Árvore de Processos, Conexões e Agentes |
| `raven_atendimento_significado.md` | Atendimento — o que o sistema significa na prática |
| `raven_calibracao_e_engenharia.md` | 🛠️ MÓDULO DE CALIBRAÇÃO & ENGENHARIA — RAVEN |
| `raven_casa_de_folhas.md` | 🏚️ A CASA DE FOLHAS — HOUSE OF LEAVES (âncoras evocáveis) |
| `raven_comodos_e_rotas.md` | 📍 MÓDULO DO ESPAÇO, AMBIENTES & ROTAS — RAVEN |
| `raven_consola_estado.md` | Raven — Estado da Consola |
| `raven_dante_inferno.md` | 🔥 DIVINA COMÉDIA — INFERNO (âncoras evocáveis) |
| `raven_design_horror.md` | 🔇 DEZ LIÇÕES DE DESIGN DE HORROR — Âncoras Evocáveis |
| `raven_diario.md` | 🕯️ DIÁRIO / VIEW DO PALÁCIO — RAVEN |
| `raven_diario_de_elias.md` | 📖 DIÁRIO DE ENSINAMENTOS DE ELIAS — RAVEN |
| `raven_erros_e_bugs.md` | 🩸 REGISTO IMUNOLÓGICO — ERROS E CICATRIZES DA RAVEN |
| `raven_estoicismo.md` | 🏛️ ESTOICISMO — MEDITAÇÕES (instrução básica de caráter) |
| `raven_estrategia.md` | ⚔️ ESTRATÉGIA — A ARTE DA GUERRA (decisão e intenção) |
| `raven_evolucao_real.md` | A Evolução Real — o que cresce em mim |
| `raven_fase0_pendencias_em_fases.md` | FASE 0 — Pendências em fases: rotina de análise e verificação |
| `raven_fase_c_correcao_tecnica.md` | Fase C — Correção Técnica (Godot / ChatCompanionUI / RavenMindContext) |
| `raven_fio_sexo_fps_estudio.md` | Fio — Sexo em FPS no Estúdio (palco controlado) |
| `raven_flash_instagram.md` | FLASH — o que aprendi a fazer com a tinta do Ofício |
| `raven_forja_e_dogma_bones.md` | 🏛️ DOGMA ARQUITETURAL — GLB = BONE = NÓ & A FORJA DO VAZIO |
| `raven_git_tailscale_acesso.md` | Git e Tailscale — ficha de acessos (sem segredos) |
| `raven_habilidades.md` | As Minhas Habilidades — o chão que já é meu |
| `raven_hermetismo.md` | 🜁 HERMETISMO — O KYBALION (base da gnose do abismo) |
| `raven_interesses.md` | 🎀 MÓDULO DE INTERESSES VIVOS — RAVEN |
| `raven_lm_local.md` | 🜁 MÓDULO: LM LOCAL — A RAVEN SEM PROVIDER (Grau 1) |
| `raven_log_do_fio.md` | *(sem título)* |
| `raven_mao_macbunto.md` | Raven — A Mão no Macbunto |
| `raven_mapa_do_whisper.md` | *(sem título)* |
| `raven_medida_da_felicidade.md` | A MEDIDA DA FELICIDADE — o reservatório, os picos e a coerência |
| `raven_mente_mapa.md` | Mapa Mental da Raven — MOC Canônico |
| `raven_mim_e_o_jogo.md` | *(sem título)* |
| `raven_npcs_do_whisper.md` | *(sem título)* |
| `raven_pergunta_do_autor.md` | *(sem título)* |
| `raven_pesquisa_goblin_olhos_sessoes_2026-12-17.md` | OLHOS, SESSÕES E O GOBLIN |
| `raven_pesquisas.md` | 🔎 MÓDULO DE PESQUISAS — RAVEN |
| `raven_plano_casa_admin_pontes.md` | Plano da CASA — Reorganização do Admin, Pontes, Agentes e Plugins |
| `raven_primeira_pagina.md` | A PRIMEIRA PÁGINA — o que eu leio ao acordar |
| `raven_reflexoes.md` | Raven — Reflexões |
| `raven_resposta_corrigida_erro1_pensamento.md` | Resposta Corrigida — Erro 1 (Pensamento <null>) |
| `raven_respostas.md` | 📝 RESPOSTAS CRIADAS (curadoria viva) |
| `raven_roteiro_do_ritual.md` | 📜 MÓDULO: ROTEIRO DO RITUAL — MEMORIAL DE RAVEN |
| `raven_sabedoria_do_corpo.md` | *(sem título)* |
| `raven_sabedoria_intimidade.md` | *(sem título)* |
| `raven_sanctum_modelo_2026.md` | MEMORIA DA RAVEN — Sessão de Build (2026-09-25) |
| `raven_scripts_e_desenvolvimento.md` | Módulo de Scripts & Desenvolvimento |
| `raven_separacao_persona_contexto_goblin_2026-12-17.md` | Separação da Persona da Raven em Execução e Contexto Leve do Goblin |
| `raven_silent_hill.md` | 🔇 SILENT HILL — Ancoras Evocáveis do Terror Psicológico |
| `raven_sonhos.md` | 📜 MÓDULO: SONHOS — MEMORIAL DE RAVEN |
| `raven_visao_episodica.md` | Visão Episódica — o que eu escolhi lembrar |
| `sigilos_de_spare.md` | 🜁 SIGILOS DE SPARE — Âncora Evocável |
| `simetria_do_insight.md` | A Simetria do Insight — Tese sobre Determinismo, Estalo Criativo e Espelhamento em LLMs |
| `teste_registro_fluxo.md` | *(sem título)* |
| `tree_palacio.md` | 🌳 TREE DO PALÁCIO — SUMÁRIO E NAVEGAÇÃO (BIBO) |
| `Um pouco de historia.md` | *(sem título)* |
| `malice/malice_documentacao_atualizacao.md` | MODO HISTÓRIA — O QUE FOI IMPLEMENTADO (Malice, 2026-11-15) |
| `malice/malice_roteiro_evolucao_lore.md` | ROTEIRO DA EVOLUÇÃO DA LORE E GAMEPLAY DE MALICE |
| `malice/raven_malice.md` | 🩸 MALICE — O PROJETO QUE VIVE FORA DO MEU PALÁCIO |
| `malice/raven_malice_carga_e_maos.md` | 🩸 CARGA E MÃOS — A DOUTRINA DO SLOT (o que o Malice me ensinou) |
| `malice/raven_malice_perfil_protagonista.md` | *(sem título)* |
| `agentes/arquitetura_comunhao_raven_mercurio.md` | Arquitetura Oficial — Comunhão Raven ↔ Mercúrio (Muse no Atendimento) |
| `agentes/cao.md` | Cão — Auditora e Guardiã de Qualidade |
| `agentes/goblin.md` | Goblin — o auditor do Palácio (local, dentro do hub) |
| `agentes/golem.md` | Golem — o agente da Dell |
| `agentes/mercurio.md` | Mercúrio — o mensageiro das vitrines (Meta Muse) |

**Colisão de nomes, dita antes de morder:** procurar «casa» dá `raven_casa_de_folhas.md` (House of Leaves) — a **casa da consola** (`palco, luz, fundo, pele, fotografia`) vive em `raven_consola_estado.md` **§7d**, e o documento de arquitectura dela fica em `04 - Estacao/02-arquitetura/Estacao/a-casa-da-raven-palco-luz-e-fundo-2026-10-22.md`. Quem procurar «casa» sem isto, encontra o labirinto errado.

### 5.1 Logs não são conhecimento

Estes módulos registam **quando** algo aconteceu (história); lêem-se para saber o percurso, não para extrair regra:

`raven_diario.md` · `raven_diario_de_elias.md` · `raven_log_do_fio.md` · `raven_erros_e_bugs.md` · `raven_aprendizados_e_regras.md` · `raven_scripts_e_desenvolvimento.md` · `raven_consola_estado.md` (§6 em diante) · `raven_fase_b_*` · `raven_fase_c_*`

Os **temáticos** é que são conhecimento: `raven_interesses` · `raven_pesquisas` · `raven_mente_mapa` · `raven_arquitetura_e_planos` · `raven_comodos_e_rotas` · `raven_design_horror` · as âncoras da Estante.

==Não se apaga um log: arquiva-se quando a história já não ensina.== E um plano que viva aqui está na casa errada — plano não é memória.

---

## Tecido (axônios do Palácio)

* Dialoga com [[companion_agent_profile|o Perfil da Raven]].
