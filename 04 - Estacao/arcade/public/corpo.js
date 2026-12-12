// corpo.js — a alma do corpo: fala com o relé, emula, devolve quadros.
import { criarEjs } from "./motores/ejs.js";
import { criarGba } from "./motores/gba.js";
import { criarNes } from "./motores/nes.js";
import { criarSnes } from "./motores/snes.js";

const ecra = document.getElementById("ecra");
const linha = document.getElementById("estado");
const luz = document.getElementById("luz");
const botaoLigar = document.getElementById("ligar");

// Aberta dentro da consola (#/arcade) a página veste-se de moldura; sozinha,
// é a sala em ponto grande. O corpo é o mesmo — muda só a roupa.
const PARAMS = new URLSearchParams(location.search);
if (PARAMS.has("dentro")) {
  document.body.classList.add("dentro");
}
// `?assumir=1`: a janela da consola toma a máquina para si (ver «assumir», em baixo).
const ASSUME = PARAMS.has("assumir");

/** O que o Playwright (e eu) posso ler sem adivinhar. */
const exposto = {
  ligado: false,
  papel: null,
  maquina: null,
  rom: null,
  quadros: 0,
  erros: [],
  ultimoErro: null,
};
window.__corpo = exposto;

let ws = null;
let motor = null;
let timer = null;
let batimento = null;
let foto = null;
let pausado = false;
const estados = new Map();

function enviar(obj) {
  if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(obj));
}

function pintar(texto, aceso = false) {
  linha.textContent = texto;
  luz.classList.toggle("on", aceso);
}

function falhar(id, motivo, e) {
  exposto.erros.push(motivo);
  exposto.ultimoErro = motivo;
  console.error("[corpo]", motivo, e || "");
  if (id) enviar({ tipo: "erro", id, motivo });
}

function pararRelogio() {
  if (timer) clearInterval(timer);
  timer = null;
  if (foto) clearInterval(foto);
  foto = null;
}

/** Uma captura de vez em quando: é assim que o Admin e eu vemos o jogo. */
async function fotografar() {
  if (!motor || pausado) return;
  try {
    const png = await motor.ecra();
    if (png) enviar({ tipo: "snapshot", png });
  } catch (e) {
    exposto.ultimoErro = `captura falhou: ${e?.message || e}`;
  }
}

function arrancarRelogio() {
  pararRelogio();
  if (!motor) return;
  if (motor.podePasso) {
    let proximoFrame = performance.now();
    const intervalo = 1000 / 60.098; // taxa nativa de 60.098 FPS do NES
    timer = setInterval(() => {
      if (pausado || !motor) return;
      const agora = performance.now();
      let passos = 0;
      while (agora >= proximoFrame && passos < 2) {
        motor.passo();
        exposto.quadros = motor.quadros;
        proximoFrame += intervalo;
        passos++;
      }
      if (agora > proximoFrame + intervalo * 4) {
        proximoFrame = agora;
      }
    }, 8);
  }
  foto = setInterval(fotografar, 3000);
}

async function carregar(maquina, rom, bytes, url) {
  pararRelogio();
  pausado = false;
  if (motor) {
    try { motor.parar(); } catch { /* já ido */ }
    motor = null;
  }
  const maq = String(maquina || "").toLowerCase().trim();
  if (maq === "snes") motor = criarEjs("snes");
  else if (maq === "gba") motor = criarEjs("gba");
  else if (maq === "n64") motor = criarEjs("n64");
  else if (maq === "ps1") motor = criarEjs("ps1");
  else if (maq === "nes") motor = criarNes(window.jsnes);
  else throw new Error(`Máquina desconhecida ou não suportada: «${maquina}»`);
  motor.abrir(ecra);
  await motor.carregar(bytes, url);
  motor.iniciar();
  arrancarRelogio();
  exposto.maquina = maq;
  exposto.rom = rom;
  exposto.quadros = 0;
  pintar(`${maq.toUpperCase()} · ${rom}`, true);
  enviar({ tipo: "estado", maquina: maq, rom, fps: motor.podePasso ? 60 : 60, pausado: false });
}

