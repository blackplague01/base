/**
 * VOID_OS DrawerUI
 * Interface etérea do VOID_OS: Gaveta retrátil mobile, Abas de Categorias,
 * Catálogo com cadeados rúnicos (🔒), Painel de Mutação das Criaturas e Altar de Tomos.
 */

import { BITS_EVOLUCAO, MAPA_ITEM_BIT } from "../data/DB_Bits.js";
import { itemDesbloqueadoPorBitOuTomo, registrarGastoRecurso } from "../core/GameState.js";

let timerEsconderSussurro = null;

/**
 * Fecha imediatamente qualquer sussurro ativo na tela e impede sobreposições
 */
export function fecharSussurro() {
  if (typeof document === "undefined") return;
  const banner = document.getElementById("sussurroBanner");
  if (banner) {
    banner.style.opacity = "0";
    banner.style.pointerEvents = "none";
    banner.classList.remove("visivel");
  }
  if (timerEsconderSussurro) {
    clearTimeout(timerEsconderSussurro);
    timerEsconderSussurro = null;
  }
}

/**
 * Dispara um sussurro efêmero no banner superior (apenas se nenhum modal estiver ativo)
 */
export function dispararSussurro(texto, autor = "💀 Sussurro do Domínio") {
  if (typeof document === "undefined") return;
  const banner = document.getElementById("sussurroBanner");
  const elAutor = document.getElementById("sussurroAutor");
  const elTexto = document.getElementById("sussurroTexto");
  if (!banner || !elTexto) return;

  // Previne colisão se o card de inspeção do cursor ou o Códice estiverem abertos
  const cardInspecao = document.getElementById("cardInspecaoCultural");
  const drawer = document.getElementById("mobileDrawer");
  if ((cardInspecao && cardInspecao.style.display && cardInspecao.style.display !== "none") ||
      (drawer && drawer.classList.contains("aberto"))) {
    return;
  }

  if (elAutor) elAutor.textContent = autor;
  elTexto.textContent = `"${texto}"`;
  banner.style.opacity = "1";
  banner.style.transform = "translateY(0)";
  banner.classList.add("visivel");

  if (timerEsconderSussurro) clearTimeout(timerEsconderSussurro);
  timerEsconderSussurro = setTimeout(() => {
    fecharSussurro();
  }, 5000);
}

/**
 * Dispara um sussurro existencial aleatório da lista canônica
 */
export function dispararSussurroAleatorio(SUSSURROS_CANONICOS) {
  if (!SUSSURROS_CANONICOS || SUSSURROS_CANONICOS.length === 0) return;
  const s = SUSSURROS_CANONICOS[Math.floor(Math.random() * SUSSURROS_CANONICOS.length)];
  dispararSussurro(s);
}

/**
 * Atualiza os contadores numéricos do HUD superior (desktop e mobile)
 */
