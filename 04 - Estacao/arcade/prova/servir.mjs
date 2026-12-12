// servir.mjs — um servidor estatico de 40 linhas, so para as provas.
// Nao e o rele (F2). Nao emula. Nao sabe de ROMs. Serve ficheiros e cala-se.

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const porta = Number(process.env.PORTA ?? process.argv[2] ?? 7833);

const TIPOS = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".nes": "application/octet-stream",
  ".sfc": "application/octet-stream",
  ".wasm": "application/wasm",
};

const servidor = http.createServer((req, res) => {
  const url = decodeURIComponent((req.url ?? "/").split("?")[0]);
  if (url === "/health") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ ok: true, raiz, porta }));
    return;
  }
  const alvo = path.resolve(raiz, "." + (url === "/" ? "/prova/nes.html" : url));
  if (!alvo.startsWith(raiz)) {
    res.writeHead(403).end("fora da casa");
    return;
  }
  fs.readFile(alvo, (erro, dados) => {
    if (erro) {
      res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      res.end("nao encontrado: " + url);
      return;
    }
    res.writeHead(200, {
      "content-type": TIPOS[path.extname(alvo).toLowerCase()] ?? "application/octet-stream",
      "cache-control": "no-store",
    });
    res.end(dados);
  });
});

servidor.listen(porta, "127.0.0.1", () => {
  console.log(`provas em http://127.0.0.1:${porta}/prova/nes.html`);
});
