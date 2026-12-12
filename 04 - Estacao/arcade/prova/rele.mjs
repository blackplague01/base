// rele.mjs — a prova do relé (F2). Sem browser, sem emulador: só o contrato.
// Corre: node prova/rele.mjs   (sai 0 só se TODAS as asserções passarem)
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORTA = Number(process.env.PROVA_PORTA || 7814);
const BASE = `http://127.0.0.1:${PORTA}`;
const WS = (p) => `ws://127.0.0.1:${PORTA}${p}`;

let falhas = 0;
const ok = (cond, texto, extra = "") => {
  console.log(`${cond ? "  ok  " : " FALHA"} · ${texto}${extra ? ` — ${extra}` : ""}`);
  if (!cond) falhas++;
};

const json = async (url) => {
  const r = await fetch(url);
  return { status: r.status, corpo: await r.json() };
};

function ligar(caminho) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(WS(caminho));
    const fila = [];
    const esperas = [];
    const obj = {
      ws,
      enviar: (o) => ws.send(JSON.stringify(o)),
      fechar: () => ws.close(),
      recebidos: fila,
      /** Espera a próxima mensagem que satisfaça `filtro`. */
      esperar(filtro = () => true, ms = 4000) {
        const idx = fila.findIndex(filtro);
        if (idx >= 0) return Promise.resolve(fila.splice(idx, 1)[0]);
        return new Promise((res, rej) => {
          const t = setTimeout(() => rej(new Error(`timeout à espera em ${caminho}`)), ms);
          esperas.push({ filtro, res: (v) => { clearTimeout(t); res(v); } });
        });
      },
    };
    ws.addEventListener("message", (ev) => {
      let m;
      try { m = JSON.parse(ev.data); } catch { return; }
      const i = esperas.findIndex((e) => e.filtro(m));
      if (i >= 0) esperas.splice(i, 1)[0].res(m);
      else fila.push(m);
    });
    ws.addEventListener("open", () => resolve(obj));
    ws.addEventListener("error", () => reject(new Error(`não ligou a ${caminho}`)));
  });
}

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

async function esperarServidor() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`${BASE}/health`);
      if (r.ok) return;
    } catch { /* ainda não subiu */ }
    await dormir(100);
  }
  throw new Error("o relé não subiu em 6 s");
}

const srv = spawn(process.execPath, ["servidor.mjs"], {
  cwd: RAIZ,
  // RAVEN_RELE_SOLTO: a prova quer o relé COMO FILHO, para o poder matar no fim.
  // Sem esta flag o servidor re-lançava-se desacoplado (a cura de 28/10), o filho
  // morria e o neto ficava vivo a segurar os canais do teste — e o `node` da prova
  // só fechava 98 s depois, em erro.
  env: { ...process.env, ARCADE_PORTA: String(PORTA), RAVEN_RELE_SOLTO: "1" },
  stdio: ["ignore", "pipe", "pipe"],
});
srv.stdout.on("data", (b) => process.stdout.write(`  [rele] ${b}`));
srv.stderr.on("data", (b) => process.stderr.write(`  [rele!] ${b}`));

