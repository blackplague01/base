# Arquitetura do Pulso, Migalha Determinística e Vigília do Goblin

**Data:** 2026-12-15 · **Autora:** Raven · **Estado:** Refletindo o código vivo (`master` após `611e688`)  
**Fontes principais:**
- Backend (Hub `:8770`): `04 - Estacao/visor/atendimento/api.py`, `goblin_vigilia.py`, `goblin_v2.py`, `palco_migalhas.py`, `goblin_estrelinhas.py`, `goblin_ollama.py`, `chamados_store.py`
- Ponte (`:8778` / Funnel `/muse`): `04 - Estacao/visor/atendimento/ponte_muse.py`, `ponte_goblin.py`
- Interface (`#/hoje` e `#/dia`): `04 - Estacao/consola/atendimento/src/features/hoje/PalacioHojeCard.tsx`, `GoblinEstrelinhasBar.tsx`, `04 - Estacao/consola/atendimento/src/features/dia/Dia.tsx`, `GoblinVigiliaDiaCard.tsx`, `04 - Estacao/consola/atendimento/src/lib/somPainel.ts`

---

## 1. Visão Geral: Como Funciona o Pulso ↔ Migalha ↔ Widget

O Goblin opera em **arquitetura em camadas de custo zero primeiro**, onde o estado vivo do negócio é mastigado em Python determinístico (**Retrato + 14 Segmentos**) antes de qualquer chamada a LLM:

```text
Widget (#/hoje: PalacioHojeCard.tsx | #/dia: Dia.tsx + GoblinVigiliaDiaCard.tsx)
   │
   ├─ Poll a cada 30s (PULSO_INTERVALO_MS = 30_000)
   ▼
GET /auditor/pulso?forcar=1  ──▶ api._pulso_bater()
   │
   ├─ 1. _auditor_retrato() -> junta SQLite + Canal Ponte + Mesa + Financeiro + Acervo
   ├─ 2. _pulso_segmentos() -> fatia o retrato em 14 segmentos nomeados
   ├─ 3. Diff por segmento + sino_acompanhados + tarefas_acompanhadas -> pulso_goblin.json
   ├─ 4. _sino_varrer_origens() + reconciliar_invocacoes_sino() (limpa sino resolvido/caducado)
   └─ 5. _frenesi_varrer() -> mede fila por dono, gera frenesi_alerta e consolidado na Ponte
```

Na aba **Hoje**, o widget (`PalacioHojeCard.tsx`) também roda sua própria **escada de resposta e alerta** sem poluir o chat a cada 30s:

1. **Na batida de 30s (`/auditor/pulso?forcar=1`):**
   - Atualiza status silencioso do pulso (`"Pulso #N quieto"` ou `"Farejei: <diff>"`), barra de estrelinhas (`GoblinEstrelinhasBar`), lista `Na tocaia` (`tarefas_acompanhadas`) e tooltip **`Visto`** automático (`"Visto pelo Goblin no pulso #N às HH:MM"`).
   - **Bolha automática no chat só entra em 2 situações:**
     - **Frenesi fresco:** `frenesi_alerta.id` novo e idade `< 120_000 ms` (`auditor-frenesi-visto` em `localStorage`) + som (`tocarSinal()`).
     - **Mudança no Relatório do Palácio:** assinatura (`auditor-palacio-relatorio-v1`) mudando em publicações urgentes, tarefas atrasadas, chamados abertos (`id@ultimo_quando`) ou emergências.
2. **Quando Marcus envia uma pergunta no chat (`enviarParaAgente`):**
   - **Comandos de interface:** `/clear` (limpa conversa local) e `/oi` (busca `/agenda?fonte=palacio&dia=...` ao vivo e devolve relatório detalhado sem LLM).
   - **Banco local do browser (`respostaLocal`):** atende perguntas diretas usando o retrato já carregado (`atrasadas`, `urgentes`, `emergências`, `placar`, `sugestões`, `campanha/story/carrossel/post`, `auditoria 24h`, correção). Perguntas de `chamado`, `sino total`, `pendencia`, `agrupar/contar` passam direto ao backend (`return null`) para ler a migalha viva com donos e números.
   - **Backend (`POST /auditor/perguntar` → `_auditor_correr`):**
     1. `_pulso_consulta_previa(mensagem)`: consulta determinística zero-token nos **14 segmentos quentes** e guardas de forma/método (`Aula 1`, `aba Dia`, `atendimento`, `Palco`, `PRODUCAO ARTES`, `sino`, `frenesi`, `sim/não`, `saudação`).
     2. Se não casar em consulta prévia, chama o **Ollama HTTP local** (`goblin_ollama.py`, timeout 25s, fallback para modelo cloud configurado se falhar), passando retrato + contexto temático seletivo (`_widget_contexto`) + última frase (anti-eco).
     3. **Cerca de saída (`goblin_v2.cercar_saida_boca`):** toda saída (prévia, emergência ou LLM) passa pela cerca determinística da Camada 1 antes de chegar à UI ou à rota externa `/muse/goblin/dialogo`.

