/**
 * Suíte de Testes Headless: JobBoard (Reserva + TTL + Ordens),
 * Bits de Evolução por Entrega, Saldos (Bruto/Gasto/Líquido)
 * e Morte por Conflito Interno de Escassez.
 *
 * Execução: node tests/jobboard_bits_telemetria.test.mjs
 */
import assert from "node:assert/strict";

import { JobBoardClass } from "../js/engine/JobBoard.js";
import { BITS_EVOLUCAO } from "../js/data/DB_Bits.js";
import {
  TIERS_EVOLUCAO,
  BIOMAS_INICIAIS,
  biomaInicialDesbloqueado,
  resetarEstadoJogo,
  registrarEntregaRecurso,
  registrarGastoRecurso,
  itemDesbloqueadoPorBitOuTomo
} from "../js/core/GameState.js";
import {
  evoluirCriatura,
  recrutarCriatura,
  comprarCriatura,
  calcularCapacidadeHabitacional,
  verificarDisponibilidadeCriatura,
  atualizarAgentes,
  resolverPontoDeposito,
  sincronizarAgentesComReino
} from "../js/engine/AgentSystem.js";
import { aplicarPreset } from "../js/ui/PresetSystem.js";

function criarGridVazio(size = 12, terreno = "dark_grass") {
  const g = [];
  for (let x = 0; x < size; x++) {
    g[x] = [];
    for (let y = 0; y < size; y++) {
      g[x][y] = { terreno, objeto: null, elevacao: 0, nivel: 1 };
    }
  }
  return g;
}

const ehCaminhavelSimples = (x, y, grid) => {
  if (x < 0 || y < 0 || x >= grid.length || y >= grid.length) return false;
  return !grid[x][y].objeto;
};

// 1. JobBoard: Reserva atômica impede que 2 criaturas peguem a mesma árvore e expira por TTL
{
  const jb = new JobBoardClass();
  const grid = criarGridVazio(12);
  grid[5][5].objeto = "oak"; // única árvore no anel

  const c1 = { id: "cria_1", tier: 1, x: 4, y: 5, homeX: 4, homeY: 5 };
  const c2 = { id: "cria_2", tier: 1, x: 4, y: 5, homeX: 4, homeY: 5 };

  const j1 = jb.requisitarTrabalho(c1, grid, ehCaminhavelSimples, 12);
  assert.ok(j1, "primeira criatura deve encontrar e reservar a árvore");
  assert.equal(j1.rx, 5);
  assert.equal(j1.ry, 5);

  const j2 = jb.requisitarTrabalho(c2, grid, ehCaminhavelSimples, 12);
  assert.equal(j2, null, "segunda criatura não pode pegar a mesma árvore reservada");

  // Avança o tempo além do TTL: a reserva deve expirar sozinha
  jb.tick(jb.TTL_PADRAO + 1);
  const j2AposTTL = jb.requisitarTrabalho(c2, grid, ehCaminhavelSimples, 12);
  assert.ok(j2AposTTL, "após expirar o TTL, a segunda criatura consegue reservar a árvore");
}

// 2. Entrega gera Saldos (Bruto/Líquido), acende Bits e destrava itens do Catálogo antes do Tomo
{
  const estado = {
    tomoAtual: 1,
    estoque: { madeira: 0, carneOssos: 0, essencia: 0 },
    acumulado: { madeira: 0, carneOssos: 0, essencia: 0 },
    gasto: { madeira: 0, carneOssos: 0, essencia: 0 },
    bitsAtivos: [],
    telemetria: { entregas: 0, mortesConflito: 0, conflitosEscassez: 0, tensaoEscassez: 0, ledger: [] }
  };

  const itemStockpile = { id: "stockpile", nome: "Câmara dos Despojos", tomo: 2 };
  assert.equal(
    itemDesbloqueadoPorBitOuTomo(itemStockpile, estado),
    false,
    "stockpile (Tomo 2) começa bloqueado no Tomo 1 sem Bit"
  );

  // Entrega 10 madeiras -> ainda não atinge Bit I (meta 15)
  let novos = registrarEntregaRecurso("madeira", 10, "Cria #1", estado, BITS_EVOLUCAO);
  assert.equal(novos.length, 0);
  assert.equal(estado.estoque.madeira, 10);
  assert.equal(estado.acumulado.madeira, 10);

  // Gasta 6 madeiras -> líquido cai para 4, mas bruto continua 10
  registrarGastoRecurso({ madeira: 6 }, "Reparo", estado);
  assert.equal(estado.estoque.madeira, 4);
  assert.equal(estado.gasto.madeira, 6);
  assert.equal(estado.acumulado.madeira, 10);

  // Entrega mais 5 madeiras -> bruto chega a 15 -> acende bit_madeira_15!
  novos = registrarEntregaRecurso("madeira", 5, "Cria #1", estado, BITS_EVOLUCAO);
  assert.equal(novos.length, 1);
  assert.equal(novos[0].id, "bit_madeira_15");
  assert.ok(estado.bitsAtivos.includes("bit_madeira_15"));
  assert.equal(
    itemDesbloqueadoPorBitOuTomo(itemStockpile, estado),
    true,
    "stockpile agora está desbloqueado pelo Bit I mesmo no Tomo 1"
  );
  assert.equal(estado.telemetria.entregas, 2);
  assert.ok(estado.telemetria.ledger.some((e) => e.tipo === "bit"));
}