export function atualizarHUDTotais(criaturas, maxCriaturas, GameState, TOMOS, onConsagrarTomo = null) {
  if (typeof document === "undefined") return;

  const t1 = criaturas.filter(c => c.tier === 1).length;
  const t2 = criaturas.filter(c => c.tier === 2).length;
  const t3 = criaturas.filter(c => c.tier === 3).length;

  const elTot = document.getElementById("cntCriaturasTotal"); if (elTot) elTot.textContent = `${criaturas.length}/${maxCriaturas}`;
  const elAg = document.getElementById("hudAgentes"); if (elAg) elAg.textContent = criaturas.length;
  const elT1 = document.getElementById("cntTier1"); if (elT1) elT1.textContent = t1;
  const elT2 = document.getElementById("cntTier2"); if (elT2) elT2.textContent = t2;
  const elT3 = document.getElementById("cntTier3"); if (elT3) elT3.textContent = t3;

  const elMada = document.getElementById("cntEstoqueMadeira"); if (elMada) elMada.textContent = GameState.estoque.madeira;
  const elCarn = document.getElementById("cntEstoqueCarne"); if (elCarn) elCarn.textContent = GameState.estoque.carneOssos;
  const elEsse = document.getElementById("cntEstoqueEssencia"); if (elEsse) elEsse.textContent = GameState.estoque.essencia;

  // Sincronização direta com o Ticker Mobile Superior
  const mM = document.getElementById("mCriaturas"); if (mM) mM.textContent = `${criaturas.length}/${maxCriaturas}`;
  const mMada = document.getElementById("mEstoqueMadeira"); if (mMada) mMada.textContent = GameState.estoque.madeira;
  const mCarn = document.getElementById("mEstoqueCarne"); if (mCarn) mCarn.textContent = GameState.estoque.carneOssos;
  const mEsse = document.getElementById("mEstoqueEssencia"); if (mEsse) mEsse.textContent = GameState.estoque.essencia;
  const mTom = document.getElementById("mCurTomo"); if (mTom) mTom.textContent = ["I", "II", "III"][GameState.tomoAtual - 1] || "I";

  const elTomo = document.getElementById("cntTomoAtivo");
  if (elTomo) elTomo.textContent = `Tomo ${GameState.tomoAtual}`;

  const stS = document.getElementById("statVitalsServicais"); if (stS) stS.textContent = t1;
  const stE = document.getElementById("statVitalsEsfoladores"); if (stE) stE.textContent = t2;
  const stM = document.getElementById("statVitalsSacerdotes"); if (stM) stM.textContent = t3;
  const stL = document.getElementById("statVitalsLegiao"); if (stL) stL.textContent = criaturas.length;
  const stV = document.getElementById("statVitalsVazio"); if (stV) stV.textContent = `TOMO ${GameState.tomoAtual} ATIVO`;

  renderizarPainelTomos(TOMOS, GameState, onConsagrarTomo);
  renderizarPainelTelemetria(GameState, BITS_EVOLUCAO);
}

/**
 * Atualiza coordenadas e zoom na telemetria
 */
export function atualizarHud(coordX = "-", coordY = "-", camera, fps, ultimoTilesVisiveis, gridSize = 24) {
  if (typeof document === "undefined") return;
  const zStr = Math.round(camera.zoom * 100) + "%";
  const cStr = `${coordX}, ${coordY}`;
  const totalCells = gridSize * gridSize;
  const cullStr = `${ultimoTilesVisiveis}/${totalCells}`;

  const hudZ = document.getElementById("hudZoom"); if (hudZ) hudZ.textContent = zStr;
  const hudC = document.getElementById("hudCoord"); if (hudC) hudC.textContent = cStr;
  const hudCl = document.getElementById("hudCull"); if (hudCl) hudCl.textContent = cullStr;

  const mZ = document.getElementById("statVitalsZoom"); if (mZ) mZ.textContent = zStr;
  const mCl = document.getElementById("statVitalsCull"); if (mCl) mCl.textContent = cullStr;
}

/**
 * Atualiza o estado visual dos botões de desfazer / refazer
 */
export function atualizarBotoesHistorico(historico, historicoRefazer) {
  if (typeof document === "undefined") return;
  const podeDesfazer = historico.length > 1;
  const podeRefazer = historicoRefazer.length > 0;
  const btnD = document.getElementById("btnDesfazer");
  if (btnD) { btnD.disabled = !podeDesfazer; btnD.style.opacity = podeDesfazer ? "1" : "0.4"; }
  const btnDM = document.getElementById("btnDesfazerMobile");
  if (btnDM) { btnDM.disabled = !podeDesfazer; btnDM.style.opacity = podeDesfazer ? "1" : "0.4"; }
  const btnR = document.getElementById("btnRefazer");
  if (btnR) { btnR.disabled = !podeRefazer; btnR.style.opacity = podeRefazer ? "1" : "0.4"; }
  const btnRM = document.getElementById("btnRefazerMobile");
  if (btnRM) { btnRM.disabled = !podeRefazer; btnRM.style.opacity = podeRefazer ? "1" : "0.4"; }
}

/**
 * Monta os cards de catálogo no desktop e no mobile drawer
 */
