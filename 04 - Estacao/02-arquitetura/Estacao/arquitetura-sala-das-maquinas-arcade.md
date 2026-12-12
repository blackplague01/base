# Arquitetura — A Sala das Máquinas (Arcade Multi-Sistemas)

> **Documento Soberano de Arquitetura.** Registado a 2026-10-29.  
> **Dono:** Estação (`C:\Users\marcu\Raven\04 - Estacao\arcade\`) e Consola (`04 - Estacao\consola\`).  
> **Estado:** Em produção e comprovado em combate. NES, SNES, GBA, PS1 e N64 ativos, suporte nativo a iPadOS, Touch Controller Glassmorphism e blindagem de ecrã total.

---

## 1. Visão Geral e Filosofia do Sistema

A Sala das Máquinas foi erguida sob a doutrina inviolável da casa: **"A máquina vive no corpo; sem olhos, sem ciclos."**

O serviço central Node.js não emula instruções de CPU nem renderiza vídeo no servidor. Ele atua como um **Relé Soberano**, responsável pelo armazenamento e distribuição das ROMs, mediação de comandos MCP/WebSocket e salvamento de snapshots. A emulação propriamente dita ocorre **exclusivamente no cliente que a observa** (a Consola na máquina local ou o iPad via Safari na rede local). Se o observador fecha a aba, o uso de CPU retorna a zero absoluto.

---

## 2. Topologia do Sistema e Fluxo de Dados

```
 ┌────────────────────────────────────────────────────────────────────────┐
 │                      DISPOSITIVOS CLIENTES (O CORPO)                   │
 │                                                                        │
 │  ┌─────────────────────────────────┐  ┌─────────────────────────────┐  │
 │  │   iPad / Tablet (Mobile Safari) │  │  PC Local (Consola Navegador)│ │
 │  │   • Touch Glassmorphism (Gótico)│  │  • Teclado / Gamepad API    │  │
 │  │   • D-Pad à Direita (▲▼◀▶)      │  │  • Samsung SolarCell WebHID │  │
 │  │   • Ações à Esquerda (ABXY)     │  │  • Tela Cheia Imutável      │  │
 │  │   • Ecrã Cheio Selado (✕ Topo)  │  │                             │  │
 │  └────────────────┬────────────────┘  └──────────────┬──────────────┘  │
 └───────────────────┼──────────────────────────────────┼─────────────────┘
                     │ HTTP Streaming (ROMs)            │ WebSocket (Comandos)
                     ▼                                  ▼
 ┌────────────────────────────────────────────────────────────────────────┐
 │                  RELÉ DA ESTAÇÃO (:7801 em 0.0.0.0)                    │
 │                  `04 - Estacao/arcade/servidor.mjs`                    │
 │                                                                        │
 │   • /health               -> Estado da sala (aberto, fechado, fps)     │
 │   • /api/roms             -> Catálogo em disco (nes, snes, gba, etc)   │
 │   • /api/rom/:maq/:rom    -> Streaming HTTP chunked para ROMs pesadas  │
 │   • /corpo (WebSocket)    -> Comunicação com a instância soberana      │
 │   • /comando (WebSocket)  -> Injeção de teclas e ordens MCP            │
 │   • /ecra.png             -> Snapshot em tempo real para os olhos MCP  │
 └───────────────────────────────────┬────────────────────────────────────┘
                                     │ stdio
                                     ▼
 ┌────────────────────────────────────────────────────────────────────────┐
 │                   AGENTES & MCP (`arcade/mcp.mjs`)                     │
 │                   9 Ferramentas Soberanas em Português                 │
 └────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Matriz de Emuladores e Motores de Execução

| Plataforma | Motor / Núcleo | Tecnologia | Pipeline de Áudio | Resolução Nativa |
| :--- | :--- | :--- | :--- | :--- |
| **NES** | `jsnes` | JavaScript Puro | WebAudio Buffer / ScriptProcessor | 256×240 |
| **SNES** | `@emulatorjs/core-snes9x` | WebAssembly (RetroArch) | WebAudio / OpenAL Stream | 256×224 |
| **GBA** | `@emulatorjs/core-mgba` | WebAssembly (mGBA) | WebAudio / OpenAL Stream | 240×160 |
| **PS1** | `@emulatorjs/core-pcsx_rearmed`| WebAssembly (PCSX) | WebAudio / OpenAL Stream | 320×240 / Variável |
| **N64** | `@emulatorjs/core-mupen64plus` | WebAssembly (Mupen64) | WebAudio / OpenAL Stream | 320×240 / 640×480 |

### O Gargalo de ROMs Pesadas (A Cura do Streaming HTTP)
Inicialmente, o relé enviava os bytes da ROM encodados em Base64 via mensagem WebSocket. Cartuchos de NES (24 KB a 512 KB) trafegavam perfeitamente. No entanto, para GBA (16 MB a 32 MB), N64 (16 MB a 64 MB) e PS1 (100 MB a 700 MB), o WebSocket engasgava e estourava o limite de payload.

* **A Solução:** Criada a rota de streaming HTTP `/api/rom/:maquina/:rom`. O relé envia no WebSocket apenas `{ tipo: "carregar", urlRom: "/api/rom/..." }`. O navegador realiza um fetch direto com bufferização streaming, mantendo o WebSocket leve para telemetria e botões em tempo real.

---

## 4. A Conquista do iPadOS (WebKit Safari Sandbox)

### A Anomalia
Ao carregar jogos de SNES e GBA no iPad Safari pela rede local, a tela ficava preta e emitia o erro fatal:
`snes9x: ROM load failed — is this a valid .sfc/.smc cartridge image?` acompanhado de `evaluating audioWorklet.addModule`.

### A Causa Profunda
Bibliotecas como `@wasm-gaming/snes9x-wasm` e `@wasm-gaming/mgba-wasm` alocavam um módulo de áudio dinamicamente via `URL.createObjectURL(blob)` e invocavam:
```javascript
await audioCtx.audioWorklet.addModule(blobUrl);
```
O motor WebKit do iOS/iPadOS, quando executado sobre origens HTTP locais não isoladas (sem certificados TLS e sem os headers restritivos `Cross-Origin-Opener-Policy` / `Cross-Origin-Embedder-Policy`), rejeita sumariamente o carregamento de AudioWorklet a partir de Blob URLs, disparando `SecurityError` e abortando toda a inicialização do núcleo.

### O Triunfo
Substituíram-se os núcleos pela suite **EmulatorJS** (`@emulatorjs/core-snes9x` e `@emulatorjs/core-mgba`), cujos módulos foram hospedados estaticamente no diretório público do arcade. O motor EmulatorJS utiliza pipelines clássicos de WebAudio e OpenAL que não violam a sandbox do WebKit, permitindo que cartuchos de todas as plataformas carreguem instantaneamente com som límpido no iPad.

---

## 5. O Controlador Tátil Glassmorphism (`ArcadeTouchController.tsx`)

Criado para permitir a jogabilidade no iPad sem depender de teclados físicos ou gamepads externos.

### O Direcional Hexagonal / Octogonal de 8 Direções (`direcionalHexagonal.ts`)
Para erradicar o movimento "quadrado" e travado das cruzetas antigas de 4 botões isolados:
* **Matriz Polar de 8 Facetas (45° por setor):**
  * Cardinais: `▲` (Cima - 270°), `▼` (Baixo - 90°), `◀` (Esquerda - 180°), `▶` (Direita - 0°).
  * Diagonais: `◤` (Cima-Esquerda - 225°), `◥` (Cima-Direita - 315°), `◣` (Baixo-Esquerda - 135°), `◢` (Baixo-Direita - 45°).
* **Rastreamento Contínuo de Polegar (Thumb Roll):**
  * Utiliza `PointerCapture` e cálculo polar `atan2(dy, dx)` em tempo real.
  * O jogador pode deslizar o polegar em qualquer ângulo: meias-luas, quartos de lua e diagonais de corrida/pulo ocorrem com fluidez analógica perfeita.
  * O nub central (`.arcade-touch-hexagonal-nub`) acompanha elasticamente o movimento do dedo.
  * A função `calcularDiferencaDirecoes` dispara automaticamente os eventos diferenciais de `premir` e `largar` sem perdas de quadros.

### Estética Visceral do Vazio
* Fundo esfumaçado com `backdrop-filter: blur(16px)` e `background: rgba(12, 13, 19, 0.75)`.
* Bordas góticas em ouro antigo (`#c9a227`) com iluminação dourada sob pressão (`box-shadow: 0 0 28px rgba(201, 162, 39, 0.65)`).
* Feedback háptico integrado via `navigator.vibrate(12)` em cada acionamento.

### Ergonomia e Configuração Tátil Soberana
* **Posicionamento Padrão Invertido:** Direcional na DIREITA, Botões de Ação na ESQUERDA (alternável para Clássico nas configurações).
* **Layouts de Botões Configuráveis:**
  * SNES / Nintendo (`X`, `Y`, `A`, `B`).
  * PlayStation (`▲`, `◼`, `◯`, `✕`).
  * Xbox (`Y`, `X`, `B`, `A`).
* **Escala Personalizável:** Compacto (88%), Normal (100%), Ampliado (112%).
* **Acesso Instantâneo em Tela Cheia:** Botão de engrenagem `⚙️` fixado no topo esquerdo (`left: 74px`) e na barra de ombro do controle para abrir o modal de configuração a qualquer instante sem sair da partida.

---

## 6. Blindagem de Ecrã Cheio e Anulação Absoluta de Arraste

Para erradicar qualquer risco de fechar acidentalmente a tela cheia ou deslocar o ecrã durante jogatinas frenéticas no iPad:

1. **Supressão Total do Arraste de Dedo (`touchmove` & `gesture`):**
   * Em tela cheia, **todo e qualquer evento `touchmove`** no `window` e no `document` sofre `e.preventDefault()`.
   * Gestos nativos do Safari (`gesturestart`, `gesturechange`) são interceptados e bloqueados.
   * `touch-action: none !important;` e `overscroll-behavior: none !important;` são aplicados em todas as camadas, tornando o ecrã imóvel como um monumento de pedra.
2. **Extirpação do Duplo Toque (`onDoubleClick`):**
   * Toques múltiplos rápidos no calor do combate nunca desmontam o ecrã cheio.
3. **Portal de Saída Exclusivo (`✕` Topo Esquerdo):**
   * Classe: `.arcade-btn-fechar-ecra-cheio` (`top: 18px; left: 20px; z-index: 100000`).
   * Somente o toque deliberado neste `✕` encerra a imersão.
4. **Portal de Configuração (`⚙️` Topo Esquerdo):**
   * Classe: `.arcade-btn-config-ecra-cheio` (`top: 18px; left: 74px; z-index: 100000`).

---

## 7. Integração de Hardware Físico: Samsung SolarCell Remote

A Consola possui decodificação direta via **WebHID** / Bluetooth para o controle remoto Samsung SolarCell (`SamsungSolarController.ts`):
* Decodificação dos bytes de evento bruto de mídia e D-Pad.
* Tradução das teclas `Up`, `Down`, `Left`, `Right`, `Select`, `Back`, `Play/Pause` para o mapa de botões do Arcade.
* 100% coberto pela suite de testes unitários (`SamsungSolarController.test.ts`).

---

## 8. Verificação e Protocolos de Prova

Nenhuma funcionalidade é declarada estável sem prova executável:

| Alvo | Comando de Validação | Critério de Sucesso |
| :--- | :--- | :--- |
| **Relé & Contrato** | `cd "04 - Estacao/arcade"; node prova/rele.mjs` | **20/20 asserções verdes** |
| **MCP Stdio** | `cd "04 - Estacao/arcade"; node prova/mcp_prova.mjs` | **22/22 asserções verdes** |
| **Consola (Unit)** | `cd "04 - Estacao/consola"; npm test` | **227/227 testes verdes** |
| **Consola (Build)** | `cd "04 - Estacao/consola"; npm run build` | **Zero erros TypeScript / Vite** |
| **Rede Local (LAN)**| `Get-NetIPAddress` -> `http://<IP_LAN>:5173/#/arcade` | Acesso transparente do iPad |
