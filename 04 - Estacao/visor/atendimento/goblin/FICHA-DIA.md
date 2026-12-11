# FICHA DIA — o que o Goblin precisa saber para trabalhar

Documento central da biblioteca. Descreve **o dia** como entidade de dados, **o
widget** onde o Goblin aparece e **o que a ficha atual ainda não entrega**.

Verificado no código em 2026-12-11.

---

## 1. O que é o dia

| Coisa | Onde |
|---|---|
| Rota | `#/dia` (`src/shell/useRota.ts`, área `dia`) |
| Ecrã | `src/features/dia/Dia.tsx` — "Dia · Tarefas & Fecho" |
| Fonte de dados | `usePalacioDia(hoje)` → `GET /api/atendimento/agenda?fonte=palacio&dia=YYYY-MM-DD` |
| Quem responde | `api.py:433 agenda_unificada()` → `api.py:376 agenda_palacio()` |
| Cálculo | `palacio.py:347 resumo_dia()` + `palacio.py:298 auditoria_publicacoes()` |
| Tabela | `palacio_itens` (itens) e `palacio_dias` (fecho) em `atendimento.db` |

O dia é **do Palácio**, não da agenda do estúdio. A agenda do estúdio
(`fonte=estudio`) é outra fonte, com outro contrato.

### Resposta de `agenda?fonte=palacio&dia=…`

```json
{
  "ok": true,
  "fonte": "palacio",
  "dia":      { "disponivel": true, "dia": "2026-12-11", "fechado": false,
                "fechado_em": "", "conclusoes": [],
                "itens": [], "tarefas": [], "obrigacoes": [], "criacoes": [],
                "contagens": { "tarefas": 0, "obrigacoes": 0, "criacoes": 0,
                               "abertas": 0, "feitas": 0, "atrasadas": 0,
                               "vencem_hoje": 0 } },
  "arquivo":     [ { "dia": "…", "fechado_em": "…" } ],
  "atrasados":   [ /* itens abertos com prazo vencido */ ],
  "vencem_hoje": [ /* itens abertos cujo prazo efetivo é hoje */ ],
  "auditoria":   { /* ver §3 */ }
}
```

Com `&arquivo=1` devolve só `arquivo`, `atrasados`, `vencem_hoje` e `auditoria`.

`agenda_unificada` aceita `fonte=estudio` (omissão), `fonte=palacio` ou
`fonte=tudo` (as duas fontes no mesmo dia). **Qualquer outro valor é erro 400.**

---

## 2. O item do Palácio — campos reais

`palacio.py:208 item_json()`. Todos os campos que a ficha do dia tem de carregar:

| Campo | Significado | Notas |
|---|---|---|
| `id` | `#ID` canónico | é o `palacio_id` que se usa em toda a conversa |
| `dia` | dia a que o item pertence | `YYYY-MM-DD` |
| `tipo` | `tarefa` · `obrigacao` · `publicacao` · `criacao` · `campanha` | `TIPOS` em `palacio.py:22` |
| `texto` | descrição | máx. 500 chars |
| `materia` · `alvo` | matéria e alvo | máx. 120 chars |
| `prioridade` | `alta` · `media` · `baixa` | |
| `hora` · `aviso` | `HH:MM` | validados por regex |
| `observacao` | nota livre | máx. 2000 |
| `prazo` | prazo efetivo | numa `obrigacao` sem prazo, **o próprio dia é o limite** (`palacio.py:160`) |
| `atrasado` · `dias_atraso` · `vence_hoje` · `estado_prazo` | estado do prazo | `feito` · `sem_prazo` · `atrasado` · `vence_hoje` · `futuro` (`palacio.py:167`) |
| `status` | `aberto` · `fazendo` · `feito` · `cancelado` | |
| `feito` | booleano | `feito` tem caminho próprio (`palacio.marcar_feito`) |
| `link_publicado` | prova de publicação | só se preenche **após publicação real confirmada** |
| `formato` | `post` · `story` · `reel` · `carrossel` | minúsculas |
| `foto` | caminho/URL da arte | |
| `estado_post` | `planejado` · `agendado` · `publicado` | `agendado` **exige prova** (ver §2.1) |
| `pontos_base` | pontos da tarefa | jogo do passe |
| `pontos_total` | `pontos_base` + soma dos passes | **derivado, nunca guardado**; anexado em lista |
| `dono_vez` | `Marcus` · `Raven` · `Mercurio` · `''` | `passes.py:32 DONOS_VEZ` — **o Goblin não está na lista** |
| `subtarefa_de` | `#ID` do pai | `null` = item avulso |
| `ordem` · `criado_em` · `feito_em` · `origem` | metadados | `origem`: `manual`, `markdown`, … |

`passes` (histórico de passes) só vem no item **individual** (`_anexar_pontos`),
não na lista do dia.

