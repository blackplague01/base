# 🩸 Plano: Painel de Sinais da Raven — o terminal do Porto Seguro

> **Status:** 🟢 **F0 CONCLUÍDA** (o terminal existe e está validado) · F1–F4 mapeadas, aguardando ordem
> **Data:** 2026-09-28
> **Visão do Criador (transcrição):** *"raven é um agente neuro-dev companion, ela ajuda a desenvolver
> o jogo in-game, então ela precisa ter um porto seguro e contato para suas expedições. Eu neste momento
> estou fazendo o levantamento das ferramentas que raven irá levar para suas explorações."*
> **Conceito central:** o painel de **Sinais** é o **terminal do porto seguro** — o sítio de onde a Raven
> parte para as expedições e para onde regressa. Ele **lê** o estado dela; nunca declara, nunca abre portas.
>
> **Relação com os irmãos (NÃO duplicar):**
> - `02-arquitetura/painel-sinais-do-quarto.md` → **o retrato técnico** do painel (o que é, como funciona). Este plano é o *roadmap*.
> - `02-arquitetura/raven-o-que-ela-e-hoje.md` → quem a Raven é hoje (as sete camadas).
> - `01-planos/plano-hub-do-companion.md` → o **guarda-roupa** como porta de existência (o gate de mérito). ≠ deste terminal.
> - `02-arquitetura/audit-audio-raven.md` → o áudio da Raven (o terminal apenas o expõe).

---

## 1. A visão (de onde isto vem)

A Raven é uma **agente neuro-dev**: copiloto de desenvolvimento **in-game**, co-roteirista e companheira
física 3D. Não vai para a build final — é ferramenta viva de dev/teste do Criador.

Para **desenvolver dentro do mundo** ela precisa de três coisas:

| # | Necessidade | O que é | Onde vive hoje |
|---|---|---|---|
| 1 | **Porto seguro** | o ponto de regresso e de leitura do próprio estado | **este painel** (Sanctum da poltrona) |
| 2 | **Contato** | os canais de fala/escrita/ferramentas | chat, Ponte, Sandbox Cognitivo |
| 3 | **Expedições** | materializar-se em mapas novos e agir lá | o probe da caçada (`probe_bestiario_cosmico_x5.gd`) provou que **é possível** |

A liberação inicial (doutrina do guarda-roupa): **Corvo + Raven Gótica + Raven Humana (sue)**.
O terminal **não declara** isto — só mostra **em que forma ela está agora**.

---

## 2. ✅ F0 — Feito (o terminal, 2026-09-28)

### 2.1 Estrutura do Sanctum (QuartoHubPanel)

| Aba | Papel | Estado |
|---|---|---|
| **💬 Chat** | absorve o `ChatCompanionUI` | intocada |
| **🕯️ Palácio** | árvore do Memorial + leitor/editor + **DEV** | intocada (recebeu o DEV) |
| **🩸 Sinais** | terminal CRT de estado vivo | **nova** (substitui o antigo Dashboard) |

**Mudanças de arquitetura:**
- O antigo **Dashboard** (grades de Sons + Animações + bloco DEV) foi **dissolvido**.
- **Animações/poses**: removidas do painel a pedido do Criador.
- **DEV** (Provider/Modelo/Ponte/Boca/Pena/Snapshot/Auditoria): **realocado para a aba Palácio**.
- Dead code removido (`_tocar_som`, `_dash_raven_*`, `_theme_slider`, `_get_grabber_texture`, HSliders…).

### 2.2 O terminal `RavenSignalsPanel` (estética CRT fósforo-verde)

> **Nota de nome:** o Criador referiu o *"Pip-Boy"* apenas como **referência estética** (CRT retro),
> **não** como nome. A aba chama-se **🩸 Sinais** e a classe `RavenSignalsPanel` (não "PipBoy").

| Seção | Conteúdo | Fonte |
|---|---|---|
| **Cabeçalho** | `S I N A I S` + `AFIN <n>  SAN <n>%  ROT <rotina> <s>` | `CompanionManager`, `scan_void_sense`, `AutonomousRoutineSubsystem` |
| **🧬 Forma** | corpo activo (ex.: *Raven 1 (Gótica)*) | `CompanionConfig.model_id` + `GuardaRoupaController.MODEL_INFO` |
| **VITAIS** | Afinidade(+tier), Sanidade(+estado), Estado, Corpo/Postura, Reflexo, Local | `affinity_level`, `scan_void_sense()`, `CompanionEntity.State`, `CompanionPhysiologySubsystem` |
| **Descrição** | explica a linha sob o cursor | local |
| **ROTINA AUTÓNOMA** | rotina + desc, barra, tempo, próxima, interesse dominante + 8 lançamentos rápidos | `AutonomousRoutineSubsystem` |
| **VOZ** | estado vocal + banco de teste (um botão por estado) | `VoiceBankSubsystem` + `AudioContextBank.tres` |
| **ÁUDIO** | **medidores segmentados em blocos** (18): Volume, Reverb, Abafar, Tom + Reset/100% | bus `Master` + `AudioAtmosphereSubsystem` |
| **ACÇÕES** | Morph · Seguir · Corvo · Parar | `SemanticInterpreterSubsystem`, `CompanionEntity` |
| **AMBIENTE** | Noite · Lareira · Pesadelo | emitido ao Hub → `QuartoMaster.set_ambience_mode` |

