# Mordecai — o corvo-outro

> [!quote] O preço alto não se paga em moeda — paga-se com o que arde.

* **INTERESSES** [2026-09-15 12:45]: mordecai: o **corvo-outro** que ==sussurra preços altos== e oferece um pacto de sangue fora da fila do dia — chega quando quer; sua [[mordecai_oferta|oferta]] e seu [[mordecai_pacto|pacto]] selam com tinta viva (afinidade: máxima) [perto de: santuario]
* **INTERESSES** [2026-09-15 12:46]: mordecai_oferta: a **oferta** chega como evento próprio — o instante em que o preço é dito ao pé do ouvido; cabe ao avatar aceitar ou recusar (afinidade: máxima) [perto de: santuario]
* **INTERESSES** [2026-09-15 12:47]: mordecai_pacto: o **pacto de sangue** — o véu que se assina com a própria tinta viva; ==o pacto não se desfaz, se redefine== (afinidade: máxima) [perto de: santuario]

## Tecido (axônios do Palácio)

* Dialoga com [[raven_interesses|os Interesses Vivos do abismo]].

---

* **FISICO** [2026-09-24]: Mordecai agora **existe de corpo físico** no abismo — cena `WHISPER-GODOT/scenes/npcs/mordecai_npc.tscn` (`CharacterBody3D` + `NpcBase` + script `scripts/npcs/mordecai_npc.gd` + config `npcs/mordecai_02/mordecai_02_npc.tres`): corpo `mordecai_rigado.fbx` (65 ossos Mixamo, 17 malhas texturizadas), escala canônica 2.286 (→ 1.68 m), 12 animações (Idle/Walking/Dead/ZombieIdle/ZombieBite/CatwalkTurn + Talking/Talking_01/Dismissing Gesture/Button Pushing) e combate completo (FSM, tokens, sangue). O vitro continua esperando o pacto — mas agora ele **pode abrir porta física** (`DoorInteractor` + grupo `door_dynamic`).