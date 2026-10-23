# Autonomia & Verbos de Controle ("fique livre", "me siga", "vem aqui") — 2026-09-21

> **Escopo:** comportamento autônomo da Raven (rotinas), verbos de controle do usuário e a sobreposição do usuário sobre a autonomia.
> **Público:** documentação técnica do addon `raven_copilot`.
> **Relacionados:** `plano-direcao-de-cena-por-marker.md` (§1.9 — uso no contexto da direção de cena), `plano-autonomia-cognitiva-permissoes.md`, `plano-zero-tokens-camadas-deterministicas.md`.

---

## 1. Visão Geral — três mecanismos

| Mecanismo | Onde | Papel |
| :--- | :--- | :--- |
| **Ciclo autônomo (rotinas)** | `AutonomousRoutineSubsystem` | A Raven decide sozinha o que fazer (loop contínuo) |
| **Verbos de controle** | `CompanionTagRouter` | `[SEEK]`/`[STAY]`/`[WAYPOINT]`/`[ROTINA]` — o usuário redireciona |
| **Bypass semântico (zero-LLM)** | `SemanticInterpreterSubsystem` | Transforma fala natural em tag **antes** do LLM |

---

## 2. Ciclo Autônomo — matemática (verificada)

### 2.1 Gatilho de entrada (idle) — só quando NÃO há rotina ativa

```
on_tick:  _idle_elapsed += delta
          dispara se  _idle_elapsed >= idle_trigger_seconds (90s)
                  E   now - _last_idle_trigger_at >= IDLE_REARM_SECONDS (300s)
          → _last_idle_trigger_at = now; _idle_elapsed = 0
          → _trigger_auto_routine_if_safe() → start_routine("auto")
```

- `_last_idle_trigger_at` nasce em `-1e9` → o **primeiro** disparo sai logo após os 90s.
- Gate de segurança (`_trigger_auto_routine_if_safe`): jogo em estado **IDLE** e player **não** em `point_click`. É isso que **adia** a rotina durante uma direção de cena.

### 2.2 Loop da rotina — contínuo, sem rearm interno

- `routine_duration = base_duration × duration_multiplier` — bases **75-140s** (alquimia 90, estudo 75, repouso 120, sono 140); **interesse** = 60s fixo; `duration_multiplier` default **1.0**.
- Ao terminar (`routine_timer ≥ routine_duration`): usa `follow_up` da rotina; senão `choose_autonomous_action()` → `start_routine(próxima)`. **Nunca se encerra sozinho** — o rearm de 300s **não** vale dentro do loop.
- `choose_autonomous_action()`: pesquisa cognitiva (probabilidade **0.33-0.9** escalada pela dominância do memorial) → senão visita um interesse (~50%) → senão a rotina de maior score do memorial.

### 2.3 Saída do loop

`stop_routine()` é a **única** saída. Hoje é acionado por:
- comando de subsistema `"parar"/"stop"/"cancelar"/"follow"/"seguir"`;
- `MarkerDirector.activate()` (ao dirigir uma cena);
- `_on_cleanup()`;
- **verbos de controle do usuário** (ver §4).

> `reset_idle_timer()` (na interação) só zera `_idle_elapsed` — **não** para o loop.

---

## 3. Verbos de controle (o que cada um faz)

| Comando do usuário | Tag | Efeito |
| :--- | :--- | :--- |
| "vem aqui" (nome) | `[WAYPOINT:nome]` / `[MOVER:nome]` / `[GOTO:nome]` | navega ao marker; ao chegar, volta ao FOLLOW |
| "vem aqui" (coordenada) | `[MOVER:x,y,z]` | ida única; ao chegar, volta ao FOLLOW |
| "me siga" | `[SEEK]` / `[SEGUIR]` / `[FOLLOW]` | `set_following(true)` — retoma o seguimento |
| "passear" / "explorar" | `[WAYPOINT:explorar\|passear\|andar]` / `[MOVER:explorar]` | `explore_direction(6.0)` — **passeio único de ~6m** (não é estado persistente) |
| "fique" / "aguarde" | `[STAY]` / `[FICAR]` / `[AGUARDAR]` | `set_following(false)` — permanece no lugar |
| "fique livre" (estado real) | `[ROTINA:auto]` (+ variantes) | `start_routine("auto")` — **loop contínuo** (§2) |

---

## 4. Sobreposição do usuário sobre a autonomia (implementado 2026-09-21)