async function tratar(m, id) {
  if (!m || typeof m !== "object") return;
  switch (m.tipo) {
    case "ola":
      exposto.papel = m.papel;
      pintar(`relé ligado · ${m.papel}`, true);
      // Ao reconectar (o relé pode ter reiniciado) o corpo NÃO esquece o que
      // está a correr: diz o que tem, em vez de anunciar o vazio.
      enviar({
        tipo: "estado",
        maquina: exposto.maquina,
        rom: exposto.rom,
        pausado: exposto.maquina ? pausado : null,
        pronto: exposto.ligado,
      });
      if (exposto.maquina) void fotografar();
      // Aberta DENTRO da consola (`?assumir=1`), esta janela pede a máquina:
      // quem abre a sala é quem joga. O dono anterior desce a espelho e pára.
      if (ASSUME && exposto.papel !== "dono") enviar({ tipo: "assumir" });
      break;

    case "promocao":
      exposto.papel = m.papel;
      pintar(`subi a ${m.papel}`, true);
      if (exposto.maquina) arrancarRelogio();
      break;

    case "rebaixamento":
      // Outra janela tomou a sala: esta emudece o motor (nada de dois a emular
      // o mesmo jogo) e diz porquê, em vez de deixar um ecrã preto sem razão.
      exposto.papel = m.papel;
      pararRelogio();
      if (motor) {
        try { await motor.parar?.(); } catch { /* já parado */ }
        motor = null;
      }
      pintar("esta janela passou a espelho — outra está a emular", false);
      break;

    case "estado":
      break; // eco do relé: o corpo não se comanda a si mesmo

    case "ping":
      // O relé perguntou «estás aí?». Responder não depende de temporizadores:
      // é o que mantém um separador escondido na sala.
      enviar({ tipo: "pong" });
      break;

    case "carregar": {
      if (!exposto.ligado) activar();
      const maq = String(m.maquina || "").toLowerCase().trim();
      let bytes = null;
      if (m.url && (maq === "snes" || maq === "gba" || maq === "nes")) {
        pintar(`a transferir ${m.rom}…`, true);
        const resp = await fetch(m.url);
        if (!resp.ok) throw new Error(`Falha ao descarregar ROM (${resp.status}): ${await resp.text()}`);
        bytes = new Uint8Array(await resp.arrayBuffer());
      } else if (m.bytes) {
        // Fallback prealocado de alta eficiência compatível com o Safari / iOS
        const binario = atob(m.bytes);
        const len = binario.length;
        bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
          bytes[i] = binario.charCodeAt(i);
        }
      }
      try {
        await carregar(maq, m.rom, bytes, m.url);
        enviar({ tipo: "resultado", id, ok: true, maquina: maq, rom: m.rom, bytes: bytes ? bytes.length : 0 });
      } catch (err) {
        falhar(id, err.message || String(err));
      }
      break;
    }

    case "tecla": {
      if (!motor) return falhar(id, "não há máquina carregada");
      const ok = motor.tecla(m.botao, m.acao, m.ms);
      if (!ok) return falhar(id, `botão desconhecido: ${m.botao}`);
      enviar({ tipo: "resultado", id, ok: true, botao: m.botao, acao: m.acao || "pulsar" });
      break;
    }

    case "esperar": {
      if (!motor) return falhar(id, "não há máquina carregada");
      const n = Math.max(1, Math.min(3600, Number(m.frames) || 60));
      const quadros = await motor.esperarFrames(n);
      enviar({ tipo: "resultado", id, ok: true, frames: n, quadros });
      break;
    }

    case "snapshot": {
      if (!motor) return falhar(id, "não há máquina carregada");
      const png = await motor.ecra();
      if (!png) return falhar(id, "o motor não devolveu ecrã");
      enviar({ tipo: "snapshot", id, png });
      break;
    }

    case "pausa": {
      const valor = m.valor !== false;
      pausado = valor;
      if (motor?.pausar) motor.pausar(valor);
      if (valor) pararRelogio(); else arrancarRelogio();
      enviar({ tipo: "resultado", id, ok: true, pausado: valor });
      enviar({ tipo: "estado", maquina: exposto.maquina, rom: exposto.rom, pausado: valor });
      break;
    }

    case "guardar": {
      if (!motor) return falhar(id, "não há máquina carregada");
      const nome = m.nome || "auto";
      const dados = await motor.guardar();
      if (!dados) return falhar(id, "o motor não devolveu estado");
      estados.set(nome, dados);
      const tamanho = dados.byteLength ?? JSON.stringify(dados).length;
      enviar({ tipo: "resultado", id, ok: true, estado: nome, bytes: tamanho });
      break;
    }

    case "carregar_estado": {
      if (!motor) return falhar(id, "não há máquina carregada");
      const dados = estados.get(m.estado);
      if (!dados) return falhar(id, `não há estado guardado com o nome «${m.estado}»`);
      const ok = await motor.retomar(dados);
      enviar({ tipo: "resultado", id, ok });
      break;
    }

    default:
      return falhar(id, `o corpo não conhece o comando «${m.tipo}»`);
  }
}

