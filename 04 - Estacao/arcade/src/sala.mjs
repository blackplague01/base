// sala.mjs — o cliente do relé. Uma boca só, usada pelo MCP e pela prova.
import { COMANDOS, CAMINHO } from "./contrato.mjs";

export const BASE = process.env.ARCADE_URL || "http://127.0.0.1:7801";

export async function estado() {
  const r = await fetch(`${BASE}${CAMINHO.health}`, { signal: AbortSignal.timeout(2500) });
  return r.json();
}

export async function roms() {
  const r = await fetch(`${BASE}${CAMINHO.roms}`, { signal: AbortSignal.timeout(2500) });
  return r.json();
}

/**
 * Manda um comando ao relé e espera a resposta com o mesmo id.
 * Lança se o relé não estiver à escuta; devolve {ok:false, erro} se a sala recusar.
 */
export function comando(tipo, campos = {}, { limiteMs = 30_000 } = {}) {
  const regra = COMANDOS[tipo];
  if (!regra) return Promise.resolve({ ok: false, erro: `comando desconhecido: ${tipo}` });
  const espera = limiteMs ?? (regra.espera_ms || 5000) + 2000;
  const id = `mcp-${Date.now()}-${Math.floor(Math.random() * 1e4)}`;

  return new Promise((resolve) => {
    let ws;
    try {
      ws = new WebSocket(`${BASE.replace(/^http/, "ws")}${CAMINHO.comando}`);
    } catch (e) {
      return resolve({ ok: false, erro: `não consegui abrir o canal: ${e.message}` });
    }
    const fim = (valor) => {
      clearTimeout(t);
      try { ws.close(); } catch { /* já fechado */ }
      resolve(valor);
    };
    const t = setTimeout(() => fim({ ok: false, erro: "o relé não respondeu a tempo" }), espera);
    ws.addEventListener("open", () => ws.send(JSON.stringify({ id, tipo, ...campos })));
    ws.addEventListener("message", (ev) => {
      let m;
      try { m = JSON.parse(ev.data); } catch { return; }
      if (m.id === id) fim(m);
    });
    ws.addEventListener("error", () =>
      fim({ ok: false, erro: `o relé não está em ${BASE} — arranca com «npm run arrancar»` }));
  });
}

/** Os bytes do último ecrã (PNG) ou null. */
export async function ecra() {
  const r = await fetch(`${BASE}${CAMINHO.ecra}`, { signal: AbortSignal.timeout(4000) });
  if (!r.ok) return null;
  return Buffer.from(await r.arrayBuffer());
}
