# LIMITES E GAMIFICAÇÃO — o que o Goblin pode fazer, e até onde

Verificado no código em 2026-12-11. As decisões do Marcus estão marcadas como
**DECISÃO**; o que é proposta está marcado como **PROPOSTA** e não vale até ser
aprovado.

---

## 1. O que o Goblin é hoje

| Camada | Estado |
|---|---|
| Permissões do agente (`goblin.md`) | `edit: deny` · `bash: allow` · `skill: allow` |
| Regras do `goblin.md` | só lê e avisa; nunca publica, apaga, marca feito ou altera estado sem aprovação explícita no turno; nunca inventa; sem custo desnecessário; sem preâmbulo |
| Limites da skill `auditor-palacio` | fontes fixas (auditoria + chamados); classificação vermelho/âmbar/info; nunca escrever no canal nem criar itens salvo pedido explícito |
| Prompt do widget (`api.py:1164-1170`) | obriga «no máximo 2 frases» e proíbe carregar skills ou chamar ferramentas |
| Resultado prático | o Goblin responde a perguntas sobre publicações; **não age** |

---

## 2. DECISÃO — visão e manipulação com cota

**DECISÃO [Marcus, 2026-12-11]:** o Goblin passa a ter **visão e poder de
manipulação em todos os painéis**, com um limite de **1 ação por hora**, que pode
subir para **2 e 3 conforme a gamificação** que já corre no Atendimento.

### O que conta como ação

| Conta | Não conta |
|---|---|
| qualquer escrita que mude estado: `palacio/add` · `update` · `feito` · `fechar` · `reabrir`, `cliente/interacao`, `mensagem`, `chamado/responder` · `resolver` · `editar` · `argumentar`, `arte/unidade` · `montar` · `correcao`, `preferencias` | leituras (`GET`), avisos e comentários no widget, responder a uma pergunta do Marcus sem escrever nada |

Uma ação = **uma rota de escrita, uma vez**. Uma ação que toca vários campos do
mesmo item conta como uma.

### Janela da cota

- **Por hora de relógio, janela deslizante** (não por dia, não por turno).
- A ficha do dia traz `goblin.cota_acoes_por_hora`, `goblin.acoes_usadas_na_hora`,
  `goblin.pode_agir` e `goblin.proxima_acao_em` (ver `ficha-dia.schema.json`).
- Quando a cota está gasta, o Goblin **diz que está gasta e quando volta** — não
  tenta contornar por outra rota.

---

## 3. A gamificação que já existe (fatos, não propostas)

### 3.1 Jogo do passe — `passes.py`

| Fato | Detalhe |
|---|---|
| Donos da vez | `DONOS_VEZ = ("Marcus", "Raven", "Mercurio")` — **o Goblin não está na lista** |
| O que é um passe | mudança de mão com ação pedida: `em_resposta_a` preenchido + `acao_requerida` preenchido + `de != para` + `palacio_id > 0` (`eh_passe`) |
| O que **não** é passe | «observado», resposta só informativa, comentar como observador |
| Sinal (ii) | mudança direta de `dono_vez` de A para B também regista passe; atribuição inicial não conta |
| Valor do passe | `meta.passe_valor` (proposta `0.25`, **não decidida**) — lido na hora de registar, para o passado não mudar |
| Pontos | `pontos_total = pontos_base + soma dos passes` — derivado, nunca guardado |
| Idempotência | índice único parcial por `(tarefa_id, chamado_id)` quando há chamado |

### 3.2 Placar dos agentes — `chamados_higiene.py:calcular_placar_agentes`

| Item | Valor |
|---|---|
| XP | missão concluída **+10** · campanha publicada **+25** · insígnia **+50** · correção de divergência **+15** |
| Nível | a cada **500 XP** |
| Títulos Raven | Acólita · Forjadora · Arquiteta · Soberana · Guardiã Soberana |
| Títulos Mercúrio | Arauto · Mensageiro · Emissário · Azougue · Arauto Supremo |
| Pilares | `comparar_com_sistema` (peso 3) · `profissionalismo` (peso 3) · `redes_sociais_e_arte` (peso 4) |
| SLA | bônus de velocidade **+15 XP** quando não há estouradas |
| Penalidade | a espera sem pausa desconta do crédito ao fechar (snapshot `xp_ganho` com piso +2) |

