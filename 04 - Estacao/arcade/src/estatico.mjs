// estatico.mjs — serve os ficheiros do corpo. Só o que está numa lista branca.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(AQUI, "..");

const TIPOS = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".wasm": "application/wasm",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".map": "application/json; charset=utf-8",
  ".data": "application/octet-stream",
};

/** prefixo do URL → pasta no disco. Nada fora daqui é servido. */
const ROTAS = [
  ["/public/", path.join(RAIZ, "public")],
  ["/src/", path.join(RAIZ, "src")],
  ["/vendor/jsnes/", path.join(RAIZ, "node_modules", "jsnes", "dist")],
  ["/vendor/snes9x/", path.join(RAIZ, "node_modules", "@wasm-gaming", "snes9x-wasm", "dist", "snes9x")],
  ["/vendor/mgba/", path.join(RAIZ, "node_modules", "@wasm-gaming", "mgba-wasm", "dist", "mgba")],
  ["/vendor/emulatorjs/", path.join(RAIZ, "node_modules", "@emulatorjs", "emulatorjs", "data")],
  ["/vendor/core-n64/", path.join(RAIZ, "node_modules", "@emulatorjs", "core-mupen64plus_next")],
  ["/vendor/core-ps1/", path.join(RAIZ, "node_modules", "@emulatorjs", "core-pcsx_rearmed")],
];

/** Devolve {bytes, tipo} ou null. */
export function servir(urlPath) {
  const rota = ROTAS.find(([p]) => urlPath.startsWith(p));
  if (!rota) return null;
  const [prefixo, pasta] = rota;
  const resto = decodeURIComponent(urlPath.slice(prefixo.length));
  const alvo = path.resolve(pasta, resto);
  const dentro = path.relative(pasta, alvo);
  if (dentro.startsWith("..") || path.isAbsolute(dentro)) return null;
  if (!fs.existsSync(alvo) || !fs.statSync(alvo).isFile()) return null;
  return {
    bytes: fs.readFileSync(alvo),
    tipo: TIPOS[path.extname(alvo).toLowerCase()] || "application/octet-stream",
  };
}
