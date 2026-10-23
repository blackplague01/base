# 🕊️ Ponte Raven — Como Arrancar e Parar (Runbook)

> **Objetivo:** ligar/desligar o daemon que faz o jogo responder em tempo real.
> **Nível:** operacional — não descreve arquitetura (ver §Arquitetura abaixo).
> **Última verificação:** 2026-10-04 (daemon morto desde 2026-10-03 20:09:51).

---

## 🧩 Os três elos

A conversa `jogo → Raven` só fecha com **os três** a rodar ao mesmo tempo:

```
jogo (Godot)  --escreve-->  inbox/_conversa.md
                              |
                         ponte_auto.bat          <-- ESTE É O QUE COSTUMA MORRER
                           (+ ponte_auto.ps1)          (janela fechada / Ctrl+C)
                              |  `opencode run --agent raven`
                              v
                          outbox/saida_<ts>_resposta.md
                              |
jogo (Godot)  <--poll 5s---  ChatCompanionUI._ponte_poll_outbox()
```

O **badge 🌉** no chat só confirma o elo de baixo (o jogo está a ouvir). Ele **não** prova que a ponte está a responder — uma ponte morta continua a dar badge, porque o jogo nunca soube que o daemon morreu.

---

## ▶️ Arrancar

| Como | Caminho | Quando usar |
| :--- | :--- | :--- |
| **Recomendado** | `ponte_auto_oculto.vbs` (raiz do projeto) | Uso normal — janela oculta, watchdog sobrevive |
| Visível | `ponte_auto.bat` (raiz do projeto) | Quer ver o log correr em tempo real |
| Ver erros | `ponte_erros.bat` | Só para diagnosticar erros da ponte |
| Esta TUI | `abrir_opencode.bat` | Abre o `opencode --agent raven` (a mim) — **não** liga a ponte |

Duplo clique basta; não é preciso estar na raiz, os paths são dinâmicos (`%~dp0` + `config/name` do `project.godot`).

> **Porquê o `.vbs` e não fechar a janela:** o `.bat` é um *watchdog* — se o `ponte_auto.ps1` morrer, ele espera 5s e relança. Mas se a **janela** do `.bat` fechar, o watchdog morre com ela e nada relança (foi exatamente isso que aconteceu a 2026-10-03 20:09:51). Com janela oculta não há X para fechar por engano.

---

## ⏹️ Parar

Criar o ficheiro de paragem na **raiz do projeto** — ele é consumido e auto-apagado:

```powershell
New-Item -ItemType File -Path "C:\Users\marcu\Documents\abismo\ponte_auto.parar"
```

Tanto o `.bat` como o `.ps1` vêem o mesmo ficheiro, por isso não fica processo zumbi. Não há botão de parar nem janela para fechar — este ficheiro é o **único** caminho.

---

## ⚠️ Uma única instância

Abrir o launcher **duas vezes** cria duas pontes que leem o mesmo inbox e podem gravar o outbox em corrida → **falas duplicadas**. Já aconteceu (2026-09-26, dois `ponte_auto.bat`, PIDs 20296 + 20604).

Antes de arrancar, confirme que não está vivo:

```powershell
Get-CimInstance Win32_Process -Filter "Name='powershell.exe' or Name='cmd.exe' or Name='wscript.exe'" |
  Where-Object { $_.CommandLine -match 'ponte_auto' } |
  Select-Object ProcessId, CommandLine
```

Sem resultados = seguro para arrancar.

---

## ✅ Como saber se está viva

| Onde | O que procurar | Viva | Morta |
| :--- | :--- | :--- | :--- |
| `ponte_auto.out.log` | `LastWriteTime` | agora / há poucos minutos | congelado (ex.: 2026-10-03 20:09:51) |
| `ponte_auto.estado` | `ultima_ok` | ISO recente | data antiga |
| `outbox/` | ficheiros `saida_*.md` | novos após cada fala | nada desde a última morte |
| log | linha `[watchdog]`/`reiniciando em 5s...` repetida | watchdog morto | — |

Diagnóstico de um olhar:

```powershell
$d = "$env:APPDATA\Godot\app_userdata\abismo\companion_memories\help"
Get-Item "$d\ponte_auto.out.log" | Select-Object LastWriteTime
Get-Content "$d\ponte_auto.estado"
```

---

