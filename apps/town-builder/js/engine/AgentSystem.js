/**
 * VOID_OS AgentSystem
 * Máquina de Estados Finitos (FSM) de Coleta em Órbita, 16 Criaturas Soberanas,
 * Tiers de Evolução Visceral (Cria -> Ceifador -> Guardião Ascenso) e Renderização Body Horror.
 */

/**
 * Busca rápida em anel (raio <= 4) para a criatura coletar o recurso correspondente ao seu Tier
 */
export function buscarRecursoParaTier(hx, hy, tier, grid, ehCelulaCaminhavel, gridSize = 24) {
  let tiposValidos = [];
  if (tier === 1) {
    // Tier 1 (Cria Cadavérica): Madeira e Matéria Vegetal Bruta (Carvalhos e Pinheiros FBX -> Cepos)
    tiposValidos = [
      "oak", "pine", "stump",
      "flora_carvalho_ancestral_1", "flora_carvalho_ancestral_2", "flora_arvoredo_ancestral", "flora_arvoredo_ancestral_degradado",
      "flora_pinheiro_sombrio", "flora_bosque_pinheiros_sombrios", "flora_bosque_pinheiros_degradado",
      "crates", "prop_caixote_despojos", "prop_barril_visceral", "prop_pilha_toras_negras", "granary", "shack"
    ];
  } else if (tier === 2) {
    // Tier 2 (Ceifador Carniçal): Refino Visceral de Carne & Ossos
    tiposValidos = ["butcher_table", "bone_wall", "corrupted_soil", "crypt", "graveyard", "blacksmith", "sawmill", "butcher_sanctum", "crypt_bones"];
  } else if (tier === 3) {
    // Tier 3 (Guardião Ascenso): Fabricação Contínua de Essência Pura (Nexus Primordial FBX e Santuários)
    tiposValidos = [
      "nexus", "poi_nexus_primordial_era2_nv1", "poi_nexus_primordial_era2_nv2", "poi_nexus_primordial_era2_nv3",
      "temple", "magia_santuario_devocao_era1_nv1", "magia_santuario_devocao_era1_nv2", "magia_templo_primordial_era2_nv1",
      "void_obelisk", "soul_well", "blood_altar", "void_gate", "worship_totem", "fountain", "nexus_fountain", "temple_devotion"
    ];
  }

  if (tiposValidos.length === 0) return null;

  const RAIO = 4;
  for (let r = 1; r <= RAIO; r++) {
    for (let ox = -r; ox <= r; ox++) {
      for (let oy = -r; oy <= r; oy++) {
        if (Math.abs(ox) !== r && Math.abs(oy) !== r) continue;
        const nx = hx + ox;
        const ny = hy + oy;
        if (nx >= 0 && nx < gridSize && ny >= 0 && ny < gridSize) {
          const c = grid[nx][ny];
          if (!c) continue;
          const alvoObj = c.objeto;
          const alvoTerr = c.terreno;
          if (tiposValidos.includes(alvoObj) || tiposValidos.includes(alvoTerr)) {
            const vizinhos = [[1, 0], [-1, 0], [0, 1], [0, -1]];
            for (const [vx, vy] of vizinhos) {
              const px = nx + vx;
              const py = ny + vy;
              if (ehCelulaCaminhavel(px, py, grid)) {
                return { rx: nx, ry: ny, px, py, tipo: alvoObj || alvoTerr };
              }
            }
          }
        }
      }
    }
  }
  return null;
}

/**
 * Sincroniza a população do reino com os edifícios habitacionais (clamp de 16 criaturas)
 */
export function sincronizarAgentesComReino(grid, criaturas, CATALOGO, contadorRef, ehCelulaCaminhavel, maxCriaturas = 16, gridSize = 24) {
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

  // Base primordial: 2 coletores de árvore iniciais garantidos pela Vontade
  // Cada casa simples (shack) adiciona +1 habitante, cottage +2, até o teto de 16
  const metaCriaturas = Math.min(Math.max(totalPopSlots + 2, 2), maxCriaturas);

  // Se não houver habitações construídas ainda, as 2 criaturas operam a partir do Nexus primordial ou centro
  if (origens.length === 0) {
    let nx = Math.floor(gridSize / 2);
    let ny = Math.floor(gridSize / 2);
    for (let x = 0; x < gridSize; x++) {
      for (let y = 0; y < gridSize; y++) {
        if (grid[x][y].objeto === "nexus" || (grid[x][y].objeto && grid[x][y].objeto.startsWith("poi_nexus_"))) {
          nx = x; ny = y; break;
        }
      }
    }
    origens.push({ x: nx, y: ny, tipo: "nexus", nivel: 1 });
  }

  while (criaturas.length > metaCriaturas) {
    criaturas.pop();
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
    criaturas.push({
      id: "cria_" + idNum,
      nome: `Cria #${idNum}`,
      tier: 1, // Inicia como Cria Cadavérica (Tier 1)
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
      vel: 1.35 + Math.random() * 0.35,
      fase: Math.random() * Math.PI * 2,
      pausa: 0,
      estado: "procurar",
      alvoTrabalho: null,
      carga: 0,
      timerTrabalho: 0
    });
  }
}

