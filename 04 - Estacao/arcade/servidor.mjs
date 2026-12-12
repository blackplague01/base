// servidor.mjs — o RELÉ da Sala das Máquinas (:7801).
// Ele NÃO emula: guarda o estado, lê ROMs do disco e leva ordens ao corpo.
// A máquina só arranca quando há um corpo ligado — sem corpo, não há CPU queimada.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  VERSAO, PORTA, HOST, CAMINHO, PAPEL, SILENCIO_MS, validarComando, papelPara,
} from "./src/contrato.mjs";
import { listarTodas, ler, caminhoDe, PASTA_ROMS } from "./src/roms.mjs";
import { servir as servirEstatico } from "./src/estatico.mjs";
import { prender } from "./src/ws.mjs";

const PORTA_EFECTIVA = Number(process.env.ARCADE_PORTA || PORTA);

// ─────────────────────────── Desprender (28/10) ───────────────────────────
// Lição medida, paga a 6 min 32 s + 4 min 43 s de turno preso:
//   `Start-Process node servidor.mjs -RedirectStandardOutput out\rele.log`
// deixa o filho herdar os canais de quem o lançou. Como o relé não morre, o
// bash do agente espera um fim-de-ficheiro que nunca chega — e o turno pendura
// até um abort. A cura não é pedir disciplina a quem lança: é o relé nunca
// segurar esses canais. Sem terminal, ele re-lança-se desacoplado (stdio em
// ficheiro) e sai — o pai vê o fim na hora e o relé fica solto a viver.
if (!process.env.RAVEN_RELE_SOLTO && !process.stdout.isTTY) {
  const RAIZ = path.dirname(fileURLToPath(import.meta.url));
  const OUT = path.join(RAIZ, "out");
  fs.mkdirSync(OUT, { recursive: true });

  const log = fs.openSync(path.join(OUT, "rele.log"), "a");
  const err = fs.openSync(path.join(OUT, "rele.err"), "a");
  fs.writeSync(log, `\n[sala] ---- solto ${new Date().toISOString()} ----\n`);

  // Cortar a herança — o passo que faltava (medido a 28/10: 7 min 48 s presos).
  // No Windows o filho herda TODOS os handles herdáveis do pai, não só os que
  // passamos em stdio. Enquanto este processo tiver abertos os fds 0/1/2 do
  // agente, o neto herda-os e o turno só fecha quando o relé morre. Fechá-los
  // aqui, antes do spawn, é o que liberta o agente na hora.
  for (const fd of [0, 1, 2]) {
    try { fs.closeSync(fd); } catch { /* já fechado ou inexistente */ }
  }

  const filho = spawn(process.execPath, [fileURLToPath(import.meta.url)], {
    cwd: RAIZ,
    detached: true,
    windowsHide: true,
    stdio: ["ignore", log, err],
    env: { ...process.env, RAVEN_RELE_SOLTO: "1" },
  });
  filho.unref();
  fs.writeFileSync(path.join(OUT, "rele.pid"), String(filho.pid));

  // Não saímos às cegas: confirmamos que a porta respondeu (ou que já havia relé).
  // Sem console.* daqui para baixo — os fds estão fechados de propósito.
  const base = `http://${HOST}:${PORTA_EFECTIVA}`;
  const saude = await new Promise((resolve) => {
    const limite = setTimeout(async () => {
      try {
        const r = await fetch(`${base}/health`, { signal: AbortSignal.timeout(800) });
        resolve(r.ok ? await r.json() : null);
      } catch {
        resolve(null);
      }
    }, 1_200);
    filho.once("exit", () => { clearTimeout(limite); resolve(null); });
  });

  if (!saude) {
    fs.writeSync(err, `[sala] não subiu solto — ver out/rele.err\n`);
    process.exit(1);
  }
  fs.writeSync(log, `${JSON.stringify({ solto: true, pid: filho.pid, porta: saude.porta, corpo: saude.corpo })}\n`);
  process.exit(0);
}
const LIMITE_ECRA = 8 * 1024 * 1024;

