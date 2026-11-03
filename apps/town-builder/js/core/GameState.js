/**
 * VOID_OS GameState
 * Gerenciamento central da Economia Soberana, Tomos de Progressão,
 * Bits de Evolução (Marcos de Produção), Ledger de Saldos/Conflitos,
 * Tiers das Criaturas Soberanas e Persistência atômica.
 */

import { BITS_EVOLUCAO, MAPA_ITEM_BIT } from "../data/DB_Bits.js";

export const STATE_STORAGE_KEY = "void_os_town_builder_state_v3_5";
export const MAX_CRIATURAS = 16;
export const MAX_LEDGER_ENTRADAS = 25;

export const TIERS_EVOLUCAO = {
  1: {
    nome: "Cria Cadavérica",
    papel: "Coleta de Madeira e Matéria Bruta",
    recursoGerado: "madeira",
    qtdPorCiclo: 2,
    cor: "#eab308", // Âmbar / Ocre
    custoProximo: { carneOssos: 30 },
    proximoTier: 2,
    icone: "🌱",
    lore: "Nascida das cinzas e da terra negra. Seus ossos flexíveis carregam a madeira ancestral para a forja da colônia."
  },
  2: {
    nome: "Ceifador Carniçal",
    papel: "Refino Visceral de Carne & Ossos (Bônus do Talho)",
    recursoGerado: "carneOssos",
    qtdPorCiclo: 3,
    cor: "#dc2626", // Carmesim
    custoProximo: { carneOssos: 50 },
    proximoTier: 3,
    icone: "🩸",
    lore: "Especialista visceral consagrado pelo Talho dos Exumados. Seus cutelos extraem carne e ossos com agilidade aterradora."
  },
  3: {
    nome: "Guardião Ascenso (Ápice)",
    papel: "Fabricação de Essência Pura & Vigília Mística",
    recursoGerado: "essencia",
    qtdPorCiclo: 4,
    cor: "#c084fc", // Púrpura / Éter
    custoProximo: null, // Ápice alcançado!
    proximoTier: null,
    icone: "✨",
    lore: "O ápice supremo da linhagem. Transcendendo a carne frágil, une sacerdócio e vigília para tecer a pura Essência das Fendas."
  }
};

export const GameState = {
  tomoAtual: 1,
  estoque: {
    madeira: 25,
    carneOssos: 15,
    essencia: 0
  },
  acumulado: {
    madeira: 25,
    carneOssos: 15,
    essencia: 0
  },
  gasto: {
    madeira: 0,
    carneOssos: 0,
    essencia: 0
  },
  bitsAtivos: [],
  telemetria: {
    entregas: 0,
    mortesConflito: 0,
    conflitosEscassez: 0,
    tensaoEscassez: 0, // 0 a 100 (%)
    ledger: []
  },
  criaturas: [],
  tileInspecionado: null,
  contadorIdCriatura: 1
};

/**
 * Adiciona um evento ao Ledger da Telemetria com teto fixo (Zero Memory Leak)
 */
export function adicionarEventoLedger(tipo, texto, estado = GameState) {
  if (!estado.telemetria) {
    estado.telemetria = { entregas: 0, mortesConflito: 0, conflitosEscassez: 0, tensaoEscassez: 0, ledger: [] };
  }
  if (!Array.isArray(estado.telemetria.ledger)) {
    estado.telemetria.ledger = [];
  }
  const agora = new Date();
  const hh = String(agora.getHours()).padStart(2, "0");
  const mm = String(agora.getMinutes()).padStart(2, "0");
  const ss = String(agora.getSeconds()).padStart(2, "0");

  estado.telemetria.ledger.unshift({
    tipo,
    texto,
    hora: `${hh}:${mm}:${ss}`
  });

  if (estado.telemetria.ledger.length > MAX_LEDGER_ENTRADAS) {
    estado.telemetria.ledger.length = MAX_LEDGER_ENTRADAS;
  }
}

/**
 * Verifica todos os Bits de Evolução contra o saldo acumulado e acende os novos marcos atingidos.
 * Retorna array com os objetos de Bit recém-desbloqueados nesta verificação.
 */
