// ───────────────────────────────────────────────────────────────────────────
//  cor.mjs — as funcoes puras da Sala das Maquinas.
//
//  O jsnes entrega o framebuffer como Uint32Array em BGR (0x00BBGGRR) porque o
//  destino natural era o ImageData do canvas (ABGR little-endian). Aqui
//  separa-se essa conversao do emulador e dos dois motores: e a unica forma de
//  a poder provar sem browser.
// ───────────────────────────────────────────────────────────────────────────

export const LARGURA = 256;
export const ALTURA = 240;
export const PIXEIS = LARGURA * ALTURA;

/** Converte o framebuffer BGR do jsnes para RGBA pronto para ImageData. */
export function bgrParaRGBA(buf, saida = new Uint8ClampedArray(PIXEIS * 4)) {
  if (buf.length !== PIXEIS) {
    throw new Error(`framebuffer com ${buf.length} pixeis; esperava ${PIXEIS}`);
  }
  for (let i = 0, j = 0; i < PIXEIS; i++, j += 4) {
    const v = buf[i];
    saida[j] = v & 0xff;          // R
    saida[j + 1] = (v >> 8) & 0xff; // G
    saida[j + 2] = (v >> 16) & 0xff; // B
    saida[j + 3] = 0xff;           // A
  }
  return saida;
}

/** FNV-1a de 32 bits — barato, estavel e igual no Node e no browser. */
export function fnv1a(bytes) {
  let h = 0x811c9dc5;
  for (let i = 0; i < bytes.length; i++) {
    h ^= bytes[i];
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

/**
 * O retrato de um ecra: quantas cores tem, quanto varia a luminancia, e uma
 * impressao digital. ==Um ecra liso tem variancia 0 — e isso e uma falha, nao
 * um ecra.==
 */
export function retrato(rgba) {
  const cores = new Set();
  let soma = 0;
  let somaQuad = 0;
  const n = rgba.length / 4;
  for (let j = 0; j < rgba.length; j += 4) {
    const lum = 0.2126 * rgba[j] + 0.7152 * rgba[j + 1] + 0.0722 * rgba[j + 2];
    soma += lum;
    somaQuad += lum * lum;
    cores.add((rgba[j] << 16) | (rgba[j + 1] << 8) | rgba[j + 2]);
  }
  const media = soma / n;
  const variancia = somaQuad / n - media * media;
  return {
    largura: LARGURA,
    altura: ALTURA,
    cores: cores.size,
    media: Number(media.toFixed(2)),
    variancia: Number(variancia.toFixed(2)),
    sha: fnv1a(rgba),
  };
}
