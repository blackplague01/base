// motores/nes.js — o NES dentro do corpo. Não sabe do relé: só emula.
// Interface comum aos dois motores:
//   abrir(canvas) · carregar(bytes) · iniciar() · passo() · parar()
//   tecla(botao, acao, ms) · ecra() → base64 png · guardar()/retomar(json)
//   tempoDeFrames(n) → ms que n frames levam · podePasso (true)

const BOTOES = {
  a: 0,
  b: 1,
  select: 2,
  start: 3,
  up: 4,
  down: 5,
  left: 6,
  right: 7,
  cima: 4,
  baixo: 5,
  esquerda: 6,
  direita: 7,
};

const workletCode = `
class NESAudioProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.capacity = 8192;
    this.bufferL = new Float32Array(this.capacity);
    this.bufferR = new Float32Array(this.capacity);
    this.readPos = 0;
    this.writePos = 0;
    this.count = 0;

    this.port.onmessage = (e) => {
      if (e.data.type === "samples") {
        const left = e.data.left;
        const right = e.data.right;
        const len = left.length;

        // Se o buffer for estourar, descarta amostras antigas suavemente para evitar estalos
        if (this.count + len > this.capacity) {
          const drop = this.count + len - this.capacity;
          this.readPos = (this.readPos + drop) % this.capacity;
          this.count -= drop;
        }

        for (let i = 0; i < len; i++) {
          this.bufferL[this.writePos] = left[i];
          this.bufferR[this.writePos] = right[i];
          this.writePos = (this.writePos + 1) % this.capacity;
        }
        this.count += len;
      }
    };
  }

  process(inputs, outputs) {
    const output = outputs[0];
    if (!output || output.length < 2) return true;

    const outL = output[0];
    const outR = output[1];
    const size = outL.length;

    if (this.count < size) {
      for (let i = 0; i < this.count; i++) {
        outL[i] = this.bufferL[this.readPos];
        outR[i] = this.bufferR[this.readPos];
        this.readPos = (this.readPos + 1) % this.capacity;
      }
      for (let i = this.count; i < size; i++) {
        outL[i] = 0;
        outR[i] = 0;
      }
      this.count = 0;
    } else {
      for (let i = 0; i < size; i++) {
        outL[i] = this.bufferL[this.readPos];
        outR[i] = this.bufferR[this.readPos];
        this.readPos = (this.readPos + 1) % this.capacity;
      }
      this.count -= size;
    }

    return true;
  }
}
registerProcessor("nes-audio-processor", NESAudioProcessor);
`;

const BATCH_SIZE = 128;
let batchL = new Float32Array(BATCH_SIZE);
let batchR = new Float32Array(BATCH_SIZE);
let batchPos = 0;

let audioCtx = null;
let workletNode = null;
let gainNode = null;
let scriptNode = null;

// Fallback caso AudioWorklet falhe
const FALLBACK_CAP = 8192;
const fbL = new Float32Array(FALLBACK_CAP);
const fbR = new Float32Array(FALLBACK_CAP);
let fbCount = 0;
let fbWrite = 0;
let fbRead = 0;

function enviarAmostra(left, right) {
  if (workletNode) {
    batchL[batchPos] = left;
    batchR[batchPos] = right;
    batchPos++;
    if (batchPos >= BATCH_SIZE) {
      workletNode.port.postMessage({
        type: "samples",
        left: batchL.slice(),
        right: batchR.slice(),
      });
      batchPos = 0;
    }
  } else if (scriptNode) {
    if (fbCount < FALLBACK_CAP) {
      fbL[fbWrite] = left;
      fbR[fbWrite] = right;
      fbWrite = (fbWrite + 1) % FALLBACK_CAP;
      fbCount++;
    }
  }
}

function descarregarAudio() {
  if (batchPos > 0 && workletNode) {
    workletNode.port.postMessage({
      type: "samples",
      left: batchL.slice(0, batchPos),
      right: batchR.slice(0, batchPos),
    });
    batchPos = 0;
  }
}

async function prepararAudio() {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;

  if (!audioCtx) {
    try {
      audioCtx = new AC();
      gainNode = audioCtx.createGain();
      gainNode.gain.value = 0.85;
      gainNode.connect(audioCtx.destination);

      if (audioCtx.audioWorklet && typeof audioCtx.audioWorklet.addModule === "function") {
        const blob = new Blob([workletCode], { type: "application/javascript" });
        const url = URL.createObjectURL(blob);
        await audioCtx.audioWorklet.addModule(url);
        URL.revokeObjectURL(url);
        workletNode = new AudioWorkletNode(audioCtx, "nes-audio-processor", {
          outputChannelCount: [2],
        });
        workletNode.connect(gainNode);
      } else {
        scriptNode = audioCtx.createScriptProcessor(2048, 0, 2);
        scriptNode.onaudioprocess = (e) => {
          const outL = e.outputBuffer.getChannelData(0);
          const outR = e.outputBuffer.getChannelData(1);
          const len = outL.length;
          const aProcessar = Math.min(len, fbCount);
          for (let i = 0; i < aProcessar; i++) {
            outL[i] = fbL[fbRead];
            outR[i] = fbR[fbRead];
            fbRead = (fbRead + 1) % FALLBACK_CAP;
          }
          for (let i = aProcessar; i < len; i++) {
            outL[i] = 0;
            outR[i] = 0;
          }
          fbCount -= aProcessar;
        };
        scriptNode.connect(gainNode);
      }
    } catch (e) {
      console.warn("[nes-audio] falha na inicialização do áudio:", e);
    }
  }

  if (audioCtx && audioCtx.state === "suspended") {
    try {
      await audioCtx.resume();
    } catch {}
  }
  return audioCtx;
}

