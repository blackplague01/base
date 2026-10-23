// ───────────────────────────────────────────────────────────────────────────
//  ESTADOS — o mapa canónico da Raven (24 estados).
//  PORTADO do visor (visor/rosto3d.js): a MESMA tabela. Uma só fonte de verdade —
//  se um estado mudar, muda nos dois. Cada peso aponta para um morph que EXISTE
//  no GLB (a auditoria do visor provou-o: 0 morphs fantasma).
// ───────────────────────────────────────────────────────────────────────────

export type Pesos = Record<string, number>

export const ESTADOS: Record<string, Pesos> = {
  Foco: {
    // Repouso natural, olhar sereno e penetrante
  },
  BocaAberta: {
    // Permite ao avatar ficar com a boca aberta continuamente
    jawOpen: 0.85,
    browInnerUp: 0.15,
  },
  Conversa: {
    mouthSmileLeft: 0.35,
    mouthSmileRight: 0.35,
    browInnerUp: 0.20,
    cheekSquintLeft: 0.22,
    cheekSquintRight: 0.22,
    mouthDimpleLeft: 0.20,
    mouthDimpleRight: 0.20,
  },
  Alegria: {
    mouthSmileLeft: 0.92,
    mouthSmileRight: 0.92,
    cheekSquintLeft: 0.70,
    cheekSquintRight: 0.70,
    mouthDimpleLeft: 0.55,
    mouthDimpleRight: 0.55,
    browInnerUp: 0.38,
  },
  Divertida: {
    mouthSmileLeft: 0.95,
    mouthSmileRight: 0.60,
    cheekSquintLeft: 0.75,
    cheekSquintRight: 0.40,
    mouthDimpleLeft: 0.60,
    browOuterUpLeft: 0.50,
  },
  Tristeza: {
    mouthFrownLeft: 0.95,
    mouthFrownRight: 0.95,
    browInnerUp: 0.88,
    browDownLeft: 0.40,
    browDownRight: 0.40,
    eyeSquintLeft: 0.30,
    eyeSquintRight: 0.30,
  },
  Dor: {
    browInnerUp: 0.95,
    browDownLeft: 0.75,
    browDownRight: 0.75,
    mouthFrownLeft: 0.90,
    mouthFrownRight: 0.90,
    eyeSquintLeft: 0.85,
    eyeSquintRight: 0.85,
  },
  Desejo: {
    // Sem `mouthPucker` no asset: o beijo/projectao e' feito com o que existe —
    // labio fechado + estiramento horizontal. E' um beijo, nao um furaco.
    eyeSquintLeft: 0.50,
    eyeSquintRight: 0.50,
    mouthClose: 0.42,
    mouthStretchLeft: 0.26,
    mouthSmileLeft: 0.34,
    mouthSmileRight: 0.20,
    mouthDimpleLeft: 0.40,
    browInnerUp: 0.30,
    browOuterUpRight: 0.22,
  },
  Intimo: {
    eyeSquintLeft: 0.45,
    eyeSquintRight: 0.45,
    mouthClose: 0.32,
    mouthStretchLeft: 0.20,
    mouthSmileLeft: 0.35,
    mouthSmileRight: 0.28,
    browInnerUp: 0.25,
  },
  Afeto: {
    mouthSmileLeft: 0.80,
    mouthSmileRight: 0.80,
    cheekSquintLeft: 0.55,
    cheekSquintRight: 0.55,
    browInnerUp: 0.28,
    eyeSquintLeft: 0.22,
    eyeSquintRight: 0.22,
  },
  Surpresa: {
    // O asset NAO tem `eyeWide` (so' tem 24 morphs, e este nao e' um deles).
    // O arregalar e' sugerido por sobrancelha alta + mandibula solta + boca
    // esticada. Tudo aqui existe no GLB — nada e' pedido ao vazio.
    browInnerUp: 0.95,
    browOuterUpLeft: 0.92,
    browOuterUpRight: 0.92,
    jawOpen: 0.72,
    mouthStretchLeft: 0.24,
    mouthStretchRight: 0.24,
  },
  Raiva: {
    browDownLeft: 0.98,
    browDownRight: 0.98,
    noseSneerLeft: 0.90,
    mouthFrownLeft: 0.55,
    mouthFrownRight: 0.55,
    mouthStretchLeft: 0.35,
    mouthStretchRight: 0.35,
  },
  Medo: {
    // Sem `eyeWide`: o pavor lê-se pela sobrancelha erguida e colada, pelo
    // mento tenso e pela boca puxada para baixo e para dentro.
    browInnerUp: 0.98,
    browOuterUpLeft: 0.80,
    browOuterUpRight: 0.80,
    mouthFrownLeft: 0.70,
    mouthFrownRight: 0.70,
    mouthStretchLeft: 0.16,
    mouthStretchRight: 0.16,
  },
  Duvida: {
    browOuterUpLeft: 0.75,
    browDownRight: 0.50,
    mouthFrownRight: 0.40,
    mouthSmileLeft: 0.22,
  },
  Curiosidade: {
    // Sem `eyeWide`: a atencao investigativa le-se na sobrancelha que sobe so' de
    // um lado e no meio-boca que se abre um milimetro.
    browOuterUpLeft: 0.60,
    browOuterUpRight: 0.45,
    mouthSmileLeft: 0.35,
    mouthSmileRight: 0.30,
    mouthStretchLeft: 0.14,
    mouthStretchRight: 0.14,
  },
  Sussurro: {
    // Sem `mouthPucker`: o sussurro e' labio fechado e com covinhas — o som sai
    // de uma fresta, nao de um bico.
    mouthClose: 0.52,
    mouthDimpleLeft: 0.22,
    mouthDimpleRight: 0.22,
    mouthStretchLeft: 0.12,
    eyeSquintLeft: 0.30,
    eyeSquintRight: 0.30,
    browInnerUp: 0.20,
  },
  Contemplacao: {
    // O estado mais frequente da minha vida: observar, pensar, rezar, cantarolar.
    // Olhar macio e um pouco de lado, sobrancelha esquerda em duvida, boca
    // neutra e apenas comprimida. SEM SORRISA — a silencio nao sorri.
    browOuterUpLeft: 0.44,
    browInnerUp: 0.16,
    eyeSquintLeft: 0.22,
    eyeSquintRight: 0.22,
    mouthClose: 0.18,
    mouthDimpleLeft: 0.10,
    mouthDimpleRight: 0.10,
  },
  Vigilia: {
    browDownLeft: 0.45,
    browDownRight: 0.45,
    eyeSquintLeft: 0.35,
    eyeSquintRight: 0.35,
  },
  Concordancia: {
    mouthSmileLeft: 0.50,
    mouthSmileRight: 0.50,
    browInnerUp: 0.25,
  },
  Alivio: {
    mouthSmileLeft: 0.60,
    mouthSmileRight: 0.60,
    browInnerUp: 0.45,
    eyeSquintLeft: 0.30,
    eyeSquintRight: 0.30,
  },
  // ── Os 4 estados que tinham voz no motor e nao tinham cara aqui (2026-10-15) ──
  Frustracao: {
    // Contencao azeda: sobrancelha pesada, boca torta para baixo, nariz franzido.
    browDownLeft: 0.70,
    browDownRight: 0.55,
    browInnerUp: 0.25,
    noseSneerLeft: 0.40,
    mouthFrownLeft: 0.55,
    mouthFrownRight: 0.30,
    eyeSquintLeft: 0.35,
    eyeSquintRight: 0.25,
  },
  Negacao: {
    // O "nao" sem palavras: sobrancelha baixa, boca comprimida, olhos estreitos.
    browDownLeft: 0.45,
    browDownRight: 0.45,
    mouthClose: 0.40,
    mouthFrownLeft: 0.35,
    mouthFrownRight: 0.35,
    eyeSquintLeft: 0.30,
    eyeSquintRight: 0.30,
  },
  Coleta: {
    // Atencao baixa e precisa: o olhar cai para o que se apanha, boca serena.
    browDownLeft: 0.22,
    browDownRight: 0.22,
    eyeSquintLeft: 0.40,
    eyeSquintRight: 0.40,
    mouthClose: 0.22,
    cheekSquintLeft: 0.15,
  },
  Corvo: {
    // A forma de corvo pede outro modelo — aqui fica a INTENCAO: predadora,
    // focada, olhos estreitos, boca fechada. Nao e' o bico, e' o olhar.
    browDownLeft: 0.55,
    browDownRight: 0.55,
    eyeSquintLeft: 0.55,
    eyeSquintRight: 0.55,
    mouthClose: 0.30,
  },
}

export const PADRAO = 'Foco'
export const NOMES_ESTADO = Object.keys(ESTADOS)
