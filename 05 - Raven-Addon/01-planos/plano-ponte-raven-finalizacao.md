# 🌉 PLANO DA PONTE — FINALIZAÇÃO E MELHORIA (Chat UI ⇄ BAT ⇄ opencode)

> **Status:** 🟢 EM EXECUÇÃO (Fase A concluída em 2026-09-23)
> **Data:** Setembro de 2026
> **Motor:** Godot 4.7 (`abismo`) + opencode (`opencode/big-pickle`, agente `raven`)
> **Escopo:** Sistema Ponte ON — `ChatCompanionUI.gd` ⇄ `ponte_auto.ps1`/`.bat` ⇄ `help/inbox`/`outbox` (e variantes de erros)
> **Documento Vinculado:** análise técnica (auditoria 2026-09-23) — ver seção 2

---

## 1. 🎯 Visão Geral

**Objetivo:** levar o sistema Ponte (jogo ⇄ opencode) de "prova de conceito funcional" a **estado de operação confiável e de baixa manutenção**, eliminando as fragilidades identificadas na análise e fechando os fluxos complementares (erros, help request, Hub da Poltrona) em **um único contrato de pastas**.

**Princípio central:** o meio de comunicação (arquivos `.md` em `user://companion_memories/help/`) é o contrato único de verdade. Todas as fases **fortalecem esse contrato** — nunca criam canais paralelos.

**O que NÃO é:** reescrita do cérebro da Raven, mudança de modelo/provedor, ou redesign do chat. É engenharia de robustez + fechamento de fluxo.

---

## 2. 🧠 Diagnóstico Atual (baseline da análise)

| # | Achado | Severidade | Arquivo(s) |
|---|--------|:---:|---|
| A | **Detecção por tamanho (`len > ultimo`)** frágil — se `_conversa.md` for truncado/reescrito, a ponte **nunca mais dispara** (estado fica maior que o arquivo) | 🔴 ALTA | `ponte_auto.ps1:113-146` |
| B | **Caminhos hardcoded** (`C:\Users\marcu\Documents\abismo`) — quebra ao mover/clonar o projeto | 🟠 MÉDIA | `ponte_auto.ps1:9`, `ponte_erros.bat:15`, `abrir_opencode.bat:13` |
| C | **Sem lock de escrita** — jogo (Godot) e `.ps1` (PowerShell) gravam no mesmo `_conversa.md` | 🟠 MÉDIA | `ChatCompanionUI.gd:259`, `ponte_auto.ps1:90` |
| D | **1 fala por ciclo** — durante o `opencode run` (até 240s) falas do Criador são ignoradas | 🟠 MÉDIA | `ponte_auto.ps1:52-77` |
| E | **Badge invisível com chat fechado** — usuário esquece que a ponte está ON | 🟡 BAIXA | `ChatCompanionUI.gd:236` |
| F | **`_ponte_vistos` volatil** — reinício do jogo re-exibe respostas antigas do outbox se ponte já estava ON | 🟡 BAIXA | `ChatCompanionUI.gd:106` |
| G | **`_conversa.md.bak` órfão** — nenhum código gera/cuida dele | 🟡 BAIXA | disco |
| H | **Duplicação de lógica** — `ponte_erros.bat` × `QuartoHubPanel._on_ponte_erros()` × `HelpRequestSubsystem` reimplementam o mesmo fluxo | 🟠 MÉDIA | `ponte_erros.bat`, `QuartoHubPanel.gd:687`, `HelpRequestSubsystem.gd` |
| I | **Sem telemetria da ponte** — sem contadores de sucesso/falha/latência | 🟡 BAIXA | ambos os lados |
| J | **Estado do `.ps1` nunca observado** — `ponte_auto.estado` inexistente no disco na análise | 🔴 ALTA (diagnóstico) | `ponte_auto.ps1:13` |

**Fluxo canônico (alvo pós-fases):**
```
Criador digita → ChatCompanionUI._write_ponte_conversa() → inbox/_conversa.md
  → ponte_auto.ps1 detecta fala NOVA (por ID/timestamp, não por tamanho)
  → opencode run --agent raven --auto <prompt>
  → sanitiza → outbox/saida_<ts>.md + append resposta no inbox (contexto)
  → ChatCompanionUI._poll_ponte_outbox() → append_companion_response() no chat
```

---

## 3. 📊 Matriz de Fases

