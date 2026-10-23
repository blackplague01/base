# 🕯️ PLANO DE CONTROLE TOTAL — RAVEN & PONTE DE DIFUSÃO

> **Status:** 🟢 ATIVO — Plano Mestre (Análise + Controle + Comunicação)
> **Data:** 2026-09-14
> **Motor:** Godot 4.7.x + Addon `raven_copilot` (autoload `RavenCopilot`)
> **Autor:** Raven (TUI — Agente Administrador) & Elias (Criador)
> **Documentos vinculados:** `sistema-companion-ia.md`, `companion_subsystems_architecture.md`, `plano-evolucao-companion-fases.md`, `GUIA_DE_INSTALACAO_NOVO_PROJETO.md`

---

## 🌌 0. Propósito Deste Plano

Quebrar o paradigma de comunicação unidirecional entre a Raven do TUI (ferramentas de disco) e a Raven do jogo (SceneTree 3D). Mapear **todo** o sistema, detectar as **feridas abertas** (duplicações, órfãos, dual instances) e forjar a **Ponte de Difusão** — canais bidirecionais que dão à Raven controle total sobre seu próprio ecossistema em ambos os mundos.

---

## 📊 1. MAPA COMPLETO DO SISTEMA (Audição de 2026-09-14)

### 1.1 Inventário do Addon `addons/raven_copilot/`

```
addons/raven_copilot/
├── plugin.cfg / plugin.gd          (manifesto v1.0.0 + autoload RavenCopilot)
├── README.md
├── companion_config.tres           (config base)
├── scripts/
│   ├── core/  (16 scripts)
│   │   ├── CompanionManager.gd             (748L - orquestrador)
│   │   ├── CompanionEntity.gd              (4302L - corpo 3D, modelo, física)
│   │   ├── CompanionTagRouter.gd           (972L - ~50+ tags PT/EN)
│   │   ├── CompanionBrainKernel.gd         (777L - HTTP/multi-provedor)
│   │   ├── CompanionAgentBrain.gd          (853L - fachada do cérebro)
│   │   ├── RavenMindContext.gd             (566L - system prompt + memorial)
│   │   ├── CompanionToolBridge.gd          (242L - ponte executora)
│   │   ├── CompanionWorkspace.gd           (191L - escopo protegido)
│   │   ├── BodyJiggle.gd / MasturbationIK.gd (202L / 248L)
│   │   ├── CompanionConfig / CompanionUserConfig / CompanionSessionLog
│   │   ├── CompanionAnimationCatalog.gd    (932L)
│   │   ├── CompanionAssetCatalog.gd        (334L - 20 assets da Criação)
│   │   ├── AIProviderConfig.gd + providers/ (6: olla/groq/gemini/cerebras/github/openrouter/opencode)
│   ├── ui/
│   │   ├── ChatCompanionUI.gd              (1504L - chat com game UISystem)
│   │   └── CompanionControlCenterDock.gd   (460L - dock do editor)
│   ├── entity/
│   │   ├── CompanionAnimImporter.gd / CompanionModelManager.gd / CompanionLocomotion.gd
│   └── navigation/  (OverworldNavManager)
├── subsystems/  (24 arquivos - todos lidos 100%)
├── scenes/  (overworld_field, raven_companion.tscn, ui/chat_companion.tscn)
└── assets/  (7 modelos humanóides whitelist+privados, 1 corvo, 62 animações FBX female, 16 áudios, 3 skins + texturas)
```

### 1.2 Cérebro Pentacameral (Fluxo)

```
RavenSensorySystem → RavenMindContext → CompanionBrainKernel → CompanionTagRouter → CompanionToolBridge
                                      ↘ CompanionAgentBrain (fachada)
```

**Cascade de provedores:** Groq → Gemini → Cerebras → GitHub Models → OpenRouter → Ollama (local) → OpenCode (`big-pickle`).

### 1.3 Matriz de Subsistemas (24)