// 3. Ciclo completo no AgentSystem: entrega por coleta + Morte por Conflito Interno de Escassez
{
  const jb = new JobBoardClass();
  const grid = criarGridVazio(10);
  const estado = {
    tomoAtual: 1,
    estoque: { madeira: 0, carneOssos: 0, essencia: 0 },
    acumulado: { madeira: 14, carneOssos: 0, essencia: 0 },
    gasto: { madeira: 0, carneOssos: 0, essencia: 0 },
    bitsAtivos: [],
    telemetria: { entregas: 0, mortesConflito: 0, conflitosEscassez: 0, tensaoEscassez: 0, ledger: [] }
  };

  // Criatura 1 já retornando para casa com carga -> deve entregar e destravar bit_madeira_15
  const criaturas = [
    {
      id: "cria_1",
      nome: "Cria #1",
      tier: 1,
      xp: 0,
      x: 5,
      y: 5,
      tx: 5,
      ty: 5,
      prevX: 5,
      prevY: 5,
      homeX: 5,
      homeY: 5,
      vel: 2.0,
      fase: 0,
      pausa: 0,
      estado: "retornando",
      alvoTrabalho: null,
      carga: 2,
      timerTrabalho: 0,
      fomeEscassez: 0,
      orderQueue: []
    },
    {
      id: "cria_2",
      nome: "Cria #2",
      tier: 1,
      xp: 0,
      x: 6,
      y: 5,
      tx: 6,
      ty: 5,
      prevX: 6,
      prevY: 5,
      homeX: 6,
      homeY: 5,
      vel: 2.0,
      fase: 0,
      pausa: 0,
      estado: "procurar",
      alvoTrabalho: null,
      carga: 0,
      timerTrabalho: 0,
      fomeEscassez: 0,
      orderQueue: []
    }
  ];

  let bitNotificado = null;
  atualizarAgentes(
    0.1,
    true,
    grid,
    criaturas,
    estado,
    TIERS_EVOLUCAO,
    null,
    null,
    null,
    () => false,
    ehCaminhavelSimples,
    () => false,
    null,
    {
      jobBoard: jb,
      onBitUnlocked: (b) => {
        bitNotificado = b.id;
      },
      limiarConflito: 6.0
    }
  );

  assert.equal(bitNotificado, "bit_madeira_15", "entrega no AgentSystem deve notificar Bit desbloqueado");
  assert.equal(estado.estoque.madeira, 2);
  assert.equal(estado.acumulado.madeira, 16);

  // Agora o mapa está 100% sem árvores (escassez total): roda ticks até eclodir conflito interno
  for (let step = 0; step < 40 && criaturas.length > 1; step++) {
    atualizarAgentes(
      0.5,
      true,
      grid,
      criaturas,
      estado,
      TIERS_EVOLUCAO,
      null,
      null,
      null,
      () => false,
      ehCaminhavelSimples,
      () => false,
      null,
      { jobBoard: jb, limiarConflito: 6.0 }
    );
  }

  assert.equal(criaturas.length, 1, "uma criatura deve morrer por conflito interno após escassez prolongada");
  assert.equal(estado.telemetria.mortesConflito, 1, "contador de mortes por conflito deve registrar 1 óbito");
  assert.ok(
    estado.telemetria.ledger.some((e) => e.tipo === "conflito"),
    "ledger deve registrar a crônica do conflito de escassez"
  );
}

