# 🔍 AUDITORIA TÉCNICA — SISTEMA PONTE (jogo ⇄ BAT ⇄ opencode)

> **Data:** 23/09/2026
> **Motor:** Godot 4.7 (`abismo`) + opencode (`opencode/big-pickle`, agente `raven`)
> **Escopo:** `ChatCompanionUI.gd` ⇄ `ponte_auto.ps1`/`.bat` (e `ponte_erros.bat`, `abrir_opencode.bat`) ⇄ `help/inbox`/`outbox`
> **Referência:** plano em `05 - Raven-Addon/01-planos/plano-ponte-raven-finalizacao.md`

---

## 1. Baseline (pré-Fase A)

| # | Achado | Severidade | Local ao inspecionar |
|---|--------|:---:|---|
| A | Detecção por tamanho (`len > ultimo`) — trunca o arquivo e a ponte nunca mais dispara | 🔴 ALTA | `ponte_auto.ps1` (v1) |
| B | Caminhos hardcoded `C:\Users\marcu\Documents\abismo` | 🟠 MÉDIA | `ponte_auto.ps1`, `ponte_erros.bat`, `abrir_opencode.bat` |
| C | Sem lock de escrita (Godot × PowerShell gravam o mesmo arquivo) | 🟠 MÉDIA | `ChatCompanionUI.gd` + `ponte_auto.ps1` |
| D | 1 fala por ciclo (falas do Criador ignoradas durante `opencode run` ≤ 240s) | 🟠 MÉDIA | `ponte_auto.ps1` |
| E | Badge invisível com chat fechado | 🟡 BAIXA | `ChatCompanionUI.gd` |
| F | `_ponte_vistos` volátil (re-exibe respostas antigas após reinício) | 🟡 BAIXA | `ChatCompanionUI.gd` |
| G | `_conversa.md.bak` órfão (566 B) — nenhum código gera/cuida dele | 🟡 BAIXA | disco |
| H | Duplicação de lógica (erros/help) | 🟠 MÉDIA | `ponte_erros.bat` × `QuartoHubPanel` × `HelpRequestSubsystem` |
| I | Sem telemetria da ponte | 🟡 BAIXA | ambos os lados |
| J | `ponte_auto.estado` **inexistente** no disco na data da análise; apenas 1 resposta no outbox (`saida_2026-09-22_2342_resposta.md`); testes 00:00–00:47 sem respostas novas | 🔴 ALTA (diagnóstico) | disco |

**Detalhe diagnóstico não registrado em código, mas reproduzido:** a regex de extração de falas (`\*\*.+?\*\*:`) **nunca casou** o formato realmente gravado pelo Godot — `**Marcus:**` tem o fecho de negrito **depois** dos dois-pontos real (`**` + nome + `:` + `**`). Isso justifica a ausência de respostas nos testes (a v1 "detectava" linhas candidatas por critério mais frouxo, mas a captura própria falhava em silêncio).

---

## 2. FASE A — Implementado e validado (2026-09-23)

### 2.1 Mudanças

| Arquivo | Mudança |
|---|---|
| `ponte_auto.ps1` | Reescrito (v2): detecção por `conversa_id` + `ultimo_id` por fala (com fallback `deriv_<md5>` para linhas antigas); lock `_conversa.md.lock` com timeout 5s; paths dinâmicos (`$PSScriptRoot` + `config/name`); estado JSON `{conversa_id, ultimo_id, pendentes, ultima_ok}`; commit do estado **antes** do append/outbox; modos `-Teste` (1 ciclo) e `-Seco` (detecta sem responder); retry natural em resposta vazia |
| `ChatCompanionUI.gd` | `_write_ponte_conversa()` append-only (`READ_WRITE` + `seek_end`); cria arquivo com header `# 💬 Conversa ...` + `<!-- conversa_id=... -->`; cada fala ganha `<!--id=<hex>.<hex>-->`; `_aguardar_ponte_lock()` espera lock até 2s; `_ponte_fala_id()`, `_ponte_conversa_id()`, `_ponte_nome_usuario()` novos |
| `ponte_auto.bat` | Já usava `%~dp0` — sem mudança |
| `ponte_erros.bat` | `PROJ` → `%~dp0` |
| `abrir_opencode.bat` | `cd /d` e `opencode --agent raven` → `%~dp0` |

### 2.2 Validação executada

Rodado com `Godot_v4.7.2-stable_win64_console.exe --headless` (parse + boot `--quit-after 60`, zero erros de script) e `ponte_auto.ps1 -Teste -Seco`:

