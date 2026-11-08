/**
 * VOID_OS GameState
 * Gerenciamento central da Economia Soberana, Tomos de Progressão,
 * Bits de Evolução (Marcos de Produção), Ledger de Saldos/Conflitos,
 * Tiers das Criaturas Soberanas e Persistência atômica.
 */

import { BITS_EVOLUCAO, MAPA_ITEM_BIT } from "../data/DB_Bits.js";
import { VoidStorage } from "./VoidStorage.js";

export const STATE_STORAGE_KEY = "void_os_town_builder_state_v3_5";
export const META_CONQUISTAS_KEY = "void_os_town_builder_meta_conquistas_v1";
export const MAX_CRIATURAS = 16;
export const MAX_LEDGER_ENTRADAS = 25;

/**
 * Biomas iniciais selecionáveis no Altar de Entrada do Domínio.
 * Os biomas avançados são liberados permanentemente conforme o jogador conquista Bits de Evolução ou Tomos.
 */
export const BIOMAS_INICIAIS = [
  {
    id: "dark_forest",
    nome: "Ato I · Floresta Negra",
    subtitulo: "Assentamento Pioneiro",
    ato: "Tomo I · Superfície",
    tipo: "SUPERFÍCIE",
    icone: "🌲",
    cor: "#10b981",
    sempreLiberado: true,
    reqTexto: "Liberado desde a Origem",
    requisitoTexto: "Liberado desde a Origem",
    desc: "Bosques densos de carvalhos centenários e pinheiros sombrios ao redor do Núcleo Pioneiro."
  },
  {
    id: "living_village",
    nome: "Aldeia da Fronteira",
    subtitulo: "Vale Fluvial Verdejante",
    ato: "Tomo I · Vale",
    tipo: "SUPERFÍCIE",
    icone: "🏰",
    cor: "#38bdf8",
    sempreLiberado: true,
    reqTexto: "Liberado desde a Origem",
    requisitoTexto: "Liberado desde a Origem",
    desc: "Margens férteis cortadas pelo canal calmo, propícias para granjas, moinho e cottages."
  },
  {
    id: "butcher_district",
    nome: "Ato II · Distrito do Talho",
    subtitulo: "Ciclo Visceral (Superfície)",
    ato: "Tomo II · Superfície",
    tipo: "SUPERFÍCIE",
    icone: "🩸",
    cor: "#ef4444",
    sempreLiberado: false,
    reqBit: "bit_madeira_60",
    reqTomo: 2,
    reqTexto: "Requer Bit da Ceifa (60 Madeira) ou Tomo II",
    requisitoTexto: "Requer Bit da Ceifa (60 Madeira brutos) ou Tomo II",
    desc: "Pátio pavimentado para dissecação cadavérica com Talho dos Exumados, Câmara Rúnica e Forja."
  },
  {
    id: "talho_dungeon",
    nome: "Ato II · Câmara do Talho",
    subtitulo: "Cripta Subterrânea Modular",
    ato: "Ato II · Masmorra 3D",
    tipo: "MASMORRA 3D",
    icone: "⛓️",
    cor: "#f87171",
    sempreLiberado: true,
    reqTexto: "Acesso Livre para Testes",
    requisitoTexto: "Ambiente Modular Isolado em Teste",
    desc: "Câmara de pedra gótica com Altar de Talho, Gaiolas de carcaças, Pilares e Portal monumental."
  },
  {
    id: "swamp_pest",
    nome: "Ato III · Pântano da Peste",
    subtitulo: "Canais Estágios",
    ato: "Tomo III · Pântano",
    tipo: "SUPERFÍCIE",
    icone: "🧪",
    cor: "#22d3ee",
    sempreLiberado: false,
    reqBit: "bit_carne_50",
    reqTomo: 2,
    reqTexto: "Requer Bit do Talho (50 Carne) ou Tomo II",
    requisitoTexto: "Requer Bit do Talho (50 Carne brutos) ou Tomo II",
    desc: "Águas profundas estágias com Cais dos Ceifadores, Doca das Galés, Templo e Poço de Almas."
  },
  {
    id: "wasteland_dead",
    nome: "Ápice · Terras Mortas",
    subtitulo: "Cidadela do Vazio",
    ato: "Ápice · Abismo",
    tipo: "SUPERFÍCIE",
    icone: "💀",
    cor: "#c084fc",
    sempreLiberado: false,
    reqBit: "bit_essencia_25",
    reqTomo: 3,
    reqTexto: "Requer Bit da Ascensão (25 Essência) ou Tomo III",
    requisitoTexto: "Requer Bit da Ascensão (25 Essência brutos) ou Tomo III",
    desc: "Solo corrompido sob noite perpétua, guardado por Muralhas de Ossos, Criptas e o Monólito do Vazio."
  }
];