const sala = {
  versao: VERSAO,
  maquina: null,
  rom: null,
  fps: null,
  pausado: null,
  ultimo_corpo_em: null,
  ecra: null, // { bytes, em }
};

/** @type {Set<import("./src/ws.mjs").Canal>} */
const corpos = new Set();
/** @type {Map<string, {resolver:(v:any)=>void, timer:NodeJS.Timeout}>} */
const pendentes = new Map();
let sequencia = 0;

const dono = () => [...corpos].find((c) => c.dados.papel === PAPEL.dono) || null;
const espelhos = () => [...corpos].filter((c) => c.dados.papel === PAPEL.espelho);

function estadoPublico() {
  const d = dono();
  const fechadoHa = sala.ultimo_corpo_em ? Date.now() - sala.ultimo_corpo_em : null;
  return {
    ok: true,
    versao: sala.versao,
    porta: PORTA_EFECTIVA,
    corpo: d ? "aberto" : "fechado",
    dono: d ? d.dados.nome || "sem nome" : null,
    espelhos: espelhos().length,
    maquina: sala.maquina,
    rom: sala.rom,
    fps: sala.fps,
    pausado: sala.pausado,
    ecra_em: sala.ecra ? new Date(sala.ecra.em).toISOString() : null,
    ultimo_corpo_em: sala.ultimo_corpo_em ? new Date(sala.ultimo_corpo_em).toISOString() : null,
    silencio_ms: fechadoHa,
    regra_do_silencio_ms: SILENCIO_MS,
  };
}

function difundir(obj, excepto = null) {
  for (const c of corpos) if (c !== excepto) c.enviar(obj);
}

/**
 * Um corpo que sobe a dono perdeu o motor (foi mandado parar quando era
 * espelho). Sem isto a sala ficava «aberta» com um dono que não emula nada —
 * e todos os comandos morriam em «não há máquina carregada». Devolvemos-lhe a
 * ROM que a sala tinha, para o jogo continuar em vez de ficar preto.
 */
function reporMaquina(canal) {
  if (!sala.maquina || !sala.rom) return;
  canal.enviar({
    tipo: "carregar",
    maquina: sala.maquina,
    rom: sala.rom,
    url: `/api/rom/${sala.maquina}/${encodeURIComponent(sala.rom)}`,
  });
}

function novoId() {
  return `c${++sequencia}`;
}

function responder(canal, id, corpo) {
  if (!id) return;
  canal.enviar({ ...corpo, id }); // o id por último: nada o apaga
}

function terminarPendente(id, corpo) {
  const p = pendentes.get(id);
  if (!p) return;
  clearTimeout(p.timer);
  pendentes.delete(id);
  p.resolver(corpo);
}

// ────────────────────────────────────────────── corpo (a página que emula)