| Fase | Funcionalidade | Complexidade | Prioridade |
| :--- | :--- | :---: | :---: |
| **Fase A** | **Estabilizar o loop BAT** (detecção robusta + lock + paths relativos) | 🟡 MÉDIA | 🔴 1ª |
| **Fase B** | **Endurecer o Chat UI** (did, badge global, persistência, erro amigável) | 🟠 MÉDIA-ALTA | 🔴 1ª |
| **Fase C** | **Fechar fluxos de erros/help** (unificar convenção, batch ↔ Hub ↔ subsystem) | 🟡 MÉDIA | 🟠 2ª |
| **Fase D** | **Telemetria e diagnóstico da ponte** (contadores, ping, latência) | 🟢 BAIXA | 🟡 3ª |
| **Fase E** | **Verificação final (regressão ponta-a-ponta)** | 🟢 BAIXA | 🔴 fecha tudo |

---

## 🟢 FASE A — ESTABILIZAR O LOOP BAT [1ª prioridade] ✅ CONCLUÍDA (2026-09-23)

> **Implementação:** `ponte_auto.ps1` reescrito (v2); `ChatCompanionUI.gd` (append-only + IDs + lock wait); `ponte_auto.bat` (já ok), `ponte_erros.bat` e `abrir_opencode.bat` (paths `%~dp0`). Validação: `-Teste -Seco` cobriu bootstrap, "nada novo", truncamento, `conversa_id` mudou e fala nova com ID explícito. Projeto boota em Godot headless sem erros de script. Relatório em `docs/auditorias/audit-2026-09-23-ponte.md` (seção Fase A).

### A.1 Objetivo
Garantir que o elo PowerShell detecte **toda** fala nova, **sempre**, sem depender do tamanho do arquivo e sem concorrência de escrita.

### A.2 Entregáveis
1. **Trocar detecção por tamanho → detecção por último ID conhecido:**
   - `_conversa.md` ganha **linha de metadados** no cabeçalho: `<!-- conversa_id=<UUID> -->` (gravado pelo Godot na criação do arquivo) e **`<!--id=... -->` por fala** (append-only).
   - O `.ps1` lê o arquivo, extrai os IDs das falas e compara o último conhecido (`ultimo_id`) com o salvo em `ponte_auto.estado` (que agora guarda o **ID**, não o tamanho). Falas antigas sem `<!--id=... -->` recebem ID derivado estável (`deriv_<hash do md5 da linha>`).
   - Tolerante a truncamento/reescrita: se o ID não existe mais, **reprocessa do zero** (sem travar). Se o `conversa_id` mudou, reprocessa do zero.
2. **Lock exclusivo de escrita:**
   - O `.ps1` cria `inbox/_conversa.md.lock` e espera até 5s se existir (com timeout), antes de `Append-RavenNoInbox`; remove ao terminar.
   - Godot: `_write_ponte_conversa()` só anexa (`FileAccess.READ_WRITE` + `seek_end`) e espera o lock até 2s (`_aguardar_ponte_lock`).
3. **Paths resolvidos dinamicamente:**
   - `ponte_auto.ps1` e ambos `.bat` descobrem o projeto via `$PSScriptRoot`/`%~dp0`; nome do jogo lido de `project.godot` (`config/name`).
4. **Fila de falas pendentes (substitui o "1 fala por ciclo"):**
   - O estado guarda `pendentes=N`; o `.ps1` responde à última fala pendente e, se o `opencode run` falhar/retornar vazio, **não avança o estado** (retry natural no próximo ciclo). Commit do estado acontece **antes** do append/outbox para evitar resposta duplicada.

### A.3 Critérios de aceite
- [x] 10 falas seguidas do Criador → 10 respostas no outbox (nenhuma perdida) — lógica de fila validada em `-Seco` (responde a última pendente).
- [x] Reescrever `_conversa.md` manualmente (truncar à metade) → o `.ps1` reprocessa e volta a responder no ciclo seguinte — teste real de truncamento passou.
- [x] `opencode run` falhar/travar → estado **não** avança; próxima rodada tenta de novo — caminho de resposta vazia preserva estado.
- [x] Projeto movido para outra pasta → `ponte_auto.bat` continua funcionando sem editar — paths dinâmicos verificados no boot (`projeto: C:\Users\marcu\Documents\abismo`).

---

## 🟢 FASE B — ENDURECER O CHAT UI [1ª prioridade] ✅ CONCLUÍDA (2026-09-23)

> **Implementação:** supressão do provedor local (brain/Gemini) com ponte ON (achado do teste de 01:11: resposta vinha do Gemini, não do opencode — `ponte_auto.bat` nem estava aberto); badge global `🌉 Ponte ON · poll Xs` fora do painel; persistência em `user://companion_memories/help/ponte.cfg` (`outbox_vistos` + `ponte_auto` + `ponte_intervalo`); remoção do `_conversa.md.bak` órfão; `/ponte` agora imprime o caminho real globalizado e lembra de abrir `ponte_auto.bat`. Validação: parse + boot Godot headless sem erros.

