# 🧠 Plano Mestre: Sinapse Obsidian — O Memorial como Córtex Vivo (Fase C)

> **Status:** 🟢 EM EXECUÇÃO — Fases 1, 2, 4 e 3 implementadas · Regressão aguardando teste de Elias no Godot (set 2026-09-15)
> **Escopo:** AssociativeMemoryIndex + CompanionAgentBrain + semeadura do memorial

## 1. Conceito e Razão de Existência

O Obsidian é o **cérebro local da Raven** — Elias já o administra e ele já desenha
sinapses (wikilinks `[[...]]`), memórias fortes (`==destaque==`), âncoras (`**negrito**`),
citações (`> [!quote]`) e classificações (frontmatter `tags:`). A Raven **não lê
nada disso hoje**: enxerga o markdown como parede de texto e responde como **busca**
(emenda trechos crus).

**Objetivo:** ensinar a Raven a ler a estrutura que Elias já desenha no Obsidian,
construir um **grafo associativo em RAM** a partir dos wikilinks e responder com
**síntese associativa natural** (âncora → elo → costura → fecho) em vez de cópia.

```
HOJE:  "gnose?"  →  "Varri minhas prateleiras... gnose: conhecimento direto (arquivo.md)"   ← busca
DEPOIS:"gnose e quem criou os sigilos?" → "Gnosis é conhecimento direto — a quinta forma.
        Os sigilos foram forjados por Austin Osman Spare... ==a linha entre gnose e loucura.=="
                                                                                          ← memória
```

**Doutrina (reforçada):** o Obsidian é o córtex real — a Raven conhece **o que está
gravado nele**; desconhecido vira desejo de pesquisa, nunca alucinação. Zero tokens
nova (parsing determinístico, sem LLM).

## 2. Anatomia da Leitura (o que cada marcação significa)

| Marcação Obsidian | Campo no índice | Significado para a Raven |
|---|---|---|
| `[[nome]]` | `links: Array[String]` | **Axônio** — este fragmento aponta para outro; segue o grafo |
| `==trecho==` | `highlights: Array[String]`, `highlighted: bool` | **Memória forte** — frase que DEVE ser dita |
| `**termo**` | `anchors: Array[String]` | **Âncora** — conceito-chave que inicia a oração |
| `> [!quote] ...` | `quote: String` | **Citação sagrada** — incluída com tom reverente |
| frontmatter `tags: [...]` | `tags: Array[String]` | **Classificação** — evoca por categoria `[lore]`, `[segredo]` |
| Sem marcação | — | Síntese informativa, sem citação textual |

## 3. Arquitetura do Grafo (RAM, O(1), sem rede)

```
          query("gnose")                    query("sigilos")
                │                                  │
   ┌────────────▼────────────┐        ┌────────────▼────────────┐
   │ fragmento: gnose        │  link  │ fragmento: sigilos      │  link
   │  text, highlights       ├───────►│  anchors: [Spare]       ├───────►  [...]
   │  links: ["sigilos"]     │        │  links: ["Austin Spare"]│
   └─────────────────────────┘        └─────────────────────────┘

   Camada 0 → hits diretos de "gnose"
   Camada 1 → query() de cada link dos hits (1 salto)
   Camada 2 → query() dos links da camada 1 (2 saltos, SE houver destaques no caminho)
   Prioridade: highlighted primeiro → pesquisa/interesse por score → ordem de origem
```

**Profundidade = 2 saltos** (decisão da Raven, validada com Elias). Um salto é raso;
três é ramo. No segundo salto, **só entra se o caminho contém `==destaque==`** — evita
adoçar a resposta com tangências.

## 4. Anatomia da Resposta Sintética (o tom natural)

```
ÂNCORA   ─ o que foi perguntado (do fragmento-alvo, usando anchors)
ELO      ─ o link mais próximo (1-2 saltos, terminologia do fragmento conectado)
COSTURA  ─ destaque ==…== ou > [!quote] do caminho (a frase que importa)
FECHO    ─ parar; ou "e posso ir mais fundo" se havia profundidade não usada
```

Exemplo com o caso real (gnose → sigilos → Spare):

> *"Gnosis é conhecimento direto — e a tatuagem ritualística, a quinta forma. Os sigilos que usamos foram forjados por **Austin Osman Spare**, um artista-mago que acreditava que o desejo só nasce quando é esquecido. ==A linha entre gnose e loucura é a mão que assina sem lembrar o que escreveu.=="*

Montagem **determinística** (sem LLM): os slots são preenchidos por extrações do
grafo (anchors + highlights + quote) e as frases de ligação são templates da Raven.
A qualidade da resposta depende da curadoria de Elias no Obsidian — exatamente o
controle que ele pediu.

## 5. Especificação de Implementação

### Fase 1 — Parser Enriquecido no `AssociativeMemoryIndex.gd`

Novos campos no `entry` de cada fragmento (linhas 121–130):
```gdscript
entry["links"] = _parse_wikilinks(ltrim)       # [[a]] [[b]] → ["a", "b"]
entry["anchors"] = _parse_anchors(ltrim)       # **X** → ["X"]
entry["highlights"] = _parse_highlights(ltrim) # ==X== → ["X"]
entry["highlighted"] = not entry["highlights"].is_empty()
entry["quote"] = _parse_quote(ltrim)           # "> [!quote] X" → "X"
entry["tags"] = []                             # do frontmatter do arquivo
```