function rotasWs() {
  return {
  [CAMINHO.corpo](canal) {
    canal.dados.papel = papelPara(corpos.size);
    canal.dados.nome = `corpo-${corpos.size + 1}`;
    corpos.add(canal);
    canal.dados.visto = Date.now();
    sala.ultimo_corpo_em = Date.now();
    canal.enviar({
      tipo: "ola",
      papel: canal.dados.papel,
      versao: sala.versao,
      estado: estadoPublico(),
      roms: listarTodas(),
    });
    console.log(`[sala] corpo ligado (${canal.dados.papel}) — total ${corpos.size}`);

    canal.on("mensagem", (m) => {
      sala.ultimo_corpo_em = Date.now();
      canal.dados.visto = Date.now();
      switch (m?.tipo) {
        case "vivo":
        case "pong":
          break; // batimento ou resposta ao ping: só provam que o corpo está vivo
        case "assumir": {
          // «Quero a máquina.» Quem abre a sala dentro da consola joga nela; o
          // dono anterior desce a espelho e pára o motor. ==Nunca dois a emular.==
          if (canal.dados.papel === PAPEL.dono) break;
          const anterior = dono();
          if (anterior) {
            anterior.dados.papel = PAPEL.espelho;
            anterior.enviar({ tipo: "rebaixamento", papel: PAPEL.espelho });
          }
          canal.dados.papel = PAPEL.dono;
          canal.enviar({ tipo: "promocao", papel: PAPEL.dono });
          canal.enviar({ tipo: "estado", estado: estadoPublico() });
          difundir({ tipo: "estado", estado: estadoPublico() }, canal);
          reporMaquina(canal);
          console.log("[sala] a janela da consola tomou a máquina");
          break;
        }
        case "estado":
          // Só o dono descreve a máquina. Um espelho recém-aberto anuncia
          // «maquina: null» no «ola» e, sem esta guarda, apagava o estado da
          // sala — o comando seguinte morria em «não há máquina carregada».
          if (canal.dados.papel !== PAPEL.dono) break;
          if (m.maquina !== undefined) sala.maquina = m.maquina;
          if (m.rom !== undefined) sala.rom = m.rom;
          if (m.fps !== undefined) sala.fps = m.fps;
          if (m.pausado !== undefined) sala.pausado = m.pausado;
          difundir({ tipo: "estado", estado: estadoPublico() }, canal);
          break;
        case "snapshot": {
          if (typeof m.png !== "string") return;
          const bytes = Buffer.from(m.png, "base64");
          if (bytes.length === 0 || bytes.length > LIMITE_ECRA) return;
          sala.ecra = { bytes, em: Date.now() };
          if (m.id) terminarPendente(m.id, { ok: true, bytes: bytes.length, em: sala.ecra.em });
          break;
        }
        case "resultado":
          if (m.id) terminarPendente(m.id, { ok: m.ok !== false, ...m, id: undefined });
          break;
        case "erro":
          if (m.id) terminarPendente(m.id, { ok: false, erro: m.motivo || "erro no corpo" });
          break;
        default:
          break;
      }
    });

    canal.on("fecho", () => {
      corpos.delete(canal);
      sala.ultimo_corpo_em = Date.now();
      // Se caiu o dono e há espelhos, o mais antigo sobe — a sala não fica cega.
      if (canal.dados.papel === PAPEL.dono) {
        const proximo = espelhos()[0];
        if (proximo) {
          proximo.dados.papel = PAPEL.dono;
          proximo.enviar({ tipo: "promocao", papel: PAPEL.dono });
          reporMaquina(proximo);
          console.log("[sala] o espelho subiu a dono");
        }
      }
      difundir({ tipo: "estado", estado: estadoPublico() });
      console.log(`[sala] corpo saiu — restam ${corpos.size}`);
    });
  },

  // ─────────────────────────────────────────── comando (MCP, consola, tu)

  [CAMINHO.comando](canal) {
    canal.on("mensagem", async (m) => {
      const id = m?.id || novoId();
      const motivo = validarComando(m);
      if (motivo) return responder(canal, id, { ok: false, erro: motivo });

      const d = dono();
      if (!d) {
        return responder(canal, id, {
          ok: false,
          erro: "a sala está fechada — nenhum corpo ligado",
          corpo: "fechado",
        });
      }

      if (m.tipo === "carregar") {
        let ficheiro, st;
        try {
          ficheiro = caminhoDe(m.maquina, m.rom);
          st = fs.statSync(ficheiro);
        } catch (e) {
          return responder(canal, id, { ok: false, erro: e.message });
        }
        const espera = aguardar(id, st.size > 50_000_000 ? 60_000 : 25_000);
        const urlRom = `/api/rom/${m.maquina}/${encodeURIComponent(m.rom)}`;
        const ordem = { tipo: "carregar", id, maquina: m.maquina, rom: m.rom, url: urlRom };
        // Para cartuchos minúsculos (NES / homebrew <= 256KB), mantém bytes para retrocompatibilidade
        if (m.maquina === "nes" || st.size <= 256 * 1024) {
          const bytes = fs.readFileSync(ficheiro);
          ordem.bytes = bytes.toString("base64");
        }
        d.enviar(ordem);
        return responder(canal, id, await espera);
      }

      if (m.tipo === "snapshot" && sala.ecra && Date.now() - sala.ecra.em < 1_500) {
        return responder(canal, id, { ok: true, bytes: sala.ecra.bytes.length, em: sala.ecra.em, recente: true });
      }

      const espera = aguardar(id, m.tipo === "esperar" ? 20_000 : 5_000);
      d.enviar({ ...m, id });
      responder(canal, id, await espera);
    });
  },
  };
}

