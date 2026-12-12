// motores/ejs.js — N64 e PS1 dentro do corpo (Mupen64Plus-Next & PCSX-ReARMed em WASM/WebGL).

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

const MAPA_TECLAS = {
  up: "ArrowUp",
  down: "ArrowDown",
  left: "ArrowLeft",
  right: "ArrowRight",
  a: "KeyX",
  b: "KeyZ",
  x: "KeyS",
  y: "KeyA",
  l: "KeyQ",
  r: "KeyW",
  start: "Enter",
  select: "ShiftRight",
};

const MAPA_KEYCODES = {
  ArrowUp: 38,
  ArrowDown: 40,
  ArrowLeft: 37,
  ArrowRight: 39,
  KeyX: 88,
  KeyZ: 90,
  KeyA: 65,
  KeyS: 83,
  KeyQ: 81,
  KeyW: 87,
  Enter: 13,
  ShiftRight: 16,
  ShiftLeft: 16,
  Space: 32,
  Tab: 9,
};

function despacharEventoTeclado(alvo, tipo, code) {
  const numCode = MAPA_KEYCODES[code] || 0;
  const ev = new KeyboardEvent(tipo, {
    code,
    key: code.startsWith("Key") ? code.slice(3) : code,
    keyCode: numCode,
    which: numCode,
    bubbles: true,
    cancelable: true,
  });
  Object.defineProperty(ev, "keyCode", { get: () => numCode, configurable: true });
  Object.defineProperty(ev, "which", { get: () => numCode, configurable: true });
  alvo.dispatchEvent(ev);
}

const MAPA_INDICES_SNES = {
  up: 4,
  down: 5,
  left: 6,
  right: 7,
  b: 0,        // Botão B (Pulo)
  y: 1,        // Botão Y (Corrida / Ataque)
  select: 2,   // Select
  start: 3,    // Start
  a: 8,        // Botão A (Confirmar / Pulo Giratório)
  x: 9,        // Botão X (Ação Superior)
  l: 10,       // Gatilho L
  r: 11,       // Gatilho R
};

const MAPA_INDICES_GBA = {
  up: 4,
  down: 5,
  left: 6,
  right: 7,
  b: 0,        // Botão B (Ataque / Corrida)
  a: 8,        // Botão A (Pulo / Ação)
  select: 2,   // Select
  start: 3,    // Start
  l: 10,       // Gatilho L
  r: 11,       // Gatilho R
};

const MAPA_INDICES_N64 = {
  up: 4,
  down: 5,
  left: 6,
  right: 7,
  b: 0,        // Botão B (Verde - Ataque)
  a: 8,        // Botão A (Azul - Ação / Pulo)
  z: 12,       // Gatilho Z (Abaixar / Travar Mira / Tiro)
  select: 12,  // Gatilho Z como alternativa
  start: 3,    // Start
  l: 10,       // Gatilho L
  r: 11,       // Gatilho R
  c_up: 9,     // C-Cima (ou X)
  c_left: 1,   // C-Esquerda (ou Y)
  c_down: 14,  // C-Baixo
  c_right: 15, // C-Direita
};

const MAPA_INDICES_PS1 = {
  up: 4,
  down: 5,
  left: 6,
  right: 7,
  b: 0,        // Cruz (✕)
  cross: 0,    // Cruz (✕)
  y: 1,        // Quadrado (◼)
  square: 1,   // Quadrado (◼)
  select: 2,   // Select
  start: 3,    // Start
  a: 8,        // Círculo (◯)
  circle: 8,   // Círculo (◯)
  x: 9,        // Triângulo (▲)
  triangle: 9, // Triângulo (▲)
  l: 10,       // L1
  l1: 10,      // L1
  r: 11,       // R1
  r1: 11,      // R1
  l2: 12,      // L2
  r2: 13,      // R2
};

