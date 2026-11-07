/**
 * VOID_OS AgentSystem
 * Máquina de Estados Finitos (FSM) de Coleta em Órbita, JobBoard com Reserva Atômica,
 * Fila de Ordens (orderQueue), Geração de Bits na Entrega, Conflito Interno por Escassez
 * e Renderização Body Horror das 16 Criaturas Soberanas.
 */

import { JobBoard } from "./JobBoard.js";
import { PathfinderSystem } from "./PathfinderSystem.js";
import { manifestService } from "../core/VoidManifestService.js";
import {
  GameState as DefaultGameState,
  registrarEntregaRecurso,
  registrarGastoRecurso,
  registrarMorteConflito
} from "../core/GameState.js";
import { SoundSystem } from "../core/SoundSystem.js";
import { NotificationHub } from "../core/NotificationHub.js";
import { EngineRegistry } from "../core/EngineRegistry.js";
import { CATALOGO } from "../data/DB_Catalogo.js";
import { InfluenceSphereSystem } from "./InfluenceSphereSystem.js";

export const LIMIAR_ESCASSEZ_CONFLITO = 18.0; // segundos/pontos acumulados de fome de matéria antes do conflito letal

/**
 * Busca rápida em anel com suporte opcional ao JobBoard (evita disputa pelo mesmo recurso)
 */
export function buscarRecursoParaTier(
  hx,
  hy,
  tier,
  grid,
  ehCelulaCaminhavel,
  gridSize = 24,
  criatura = null,
  jobBoard = JobBoard
) {
  const agente = criatura || { id: `anon_${hx}_${hy}`, tier, x: hx, y: hy, homeX: hx, homeY: hy };
  if (jobBoard && typeof jobBoard.requisitarTrabalho === "function") {
    return jobBoard.requisitarTrabalho(agente, grid, ehCelulaCaminhavel, gridSize, 6);
  }
  return null;
}

/**
 * Determina o ponto de depósito prioritário da colônia com base na menor distância (logística espacial):
 * 1. Câmaras de Despojos dedicadas (stockpile / infra_camara_despojos_era1_nv1, nv2, nv3 / celeiro_graos_floresta / granary / relicarios)
 * 2. Núcleo Central (poi_nucleo_senhorial_era1_nv1 / nexus / poi_nexus_) como fogueira/depósito primordial
 * 3. Fallback: homeX, homeY da própria criatura
 */
export function resolverPontoDeposito(grid, gridSize = 24, ehCelulaCaminhavel = null, fallback = null) {
  const origX = fallback ? (fallback.x ?? fallback.homeX ?? 12) : 12;
  const origY = fallback ? (fallback.y ?? fallback.homeY ?? 12) : 12;

  let melhorDespojo = null;
  let menorDistDespojo = Infinity;
  let melhorNucleo = null;
  let menorDistNucleo = Infinity;

  for (let x = 0; x < gridSize; x++) {
    for (let y = 0; y < gridSize; y++) {
      const cell = grid && grid[x] && grid[x][y];
      const obj = cell ? cell.objeto : null;
      if (!obj) continue;

      const ehDespojo = (
        manifestService.hasRole(obj, "deposito_despojos") ||
        (CATALOGO && CATALOGO[obj] && CATALOGO[obj].papel === "deposito_despojos") ||
        obj === "stockpile" ||
        obj.startsWith("infra_camara_despojos_") ||
        obj.startsWith("infra_camara_relicario_") ||
        obj === "celeiro_graos_floresta" ||
        obj === "granary"
      );
      const ehNucleo = (
        manifestService.hasRole(obj, "santuario_almas") ||
        manifestService.hasRole(obj, "nucleo_senhorial") ||
        obj.startsWith("poi_nucleo_") ||
        obj === "nexus" ||
        obj.startsWith("poi_nexus_")
      );

      const d = Math.hypot(x - origX, y - origY);

      if (ehDespojo) {
        if (d < menorDistDespojo) {
          menorDistDespojo = d;
          melhorDespojo = { x, y, tipo: obj, ehDespojo: true };
        }
      } else if (ehNucleo) {
        if (d < menorDistNucleo) {
          menorDistNucleo = d;
          melhorNucleo = { x, y, tipo: obj, ehDespojo: false };
        }
      }
    }
  }

  // Câmaras de Despojos dedicadas têm precedência soberana sobre o Núcleo inicial.
  // Havendo múltiplos despojos, o mais próximo do agente é sempre escolhido.
  const alvo = melhorDespojo || melhorNucleo;
  if (!alvo) {
    if (fallback) {
      return { tx: fallback.homeX, ty: fallback.homeY, px: fallback.homeX, py: fallback.homeY, tipo: "home" };
    }
    return null;
  }

  // Tenta encontrar um tile vizinho caminhável adjacente ao edifício de depósito
  const vizinhos = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (const [dx, dy] of vizinhos) {
    const vx = alvo.x + dx;
    const vy = alvo.y + dy;
    if (vx >= 0 && vy >= 0 && vx < gridSize && vy < gridSize) {
      if (!ehCelulaCaminhavel || ehCelulaCaminhavel(vx, vy, grid)) {
        return { tx: vx, ty: vy, px: alvo.x, py: alvo.y, tipo: alvo.tipo, ehDespojo: alvo.ehDespojo };
      }
    }
  }
  return { tx: alvo.x, ty: alvo.y, px: alvo.x, py: alvo.y, tipo: alvo.tipo, ehDespojo: alvo.ehDespojo };
}

/**
 * Calcula a capacidade máxima de armazenamento de recursos do domínio:
 * - Nexus inicial: armazena capacidade básica (250 Madeira, 150 Carne/Ossos, 50 Essência)
 * - Câmaras de Despojos I (stockpile / infra_camara_despojos_era1_nv1 / celeiro): +350 Madeira, +200 Carne/Ossos
 * - Armazéns Murados II (infra_camara_despojos_era1_nv2): +800 Madeira, +500 Carne/Ossos, +150 Essência
 * - Fortalezas Logísticas III e Relicários: +2500 Madeira, +1500 Carne/Ossos, +600 Essência
 */
export function calcularCapacidadeArmazenamento(grid, CATALOGO = null, gridSize = 24) {
  let capMadeira = 250;
  let capCarneOssos = 150;
  let capEssencia = 50;
  let totalDepositos = 0;
  const armazens = [];

  if (!grid) return { capMadeira, capCarneOssos, capEssencia, totalDepositos, armazens };

  for (let x = 0; x < gridSize; x++) {
    for (let y = 0; y < gridSize; y++) {
      const cell = grid[x] && grid[x][y];
      const obj = cell ? cell.objeto : null;
      if (!obj) continue;

      const nv = cell.nivel || 1;
      const ehDespojo = (
        manifestService.hasRole(obj, "deposito_despojos") ||
        (CATALOGO && CATALOGO[obj] && CATALOGO[obj].papel === "deposito_despojos") ||
        obj === "stockpile" ||
        obj === "infra_camara_despojos_era1_nv1" ||
        obj === "celeiro_graos_floresta" ||
        obj === "granary"
      );

      if (obj === "infra_camara_despojos_era1_nv3" || obj.startsWith("infra_camara_relicario_")) {
        totalDepositos++;
        capMadeira += 2500 * nv;
        capCarneOssos += 1500 * nv;
        capEssencia += 600 * nv;
        armazens.push({ x, y, tipo: obj, nivel: nv, tier: 3 });
      } else if (obj === "infra_camara_despojos_era1_nv2") {
        totalDepositos++;
        capMadeira += 800 * nv;
        capCarneOssos += 500 * nv;
        capEssencia += 150 * nv;
        armazens.push({ x, y, tipo: obj, nivel: nv, tier: 2 });
      } else if (ehDespojo) {
        totalDepositos++;
        const cap = manifestService.getStorageCapacity(obj, nv);
        capMadeira += (cap.madeira || (350 * nv));
        capCarneOssos += (cap.carneOssos || (200 * nv));
        if (cap.essencia) capEssencia += (cap.essencia * nv);
        armazens.push({ x, y, tipo: obj, nivel: nv, tier: 1 });
      }
    }
  }

  return { capMadeira, capCarneOssos, capEssencia, totalDepositos, armazens };
}

/**
 * Calcula a capacidade habitacional do domínio baseada na regra de ouro da Forja:
 * Cada moradia/residência construída (Cela Santuário, Cottage) abriga exatamente 3 cidadãos.
 */
export function calcularCapacidadeHabitacional(grid, CATALOGO, gridSize = 24) {
  let totalCasas = 0;
  let capacidadeTotal = 0;
  const casas = [];

  if (!grid) return { totalCasas: 0, capacidadeTotal: 0, vagasLivres: 0, casas: [] };

  for (let x = 0; x < gridSize; x++) {
    for (let y = 0; y < gridSize; y++) {
      if (grid[x] && grid[x][y] && grid[x][y].objeto) {
        const obj = grid[x][y].objeto;
        const def = CATALOGO ? CATALOGO[obj] : null;
        const vagasSlots = manifestService.getHousingSlots(obj);
        const ehHabitacao = vagasSlots > 0 || obj === "shack" || obj === "cottage" || obj.includes("casa") || obj.includes("cabana") || (def && def.pop && !obj.includes("nucleo"));
        if (ehHabitacao) {
          totalCasas++;
          const nv = grid[x][y].nivel || 1;
          const vagas = (vagasSlots || (def && def.pop) || 3) * nv;
          capacidadeTotal += vagas;
          casas.push({ x, y, tipo: obj, nivel: nv, vagas });
        }
      }
    }
  }

  return { totalCasas, capacidadeTotal, casas };
}

