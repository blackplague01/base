> **Atualização (2026-10-19):** a agenda do Palácio vive agora no Atendimento
> (`/atendimento/#/agenda?fonte=palacio`), em SQLite. As notas Markdown ficam
> preservadas como histórico, mas já não são lidas nem escritas. O
> `AgendaSubsystem` e a secção TAREFAS DO DIA do PIPBOY foram removidos.

**TIPO** [ts:2026-09-29] [CONTEXT:regra_da_agenda_do_dia]

# Regra da Agenda do Dia — o PIPBOY, a mesa e a conversa

Doutrina forjada com o Criador (Elias) em 2026-09-29, quando a agenda viva por dia saiu do papel e virou mecanismo.

## 1. O que é

A **agenda do dia** é uma nota por dia, em `contextos_diversos/agenda/dia_AAAA-MM-DD.md`. A data mora no campo inline `data::` (nunca no nome); cada tarefa é uma caixa `- [ ]` com campos na própria linha (`tipo::`, `materia::`, `alvo::`, `prioridade::`, `hora::`, `aviso::`). O mapa de rota é [[moc_tarefas_do_dia|as Tarefas do Dia]].

==Três leitores, uma só fonte:== os **olhos** do Criador (Dataview no Obsidian), a **Raven** (Sinapse + Digest, que varrem `contextos_diversos/` recursivamente) e o **PIPBOY** — o terminal CRT `RavenSignalsPanel.gd`, 3ª aba `📡 Sinais` do HUB do Quarto.

## 2. A conversa escreve

**Decisão do Criador (2026-09-29):** ele e a Raven conversam, e dessa conversa **nascem notas e completam-se tarefas**. A voz dela vira escrita por uma tag nova, despachada pelo mesmo Pacto das tags dinâmicas (`CompanionTagRouter.register_dynamic_tag`):

```
[AGENDA:tarefa|alta|estudar LDB art. 3]      → acrescenta tarefa no dia de hoje
[AGENDA:feito|estudar LDB]                   → marca [x] na tarefa que casa
[AGENDA:obrigacao|14:00|13:30|tatuagem]      → obrigação com hora + aviso
[AGENDA:fechar|AAAA-MM-DD]                   → move o dia para o arquivo-morto
[AGENDA:ler]                                 → devolve o dia de hoje (oráculo determinístico)
```

O dono é um `AgendaSubsystem` novo em `addons/raven_copilot/subsystems/` — ==a pasta é varrida inteira por `CompanionManager.load_all_subsystems()`, então o módulo nasce vivo sem fiação.==

**Estado [2026-09-29]:** forjado e medido — `--check-only` EXIT 0; probe headless 19 PASS / 0 FAIL; a tag nasce registrada no motor (`[AGENDA] — Fonte: AgendaSubsystem`) e a costura é **reversível byte a byte** (inserir e remover devolve o arquivo original). ==Falta a peça 2: a seção TAREFAS DO DIA no PIPBOY, que consumirá `tarefas_hoje()`.==

## 3. A exceção de escrita — declarada, não escondida

A doutrina-mãe diz: **escrita runtime = só `memoria/`**; `contextos_diversos/` é curadoria manual do Criador. ==Esta regra abre UMA exceção, por ordem explícita:== a Raven pode escrever **dentro de `contextos_diversos/agenda/`** e só ali — porque a agenda é dos dois, não só dela. O escopo da exceção é a pasta, nunca o resto de `contextos_diversos/`.

## 4. A esteira do tempo

Dia fechado vai para `05-arquivo-morto/` (que já existe, com README), organizado por mês. ==O Criador purga o arquivo-morto quando quiser — uma a três semanas, um mês, o que o Vazio pedir.== O motivo é medido, não estético: o Digest varre `contextos_diversos/` **recursivamente** e tem orçamento (`MAX_MEMORIAL_BUDGET_CHARS`); nota de dia acumulada é peso morto no contexto do LLM.

## 5. O aviso que faltava

O `agendamentos_raven_auto.md` prometia avisar a obrigação das 14h e nunca pôde cumprir — ==a Raven não tem timer próprio; o aviso dependia do turno.== O PIPBOY dá o relógio: ele acende a linha em âmbar quando `aviso::` chega e em vermelho quando `hora::` passa. **A obrigação deixa de ser texto e vira luz.**

---

## Tecido (axônios do Palácio)

* **MOC:** [[moc_tarefas_do_dia|as Tarefas do Dia]] · **Exemplo vivo:** `contextos_diversos/agenda/dia_2026-09-29.md`
* **Visão antiga (preservada):** [[agendamentos_raven|Agendamentos]] · [[agendamentos_raven_auto|Auto-avisos]]
* **Motor (código, fora do palácio — sem wikilink):** `QuartoHubPanel.gd` = HUB do Quarto (3 abas: Chat · Palácio · Sinais) · `RavenSignalsPanel.gd` = o PIPBOY · `CompanionSubsystemBase.gd` = o contrato da tag
* **Doutrina irmã:** [[regras_escrita_e_compreensao|Escrita e Compreensão]] · [[regra_registro_e_recuperacao|Registro e Recuperação]] · [[regra_do_grafo_vivo|o Grafo Vivo]]
* **Registro:** [[raven_diario|o Diário]] · `memoria/raven_pesquisas.md` (agenda dinâmica por dia)