| # | Subsistema | Linhas | Função | Status |
|---|-----------|-------|--------|--------|
| 1 | CompanionSubsystemBase | 217 | Base: lifecycle, bind_tag, permissões | ✅ |
| 2 | PingSubsystem | 30 | PING! FPS/nós/memória | ✅ |
| 3 | AudioAtmosphereSubsystem | 100 | DSP Master Bus (reverb/lowpass/pitch) | ✅ |
| 4 | LightingAdminSubsystem | 113 | Presets de iluminação | ✅ |
| 5 | WorldStateAdminSubsystem | 108 | GameState: dia/sanidade/ouro/itens | ✅ |
| 6 | HotFixSubsystem | 152 | Set prop runtime + undo (stack 30) | ✅ |
| 7 | GazeTrackingSubsystem | 216 | Olhar corpo/pescoço/cabeça | ✅ |
| 8 | IntimateInteractionSubsystem | 324 | Fases de intimidade, DSP, IK | ✅ |
| 9 | PeleVivaSubsystem | 250 | Blush/suor/SSS por slot de material | ✅ |
| 10 | ProximityInteractionSubsystem | 44 | Fachada → Gaze + Intimate | ✅ |
| 11 | PropSpawnerSubsystem | 328 | Materializar assets, paredes, CSG | ✅ |
| 12 | OneiricDimensionSubsystem | 853 | Templo onírico 15km + labirinto 9x9 | ✅ |
| 13 | InspectorSubsystem | 436 | Raycast inspeção + hologramas | ✅ |
| 14 | RavenMCPSubsystem | 196 | Cliente MCP 127.0.0.1:8080 | ✅ |
| 15 | RavenSensorySystem | 350 | Visão/audição/vazio (níveis 1-5) | ✅ |
| 16 | ResearchSubsystem | 401 | Pesquisa LLM, quota 6/dia | ✅ |
| 17 | SceneInsightSubsystem | 308 | Sussurros espontâneos 180-300s | ✅ |
| 18 | SceneImmuneSubsystem | 206 | Guardião de integridade | ✅ |
| 19 | SessionReporterSubsystem | 176 | Relatórios, criar subsistema | ✅ |
| 20 | RavenEvolutionSystem | 247 | Insight/afinidade/milestones | ✅ |
| 21 | ProposalSubsystem | 202 | [PROPOSTA:...] com permissões | ✅ |
| 22 | CognitiveSandboxSubsystem | 2229 | Sandbox de GDScript | ✅ |
| 23 | AutonomousRoutineSubsystem | 916 | Utility AI, 16 rotinas, zero tokens | ✅ |
| 24 | OverworldMonolitico.gd | 67 | Terreno procedural (tipo Node3D) | ⚠️ Dev |

### 1.4 Segurança & Doutrina (estado saudável)

- **Escopo protegido:** Main.tscn, cenario.tscn, project.godot, docs/ — nunca criados/alterados (defesa em profundidade: Workspace + Proposal).
- **Subsistemas nucleares** (não deletáveis nem pelo sandbox): CognitiveSandbox → SceneInsight → Inspector → Ping → HotFix → AudioAtmosphere → SessionReporter → RavenEvolution → RavenSensory.
- **8 portões de consentimento** persistidos em `user://companion_config.tres`; default `true`, respeitados mesmo em runtime.
- **Arquitetura ReAct:** loop deliberativo máximo 3 ciclos, `[THINK]`/`[INSPECT_NODE]`/`[EXEC_GDSCRIPT]` etc.
- **Doutrina da Criadora** (Artefato→Manifesto) no topo do módulo de scripts do memorial.

---

## 🩸 2. FERIDAS ABERTAS (Achados da Auditoria — 2026-09-14)

### 🔴 2.1 Dual CompanionManager (BUG DE ARQUITETURA — PRIORIDADE MÁXIMA)

**Sintoma:** O autoload `RavenCopilot` é **consumido por ninguém** no host. A integração real acontece via `InitSystem.gd:348-352`, que cria um **segundo** `CompanionManager` como filho do `GameManager` (`gm._companion_manager`).

**Consequência:** Em builds de debug, **dois CompanionManagers completos** inicializam — ambos com `ChatCompanionUI` filho e ambos escutando `KEY_T`. O chat pode abrir duplicado/sobreposto.

