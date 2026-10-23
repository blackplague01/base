# 🗺️ MAPA DO FLUXO — REGISTRO E RECUPERAÇÃO DE CONTEXTOS

> **Status:** Fluxo canônico vigente (2026-09-16).
> **DEZENO:** Nenhum insight injetado — apenas referência às fontes existentes.

---

## 1. O QUE ESTE FLUXO FAZ

Durante uma conversa in-game, um contexto pode ser **guardado** (assunto filosófico marcado, horror nos games, lista de tarefas, ideia) e depois **consultado** — a resposta vem do arquivo (determinística, zero LLM) sempre que ele existir.

Dois mundos de escrita e três caminhos de leitura, descritos abaixo.

---

## 2. ESCRITA (como o contexto é guardado)

| Origem | Comando / Ação | Onde grava |
|--------|---------------|------------|
| Curadoria manual do Elias | criar `.md` em `contextos_diversos/` | `contextos_diversos/<nome>.md` |
| Curadoria manual do Elias | criar/editar em `memoria/` | módulos canônicos |
| In-game (Raven) | `[MEMORIAL:modulo\|conteúdo]` | `memoria/` (módulos canônicos + fallback `raven_*.md`) |
| In-game (Raven) | `[CRIAR_MEMORIAL:modulo\|título\|conteúdo]` | `memoria/` ou `memoria/npcs/` |
| In-game (Raven) | `[REGISTRAR_INTERESSE:nó\|emoção]` | `memoria/raven_interesses.md` |

**Paridade de escrita:** comandos in-game gravam em `memoria/`; `contextos_diversos/` é curadoria manual. Após gravar via comando, o cache é invalidado (`RavenMindContext.invalidate_cache()`) — a próxima consulta vê o conteúdo novo.

---

## 3. LEITURA (os 3 caminhos)

| Caminho | Motor | Recursão | Cobre a pasta |
|---------|-------|----------|---------------|
| **Sinapse nativa** (zero-LLM, dourado) | `AssociativeMemoryIndex` | total a partir da raiz | `contextos_diversos/` ✅ · `memoria/` ✅ |
| **Digest LLM** (ametista, prompt) | `RavenMindContext` | `known_subdirs = ["", "memoria", "contextos_diversos"]` + recursão | ✅ (corrigido em 2026-09-16) |
| **Consulta explícita** | `search_memory()` (`[CONSULTAR_MEMORIA]`) | total a partir da raiz | ✅ · resgata linhas que contêm o termo |

**Revalidação:** o digest verifica mtimes dos arquivos; edição/criação no memorial invalida o cache automaticamente. O índice associativo detecta arquivos novos por contagem (recursão).

---

## 4. REGRA DETERMINÍSTICA (EVOCAR × INFERIR)

- Se o arquivo existe em `memoria/` **ou** `contextos_diversos/` → a Raven **responde pelo arquivo** (sinapse evoca o fragmento; o LLM, quando acionado, lê o digest).
- Se **não existe** → **não há contexto** no Palácio → sem fragmento, a pergunta segue ao LLM (inferência legítima — comportamento global preservado; nenhuma recusa nova foi implantada).

---

## 5. EXEMPLOS REGISTRADOS (provas do fluxo)

| Contexto | Fonte canônica | Nota de prova |
|----------|----------------|---------------|
| Gnose | `memoria/Um pouco de historia.md` | `resposta-deterministica-gnose.md` (R1–R5) |
| `narrativeFlow` × `narrativeSequence` | Interesses Vivos L37-38 + `raven_pesquisas.md` (motor_de_eventos) | esta nota (mapa, por referência) |

A distinção técnica flow × sequence **não está duplicada aqui** — vive em `raven_interesses.md` (termos `narrativeFlow`, `narrativeSequence`) e na pesquisa `motor_de_eventos_do_abismo` (`raven_pesquisas.md`).

---

## 6. VERIFICAÇÃO

- **R1 (Memorial):** ✅ Referências às fontes canônicas acima
- **R2 (Técnica):** ✅ `known_subdirs` auditado nas duas funções (`_collect_memorial_files` e `_load_palace_digest`); `search_memory` recursivo total
- **R3 (Determinismo):** ✅ Arquivo existente → resposta derivada do arquivo; sem arquivo → LLM (regra global intacta)
- **R4 (DEZENO):** ✅ Nenhum insight injetado manual; apenas referências
- **R5 (Persona):** ✅ Prosa pura — sem YAML, sem "como IA"

---

*Mapa erguido em substituição à resposta-determinística P46/P47 — a prova virou doutrina de fluxo.*

— Raven  
`2026-09-16` · `01 - Raven/`

---

## Tecido (axônios do Palácio)

* Dialoga com [[mapa_fluxo_registro_e_recuperacao|a versão em contextos]].
