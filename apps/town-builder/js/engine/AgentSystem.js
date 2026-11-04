/**
 * VOID_OS AgentSystem
 * Máquina de Estados Finitos (FSM) de Coleta em Órbita, JobBoard com Reserva Atômica,
 * Fila de Ordens (orderQueue), Geração de Bits na Entrega, Conflito Interno por Escassez
 * e Renderização Body Horror das 16 Criaturas Soberanas.
 */

import { JobBoard } from "./JobBoard.js";
import {
  registrarEntregaRecurso,
  registrarGastoRecurso,
  registrarMorteConflito
} from "../core/GameState.js";
import { SoundSystem } from "../core/SoundSystem.js";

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
 * Determina o ponto de depósito prioritário da colônia:
 * 1. Câmara de Despojos (stockpile / infra_camara_despojos_era1_nv2 / celeiro_graos_floresta) se já construída
 * 2. Núcleo Central (poi_nucleo_senhorial_era1_nv1 / nexus) como fogueira/depósito primordial
 * 3. Fallback: homeX, homeY da própria criatura
 */
export function resolverPontoDeposito(grid, gridSize = 24, ehCelulaCaminhavel = null, fallback = null) {
  let pontoDespojo = null;
  let pontoNucleo = null;

  for (let x = 0; x < gridSize; x++) {
    for (let y = 0; y < gridSize; y++) {
      const cell = grid && grid[x] && grid[x][y];
      const obj = cell ? cell.objeto : null;
      if (!obj) continue;
      if (obj === "stockpile" || obj === "infra_camara_despojos_era1_nv2" || obj === "celeiro_graos_floresta") {
        pontoDespojo = { x, y, tipo: obj };
        break;
      }
      if (obj.startsWith("poi_nucleo_") || obj === "nexus" || obj.startsWith("poi_nexus_")) {
        pontoNucleo = { x, y, tipo: obj };
      }
    }
    if (pontoDespojo) break;
  }

  const alvo = pontoDespojo || pontoNucleo;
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
        return { tx: vx, ty: vy, px: alvo.x, py: alvo.y, tipo: alvo.tipo };
      }
    }
  }
  return { tx: alvo.x, ty: alvo.y, px: alvo.x, py: alvo.y, tipo: alvo.tipo };
}

/**
 * Sincroniza a população do reino com os edifícios habitacionais (clamp de 16 criaturas)
 */