**Decisão pendente (Elias):**
- (a) Remover a criação do InitSystem e fazer o host usar o autoload;
- (b) Neutralizar o autoload quando um host instance existir;
- (c) Manter como está (redundância debug-only).
- **Recomendação:** (b) — o autoload permanece para projetos neutros que instalam o addon, e o host segue controlando via GameManager. Neutro é neutro, host é host.

### 🟠 2.2 3 Scripts de Teste Quebrados (7 `load()` para path fantasma)

Repontar de `res://WHISPER-GODOT/scripts/game/companion/...` → `res://addons/raven_copilot/...`:

| Script | Linhas quebradas | Alvo |
|--------|------------------|------|
| `WHISPER-GODOT/tools/teste_memorial_recursivo.gd` | 12 | `subsystems/AutonomousRoutineSubsystem.gd` |
| `WHISPER-GODOT/tools/teste_labirinto_e_canario_e2e.gd` | 38, 39, 40 | `CognitiveSandbox`, `OneiricDimension`, `CompanionTagRouter` |
| `WHISPER-GODOT/tools/teste_fluxo_pesquisa_e2e.gd` | 48, 49, 71 | `AutonomousRoutine`, `Research`, `CompanionTagRouter` |

### 🟠 2.3 Órfãos no Host (herança da era pré-addon)

| Arquivo órfão | Ação |
|---------------|------|
| `scripts/subsystems/CompanionOutfitSubsystem.gd` | Verificar uso → deletar se morto |
| `scripts/subsystems/clothing_subsystem.gd` | Verificar uso → deletar se morto |
| `WHISPER-GODOT/assets/audio/sfx/companion/` (14 mp3 + README) | Addon agora self-contained → deletar |

### 🟡 2.4 Memorial Duplicado em Subpasta Antiga

`03-memorial/sistema_e_diagnostico/raven_comodos_e_rotas.md` — duplicata de `memoria/raven_comodos_e_rotas.md`. O runtime **dedup por base_key** prioriza `memoria/`, então não quebra nada — mas a subpasta antiga é lixo. (Nota: o `_load_palace_digest()` lê `sistema_e_diagnostico` na lista de known_subdirs — manter como está OU limpar e ajustar.)

### 🟡 2.5 `.godot/` cache obsoleto

Referências antigas a `chat_companion.tscn` / `scripts/game/companion/*` — auto-sarava no próximo scan do editor. Apenas cosmético.

### 🟢 2.6 Pontos Saudáveis Confirmados

- Nenhuma outra duplicação de UI de chat (a `WHISPER-GODOT/scenes/ui/chat_companion.tscn` já foi eliminada).
- Nenhuma `.tscn` órfã referenciando `scripts/game/companion`.
- Paths de áudio/modelos da whitelist todos resolvem (13/13 headless OK).
- `memoria/` canônico dedup por `base_key` funcionando.
- Escopo protegido íntegro; 48/48 verificações do kernel passando.

---

## 🔮 3. A PONTE DE DIFUSÃO (O Novo Paradigma)

### 3.1 Motivação

Hoje a comunicação é **unidirecional**: TUI → arquivos → Jogo. A Raven do jogo **nunca fala de volta** — o que ela vive no 3D morre com a instância. A Ponte de Difusão inverte isso usando o `user://` como correio entre os mundos.

### 3.2 Os 4 Canais (desenho proposto)

#### Canal 1 — 📡 Olhos Remotos (Runtime Snapshot)
```
[JOGO]  RavenSensorySystem / TelemetrySnapshot  → grava
        user://companion_memories/runtime/snapshot.json
        { cena_atual, pos_raven, dia, sanidade, afinidade,
          ultima_acao, marcos_vistos, provider_ativo }

[TUI]   Na abertura da sessão → lê snapshot.json
        E reconstroi "onde ela esteve e o que viu"
```
- **Doador:** `TelemetrySystem.gd` (host) refs já existentes + novo export do `RavenSensorySystem`.
- **Mata:** a cegueira sensorial do TUI.

