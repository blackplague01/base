// motores/gba.js — o Game Boy Advance dentro do corpo (mGBA em WebAssembly).
// Suporta cartuchos .gba, .gbc e .gb nativamente a 60 FPS com áudio estéreo.

const MAPA = {
  up: "ArrowUp",
  down: "ArrowDown",
  left: "ArrowLeft",
  right: "ArrowRight",
  a: "KeyX",
  b: "KeyZ",
  l: "KeyA",
  r: "KeyS",
  start: "Enter",
  select: "ShiftRight",
};

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

function base64(bytes) {
  let s = "";
  const CH = 0x8000;
  for (let i = 0; i < bytes.length; i += CH) {
    s += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
  }
  return btoa(s);
}

export function criarGba() {
  let sdk = null;
  let canvas = null;
  let pausado = false;

  return {
    nome: "gba",
    largura: 240,
    altura: 160,
    podePasso: false,
    quadros: 0,

    abrir(el) {
      canvas = el;
      canvas.width = 240;
      canvas.height = 160;
    },

    async carregar(bytes) {
      const { load } = await import("/vendor/mgba/mgba.sdk.js");
      sdk = await load({
        canvasEl: canvas,
        assets: { rom: bytes },
        options: { escMenu: false, volume: 1.0 },
        onEvent: () => {},
      });
      pausado = false;
    },

    iniciar() {
      sdk?.start();
      try {
        sdk?.resumeAudio?.();
      } catch {}
    },

    acordarAudio() {
      try {
        sdk?.resumeAudio?.();
      } catch {}
    },

    passo() {
      return false;
    },

    parar() {
      try { sdk?.pause?.(); } catch {}
      sdk = null;
    },

    async esperarFrames(n) {
      await dormir(this.tempoDeFrames(n));
      return (this.quadros += n);
    },

    tempoDeFrames(n) {
      return Math.ceil((n / 60) * 1000);
    },

    tecla(botao, acao = "pulsar", ms = 90) {
      this.acordarAudio();
      const code = MAPA[String(botao).toLowerCase()];
      if (!code || !canvas) return false;
      const disparar = (tipo) =>
        window.dispatchEvent(new KeyboardEvent(tipo, { code, bubbles: true }));
      if (acao === "premir") disparar("keydown");
      else if (acao === "largar") disparar("keyup");
      else {
        disparar("keydown");
        setTimeout(() => disparar("keyup"), Math.max(20, Number(ms) || 90));
      }
      return true;
    },

    async ecra() {
      if (!sdk) return null;
      try {
        const blob = await sdk.screenshot();
        return base64(new Uint8Array(await blob.arrayBuffer()));
      } catch {
        return null;
      }
    },

    async guardar() {
      return sdk ? sdk.saveState() : null;
    },

    async retomar(bytes) {
      if (!sdk) return false;
      await sdk.loadState(bytes);
      return true;
    },

    pausar(valor) {
      if (!sdk) return false;
      if (valor && !pausado) { sdk.pause?.(); pausado = true; }
      else if (!valor && pausado) { sdk.resume?.(); pausado = false; }
      return true;
    },
  };
}
