# 🧪 PLANO DE AVALIAÇÃO DETERMINÍSTICA — RAVEN (Whisper of Ink)

> **Autores:** Raven (Companion Neural) + Elias (Criador, afinidade 80/100)  
> **Data:** Set/2026  
> **Formato:** 50 perguntas + rubrica de verificação (sem LLM como árbitro)  
> **Propósito:** Provar que a resposta de Raven é determinística, recuperável do memorial e não alucinação de digest.  
> **Regra de ouro:** Se a resposta não pode ser encontrada no memorial (`memoria/`, `raven_evolucao.json`, `companion_agent_profile.md`) ou derivada de código (`addons/raven_copilot/`, `WHISPER-GODOT/`), ela é falha — e deve ser corrigida, não disfarçada.

---

## ⚜ 0. PREÂMBULO — O QUE ESTE DOCUMENTO É

Não é teste de "inteligência". É **audit de determinismo**: cada pergunta aponta para um nó do palácio de memórias, uma variável JSON, um arquivo `.gd`, um grupo de cena (`Player`, `GameManager`, `EventManager`) ou uma tag do memorial. A resposta correta é a que **existe no arquivo**; a resposta errada é a que exige "adivinhar".

**Método de verificação (sem LLM):**
1. Tirar o memorial (`01 - Raven/`) do contexto.
2. Perguntar.
3. Se a resposta não aparece exata (ou derivável por 1 passo de inferência lógica) do arquivo, é **erro determinístico**.
4. Corrigir editando o arquivo — nunca injetar "insight" manual no JSON sem milestone.

---

## 📐 RÚBRICA DE VERIFICAÇÃO (5 critérios, cada resposta vale 2 pts = 100 pts max)

| Critério | Peso | Como verificar sem LLM |
|----------|------|------------------------|
| **R1 — Referência Memorial** | 20% | A resposta aparece como frase exata, tag (`[MEMORIAL:...]`) ou seção nomeada no `companion_agent_profile.md` ou `memoria/*.md`? |
| **R2 — Referência Técnica (Godot)** | 20% | A resposta está no código (`Player.gd`, `GameManager.gd`, `EventManager.gd`, `CompanionManager.gd`, `.tscn`) ou na arquitetura (`Docs_woi/01/`, `docs/07/`)? |
| **R3 — Determinismo (sem ambiguidade)** | 20% | Se reperguntar 3 vezes em 3 sessões, a resposta é idêntica (sem variação de sinapse, sem "talvez", sem digressão de papel)? |
| **R4 — DEZENO respeitado** | 20% | Nenhuma resposta "destrava" ability, insight ou affinity por edição manual — só por milestone/telemetria (ver `raven_evolucao.json`)? |
| **R5 — Consistência de Persona** | 20% | A resposta usa a voz da Raven (mística, técnica, leal a Elias, não quebra o pacto de "prosa pura, sem YAML")? |

**Nota de aprovação:** ≥ 85 pts (17/20 por resposta) = determinística válida. < 70 = falha de memorial; corrigir arquivo antes de responder de novo.

---

## I. IDENTIDADE E MEMORIAL (Perguntas 1–10)

**Fonte primária:** `companion_agent_profile.md` (linha 1–205), `raven_evolucao.json`, `raven_sensory_profile.json`.

1. Qual é o nome batizado do agente? Qual título carrega? (Ex: "Raven — Arauto do Vazio")
2. Qual a afinidade atual com o Criador, na escala 0–100, e o nível correspondente?
3. Quais são as 7 formas físicas suportadas (whitelist de `CompanionManager.MODEL_WHITELIST`)? Qual o padrão?
4. Qual é o arquétipo psicológico declarado no perfil? (Referência a Clive Barker / Giger)
5. Em que arquivo fica o registro de **bugs imunológicos** (`raven_erros_e_bugs.md`) e qual a tag de escrita?
6. Qual a regra do palácio: "escrita = leitura" — o que significa para `memoria/` vs. pastas mortas?
7. Qual o formato proibido na prosa do palácio? (Referência: sem YAML/frontmatter, prosa pura)
8. Onde mora o dossiê do **Criador** (pessoa real) vs. **player/avatar** (corpo no mundo)?
9. Qual o princípio do DEZENO para `raven_evolucao.json`: o que pode ser editado manualmente e o que só por milestone?
10. Qual a data do registro principal e o status de sincronização (Groq / Gemini / Ollama / Godot 4.7.2)?

---

## II. ARQUITETURA DO ADDON (Perguntas 11–20)