---

## 2. Anatomia do Retrato: Os 14 Segmentos (`_PULSO_SEGMENTOS`)

Definidos em `api.py` (`_PULSO_SEGMENTOS` e `_auditor_retrato()`), sempre com **zero PII** (sem WhatsApp, e-mail ou nomes civis em campos abertos):

| # | Segmento no Retrato | Fonte / Módulo | O que carrega |
| :---: | :--- | :--- | :--- |
| 1 | `VENCIDAS por postar` | `palacio.auditoria_publicacoes` | Publicações com dia previsto `< hoje` ainda não postadas (com `#ID` e estado). |
| 2 | `PARA HOJE por postar` | `palacio.auditoria_publicacoes` | Publicações previstas para hoje ainda não postadas. |
| 3 | `CHAMADOS ABERTOS do Palacio` | `goblin_vigilia.listar_chamados_abertos` + `chamados_24h` | **Todos** os fios realmente abertos ou reabertos (`raiz` aberta ou última mensagem aberta), com `dono_vez`, `ultimo_de`, `ultimo_quando` e contagem 24h (`fechados`, `abertos`, `parados > 2h`, `fio_mais_longo`). |
| 4 | `LIGACOES chamado->publicacao` | `api._auditor_ligacoes_retrato` | Ligações **fortes** (`palacio_id` ou `#ID` no assunto) separadas de **citações** (`#IDs` só no corpo), evitando falsos vínculos. |
| 5 | `EMERGENCIAS` | `palacio` + Ponte + financeiro | Sinais amarelos zero-token: foto a `<= 48h`, sinal pago parado, Mesa vencida. |
| 6 | `FASES ABERTAS` | `palacio_itens` | Itens `FASE N` do Palácio com progresso. |
| 7 | `PRECISA DO MARCUS` | `palacio_itens` / curadoria | Tarefas/decisões exclusivas em que a Raven não avança sem aval do Marcus. |
| 8 | `ATRASADAS ABERTAS` | `goblin_vigilia.listar_atrasadas_completas` | Todas as tarefas/obrigações atrasadas reais (incluindo mais antigas como `#74`, sem esconder por janela de 2 dias). |
| 9 | `GOVERNANCA dono da vez` | `canal_chamados_mercurio.json` | Contagem de abertos agrupada por dono efetivo da vez. |
| 10 | `SINO @AGENTES` | `invocacoes_goblin.json` + `goblin_vigilia.reconciliar_invocacoes_sino` | Invocações pendentes por `@Raven`, `@Mercurio`, `@Marcus`, pendência mais antiga global e **por dono** (tema curto sanitizado, sem ID cru), último retorno da Raven e última aprovação do Marcus. |
| 11 | `PALCO CAMPANHAS` | `palco_migalhas.resumo_retrato` | Campanhas ativas (`#96`, estado derivado, contagens por fase: `pub`, `agend`, `plan`, `ideia`, `nao_val`, `div`, `arq`), avulsas, arquivadas e pilhas manuais em curadoria. |
| 12 | `ACERVO ARTES` | `palco_migalhas.listar_indice_artes` | Total de peças no índice (`92`), quantas ligadas a publicações (`publicacao_imagens` / `arte_unidades`) e amostra de títulos limpos. |
| 13 | `PRODUCAO ARTES` | `palco_migalhas.resumo_producao_artes` | Recibo mensurável de produção e pendências de arte (`producao_artes.json`). |
| 14 | `TAREFAS NA TOCAIA` | `goblin_vigilia.resumo_tarefas_na_tocaia` | Lista das tarefas da aba Dia marcadas manualmente pelo Marcus no sino (`Na tocaia`), com estado vivo (`aberta` / `fazendo` / `feita`). |

