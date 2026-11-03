/**
 * VOID_OS GameState
 * Gerenciamento central da Economia Soberana, Tomos de Progressão,
 * Tiers das Criaturas Soberanas e Persistência atômica.
 */

export const STATE_STORAGE_KEY = "void_os_town_builder_state_v3_5";
export const MAX_CRIATURAS = 16;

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
  criaturas: [],
  tileInspecionado: null,
  contadorIdCriatura: 1
};

/**
 * Persiste o estado atual da economia e progressão no localStorage
 */
export function salvarEstadoJogo() {
  try {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify({
      tomoAtual: GameState.tomoAtual,
      estoque: GameState.estoque
    }));
  } catch (e) {
    console.warn("[GameState] Falha ao salvar estado:", e);
  }
}

/**
 * Carrega e reidrata o estado salvo no localStorage
 */
export function carregarEstadoJogo() {
  try {
    if (typeof localStorage === "undefined") return;
    const raw = localStorage.getItem(STATE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.tomoAtual) GameState.tomoAtual = parsed.tomoAtual;
      if (parsed.estoque) Object.assign(GameState.estoque, parsed.estoque);
    }
  } catch (e) {
    console.warn("[GameState] Falha ao carregar estado:", e);
  }
}
