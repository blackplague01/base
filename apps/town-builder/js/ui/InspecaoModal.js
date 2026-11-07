/**
 * VOID_OS InspecaoModal
 * Painel Inferior de Inspeção Cultural, Modo Cursor,
 * Upgrades Visuais de Estruturas (Níveis 1 -> 2 -> 3) e Demolição Segura.
 */

import { FBXModelManager } from "../engine/FBXModelManager.js";
import { itemDesbloqueadoPorBitOuTomo, registrarGastoRecurso } from "../core/GameState.js";
import { normalizarFootprint, resolveRootCell } from "../input/TouchHandler.js";
import { InteriorSubmapSystem } from "../engine/InteriorSubmapSystem.js";
import { InfluenceSphereSystem } from "../engine/InfluenceSphereSystem.js";
import { ForegroundLayerSystem } from "../engine/ForegroundLayerSystem.js";
import { EngineRegistry } from "../core/EngineRegistry.js";

export let celulaInspecionada = null;
export let abaInspecaoAtiva = "sinais";

export function getCelulaInspecionada() {
  return celulaInspecionada;
}

export function setCelulaInspecionada(cel) {
  celulaInspecionada = cel;
}

export function getAbaInspecaoAtiva() {
  return abaInspecaoAtiva;
}

/**
 * Alterna entre as 3 abas do Visor de Essência ([📡 SINAIS], [📜 REGISTRO], [⚔️ ORDENS])
 */
