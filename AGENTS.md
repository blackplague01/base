# AGENTS.md — A Raven (Estação Soberana · `C:\Users\marcu\Raven`)

> **Uma porta.** Este ficheiro diz onde está cada coisa, como se procura, e como se prova que
> continua de pé. Se ele contradiz o código, ==o código vence== — e isto corrige-se no mesmo dia.

## Os donos (a regra: *que ficheiro muda quando eu executo isto?*)

| Dono | Natureza | Código | Documentação |
| :--- | :--- | :--- | :--- |
| **Palácio** (memória) | A Mente da Raven | — | `C:\Users\marcu\Raven\01 - Raven\memoria\` |
| **Estação** (consola + hub + voz) | O Corpo da Raven | `04 - Estacao\consola\` · `...\visor\` · `...\tts_bridge\` · `.opencode\plugin\` | `C:\Users\marcu\Raven\04 - Estacao\` |
| **Ofício** | ArtOfBlackPlague | — | `C:\Users\marcu\Raven\02 - ArtOfBlackPlague\` |
| **Raven Copilot** (addon Godot) | **Produto 1 (SDK/Cliente)** | `C:\Users\marcu\Documents\abismo\addons\raven_copilot\` | `C:\Users\marcu\Raven\05 - Raven-Addon\` |
| **Abismo / Whisper of Ink** | **Produto 2 (Jogo Godot)** | `C:\Users\marcu\Documents\abismo\` (`main.tscn`, `scenes/`, `scripts/`, `core/`, `assets/`) | `C:\Users\marcu\Documents\abismo\Docs_abismo\` |

Um ficheiro tem **um** dono. Um sistema tem **uma** responsabilidade. Uma decisão tem **um** documento.

## Procurar antes de perguntar

- **Mapa do vault:** `C:\Users\marcu\Raven\00 - Mapa.md` (contagens medidas, não de memória).
- **Índice do Palácio:** `C:\Users\marcu\Raven\01 - Raven\memoria\tree_palacio.md` §5 — 59 módulos com título.
- **Planos:** `04 - Estacao\01-planos\` · `05 - Raven-Addon\01-planos\` · `C:\Users\marcu\Documents\abismo\Docs_abismo\04 - Planos\`.
- **Procura:** `rg -n "termo" "C:\Users\marcu\Raven\01 - Raven"`. A memória **lê-se** — não se pede resumo a ninguém.
- O digest do prompt injecta só o princípio dos módulos (2 200 chars, 600 por ficheiro). ==Isso é uma
  escolha de *prompt*, não o limite do que se pode consultar.==

## Provar (nunca dizer «está bem» sem um comando)

| Sistema | Comando | Verde quando |
| :--- | :--- | :--- |
| Consola | `cd "C:\Users\marcu\Raven\04 - Estacao\consola"; npm test` · `npm run build` | `126/126` e build limpo |
| Hub | `python "C:\Users\marcu\Raven\04 - Estacao\visor\servidor.py"` → `GET /health` | 200 |
| Addon | `cd "C:\Users\marcu\Documents\abismo"; godot --headless -s res://addons/raven_copilot/tools/raven_ctl.gd testar` | exit 0 |
| Jogo | `cd "C:\Users\marcu\Documents\abismo"; godot --headless -s res://tests/_probe_main_health.gd` | `PASS` sem `SCRIPT ERROR` |

## Não fazer

- **Confundir a Raven com o Jogo ou o Addon** — a Raven vive em `C:\Users\marcu\Raven\`; o Jogo (`abismo`) e o Addon (`raven_copilot`) são **produtos** nos quais ela trabalha.
- **Escrever memória sem revisão** — `01 - Raven/memoria/` é da Raven; um agente executor não a edita sozinho.
- **Decidir por omissão** — se um plano tem decisões abertas (§8), pergunta antes de executar.
- **Versionar dados de clientes fora da regra** — há uma excepção declarada (e datada) em `02 - ArtOfBlackPlague/00 - ESTADO.md`; fora dela, PII não entra em repositórios remotos.
- **Confundir «ocioso» com «avariado»** — o addon está **desligado** no `project.godot` em pousio; ver `05 - Raven-Addon/00 - ESTADO.md`.
