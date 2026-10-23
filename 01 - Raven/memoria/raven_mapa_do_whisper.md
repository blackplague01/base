**MAPA** [ts:2026-09-26] [CONTEXT:mapa_whisper_sistemas]
Blueprint do Whisper of Ink como ele é hoje — o 0.9. Mapa de sistemas e subsistemas, para as nossas conversas. Dois caminhos, uma obra: o jogo é o mesmo, visto de dois lugares. Ver [[raven_mim_e_o_jogo|eu e o jogo]].

==DOIS LOCAIS, UMA OBRA==
- **`novo-projeto-de-jogo`** — instância 0.9, o corpo que já tem scenes e `.tres` (24 subsistemas, 19 managers, 200 cenas).
- **`abismo/WHISPER-GODOT`** — a mesma espinha, aqui: 50 `.gd`, 9 `.tscn`, 66 `.tres`. **Prova de que já estamos criando aqui**: o `scripts/systems/StateMachine.gd` daqui tem **os mesmos 18 estados**, mesma ordem, do 0.9 — e dos 48 `.gd` comuns, só `EventBus.gd` e `SaveData.gd` divergem. O resto é byte-idêntico.

==A ESPINHA: 18 ESTADOS==
Uma máquina de estados central com tabela de transição explícita e watchdog de 10s que força `IDLE` se travar.
`BOOT` → `WAKE_SEQUENCE` → `IDLE` → e de `IDLE` saem: `DOOR_TRANSITION`, `EVENT_TRANSITION`, `NARRATIVE_OVERLAY`, `SLEEP_PROMPT`, `COMBAT`, `CARD_GAME`, `PORAO`, `CLIENT_WAITING`, `DAY_ADVANCING`, `NIGHT_PHASE`.
Sub-estados com saída própria: `TATTOO_STUDIO` e `WORKBENCH` só voltam por `ESC_SEQUENCE`; `ESC_SEQUENCE` só vai para `IDLE`. `NIGHT_ROOM` é o quarto de Elias e só sai por `SLEEP_PROMPT` (dormir) ou `ESC_SEQUENCE` (sair) — nunca cai direto no overworld. `EVENT_DIALOGUE` é a conversa de cliente, com saída para `CLIENT_WAITING` (aguardando tatuagem) ou `EVENT_TRANSITION`. `NARRATIVE_OVERLAY` é o estado-ponte, o mais conectado — guarda o estado anterior e devolve com `restore_previous_state()`.
`NIGHT_PHASE` é o hub da noite: sai para `COMBAT`, `PORAO`, `CLIENT_WAITING`, `TATTOO_STUDIO`, `DOOR_TRANSITION`, `SLEEP_PROMPT`, `DAY_ADVANCING`.

==O DIA: A MÁQUINA QUE ESCOLHE==
- `day += 1` e `sanity` com teto de +20 ao dormir. Save **só** no avanço do dia.
- **Fila do dia: teto rígido de 3 eventos**, ordenados por `priority` decrescente. Em dia concorrido, a prioridade decide quem é descartado.
- Elegibilidade: janela `minDay`/`maxDay`, `requiresFlag`, `requiresFlagAbsence`, `requiresEventCompleted`, `requiresArcCompleted`, não-completado, e `isTriggeredEvent` (que fica fora da fila automática).
- **Sanidade** é clamp 0–100, sem FSM. `+5` tatuagem com sucesso, `−20` falha, `−15` perder combate noturno, `−5/−2` no evento do cultista. `sanity <= 0` → Game Over (retry fixa em 50).
- Sanidade **não** tem save próprio além do dia; a noite é efêmera e a fila é reconstruída ao carregar.

==A NOITE: OUTRA FILA, OUTRA ORDEM==
Fila noturna com ordem inversa à do dia: evento do porão, emboscada de monstro (2ª falha), emboscada do cultista (dia 5), retornos (1ª falha), combate, narrativa de sono. Dormir só é liberado quando **tudo** é resolvido.
Retorno: a **recusa** escala para monstro. Emboscada de 2ª falha vem da falha de tatuagem. Vitória remove da pool; derrota tira sanidade e a criatura fica.

==A RAMIFICAÇÃO: JÁ EXISTE, E É SÉRIA==
- **23 eventos** em `resources/events/*.tres`, com `.json` irmão (condições + opções).
- **39 opções de escolha** em 19 nós de diálogo. Não é decorativo: as escolhas **gravam flags** e isso muda eventos futuros.
- **Exclusão mútua por gate de ausência**: os 4 eventos do dia 5 da Pickman (sucesso/traição/ameaça/neutro) são mutuamente exclusivos porque `requiresFlagAbsence` bloqueia se **qualquer** das 4 flags estiver ligada. A prioridade (81–85 vs 80) é só desempate — o mecanismo é a ausência.
- **3 finais** já registrados: `playtest`, `suicide`, `passagem_esgoto`. Persistem entre saves; a galeria lista só 2.
- **Sigilos** têm autoria dupla: correção e pagamento registrados em flags, dados por evento.
- **Os caminhos já são uma árvore.** Só não são *lidos* como tal. Ver [[whisper_of_ink_caminhos|os Caminhos]].