export function avaliarBitsEvolucao(estado = GameState, listaBits = BITS_EVOLUCAO) {
  if (!Array.isArray(estado.bitsAtivos)) estado.bitsAtivos = [];
  if (!estado.acumulado) estado.acumulado = { madeira: 0, carneOssos: 0, essencia: 0 };

  const novos = [];
  for (const bit of listaBits) {
    if (estado.bitsAtivos.includes(bit.id)) continue;
    const totalRecurso = estado.acumulado[bit.recurso] || 0;
    if (totalRecurso >= bit.meta) {
      estado.bitsAtivos.push(bit.id);
      novos.push(bit);
      adicionarEventoLedger(
        "bit",
        `${bit.icone} ${bit.nome} alcançado (${totalRecurso}/${bit.meta})!`,
        estado
      );
    }
  }
  return novos;
}

/**
 * Registra uma entrega física feita por uma criatura na Home:
 * soma no estoque líquido, no acumulado vitalício, avalia Bits e grava no Ledger.
 */
export function registrarEntregaRecurso(recurso, quantidade, autorNome = "Servo", estado = GameState, listaBits = BITS_EVOLUCAO) {
  const qtd = Math.max(0, Number(quantidade) || 0);
  if (qtd <= 0 || !recurso) return [];

  if (!estado.estoque) estado.estoque = { madeira: 0, carneOssos: 0, essencia: 0 };
  if (!estado.acumulado) estado.acumulado = { madeira: 0, carneOssos: 0, essencia: 0 };
  if (!estado.telemetria) {
    estado.telemetria = { entregas: 0, mortesConflito: 0, conflitosEscassez: 0, tensaoEscassez: 0, ledger: [] };
  }

  estado.estoque[recurso] = (estado.estoque[recurso] || 0) + qtd;
  estado.acumulado[recurso] = (estado.acumulado[recurso] || 0) + qtd;
  estado.telemetria.entregas = (estado.telemetria.entregas || 0) + 1;

  const icone = recurso === "madeira" ? "🪵" : recurso === "carneOssos" ? "🦴" : "✨";
  adicionarEventoLedger(
    "entrega",
    `${autorNome} entregou +${qtd} ${icone} (Saldo: ${estado.estoque[recurso]} · Bruto: ${estado.acumulado[recurso]})`,
    estado
  );

  return avaliarBitsEvolucao(estado, listaBits);
}

/**
 * Registra um gasto de recursos (Tomos, Mutações, Upgrades) mantendo a contabilidade de Saldos.
 */
export function registrarGastoRecurso(custos = {}, motivo = "Consagração", estado = GameState) {
  if (!estado.estoque) estado.estoque = { madeira: 0, carneOssos: 0, essencia: 0 };
  if (!estado.gasto) estado.gasto = { madeira: 0, carneOssos: 0, essencia: 0 };

  const m = Number(custos.madeira) || 0;
  const c = Number(custos.carneOssos) || 0;
  const e = Number(custos.essencia) || 0;

  if (m > 0) {
    estado.estoque.madeira = Math.max(0, estado.estoque.madeira - m);
    estado.gasto.madeira = (estado.gasto.madeira || 0) + m;
  }
  if (c > 0) {
    estado.estoque.carneOssos = Math.max(0, estado.estoque.carneOssos - c);
    estado.gasto.carneOssos = (estado.gasto.carneOssos || 0) + c;
  }
  if (e > 0) {
    estado.estoque.essencia = Math.max(0, estado.estoque.essencia - e);
    estado.gasto.essencia = (estado.gasto.essencia || 0) + e;
  }

  const partes = [];
  if (m > 0) partes.push(`-${m} 🪵`);
  if (c > 0) partes.push(`-${c} 🦴`);
  if (e > 0) partes.push(`-${e} ✨`);

  if (partes.length > 0) {
    adicionarEventoLedger("gasto", `${motivo}: ${partes.join(", ")}`, estado);
  }
}

/**
 * Registra morte de criatura por conflito interno de escassez.
 */