export const TIERS_EVOLUCAO = {
  1: {
    nome: "Cria Cadavérica",
    papel: "Serviçais Básicos (Zumbi) & Arrastador Especialista (Mordecai)",
    avatar: "tier1_cria_cadaverica.fbx",
    recursoGerado: "madeira",
    qtdPorCiclo: 2,
    cor: "#eab308", // Âmbar / Ocre
    custoProximo: { madeira: 20, carneOssos: 10 },
    proximoTier: 2,
    icone: "🌱",
    lore: "As crias primordiais do Abismo: os Serviçais colhem os bosques e o Arrastador Mordecai recolhe os despojos dos caídos."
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
  nomeLegiao: "Legião dos Sem Nome",
  atoAtual: 1,
  biomaAtivo: "dark_forest",
  conquistasAtos: {
    ato1Concluido: false,
    ato2Liberado: false,
    debugLiberado: false
  },
  tomoAtual: 1,
  estoque: {
    madeira: 25,
    carneOssos: 15,
    cadaveres: 0,
    essencia: 0
  },
  acumulado: {
    madeira: 25,
    carneOssos: 15,
    cadaveres: 0,
    essencia: 0
  },
  gasto: {
    madeira: 0,
    carneOssos: 0,
    cadaveres: 0,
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
 * Lê as meta-conquistas permanentes (persistem mesmo ao reiniciar o mapa de uma partida)
 */
export function lerMetaConquistas() {
  try {
    if (typeof localStorage === "undefined") return { maxTomo: 1, bitsHistoricos: [] };
    const raw = localStorage.getItem(META_CONQUISTAS_KEY);
    if (!raw) return { maxTomo: 1, bitsHistoricos: [] };
    const parsed = JSON.parse(raw);
    return {
      maxTomo: Math.max(1, Number(parsed.maxTomo) || 1),
      bitsHistoricos: Array.isArray(parsed.bitsHistoricos) ? parsed.bitsHistoricos : []
    };
  } catch (e) {
    return { maxTomo: 1, bitsHistoricos: [] };
  }
}

/**
 * Sincroniza as conquistas da sessão atual com o registro permanente de meta-conquistas
 */
export function sincronizarMetaConquistas(estado = GameState) {
  try {
    const atual = lerMetaConquistas();
    const maxTomo = Math.max(atual.maxTomo || 1, estado.tomoAtual || 1);
    const bitsSet = new Set([...(atual.bitsHistoricos || []), ...(estado.bitsAtivos || [])]);
    const payload = {
      maxTomo,
      bitsHistoricos: Array.from(bitsSet)
    };
    VoidStorage.salvarMetaConquistas(payload);
  } catch (e) {
    console.warn("[GameState] Falha ao sincronizar meta-conquistas:", e);
  }
}

/**
 * Verifica se um bioma inicial está desbloqueado pelo estado atual ou pelas meta-conquistas históricas
 */
export function biomaInicialDesbloqueado(biomaDef, estado = GameState) {
  if (!biomaDef) return false;
  if (biomaDef.sempreLiberado) return true;
  if (estado.conquistasAtos?.debugLiberado) return true;
  if (biomaDef.id === "butcher_district" && estado.conquistasAtos?.ato2Liberado) return true;
  const meta = lerMetaConquistas();
  if (meta.debugLiberado) return true;
  if (meta.ato2Liberado && biomaDef.id === "butcher_district") return true;
  const maxTomo = Math.max(estado.tomoAtual || 1, meta.maxTomo || 1);
  if (biomaDef.reqTomo && maxTomo >= biomaDef.reqTomo) return true;
  if (biomaDef.reqBit) {
    if (Array.isArray(estado.bitsAtivos) && estado.bitsAtivos.includes(biomaDef.reqBit)) return true;
    if (Array.isArray(meta.bitsHistoricos) && meta.bitsHistoricos.includes(biomaDef.reqBit)) return true;
  }
  return false;
}

/**
 * Reinicia o estado econômico e de agentes para uma nova partida limpa
 */
export function resetarEstadoJogo(estado = GameState, apagarMetaConquistas = false) {
  cancelarDebounceSalvar();

  estado.atoAtual = 1;
  estado.biomaAtivo = "dark_forest";
  if (!estado.conquistasAtos) {
    estado.conquistasAtos = { ato1Concluido: false, ato2Liberado: false, debugLiberado: false };
  }
  estado.tomoAtual = 1;
  estado.estoque = { madeira: 25, carneOssos: 15, cadaveres: 0, essencia: 0 };
  estado.acumulado = { madeira: 25, carneOssos: 15, cadaveres: 0, essencia: 0 };
  estado.gasto = { madeira: 0, carneOssos: 0, cadaveres: 0, essencia: 0 };
  estado.bitsAtivos = [];
  estado.telemetria = {
    entregas: 0,
    mortesConflito: 0,
    conflitosEscassez: 0,
    tensaoEscassez: 0,
    ledger: []
  };
  estado.criaturas = [];
  estado.tileInspecionado = null;
  estado.contadorIdCriatura = 1;

  try {
    VoidStorage.apagarSave(apagarMetaConquistas);
    if (typeof localStorage !== "undefined") {
      localStorage.removeItem(STATE_STORAGE_KEY);
      if (apagarMetaConquistas) {
        localStorage.removeItem(META_CONQUISTAS_KEY);
        estado.conquistasAtos = { ato1Concluido: false, ato2Liberado: false, debugLiberado: false };
      }
    }
  } catch (e) {}
}

// =========================================================================
// PROTOCOLO DE DEBOUNCE (EXTINÇÃO DO SAVE STORM)
// =========================================================================
let _saveDebounceTimer = null;
let _savePendente = false;

export function cancelarDebounceSalvar() {
  if (_saveDebounceTimer) {
    clearTimeout(_saveDebounceTimer);
    _saveDebounceTimer = null;
  }
  _savePendente = false;
}

export function forcarSalvarEstadoImediato(estado = GameState) {
  cancelarDebounceSalvar();
  _executarSalvarEstado(estado);
}

function _executarSalvarEstado(estado = GameState) {
  try {
    sincronizarMetaConquistas(estado);

    const snapshot = {
      tomoAtual: estado.tomoAtual,
      atoAtual: estado.atoAtual || 1,
      biomaAtivo: estado.biomaAtivo || "dark_forest",
      conquistasAtos: estado.conquistasAtos || {},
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
            papelEspecial: c.papelEspecial || (c.tier === 1 ? 'servical' : null),
            xp: c.xp,
            x: c.x,
            y: c.y,
            homeX: c.homeX,
            homeY: c.homeY,
            carga: c.carga || 0,
            recursoCarregado: c.recursoCarregado || null,
            estado: c.estado || 'procurar'
          }))
        : []
    };

    VoidStorage.salvarMeta(snapshot);
  } catch (e) {
    console.warn("[GameState] Falha ao salvar estado:", e);
  }
}