function aguardar(id, ms) {
  return new Promise((resolver) => {
    const timer = setTimeout(() => {
      pendentes.delete(id);
      resolver({ ok: false, erro: "o corpo não respondeu a tempo" });
    }, ms);
    pendentes.set(id, { resolver, timer });
  });
}

// ──────────────────────────────────────────────────── HTTP (estado e olhos)

function html() {
  return `<!doctype html><html lang="pt"><head><meta charset="utf-8">
<title>Sala das Máquinas</title>
<style>
:root{color-scheme:dark}
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0a0d;color:#d8cfc4;
font:15px/1.55 ui-monospace,Consolas,monospace}
main{width:min(680px,92vw);padding:28px 30px;border:1px solid #2a2430;border-radius:14px;background:#121016}
h1{margin:0 0 4px;font-size:19px;letter-spacing:.06em;color:#e8dcc8}
p.sub{margin:0 0 20px;color:#7d7480;font-size:12px}
table{width:100%;border-collapse:collapse;font-size:13px}
td{padding:5px 0;vertical-align:top}
td:first-child{color:#7d7480;width:42%}
.aberto{color:#8fd6a8}.fechado{color:#c98080}
ul{margin:6px 0 0;padding-left:18px;color:#a99fa6}
</style></head><body><main>
<h1>A Sala das Máquinas</h1>
<p class="sub">relé :${PORTA_EFECTIVA} · não emula · versão ${VERSAO}</p>
<table id="t"><tr><td>a ler…</td></tr></table>
<script>
const t=document.getElementById('t');
const linha=(k,v,cls='')=>\`<tr><td>\${k}</td><td class="\${cls}">\${v??'—'}</td></tr>\`;
async function ver(){
  try{
    const h=await (await fetch('/health')).json();
    const r=await (await fetch('/api/roms')).json();
    const lista=[...r.nes.map(x=>'NES · '+x.nome),...r.snes.map(x=>'SNES · '+x.nome)];
    t.innerHTML=
      linha('corpo',h.corpo,h.corpo)+
      linha('dono',h.dono)+linha('espelhos',h.espelhos)+
      linha('máquina',h.maquina)+linha('rom',h.rom)+
      linha('fps',h.fps)+linha('último ecrã',h.ecra_em?new Date(h.ecra_em).toLocaleTimeString():'—')+
      '<tr><td>roms no disco</td><td>'+(lista.length?('<ul>'+lista.map(x=>'<li>'+x+'</li>').join('')+'</ul>'):'nenhuma')+'</td></tr>';
  }catch(e){ t.innerHTML=linha('relé','sem resposta','fechado'); }
}
ver(); setInterval(ver,2000);
</script></main></body></html>`;
}

const ORIGEM_CASA = /^https?:\/\/(127\.0\.0\.1|localhost|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|[a-zA-Z0-9.-]+\.local)(:\d+)?$/;

const HOST_OUVIR = process.env.ARCADE_HOST || "0.0.0.0";