// Captura todos os AudioContext criados por OpenAL, Emscripten e WebAudio
const CONTEXTOS_AUDIO = new Set();
const AudioContextOrig = window.AudioContext || window.webkitAudioContext;
if (AudioContextOrig && !window.__audioHooked) {
  window.__audioHooked = true;
  window.AudioContext = class extends AudioContextOrig {
    constructor(...args) {
      super(...args);
      CONTEXTOS_AUDIO.add(this);
    }
  };
  window.webkitAudioContext = window.AudioContext;
}

export function acordarTodosAudios() {
  for (const ctx of CONTEXTOS_AUDIO) {
    try {
      if (ctx.state === "suspended") {
        ctx.resume();
      }
    } catch {}
  }
  try {
    const al = window.EJS_emulator?.Module?.AL?.currentCtx;
    if (al?.audioCtx?.state === "suspended") {
      al.audioCtx.resume();
    }
  } catch {}
  try {
    window.EJS_emulator?.setVolume?.(1.0);
  } catch {}
}

function bloquearAceleracao() {
  try {
    const emul = window.EJS_emulator;
    if (!emul) return;
    emul.isFastForward = false;
    emul.isSlowMotion = false;
    if (emul.gameManager) {
      emul.gameManager.toggleFastForward = () => {};
      emul.gameManager.toggleSlowMotion = () => {};
      emul.gameManager.setFastForwardRatio = () => {};
      emul.gameManager.setSlowMotionRatio = () => {};
      if (emul.gameManager.functions) {
        emul.gameManager.functions.toggleFastForward = () => {};
        emul.gameManager.functions.toggleSlowMotion = () => {};
        emul.gameManager.functions.setFastForwardRatio = () => {};
        emul.gameManager.functions.setSlowMotionRatio = () => {};
      }
    }
  } catch {}
}

// O EmulatorJS desenha em WebGL. Sem `preserveDrawingBuffer`, o `toDataURL`
// corre depois do swap e devolve **preto** — o corpo emulava, mas a fotografia
// que subia ao relé era uma tela negra (o agente ficava cego). Forçamos a opção
// no contexto que o EJS cria, uma só vez e sem tocar no resto.
function destravarLeituraDoCanvas() {
  const proto = window.HTMLCanvasElement?.prototype;
  if (!proto || proto.__ravenLeitura) return;
  const original = proto.getContext;
  proto.getContext = function (tipo, opcoes) {
    if (tipo === "webgl" || tipo === "webgl2" || tipo === "experimental-webgl") {
      return original.call(this, tipo, Object.assign({}, opcoes, { preserveDrawingBuffer: true }));
    }
    return original.call(this, tipo, opcoes);
  };
  Object.defineProperty(proto, "__ravenLeitura", { value: true });
}

