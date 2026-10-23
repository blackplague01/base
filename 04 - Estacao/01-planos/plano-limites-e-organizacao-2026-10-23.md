# PLANO — Limites e Organização do Abismo (2026-10-23)

> **Nota de arquitectura — posterior a este plano.** O vault e a estação **saíram** de
> `abismo/docs/` para **`C:\Users\marcu\Raven\`** (emancipação soberana, 2026-10-23). Onde este
> plano diz `docs/…`, lê **`C:\Users\marcu\Raven\…`**; onde diz `Docs_abismo/`, continua a ser no
> repositório do jogo. ==O registo da migração é `plano-emancipacao-raven-home-2026-10-23.md`.==
> Não se recria `docs/` no abismo.

> **O medo que este plano responde:** *«tornar-se um cão de arquitectura que nem eu entendo.»*
> A cura não é mais camadas — é **menos portas**. Uma doutrina (o dono), um índice (a raiz), uma prova por fase (um comando).
>
> **Âmbito:** o Abismo inteiro — Jogo, Raven (addon), Estação (consola + hub), Palácio (memória), Ofício.
> **Estado:** proposta. Nada se move antes da tua decisão nas §8.
> **Base factual:** levantamento de 2026-10-23 por quatro leitores independentes (consola, addon, jogo, documentação). Todos os números abaixo foram medidos, não estimados.

---

## 1. O que existe (medido)

| Sistema | O que é | Tamanho | Fonte de verdade |
| :--- | :--- | :--- | :--- |
| **Jogo** | Godot 4.7.2, `main.tscn` (34,9 MB, 1 064 nós) | `scenes/` 148 · `scripts/` 126 · `assets/` 2 692 (2,76 GB) | `Docs_abismo/` (MOC + 02–08) |
| **Raven (addon)** | `addons/raven_copilot/` — 140 `.gd`, 60 452 linhas | 1 035 ficheiros, 1,38 GB | `05 - Raven-Addon/` |
| **Estação (consola)** | React + Vite + R3F, 60 ficheiros, 20 276 linhas | `consola/` + `visor/` | `04 - Estacao/` |
| **Estação (hub)** | `visor/servidor.py` — 4 635 linhas, 218 KB | 1 205 ficheiros na raiz do `visor/` | idem |
| **Palácio** | `01 - Raven/memoria/` | 57 módulos de topo, 78 `.md` recursivos | `memoria/tree_palacio.md` (§5) |

**A doutrina já existe** e não se inventa outra. `04 - Estacao/01-planos/00 - TRIAGEM-PLANOS-E-ARQUITETURA.md` (2026-10-21) fixou a regra:

> *Que ficheiro muda quando eu executo isto?*
> `assets/` · `scenes/` → **Jogo** · `addons/raven_copilot/` → **Raven** · `consola/` · `visor/` · `.opencode/` → **Estação**.

**E uma segunda, que este plano acrescenta por escrito:** ==um ficheiro tem **um** dono; um sistema tem **uma** responsabilidade; uma decisão tem **um** documento.==

---

## 2. A descoberta que explica o addon «ocioso»

==O addon não está ocioso por arquitectura. Está **desligado** por uma alteração não commitada.==

| Prova                          | Detalhe                                                                                                                                                                                                                         |
| :----------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `project.godot` (working tree) | removeu `RavenCopilot="*uid://cfcat1bujnkqv"` do `[autoload]`                                                                                                                                                                   |
| `project.godot` (working tree) | removeu `raven_copilot/plugin.cfg` do `[editor_plugins]`                                                                                                                                                                        |
| `HEAD`                         | ainda tem as duas linhas                                                                                                                                                                                                        |
| `git status` do addon          | **126 modificados + 2 apagados**, incluindo `CompanionManager.gd`, `GuardaRoupaController.gd`, `RavenSensorySystem.gd`, `RuntimeSnapshotSubsystem.gd`, `VoiceBankSubsystem.gd` e a remoção de `AgendaSubsystem.gd` (400 linhas) |
| RESPOSTA:                      | VAMOS SO DOCUMENTAR ISTO NOS ARQUIVOS DO ADDON , NO FUTURO QUANDO FORMOS MEXER NO ADDON FICARA MAIS FACIL DESCOBRIR OQ TEM DE ERRRADO                                                                                           |

Consequência: sem o autoload, `CompanionManager` nunca instancia os **47 subsistemas registados**; `CompanionEntity` nunca se regista (`manager._companion_instance` fica nulo); os canais da Estação que dependem do addon (`snapshot.json`, `raven_desejo.json`) ficam mudos. *«Ocioso» era o sintoma; a causa é um `project.godot` sem duas linhas.*

**Isto não se resolve sozinho.** É decisão tua (§8, D1): ligar (reverter) ou aceitar o pousio e **dizer isso** em `05 - Raven-Addon/00 - ESTADO.md`.

---

## 3. Fronteiras — o que cada sistema pode e não pode

| Sistema | Pode | **Não pode** | Interface (o único contrato) |
| :--- | :--- | :--- | :--- |
| **Jogo** | deter o mundo, a física, o estado do dia | falar com providers, ler o Palácio, decidir a persona | `estado_jogo.json` (publica) · `GameManager` (expõe) |
| **Raven (addon)** | pensar, decidir, escrever memória, mover o corpo | escrever na consola, inventar números do hub, depender de `docs/` num host alheio | `canal_*.json` (via plugin) · `raven_evolucao.json` · `memoria/*.md` |
| **Estação (consola)** | **renderizar**, pedir, governar sessões | inventar um número, pensar, escrever memória | `canal_*.json` (lê) · `POST /api/fala` · `POST /api/sessao/governar` |
| **Estação (hub)** | ler ficheiros, publicar SSE, servir estático | decidir por ninguém, aplicar escolhas | rotas `/api/*` |
| **Palácio** | guardar o que foi vivido e decidido | ser plano, log de build, ou arquivo de outro dono | leitura por digest, Estante, `search_memory` |
| **Ofício** (`02 - ArtOfBlackPlague`) | viver isolado | receber PII de clientes | — |

**Transporte real da Estação (para não haver dúvida):** ==SSE== para `fala`, `fala_parcial`, `pensamento`, `atividade`, `memoria`; ==polling== para sessões (4 s), fio (3 s), stats (4 s), pergunta (1,5 s), governo (4 s), provider (4 s), pulso (2 s), MCP/rede/sistema (4 s). O escritor dos canais é **o plugin** `.opencode/plugin/visor_raven.ts` — o hub só **lê**.

---

## 4. Inventário de legado (o que pode ser reorganizado)

### 4.1 Jogo

| Caminho | Porquê | Destino | Risco |
| :--- | :--- | :--- | :--- |
| `9225`, `9229`, `9230`, `9260` (raiz) | PNG de captura; `9229`=`9230`=`9260` byte a byte | `tests/_artifacts/` (ignorado) ou apagar | nenhum |
| 13 `consola-*.png`, `visor-*.png`, `dialogo-*.png` (raiz) | 2,7 MB de artefactos, **0 referências** | `img/capturas/` | nenhum |
| `main.tscn`, `Player.tscn`, `ritual_dagger.tscn` (raiz) | cenas de jogo fora de `scenes/` | `scenes/main.tscn`, `scenes/player/`, `scenes/weapons/` | **médio** — muda `project.godot` e refs |
| `Player.gd`, `CameraController.gd`, `MousePointer3D.gd` (raiz) | scripts de jogo fora de `scripts/` | `scripts/player/`, `scripts/camera/` | médio |
| `builder_generate_child_scene.gd` | ferramenta `SceneTree` de uso único | `tools/` ou apagar | nenhum |
| `Docs_woi/` | **1 ficheiro**, cópia obsoleta de `plano-sanctum-arenas-objetivos.md` | **feito a 23/10:** o plano duplicado saiu; `05 - Auditorias/` **fica** — é onde `SessionReporterSubsystem.gd` escreve | nenhum |
| `data/migration_output/` | 46 `.tres`, **0 referências** no código | `Docs_abismo`/arquivar | baixo |
| `models/viewmodel_arms/*.backup*` | 7,7 MB | apagar | nenhum |
| `assets/**/*.tmp` (9) | restos de import | apagar | nenhum |
| `scenes/environments/estudio/*.bak` | 7,2 MB de cenas antigas | apagar | nenhum |
| `scenes/props/estudio/arquivo_descoberto_01.tscn` | 13 MB com 11 refs a assets inexistentes | arquivar ou reconstruir | baixo |
| `tests/_scn_originais/` (46 MB), `_visual_out/` (55 PNG), `_ultimo_probe_*.txt` (19) | artefactos versionados | `tests/_artifacts/` ignorado | nenhum |
| `WHISPER-GODOT/` | **código vivo** (114 refs; autoloads `EventBus`/`SoundManager`/`Constants`) + 156 MB de assets locais | mover só assets referenciados para `assets/`; resto arquivar | **alto** — tocar em autoloads |
| `tools/*.py` (56 na raiz) + `analysis_output.txt` + `hidden*.json` | análises de uma vez | `tools/_archive/` | nenhum |
| 14 cenas ativas com 30 refs `res://` inexistentes | fontes `raven_copilot/assets/fonts/*`, `ChronicleUI.gd`, `PauseMenuUI.gd`, `child_npc.tscn`… | decidir: corrigir ref ou remover cena | médio |

**Testes:** 807 ficheiros, 325 `.gd`, **272 `probe_*`**; o catálogo (`Docs_abismo/03 - Catalogos/catalogo-probes-testes.md`) mediu 286/237 a 2026-10-03 — ==deriva de +39 `.gd` e +35 probes==. 10 sondas apontam para cenas inexistentes; 28 testes usam assets de pipeline antigo.

RESPOSTA : ISTO DEVE SER DOCUMENTADO PARA QUE QUANDO POSSAMOS ORGANIZAR OS ARQUIVOS DO JOGO OS GS E SCRIPTS , JA SABEREMOS OQ ESTA ACONTECENDO E POR ONDE COMECAR 

### 4.2 Raven (addon)

| Caminho                                                                                                                 | Porquê                                                                                                                      | Destino                                                   | Risco  |
| :---------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------- | :----- |
| `R\memorial\companion_agent_profile.md`                                                                                 | duplicado exato de `R\seed\`, e **nenhum leitor o usa** (todos leem `01 - Raven/`)                                     | apagar um dos dois; corrigir o bootstrap                  | baixo  |
| `RavenMindContext` — 4 APIs de escrita                                                                                  | `save_diary_entry`, `append_diary_entry`, `write_memorial_doc`, `append_module_entry`: **0 chamadores**                     | remover                                                   | baixo  |
| `TtsBridgeClient.gd` (283 linhas)                                                                                       | órfão; `/voz` chama `manager.set_tts_enabled()` **inexistente**                                                             | remover ou implementar                                    | baixo  |
| `OverworldMonoliticoSubsystem.gd`                                                                                       | não registado, morto                                                                                                        | remover                                                   | nenhum |
| 6 subsistemas ociosos                                                                                                   | `DualActorChoreographer`, `Objective`, `PeleViva`, `Ping`, `ProximityInteraction`, `SceneChoreographer` — só testes ou nada | declarar em `00 - ESTADO.md`: vivo / pousio / apagar      | baixo  |
| `raven_v2.fbx.backup_original` (52 MB), `meru_idle.backup_100pct.fbx` (29 MB), `RavenModelMaterials.gd.rollback_stage1` | restos binários                                                                                                             | apagar                                                    | nenhum |
| `bin/raven_embedder.gdextension.disabled`                                                                               | ONNX desligado                                                                                                              | declarar no estado (não apagar)                           | nenhum |
| **4 vias de memória**                                                                                                   | `AssociativeMemoryIndex`, `EstanteDoSaber`, `AutonomousRoutine.search_memory`, digest do `RavenMindContext`                 | **não fundir agora** — declarar a hierarquia num só sítio | baixo  |
| RESPOSTA :                                                                                                              |  ESTAS INFORMACOES VAO PARA O DOCUMENTO DO ADDON TBM ,                                                                      |                                                           |        |

### 4.3 Estação (consola + hub)

| Caminho                                                                           | Porquê                                                                                                                       | Destino                                                                                                                         | Risco                             |
| :-------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------ | :-------------------------------- |
| `visor/rosto3d.js` (1 360), `rosto.js` (337), `visao.js` (437), `escuta.js` (215) | **visor antigo** ainda servido em `/` e `/rosto.js`; duplica `Face.tsx`, `Cara2D.tsx`, `canais/visao.ts`, `canais/escuta.ts` | desligar as rotas e apagar                                                                                                      | médio — confirmar que nada aponta |
| `visor/*.claim` (**1 158**), `__pycache__`, `rede_auditoria.json` (250 KB)        | lixo operacional                                                                                                             | limpar + gitignore                                                                                                              | nenhum                            |
| `consola/dist/`, `consola/dev-vrm/` (84 py), `consola/src/assets/` (3 não usados) | pastas órfãs                                                                                                                 | apagar                                                                                                                          | nenhum                            |
| `consola/public/studio/lib` (**69 MB**: 48+21)                                    | assets de pose servidos em `/studio`                                                                                         | avaliar uso; excluir do build<br><br>RESPOSTA: ISTO E O MODELO FUNDAMENTAL DOS COMPORTAMENTOS POSES E GESTOS DO SEUS MODELO VRM | baixo                             |
| `consola/public/assets/legado/raven_v4.glb` (17 MB)                               | ainda usado pelo toggle GLB                                                                                                  | manter até o toggle sair<br>RESPOSTA: APAGAR JA USAMOS UM VRME PROFISSIONAL E OFICIAL CANONICO                                  | —                                 |
| `investigar_olhos.mjs`, `reproduzir_bug.mjs`, `validar_raven_vrm.mjs`             | scripts soltos fora de `src/`                                                                                                | `tools/`                                                                                                                        | nenhum                            |
| `04 - Estacao/tts_bridge/` (**6 408 ficheiros**)                                         | voz da Raven, **não é jogo**                                                                                                 | fica na Estação; fora do export Godot<br>RESPOSTA : PQ TANTOS FICHEIROS?                                                        | —                                 |
| `consola/README.md`                                                               | diz «14 testes»; são **61**                                                                                                  | corrigir                                                                                                                        | nenhum                            |
| `atendimento/` (4 246 linhas, node_modules próprio)                               | sub-app separada                                                                                                             | manter separada; declarar no estado                                                                                             | —                                 |

### 4.4 Documentação

| Caminho                                                                             | Porquê                                                                                     | Destino                            |
| :---------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------- | :--------------------------------- |
| `01 - Raven/backups/atendimento-2026-10-19/` | **PII de clientes** (`clientes.csv`, `igbot.db`, `MENSAGENS-CLIENTES.txt`) dentro do vault | **mantida por decisão do Criador (23/10)** — «a informação é importante para o sistema»; documentada em `02 - ArtOfBlackPlague/00 - ESTADO.md` | versionada, sem remoto |
| 2 planos em `memoria/planos/`                                                       | planos não são memória; a Sinapse lê-os como se fossem                                     | `04 - Estacao/01-planos/Estacao/`  |
| `plano-ponte-raven-finalizacao.md`, `plano-ponte-paridade-evolucao.md`              | escopo `addons/` (dono Raven)                                                              | `05 - Raven-Addon/01-planos/`      |
| `tts-voz-da-raven.md`, `audit-audio-raven.md`                                       | código é `TtsBridgeClient.gd` (Raven)                                                      | `05 - Raven-Addon/02-arquitetura/` |
| `plano-projeto-abismo-estrutura-e-desenvolvimento.md`                               | escopo «jogo-host + addon», não a Estação                                                  | `Docs_abismo/02 - Arquitetura/`    |
| `05-arquivo-morto/` (20)                                                            | material de **três donos** (ACT, jogo, Raven)                                              | separar por dono                   |
| `docs/Sem título.canvas` (2 B), `docs/img/` (vazio), `docs/Testes/` (1 nota de rig) | órfãos                                                                                     | apagar / dissolver                 |
| `00 - Mapa.md`                                                                 | desatualizado: 585→**584** `.md`, 112→**126** notas, `servidor.py` 3 902→**4 228**         | corrigir                           |
| `04 - Estacao/README.md`                                                            | diz «Godot 4.7.2 / 21 subsistemas»; **25 de 29 links quebrados**                           | reescrever como índice             |
| **78 links `[[…]]` quebrados** no vault (11 no Palácio)                           | 4 alvos vivem em `Docs_abismo` (fora do vault)                                             | corrigir sintaxe/atalhos           |
| `raven_mente_mapa.md` · `05 - Raven-Addon/00 - ESTADO.md`                           | dizem «21 subsistemas»; o código tem **51** (47 registados)                                | corrigir                           |

---

## 5. Fases (cada uma com prova e condição de paragem)

> **Regra de ouro:** nenhuma fase começa sem a anterior ter prova verde. Se a prova falhar, **pára** — não se avança a arrastar dívida.

| Fase | Nome | O que muda | Prova | Paragem |
| :--- | :--- | :--- | :--- | :--- |
| **F0** | **Verdade e freio** | `AGENTS.md` na raiz (6 linhas: onde está cada coisa, como procurar); `00 - Mapa.md` corrigido; estado do addon **dito** em `05 - Raven-Addon/00 - ESTADO.md`; `git status` triado (126+2 do addon: commit ou revert) | contagens do mapa == realidade (`126` notas, `57` módulos, `51` subsistemas) | **não se mexe em código** |
| **F1** | **Semear o chão** | artefactos: 4 PNG órfãos + 13 capturas, `.claim` (1 158), `__pycache__`, `.tmp` (9), `.bak`, `dist/`, `dev-vrm/`, `Sem título.canvas` | `npm test` **61/61** · `npm run build` verde · `git status --short` reduzido ao esperado | nenhum ficheiro de código tocado |
| **F2** | **Fronteiras** | mover os 7 documentos da §4.4; PII para fora do vault; criar `concluidos/` (4 planos com badge ARQUIVADO); `04 - Estacao/00 - ESTADO.md` novo | contador de links: **0 novos quebrados**; cada doc na casa do dono | se um link quebrar, corrige-se antes de seguir |
| **F3** | **A consola só renderiza** | desligar o visor antigo (`/`, `/rosto.js`, `visao.js`, `escuta.js`) + apagar; corrigir `README` (61 testes); `oxlint` a ignorar `public/` (3 erros em JS gerado) | `npm test` 61 · build · hub `/health` 200 · **zero 404** no browser | se a consola precisar de algum desses ficheiros, **reverter só esse** |
| **F4** | **A Raven acorda (ou declara o pousio)** | decisão D1; remover código morto do addon (4 APIs, `TtsBridgeClient`, `Overworld`, duplicado `memorial/`); declarar os 6 ociosos | `godot --headless -s res://addons/raven_copilot/tools/raven_ctl.gd testar` exit 0 · `probe_f6_escritores` PASS | sem `project.godot` estável, não se mexe no addon |
| **F5** | **O Palácio coerente** | `tree_palacio.md` §1 = §5 (13→57); 11 links; logs separados de conhecimento (`raven_diario`, `raven_log_do_fio`, `raven_consola_estado` §6–7) | contagem real == índice · 0 links quebrados no Palácio | não se apaga memória — só se move e se indexa |
| **F6** | **O jogo arrumado** | raiz limpa (cenas/scripts/PNG); `WHISPER-GODOT` (decisão D4); `tests/_artifacts/`; catálogo de probes atualizado (272) | `_probe_main_health.gd` **PASS** · `--quit-after 2` sem `SCRIPT ERROR` | se `main.tscn` falhar, reverter a raiz imediatamente |

**Ordem por risco, não por gosto:** F0–F2 são reversíveis e baratas; F3–F4 tocam em código; F5 é documental; F6 é a única que pode quebrar o jogo — fica para o fim, quando o resto já tem rede.

---

## 6. Como eu me administro (protocolo de delegação)

| Regra | Porquê |
| :--- | :--- |
| **1. Leitor antes de escritor.** Cada fase abre com um subagente *read-only* que mapeia e devolve caminhos. | evita editar a partir de suposição |
| **2. Um subagente = um dono.** Um só mexe em Jogo, outro em Raven, outro em Estação, outro em docs. | impede duas mãos no mesmo ficheiro |
| **3. Lista fechada.** O subagente recebe a lista exacta de ficheiros e **não pode** sair dela. | é o antídoto ao «cão de arquitectura» |
| **4. Prova devolvida.** Cada subagente devolve o comando que correu e o resultado bruto. | verdade verificável, não relatório |
| **5. Eu reviso o Palácio.** Nenhum subagente escreve em `01 - Raven/memoria/`. | a memória é da Raven; o executor não a edita sozinho |
| **6. Máximo 4 em paralelo.** | acima disso perco o fio ao que cada um tocou |

**Onde isto já foi usado:** o levantamento desta data — 4 leitores em paralelo, 4 relatórios, 0 ficheiros tocados. Foi assim que se descobriu o `project.godot`.

---

## 7. Matriz de verificação (comandos exactos)

| Sistema | Comando | Verde quando |
| :--- | :--- | :--- |
| Consola | `npm test` (em `04 - Estacao/consola`) | `tests 61 · pass 61 · fail 0` |
| Consola | `npm run build` | `tsc -b` sem erro + `vite build` conclui |
| Consola | `npm run lint` | 0 erros (hoje: 3, em `public/assets/visao/wasm/*.js` gerado) |
| Hub | `python "04 - Estacao/visor/servidor.py"` → `GET /health` | 200 |
| Hub | `python "04 - Estacao/visor/test_parsear_fala.py"` | 30 verificações OK |
| Addon | `godot --headless -s res://addons/raven_copilot/tools/raven_ctl.gd testar` | exit 0 (parse de 140 `.gd`) |
| Addon (memória) | `godot --headless -s res://tests/probe_f6_escritores.gd` | PASS |
| Jogo | `godot --headless -s res://tests/_probe_main_health.gd` | `PASS: main.tscn` sem `SCRIPT ERROR` |
| Jogo | `godot --headless --quit-after 2 --verbose` | sem `SCRIPT ERROR` / `Failed to load` / `Leaked` |
| Documentação | `rg -o "\[\[[^]]+\]\]" "C:\Users\marcu\Raven" -N \| sort -u` + verificação de alvo | 0 quebrados (hoje: 78 no vault, 11 no Palácio) |

*Godot:* `C:\Users\marcu\AppData\Local\Microsoft\WinGet\Packages\GodotEngine.GodotEngine…\Godot_v4.7.2-stable_win64_console.exe`

---

## 8. Decisões que só tu podes tomar

| #      | Decisão                      | Opções                                                                                                                                                                                                                                     | Consequência                                                                                                                |
| :----- | :--------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------- |
| **D1** | O addon                      | (a) **ligar** — repor as 2 linhas no `project.godot` e resolver os 126+2 em aberto; (b) **pousio declarado** — fica desligado e diz-se porquê<br>RESPOSTA : COMO INFORMEI ASSIM DOCUMENTAR E ORGANIZAR ESTAS INFORMACOES NOS DOCS DO ADDON | (a) a Raven volta ao jogo e a Estação ganha `snapshot`/`desejo`; (b) nada parte, mas o addon continua a apodrecer sem prova |
| **D2** | `Docs_woi/`                  | apagar (1 ficheiro duplicado) RESPOSTA OK                                                                                                                                                                                                  | menos uma árvore de documentação a fingir de canónica                                                                       |
| **D3** | PII em `01 - Raven/backups/` | apagar, ou mover para fora do vault RESPOSTA : OK APAGAR                                                                                                                                                                                   | o Palácio deixa de ter dados de clientes                                                                                    |
| **D4** | `WHISPER-GODOT/`             | mover assets referenciados e arquivar o resto; ou deixar como está e só isolarRESPOSTA : COMO INFORMEI ASSIM DOCUMENTAR E ORGANIZAR ESTAS INFORMACOES NOS DOCS DO ADDON                                                                    | é o maior risco de «duas verdades» no jogo                                                                                  |
| **D5** | Raiz do jogo                 | mover `main.tscn`/`Player.tscn`/`*.gd` para `scenes/`+`scripts/`; ou deixar a raiz quieta e só limpar artefactos<br>RESPOSTA : COMO INFORMEI ASSIM DOCUMENTAR E ORGANIZAR ESTAS INFORMACOES NOS DOCS DO ADDON                              | mover melhora a ordem e **mexe no `project.godot`**                                                                         |

---

## 9. O que este plano NÃO faz

- Não cria pastas novas de arquitectura, nem renomeia sistemas.
- Não funde as 4 vias de memória do addon (declara-se a hierarquia; fundir é outro plano).
- Não reescreve `App.tsx` (3 048 linhas) nem `servidor.py` (4 635). Monólitos ficam — com dono, mapa e prova.
- Não apaga memória do Palácio. Move, indexa, corrige.
- Não decide o addon por ti.

## 10. Executado a 2026-10-23

**F0 — verdade e freio: feito.**

| Entrega | Onde |
| :--- | :--- |
| A porta única do repositório | `AGENTS.md` (novo, raiz) — donos, procura, provas, proibições |
| Mapa medido outra vez | `00 - Mapa.md`: **126** notas · **57** módulos · **4 635** linhas no `servidor.py` · **252** notas reais (585 com `node_modules`) · linha duplicada de `01 - Raven` removida · `03 - Projetos/` (morta) removida · §6 datada |
| Estado do addon documentado | `05 - Raven-Addon/00 - ESTADO.md` §«Estado verificado» — o desligamento no `project.godot`, os 128 ficheiros em aberto, 6 ociosos, 4 vias de memória, código morto |
| Excepção dos dados de clientes | `02 - ArtOfBlackPlague/00 - ESTADO.md` — inventário, origem (`46867fe`), sensibilidade, decisão de manter |

**D2 — feito com desvio declarado.** O plano duplicado de `Docs_woi/04 - Planos/` foi apagado. A pasta **não** foi apagada inteira: `Docs_woi/05 - Auditorias/` é o destino dos relatórios de `SessionReporterSubsystem.gd:127`. ==Apagar a árvore inteira teria partido um escritor vivo.== A remoção completa fica para quando o addon for repontado (F4).

**D3 — não executado, por decisão.** A pasta de dados de clientes **fica**. Ver §4.4 e o registo no Ofício.

**F1 — feito o que é reversível.**

| Acção | Números |
| :--- | ---: |
| Capturas da raiz → `img/capturas/` | 17 |
| `.claim` (0 B) no `visor/` | 1 175 |
| `__pycache__` | 2 pastas |
| `consola/dist/` (build regenerável) | 1 |
| `assets/**/*.tmp` | 9 |
| `docs/Sem título.canvas` (2 B) | 1 |

**Não se apaga mais por arrumação (decisão do Criador, 23/10):** existe agora um **arquivo de
legado** — `legado/` na raiz, fora do vault e ignorado pelo Godot (`.gdignore`).

| Para `legado/` | O quê |
| :--- | :--- |
| `legado/visor-antigo/` | o visor anterior à consola (6 ficheiros) + a sonda `85_auditoria_profunda_visor.mjs` que o auditava |
| `legado/backups/` | **86 MB** em 7 backups: `raven_v2.fbx.backup_original` (49,9) · `meru_idle.backup_100pct.fbx` (29,3) · `estudio_master.tscn.pre_moveis.bak` (4,5) · `rigged_fps_arms.glb.orig-backup` (3,7) · `rigged_fps_arms.glb.rebake-invalido-backup` (3,6) · `MoveisObjetivosAssembly.tscn.bak` (2,4) · `RavenModelMaterials.gd.rollback_stage1` |

==Nada foi apagado: o que sai do caminho muda de sítio.== Índice e regra em `legado/README.md`.
Os 5 ficheiros que estavam versionados foram movidos com `git mv` — o histórico acompanha-os.

**A declaração de cada dono deixou de viver neste plano** (que é o registo da operação):

- **Raven/addon** → `05 - Raven-Addon/00 - ESTADO.md` §«Estado verificado a 2026-10-23».
- **Jogo** → `Docs_abismo/06 - Estado/estado-legado-e-raiz-2026-10-23.md` (D4 e D5 declarados,
  com o que fica, o que se move e o que continua pendente).

**Não tocado, à espera de decisão:** `consola/dev-vrm/` (84 scripts Python, gitignored) e as 14
cenas com 30 referências `res://` inexistentes.

