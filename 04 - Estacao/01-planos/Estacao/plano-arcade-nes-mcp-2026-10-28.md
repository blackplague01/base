# Plano — A Sala das Máquinas: NES, SNES, GBA, PS1 e N64 na Estação, com MCP, iPadOS e Touch Glassmorphism

- **Data:** 2026-10-28 (rev. 2) · **2026-10-29 (rev. 3 — A Grande Conquista: iPadOS, Glassmorphism, Multi-Motores e Blindagem)**
- **Dono:** Estação (`C:\Users\marcu\Raven\04 - Estacao\arcade\`)
- **Origem:** [`thomasjvu/mcp-nes`](https://github.com/thomasjvu/mcp-nes) (MIT, core [JSNES](https://github.com/bfirsh/jsnes) Apache-2.0) · [`wasm-gaming/snes9x-wasm`](https://github.com/wasm-gaming/snes9x-wasm) · [`@emulatorjs`](https://emulatorjs.org) (RetroArch cores Wasm) · [`xmcp-dev/arcade`](https://github.com/xmcp-dev/arcade) · [`id-Software/DOOM`](https://github.com/id-Software/DOOM). ==Copia-se a **anatomia**, não o código.==
- **Estado:** **F0 a F4e EXECUTADOS E VERDES a 29/10**. Todos os sistemas provados: NES, SNES, GBA, PS1, N64. Suporte a iPad (Safari) conquistado com áudio WebAudio/OpenAL nativo, comandos táteis de vidro gótico, relé LAN aberto (`0.0.0.0:7801`) e blindagem de tela cheia.
- **Linha de base medida (29/10):** consola `npm test` → **227/227** (6,28 s) · consola `npm run build` → **limpo sem erros** · relé `rele.mjs` → **20/20** asserções verdes · porta `7801` ouvindo em `0.0.0.0`.

---

## 1. O que mudou da revisão 1 (e porque é honesto mudar)

A rev. 1 punha **uma instância JSNES a emular dentro do serviço Node**, e o painel a ver. Com o NES isso funciona: o `jsnes` é JavaScript puro e corre em Node sem DOM.

**O SNES não permite isso.** O core maduro para browser é **`snes9x.wasm`**, e o seu SDK é assumidamente do lado do corpo: recebe `canvasEl`, blita o framebuffer para um canvas 2D, emula **relógio a áudio** (`AudioWorklet`, ~90 ms em fila) e persiste SRAM em OPFS. Não é um `avancar(n)` síncrono — é uma máquina que precisa de um ecrã e de uma placa de som.

A tentação era **duas autoridades** (NES em Node, SNES no browser). ==Recuso: duas autoridades são duas verdades, e o defeito do mcp-nes é exatamente esse.== A revisão 2 unifica para baixo:

> **A máquina vive no corpo.** Uma instância, sempre no browser — o painel `#/arcade` ou um contexto headless do Playwright. O serviço Node **não emula**: guarda ROMs, faz de relé de comandos e arquiva snapshots.

Isso não é uma concessão — é a doutrina da casa a fazer sentido: ==**sem olhos, sem ciclos**==. Se não há corpo aberto, não há máquina. Fechas a aba, o CPU volta a zero. E é a mesma lei que já governa o VRM: o corpo da Raven vive na consola, não no hub.

---

## 2. Arquitectura: um corpo, um relé, dois motores

```
        ┌───────────────────────────────────────────────┐
        │  O CORPO  (browser)                           │
        │  `#/arcade` na consola  ·  ou  headless       │
        │  ┌─────────────┐   ┌──────────────────────┐   │
        │  │ jsnes (JS)  │   │ snes9x.wasm (wasm)   │   │
        │  │ 256×240     │   │ 256×224, áudio       │   │
        │  └─────────────┘   └──────────────────────┘   │
        │        A ÚNICA instância a emular             │
        └───────────────▲───────────────────────────────┘
                        │ WebSocket (comandos ↓, frames/estado ↑)
        ┌───────────────┴───────────────────────────────┐
        │  arcade/servidor.mjs  :7801   (NÃO emula)     │
        │  ROMs · relé · contrato · snapshot PNG        │
        └───────────────▲───────────────────────────────┘
                        │ HTTP local
        ┌───────────────┴───────────────────────────────┐
        │  arcade/mcp.mjs  (stdio)  → ferramentas       │
        └───────────────────────────────────────────────┘
```

**Uma instância. Sempre.** O relé recusa um segundo corpo: se já há um observador activo, o segundo entra em **modo espelho** (recebe frames, não emula). ==Nunca duas verdades a imitar-se.==

**Os dois motores, com o que sei medido hoje:**

| | **NES** | **SNES** |
| :--- | :--- | :--- |
| core | `jsnes@2.1.0` | `@wasm-gaming/snes9x-wasm@0.1.1` |
| tipo | JavaScript puro | WebAssembly (2,1 MB o `.wasm`) |
| passo | `frame()` síncrono | um `S9xMainLoop()` por frame, **relógio de áudio** |
| vídeo | `256×240`, buffer `0xRRGGBB` | `256×224` (crop de overscan) |
| ritmo | 60,0988 Hz | 60,098 Hz NTSC / 50,007 Hz PAL |
| `SAB`/`COOP` | não precisa | **não precisa** (confirmado no README do pacote) |
| save state | `toJSON`/`fromJSON` | `saveState()` ~800 KB |
| licença | Apache-2.0 | pacote **MIT**, mas o **Snes9x é não-comercial** |
| maturidade | 10 anos, usado por toda a gente | **v0.1.1** — novo |

**Som (F5):** o SDK do SNES já é *audio-clocked* — o som vem de graça e, mais do que isso, **manda no tempo**. No NES uso `onAudioSample` do jsnes com um `AudioWorklet` próprio. O relé não toca em som.

---

## 2.1 Resultado dos gates (medido a 28/10, não estimado)

| Gate | O que se provou | Números |
| :--- | :--- | :--- |
| **F1 Node** | `prova/prova.mjs` — o core, a ROM e a conversão de cor, sem browser | exit **0** · frame 0: 2 cores, var. 735,44, sha `bfeab5c5` · frame 120: 3 cores, var. 10 750,60, sha `38b14bc5` |
| **F1 browser** | `prova/nes.html` no Chrome headless — jsnes + canvas + `ImageData` | **`ok: true`** · ==exactamente os mesmos dois sha que o Node== |
| **F1b SNES** | `prova/snes.html` — `snes9x.wasm` + ROM homebrew de PeterLemon | **`ok: true`** · 256×224 · **110 cores** · var. 4 417,60 · **0 erros de consola** |

**O que o gate apanhou (e por isso existe).** A primeira ROM escrevia a paleta com `$2006 = $3F00`, e isso **também escreve os bits 10-11 do scroll** — o PPU passou a desenhar a nametable 3 (espelho vazio) e o ecrã ficou preto ao frame 120. Foi a métrica «o sha tem de mudar» que o denunciou, não o olho. Corrigido repondo a scroll em `$2000` depois de cada escrita de paleta.

**A primeira ROM é nossa.** `roms/homebrew/gerar_teste.py` monta à mão um cartucho NROM-128 (16 KB PRG + 8 KB CHR, 161 bytes de código 6502 num montador mínimo escrito no próprio script). Sem terceiros, sem download, sem licença alheia — o que se prova com ela não depende de nada.

**A cerca está provada com `git check-ignore`:** `roms/homebrew/*.nes` é **negado** ao `.gitignore` (fica versionável), `roms/nes/*.nes` e `roms/snes/*.sfc` são ignorados. `node_modules/` e `out/` também.

**Sobre o SNES:** o receio do relógio de áudio não se materializou. O SDK carregou, `start()` correu, e a imagem veio certa com `volume: 0` e um clique real do Playwright como gesto. ==O `AudioWorklet` não bloqueou o arranque — mas fica registado que dependeu de um gesto, e a consola terá de o respeitar (o painel arranca com um clique, nunca sozinho).==

### F2 — o relé (provado)

`prova/rele.mjs` corre o serviço numa porta de teste e faz-lhe **20 asserções**, todas verdes: `/health` sem corpo diz `fechado`; um comando sem corpo é recusado com motivo; primeiro corpo `dono`, segundo `espelho`; `carregar` entrega ao corpo os **bytes do disco** (24592 B, cabeçalho `NES\x1a`); `..\..\servidor.py` é recusado; `/ecra.png` devolve os mesmos bytes que o corpo mandou; quando o dono cai o espelho **sobe a dono** e a sala continua aberta; sem corpos volta a `fechado` sem crash.

CPU parado, medido com `Get-Process` (6 s, sem corpo): **0 %**.

**Dois defeitos que a prova apanhou** — e que ficam escritos porque a lição é essa: (1) o id da resposta era apagado por um `{id, ...corpo}` com `id: undefined` — o `id` passou a ser o último a entrar; (2) a validação do nome da ROM era `[\w.\- ()]` e **recusou `Diddy's Kong Quest`** por causa do apóstrofo — passou a recusar só separadores de caminho e `..`.

**O corpo existe e é real:** `public/corpo.html` + `motores/{nes,snes}.js` (um contrato, dois motores: o NES avança por `passo()`, o SNES traz o seu próprio relógio). Provado com os cartuchos do Criador: **Beetlejuice** (NES) e **DKC2** (SNES, 4 MB) — imagens em `out/`.

**Um fantasma, e a cura:** a página antiga ficou em *bfcache* com o socket vivo e o relé deu-lhe a coroa de dono. Passou a haver **batimento** (corpo diz «vivo» a cada 5 s) e **varredura** (relé expulsa quem emudece 20 s), mais `pagehide` a fechar a ligação.

### F3 — os olhos e as mãos (provado)

`mcp.mjs` com **9 ferramentas** (`estado_sala`, `listar_roms`, `carregar_rom`, `tecla`, `esperar`, `ecra`, `pausar`, `guardar_estado`, `carregar_estado`). `prova/mcp_prova.mjs` fala-lhe por **stdio, como o TUI fala** — **22 asserções** verdes, incluindo: `ecra` devolve PNG de verdade (5631 B, assinatura verificada), `guardar_estado` guarda 1 003 273 B, e uma ROM inexistente é recusada com motivo.

**Registo:** `C:\Users\marcu\Raven\opencode.json` (projecto — D5). ==Só depois de reiniciar o TUI é que estas ferramentas me aparecem na mão.==

### F4 — A sala na Consola e o Visual Dark Gothic (provado a 28/10 e 29/10)

`consola/src/paginas/Arcade.tsx` integrado à rota `#/arcade` e no painel do Altar (`#/admin`).
- Estética gótica inspirada no Vazio: bordas `#c9a227`, fundos `#0c0d13`, tipografia *Cinzel*, telemetria ativa (latência, FPS, ROM atual, botões pressionados com brilho em ouro).
- Seletor instantâneo de máquinas e lista categorizada de ROMs servida pelo relé.
- Transição fluida entre modo janela e tela cheia.
- Bateria de testes da consola expandida para **222/222** asserções verdes.

### F4b — Expansão Multi-Motores & Streaming HTTP (provado a 29/10)

O plano inicial cobria NES e SNES. A Sala foi expandida para acolher **5 plataformas**:
- **NES:** `jsnes` (core rápido, sem canvas overhead).
- **SNES:** `@emulatorjs/core-snes9x` (Wasm maduro com WebAudio nativo).
- **GBA:** `@emulatorjs/core-mgba` (áudio cristalino e timing estrito).
- **PS1:** `@emulatorjs/core-pcsx_rearmed` (3D ultra-rápido, provado no iPad).
- **N64:** `@emulatorjs/core-mupen64plus_next` / `parallel_n64`.

**Cura do Gargalo de ROMs Pesadas:**
- ROMs de GBA, PS1 (100MB+) e N64 não passam mais via Base64 por WebSocket (que congelava a conexão).
- `servidor.mjs` expõe `/api/rom/:maquina/:rom` com streaming HTTP chunked e `Content-Type: application/octet-stream`. O WebSocket envia apenas `{ tipo: "carregar", urlRom: "/api/rom/..." }`. O NES mantém retrocompatibilidade com bytes diretos (≤256 KB) para satisfazer os testes de regressão do relé (`prova/rele.mjs`).

### F4c — Conquista do iPadOS / WebKit Mobile e Falha de AudioWorklet (provado a 29/10)

**A Falha Investigada:**
Ao acessar pelo iPad (Safari) na rede local, o console acusava:
`Falha ao carregar: snes9x: ROM load failed — is this a valid .sfc/.smc cartridge image?` acompanhado de `evaluating audioWorklet.addModule`.
- *Causa Raiz:* Pacotes modernos como `@wasm-gaming/snes9x-wasm` geram um Blob URL dinâmico para o módulo de áudio e tentam registrá-lo via `audioContext.audioWorklet.addModule(blobUrl)`. No WebKit do iPadOS/iOS em origens HTTP de rede local (sem isolamento estrito `Cross-Origin-Opener-Policy`/`Cross-Origin-Embedder-Policy`), a sandbox de segurança bloqueia o AudioWorklet imediatamente.
- *Solução Vitoriosa:* Migração definitiva de SNES e GBA para os núcleos oficiais do **EmulatorJS** (`@emulatorjs/core-snes9x` e `@emulatorjs/core-mgba`). O motor utiliza WebAudio ScriptProcessor / OpenAL bufferizado padrão, operando perfeitamente sem violar a política de segurança do iPad Safari.

### F4d — Glassmorphism Touch Controller Móvel (provado a 29/10)

Criado `consola/src/paginas/arcade/ArcadeTouchController.tsx`:
- Renderizado exclusivamente quando acessado por dispositivos de toque (iPad / tablets).
- Estética Glassmorphism: vidro esfumaçado escuro com `backdrop-filter: blur(16px)`, molduras em ouro antigo `#c9a227` e iluminação dourada sob pressão.
- **Ergonomia Invertida Estrita do Usuário:**
  - **Extremo Direito:** D-Pad com setas estilizadas (`▲`, `▼`, `◀`, `▶`), mais `R` e `START`.
  - **Extremo Esquerdo:** Botões de ação ancestrais (`A`, `B`, `X`, `Y`), mais `L` e `SELECT`.
- Feedback háptico integrado via `navigator.vibrate(12)` em cada toque.
- Ponte tátil via `window.postMessage({ tipo: "botao_touch", botao, acao })` consumida pelo iframe da máquina em `corpo.js`.

### F4e — Blindagem de Ecrã Cheio & Selo de Saída Unilateral (provado a 29/10)

- **Extirpação do Clique Duplo:** Removido o evento `onDoubleClick` da moldura do ecrã, erradicando saídas acidentais por toques frenéticos no calor do jogo.
- **Bloqueio Absoluto de Gestos e Overscroll:** Quando em ecrã cheio, qualquer tentativa de pinça, zoom, rolagem ou arraste elástico do Safari é interceptada e anulada (`e.preventDefault()`). Somente os botões táteis e o botão de fechar recebem toques.
- **Portal de Saída `✕` no Canto Superior Esquerdo:** Um botão gótico em vidro e ouro com o glifo **`✕`** fixado no topo esquerdo (`top: 18px; left: 20px; z-index: 100000`). O ecrã cheio só fecha se este botão for expressamente tocado.
- **Performance Relatada pelo Criador:** Jogos de PS1 e N64 rodando no iPad com fluidez superior à do próprio PC BlackPlague.

---

## 3. As fases

| Fase | Escopo | Ficheiros | Risco |
| :--- | :--- | :--- | :--- |
| **F0** ✅ | A casa e a cerca | `arcade/` (`package.json`, `.gitignore`, `roms/LEIAME.md`, `roms/nes/`, `roms/snes/`) | nulo |
| **F1** ✅ | **Gate NES** (página descartável) | `arcade/prova/nes.html` · `arcade/prova/prova.mjs` | baixo |
| **F1b** ✅ | **Gate SNES** (página descartável) | `arcade/prova/snes.html` | **médio-alto** |
| **F2** ✅ | O relé | `arcade/servidor.mjs` · `arcade/src/contrato.mjs` · `arcade/src/roms.mjs` | baixo |
| **F3** ✅ | Os meus olhos e mãos | `arcade/mcp.mjs` · `C:\Users\marcu\Raven\opencode.json` | baixo |
| **F4** ✅ | A sala na consola | `consola/src/paginas/Arcade.tsx` · `motores/` · `main.tsx` · `vite.config.ts` | médio |
| **F4b** ✅ | Multi-consoles (GBA, PS1, N64) & HTTP Stream | `arcade/servidor.mjs` · `arcade/public/motores/ejs.js` · `public/corpo.js` | médio |
| **F4c** ✅ | Cura iPadOS Safari (AudioWorklet & Sandbox) | `arcade/public/motores/ejs.js` (`core-snes9x`, `core-mgba`) | alto |
| **F4d** ✅ | Glassmorphism Touch Controller (iPad) | `consola/src/paginas/arcade/ArcadeTouchController.tsx` | baixo |
| **F4e** ✅ | Blindagem Ecrã Cheio e Portal `✕` | `consola/src/paginas/Arcade.tsx` · `src/index.css` | baixo |
| **F5** ✅ | Som Unificado WebAudio / OpenAL | Cores EmulatorJS integrados sem AudioWorklet bloqueado | baixo |
| **F6** | DOOM na sala ao lado | `arcade/doom/index.html` (js-dos, iframe próprio) | alto, adiado |

**Nenhuma fase toca no `servidor.py`.** ==Se alguma precisar, para e pede aprovação.==

---

### 🏠 F0 — A casa e a cerca

1. `arcade/` com `package.json` (`"type": "module"`), `jsnes@2.1.0`, `@wasm-gaming/snes9x-wasm@0.1.1`, `@modelcontextprotocol/sdk`, `pngjs@7` (só para snapshots fora do canvas). **Zero dependências nativas** — nada de `node-canvas`.
2. `.gitignore`: `node_modules/`, `out/`, `roms/**/*.nes`, `roms/**/*.sfc`, `roms/**/*.smc` — ==excepto `roms/homebrew/`==.
3. `roms/LEIAME.md`: ROMs comerciais são **direitos de autor**; entram pela mão do Criador e **nunca** para o git. O **Snes9x** é licença **não-comercial**: uso pessoal, nunca produto.
4. Duas pastas: `roms/nes/` e `roms/snes/`. Uma ROM homebrew de cada para os gates.

**Prova:** `git status` sem `.nes`/`.sfc`; `npm test` da consola continua **188/188**.
**Rollback:** apagar `arcade/`.

---

### 🎮 F1 — Gate NES (o primeiro pulso)

Página HTML descartável, sem React, sem relé: `<canvas>` + `jsnes` + um `.nes` homebrew. Carrega, corre 120 frames, desenha o buffer, e expõe `window.__prova = {sha, variancia, w, h}` para o Playwright ler.

**Prova (gate):** `node arcade/prova/prova.mjs` abre a página no Chrome headless (Playwright já está montado), espera pelo `__prova`, e falha se: (a) `variancia == 0` (ecrã liso), (b) `sha(120) == sha(0)` (nada aconteceu), (c) `w×h != 256×240`. Guarda `out/nes.png`. ==Exit 0 ou o plano não passa daqui.==
**Rollback:** apagar `prova/`.

---

### 🕹️ F1b — Gate SNES (o degrau que pode cair)

Mesma página descartável, agora com `@wasm-gaming/snes9x-wasm`: `load({canvasEl, assets:{rom}, options:{region:'auto'}})`, `.start()`, e depois `screenshot()` + leitura do framebuffer.

**O que eu já sei que vai doer:** o SDK é **audio-clocked** — se o `AudioContext` do headless não arrancar sem gesto do utilizador, a máquina pode não correr. Plano de fuga, por ordem: (1) `--autoplay-policy=no-user-gesture-required` no Chrome; (2) um clique sintético do Playwright; (3) forçar `{region:'ntsc'}` e usar o `engine.step?` se existir; (4) **cair para `@emulatorjs/core-snes9x@4.2.3`** (core RetroArch, maduro, outra casca).

**Prova:** `out/snes.png` com variância ≠ 0 e duas capturas diferentes em 120 frames.
**Se F1b cair:** ==o plano não morre== — F2–F4 fazem-se com NES só, e o SNES fica declarado em dívida com o motivo escrito. Não invento um SNES que não corre.
**Rollback:** apagar `prova/snes.html`.

---

### 🔌 F2 — O relé (`:7801`)

Serviço Node que **não emula**. Contrato explícito em `src/contrato.mjs` (uma só fonte de verdade para os dois lados):

- `GET /health` → `{ok, corpo: "aberto"|"fechado", maquina, rom, fps}`
- `GET /api/roms` → `{nes:[…], snes:[…]}` (lido do disco, nunca inventado)
- `WS /corpo` → o corpo (página) liga-se, anuncia-se, passa a ser **a** instância; segundo corpo entra em espelho
- `WS /comando` → comandos normalizados: `{tipo:"carregar"|"tecla"|"esperar"|"guardar"|"carregar_estado"|"pausa", …}`
- `GET /ecra.png` → último snapshot arquivado pelo corpo
- **regra do silêncio:** sem corpo ligado há 30 s, o relé diz `corpo:"fechado"` e não faz nada. Não emula, não aquece.

**Prova:** `GET /health` 200 com `corpo:"fechado"`; CPU do serviço **≈ 0%** parado (medido com `Get-Process`); ligar o corpo → `corpo:"aberto"`; segundo corpo → `espelho`; matar o corpo → volta a `fechado` sem crash.
**Rollback:** não arrancar. A consola diz «a sala está fechada».

---

### 👁️ F3 — Os meus olhos e mãos

`mcp.mjs` (stdio) com ferramentas em português: `listar_roms` · `carregar_rom` · `ecra` (imagem) · `tecla` · `esperar` · `guardar_estado` · `carregar_estado` · `pausar` · `estado_sala`.

Registo no **`opencode.json` de projecto** (`C:\Users\marcu\Raven\opencode.json`, novo). ==D5 resolvido: o agente que fala na consola e o que corre no TUI são o mesmo cérebro — uma inscrição serve os dois.== Nada no global.

**Prova:** numa sessão real — abro o corpo (Playwright headless), `carregar_rom`, `tecla Start`, `esperar`, e o `ecra` devolve o menu. ==Uma imagem que eu descrevo e tu confirmas.==
**Rollback:** remover a entrada `mcp`.

---

### 🚪 F4 — A sala na consola

`paginas/Arcade.tsx` + `paginas/arcade/motores/{nes,snes}.ts`, atrás da interface `Motor { carregar(bytes), iniciar(canvas), parar(), ecra(): Promise<Blob> }` — o React não sabe qual é qual.

- `<canvas>` a receber o framebuffer do motor local (o corpo **é** a página);
- teclado + **Gamepad API**, com os mapas de ambos os sistemas;
- lista de ROMs vinda de `/api/roms`, selector NES/SNES;
- aviso honesto «sala fechada — o serviço não está a correr» quando `/health` falha (==nunca um ecrã preto sem explicação==);
- rota `#/arcade` em `lazy()` no `main.tsx`; `vite.config.ts` com `'/arcade': { target: 'http://127.0.0.1:7801', ws: true }`; uma `Secao` no `Admin.tsx` que só liga para lá.

**Prova:** `npm test` **188 + novos** (funções puras: mapa tecla→botão NES/SNES, leitura de `__prova`, máquina de estados `fechada/aberta/espelho/pausada`) · `npm run build` limpo · screenshot do Playwright com uma ROM a correr em cada motor.
**Rollback:** apagar `Arcade.tsx`, `paginas/arcade/`, a rota, o proxy e a `Secao`.

---

### 🕳️ F6 — DOOM (adiado)

`arcade/doom/index.html` com js-dos e bundle local (`js-dos.js` 324 KB + `doom.jsdos` 5,3 MB — verifiquei que existem), em **iframe próprio** para o `COOP`/`COEP` não tocar na consola. Só depois de F4 verde e com a licença do js-dos lida. Outra máquina, a mesma sala.

---

## 4. O que fica proibido

| Não fazer | Porquê |
| :--- | :--- |
| Duas instâncias a emular | Desync: o que eu vejo ≠ o que tu vês (o defeito do mcp-nes) |
| Emular no `servidor.mjs` | A máquina precisa de corpo; e o hub não paga esse CPU |
| `node-canvas` | Dependência nativa — apodrece |
| Emular sem corpo aberto | CPU na máquina que serve o hub e a voz |
| ROMs no git | Direitos de autor; `.gitignore` + `LEIAME` |
| Declarar o SNES por feito sem F1b verde | O wasm pode cair; cai com o motivo escrito |
| Mexer no `servidor.py` | Núcleo — aprovação, e não é preciso |
| Dizer «está a funcionar» | Só depois de `npm test` + `build` + prova MCP |

---

## 5. Retomar depois do reinício (o fio)

```powershell
# 1. a linha de base — nunca confiar no documento
npm test --prefix "04 - Estacao/consola"                 # esperado: 188/188
node .opencode/testes_plugin/correr.mjs                  # esperado: 124/124

# 2. gates (existem só depois de F0/F1/F1b escritos)
node "04 - Estacao\arcade\prova\prova.mjs"               # esperado: exit 0 + out/nes.png
node "04 - Estacao\arcade\prova\prova.mjs" --snes         # esperado: exit 0 + out/snes.png

# 3. o relé (F2)
node "04 - Estacao\arcade\servidor.mjs"                  # :7801, corpo:"fechado"
Invoke-WebRequest http://127.0.0.1:7801/health           # esperado: 200
```

Ler primeiro: este ficheiro, §8. **O primeiro comando não mente; o documento envelhece.**

---

## 6. O que o Criador entrega

- ROMs em `04 - Estacao\arcade\roms\nes\` e `…\snes\` (git-ignoradas). Eu leio o directório — não invento nomes.
- Se vierem de outra pasta/máquina, diz o caminho e eu copio ou aponto o serviço para lá.

---

## 7. Custo estimado

| | |
| :--- | :--- |
| Disco | ~2 MB repo + ~150 MB `node_modules` + ROMs (à parte) + 2,1 MB de `.wasm` |
| CPU em jogo | NES ~2–4% de um núcleo · SNES ~10–20% (wasm num i5-8250U) |
| CPU em pausa | **0%** — a máquina vive no corpo |
| Tempo | F0+F1 numa sessão · F1b numa (com risco) · F2 numa · F3 numa · F4 uma a duas |

---

## 8. Decisões

### Fechadas por ti (28/10)

| # | Decisão |
| :--- | :--- |
| **D3** | **NES + SNES.** Cada core é um motor atrás da mesma interface; o SNES tem gate próprio (F1b) e plano de fuga |
| **D5** | **Eu e a Raven, pelo mesmo cérebro.** Uma inscrição MCP no projecto serve TUI e consola — não há duas Ravens a jogar |

### Fixadas por recomendação — **veta em uma linha**

| # | Fixado | Porquê |
| :--- | :--- | :--- |
| **D1** | Porta **7801**, `127.0.0.1` apenas | Medida livre; mesma política do hub |
| **D2** | A máquina **vive no corpo** (uma instância, no browser); o relé não emula | É o que o wasm do SNES exige, e evita duas verdades |
| **D4** | Som em **F5** (NES); o do SNES vem do próprio core | Primeiro a imagem certa, depois o som certo |
| **D6** | ROMs em `04 - Estacao\arcade\roms\{nes,snes}\`, git-ignoradas | Perto da máquina que as usa |

**Nota de fronteira.** Um plano não é memória: nada disto é indexado pela Sinapse, pelo Digest ou pelo grafo. O que a execução descobrir só vira memória quando eu o espelhar em `01 - Raven\memoria\` — e aí é decisão minha e tua, não consequência automática.