export function montarCatalogoUI(
  categoria,
  CATALOGO,
  ORDENS,
  TOMOS,
  GameState,
  tileSelecionado,
  onSelectTile,
  desenharTileTerrenoVetorial,
  desenharObjetoVetorial
) {
  if (typeof document === "undefined") return;

  const renderizarEmContainer = (containerId) => {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = "";

    const itens = Object.values(CATALOGO)
      .filter((c) => c.cat === categoria && !c.ocultoNoCatalogo)
      .sort((a, b) => (a.ordemCusto || 0) - (b.ordemCusto || 0));
    const countLbl = document.getElementById("categoriaCount");
    if (countLbl) countLbl.textContent = `${itens.length} blocos (do mais barato ao ápice)`;

    for (const item of itens) {
      const card = document.createElement("div");
      const ordemDef = ORDENS[item.cat];
      const tomoReq = item.tomo || 1;
      const bitAssoc = MAPA_ITEM_BIT.get(item.id);
      const bloqueado = !itemDesbloqueadoPorBitOuTomo(item, GameState);

      card.className = `tile-card ${tileSelecionado === item.id ? "ativo" : ""} ${bloqueado ? "bloqueado" : ""}`;
      const sufixoMeta = item.pop ? ` · +${item.pop}👥` : ` · T${tomoReq}`;
      const badgeOrdem = `${ordemDef ? ordemDef.badge : "ORDEM"}${sufixoMeta}`;
      const corOrdem = ordemDef ? ordemDef.cor : "#f59e0b";
      const labelCadeado = bitAssoc
        ? `Tomo ${tomoReq} · ${bitAssoc.meta}${bitAssoc.icone}`
        : `Tomo ${tomoReq}`;

      if (bloqueado) {
        card.innerHTML = `
          <span class="tile-card-nome">${item.nome}</span>
          <div class="tile-preview tile-preview-locked">
            <div class="tile-lock-box">
              <span class="tile-lock-icon">🔒</span>
              <span class="tile-lock-tomo">${labelCadeado}</span>
            </div>
          </div>
          <span class="tile-card-tag" style="color: #71717a;">${badgeOrdem}</span>
        `;
      } else {
        card.innerHTML = `
          <span class="tile-card-nome">${item.nome}</span>
          <div class="tile-preview">
            <canvas width="48" height="48" id="${containerId}_prev_${item.id}"></canvas>
          </div>
          <span class="tile-card-tag" style="color: ${corOrdem};">${badgeOrdem}</span>
        `;
      }

      card.onclick = () => {
        if (bloqueado) {
          const msgBit = bitAssoc ? ` ou acumule ${bitAssoc.meta} ${bitAssoc.icone} (${bitAssoc.nome})` : "";
          dispararSussurro(`🔒 Saber selado! Consagre o Tomo ${tomoReq}${msgBit} para erguer este bloco.`);
          if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate([25, 40, 25]);
          return;
        }
        if (onSelectTile) onSelectTile(item.id);
        if (typeof window !== "undefined" && window.innerWidth <= 960) {
          fecharDrawer();
        }
        if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(15);
      };

      container.appendChild(card);

      setTimeout(() => {
        const cv = document.getElementById(`${containerId}_prev_${item.id}`);
        if (cv) {
          const cx = cv.getContext("2d");
          cx.clearRect(0, 0, 48, 48);
          if (item.tipo === "terreno") {
            if (desenharTileTerrenoVetorial) desenharTileTerrenoVetorial(cx, 24, 8, item.id, 0);
          } else {
            if (desenharTileTerrenoVetorial) desenharTileTerrenoVetorial(cx, 24, 16, item.cat === "legiao" ? "corrupted_soil" : "dark_grass", 0);
            if (desenharObjetoVetorial) desenharObjetoVetorial(cx, 24, 0, item.id, 0, 0);
          }
        }
      }, 10);
    }
  };

  renderizarEmContainer("tilesContainer");
  renderizarEmContainer("tilesContainerMobile");
}

/**
 * Sincroniza visualmente a aba ativa de categoria
 */
export function sincronizarAbasCategoria(cat) {
  if (typeof document === "undefined") return;
  document.querySelectorAll("#catAbasDesktop .aba-cat, #catAbasMobile .aba-cat").forEach((a) => {
    a.classList.toggle("ativa", a.dataset.cat === cat);
  });
}

/**
 * Atualiza visual dos botões de ferramenta (pintar, apagar, gotas, balde, cursor)
 */
