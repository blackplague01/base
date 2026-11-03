/**
 * VOID_OS InspecaoModal
 * Painel Inferior de Inspeção Cultural, Modo Cursor,
 * Upgrades Visuais de Estruturas (Níveis 1 -> 2 -> 3) e Demolição Segura.
 */

export let celulaInspecionada = null;

export function getCelulaInspecionada() {
  return celulaInspecionada;
}

export function setCelulaInspecionada(cel) {
  celulaInspecionada = cel;
}

/**
 * Abre a ficha de lore cultural e mecânica para a célula inspecionada
 */
export function abrirInspecaoCultural(
  gx,
  gy,
  grid,
  CATALOGO,
  ORDENS,
  LORE_CULTURAL,
  TIERS_EVOLUCAO,
  GameState,
  criaturas,
  callbacks = {}
) {
  const {
    onEvoluirCriatura,
    onAprimorarEdificio,
    onDemolirTile,
    gridSize = 24
  } = callbacks;

  if (gx < 0 || gx >= gridSize || gy < 0 || gy >= gridSize) return;
  celulaInspecionada = { x: gx, y: gy };

  const c = grid[gx][gy];
  const alvoId = c.objeto || c.terreno;
  const def = (CATALOGO && CATALOGO[alvoId]) || { nome: alvoId, cat: "terrenos" };
  const loreInfo = (LORE_CULTURAL && LORE_CULTURAL[alvoId]) || {
    func: "Elemento do solo do reino.",
    lore: "A terra absorve os passos e os séculos sem nunca reclamar cansaço."
  };

  // Verificar se há criatura no tile
  const criaturaAli = criaturas ? criaturas.find(cr => Math.hypot(cr.x - gx, cr.y - gy) < 0.7) : null;

  const elCard = document.getElementById("cardInspecaoCultural");
  const elIcone = document.getElementById("inspIcone");
  const elNome = document.getElementById("inspNome");
  const elOrdem = document.getElementById("inspOrdem");
  const elFunc = document.getElementById("inspFuncionalidade");
  const elLore = document.getElementById("inspLore");
  const elAcoes = document.getElementById("inspAcoes");

  if (criaturaAli) {
    const tDef = TIERS_EVOLUCAO[criaturaAli.tier];
    if (elIcone) elIcone.textContent = tDef.icone;
    if (elNome) elNome.textContent = `${criaturaAli.nome} (Tier ${criaturaAli.tier})`;
    if (elOrdem) {
      elOrdem.textContent = "CRIATURA VIVA";
      elOrdem.style.color = tDef.cor;
    }
    if (elFunc) elFunc.textContent = `${tDef.papel}. Gera +${tDef.qtdPorCiclo} de ${tDef.recursoGerado} por ciclo. XP: ${criaturaAli.xp} pts.`;
    if (elLore) elLore.textContent = `"${tDef.lore}"`;

    if (elAcoes) {
      if (criaturaAli.tier < 3) {
        const prox = criaturaAli.tier === 1 ? "30 🦴" : "50 🦴";
        elAcoes.innerHTML = `<button class="btn-acao-inspecao primario" id="btnInspEvoluirCriatura">Transmutar Criatura (${prox})</button>`;
        const btn = document.getElementById("btnInspEvoluirCriatura");
        if (btn && onEvoluirCriatura) {
          btn.onclick = () => onEvoluirCriatura(criaturaAli.id);
        }
      } else {
        elAcoes.innerHTML = `<span style="font-family: var(--fonte-mono); font-size: 10px; color: #c084fc; font-weight: bold;">✨ ÁPICE DA FABRICAÇÃO DE ESSÊNCIA ATIVO</span>`;
      }
    }
  } else {
    const ordemDef = ORDENS ? ORDENS[def.cat] : null;
    if (elIcone) elIcone.textContent = ordemDef ? ordemDef.badge.split(" ")[0] : "🏛️";
    if (elNome) elNome.textContent = def.nome || alvoId;
    if (elOrdem) {
      elOrdem.textContent = ordemDef ? ordemDef.nome.toUpperCase() : "SOLO";
      elOrdem.style.color = ordemDef ? ordemDef.cor : "#c9a227";
    }
    if (elFunc) elFunc.textContent = loreInfo.func;
    if (elLore) elLore.textContent = `"${loreInfo.lore}"`;

    if (c.objeto && elAcoes) {
      const nv = c.nivel || 1;
      if (elNome) elNome.textContent = `${def.nome || alvoId} [Nv. ${nv}]`;
      let btnUpgradeHtml = "";

      if (nv === 1) {
        const pode2 = GameState.estoque.madeira >= 25 && GameState.estoque.carneOssos >= 15;
        btnUpgradeHtml = `<button class="btn-acao-inspecao primario" id="btnInspUpgradeEdificio" ${pode2 ? "" : "disabled"} style="margin-bottom: 6px;">Aprimorar para Nv. 2 (25 🪵, 15 🦴)</button>`;
      } else if (nv === 2) {
        const pode3 = GameState.estoque.madeira >= 50 && GameState.estoque.carneOssos >= 30 && GameState.estoque.essencia >= 10;
        btnUpgradeHtml = `<button class="btn-acao-inspecao primario" id="btnInspUpgradeEdificio" style="border-color: #c084fc; color: #c084fc; margin-bottom: 6px;" ${pode3 ? "" : "disabled"}>Consagrar ao Nv. 3 (50 🪵, 30 🦴, 10 ✨)</button>`;
      } else {
        btnUpgradeHtml = `<div style="font-family: var(--fonte-mono); font-size: 10px; color: #c084fc; font-weight: bold; margin-bottom: 6px;">⭐ EDIFÍCIO CONSAGRADO AO ÁPICE (NV. 3)</div>`;
      }

      elAcoes.innerHTML = `
        ${btnUpgradeHtml}
        <button class="btn-acao-inspecao" id="btnInspDemolir">Remover Estrutura</button>
      `;

      const btnUp = document.getElementById("btnInspUpgradeEdificio");
      if (btnUp && onAprimorarEdificio) {
        btnUp.onclick = () => onAprimorarEdificio(gx, gy);
      }
      const btnDel = document.getElementById("btnInspDemolir");
      if (btnDel && onDemolirTile) {
        btnDel.onclick = () => onDemolirTile(gx, gy);
      }
    } else if (elAcoes) {
      elAcoes.innerHTML = "";
    }
  }

  if (elCard) elCard.style.display = "block";
  if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(20);
}

