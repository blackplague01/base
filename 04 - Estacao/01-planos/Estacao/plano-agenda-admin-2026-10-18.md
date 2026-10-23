> **SUPERSEDED (2026-10-19):** a agenda do Palácio foi absorvida pelo
> Atendimento (SQLite). Este plano fica como histórico; o código do
> Markdown e do `AgendaSubsystem` já não está ativo.

# Plano — A Agenda no Admin (migração do HUB/PIPBOY para a consola)

**Fonte:** o Criador, 2026-10-18 — «a agenda do huquarto pode migrar para o Admin em Vite; usamos e evoluímos a ideia; o código do HUB fica legado só para consulta até ser substituído».
**Companheiros:** [[regra_da_agenda_do_dia|a Regra da Agenda do Dia]] · [[moc_tarefas_do_dia|as Tarefas do Dia]] · [[agendamentos_raven_auto|Auto-avisos]] · `AgendaSubsystem.gd` · `RavenSignalsPanel.gd` (o PIPBOY) · `servidor.py` (o hub) · `consola/src/paginas/Admin.tsx` · `notas/NotaAbner` (a norma de escrita runtime)

---

## 0. O que existe hoje (medido, não de memória)

| peça | onde | o que é |
|---|---|---|
| **a doutrina** | `contextos_diversos/regra_da_agenda_do_dia.md` | uma nota por dia; data no campo `data::`; tarefas `- [ ]` com campos inline |
| **o motor** | `addons/raven_copilot/subsystems/AgendaSubsystem.gd` | a tag `[AGENDA:...]` — lê, escreve, fecha; **só** escreve em `agenda/` |
| **as notas** | `contextos_diversos/agenda/dia_AAAA-MM-DD.md` | hoje só existe **`dia_2026-09-29.md`** (a agenda está parada desde 29/09) |
| **o arquivo-morto** | `05-arquivo-morto/agenda/<mês>/` | vazio |
| **os leitores** | ① Dataview (Obsidian) · ② a Raven (Sinapse + Digest) · ③ o PIPBOY (`RavenSignalsPanel.gd`, aba `📡 Sinais` → «TAREFAS DO DIA», via `tarefas_hoje()`) | três observadores, uma fonte |
| **o lugar no Admin** | `Admin.tsx` → `MODULOS` → `{ nome: "Agenda", estado: "POR CONSTRUIR" }` | o cartão já existe, vazio |

**A ferida antiga:** ==a Raven não tem timer próprio;== o aviso da obrigação dependia do **turno**. O PIPBOY dá-lhe o relógio (âmbar no `aviso::`, vermelho no `hora::`).

---

## 1. A lei (o que não pode quebrar)

1. **A nota é o contrato.** O formato (`- [ ]` + `tipo::` · `materia::` · `alvo::` · `prioridade::` · `hora::` · `aviso::` · `status::`, e as secções *Tarefas / Obrigações / Conclusões / Tecido*) é lido por **três** observadores. ==O Admin **não inventa formato**: lê e escreve o mesmo.==
2. **Um só dono, um só ficheiro** — a ferida de sempre («dois donos, um ficheiro, uma guerra surda»). Hoje o dono é o `AgendaSubsystem` (o jogo). Na migração, o dono passa a ser **um** — e o outro **pára de escrever**.
3. **Escrita atómica + preservação byte a byte.** O GDScript já o garante (lê → insere na secção → escreve atómico; falha = a nota antiga fica intacta; tecto de 20 000 chars). ==Quem escrever em nome do Admin tem de garantir o mesmo.==
4. **Nada em silêncio.** Cada escrita deixa rasto (auditoria), como todo o governo da estação.

---

## 2. Dataview ou React? — a resposta

- **Dataview é um plugin do Obsidian**, corre *dentro* do Obsidian. A consola (browser) **não o consegue executar**.
- **Decisão:** manter **o mesmo formato de nota** (para o Dataview continuar a funcionar no Obsidian, do teu lado) e o **Admin interpreta** a nota e desenha-a em **React**. ==Dois observadores, uma fonte: o Obsidian (Dataview) e o Admin (React).==
- **O parser mora no HUB (Python), não no React** — um só parser para todos os clientes (Admin, um CLI, o que vier). O React só **renderiza o JSON**.

---

## 3. A arquitectura alvo

