// roms.mjs — lê o que está no disco. Nunca inventa uma ROM que não existe.
//
// Duas pastas por máquina:
//   roms/<maquina>/    — o que o Criador põe lá (as suas ROMs, ignoradas pelo git)
//   roms/homebrew/     — as nossas próprias (versionáveis, ex.: raven_teste.nes)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MAQUINAS } from "./contrato.mjs";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
export const RAIZ_ARCADE = path.resolve(AQUI, "..");
export const PASTA_ROMS = path.join(RAIZ_ARCADE, "roms");
export const PASTA_HOMEBREW = path.join(PASTA_ROMS, "homebrew");

/** As pastas onde uma ROM desta máquina pode viver, por ordem de preferência. */
function pastasDe(maquina) {
  if (!MAQUINAS[maquina]) throw new Error(`máquina desconhecida: ${maquina}`);
  return [path.join(PASTA_ROMS, maquina), PASTA_HOMEBREW];
}

function ficheirosRom(dir, exts) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isFile() && exts.includes(path.extname(e.name).toLowerCase()))
    .map((e) => {
      const st = fs.statSync(path.join(dir, e.name));
      return { nome: e.name, bytes: st.size, modificado: st.mtime.toISOString() };
    });
}

/** Lista as ROMs de uma máquina (pasta dela + homebrew): [{nome, bytes, modificado, origem}]. */
export function listar(maquina) {
  const exts = MAQUINAS[maquina].extensoes;
  const vistas = new Map();
  for (const [i, dir] of pastasDe(maquina).entries()) {
    for (const r of ficheirosRom(dir, exts)) {
      if (vistas.has(r.nome)) continue; // a pasta da máquina ganha à homebrew
      vistas.set(r.nome, { ...r, origem: i === 0 ? maquina : "homebrew" });
    }
  }
  return [...vistas.values()].sort((a, b) => a.nome.localeCompare(b.nome));
}

/** Lista as duas máquinas de uma vez (o que /api/roms devolve). */
export function listarTodas() {
  const saida = {};
  for (const maquina of Object.keys(MAQUINAS)) saida[maquina] = listar(maquina);
  return saida;
}

/**
 * Devolve o caminho absoluto validado de uma ROM no disco.
 * A cerca: o caminho resolvido tem de ficar DENTRO de uma das pastas permitidas.
 */
export function caminhoDe(maquina, nome) {
  if (typeof nome !== "string" || !nome || /[\\/:*?"<>|]/.test(nome) || nome.includes("..")) {
    throw new Error("nome de rom inválido");
  }
  for (const dir of pastasDe(maquina)) {
    const alvo = path.resolve(dir, nome);
    const dentro = path.relative(dir, alvo);
    if (dentro.startsWith("..") || path.isAbsolute(dentro)) {
      throw new Error("essa rom vive fora da sala");
    }
    if (fs.existsSync(alvo) && fs.statSync(alvo).isFile()) return alvo;
  }
  throw new Error(`rom não encontrada: ${nome}`);
}

/**
 * Devolve os bytes de uma ROM do disco.
 */
export function ler(maquina, nome) {
  return fs.readFileSync(caminhoDe(maquina, nome));
}
