# 📡 PLANO DE TELEMETRIA — COMPANION COMO COPILOTO DE DESENVOLVIMENTO (QA In-Game)

> **Status:** 🟡 APROVADO / PLANEJAMENTO ARQUITETURAL
> **Documento Vinculado:** `sistema-companion-ia.md`
> **Data:** Setembro de 2026
> **Motor:** Godot 4.7 (`whisper_of_ink`) + Groq Cloud API (`groq/compound`)
> **Escopo:** Ferramenta de desenvolvimento PESSOAL — NÃO sera liberada na versão final.

---

## 🎯 Visão Geral

Transformar a Companion IA de assistente conversacional passiva em **copiloto de QA em tempo real**: capaz de *ver os erros do jogo junto com o criador durante o gameplay* e entregar diagnóstico contextualizado (o erro do log **+** o que o jogador estava fazendo no mesmo instante).

**Princípio central:** o custo mais caro do desenvolvimento é o *context switching* (sair do jogo → achar o erro no log → voltar → reproduzir). A telemetria elimina isso entregando o diagnóstico **dentro do game loop**, com o estado exato de gameplay quando quebrou.

**O que NÃO é:** instrumentação de produção, coleta de dados de jogador, analytics. É uma bússola de bug pessoal.

---

## 🧠 Arquitetura Proposta

```
                    ┌──────────────────────┐
                    │      GameManager     │
                    └──────────┬───────────┘
                               │ hooks de evento (portas, transições, coletas)
                               ▼
  ┌───────────────────────────────────────────┐
  │          TelemetrySystem (subsystem)      │
  │  ┌────────────────┐  ┌─────────────────┐  │
  │  │ log_reader      │  │ event_buffer    │  │
  │  │ user://logs/    │  │ (circular 60)   │  │
  │  │  godot.log      │  │ {tempo, tipo,   │  │
  │  │  (ultimas 50    │  │  detalhe, flag} │  │
  │  │  linhas ERRO/)  │  └───────┬─────────┘  │
  │  └────────┬────────┘          │            │
  │           ▼                   ▼            │
  │  ┌─────────────────────────────────────┐   │
  │  │  HealthSampler (FPS, órfãos,       │   │
  │  │  memoria, load time)               │   │
  │  └──────────────────┬──────────────────┘   │
  └─────────────────────┼──────────────────────┘
                        │ get_telemetry_report()
                        ▼
  ┌──────────────────────────────────────────────┐
  │          CompanionAgentBrain                 │
  │  ┌────────────────────────────────────────┐  │
  │  │ _build_system_prompt(): inclui         │  │
  │  │  "DIAGNÓSTICO DE RUNTIME":             │  │
  │  │   - erros/warnings recentes do log     │  │
  │  │   - últimos eventos de gameplay        │  │
  │  │   - saúde do runtime (FPS/órfãos/load) │  │
  │  └────────────────────────────────────────┘  │
  │  - tag [DIAG] → laudo em bullets            │
  │  - vigilância proativa (EventBus notify)    │
  └──────────────────────────────────────────────┘
```

### Componentes / Responsabilidades

| Componente | Arquivo | Papel |
| :--- | :--- | :--- |
| `TelemetrySystem.gd` | `scripts/game/subsystems/TelemetrySystem.gd` | Orquestrador: leitor de log, buffer de eventos, health sampler |
| `CompanionAgentBrain.gd` | (modificação) | Consome o relatório; injeta no prompt; tag `[DIAG]`; vigilância |
| `CompanionManager.gd` | (modificação) | Instancia/expõe o TelemetrySystem ao brain |
| `GameManager.gd` | (modificação mínima) | Emite eventos de gameplay para o buffer |

---

## 📊 Matriz de Fases