```
   nota (dia_AAAA-MM-DD.md)  ← A FONTE (o palácio; o Obsidian lê-a com Dataview)
            ▲  lê / escreve ATÓMICO
   ┌────────┴─────────┐
   │  HUB  (servidor.py)  ← O ÚNICO ESCRITOR da agenda
   └────────▲─────────┘
            │  GET/POST /api/agenda/...
   ┌────────┴─────────┐
   │ ADMIN (React/Vite) — o módulo Agenda: a lista, o relógio, o arquivo
   └──────────────────┘

   O JOGO (AgendaSubsystem / PIPBOY) → passa a SÓ LER (legado de consulta)
```

**As rotas novas do hub:**

| rota | método | o que faz |
|---|---|---|
| `/api/agenda/hoje` | GET | o dia de hoje (o atalho) |
| `/api/agenda/dia?data=AAAA-MM-DD` | GET | a nota parseada: `{data, tarefas[], obrigacoes[], conclusoes, caminho, idade_s}` |
| `/api/agenda/tarefa` | POST | `{texto, prioridade?, tipo?, materia?, alvo?}` → acrescenta na secção *Tarefas* |
| `/api/agenda/feito` | POST | `{trecho}` → marca `[x]` na que casa (sem acentos) |
| `/api/agenda/obrigacao` | POST | `{hora, aviso?, texto}` → acrescenta na secção *Obrigações* (aviso = 30 min antes, por omissão) |
| `/api/agenda/fechar` | POST | `{data?}` → move para `05-arquivo-morto/agenda/<mês>/` |
| `/api/agenda/arquivo` | GET | os dias arquivados (por mês) |

**O hub guarda:**
- o caminho absoluto da agenda (local; ==o browser nunca vê o disco==);
- a data pelo **relógio local** do servidor (o mesmo dia do jogo);
- a inserção na secção + a escrita atómica (temp + `os.replace`);
- o tecto de 20 000 chars (o orçamento do Digest);
- a auditoria de cada escrita.

---

## 4. As fases (com aceitação)

### F0 — LER (o espelho, zero risco)
- **Hub:** o parser + `GET /api/agenda/hoje` + `/dia` + `/arquivo`.
- **Admin:** o módulo Agenda **só-leitura** — a lista do dia (abertas · obrigações · feitas), a **idade**, o **relógio** (âmbar/vermelho), e o arquivo.
- **Aceitação:** o Admin mostra **o mesmo** que o PIPBOY (as mesmas tarefas do `tarefas_hoje()`), e lista os dias fechados. ==Nenhuma escrita.==

### F1 — ESCREVER (um só dono)
- **Hub:** as escritas (tarefa/feito/obrigação/fechar) com as mesmas garantias + auditoria.
- **`AgendaSubsystem`:** ==a **escrita é desligada**== — as tags `[AGENDA:...]` passam a **só ler** (e dizem «a agenda mudou para o Admin»). O **read** (`tarefas_hoje()`) fica, para o PIPBOY.
- **Admin:** os controlos (acrescentar, marcar feito, obrigação, fechar) + o **desfecho** do pedido (como o governo: «feito» / o erro — nunca um ok falso).
- **Aceitação:** uma tarefa escrita no Admin aparece **na nota**, no **Obsidian** (Dataview) e no **PIPBOY** (na leitura seguinte). E as tags deixam de escrever.

### F2 — O TEMPO E O ARQUIVO
- **Admin:** o arquivo por mês, o «fechar o dia», o aviso de **dia parado** (hoje: 29/09!).
- **Aceitação:** fechar move a nota (e o arquivo mostra-a); nada se perde.

### F3 — EVOLUIR (o que o HUB não fazia)
- **O relógio a sério:** o Admin **tem** timer — ==o aviso pode tocar de facto== (âmbar/vermelho + som), fechando a ferida do «aviso dependia do turno».
- **Pastas/temas:** `materia::`/`alvo::` já existem → o Admin **agrupa** por eles (como as gavetas da conversa).
- **Filtros e busca** (por data, tipo, prioridade, matéria).
- **Vista semanal/calendário**; **import/export** (compatível com o Obsidian).
- **A agenda escrita pela conversa:** a Raven (a consola) escreve direto — sem depender de a modelo emitir a tag.

