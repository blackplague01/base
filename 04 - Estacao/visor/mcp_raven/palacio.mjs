// palacio.mjs — Leitura segura com lista branca do Palácio de Memórias (01 - Raven).
// Bloqueia terminantemente notas privadas do Criador e a caixa de entrada da Gaveta.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const PASTA_RAIZ_DEFAULT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '01 - Raven',
);

const PREFIXOS_PERMITIDOS = ['memoria/', 'contextos_diversos/'];
const FICHEIROS_BLOQUEADOS = new Set([
  'memoria/raven_diario.md',
  'memoria/raven_primeira_pagina.md',
  'memoria/raven_sabedoria_intimidade.md',
  'memoria/criador.md',
]);
const PREFIXOS_BLOQUEADOS = ['memoria/entrada/'];

function normRel(p) {
  return String(p || '')
    .replace(/\\/g, '/')
    .replace(/^\/+/, '')
    .replace(/\/+/g, '/');
}

export function caminhoPermitido(relPath, raiz = PASTA_RAIZ_DEFAULT) {
  const rel = normRel(relPath);
  if (!rel || rel.includes('..') || path.isAbsolute(relPath)) {
    return { ok: false, erro: 'caminho fora da lista branca (relativo invalido)' };
  }
  if (!PREFIXOS_PERMITIDOS.some((p) => rel === p.slice(0, -1) || rel.startsWith(p))) {
    return { ok: false, erro: 'pasta fora da lista branca (apenas memoria/ e contextos_diversos/)' };
  }
  if (FICHEIROS_BLOQUEADOS.has(rel) || PREFIXOS_BLOQUEADOS.some((p) => rel === p.slice(0, -1) || rel.startsWith(p))) {
    return { ok: false, erro: 'documento privado bloqueado por politica de soberania' };
  }
  const absRaiz = path.resolve(raiz);
  const abs = path.resolve(absRaiz, rel);
  if (abs !== absRaiz && !abs.startsWith(absRaiz + path.sep)) {
    return { ok: false, erro: 'travessia de diretorio recusada' };
  }
  return { ok: true, rel, abs };
}

function coletarMd(dirAbs, raizAbs, out) {
  let entries = [];
  try {
    entries = fs.readdirSync(dirAbs, { withFileTypes: true });
  } catch {
    return;
  }
  for (const ent of entries) {
    const abs = path.join(dirAbs, ent.name);
    const rel = normRel(path.relative(raizAbs, abs));
    if (ent.isDirectory()) {
      if (PREFIXOS_BLOQUEADOS.some((p) => (rel + '/').startsWith(p))) continue;
      coletarMd(abs, raizAbs, out);
    } else if (ent.isFile() && ent.name.toLowerCase().endsWith('.md')) {
      if (!caminhoPermitido(rel, raizAbs).ok) continue;
      const st = fs.statSync(abs);
      out.push({
        caminho: rel,
        bytes: st.size,
        mtime: st.mtime.toISOString(),
      });
    }
  }
}

export function palacioListar(pasta = 'memoria', raiz = PASTA_RAIZ_DEFAULT) {
  const check = caminhoPermitido(pasta, raiz);
  if (!check.ok) return check;
  if (!fs.existsSync(check.abs) || !fs.statSync(check.abs).isDirectory()) {
    return { ok: false, erro: `pasta nao encontrada: ${check.rel}` };
  }
  const itens = [];
  coletarMd(check.abs, path.resolve(raiz), itens);
  itens.sort((a, b) => a.caminho.localeCompare(b.caminho));
  return { ok: true, pasta: check.rel, total: itens.length, ficheiros: itens };
}

export function palacioLer(caminho, raiz = PASTA_RAIZ_DEFAULT) {
  const check = caminhoPermitido(caminho, raiz);
  if (!check.ok) return check;
  if (!fs.existsSync(check.abs) || !fs.statSync(check.abs).isFile()) {
    return { ok: false, erro: `ficheiro nao encontrado: ${check.rel}` };
  }
  const texto = fs.readFileSync(check.abs, 'utf8');
  const st = fs.statSync(check.abs);
  return {
    ok: true,
    caminho: check.rel,
    bytes: st.size,
    mtime: st.mtime.toISOString(),
    conteudo: texto,
  };
}

export function palacioBuscar(termo, pasta = 'memoria', limite = 25, raiz = PASTA_RAIZ_DEFAULT) {
  const q = String(termo || '').trim();
  if (q.length < 2) {
    return { ok: false, erro: 'termo deve ter pelo menos 2 caracteres' };
  }
  const listagem = palacioListar(pasta, raiz);
  if (!listagem.ok) return listagem;
  const max = Math.max(1, Math.min(Number(limite) || 25, 100));
  const qLower = q.toLowerCase();
  const resultados = [];

  for (const f of listagem.ficheiros) {
    if (resultados.length >= max) break;
    const abs = path.resolve(raiz, f.caminho);
    const linhas = fs.readFileSync(abs, 'utf8').split(/\r?\n/);
    for (let i = 0; i < linhas.length; i++) {
      if (linhas[i].toLowerCase().includes(qLower)) {
        resultados.push({
          caminho: f.caminho,
          linha: i + 1,
          trecho: linhas[i].trim().slice(0, 200),
        });
        if (resultados.length >= max) break;
      }
    }
  }
  return { ok: true, pasta: listagem.pasta, total: resultados.length, resultados };
}