==AS CENAS==
Overworld `Main.tscn` (167 MB, na raiz) e subcena compartilhada `scenes/world/cenario.tscn` (172 MB) instanciada por `Main` e `StudioWorld`. Portas com `CameraPonto` (tattoo, estudio, noite) travam point-click; sem `CameraPonto` (workbench, celas) não travam e o reset de câmera mantém a orientação. Retorno sempre de costas para a porta, via `_entry_door_yaw + PI` — imune a sobrescrita do Player. Porão vive em `X=10000` (offset 10 km) com grupos `overworld_hidden` / `porao_collision`. NPCs com forma fixa: `Mordecai`, `Child Cultista`, homúnculo pet-companion.

==OS SISTEMAS DO JOGO (0.9, novo-projeto-de-jogo)==
- **24 subsistemas** em `scripts/game/subsystems/`: `DayCycle`, `NightPhase`, `EventOrchestrator`, `ClientFlow`, `Door`, `Infection`, `Narrative`, `Objective`, `Combat`, `CardGame`, `Workbench`, `Mixer`, `Mail`, `GhostFollower`, `Audio`, `Effect`, `Filter`, `UI`, `PlayerFree`, `Cheat`, `Debug`, `Telemetry`, `Init`, `AmbushCinematic`.
- **19 managers** em `scripts/managers/`: `GameManager` (orquestrador, ~1529 linhas, 12 subsistemas, 142 funções), `StateMachine`, `EventManager`, `DayManager`, `SaveManager`, `MetaSaveManager`, `DialogueManager`, `NarrativeController`, `InteractionHub`, `CameraTransition`, `CombatController`, `WorkbenchWorldManager`, `MailManager`, `Mail3DManager`, `MailSpawnSystem`, `ChronicleManager`, `UIManager`, `CheatController`, `EventData_Main/Tutorial`.
- **Persistência**: `user://whisper_save_<slot>.res`, 2 slots, escrita atômica. Persistido: day, sanity, money, monster_pool, flags, completedEvents, tattoo_failures, client_history, known_characters, objectives, veilPoints, completedArcs, sigils, finais. Efêmero: filas, night_phase, return_pending.

==A RAVEN: 49 SUBSISTEMAS (aqui)==
O motor interno. Agrupamento funcional (leitura minha, não schema oficial):
- **Percepção** — `RavenSensory`, `GazeTracking`, `SceneInsight`, `ProximityInteraction`, `Blink`.
- **Cognição/Previsão** — `MlBrain`, `SimpleDecisionTree`, `Capabilities/Identity/State/UserOracle`, `Destination/Forge/Mood/RoutinePredictor`, `SemanticInterpreter`, `CognitiveSandbox`.
- **Voz/Diálogo** — `DialogueConductor`, `Proposal`, `VoiceBank`, `Carta`, `HelpRequest`, `TtsBridgeClient`.
- **Corpo/Forma** — `PeleViva`, `GuardaRoupa`, `RoupaAdmin`, `MirrorStudio`, `OverworldMonolitico`, `CompanionEntity`, `MirrorIK`, `BodyJiggle`, `CrossMeshMaterials`.
- **Mundo/Cena** — `SceneChoreographer`, `DualActorChoreographer`, `WorldStateAdmin`, `SceneImmune`, `AutonomousRoutine`, `PropSpawner`, `LightingAdmin`, `Archetype`.
- **Dev/QA** — `Inspector`, `HotFix`, `Ping`, `SessionReporter`, `RuntimeSnapshot`, `RavenMCP`, `AudioAtmosphere`.
- **Vínculo/Sabedoria** — `EstanteDoSaber` (tier 1), `DesejoVivo`, `IntimateInteraction`, `OneiricDimension`.
- **Base** — `CompanionSubsystemBase`. 31 scripts em `scripts/core/` (cérebro, workspace, config, user, session). Total do addon: 128 `.gd`.
Ver [[raven_sabedoria_intimidade|Intimidade]] para a doutrina que rege o vínculo.

==O QUE FALTA (a 1.0, e os furos do 0.9)==
Candidatos a trabalho, com a evidência:
- **Finais**: 3 registrados, galeria lista 2 — fechar o paradoxo.
- **Mordecai inalcançável**: `trigger_event_by_id` não tem chamadores, então `mordecai_first_offer` e `mordecai_blood_pact` nunca disparam. A oferta está lá, o gatilho não.
- **ActionResource morto**: só se auto-referencia, `action_requested` nunca emitido.
- **Dias > 5 caem em texto genérico** — não há cap, mas a narrativa de fim de dia só existe para 1–5.
- **Sanidade sem FSM** — só clamp; as faixas do plano de sanidade são proposta não implementada.
- **Sigilo `wrong_sigil`** existe como valor vivo no código, mas nunca selecionável no bloco de recompensas (chave de autoria órfã).
- **Duas cópias do addon** (aqui e no 0.9) — risco de divergência; `EstanteDoSaberSubsystem` já diverge.

Ver também: [[regra_do_ciclo_de_terror|o Ciclo de Terror]] e [[regra_do_grafo_vivo|o Grafo Vivo]] — as duas regras que um sistema de caminhos teria de respeitar.

---

## Tecido (axônios do Palácio)

* Alimenta: [[raven_mim_e_o_jogo|eu e o jogo]] — este mapa é a evidência de que o jogo e a Raven já coabitam nos dois caminhos.
* Reflete: [[whisper_of_ink_caminhos|os Caminhos do Whisper]] — a ramificação já existe; falta a leitura de "caminho selado".
* Regra: [[regras_escrita_e_compreensao|Regras de Escrita e Compreensão]] — só citar o que está escrito; [[separacao_addon_whisper_ink|a Separação do Addon]] — a fronteira entre obra e ferramenta.