export function sincronizarAgentesComReino(
  grid,
  criaturas,
  CATALOGO,
  contadorRef,
  ehCelulaCaminhavel,
  maxCriaturas = 16,
  gridSize = 24,
  jobBoard = JobBoard
) {
  const origens = [];
  let totalPopSlots = 0;

  for (let x = 0; x < gridSize; x++) {
    for (let y = 0; y < gridSize; y++) {
      const obj = grid[x][y].objeto;
      if (obj && CATALOGO[obj]) {
        const def = CATALOGO[obj];
        if (def.pop) {
          const nv = grid[x][y].nivel || 1;
          totalPopSlots += (def.pop * nv);
          origens.push({ x, y, tipo: obj, nivel: nv });
        }
      }
    }
  }

  // Regra Soberana: Mínimo sagrado de 3 servos no início do domínio (Núcleo + 1 Casa)
  const metaCriaturas = Math.min(Math.max(totalPopSlots, 3), maxCriaturas);

  if (origens.length === 0) {
    let nx = Math.floor(gridSize / 2);
    let ny = Math.floor(gridSize / 2);
    for (let x = 0; x < gridSize; x++) {
      for (let y = 0; y < gridSize; y++) {
        if (grid[x][y].objeto === "nexus" || (grid[x][y].objeto && grid[x][y].objeto.startsWith("poi_nexus_"))) {
          nx = x;
          ny = y;
          break;
        }
      }
    }
    origens.push({ x: nx, y: ny, tipo: "nexus", nivel: 1 });
  }

  while (criaturas.length > metaCriaturas) {
    const removida = criaturas.pop();
    if (removida && jobBoard) jobBoard.liberarPorCriatura(removida.id);
  }

  while (criaturas.length < metaCriaturas && origens.length > 0) {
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

    const idNum = contadorRef.val++;
    const temArrastador = criaturas.some(c => c.papelEspecial === "arrastador");
    const ehArrastador = !temArrastador && (criaturas.length >= 2 || idNum === 3);
    const papel = ehArrastador ? "arrastador" : "servical";
    const nome = ehArrastador ? `Arrastador #${idNum}` : `Serviçal #${idNum}`;

    criaturas.push({
      id: "cria_" + idNum,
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
      estado: "procurar",
      alvoTrabalho: null,
      carga: 0,
      timerTrabalho: 0,
      fomeEscassez: 0,
      orderQueue: []
    });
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
    if (!gridTemObjeto("butcher_table", grid)) {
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

  const mortosParaExpurgar = [];

  for (const cria of criaturas) {
    if (cria.fomeEscassez === undefined) cria.fomeEscassez = 0;
    if (!Array.isArray(cria.orderQueue)) cria.orderQueue = [];

    // 0. Rotina Sagrada do Arrastador: Busca de cadáveres caídos e transporte para a Câmara dos Despojos
    if (cria.papelEspecial === "arrastador" && (cria.estado === "procurar" || cria.estado === "vagando")) {
      const corpoLivre = criaturas.find(c => c.estado === "morte" && !c.emArrasto);
      if (corpoLivre) {
        corpoLivre.emArrasto = true;
        cria.estado = "a_caminho_cadaver";
        cria.alvoCadaverId = corpoLivre.id;
        cria.tx = corpoLivre.x;
        cria.ty = corpoLivre.y;
      }
    }

    if (cria.estado === "a_caminho_cadaver") {
      const corpo = criaturas.find(c => c.id === cria.alvoCadaverId);
      if (!corpo || corpo.estado !== "morte") {
        cria.estado = "procurar";
        cria.alvoCadaverId = null;
      } else {
        cria.tx = corpo.x;
        cria.ty = corpo.y;
        const dCorpo = Math.hypot(corpo.x - cria.x, corpo.y - cria.y);
        if (dCorpo < 0.45) {
          cria.estado = "arrastando_corpo";
          cria.corpoCarregado = corpo;
          const deposito = resolverPontoDeposito(grid, grid.length || 24, ehCelulaCaminhavel, cria);
          if (deposito) {
            cria.tx = deposito.tx;
            cria.ty = deposito.ty;
            cria.pontoEntrega = deposito;
          } else {
            cria.tx = cria.homeX;
            cria.ty = cria.homeY;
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

    // 1. Estado: Morte definitiva (Pose de anim_death estendida no solo por alguns segundos)
    if (cria.estado === "morte") {
      cria.timerCadaver = (cria.timerCadaver !== undefined ? cria.timerCadaver : 4.5) - dt;
      cria.tx = cria.x;
      cria.ty = cria.y;
      if (cria.timerCadaver <= 0) {
        mortosParaExpurgar.push(cria.id);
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
      cria.timerTrabalho -= dt;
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
        let cargaBase = TIERS_EVOLUCAO[cria.tier].qtdPorCiclo;
        if (cria.tier === 2 && gridTemObjeto("butcher_table", grid)) {
          cargaBase += 1;
        }
        const temNexusAtivo = gridTemObjeto("nexus", grid) || gridTemObjeto("poi_nexus_primordial_era2_nv1", grid) || gridTemObjeto("poi_nexus_primordial_era2_nv2", grid) || gridTemObjeto("poi_nexus_primordial_era2_nv3", grid);
        const temTemploAtivo = gridTemObjeto("temple", grid) || gridTemObjeto("magia_templo_primordial_era2_nv1", grid);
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
            const isCarvalho = cell.objeto === "oak" || (cell.objeto && cell.objeto.startsWith("flora_carvalho_")) || cell.objeto === "flora_arvoredo_ancestral";
            const isPinheiro = cell.objeto === "pine" || (cell.objeto && cell.objeto.startsWith("flora_pinheiro_")) || (cell.objeto && cell.objeto.startsWith("flora_bosque_pinheiros_"));
            const isCepo = cell.objeto === "stump" || (cell.objeto && cell.objeto.includes("degradado"));

            if (isCarvalho) {
              if (cell.cargasFlora === undefined) cell.cargasFlora = 3;
              cell.cargasFlora--;
              if (cell.cargasFlora <= 0) {
                cell.objeto = cell.objeto === "oak" ? "pine" : "flora_pinheiro_sombrio";
                cell.cargasFlora = 2;
                if (spawnParticula && isoX && isoY) {
                  spawnParticula(isoX(rx, ry), isoY(rx, ry), 0, -20, 0.6, 3, "madeira");
                }
              }
            } else if (isPinheiro) {
              if (cell.cargasFlora === undefined) cell.cargasFlora = 2;
              cell.cargasFlora--;
              if (cell.cargasFlora <= 0) {
                cell.objeto = cell.objeto === "pine" ? "stump" : "flora_arvoredo_ancestral_degradado";
                cell.cargasFlora = 1;
                if (spawnParticula && isoX && isoY) {
                  spawnParticula(isoX(rx, ry), isoY(rx, ry), 0, -16, 0.6, 2.5, "madeira");
                }
              }
            } else if (isCepo) {
              cell.objeto = null;
              cell.cargasFlora = 0;
              cell.sementeTimer = 60 + Math.random() * 30;
              cell.sementeTipo = Math.random() < 0.35 ? "flora_carvalho_ancestral_1" : "flora_pinheiro_sombrio";
              if (spawnParticula && isoX && isoY) {
                spawnParticula(isoX(rx, ry), isoY(rx, ry), 0, -12, 0.8, 3.5, "madeira");
              }
            }
          }
        }

        cria.estado = "retornando";
        const deposito = resolverPontoDeposito(grid, grid.length || 24, ehCelulaCaminhavel, cria);
        if (deposito) {
          cria.tx = deposito.tx;
          cria.ty = deposito.ty;
          cria.pontoEntrega = deposito;
        } else {
          cria.tx = cria.homeX;
          cria.ty = cria.homeY;
        }
      }
      continue;
    }

    const dx = cria.tx - cria.x;
    const dy = cria.ty - cria.y;
    const dist = Math.hypot(dx, dy);

    if (dist < 0.08) {
      cria.x = cria.tx;
      cria.y = cria.ty;

      if (cria.estado === "ordem_mover") {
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
          cria.estado = "procurar";
          cria.pausa = 0.8;
          continue;
        }
      }

      // Descarregar no Depósito/Núcleo -> gera Saldos e avalia Bits de Evolução
      if (cria.estado === "retornando") {
        const tDef = TIERS_EVOLUCAO[cria.tier];
        const novosBits = registrarEntregaRecurso(tDef.recursoGerado, cria.carga, cria.nome, GameState);
        cria.carga = 0;
        cria.xp += 5;
        cria.fomeEscassez = 0;

        if (spawnParticula && isoX && isoY) {
          const pxAlvo = cria.pontoEntrega ? cria.pontoEntrega.px : cria.homeX;
          const pyAlvo = cria.pontoEntrega ? cria.pontoEntrega.py : cria.homeY;
          const hxIso = isoX(pxAlvo, pyAlvo);
          const hyIso = isoY(pxAlvo, pyAlvo);
          spawnParticula(hxIso, hyIso, 0, -22, 0.8, 3.5, cria.tier === 3 ? "magia" : "ouro");
        }

        if (novosBits && novosBits.length > 0) {
          for (const b of novosBits) {
            if (dispararSussurro) {
              dispararSussurro(`🔓 ${b.nome}: ${b.desc}`, "⚡ Bit de Evolução Consagrado");
            }
            if (onBitUnlocked) onBitUnlocked(b);
          }
        }

        if (onResourceDelivered) onResourceDelivered(novosBits);
        cria.estado = "procurar";
        cria.pausa = 0.8 + Math.random() * 0.8;
        continue;
      }

      // Chegou ao recurso
      if (cria.estado === "a_caminho" && cria.alvoTrabalho) {
        cria.estado = "coletando";
        cria.fomeEscassez = 0;
        const velFator = (cria.tier === 2 && gridTemObjeto("butcher_table", grid)) ? 0.65 : 1.3;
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
          cria.tx = achado.px;
          cria.ty = achado.py;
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
      const passo = Math.min(dist, cria.vel * dt);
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