// Uma página que sai fecha a porta e NÃO volta a bater — senão cada navegação
// deixava um fantasma a reconectar em ciclo (o mesmo socket, cinco corpos).
let saindo = false;

function ligarRelé() {
  if (saindo) return;
  const proto = location.protocol === "https:" ? "wss" : "ws";
  ws = new WebSocket(`${proto}://${location.host}/corpo`);

  ws.addEventListener("open", () => {
    pintar("relé ligado · à espera", true);
    botaoLigar.disabled = false;
    // Batimento: prova que os temporizadores vivem. Quem garante a sala é o
    // ping do relé — este é só o sinal de vida quando a página está à frente.
    clearInterval(batimento);
    batimento = setInterval(() => enviar({ tipo: "vivo" }), 5000);
  });
  ws.addEventListener("close", () => {
    if (saindo) return;
    pintar("relé perdido — a tentar de novo", false);
    exposto.papel = null;
    setTimeout(ligarRelé, 2000);
  });
  ws.addEventListener("error", () => {});
  ws.addEventListener("message", async (ev) => {
    let m;
    try { m = JSON.parse(ev.data); } catch { return; }
    const id = m.id;
    try {
      await tratar(m, id);
    } catch (e) {
      falhar(id, `falhou o comando «${m.tipo}»: ${e?.message || e}`, e);
    }
  });
}

function activar() {
  if (exposto.ligado) return;
  exposto.ligado = true;
  if (botaoLigar) {
    botaoLigar.disabled = true;
    botaoLigar.textContent = "ligado";
  }
  pintar(exposto.papel ? `ligado · ${exposto.papel}` : "ligado · à espera do relé", true);
  enviar({ tipo: "estado", maquina: exposto.maquina, rom: exposto.rom, pronto: true });
  if (motor?.acordarAudio) motor.acordarAudio();
  try { new AudioContext().resume?.(); } catch {}
}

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
  KeyE: 69,
  KeyR: 82,
  KeyV: 86,
  Enter: 13,
  ShiftRight: 16,
  ShiftLeft: 16,
  Space: 32,
  Tab: 9,
  Escape: 27,
  Backspace: 8,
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

const MAPA_TECLAS_CANONICAS = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  KeyX: "a",
  KeyZ: "b",
  KeyA: "y",
  KeyS: "x",
  KeyQ: "l",
  KeyW: "r",
  KeyE: "l2",
  KeyR: "r2",
  KeyC: "z",
  KeyI: "c_up",
  KeyK: "c_down",
  KeyJ: "c_left",
  KeyL: "c_right",
  Enter: "start",
  ShiftRight: "select",
  ShiftLeft: "select",
  Space: "select",
  // Controle Remoto Samsung / Mídia
  BrowserBack: "b",
  GoBack: "b",
  Escape: "b",
  Backspace: "b",
  Select: "a",
  MediaSelect: "a",
  MediaPlayPause: "start",
  MediaPlay: "start",
  MediaPause: "start",
  Play: "start",
  Pause: "start",
  BrowserHome: "select",
  Home: "select",
  ChannelUp: "x",
  ChannelDown: "y",
};