export function switchInspecaoTab(tabId = "sinais") {
  abaInspecaoAtiva = tabId;
  if (typeof document === "undefined") return tabId;

  const mapBtns = {
    sinais: document.getElementById("btnInspTabSinais"),
    registro: document.getElementById("btnInspTabRegistro"),
    ordens: document.getElementById("btnInspTabOrdens")
  };
  const mapPanes = {
    sinais: document.getElementById("inspPaneSinais"),
    registro: document.getElementById("inspPaneRegistro"),
    ordens: document.getElementById("inspPaneOrdens")
  };

  for (const [k, btn] of Object.entries(mapBtns)) {
    if (!btn) continue;
    const isAtiva = k === tabId;
    if (btn.classList) {
      btn.classList.toggle("active", isAtiva);
    }
    if (btn.style) {
      btn.style.color = isAtiva ? "#c9a227" : "#94a3b8";
      btn.style.borderColor = isAtiva ? "#c9a227" : "rgba(148, 163, 184, 0.25)";
      btn.style.background = isAtiva ? "rgba(201, 162, 39, 0.14)" : "rgba(15, 23, 42, 0.6)";
    }
  }

  for (const [k, pane] of Object.entries(mapPanes)) {
    if (!pane) continue;
    const isAtiva = k === tabId;
    if (pane.classList) {
      pane.classList.toggle("active", isAtiva);
    }
    if (pane.style) {
      // A aba 'ordens' fica visível em conjunto com 'sinais' ou quando selecionada diretamente
      pane.style.display = (isAtiva || (tabId === "sinais" && k === "ordens")) ? "block" : "none";
    }
  }

  return tabId;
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

  // 1. Resolução Soberana de Pegada Multi-Tile (Ancoragem Raiz)
  const resolved = resolveRootCell(gx, gy, grid);
  const rootGx = resolved.rootGx;
  const rootGy = resolved.rootGy;
  gx = rootGx;
  gy = rootGy;

  celulaInspecionada = { x: rootGx, y: rootGy };

  if (InfluenceSphereSystem && grid) {
    InfluenceSphereSystem.rebuildSpheresFromWorld(grid);
  }

  const threeMap = EngineRegistry ? EngineRegistry.get("ThreeMap") : null;
  if (threeMap) {
    if (typeof threeMap.setSelectedCell === "function") {
      threeMap.setSelectedCell(rootGx, rootGy);
    }
    if (typeof threeMap.triggerBuildingPulse === "function" && grid && grid[rootGx]?.[rootGy]?.objeto) {
      threeMap.triggerBuildingPulse(rootGx, rootGy);
    }
  }

  if (ForegroundLayerSystem && grid && grid[rootGx] && grid[rootGx][rootGy] && grid[rootGx][rootGy].objeto) {
    ForegroundLayerSystem.tweenCameraTo(rootGx, rootGy, 1.25, 700);
  }

  // Suprime imediatamente qualquer sussurro que esteja na tela para evitar sobreposição de caixas
  const bannerSussurro = document.getElementById("sussurroBanner");
  if (bannerSussurro) {
    bannerSussurro.style.opacity = "0";
    bannerSussurro.style.display = "none";
  }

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

  const elImg = document.getElementById("inspImgCard");
  const elCanvas3D = document.getElementById("inspCanvas3D");
  const elFootprintBadge = document.getElementById("inspFootprintBadge");
  const elSelo = document.getElementById("inspSeloCard");
  const elStatPop = document.getElementById("inspStatPop");
  const elStatCiclo = document.getElementById("inspStatCiclo");
  const elStatTomo = document.getElementById("inspStatTomo");
  const elStatGeo = document.getElementById("inspStatGeo");
  const elMoldura = document.getElementById("inspMolduraVisual");
  const elAuraAtiva = document.getElementById("inspAuraAtiva");
  const elConquista = document.getElementById("inspConquista");

  const fpNorm = normalizarFootprint(def.footprint || "1x1");
  const fpTexto = `${fpNorm.w}×${fpNorm.h}`;
  if (elFootprintBadge) {
    elFootprintBadge.textContent = `📐 ${fpTexto}`;
  }

  // Calcula resumo de Esfera de Influência ativa para o Visor de Essência ([📡 SINAIS])
  const nvEstrutura = c.nivel || 1;
  const auraSummaryObj = (c.objeto && InfluenceSphereSystem)
    ? InfluenceSphereSystem.getAuraSummaryForBuilding(alvoId, nvEstrutura)
    : null;
  let textoAura = "Sem emanação radial ativa.";
  if (auraSummaryObj) {
    textoAura = auraSummaryObj.formatted;
  } else if (InfluenceSphereSystem) {
    const infLocal = InfluenceSphereSystem.getInfluenceAt(gx, gy, grid);
    if (infLocal && infLocal.activeAuras && infLocal.activeAuras.length > 0) {
      const topAura = infLocal.activeAuras[0];
      textoAura = `Banho de Aura: ${topAura.name} (Peso ${(topAura.weight * 100).toFixed(0)}% · Raio ${topAura.radius.toFixed(1)}m)`;
    }
  }
  if (elAuraAtiva) {
    elAuraAtiva.textContent = textoAura;
  }
  if (elConquista) {
    elConquista.textContent = `Coord (${gx}, ${gy}) · Nível ${nvEstrutura} · ${def.tomo ? `Tomo ${def.tomo}` : "Era I"} · ${auraSummaryObj ? auraSummaryObj.formatted : "Estrutura Sombria"}`;
  }

  // Vincula abas do Visor de Essência ([📡 SINAIS], [📜 REGISTRO], [⚔️ ORDENS])
  const btnTabSinais = document.getElementById("btnInspTabSinais");
  const btnTabRegistro = document.getElementById("btnInspTabRegistro");
  const btnTabOrdens = document.getElementById("btnInspTabOrdens");
  if (btnTabSinais) btnTabSinais.onclick = () => switchInspecaoTab("sinais");
  if (btnTabRegistro) btnTabRegistro.onclick = () => switchInspecaoTab("registro");
  if (btnTabOrdens) btnTabOrdens.onclick = () => switchInspecaoTab("ordens");
  switchInspecaoTab("sinais");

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

    if (elStatPop) elStatPop.textContent = "1×1 · Ativa";
    if (elStatCiclo) elStatCiclo.textContent = tDef.recursoGerado.toUpperCase();
    if (elStatTomo) elStatTomo.textContent = `Tier ${criaturaAli.tier}`;
    if (elStatGeo) elStatGeo.textContent = "Servo 3D";
    if (elSelo) elSelo.textContent = `TIER ${criaturaAli.tier} · LEGIÃO`;
    if (elFootprintBadge) elFootprintBadge.textContent = "📐 1×1";
    if (elMoldura) elMoldura.style.display = "flex";
    const tierModelId = `tier${criaturaAli.tier}`;
    if (FBXModelManager && typeof FBXModelManager.renderModelPreviewToElement === "function") {
      FBXModelManager.renderModelPreviewToElement(tierModelId, elCanvas3D, elImg, { locked: false });
    }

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

    // Atualiza Moldura 3D Estilizada à Esquerda + Card Diagramado à Direita
    const m = FBXModelManager.getModelData ? FBXModelManager.getModelData(alvoId) : FBXModelManager.models.get(alvoId);

    if (elMoldura) elMoldura.style.display = "flex";
    if (elCanvas3D) elCanvas3D.style.display = "block";
    if (elImg) elImg.style.display = "none";

    if (FBXModelManager && typeof FBXModelManager.renderModelPreviewToElement === "function") {
      FBXModelManager.renderModelPreviewToElement(alvoId, elCanvas3D, elImg, {
        locked: false,
        onReady: (loaded) => {
          if (
            celulaInspecionada &&
            celulaInspecionada.x === rootGx &&
            celulaInspecionada.y === rootGy
          ) {
            if (elCanvas3D) elCanvas3D.style.display = "block";
            if (elImg) elImg.style.display = "none";
            if (elStatGeo && loaded && loaded.vertices) {
              elStatGeo.textContent = `${loaded.vertices}v · ${loaded.triangles}f`;
            }
          }
        }
      });
    } else if (elImg) {
      const sprite = FBXModelManager.getSprite(alvoId);
      if (sprite && sprite.spriteCanvas && typeof sprite.spriteCanvas.toDataURL === "function") {
        elImg.src = sprite.spriteCanvas.toDataURL();
        elImg.style.display = "block";
      }
    }

    const popStr = def.pop ? `+${def.pop}👥` : "0👥";
    if (elStatPop) elStatPop.textContent = `${fpTexto} · ${popStr}`;
    if (elStatCiclo) elStatCiclo.textContent = def.cat ? def.cat.toUpperCase() : "TERRENO";
    if (elStatTomo) elStatTomo.textContent = def.tomo ? `Tomo ${def.tomo}` : "Era I";
    if (elStatGeo) {
      elStatGeo.textContent = (m && m.vertices) ? `${m.vertices}v · ${m.triangles}f` : (c.objeto ? "FBX 3D" : "2.5D Solo");
    }

    const ehRecursoOuAdereco = def.cat === "natureza" || def.cat === "aderecos";

    if (elSelo) {
      if (def.proximaEvolucao) {
        elSelo.textContent = `EVOLUTIVO · TIER ${c.nivel || 1}`;
      } else if (ehRecursoOuAdereco) {
        elSelo.textContent = `MATÉRIA DO BIOMA · FBX`;
      } else if (c.objeto) {
        elSelo.textContent = `ÁPICE CANÔNICO · FBX`;
      } else {
        elSelo.textContent = `BIOMA DO ABISMO`;
      }
    }

    if (c.objeto && elAcoes) {
      const nv = c.nivel || 1;
      let btnUpgradeHtml = "";

      if (ehRecursoOuAdereco) {
        btnUpgradeHtml = `<div style="font-family: var(--fonte-mono); font-size: 10px; color: #fbbf24; margin-bottom: 6px;">🌲 MATÉRIA ORGÂNICA · EXTRAÍVEL PELA LEGIÃO</div>`;
      } else if (def && def.proximaEvolucao && CATALOGO && CATALOGO[def.proximaEvolucao]) {
        const proxDef = CATALOGO[def.proximaEvolucao];
        const custo = def.custoEvolucao || { madeira: 30, carneOssos: 20, essencia: 0 };
        const tomoReq = proxDef.tomo || 1;
        const tomoLiberado = itemDesbloqueadoPorBitOuTomo(proxDef, GameState);
        const temRecursos = (GameState.estoque.madeira >= (custo.madeira || 0)) &&
                            (GameState.estoque.carneOssos >= (custo.carneOssos || 0)) &&
                            (GameState.estoque.essencia >= (custo.essencia || 0));
        
        const partesCusto = [];
        if (custo.madeira) partesCusto.push(`${custo.madeira} 🪵`);
        if (custo.carneOssos) partesCusto.push(`${custo.carneOssos} 🦴`);
        if (custo.essencia) partesCusto.push(`${custo.essencia} ✨`);
        const custoStr = partesCusto.join(", ") || "Sem custo";

        if (!tomoLiberado) {
          btnUpgradeHtml = `<button class="btn-acao-inspecao" disabled style="margin-bottom: 6px; opacity: 0.5;">🔒 Requer Tomo ${tomoReq} (${proxDef.nome})</button>`;
        } else {
          btnUpgradeHtml = `<button class="btn-acao-inspecao primario" id="btnInspUpgradeEdificio" ${temRecursos ? "" : "disabled"} style="margin-bottom: 6px; border-color: #f59e0b; color: #f59e0b;">Substituir por ${proxDef.nome} (${custoStr})</button>`;
        }
      } else if (nv === 1) {
        const pode2 = GameState.estoque.madeira >= 25 && GameState.estoque.carneOssos >= 15;
        btnUpgradeHtml = `<button class="btn-acao-inspecao primario" id="btnInspUpgradeEdificio" ${pode2 ? "" : "disabled"} style="margin-bottom: 6px;">Aprimorar para Nv. 2 (25 🪵, 15 🦴)</button>`;
      } else if (nv === 2) {
        const pode3 = GameState.estoque.madeira >= 50 && GameState.estoque.carneOssos >= 30 && GameState.estoque.essencia >= 10;
        btnUpgradeHtml = `<button class="btn-acao-inspecao primario" id="btnInspUpgradeEdificio" style="border-color: #c084fc; color: #c084fc; margin-bottom: 6px;" ${pode3 ? "" : "disabled"}>Consagrar ao Nv. 3 (50 🪵, 30 🦴, 10 ✨)</button>`;
      } else {
        btnUpgradeHtml = `<div style="font-family: var(--fonte-mono); font-size: 10px; color: #c084fc; font-weight: bold; margin-bottom: 6px;">⭐ EDIFÍCIO CONSAGRADO AO ÁPICE</div>`;
      }

      const autolink = InteriorSubmapSystem ? InteriorSubmapSystem.getAutolinkAt(gx, gy, grid) : null;
      const emSubmapa = Boolean(InteriorSubmapSystem && InteriorSubmapSystem.isInsideSubmap);
      let btnSubmapHtml = "";

      if (emSubmapa) {
        btnSubmapHtml = `<button class="btn-acao-inspecao primario" id="btnInspRetornarExterior" style="margin-bottom: 6px; border-color: #38bdf8; color: #38bdf8;">[🚪 Retornar ao Exterior]</button>`;
      } else if (autolink) {
        btnSubmapHtml = `<button class="btn-acao-inspecao primario" id="btnInspAdentrarInterior" style="margin-bottom: 6px; border-color: #a855f7; color: #e879f9;">[🗝️ Adentrar Interior] (${autolink.name})</button>`;
      }

      elAcoes.innerHTML = `
        ${btnSubmapHtml}
        ${btnUpgradeHtml}
        <button class="btn-acao-inspecao" id="btnInspDemolir">Remover Estrutura</button>
      `;

      const btnEntrar = document.getElementById("btnInspAdentrarInterior");
      if (btnEntrar) {
        btnEntrar.onclick = () => {
          InteriorSubmapSystem.enterInterior(gx, gy, grid, criaturas);
          fecharInspecaoCultural();
        };
      }
      const btnSair = document.getElementById("btnInspRetornarExterior");
      if (btnSair) {
        btnSair.onclick = () => {
          InteriorSubmapSystem.exitToOverworld(grid, criaturas);
          fecharInspecaoCultural();
        };
      }
      const btnUp = document.getElementById("btnInspUpgradeEdificio");
      if (btnUp && onAprimorarEdificio) {
        btnUp.onclick = () => onAprimorarEdificio(gx, gy);
      }
      const btnDel = document.getElementById("btnInspDemolir");
      if (btnDel && onDemolirTile) {
        btnDel.onclick = () => onDemolirTile(gx, gy);
      }
    } else if (elAcoes) {
      if (InteriorSubmapSystem && InteriorSubmapSystem.isInsideSubmap) {
        elAcoes.innerHTML = `<button class="btn-acao-inspecao primario" id="btnInspRetornarExterior" style="border-color: #38bdf8; color: #38bdf8;">[🚪 Retornar ao Exterior]</button>`;
        const btnSair = document.getElementById("btnInspRetornarExterior");
        if (btnSair) {
          btnSair.onclick = () => {
            InteriorSubmapSystem.exitToOverworld(grid, criaturas);
            fecharInspecaoCultural();
          };
        }
      } else {
        elAcoes.innerHTML = "";
      }
    }
  }

  if (elCard) elCard.style.display = "block";
  if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(20);
}