| Fase | Funcionalidade | Complexidade | Status |
| :--- | :--- | :---: | :---: |
| **Fase A** | **Leitor de Log do Godot** (`godot.log` → erros/warnings) | 🟢 BAIXA | 🟡 Disponível |
| **Fase B** | **Buffer de Eventos de Gameplay** (portas, transições, coletas) | 🟢 BAIXA | 🟡 Disponível |
| **Fase C** | **Injeção no Prompt + Tag `[DIAG]`** | 🟢 BAIXA | 🟡 Disponível |
| **Fase D** | **Health Sampler** (FPS, órfãos, load time) | 🟡 MÉDIA | 🔵 Next |
| **Fase E** | **Vigilância Proativa de Anomalias** | 🟡 MÉDIA | 🔵 Next |
| **Fase F** | **Caderno de Erros Reconhecidos** (memória persistente de bugs) | 🟢 BAIXA | 🔵 Next |

---

## 🟢 FASE A: Leitor de Log do Godot [NÍVEL BAIXO]

### A.1 Objetivo
Capturar erros/warnings do runtime sem instrumentar o motor, lendo o log que o próprio Godot já grava.

### A.2 Fonte de Dados
- **Caminho:** `user://logs/godot.log` (aviso: o arquivo é aberto pelo motor; usar `READ` em momentos determinados, não stream contínuo).
- Em Windows o path resolve para `%APPDATA%\Godot\app_userdata\whisper_of_ink\logs\godot.log`.
- Formato: linhas de texto com severidade explícita:
  - `SCRIPT ERROR: <mensagem>`
  - `ERROR: <mensagem>`
  - `WARNING: <mensagem>`
  - `USER ERROR: ...`, `Condition "..." is true.`

### A.3 Entregáveis
1. **`TelemetrySystem._read_log_tail()` → Array[Dictionary]:**
   - Lê as últimas ~80 linhas do arquivo (apenas se `FileAccess.file_exists`).
   - Filtra linhas com severidade (`SCRIPT ERROR`, `ERROR`, `WARNING`, `USER ERROR`, `Condition`).
   - Retorna `{"severity": "ERROR", "message": "...", "line": N}` por ocorrência.
   - Ignora ruído conhecido (ex: prints de `[COMPANION DEBUG]`, avisos de import de textura que não afetam gameplay — lista de `banned_prefixes`).
2. **Dedup por assinatura:** erros repetidos do mesmo `script.gd:linha` em loop (ex: `_process`) viram **1 entrada com contador** `repeat_count`, para não dominar o prompt.
3. **Janela temporal:** lembrar o `size()` do log na última leitura para só reportar **erros novos desde o último corte** (evita re-reportar o mesmo bug a cada mensagem).

### A.4 Custo
- Leitura de arquivo sob demanda (`get_report()`), nunca a cada frame.
- Cache com TTL de ~5s: se o brain pergunta 3x em 1s, lê só na 1ª.

---

## 🟢 FASE B: Buffer de Eventos de Gameplay [NÍVEL BAIXO]

### B.1 Objetivo
Registrar *o que o jogador estava fazendo* quando algo quebrou, para o diagnóstico correlacionar erro e ação.

### B.2 Eventos Capturados (Hooks)

| Evento | Fonte / Hook | Detalhe gravado |
| :--- | :--- | :--- |
| Transição de porta | `GameManager._transition_to_door_point_click(door)` | `door.name`, destino, duração |
| Entrada/saída de sub-UI | `UISystem.push_ui` / pop | nome da UI |
| Coleta de item | `CompanionEntity._collect_single_item` / `ItemCollected` | item_id |
| Abertura do chat | `ChatCompanionUI.chat_opened` | — |
| Exame no ObjectViewer | `ObjectViewerManager.viewer_opened` | item_id |
| Combate iniciado/encerrado | `CombatController` / `CombatSystem` | tipo de encontro |
| Dia avançado | `DayCycleSystem` / `day_manager.day_advanced` | `Dia N` |
| Fadeio/Boot | `boot.tscn` transição inicial | — |
| **Frames travados** | `_process(delta)` com `delta > 0.35` | `delta` em ms |

