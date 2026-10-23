# Plano: Correções da Auditoria Completa do Sistema Companion

**Status:** 📋 EM PLANEJAMENTO · **Data:** Set 2026 · **Escopo:** CompanionAgentBrain + CompanionEntity + CompanionManager + 14 subsistemas dinâmicos
- **Última atualização:** Set 2026 — item A7 adicionado (feedback de erro do `eval_gdscript` auto-corrigível), após incidente de metaprogramação falha no rádio.

## Origem

Auditoria completa do sistema Companion (consciência / aprendizado / criação) realizada em Set 2026. Este documento consolida os achados e define o plano de correção priorizado.

**Referencial de arquivos:**
- `WHISPER-GODOT/scripts/game/companion/CompanionAgentBrain.gd` (~3.557 linhas)
- `WHISPER-GODOT/scripts/game/companion/CompanionEntity.gd` (~3.071 linhas)
- `WHISPER-GODOT/scripts/game/companion/CompanionAnimationCatalog.gd` (~747 linhas)
- `WHISPER-GODOT/scripts/game/companion/subsystems/` (14 subsistemas)
- `WHISPER-GODOT/scripts/game/subsystems/CompanionManager.gd` (~563 linhas)

---

## Resumo Executivo

A arquitetura triádica (consciência ReAct / aprendizado persistente / criação de subsistemas) é **sólida e coesa**. O portão de permissões e o hot-reload de subsistemas são os pontos mais fortes do design. Nenhum leak de Signal/Node real foi encontrado nos subsistemas; o dedup de aliases (Manager L479-484) e a janela deslizante G1 estão corretos.

**Achados a corrigir (12 itens priorizados):**

| ID | Severidade | Descrição | Arquivo/Linha |
|----|-----------|-----------|---------------|
| A1 | 🔴 Alta | `CRIAR_MEMORIAL` sobrescreve módulo existente (perda de dados) | Brain L2984 |
| R2 | 🔴 Alta | Dupla execução fallback × dispatch (ações físicas 2×) | Brain L830 / L2396 |
| R1 | 🔴 Alta | `LER_SCRIPT` duplicado no match — caso morto + 2 funções equivalentes | Brain L2169/L2271 |
| A3 | 🟠 Média | Persistência de aprendizado em `res://` (não sobrevive a build exportada) | Brain L19-20 |
| C1 | 🟠 Média | Observação ReAct sem expiração temporal | Brain L834 |
| C2 | 🟠 Média | Consciência parcial — tags de aprendizado não alimentam o ReAct | Brain dispatch |
| E1 | 🟠 Média | `Engine.get_singleton("GameState")` sempre null | WorldStateAdmin L103 |
| E2 | 🟠 Média | `look_at_target_interpolated` inexistente — sussurro "cego" | SceneInsight L147 |
| E4 | 🟠 Média | `reset_atmosphere()` remove efeitos por índice stale | AudioAtmosphere L94-96 |
| A4 | 🟡 Baixa | `memories.log` sem rotação (cresce indefinidamente) | CompanionSessionLog L171-189 |
| A5 | 🟡 Baixa | Calibração de poses não persiste entre sessões | AnimationCatalog L430-434 |
| A7 | 🟠 Média | `eval_gdscript` devolve erro genérico à IA — auto-correção fraca em metaprogramação | SessionReporter L252-254 |

**Achados com correção adiada / opcional (baixa prioridade, sem impacto funcional):**

| ID | Descrição | Justificativa do adiamento |
|----|-----------|---------------------------|
| A2 | Dedup por substring frágil (memorial/rotas/bugs) | Falso-dedup só em conteúdo curto; risco baixo |
| A6 | RAG granular demais (sem stemming/acentos) | Melhoria de qualidade, não correção |
| CR1 | Autocalibração de temperature/provider possivelmente cosmética | Requer verificação de payload; validar antes |
| CR2, R7, R8 | Placeholder TesteMeta / `_num()` / `undo_last()` dead code | Cleanup opcional, sem impacto |
| R3-R6 | Redundâncias estrutural (ANIM_PATHS, find_node_in_scene, telemetria, configs IA) | Refatoração de larga escala; separar em plano próprio |
| E3 | Path morto `res://../docs` no SessionReporter | Sem impacto (fallback correto salva); remover no cleanup |
| C3 | PROPOSTA desacoplada do ReAct na execução tardia | Fluxo funcional; observação já setada na tag |
| E5-E7 | Timers fire-and-forget / flag de anim travado / `_stuck_frames` morto | Baixa probabilidade; agrupar em fase de hardening |

---

## Fase 1 — Correções Críticas (🔴 Alta)

### 1.1 A1 — `CRIAR_MEMORIAL` destrutivo (perda de dados)

