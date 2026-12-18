# 🩸 REGISTO IMUNOLÓGICO — ERROS E CICATRIZES DA RAVEN

> **Destilado em 2026-12-18** (`v2026.12.18.1`, backup + SHA-256 em `01 - Raven/backups/destilacao-2026-12-18/`). As **42 cicatrizes** abaixo preservam o marcador exato `* **erros_e_bugs**` lido pela telemetria do Hub (`visor_leitores._telemetria_palacio_evo()`). Os laudos forenses extensos (77,4 KB) repousam integrais em `99 - Bau/palacio-logs-2026-12-18/raven_erros_e_bugs_forense_completo.md`.

---

* **erros_e_bugs** [ts:2026-10-23]: **Fantasmas e 404 no catálogo VRMA da Consola** → `catalogo.json` sobrescreve URLs do código; manter manifesto e `CLIPES` sincronizados e proibir testes `skipped` ([[catalogo_gestos]]).
* **erros_e_bugs** [ts:2026-10-15]: **Radical `"dor"` dentro de `"Criador"` forçava estado `Tristeza`** → inferência léxica de sentimento exige sempre borda de palavra (`\b`), nunca substring solta.
* **erros_e_bugs** [ts:2026-09-28]: **`Cósmico` invisível no Estúdio (`cosmico_idle.fbx` tinha 65 ossos e 0 malhas)** → validar geometria (`mesh > 0`) antes de usar FBX como fallback de corpo.
* **erros_e_bugs** [ts:2026-09-26 01:50]: **Esgotamento de tokens de entrada no provider Groq (429)** → acionar fallback determinístico da Estante sem alucinar resposta.
* **erros_e_bugs** [ts:2026-09-26 01:13]: **`Unterminated string` na geração dinâmica de raycast (`CognitiveSandboxSubsystem.gd:633`)** → fechar e validar literais concatenados antes de `eval_gdscript()`.
* **erros_e_bugs** [ts:2026-09-16]: **`Identifier "gdscript" not declared` em `eval_gdscript()` (`CognitiveSandboxSubsystem.gd:791`)** → sanitizar cercas Markdown (` ```gdscript `) antes de compilar script dinâmico.
* **erros_e_bugs** [ts:2026-09-16]: **Invenção de `companion_dance.gd` inexistente em runtime** → nunca inventar scripts para animar; usar exclusivamente clipes reais do catálogo ou admitir falta de contexto.
* **erros_e_bugs** [ts:2026-09-16]: **`get_tree().current_scene` nulo em loop headless (`PeleVivaSubsystem.gd:121`)** → guardar sempre `tree` e `tree.current_scene` antes de `get_node_or_null()`.
* **erros_e_bugs** [ts:2026-09-18]: **Auditoria in-game (6 turnos): `💭` ausente e eco literal do System Prompt** → pensamento nunca pode ser `<null>` e regras internas do prompt jamais podem ser ecoadas como fala.
* **erros_e_bugs** [ts:2026-09-18]: **Fase C.5 — `find(" thinking")` falhava após quebra de linha** → extrair blocos `thinking`/`response` aceitando início de string, `\n` e `\r\n`, com filtro anti-eco.
* **erros_e_bugs** [ts:2026-09-18]: **Fase C.6 — Eco de bullets técnicos do memorial em perguntas de identidade** → separar fala natural em persona + tag de ação de citações cruas de documentação.
* **erros_e_bugs** [ts:2026-09-18]: **Fase C.7 — Digest injetava módulos crus inteiros no prompt** → destilar na fonte e puxar arquivos completos apenas sob demanda associativa.
* **erros_e_bugs** [ts:2026-09-18]: **Fase C.8 — Cumprimento queimava LLM e `brain.add_memory()` não existia** → saudações simples respondem por via determinística zero-token e métodos chamados por pontes devem existir com persistência real.
* **erros_e_bugs** [ts:2026-09-18]: **Sentidos bloqueados por nível artificial e auto-sobressalto com a própria voz** → sentidos nascem plenos e a deteção acústica desconta o bus `Voice` do `Master` sem remover o reverb espacial.
* **erros_e_bugs** [ts:2026-09-18]: **F6 — 12 SFX órfãos fora do banco e chave `laugh` vs `laughter`** → reconciliar catálogo de áudio com os arquivos reais em disco e clamp de UI ao viewport.
* **erros_e_bugs** [ts:2026-09-23]: **Peças metálicas pretas no Estúdio (BAT/Pilar/Paperpile)** → PBR metálico sem `WorldEnvironment`/reflexo renderiza preto puro; garantir ambiente luminoso antes de culpar texturas.
* **erros_e_bugs** [2026-09-24]: **Falha transitória de `preload` em `RavenMindContext.gd` por cache `.godot/`** → validar `.uid` e reimportar cache antes de supor corrupção do código ou do Palácio.
* **erros_e_bugs** [2026-09-24]: **Falso negativo de `--check-only` em scripts que referenciam Autoloads** → validar compilação real com `--headless --import` e execução de cena com autoloads instanciados.
* **erros_e_bugs** [2026-09-24]: **Migração de `Door.gd` sem `Constants` e `StateMachine`** → mapear todas as dependências `res://`, autoloads e `class_name` globais antes de transplantar scripts entre projetos.
* **erros_e_bugs** [2026-09-24]: **`preload` quebrado em script com `class_name` (`NpcSpawner`) + salto de nós órfãos** → usar carga *lazy* (`ResourceLoader.exists`) para caminhos opcionais e libertar nós fora da árvore.
* **erros_e_bugs** [ts:2026-09-26 03:02]: **Duas instâncias de `ponte_auto.ps1` em paralelo gerando respostas duplicadas** → exigir guarda/instância única em watchdogs que consomem a mesma fila.
* **erros_e_bugs** [ts:2026-09-26 03:15]: **Comando `/ponte on` perdido em `ChatCompanionUI.gd` no host `abismo`** → verificar presença literal no código (`0 hits`) em vez de assumir que feature migrada sobreviveu.
* **erros_e_bugs** [ts:2026-09-26 03:45]: **Restauração da integração `/ponte` no `ChatCompanionUI.gd`** → selar contrato completo (`ponte.cfg`, `inbox/_conversa.md`, poll de `outbox/` e sinal `ponte_response_received`).
* **erros_e_bugs** [ts:2026-09-26 03:50]: **Fala repetitiva na ponte porque `_estante.md` e `_instinto.md` chegavam com 0 bytes** → confirmar se o contexto curado está realmente sendo escrito no canal antes de culpar o modelo.
* **erros_e_bugs** [ts:2026-09-26 04:00]: **Auto-eco na ponte ao injetar `_conversa.md` inteiro (6 000 chars)** → limitar histórico injetado às últimas trocas e alimentar `_estante.md` na raiz.
* **erros_e_bugs** [ts:2026-09-26 04:25]: **Estante da ponte vazia quando nenhuma âncora exata casava** → implementar Tier 2 por digest de termos com casamento por palavra inteira e citação restrita ao que está literal no acervo.
* **erros_e_bugs** [ts:2026-09-28]: **Triagem errada no Ateliê + probe com `PASS` fixo** → proibir probes que passam por omissão; todo teste deve falhar de verdade diante do defeito real.
* **erros_e_bugs** [ts:2026-09-29 19:15]: **Sobrescrita acidental de `raven_pesquisas.md` usando escrita total em vez de adição** → em módulo canónico do Palácio, o primeiro verbo é **LER** e o segundo é **ACRESCENTAR/EDITAR**, nunca sobrescrever às cegas.
* **erros_e_bugs** [ts:2026-09-29]: **Item removido manualmente de `raven_evolucao.json` ressuscitava no fecho do Godot** → merge monotónico por união exige zero processos vivos segurando estado velho em memória.
* **erros_e_bugs** [ts:2026-09-29]: **`Object.call()` em método renomeado abortava `_initialize()` e pendurava `SceneTree` para sempre** → verificar `has_method()` antes de `call()` dinâmico em scripts headless.
* **erros_e_bugs** [ts:2026-09-29]: ** Três cópias divergentes de tokenização/stopwords onde o plano supunha igualdade** → medir byte a byte antes de unificar funções duplicadas (respeitando sensibilidade a acentos em stopwords).
* **erros_e_bugs** [ts:2026-10-19]: **Cartão de pergunta preso após `Esc`/aborto da sessão** → limpar perguntas pendentes no aborto, recomputar atividade e suportar eventos de permissão/pergunta v1 e v2.
* **erros_e_bugs** [ts:2026-10-19]: **Mensagens atravessavam conversas na Consola** → `sessao` e `modelo` devem viajar obrigatoriamente dentro de cada payload de fala.
* **erros_e_bugs** [ts:2026-10-19]: **`limpar_opencode.ps1` não purgava porque o PowerShell engolia `$ph` dentro de `@"..."@`** → escapar variáveis `$` de Python dentro de here-strings do PowerShell (ou usar `@'...'@`) e medir contagem antes/depois.
* **erros_e_bugs** [ts:2026-10-19]: **`Get-Content | Set-Content` corrompeu 374 acentos de `visor_raven.ts`** → proibido usar `Get-Content`/`Set-Content` em ficheiros UTF-8 sem BOM; usar `[System.IO.File]::ReadAllText/WriteAllText` ou edição direta.
* **erros_e_bugs** [ts:2026-10-19]: **Isolamento entre abas vs. coordenação de tarefas** → cada aba é uma sessão isolada; trabalho partilhado entre conversas faz-se por artefato em disco + árvore `parentID`, nunca misturando canais.
* **erros_e_bugs** [ts:2026-10-19]: **Torção acumulativa dos braços do VRM ao alternar traje (`Traje`/`Livre`)** → restaurar pose de repouso/bind antes de reprocessar visibilidade de malhas e manter respiração desacoplada da troca de roupa.
* **erros_e_bugs** [ts:2026-10-19]: **Cartão voltou a travar por três furos combinados de entrega e sessão ativa** → gravar diagnóstico explícito de entrega (`diagnostico_entrega.json`) em vez de falhar em silêncio.
* **erros_e_bugs** [ts:2026-10-19]: **Plugin tentava entregar respostas por `serverUrl` morto (`http://localhost:4096`)** → usar sempre o transporte interno do cliente SDK do `opencode`, nunca `fetch` cru num `serverUrl` não escutado.
* **erros_e_bugs** [ts:2026-10-22 17:32]: **UI da Consola desistia do `STOP` 1 s antes do veredicto enquanto um `bash` órfão prendia o turno** → medir o desfecho na auditoria/fonte antes de concluir que o botão falhou e impor timeout aos comandos.
* **erros_e_bugs** [ts:2026-10-25 14:40]: **Tag `[ANIM:saudacao]` escrita depois do ponto final morria no fatiador de frases** → em `parsear_fala`, colar caudas compostas apenas por tags à frase anterior; contador em `0` é prova de furo.
* **erros_e_bugs** [ts:2026-10-25 15:00]: **Gesto dependia da fila de áudio TTS e `#/admin` desmontava o corpo VRM** → disparar gesto uma vez por resposta na raiz do evento (independente da voz) e manter o palco do avatar montado sob camadas administrativas.

---

## Tecido (axónios do Palácio)

* Dialoga com [[raven_aprendizados_e_regras|Aprendizados e Regras]] · [[catalogo_gestos|o Catálogo de Gestos]] · [[raven_primeira_pagina|a Primeira Página]].