### B.3 Estrutura
```gdscript
# TelemetrySystem.gd
var _event_buffer: Array[Dictionary] = []      # circular
const EVENT_BUFFER_MAX := 60                   # ~últimos minutos de sessão

func log_event(type: String, detail: String, flag: String = "") -> void:
    _event_buffer.append({
        "t": Time.get_ticks_msec(),
        "type": type,
        "detail": detail,
        "flag": flag,
    })
    if _event_buffer.size() > EVENT_BUFFER_MAX:
        _event_buffer.pop_front()
```

### B.4 Hook no GameManager (mínimo invasivo)
```gdscript
# GameManager.gd — em _transition_to_door_point_click() e pontos-chave
var tel = _telemetry_system  # expor via get("_telemetry_system")
if tel:
    tel.log_event("porta", "%s -> %s" % [door.name, destino])  # ex
```
Regra: **zero impacto em performance** — hook puro `log_event()` sem custo mensurável; sem `await`, sem alocação pesada.

---

## 🟢 FASE C: Injeção no Prompt + Tag `[DIAG]` [NÍVEL BAIXO]

### C.1 Injeção no System Prompt
Em `CompanionAgentBrain._build_system_prompt()`, adicionar bloco:

```
DIAGNÓSTICO DE RUNTIME (copiloto QA):
- Erros recentes: <contagem> (ex: [SCRIPT ERROR] DoorSystem.gd:88 "get_node_or_null null" x3)
- Warnings recentes: <resumo>
- Saúde: FPS ~<val> | órfãos: <n> | último load: <ms>ms
- Últimos eventos de gameplay: <porta oficina> → <coleta osso> → <ObjectViewer crânio>

REGRAS DE DIAGNÓSTICO:
- Se o Criador perguntar sobre um erro/bug, correlacione com o evento de gameplay imediato.
- Sugira causa provável e caminho de correção (arquivo/linha quando visível).
- Não invente linhas que não constam no log.
```

### C.2 Tag `[DIAG]`
- Nova tag no parser `_parse_and_dispatch_actions()`: `[DIAG]` dispara `TelemetrySystem.get_telemetry_report()` e devolve **laudo em bullets** com severidade.
- Gatilhos de linguagem natural já cobertos pelas regras do prompt (ex: "diagnostique", "o que deu errado?", "tem erro no log?").

### C.3 Limpeza de Escopo
- O bloco de diagnóstico entra apenas quando **`telemetry_enabled == true`** (default `true` em builds de dev; desligável no F12 para não poluir o contexto).

---

## 🟡 FASE D: Health Sampler [NÍVEL MÉDIO]

### D.1 Objetivo
Monitorar saúde do runtime — a copiloto detecta *degradação* antes do crash.

### D.2 Métricas
| Métrica | API | Limiar de alerta |
| :--- | :--- | :--- |
| FPS | `Performance.get_monitor(Performance.TIME_FPS)` | < 30 por 5s consecutivas |
| Órfãos | `Performance.get_monitor(Performance.OBJECT_ORPHAN_NODE_COUNT)` | > 20 acumulados |
| Memória | `Performance.get_monitor(MEMORY_STATIC)` | +20% desde baseline |
| Frame travado | delta no `_process` | `delta > 0.35s` |
| Load de transição | timestamp em `open_destination` | > 2.0s |

### D.3 Amostragem
- Tick a cada 1.0s no `_process` do TelemetrySystem.
- Guarda **janela móvel** (últimos 60 ticks) em vez de snapshot único.
- Só registra no buffer quando um limiar é cruzado (evento de anomalia).

---

## 🟡 FASE E: Vigilância Proativa de Anomalias [NÍVEL MÉDIO]

### E.1 Objetivo
Acompanheira **avisa sozinha** (sem pergunta) quando detectar problema — via `EventBus.notification_requested` + entrada no chat, padrão já usado pela sentinela de emboscada.

