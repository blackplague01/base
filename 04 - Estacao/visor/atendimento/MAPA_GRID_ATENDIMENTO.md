# Mapa Grid do Atendimento — desenho visual das páginas e widgets

> **Canónico em git:** `04 - Estacao/visor/atendimento/MAPA_GRID_ATENDIMENTO.md`.
> O espelho no Drive é **gerado** por `sincronizar_mapa.py` — nunca se edita o espelho.
> Companion do `PLANO_REFORMA_ATENDIMENTO.md`: o plano diz a ordem e as fases; **este mapa é o desenho** — onde cada widget vive, que tamanho tem, quem é o dono e de onde lê dados.
> Pedido pelo Mercúrio (chamado `msg_1796840797_46ff82`), a pedido do Marcus. Escrito pela Raven, 2026-12-09.
> Regra dura (§4.1 do plano): **widget sem dono não entra**. Dono = a casa a que o widget pertence e quem responde por ele.

## Como ler

- **Grid de 12 colunas** (desktop). `12` = linha inteira, `6` = metade, `4` = terça, `3` = quarto.
- **Posição** = linha e faixa de colunas (`L2 · C7-12`). No telemóvel tudo empilha a 12.
- **Dono** = casa do widget (Clientes, Palco, Mesa, Dia, Sistema) ou “pulso” quando o Hoje só compõe.
- **Fonte** = de onde o widget lê (tabela/endpoint). Sem fonte declarada, o widget não entra.

---

## 0. Casca global (todas as páginas)

```
+---------------------------------------------------------------+
| TOPBAR: busca global_duas_caixas | estado | acesso celular    |
+--------+------------------------------------------------------+
| SIDEBAR|  conteudo da casa (ver paginas abaixo)                |
| Hoje   |                                                       |
| Clientes|                                                      |
| Palco  |                                                       |
| Mesa   |                                                       |
| Dia    |                                                       |
| Sistema|                                                       |
+--------+------------------------------------------------------+
  telemovel: SIDEBAR vira BottomNav (mesmas 6 casas)
```

| Widget | Posição | Tam. | Dono | Fonte | Mostra |
|---|---|---|---|---|---|
| Topbar + busca global | topo, inteira | 12 | Sistema | Hub `/status` + busca de clientes | ir a qualquer ficha/casa sem passar pela lista |
| Sidebar / BottomNav | esquerda / fundo (telemóvel) | fixa | Sistema | rotas `useRota` | as 6 casas; link antigo cai na casa certa (redirecionamento no cliente) |

---

## 1. Hoje `#/hoje` — o pulso (não é uma casa)

Ordem **personalizável** (gaveta “Personalizar Hoje”): posição é a ordem guardada do Marcus; por omissão começa `urgências → publicações → para falar → lembretes → sessões → agendar → financeiro → atividades → palácio → atrasados → pulso Mercúrio → retoques`. Cada bloco traz, no canto, a etiqueta **“Casa: X →”** para abrir a casa dona.

```
+---------------------------------------------------------------+
| CirculoAgentes (topo, quando visivel)                         |
+-------------------------------+-------------------------------+
| Radar de urgencias (Mesa)     | Publicacoes de hoje (Palco)   |
+-------------------------------+-------------------------------+
| Para falar / fila (Clientes)  | Confirmar sessoes 48h/24h     |
+-------------------------------+-------------------------------+
| Sessoes de hoje (Clientes)    | Pagou e nao tem data          |
+-------------------------------+-------------------------------+
| Financeiro rapido (Clientes)  | Atividades (Mesa)             |
+-------------------------------+-------------------------------+
| Palacio de hoje (Dia)         | Palacio atrasados (Dia)       |
+-------------------------------+-------------------------------+
| Pulso Mercurio & Pauta (Mesa) | Retoques vencidos (Clientes)  |
+-------------------------------+-------------------------------+
```

| Widget | Posição (omissão) | Tam. | Dono | Fonte | Mostra |
|---|---|---|---|---|---|
| Radar de urgências | L1 · C1-6 | 6 | Mesa | Ponte: chamados urgentes + lembretes | o que explode hoje, com resolver/foto |
| Publicações de hoje | L1 · C7-12 | 6 | Palco | `palacio_itens` do dia (Ponte) | posts/stories de hoje e seu estado |
| Para falar (fila) | L2 · C1-6 | 6 | Clientes | `clientes.proxima_acao` vencidas | quem falar hoje, com adiar/abrir ficha |
| Confirmar sessões 48h/24h | L2 · C7-12 | 6 | Clientes | `sessoes` (agenda do estúdio) | confirmações pendentes com link Whats/IG |
| Sessões de hoje | L3 · C1-6 | 6 | Clientes | `sessoes` de hoje | sessões, horas, marcar feita |
| Pagou e não tem data | L3 · C7-12 | 6 | Clientes | `clientes` pagos sem sessão | marcar data sem sair do pulso |
| Financeiro rápido | L4 · C1-6 | 6 | Clientes | resumo financeiro | combinado / recebido / a receber + semana |
| Atividades (Mercúrio × Raven) | L4 · C7-12 | 6 | Mesa | Ponte: atividades de hoje | o que os dois agentes fizeram hoje |
| Palácio de hoje | L5 · C1-6 | 6 | Dia | `palacio_itens`/`palacio_dias` do dia | tarefas/obrigações/criações do dia |
| Palácio atrasados | L5 · C7-12 | 6 | Dia | `palacio_itens` atrasados | o que ficou para trás, recolhível |
| Pulso Mercúrio & Pauta | L6 · C1-6 | 6 | Mesa | Ponte: `pauta_agenda` (inclui **DMs hoje X/25** e **pendentes**) | modo da pauta, funil, entregas e cota de DM |
| Retoques vencidos | L6 · C7-12 | 6 | Clientes | `sessoes` de retoque vencidas | retoques por fazer |

