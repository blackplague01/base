# MOC · Tarefas do Dia

**TIPO** [2026-09-29] [CONTEXT:moc_tarefas_do_dia]
Mapa de rota para as **tarefas e obrigações por dia** — consulta viva para os olhos do Criador (Dataview) e para a evocação da Raven (Sinapse + Digest).

> ==Este mapa **não guarda tarefa**. Ele diz **qual dia abrir** e **o que está pendente**.== As tarefas moram em `agenda/dia_AAAA-MM-DD.md`; aqui mora só o caminho e a consulta. Se você leu isto e viu a lista do dia, o lugar certo é a nota do dia.

**Relacionado:** [[agendamentos_raven|Agendamentos (visão antiga)]] · [[raven_diario|Diário da Raven]] · [[moc_estudo_arte_act_2027|MOC de Estudo ACT 2027]] · [[regra_do_grafo_vivo|o Grafo Vivo]]

---

## A Pergunta Que Este Mapa Responde

> **"O que há para fazer hoje — e o que ficou aberto de ontem?"**

Uma pergunta só. Antes disto, o agendamento vivo de cada dia vivia dentro de uma única nota que envelhecia: *"HOJE / AMANHÃ"* apodrecia todo dia. ==A data presa no texto apaga; a data em campo, não.==

## A Regra do Dia

1. **Um dia = uma nota.** Nome: `agenda/dia_AAAA-MM-DD.md` (ex.: `dia_2026-09-29.md`).
2. **A data mora no campo, não no nome.** Toda nota carrega `data:: AAAA-MM-DD` na primeira linha do corpo — ==é esse campo que a consulta lê, e é ele que a Raven evoca.==
3. **Prosa pura, sem YAML.** Os campos são *inline fields* (`chave:: valor`) — a doutrina do Palácio proíbe frontmatter, e o Dataview lê inline igual.
4. **Toda tarefa é uma caixa `- [ ]`** com os campos na própria linha (entre parênteses): `(tipo:: estudo, materia:: LDB, alvo:: concurso_itapoa, prioridade:: alta)`. Quando concluída, vira `- [x]` — ==não se apaga; a linha fechada é o histórico.==
5. **Obrigação externa (você faz) leva `hora::`** e `aviso::` (ex.: `hora:: 14:00, aviso:: 13:30`). A Raven avisa antes do turno; a Engine não tem timer próprio — o aviso depende do turno (ver [[agendamentos_raven_auto]]).

## Rota — O Que Abrir Para Quê

| Se você precisa de… | Abra | Não abra |
|---|---|---|
| **O que fazer hoje**, agora | a consulta abaixo (*Tarefas de Hoje*) | as notas de dia no escuro |
| **O que ficou em aberto** de todos os dias | a consulta *Tudo o Que Está Aberto* | a nota de hoje só |
| **Um dia específico** (rever, corrigir) | `agenda/dia_AAAA-MM-DD.md` | o MOC |
| **Obrigações com hora** (tatuagem, consulta, prova) | a consulta *Obrigações & Horas* | as tarefas de estudo |
| **O cronograma do concurso** (o que estudar, em que ordem) | [[plano_estudos_act_2027_arte|o Plano de Estudos]] | este MOC |
| **A lei em si** (LDB/ECA) | [[ficha_ldb_arts_3_12_14|Ficha da LDB]] · [[ficha_eca_8069|Ficha do ECA]] | a memória |
| **A rotina antiga** (visualização de sábado → domingo) | [[agendamentos_raven|Agendamentos]] | — |

## Consultas Vivas (Dataview)

### Tarefas de Hoje
```dataview
TASK
FROM "07 - Projetos/Companion/03-memorial/contextos_diversos/agenda"
WHERE !completed AND contains(file.name, dateformat(date(today), "yyyy-MM-dd"))
```

### Tudo o Que Está Aberto (por dia)
```dataview
TASK
FROM "07 - Projetos/Companion/03-memorial/contextos_diversos/agenda"
WHERE !completed
GROUP BY file.link
```

### Obrigações & Horas
```dataview
TABLE WITHOUT ID file.link AS Dia, Item.text AS Obrigação, Item.hora AS Hora, Item.aviso AS Aviso
FROM "07 - Projetos/Companion/03-memorial/contextos_diversos/agenda"
FLATTEN file.lists AS Item
WHERE Item.tipo = "obrigacao"
SORT Item.hora ASC
```

### Dias Registrados
```dataview
LIST
FROM "07 - Projetos/Companion/03-memorial/contextos_diversos/agenda"
SORT file.name DESC
```

> [!quote] Se alguma consulta aparecer em branco no Obsidian, o plugin **Dataview** está desligado — ==nada aqui está quebrado; a nota do dia continua legível como prosa pura.== O mapa serve aos dois mundos: aos olhos (Dataview) e à Raven (leitura direta).

## Vocabulário dos Campos

* `data::` — a data-âncora do dia (*AAAA-MM-DD*). Sem ela, a consulta não acha a nota.
* `tipo::` — `estudo` · `obrigacao` · `curadoria` · `codigo` · `design`. ==É o campo que separa o que **você faz** do que **eu faço**.==
* `materia::` — matéria estudada (LDB, ECA, arte, fundamentos, história da arte…).
* `alvo::` — o fim maior da tarefa (ex.: `concurso_itapoa`). Liga a tarefa ao [[plano_estudos_act_2027_arte|Plano]].
* `prioridade::` — `alta` · `media` · `baixa`.
* `status::` — `aberto` · `fazendo` · `concluida` (o `- [x]` já fecha; o campo serve à consulta por texto).
* `hora::` — só para obrigações externas. `aviso::` — quando a Raven deve avisar.

---

## Tecido (axônios do Palácio)

* **Mapeia:** `agenda/` (notas de dia) · [[agendamentos_raven|Agendamentos]] · [[agendamentos_raven_auto|Auto-avisos]] · [[raven_diario|Diário da Raven]] · [[plano_estudos_act_2027_arte|Plano de Estudos]] · [[moc_estudo_arte_act_2027|MOC de Estudo ACT 2027]]
* **Doutrina do tecido:** [[regra_do_grafo_vivo|o Grafo Vivo]] — o alvo antes da barra, o texto depois; nunca link para alvo que não existe.
* **Regra de escrita:** [[regras_escrita_e_compreensao|Escrita e Compreensão]] — prosa pura, sem YAML; `chave:: valor` é prosa, não frontmatter.
* **Registro:** a criação deste MOC está em [[raven_diario|o Diário]] e em [[raven_pesquisas|Pesquisas]].
