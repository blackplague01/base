# Plano — Renomear `Companion` para `04 - Estacao` · ✅ EXECUTADO a 2026-10-21

> **✅ Executado a 2026-10-21.** O que correu diferente está no §7. O plano fica como registo do método.
>
> **A dívida de nome.** `07 - Projetos/Companion/` já não é um projeto: é a **estação**
> (consola + hub + plugin + dados). Enquanto se chamar «Companion», o vault mente — e o nome
> `Projetos` fica com uma pasta só, o que é o nome a sobrar.
>
> **Destino:** `docs/04 - Estacao/` — ao lado de `01 - Raven`, `02 - ArtOfBlackPlague`,
> `03 - Estudo-ACT` e `05 - Raven-Addon`.
>
> **Custo medido (2026-10-21):** **34 ficheiros de código** · **30 `.md`** · **1 linha no plugin**.
> ==Zero caminhos absolutos em `.bat`/`.ps1`== — os lançadores usam `$PSScriptRoot`, por isso
> sobrevivem à mudança. O `.gitignore` do visor ignora por nome, não por caminho.

---

## 1. Pré-condições

| # | Condição | Porquê |
|---|---|---|
| 1 | **Hub parado** (`gerir_visor.ps1 -Acao parar`) | ele serve ficheiros de dentro da pasta |
| 2 | **Voz parada** (o mordomo para as duas) | idem |
| 3 | **Vite parado** (`npm run dev` na consola) | o cwd muda |
| 4 | **opencode fechado** | o plugin escreve em `visor/` e guarda o caminho em RAM |
| 5 | **Sem fala a meio** | o `falas/` e os `.claim` são ficheiros vivos |

> **Nada disto é irreversível:** a pasta move-se inteira, com os dados (`sessoes/`, `imagens/`,
> `atendimento.db`, canais) e o `dist/`. O `node_modules` (474 MB) vai junto — é o que torna a
> mudança lenta, não arriscada.

---

## 2. A sequência

```powershell
# 1) parar tudo
cd "docs\07 - Projetos\Companion\visor"
.\gerir_visor.ps1 -Acao parar
# fechar o Vite (Ctrl+C) e o opencode

# 2) mover (Move-Item, não git mv: a pasta tem node_modules e dados vivos)
cd "C:\Users\marcu\Documents\abismo\docs\07 - Projetos"
Move-Item -LiteralPath ".\Companion" -Destination "..\04 - Estacao"

# 3) corrigir os caminhos (64 ficheiros + 1 linha do plugin)
#    'docs/07 - Projetos/Companion'  ->  'docs/04 - Estacao'
#    plugin: VISOR_REL = ["docs", "04 - Estacao", "visor"]

# 4) subir
cd "..\04 - Estacao\visor"
.\gerir_visor.ps1 -Acao arrancar
cd "..\consola"; npm run dev
# reabrir o opencode (o plugin carrega aqui)
```

O passo 3 é mecânico — a ordem não importa, mas ==tem de ser feito **antes** de subir==.

---

## 3. Os ficheiros que mudam

| Grupo | Quantos | Onde |
|---|---:|---|
| Scripts de forja (descartáveis) | 27 | `visor/forja/` e `consola/*.mjs` |
| Scripts de sonda / teste do visor | 4 | `visor/testar_*.mjs` |
| **Código do jogo** | 3 | `scenes/environments/quarto/` (`quarto_master.gd`, `MarkerDirector.gd`, `QuartoHubPanel.gd`) |
| **Testes/probes** | 5 | `tests/probe_*.gd`, `tests/test_mlbrain.gd` |
| **O plugin** | 1 linha | `.opencode/plugin/visor_raven.ts` → `VISOR_REL` |
| Documentação | 30 | `docs/**/*.md` — planos, arquitetura, README, guia de instalação |

> **Atenção ao `QuartoHubPanel.gd`:** ele já foi corrigido uma vez hoje (lia o memorial no
> caminho antigo). Na mudança, o caminho dele muda outra vez — é o único **runtime** do jogo
> que fica dependente da estação. Vale a pena perguntar, no dia, se ele não devia ler
> `raven_respostas.md` de outro sítio.

---

## 4. A prova (o que tem de responder depois)

| # | Prova | Esperado |
|---|---|---|
| 1 | `GET http://127.0.0.1:8770/health` | **200** |
| 2 | `GET /api/grafo` | **112 notas · 314 axónios** |
| 3 | `GET /api/memoria/nota?id=raven_primeira_pagina` | `caminho: memoria/…`, 4 002 B |
| 4 | `GET /api/memoria/resumo` | `notas: 112`, `insight: 3` |
| 5 | Consola `#/palacio` | grafo + nota, **0 erros** (sonda) |
| 6 | Fala de ida e volta | escrever na consola → a Raven responde |
| 7 | Voz | `voz · dora` no chip |
| 8 | Plugin | `canal_atividade` a publicar (prova que `VISOR_REL` está certo) |

**Se a 8 falhar:** o plugin ainda está com o caminho antigo — o opencode não foi reiniciado.

---

## 5. Rollback

```powershell
# parar tudo; mover de volta; desfazer as duas substituições de texto
Move-Item -LiteralPath "..\04 - Estacao" -Destination ".\Companion"
# 'docs/04 - Estacao' -> 'docs/07 - Projetos/Companion'
# VISOR_REL de volta
```

Como a mudança é **um rename + uma substituição de texto**, o rollback é o inverso exato.
Nenhum ficheiro é reescrito na estrutura — só o prefixo dos caminhos.

---

## 6. Depois

* `docs/07 - Projetos/` desaparece (ficaria com uma pasta só). O vault passa a ter
  `01` a `05` no topo, sem buracos.
* O `00 - Mapa.md` ganha `04 - Estacao/` na tabela e perde o `07 - Projetos/`.
* A estrutura **fecha**: um domínio novo nasce como `06 - <nome>` ao lado, nunca dentro de outro.

---

## 7. O que correu diferente (registo honesto)

* O `Move-Item` **falhou a meio** no primeiro passo: o `consola` estava preso por um processo e
  o Windows recusou mover. Ficaram **duas árvores parciais** (a nova com quase tudo, a velha com
  restos). ==A lição: matar o Vite não basta — os filhos (esbuild) seguram a pasta.==
* O plugin **recarregou sozinho** quando o `VISOR_REL` foi corrigido — os canais passaram a ser
  escritos no sítio novo sem reinício. Não foi preciso fechar o opencode.
* A contagem final foi maior que a prevista: **89 ficheiros / 123 ocorrências** (o plano dizia
  34+30+1 — os `dist/` e os `public/assets/dev` também tinham cópias).
* Provas fechadas: health 200 · grafo 112/314 · nota 4 002 B · resumo 112/insight 3 · Vite 200 ·
  voz viva · **nervo** (fala entregue e reclamada às 19:54:43) · caminho antigo não reapareceu.