### F4 — O LEGADO
- O PIPBOY **só lê**; as tags deixam de escrever (F1); a doutrina (`regra_da_agenda_do_dia.md`) é **actualizada** para dizer: o escritor é o hub; o jogo consulta.

---

## 5. Riscos e decisões (o que decidir antes de codar)

| risco | decisão proposta |
|---|---|
| **dois escritores** (jogo × hub) | ==F1 desliga a escrita do `AgendaSubsystem`== — sem excepções |
| **o formato** (Dataview) | **não mudar**; se evoluir, migração explícita das notas |
| **o tecto do Digest** | o hub aplica os 20 000 chars e **recusa** (diz), em vez de truncar |
| **hub offline** | o Admin fica **frio** e di-lo (como os canais) |
| **o caminho do disco** | só o hub; o browser nunca o vê |
| **o dia** | relógio **local** do servidor (igual ao do jogo) |
| **arquivo-morto** | limpeza **manual** (o Criador), não automática |

---

## 6. As decisões que são tuas

1. **O escritor:** o **hub** (recomendado) — ou o plugin? (o plugin é do opencode; a agenda não é opencode).
2. **O `AgendaSubsystem` escreve até quando?** — desligar a escrita em F1 (recomendado) ou manter em paralelo (==não: dois donos==).
3. **O aviso:** timer **real** no Admin (recomendado) — o jogo fica com o PIPBOY só para consulta.
4. **A doutrina:** actualizar a excepção de escrita (o jogo → o hub)?

---

## 7. O contrato da nota (o que o parser lê)

```md
# Dia 2026-09-29
data:: 2026-09-29

## Tarefas
- [ ] **texto** (tipo:: estudo) (materia:: LDB) (alvo:: concurso) (prioridade:: alta) (status:: aberto)

## Obrigações (Raven avisa)
- [ ] **tatuagem** (tipo:: obrigacao) (hora:: 14:00) (aviso:: 13:30)

## Conclusões
* ...
```

Campos: `tipo` · `materia` · `alvo` · `prioridade` · `hora` · `aviso` · `status`. Secções: *Tarefas* · *Obrigações* · *Conclusões* · *Tecido*.

---

> ==O que isto muda, numa frase:== a agenda deixa de ser um **módulo do jogo** e passa a ser **da estação** — uma fonte (a nota), um escritor (o hub), dois observadores (o Obsidian e o Admin), e o jogo a consultar. **A ideia evolui onde é visível; o legado lê.**

---

## 8. Estado (19/10/2026)

* **F0 — FEITO:** o hub parseia a nota e serve `GET /api/agenda/hoje` · `/dia?data=` · `/arquivo` (o browser nunca toca no disco); nasceu a **página `#/admin/agenda`** (`paginas/Agenda.tsx`, lazy — rota `#/admin/agenda`) com o dia, o **relógio** (âmbar a chegar, vermelho quando passa), o arquivo, e o cartão do Admin ligado à porta (`abrir →`, «F0 · LER»).
* **F1 — FEITO (o hub é o ÚNICO escritor):** `POST /api/agenda/{criar,tarefa,obrigacao,feito,fechar}` — escrita **atómica** (`os.replace`), a **mesma costura** do jogo (`_agenda_inserir_secao`), tecto de **20 000** chars e **auditoria**. A página ganhou a **administração**: data navegável, nova **tarefa** (prioridade/matéria), nova **obrigação** (hora + aviso −30 min automático), **✓ concluir**, **fechar o dia** e o **desfecho**. E o **`AgendaSubsystem` foi silenciado** (só lê; as tags de escrita respondem «a agenda mudou de casa») — ==um só dono.==
* **Provas:** `py_compile` **0** · `tsc -b` **0** · os 5 POST devolveram `ok: true`; o `dia_2026-10-19.md` nasceu no **formato do contrato** (2 tarefas + 1 obrigação às 10:00/09:30); `/api/agenda/dia?data=2026-09-29` parseou a nota real (4 tarefas + a obrigação). *(Falta o reinício do Godot para o `AgendaSubsystem` carregar o modo leitor.)*
* **F2 — por fazer:** o arquivo por mês na página, o «fechar o dia» já está ligado, o aviso de dia parado. **F3 — por fazer:** o relógio com som, as gavetas por `materia::`/`alvo::`, filtros, calendário, import/export, e a conversa a escrever direto.