export function registrarMorteConflito(vitimaNome, agressorNome, tier = 1, estado = GameState) {
  if (!estado.telemetria) {
    estado.telemetria = { entregas: 0, mortesConflito: 0, conflitosEscassez: 0, tensaoEscassez: 0, ledger: [] };
  }
  estado.telemetria.mortesConflito = (estado.telemetria.mortesConflito || 0) + 1;
  estado.telemetria.conflitosEscassez = (estado.telemetria.conflitosEscassez || 0) + 1;

  adicionarEventoLedger(
    "conflito",
    `⚔️ Conflito de Escassez (T${tier}): ${vitimaNome} tombou perante ${agressorNome} por falta de matéria!`,
    estado
  );
}

/**
 * Determina se um item do catálogo está desbloqueado pelo Tomo atual OU por um Bit de Evolução ativo.
 */
export function itemDesbloqueadoPorBitOuTomo(item, estado = GameState) {
  if (!item) return false;
  const tomoReq = item.tomo || 1;
  if ((estado.tomoAtual || 1) >= tomoReq) return true;

  const bitAssociado = MAPA_ITEM_BIT.get(item.id);
  if (bitAssociado && Array.isArray(estado.bitsAtivos) && estado.bitsAtivos.includes(bitAssociado.id)) {
    return true;
  }
  return false;
}

/**
 * Persiste o estado atual da economia, bits, telemetria e criaturas no localStorage
 */
export function salvarEstadoJogo(estado = GameState) {
  try {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify({
      tomoAtual: estado.tomoAtual,
      estoque: estado.estoque,
      acumulado: estado.acumulado,
      gasto: estado.gasto,
      bitsAtivos: estado.bitsAtivos,
      telemetria: estado.telemetria,
      criaturas: Array.isArray(estado.criaturas)
        ? estado.criaturas.map(c => ({
            id: c.id,
            nome: c.nome,
            tier: c.tier,
            xp: c.xp,
            x: c.x,
            y: c.y,
            homeX: c.homeX,
            homeY: c.homeY
          }))
        : []
    }));
  } catch (e) {
    console.warn("[GameState] Falha ao salvar estado:", e);
  }
}

/**
 * Carrega e reidrata o estado salvo no localStorage
 */
export function carregarEstadoJogo(estado = GameState) {
  try {
    if (typeof localStorage === "undefined") return;
    const raw = localStorage.getItem(STATE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.tomoAtual) estado.tomoAtual = parsed.tomoAtual;
      if (parsed.estoque) Object.assign(estado.estoque, parsed.estoque);
      if (parsed.acumulado) {
        Object.assign(estado.acumulado, parsed.acumulado);
      } else {
        // Migração suave de saves anteriores: acumulado inicia pelo menos com o estoque atual
        estado.acumulado.madeira = Math.max(estado.acumulado.madeira || 0, estado.estoque.madeira || 0);
        estado.acumulado.carneOssos = Math.max(estado.acumulado.carneOssos || 0, estado.estoque.carneOssos || 0);
        estado.acumulado.essencia = Math.max(estado.acumulado.essencia || 0, estado.estoque.essencia || 0);
      }
      if (parsed.gasto) Object.assign(estado.gasto, parsed.gasto);
      if (Array.isArray(parsed.bitsAtivos)) estado.bitsAtivos = parsed.bitsAtivos;
      if (parsed.telemetria) {
        estado.telemetria = {
          entregas: parsed.telemetria.entregas || 0,
          mortesConflito: parsed.telemetria.mortesConflito || 0,
          conflitosEscassez: parsed.telemetria.conflitosEscassez || 0,
          tensaoEscassez: parsed.telemetria.tensaoEscassez || 0,
          ledger: Array.isArray(parsed.telemetria.ledger) ? parsed.telemetria.ledger.slice(0, MAX_LEDGER_ENTRADAS) : []
        };
      }
      avaliarBitsEvolucao(estado);
    }
  } catch (e) {
    console.warn("[GameState] Falha ao carregar estado:", e);
  }
}