try {
  await esperarServidor();

  // ── 1. parado: fechado, e dizendo a verdade sobre as ROMs do disco
  let h = await json(`${BASE}/health`);
  ok(h.status === 200 && h.corpo.ok === true, "GET /health responde 200");
  ok(h.corpo.corpo === "fechado", "sem corpo, a sala declara-se fechada", `corpo=${h.corpo.corpo}`);
  ok(h.corpo.maquina === null && h.corpo.rom === null, "sem máquina e sem rom inventadas");

  const roms = await json(`${BASE}/api/roms`);
  const nomesNes = roms.corpo.nes.map((r) => r.nome);
  ok(nomesNes.includes("raven_teste.nes"), "GET /api/roms vê a ROM da casa", nomesNes.join(", ") || "nenhuma");
  ok(Array.isArray(roms.corpo.snes), "GET /api/roms devolve as duas máquinas");

  // ── 2. comando sem corpo: recusado com motivo, não com silêncio
  const c1 = await ligar("/comando");
  c1.enviar({ id: "a1", tipo: "tecla", botao: "start" });
  const r1 = await c1.esperar((m) => m.id === "a1");
  ok(r1.ok === false && /fechada/.test(r1.erro), "comando sem corpo é recusado com motivo", r1.erro);

  // ── 3. dois corpos: o primeiro é dono, o segundo é espelho
  const corpoA = await ligar("/corpo");
  const olaA = await corpoA.esperar((m) => m.tipo === "ola");
  ok(olaA.papel === "dono", "o primeiro corpo é dono", olaA.papel);

  const corpoB = await ligar("/corpo");
  const olaB = await corpoB.esperar((m) => m.tipo === "ola");
  ok(olaB.papel === "espelho", "o segundo corpo é espelho", olaB.papel);

  h = await json(`${BASE}/health`);
  ok(h.corpo.corpo === "aberto", "com corpo ligado, a sala abre", h.corpo.corpo);
  ok(h.corpo.espelhos === 1, "o relé conta um espelho", `espelhos=${h.corpo.espelhos}`);

  // ── 4. carregar: os bytes vêm do DISCO, não do pedido
  const pedido = { id: "a2", tipo: "carregar", maquina: "nes", rom: "raven_teste.nes" };
  c1.enviar(pedido);
  const ordem = await corpoA.esperar((m) => m.tipo === "carregar");
  const bytes = Buffer.from(ordem.bytes, "base64");
  ok(bytes.length > 16_000, "o corpo recebeu a ROM do disco", `${bytes.length} bytes`);
  ok(bytes.subarray(0, 4).equals(Buffer.from([0x4e, 0x45, 0x53, 0x1a])), "e é mesmo um cartucho NES (NES\\x1a)");
  corpoA.enviar({ tipo: "resultado", id: ordem.id, ok: true });
  const r2 = await c1.esperar((m) => m.id === "a2", 12_000);
  ok(r2.ok === true, "o comando de carregar fecha com resultado");

  // ── 5. o caminho não entra na sala
  c1.enviar({ id: "a3", tipo: "carregar", maquina: "nes", rom: "..\\..\\servidor.py" });
  const r3 = await c1.esperar((m) => m.id === "a3");
  ok(r3.ok === false && /nome de ficheiro|não é um caminho/.test(r3.erro || ""), "uma travessia de caminho é recusada", r3.erro);

  // ── 6. o ecrã: o corpo manda, /ecra.png devolve-o intacto
  const png = fs.readFileSync(path.join(RAIZ, "out", "nes_frame120.png")).toString("base64");
  corpoA.enviar({ tipo: "snapshot", png });
  await dormir(150);
  const resp = await fetch(`${BASE}/ecra.png`);
  const devolvido = Buffer.from(await resp.arrayBuffer());
  ok(resp.status === 200 && resp.headers.get("content-type") === "image/png", "GET /ecra.png serve a última captura");
  ok(devolvido.length === Buffer.from(png, "base64").length, "e com os mesmos bytes", `${devolvido.length} B`);

  // ── 7. o dono cai: o espelho sobe, a sala não fica cega
  corpoA.fechar();
  const promo = await corpoB.esperar((m) => m.tipo === "promocao", 4000).catch(() => null);
  ok(promo?.papel === "dono", "quando o dono cai, o espelho sobe a dono");
  h = await json(`${BASE}/health`);
  ok(h.corpo.corpo === "aberto" && h.corpo.espelhos === 0, "a sala continua aberta com o novo dono", JSON.stringify({ corpo: h.corpo.corpo, espelhos: h.corpo.espelhos }));

  // ── 8. tudo fecha: volta ao silêncio, e o relé não morre
  corpoB.fechar();
  c1.fechar();
  await dormir(300);
  h = await json(`${BASE}/health`);
  ok(h.corpo.corpo === "fechado", "sem corpos, a sala volta a fechar", h.corpo.corpo);
  ok(h.status === 200, "e o relé continua vivo (sem crash)");
} catch (e) {
  console.error(`\n EXPLODIU · ${e.stack || e.message}`);
  falhas++;
} finally {
  srv.kill();
}

console.log(`\n${falhas === 0 ? "PASSOU" : `FALHOU (${falhas})`} — prova do relé em :${PORTA}`);
process.exit(falhas === 0 ? 0 : 1);