function processarTecla(code, acao) {
  if (!exposto.ligado) activar();
  if (motor?.acordarAudio) motor.acordarAudio();

  const botao = MAPA_TECLAS_CANONICAS[code];
  if (botao && motor?.tecla) {
    motor.tecla(botao, acao);
  }

  // Despacho redundante para motores com ouvintes no canvas ou window (SNES / GBA / EJS)
  if (exposto.maquina === "snes" || exposto.maquina === "gba" || exposto.maquina === "n64" || exposto.maquina === "ps1") {
    let snesCode = code;
    if (code === "BrowserBack" || code === "GoBack" || code === "Escape" || code === "Backspace") {
      snesCode = "KeyZ";
    } else if (code === "Select" || code === "MediaSelect") {
      snesCode = "KeyX";
    } else if (code === "MediaPlayPause" || code === "MediaPlay" || code === "MediaPause" || code === "Play" || code === "Pause") {
      snesCode = "Enter";
    } else if (code === "BrowserHome" || code === "Home") {
      snesCode = "ShiftRight";
    }

    const box = document.getElementById("ejs-box");
    const target = box || ecra || window;
    despacharEventoTeclado(target, acao === "premir" ? "keydown" : "keyup", snesCode);
  }
}

// Mensagens da consola mãe (Arcade.tsx via postMessage)
window.addEventListener("message", (ev) => {
  if (ev.data?.tipo === "acordar_audio") {
    if (!exposto.ligado) activar();
    if (motor?.acordarAudio) motor.acordarAudio();
    return;
  }
  if (ev.data?.tipo === "botao_touch") {
    const { botao, acao } = ev.data;
    if (!exposto.ligado) activar();
    if (motor?.acordarAudio) motor.acordarAudio();
    if (motor?.tecla) motor.tecla(botao, acao);
    return;
  }
  if (ev.data?.tipo === "tecla_evento") {
    const { tipoEvento, code } = ev.data;
    const acao = tipoEvento === "keydown" ? "premir" : "largar";
    processarTecla(code, acao);
  }
});

// Eventos directos no iframe
// Bloqueio rigoroso de arraste, ricochete elástico e duplo toque no iPadOS / Mobile Safari
window.addEventListener("touchmove", (e) => {
  if (e.cancelable) e.preventDefault();
}, { passive: false });

let ultimoToqueCorpo = 0;
window.addEventListener("touchend", (e) => {
  const agora = Date.now();
  if (agora - ultimoToqueCorpo < 320) {
    if (e.cancelable) e.preventDefault();
  }
  ultimoToqueCorpo = agora;
}, { passive: false });

window.addEventListener("gesturestart", (e) => { if (e.cancelable) e.preventDefault(); });
window.addEventListener("gesturechange", (e) => { if (e.cancelable) e.preventDefault(); });

window.addEventListener("keydown", (e) => {
  if (!e.isTrusted) return;
  if (motor?.acordarAudio) motor.acordarAudio();
  if (MAPA_TECLAS_CANONICAS[e.code]) {
    e.preventDefault();
    processarTecla(e.code, "premir");
  }
}, { capture: true });

window.addEventListener("keyup", (e) => {
  if (!e.isTrusted) return;
  if (MAPA_TECLAS_CANONICAS[e.code]) {
    e.preventDefault();
    processarTecla(e.code, "largar");
  }
}, { capture: true });

window.addEventListener("pointerdown", () => {
  if (!exposto.ligado) activar();
  if (motor?.acordarAudio) motor.acordarAudio();
  ecra?.focus?.();
  window.focus();
}, { capture: true });

botaoLigar.addEventListener("click", activar);
if (PARAMS.has("dentro") || ASSUME) {
  activar();
}

ligarRelé();

// Uma página que sai (navegação, fecho, bfcache) não deixa cadáver na sala.
window.addEventListener("pagehide", () => {
  saindo = true;
  clearInterval(batimento);
  pararRelogio();
  try { ws?.close(1001); } catch { /* já fechado */ }
});

// Regressa do bfcache (botão «voltar»): a porta volta a abrir-se.
window.addEventListener("pageshow", (ev) => {
  if (!ev.persisted) return;
  saindo = false;
  if (!ws || ws.readyState > WebSocket.OPEN) ligarRelé();
});

// Ao voltar à frente, a máquina reaparece no relé sem esperar pelo batimento.
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible" || !motor) return;
  enviar({ tipo: "estado", maquina: exposto.maquina, rom: exposto.rom, pausado });
  void fotografar();
});