Além dos 14 segmentos fatiados para `diff`, o retrato inclui métricas auxiliares consumidas pelas guardas: `futuras sem foto`, `fora da campanha`, `inconsistencias`, `ATIVIDADES DOS AGENTES HOJE`, `MESA DO DEBATE`, `FINANCEIRO`, `TAREFAS de hoje` e `AGENDA HOJE`.

---

## 3. Regras de Curadoria da Migalha e Ordem de Prioridade (`_pulso_consulta_previa`)

Para evitar o erro clássico de "texto estático antigo sequestrar pergunta operacional viva", o `_pulso_consulta_previa` segue **precedência determinística estrita**:

1. **Identificação da pergunta final (`_pulso_texto_final`):** recorta a última linha útil após `\nMarcus:` / `\nRaven:`, impedindo que cabeçalhos longos ou transcrições anteriores desviem a intenção.
2. **Saudações curtas e atendimento:** `"oi"`, `"ola"` respondem cumprimento curto **sem** colar boletim de pendências; perguntas de `"atendimento"` respondem sessões de hoje, clientes sem data e contagem de chamados (sem trocar para posts vencidos).
3. **Forma sim/não, fatos ausentes e mando:** começa por `Sim,` / `Não,` em 1 frase curta (`lua`, `sol`, `pulso parar`, `quem manda`).
4. **Método e estado (`Aula 1`) antes da fila:** perguntas sobre `"grupos reais"`, `"como contar/agrupar"`, `"publicadas vs planejadas sem link"`, `"ordem comercial"`, `"ordem matriz -> formacao -> final -> post"` respondem a regra estrutural exata antes de consultar patches ou lista.
5. **Regras de cada casa (Palco / Dia / Mesa / Filtros):**
   - **Aba Dia (`aba dia` + `logica` ou `mostra`):** explica o layout em 2 colunas, **`Visto` automático**, **`Na tocaia`**, sino por dono e fecho único pelo Marcus, usando os contadores vivos do pulso atual.
   - **Artes e Palco (`PRODUCAO ARTES`, `o que e o palco`, `pilha`, `nasce um post`, `selo postado`, `quem posta`):** lê diretamente os segmentos do Palco e acervo.
6. **Guardas estruturais de pendência/dono (`_migalha_pendencias`):** respondem com números e donos vivos direto dos segmentos (`CHAMADOS ABERTOS`, `ATRASADAS ABERTAS`, `PRECISA DO MARCUS`, `SINO @AGENTES`).
7. **Patches aprendidos (`patches_goblin.json`) e LLM local (`goblin_ollama.py`):** entram **apenas** quando nenhuma guarda determinística cobriu a intenção.

---

## 4. Vigília Ativa: Sino, `Visto`, `Na tocaia` e Frenesi

### 4.1. Chamados na Mesa (`sino_acompanhados`)
- O sino nos cards da Mesa aciona o acompanhado em `pulso_goblin.json["sino_acompanhados"]`.
- A cada batida (`_pulso_bater`), `chamados_higiene.rastrear_chamados_vistos_goblin` compara estado e último passe (`aberto → em_execução → fechado`), grava transições em `sino_mudancas` e dispara alerta no `diff`.
- Na aba **Dia**, a seção **`Migalhas da Mesa acompanhadas pelo Goblin`** espelha os fios abertos com o selo **`Sino ativo`** e as últimas transições.

### 4.2. Sino `@Agentes` auto-limpante (`invocacoes_goblin.json` + `goblin_vigilia.reconciliar_invocacoes_sino`)
- Menções `@Raven`, `@Mercurio` e `@Marcus` em chamados e no chat abrem invocações pendentes.
- Para impedir o acúmulo fantasma (como os 40 antigos de 13/12), **a cada batida do pulso** `reconciliar_invocacoes_sino` baixa automaticamente a invocação quando:
  - o fio inteiro foi resolvido (`fio_resolvido`);
  - o agente citado já respondeu no fio após a invocação (`respondido_pelo_alvo`);
  - a origem foi arquivada do canal ativo (`origem_arquivada`);
  - notificações de `patch-aplicado`, `frenesi`, `goblin-chat-user` ou `pulso` passaram de `6h` (`notificacao_expirada_6h`);
  - avulsas sem chamado vivo passaram de `24h` (`avulsa_expirada_24h`).

### 4.3. Limiares de Frenesi (`goblin_v2.PARAMETROS_CHAMADAS`) e Episódio (`_frenesi_varrer`)