export function criarEjs(sistemaNome) {
  let box = null;
  let canvasPadrao = null;
  let pausado = false;

  const sis = String(sistemaNome || "").toLowerCase();
  let core = "snes";
  if (sis === "n64") core = "n64";
  else if (sis === "ps1" || sis === "psx") core = "psx";
  else if (sis === "gba") core = "gba";
  else if (sis === "snes") core = "snes";

  return {
    nome: sistemaNome,
    largura: 640,
    altura: 480,
    podePasso: false,
    quadros: 0,

    abrir(canvasEl) {
      destravarLeituraDoCanvas();
      canvasPadrao = canvasEl;
      box = document.getElementById("ejs-box");
      if (!box) {
        box = document.createElement("div");
        box.id = "ejs-box";
        canvasEl.parentElement.appendChild(box);
      }
      canvasEl.style.display = "none";
      box.style.display = "flex";
      box.innerHTML = "";
    },

    async carregar(bytes, url) {
      pausado = false;

      let gameUrl = url;
      if (!gameUrl && bytes) {
        const blob = new Blob([bytes], { type: "application/octet-stream" });
        gameUrl = URL.createObjectURL(blob);
      }

      window.EJS_DEBUG_XX = true;
      window.EJS_player = "#ejs-box";
      window.EJS_core = core;
      window.EJS_gameUrl = gameUrl;
      window.EJS_pathtodata = "/vendor/emulatorjs/";
      window.EJS_startOnLoaded = true;
      window.EJS_volume = 1.0;

      // Trava RetroArch em velocidade constante 100% (elimina aceleração e slow motion)
      window.EJS_retroarchOpts = [
        { name: "fastforward_ratio", default: "1.0", isString: false },
        { name: "slowmotion_ratio", default: "1.0", isString: false },
        { name: "input_hold_fast_forward", default: "nul", isString: true },
        { name: "input_toggle_fast_forward", default: "nul", isString: true },
        { name: "input_hold_slowmotion", default: "nul", isString: true },
        { name: "input_toggle_slowmotion", default: "nul", isString: true },
        { name: "input_enable_hotkey", default: "nul", isString: true },
        { name: "input_enable_hotkey_btn", default: "nul", isString: true },
        { name: "input_toggle_fast_forward_btn", default: "nul", isString: true },
        { name: "input_hold_fast_forward_btn", default: "nul", isString: true },
        { name: "input_toggle_slowmotion_btn", default: "nul", isString: true },
        { name: "input_hold_slowmotion_btn", default: "nul", isString: true },
      ];
      window.EJS_VirtualGamepadSettings = [];

      window.EJS_Buttons = {
        playPause: false,
        restart: false,
        mute: false,
        settings: false,
        fullscreen: false,
        saveState: false,
        loadState: false,
        screenRecord: false,
        gamepad: false,
        cheat: false,
        volume: false,
        saveSavFiles: false,
        loadSavFiles: false,
        quickSave: false,
        quickLoad: false,
        screenshot: false,
        cacheManager: false,
      };

      // Gatilho para restaurar áudio e garantir bloqueio de aceleração
      window.EJS_onGameStart = () => {
        acordarTodosAudios();
        bloquearAceleracao();
      };

      await new Promise((resolve, reject) => {
        const scriptId = "ejs-loader-script";
        const existente = document.getElementById(scriptId);
        if (existente) existente.remove();

        const s = document.createElement("script");
        s.id = scriptId;
        s.src = "/vendor/emulatorjs/loader.js";
        s.onload = () => {
          acordarTodosAudios();
          bloquearAceleracao();
          resolve();
        };
        s.onerror = (err) => reject(new Error("Falha ao carregar script do EmulatorJS: " + err));
        document.head.appendChild(s);
      });
    },

    iniciar() {
      try {
        window.EJS_emulator?.gameManager?.resume?.();
      } catch {}
      acordarTodosAudios();
      bloquearAceleracao();
    },

    acordarAudio() {
      acordarTodosAudios();
    },

    passo() {
      return false;
    },

    parar() {
      try {
        window.EJS_emulator?.gameManager?.stop?.();
      } catch {}
      try {
        window.EJS_emulator?.destroy?.();
      } catch {}
      if (box) {
        box.innerHTML = "";
        box.style.display = "none";
      }
      if (canvasPadrao) {
        canvasPadrao.style.display = "block";
      }
    },

    async esperarFrames(n) {
      await dormir(Math.ceil((n / 60) * 1000));
      return (this.quadros += n);
    },

    tecla(botao, acao = "pulsar", ms = 90) {
      acordarTodosAudios();
      bloquearAceleracao();
      const bNome = String(botao).toLowerCase();
      const code = MAPA_TECLAS[bNome] || MAPA_TECLAS.a;
      const target = box || window;

      // 1. Simulação direta no motor EmulatorJS
      let mapaIndices = MAPA_INDICES_SNES;
      if (core === "n64") mapaIndices = MAPA_INDICES_N64;
      else if (core === "psx") mapaIndices = MAPA_INDICES_PS1;
      else if (core === "gba") mapaIndices = MAPA_INDICES_GBA;
      else if (core === "snes") mapaIndices = MAPA_INDICES_SNES;
      const idx = mapaIndices[bNome];
      if (idx !== undefined && window.EJS_emulator?.gameManager?.simulateInput) {
        const val = acao === "largar" ? 0 : 1;
        window.EJS_emulator.gameManager.simulateInput(0, idx, val);

        // Suporte a manche analógico e botões C no N64 (Mario 64, Zelda, etc)
        if (core === "n64") {
          if (bNome === "up") window.EJS_emulator.gameManager.simulateInput(0, 19, val ? 0x7fff : 0);
          if (bNome === "down") window.EJS_emulator.gameManager.simulateInput(0, 18, val ? 0x7fff : 0);
          if (bNome === "left") window.EJS_emulator.gameManager.simulateInput(0, 17, val ? 0x7fff : 0);
          if (bNome === "right") window.EJS_emulator.gameManager.simulateInput(0, 16, val ? 0x7fff : 0);
          if (bNome === "c_up") window.EJS_emulator.gameManager.simulateInput(0, 23, val ? 0x7fff : 0);
          if (bNome === "c_down") window.EJS_emulator.gameManager.simulateInput(0, 22, val ? 0x7fff : 0);
          if (bNome === "c_left") window.EJS_emulator.gameManager.simulateInput(0, 20, val ? 0x7fff : 0);
          if (bNome === "c_right") window.EJS_emulator.gameManager.simulateInput(0, 21, val ? 0x7fff : 0);
        }

        if (acao === "pulsar") {
          setTimeout(() => {
            try {
              window.EJS_emulator?.gameManager?.simulateInput(0, idx, 0);
              if (core === "n64") {
                if (bNome === "up") window.EJS_emulator.gameManager.simulateInput(0, 19, 0);
                if (bNome === "down") window.EJS_emulator.gameManager.simulateInput(0, 18, 0);
                if (bNome === "left") window.EJS_emulator.gameManager.simulateInput(0, 17, 0);
                if (bNome === "right") window.EJS_emulator.gameManager.simulateInput(0, 16, 0);
                if (bNome === "c_up") window.EJS_emulator.gameManager.simulateInput(0, 23, 0);
                if (bNome === "c_down") window.EJS_emulator.gameManager.simulateInput(0, 22, 0);
                if (bNome === "c_left") window.EJS_emulator.gameManager.simulateInput(0, 20, 0);
                if (bNome === "c_right") window.EJS_emulator.gameManager.simulateInput(0, 21, 0);
              }
            } catch {}
          }, Math.max(20, Number(ms) || 90));
        }
      }

      // 2. Só quando a simulação directa não está disponível é que caímos no
      // KeyboardEvent: o EmulatorJS também escuta o teclado, e enviar os dois
      // caminhos premia cada botão DUAS vezes (os menus saltavam e voltavam).
      if (idx === undefined || !window.EJS_emulator?.gameManager?.simulateInput) {
        despacharEventoTeclado(target, acao === "largar" ? "keyup" : "keydown", code);
        if (acao === "pulsar") {
          setTimeout(() => {
            despacharEventoTeclado(target, "keyup", code);
          }, Math.max(20, Number(ms) || 90));
        }
      }
      return true;
    },

    // Os cores do EmulatorJS guardam estado em memória (RetroArch save states).
    // Faltava o par guardar/retomar, e por isso «guardar estado» morria com
    // `motor.guardar is not a function` em tudo o que não fosse NES.
    guardar() {
      try {
        const estado = window.EJS_emulator?.gameManager?.getState?.();
        return estado && estado.byteLength ? estado : null;
      } catch {
        return null;
      }
    },

    retomar(dados) {
      try {
        if (!dados) return false;
        const bytes = dados instanceof Uint8Array ? dados : new Uint8Array(dados);
        if (!bytes.byteLength) return false;
        window.EJS_emulator?.gameManager?.loadState?.(bytes);
        return true;
      } catch {
        return false;
      }
    },

    async ecra() {
      const glCanvas = box?.querySelector("canvas");      if (!glCanvas) return null;
      try {
        const dataUrl = glCanvas.toDataURL("image/png");
        return dataUrl.split(",")[1];
      } catch {
        return null;
      }
    },

    pausar(valor) {
      if (valor && !pausado) {
        window.EJS_emulator?.gameManager?.pause?.();
        pausado = true;
      } else if (!valor && pausado) {
        window.EJS_emulator?.gameManager?.resume?.();
        pausado = false;
        acordarTodosAudios();
        bloquearAceleracao();
      }
      return true;
    },
  };
}