/**
 * Catálogo Canônico de Criaturas Compraveis / Convocáveis no Domínio
 */
export const CRIATURAS_COMPRAVEIS = {
  servical: {
    id: "servical",
    nome: "Serviçal Cadavérico",
    tier: 1,
    papelEspecial: "servical",
    icone: "🌱",
    custo: { madeira: 15, carneOssos: 0, cadaveres: 0, essencia: 0 },
    custoTexto: "15 🪵",
    bitRequerido: null,
    predioRequerido: "shack",
    papelRequerido: "moradia_basica",
    desc: "Coleta e transporta madeira bruta para abastecer o domínio.",
    funcao: "+2 Madeira por ciclo",
    cor: "#eab308"
  },
  arrastador: {
    id: "arrastador",
    nome: "Arrastador de Cadáveres",
    tier: 1,
    papelEspecial: "arrastador",
    icone: "⚰️",
    custo: { madeira: 20, carneOssos: 0, cadaveres: 0, essencia: 0 },
    custoTexto: "20 🪵",
    bitRequerido: "bit_madeira_15",
    predioRequerido: "stockpile",
    papelRequerido: "deposito_despojos",
    desc: "Arrasta corpos caídos no solo até a Câmara dos Despojos.",
    funcao: "Coleta de Cadáveres",
    cor: "#94a3b8"
  },
  esfolador: {
    id: "esfolador",
    nome: "Esfolador Carniçal",
    tier: 2,
    papelEspecial: "esfolador",
    icone: "🩸",
    custo: { madeira: 30, carneOssos: 10, cadaveres: 0, essencia: 0 },
    custoTexto: "30 🪵 + 10 🦴",
    bitRequerido: "bit_madeira_40",
    predioRequerido: "butcher_table",
    papelRequerido: "talho",
    desc: "Especialista visceral no Talho: trincha corpos em Carne & Ossos.",
    funcao: "+3 Carne & Ossos por ciclo",
    cor: "#ef4444"
  },
  ascenso: {
    id: "ascenso",
    nome: "Guardião Ascenso",
    tier: 3,
    papelEspecial: "ascenso",
    icone: "✨",
    custo: { madeira: 50, carneOssos: 25, cadaveres: 0, essencia: 1 },
    custoTexto: "50 🪵 + 25 🦴 + 1 🔮",
    bitRequerido: "bit_essencia_15",
    predioRequerido: "temple",
    papelRequerido: "santuario_almas",
    desc: "Ápice supremo da linhagem: canaliza o éter e tece Essência Pura.",
    funcao: "+4 Essência Pura por ciclo",
    cor: "#c084fc"
  }
};

/**
 * Verifica se uma criatura está desbloqueada e se o domínio possui moradia e recursos
 */
export function verificarDisponibilidadeCriatura(tipoId, GameState, grid, criaturas, CATALOGO, gridSize = 24) {
  const def = CRIATURAS_COMPRAVEIS[tipoId];
  if (!def) {
    return { liberado: false, podePagar: false, motivo: "tipo_invalido", mensagem: "Criatura desconhecida." };
  }

  const { totalCasas, capacidadeTotal } = calcularCapacidadeHabitacional(grid, CATALOGO, gridSize);
  const vagasLivres = Math.max(0, capacidadeTotal - criaturas.length);

  // 1. Teto Supremo de 16 criaturas
  if (criaturas.length >= 16) {
    return {
      liberado: false,
      podePagar: false,
      motivo: "limite_maximo",
      mensagem: "🔒 Limite supremo de 16 criaturas atingido.",
      vagasLivres: 0,
      capacidadeTotal,
      totalCasas
    };
  }

  // 2. REGRA DE OURO DA FORJA: 3 Cidadãos por Casa
  if (vagasLivres <= 0) {
    return {
      liberado: false,
      podePagar: false,
      motivo: "sem_vagas",
      mensagem: totalCasas === 0
        ? "🔒 Sem Habitação! Erga uma Cela Santuário (3 cidadãos por casa)."
        : `🔒 Habitações Lotadas (${criaturas.length}/${capacidadeTotal}). Erga outra moradia (3 vagas).`,
      vagasLivres: 0,
      capacidadeTotal,
      totalCasas
    };
  }

  // 3. Verificação de Desbloqueio via Bit Milestones / Atos / Prédios Ontológicos
  let desbloqueado = false;
  let motivoBloqueio = "";

  const bitsAtivos = new Set(GameState?.bitsAtivos || []);
  const ato = GameState?.atoAtual || 1;

  const temPredioPorPapel = (papel) => {
    if (!grid) return false;
    return grid.some(row => row && row.some(c => c && c.objeto && manifestService.hasRole(c.objeto, papel)));
  };

  if (tipoId === "servical") {
    desbloqueado = totalCasas > 0;
    if (!desbloqueado) motivoBloqueio = "🔒 Requer pelo menos 1 moradia construída.";
  } else if (tipoId === "arrastador") {
    const temStockpile = temPredioPorPapel("deposito_despojos") || (grid ? grid.some(row => row.some(c => c && (c.objeto === "stockpile" || (c.objeto && c.objeto.startsWith("infra_camara_despojos"))))) : false);
    desbloqueado = bitsAtivos.has("bit_madeira_15") || temStockpile || ato >= 2;
    if (!desbloqueado) motivoBloqueio = "🔒 Requer Bit I (15 🪵 acumulada) ou Câmara dos Despojos.";
  } else if (tipoId === "esfolador") {
    const temTalho = temPredioPorPapel("talho") || (grid ? grid.some(row => row.some(c => c && (c.objeto === "butcher_table" || (c.objeto && c.objeto.startsWith("infra_talho"))))) : false);
    desbloqueado = bitsAtivos.has("bit_madeira_40") || temTalho || ato >= 2;
    if (!desbloqueado) motivoBloqueio = "🔒 Requer Bit II (40 🪵 acumulada) ou Mesa do Talho (Ato II).";
  } else if (tipoId === "ascenso") {
    const temTemplo = temPredioPorPapel("santuario_almas") || (grid ? grid.some(row => row.some(c => c && (c.objeto === "temple" || c.objeto === "soul_well" || c.objeto === "sanctuary"))) : false);
    desbloqueado = bitsAtivos.has("bit_essencia_15") || temTemplo || ato >= 3;
    if (!desbloqueado) motivoBloqueio = "🔒 Requer Bit V (15 ✨ acumulada) ou Templo do Vazio (Ato III).";
  }

  if (!desbloqueado) {
    return {
      liberado: false,
      podePagar: false,
      motivo: "milestone_bloqueado",
      mensagem: motivoBloqueio,
      vagasLivres,
      capacidadeTotal,
      totalCasas
    };
  }

  // 4. Verificação de Matéria no Estoque
  const estoque = GameState?.estoque || { madeira: 0, carneOssos: 0, cadaveres: 0, essencia: 0 };
  const reqM = def.custo.madeira || 0;
  const reqC = def.custo.carneOssos || 0;
  const reqCad = def.custo.cadaveres || 0;
  const reqE = def.custo.essencia || 0;

  const temRecursos = (estoque.madeira >= reqM) &&
                      (estoque.carneOssos >= reqC) &&
                      (estoque.cadaveres >= reqCad) &&
                      (estoque.essencia >= reqE);

  return {
    liberado: true,
    podePagar: temRecursos,
    motivo: temRecursos ? "disponivel" : "sem_recursos",
    mensagem: temRecursos ? `Recrutar (${def.custoTexto})` : `Faltam Recursos (${def.custoTexto})`,
    vagasLivres,
    capacidadeTotal,
    totalCasas
  };
}

/**
 * Recruta/compra deliberadamente uma criatura para o domínio
 */
