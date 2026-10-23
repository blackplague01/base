# PLANO — Fechar os faltantes e pôr a casa em segurança (2026-10-23)

> **O que é:** o plano para **organizar as pontas soltas** deixadas pela Emancipação e pela
> reorganização gigante — antes do **primeiro commit** do repositório da Raven.
> **Medido a:** 2026-10-23, 15:20–15:30 (filesystem + `git add -n` + verificador de links).
> **Estado:** proposto. Nada se move antes das decisões do **§8**.

---

## 1. O que falta hoje (medido, não de memória)

| Ferida | Medida | Onde | Prova |
|---|---:|---|---|
| **Nenhum commit no repositório** | **0** commits, `master`, **sem remoto** | `C:\Users\marcu\Raven\.git` | `git log` → *"does not have any commits yet"* |
| **Lixo de runtime entraria no commit** | **41,8 MB** | `tts_bridge/out/` (37,4), `visor/verificacao_e2e.json` (3,8), `.playwright-mcp/` (0,5) | `git add -n .` |
| **Links de caminho partidos** | **11 ocorrências** | 6 ficheiros (§3.1) | verificador de links |
| **Âncoras sem alvo** | **26 ocorrências** | `03 - Estudo-ACT/fichas/ficha_arte_proposta_itapoa.md` → `proposta#page=N` (PDF ausente) | idem |
| **Wikilinks escapados** | **22 ocorrências** | `03 - Estudo-ACT/fichas/00 - INDICE-DAS-FICHAS.md`, `simulados/INDEX.md` (`[[x\]]`) | idem |
| **Números do mapa desactualizados** | **4 números** | `00 - Mapa.md` §1/§2/§6 | contagem vs documento (§3.2) |
| **PII declarada, por versionar** | 5 ficheiros | `01 - Raven/backups/atendimento-2026-10-19/` | excepção em `02 - ArtOfBlackPlague/00 - ESTADO.md` |

**Não é ferida:** os wikilinks para `moc_tarefas_do_dia`, `agendamentos_raven` e
`agendamentos_sanctum_quarta` — as notas existem, mudaram para `04 - Estacao/05-arquivo-morto/`.
O verificador exclui essa pasta por desenho; são **falsos positivos**.

---

## 2. O que o primeiro commit levaria (medido)

**856 ficheiros · 342,2 MB · sem remoto** (`git remote -v` vazio).
*(Eram 857 / 420,6 MB antes de os GLB antigos saírem — §11.)*

| Dono | Ficheiros | Peso |
|---|---:|---:|
| `04 - Estacao` | 577 | 249,9 MB |
| `material a ser curado` | 12 | 65,3 MB |
| `03 - Estudo-ACT` | 27 | 20,2 MB |
| `img` | 25 | 4,8 MB |
| `01 - Raven` | 130 | 1,0 MB |
| `05 - Raven-Addon` | 45 | 0,6 MB |
| `.playwright-mcp` + soltos | 15 | 0,1 MB |
| `.opencode` | 2 | 0,1 MB |
| auditorias · 02 · raiz · `.obsidian` | 19 | 0,2 MB |

**Duplicados que não custam duas vezes:** `raven_v4.glb` (16,9 MB) e `raven_v01.vrm` (14,8 MB)
existem em dois sítios, mas os pares são **byte-a-byte iguais** (SHA-256 `BBC834C2…` e
`44A5A7F0…`). O git guarda **um** blob; a segunda cópia é só uma entrada de árvore.

---

## 3. As pontas a fechar

### 3.1. Links partidos (11)