// 4. Seleção de Biomas Iniciais Desbloqueados por Conquistas + Reset de Save
{
  const estado = {
    tomoAtual: 1,
    estoque: { madeira: 90, carneOssos: 40, essencia: 10 },
    acumulado: { madeira: 90, carneOssos: 40, essencia: 10 },
    gasto: { madeira: 10, carneOssos: 0, essencia: 0 },
    bitsAtivos: [],
    telemetria: { entregas: 5, mortesConflito: 1, conflitosEscassez: 1, tensaoEscassez: 0, ledger: [] },
    criaturas: [{ id: "cria_1" }]
  };

  const bFloresta = BIOMAS_INICIAIS.find((b) => b.id === "dark_forest");
  const bTalho = BIOMAS_INICIAIS.find((b) => b.id === "butcher_district");
  const bPantano = BIOMAS_INICIAIS.find((b) => b.id === "swamp_pest");
  const bApice = BIOMAS_INICIAIS.find((b) => b.id === "wasteland_dead");

  assert.equal(biomaInicialDesbloqueado(bFloresta, estado), true, "Floresta Negra está sempre liberada");
  assert.equal(biomaInicialDesbloqueado(bTalho, estado), false, "Distrito do Talho começa bloqueado sem Bit II ou Tomo II");
  assert.equal(biomaInicialDesbloqueado(bPantano, estado), false, "Pântano da Peste começa bloqueado sem Bit IV ou Tomo II");
  assert.equal(biomaInicialDesbloqueado(bApice, estado), false, "Terras Mortas começa bloqueado sem Bit VI ou Tomo III");

  // Desbloqueia Bit II (bit_madeira_60) -> libera Distrito do Talho mesmo no Tomo I
  estado.bitsAtivos.push("bit_madeira_60");
  assert.equal(biomaInicialDesbloqueado(bTalho, estado), true, "Distrito do Talho libera via Bit II (bit_madeira_60)");

  // Consagra Tomo II -> libera Pântano da Peste
  estado.tomoAtual = 2;
  assert.equal(biomaInicialDesbloqueado(bPantano, estado), true, "Pântano da Peste libera ao alcançar Tomo II");

  // Reset de Save limpa recursos, criaturas e bits da partida atual
  resetarEstadoJogo(estado, true);
  assert.equal(estado.tomoAtual, 1);
  assert.equal(estado.estoque.madeira, 25);
  assert.equal(estado.criaturas.length, 0);
  assert.equal(estado.bitsAtivos.length, 0);
}

// 5. Progressão Canônica sem Softlock: Desbloqueio do Talho e Despertar do Ceifador (Tier 2)
{
  const estado = {
    tomoAtual: 1,
    estoque: { madeira: 25, carneOssos: 15, essencia: 0 },
    acumulado: { madeira: 25, carneOssos: 15, essencia: 0 },
    gasto: { madeira: 0, carneOssos: 0, essencia: 0 },
    bitsAtivos: [],
    telemetria: { entregas: 0, mortesConflito: 0, conflitosEscassez: 0, tensaoEscassez: 0, ledger: [] }
  };

  const itemTalho = { id: "butcher_table", nome: "Talho dos Exumados", tomo: 2 };

  // No início, Talho bloqueado
  assert.equal(itemDesbloqueadoPorBitOuTomo(itemTalho, estado), false, "Talho começa bloqueado antes do Bit II ou Tomo II");

  // Entrega de 15 madeiras coletadas na Floresta pelas Crias -> total acumulado 40 -> acende Bit II
  const novosBits = registrarEntregaRecurso("madeira", 15, "Cria #1", estado, BITS_EVOLUCAO);
  assert.ok(novosBits.some(b => b.id === "bit_madeira_40"), "Deve consagrar bit_madeira_40");
  assert.equal(itemDesbloqueadoPorBitOuTomo(itemTalho, estado), true, "Talho destrava via Bit II com a madeira da floresta!");

  // Simula construção da mesa do Talho no grid
  const gridComTalho = criarGridVazio(6);
  gridComTalho[2][2].objeto = "butcher_table";
  const gridTemObjeto = (tipo, g) => {
    for (let x = 0; x < g.length; x++) {
      for (let y = 0; y < g.length; y++) {
        if (g[x][y].objeto === tipo) return true;
      }
    }
    return false;
  };

  const criaturas = [
    { id: "cria_pioneira", nome: "Cria Cadavérica", tier: 1, x: 2, y: 1 }
  ];

  // Tentativa de mutação: Agora requer madeira da colônia + ossos iniciais (sem softlock!)
  const mutou = evoluirCriatura(
    "cria_pioneira",
    criaturas,
    estado,
    TIERS_EVOLUCAO,
    null,
    null,
    null,
    null,
    gridTemObjeto,
    gridComTalho
  );

  assert.equal(mutou, true, "Cria deve evoluir para Tier 2 Ceifador Carniçal com sucesso");
  assert.equal(criaturas[0].tier, 2, "Criatura agora é Tier 2");
  assert.ok(criaturas[0].nome.includes("Ceifador"), "Nome da criatura atualizado para Ceifador");
  assert.equal(estado.estoque.madeira, 20, "20 madeiras consumidas (40 - 20 = 20)");
  assert.equal(estado.estoque.carneOssos, 5, "10 ossos iniciais consumidos (15 - 10 = 5)");

  // Agora que o Ceifador existe, ele colhe e entrega Carne & Ossos -> acende Bit III
  const bitsCarne = registrarEntregaRecurso("carneOssos", 15, "Ceifador #1", estado, BITS_EVOLUCAO);
  assert.ok(bitsCarne.some(b => b.id === "bit_carne_20"), "Entrega do Ceifador destrava Bit III (Desossa Primordial)");
}