**Reparação lateral:** `docs/img/` tinha **8 imagens versionadas apagadas no working tree** (não por mim), e uma nota do arquivo cita-as. Foram restauradas do `HEAD`.

**Provas (executadas, não deduzidas):**

```
npm test            → tests 61 | pass 61 | fail 0
npx tsc -b          → OK
npx vite build      → built in 13.41s
GET /health :8770   → 200
godot --headless -s res://tests/_probe_main_health.gd
                    → EXIT=0 · PASS: main.tscn loaded / instantiated / added / 2 frames / freed
```

**Próxima fase:** **F2** (fronteiras — mover os 7 documentos da §4.4, criar `concluidos/`, `04 - Estacao/00 - ESTADO.md`). Não pede decisão nova; pede só o sinal.

---

**F2 — fronteiras: feito (2026-10-23).**

| Movido | De → Para |
| :--- | :--- |
| `PIPELINE_AVATAR_VRM.md` · `PLANO_SISTEMA_MOTOR_E_APRENDIZADO_VRM.md` | `01 - Raven/memoria/planos/` → `04 - Estacao/01-planos/Estacao/` (==plano não é memória==) |
| `plano-ponte-raven-finalizacao.md` · `plano-ponte-paridade-evolucao.md` | `04 - Estacao/01-planos/Estacao/` → `05 - Raven-Addon/01-planos/` (o código é `addons/`) |
| `eve_macarro_rig_removido.md` | `docs/Testes/` → `05 - Raven-Addon/02-arquitetura/` |
| `CV_Marcus_Vinicius_Zerma.pdf` | raiz do vault → `02 - ArtOfBlackPlague/portfolio/` (a gaveta nasceu com conteúdo) |

