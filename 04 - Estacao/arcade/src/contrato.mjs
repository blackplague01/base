// contrato.mjs — a única fonte de verdade entre o corpo (browser) e o relé (Node).
// Mudar aqui é mudar nos dois lados. Nada de strings soltas espalhadas.

export const VERSAO = "0.2.0";

/** Porta fixada em D1 — só loopback. */
export const PORTA = 7801;
export const HOST = "127.0.0.1";

/** Caminhos. O corpo vive em /corpo, as ordens entram em /comando. */
export const CAMINHO = {
  corpo: "/corpo",
  comando: "/comando",
  health: "/health",
  roms: "/api/roms",
  ecra: "/ecra.png",
};

/** As máquinas que a sala aceita, e as extensões que cada uma come do disco. */
export const MAQUINAS = {
  snes: { nome: "SNES", extensoes: [".sfc", ".smc"], largura: 256, altura: 224 },
  gba: { nome: "GBA", extensoes: [".gba", ".gb", ".gbc"], largura: 240, altura: 160 },
  n64: { nome: "N64", extensoes: [".z64", ".n64", ".v64"], largura: 320, altura: 240 },
  ps1: { nome: "PS1", extensoes: [".chd", ".cue", ".iso", ".pbp", ".bin"], largura: 320, altura: 240 },
  nes: { nome: "NES", extensoes: [".nes"], largura: 256, altura: 240 },
};

/** O silêncio: sem corpo por este tempo, a sala declara-se fechada e não aquece. */
export const SILENCIO_MS = 30_000;

/** Papéis. Só o dono emula; o espelho vê o que o dono vê. */
export const PAPEL = { dono: "dono", espelho: "espelho" };

export function papelPara(quantos) {
  return quantos === 0 ? PAPEL.dono : PAPEL.espelho;
}

/** Comandos que o relé aceita de fora. `bytes` nunca vem de fora — só do disco. */
export const COMANDOS = {
  carregar: { obrigatorios: ["maquina", "rom"], espera_ms: 15_000 },
  tecla: { obrigatorios: ["botao"], espera_ms: 3_000 },
  esperar: { obrigatorios: [], espera_ms: 15_000 },
  snapshot: { obrigatorios: [], espera_ms: 5_000 },
  pausa: { obrigatorios: [], espera_ms: 3_000 },
  guardar: { obrigatorios: [], espera_ms: 5_000 },
  carregar_estado: { obrigatorios: ["estado"], espera_ms: 5_000 },
};

export function maquinaValida(m) {
  return typeof m === "string" && Object.hasOwn(MAQUINAS, m);
}

/** Valida um comando vindo de fora. Devolve null se serve, ou o motivo em prosa. */
export function validarComando(c) {
  if (!c || typeof c !== "object") return "o comando não é um objecto";
  const regra = COMANDOS[c.tipo];
  if (!regra) return `comando desconhecido: ${String(c.tipo)}`;
  for (const campo of regra.obrigatorios) {
    if (c[campo] === undefined || c[campo] === null || c[campo] === "") {
      return `falta o campo «${campo}» no comando ${c.tipo}`;
    }
  }
  if (c.tipo === "carregar" && !maquinaValida(c.maquina)) {
    return `máquina desconhecida: ${String(c.maquina)}`;
  }
  // A ROM é um NOME, nunca um caminho: `..` não entra na sala.
  if (c.tipo === "carregar" && /[\\/]|\.\./.test(String(c.rom))) {
    return "o nome da rom deve ser só o nome de ficheiro, não é um caminho";
  }
  return null;
}