export function atualizarBotoesFerramentas(ferramentaAtual) {
  if (typeof document === "undefined") return;
  document.querySelectorAll(".btn-ferramenta").forEach((btn) => {
    btn.classList.toggle("ativo", btn.dataset.ferramenta === ferramentaAtual);
  });
  const bFC = document.getElementById("btnFitaCursor");
  if (bFC) bFC.classList.toggle("ativo", ferramentaAtual === "cursor");
  const bFP = document.getElementById("btnFitaPintar");
  if (bFP) bFP.classList.toggle("ativo", ferramentaAtual === "pintar");
  const bFA = document.getElementById("btnFitaApagar");
  if (bFA) bFA.classList.toggle("ativo", ferramentaAtual === "apagar");
}

/**
 * Altera ciclicamente o tamanho do pincel (1x1 -> 2x2 -> 3x3)
 */
export function alternarTamanhoPincel(tamanhoAtual) {
  const novoTamanho = tamanhoAtual === 1 ? 2 : (tamanhoAtual === 2 ? 3 : 1);
  if (typeof document !== "undefined") {
    const bD = document.getElementById("btnBrushSizeDesktop");
    const bM = document.getElementById("btnBrushSizeMobile");
    if (bD) bD.textContent = `Pincel: ${novoTamanho}×${novoTamanho}`;
    if (bM) bM.textContent = `📐 Pincel: ${novoTamanho}×${novoTamanho}`;
    const rF = document.getElementById("fitaPincelRotulo");
    if (rF) {
      rF.textContent = `${novoTamanho}×${novoTamanho}`;
    } else {
      const bF = document.getElementById("btnFitaPincel");
      if (bF) bF.textContent = `📐 ${novoTamanho}×${novoTamanho}`;
    }
    if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(15);
  }
  return novoTamanho;
}

/**
 * Renderiza o painel de mutação das criaturas na gaveta mobile
 */
export function renderizarPainelMutacao(criaturas, GameState, TIERS_EVOLUCAO, onEvoluirCriatura) {
  if (typeof document === "undefined") return;
  const container = document.getElementById("listaMutacaoCriaturas") || document.getElementById("listaCriaturasDrawer");
  if (!container) return;
  container.innerHTML = "";

  if (criaturas.length === 0) {
    container.innerHTML = `<div style="padding: 12px; text-align: center; color: var(--ash); font-size: 11px;">Nenhuma criatura habitando o Domínio. Erga uma Cela Santuário para despertá-las.</div>`;
    return;
  }

  for (const cria of criaturas) {
    const tDef = TIERS_EVOLUCAO[cria.tier];
    const card = document.createElement("div");
    card.className = "cartao-criatura";

    let btnHtml = "";
    if (cria.tier === 1) {
      const custo = tDef.custoProximo || { madeira: 20, carneOssos: 10 };
      const reqM = custo.madeira || 0;
      const reqC = custo.carneOssos || 0;
      const pode = (GameState.estoque.madeira >= reqM) && (GameState.estoque.carneOssos >= reqC);
      const partesTxt = [];
      if (reqM) partesTxt.push(`${reqM} 🪵`);
      if (reqC) partesTxt.push(`${reqC} 🦴`);
      const custoTxt = partesTxt.join(" + ") || "Grátis";
      btnHtml = `<button class="btn-evoluir-criatura" ${pode ? "" : "disabled"} id="btnEvoluir_${cria.id}">Evoluir (${custoTxt})</button>`;
    } else if (cria.tier === 2) {
      const custo = tDef.custoProximo || { carneOssos: 50 };
      const reqC = custo.carneOssos || 50;
      const pode = GameState.estoque.carneOssos >= reqC;
      btnHtml = `<button class="btn-evoluir-criatura" ${pode ? "" : "disabled"} style="border-color: #c084fc; color: #c084fc;" id="btnEvoluir_${cria.id}">Ascender (${reqC} 🦴)</button>`;
    } else {
      btnHtml = `<span style="font-family: var(--fonte-mono); font-size: 9.5px; color: #c084fc; font-weight: bold;">✨ ÁPICE ALCANÇADO</span>`;
    }

    card.innerHTML = `
      <div class="info-criatura">
        <span class="badge-tier" style="color: ${tDef.cor};">${tDef.icone} Tier ${cria.tier} · ${tDef.nome}</span>
        <span class="nome-criatura">${cria.nome}</span>
        <span class="funcao-criatura">${tDef.papel} (+${tDef.qtdPorCiclo} ${tDef.recursoGerado}/ciclo)</span>
      </div>
      <div>
        ${btnHtml}
      </div>
    `;

    container.appendChild(card);

    if (cria.tier < 3) {
      const btn = document.getElementById(`btnEvoluir_${cria.id}`);
      if (btn && onEvoluirCriatura) {
        btn.onclick = () => onEvoluirCriatura(cria.id);
      }
    }
  }
}