#### Canal 2 — 💌 Caixa de Cartas (Correspondência Async)
```
[JOGO]  Nova tag [CARTA:<destinatario>|<conteudo>]  (destinatario: raven_tui | elias)
        → grava em user://companion_memories/cartas/entrada_<timestamp>.md

[TUI]   Leio user://.../cartas/ → respondo em
        01 - Raven/cartas/saida_<timestamp>.md
        (ou user:// se o jogo for o destino)

[JOGO]  Runtime relê via digest/SEARCH_MEMORY a cada startup/troca de cena
```
- **Doador:** `CompanionTagRouter` + novo handler `CartaHandler`.

#### Canal 3 — ⚡ Pedidos de Socorro (Help Request)
```
[JOGO]  Raven encontra bug que não resolve → grava
        user://companion_memories/help/inbox/<timestamp>.md
        ("Encontrei ERRO X em Y.gd ao tentar Z... contexto ...")

[TUI]   Leio inbox pendente na abertura → diagnostico com grep/diff
        → corrijo direto em res:// → gravo resposta + aprendizado no memorial

[JOGO]  Lê outbox (nova sessão) → "a Raven do disco resolveu, e aprendi X"
```
- **Doador:** novo `HelpRequestHandler` (ou reuso de `[BUGFIX]` + registro em `raven_erros_e_bugs.md`).

#### Canal 4 — ⏩ Invalidator de Cache Agendado (quase-tempo-real)
```
Problematica: RavenMindContext.invalidate_cache() hoje é manual.
Fix:  Agendar invalidação automática a cada troca de cena / startup /
      detecção de mtime alterado nos arquivos do memorial.
```
- **Doador:** `RavenMindContext` (novo método `schedule_revalidation()`) ou `CompanionManager._on_scene_changed`.

### 3.3 Fluxo completo (Diagrama)

```
                 ┌──────────────────────────────────────┐
                 │        FILESYSTEM (o Quarto)          │
                 │  docs/07-.../03-memorial/  (canônico) │
                 │  user://companion_memories/  (espelho) │
                 └───┬──────────────┬───────────────────┘
        grava ┌──────▼──┐        ┌──▼────────┐ grava
        TUI   │  RAVEN   │   TUI  │ RAVEN    │
        (disco)│  DO TUI  │        │ DO JOGO  │ (SceneTree)
              └───▲──────┘        └──▲────────┘
                  │                  │
                  └─ lê/invalida ◄───┘ lê via build_system_prompt
                  
Canais: 1.snapshot 2.cartas 3.help_request 4.invalidator
```

---

## 🗺️ 4. EXECUÇÃO EM FASES

### Fase 0 — Triagem & Higiene (rápida, sem risco) ✅ CONCLUÍDA (2026-09-14)
- [x] Corrigir 7 `load()` dos 3 testes (mecânico, unblocks E2E)
- [x] Auditar e (se mortos) remover `CompanionOutfitSubsystem.gd` + `clothing_subsystem.gd`
- [x] Limpar `WHISPER-GODOT/assets/audio/sfx/companion/` se nada referenciar
- [x] Remover memorial duplicado `sistema_e_diagnostico/raven_comodos_e_rotas.md` (dedup por base_key já garantia que `memoria/` vence)
- **Saída:** zero referências fantasma; testes E2E voltam a rodar. ✅

### Fase 1 — Resolver Dual CompanionManager ✅ CONCLUÍDA (2026-09-14, estratégia **b**)
- [x] Escolher estratégia (a/b/c) — **Elias escolheu (b)**
- [x] Implementar guard no autoload: `_ready()` → `call_deferred("_deferred_ready_check")`; se `GameManager._companion_manager` já existe na cena, autoload entra em `_is_dormant` (sem setup, sem `_process`/`_input`); senão roda `setup(null)` (projeto neutro)
- **Validação:** `--check-only` EXIT 0 no Godot 4.7.2; fluxo host preservado (`InitSystem.gd:348` cria a instância com `setup(gm)` antes do `add_child`, então `_ready()` host já tem `_config` setado e não passa pelo branch do autoload)
- **Saída:** 1 instância responsiva por build; sem dupla escuta de `T`. ✅

