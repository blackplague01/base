// ───────────────────────────────────────────────────────────────────────────
//  prova.mjs — o gate F1 da Sala das Maquinas (NES, sem browser).
//
//  Carrega a ROM da casa, corre 120 frames e exige tres coisas:
//    1. o ecra tem 256x240;
//    2. nao e liso (variancia > 0, mais de uma cor);
//    3. mudou entre o frame 0 e o frame 120 (sha diferente).
//
//  ==Se qualquer uma falhar, sai com 1 e diz por que.== Nao ha "quase passou".
// ───────────────────────────────────────────────────────────────────────────

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PNG } from "pngjs";
import { NES } from "jsnes";
import { bgrParaRGBA, retrato, LARGURA, ALTURA } from "../src/cor.mjs";

const aqui = path.dirname(fileURLToPath(import.meta.url));
const raiz = path.resolve(aqui, "..");
const romPath = process.argv[2] ?? path.join(raiz, "roms", "homebrew", "raven_teste.nes");
const outDir = path.join(raiz, "out");

const ROM = fs.readFileSync(romPath);

let buf = null;
const nes = new NES({ onFrame: (b) => { buf = b; }, emulateSound: false });
nes.loadROM(new Uint8Array(ROM));

const capturar = (frame) => {
  for (let i = 0; i < 120; i++) nes.frame();      // avanca, capturando no fim
  return Uint8Array.from(bgrParaRGBA(buf));
};

// frame 0 (depois do arranque) e frame 120
nes.frame();
const rgba0 = Uint8Array.from(bgrParaRGBA(buf));
for (let i = 0; i < 120; i++) nes.frame();
const rgba120 = Uint8Array.from(bgrParaRGBA(buf));

const r0 = retrato(rgba0);
const r120 = retrato(rgba120);

const falhas = [];
if (r0.largura !== LARGURA || r0.altura !== ALTURA) {
  falhas.push(`dimensoes ${r0.largura}x${r0.altura}, esperava ${LARGURA}x${ALTURA}`);
}
if (r0.cores < 2 || r120.cores < 2) {
  falhas.push(`ecra liso (frame0=${r0.cores} cores, frame120=${r120.cores} cores)`);
}
if (r0.variancia <= 0 || r120.variancia <= 0) {
  falhas.push(`variancia zero (frame0=${r0.variancia}, frame120=${r120.variancia})`);
}
if (r0.sha === r120.sha) {
  falhas.push(`nada mudou em 120 frames (sha ${r0.sha} nos dois)`);
}

fs.mkdirSync(outDir, { recursive: true });

const gravar = (nome, rgba) => {
  const png = new PNG({ width: LARGURA, height: ALTURA });
  png.data = Buffer.from(rgba);
  const destino = path.join(outDir, nome);
  fs.writeFileSync(destino, PNG.sync.write(png));
  return destino;
};

const f0 = gravar("nes_frame0.png", rgba0);
const f120 = gravar("nes_frame120.png", rgba120);

console.log(`ROM: ${path.basename(romPath)} (${ROM.length} bytes)`);
console.log(`frame 0  : ${JSON.stringify(r0)}`);
console.log(`frame 120: ${JSON.stringify(r120)}`);
console.log(`escrito  : ${f0}`);
console.log(`escrito  : ${f120}`);

if (falhas.length) {
  console.error("\nFALHOU:");
  for (const f of falhas) console.error("  - " + f);
  process.exit(1);
}

console.log("\nPASSOU — a maquina respira: o ecra tem estrutura e muda no tempo.");
process.exit(0);