// 6. Regra Soberana: Início com 3 Servos Mínimo, Núcleo Central + 1 Casa, e Depósito no Núcleo até o Despojo
{
  const grid = criarGridVazio(24);
  aplicarPreset("dark_forest", grid, 24);

  // Valida que apenas o Núcleo e uma única Casa foram erguidos
  let totalNucleos = 0;
  let totalCasas = 0;
  let outrosPredios = 0;

  for (let x = 0; x < 24; x++) {
    for (let y = 0; y < 24; y++) {
      const obj = grid[x][y].objeto;
      if (!obj) continue;
      if (obj === "poi_nucleo_senhorial_era1_nv1") totalNucleos++;
      else if (obj === "cabana_pioneira_floresta") totalCasas++;
      else if (
        obj === "casa_enxaimel_floresta" ||
        obj === "celeiro_graos_floresta" ||
        obj === "torre_vigia_floresta" ||
        obj === "infra_campo_cultivo_terroso_nv1" ||
        obj === "butcher_table" ||
        obj === "stockpile"
      ) {
        outrosPredios++;
      }
    }
  }

  assert.equal(totalNucleos, 1, "Deve iniciar com exatamente 1 Núcleo Central");
  assert.equal(totalCasas, 1, "Deve iniciar com exatamente 1 Casa (cabana)");
  assert.equal(outrosPredios, 0, "Nenhum outro prédio colonial avançado deve existir no início");

  // Sincroniza a população inicial
  const mockCatalogo = {
    poi_nucleo_senhorial_era1_nv1: { pop: 2 },
    cabana_pioneira_floresta: { pop: 1 }
  };
  const criaturas = [];
  const contadorRef = { val: 1 };
  sincronizarAgentesComReino(
    grid,
    criaturas,
    mockCatalogo,
    contadorRef,
    ehCaminhavelSimples,
    16,
    24
  );

  assert.equal(criaturas.length, 3, "Deve iniciar com exatamente 3 NPCs (mínimo garantido)");

  // Validação do Ponto de Depósito: SEM despojo, os NPCs entregam no Núcleo Central
  const depositoInicial = resolverPontoDeposito(grid, 24, ehCaminhavelSimples, criaturas[0]);
  assert.ok(depositoInicial, "Ponto de depósito deve ser encontrado");
  assert.equal(depositoInicial.tipo, "poi_nucleo_senhorial_era1_nv1", "Ponto de entrega inicial DEVE ser o Núcleo Central");
  assert.equal(depositoInicial.px, 11);
  assert.equal(depositoInicial.py, 11);

  // Agora simula o jogador construindo a Câmara dos Despojos (stockpile)
  grid[13][11].objeto = "stockpile";
  const depositoComStockpile = resolverPontoDeposito(grid, 24, ehCaminhavelSimples, criaturas[0]);
  assert.equal(depositoComStockpile.tipo, "stockpile", "Após construir o despojo, o ponto de entrega passa a ser a Câmara dos Despojos");
  assert.equal(depositoComStockpile.px, 13);
  assert.equal(depositoComStockpile.py, 11);
}