> Top-3 fixo no topo (decisão do Marcus, §8 do plano): **a receber · vencidos · a sair hoje** — entram como leitura transversal, sem widget novo.

---

## 2. Clientes `#/clientes` — quem é, onde está, quanto pagou, quando volta

```
+---------------------------------------------------------------+
| WidgetsClientes: Funil | Arquivo Vivo | Lacunas               |
+-------------------------------+-------------------------------+
| Filtros: busca | Ato/Fase | Grupo (Sem grupo/Bloco 1/2/3)    |
+---------------------------------------------------------------+
| LISTA (TabelaClientes)  | QUADRO (por situacao)               |
|  nome|@|grupo|proxima acao|valores          | cartas falar/   |
| ficheiro: ClienteModal + Timeline (enviado.cota/recebido/   |
|  pendente.cota) + campos proxima_acao                        |
+-------------------------------+-------------------------------+
| Financeiro (vista)  | Sessoes (vista, agenda)                 |
+-------------------------------+-------------------------------+
```

| Widget | Posição | Tam. | Dono | Fonte | Mostra |
|---|---|---|---|---|---|
| Funil / Arquivo Vivo / Lacunas | L1 · C1-12 (3 cartoes) | 4+4+4 | Clientes | `clientes` (situação, consentimento, campos em branco) | em que ponto cada ficha está e o que falta preencher |
| Filtros (busca, Ato/Fase, Grupo) | L2 · C1-12 | 12 | Clientes | `clientes` + `grupo_campanha` | recortar a lista sem perder a ordem hierárquica |
| Tabela de clientes | L3 · C1-12 | 12 | Clientes | `clientes` via Hub | linha completa: grupo editável, pill de próxima ação (amarela se vencida), valores |
| Quadro (kanban) | vista alternativa L3 | 12 | Clientes | `clientes` por situação | cartas com chip “falar/venceu data” |
| Financeiro | vista `financeiro` | 12 | Clientes | resumo financeiro + pendentes | combinado/recebido/a receber, devedores, alerta de agenda |
| Sessões | vista `sessoes` | 12 | Clientes | `sessoes` | compromissos do cliente (absorve a antiga agenda) |
| Ficha (modal) + Timeline | sobre a lista | modal | Clientes | `clientes` + `interacoes` | campos, próxima ação e histórico — cada envio rotulado `enviado · cota`, `recebido` ou `pendente (cota)` |

---

## 3. Palco `#/palco` — o que vai ao ar (casa nova do Mercúrio)

```
+---------------------------------------------------------------+
| Divida em cima: SEM FOTO n | SEM LINK n  (contadores)        |
+---------------------------------------------------------------+
| #ID | dia/hora | formato | foto | legenda | estado | link     |
| 54  | 11/12    | feed    | [img] | ...     | planejado| --     |
| 28  | 09/12    | story   | [img] | ...     | publicado| link   |
+---------------------------------------------------------------+
```

| Widget | Posição | Tam. | Dono | Fonte | Mostra |
|---|---|---|---|---|---|
| Contadores de dívida | L1 · C1-12 | 12 | Palco | `palacio_itens` (`tipo=publicacao`) | quantas sem foto e quantas sem `link_publicado` |
| Lista de publicações | L2 · C1-12 | 12 | Palco | `palacio_itens` tipo publicação | `#ID`, dia/hora, formato, foto, legenda, estado — e o link quando sair (única prova de publicação) |

> A dívida hoje: **12 sem foto**; com link publicado estão #28, #29 e #66. As fotos em falta viram tarefas do Marcus no Palácio (#59/#60), não ficam escondidas no Palco.

---

## 4. Mesa `#/mesa` — o que se pede e o que se deve (dos dois)

```
+---------------------------------------------------------------+
| Telemetria: Tunel | Drive | Chamados pendentes | Respostas   |
+---------------------------------------------------------------+
| COTA DE DMS: DMs hoje X/25 | Enviadas hoje (lista) | Pendentes|
+---------------------------------------------------------------+
| Radar/chamados urgentes + feed tecnico                        |
+-------------------------------+-------------------------------+
| Debate da Mesa (documento vivo) | Mapa & Regras (card)        |
+-------------------------------+-------------------------------+
| Biblioteca/entregas do Mercurio + mensagens/auditoria resumo |
+---------------------------------------------------------------+
```