/**
 * Fecha o modal de inspeção cultural
 */
export function fecharInspecaoCultural() {
  celulaInspecionada = null;
  const elCard = document.getElementById("cardInspecaoCultural");
  if (elCard) elCard.style.display = "none";
}

/**
 * Aprimoramento e Consagração Visual de Edifícios (Níveis 1, 2 e 3)
 */
export function aprimorarEdificio(
  gx,
  gy,
  grid,
  CATALOGO,
  GameState,
  callbacks = {}
) {
  const {
    spawnParticula,
    isoX,
    isoY,
    dispararSussurro,
    salvarHistorico,
    salvarEstadoJogo,
    sincronizarAgentesComReino,
    atualizarHUDTotais,
    abrirInspecaoCulturalRef,
    gridSize = 24
  } = callbacks;

  if (gx < 0 || gx >= gridSize || gy < 0 || gy >= gridSize) return false;
  const c = grid[gx][gy];
  if (!c || !c.objeto) return false;

  const nv = c.nivel || 1;
  const def = CATALOGO ? CATALOGO[c.objeto] : null;

  if (nv === 1) {
    if (GameState.estoque.madeira < 25 || GameState.estoque.carneOssos < 15) {
      if (dispararSussurro) dispararSussurro("Recursos insuficientes para o aprimoramento rúnico!");
      return false;
    }
    GameState.estoque.madeira -= 25;
    GameState.estoque.carneOssos -= 15;
    c.nivel = 2;
  } else if (nv === 2) {
    if (GameState.estoque.madeira < 50 || GameState.estoque.carneOssos < 30 || GameState.estoque.essencia < 10) {
      if (dispararSussurro) dispararSussurro("Recursos insuficientes para a consagração do ápice!");
      return false;
    }
    GameState.estoque.madeira -= 50;
    GameState.estoque.carneOssos -= 30;
    GameState.estoque.essencia -= 10;
    c.nivel = 3;
  } else {
    return false;
  }

  // Efeito de partículas
  if (spawnParticula && isoX && isoY) {
    const px = isoX(gx, gy);
    const py = isoY(gx, gy);
    for (let i = 0; i < 22; i++) {
      spawnParticula(px, py, (Math.random() - 0.5) * 35, -20 - Math.random() * 25, 0.85, 3.8, c.nivel === 3 ? "magia" : "fogo");
    }
  }

  if (dispararSussurro) {
    dispararSussurro(`${def ? def.nome : "Estrutura"} aprimorada para Nível ${c.nivel}! Carapaças rúnicas ativadas.`);
  }

  if (typeof navigator !== "undefined" && navigator.vibrate) {
    navigator.vibrate([40, 60, 40]);
  }

  if (salvarHistorico) salvarHistorico();
  if (salvarEstadoJogo) salvarEstadoJogo();
  if (sincronizarAgentesComReino) sincronizarAgentesComReino();
  if (atualizarHUDTotais) atualizarHUDTotais();
  if (abrirInspecaoCulturalRef) abrirInspecaoCulturalRef(gx, gy);

  return true;
}

/**
 * Demole a estrutura no tile inspecionado
 */
export function demolirTileInspecionado(
  gx,
  gy,
  grid,
  callbacks = {}
) {
  const {
    salvarHistorico,
    sincronizarAgentesComReino,
    fecharInspecao,
    dispararSussurro,
    gridSize = 24
  } = callbacks;

  if (gx >= 0 && gx < gridSize && gy >= 0 && gy < gridSize) {
    grid[gx][gy].objeto = null;
    grid[gx][gy].nivel = 1;
    if (salvarHistorico) salvarHistorico();
    if (sincronizarAgentesComReino) sincronizarAgentesComReino();
    if (fecharInspecao) fecharInspecao();
    if (dispararSussurro) dispararSussurro("Estrutura expurgada. O espaço foi devolvido ao Vazio.");
  }
}
