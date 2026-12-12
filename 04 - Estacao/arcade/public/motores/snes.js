// motores/snes.js — o SNES dentro do corpo (snes9x em wasm).
// O SDK corre o seu próprio relógio (áudio + rAF), por isso aqui NÃO há passo():
// avança-se no tempo, não à mão. É a única diferença de contrato com o NES.
//
// O audio worklet só arranca com um gesto do utilizador; o corpo tem de ser
// aberto por um clique (é a regra da casa: nenhuma máquina arranca sozinha).

const MAPA = {
  up: "ArrowUp",
  down: "ArrowDown",
  left: "ArrowLeft",
  right: "ArrowRight",
  a: "KeyS",
  b: "KeyX",
  x: "KeyA",
  y: "KeyZ",
  l: "KeyQ",
  r: "KeyW",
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

export function criarSnes() {
  let sdk = null;
  let canvas = null;
  let pausado = false;

  return {
    nome: "snes",
    largura: 256,
    altura: 224,
    podePasso: false,
    quadros: 0,

    abrir(el) {
      canvas = el;
      canvas.width = 256;
      canvas.height = 224;
    },

    async carregar(bytes) {
      const { load } = await import("/vendor/snes9x/snes9x.sdk.js");
      sdk = await load({
        canvasEl: canvas,
        assets: { rom: bytes },
        options: { region: "auto", escMenu: false, volume: 1.0 },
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
      // sem passo manual: o SDK avança sozinho
      return false;
    },

    parar() {
      try { sdk?.pause?.(); } catch { /* já parado */ }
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
      // O SDK escuta em window; o corpo é nosso, logo pode despachar eventos.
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
      const blob = await sdk.screenshot();
      return base64(new Uint8Array(await blob.arrayBuffer()));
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