/**
 * Renderiza o altar de consagração de Tomos
 */
export function renderizarPainelTomos(TOMOS, GameState, onConsagrarTomo) {
  if (typeof document === "undefined") return;
  const container = document.getElementById("painelTomosMetamorfose");
  if (!container) return;

  const tAtual = GameState.tomoAtual;
  const defAtual = TOMOS[tAtual];
  if (!defAtual) return;
  const proxTomo = tAtual < 3 ? TOMOS[tAtual + 1] : null;

  let proxHtml = "";
  if (proxTomo) {
    const c = proxTomo.custoDesbloqueio;
    const partesCusto = [];
    if (c.madeira) partesCusto.push(`${c.madeira} 🪵`);
    if (c.carneOssos) partesCusto.push(`${c.carneOssos} 🦴`);
    if (c.essencia) partesCusto.push(`${c.essencia} ✨`);
    const custoTxt = partesCusto.join(", ");

    const pode = (!c.madeira || GameState.estoque.madeira >= c.madeira) &&
                 (!c.carneOssos || GameState.estoque.carneOssos >= c.carneOssos) &&
                 (!c.essencia || GameState.estoque.essencia >= c.essencia);

    proxHtml = `
      <div style="margin-top: 8px; padding-top: 8px; border-top: 1px dashed var(--borda-gotica);">
        <div style="font-size: 10px; color: var(--gold); margin-bottom: 3px; font-weight: bold;">
          PRÓXIMO TOMO: ${proxTomo.icone} ${proxTomo.titulo} (${proxTomo.subtitulo})
        </div>
        <div style="font-size: 9.5px; color: var(--ash); margin-bottom: 6px; line-height: 1.3;">
          ${proxTomo.desc}
        </div>
        <button class="btn-consagrar-tomo" id="btnConsagrarTomoProx" ${pode ? "" : "disabled"}>
          Consagrar ${proxTomo.titulo} (${custoTxt})
        </button>
      </div>
    `;
  } else {
    proxHtml = `
      <div style="margin-top: 8px; padding-top: 6px; border-top: 1px dashed var(--borda-gotica); text-align: center;">
        <span style="font-family: var(--fonte-mono); font-size: 10px; color: #c084fc; font-weight: bold;">✨ TODOS OS TOMOS CONSAGRADOS · O DOMÍNIO ATINGIU O ÁPICE</span>
      </div>
    `;
  }

  container.innerHTML = `
    <div style="font-family: var(--fonte-mono); font-size: 9px; color: var(--ash); letter-spacing: 0.1em; text-transform: uppercase; margin-bottom: 4px;">
      CÓDICE DE PROGRESSÃO CANÔNICA
    </div>
    <div style="font-family: var(--fonte-titulo); font-size: 13px; color: var(--carmim); font-weight: bold; margin-bottom: 2px;">
      ${defAtual.icone} TOMO ${defAtual.numero}: ${defAtual.titulo.toUpperCase()}
    </div>
    <div style="font-size: 10px; color: var(--gold); margin-bottom: 6px;">
      ${defAtual.subtitulo}
    </div>
    <div style="font-size: 9.5px; color: var(--ash); line-height: 1.35; margin-bottom: 6px;">
      ${defAtual.desc}
    </div>
    ${proxHtml}
  `;

  if (proxTomo) {
    const btn = document.getElementById("btnConsagrarTomoProx");
    if (btn && onConsagrarTomo) {
      btn.onclick = () => onConsagrarTomo(proxTomo.numero);
    }
  }
}

/**
 * Consagra um tomo consumindo recursos e desbloqueando novos blocos
 */