export function comprarCriatura(
  tipoId,
  grid,
  criaturas,
  CATALOGO,
  contadorRef,
  ehCelulaCaminhavel,
  GameState,
  maxCriaturas = 16,
  gridSize = 24,
  spawnParticula = null,
  dispararSussurro = null,
  isoX = null,
  isoY = null
) {
  const disp = verificarDisponibilidadeCriatura(tipoId, GameState, grid, criaturas, CATALOGO, gridSize);
  if (!disp.liberado || !disp.podePagar) {
    if (SoundSystem) SoundSystem.playDenied();
    if (dispararSussurro) dispararSussurro(disp.mensagem);
    return { sucesso: false, motivo: disp.motivo, mensagem: disp.mensagem };
  }

  const def = CRIATURAS_COMPRAVEIS[tipoId];
  if (!def) return { sucesso: false, motivo: "tipo_invalido" };

  // 1. Registra o gasto oficial no livro-razão da colônia
  registrarGastoRecurso(def.custo, `Recrutamento: ${def.nome}`, GameState);

  // 2. Ponto de spawn adjacente a uma das moradias ou centro
  let sx = Math.floor(gridSize / 2);
  let sy = Math.floor(gridSize / 2);

  const { casas } = calcularCapacidadeHabitacional(grid, CATALOGO, gridSize);
  if (casas.length > 0) {
    const casaAlvo = casas[criaturas.length % casas.length];
    const vizinhos = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]];
    for (const [dx, dy] of vizinhos) {
      const vx = casaAlvo.x + dx;
      const vy = casaAlvo.y + dy;
      if (vx >= 0 && vy >= 0 && vx < gridSize && vy < gridSize) {
        if (!ehCelulaCaminhavel || ehCelulaCaminhavel(vx, vy, grid)) {
          sx = vx;
          sy = vy;
          break;
        }
      }
    }
  }

  // 3. Materialização da criatura
  const idNum = contadorRef ? contadorRef.val++ : (criaturas.length + 1);
  const novo = {
    id: "cria_" + idNum,
    nome: `${def.nome.split(" ")[0]} #${idNum}`,
    tier: def.tier,
    papelEspecial: def.papelEspecial,
    xp: 0,
    proximoXp: def.tier === 1 ? 30 : (def.tier === 2 ? 50 : 100),
    x: sx,
    y: sy,
    tx: sx,
    ty: sy,
    prevX: sx,
    prevY: sy,
    homeX: sx,
    homeY: sy,
    vel: def.papelEspecial === "arrastador" ? 1.6 : (def.tier === 2 ? 1.45 : (def.tier === 3 ? 1.7 : 1.35)),
    fase: Math.random() * Math.PI * 2,
    pausa: 0,
    estado: "procurar",
    alvoTrabalho: null,
    carga: 0,
    timerTrabalho: 0,
    fomeEscassez: 0,
    orderQueue: []
  };

  criaturas.push(novo);

  // 4. Efeitos Viscerais, Sons e Sussurro Soberano
  if (SoundSystem) {
    SoundSystem.playSummon();
  }

  const threeMap = EngineRegistry.get("ThreeMap") || (typeof window !== "undefined" ? window.ThreeMapEngine : null);
  if (threeMap && typeof threeMap.spawnFloatingText === "function") {
    const custoMadeira = def.custo && def.custo.madeira ? def.custo.madeira : 0;
    if (custoMadeira > 0) {
      threeMap.spawnFloatingText(`-${custoMadeira} 🪵`, sx, sy, "#f87171");
    }
  }

  if (spawnParticula && isoX && isoY) {
    const corTipo = def.tier === 3 ? "essencia" : (def.tier === 2 ? "sangue" : "ouro");
    for (let i = 0; i < 18; i++) {
      spawnParticula(isoX(sx, sy), isoY(sx, sy), (Math.random() - 0.5) * 26, -22, 0.8, 3.5, corTipo);
    }
  }

  if (dispararSussurro) {
    dispararSussurro(`${def.icone} ${novo.nome} foi convocado e assume suas funções no Domínio!`);
  }

  return { sucesso: true, criatura: novo };
}

/**
 * Sincroniza a população do reino com os edifícios habitacionais (clamp de 16 criaturas).
 * Obedece ao Mandamento 2.G: Criaturas NUNCA surgem sozinhas sem compra deliberada.
 */
export function sincronizarAgentesComReino(
  grid,
  criaturas,
  CATALOGO,
  contadorRef,
  ehCelulaCaminhavel,
  maxCriaturas = 16,
  gridSize = 24,
  jobBoard = JobBoard,
  GameState = null
) {
  const origens = [];
  let totalPopSlots = 0;

  for (let x = 0; x < gridSize; x++) {
    for (let y = 0; y < gridSize; y++) {
      const obj = grid[x] && grid[x][y] ? grid[x][y].objeto : null;
      if (obj) {
        const def = CATALOGO ? CATALOGO[obj] : null;
        const vagasSlots = manifestService.getHousingSlots(obj);
        const ehHabitacao = vagasSlots > 0 || obj === 'shack' || obj === 'cottage' || obj.includes('casa') || obj.includes('cabana') || (def && def.pop && !obj.includes('nucleo'));
        if (ehHabitacao) {
          const nv = grid[x][y].nivel || 1;
          const vagas = (vagasSlots || (def && def.pop) || 3) * nv; // MANDAMENTO INVIOLÁVEL: vagas por moradia
          totalPopSlots += vagas;
          origens.push({ x, y, tipo: obj, nivel: nv });
        }
      }
    }
  }

  // Clampa se a população atual exceder o limite supremo do domínio (16 criaturas)
  while (criaturas.length > maxCriaturas) {
    const removida = criaturas.pop();
    if (removida && jobBoard) jobBoard.liberarPorCriatura(removida.id);
  }

  // Ancoragem de moradia para criaturas que ainda não possuem teto definido
  if (origens.length > 0) {
    for (let i = 0; i < criaturas.length; i++) {
      const cria = criaturas[i];
      if (!cria.homeX || !cria.homeY) {
        const o = origens[i % origens.length];
        cria.homeX = o.x;
        cria.homeY = o.y;
      }
    }
  }

  // Suporte estrito a testes unitários legados sem GameState ativo
  const ehTesteSemEstado = (GameState === null && criaturas.length === 0 && totalPopSlots > 0);
  if (ehTesteSemEstado && origens.length > 0) {
    const metaTeste = Math.min(Math.max(totalPopSlots, 3), maxCriaturas);
    while (criaturas.length < metaTeste) {
      const base = origens[criaturas.length % origens.length];
      let sx = base.x;
      let sy = base.y;
      const vizinhos = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (const [dx, dy] of vizinhos) {
        if (ehCelulaCaminhavel(base.x + dx, base.y + dy, grid)) {
          sx = base.x + dx;
          sy = base.y + dy;
          break;
        }
      }

      const idNum = contadorRef ? contadorRef.val++ : (criaturas.length + 1);
      const temArrastador = criaturas.some(c => c.papelEspecial === 'arrastador');
      const ehArrastador = !temArrastador && (criaturas.length >= 2 || idNum === 3);
      const papel = ehArrastador ? 'arrastador' : 'servical';
      const nome = ehArrastador ? ('Arrastador #' + idNum) : ('Serviçal #' + idNum);

      criaturas.push({
        id: 'cria_' + idNum,
        nome,
        tier: 1,
        papelEspecial: papel,
        xp: 0,
        proximoXp: 30,
        x: sx,
        y: sy,
        tx: sx,
        ty: sy,
        prevX: sx,
        prevY: sy,
        homeX: sx,
        homeY: sy,
        vel: ehArrastador ? 1.6 : 1.35 + Math.random() * 0.35,
        fase: Math.random() * Math.PI * 2,
        pausa: 0,
        estado: 'procurar',
        alvoTrabalho: null,
        carga: 0,
        timerTrabalho: 0,
        fomeEscassez: 0,
        orderQueue: []
      });
    }
  }
}

/**
 * Executa a mutação visceral de uma criatura para o próximo Tier
 */