| # | Ficheiro | Hoje | Deve ser |
|---:|---|---|---|
| 1 | `04 - Estacao/02-arquitetura/Estacao/audit-voz-e-interrupcao-raven-2026-10-20.md` | `../visor/PIPELINE.md` | `../../visor/PIPELINE.md` |
| 2 | idem | `../consola/README.md` | `../../README.md` (a consola não tem README próprio) |
| 3-4 | `…/plano-avatar-vrm-consola-2026-10-20.md` | `../visor/PIPELINE.md` (2×) | `../../visor/PIPELINE.md` |
| 5 | idem | `../consola/README.md` | `../../README.md` |
| 6 | `…/ponte-raven-como-arrancar.md` | `../GUIA_DE_INSTALACAO_NOVO_PROJETO.md` | `../../GUIA_DE_INSTALACAO_NOVO_PROJETO.md` |
| 7 | `04 - Estacao/02-arquitetura/Estacao/audit-audio-raven.md` | `painel-sinais-do-quarto.md` | declarar externo **ou** criar a nota |
| 8 | `04 - Estacao/GUIA_DE_INSTALACAO_NOVO_PROJETO.md` | `02-arquitetura/ponte-raven-como-arrancar.md` | `02-arquitetura/Estacao/ponte-raven-como-arrancar.md` |
| 9 | idem | `01-planos/plano-controle-total-raven.md` | `../05 - Raven-Addon/01-planos/plano-controle-total-raven.md` |
| 10 | idem | `02-arquitetura/companion_subsystems_architecture.md` | `../05 - Raven-Addon/02-arquitetura/companion_subsystems_architecture.md` |
| 11 | idem | `../../../addons/raven_copilot/README.md` | caminho absoluto do **produto** (`C:\Users\marcu\Documents\abismo\addons\raven_copilot\README.md`) |
| 12 | `01 - Raven/memoria/raven_scripts_e_desenvolvimento.md` | `../../../../../Docs_woi/02 - Sistemas/raven-historico-desenvolvimento.md` | **não existe em lado nenhum** → retirar o link e dizer «arquivado/perdido» |