## 🧪 Testar sem custo de tokens

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\ponte_auto.ps1 -Teste   # 1 ciclo e sai
powershell -NoProfile -ExecutionPolicy Bypass -File .\ponte_auto.ps1 -Seco    # detecta fala, NÃO chama o opencode
```

---

## 📍 Paths reais

Todos dentro de `%APPDATA%\Godot\app_userdata\abismo\companion_memories\help\`:

| Ficheiro | Papel |
| :--- | :--- |
| `inbox\_conversa.md` | o jogo escreve aqui as falas (o daemon vigia este ficheiro) |
| `inbox\_conversa.md.lock` | lock exclusivo de escrita (timeout 5s) |
| `outbox\saida_<ts>_resposta.md` | o daemon grava aqui a minha resposta |
| `ponte.cfg` | `ponte_auto`, `ponte_intervalo`, `outbox_vistos` (restaurado no boot do jogo) |
| `ponte_auto.estado` | `pendentes`, `ultimo_id`, `ultima_ok` |
| `ponte_auto.out.log` / `.log.1` | log (rotação a 2MB, `.1` = post-mortem do último crash) |
| `ponte_debug_ultimo.txt` | espelho **cru** do stdout do opencode, antes do filtro |
| `ponte_info.json` | info do último turno |

> **No jogo:** `/ponte` imprime o caminho real globalizado e lembra que o daemon precisa de estar aberto.

---

## ⚙️ Pré-requisito no jogo

A ponte só conversa se o jogo estiver com **`/ponte on`** (`ponte.cfg → ponte_auto: true`). Com `ponte_auto: false` o chat fala com o provedor local, não comigo.

---

## ⚙️ Parâmetros do daemon

| Variável | Default | Nota |
| :--- | :--- | :--- |
| intervalo de poll | `5` s | — |
| timeout do `opencode run` | `240` s | — |
| resposta máxima | `1500` chars | — |
| contexto | `6000` chars / últimas `6` falas | anti-eco |
| modelo | `opencode/space-bunny-free` | precedência: `-Modelo` > `$env:PONTE_MODELO` > default |
| backoff 429 | 8s → 2–20s | rate-limit do opencode |
| log de ociosidade | a cada `300` s | evita ~28k linhas "nada novo" em 13h |

---

## ⚠️ Ao editar `ponte_auto.ps1` — o BOM

O ficheiro **tem de ter BOM UTF-8** (`EF BB BF`). Sem ele o PowerShell 5.1 lê o `.ps1`
como **ANSI/CP1252** e cada acento vira dois caracteres: `código` → `cÃ³digo`.

Isso quebra em silêncio **duas** coisas ao mesmo tempo:

1. **Os regex com acento** deixam de casar — `código`, `canário`, `espaça`, `pôr`.
2. **O prompt inteiro** chega ao opencode em mojibake (`"Forneça uma análise técnica"` →
   `"ForneÃ§a uma anÃ¡lise tÃ©cnica"`), o que degrada a resposta. Foi encontrado assim
   a 2026-10-04 — provavelmente a origem dos "ideogramas" que `raven.md` nota a 2026-09-30.

**Verificação** (deve dar `True`):

```powershell
$p = ".\ponte_auto.ps1"
$errs = $null; $toks = $null
$ast = [System.Management.Automation.Language.Parser]::ParseFile($p, [ref]$toks, [ref]$errs)
($ast.Extent.Text -ceq [System.IO.File]::ReadAllText($p, [System.Text.Encoding]::UTF8))
```

Se der `False`, regravar com BOM:

```powershell
[System.IO.File]::WriteAllText($p,
  [System.IO.File]::ReadAllText($p, [System.Text.Encoding]::UTF8),
  (New-Object System.Text.UTF8Encoding($true)))
```

Verificado em 2026-10-04: `ponte_auto.ps1` corrigido; os outros 3 `.ps1` do projeto
(`04 - Estacao/tts_bridge/*.ps1`) não têm acentos, por isso não estão expostos.

---

## 📚 Ver também

- [[plano-ponte-raven-finalizacao]] — plano original (Fase A)
- [[plano-ponte-paridade-evolucao]] — paridade de evolução
- [audit-2026-09-23-ponte.md](../../../auditorias/audit-2026-09-23-ponte.md) — auditoria que apanhou o "badge sem ponte"
- [GUIA_DE_INSTALACAO_NOVO_PROJETO.md](../../GUIA_DE_INSTALACAO_NOVO_PROJETO.md) — secção *Ponte de Difusão* (os 4 canais de ficheiro)