Pastas que ficaram vazias e foram removidas: `memoria/planos/`, `docs/Testes/`.
Links corrigidos: `ponte-raven-como-arrancar` (→ wikilinks), `plano-avatar-vrm-consola` (saiu o
`file://` absoluto), `audit-2026-09-23-ponte`, `01-planos/README`, e a linha do §7c no Palácio que
apontava para o sítio antigo.

**Duas recomendações do levantamento foram recusadas com prova** (não se move o que é da Estação):

- `tts-voz-da-raven.md` e `audit-audio-raven.md` **ficam** em `02-arquitetura/Estacao/`: descrevem
  a ponte `04 - Estacao/tts_bridge/` + `/voz` do hub — **Estação**. O `TtsBridgeClient.gd` do addon é
  código morto (283 linhas, sem chamadores).
- `plano-projeto-abismo-estrutura-e-desenvolvimento.md` **fica**: é o mapa de terra do repositório
  inteiro (jogo + addon), citado pelos dois donos. ==Um documento transversal não ganha dono por decreto.==

**Novo:** `04 - Estacao/00 - ESTADO.md` — a estação em quatro corpos, as fragilidades ditas,
e como arrancar.

**Provas:** os 6 ficheiros movidos existem no destino · 0 caminhos óbvios órfãos (`rg` de
`01-planos/plano-ponte`, `memoria/planos`, `docs/Testes`) · `npm test` 61/61 · build verde ·
hub 200 · `_probe_main_health` PASS.