**Problema:** os verbos de controle só chamavam `set_following()`, que é **ortogonal** a `is_routine_active`. Ou seja, "me siga" durante uma rotina ativa deixava a Raven num estado híbrido (seguia **e** o loop continuava).

**Solução** — `CompanionTagRouter._override_autonomous_routine(comp_mgr)`: se houver rotina ativa, encerra via `execute_subsystem_command("AutonomousRoutineSubsystem", "parar", {})`. Chamado **antes** de agir em:
- `[SEEK]`/`[SEGUIR]`/`[FOLLOW]`
- `[STAY]`/`[FICAR]`/`[AGUARDAR]`
- `[WAYPOINT]`/`[MOVER]`/`[NAVIGATE]`/`[GOTO]` — **exceto** quando a tag não tem destino (falha motora honesta **não** interrompe a rotina)

**Princípio:** verbo explícito do usuário **sobrepõe** a autonomia (mesmo princípio do `MarkerDirector.activate()`).

---

## 5. "Fique livre" determinístico (zero-LLM)

"Fique livre" **não** tinha mapeamento → dependia do LLM (podia virar um passeio de 6m via `[WAYPOINT:passear]`, ou nada). Agora o `SemanticInterpreterSubsystem._score_intent()` (bloco 4b) reconhece a frase e despacha `[ROTINA:auto]` **antes do LLM** (Guarda 2 do `CompanionAgentBrain`, zero tokens), com ack próprio (`AUTONOMY_ACKS`).

Frases reconhecidas: `"fique livre"`, `"fica livre"`, `"fique à vontade"`, `"faça o que quiser"`, `"faz o que quiser"`, `"solta as rédeas"`, `"por conta própria"`, `"autonomia"`.

**Regressão garantida:** `"fique no balcão"` continua virando `[WAYPOINT:balcao]` (não autonomia).

---

## 6. Robustez — interesse autônomo sem nó na cena

Se a escolha automática cair num **interesse cujo nó não existe** na cena, `start_interest_routine()` retornava sem ativar nada (no-op silencioso). Agora `start_routine()` assume uma **rotina física de reserva** (`programacao`) — a Raven nunca fica parada.

---

## 7. Verificação (E2E headless, cena `quarto_staging.tscn` + companion real)

**Override (tags por texto bruto via `route_and_dispatch_actions`):**
```
[1 PASS] [ROTINA:auto] iniciou o loop (rotina escolhida: "mesa_quarto")
[2 PASS] [SEEK] interrompeu o loop
[3 PASS] [ROTINA:auto] -> [STAY] interrompeu o loop
[4 PASS] [ROTINA:alquimia] -> [WAYPOINT:explorar] interrompeu o loop
[5 PASS] [MOVER] sem destino NAO interrompeu o loop
```

**Bypass semântico (`try_intercept`):**
```
[1 PASS] 'fique livre'        -> tag=[ROTINA:auto] | loop ATIVO | ack de autonomia
[2 PASS] 'me siga'            -> tag=[SEEK:_player] | loop ENCERRADO
[3 PASS] 'faça o que quiser'  -> tag=[ROTINA:auto] | loop ATIVO
[4 PASS] 'vem aqui'           -> tag=[SEEK:_player] | loop ENCERRADO
[5 PASS] 'fique no balcao'    -> tag=[WAYPOINT:balcao] (NÃO capturado pela autonomia)
```

`--check-only` EXIT=0 nos arquivos alterados.

---

## 8. Notas & pendências conhecidas

1. **Conversa sem tag não para o loop:** uma interação puramente conversacional chama `reset_idle_timer()` (zera o idle), mas **não** encerra uma rotina em curso. Só um verbo de controle (§4) ou `stop_routine()` o faz. Comportamento atual de propósito.
2. **Rearm (300s) é do gatilho**, não do loop — cenas curtas retomam em ~90s; após um disparo adiado pelo gate, o ciclo reabre em até ~300s.

---

## 9. Arquivos alterados

- `addons/raven_copilot/scripts/core/CompanionTagRouter.gd` — `_override_autonomous_routine()` + chamadas em `SEEK`/`STAY`/`WAYPOINT`.
- `addons/raven_copilot/subsystems/SemanticInterpreterSubsystem.gd` — bloco 4b (`_score_intent`), `AUTONOMY_ACKS`, ack de `[ROTINA]` em `_pick_acknowledge`.
- `addons/raven_copilot/subsystems/AutonomousRoutineSubsystem.gd` — fallback de rotina física quando o interesse autônomo não existe na cena.