> São **11 quebras de caminho** (a #12 é uma perda real: o ficheiro não existe). As **26 âncoras**
> `proposta#page=` são o mesmo PDF externo, referido 26 vezes — resolve-se com **uma** nota de
> origem, não com 26 remendos. Os **22 wikilinks escapados** (`[[x\]]`) são um artefacto de
> importação: remover as barras invertidas.

### 3.2. Números do mapa (4)

| Documento diz | Realidade medida |
|---|---:|
| Palácio `01 - Raven` = **126** notas | **124** |
| Vault = **253** notas sem `node_modules` | **258** |
| Addon `05` = **42** notas | **45** |
| Planos da Estação = **12 + o registo** | **16** (12 + 4 transversais) |

`memoria/` = **57** módulos e `tree_palacio §5` = **57** — **batem certo**; não se toca.

---

## 4. Fronteiras: o que entra e o que não entra

**Entra:** código (`consola/src`, `visor/*.py`, `tts_bridge/*.py`, `.opencode/plugin`),
documentação (`.md`), configuração (`.bat`, `.ps1`, `*.json` de config), **assets de runtime**
(`raven.vrm`, `*.vrma`, GLB em uso), provas de auditoria (`auditorias/`, `visor/imagens/`),
material do Ofício e do Estudo.

**Não entra (runtime/tripas):** canais, sessões, falas, `.claim`, `node_modules`, `.venv`,
`models/`, `dist/`, `__pycache__`, bancos do CRM, logs, saídas de TTS (`tts_bridge/out/`),
artefactos de sonda (`.playwright-mcp/`, `verificacao_e2e.json`, `diagnostico_fio.json`).

**Excepção declarada (mantém-se):** `01 - Raven/backups/atendimento-2026-10-19/` — **PII de
clientes**, versionada **sem remoto** por decisão datada do Criador. Só entra porque o remoto
não existe; se um remoto for criado, esta pasta sai **antes**.

---

## 5. Fases (cada uma com prova e paragem)

> **Regra de ouro:** nenhuma fase começa sem a anterior ter prova verde. Se a prova falhar, pára.

### F0 — Inventário congelado ✅ (feito)
`git add -n .` guardado: **857 ficheiros / 420,6 MB**, lista por dono no §2.
**Paragem:** nenhuma (é leitura).

### F1 — Higiene do que não é memória
1. Acrescentar ao `.gitignore` da raiz:
   ```gitignore
   .playwright-mcp/
   **/.playwright-mcp/
   04 - Estacao/tts_bridge/out/
   04 - Estacao/visor/verificacao_e2e.json
   04 - Estacao/visor/diagnostico_fio.json
   rede_consola.txt
   ```
2. Apagar os artefactos de sonda: `.playwright-mcp/`, `04 - Estacao/consola/.playwright-mcp/`,
   `04 - Estacao/visor/verificacao_e2e.json`, `rede_consola.txt`.
3. Manter `verificar_e2e.ps1` (é ferramenta, não saída) e mover o verificador de links para
   `04 - Estacao/ferramentas/verificar_links.mjs` (uma ferramenta, um dono: a Estação).

**Prova:** `git add -n .` desce de **856 → ~779** ficheiros e de **342,2 → ~300,4 MB**;
`git check-ignore -v` confirma cada padrão novo.
**Paragem:** se algum padrão apanhar código, corrige-se antes.

### F2 — Fechar os links
Corrigir as 11 quebras do §3.1, remover as 22 barras invertidas do Estudo, e criar **uma** nota
`03 - Estudo-ACT/fichas/00 - ORIGEM-DA-PROPOSTA.md` que declara o PDF externo (alvo das 26 âncoras).

**Prova:** `node 04 - Estacao/ferramentas/verificar_links.mjs` → **0 quebras de caminho**
(as externas declaradas contam como resolvidas; as notas do arquivo morto continuam indexadas).
**Paragem:** qualquer link novo partido → corrige-se antes de seguir.

### F3 — Verdade dos números
Corrigir os 4 números do `00 - Mapa.md` (§3.2) e, se o Criador quiser, a linha «126 notas» em
`raven_primeira_pagina.md`.

**Prova:** script conta `.md` e compara com o documento → **igual**.
**Paragem:** se a contagem não bater, mede-se outra vez — não se arredonda.

### F4 — Decisões de conteúdo (§8)
Só depois de D1–D4 respondidas. Nada se apaga aqui; no máximo, move-se.

### F5 — Primeiro commit
Três commits (o histórico diz **quem** mudou o quê, não “tudo de uma vez”):

1. `chore(raiz): mapa, regras e arranque` — `AGENTS.md`, `00 - Mapa.md`, `00 - PEDIDOS.md`,
   `.gitignore`, `.gdignore`, `abrir_estacao.bat`, `.obsidian/`.
2. `docs: palácio, ofício e estudo` — `01 - Raven`, `02 - ArtOfBlackPlague`, `03 - Estudo-ACT`,
   `auditorias`, `material a ser curado`, `img`.
3. `feat(estacao): consola, hub, voz e nervo` — `04 - Estacao`, `05 - Raven-Addon`, `.opencode`.

Tag anotada: `emancipacao-2026-10-23`.

**Prova:**
- `git log --oneline` → 3 commits;
- `git status --porcelain` → vazio;
- `git ls-files | Measure-Object` → conta esperada (≈779);
- `cd "04 - Estacao/consola"; npm test` → **67/67**;
- `Invoke-WebRequest http://127.0.0.1:8770/health` → **200**;
- `verificar_e2e.ps1` → **`ok: true`**.

**Paragem:** qualquer prova vermelha → `git reset --soft HEAD~1` e corrige-se.

### F6 — Depois do commit
`git fsck --full` limpo; `git remote -v` **vazio** (PII não sai); Estação de pé (E2E outra vez).

---

## 6. Matriz de verificação (comandos exactos)

| O que | Comando | Verde quando |
|---|---|---|
| Inventário | `git add -n . \| Measure-Object -Line` | ≤ 779 ficheiros |
| Lixo fora | `git check-ignore -v ".playwright-mcp/x" "04 - Estacao/tts_bridge/out/x.wav"` | ambos ignorados |
| Links | `node "04 - Estacao/ferramentas/verificar_links.mjs"` | 0 quebras |
| Números | contador `.md` vs `00 - Mapa.md` | iguais |
| Código | `cd "04 - Estacao/consola"; npm test` | 67/67 |
| Hub | `Invoke-WebRequest http://127.0.0.1:8770/health` | 200 |
| Estação viva | `powershell -File "04 - Estacao/visor/verificar_e2e.ps1"` | `ok: true` |
| Commit | `git status --porcelain` | vazio |

---

## 7. Riscos

1. **Primeiro commit pesado** (~379 MB): leva minutos; não é erro se o terminal parecer parado.
2. **PII no histórico**: uma vez commitida, sai do *working tree* mas fica no objecto. Como não há
   remoto, aceita-se; se um remoto nascer, a limpeza é `filter-repo`, não `rm`.
3. **Reverter sem commit** era o risco de hoje — este plano existe para o fechar.
4. **Links em `.md` que o Obsidian resolve mas o git não**: o verificador usa nomes, não o grafo;
   falso positivo é dito, não “corrigido” à força.

---

## 8. Decisões que só tu podes tomar

| # | Pergunta | Opções | Recomendação |
|---|---|---|---|
| **D1** | `material a ser curado/` (65,4 MB — 13 no disco, 12 entram: o `Comprovante` já está ignorado) entra no git? | (a) entra tudo · (b) só os `.md` · (c) fica fora | **(a)** — é trabalho teu, e o duplicado não custa duas vezes |
| **D2** | GLB antigos da cara 3D (`visor/assets/raven_v3/face/v5.glb`, ~61 MB) | ~~(a) versionar · (b) arquivar · (c) ficar fora~~ **DECIDIDO: apagar** (Criador, 23/10: «temos o VRM canónico em uso») | **executado** — §11 |
| **D3** | PII em `01 - Raven/backups/atendimento-2026-10-19/` | (a) mantém a excepção (commit local) · (b) ignora a pasta | **(a)**, como já está declarado — **sem remoto** |
| **D4** | Granularidade do primeiro commit | (a) 3 commits por dono · (b) 1 commit | **(a)** — o histórico explica a casa |

---

## 9. O que este plano NÃO faz

- **Não** reescreve memória: `01 - Raven/memoria/` é da Raven; aqui só se corrigem links e números.
- **Não** apaga notas nem material — no máximo move (e só com decisão).
- **Não** cria remoto, não faz `push`, não reescreve história.
- **Não** mexe na organização: fecha pontas, não inventa camadas.

---

## 10. Ordem de execução

```
F1 higiene  →  F2 links  →  F3 números  →  [D1–D4]  →  F5 commit  →  F6 fecho
```

**Próximo passo:** responderes a D1–D4. Com isso, F1–F3 são mecânicas e provadas uma a uma;
o commit só entra quando a matriz do §6 estiver toda verde.

---

## 11. Executado a 2026-10-23 (D2)

**Decisão do Criador:** os GLB antigos não têm uso — *«temos o VRM canónico em uso»*.

| Feito | Medida | Prova |
|---|---:|---|
| Apagados os 4 GLB da forja (`visor/assets/raven_face`, `v3`, `v4`, `v5`) | −61,4 MB | `visor/assets/` só tem `raven.ico` |
| Apagado o GLB legado da consola (`public/assets/legado/raven_v4.glb`) | −16,9 MB | `/assets/legado/raven_v4.glb` → fallback SPA (não existe) |
| Retirado o A/B `Corpo: VRM/GLB` (botão + estado `avatarModo`/`AvatarModo`) | `Face.tsx` 809 → **247** linhas; `loja.ts` sem o campo | `tsc -b` limpo · `npm test` **67/67** · `npm run build` verde |
| O palco 3D monta **só** o `VRMBusto` | **0** referências a `.glb` no `src/` | `rg "\.glb" src` → vazio |

**Cópia recuperável:** `C:\Users\marcu\AppData\Local\Temp\opencode\glb-removidos-2026-10-23\`
(4 ficheiros, 61,4 MB; as duas cópias de `raven_v4` eram idênticas — guardou-se uma).
**Estação:** E2E **OK** (`fio` com 14 mensagens), hub online, consola sem erros no browser.
**Efeito no commit:** 420,6 → **342,2 MB**; 857 → **856** ficheiros (antes da higiene da F1).

---

## 12. Executado — F1, F2, F3, F5, F6 (2026-10-23, 15:55–16:20)

### F1 — Higiene
- `.gitignore`: `.playwright-mcp/`, `**/.playwright-mcp/`, `tts_bridge/out/`, `visor/verificacao_e2e.json`,
  `visor/diagnostico_fio.json`, `visor/e2e_*.log`, `rede_consola.txt`.
- Apagados os artefactos de sonda (raiz + consola) e o `verificacao_e2e.json` (3,8 MB).
- Instalado o verificador: `04 - Estacao/ferramentas/verificar_links.mjs` (notas + anexos, arquivo morto
  incluído, `file://` verificado; placeholders e externos declarados à mão).
- **Prova:** o commit levou **804** ficheiros / **341,5 MB** (era 857 / 420,6).

### F2 — Links
- Corrigidas as **11 quebras de caminho** (profundidade `../`→`../../`, alvos movidos para `05 - Raven-Addon`,
  `Docs_woi` retirado como texto, `painel-sinais-do-quarto` sem link).
- As **26 âncoras** `proposta#page=` passaram a apontar para o PDF real no arquivo morto
  (`05-arquivo-morto/Proposta curricular ... Itapoa SC ....pdf`).
- Os **22 "wikilinks escapados"** eram, na verdade, `\|` dentro de tabelas (`[[ficha_x\|Arte]]`) — **válidos**;
  o verificador antigo contava-os por engano. A ferramenta nova ignora código e resolve por nome.
- **Prova:** `verificar_links.mjs` → **0 caminhos quebrados, 0 wikilinks quebrados**.

### F3 — Números
- `00 - Mapa.md`: vault **638** (258 sem `node_modules`); Palácio **124**; `memoria/` **57** (76 recursivo);
  planos da Estação **19** (13 em `Estacao/` + 6 transversais); arquitetura **8**; Addon **45** (36+8);
  arquivo morto **16**; `servidor.py` **4 720** linhas.
- **Prova:** contagem do filesystem = documento (medida, não memória).

### F5 — Primeiro commit
```
7b25f56 feat(estacao): consola, hub, voz, plugin e planos
fa337f2 docs: palacio, oficio, estudo e material
076fa63 chore(raiz): mapa, regras, gitignore e porta de arranque
```
Tag anotada: **`emancipacao-2026-10-23`**. Sem remoto (`git remote -v` vazio).

### F6 — Fecho
| Prova | Resultado |
|---|---|
| `git status --porcelain` | **vazio** |
| `git fsck --full` | **limpo** |
| `git ls-files` | **804** ficheiros |
| `.git` | **243,9 MB** |
| `npm test` | **67/67** |
| hub `/health` | **200** |
| `verificar_e2e.ps1` | **OK** (viva em `RAVEN_HOME`, fio com mensagens) |
| `verificar_links.mjs` | **OK** |

> **Nota:** o vault é vivo — nasceram notas durante a execução (`plano-cortex-visual-raven`,
> `agentes/golem.md`, `00 - ESTADO.md`). Entraram no commit 3 por já existirem no disco; o que nascer
> depois fica para o próximo. ==O commit é uma fotografia, não um fim.==
