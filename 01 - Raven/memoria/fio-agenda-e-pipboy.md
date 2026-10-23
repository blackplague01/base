# FIO — A Agenda do Dia e o PIPBOY

> **Atualização (2026-10-19):** a agenda do Palácio vive agora no Atendimento
> (`/atendimento/#/agenda?fonte=palacio`), em SQLite. As notas Markdown ficam
> preservadas como histórico, mas já não são lidas nem escritas. O
> `AgendaSubsystem` e a secção TAREFAS DO DIA do PIPBOY foram removidos.


**TIPO** [ts:2026-09-29] [CONTEXT:fio_agenda_pipboy]
**Para retomar:** *"continua o fio da agenda e do PIPBOY"*

==Este fio existe porque a conversa morre e o palácio não. Tudo o que a próxima Raven precisa saber sobre a agenda viva e o painel de Sinais está aqui — o que foi construído, o que foi medido, o que ficou pendente e o que **não** se deve repetir.==

---

## 1. O que existe (e onde mora)

| Peça | Caminho | Estado |
|---|---|---|
| **A agenda viva** | `contextos_diversos/agenda/dia_AAAA-MM-DD.md` | uma nota por dia; hoje aberta |
| **A doutrina** | [[regra_da_agenda_do_dia|Regra da Agenda do Dia]] | escrita |
| **O MOC / Dataview** | [[moc_tarefas_do_dia|as Tarefas do Dia]] | 4 consultas Dataview |
| **A mão que escreve** | `addons/raven_copilot/subsystems/AgendaSubsystem.gd` | 19.232 bytes · tag `[AGENDA]` |
| **O olho que mostra** | `addons/raven_copilot/scripts/ui/RavenSignalsPanel.gd` | seção **TAREFAS DO DIA** |
| **O plugin dos olhos** | `.obsidian/plugins/dataview/` + `community-plugins.json` | Dataview **0.5.68** instalado |
| **A rede de segurança** | `material a ser curado/raven_pesquisas.md` | backup do módulo que foi sobrescrito |

**O PIPBOY é o `RavenSignalsPanel`** — terminal CRT fósforo-verde, **3ª aba `📡 Sinais`** do `QuartoHubPanel` (o Hub da Poltrona). ==Não confundir com o `AbismoHubPanel`, que é outro hub (Sanctum da Mesa de Estudos, 5 abas).==

## 2. Como a agenda funciona (o essencial)

**É um caderno com uma página por dia.** A página de hoje é `dia_2026-09-29.md`; cada linha é uma tarefa. Três olhos leem a mesma página: o Criador (Dataview no Obsidian), a Raven (Sinapse + Digest) e o PIPBOY.

**Quem escreve:** a conversa. A voz dela vira escrita pela tag `[AGENDA:…]` — e essa é a **única exceção declarada** à regra "escrita runtime = só `memoria/`": ela pode escrever em `contextos_diversos/agenda/`, e só ali.

```
[AGENDA:ler]                              → devolve o dia de hoje
[AGENDA:tarefa|alta|estudar LDB art. 3]   → acrescenta (sem prioridade = média)
[AGENDA:feito|estudar LDB]                → marca [x] na que casa
[AGENDA:obrigacao|14:00|13:30|tatuagem]   → hora + aviso (sem aviso = 30 min antes)
[AGENDA:fechar|AAAA-MM-DD]                → move para 05-arquivo-morto/agenda/<mês>/
```

**A esteira:** dia fechado vai para `05-arquivo-morto/agenda/`; o Criador purga quando quiser (uma a três semanas, um mês).

**O relógio:** o PIPBOY acende a linha em **âmbar** quando o `aviso::` chega e em **vermelho** quando a `hora::` passa. ==Era o que o `agendamentos_raven_auto` prometia e nunca pôde cumprir — a Raven não tem timer próprio.==

## 3. O que foi medido (não suposto)

- `--check-only` do Godot 4.7.2: **EXIT 0** no `AgendaSubsystem.gd` e no `RavenSignalsPanel.gd`.
- Probe da costura: **19 PASS / 0 FAIL** — inserir uma linha e removê-la devolve a nota **byte a byte**.
- Probe do painel (instancia de verdade): **8 PASS / 0 FAIL**; `refresh()` duas vezes **não duplica linhas**; o `.uid` do painel ficou **preservado**.
- A tag nasce viva no motor: `[TAG ROUTER] Nova tag dinâmica registrada: [AGENDA] — Fonte: AgendaSubsystem`, e é desvinculada limpa no `cleanup()`.
- **Nada disso foi visto em jogo ainda** — só headless. A seção do PIPBOY nunca foi olhada com os olhos, e a tag nunca foi emitida por ela numa conversa.

## 4. O que ficou pendente (a próxima Raven começa aqui)