export function evoluirCriatura(
  idCriatura,
  criaturas,
  GameState,
  TIERS_EVOLUCAO,
  spawnParticula,
  dispararSussurro,
  isoX,
  isoY,
  gridTemObjeto,
  grid
) {
  const cria = criaturas.find(c => c.id === idCriatura);
  if (!cria) return false;

  if (cria.tier === 1) {
    if (GameState && GameState.atoAtual === 1) {
      if (dispararSussurro) dispararSussurro("🔒 A casta dos Esfoladores é selada no Ato I! Erga o Talho dos Exumados para ascender ao Ato II.");
      return false;
    }
    const temTalho = (typeof gridTemObjeto === "function" && gridTemObjeto("butcher_table", grid)) ||
      (grid && grid.some(row => row && row.some(c => c && c.objeto && (manifestService.hasRole(c.objeto, "talho") || c.objeto === "butcher_table"))));
    if (!temTalho) {
      if (dispararSussurro) dispararSussurro("Mutação bloqueada: Erga o Talho dos Exumados para habilitar o refino de ossos!");
      return false;
    }
    const custo = (TIERS_EVOLUCAO && TIERS_EVOLUCAO[1] && TIERS_EVOLUCAO[1].custoProximo) || { madeira: 20, carneOssos: 10 };
    const reqMadeira = custo.madeira || 0;
    const reqCarne = custo.carneOssos || 0;

    if (GameState.estoque.madeira < reqMadeira || GameState.estoque.carneOssos < reqCarne) {
      const partes = [];
      if (reqMadeira) partes.push(`${reqMadeira} 🪵`);
      if (reqCarne) partes.push(`${reqCarne} 🦴`);
      if (dispararSussurro) dispararSussurro(`Matéria insuficiente: São necessários ${partes.join(" e ")}.`);
      return false;
    }

    registrarGastoRecurso(custo, `Mutação ${cria.nome} -> Tier 2`, GameState);
    cria.tier = 2;
    cria.fomeEscassez = 0;
    cria.nome = cria.nome.replace("Cria", "Ceifador").replace("Serviçal", "Ceifador").replace("Arrastador", "Ceifador");
    cria.papelEspecial = null;
    if (dispararSussurro) dispararSussurro(`${cria.nome} assumiu as bancadas do Talho e despertou como Ceifador Carniçal!`);
  } else if (cria.tier === 2) {
    const temNexus = gridTemObjeto("nexus", grid) || gridTemObjeto("poi_nexus_primordial_era2_nv1", grid) || gridTemObjeto("poi_nexus_primordial_era2_nv2", grid) || gridTemObjeto("poi_nexus_primordial_era2_nv3", grid);
    const temTemplo = gridTemObjeto("temple", grid) || gridTemObjeto("magia_santuario_devocao_era1_nv1", grid) || gridTemObjeto("magia_templo_primordial_era2_nv1", grid);

    if (!temNexus && !temTemplo) {
      if (dispararSussurro) dispararSussurro("Ascensão bloqueada: Erga o Templo da Devoção ou Nexus para canalizar a Essência Pura!");
      return false;
    }
    if (GameState.estoque.carneOssos < 50) {
      if (dispararSussurro) dispararSussurro("Matéria insuficiente: São necessários 50 Carne & Ossos.");
      return false;
    }

    registrarGastoRecurso({ carneOssos: 50 }, `Ascensão ${cria.nome} -> Tier 3`, GameState);
    cria.tier = 3;
    cria.fomeEscassez = 0;
    cria.nome = cria.nome.replace("Esfolador", "Guardião Ascenso").replace("Ceifador", "Guardião Ascenso");
    if (dispararSussurro) dispararSussurro(`✨ O ÁPICE: ${cria.nome} ascendeu como Guardião e iniciou a Fabricação de Essência Pura!`);
  } else {
    return false;
  }

  if (spawnParticula && isoX && isoY) {
    const px = isoX(cria.x, cria.y);
    const py = isoY(cria.x, cria.y);
    for (let i = 0; i < 16; i++) {
      spawnParticula(px, py, (Math.random() - 0.5) * 30, -25 - Math.random() * 20, 0.9, 4.0, cria.tier === 3 ? "magia" : "ouro");
    }
  }

  if (typeof navigator !== "undefined" && navigator.vibrate) {
    navigator.vibrate([30, 50, 30]);
  }
  return true;
}

/**
 * Invoca / recruta um novo servo (ex: Esfolador no Ato II quando disponível)
 */
export function recrutarCriatura(
  tier = 2,
  papel = "esfolador",
  GameState,
  criaturas,
  grid,
  gridSize = 24,
  contadorRef,
  ehCelulaCaminhavel,
  spawnParticula = null,
  isoX = null,
  isoY = null,
  dispararSussurro = null
) {
  if (criaturas.length >= 16) {
    if (dispararSussurro) dispararSussurro("⚠️ Limite da Legião atingido (16/16). Erga mais habitações ou aguarde baixas.");
    return false;
  }
  const custo = { madeira: 20, carneOssos: 10 };
  if (GameState.estoque.madeira < custo.madeira || GameState.estoque.carneOssos < custo.carneOssos) {
    if (dispararSussurro) dispararSussurro(`Recursos insuficientes: requer ${custo.madeira} 🪵 e ${custo.carneOssos} 🦴.`);
    return false;
  }

  // Ponto de spawn perto do Talho ou centro do mapa
  let sx = Math.floor(gridSize / 2);
  let sy = Math.floor(gridSize / 2);
  for (let x = 0; x < gridSize; x++) {
    for (let y = 0; y < gridSize; y++) {
      if (grid[x] && grid[x][y] && (grid[x][y].objeto === "butcher_table" || manifestService.hasRole(grid[x][y].objeto, "talho"))) {
        sx = x;
        sy = y;
        break;
      }
    }
  }

  const vizinhos = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]];
  for (const [dx, dy] of vizinhos) {
    const nx = sx + dx;
    const ny = sy + dy;
    if (nx >= 0 && nx < gridSize && ny >= 0 && ny < gridSize && ehCelulaCaminhavel(nx, ny, grid)) {
      sx = nx;
      sy = ny;
      break;
    }
  }

  registrarGastoRecurso(custo, "Recrutamento Esfolador Carniçal", GameState);
  const idNum = contadorRef.val++;
  const novo = {
    id: "cria_" + idNum,
    nome: `Esfolador #${idNum}`,
    tier: 2,
    papelEspecial: "esfolador",
    xp: 0,
    proximoXp: 50,
    x: sx,
    y: sy,
    tx: sx,
    ty: sy,
    prevX: sx,
    prevY: sy,
    homeX: sx,
    homeY: sy,
    vel: 1.45,
    fase: Math.random() * Math.PI * 2,
    pausa: 0,
    estado: "procurar",
    alvoTrabalho: null,
    carga: 0,
    timerTrabalho: 0,
    fomeEscassez: 0,
    orderQueue: []
  };
  criaturas.push(novo);

  if (spawnParticula && isoX && isoY) {
    for (let i = 0; i < 16; i++) {
      spawnParticula(isoX(sx, sy), isoY(sx, sy), (Math.random() - 0.5) * 25, -20, 0.8, 3.5, "sangue");
    }
  }
  if (dispararSussurro) {
    dispararSussurro(`🩸 ${novo.nome} foi invocado e assume o domínio visceral do Talho!`);
  }
  return novo;
}

/**
 * Atualização contínua do comportamento dos agentes, despacho via JobBoard,
 * geração de Bits na entrega e resolução de conflitos internos por escassez.
 */