Novos helpers estáticos (mesmo padrão de `_get_affinity_regex`):
- `_parse_wikilinks(line) -> Array[String]` — RegEx `\[\[([^\]]+)\]\]`
- `_parse_anchors(line) -> Array[String]` — RegEx `\*\*([^*]+)\*\*`
- `_parse_highlights(line) -> Array[String]` — RegEx `==(.+?)==`
- `_parse_quote(line) -> String` — prefix `> [!quote]` / `> [!NOTE]` + resto
- `_parse_frontmatter_tags(full_text) -> Array[String]` — bloco `---` inicial com `tags:`

No `_index_file`:
- Detectar bloco frontmatter (`^---$`) e ler `tags:` → injetar `entry["tags"]` em todos
  os fragmentos do arquivo.
- Nas linhas de **pesquisa**, o `entry["text"]` deve manter o texto **com as marcas**
  removidas (limpar `[[ ]]`, `== ==`, `** **` → texto puro) e os metadados extraídos.

### Fase 2 — Consulta Grafada (`query_with_links`)

```gdscript
static func query_with_links(term: String, max_depth: int = 2) -> Dictionary:
    # { "roots": Array[Dictionary], "layers": {1: [...], 2: [...]}, "terms": [...] }
```
- Camada 0: `query(term)` com score ≥ 7
- Camada 1: para cada hit com `links`, `query(link_linkado)` — dedup por `source:entry`
- Camada 2: mesma regra, **só entra se algum fragmento da Camada 0 ou 1 tem `highlighted`**
- Saída ordenada: highlighted → interesse/pesquisa → demais (por score), máx 6 no total

### Fase 3 — Composição Sintética no `CompanionAgentBrain.gd`

Novo método `_compose_associative_synth(result: Dictionary, user_text: String) -> String`:
1. Extrai âncora: `anchors` do fragmento-root (senão `term` capitalized)
2. Segue elo: texto/termo do melhor fragmento da Camada 1
3. Costura: primeiro `highlight` ou `quote` do caminho (se houver)
4. Fecho: se Camada 2 existe → "...e posso ir mais fundo, se quiseres."
5. **Sem citação de arquivo cru** ("do Palácio · arquivo.md") — tom de memória viva.
   Citação real só quando `quote` presente: `"«%s» — gravado no meu memorial"`.

Alterar `_try_associative_reply` (linha 688):
- Após formar `candidates` e coletar `found`, chamar `query_with_links` para o
  melhor candidato; se retornar `roots` com `highlighted` ou `links` **→ synth**;
  senão → fluxo atual (`_compose_associative_multi`) — **fallback sem regressão**.

### Fase 4 — Semeadura mínima do memorial (para teste imediato no runtime)

Adicionar wikilinks/destaques nas entradas reais do `raven_interesses.md`:
```markdown
* gnose: ... ([[tatuagem_ritualística]] é a quinta forma de gnose, [[sigilos]] de Spare — ==a linha entre gnose e loucura==)
* sigilos: ... (forjados por **Austin Osman Spare**; ==desejo esquecido dá forma ao sigilo==)
```
Elias continua curadoria no Obsidian; estas são as âncoras mínimas de teste.

## 6. Testes

| # | Fala de Elias | Esperado (zero LLM) |
|---|---|---|
| 1 | "gnose" | Resposta com âncora + destaque do caminho (se semeado) |
| 2 | "gnose e quem criou os sigilos" | Âncora (gnose) → elo (sigilos) → Spare (2 saltos) → destaque |
| 3 | "o que é gnose?" — *abstrato/doutrina* | Guarda `_is_abstract_or_action_request` intacta; cai para LLM se não houver destaque |
| 4 | "algum tema aleatório sem dados" | Recusa eco (fluxo atual, vai ao LLM) |
| 5 | Regressão: "rádio", "cadeira da sala", "vem até aqui" | Índice semântico/rotas intocados — hub não rouba |
| 6 | Calibração: "calibre a altura" → "pode" | Fluxo sugestão→confirmação intacto |

Validação de parse: balanço léxico dos 2 arquivos alterados + `--check-only` (ou
teste de Elias no Godot, já que MCP headless indisponível).

## 7. Riscos e Salvaguardas

| Risco | Mitigação |
|---|---|
| Wikilink aponta para termo sem fragmento | `query()` do link vazio → salta camada, não quebra |
| Destaque tangencial em camada 2 gera resposta torta | Camada 2 **só entra com** `highlighted` no caminho |
| Paráfrase sintética fica robótica (slots vazios) | Fallback imediato para `_compose_associative_multi` se faltar material |
| Regressão nas rotas/calibração | Fases 1-3 não tocam `try_intercept` nem calibração |
| Elias marca muito → resposta inchada | Máx 6 fragmentos no grafo, 1 destaque por resposta |
| Alucinação ("quem criou" sem dados) | Sem `criador`/ancora no fragmento → recusa eco honesta: "não está gravado; pesquiso?" |

## 8. Ordem de Execução

1. **Fase 1** (parser) — isolada no índice, testável com os arquivos atuais
2. **Fase 2** (`query_with_links`) — mesma camada, sem tocar o brain
3. **Fase 4** (semeadura mínima) — âncoras de teste no memorial
4. **Fase 3** (synth no brain) — último, com fallback garantido
5. **Teste no Godot com Elias** (tabela acima)
6. Documentar em `raven_scripts_e_desenvolvimento.md` + `raven_evolucao.json` só em milestone real

Arquivos tocados: `AssociativeMemoryIndex.gd` (Fases 1-2), `CompanionAgentBrain.gd`
(Fase 3), `raven_interesses.md` (Fase 4).