// 7. Ciclo Dramático de Conflito: Aproximação -> Luta (anim_attack) -> Morte (anim_death) -> Pose de Cadáver no Solo
{
  const grid = criarGridVazio(10);
  const estado = {
    tomoAtual: 1,
    estoque: { madeira: 0, carneOssos: 0, essencia: 0 },
    acumulado: { madeira: 0, carneOssos: 0, essencia: 0 },
    gasto: { madeira: 0, carneOssos: 0, essencia: 0 },
    bitsAtivos: [],
    telemetria: { entregas: 0, mortesConflito: 0, conflitosEscassez: 0, tensaoEscassez: 0, ledger: [] }
  };

  const c1 = {
    id: "cria_a",
    nome: "Cria Alfa",
    tier: 1,
    x: 4,
    y: 5,
    tx: 4,
    ty: 5,
    prevX: 4,
    prevY: 5,
    homeX: 4,
    homeY: 5,
    vel: 2.0,
    fase: 0,
    pausa: 0,
    estado: "vagando",
    alvoTrabalho: null,
    carga: 0,
    timerTrabalho: 0,
    fomeEscassez: 8.0, // Limiar ultrapassado!
    orderQueue: []
  };

  const c2 = {
    id: "cria_b",
    nome: "Cria Beta",
    tier: 1,
    x: 5,
    y: 5,
    tx: 5,
    ty: 5,
    prevX: 5,
    prevY: 5,
    homeX: 5,
    homeY: 5,
    vel: 2.0,
    fase: 0,
    pausa: 0,
    estado: "vagando",
    alvoTrabalho: null,
    carga: 0,
    timerTrabalho: 0,
    fomeEscassez: 2.0,
    orderQueue: []
  };

  const criaturas = [c1, c2];

  // 1. Primeiro tick: Eclode a aproximação
  atualizarAgentes(0.1, true, grid, criaturas, estado, TIERS_EVOLUCAO, null, null, null, () => false, ehCaminhavelSimples, () => false, null, { limiarConflito: 6.0 });
  assert.ok(
    c1.estado === "conflito_aproximar" || c1.estado === "conflito_lutar",
    "Criatura com fome crítica deve entrar em conflito_aproximar ou conflito_lutar"
  );

  // 2. Ticks de aproximação até iniciar a luta
  for (let i = 0; i < 5 && c1.estado !== "conflito_lutar"; i++) {
    atualizarAgentes(0.2, true, grid, criaturas, estado, TIERS_EVOLUCAO, null, null, null, () => false, ehCaminhavelSimples, () => false, null, { limiarConflito: 6.0 });
  }
  assert.equal(c1.estado, "conflito_lutar", "Criatura deve engajar em conflito_lutar (anim_attack)");
  assert.equal(c2.estado, "conflito_lutar", "Rival deve responder em conflito_lutar");

  // 3. Ticks de luta (duração 2.0s): desfecho fatal
  for (let i = 0; i < 15 && c1.estado === "conflito_lutar"; i++) {
    atualizarAgentes(0.2, true, grid, criaturas, estado, TIERS_EVOLUCAO, null, null, null, () => false, ehCaminhavelSimples, () => false, null, { limiarConflito: 6.0 });
  }

  // Uma das criaturas deve estar em estado de 'morte' (pose de death no chão)
  const morto = criaturas.find(c => c.estado === "morte");
  const sobrevivente = criaturas.find(c => c.estado !== "morte");
  assert.ok(morto, "A vítima deve assumir o estado 'morte' (anim_death no solo)");
  assert.ok(sobrevivente, "O vencedor deve permanecer de pé");
  assert.equal(criaturas.length, 2, "Durante a pose de morte (timerCadaver), o corpo ainda é visível no solo");

  // 4. Aguarda expirar os 4.5s do timer do cadáver
  for (let i = 0; i < 30 && criaturas.length > 1; i++) {
    atualizarAgentes(0.2, true, grid, criaturas, estado, TIERS_EVOLUCAO, null, null, null, () => false, ehCaminhavelSimples, () => false, null, { limiarConflito: 6.0 });
  }

  assert.equal(criaturas.length, 1, "Após o tempo de cadáver no solo, o corpo é expurgado");
  assert.equal(estado.telemetria.mortesConflito, 1, "Morte foi registrada no Ledger");
}