/**
 * Fecha o modal de inspeção cultural, destrói listeners e restaura permissão de diálogo
 */
export function fecharInspecaoCultural() {
  celulaInspecionada = null;
  const threeMap = EngineRegistry ? EngineRegistry.get("ThreeMap") : null;
  if (threeMap && typeof threeMap.setSelectedCell === "function") {
    threeMap.setSelectedCell(-1, -1);
  }
  if (typeof document !== "undefined") {
    const idsBotoes = [
      "btnInspEvoluirCriatura",
      "btnInspAdentrarInterior",
      "btnInspRetornarExterior",
      "btnInspUpgradeEdificio",
      "btnInspDemolir",
      "btnInspTabSinais",
      "btnInspTabRegistro",
      "btnInspTabOrdens"
    ];
    for (const id of idsBotoes) {
      const btn = document.getElementById(id);
      if (btn) btn.onclick = null;
    }
    const elAcoes = document.getElementById("inspAcoes");
    if (elAcoes) elAcoes.innerHTML = "";
    const elCard = document.getElementById("cardInspecaoCultural");
    if (elCard) elCard.style.display = "none";
    const bannerSussurro = document.getElementById("sussurroBanner");
    if (bannerSussurro) {
      bannerSussurro.style.display = "";
    }
  }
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
  const resolved = resolveRootCell(gx, gy, grid);
  gx = resolved.rootGx;
  gy = resolved.rootGy;

  const c = grid[gx][gy];
  if (!c || !c.objeto) return false;

  const nv = c.nivel || 1;
  const def = CATALOGO ? CATALOGO[c.objeto] : null;

  // Substituição Evolutiva Real (Linhagem Progressiva de Modelos FBX / Canônicos)
  if (def && def.proximaEvolucao && CATALOGO && CATALOGO[def.proximaEvolucao]) {
    const proximoId = def.proximaEvolucao;
    const proxDef = CATALOGO[proximoId];
    const custo = def.custoEvolucao || { madeira: 30, carneOssos: 20, essencia: 0 };
    const tomoReq = proxDef.tomo || 1;

    if (!itemDesbloqueadoPorBitOuTomo(proxDef, GameState)) {
      if (dispararSussurro) dispararSussurro(`🔒 Saber selado! Consagre o Tomo ${tomoReq} ou alcance o Bit de Evolução para erguer ${proxDef.nome}.`);
      return false;
    }

    if (
      GameState.estoque.madeira < (custo.madeira || 0) ||
      GameState.estoque.carneOssos < (custo.carneOssos || 0) ||
      GameState.estoque.essencia < (custo.essencia || 0)
    ) {
      if (dispararSussurro) dispararSussurro("Recursos insuficientes para a substituição evolutiva!");
      return false;
    }

    registrarGastoRecurso(custo, `Evolução ${def.nome} -> ${proxDef.nome}`, GameState);

    const nomeAntigo = def.nome;
    c.objeto = proximoId;
    c.nivel = 1;

    // Efeito de transmutação de matéria
    if (spawnParticula && isoX && isoY) {
      const px = isoX(gx, gy);
      const py = isoY(gx, gy);
      for (let i = 0; i < 30; i++) {
        spawnParticula(
          px,
          py,
          (Math.random() - 0.5) * 45,
          -25 - Math.random() * 30,
          0.9,
          4.5,
          proxDef.tomo >= 3 ? "magia" : "fogo"
        );
      }
    }

    if (dispararSussurro) {
      dispararSussurro(`✨ Transmutação Concluída! ${nomeAntigo} foi consumido e substituído por ${proxDef.nome}!`);
    }
  } else if (nv === 1) {
    if (GameState.estoque.madeira < 25 || GameState.estoque.carneOssos < 15) {
      if (dispararSussurro) dispararSussurro("Recursos insuficientes para o aprimoramento rúnico!");
      return false;
    }
    registrarGastoRecurso({ madeira: 25, carneOssos: 15 }, `Aprimoramento Nv.2 (${def ? def.nome : "Estrutura"})`, GameState);
    c.nivel = 2;

    if (spawnParticula && isoX && isoY) {
      const px = isoX(gx, gy);
      const py = isoY(gx, gy);
      for (let i = 0; i < 22; i++) {
        spawnParticula(px, py, (Math.random() - 0.5) * 35, -20 - Math.random() * 25, 0.85, 3.8, "fogo");
      }
    }

    if (dispararSussurro) {
      dispararSussurro(`${def ? def.nome : "Estrutura"} aprimorada para Nível 2! Carapaças rúnicas ativadas.`);
    }
  } else if (nv === 2) {
    if (GameState.estoque.madeira < 50 || GameState.estoque.carneOssos < 30 || GameState.estoque.essencia < 10) {
      if (dispararSussurro) dispararSussurro("Recursos insuficientes para a consagração do ápice!");
      return false;
    }
    registrarGastoRecurso({ madeira: 50, carneOssos: 30, essencia: 10 }, `Consagração Nv.3 (${def ? def.nome : "Estrutura"})`, GameState);
    c.nivel = 3;

    if (spawnParticula && isoX && isoY) {
      const px = isoX(gx, gy);
      const py = isoY(gx, gy);
      for (let i = 0; i < 25; i++) {
        spawnParticula(px, py, (Math.random() - 0.5) * 35, -20 - Math.random() * 25, 0.85, 3.8, "magia");
      }
    }

    if (dispararSussurro) {
      dispararSussurro(`${def ? def.nome : "Estrutura"} consagrada ao Ápice (Nível 3)!`);
    }
  } else {
    return false;
  }

  if (typeof navigator !== "undefined" && navigator.vibrate) {
    navigator.vibrate([40, 60, 40]);
  }

  if (InfluenceSphereSystem && grid) {
    InfluenceSphereSystem.rebuildSpheresFromWorld(grid);
  }
  const threeMap = EngineRegistry ? EngineRegistry.get("ThreeMap") : null;
  if (threeMap) {
    if (typeof threeMap.triggerBuildingPulse === "function") {
      threeMap.triggerBuildingPulse(gx, gy);
    }
    if (typeof threeMap.setSelectedCell === "function") {
      threeMap.setSelectedCell(gx, gy);
    }
  }

  if (salvarHistorico) salvarHistorico();
  if (salvarEstadoJogo) salvarEstadoJogo();
  if (sincronizarAgentesComReino) sincronizarAgentesComReino();
  if (atualizarHUDTotais) atualizarHUDTotais();
  if (abrirInspecaoCulturalRef) abrirInspecaoCulturalRef(gx, gy);

  return true;
}