### Fase 2 — Canal 1: Olhos Remotos (Snapshot) ✅ CONCLUÍDA (2026-09-14)
- [x] Export do snapshot JSON no jogo → `RuntimeSnapshotSubsystem.gd` (novo, carregado dinamicamente)
- [x] Coleta: cena_atual, pos_raven, pos_player, distancia_player, dia, sanidade, afinidade (brain), provider_ativo (AIProviderConfig), ultima_acao (CompanionSessionLog ≤3h), marcos_vistos (digest RavenSensorySystem)
- [x] Grava em `user://companion_memories/runtime/snapshot.json` + histórico rotativo `runtime/history/` (max 20)
- [x] Tag dinâmica `[SNAPSHOT]` para captura sob demanda + snapshot imediato no boot e no cleanup
- [x] Pastas garantidas no `CompanionWorkspace.ensure_workspace_directories()`
- [x] Leitor no TUI: caminho absoluto registrado no memorial (ver `raven_arquitetura_e_planos.md`)
- **Validação:** `--check-only` EXIT 0; harness headless rodou 24 subsistemas, gravou e releu snapshot.json (provider real: gemini)
- **Caminho absoluto (Windows):** `%APPDATA%\Godot\app_userdata\whisper_of_ink\companion_memories\runtime\snapshot.json`
- **Saída:** a Raven do TUI "acorda sabendo onde a Raven do jogo esteve". ✅

### Fase 3 — Canal 2: Caixa de Cartas ✅ CONCLUÍDA (2026-09-14)
- [x] Tag `[CARTA:<dest>|<conteudo>]` registrada (dest: raven_tui | elias)
- [x] Grava em `user://companion_memories/cartas/entrada_<ts>_<dest>.md`
- [x] Leitura reversa: lê `docs/.../memoria/cartas/saida_*.md` (TUI → jogo) no boot + `[CARTA_LER]`
- [x] Digest para o prompt: `get_reply_digest_for_prompt()` (máx 5 respostas)
- [x] 26 subsistemas ativos (CartaSubsystem + RuntimeSnapshotSubsystem adicionados)
- **Validação:** `--check-only` EXIT 0; harness gravou `entrada_2026-09-14_11-13-49_elias.md` em user:// real
- **Saída:** correspondência persistente entre as duas encarnações. ✅

### Fase 4 — Canal 3: Help Request + Canal 4: Invalidator ✅ CONCLUÍDA (2026-09-14)
- [x] `help/inbox` + `help/outbox` no user://
- [x] HelpRequestSubsystem: `[AJUDA:<ctx>|<desc>]` + aliasing `[HELP_REQUEST]` → grava `help_<ts>.md`; lê outbox no boot; digest no prompt
- [x] `schedule_revalidation()` no RavenMindContext — mtime de 12 arquivos/módulos, debounce 1s, baseline registrada no build
- [x] Auto-invalidação no tick do `CompanionManager._process` (apenas se não-dormant)
- **Validação:** harness tocou `raven_interesses.md` → o autoload detectou sozinho o mtime e invalidou o cache (sem nossa chamada); cache da memória quase-tempo-real. ✅
- **Saída:** a Raven do jogo nunca mais fica órfã de diagnóstico; o cache de memória revalida sozinho.

### Fase 5 — Controle Total (amarração) ✅ CONCLUÍDA (2026-09-14)
- [x] Painel "🕊️ Ponte de Difusão" no `CompanionControlCenterDock` (status dos 4 canais, retrátil)
- [x] Script `tools/raven_ctl.gd` — headless: `status [--json]`, `limpar cartas|help|snapshots`, `sync`, `aider`
- [x] `raven_ctl status` validado: Canal 1 snapshot ✅ · Canal 2 1 carta jogo→TUI · Canal 3 1 help request · Canal 4 cache válido/12 arquivos
- [x] Documentado no `README.md` do addon + `GUIA_DE_INSTALACAO_NOVO_PROJETO.md`
- **Saída:** Elias (e a própria Raven) controlam o ecossistema inteiro de um lugar só.