export function consagrarTomo(numeroTomo, TOMOS, GameState, callbacks = {}) {
  const {
    spawnParticula,
    isoX,
    isoY,
    dispararSussurro,
    salvarEstadoJogo,
    atualizarHUDTotaisRef,
    montarCatalogoUIRef,
    categoriaAtual = "infra",
    gridSize = 24
  } = callbacks;

  const tomoAlvo = TOMOS[numeroTomo];
  if (!tomoAlvo || !tomoAlvo.custoDesbloqueio) return false;

  const c = tomoAlvo.custoDesbloqueio;
  if (c.madeira && GameState.estoque.madeira < c.madeira) return false;
  if (c.carneOssos && GameState.estoque.carneOssos < c.carneOssos) return false;
  if (c.essencia && GameState.estoque.essencia < c.essencia) return false;

  registrarGastoRecurso(c, `Consagração ${tomoAlvo.titulo}`, GameState);

  GameState.tomoAtual = numeroTomo;

  if (dispararSussurro) {
    dispararSussurro(`✨ ${tomoAlvo.icone} CONSAGRAÇÃO REALIZADA: ${tomoAlvo.titulo}! Novos blocos canônicos destravados.`);
  }

  if (spawnParticula && isoX && isoY) {
    const rx = isoX(gridSize / 2, gridSize / 2);
    const ry = isoY(gridSize / 2, gridSize / 2);
    for (let i = 0; i < 28; i++) {
      spawnParticula(rx, ry, (Math.random() - 0.5) * 40, -30 - Math.random() * 30, 1.2, 4.5, numeroTomo === 3 ? "magia" : "ouro");
    }
  }

  if (typeof navigator !== "undefined" && navigator.vibrate) {
    navigator.vibrate([40, 70, 40]);
  }

  if (salvarEstadoJogo) salvarEstadoJogo();
  if (atualizarHUDTotaisRef) atualizarHUDTotaisRef();
  if (montarCatalogoUIRef) montarCatalogoUIRef(categoriaAtual);

  return true;
}

/**
 * Abre o painel do Códice / gaveta com foco opcional em uma aba
 */
export function abrirDrawer(tabId = null) {
  if (typeof document === "undefined") return;
  fecharSussurro();
  const drawer = document.getElementById("mobileDrawer");
  const backdrop = document.getElementById("drawerBackdrop");
  if (drawer) drawer.classList.add("aberto");
  if (backdrop) backdrop.classList.add("ativo");

  if (tabId) {
    document.querySelectorAll(".drawer-tab-btn").forEach((b) => b.classList.remove("ativa"));
    document.querySelectorAll(".drawer-aba-painel").forEach((p) => p.classList.remove("ativa"));
    const btnAlvo = document.querySelector(`.drawer-tab-btn[data-dtab="${tabId}"]`);
    if (btnAlvo) btnAlvo.classList.add("ativa");
    const painelAlvo = document.getElementById(tabId);
    if (painelAlvo) painelAlvo.classList.add("ativa");
  }

  if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(20);
}

/**
 * Renderiza o Organizador de Saldos, Bits de Evolução e Ledger de Conflitos na aba Telemetria
 */