/**
 * Persiste o estado com debounce de 800ms para evitar Save Storm na Main Thread
 */
export function salvarEstadoJogo(estado = GameState, imediato = false) {
  if (imediato) {
    forcarSalvarEstadoImediato(estado);
    return;
  }

  _savePendente = true;
  if (!_saveDebounceTimer) {
    _saveDebounceTimer = setTimeout(() => {
      _saveDebounceTimer = null;
      if (_savePendente) {
        _savePendente = false;
        _executarSalvarEstado(estado);
      }
    }, 800);
  }
}

/**
 * Rehidrata o objeto de estado em memória a partir de um snapshot salvo
 */
function _reidratarEstadoComSnapshot(estado, parsed) {
  if (!parsed) return;
  if (parsed.nomeLegiao) estado.nomeLegiao = parsed.nomeLegiao;
  if (parsed.tomoAtual) estado.tomoAtual = parsed.tomoAtual;
  if (parsed.atoAtual) estado.atoAtual = parsed.atoAtual;
  if (parsed.biomaAtivo) estado.biomaAtivo = parsed.biomaAtivo;
  if (parsed.conquistasAtos) {
    estado.conquistasAtos = { ...estado.conquistasAtos, ...parsed.conquistasAtos };
  }
  if (parsed.estoque) Object.assign(estado.estoque, parsed.estoque);
  if (parsed.acumulado) {
    Object.assign(estado.acumulado, parsed.acumulado);
  } else {
    estado.acumulado.madeira = Math.max(estado.acumulado.madeira || 0, estado.estoque.madeira || 0);
    estado.acumulado.carneOssos = Math.max(estado.acumulado.carneOssos || 0, estado.estoque.carneOssos || 0);
    estado.acumulado.essencia = Math.max(estado.acumulado.essencia || 0, estado.estoque.essencia || 0);
  }
  if (parsed.gasto) Object.assign(estado.gasto, parsed.gasto);
  if (Array.isArray(parsed.bitsAtivos)) estado.bitsAtivos = parsed.bitsAtivos;

  if (Array.isArray(parsed.criaturas) && parsed.criaturas.length > 0) {
    estado.criaturas = parsed.criaturas.map(c => {
      // Blindagem Anti-Stuck: recupera coordenadas seguras caso estejam em (0,0) ou fora do mapa
      const safeX = (typeof c.x === 'number' && !isNaN(c.x) && c.x >= 0 && c.x < 24) ? c.x : (c.homeX ?? 12);
      const safeY = (typeof c.y === 'number' && !isNaN(c.y) && c.y >= 0 && c.y < 24) ? c.y : (c.homeY ?? 12);
      const safeHomeX = (typeof c.homeX === 'number' && !isNaN(c.homeX)) ? c.homeX : 12;
      const safeHomeY = (typeof c.homeY === 'number' && !isNaN(c.homeY)) ? c.homeY : 12;

      // Continuidade Biológica: se possuía carga, direciona para entrega em vez de zerar
      const temCarga = (Number(c.carga) || 0) > 0;
      const estadoInicial = temCarga ? "retornando" : (c.estado === "conflito_lutar" ? "procurar" : (c.estado || "procurar"));

      return {
        ...c,
        papelEspecial: c.papelEspecial || (c.tier === 1 ? (c.nome && c.nome.toLowerCase().includes('arrastador') ? 'arrastador' : 'servical') : null),
        x: safeX,
        y: safeY,
        prevX: safeX,
        prevY: safeY,
        homeX: safeHomeX,
        homeY: safeHomeY,
        tx: temCarga ? safeHomeX : safeX,
        ty: temCarga ? safeHomeY : safeY,
        fase: Math.random() * Math.PI * 2,
        pausa: 0,
        estado: estadoInicial,
        alvoTrabalho: null,
        carga: Number(c.carga) || 0,
        recursoCarregado: c.recursoCarregado || null,
        timerTrabalho: 0,
        fomeEscassez: 0,
        orderQueue: [],
        caminho: []
      };
    });
  }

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

/**
 * Carrega e reidrata o estado salvo de forma assíncrona priorizando o Dexie (IndexedDB)
 */
export async function carregarEstadoJogoAsync(estado = GameState) {
  try {
    let parsed = await VoidStorage.carregarMeta();

    if (!parsed && typeof localStorage !== "undefined") {
      const raw = localStorage.getItem(STATE_STORAGE_KEY);
      if (raw) parsed = JSON.parse(raw);
    }

    if (!parsed) {
      const memoryMeta = VoidStorage._memoryStore?.get("slot_0");
      if (memoryMeta) parsed = memoryMeta;
    }

    if (parsed) {
      _reidratarEstadoComSnapshot(estado, parsed);
    }
  } catch (e) {
    console.warn("[GameState] Falha ao carregar estado assíncrono do Dexie:", e);
    carregarEstadoJogo(estado);
  }
}

/**
 * Carrega e reidrata o estado salvo (versão síncrona de fallback)
 */
export function carregarEstadoJogo(estado = GameState) {
  try {
    let parsed = null;
    if (typeof localStorage !== "undefined") {
      const raw = localStorage.getItem(STATE_STORAGE_KEY);
      if (raw) parsed = JSON.parse(raw);
    }

    if (!parsed) {
      const memoryMeta = VoidStorage._memoryStore?.get("slot_0");
      if (memoryMeta) parsed = memoryMeta;
    }

    if (parsed) {
      _reidratarEstadoComSnapshot(estado, parsed);
    }
  } catch (e) {
    console.warn("[GameState] Falha ao carregar estado:", e);
  }
}

/**
 * Reseta o estado em memória para os padrões virgens do Ato I (Novo Jogo)
 */
export function zerarEstado(estado = GameState, novoNomeLegiao = "Legião dos Sem Nome") {
  estado.nomeLegiao = (novoNomeLegiao || "Legião dos Sem Nome").trim();
  estado.atoAtual = 1;
  estado.biomaAtivo = "dark_forest";
  estado.tomoAtual = 1;
  estado.conquistasAtos = {
    ato1Concluido: false,
    ato2Liberado: false,
    debugLiberado: false
  };
  estado.estoque = {
    madeira: 25,
    carneOssos: 15,
    cadaveres: 0,
    essencia: 0
  };
  estado.acumulado = {
    madeira: 25,
    carneOssos: 15,
    cadaveres: 0,
    essencia: 0
  };
  estado.gasto = {
    madeira: 0,
    carneOssos: 0,
    cadaveres: 0,
    essencia: 0
  };
  estado.bitsAtivos = [];
  estado.telemetria = {
    entregas: 0,
    mortesConflito: 0,
    conflitosEscassez: 0,
    tensaoEscassez: 0,
    ledger: []
  };
  estado.criaturas = [];
  estado.tileInspecionado = null;
  estado.contadorIdCriatura = 1;
}