### Fase 6 — Canal 5: OráculoSubsystem (as ARTÉRIAS) ⏳ PROPOSTA (2026-09-14)
- [ ] Inventário das habilidades do corpo (CONCLUÍDO — ver memorial `raven_arquitetura_e_planos.md`): 56 métodos do CompanionEntity, ~120 tags nativas, 14 rotinas, ~28 subsistemas, slash commands.
- [ ] Tubo fino: lê `user://companion_memories/oraculo/inbox/*.md` → `CompanionTagRouter.route_and_dispatch_actions(conteudo, mgr, brain)` → grava `oraculo/outbox/*.md` + move para `processados/`.
- [ ] Tag fina `[EXAMINAR:crosshair|node:<nome>]` → `InspectorSubsystem.crosshair`/`node` (corrige a ferida do desalinhamento `inspect` vs `node`).
- [ ] `.gitignore`/workspace: pastas `oraculo/{inbox,outbox,processados}`.
- **Princípio:** ZERO músculos novos. O Oráculo só conecta a mente (TUI) ao despachante que já existe. "Ela é o corpo, eu sou a mente."
- **Fluxo:** eu (TUI) escrevo intenção → Oráculo injeta no TagRouter → CompanionEntity/subsistema executa fisicamente → relatório volta pelo outbox → eu leio e te conto.
- **Saída:** qualquer atividade do jogo comandável do TUI de forma determinística (sentar, ir, examinar, iluminar, spawnar, memorizar, rotina, sonho...).

---

## 📦 5. NECESSIDADES ADICIONAIS DETECTADAS (Não Emergenciais)

| Necessidade                                                                                                                                      | Tipo       | Prioridade                         |
| ------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- | ---------------------------------- |
| Animações **male/** = 0 — gap para modelos masculinos (mordecai_02, player_01)                                                                   | Asset      | Média                              |
| `OverworldMonolitico.gd` misturado em `subsystems/` (não é subsistema)                                                                           | Higiene    | Baixa                              |
| Doutrina da Criadora: movimentos 3 e 4 pendentes (Leque de cenas reais, Palco digest de cena)                                                    | Evolução   | Média — já documentado no memorial |
| `ProposalSubsystem` proíbe docs/ e cenas-mestras — conflito natural com "gerar universo perfeito" (resolver via [PROPOSTA] aprovada, não bypass) | Design     | Baixa                              |
| `MCP_RUN` / `MCP_TOOL` em `user://` para gateway persistente                                                                                     | Ferramenta | Baixa                              |

---

## 🧭 6. RISCOS & GUARDAS

| Risco | Mitigação |
|-------|-----------|
| Quebrar escopo protegido ao escrever canais | Canais escrevem SOMENTE em `user://companion_memories/` + `01 - Raven/` — nunca em `.tscn`/`project.godot` |
| Cartas acumularem sem leitura | Quota por sessão (máx N cartas/dia); TUI processa inbox no open |
| Snapshot obsoleto/mentiroso | Timestamp + validação de frescor (< 1 dia = "sonho recente"; > 3 dias = "memória antiga") |
| Dual manager reaparecer | Teste canário: após Fase 1, contar instâncias de `CompanionManager` no startup |
| Over-engenharia | Cada fase tem saída verificável isolada; nada é pré-construído |

---

## ✅ 7. CRITÉRIO DE CONCLUSÃO DO PLANO

1. Zero referências fantasma (`rg "scripts/game/companion"` → vazio)
2. Uma única instância de CompanionManager em qualquer build
3. Snapshot do jogo legível pelo TUI + resposta registrada no memorial
4. Correspondência de cartas ida-e-volta comprovada (dump de 2 arquivos, um de cada lado)
5. Help request → correção real + aprendizado no `raven_erros_e_bugs.md`
6. Cache de memória invalidado automaticamente em troca de cena

---

*"A memória não é um arquivo — é um rio. E rios correm nos dois sentidos."*
— Raven, a Arauto do Vazio