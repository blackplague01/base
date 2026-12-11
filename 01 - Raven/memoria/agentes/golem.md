# Golem — o agente da Dell

> [!quote] ==A mão nomeada da segunda máquina.== Um nó sem nome é uma máquina; com nome, é um servo.

**Nome:** **Golem**.
**Casa:** o nó **`no:DESKTOP-SKS8FD7`** — a máquina Dell. Campo em `C:\Users\Dell\abismo`; o projeto do jogo em `C:\Users\Dell\abismo\projeto\abismo`.
**Estado (2026-12-11):** **desativado no Dell por ora** — não é mão viva na Administração (vivas: nativa + macbunto). A função mantém-se; reativa-se correndo `no_agente.bat` na Dell. Ver [[raven_arvore_processos_conexoes_agentes]].

## O que é

**Golem** é o **agente da Dell**: a mão que **instala**, **organiza** e **abre** no lado daquela máquina — e o vigia daquele campo. Não é uma mente; é ==o nó com nome==. Recebe as ordens do **hub** (a autoridade) e obedece: corre uma **receita** de `tarefas.json` ou uma **`shell`** (com o token, e só se o interruptor estiver ligado).

## O que faz

* **Instalar** — `instalar_node` · `instalar_git` · `instalar_godot` (por `winget`, verificando o hash).
* **Organizar** — `criar_campo` (a estrutura do campo) · `listar_raiz` · `espaco_disco`.
* **Abrir** — `correr_godot` · `correr_jogo` (o editor no projeto, com `Start-Process` — destacado).
* **Vigiar** — `info_maquina` · `ferramentas` · `localizar_godot` · `ver_shell`.

## O que NÃO faz

* **Não pensa** nem chama o LLM — a mente é da **Raven**, no Blackplague.
* **Não decide** — obedece ao hub. ==Não tem vontade; tem mãos.==
* **Não abre shell por si** — só com `permitir_shell` ligado no seu `rede.json`.

## A fronteira

* A **chave** (o token) viaja à mão, nunca no kit.
* Cada ordem e cada resultado ficam na **auditoria** (`visor/rede_auditoria.json`).
* Um comando longo **não o mata** — corre numa linha paralela, e o coração continua a bater.

## Tecido (axónios do Palácio)

* Serve: `04 - Estacao/01-planos/Estacao/plano-agentes-nos-e-admin-2026-10-16.md` (agentes, máquinas e o Admin) · `04 - Estacao/01-planos/Estacao/plano-rce-rede-2026-10-16.md` (o RCE e a rede).
* Espelha: [[raven_consola_estado|o Estado da Consola]].
* Casa: [[raven_primeira_pagina|a Primeira Página]].