### 2.1 Regras de leitura que mudam a resposta

1. **Publicação não é tarefa.** `publicacao` vive no cartão de publicações;
   `criacao` é trabalho e conta como tarefa. `TIPOS_TRABALHO = tarefa, publicacao, criacao, campanha`
   (`palacio.py:23`) — é por isso que `Dia.tsx` filtra `tipo !== 'publicacao'`.
2. **Postada = `estado_post == 'publicado'`** (minúsculas). Qualquer outro estado é "não postada".
3. **`agendado` exige prova no Instagram** (`palacio.py:616`): `link_publicado`
   preenchido, ou `media_fbid` em `alvo`/`observacao`, ou a menção
   «agendado no instagram». Sem prova, a escrita é recusada — fica `planejado`.
4. **Campanha é pai**: `prazo = dia + 30`, filhos via `subtarefa_de`, cada filha
   recebe `post_ref` (`Post|Story|Reel|Carrossel N/total`) por ordem cronológica.
5. **Item avulso** (`subtarefa_de` nulo) conta como *fora da campanha* na auditoria.

---

## 3. A auditoria — o que o servidor já calcula

`palacio.py:298 auditoria_publicacoes()`. Determinística, sempre atual, sobre
**todas** as publicações (não só as do dia):

| Campo | Conteúdo |
|---|---|
| `dia_referencia` | o dia usado como "hoje" |
| `total` · `postadas` | contagem de publicações e quantas estão `publicado` |
| `urgentes` | `vencidas + hoje_nao_postadas` (lista de itens completos) |
| `vencidas` | `dia < hoje` e não publicada |
| `hoje_nao_postadas` | `dia == hoje` e não publicada |
| `futuras_sem_foto` | **IDs** de futuras (`dia >= hoje`) sem foto |
| `fora_campanha` | **IDs** com `subtarefa_de` nulo |
| `inconsistencias` | strings: `publicado sem link #ID`, `feito sem publicado #ID`, `publicado sem feito #ID`, `publicado no futuro #ID (dia)`, `agendado exige prova no IG #ID` |

### Classificação (a que o Goblin usa hoje)

- **Vermelho — agir já:** vencida não postada + qualquer `inconsistencias`.
- **Âmbar — hoje:** `dia == hoje` ainda não postada.
- **Info — não bloqueia:** `futuras_sem_foto` e `fora_campanha` (contagem + IDs).

---

## 4. Onde o Goblin aparece visualmente

São **duas variantes do mesmo componente** (`src/features/hoje/PalacioHojeCard.tsx`),
e a diferença é uma única prop: `agente`.

### Variante A — chat (aba **Hoje**)

`Hoje.tsx:208-219` → `<PalacioHojeCard … auditoria agente />`

| Aspeto | Detalhe |
|---|---|
| Posição | coluna **direita** do grid `lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]`; bloco `palacio`, **8.º** da ordem padrão (`preferenciasHoje.ts:47`) |
| Identificador | `id="hoje-bloco-palacio"`; acima dele, botão «Casa: Dia →» |
| Cabeçalho | avatar circular 44 px (`border-accent/50 bg-accent/15`) com ícone `ShieldCheck` + bolinha verde `emerald-400`; título **«Goblin»** (13 px semibold); subtítulo «Vigia publicações e chamados abertos — comenta aqui, eu respondo.»; badge **«AO VIVO»**; botão de som (`Volume2`/`VolumeX`) |
| Balão inicial | `bg-panel2 rounded-tl-sm`, texto calculado de `auditoria` (linhas 303-307) |
| Thread | Marcus à direita (`bg-accent/15`), Goblin à esquerda (`bg-panel2`); persistida em `localStorage['auditor-palacio-thread-v1']` |
| Espera | balão «Goblin a escrever…» com `animate-pulse` |
| Formulário | input «Responder ao Goblin…» + botão «Responder» (`Send`) |
| Rodapé | «As tuas respostas ficam guardadas no Palácio de hoje.» |
| Efeitos | som 880 Hz (WebAudio) quando entra uma urgência **nova**; `document.title` ganha `(!) ` enquanto houver urgentes |

Some se o bloco estiver em `prefs.ocultos` (drawer Personalizar) ou se o filtro
de foco não for `tudo` nem `palacio`. `ocultar_vazios` **não** o esconde.

### Variante B — banner (aba **Dia**)

`Dia.tsx:131` → `<PalacioHojeCard … />` **sem** `agente`

- Card «Palácio de hoje» normal (lista de obrigações/tarefas, «Nova», «agenda»).
- Banner amarelo `border-warn/40 bg-warn/10` que só aparece quando há
  `urgentes`, `inconsistencias` ou `futuras_sem_foto` (linhas 418-468):
  rótulo **«Goblin»** + badge «AO VIVO» + botão de som, «⚠ Urgências publicações»
  com `postadas/total` à direita, lista `#ID dia · texto (estado_post)`, as
  inconsistências em `text-red-300` e o rodapé «N futuras sem foto · M fora da campanha».