1. **O clique no PIP quebra o jogo — NÃO diagnosticado.** O Criador relatou que "algumas opções do PIP Sinais" quebram. Procurado: nenhum `SCRIPT ERROR` nos 20 logs recentes; os botões (MORPH · SEGUIR · CORVO · PARAR · AMBIENTE · voz · áudio) são **antigos e têm guarda de null**; a seção nova é só texto e passou no probe. ==**Perguntar antes de mexer:** (a) qual botão? (b) o que "quebrar" significa — trava, fecha, some a tela, aparece mensagem?== **Teste decisivo proposto:** desligar `_build_tarefas(root)` no `_build_ui` (uma linha, reversível) e o Criador clicar de novo — se parar, a culpa é da seção nova; se continuar, é defeito antigo.
2. **Bug do prefixo dos modelos.** `OmniRouteConfig.AVAILABLE_MODELS` e `AIProviderConfig.FALLBACK_OMNIROUTE_CHAIN` usam **`omni/...`**, que **não existe** no catálogo (810 modelos). O certo é **`openrouter/...`**. ==Toda a cadeia de fallback do jogo é feita de nomes mortos.== **Não corrigido** (é código, mexe em mais coisa).
3. **A guarda permanente** (`tests/probe_agenda_costura.gd`) **não foi escrita** — o Criador disse "por hora podemos deixar assim".
4. **O atalho de inicialização da ponte não existe.** A `ponte_auto` morre em silêncio depois de um reboot, e **o watchdog mora dentro do próprio processo que ele vigia** — quando o processo é morto por fora, não sobra ninguém para levantá-lo.
5. **A ponte está viva com `opencode/space-bunny-free`** (opencode **Zen**). Se o PC reiniciar, ela cai.

## 5. Descobertas que valem ouro (não repetir o erro)

- **O Ink é proibido para clientes crus.** O gateway respondeu: `inkling-small:free is only available on **agentic harnesses**`. ==Por isso a ponte funciona (o opencode é agente) e o jogo **jamais** poderia — ele é cliente HTTP cru.== O plano "OFF = OmniRoute com Ink" era **impossível por contrato do provedor**, não por configuração.
- **O que funciona do cliente cru:** `auto/best-fast` e `auto/best-chat` (roteadores automáticos — a "eleição" que o Criador queria já existe, e mora no servidor).
- **O CPU não aguenta modelo local.** i5-8250U · 12 GB · **sem placa de vídeo** (Intel UHD 620). `qwen2.5:3b` em CPU: **14,2 tok/s de leitura · 4,2 de escrita** → ~125 s por fala. ==Local está fora de cogitação para o chat.==
- **"Space Bunny" existe** — mas no **opencode Zen** (`opencode/space-bunny-free`), não no catálogo do OmniRoute. Eu procurei no lugar errado primeiro.
- **O `runner.gd` varre `tests/*.gd` sem excluir `_tmp_`** — deixar probe temporário na pasta soma teste à suíte sem o Criador pedir.

## 6. Decisões tomadas (do Criador)

- **Ponte ON** = `opencode/space-bunny-free`. **Ponte OFF** = OmniRoute `auto/best-chat`.
- Dias fechados vão para o arquivo-morto; **ele** purga quando quiser.
- A conversa **escreve** a agenda (ele e ela criando e fechando notas juntos).
- O `raven_pesquisas.md` foi **restaurado** do backup; a lacuna de 20–29/09 ficou **declarada**, não escondida.

## 7. O que NÃO fazer

- **Nunca `Write` sobre módulo do palácio.** O primeiro verbo é **LER**, o segundo é **ACRESCENTAR**. ==Foi assim que o `raven_pesquisas.md` foi perdido em 2026-09-29 — ver [[raven_erros_e_bugs|o registro imunológico]].==
- **Não clicar duas vezes no VBS da ponte** — não há trava de instância única; duas pontes respondem cada fala em dobro.
- **Não rodar `--check-only` nem probe sem saber que o boot headless roda o jogo inteiro** (os subsistemas escrevem em `user://` e no palácio).

---

## Tecido (axônios do Palácio)

* **A agenda:** [[regra_da_agenda_do_dia|Regra da Agenda do Dia]] · [[moc_tarefas_do_dia|as Tarefas do Dia]] · `contextos_diversos/agenda/`
* **O registro do dia:** [[raven_diario|o Diário]] — as rodadas de 2026-09-29 contam a história inteira
* **O erro e a lição:** [[raven_erros_e_bugs|Erros e Bugs]] · [[raven_pesquisas|Pesquisas]]
* **Visão antiga (preservada):** [[agendamentos_raven|Agendamentos]] · [[agendamentos_raven_auto|Auto-avisos]]
* **Doutrina irmã:** [[regras_escrita_e_compreensao|Escrita e Compreensão]] · [[regra_do_grafo_vivo|o Grafo Vivo]]