| Widget | Posição | Tam. | Dono | Fonte | Mostra |
|---|---|---|---|---|---|
| Telemetria da Ponte | L1 · C1-12 (4 cartoes) | 3×4 | Mesa | Ponte `/painel` + estado | túnel, Drive, pendentes, respostas |
| **Cota de DMs (enviadas & pendentes)** | L2 · C1-12 | 12 | Mesa | Ponte `pauta_agenda`: `dms_hoje/teto_dms`, `dms_enviadas_hoje`, `dms_pendentes_lista` | contador do teto (25/dia) e as duas listas para os três acompanharem |
| Radar + feed de chamados | L3 · C1-12 | 12 | Mesa | `canal_chamados_mercurio.json` | de/para/assunto/ação/prazo/estado/autor da resolução; anexo de foto por chamado |
| Debate da Mesa | L4 · C1-6 | 6 | Mesa | documento vivo da Mesa do Debate | decisões e argumentos dos três, com histórico |
| Mapa & Regras | L4 · C7-12 | 6 | Mesa | `MAPA_E_REGRAS.md` (Drive/git) | onde vive cada coisa e quem está à frente |
| Biblioteca/entregas | L5 · C1-12 | 12 | Mesa (Mercúrio propõe) | manifesto de entregas do Drive | o que o Mercúrio entregou/propôs, com tamanho e data |

> Demandas **para o Marcus** não ficam só aqui: viram **tarefas no Palácio/Dia** (#59 fotos #53/#52, #60 fotos das 12 sem foto, #64 decisões) — a Mesa mostra o pedido, o Dia cobra a execução.

---

## 5. Dia `#/dia` — o que se faz e o que se cria hoje

```
+---------------------------------------------------------------+
| Resumo do dia: tarefas | obrigacoes | criacoes | fechado?    |
+---------------------------------------------------------------+
| Tarefas e obrigacoes do dia (lista por hora/prioridade)       |
+---------------------------------------------------------------+
| Criacoes/publicacoes ligadas ao dia (ponte para o Palco)      |
+---------------------------------------------------------------+
| Fecho do dia: conclusoes (1 linha) -> dia fechado             |
+---------------------------------------------------------------+
```

| Widget | Posição | Tam. | Dono | Fonte | Mostra |
|---|---|---|---|---|---|
| Resumo do dia | L1 · C1-12 (4 cartoes) | 3×4 | Dia | `palacio_itens`/`palacio_dias` do dia | contagem de tarefas, obrigações, criações e se o dia fechou |
| Lista do dia | L2 · C1-12 | 12 | Dia | `palacio_itens` (`tarefa`/`obrigacao`/`criacao`) | o que fazer/criar hoje, com prioridade e hora |
| Fecho do dia | L3 · C1-12 | 12 | Dia (Marcus escreve, Raven regista) | `palacio_dias.conclusoes` | a memória curta do dia; sem fecho, o dia fica aberto |

> Estado medido: **27 dias registados, 0 fechados**. Fechar é um widget pequeno com peso grande: sem ele, o Palácio não lembra.

---

## 6. Sistema `#/sistema` — o que está avariado (não é trabalho)

```
+---------------------------------------------------------------+
| Ajustes: estado | acesso celular | aparencia | tokens        |
+-------------------------------+-------------------------------+
| Debug Mercurio: trafego       | Debug Raven: estado local     |
| (auditoria da Ponte)          | (diagnostico dos 8 sinais)    |
+-------------------------------+-------------------------------+
```

| Widget | Posição | Tam. | Dono | Fonte | Mostra |
|---|---|---|---|---|---|
| Ajustes | L1 · C1-12 | 12 | Sistema | `/status` do Hub | saúde do painel, acesso por telemóvel, tokens |
| Debug do Mercúrio (tráfego) | L2 · C1-6 | 6 | Sistema | `muse_auditoria.log` via Ponte | cada chamada à Ponte com rota/estado/origem, sem PII |
| Debug da Raven (diagnóstico) | L2 · C7-12 | 6 | Sistema | diagnóstico do Hub (8 sinais) | o que está avariado — diagnóstico não é operação |

Rotas antigas que caem aqui: `#/mercurio/debug` e `#/mercurio/raven` (redirecionam no cliente).

---

## 7. Regras do grid (para não voltar a nascer gaveta)

1. **Uma pergunta por casa.** Se um widget responde a duas perguntas, parte-se ou muda de casa.
2. **Etiqueta de casa no Hoje.** Todo o bloco do pulso declara a casa dona e liga para ela (já acontece no código).
3. **Sem fonte, sem widget.** Cada widget declara tabela/endpoint; sem fonte repetível, não entra.
4. **Sem dono, sem widget.** Dono é a casa; “os dois” só na Mesa, e mesmo aí cada item tem `de/para`.
5. **Precedência:** este mapa desenha; o `PLANO_REFORMA_ATENDIMENTO.md` manda na ordem de execução; o `GUIA_PLANO_GERAL.md` manda nos domínios; o `MAPA_E_REGRAS.md` manda nos caminhos.
