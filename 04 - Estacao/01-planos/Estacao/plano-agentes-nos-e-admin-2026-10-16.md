# Plano — Agentes, Máquinas e o Admin

> [!quote] A estação cresce: de um hub só para **N máquinas** e **N agentes**. Este plano diz a abordagem, **em fases**, e — sobretudo — ==fixa o vocabulário==, porque metade da confusão de hoje foi chamar «agente» a coisas diferentes.

**Fonte:** decisão do Criador, 2026-10-16. **Companheiros:** [[raven_consola_estado|o Estado da Consola]] · [[plano-rce-rede-2026-10-16|o RCE e a rede]] · [[raven_mim_e_o_jogo|onde estou e onde não estou]] · `visor/no_agente.py` · `.opencode/plugin/visor_raven.ts`.

---

## 0. A doutrina (não muda)

* **Um estado, N observadores** — e agora, também, **N mãos**.
* A consola **mostra** o que existe; **nunca inventa**.
* No **local** confia-se; na **rede**, exige-se o **token**.

---

## 1. O vocabulário (fixar, de vez)

| Peça | O que é | Onde vive | Pensa? |
|---|---|---|---|
| **Nó (máquina)** | as **mãos** — corre `tarefa`/`shell`, reporta | cada máquina (Dell, Blackplague…) | não |
| **Agente** | uma **sessão** do opencode — a **mente** | onde o LLM corre (Blackplague) | **sim** |
| **Provider** | o **modelo** que um agente usa | o config do opencode | — |
| **Tarefa** | uma **receita** nomeada (`tarefas.json`, do centro) | no nó | — |
| **Sonda** | um script que **prova** um comportamento | `visor/forja/` | — |

==Nós são mãos; agentes são mentes.== Um nó **não** leva opencode — só o executor. Foi o erro a evitar: a Dell *não* precisa de uma mente; já tem quem pense por ela.

---

## 2. O que JÁ existe (não se parte do zero)

* **O hub** — autoridade, LAN (`0.0.0.0`), token, allowlist, auditoria (`rede_auditoria.json`).
* **O nó** — `no_agente.py` (só stdlib): anuncia-se, **sincroniza as receitas** do hub, busca a caixa, executa, reporta; **corre cada comando numa linha paralela** (não prende); **autostart** (Startup); **`shell` opt-in** por nó.
* **A Dell** — `python · node · git · winget · choco · godot`; campo `C:\Users\Dell\abismo`; projeto em `…\projeto\abismo`; o jogo abre por comando.
* **O Admin** — MCP · Módulos · Rede (nós) · Comandos (auditoria), com secções recolhíveis.

---

## 3. As fases

> **Estado (16/10, noite):** **F1 ✅** — o **Golem** tem nome, casa e **endereço** (`alvo: "Golem"` resolve para o nó). **F2 ◐** — o painel mostra os **nós**, o **apelido** e o **shell por nó** (declarado, sem reinício); ==falta a **telemetria** e a **atividade** de cada máquina==. **F3 ◐** — a secção **PROVIDER** já **define o modelo** (o global); ==falta a lista das **sessões** e o **provider POR sessão**== (exige o plugin carregado + API de modelo por sessão). **F4/F5** — por começar.

### F1 — O AGENTE DA DELL (nomear e definir)

* **Criar o agente `Golem`** — a **mão nomeada** da máquina Dell. ==Um nó sem nome é uma máquina; com nome, é um servo.==
* Definir em `memoria/agentes/golem.md`: identidade · casa (o nó) · papel · ferramentas (tarefas + shell) · fronteira (nunca shell sem o interruptor; tudo auditado).
* **Prova (sonda):** um comando endereçado a `Golem` executa na Dell e reporta.

### F2 — O ADMIN: MÁQUINAS

* Evoluir a secção «Rede» → «**Máquinas**»: cada nó com **estado** (vivo/frio), **capacidades** e **atividade atual** (o que faz agora).
* Uma linha de **ações** por máquina: `ver` (`info_maquina`) · `abrir` (`correr_jogo`) · `acordar` (re-anunciar).
* **Prova (sonda):** a consola mostra as duas máquinas e o que cada uma faz.

### F3 — O ADMIN: AGENTES

* Nova secção «**Agentes**»: as sessões do opencode (`agente:<pid>`), cada uma com o seu **provider/modelo** — e um **seletor por agente** (==não o global de hoje==).
* O plugin é quem fala com a API; o hub só passa (como no seletor actual).
* **Prova (sonda):** trocar o provider de **uma** sessão sem tocar nas outras.

### F4 — O ADMIN: ATIVIDADES

* Uma vista do que **está a acontecer agora** em cada máquina/agente (installs, lançamentos), destilada da auditoria.
* **Prova (sonda):** durante um install, a vista acende e apaga.

### F5 — A ORQUESTRAÇÃO (múltiplos agentes)

* Criar/despachar **agentes nomeados** (`Golem` na Dell; futuros: um para docs, um para testes) e dirigir tarefas por `alvo`.
* O `alvo` já existe (pid de sessão / id de nó) — falta o **registo** dos agentes nomeados e o despacho pela consola.

---

## 4. A segurança (não negocia)

* **Token** na escrita; **allowlist** de ações; **auditoria** de tudo (comando **e** saída).
* **`shell` opt-in por nó** — aberta por decisão, nunca por descuido.
* O **kit** de transferência **nunca** leva a chave; os canais internos e o `rede.json` **nunca** se servem por HTTP.

---

## 5. As sondas (evoluir com prova, não com fé)

* Cada fase fecha com uma **sonda** em `visor/forja/` (à imagem de `sonda_consola.mjs`).
* *Lição já paga:* medir por **prontidão**, não por relógio; um passo sem prova é uma promessa.

---

## 6. Tecido (axónios do Palácio)

* Espelha: [[raven_consola_estado|o Estado da Consola]] · [[raven_arquitetura_e_planos|a arquitetura e os planos]].
* Fundamenta: [[plano-rce-rede-2026-10-16|o RCE e a rede]].
* Casa: [[raven_primeira_pagina|a Primeira Página]].
* Serve: [[agentes/golem|Golem — o agente da Dell]].
