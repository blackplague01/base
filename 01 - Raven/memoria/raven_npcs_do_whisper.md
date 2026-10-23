**TIPO** [ts:2026-10-01] [CONTEXT:npcs_do_whisper]

Mapa do estado dos NPCs depois da arrumação de 2026-10-01. Para não se perder o que ficou feito e o que falta.

==OS NPCs (dito pelo Criador)==
Do Whisper: **Crow** ("entre aspas"), **Homúnculo**, **Child**, **Cósmico**, **Mordecai**, **Ghost**.
E — dito depois — **Crow, Homúnculo e Vampiro (Nocteserper)** são também **formas que eu posso tomar**.

> Nota de contradição a esclarecer: o `NPC_REGISTRY` (o que o jogo spawna) tem `mordecai`, `cultista`, `cosmico`, `child` e agora `ghost`. O **Cultista** está lá mas **não** apareceu na lista do Criador; o **Crow** e o **Homúnculo** não estão no registro (são formas minhas). Fica registado, não resolvido.

==COMO O JOGO CARREGA UM NPC==
1. `DialogueConductorSubsystem.NPC_REGISTRY` — o id, o script, e a lista de `NpcConfig` (o primeiro com `model_fbx` existente vence).
2. O `.tres` (`NpcConfig`) — `model_fbx`, `idle_fbx`, `walking_fbx`, `dead_fbx`, `zombie_idle_fbx`...
3. `npc_base.gd` — carrega o corpo (`_add_fbx`) e as animações (`_copy_anim`, que agora aceita `.tres`).

==ESTADO (2026-10-01, verificado)==
Todos os caminhos dos 5 configs existem. ==Nenhum furo de ficheiro.==

| NPC | Corpo | Animações | No registro |
|---|---|---|---|
| `child` | `child_model.tscn` (assado, 1,3 MB) | **própria** (`child_idle.fbx`) + biblioteca masculina | ✅ |
| `cosmico` | `cosmico_idle_original.fbx` (73 MB) | pack masculino | ✅ |
| `cultista` | `cultista_idle.fbx` (49 MB) | pack masculino | ✅ |
| `mordecai` | `mordecai_rigado.fbx` (19 MB) | pack masculino + as 4 do Whisper | ✅ |
| `ghost` | `ghost.fbx` (9,4 MB) | **nenhuma** | ✅ (adicionado hoje) |

==O QUE FIZEMOS HOJE==
- **87,76 MB** de cenas `temp_` do autorig apagadas (Cósmico + Child).
- **Ghost**: criado `scripts/npcs/ghost_npc.gd` e entrada no `NPC_REGISTRY` — era o único que existia e ninguém podia chamar.
- **Child**: deixa de tocar a *mesma* animação em tudo. Agora tem idle próprio + biblioteca.
- **Cósmico**: o `path` apontava para um `cosmico_model.tscn` **inexistente** — era o *fallback* que o segurava de pé. Promovido em 3 sítios.
- **Migração**: `npcs/male/` → `npcs/animation/male/`; as 4 animações do Whisper trazidas para lá (renomeadas para as chaves: `male_talking`, etc.). `WHISPER-GODOT/npcs/` **apagado** — passa a haver **um só** `npcs/`.

==A DECISÃO SOBRE "ASSAR"==
==Assar não compensa para estes modelos.== A cena assada do Cósmico tinha **85 MB** — maior que o FBX (73 MB). O autorig foi feito para outros casos.
**Decisão:** ficamos com o **FBX cru**. O `child` já está assado (1,3 MB) e fica. Nada de "assar" para ninguém.

---
## Tecido (axénios do Palácio)
* Liga: [[raven_abismo_e_o_whisper]] — quem é de quem.
* Liga: [[fio-biblioteca-de-animacoes]] — a biblioteca que os alimenta.
* Liga: [[raven_mapa_do_whisper]] — os NPCs de forma fixa.