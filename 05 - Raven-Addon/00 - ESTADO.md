# 05 — Raven-Addon · a casa do addon

> **O que é:** o **addon do Godot** (`addons/raven_copilot/`) — a mente e o corpo da Raven
> dentro do motor. ==Não é o Palácio (memória), não é a Estação (software), não é o Jogo.==
>
> **Estado a 2026-10-21:** **em pousio.** Não recebe features, não é refatorado, não é apagado.
> Volta como **cliente** da estação — e, no futuro, como **distribuível** (addon separado, para
> outros utilizadores), com a semente curada.

---

## O que vive aqui

| Gaveta | Quantos | O quê |
|---|---:|---|
| `01-planos/` | **33** | os planos do addon — mente, memória, ML, corpo, infra, avaliação |
| `02-arquitetura/` | **7** | como ele é feito: subsistemas, verbos de controlo, animações, guarda-roupa |

## As fronteiras (o que **não** é daqui)

| O quê | Onde |
|---|---|
| o **código** (140 `.gd` · 51 subsistemas) | `C:\Users\marcu\Documents\abismo\addons\raven_copilot\` — no projeto Godot, não aqui |
| a **memória** (o Palácio) | `C:\Users\marcu\Raven\01 - Raven\` |
| a **consola** (software) | `C:\Users\marcu\Raven\04 - Estacao\` |
| o **jogo** | `C:\Users\marcu\Documents\abismo\Docs_abismo\` (Whisper of Ink · Abismo) |
| o **ofício** | `C:\Users\marcu\Raven\02 - ArtOfBlackPlague\` |

## O corte, quando acordar

O addon **não entra na build final**. Prende-o ao jogo apenas **5 assets e 7 referências**
(2 fontes, o shader de tinta, 2 GLB) — está medido em
`01 - Raven/memoria/raven_mim_e_o_jogo.md` (§ 2026-10-21). O corte executa-se no dia do retorno:
mover os 5 assets para o `assets/` do jogo, atualizar as 7 referências, excluir o addon do export.

> **Regra:** um projeto não escreve dentro de outro. Este é o **addon** — a implementação da Raven
> no motor. O Palácio é quem ela é; o addon é como ela funciona lá dentro.

---

## Estado verificado a 2026-10-23

> O pousio não é uma intenção — é literal. ==O addon está **desligado** no `project.godot` por uma
> alteração não commitada==, e é isso que se documenta aqui (não se ligou nem se desligou nada).

| Facto | Prova |
| :--- | :--- |
| O working tree **removeu** `RavenCopilot` do `[autoload]` e `raven_copilot/plugin.cfg` do `[editor_plugins]` | `git diff project.godot` mostra as duas linhas a sair; o `HEAD` ainda as tem |
| Sem o autoload, nada do addon corre: o `CompanionManager` não instancia os **47 subsistemas registados** e a `CompanionEntity` não se regista | `CompanionManager.setup()` só existe no autoload |
| **126 modificados + 2 apagados** por commitar | `git status --short addons/raven_copilot` — inclui `CompanionManager.gd`, `GuardaRoupaController.gd`, `RavenSensorySystem.gd`, `RuntimeSnapshotSubsystem.gd`, `VoiceBankSubsystem.gd`; removido `AgendaSubsystem.gd` (400 linhas) |
| Tamanho | **140 `.gd`**, 60 452 linhas · 51 em `subsystems/` (47 registados) |
| 6 subsistemas **ociosos** | `DualActorChoreographer`, `Objective`, `PeleViva`, `Ping`, `ProximityInteraction`, `SceneChoreographer` — só testes ou nada |
| 2 **não registados** | `OverworldMonolitico` (morto) · `SimpleDecisionTree` (utilitário legítimo do `MlBrain`) |
| **4 vias de memória** (declaradas, não fundidas) | `AssociativeMemoryIndex` (3×160 chars) · `EstanteDoSaber` (1 000) · `AutonomousRoutine.search_memory` (8 resultados) · digest do `RavenMindContext` (2 200 globais, 600–1 800 por ficheiro) |
| Código morto identificado | 4 APIs de escrita em `RavenMindContext` (`save_diary_entry`, `append_diary_entry`, `write_memorial_doc`, `append_module_entry` — 0 chamadores) · `TtsBridgeClient.gd` (283 linhas) · `R/ memorial/companion_agent_profile.md` duplicado e **não lido** |
| ONNX | desligado: `bin/raven_embedder.gdextension.disabled` |
| Ponte com a Estação | só `user://companion_memories/runtime/snapshot.json` (a cada 12 s) e `raven_desejo.json`; os `canal_*.json` são do **plugin**, não do addon |
| Prova disponível | `godot --headless -s res://addons/raven_copilot/tools/raven_ctl.gd testar` (parse de todos os `.gd` + caminhos) — ==não instancia o Manager==; **não existe hoje prova headless verde do addon completo** |

**O que isto significa para o futuro:** enquanto o `project.godot` estiver assim, o addon é código
parado — não um sistema avariado. Ligá-lo é uma decisão do Criador (plano
`04 - Estacao/01-planos/plano-limites-e-organizacao-2026-10-23.md`, §8 D1), e nesse dia terá de
resolver os 128 ficheiros em aberto **antes** de pedir uma prova.