- **Não há chat nesta variante.**

> Divergência registada: `goblin.md` e a skill dizem que o widget está na «aba Dia».
> O chat está na **Hoje**; na Dia só existe o banner. Ver `ERROS-E-DIVERGENCIAS.md` (item 1).

---

## 5. O caminho de uma pergunta

```
Marcus escreve no widget
  → POST /api/atendimento/auditor/perguntar  { "mensagem": "…" }     (api.py:1214)
      · cria job {id, estado:"a_correr", …} e uma thread
      · cria também uma tarefa no Palácio: "Marcus → Auditor: …" (prioridade media)
  → _auditor_correr() (api.py `_auditor_correr`)
      · modelo = preferências do painel (`goblin.modelo`), imposto na chamada
      · monta o pedido = _auditor_retrato() + pergunta + instruções de resposta
      · corre: opencode run --agent goblin --format json --model <id> <pedido>
        cwd = raiz do Raven · timeout 240 s · sem janela
      · junta os eventos {"type":"text"} e devolve só o texto final
      · grava o modelo real: `modelID` do evento, ou o modelo escolhido
        (nunca uma constante) e, em erro, o motivo classificado
        (limite/cota · modelo indisponível · outro) em `auditor_ultimo.json`
  → POST /api/atendimento/auditor/estado  { "id": "…" }
      · o widget faz polling de 2 em 2 s, até 130 tentativas (≈ 4 min)
      · estados: a_correr · ok (resposta) · erro (mensagem)
```

Configuração do modelo em **Sistema → Ajustes → Agente Goblin**:

```
GET  /api/atendimento/auditor/modelos   → atual + catálogo (850) + última execução
POST /api/atendimento/auditor/modelo    → { modelo } grava em preferencias_painel.json
```

Rotas registadas em `servidor.py:4243-4244`. Base do cliente: `lib/api.ts` →
`/api/atendimento` + `X-Panel-Token` quando remoto.

---

## 6. O que a ficha atual **não** entrega (e porquê importa)

`api.py:1109 _auditor_retrato()` monta um texto corrido. O que se perde:

| Perdido | Consequência |
|---|---|
| `texto` truncado a 40 chars | o Goblin não sabe do que trata a publicação |
| **`estado_post` por item** | não distingue `planejado` de `agendado` — a classificação âmbar fica cega |
| `formato`, `foto`, `link_publicado` | não sabe se é story/post/reel, nem se há arte, nem se há prova |
| `prioridade`, `prazo`, `estado_prazo` | não sabe o que é urgente de verdade |
| `vencidas` vs `hoje_nao_postadas` | `urgentes` vem junta; vermelho e âmbar viram a mesma cor |
| `pontos_total`, `dono_vez`, `subtarefa_de` | não sabe de quem é a vez nem se a peça pertence a uma campanha |
| itens que **não** são publicação | o retrato só fala de publicações; tarefas e obrigações do dia ficam invisíveis |
| `atrasados` / `vencem_hoje` do Palácio | não aparecem no retrato |
| chamados abertos | só chegam se o Goblin for buscar (skill) — o retrato não os traz |
| limite de «no máximo 2 frases» | corta a resposta antes de a pergunta ser respondida |

O contrato que resolve isto está em `ficha-dia.schema.json`: uma ficha do dia
estruturada, com `fontes` (cada fonte diz se respondeu ou falhou) e
`acoes_sugeridas` (para a cota de 1 ação/hora).

---

## 7. Como o Goblin deve ler a ficha (ordem de decisão)

1. **Fontes primeiro.** Se `fontes[].ok == false`, dizer que não alcança **e qual**.
   Nunca inventar contagens, links ou estados.
2. **Vermelho:** `auditoria.vencidas` + `auditoria.inconsistencias` → IDs primeiro.
3. **Âmbar:** `auditoria.hoje_nao_postadas`.
4. **Info:** `futuras_sem_foto`, `fora_campanha` (contagem + IDs).
5. **Tarefas do dia** (não-publicações): `dia.contagens` + `atrasados`/`vencem_hoje`.
6. **Chamados:** só os que têm `palacio_id` ou assunto de Palácio.
7. **Ação:** se a ficha trouxer `acoes_sugeridas`, o Goblin escolhe **no máximo uma**
   (cota) e diz qual escolheu e porquê. Ver `LIMITES-E-GAMIFICACAO.md`.

Formato de resposta (o que o widget sabe mostrar): texto curto em português,
`#ID` primeiro, depois `postadas/total`, `N futuras sem foto`,
`N fora da campanha`. Sem preâmbulo — a regra vem do `goblin.md`.