/**
 * Demole a estrutura no tile inspecionado e limpa todo o seu footprint multi-tile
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
    gridSize = 24,
    CATALOGO = null
  } = callbacks;

  if (gx >= 0 && gx < gridSize && gy >= 0 && gy < gridSize && grid && grid[gx]) {
    const celula = grid[gx][gy];
    let ax = gx;
    let ay = gy;
    if (celula && celula.ancora && Number.isInteger(celula.ancora.x) && Number.isInteger(celula.ancora.y)) {
      ax = celula.ancora.x;
      ay = celula.ancora.y;
    }

    const celAncora = grid[ax] && grid[ax][ay];
    const objId = celAncora ? celAncora.objeto : null;
    const cat = CATALOGO || (typeof window !== "undefined" ? window.CATALOGO : null);
    const def = (cat && objId) ? cat[objId] : null;
    const fp = normalizarFootprint(def ? def.footprint : null);
    const fpW = fp.w;
    const fpH = fp.h;

    for (let dx = 0; dx < fpW; dx++) {
      for (let dy = 0; dy < fpH; dy++) {
        const px = ax + dx;
        const py = ay + dy;
        if (px >= 0 && px < gridSize && py >= 0 && py < gridSize) {
          const c = grid[px][py];
          if (c) {
            c.objeto = null;
            c.bloqueado = false;
            c.ancora = null;
            c.nivel = 1;
          }
        }
      }
    }

    if (salvarHistorico) salvarHistorico();
    if (sincronizarAgentesComReino) sincronizarAgentesComReino();
    if (fecharInspecao) fecharInspecao();
    if (dispararSussurro) dispararSussurro("Estrutura expurgada. O espaço foi devolvido ao Vazio.");
  }
}