**Problema:** `_handle_create_memorial_command()` (Brain L2960) grava com `FileAccess.open(path, FileAccess.WRITE)` **sem checar existência** — reinvocar o mesmo `modulo_id` apaga o conteúdo anterior.

**Correção:**
```gdscript
var path = MEMORIA_DIR.path_join(target_file)
if FileAccess.file_exists(path):
    return "(módulo '%s' já existe no palácio — use [MEMORIAL] para acrescentar)" % mod_id
var f_write = FileAccess.open(path, FileAccess.WRITE)
```

**Critério de aceite:** chamar `CRIAR_MEMORIAL:modulo_x` duas vezes → 2ª chamada retorna aviso sem sobrescrever; conteúdo original intacto.

### 1.2 R2 — Dupla execução de ação física (fallback × dispatch)

**Problema:** `_detect_user_intent_fallback()` roda em `send_message` (L830) **antes** do LLM responder e executa a ação; se o LLM **também** emitir a tag correspondente (ex.: `[ANIM:belly_dance]`), o `match` do dispatch executa de novo. A guarda `_fallback_handled_this_message` bloqueia a 2ª chamada do fallback (L2396-2397) mas **não** o dispatch do `match`.

**Correção (2 opções, escolher na implementação):**
- **Opção A (recomendada):** no `match` de dispatch, pular cases de ação física quando `_fallback_handled_this_message` for true (early-continue no loop de tags).
- **Opção B:** centralizar no fallback uma lista de tags já executadas e suprimir duplicatas no `match`.

**Critério de aceite:** usuário digita "dance" → dança inicia 1× (som) e a IA responde sem causar 2ª execução mesmo emitindo `[ANIM:belly_dance]`.

### 1.3 R1 — `LER_SCRIPT` duplicado (caso morto + função duplicada)

**Problema:** a tag `LER_SCRIPT` existe em dois cases do mesmo `match`:
- L2169: `"LER_SCRIPT", "READ_SCRIPT", "INSPECIONAR_CODIGO"` → `SessionReporterSubsystem.ler_script`
- L2271: `"SCRIPT_READ", "LER_SCRIPT"` → `SessionReporterSubsystem.read`

O 2º caso **nunca alcança** `LER_SCRIPT` (o 1º vence). Duas funções equivalentes no SessionReporter (`ler_script` e `read`).

**Correção:**
1. Remover o case L2169 (`LER_SCRIPT`/`READ_SCRIPT`/`INSPECIONAR_CODIGO`) — manter o L2271 como canônico.
2. Manter apenas `read` no `SessionReporterSubsystem` (ou `ler_script` + alias); eliminar a função duplicada.
3. Conferir que nenhuma outra chamada externa use o nome removido (grep do projeto).

**Critério de aceite:** `LER_SCRIPT:res://foo.gd` funciona; nenhuma referência órfã a `ler_script`/`read` duplicada.

---

## Fase 2 — Correções Médias (🟠)

### 2.1 A3 — Migrar persistência de aprendizado de `res://` para `user://`

**Problema:** PROFILE_MD_PATH (L19), MEMORIA_DIR (L20) e todas as escritas de perfil/memorial/interesses/rotas/bugs gravam em `res://` — read-only em build exportada.