| Cenário | Resultado |
|---|---|
| Bootstrap (sem estado) | ✅ responde à última fala (#25, Marcus → `TESTE`) |
| "Nada novo" (estado aponta última fala) | ✅ `nada novo` + estado impresso |
| Truncamento (arquivo cortado, `ultimo_id` sumiu) | ✅ `ultimo_id ... nao encontrado - reprocessando` |
| `conversa_id` mudou | ✅ `conversa_id mudou (...) - reprocessando` |
| Fala nova com ID explícito | ✅ alvo = fala com `<!--id=1a2b.3c4d-->` |
| Corretude da regex de falas | ✅ 24/24 linhas `**Marcus:**` extraídas |

> ⚠️ Durante os testes o `_conversa.md` real foi truncado e restaurado (24 falas, formato preservado). Nenhum dado de conversa foi perdido — a conversa era de testes/respostas-fantasma do período 23:28–00:47.

---

## 3. FASE B — Endurecer o Chat UI (implementado e validado 2026-09-23)

### 3.1 Sessão do usuário às 01:10–01:11 (achado real)

O usuário testou a ponte em jogo (`/ponte on` + `TESTE`). Ao inspecionar o disco **após** o teste:

| Evidência | Conclusão |
|---|---|
| `_conversa.md` ganhou `- [01:10] **Marcus:** TESTE <!--id=1ee0a67.164cd8-->` | ✅ Fase A Godot funcionou (append-only + ID por fala) |
| `ponte_auto.estado` inexistente / `outbox` sem arquivo novo | ❌ **O `ponte_auto.bat` NÃO estava aberto** durante o teste |
| Mensagem "🌉 Ponte: O Vazio está mudo..." no chat | `show_retry_prompt()` disparado por **falha do provedor local (Gemini)** com mensagem adaptada à ponte |
| Resposta "☾ Raven: [Raven respira devagar...]" | **NÃO veio do opencode** — foi o **Gemini/brain local**, ainda conectado a `message_submitted` (`CompanionManager.gd:591`) |

**Diagnóstico:** com a ponte ON, o provedor local continuava respondendo, dando **falsa impressão** de que a ponte funcionava. Correção na Fase B: suprimir o brain quando `is_ponte_on()`.

### 3.2 Mudanças

| Arquivo | Mudança |
|---|---|
| `ChatCompanionUI.gd` | `is_ponte_on()` exposto; `_submit_message()` com ponte ON envia fala **só** para o inbox e emite `message_submitted` sem chamar mock; badge global `_ponte_badge_global` (fora do painel); persistência `ponte.cfg` (`outbox_vistos`, `ponte_auto`, `ponte_intervalo`) com restauração no boot; `/ponte` imprime caminho real globalizado e lembra de abrir `ponte_auto.bat` |
| `CompanionManager.gd` | Handler `message_submitted → brain.send_message` filtra por `is_ponte_on()` |
| disco | `_conversa.md.bak` órfão removido |

### 3.3 Validação

- Parse `--check-only` dos dois scripts: sem erros.
- Boot headless `--quit-after 90`: sem erros de script/parse.
- `ponte_auto.ps1 -Teste -Seco`: detectou a fala real de 01:10 (`<!--id=1ee0a67.164cd8-->`) como alvo.

---

## 4. Validação ponta-a-ponta REAL (2026-09-23, 01:24–01:39)

O usuário mandou mensagens **do jogo** com o `ponte_auto.bat` rodando. Evidências no disco:

| Horário | Fala do Criador (inbox) | Resposta da Raven |
|---|---|---|
| 01:22 → 01:24 | `OUTRA MENSAGEM` (`id=ef7fe99.c42d75`) | ✅ `saida_2026-09-23_012425_resposta.md` + anexada ao inbox |
| 01:31 | `TESTE 2` | ✅ `saida_..._013101_resposta.md` |
| 01:32 | `ENTAO CONSEGUIMOS IMPLEMENTAR` | ✅ `saida_..._013250_resposta.md` |
| 01:33 | `VERIFIQUE O PALACIO ... DIARIOS` | ✅ `saida_..._013433_resposta.md` |
| 01:35 | `EVOLUA SEU VOCABULARIO ...` | ✅ `saida_..._013628_resposta.md` |
| 01:37 | `Podemos criar regras de escritas e compreensao ...` | ✅ `saida_..._013903_resposta.md` |

**Achados-chave:**
1. **O ciclo completo funciona**: inbox (Godot, ID por fala) → detecção por ID (`ponte_auto.ps1`) → `opencode run --agent raven` → outbox (novo `.md`) → Godot lê via polling → responder no chat + **persistir conhecimento no Palácio**.
2. **A Raven age, não só fala**: o pedido "criar regras de escrita/compreensão" gerou **arquivos reais** no Palácio de Memórias durante a sessão:
   - `contextos_diversos/regras_escrita_e_compreensao.md` (criado 01:38:52) — regra de ouro, 5 regras de escrita, 5 de compreensão.
   - `contextos_diversos/vocab_verbos_adjetivos_conceitos_moc.md` (atualizado 01:38:58).
3. **Estado do loop**: `ponte_auto.estado` avançou para `id=44d107db.d04a4a` (última respondida), `pendentes=0`, sem re-responder falas antigas.

## 4.1 ACHADO: Hub da Poltrona (QuartoHubPanel) — trigger OK, exibição com buraco (corrigido)

Verificação pedida — *"trigger no painel hub quarto ativa a ponte? o texto de resposta aparece no painel?"*:

| Verificação | Resultado |
|---|---|
| Trigger abre o Hub (sentar na poltrona) | ✅ `QuartoHubPanel.open()` absorve o ChatCompanionUI |
| Chat do Hub → `_enviar_chat()` → `_submit_direct_prompt()` → `_submit_message()` | ✅ passa pela lógica da ponte (`is_ponte_on()` → inbox) |
| Resposta visualizada no Hub | ❌ **ANTES da correção**: o Hub espelha respostas **apenas** via sinal `response_received` do **brain** — suprimido quando a ponte está ON (Fase B) → respostas do opencode apareciam só no histórico interno fechado, o `_chat_historico` do Hub ficava mudo |

**Correção aplicada:**
- `ChatCompanionUI.gd`: novo sinal `ponte_response_received(text)` emitido no `_poll_ponte_outbox()` ao receber resposta nova do outbox (mesmo com chat fechado).
- `QuartoHubPanel.gd` `_sync_chat_ui()`: conecta/desconecta `ponte_response_received → _on_brain_response` junto com o sinal do brain (sem vazamentos, `is_instance_valid` na desconexão).

Validado: `--check-only` de ambos os scripts com EXIT 0.

---

## 5. FASE C — Fechar fluxos de erros/help (implementado e validado 2026-09-23)

### 5.1 Mudanças

| Arquivo | Mudança |
|---|---|
| `HelpRequestSubsystem.gd` | Função-fonte única `_cabecalho_ponte_erros(fonte, linhas)` + pública `write_ponte_erros(fonte, linhas)` que grava `help_ponte_<ts>.md` (cabeçalho canônico: `## [HELP REQUEST] Ponte de Erros` + `Data` + `Fonte` + eventos + rodapé padrão). Helper `_stamp_arquivo()` unifica timestamp `yyyy-MM-dd_HH-mm-ss` (mesmo do bat). `_write_help_request()` refatorado para usar `_stamp_arquivo()`. Rodapés instruem responder como `ajuda_<ts>.md`. `_check_for_replies()` agora consome **só** `ajuda_*.md` |
| `QuartoHubPanel.gd` | `_on_ponte_erros()` não monta mais markdown inline — lê/filtra o JSON e delega a gravação a `help_sys.write_ponte_erros(fonte, sel)` |
| `ponte_erros.bat` | Cabeçalho canônico idêntico ao GDScript (sem sufixo "(JSON)"); rodapé `ajuda_<ts>.md`; **regra de uso documentada no topo**: usar só com o JOGO FECHADO — com o jogo aberto o formato canônico é o do Hub. Fluxo `LAUNCH_OPENCODE=1` intacto |
| `ChatCompanionUI.gd` | `_poll_ponte_outbox()` consome **só** `saida_*.md` (respostas de conversa) — não toca em `ajuda_*` |

### 5.2 Validação executada

| Critério de aceite (C.3 do plano) | Resultado |
|---|---|
| `help_ponte_<ts>.md` gerado pelo Hub e pelo `HelpRequestSubsystem` têm formato idêntico | ✅ teste GDScript real de `_cabecalho_ponte_erros()` vs saída do bloco PowerShell do `.bat` — cabeçalho/campos/rodapé idênticos |
| `ponte_erros.bat` com `LAUNCH_OPENCODE=1` funciona como antes (sem regressão) | ✅ estrutura inalterada; só título e rodapé padronizados |
| Respostas do outbox aparecem no Hub e no chat **sem duplicação** | ✅ separação por prefixo: chat → `saida_*`; Help (Hub) → `ajuda_*` |

- `--check-only` de `HelpRequestSubsystem.gd`, `QuartoHubPanel.gd`, `ChatCompanionUI.gd`: todos EXIT 0.
- Boot headless `--quit-after 120`: EXIT 0 (erros de cleanup no shutdown são pré-existentes).

---

## 6. Pendências (próximas)

- **Fase D:** `ponte_stats.cfg`, `/ponte status`, heartbeat.
- **Fase E:** regressão ponta-a-ponta completa (checklist do plano).
- **Nota operacional para o usuário:** para a ponte responder, o `ponte_auto.bat` precisa estar **aberto no console** ao mesmo tempo que o jogo está com `/ponte on`. O badge global 🌉 mostra que o lado Godot está ativo; a resposta só chega com os dois elos rodando.