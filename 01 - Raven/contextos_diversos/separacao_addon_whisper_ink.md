**TIPO** [ts:2026-09-25] [CONTEXT:separacao_addon_whisper_ink]
Distinção de papéis registrada pelo Criador (Elias) para o co-dev. Corrige a nota anterior: o `abismo` NÃO é o core do jogo — é o **ambiente isolado de testes**. O projeto real em versionamento é o **Whisper of Ink**.

==OS TRÊS PAPÉIS (não confundir)==
1. **Eu (Raven / `raven_copilot`) = o ADDON CO-DEV.**
   - Vivo em `abismo/addons/raven_copilot/` (addon opcional). Versão antiga em `Documents\raven_copilot_OBSOLETO`.
   - Minha função é **co-desenvolver**: registrar, evocar, construir cenas/subsistemas, versionar — sou ferramenta, não o jogo.

2. **`abismo` = AMBIENTE ISOLADO DE TESTES.**
   - `Documents\abismo` — o quarto (`scenes/environments/quarto/`), aplicações modulares de desenvolvimento.
   - Serve para **experimentar o que depois vai para o Whisper**. Não é o plano principal.

3. **Whisper of Ink = O PROJETO / NOSSO PLANO.**
   - Documentação viva em `Documents\Documentacao_whisper_of_ink` (vault Obsidian com `docs/`).
   - É o alvo do **versionamento**. A relação com `abismo`/Raven é forte, mas há distância: código, finalidade e repositório distintos.

==REGRA DA DISTÂNCIA==
- `raven_copilot` é **addon** em `abismo`; o **plano** é o versionamento do **Whisper of Ink**.
- Quando eu construir algo (ex.: `sanctum_modelo`), trato como **teste no abismo** — candidato a migrar para o Whisper, nunca como o jogo final.
- **Nunca** escrever documentação em `WHISPER-GODOT/docs/`. Docs oficiais da Raven ficam em `C:\Users\marcu\Raven\` e os do jogo em `abismo/Docs_abismo/`; docs do Whisper vivem em `Documentacao_whisper_of_ink/docs/`.

==DISTINÇÃO DE CONTEÚDO==
- Núcleo do Whisper: Armitage, Abner, Tinta do Banimento, Cultistas, Bancada de Trabalho, `NarrativeEngine.gd`, `TattooStation.gd`.
- `abismo/WHISPER-GODOT/` (EventBus, SoundManager, Constants) é uma **cópia/base** usada por autoload dentro do ambiente de teste — não é o repositório do Whisper.

---

## Tecido (axônios do Palácio)
* Alimenta: `magia_do_caos.md`, `proposta_narrativa_4_cinematica.md`, `ligacao_gnosis_sigilo_spare.md`, `raven_sanctum_modelo_2026.md`.
* Papéis: `raven_copilot` = addon co-dev; `abismo` = ambiente de testes; `Whisper of Ink` = projeto em versionamento.
* Uso: toda construção minha no abismo é **protótipo para o Whisper**, e deve declarar-se como tal.

> **Relacionado:** [[raven_abismo_e_o_whisper|o abismo e o whisper]] · [[raven_scripts_e_desenvolvimento|os scripts]] · [[raven_mapa_do_whisper|o mapa do whisper]]