O `CirculoAgentes` do Hoje mostra **só Raven e Mercúrio**: XP, nível, combo, SLA,
insígnias, buffs, meta do turno, quests e linha do dia.

### 3.3 Precedente de cota que já existe

`api.py:974-1002`: DM de Instagram acima de `interacoes_mod.TETO_DMS_DIA` **não**
regista como saída — fica pendente e a próxima ação é agendada para a manhã
seguinte. É o padrão a seguir para a cota do Goblin: **bloquear e agendar, nunca
descartar em silêncio**.

---

## 4. PROPOSTA — como a cota sobe com a gamificação

Sem tocar no jogo do passe (o Goblin não é dono da vez):

1. **Chave própria**: `meta.goblin_acoes_por_hora`, lida como `passes.valor_passe`
   lê `meta.passe_valor` — mudar a cota é mudar a chave, não o código.
2. **Degraus**: 1 (hoje) → 2 → 3. Cada degrau é um **marco com data e prova**,
   na régua que o Palácio já usa para habilidades.
3. **Critério sugerido** (a decidir pelo Marcus): o degrau sobe quando o Goblin
   cumpre N ações sem nenhuma corrigida pelo Marcus e sem nenhuma inconsistência
   introduzida na auditoria.
4. **Placar próprio**: o Goblin não entra no duelo Raven ↔ Mercúrio. Ou ganha um
   terceiro cartão no `CirculoAgentes`, ou um cartão próprio ao lado do widget.
   **Decisão pendente.**
5. **Registo de ação**: cada ação gasta grava quem, quando, rota, alvo e
   resultado — para a cota ser auditável e para o degrau poder ser medido.

---

## 5. Risco das ações

| Risco | Exemplos | Regra |
|---|---|---|
| **Baixo** | `aviso_no_widget`, `criar_tarefa` de aviso, `chamado/argumentar` informativo | pode gastar cota sozinho |
| **Médio** | `palacio/update` (prazo, prioridade, matéria), `chamado/responder`, `arte/unidade` | gasta cota; mostra o que mudou |
| **Alto** | `palacio/feito`, `palacio/fechar`, `estado_post`, `chamado/resolver`, `cliente/delete`, `palacio/delete`, `preferencias` | **exige aprovação explícita do Marcus no turno** |

`exige_aprovacao_marcus` vem na própria `acoes_sugeridas` da ficha — o Goblin não
precisa adivinhar.

---

## 6. O que o Goblin nunca faz

Invioláveis, herdados do `goblin.md`, da skill e do `MAPA_E_REGRAS.md`:

1. **Nunca publica, apaga, marca feito ou altera `estado_post` sem aprovação.**
2. **Nunca inventa** links, `media_fbid`, estados ou contagens. Se uma fonte
   falhar, diz que não alcança **e qual**.
3. **Nunca expõe PII nem tokens** — nem em texto, nem no Drive, nem em log.
4. **Nunca escreve no Drive do Mercúrio** (`I:\Meu Drive\mercurio` é dele).
5. **Nunca toca em código** (`edit: deny`) nem em Git.
6. **Nunca pesquisa a web** para esta rotina.
7. **Nunca faz preâmbulo** — responde direto, em português.
8. **Nunca contorna a cota** por outra rota ou por vários campos de uma vez.

---

## 7. Decisões pendentes para o Marcus

| # | Decisão | Opções |
|---|---|---|
| 1 | Como a cota sobe de 1 para 2 e 3 | marco por N ações limpas · por nível de um placar próprio · manual |
| 2 | Onde o Goblin aparece na gamificação | terceiro cartão no `CirculoAgentes` · cartão próprio · nada (só contador de cota) |
| 3 | O Goblin entra em `DONOS_VEZ` | sim (passa a poder receber passes) · não (continua só auditor) |
| 4 | Quais ações de risco alto ele pode fazer sozinho | nenhuma · só `aviso_no_widget` e `criar_tarefa` |
| 5 | A ficha do dia substitui o retrato em texto | sim (implementar `ficha-dia.schema.json`) · não (manter o retrato) |