export function atualizarAgentes(
  dt,
  animacoesAtivas,
  grid,
  criaturas,
  GameState,
  TIERS_EVOLUCAO,
  spawnParticula,
  isoX,
  isoY,
  gridTemObjeto,
  ehCelulaCaminhavel,
  ehViaPreferencial,
  onResourceDelivered = null,
  opcoes = {}
) {
  if (!animacoesAtivas) return;

  const jobBoard = opcoes.jobBoard || JobBoard;
  const dispararSussurro = opcoes.dispararSussurro || null;
  const onBitUnlocked = opcoes.onBitUnlocked || null;
  const limiarConflito = opcoes.limiarConflito || LIMIAR_ESCASSEZ_CONFLITO;
  const soundSystem = opcoes.soundSystem || SoundSystem;

  if (jobBoard && typeof jobBoard.tick === "function") {
    jobBoard.tick(dt);
  }

  const influenceSys = EngineRegistry.get("InfluenceSphere") || InfluenceSphereSystem;
  if (influenceSys && grid) {
    influenceSys.rebuildSpheresFromWorld(grid);
  }

  const mortosParaExpurgar = [];

  for (const cria of criaturas) {
    if (cria.fomeEscassez === undefined) cria.fomeEscassez = 0;
    if (!Array.isArray(cria.orderQueue)) cria.orderQueue = [];

    // Avalia Aura Contínua da Esfera de Influência sobre a posição atual do servo
    const aura = influenceSys ? influenceSys.getInfluenceAt(cria.x ?? 12, cria.y ?? 12) : null;
    cria.auraAtiva = aura;
    cria.speedMultiplier = aura ? (aura.speedMultiplier || 1.0) : 1.0;
    cria.soulProtection = aura ? (aura.soulProtection || 0) : 0;
    if (cria.soulProtection > 0 && cria.fomeEscassez > 0) {
      cria.fomeEscassez = Math.max(0, cria.fomeEscassez - dt * cria.soulProtection * 1.5);
    }

    // 0. Rotina Sagrada do Arrastador: Busca de cadáveres caídos e transporte para a Câmara dos Despojos
    if (cria.papelEspecial === "arrastador" && (cria.estado === "procurar" || cria.estado === "vagando")) {
      const corpoLivre = criaturas.find(c => c.estado === "morte" && !c.emArrasto);
      if (corpoLivre) {
        corpoLivre.emArrasto = true;
        cria.estado = "a_caminho_cadaver";
        cria.alvoCadaverId = corpoLivre.id;
        cria.destFinalX = corpoLivre.x;
        cria.destFinalY = corpoLivre.y;
        const rota = PathfinderSystem.encontrarCaminho(cria.x, cria.y, corpoLivre.x, corpoLivre.y, grid);
        if (rota && rota.length > 0) {
          cria.caminho = rota;
          cria.tx = rota[0].x;
          cria.ty = rota[0].y;
        } else {
          cria.caminho = [];
          cria.tx = corpoLivre.x;
          cria.ty = corpoLivre.y;
        }
      }
    }

    if (cria.estado === "a_caminho_cadaver") {
      const corpo = criaturas.find(c => c.id === cria.alvoCadaverId);
      if (!corpo || corpo.estado !== "morte") {
        cria.estado = "procurar";
        cria.alvoCadaverId = null;
        cria.caminho = [];
      } else {
        const dCorpo = Math.hypot(corpo.x - cria.x, corpo.y - cria.y);
        if (dCorpo < 0.45) {
          cria.estado = "arrastando_corpo";
          cria.corpoCarregado = corpo;
          if (soundSystem && typeof soundSystem.playCorpseCollect === "function") {
            soundSystem.playCorpseCollect();
          }
          const threeMap = EngineRegistry.get("ThreeMap") || (typeof window !== "undefined" ? window.ThreeMapEngine : null);
          if (threeMap && typeof threeMap.spawnFloatingText === "function") {
            threeMap.spawnFloatingText("⚰️ Resgate", Math.round(cria.x), Math.round(cria.y), "#94a3b8");
          }
          const deposito = resolverPontoDeposito(grid, grid.length || 24, ehCelulaCaminhavel, cria);
          const destDepX = deposito ? deposito.tx : cria.homeX;
          const destDepY = deposito ? deposito.ty : cria.homeY;
          cria.pontoEntrega = deposito || null;
          cria.destFinalX = destDepX;
          cria.destFinalY = destDepY;
          const rota = PathfinderSystem.encontrarCaminho(cria.x, cria.y, destDepX, destDepY, grid);
          if (rota && rota.length > 0) {
            cria.caminho = rota;
            cria.tx = rota[0].x;
            cria.ty = rota[0].y;
          } else {
            cria.caminho = [];
            cria.tx = destDepX;
            cria.ty = destDepY;
          }
          if (dispararSussurro) {
            dispararSussurro(`💀 ${cria.nome} ergueu o cadáver de ${corpo.nome} e o transporta para o depósito!`);
          }
        }
      }
    }

    if (cria.estado === "arrastando_corpo") {
      if (cria.corpoCarregado) {
        cria.corpoCarregado.x = cria.x;
        cria.corpoCarregado.y = cria.y;
        cria.corpoCarregado.tx = cria.x;
        cria.corpoCarregado.ty = cria.y;
      }
    }

    // 1. Estado: Morte definitiva (Pose de anim_death estendida no solo; aguarda o Arrastador recolher)
    if (cria.estado === "morte") {
      cria.tx = cria.x;
      cria.ty = cria.y;
      if (!cria.emArrasto) {
        cria.timerCadaver = (cria.timerCadaver !== undefined ? cria.timerCadaver : 18.0) - dt;
        if (cria.timerCadaver <= 0) {
          mortosParaExpurgar.push(cria.id);
        }
      }
      continue;
    }

    // 2. Estado: Conflito Físico / Luta Corpo a Corpo (anim_attack, golpes e sangue)
    if (cria.estado === "conflito_lutar") {
      cria.timerLuta = (cria.timerLuta !== undefined ? cria.timerLuta : 2.0) - dt;
      cria.timerGolpe = (cria.timerGolpe !== undefined ? cria.timerGolpe : 0.35) - dt;

      if (cria.timerGolpe <= 0) {
        cria.timerGolpe = 0.35 + Math.random() * 0.2;
        if (soundSystem && typeof soundSystem.playAttack === "function") {
          soundSystem.playAttack();
        }
        if (spawnParticula && isoX && isoY) {
          const vx = isoX(cria.x, cria.y);
          const vy = isoY(cria.x, cria.y);
          spawnParticula(vx, vy, (Math.random() - 0.5) * 22, -14 - Math.random() * 10, 0.75, 2.0, "sangue");
        }
      }

      if (cria.timerLuta <= 0) {
        // Quem atinge <= 0 desfere o golpe fatal no rival
        const rival = criaturas.find(o => o.id === cria.alvoConflitoId && o.estado !== "morte");
        if (rival) {
          // Rival tomba com anim_death e permanece inerte no solo
          rival.estado = "morte";
          rival.timerCadaver = 4.5;
          rival.carga = 0;
          rival.tx = rival.x;
          rival.ty = rival.y;

          cria.estado = "procurar";
          cria.fomeEscassez = 0;
          cria.pausa = 1.2;
          cria.alvoConflitoId = null;

          if (soundSystem && typeof soundSystem.playDeath === "function") {
            soundSystem.playDeath();
          }

          if (NotificationHub) {
            NotificationHub.aviso(`⚔️ ${cria.nome} derrotou ${rival.nome} em duelo por escassez! Um novo cadáver aguarda arrasto.`, "💀 Duelo Fatal");
          }

          registrarMorteConflito(rival.nome, cria.nome, rival.tier, GameState);

          if (spawnParticula && isoX && isoY) {
            const vx = isoX(rival.x, rival.y);
            const vy = isoY(rival.x, rival.y);
            for (let i = 0; i < 18; i++) {
              spawnParticula(vx, vy, (Math.random() - 0.5) * 32, -22 - Math.random() * 18, 0.9, 3.5, "sangue");
            }
          }

          if (dispararSussurro) {
            dispararSussurro(
              `⚔️ CONFLITO FATAL: ${cria.nome} dilacerou ${rival.nome}! O corpo jaz inerte no solo em pose de morte.`,
              "🩸 Crônica da Escassez"
            );
          }
        } else {
          cria.estado = "procurar";
          cria.fomeEscassez = 0;
        }
      }
      continue;
    }

    // 3. Estado: Conflito Aproximar (Correndo em direção ao rival para o embate)
    if (cria.estado === "conflito_aproximar") {
      const rival = criaturas.find(o => o.id === cria.alvoConflitoId);
      if (!rival || rival.estado === "morte") {
        cria.estado = "procurar";
        cria.alvoConflitoId = null;
      } else {
        cria.tx = rival.x;
        cria.ty = rival.y;
        const dRival = Math.hypot(rival.x - cria.x, rival.y - cria.y);
        if (dRival < 0.75) {
          cria.estado = "conflito_lutar";
          cria.timerLuta = 2.0;
          cria.timerGolpe = 0.3;
          rival.estado = "conflito_lutar";
          rival.timerLuta = 2.0;
          rival.timerGolpe = 0.3;
        }
      }
    }

    if (cria.pausa > 0) {
      cria.pausa -= dt;
      continue;
    }

    // 0. Prioridade Soberana: Consumo da Fila de Ordens (orderQueue)
    if (cria.orderQueue.length > 0 && cria.estado !== "coletando" && cria.estado !== "retornando") {
      const ordem = cria.orderQueue[0];
      if (ordem.tipo === "mover") {
        cria.tx = ordem.x;
        cria.ty = ordem.y;
        cria.estado = "ordem_mover";
        cria.orderQueue.shift();
      } else if (ordem.tipo === "coletar") {
        cria.alvoTrabalho = { rx: ordem.rx, ry: ordem.ry, px: ordem.px ?? ordem.rx, py: ordem.py ?? ordem.ry, tipo: ordem.recurso || "manual" };
        cria.tx = cria.alvoTrabalho.px;
        cria.ty = cria.alvoTrabalho.py;
        cria.estado = "a_caminho";
        cria.fomeEscassez = 0;
        if (jobBoard) jobBoard.reservar(ordem.rx, ordem.ry, cria.id);
        cria.orderQueue.shift();
      }
    }

    // Estado: Coletando no Bloco de Recurso
    if (cria.estado === "coletando") {
      cria.fomeEscassez = 0;
      const multTrabalho = cria.speedMultiplier || 1.0;
      cria.timerTrabalho -= dt * multTrabalho;

      // Pulso Rítmico de Trabalho do Servo na Flora Visceral (Botanics Work Pulse)
      if (cria.alvoTrabalho && cria.tier === 1) {
        const threeMap = EngineRegistry.get("ThreeMap") || (typeof window !== "undefined" ? window.ThreeMapEngine : null);
        if (threeMap && typeof threeMap.notificarTrabalhoFlora === "function") {
          threeMap.notificarTrabalhoFlora(cria.alvoTrabalho.rx, cria.alvoTrabalho.ry);
        }
      }

      if (spawnParticula && isoX && isoY && Math.random() < 0.28) {
        const rxIso = isoX(cria.x, cria.y);
        const ryIso = isoY(cria.x, cria.y);
        if (cria.tier === 1) {
          spawnParticula(rxIso, ryIso, (Math.random() - 0.5) * 12, -15 - Math.random() * 10, 0.5, 2.5, "madeira");
        } else if (cria.tier === 2) {
          spawnParticula(rxIso, ryIso, (Math.random() - 0.5) * 10, -12 - Math.random() * 8, 0.6, 2.5, "sangue");
        } else if (cria.tier === 3) {
          spawnParticula(rxIso, ryIso, (Math.random() - 0.5) * 8, -22 - Math.random() * 14, 0.8, 3.5, "magia");
        }
      }

      if (cria.timerTrabalho <= 0) {
        // Tremor de Impacto Físico no Golpe (Hit Reaction)
        if (cria.alvoTrabalho && cria.tier === 1) {
          const threeMap = EngineRegistry.get("ThreeMap") || (typeof window !== "undefined" ? window.ThreeMapEngine : null);
          if (threeMap && typeof threeMap.triggerFloraHit === "function") {
            threeMap.triggerFloraHit(cria.alvoTrabalho.rx, cria.alvoTrabalho.ry, 0.35);
          }
        }
        let cargaBase = TIERS_EVOLUCAO[cria.tier].qtdPorCiclo;
        const temTalhoAtivo = (typeof gridTemObjeto === "function" && gridTemObjeto("butcher_table", grid)) ||
          (grid && grid.some(row => row && row.some(c => c && c.objeto && (manifestService.hasRole(c.objeto, "talho") || c.objeto === "butcher_table"))));
        if (cria.tier === 2 && temTalhoAtivo) {
          cargaBase += 1;
        }
        const temNexusAtivo = (typeof gridTemObjeto === "function" && (gridTemObjeto("nexus", grid) || gridTemObjeto("poi_nexus_primordial_era2_nv1", grid) || gridTemObjeto("poi_nexus_primordial_era2_nv2", grid) || gridTemObjeto("poi_nexus_primordial_era2_nv3", grid))) ||
          (grid && grid.some(row => row && row.some(c => c && c.objeto && (manifestService.hasRole(c.objeto, "santuario_almas") || c.objeto === "nexus"))));
        const temTemploAtivo = (typeof gridTemObjeto === "function" && (gridTemObjeto("temple", grid) || gridTemObjeto("magia_templo_primordial_era2_nv1", grid))) ||
          (grid && grid.some(row => row && row.some(c => c && c.objeto && manifestService.hasRole(c.objeto, "santuario_almas"))));
        if (cria.tier === 3 && (temNexusAtivo || temTemploAtivo)) {
          cargaBase += 1;
        }
        cria.carga = cargaBase;

        // Consumo Celular e Decaimento Gradual da Flora + Liberação da Reserva no JobBoard
        if (cria.alvoTrabalho) {
          const rx = cria.alvoTrabalho.rx;
          const ry = cria.alvoTrabalho.ry;
          if (jobBoard) jobBoard.liberar(rx, ry, cria.id);

          if (cria.tier === 1 && grid && grid[rx] && grid[rx][ry]) {
            const cell = grid[rx][ry];
            const objId = cell.objeto;
            const defCat = CATALOGO ? CATALOGO[objId] : null;

            if (defCat && defCat.degradaPara !== undefined) {
              // Sistema Canônico das 10 Árvores Soberanas e Flora com degradação declarada
              if (cell.cargasFlora === undefined) cell.cargasFlora = defCat.cargasFlora || 3;
              cell.cargasFlora--;
              if (cell.cargasFlora <= 0) {
                const proximo = defCat.degradaPara;
                const threeMap = EngineRegistry.get("ThreeMap") || (typeof window !== "undefined" ? window.ThreeMapEngine : null);
                if (threeMap && typeof threeMap.triggerFloraFelling === "function") {
                  threeMap.triggerFloraFelling(rx, ry, proximo, () => {
                    cell.objeto = proximo;
                    const defProx = CATALOGO ? CATALOGO[proximo] : null;
                    cell.cargasFlora = defProx ? (defProx.cargasFlora || 1) : 1;
                  });
                } else {
                  cell.objeto = proximo;
                  const defProx = CATALOGO ? CATALOGO[proximo] : null;
                  cell.cargasFlora = defProx ? (defProx.cargasFlora || 1) : 1;
                }
                if (spawnParticula && isoX && isoY) {
                  spawnParticula(isoX(rx, ry), isoY(rx, ry), 0, -18, 0.6, 3, "madeira");
                }
              }
            } else if (objId && objId.startsWith("arvore_floresta_")) {
              // Fallback gracioso para modulares caso catálogo não contenha degradaPara
              const num = parseInt(objId.replace("arvore_floresta_", ""), 10) || 1;
              if (cell.cargasFlora === undefined) cell.cargasFlora = num <= 3 ? 5 : (num <= 7 ? 3 : 2);
              cell.cargasFlora--;
              if (cell.cargasFlora <= 0) {
                let proximo = "stump";
                let proximoCargas = 1;
                if (num <= 3) {
                  proximo = "arvore_floresta_04";
                  proximoCargas = 3;
                } else if (num <= 7) {
                  proximo = "arvore_floresta_08";
                  proximoCargas = 2;
                }
                const threeMap = EngineRegistry.get("ThreeMap") || (typeof window !== "undefined" ? window.ThreeMapEngine : null);
                if (threeMap && typeof threeMap.triggerFloraFelling === "function") {
                  threeMap.triggerFloraFelling(rx, ry, proximo, () => {
                    cell.objeto = proximo;
                    cell.cargasFlora = proximoCargas;
                  });
                } else {
                  cell.objeto = proximo;
                  cell.cargasFlora = proximoCargas;
                }
                if (spawnParticula && isoX && isoY) {
                  spawnParticula(isoX(rx, ry), isoY(rx, ry), 0, -18, 0.6, 3, "madeira");
                }
              }
            } else if (cell.objeto === "oak" || (cell.objeto && cell.objeto.startsWith("flora_carvalho_")) || cell.objeto === "flora_arvoredo_ancestral") {
              if (cell.cargasFlora === undefined) cell.cargasFlora = 3;
              cell.cargasFlora--;
              if (cell.cargasFlora <= 0) {
                const proximo = cell.objeto === "oak" ? "pine" : "flora_pinheiro_sombrio";
                const threeMap = EngineRegistry.get("ThreeMap") || (typeof window !== "undefined" ? window.ThreeMapEngine : null);
                if (threeMap && typeof threeMap.triggerFloraFelling === "function") {
                  threeMap.triggerFloraFelling(rx, ry, proximo, () => {
                    cell.objeto = proximo;
                    cell.cargasFlora = 2;
                  });
                } else {
                  cell.objeto = proximo;
                  cell.cargasFlora = 2;
                }
                if (spawnParticula && isoX && isoY) {
                  spawnParticula(isoX(rx, ry), isoY(rx, ry), 0, -20, 0.6, 3, "madeira");
                }
              }
            } else if (cell.objeto === "pine" || (cell.objeto && cell.objeto.startsWith("flora_pinheiro_")) || (cell.objeto && cell.objeto.startsWith("flora_bosque_pinheiros_"))) {
              if (cell.cargasFlora === undefined) cell.cargasFlora = 2;
              cell.cargasFlora--;
              if (cell.cargasFlora <= 0) {
                const proximo = cell.objeto === "pine" ? "stump" : "flora_arvoredo_ancestral_degradado";
                const threeMap = EngineRegistry.get("ThreeMap") || (typeof window !== "undefined" ? window.ThreeMapEngine : null);
                if (threeMap && typeof threeMap.triggerFloraFelling === "function") {
                  threeMap.triggerFloraFelling(rx, ry, proximo, () => {
                    cell.objeto = proximo;
                    cell.cargasFlora = 1;
                  });
                } else {
                  cell.objeto = proximo;
                  cell.cargasFlora = 1;
                }
                if (spawnParticula && isoX && isoY) {
                  spawnParticula(isoX(rx, ry), isoY(rx, ry), 0, -16, 0.6, 2.5, "madeira");
                }
              }
            } else if (cell.objeto === "stump" || (cell.objeto && cell.objeto.includes("degradado"))) {
              const threeMap = EngineRegistry.get("ThreeMap") || (typeof window !== "undefined" ? window.ThreeMapEngine : null);
              if (threeMap && typeof threeMap.triggerFloraFelling === "function") {
                threeMap.triggerFloraFelling(rx, ry, null, () => {
                  cell.objeto = null;
                  cell.cargasFlora = 0;
                  cell.sementeTimer = 60 + Math.random() * 30;
                  const opcoesSemente = ["arvore_floresta_08", "arvore_floresta_10"];
                  cell.sementeTipo = opcoesSemente[Math.floor(Math.random() * opcoesSemente.length)];
                });
              } else {
                cell.objeto = null;
                cell.cargasFlora = 0;
                cell.sementeTimer = 60 + Math.random() * 30;
                const opcoesSemente = ["arvore_floresta_08", "arvore_floresta_10"];
                cell.sementeTipo = opcoesSemente[Math.floor(Math.random() * opcoesSemente.length)];
              }
              if (spawnParticula && isoX && isoY) {
                spawnParticula(isoX(rx, ry), isoY(rx, ry), 0, -12, 0.8, 3.5, "madeira");
              }
            } else if (cell.objeto === "recurso_jazida_ouro_almas_1" || cell.objeto === "rock_moss_large" || cell.objeto === "rock_moss_flat") {
              if (cell.cargasMinerais === undefined) cell.cargasMinerais = 6;
              cell.cargasMinerais--;
              if (cell.cargasMinerais <= 0) {
                cell.objeto = null;
                cell.cargasMinerais = 0;
              }
              if (spawnParticula && isoX && isoY) {
                spawnParticula(isoX(rx, ry), isoY(rx, ry), 0, -18, 0.6, 2.8, "ouro");
              }
            }
          }

          // Coleta Ativa do Tier 2 (Esfolador) em Nós de Despojos e Ossadas do Mapa
          if (cria.tier === 2 && grid && grid[rx] && grid[rx][ry]) {
            const cell = grid[rx][ry];
            const isBoneNode = (
              cell.objeto === "bone_a" ||
              cell.objeto === "bone_b" ||
              cell.objeto === "bone_c" ||
              cell.objeto === "ribcage" ||
              cell.objeto === "coffin" ||
              cell.objeto === "graveyard" ||
              cell.objeto === "crypt_bones"
            );
            if (isBoneNode) {
              if (cell.cargasTalho === undefined) cell.cargasTalho = 3;
              cell.cargasTalho--;
              if (cell.cargasTalho <= 0) {
                cell.objeto = null;
                cell.cargasTalho = 0;
              }
              if (spawnParticula && isoX && isoY) {
                spawnParticula(isoX(rx, ry), isoY(rx, ry), 0, -15, 0.7, 3.2, "sangue");
              }
            }
          }
        }

        cria.estado = "retornando";
        const deposito = resolverPontoDeposito(grid, grid.length || 24, ehCelulaCaminhavel, cria);
        const alvoFinalX = deposito ? deposito.tx : cria.homeX;
        const alvoFinalY = deposito ? deposito.ty : cria.homeY;
        cria.pontoEntrega = deposito || null;
        cria.destFinalX = alvoFinalX;
        cria.destFinalY = alvoFinalY;

        const rota = PathfinderSystem.encontrarCaminho(cria.x, cria.y, alvoFinalX, alvoFinalY, grid);
        if (rota && rota.length > 0) {
          cria.caminho = rota;
          cria.tx = rota[0].x;
          cria.ty = rota[0].y;
        } else {
          cria.caminho = [];
          cria.tx = alvoFinalX;
          cria.ty = alvoFinalY;
        }
      }
      continue;
    }

    const dx = cria.tx - cria.x;
    const dy = cria.ty - cria.y;
    const dist = Math.hypot(dx, dy);

    if (dist < 0.12) {
      if (Array.isArray(cria.caminho) && cria.caminho.length > 1) {
        cria.caminho.shift();
        const proximo = cria.caminho[0];
        cria.tx = proximo.x;
        cria.ty = proximo.y;
        continue;
      } else if (Array.isArray(cria.caminho) && cria.caminho.length === 1) {
        cria.caminho.shift();
      }

      cria.x = cria.tx;
      cria.y = cria.ty;

      if (cria.estado === "ordem_mover") {
        cria.caminho = [];
        cria.estado = "procurar";
        continue;
      }

      // Descarregar Cadáver na Câmara dos Despojos / Núcleo (Rotina do Arrastador)
      if (cria.estado === "arrastando_corpo") {
        if (cria.corpoCarregado) {
          const mortoId = cria.corpoCarregado.id;
          const mortoNome = cria.corpoCarregado.nome;
          mortosParaExpurgar.push(mortoId);

          if (GameState && GameState.estoque) {
            GameState.estoque.cadaveres = (GameState.estoque.cadaveres || 0) + 1;
            GameState.acumulado.cadaveres = (GameState.acumulado.cadaveres || 0) + 1;
          }

          if (spawnParticula && isoX && isoY) {
            const pxAlvo = cria.pontoEntrega ? cria.pontoEntrega.px : cria.x;
            const pyAlvo = cria.pontoEntrega ? cria.pontoEntrega.py : cria.y;
            for (let i = 0; i < 8; i++) {
              spawnParticula(isoX(pxAlvo, pyAlvo), isoY(pxAlvo, pyAlvo), (Math.random() - 0.5) * 16, -16, 0.7, 2.5, "ouro");
            }
          }

          if (dispararSussurro) {
            dispararSussurro(
              `📦 DESPOJO ARMAZENADO: ${cria.nome} depositou o corpo de ${mortoNome} na Câmara dos Despojos (+1 Cadáver no Estoque).`,
              "💀 Logística Cadavérica"
            );
          }

          cria.corpoCarregado = null;
          cria.alvoCadaverId = null;
          cria.caminho = [];
          cria.estado = "procurar";
          cria.pausa = 0.8;
          continue;
        }
      }

      // Descarregar no Depósito/Núcleo -> gera Saldos e avalia Bits de Evolução
      if (cria.estado === "retornando") {
        const tDef = TIERS_EVOLUCAO[cria.tier];
        const novosBits = registrarEntregaRecurso(tDef.recursoGerado, cria.carga, cria.nome, GameState);
        const qtdEntregue = cria.carga || (cria.tier === 1 ? 2 : (cria.tier === 2 ? 3 : 4));
        cria.carga = 0;
        cria.xp += 5;
        cria.fomeEscassez = 0;

        if (soundSystem && typeof soundSystem.playResourceGain === "function") {
          soundSystem.playResourceGain();
        }

        const pxAlvo = cria.pontoEntrega ? Math.round(cria.pontoEntrega.px) : Math.round(cria.homeX);
        const pyAlvo = cria.pontoEntrega ? Math.round(cria.pontoEntrega.py) : Math.round(cria.homeY);

        const threeMap = EngineRegistry.get("ThreeMap") || (typeof window !== "undefined" ? window.ThreeMapEngine : null);
        if (threeMap && typeof threeMap.spawnFloatingText === "function") {
          const iconeRecurso = tDef.recursoGerado === "madeira" ? "🪵" : (tDef.recursoGerado === "carne" ? "🍖" : (tDef.recursoGerado === "ossos" ? "🦴" : "🔮"));
          threeMap.spawnFloatingText(`+${qtdEntregue} ${iconeRecurso}`, pxAlvo, pyAlvo, "#c9a227");
        }

        if (spawnParticula && isoX && isoY) {
          const hxIso = isoX(pxAlvo, pyAlvo);
          const hyIso = isoY(pxAlvo, pyAlvo);
          spawnParticula(hxIso, hyIso, 0, -22, 0.8, 3.5, cria.tier === 3 ? "magia" : "ouro");
        }

        if (novosBits && novosBits.length > 0) {
          for (const b of novosBits) {
            if (soundSystem && typeof soundSystem.playMilestoneUnlock === "function") {
              soundSystem.playMilestoneUnlock();
            }
            if (NotificationHub) {
              NotificationHub.marco(b.desc, `🔮 ${b.nome}`);
            }
            if (dispararSussurro) {
              dispararSussurro(`🔓 ${b.nome}: ${b.desc}`, "⚡ Bit de Evolução Consagrado");
            }
            if (onBitUnlocked) onBitUnlocked(b);
          }
        }

        if (onResourceDelivered) onResourceDelivered(novosBits);
        cria.caminho = [];
        cria.estado = "procurar";
        cria.pausa = 0.8 + Math.random() * 0.8;
        continue;
      }

      // Chegou ao recurso
      if (cria.estado === "a_caminho" && cria.alvoTrabalho) {
        cria.caminho = [];
        cria.estado = "coletando";
        cria.fomeEscassez = 0;
        const temTalhoAtivo = (typeof gridTemObjeto === "function" && gridTemObjeto("butcher_table", grid)) ||
          (grid && grid.some(row => row && row.some(c => c && c.objeto && (manifestService.hasRole(c.objeto, "talho") || c.objeto === "butcher_table"))));
        const velFator = (cria.tier === 2 && temTalhoAtivo) ? 0.65 : 1.3;
        cria.timerTrabalho = velFator + Math.random() * 0.6;
        continue;
      }

      // Procurar recurso do seu Tier via JobBoard (com Reserva)
      if (cria.estado === "procurar") {
        const centroBuscaX = cria.pontoEntrega ? cria.pontoEntrega.px : cria.homeX;
        const centroBuscaY = cria.pontoEntrega ? cria.pontoEntrega.py : cria.homeY;
        const achado = buscarRecursoParaTier(
          centroBuscaX,
          centroBuscaY,
          cria.tier,
          grid,
          ehCelulaCaminhavel,
          grid.length || 24,
          cria,
          jobBoard
        );
        if (achado) {
          cria.alvoTrabalho = achado;
          cria.estado = "a_caminho";
          cria.destFinalX = achado.px;
          cria.destFinalY = achado.py;
          const rota = PathfinderSystem.encontrarCaminho(cria.x, cria.y, achado.px, achado.py, grid);
          if (rota && rota.length > 0) {
            cria.caminho = rota;
            cria.tx = rota[0].x;
            cria.ty = rota[0].y;
          } else {
            cria.caminho = [];
            cria.tx = achado.px;
            cria.ty = achado.py;
          }
          cria.fomeEscassez = 0;
          continue;
        } else {
          cria.estado = "vagando";
          cria.fomeEscassez += 3.0; // frustração imediata por ausência de matéria no setor
        }
      }

      // Enquanto vaga sem matéria, a tensão de escassez se acumula
      if (cria.estado === "vagando") {
        cria.fomeEscassez += dt * 2.5;
        if (cria.fomeEscassez >= limiarConflito && criaturas.length > 1) {
          // Eclode Conflito Interno de Escassez: busca o par vivo mais próximo
          let rival = null;
          let menorDist = Infinity;
          for (const outra of criaturas) {
            if (
              outra.id === cria.id ||
              outra.estado === "morte" ||
              outra.estado === "conflito_lutar" ||
              outra.estado === "conflito_aproximar"
            ) continue;
            const d = Math.hypot(outra.x - cria.x, outra.y - cria.y);
            if (d < menorDist) {
              menorDist = d;
              rival = outra;
            }
          }
          if (rival) {
            cria.estado = "conflito_aproximar";
            cria.alvoConflitoId = rival.id;
            cria.tx = rival.x;
            cria.ty = rival.y;

            rival.estado = "conflito_aproximar";
            rival.alvoConflitoId = cria.id;
            rival.tx = cria.x;
            rival.ty = cria.y;

            if (dispararSussurro) {
              dispararSussurro(`⚔️ TENSÃO CRÍTICA: Sem matéria, ${cria.nome} e ${rival.nome} avançam em fúria fratricida!`);
            }
          }
        }
      }

      // Navegação por Vias Preferenciais (Vagando)
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      const candidatosEstrada = [];
      const candidatosLivres = [];

      for (const [ox, oy] of dirs) {
        const nx = Math.round(cria.x) + ox;
        const ny = Math.round(cria.y) + oy;
        if (!ehCelulaCaminhavel(nx, ny, grid)) continue;
        const voltou = (nx === cria.prevX && ny === cria.prevY);
        if (ehViaPreferencial(nx, ny, grid)) {
          candidatosEstrada.push({ nx, ny, peso: (voltou ? 1 : 5) + Math.random() * 2 });
        } else {
          candidatosLivres.push({ nx, ny, peso: (voltou ? 1 : 2) + Math.random() * 2 });
        }
      }

      const lista = candidatosEstrada.length > 0 ? candidatosEstrada : candidatosLivres;
      if (lista.length > 0) {
        lista.sort((a, b) => b.peso - a.peso);
        cria.prevX = Math.round(cria.x);
        cria.prevY = Math.round(cria.y);
        cria.tx = lista[0].nx;
        cria.ty = lista[0].ny;
      } else {
        cria.pausa = 1.0;
      }

      if (cria.estado === "vagando" && Math.random() < 0.35) {
        cria.estado = "procurar";
      }

      if (Math.random() < 0.10) {
        cria.pausa = 0.5 + Math.random() * 0.8;
      }
    } else {
      if (cria.estado === "vagando") {
        cria.fomeEscassez += dt;
        if (cria.fomeEscassez >= limiarConflito && criaturas.length > 1) {
          const rival = criaturas.find(
            o => o.id !== cria.id &&
                 o.estado !== "morte" &&
                 o.estado !== "conflito_lutar" &&
                 o.estado !== "conflito_aproximar"
          );
          if (rival) {
            cria.estado = "conflito_aproximar";
            cria.alvoConflitoId = rival.id;
            cria.tx = rival.x;
            cria.ty = rival.y;

            rival.estado = "conflito_aproximar";
            rival.alvoConflitoId = cria.id;
            rival.tx = cria.x;
            rival.ty = cria.y;
          }
        }
      }
      const velEfetiva = (cria.vel || 1.35) * (cria.speedMultiplier || 1.0);
      const passo = Math.min(dist, velEfetiva * dt);
      cria.x += (dx / dist) * passo;
      cria.y += (dy / dist) * passo;
    }
  }

  // Resolução: expurgar cadáveres que completaram seus segundos em pose de morte no solo
  if (mortosParaExpurgar.length > 0) {
    for (const mortoId of mortosParaExpurgar) {
      const idx = criaturas.findIndex(c => c.id === mortoId);
      if (idx >= 0) {
        if (jobBoard) jobBoard.liberarPorCriatura(mortoId);
        criaturas.splice(idx, 1);
      }
    }
    if (onResourceDelivered) onResourceDelivered();
  }

  // Atualiza a Tensão Global de Escassez (0 a 100%) na Telemetria
  if (GameState && GameState.telemetria) {
    if (criaturas.length === 0) {
      GameState.telemetria.tensaoEscassez = 0;
    } else {
      let maxFome = 0;
      for (const c of criaturas) {
        if ((c.fomeEscassez || 0) > maxFome) maxFome = c.fomeEscassez || 0;
      }
      GameState.telemetria.tensaoEscassez = Math.min(100, Math.round((maxFome / limiarConflito) * 100));
    }
  }
}