// 8. O Arrastador do Ato I: Coleta de Cadáveres e Transporte para a Câmara dos Despojos
{
  const grid = criarGridVazio(12);
  grid[6][6].objeto = "stockpile"; // Câmara dos Despojos erguida

  const estado = {
    tomoAtual: 1,
    estoque: { madeira: 15, carneOssos: 15, cadaveres: 0, essencia: 0 },
    acumulado: { madeira: 15, carneOssos: 15, cadaveres: 0, essencia: 0 },
    gasto: { madeira: 0, carneOssos: 0, cadaveres: 0, essencia: 0 },
    bitsAtivos: [],
    telemetria: { entregas: 0, mortesConflito: 0, conflitosEscassez: 0, tensaoEscassez: 0, ledger: [] }
  };

  const arrastador = {
    id: "arrastador_1",
    nome: "Arrastador #3",
    tier: 1,
    papelEspecial: "arrastador",
    x: 4,
    y: 4,
    tx: 4,
    ty: 4,
    prevX: 4,
    prevY: 4,
    homeX: 6,
    homeY: 6,
    vel: 2.0,
    fase: 0,
    pausa: 0,
    estado: "procurar",
    alvoTrabalho: null,
    carga: 0,
    timerTrabalho: 0,
    fomeEscassez: 0,
    orderQueue: []
  };

  const corpoMorto = {
    id: "vitima_conflito",
    nome: "Serviçal Caído",
    tier: 1,
    x: 4,
    y: 7,
    tx: 4,
    ty: 7,
    homeX: 6,
    homeY: 6,
    vel: 0,
    fase: 0,
    pausa: 0,
    estado: "morte",
    timerCadaver: 10.0,
    carga: 0,
    orderQueue: []
  };

  const criaturas = [arrastador, corpoMorto];

  // 1. Tick inicial: Arrastador detecta o corpo e muda para a_caminho_cadaver
  atualizarAgentes(0.1, true, grid, criaturas, estado, TIERS_EVOLUCAO, null, null, null, () => false, ehCaminhavelSimples, () => false, null);
  assert.equal(arrastador.estado, "a_caminho_cadaver", "Arrastador deve identificar o corpo caído e ir até ele");

  // 2. Caminha até o corpo e inicia arrasto
  for (let i = 0; i < 20 && arrastador.estado === "a_caminho_cadaver"; i++) {
    atualizarAgentes(0.2, true, grid, criaturas, estado, TIERS_EVOLUCAO, null, null, null, () => false, ehCaminhavelSimples, () => false, null);
  }
  assert.equal(arrastador.estado, "arrastando_corpo", "Arrastador alcança o corpo e entra em arrastando_corpo");

  // 3. Transporta o corpo até a Câmara dos Despojos
  for (let i = 0; i < 25 && arrastador.estado === "arrastando_corpo"; i++) {
    atualizarAgentes(0.2, true, grid, criaturas, estado, TIERS_EVOLUCAO, null, null, null, () => false, ehCaminhavelSimples, () => false, null);
  }

  assert.equal(arrastador.estado, "procurar", "Após entregar, Arrastador volta ao estado de procurar");
  assert.equal(estado.estoque.cadaveres, 1, "Câmara dos Despojos deve registrar +1 cadáver armazenado");
  assert.equal(criaturas.length, 1, "O corpo foi removido do mapa ao ser estocado");
}