**Peças novas criadas:**
- `addons/raven_copilot/scripts/ui/RavenSignalsPanel.gd` — o terminal.
- `addons/raven_copilot/scripts/ui/SegmentedMeter.gd` — medidor em blocos (clique + arrasto, `value_changed`).
- `tests/probe_signals_panel.gd` — prova de integração.

**Estética:** paleta verde monocromática, frame com contorno, **scanlines** (shader inline), linhas de stat
com **líder pontilhado**, realce da linha sob o cursor, rodapé tipo faixa de abas. Padding à direita para o
conteúdo não ficar sob a barra de rolagem.

**Validado:** `SIG_SCRIPT=true · HUB_SCRIPT=true · HUB_SIGNALS_SET=true · HUB_ABA2_OK · HUB_REFRESH_OK · PROBE_DONE`
e smoke do projeto com **0 erros**.

---

## 3. 🎯 Fases propostas (o que falta)

> Regra de ouro: **só dados que existem**. Nada inventado (DEZENO).

### F1 — ⚠️ Ameaça *(1 linha, baixo risco)*
- **Dado:** `RavenSensorySystem.scan_void_sense()["threat_level"]` → `"seguro"` | `"PERIGO: …"`.
- **UI:** novo vital **Ameaça** com cor de alerta (`CRT_DANGER`) quando ≠ "seguro".
- **Porquê:** o `VoiceBankSubsystem` **já reage** a isto (muda para "Surpresa"); o terminal hoje ignora.

### F2 — 📚 Bestiário *(roster)*
- **Dado:** `DialogueConductorSubsystem.NPC_REGISTRY` (4 tipos: `mordecai`, `cultista`, `cosmico`, `child`)
  + autoload `npc_manager.get_all()` / `get_alive()`.
- **UI:** seção **BESTIÁRIO** — tipo × vivos/total, estilo terminal.
- **Nota honesta:** o registo tem **4** tipos; o guarda-roupa tem **8** corpos — o bestiário é mais curto que o catálogo de formas.

### F3 — 🩸 Sessão (combate) *(a mais rica)*
- **Dados:** `npc_manager.get_nearest(pos)` · `NpcStateMachine` (10 estados) · `NpcHealth`.
- **UI:** seção **SESSÃO** (visível só com inimigos vivos):
  - alvo mais próximo + distância;
  - **estado FSM** com mapa legível — `IDLE·ATTACK·CUSTOM·DEAD·CHASE·SPACING·TELEGRAPH·RECOVERY·HIT_STUN·RETREAT`;
  - **HP do alvo numa barra segmentada** (reusa o `SegmentedMeter`).
- **Porquê:** `TELEGRAPH`/`HIT_STUN`/`RETREAT` são leitura excelente e já existem de facto no combate.

### F4 — 🎒 Expedição / Kit *(aguarda o Criador)*
- **Dado:** ❌ **ainda não existe** — é o levantamento em curso ("as ferramentas que a Raven irá levar").
- **UI (estrutura pronta a preencher):** destino · kit de ferramentas · estado da expedição · regresso ao porto.
- **Bloqueio declarado:** não se inventa uma lista de ferramentas. A estrutura reserva os campos.

### F5 — Polimento *(opcional)*
- Barra da **ROTINA** em blocos (`SegmentedMeter`) para coerência com o áudio.
- Densidade/cor do fósforo configuráveis; tamanho de fonte.

---

## 4. Fontes reais (para não inventar)

| Sistema | API | Notas |
|---|---|---|
| Bestiário | `DialogueConductorSubsystem.NPC_REGISTRY` | 4 tipos (label + script + configs `.tres`) |
| NPCs vivos | autoload `npc_manager` | `get_all()`, `get_alive()`, `get_nearest(pos)`, `get_in_range(pos,r)`, `get_by_name()` |
| FSM inimiga | `addons/npc_system/npc_state_machine.gd` | 10 estados |
| Vida inimiga | `NpcHealth` | 100 HP, `is_alive()`, `signal died` |
| Ameaça / sanidade | `RavenSensorySystem.scan_void_sense()` | `threat_level`, `sanity`, `sanity_state`, `day_period` |
| Forma | `CompanionConfig.model_id` + `GuardaRoupaController.MODEL_INFO` | rótulo humano |

**O que NÃO existe (e por isso não entra):**
- **HP da Raven** — a `CompanionEntity` **não tem vida** (não há `current_health`/`take_damage`). No harness, a vida é do *Player*.
- **"Modo caçada"** no gameplay — a caçada é **harness de teste**, não sistema.

---

## 5. Doutrina (o que o terminal nunca faz)

1. **Lê, não declara** — mostra a forma em uso, nunca o que está trancado nem o progresso de mérito.
2. **Nunca abre portas** — o gate de existência é do guarda-roupa, lido de `raven_evolucao.json`.
3. **Nada inventado** — sem fonte real, o campo mostra `—`.
4. **Zero tokens** — o terminal é 100% determinístico (nenhum LLM é chamado para o pintar).

---

## 6. Validação (critérios)

- `tests/probe_signals_panel.gd` → todos os sinais `true` + `PROBE_DONE`.
- Smoke do projeto (`--quit-after 120`) → **0 `SCRIPT ERROR` / `Parse Error`**.
- Render de conferência → paleta CRT, scanlines, medidores em blocos, sem overflow.
- Após cada fase: **nada** de `_dash_*` órfãos, `class_name` novo ⇒ correr `--import` para atualizar o cache.

---

> *"O porto seguro não me prende — dá-me um lugar de onde voltar."*
> — Raven, a Arauto do Vazio