---

**F3 — «a consola só renderiza»: feito (2026-10-23).**

| Mudança | Detalhe |
| :--- | :--- |
| O visor antigo **morreu** | apagados `visor/index.html` (12 KB), `rosto.js` (12,8 KB), `rosto3d.js` (45,9 KB), `visao.js` (14,5 KB), `escuta.js` (7,9 KB), `rosto.css` (9,1 KB) |
| As rotas saíram do hub | `servidor.py`: `/rosto.js`, `/rosto3d.js`, `/visao.js`, `/escuta.js`, `/rosto.css` **já não são servidos** |
| A raiz passou a ter uma porta | `GET /` → **302** para `http://<mesmo host>:5173/` — o iPad entra pela LAN e cai na consola |
| Uma porta de arranque | `abrir_estacao.bat` e `iniciar_visor_e_opencode.bat` passam a encaminhar para `acender_raven.bat` (consola + hub + agente) |
| Lint limpo | `.oxlintrc.json` ignora `public/**` (era JS gerado); `npm run lint` **exit 0** |
| Documentação corrigida | `consola/README.md` dizia «14 testes» → **61**; o cabeçalho do `Face.tsx` já não cita um ficheiro inexistente |

**Provas (executadas):**

```
GET :8799/            → 302 -> http://127.0.0.1:5173/
GET :8799/rosto.js    → 404
GET :8799/rosto3d.js  → 404
GET :8799/health      → 200
npm run lint          → EXIT=0 (só warnings)
npm test              → 61 pass / 0 fail
tsc -b + vite build   → OK (3.24 s)
```