// 9. Regras de Atos: Bloqueio de Esfolador no Ato I, Ato II iniciando com 0 NPCs e Recrutamento Visceral
{
  const grid = criarGridVazio(12);
  grid[5][5].objeto = "butcher_table";

  const estadoAto1 = {
    atoAtual: 1,
    biomaAtivo: "dark_forest",
    conquistasAtos: { ato1Concluido: false, ato2Liberado: false, debugLiberado: false },
    tomoAtual: 1,
    estoque: { madeira: 100, carneOssos: 50, cadaveres: 5, essencia: 0 },
    acumulado: { madeira: 100, carneOssos: 50, cadaveres: 5, essencia: 0 },
    gasto: { madeira: 0, carneOssos: 0, cadaveres: 0, essencia: 0 },
    bitsAtivos: [],
    telemetria: { entregas: 0, mortesConflito: 0, conflitosEscassez: 0, tensaoEscassez: 0, ledger: [] }
  };

  const servical = {
    id: "serv_1",
    nome: "Serviçal Primordial",
    tier: 1,
    x: 4,
    y: 4
  };

  // 1. No Ato I NÃO se pode criar Esfolador (mesmo tendo Talho e recursos)
  const mutacaoAto1 = evoluirCriatura(
    servical.id,
    [servical],
    estadoAto1,
    TIERS_EVOLUCAO,
    null,
    null,
    null,
    null,
    (id, g) => id === "butcher_table",
    grid
  );
  assert.equal(mutacaoAto1, false, "No Ato I a mutação para Esfolador DEVE ser estritamente bloqueada");
  assert.equal(servical.tier, 1, "O servo deve permanecer como Tier 1");

  // 2. No Ato II, o mapa começa com 0 NPCs (sincronizarAgentesComReino respeita a ausência inicial)
  const estadoAto2 = {
    atoAtual: 2,
    biomaAtivo: "butcher_district",
    conquistasAtos: { ato1Concluido: true, ato2Liberado: true, debugLiberado: false },
    tomoAtual: 2,
    estoque: { madeira: 50, carneOssos: 30, cadaveres: 10, essencia: 0 },
    acumulado: { madeira: 50, carneOssos: 30, cadaveres: 10, essencia: 0 },
    gasto: { madeira: 0, carneOssos: 0, cadaveres: 0, essencia: 0 },
    bitsAtivos: [],
    telemetria: { entregas: 0, mortesConflito: 0, conflitosEscassez: 0, tensaoEscassez: 0, ledger: [] }
  };

  const criaturasAto2 = [];
  const catalogoMock = {
    cottage: { pop: 2 },
    butcher_table: { pop: 0 }
  };
  grid[4][4].objeto = "cottage";

  sincronizarAgentesComReino(
    grid,
    criaturasAto2,
    catalogoMock,
    { val: 1 },
    ehCaminhavelSimples,
    16,
    12,
    null,
    estadoAto2
  );
  assert.equal(criaturasAto2.length, 0, "No Ato II o domínio deve iniciar com 0 NPCs!");

  // 3. No Ato II é possível recrutar diretamente um Esfolador quando há recursos
  const esfoladorInvocado = recrutarCriatura(
    2,
    "esfolador",
    estadoAto2,
    criaturasAto2,
    grid,
    12,
    { val: 1 },
    ehCaminhavelSimples
  );
  assert.ok(esfoladorInvocado, "Deve invocar o Esfolador com sucesso no Ato II");
  assert.equal(esfoladorInvocado.tier, 2, "A criatura recrutada deve ser Tier 2");
  assert.equal(esfoladorInvocado.papelEspecial, "esfolador");
  assert.equal(criaturasAto2.length, 1, "A lista de criaturas deve conter 1 criatura após recrutamento");
  assert.equal(estadoAto2.estoque.madeira, 30, "Estoque de madeira deve descontar 20");
  assert.equal(estadoAto2.estoque.carneOssos, 20, "Estoque de carne/ossos deve descontar 10");

  // 4. No Ato II a mutação de Serviçal para Tier 2 (Esfolador) é permitida!
  const servicalAto2 = {
    id: "serv_2",
    nome: "Serviçal Resgatado",
    tier: 1,
    x: 4,
    y: 5
  };
  criaturasAto2.push(servicalAto2);

  const mutacaoAto2 = evoluirCriatura(
    servicalAto2.id,
    criaturasAto2,
    estadoAto2,
    TIERS_EVOLUCAO,
    null,
    null,
    null,
    null,
    (id, g) => id === "butcher_table",
    grid
  );
  assert.equal(mutacaoAto2, true, "No Ato II a mutação para Esfolador com Talho deve ter sucesso");
  assert.equal(servicalAto2.tier, 2, "O servo deve ter mutado para Tier 2");
}

