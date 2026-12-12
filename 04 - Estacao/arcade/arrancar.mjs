// arrancar.mjs — arranca o relé DESACOPLADO e sai. Um comando; nunca prende.
//
// A lição de 28/10, paga três vezes (6 min 32 s, 4 min 43 s, 7 min 48 s e 3 min 20 s
// de turno preso): não basta `detached` + `unref`. No Windows o filho herda TODOS os
// handles herdáveis do pai — não só os que passamos em `stdio`. Enquanto o relé viver
// com uma cópia do pipe do agente, o bash nunca vê o fim-de-ficheiro e o turno pendura
// até um abort.
//
// A cura é cortar a herança ANTES do spawn: fechamos os fds 0/1/2 deste processo.
// O relé nasce sem nada do agente; o comando termina em ~0,2 s e a sala fica viva.
// Por isso daqui para baixo não há `console.*` — os fds estão fechados de propósito.
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PORTA, HOST } from "./src/contrato.mjs";

const RAIZ = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(RAIZ, "out");
fs.mkdirSync(OUT, { recursive: true });

const BASE = `http://${HOST}:${PORTA}`;

/** Já há um relé vivo nesta porta? Então não se arranca outro. */
async function jaVivo() {
  try {
    const r = await fetch(`${BASE}/health`, { signal: AbortSignal.timeout(700) });
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  }
}

const existente = await jaVivo();
if (existente) {
  const pid = Number(fs.readFileSync(path.join(OUT, "rele.pid"), "utf8").trim()) || null;
  console.log(JSON.stringify({ ja_estava: true, pid, porta: existente.porta, corpo: existente.corpo }));
  process.exit(0);
}

const log = fs.openSync(path.join(OUT, "rele.log"), "a");
const err = fs.openSync(path.join(OUT, "rele.err"), "a");
fs.writeSync(log, `\n[sala] ---- arranque ${new Date().toISOString()} ----\n`);

// ── A tesourada (28/10) ──────────────────────────────────────────────────
// Fechar os canais herdados deste processo antes de criar o relé. Sem isto, o
// neto herda o pipe do agente e o turno só fecha quando o relé morre.
for (const fd of [0, 1, 2]) {
  try { fs.closeSync(fd); } catch { /* já fechado ou inexistente */ }
}

const filho = spawn(process.execPath, [path.join(RAIZ, "servidor.mjs")], {
  cwd: RAIZ,
  detached: true,
  windowsHide: true,
  stdio: ["ignore", log, err],
  env: { ...process.env, RAVEN_RELE_SOLTO: "1" },
});
filho.unref();

let caiu = null;
filho.once("exit", (codigo, sinal) => { caiu = { codigo, sinal }; });

fs.writeFileSync(path.join(OUT, "rele.pid"), String(filho.pid));

// Espera só o suficiente para saber se ele caiu à nascença (porta ocupada, erro de sintaxe).
const saude = await new Promise((resolve) => {
  const limite = setTimeout(async () => resolve(await jaVivo()), 1_200);
  filho.once("exit", () => { clearTimeout(limite); resolve(null); });
});

if (!saude) {
  const motivo = caiu ? `o relé caiu (código ${caiu.codigo})` : "o relé não respondeu em 1,2 s";
  fs.writeSync(err, `[arrancar] ${motivo} — ver out/rele.err\n`);
  process.exit(1);
}

fs.writeSync(log, `[arrancar] ${JSON.stringify({ arrancado: true, pid: filho.pid, porta: saude.porta, corpo: saude.corpo })}\n`);
process.exit(0);
