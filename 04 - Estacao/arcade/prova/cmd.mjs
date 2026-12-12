// cmd.mjs — uma ordem à sala, da linha de comando. É a boca que o MCP vai usar.
//
//   node prova/cmd.mjs health
//   node prova/cmd.mjs roms
//   node prova/cmd.mjs carregar maquina=nes rom=raven_teste.nes
//   node prova/cmd.mjs tecla botao=start acao=pulsar
//   node prova/cmd.mjs esperar frames=180
//   node prova/cmd.mjs snapshot
//
// Sai 0 se a sala disse ok, 1 se recusou. Imprime sempre a resposta em JSON.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BASE = process.env.ARCADE_URL || "http://127.0.0.1:7801";
const WSURL = BASE.replace(/^http/, "ws") + "/comando";

const [tipo, ...pares] = process.argv.slice(2);
if (!tipo) {
  console.error("uso: node prova/cmd.mjs <tipo> [campo=valor …]");
  process.exit(2);
}

const campos = {};
for (const p of pares) {
  const i = p.indexOf("=");
  if (i < 0) continue;
  const k = p.slice(0, i);
  const v = p.slice(i + 1);
  campos[k] = v === "true" ? true : v === "false" ? false : /^-?\d+$/.test(v) ? Number(v) : v;
}

if (tipo === "health") {
  const r = await fetch(`${BASE}/health`);
  console.log(JSON.stringify(await r.json(), null, 2));
  process.exit(r.ok ? 0 : 1);
}

if (tipo === "roms") {
  const r = await fetch(`${BASE}/api/roms`);
  console.log(JSON.stringify(await r.json(), null, 2));
  process.exit(r.ok ? 0 : 1);
}

const id = `cli-${Date.now()}`;
const ws = new WebSocket(WSURL);

const saida = await new Promise((resolve) => {
  const limite = setTimeout(() => resolve({ ok: false, erro: "sem resposta do relé em 25 s" }), 25_000);
  ws.addEventListener("open", () => ws.send(JSON.stringify({ id, tipo, ...campos })));
  ws.addEventListener("message", (ev) => {
    let m;
    try { m = JSON.parse(ev.data); } catch { return; }
    if (m.id !== id) return;
    clearTimeout(limite);
    resolve(m);
  });
  ws.addEventListener("error", () => {
    clearTimeout(limite);
    resolve({ ok: false, erro: `o relé não está em ${BASE}` });
  });
});
ws.close();

// Snapshot: buscar a imagem e guardá-la — «ter olhos» é ter o ficheiro.
if (tipo === "snapshot" && saida.ok) {
  const r = await fetch(`${BASE}/ecra.png`);
  if (r.ok) {
    const bytes = Buffer.from(await r.arrayBuffer());
    fs.mkdirSync(path.join(RAIZ, "out"), { recursive: true });
    const alvo = path.join(RAIZ, "out", `ecra-${new Date().toISOString().replace(/[:.]/g, "-")}.png`);
    fs.writeFileSync(alvo, bytes);
    saida.ficheiro = alvo;
    saida.bytes = bytes.length;
  }
}

console.log(JSON.stringify(saida, null, 2));
process.exit(saida.ok ? 0 : 1);