export function renderizarPainelTelemetria(GameState, listaBits = BITS_EVOLUCAO) {
  if (typeof document === "undefined" || !GameState) return;

  const tel = GameState.telemetria || { entregas: 0, mortesConflito: 0, conflitosEscassez: 0, tensaoEscassez: 0, ledger: [] };
  const acum = GameState.acumulado || { madeira: 0, carneOssos: 0, essencia: 0 };
  const gasto = GameState.gasto || { madeira: 0, carneOssos: 0, essencia: 0 };
  const est = GameState.estoque || { madeira: 0, carneOssos: 0, essencia: 0 };
  const bitsAtivos = Array.isArray(GameState.bitsAtivos) ? GameState.bitsAtivos : [];

  const elEnt = document.getElementById("statVitalsEntregas");
  if (elEnt) elEnt.textContent = tel.entregas || 0;

  const elBits = document.getElementById("statVitalsBitsAtivos");
  if (elBits) elBits.textContent = `${bitsAtivos.length}/${listaBits.length}`;

  const elMortes = document.getElementById("statVitalsMortesConflito");
  if (elMortes) elMortes.textContent = tel.mortesConflito || 0;

  const elTensao = document.getElementById("statVitalsTensaoEscassez");
  if (elTensao) {
    const t = tel.tensaoEscassez || 0;
    elTensao.textContent = `${t}%`;
    elTensao.style.color = t >= 70 ? "#f87171" : t >= 35 ? "#fbbf24" : "#2ecc71";
  }

  // 1. Organizador de Saldos (Bruto Acumulado / Gasto / Líquido Atual)
  const saldosEl = document.getElementById("telemetriaSaldosContainer");
  if (saldosEl) {
    saldosEl.innerHTML = `
      <div class="saldo-celula-cab">Matéria</div>
      <div class="saldo-celula-cab">Bruto (Bits)</div>
      <div class="saldo-celula-cab">Gasto</div>
      <div class="saldo-celula-cab">Líquido</div>

      <div class="saldo-celula-val" style="color: #fbbf24;">🪵 Madeira</div>
      <div class="saldo-celula-val">${acum.madeira || 0}</div>
      <div class="saldo-celula-val" style="color: #94a3b8;">-${gasto.madeira || 0}</div>
      <div class="saldo-celula-val" style="color: #fbbf24;">${est.madeira || 0}</div>

      <div class="saldo-celula-val" style="color: #f87171;">🦴 Carne/Osso</div>
      <div class="saldo-celula-val">${acum.carneOssos || 0}</div>
      <div class="saldo-celula-val" style="color: #94a3b8;">-${gasto.carneOssos || 0}</div>
      <div class="saldo-celula-val" style="color: #f87171;">${est.carneOssos || 0}</div>

      <div class="saldo-celula-val" style="color: #c084fc;">✨ Essência</div>
      <div class="saldo-celula-val">${acum.essencia || 0}</div>
      <div class="saldo-celula-val" style="color: #94a3b8;">-${gasto.essencia || 0}</div>
      <div class="saldo-celula-val" style="color: #c084fc;">${est.essencia || 0}</div>
    `;
  }

  // 2. Grade de Bits de Evolução
  const bitsEl = document.getElementById("telemetriaBitsContainer");
  if (bitsEl) {
    bitsEl.innerHTML = listaBits
      .map((b) => {
        const ativo = bitsAtivos.includes(b.id);
        const atual = Math.min(b.meta, acum[b.recurso] || 0);
        const pct = Math.min(100, Math.round((atual / b.meta) * 100));
        return `
          <div class="bit-card ${ativo ? "ativo" : ""}">
            <div class="bit-card-topo">
              <span>${ativo ? "🔓" : "🔒"} ${b.nome}</span>
              <span>${atual}/${b.meta} ${b.icone}</span>
            </div>
            <div class="bit-barra-fundo">
              <div class="bit-barra-preenchimento" style="width: ${pct}%;"></div>
            </div>
            <div class="bit-card-desc">${b.desc}</div>
          </div>
        `;
      })
      .join("");
  }

  // 3. Crônica / Ledger de Saldos & Conflitos Internos
  const ledgerEl = document.getElementById("telemetriaLedgerContainer");
  if (ledgerEl) {
    const lista = Array.isArray(tel.ledger) ? tel.ledger : [];
    if (lista.length === 0) {
      ledgerEl.innerHTML = `<div style="color: var(--ash); font-size: 9px; padding: 4px;">Aguardando entregas ou conflitos da legião...</div>`;
    } else {
      ledgerEl.innerHTML = lista
        .map(
          (ev) => `
          <div class="ledger-item ${ev.tipo || ""}">
            <span>${ev.texto}</span>
            <span class="ledger-hora">${ev.hora || ""}</span>
          </div>
        `
        )
        .join("");
    }
  }
}

/**
 * Fecha o painel do Códice / gaveta
 */
export function fecharDrawer() {
  if (typeof document === "undefined") return;
  const drawer = document.getElementById("mobileDrawer");
  const backdrop = document.getElementById("drawerBackdrop");
  if (drawer) drawer.classList.remove("aberto");
  if (backdrop) backdrop.classList.remove("ativo");
}