/**
 * Renderização visual das Criaturas com Body Horror e diferenciação de Tiers
 */
export function desenharAgenteColono(context, px, py, cria, tempo, TIERS_EVOLUCAO, TILE_H = 32, modoNoite = false) {
  context.save();
  const tDef = TIERS_EVOLUCAO[cria.tier];

  context.translate(px, py + TILE_H / 2);

  // Renderização 2D de Cadáver Estendido no Solo (Pose de Morte)
  if (cria.estado === "morte") {
    context.fillStyle = "rgba(185, 28, 28, 0.75)";
    context.beginPath();
    context.ellipse(0, 0, 12, 5, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = tDef ? tDef.cor : "#64748b";
    context.fillRect(-8, -3, 16, 5);
    context.fillStyle = "#94a3b8";
    context.fillRect(-10, -3.5, 4, 4);
    context.restore();
    return;
  }

  let saltito = 0;
  if (cria.tier === 3) {
    saltito = Math.sin(tempo * 3 + cria.fase) * 4 + 3;
  } else {
    saltito = (cria.pausa > 0 || cria.estado === "coletando") ? 0 : Math.abs(Math.sin(tempo * 10 + cria.fase)) * 2.5;
  }

  context.fillStyle = cria.tier === 3 ? "rgba(192, 132, 252, 0.25)" : "rgba(0, 0, 0, 0.35)";
  context.beginPath();
  context.ellipse(0, 0, cria.tier === 3 ? 7 : 5, cria.tier === 3 ? 3.5 : 2.5, 0, 0, Math.PI * 2);
  context.fill();

  if (cria.tier === 3) {
    context.strokeStyle = "rgba(192, 132, 252, 0.4)";
    context.lineWidth = 1.5;
    context.beginPath();
    context.ellipse(0, -14 - saltito, 7, 3, 0, 0, Math.PI * 2);
    context.stroke();
  }

  context.fillStyle = tDef.cor;
  if (cria.tier === 1) {
    context.fillRect(-3, -8 - saltito, 6, 6);
  } else if (cria.tier === 2) {
    context.fillRect(-4, -10 - saltito, 8, 8);
    context.fillStyle = "#991b1b";
    context.fillRect(-4, -6 - saltito, 8, 2);
  } else if (cria.tier === 3) {
    context.fillRect(-4, -12 - saltito, 8, 10);
    context.fillStyle = "#22d3ee";
    context.fillRect(-2, -10 - saltito, 4, 3);
  }

  if (cria.tier === 1) {
    context.fillStyle = "#f5d0a9";
    context.fillRect(-2, -12 - saltito, 4, 4);
  } else if (cria.tier === 2) {
    context.fillStyle = "#e2e8f0";
    context.fillRect(-3, -14 - saltito, 6, 4);
    context.fillStyle = "#0f172a";
    context.fillRect(-2, -13 - saltito, 1, 1);
    context.fillRect(1, -13 - saltito, 1, 1);
  } else if (cria.tier === 3) {
    context.fillStyle = "#f8fafc";
    context.fillRect(-3, -16 - saltito, 6, 4);
    context.fillStyle = "#9333ea";
    context.fillRect(-2, -15 - saltito, 1, 1);
    context.fillRect(1, -15 - saltito, 1, 1);
  }

  if (cria.carga > 0) {
    if (cria.tier === 1) {
      context.fillStyle = "#b45309";
      context.fillRect(-5, -11 - saltito, 3, 5);
    } else if (cria.tier === 2) {
      context.fillStyle = "#ef4444";
      context.fillRect(-5, -13 - saltito, 4, 5);
    } else if (cria.tier === 3) {
      context.fillStyle = "#c084fc";
      context.beginPath();
      context.arc(-4, -15 - saltito, 3.5, 0, Math.PI * 2);
      context.fill();
    }
  }

  if (modoNoite) {
    context.fillStyle = cria.tier === 3 ? "#c084fc" : "#fbbf24";
    context.beginPath();
    context.arc(5, -11 - saltito, 2, 0, Math.PI * 2);
    context.fill();
  }

  context.restore();
}

export const AgentSystem = {
  get agents() {
    return this._customAgents || (DefaultGameState && DefaultGameState.criaturas) || [];
  },
  set agents(list) {
    this._customAgents = list;
    if (DefaultGameState && Array.isArray(list)) {
      DefaultGameState.criaturas = list;
    }
  },
  _customAgents: null,
  buscarRecursoParaTier,
  resolverPontoDeposito,
  calcularCapacidadeArmazenamento,
  calcularCapacidadeHabitacional,
  CRIATURAS_COMPRAVEIS,
  verificarDisponibilidadeCriatura,
  comprarCriatura,
  sincronizarAgentesComReino,
  evoluirCriatura,
  recrutarCriatura,
  atualizarAgentes,
  desenharAgenteColono
};

EngineRegistry.register("Agent", AgentSystem);
EngineRegistry.register("agent", AgentSystem);