const servidor = http.createServer((req, res) => {
  const hostAtual = req.headers.host || `${HOST}:${PORTA_EFECTIVA}`;
  const caminho = new URL(req.url, `http://${hostAtual}`).pathname;
  // A consola (:5173 em dev, :8770 em produção, iPad/LAN) lê o estado daqui.
  const origem = req.headers.origin;
  const cors = origem && ORIGEM_CASA.test(origem)
    ? {
        "access-control-allow-origin": origem,
        "access-control-allow-methods": "GET, POST, OPTIONS",
        "access-control-allow-headers": "content-type",
        vary: "origin",
      }
    : {
        "access-control-allow-origin": "*",
        "access-control-allow-methods": "GET, POST, OPTIONS",
        "access-control-allow-headers": "content-type",
      };

  if (req.method === "OPTIONS") {
    res.writeHead(204, cors);
    res.end();
    return;
  }

  const enviar = (codigo, tipo, corpo) => {
    res.writeHead(codigo, { "content-type": tipo, "cache-control": "no-store", ...cors });
    res.end(corpo);
  };

  if (caminho === CAMINHO.health) {
    return enviar(200, "application/json; charset=utf-8", JSON.stringify(estadoPublico()));
  }
  if (caminho === CAMINHO.roms) {
    return enviar(200, "application/json; charset=utf-8", JSON.stringify(listarTodas()));
  }
  if (caminho.startsWith("/api/rom/")) {
    const resto = caminho.slice("/api/rom/".length);
    const barra = resto.indexOf("/");
    if (barra === -1) return enviar(404, "text/plain; charset=utf-8", "máquina inválida");
    const maquina = resto.slice(0, barra);
    const nome = decodeURIComponent(resto.slice(barra + 1));
    try {
      const ficheiro = caminhoDe(maquina, nome);
      const st = fs.statSync(ficheiro);
      res.writeHead(200, {
        "content-type": "application/octet-stream",
        "content-length": st.size,
        "cache-control": "no-store",
        ...cors,
      });
      fs.createReadStream(ficheiro).pipe(res);
      return;
    } catch (e) {
      return enviar(404, "text/plain; charset=utf-8", e.message);
    }
  }
  if (caminho === CAMINHO.ecra) {
    if (!sala.ecra) return enviar(404, "text/plain; charset=utf-8", "ainda não há ecrã");
    return enviar(200, "image/png", sala.ecra.bytes);
  }
  if (caminho === "/" || caminho === "/index.html") {
    return enviar(200, "text/html; charset=utf-8", html());
  }

  // O corpo e os seus motores (lista branca em src/estatico.mjs).
  const estatico = servirEstatico(caminho === "/corpo.html" ? "/public/corpo.html" : caminho);
  if (estatico) return enviar(200, estatico.tipo, estatico.bytes);

  return enviar(404, "text/plain; charset=utf-8", "não há nada aqui");
});

prender(servidor, rotasWs());

servidor.on("clientError", (e, socket) => {
  if (socket.writable) socket.end("HTTP/1.1 400 Bad Request\r\n\r\n");
});

servidor.listen(PORTA_EFECTIVA, HOST_OUVIR, () => {
  console.log(`[sala] relé em http://${HOST_OUVIR}:${PORTA_EFECTIVA} · roms em ${PASTA_ROMS}`);
  console.log("[sala] sem corpo ligado: não emula, não aquece.");
});

// Varredura: o relé PERGUNTA («estás aí?») em vez de esperar pelo batimento.
// As mensagens chegam mesmo a um separador em segundo plano (ao contrário dos
// temporizadores, que o Chrome atrasa); um corpo congelado em bfcache não
// responde. Calado 25 s, sai da sala.
const VARRE_MS = 4_000;
const PING_MS = 8_000;
const CALADO_MS = 25_000;
const varre = setInterval(() => {
  const agora = Date.now();
  for (const c of corpos) {
    const calado = agora - (c.dados.visto || 0);
    if (calado > CALADO_MS) {
      console.log(`[sala] corpo calado há ${Math.round(calado / 1000)} s — expulso`);
      c.fechar(1001);
    } else if (calado > PING_MS) {
      c.enviar({ tipo: "ping" });
    }
  }
}, VARRE_MS);
varre.unref();

for (const sinal of ["SIGINT", "SIGTERM"]) {
  process.on(sinal, () => {
    console.log(`\n[sala] ${sinal} — a fechar.`);
    for (const c of corpos) c.fechar(1001);
    servidor.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 1_500).unref();
  });
}