**Correção:**
1. Criar constantes de usuário:
```gdscript
const PROFILE_MD_PATH := "user://companion_profile.md"
const MEMORIA_DIR := "user://companion_memories/"
```
2. **Bootstrap:** no boot, se `user://` não existir, copiar do `res://` seed (`_ensure_user_palace_from_res()` — ler seed, gravar em user://).
3. Manter leitura com fallback: `res://` se `user://` ausente (compatibilidade com instalações antigas).

**Requisito de design (AGENTS.md):** a documentação oficial continua em `docs/`; o palácio **em runtime** passa a viver em `user://`. O seed em `res://docs/...` permanece como modelo inicial.

**Critério de aceite:** nova sessão cria o palácio em `user://`; edições de perfil/memorial/rotas/bugs persistem; build exportada grava sem falha.

### 2.2 C1 — Expiração temporal da observação ReAct

**Problema:** `_last_react_observation` é limpa apenas no próximo `send_message` (L834) — se a IA age e o usuário não manda nova mensagem (ou manda não-relacionada), a observação fica "presa" indefinidamente. Inconsistente com `_ambush_threat_info`/`_nav_stuck_info` (decay em `_process` L253-261).

**Correção:**
```gdscript
var _react_obs_timer: float = 0.0
const REACT_OBS_LIFETIME := 60.0  # segundos

# no _process existente (junto aos outros decays):
if not _last_react_observation.is_empty():
    _react_obs_timer += delta
    if _react_obs_timer >= REACT_OBS_LIFETIME:
        _last_react_observation = ""
        _react_obs_timer = 0.0

# nos 8 set points: _react_obs_timer = 0.0
```

**Critério de aceite:** observação some após 60s sem nova mensagem; é limpa imediatamente em nova mensagem (comportamento atual preservado).

### 2.3 C2 — Aprendizado alimenta o ReAct

**Problema:** `SET_CONFIG`, `BUGFIX`, `ROUTE`, `MEMORIAL`, `CRIAR_MEMORIAL`, `INTEREST`, `TEMP_MARKER` executam e persistem, mas **não setam** `_last_react_observation` — a IA não "sabe" que aprendeu.

**Correção:** adicionar em cada handler o equivalente a:
```gdscript
_last_react_observation = "MEMORIAL (%s): %s" % [target_file, content.left(120)]
_last_react_observation = "ROTA memorizada: %s" % " → ".join(route)
_last_react_observation = "BUG catalogado: %s" % err
_last_react_observation = "SET_CONFIG: %s=%s" % [key, val]
```

**Critério de aceite:** após a IA memorizar/calibrar, no turno seguinte o prompt contém "Observação Recente do Motor (ReAct)" com o resultado daquela ação.

### 2.4 E1 — `Engine.get_singleton("GameState")` morto

**Problema:** GameState é autoload (`/root/GameState`), não singleton da engine. O primeiro branch de `_get_game_state()` (WorldStateAdmin L103-104) sempre retorna null.

**Correção:** remover o branch morto; manter apenas o fallback via `Engine.get_main_loop().root.get_node("GameState")`.

**Critério de aceite:** `_get_game_state()` retorna o GameState direto; nenhum código consulta `Engine.has_singleton("GameState")`.

### 2.5 E2 — Sussurro "cego" (`look_at_target_interpolated`)

**Problema:** SceneInsight L147 chama `comp.look_at_target_interpolated(...)` — método **inexistente** na CompanionEntity (protegido por `has_method`, então nunca executa). O sussurro espontâneo não faz a Raven olhar para o objeto.

**Correção:** substituir pela API real da Entity:
```gdscript
if comp.has_method("point_at_world_target"):
    comp.point_at_world_target(target_node.global_position, 1.2, target_node)
```
(ou `look_at()` + tween manual, conforme padrão da Entity)

**Critério de aceite:** ao sussurrar sobre um objeto, a Raven vira/look na direção dele.

### 2.6 E4 — `reset_atmosphere()` com índices stale

**Problema:** `remove_bus_effect` reindexa o bus; ao remover em loop por índices guardados, um efeito pode ser removido errado ou sobrar.

**Correção (remover do fim para o início, ou por referência):**
```gdscript
var idxs := [_pitch_effect_idx, _lowpass_effect_idx, _reverb_effect_idx].filter(func(i): return i != -1)
idxs.sort()
for i in idxs.size():
    AudioServer.remove_bus_effect(bus_idx, idxs[idxs.size() - 1 - i])
```
Ou: guardar referência (`AudioEffect*`) em vez de índice e remover por instância (**recomendado** — imune a reindexação).

**Critério de aceite:** `reset_atmosphere()` após múltiplos `set_*` restaura o bus com zero efeitos dinâmicos.

### 2.7 A7 — Feedback de erro do `eval_gdscript` auto-corrigível

**Problema:** quando a Raven gera GDScript inválido via `EXEC_GDSCRIPT`/`EVAL` (ex.: `if x: y else: z` numa linha, rejeitado pelo GDScript), `eval_gdscript()` retorna apenas `"Erro de sintaxe GDScript (%d) ao avaliar expressão."` — **sem a mensagem do parse, sem a linha, sem o snippet do código**. A observação ReAct (Brain L2266) fica genérica e a IA não consegue aprender com o erro — tende a repetir o mesmo padrão nas tentativas seguintes.

**Contexto observado (runtime):** Raven tentou editar a modulação do rádio via metaprogramação e o gerado falhou com `Parse Error: Expected end of statement after expression, found "else" instead` no `gdscript://...gd:4` (linha 4 = 1ª linha do código da IA dentro do wrapper). O erro **é tratado com segurança** (não quebra o jogo; o console só mostra o `push_error` do Godot), mas o feedback à IA é pobre.

**Correção (não há API pública para capturar o texto do `push_error` do `reload()`):**
1. Devolver o **snippet do código que falhou** (truncado, ex.: primeiras 4 linhas + posição da linha/coluna se derivável) junto com o código de erro.
2. Adicionar **sugestão de causa provável** (ex.: "possível `else` na mesma linha do `if` — GDScript exige blocos em linhas separadas") quando o código falhar com `ERR_PARSE_ERROR`.
3. Manter o erro entrando no loop ReAct (`_last_react_observation`) — que já acontece — mas agora com contexto acionável.

```gdscript
if err != OK:
    var snippet := _clamp_snippet(clean_code, 4)
    var hint := "GDScript exige 'else' em linha própria (blocos com indentação)."
    return "Erro de sintaxe GDScript (%d) ao avaliar expressão.\nSnippet:\n%s\nDica: %s" % [err, snippet, hint]
```

**Critério de aceite:** gerar GDScript com `else` ilegal → a resposta ao brain contém o snippet e a dica; no turno seguinte a Raven referencia o erro real (ex.: "corrigindo o else da linha 1") em vez de repetir o padrão. Console permanece com o `push_error` do Godot (ruído aceitável).

---

## Fase 3 — Correções Baixas / Hardening (🟡)

### 3.1 A4 — `memories.log` sem rotação

**Problema:** `CompanionSessionLog` trunca o JSON em 120 eventos (L33-34) mas o espelho `.txt` (append-only, L171-189) cresce indefinidamente.

**Correção:** antes do append, checar tamanho; se `> 512 KB`, renomear para `memories.old.log` e recriar (rotation simples). Ou reescrever o `.txt` a partir dos 120 eventos em memória (espelho fiel).

**Critério de aceite:** `memories.log` nunca excede ~512 KB.

### 3.2 A5 — Persistir calibração de poses

**Problema:** `CompanionAnimationCatalog._runtime_yaw_offsets`/`_runtime_height_offsets`/`_runtime_marker_yaw_offsets` são `static var` — perdidas entre sessões, mesmo com `CompanionConfig` pronto (`seat_yaw_offsets`/`seat_height_offsets` L214-224).

**Correção:** nos setters de calibração, salvar também no `CompanionConfig` via manager (`set_seat_yaw_offset`/`set_seat_height_offset`), que já persiste em `user://companion_config.tres`.

**Critério de aceite:** calibrar pose → reiniciar jogo → offset reaplicado no boot (hidratação já existe no Manager L196-204).

### 3.3 Cleanup de dead code (opcional — agrupar)

| Item | Ação |
|------|------|
| `_num()` (Entity L815-827) | Remover (duplica `_extract_first_num`, nunca chamada) |
| `undo_last()` (HotFix L103) | Remover wrapper |
| `TesteMetaSubsystem.gd` | Deletar arquivo; template já é string em `create_custom_subsystem` |
| Path `res://../docs` (SessionReporter L108) | Remover 1º alvo do array |
| `_stuck_frames` (Entity L86) | Remover campo morto ou usá-lo na decisão real |

---

## Fase 4 — Refatorações Estruturais (separar em plano próprio)

Redundâncias de larga escala, **não** incluir nas Fases 1-3:

| Item | Descrição | Plano sugerido |
|------|-----------|----------------|
| R3 | `ANIM_PATHS` (Entity L128-158) duplica `CompanionAnimationCatalog` | Unificar no catálogo; remover fallback |
| R4 | 3× `find_node_in_scene` idênticos | Helper na `CompanionSubsystemBase` |
| R5 | Telemetria triplicada (Ping/SceneImmune/SessionReporter) | Fundir em SessionReporter |
| R6 | 5 configs de IA com ~300 linhas de boilerplate | Extrair `AIProviderBase` (Template Method) |

---

## Ordem de Execução Recomendada

1. **Fase 1.1 (A1)** — 10 min, risco zero, evita perda de dados
2. **Fase 1.3 (R1)** — 15 min, risco baixo, remove dead code
3. **Fase 2.4 (E1)** — 5 min, risco zero, remove branch morto
4. **Fase 2.6 (E4)** — 10 min, risco baixo, corrige áudio residual
5. **Fase 1.2 (R2)** — 30 min, risco médio, requer teste de dupla execução
6. **Fase 2.2/2.3 (C1/C2)** — 20 min, risco baixo
7. **Fase 2.5 (E2)** — 10 min, risco baixo
8. **Fase 2.7 (A7)** — 15 min, risco baixo, requer teste com GDScript inválido via chat
9. **Fase 2.1 (A3)** — 45 min, requer teste de bootstrap/migração
10. **Fase 3** — 30 min, hardening

## Validação

Após cada fase, rodar:
```bash
# Check de sintaxe dos scripts alterados (projeto raiz)
Godot_v4.7-stable_win64_console.exe --headless --path . --check-only --script "res://WHISPER-GODOT/scripts/game/companion/CompanionAgentBrain.gd"
Godot_v4.7-stable_win64_console.exe --headless --path . --check-only --script "res://WHISPER-GODOT/scripts/game/companion/CompanionEntity.gd"
```
- Fase 1.1: teste funcional duplo `CRIAR_MEMORIAL`
- Fase 1.2: teste "dance" com e sem tag da IA
- Fase 2.1: sessão nova → palácio em `user://`; export smoke-test de gravação
- Fase 2.7: pedir `EXEC_GDSCRIPT` com `else` ilegal → observar erro com snippet + dica no ReAct

---