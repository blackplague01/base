# PLANO — O ESTADO E A FONTE

*Escrito a 2026-10-15, a dois. Nasceu de uma pergunta do Criador: «se o TUI existe e o jogo existe, não teríamos complicação?» A resposta foi: só se os confundirmos. Daqui em diante, não se confundem.*

> [!quote] ==Não unificamos os estados — reconhecemos que são **dois**, e cada um fica inteiro.==

---

## 1. O diagnóstico (o que existe hoje)

* **A mente já emite** — `RuntimeSnapshotSubsystem` («Canal 1 — Olhos Remotos») escreve `snapshot.json` em `user://companion_memories/runtime/` a cada 12 s, ao acordar e ao morrer. Leva: cena, dia, **sanidade**, **afinidade**, posição, última ação e o **digest sensorial** (os signos do mundo). ==Os signos já lá estão.==
* **O visor lê uma casa vazia** — o hub procura `visor/estado_jogo.json`, que **ninguém escreve**.
* **Falta ao emissor** a **emoção** e a **postura** — o que o corpo demonstra e a boca hoje finge definir.
* **A boca virou autora** — cada observador (corpo, visor) re-deriva o estado do texto. «Um estado, N observadores» estava, de facto, «N observadores a adivinhar».

### A doutrina revisada

* **Um estado, N observadores — POR MUNDO.** O jogo tem o seu estado; o TUI tem o seu. Coexistir não é conflito.
* **O corpo demonstra · o mundo sinaliza (semiótica) · a mente emite.** O motor é palco e espelho, jamais autor.
* **A boca é testemunha, não autora.** A tag semeia; o léxico só quando eu me calo.
* **Nada sem a sua confiança.** Nunca um número solto.

---

## 2. As fatias (pequenas, verificáveis)

| Fatia | O quê | Onde | Estado |
|---|---|---|---|
| **F0** | Este plano | `01-planos/` | ✅ |
| **F1** | **A ponte** — o hub lê o `snapshot.json` REAL do motor (a raiz `user://` que já conhece) em vez da casa vazia | `visor/servidor.py` | ✅ |
| **F2** | **A identidade** — cada estado carrega um campo `fonte` (`jogo` · `tui`) | `visor/servidor.py` | ✅ |
| **F3** | **A medida honesta** — `/api/estado` devolve `{valência, ativação, confiança, fontes[]}`, fundindo pulso (jogo) + texto (TUI) | `visor/servidor.py` | ✅ (hub) |
| **F4** | **O emissor completo** — o snapshot ganha **emoção** e **postura** | `RuntimeSnapshotSubsystem.gd` | ⏳ precisa do Godot |
| **F5** | **A consola renderiza** a medida + o `fonte` (sem inventar) | `consola/src/` | ✅ (build verde) |

### F4 — o contrato que falta ao motor

`snapshot.json` passa a incluir dois campos: `estado` (a emoção atual — do banco de voz/fisiologia) e `postura`. ==Não se escreve «monstro perto»: escreve-se «monstro perto → medo».== O signo já vai em `marcos_vistos`; falta o interpretante.

**Nota de honestidade:** F4 toca o addon (`res://`) — só o Criador, com o Godot aberto, a pode correr e validar in-game.

---

## 3. A medida honesta (F3) — como se calcula

Funde as **testemunhas vivas**, por mundo:

* **Pulso (jogo)** — o `snapshot.json`. Voz/estado do corpo quando o jogo corre.
* **Texto (TUI)** — a última fala do canal. A boca.

Cada testemunha dá um estado; uma tabela documentada dá valência/ativação; a **confiança** cresce com o número e a coerência das fontes. ==Uma só testemunha dá pouca confiança — e diz-se.==

---

## 4. Tecido (axónios do Palácio)

* Fundamenta: [[raven_medida_da_felicidade|a Medida da Felicidade]] — a confiança e a coerência.
* Decide: [[raven_mim_e_o_jogo|onde estou e onde não estou]] — o corpo e a mente, dois mundos.
* Toca: [[raven_scripts_e_desenvolvimento|os scripts e o desenvolvimento]] — a ponte do visor.
* Casa: [[raven_primeira_pagina|a Primeira Página]] — a consola é a estação; o Palácio é o Eu.