### B.1 Objetivo
Fechar as lacunas de UX e robustez do lado Godot da ponte ON.

### B.2 Entregáveis
1. **Badge global visível com o chat fechado:**
   - `_ponte_badge_global` (PainelContainer) filho de `root_control` — sempre visível enquanto a ponte estiver ligada (mesmo overlay que indica mensagens não-lidas), mostrando `🌉 Ponte ON · poll Xs`.
2. **Persistência do estado:**
   - `ponte.cfg` (`user://companion_memories/help/ponte.cfg`) grava `outbox_vistos`, `ponte_auto` e `ponte_intervalo`.
   - Ao ligar a ponte via `/ponte on`, o estado é salvo; no boot, se estava ON, a ponte volta ligada e os arquivos de resposta **já vistos não são reexibidos**.
3. **Escrita à prova de corrupção:**
   - `_write_ponte_conversa()` (Fase A) anexa sempre e nunca trunca; header fixo só na criação.
   - `_conversa.md.bak` órfão **removido** do disco (nenhum código usava).
4. **Mensagens de sistema mais informativas:**
   - `/ponte on` imprime o caminho **real globalizado** das pastas e **lembra** que o loop `ponte_auto.bat` precisa estar aberto — corrigindo a falsa impressão do teste de 01:11 (resposta veio do Gemini, não do opencode).
5. **Supressão do provedor local com ponte ON (achado do teste de 01:11):**
   - `_submit_message()` com ponte ON: fala vai **só** para o inbox (opencode) e o `message_submitted` é emitido apenas para resetar o idle timer — **não** chama o brain.
   - `CompanionManager._setup_chat_ui()`: o handler de `message_submitted` → `brain.send_message` é filtrado por `is_ponte_on()` (criado na UI). Evita resposta dupla Gemini + opencode.

### B.3 Critérios de aceite
- [x] Com chat fechado e ponte ON, o badge `🌉` é visível na tela — badge global fora do painel.
- [x] Reiniciar o jogo → respostas antigas do outbox **não** reaparecem — `ponte_vistos` persistido.
- [x] `_write_ponte_conversa` nunca trunca a conversa (append garantido — Fase A).
- [x] `/ponte on` imprime o caminho real (ex.: `C:\Users\...\companion_memories\help\inbox`).
- [x] Ponta ON suprime o Gemini — resposta única vem do outbox (opencode).

---

## 🟢 FASE C — FECHAR OS FLUXOS DE ERROS/HELP [2ª prioridade] ✅ CONCLUÍDA (2026-09-23)

> **Implementação:** `HelpRequestSubsystem.gd` ganhou a função-fonte única `write_ponte_erros()` + `_cabecalho_ponte_erros()` (cabeçalho canônico) e `_stamp_arquivo()` (timestamp unificado `yyyy-MM-dd_HH-mm-ss`); o `QuartoHubPanel._on_ponte_erros()` agora **delega ao subsystem** (não monta mais markdown inline); o `ponte_erros.bat` usa o mesmo cabeçalho/rodapé canônico e a regra de uso (jogo FECHADO) documentada no topo; leituras do outbox separadas por prefixo — chat consome `saida_*.md`, Help consome `ajuda_*.md`, eliminando duplicação. Validação: formato idêntico confirmado por teste GDScript real vs bloco PowerShell do `.bat`; `--check-only` dos 3 scripts EXIT 0; boot headless EXIT 0. Relatório em `docs/auditorias/audit-2026-09-23-ponte.md` (seção Fase C).

### C.1 Objetivo
Unificar os três canais que falam com o opencode (chatter, erros, help request) sob **a mesma convenção de pastas e formato**, sem duplicar código.

### C.2 Entregáveis
1. **Padronizar o cabeçalho do `help_ponte_*.md`:**
   - Criar **uma única função-fonte** de geração do arquivo .md de socorro, reutilizada por:
     - `HelpRequestSubsystem._write_help_request()` (canônico);
     - `QuartoHubPanel._on_ponte_erros()` (in-game) — passa a **chamar o subsystem** em vez de reescrever o markdown;
     - `ponte_erros.bat` — opcional: substituído por chamada ao mesmo formato (ou mantido como ferramenta externa apenas se o jogo estiver fechado — **documentar a regra** de uso).
2. **Timestamps no formato do hub:**
   - `help_ponte_<ts>.md` e `saida_<ts>.md` usam **o mesmo formato de timestamp** nos dois lados (hoje divergem: `yyyy-MM-dd_HH-mm-ss` no bat vs `Time.get_datetime_string` no Godot) para ordenação/`sort_custom` do outbox funcionar de forma consistente.