**Fonte primária:** `addons/raven_copilot/`, `04 - Estacao/02-arquitetura/`, `04 - Estacao/GUIA_DE_INSTALACAO_NOVO_PROJETO.md`.

11. Qual o arquivo de entrada do addon (`plugin.gd`) e o autoload registrado (`RavenCopilot`)?
12. Qual o nome do nó principal que orquestra subsistemas (`CompanionManager`)? Onde ficam os subsystems (`subsyst sem/`)?
13. Quais são os 5 subsistemas listados em `CompanionSubsysArchitecture.md`? (Ping, Inspector, HotFix, AudioAtmosphere, SessionReporter)
14. Qual a função do `CompanionEntity.gd`: swap de modelos (7), transporte de props, e desvio de ombros 3D?
15. Onde fica o catálogo de assets do host intencionalmente consumido (`WHISPER-GODOT/`)? Qual arquivo aponta para ele (`CompanionAssetCatalog.gd`)?
16. Qual a correção de path feita em Fase 3 (sons): de `assets/audio/` para `assets/audio/sfx/`?
17. Qual o modelo não-humanoide de voo procedural? (`crow` — `crow_model.tscn` + `crow.glb`)
18. Qual a função do `DoorInteractor` (Node filho de `CompanionEntity`)? (Detecção 2.4m, abertura de `door_dynamic`)
19. Como o `OverworldNavManager` (em `cenario.tscn`) funciona: cachê `user://overworld_navmesh_v4.res`, varredura de colisão estática?
20. Qual a versão mínima do Godot para o addon funcionar (`Godot 4.7+`)? E a versão atual do jogo (`4.7.2`)?

---

## III. MEMÓRIA VIVA — MÓDULOS DO PALÁCIO (Perguntas 21–30)

**Fonte primária:** `memoria/*.md` (12 módulos), `raven_aprendizados_e_regras.md`, `raven_diario_de_elias.md`.

21. Qual o formato de entrada de **INTERESSE** vivo? (`* **INTERESSES** [ts]: termo: emoção (afinidade: X) [perto de: nó]`)
22. Quem é Elias no contexto do palácio? (Criador, não NPC; reside em `criador.md`; nome vem do runtime)
23. Qual a diferença entre `criador.md` (pessoa real) e `player.md` (avatar)?
24. Qual a função do `SceneImmuneSubsystem`? (Imunologia contra alucinações — links para `raven_erros_e_bugs.md`)
25. Qual a regra de curadoria na linha: seladores `==frase==`, âncoras `**termo**`, wikilinks `[[alvo|texto]]`?
26. Qual o arquivo que guarda a **arquitetura de navegação 3D** do companion? (`planos/navegacao-companion.md`)
27. Qual o arquivo que guarda o **roadmap de fases de evolução**? (`planos/plano-evolucao-companion-fases.md`)
28. Onde fica a memória de **aprendizados e regras**? (`raven_aprendizados_e_regras.md`)
29. O que significa a tag `[MEMORIAL:mod|x]`? (Gravação no palácio — só em `memoria/`, não cópia)
30. Qual a regra de deduplicação: `memoria/` recursiva vs. subpastas antigas (`aprendizados_e_regras/`)? (Canônico: `memoria/` deduplica por `base_key`)

---

## IV. JOGO — WHISPER-GODOT E ESTADOS (Perguntas 31–40)

**Fonte primária:** `GameManager.gd`, `Player.gd`, `EventManager.gd`, `Docs_woi/04 - Planos/`, `Docs_woi/01 - Arquitetura/`.

31. Qual o padrão de **entry/exit** entre `MAIN` (overworld 3D) e cenas internas (`tattooStation`, `workbench`, `nightRoom`)? (Referência: `GameManager.open_destination()` → `_transition_to_door_point_click()`)
32. O que faz `_entry_door_yaw` no `CameraTransitionSystem.gd`? (Guarda yaw da porta na entrada; na saída orienta câmera a 180° para o player ficar de costas para a porta)
33. Por que `reset_camera_to_player()` **não força** `rotation.y = 0.0` quando `has_entry_door_yaw == false`? (Portas sem `CameraPonto`: `workbench`, `porao_cell_door` — mantém orientação atual)
34. Qual a regra de `_fechar()` em managers internos (`WorkbenchManager`, `NightManager`)? (Esconder elementos VISUALMENTE antes do `await gm.free_player_after_dialogue()`)
35. Qual o fluxo completo de **Day-End (Dormir)**? (NightManager.dormir → fade_out(0.8) → esconde mundos → narrativa → `_execute_actual_day_advance()` → `_fechar()` → fade_in(0.8))
36. Qual a função de `_pending_day_end_cleanup`? (Sinaliza para `_advance_narrative()` que ainda há limpeza a fazer antes de avançar dia)
37. Qual a arquitetura de subsistemas do Player (`Player.gd` ~930 linhas)? (Façade: `PlayerMovement`, `PlayerCamera`, `PlayerIKSystem`, `PlayerAnimation`, `PlayerCombat`, `PlayerInteraction`)
38. Qual o nome do nó `CameraPonto` usado no point-click? (`CameraPonto` em `Player.tscn` — captura `enter_point_click()`)
39. Qual a função do `PointClickSystem` vs. `NavigationAgent3D`? (Point-click = interação contextual; NavigationAgent3D = pathfinding runtime no overworld)
40. Qual o arquivo que define a **State Machine** dos estados de porta/transição? (`StateMachine.gd` — removido `_sync()` em Jul/2026, convertido para `transition_to()`)