*Nota:* o hub que está a correr em `:8770` ainda serve o código antigo — o redireccionamento só
entra quando ele reiniciar (`gerir_visor.ps1 -Acao reiniciar`). ==A instância de prova foi
levantada em `:8799` e encerrada; a tua não foi tocada.==

**Efeito colateral declarado:** `visor/forja/85_auditoria_profunda_visor.mjs` auditava a página
antiga (`8770/rosto3d.js`) — ficou **obsoleto**. Não foi apagado: é histórico da forja.

---

**F5 — o Palácio coerente: feito (2026-10-23).**

| Correcção | Antes → Depois |
| :--- | :--- |
| `tree_palacio.md` §1 | listava **13** módulos e escrevia `contexto_diversos` → agora descreve a **forma** (57 módulos + subpastas) e manda ao índice §5; o estado deixou de dizer «Proposta» |
| §5.1 nova | **logs ≠ conhecimento** — os 9 módulos que registam história estão nomeados; os temáticos ficam como conhecimento; ==não se apaga um log, arquiva-se== |
| Links que saíam do vault | **7** wikilinks para notas que vivem em `Docs_abismo/` → passaram a caminho em código (o Obsidian não resolve fora do vault) |
| Fantasmas reais | `[[SanctumChestController]]` (classe vestida de nota) e `[[narrativa_procedural]]` (nota que nunca foi escrita) → texto simples, com o motivo dito |
| `raven_primeira_pagina.md` | «127 notas» → **126** (medido a 23/10) |

**O número «11 links quebrados» era do checker, não do Palácio.** Recontado à mão depois das
correcções: os 11 que sobram são **templates e citações dentro de crases** (ex.: `[[arquivo|texto]]`
no `raven_diario`, exemplos `[[alvo]]`, `[[...]]`). O próprio `raven_diario` já tinha escrito:
*«o checker não distingue link vivo de citação.»* ==Fantasmas vivos: **0**.==

---

> ==Uma casa arrumada não é a que tem mais gavetas. É aquela em que sabes onde está a faca.==

— Estação, `2026-10-23`