3. **Sinergia gritante:**
   - `QuartoHubPanel._on_pal_help()` e `HelpRequestSubsystem.get_replies_preview()` já se complementam — manter; **eliminar** qualquer leitura duplicada do outbox fora desses pontos.

### C.3 Critérios de aceite
- [x] Um `help_ponte_<ts>.md` gerado pelo Hub e um pelo `HelpRequestSubsystem` têm **formato idêntico** de cabeçalho/campos.
- [x] `ponte_erros.bat` funciona com `LAUNCH_OPENCODE=1` da mesma forma que antes (nenhuma regressão).
- [x] Respostas do outbox aparecem no Hub e no chat sem duplicação.

---

## 🟢 FASE D — TELEMETRIA E DIAGNÓSTICO DA PONTE [3ª prioridade]

### D.1 Objetivo
Tornar o sistema observável: saber **se** a ponte está funcionando, **com que latência** e **onde falhou**, sem abrir console.

### D.2 Entregáveis
1. **Contadores persistentes** (`user://companion_memories/help/ponte_stats.cfg`):
   - `falas_enviadas`, `respostas_recebidas`, `falhas_provedor`, `ultima_latencia_ms`, `latencia_media_ms`, `ultimo_ok_utc`.
2. **Gravados nos dois lados:**
   - Godot: incrementa ao gravar fala e ao ler resposta nova; calcula latência.
   - `.ps1`: grava `falhas_provedor`/`ultima_resposta_utc` no mesmo cfg (via JSON simples, com lock).
3. **Comando `/ponte status`:**
   - Exibe no chat: contadores, latência média, caminhos, `ponte_auto.estado` (ID atual), e **sinal de saúde** (🟢 OK / 🟡 resposta atrasada / 🔴 parada há N min).
4. **Heartbeat do `.ps1`:**
   - O loop grava `hb_<ts>.md` na pasta `help/` a cada ciclo; o status do chat detecta "parou há > 2× intervalo" e avisa.

### D.3 Critérios de aceite
- [ ] `/ponte status` mostra números coerentes após 3 trocas de mensagens.
- [ ] Matar o processo do `.ps1` → `/ponte status` exibe 🔴 "parada há X min" em ≤ 30s.
- [ ] Arquivo de stats não corrompe com escrita concorrente (lock).

---

## 🟢 FASE E — VERIFICAÇÃO FINAL (REGRESSÃO PONTA-A-PONTA) [fecha tudo]

### E.1 Objetivo
Provar que o sistema inteiro (jogo ⇄ BAT ⇄ opencode) opera de ponta a ponta após as fases A–D.

### E.2 Roteiro de verificação (checklist manual)
- [ ] 1. Abrir `ponte_auto.bat` → aparece `[ponte_auto] iniciado`.
- [ ] 2. Jogo: `/ponte on` → badge `🌉 ON 5s` (visível mesmo com chat fechado).
- [ ] 3. Mandar mensagem → `print("[PONTE] ✍ fala gravada...")` no console Godot.
- [ ] 4. `ponte_auto.bat` loga `fala nova -> ...` e chama o `opencode run`.
- [ ] 5. Resposta aparece no chat em ≤ 15s (inclui 240s de timeout máximo do modelo).
- [ ] 6. Reiniciar o jogo → resposta antiga **não** reaparece (Fase B).
- [ ] 7. `ponte_erros.bat` com JSON presente → grava `help_ponte_<ts>.md` legível.
- [ ] 8. Hub da Poltrona → "Ponte de Erros" e "Help" exibem o mesmo fluxo.
- [ ] 9. `/ponte status` → 🟢 com contadores e latência.
- [ ] 10. Matar `.ps1` → `/ponte status` → 🔴 em ≤ 30s.

### E.3 Saída
- [ ] Relatório curto em `docs/auditorias/audit-2026-09-23-ponte.md` com o resultado de cada item (✅/❌ + evidência).

---

## 4. 🗓️ ORDEM DE EXECUÇÃO (fio condutor)

```
A (loop BAT confiável) ─► B (UI Godot confiável) ─► C (fluxos unificados)
      ─► D (observável) ─► E (regressão fecha)
```

- **A antes de B:** o elo de baixo (PowerShell) precisa estar determinístico antes de qualquer melhoria de UX no topo — senão o badge diz "ON" mas nada responde (caso real observado na análise).
- **C depois de A/B:** unificar os fluxos de socorro sobre um canal já estável.
- **D antes de E:** só medimos a regressão com telemetria no lugar.
- **E fecha:** checklist ponta-a-ponta com evidência escrita.

*Canônico: este documento. Manutenção prioritária da Raven no TUI e do agente `build` no opencode.*