export function criarNes(jsnes) {
  let nes = null;
  let ctx = null;
  let buf = null;
  let precisaDesenhar = true;
  const pendentes = [];

  const desenhar = () => {
    if (!nes || !ctx || !buf) return;
    const dados = new Uint8ClampedArray(256 * 240 * 4);
    for (let i = 0, j = 0; i < buf.length; i++, j += 4) {
      const v = buf[i];
      dados[j] = v & 0xff;
      dados[j + 1] = (v >> 8) & 0xff;
      dados[j + 2] = (v >> 16) & 0xff;
      dados[j + 3] = 0xff;
    }
    ctx.putImageData(new ImageData(dados, 256, 240), 0, 0);
    precisaDesenhar = false;
  };

  return {
    nome: "nes",
    largura: 256,
    altura: 240,
    podePasso: true,
    quadros: 0,

    abrir(canvas) {
      canvas.width = 256;
      canvas.height = 240;
      ctx = canvas.getContext("2d", { alpha: false });
    },

    async carregar(bytes) {
      await prepararAudio();
      const sampleRate = audioCtx ? audioCtx.sampleRate : 48000;
      nes = new jsnes.NES({
        onFrame: (b) => {
          buf = b;
          precisaDesenhar = true;
        },
        onAudioSample: enviarAmostra,
        emulateSound: !!audioCtx,
        sampleRate,
      });
      nes.loadROM(bytes);
      this.quadros = 0;
    },

    iniciar() {},

    acordarAudio() {
      if (audioCtx && audioCtx.state === "suspended") {
        try {
          audioCtx.resume();
        } catch {}
      }
    },

    pausar(valor) {
      if (audioCtx) {
        try {
          if (valor) audioCtx.suspend();
          else audioCtx.resume();
        } catch {}
      }
    },

    /** Um frame. Devolve verdadeiro se desenhou. */
    passo() {
      if (!nes) return false;
      nes.frame();
      descarregarAudio();
      this.quadros++;
      if (precisaDesenhar) desenhar();
      for (let i = pendentes.length - 1; i >= 0; i--) {
        if (this.quadros >= pendentes[i].alvo) pendentes.splice(i, 1)[0].resolver(this.quadros);
      }
      return true;
    },

    parar() {
      nes = null;
      buf = null;
      batchPos = 0;
      fbCount = 0;
      fbWrite = 0;
      fbRead = 0;
      if (workletNode) {
        try {
          workletNode.disconnect();
        } catch {}
        workletNode = null;
      }
      if (scriptNode) {
        try {
          scriptNode.disconnect();
        } catch {}
        scriptNode = null;
      }
      if (gainNode) {
        try {
          gainNode.disconnect();
        } catch {}
        gainNode = null;
      }
      if (audioCtx) {
        try {
          audioCtx.close();
        } catch {}
        audioCtx = null;
      }
    },

    esperarFrames(n) {
      return new Promise((resolver) => {
        pendentes.push({ alvo: this.quadros + n, resolver });
      });
    },

    tempoDeFrames(n) {
      return Math.ceil((n / 60) * 1000);
    },

    tecla(botao, acao = "pulsar", ms = 90) {
      this.acordarAudio();
      const bKey = String(botao).toLowerCase();
      const bit = BOTOES[bKey] ?? (typeof jsnes?.Controller?.[`BUTTON_${bKey.toUpperCase()}`] === "number" ? jsnes.Controller[`BUTTON_${bKey.toUpperCase()}`] : undefined);
      if (bit === undefined || !nes) return false;

      const baixar = () => {
        try {
          nes.buttonDown(1, bit);
        } catch {
          /* sem rom */
        }
      };
      const largar = () => {
        try {
          nes.buttonUp(1, bit);
        } catch {
          /* sem rom */
        }
      };

      if (acao === "premir") baixar();
      else if (acao === "largar") largar();
      else {
        baixar();
        setTimeout(largar, Math.max(20, Number(ms) || 90));
      }
      return true;
    },

    async ecra() {
      if (precisaDesenhar) desenhar();
      return ctx.canvas.toDataURL("image/png").split(",")[1];
    },

    guardar() {
      return nes ? nes.toJSON() : null;
    },

    retomar(json) {
      if (!nes) return false;
      nes.fromJSON(json);
      return true;
    },
  };
}