// 10. A Lei da Demografia e Compra Consciente: 3 Cidadãos por Casa e Desbloqueio por Bit Milestones
{
  const grid = criarGridVazio(12);
  const catalogo = {
    shack: { pop: 3, cat: "infra" },
    stockpile: { cat: "infra" }
  };

  const estado = {
    atoAtual: 1,
    estoque: { madeira: 100, carneOssos: 50, cadaveres: 5, essencia: 0 },
    bitsAtivos: [],
    gasto: { madeira: 0, carneOssos: 0, cadaveres: 0, essencia: 0 }
  };

  const criaturas = [];
  const contadorRef = { val: 1 };

  // 1. Sem moradia -> 0 vagas
  let demo = calcularCapacidadeHabitacional(grid, catalogo, 12);
  assert.equal(demo.totalCasas, 0, "Sem moradias no início");
  assert.equal(demo.capacidadeTotal, 0, "Capacidade habitacional deve ser 0 sem casas");

  // Tentativa de compra sem moradia deve ser bloqueada
  let compraSemCasa = comprarCriatura("servical", grid, criaturas, catalogo, contadorRef, ehCaminhavelSimples, estado, 16, 12);
  assert.equal(compraSemCasa.sucesso, false, "Compra sem casa deve falhar");
  assert.equal(compraSemCasa.motivo, "sem_vagas", "Motivo deve ser sem_vagas");

  // 2. Ergue 1 Cela Santuário (shack) -> Regra de Ouro: Exatamente 3 cidadãos por casa!
  grid[3][3].objeto = "shack";
  demo = calcularCapacidadeHabitacional(grid, catalogo, 12);
  assert.equal(demo.totalCasas, 1, "1 casa construída");
  assert.equal(demo.capacidadeTotal, 3, "1 casa DEVE abrigar exatamente 3 cidadãos");

  // 3. Compra o 1º Serviçal (custo 15 madeira)
  const c1 = comprarCriatura("servical", grid, criaturas, catalogo, contadorRef, ehCaminhavelSimples, estado, 16, 12);
  assert.equal(c1.sucesso, true, "1º Serviçal comprado com sucesso");
  assert.equal(criaturas.length, 1, "População deve ser 1");
  assert.equal(estado.estoque.madeira, 85, "Madeira descontada de 100 para 85");

  // 4. Compra o 2º Serviçal
  const c2 = comprarCriatura("servical", grid, criaturas, catalogo, contadorRef, ehCaminhavelSimples, estado, 16, 12);
  assert.equal(c2.sucesso, true, "2º Serviçal comprado com sucesso");
  assert.equal(criaturas.length, 2, "População deve ser 2");

  // 5. Tentativa de comprar Arrastador sem Bit I e sem Câmara de Despojos deve ser bloqueada
  const arrastadorBloqueado = comprarCriatura("arrastador", grid, criaturas, catalogo, contadorRef, ehCaminhavelSimples, estado, 16, 12);
  assert.equal(arrastadorBloqueado.sucesso, false, "Arrastador sem Bit I nem Despojo deve ser bloqueado");
  assert.equal(arrastadorBloqueado.motivo, "milestone_bloqueado", "Deve acusar milestone bloqueado");

  // 6. Conquista Bit I (15 Madeira acumulada)
  estado.bitsAtivos.push("bit_madeira_15");
  const c3 = comprarCriatura("arrastador", grid, criaturas, catalogo, contadorRef, ehCaminhavelSimples, estado, 16, 12);
  assert.equal(c3.sucesso, true, "Arrastador comprado com sucesso após Bit I");
  assert.equal(criaturas.length, 3, "População deve ser 3 (teto da 1ª casa atingido!)");

  // 7. Tentativa de comprar o 4º cidadão com a moradia lotada (3/3) DEVE SER BLOQUEADA!
  const c4Bloqueado = comprarCriatura("servical", grid, criaturas, catalogo, contadorRef, ehCaminhavelSimples, estado, 16, 12);
  assert.equal(c4Bloqueado.sucesso, false, "Compra do 4º cidadão com moradia lotada deve falhar");
  assert.equal(c4Bloqueado.motivo, "sem_vagas", "Deve acusar sem vagas");
  assert.equal(criaturas.length, 3, "População permanece travada em 3");

  // 8. Ergue a 2ª moradia (outra Cela Santuário) -> Capacidade sobe para 6!
  grid[5][5].objeto = "shack";
  demo = calcularCapacidadeHabitacional(grid, catalogo, 12);
  assert.equal(demo.totalCasas, 2, "2 casas construídas");
  assert.equal(demo.capacidadeTotal, 6, "2 casas DEVEM abrigar exatamente 6 cidadãos");

  // Agora a compra do 4º cidadão é autorizada!
  const c4 = comprarCriatura("servical", grid, criaturas, catalogo, contadorRef, ehCaminhavelSimples, estado, 16, 12);
  assert.equal(c4.sucesso, true, "4º cidadão autorizado após construção da 2ª moradia");
  assert.equal(criaturas.length, 4, "População agora é 4/6");
}

console.log("OK: JobBoard, Bits, Saldos, Conflito Dramático, Arrastador, Regras de Atos e Recrutamento do Talho");