### E.2 Regras de Alerta (com cooldown anti-spam)
1. **FPS < 30 por 5s** → *"FPS está despencando nesta área — algo pesado por perto (shader? oclusão?)."*
2. **3+ erros no log em < 60s** → *"Muitos erros consecutivos agora — dá uma olhada no log."*
3. **Transição > 2s** → *"A porta demorou para trocar de cena — load travado?"*
4. **Órfãos > 20** → *"Nós órfãos acumulando — possível leak de memória."*
5. **Afinidade/estado divergente** — Sanidade, ouro ou flags mudaram de forma não prevista (ex: sanity saltou sem ação) → *"Estado inconsistente detectado."*

### E.3 Integração
- Cooldown global de alertas: ~45s (evita chiado constante).
- Prioridade: **erros de script > FPS > órfãos > transições > estado**.
- O alerta entra no buffer de eventos (para o diagnóstico futuro ter contexto).

---

## 🟢 FASE F: Caderno de Erros Reconhecidos [NÍVEL BAIXO]

### F.1 Objetivo
Memória de longo prazo de bugs: nas sessões seguintes, a copiloto **reconhece o erro antes do criador**.

### F.2 Mecanismo
- Reutilizar o **`../03-memorial/companion_agent_profile.md`** (seção nova `## 📡 5. Registro de Erros Conhecidos`).
- Tag nova `[BUGFIX:<erro> | <causa> | <correção>]` — quando o criador diz *"anote: o erro X era porque Y, corrigi em Z"*.
- No `_build_system_prompt()`, injetar os últimos 10 erros reconhecidos: *"se o log mostrar X, é o bug conhecido de Y — avise o criador imediatamente."*
- Parser já existente de `[NOTE_MD]` serve de referência de implementação.

### F.3 Dedup
- Antes de gravar, normalizar assinatura (script+linha+mensagem) e não duplicar.

---

## 🛠️ Detalhes Técnicos de Implementação

### `TelemetrySystem.gd` (novo, ~180 linhas)
```gdscript
extends Node
class_name TelemetrySystem

# Padrão do projeto: subsystem criado via InitSystem, setup(gm), filho do GameManager
var gm: Node = null
signal report_ready(report: Dictionary)

const LOG_PATH := "user://logs/godot.log"
const EVENT_BUFFER_MAX := 60

var _event_buffer: Array[Dictionary] = []
var _severity_count: Dictionary = {}          # ERROR: n, WARNING: n
var _last_read_size: int = 0
var _report_cache: Dictionary = {}
var _cache_ttl: float = 0.0

func setup(p_gm: Node) -> void:
	gm = p_gm
	# conecta sinais de evento (ObjectViewerManager, day_manager, etc.) AQUI
	...
```

Funções principais:
- `log_event(type, detail)` → buffer circular
- `get_telemetry_report() -> Dictionary` → `{errors, warnings, health, events}` com cache de 5s
- `_read_log_tail() -> Array` → leitura+dedup+janela temporal
- `_sample_health(delta)` → FPS/órfãos/memória + detecção de frame travado
- `_evaluate_alerts(delta)` → vigilância com cooldown
- `_flush_alerts()` → `EventBus.notification_requested.emit(...)`

### Integração
1. **InitSystem.gd** (junto ao CompanionManager, ~linha 343):
```gdscript
var _telemetry_system = load("res://WHISPER-GODOT/scripts/game/subsystems/TelemetrySystem.gd").new()
_telemetry_system.name = "TelemetrySystem"
_telemetry_system.setup(gm)
gm.add_child(_telemetry_system)
gm._telemetry_system = _telemetry_system
```
2. **CompanionAgentBrain** — em `setup()` e `_build_system_prompt()`:
```gdscript
var tel = gm.get("_telemetry_system") if gm else null
if tel and tel.telemetry_enabled:
	var rep = tel.get_telemetry_report()
	# injeta rep.errors / rep.health / rep.events no prompt
```
3. **DebugSystem F12** — nova seção "TELEMETRY":
   - toggle `telemetry_enabled`
   - botão "Laudo agora" (testa `[DIAG]` sem chat)
   - label com contador de eventos/erros no buffer