/**
 * Executa a mutação visceral de uma criatura para o próximo Tier
 */
export function evoluirCriatura(idCriatura, criaturas, GameState, TIERS_EVOLUCAO, spawnParticula, dispararSussurro, isoX, isoY, gridTemObjeto, grid) {
  const cria = criaturas.find(c => c.id === idCriatura);
  if (!cria) return false;

  if (cria.tier === 1) {
    // Pré-requisito de Infraestrutura: Requer Talho dos Exumados no reino
    if (!gridTemObjeto("butcher_table", grid)) {
      if (dispararSussurro) dispararSussurro("Mutação bloqueada: Erga o Talho dos Exumados para habilitar o refino de ossos!");
      return false;
    }
    if (GameState.estoque.carneOssos < 30) {
      if (dispararSussurro) dispararSussurro("Matéria insuficiente: São necessários 30 Carne & Ossos.");
      return false;
    }

    GameState.estoque.carneOssos -= 30;
    cria.tier = 2;
    cria.nome = cria.nome.replace("Cria", "Ceifador");
    if (dispararSussurro) dispararSussurro(`${cria.nome} consumiu os ossos ancestrais no Talho e despertou como Ceifador Carniçal!`);
  } else if (cria.tier === 2) {
    // Pré-requisito de Infraestrutura: Requer Nexus Primordial ou Templo da Devoção (Canônico ou FBX)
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

    GameState.estoque.carneOssos -= 50;
    cria.tier = 3;
    cria.nome = cria.nome.replace("Esfolador", "Guardião Ascenso").replace("Ceifador", "Guardião Ascenso");
    if (dispararSussurro) dispararSussurro(`✨ O ÁPICE: ${cria.nome} ascendeu como Guardião e iniciou a Fabricação de Essência Pura!`);
  } else {
    return false;
  }

  // Efeito de partículas de transmutação no canvas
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
 * Atualização contínua do comportamento dos agentes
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
  onResourceDelivered = null
) {
  if (!animacoesAtivas) return;

  for (const cria of criaturas) {
    if (cria.pausa > 0) {
      cria.pausa -= dt;
      continue;
    }

    // Estado: Coletando no Bloco de Recurso
    if (cria.estado === "coletando") {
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
        // Bônus do Ceifador (Tier 2 com Talho construído)
        if (cria.tier === 2 && gridTemObjeto("butcher_table", grid)) {
          cargaBase += 1;
        }
        // Bônus do Guardião Ascenso (Tier 3 com Nexus ou Templo)
        const temNexusAtivo = gridTemObjeto("nexus", grid) || gridTemObjeto("poi_nexus_primordial_era2_nv1", grid) || gridTemObjeto("poi_nexus_primordial_era2_nv2", grid) || gridTemObjeto("poi_nexus_primordial_era2_nv3", grid);
        const temTemploAtivo = gridTemObjeto("temple", grid) || gridTemObjeto("magia_templo_primordial_era2_nv1", grid);
        if (cria.tier === 3 && (temNexusAtivo || temTemploAtivo)) {
          cargaBase += 1;
        }
        cria.carga = cargaBase;

        // Consumo Celular e Decaimento Gradual da Flora (Tier 1: Carvalho -> Pinheiro -> Cepo -> Semente)
        if (cria.tier === 1 && cria.alvoTrabalho && grid) {
          const rx = cria.alvoTrabalho.rx;
          const ry = cria.alvoTrabalho.ry;
          if (grid[rx] && grid[rx][ry]) {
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
              cell.sementeTimer = 60 + Math.random() * 30; // 60s a 90s para brotar nova árvore
              cell.sementeTipo = Math.random() < 0.35 ? "flora_carvalho_ancestral_1" : "flora_pinheiro_sombrio";
              if (spawnParticula && isoX && isoY) {
                spawnParticula(isoX(rx, ry), isoY(rx, ry), 0, -12, 0.8, 3.5, "madeira");
              }
            }
          }
        }

        cria.estado = "retornando";
        cria.tx = cria.homeX;
        cria.ty = cria.homeY;
      }
      continue;
    }

    const dx = cria.tx - cria.x;
    const dy = cria.ty - cria.y;
    const dist = Math.hypot(dx, dy);

    if (dist < 0.08) {
      cria.x = cria.tx;
      cria.y = cria.ty;

      // Descarregar e alimentar estoque
      if (cria.estado === "retornando") {
        const tDef = TIERS_EVOLUCAO[cria.tier];
        GameState.estoque[tDef.recursoGerado] += cria.carga;
        cria.carga = 0;
        cria.xp += 5;

        // Efeito de depósito
        if (spawnParticula && isoX && isoY) {
          const hxIso = isoX(cria.homeX, cria.homeY);
          const hyIso = isoY(cria.homeX, cria.homeY);
          spawnParticula(hxIso, hyIso, 0, -22, 0.8, 3.5, cria.tier === 3 ? "magia" : "ouro");
        }

        if (onResourceDelivered) onResourceDelivered();
        cria.estado = "procurar";
        cria.pausa = 0.8 + Math.random() * 0.8;
        continue;
      }

      // Chegou ao recurso
      if (cria.estado === "a_caminho" && cria.alvoTrabalho) {
        cria.estado = "coletando";
        const velFator = (cria.tier === 2 && gridTemObjeto("butcher_table", grid)) ? 0.65 : 1.3;
        cria.timerTrabalho = velFator + Math.random() * 0.6;
        continue;
      }

      // Procurar recurso do seu Tier
      if (cria.estado === "procurar") {
        const achado = buscarRecursoParaTier(cria.homeX, cria.homeY, cria.tier, grid, ehCelulaCaminhavel);
        if (achado) {
          cria.alvoTrabalho = achado;
          cria.estado = "a_caminho";
          cria.tx = achado.px;
          cria.ty = achado.py;
          continue;
        } else {
          cria.estado = "vagando";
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
          candidatosEstrada.push({ nx, ny, peso: voltou ? 1 : 5 });
        } else {
          candidatosLivres.push({ nx, ny, peso: voltou ? 1 : 2 });
        }
      }

      const lista = candidatosEstrada.length > 0 ? candidatosEstrada : candidatosLivres;
      if (lista.length > 0) {
        lista.sort((a, b) => (b.peso + Math.random() * 2) - (a.peso + Math.random() * 2));
        cria.prevX = Math.round(cria.x);
        cria.prevY = Math.round(cria.y);
        cria.tx = lista[0].nx;
        cria.ty = lista[0].ny;
      } else {
        cria.pausa = 1.0;
      }

      if (cria.estado === "vagando" && Math.random() < 0.25) {
        cria.estado = "procurar";
      }

      if (Math.random() < 0.10) {
        cria.pausa = 0.5 + Math.random() * 0.8;
      }
    } else {
      const passo = Math.min(dist, cria.vel * dt);
      cria.x += (dx / dist) * passo;
      cria.y += (dy / dist) * passo;
    }
  }
}