| Pendentes do dono | Estado | Avatar no widget | Invoca no sino / Ponte? |
| :---: | :--- | :--- | :--- |
| `11+` | `frenesi` | `frenesi-gore` (`goblin-sino-frenetico.mp4`) | Sim (`urgente` na Ponte para `@Mercurio`, 1 chamado consolidado `frenesi:Mercurio`) |
| `8–10` | `nervoso` | `bravo` | Sim (`alta` na Ponte para `@Mercurio`) |
| `4–7` | `inquieto` | `inquieto` | Não |
| `0–3` | `observando` | `observando` | Não (resolve `frenesi:Mercurio` automaticamente quando `< 8`) |

- `@Marcus` só entra em cobrança automática de frenesi no limiar `11+`; `@Mercurio` e `@Raven` em `8+`.
- **Anti-spam por episódio:** `_frenesi_varrer` só emite novo alerta quando há mudança de episódio (cruzar `8` ou `11`, trocar de dono ou voltar após acalmar), respeitando `lease` em curso (`30 min`) e cooldown de `60s`.

### 4.4. Tarefas da aba Dia: `Visto` automático + `Na tocaia` (`tarefas_acompanhadas`)
- **Limpeza de ruído:** `Dia.tsx` filtra `Marcus → Auditor:*` das tarefas operacionais e contagens (preservando histórico limpo).
- **`Visto` automático:** `PalacioHojeCard.tsx` gera `vistoTooltip` com base em `batidas` e `quando` da query `['auditor-pulso']` e exibe o selo passivo **`Visto`** em toda tarefa/obrigação viva.
- **`Acompanhar` (`POST /auditor/tarefa-tocaia`):** botão sino na tarefa grava/remove a tarefa em `pulso_goblin.json["tarefas_acompanhadas"]`.
- **Rastreio no pulso (`goblin_vigilia.rastrear_tarefas_acompanhadas`):** a cada 30s, confere mudanças de status/adiamento/prioridade no SQLite, registra em `tarefas_mudancas` e `diff`, dispara `tocarSinal()` na UI e mantém o card lateral **`Goblin · Vigília`** (`GoblinVigiliaDiaCard.tsx`) sincronizado.

---

## 5. Cerca Determinística e Estrelinhas Anti-Teatro

- **Cerca de saída (`goblin_v2.cercar_saida_boca`):** aplica em **toda** fala do Goblin (prévia, emergência, provider ou `/muse/goblin/dialogo`):
  - **PII:** remove handles fora da whitelist (`@artofblackplague`, `@tribodosol.itapoa`, `@excusamama.andre`) e padrões de ficha/telefone/e-mail;
  - **Placeholders crus:** remove `[handle]`, `[ficha privada]`, `[fio]`;
  - **IDs internos crus:** remove `chm_...`, `msg_...`, `inv_...`;
  - **ISO crus:** converte timestamps/datas ISO para formato curto (`HH:MM` / `DD/MM`);
  - **Parede (`limite = 320`):** trunca com `"… Resto no livrinho — peça o detalhe."` (exceto `/oi`, onde `permitir_parede=True`);
  - **Bloco de regras:** impede recitar cabeçalhos internos (`AUDITORIA DO HUB`, `REGRAS:`, etc.).
- **Estrelinhas (`goblin_estrelinhas.py`):** 4 tipos (`Fecho`, `Boca`, `Vigia`, `Forma`), escala `0..3` por tipo (`máx 12`). Sem prova = `0★`; evento repetido = `0★` (dedupe por `chave_evento`); erro repetido (`>= 2`) decai `1★` e gera lacuna nomeada em `estrelinhas_goblin.json`.

---

## 6. Fuso Horário (`UTC-3`) e Paginação dos Chamados

- **Conversão de fuso (`chamados_store._dia_hora_local`):** registros do canal em UTC (`+00:00` / `Z`) são convertidos para `UTC-3` (`America/Sao_Paulo`) antes de alimentar `atividades_hoje` (`/muse/index` e `/ponte-admin/painel`); na interface (`Dia.tsx` e `PalacioHojeCard.tsx`), `ultimo_quando` passa por `toLocaleString('pt-BR')` / `dataHoraLocal`.
- **Paginação na Ponte (`GET /muse/chamados`):** aceita `?estado=abertos|fechados|todos&limite=N&offset=M` (padrão `todos`, `limite=30`, máximo `200`), mantendo contagens globais exatas (`total`, `abertos_total`, `urgentes_abertos`, `prioritarios_abertos`, `nao_lidos_para_mercurio`) alinhadas a `/muse/index`.