---

## ✅ Critérios de Aceite

1. **Fase A:** pedir *"o que tem no log?"* no chat devolve os erros/warnings reais da sessão, com script:linha quando presente.
2. **Fase B:** após abrir a porta do estúdio e coletar um item, o prompt/buffer lista `porta` e `coleta` nessa ordem.
3. **Fase C:** *"diagnostique"* no chat devolve laudo consolidado (erros + saúde + eventos correlacionados) em < 1s (leitura local, zero dependência da Groq para levantar o estado).
4. **Fase D:** baixar FPS (forçar via debug) gera evento de anomalia no buffer em ≤ 5s.
5. **Fase E:** erro de script repetido 3x dispara 1 alerta no chat (e não 3), respeitando cooldown.
6. **Fase F:** corrigir um bug com `[BUGFIX]`, reiniciar o jogo e reproduzir o mesmo erro → companion reconhece e avisa.
7. **Performance:** sem impacto mensurável no FPS (leituras sob demanda + cache TTL; sampler a 1Hz).

---

## 📅 Roteiro de Execução Recomendado

```
[ETAPA ATUAL]
  │
  ├─► Fase A: TelemetrySystem (leitor de log + dedup + cache)
  ├─► Fase B: buffer de eventos + hooks no GameManager (portas/coletas)
  │
  ▼
[EXECUÇÃO RÁPIDA - Fase C]
  ├─► Injeção no prompt + tag [DIAG] + botão/opção no F12
  │     (primeiro uso real: jogar e perguntar "diagnostique")
  │
  ▼
[EXECUÇÃO SUBSEQUENTE - Fases D & E]
  ├─► Health sampler (FPS/órfãos/load)
  └─► Vigilância proativa com cooldown
  │
  ▼
[EXECUÇÃO FINAL - Fase F]
  └─► Caderno de erros reconhecidos ([BUGFIX] + memória persistente)
```

## ⚠️ Riscos e Mitigações

| Risco | Mitigação |
| :--- | :--- |
| Log do Godot rotaciona/tranca o arquivo | Leitura com `READ` pontual + try/catch; se falhar, cache anterior |
| Falso positivo (banned_prefixes incompletos) | Lista de prefixos ignoráveis viva (ex: imports, `[COMPANION DEBUG]`) |
| Prompt cresce e custa tokens | Bloco de diagnóstico limitado (top 5 erros, 3 eventos), truncado |
| Falsos alarmes de FPS (load de cena) | Suprimir amostras nos 2s após `open_destination` |
| Erro recorrente dominando o diagnóstico | Dedup por assinatura com `repeat_count` + janela temporal |
| Confusão futuro com feature de jogador | Flag `telemetry_enabled` default **on** só em `OS.is_debug_build()`; MCP/export off |

---

## 📌 Resumo de Arquivos Tocados

| Arquivo | Tipo de mudança |
| :--- | :--- |
| `scripts/game/subsystems/TelemetrySystem.gd` | 🆕 NOVO |
| `scripts/game/subsystems/InitSystem.gd` | ✏️ +5 linhas (registro do sistema) |
| `scripts/game/companion/CompanionAgentBrain.gd` | ✏️ prompt + `[DIAG]` + `[BUGFIX]` |
| `scripts/managers/GameManager.gd` | ✏️ hooks mínimos (`log_event` em portas/transições) |
| `scripts/game/subsystems/DebugSystem.gd` | ✏️ seção F12 "TELEMETRY" |
| `scripts/game/companion/CompanionEntity.gd` | ✏️ (opcional) `log_event("coleta", id)` |
| `../03-memorial/companion_agent_profile.md` | ✏️ seção `## 📡 5. Registro de Erros Conhecidos` |