/**
 * Renderização visual das Criaturas com Body Horror e diferenciação de Tiers
 */
export function desenharAgenteColono(context, px, py, cria, tempo, TIERS_EVOLUCAO, TILE_H = 32, modoNoite = false) {
  context.save();
  const tDef = TIERS_EVOLUCAO[cria.tier];

  let saltito = 0;
  if (cria.tier === 3) {
    saltito = Math.sin(tempo * 3 + cria.fase) * 4 + 3;
  } else {
    saltito = (cria.pausa > 0 || cria.estado === "coletando") ? 0 : Math.abs(Math.sin(tempo * 10 + cria.fase)) * 2.5;
  }

  context.translate(px, py + TILE_H / 2);

  // Sombra projetada no chão
  context.fillStyle = cria.tier === 3 ? "rgba(192, 132, 252, 0.25)" : "rgba(0, 0, 0, 0.35)";
  context.beginPath();
  context.ellipse(0, 0, cria.tier === 3 ? 7 : 5, cria.tier === 3 ? 3.5 : 2.5, 0, 0, Math.PI * 2);
  context.fill();

  // Halo Místico para o Tier 3 (Ápice da Fabricação de Essência)
  if (cria.tier === 3) {
    context.strokeStyle = "rgba(192, 132, 252, 0.4)";
    context.lineWidth = 1.5;
    context.beginPath();
    context.ellipse(0, -14 - saltito, 7, 3, 0, 0, Math.PI * 2);
    context.stroke();
  }

  // Corpo / Túnica por Tier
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

  // Cabeça / Elmo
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

  // Carga Transportada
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

  // Tocha noturna
  if (modoNoite) {
    context.fillStyle = cria.tier === 3 ? "#c084fc" : "#fbbf24";
    context.beginPath();
    context.arc(5, -11 - saltito, 2, 0, Math.PI * 2);
    context.fill();
  }

  context.restore();
}