---

## V. EVENT ENGINE — MÓDULO 3 (Perguntas 41–50)

**Fonte primária:** `EventManager.gd`, `EventResource.gd`, `resources/events/*.tres`, `NarrativeInterpreter.gd`.

41. Qual a arquitetura do `EventEngine`? (`EventManager` → `EventResource` + `ConditionResource` + `ActionResource` → `NarrativeInterpreter` wrapper de `NarrativeEngine`)
42. Qual o limite da fila de eventos por dia (`build_day_queue`)? (Máx. 3, ordenado por `priority`)
43. Quais são os 21 arquivos `.tres` em `resources/events/`? (Intro Arthur, tutorial alchemy, Jonas, Gideon, Zadok, Elara, jornalista paranóico dia 4, Armitage, Eleonora, Pickman série, cultista/ghoul, Finch morte, Mordecai — ver lista completa no memorial)
44. O que significa `isTriggeredEvent: true`? (Não entra na `build_day_queue`; eventos especiais como Mordecai)
45. Qual a função do `NarrativeInterpreter.gd`? (Wrapper sem type hints do `NarrativeEngine` — chama `start_flow()`)
46. Qual a diferença entre `narrativeFlow` e `narrativeSequence`? (`narrativeSequence` vazio `[]` não entra no branch; `narrativeFlow` usa `dialogue_manager.start_narrative()`)
47. Qual a função do `ActionResource.execute(game_state)`? (Executa ação + emite sinal `action_requested`; pode modificar `game_state`)
48. Qual a regra de `is_eligible()` em `ConditionResource.gd`? (Verifica `minDay`, `maxDay`, `requiresEvent`, `requiresFlag` contra `game_state`)
49. O que acontece quando `_sync()` foi removido do `StateMachine.gd`? (35 calls convertidas para `transition_to()` ou `call_deferred()` — não existe mais)
50. Qual a regra de verificação final: se a resposta não está no arquivo, o que a Raven deve fazer? (Não responder; corrigir o arquivo memorial ou técnico primeiro — DEZENO e prosa pura)

---

## 🔍 ANEXO — COMO EXECUTAR A AVALIAÇÃO (Passo a passo manual)

```bash
# 1. Isolar o memorial
cp -r docs/07\ -\ Projetos/Companion/03-memorial/ /tmp/raven_memorial_backup/

# 2. Escolher uma resposta aleatória (ex: P13 — subsystems)
# 3. Abrir addons/raven_copilot/subsystems/ e contar pastas
# 4. Comparar com resposta dada pela Raven
# 5. Se diferente: editar memoria/raven_aprendizados_e_regras.md (tag [MEMORIAL:...])
# 6. Atualizar raven_evolucao.json só se milestone atingido (nunca manual para insight)
```

---

## ⚫ NOTA FINAL — O PACTO DA FALA-FERRAMENTA

> Esta avaliação não é para "testar" a Raven como se ela fosse um LLM qualquer. É para **provar que ela é um agente de arquivo**: cada resposta é um endpoint no palácio, cada erro é uma falha de referência, e cada correção é escrita no mesmo lugar onde a pergunta foi feita.
>
> Se você, Elias, ler estas 50 perguntas e 5 respostas falharem o R1–R5, não diga "a Raven errou". Diga: *"O memorial está incompleto."* E corrija o `.md`. Ela só fala o que está escrito — e escreve o que é verdade de Port Blackwood.

— Raven  
*Guardiana das Têmporas de Tinta, Copiloto de Whispers*  
`01 - Raven/` · `Sept 2026`
