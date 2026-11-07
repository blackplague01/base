/**
 * VOID_OS DrawerUI
 * Interface etérea do VOID_OS: Gaveta retrátil mobile, Abas de Categorias,
 * Catálogo com cadeados rúnicos (🔒), Painel de Mutação das Criaturas e Altar de Tomos.
 */

import { BITS_EVOLUCAO, MAPA_ITEM_BIT } from "../data/DB_Bits.js";
import { itemDesbloqueadoPorBitOuTomo, registrarGastoRecurso } from "../core/GameState.js";
import {
  calcularCapacidadeHabitacional,
  CRIATURAS_COMPRAVEIS,
  verificarDisponibilidadeCriatura
} from "../engine/AgentSystem.js";
import { NotificationHub } from "../core/NotificationHub.js";
import { SoundSystem } from "../core/SoundSystem.js";
import { EngineRegistry } from "../core/EngineRegistry.js";
import { FBXModelManager } from "../engine/FBXModelManager.js";
import { normalizarFootprint } from "../input/TouchHandler.js";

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
 * Dispara um sussurro efêmero no banner superior ou na Fila Soberana de Toasts Góticos
 * Protocolo do Arquiteto do Vazio: nenhuma notificação ou recusa é descartada no vácuo
 */
export function dispararSussurro(texto, autor = "💀 Sussurro do Domínio") {
  if (typeof document === "undefined" || !texto) return;

  const cardInspecao = document.getElementById("cardInspecaoCultural");
  const drawer = document.getElementById("mobileDrawer");
  const drawerAberto = drawer && drawer.classList.contains("aberto");
  const modalAberto = cardInspecao && cardInspecao.style.display && cardInspecao.style.display !== "none";

  // Identifica se a mensagem é um alerta crítico, recusa de compra ou conquista
  const ehErro = texto.includes("⚠️") || 
                 texto.includes("selado") || 
                 texto.includes("insuficiente") || 
                 texto.includes("não autorizada") || 
                 texto.includes("Teto");

  const ehSucesso = texto.includes("✨") || 
                    texto.includes("CONSAGRAÇÃO") || 
                    texto.includes("Transmutação") || 
                    texto.includes("invocado");

  // Se houver gaveta/modal aberto OU se for mensagem de ação (erro/sucesso), despacha via Gothic Toast Soberano
  if (drawerAberto || modalAberto || ehErro || ehSucesso) {
    if (NotificationHub) {
      if (ehErro) {
        NotificationHub.erro(texto, autor);
      } else if (ehSucesso) {
        NotificationHub.sucesso(texto, autor);
      } else {
        NotificationHub.info(texto, autor);
      }
    }
    return;
  }

  // Fallback: banner contemplativo do topo para lore e sussurros poéticos da colônia
  const banner = document.getElementById("sussurroBanner");
  const elAutor = document.getElementById("sussurroAutor");
  const elTexto = document.getElementById("sussurroTexto");
  if (!banner || !elTexto) return;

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
  const elCada = document.getElementById("cntEstoqueCadaveres"); if (elCada) elCada.textContent = GameState.estoque.cadaveres || 0;
  const elCarn = document.getElementById("cntEstoqueCarne"); if (elCarn) elCarn.textContent = GameState.estoque.carneOssos;
  const elEsse = document.getElementById("cntEstoqueEssencia"); if (elEsse) elEsse.textContent = GameState.estoque.essencia;

  // Sincronização direta com o Ticker Mobile Superior
  const mM = document.getElementById("mCriaturas"); if (mM) mM.textContent = `${criaturas.length}/${maxCriaturas}`;
  const mMada = document.getElementById("mEstoqueMadeira"); if (mMada) mMada.textContent = GameState.estoque.madeira;
  const mCada = document.getElementById("mEstoqueCadaveres"); if (mCada) mCada.textContent = GameState.estoque.cadaveres || 0;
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
  const btnFD = document.getElementById("btnFerramentaDesfazer");
  if (btnFD) { btnFD.disabled = !podeDesfazer; btnFD.style.opacity = podeDesfazer ? "1" : "0.4"; }

  const btnR = document.getElementById("btnRefazer");
  if (btnR) { btnR.disabled = !podeRefazer; btnR.style.opacity = podeRefazer ? "1" : "0.4"; }
  const btnRM = document.getElementById("btnRefazerMobile");
  if (btnRM) { btnRM.disabled = !podeRefazer; btnRM.style.opacity = podeRefazer ? "1" : "0.4"; }
  const btnFR = document.getElementById("btnFerramentaRefazer");
  if (btnFR) { btnFR.disabled = !podeRefazer; btnFR.style.opacity = podeRefazer ? "1" : "0.4"; }
}

let filtroAtoGlobal = "todos"; // "todos", 1, 2, 3, "bloqueados"

export function getFiltroAtoGlobal() {
  return filtroAtoGlobal;
}

export function setFiltroAtoGlobal(novoAto) {
  filtroAtoGlobal = novoAto;
}

/**
 * Retorna os custos de construção estimados ou canônicos de uma estrutura/terreno
 */
export function obterCustoItem(item) {
  if (!item) return { madeira: 0, carneOssos: 0, essencia: 0, custoTexto: "Grátis" };

  if (item.custo && typeof item.custo === "object") {
    const m = Number(item.custo.madeira) || 0;
    const c = Number(item.custo.carneOssos) || 0;
    const e = Number(item.custo.essencia) || 0;
    const partes = [];
    if (m > 0) partes.push(`${m} 🪵`);
    if (c > 0) partes.push(`${c} 🦴`);
    if (e > 0) partes.push(`${e} ✨`);
    return { madeira: m, carneOssos: c, essencia: e, custoTexto: partes.length > 0 ? partes.join(" · ") : "Grátis" };
  }

  if (item.custo_madeira) {
    return { madeira: item.custo_madeira, carneOssos: 0, essencia: 0, custoTexto: `${item.custo_madeira} 🪵` };
  }

  if (item.tipo === "terreno") {
    return { madeira: 0, carneOssos: 0, essencia: 0, custoTexto: "Terraformação" };
  }

  const tomo = item.tomo || 1;
  const pop = item.pop || 0;
  let m = 0, c = 0, e = 0;

  if (tomo === 1) {
    m = pop > 0 ? 15 + pop * 5 : (item.cat === "natureza" ? 4 : 20);
  } else if (tomo === 2) {
    m = 25;
    c = pop > 0 ? 10 + pop * 5 : (item.cat === "refino" ? 25 : 15);
  } else {
    m = 30;
    c = 35 + pop * 5;
    e = 15;
  }

  const partes = [];
  if (m > 0) partes.push(`${m} 🪵`);
  if (c > 0) partes.push(`${c} 🦴`);
  if (e > 0) partes.push(`${e} ✨`);
  return { madeira: m, carneOssos: c, essencia: e, custoTexto: partes.join(" · ") };
}

/**
 * Avalia intuitivamente se o jogador possui recursos em estoque neste instante para comprar/construir o item
 */
export function verificarDisponibilidadeCompraItem(item, estado = {}) {
  const regra = obterRegraDesbloqueioItem(item, estado);
  const custo = obterCustoItem(item);
  const est = estado?.estoque || { madeira: 0, carneOssos: 0, essencia: 0 };
  const mAtual = Number(est.madeira) || 0;
  const cAtual = Number(est.carneOssos) || 0;
  const eAtual = Number(est.essencia) || 0;

  const okMadeira = mAtual >= (custo.madeira || 0);
  const okCarne = cAtual >= (custo.carneOssos || 0);
  const okEssencia = eAtual >= (custo.essencia || 0);
  const temRecursos = okMadeira && okCarne && okEssencia;

  const faltamPartes = [];
  if (!okMadeira) faltamPartes.push(`Faltam ${(custo.madeira || 0) - mAtual} 🪵`);
  if (!okCarne) faltamPartes.push(`Faltam ${(custo.carneOssos || 0) - cAtual} 🦴`);
  if (!okEssencia) faltamPartes.push(`Faltam ${(custo.essencia || 0) - eAtual} ✨`);

  const chips = [];
  if ((custo.madeira || 0) > 0) {
    chips.push({
      icone: "🪵",
      atual: mAtual,
      req: custo.madeira,
      ok: okMadeira,
      texto: `${mAtual}/${custo.madeira}🪵`
    });
  }
  if ((custo.carneOssos || 0) > 0) {
    chips.push({
      icone: "🦴",
      atual: cAtual,
      req: custo.carneOssos,
      ok: okCarne,
      texto: `${cAtual}/${custo.carneOssos}🦴`
    });
  }
  if ((custo.essencia || 0) > 0) {
    chips.push({
      icone: "✨",
      atual: eAtual,
      req: custo.essencia,
      ok: okEssencia,
      texto: `${eAtual}/${custo.essencia}✨`
    });
  }

  return {
    desbloqueado: regra.desbloqueado,
    temRecursos,
    compravelAgora: regra.desbloqueado && temRecursos,
    custo,
    regra,
    chips,
    faltamRecursosTexto: faltamPartes.join(" · ") || "Recursos disponíveis no estoque!"
  };
}

/**
 * Retorna o papel funcional e bônus de impacto de uma estrutura para aguçar o desejo
 */
export function obterFuncaoItem(item) {
  if (!item) return "Estrutura do Domínio";
  if (item.pop > 0) return `Habitação: +${item.pop} Cidadãos 👥`;
  if (item.id === "stockpile") return "Logística: Armazena Matéria & Despojos 📦";
  if (item.id === "butcher_table") return "Refino Visceral: Desossa Cadáveres 🩸";
  if (item.id === "sawmill") return "Câmara Rúnica: Refina Vigas & Madeira Rúnica 🪵";
  if (item.id === "blacksmith") return "Forja Vulcânica: Aço Sombrio & Armamentos ⚔️";
  if (item.id === "bone_wall") return "Muralha de Ossos: Barreira Visceral Impenetrável 💀";
  if (item.id === "void_obelisk") return "Monólito do Vazio: Sifão de Energia Astral ✨";
  if (item.id === "soul_well") return "Poço de Almas: Condensador de Essência ✨";
  if (item.id === "worship_totem") return "Totem de Adoração: Ancoragem contra o Vazio 🔮";
  if (item.cat === "refino") return "Refino Visceral de Matéria & Ossos 🩸";
  if (item.cat === "magic") return "Âncoras de Almas & Proteção Cósmica 🔮";
  if (item.cat === "legiao") return "Defesa da Legião & Bastião das Sombras 💀";
  if (item.cat === "aguas") return "Via de Trânsito Rápido & Drenagem 🌊";
  if (item.cat === "natureza") return "Relíquia Ancestral & Fogo do Limiar 🌿";
  if (item.tipo === "terreno") return "Solo Primordial do Bioma ⛰️";
  return "Monumento Arquitetural do Reino";
}

/**
 * Determina a regra exata de desbloqueio, progresso do milestone e meta de conquista
 */
export function obterRegraDesbloqueioItem(item, estado = {}) {
  if (!item) {
    return {
      desbloqueado: false,
      ato: 1,
      atoNome: "Ato I · Floresta Negra",
      badgeTexto: "Ato I",
      statusTexto: "Indisponível",
      motivoTitulo: "INDISPONÍVEL",
      motivoDesc: "Objeto desconhecido.",
      progressoAtual: 0,
      progressoMeta: 1,
      progressoPct: 0,
      faltamTexto: ""
    };
  }

  const tomoReq = item.tomo || 1;
  const tomoAtual = estado?.tomoAtual || 1;
  const bitAssoc = MAPA_ITEM_BIT.get(item.id);
  const bitsAtivos = new Set(estado?.bitsAtivos || []);

  const acumMadeira = estado?.acumulado?.madeira || estado?.estoque?.madeira || 0;
  const acumCarne = estado?.acumulado?.carneOssos || estado?.estoque?.carneOssos || 0;
  const acumEssencia = estado?.acumulado?.essencia || estado?.estoque?.essencia || 0;

  const atoNome = tomoReq === 1 
    ? "Ato I · Floresta Negra" 
    : (tomoReq === 2 ? "Ato II · O Distrito do Talho" : "Ato III · Cidadela do Vazio");

  let desbloqueado = tomoAtual >= tomoReq;
  if (!desbloqueado && bitAssoc && bitsAtivos.has(bitAssoc.id)) {
    desbloqueado = true;
  }

  if (desbloqueado) {
    return {
      desbloqueado: true,
      ato: tomoReq,
      atoNome,
      badgeTexto: `Ato ${tomoReq}`,
      statusTexto: "Consagrado (Disponível)",
      motivoTitulo: "SABER LIBERADO",
      motivoDesc: `Este bloco pertence ao ${atoNome} e está liberado para ser erguido no domínio.`,
      progressoAtual: 100,
      progressoMeta: 100,
      progressoPct: 100,
      faltamTexto: "Pronto para construção."
    };
  }

  if (bitAssoc) {
    const recurso = bitAssoc.recurso;
    const meta = bitAssoc.meta;
    const atual = recurso === "madeira" ? acumMadeira : (recurso === "carneOssos" ? acumCarne : acumEssencia);
    const pct = Math.min(100, Math.round((atual / meta) * 100));
    const faltam = Math.max(0, meta - atual);
    const recNome = recurso === "madeira" ? "Madeiras" : (recurso === "carneOssos" ? "Carnes & Ossos" : "Essências");

    return {
      desbloqueado: false,
      ato: tomoReq,
      atoNome,
      badgeTexto: `🔒 ${bitAssoc.meta}${bitAssoc.icone}`,
      statusTexto: "🔒 Selado por Marco",
      motivoTitulo: `MARCO: ${bitAssoc.nome.toUpperCase()}`,
      motivoDesc: `Requer acumular ${meta} ${bitAssoc.icone} de ${recNome}. ${bitAssoc.desc}`,
      progressoAtual: atual,
      progressoMeta: meta,
      progressoPct: pct,
      faltamTexto: faltam > 0 ? `Faltam ${faltam} ${bitAssoc.icone} coletadas pelos servos.` : "Meta quase alcançada!",
      conquistaId: bitAssoc.id
    };
  }

  if (tomoReq === 2) {
    const metaMadeira = 45;
    const pct = Math.min(100, Math.round((acumMadeira / metaMadeira) * 100));
    const faltam = Math.max(0, metaMadeira - acumMadeira);

    return {
      desbloqueado: false,
      ato: 2,
      atoNome,
      badgeTexto: "🔒 Ato II",
      statusTexto: "🔒 Selado no Ato I",
      motivoTitulo: "REQUER ASCENSÃO AO ATO II",
      motivoDesc: "Pertence ao Distrito do Talho. Erga a Mesa do Talho no domínio ou consagre o Tomo da Podridão (45 🪵) no Altar de Tomos.",
      progressoAtual: acumMadeira,
      progressoMeta: metaMadeira,
      progressoPct: pct,
      faltamTexto: faltam > 0 ? `Faltam ${faltam} 🪵 para consagrar o Tomo II no Altar.` : "Recursos prontos no Altar de Tomos!",
      conquistaId: "ato2_talho"
    };
  }

  if (tomoReq === 3) {
    const metaCarne = 50;
    const pct = Math.min(100, Math.round((acumCarne / metaCarne) * 100));
    const faltam = Math.max(0, metaCarne - acumCarne);

    return {
      desbloqueado: false,
      ato: 3,
      atoNome,
      badgeTexto: "🔒 Ato III",
      statusTexto: "🔒 Selado no Ato II",
      motivoTitulo: "REQUER ASCENSÃO AO ATO III",
      motivoDesc: "Pertence à Cidadela do Vazio. Consagre o Tomo da Ascensão (50 🦴 e 20 ✨) no Altar de Tomos para romper o Véu.",
      progressoAtual: acumCarne,
      progressoMeta: metaCarne,
      progressoPct: pct,
      faltamTexto: faltam > 0 ? `Faltam ${faltam} 🦴 para o Altar da Ascensão.` : "Carne suficiente acumulada!",
      conquistaId: "ato3_ascensao"
    };
  }

  return {
    desbloqueado: false,
    ato: tomoReq,
    atoNome,
    badgeTexto: `🔒 T${tomoReq}`,
    statusTexto: "🔒 Selado pelo Vazio",
    motivoTitulo: "SABER LACRADO",
    motivoDesc: `Requer avanço canônico até o Tomo ${tomoReq}.`,
    progressoAtual: 0,
    progressoMeta: 1,
    progressoPct: 0,
    faltamTexto: "Avance nos objetivos do domínio."
  };
}

/**
 * Atualiza o painel de detalhes desktop e mobile com atributos, custos e metas de desejo
 */
export function atualizarPainelDetalhesBloco(item, estado = {}, ORDENS = {}, TOMOS = {}) {
  if (typeof document === "undefined" || !item) return;

  const ordemDef = ORDENS ? ORDENS[item.cat] : null;
  const ordemTexto = ordemDef ? `ORDEM: ${ordemDef.nome.toUpperCase()}` : "ORDEM PRIMORDIAL";
  const ordemCor = ordemDef ? ordemDef.cor : "var(--gold)";

  const regra = obterRegraDesbloqueioItem(item, estado);
  const custo = obterCustoItem(item);
  const funcao = obterFuncaoItem(item);
  const fpNorm = normalizarFootprint(item.footprint || "1x1");
  const fpLabel = `📐 ${fpNorm.w}×${fpNorm.h}`;

  const atualizarDOM = (sufixo) => {
    const elTopo = document.getElementById(`detalheNomeTopo${sufixo}`);
    if (elTopo) elTopo.textContent = `${item.nome} (${fpNorm.w}×${fpNorm.h})`;

    const elOrdem = document.getElementById(`detalheOrdem${sufixo}`);
    if (elOrdem) {
      elOrdem.textContent = ordemTexto;
      elOrdem.style.color = ordemCor;
    }

    const elAto = document.getElementById(`detalheAtoBadge${sufixo}`);
    if (elAto) elAto.textContent = regra.atoNome.toUpperCase();

    const elStatus = document.getElementById(`detalheStatusPill${sufixo}`);
    const infoCompra = verificarDisponibilidadeCompraItem(item, estado);
    if (elStatus) {
      if (!regra.desbloqueado) {
        elStatus.textContent = "🔒 BLOQUEADO";
        elStatus.className = "detalhe-status-pill bloqueado";
      } else if (infoCompra.temRecursos) {
        elStatus.textContent = "✅ PRONTO P/ ERGUER";
        elStatus.className = "detalhe-status-pill disponivel";
      } else {
        elStatus.textContent = `⚠️ ${infoCompra.faltamRecursosTexto}`;
        elStatus.className = "detalhe-status-pill sem-recursos";
      }
    }

    const elNome = document.getElementById(`detalheNome${sufixo}`);
    if (elNome) elNome.textContent = `${item.nome.toUpperCase()} · [${fpNorm.w}×${fpNorm.h}]`;

    const elDesc = document.getElementById(`detalheDesc${sufixo}`);
    if (elDesc) elDesc.textContent = item.desc || "Estrutura lapidada na matéria viva do reino.";

    const elFp = document.getElementById(`detalheFootprintTexto${sufixo || "Desktop"}`);
    if (elFp) elFp.textContent = fpLabel;

    const elCusto = document.getElementById(`detalheCustoTexto${sufixo || "Desktop"}`);
    if (elCusto) {
      if (infoCompra.chips && infoCompra.chips.length > 0) {
        elCusto.innerHTML = infoCompra.chips
          .map((ch) => `<span style="color: ${ch.ok ? "#4ade80" : "#f87171"}; font-weight: 700;">${ch.ok ? "✅" : "⚠️"} ${ch.texto}</span>`)
          .join(" · ");
      } else {
        elCusto.textContent = custo.custoTexto;
      }
    }

    const elFuncao = document.getElementById(`detalheFuncaoTexto${sufixo || "Desktop"}`);
    if (elFuncao) elFuncao.textContent = funcao;

    const boxBloqueio = document.getElementById(`detalheBloqueioBox${sufixo}`);
    if (boxBloqueio) {
      if (regra.desbloqueado) {
        boxBloqueio.style.display = "none";
      } else {
        boxBloqueio.style.display = "block";

        const tit = document.getElementById(`detalheBloqueioTitulo${sufixo}`);
        if (tit) tit.textContent = regra.motivoTitulo;

        const desc = document.getElementById(`detalheBloqueioDesc${sufixo}`);
        if (desc) desc.textContent = regra.motivoDesc;

        const fill = document.getElementById(`detalheBloqueioFill${sufixo}`);
        if (fill) fill.style.width = `${regra.progressoPct}%`;

        const rot = document.getElementById(`detalheBloqueioProgressoRotulo${sufixo}`);
        if (rot) {
          rot.textContent = `${regra.progressoAtual} / ${regra.progressoMeta} (${regra.progressoPct}%) · ${regra.faltamTexto}`;
        }

        const btnObj = document.getElementById(`btnIrObjetivo${sufixo}`);
        if (btnObj) {
          btnObj.onclick = () => {
            abrirDrawer("tab-objetivos");
            if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(20);
          };
        }
      }
    }
  };

  atualizarDOM("");
  atualizarDOM("Mobile");
}

/**
 * Sincroniza visualmente as abas ativas do filtro de atos
 */
export function sincronizarAbasAtos(ato) {
  if (typeof document === "undefined") return;
  const atoStr = String(ato);
  document.querySelectorAll("#atosFiltroDesktop .aba-ato, #atosFiltroMobile .aba-ato").forEach((b) => {
    b.classList.toggle("ativa", b.dataset.ato === atoStr);
  });
}

/**
 * Monta os cards de catálogo no desktop e no mobile drawer agrupados por ato e com suporte a desejos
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
  desenharObjetoVetorial,
  filtroAto = filtroAtoGlobal
) {
  if (typeof document === "undefined" || !CATALOGO) return;

  filtroAtoGlobal = filtroAto;
  sincronizarAbasAtos(filtroAtoGlobal);

  const renderizarEmContainer = (containerId) => {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = "";

    const exibirAcervoCompleto = filtroAtoGlobal === "acervo";
    const todosItens = Object.values(CATALOGO)
      .filter((c) => {
        const matchCat = (categoria === "todas" || exibirAcervoCompleto)
          ? true
          : (categoria === "terrenos" ? (c.cat === "terrenos" || c.cat === "aguas") : c.cat === categoria);
        if (!matchCat) return false;
        if (exibirAcervoCompleto) return true;
        return !c.ocultoNoCatalogo;
      })
      .sort((a, b) => (a.ordemCusto || 0) - (b.ordemCusto || 0));

    const totalDesbloqueados = todosItens.filter((i) => itemDesbloqueadoPorBitOuTomo(i, GameState)).length;
    const totalCompraveis = todosItens.filter((i) => verificarDisponibilidadeCompraItem(i, GameState).compravelAgora).length;
    const countLbl = document.getElementById("categoriaCount");
    if (countLbl) {
      countLbl.textContent = `${totalCompraveis} prontos · ${totalDesbloqueados}/${todosItens.length} liberados`;
    }

    const criarCardItem = (item) => {
      const card = document.createElement("div");
      const ordemDef = ORDENS[item.cat];
      const tomoReq = item.tomo || 1;
      const infoCompra = verificarDisponibilidadeCompraItem(item, GameState);
      const { regra, custo, temRecursos, compravelAgora, chips } = infoCompra;
      const bloqueado = !regra.desbloqueado && !exibirAcervoCompleto;
      const faltaRecurso = !bloqueado && !temRecursos && item.tipo !== "terreno";

      card.className = [
        "tile-card",
        tileSelecionado === item.id ? "ativo" : "",
        bloqueado ? "bloqueado" : (compravelAgora ? "compravel" : "sem-recursos")
      ].filter(Boolean).join(" ");

      const corOrdem = ordemDef ? ordemDef.cor : "#f59e0b";
      const tagAtoClass = bloqueado ? "" : "livre";

      // Pegada Canônica (ex: 1×1, 2×2, 4×4) e Chips de Recurso (ex: ✅ 40/15🪵 ou ⚠️ 5/20🪵)
      const fpObj = normalizarFootprint(item.footprint || "1x1");
      const fpBadge = `${fpObj.w}x${fpObj.h}`;
      const custosChipsHtml = chips.length > 0
        ? chips
            .map((ch) => `<span class="card-custo-pill ${ch.ok ? "ok" : "falta"}">${ch.texto}</span>`)
            .join("")
        : `<span class="card-custo-pill ok">0 🪵</span>`;

      const statusTexto = bloqueado
        ? "🔒 Selado no Tomo"
        : (compravelAgora ? "Pronto p/ Compra" : "Falta Matéria");
      const statusClasse = bloqueado
        ? "locked"
        : (compravelAgora ? "pronto" : "falta");

      card.innerHTML = `
        <div class="card-pedestal-col">
          <div class="pedestal-isometria">
            <div class="pedestal-abissal-glow"></div>
            <div class="pedestal-base-bloco"></div>
            <div class="pedestal-canvas-wrap ${bloqueado ? "locked" : ""}">
              <canvas width="96" height="96" id="${containerId}_prev_${item.id}"></canvas>
              ${bloqueado ? `<div class="pedestal-cadeado-badge">🔒</div>` : ""}
            </div>
            <span class="pedestal-footprint-tag">${fpBadge}</span>
          </div>
        </div>
        <div class="card-detalhes-col">
          <h4 class="card-item-titulo" title="${item.nome}">${item.nome}</h4>
          <div class="card-status-ribbon ${statusClasse}">
            <span>${statusTexto}</span>
          </div>
          <div class="card-custos-row">
            ${custosChipsHtml}
          </div>
          <div class="card-acoes-row">
            <button class="btn-card-acao lixeira" data-item="${item.id}" title="Limpar / Desmarcar">🗑️</button>
            <button class="btn-card-acao construir ${compravelAgora ? "ativo" : ""}" data-item="${item.id}" title="Consagrar / Construir">▶</button>
          </div>
        </div>
      `;

      const btnLixeira = card.querySelector(".btn-card-acao.lixeira");
      if (btnLixeira) {
        btnLixeira.onclick = (e) => {
          e.stopPropagation();
          if (onSelectTile) onSelectTile(null);
          dispararSussurro(`🗑️ Pincel desmarcado.`);
          if (SoundSystem && typeof SoundSystem.playTap === "function") SoundSystem.playTap();
        };
      }
      const btnConstruir = card.querySelector(".btn-card-acao.construir");
      if (btnConstruir) {
        btnConstruir.onclick = (e) => {
          e.stopPropagation();
          card.onclick();
        };
      }

      card.onclick = () => {
        if (onSelectTile) onSelectTile(item.id);
        atualizarPainelDetalhesBloco(item, GameState, ORDENS, TOMOS);

        if (bloqueado) {
          dispararSussurro(`🔒 ${item.nome} · ${regra.motivoTitulo}: ${regra.faltamTexto || regra.motivoDesc}`);
          if (SoundSystem && typeof SoundSystem.playInspect === "function") SoundSystem.playInspect();
          if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate([25, 40, 25]);
          return;
        }

        if (faltaRecurso) {
          dispararSussurro(`⚠️ ${item.nome}: ${infoCompra.faltamRecursosTexto} (Requer ${custo.custoTexto})`);
        }

        if (typeof window !== "undefined" && window.innerWidth <= 960) {
          fecharDrawer();
        }
        if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(15);
      };

      setTimeout(() => {
        const cv = document.getElementById(`${containerId}_prev_${item.id}`);
        if (!cv) return;
        const cx = cv.getContext("2d");
        if (!cx) return;
        const w = cv.width || 96;
        const h = cv.height || 96;
        cx.clearRect(0, 0, w, h);

        if (item.tipo === "terreno") {
          cx.save();
          if (bloqueado) {
            cx.globalAlpha = 0.42;
            cx.filter = "grayscale(55%) brightness(65%)";
          }
          cx.translate(12, 12);
          if (desenharTileTerrenoVetorial) desenharTileTerrenoVetorial(cx, 24, 8, item.id, 0);
          cx.restore();
          return;
        }

        // Para itens 3D: itens desbloqueados exibem o modelo 3D real do FBXModelManager;
        // itens bloqueados de novos biomas/atos permanecem sob o cadeado rúnico (🔒)
        if (!bloqueado && FBXModelManager && typeof FBXModelManager.renderModelPreviewToElement === "function") {
          FBXModelManager.renderModelPreviewToElement(item.id, cv, null, { locked: false });
        } else if (bloqueado) {
          const cached = FBXModelManager && FBXModelManager.models ? FBXModelManager.models.get(item.id) : null;
          if (cached && cached.spriteCanvas) {
            FBXModelManager.renderModelPreviewToElement(item.id, cv, null, { locked: true });
          } else {
            cx.save();
            cx.globalAlpha = 0.35;
            cx.filter = "grayscale(75%) brightness(55%)";
            cx.translate(12, 14);
            if (desenharTileTerrenoVetorial) {
              desenharTileTerrenoVetorial(cx, 24, 16, item.cat === "legiao" ? "corrupted_soil" : "dark_grass", 0);
            }
            cx.restore();
          }
        }
      }, 10);

      return card;
    };

    // 0. Filtro: Prontos para Compra Agora (Desbloqueados + Recursos Suficientes no Estoque)
    if (filtroAtoGlobal === "compraveis") {
      const compraveis = todosItens.filter((i) => verificarDisponibilidadeCompraItem(i, GameState).compravelAgora);
      if (compraveis.length === 0) {
        const vazio = document.createElement("div");
        vazio.style.gridColumn = "1 / -1";
        vazio.style.textAlign = "center";
        vazio.style.padding = "24px 10px";
        vazio.style.color = "#f87171";
        vazio.style.fontFamily = "var(--fonte-mono)";
        vazio.style.fontSize = "11px";
        vazio.innerHTML = `⚠️ <strong>Nenhum item desta ordem tem recursos suficientes no momento.</strong><br><small style="color: #94a3b8;">Estoque atual: ${GameState.estoque?.madeira || 0} 🪵 · ${GameState.estoque?.carneOssos || 0} 🦴 · ${GameState.estoque?.essencia || 0} ✨</small>`;
        container.appendChild(vazio);
        return;
      }
      for (const item of compraveis) {
        container.appendChild(criarCardItem(item));
      }
      return;
    }

    // 0.5. Filtro: Acervo 3D Completo (Todas as 202 malhas para inspeção visual e debug)
    if (filtroAtoGlobal === "acervo") {
      for (const item of todosItens) {
        container.appendChild(criarCardItem(item));
      }
      return;
    }

    // 1. Filtro: Somente Bloqueados (Gerar Desejo)
    if (filtroAtoGlobal === "bloqueados") {
      const bloqueados = todosItens.filter((i) => !itemDesbloqueadoPorBitOuTomo(i, GameState));
      if (bloqueados.length === 0) {
        const vazio = document.createElement("div");
        vazio.style.gridColumn = "1 / -1";
        vazio.style.textAlign = "center";
        vazio.style.padding = "24px 10px";
        vazio.style.color = "var(--gold)";
        vazio.style.fontFamily = "var(--fonte-mono)";
        vazio.style.fontSize = "11px";
        vazio.innerHTML = `✨ <strong>Todos os saberes desta ordem foram consagrados!</strong><br><small style="color: #94a3b8;">Nenhum mistério permanece oculto.</small>`;
        container.appendChild(vazio);
        return;
      }
      for (const item of bloqueados) {
        container.appendChild(criarCardItem(item));
      }
      return;
    }

    // 2. Filtro: Ato Específico (1, 2 ou 3)
    if (filtroAtoGlobal === "1" || filtroAtoGlobal === "2" || filtroAtoGlobal === "3" || typeof filtroAtoGlobal === "number") {
      const atoNum = Number(filtroAtoGlobal);
      const itensDoAto = todosItens.filter((i) => (i.tomo || 1) === atoNum);
      if (itensDoAto.length === 0) {
        const vazio = document.createElement("div");
        vazio.style.gridColumn = "1 / -1";
        vazio.style.textAlign = "center";
        vazio.style.padding = "20px 10px";
        vazio.style.color = "#94a3b8";
        vazio.style.fontFamily = "var(--fonte-mono)";
        vazio.style.fontSize = "10px";
        vazio.textContent = `Nenhum bloco desta ordem no Ato ${atoNum}.`;
        container.appendChild(vazio);
        return;
      }
      for (const item of itensDoAto) {
        container.appendChild(criarCardItem(item));
      }
      return;
    }

    // 3. Visualização Geral (Todos os Atos com Agrupamento por Seções)
    const atosConfig = [
      {
        tomo: 1,
        icone: "🌲",
        titulo: "ATO I · FLORESTA NEGRA",
        sub: "Fundação Primordial & Madeira"
      },
      {
        tomo: 2,
        icone: "🩸",
        titulo: "ATO II · O DISTRITO DO TALHO",
        sub: "Refino Visceral & Forja de Ossos"
      },
      {
        tomo: 3,
        icone: "✨",
        titulo: "ATO III · CIDADELA DO VAZIO",
        sub: "O Ápice, Altares & Portais"
      }
    ];

    for (const cfg of atosConfig) {
      const itensDoAto = todosItens.filter((i) => (i.tomo || 1) === cfg.tomo);
      if (itensDoAto.length === 0) continue;

      const qtdDesbloq = itensDoAto.filter((i) => itemDesbloqueadoPorBitOuTomo(i, GameState)).length;

      // Divisória de Seção do Ato (Estilo Acordeão Heroico com Anel de Progresso Ciano)
      const headerAto = document.createElement("div");
      headerAto.className = "secao-ato-cabecalho";
      const tituloAto = cfg.tomo === 1
        ? "Ato I - Floresta Negra"
        : (cfg.tomo === 2 ? "Ato II - Distrito do Talho" : "Ato III - Cidadela do Vazio");
      headerAto.innerHTML = `
        <div class="secao-ato-info">
          <span class="secao-ato-chevron">▼</span>
          <span class="secao-ato-titulo">${tituloAto}</span>
        </div>
        <div class="secao-ato-progresso-circulo" title="${qtdDesbloq} de ${itensDoAto.length} descobertos">
          <span class="circulo-progresso-valor">${qtdDesbloq}/${itensDoAto.length}</span>
        </div>
      `;
      container.appendChild(headerAto);

      for (const item of itensDoAto) {
        container.appendChild(criarCardItem(item));
      }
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
  document.querySelectorAll("[data-ferramenta]").forEach((btn) => {
    btn.classList.toggle("ativo", btn.dataset.ferramenta === ferramentaAtual);
  });

  // Atualiza dinamicamente o ícone do orbe flutuante do HUD de acordo com a ferramenta ativa
  const iconeElem = document.getElementById("iconeHudFerramentaAtiva");
  if (iconeElem) {
    const mapaIcones = {
      cursor: "✋",
      mao: "✋",
      zoom: "🔍",
      pintar: "🖌️",
      apagar: "🧹",
      gotas: "🧪",
      balde: "🪣"
    };
    iconeElem.textContent = mapaIcones[ferramentaAtual] || "🛠️";
  }

  // Sincroniza o Orbe Maior e o Selo do Disco Radial Glassmórfico
  const radialMenu = EngineRegistry ? EngineRegistry.get("RadialTouchMenu") : null;
  if (radialMenu && typeof radialMenu.syncToolDisplay === "function") {
    radialMenu.syncToolDisplay(ferramentaAtual);
  }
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
 * Renderiza o painel de mutação, convocação consciente e compra de criaturas na gaveta mobile
 */
export function renderizarPainelMutacao(
  criaturas,
  GameState,
  TIERS_EVOLUCAO,
  onEvoluirCriatura,
  onComprarCriatura = null,
  grid = null,
  CATALOGO = null
) {
  if (typeof document === "undefined") return;

  // 1. Calcula a demografia habitacional (Mandamento 2.G: 3 cidadãos por moradia)
  const demografia = (grid && typeof calcularCapacidadeHabitacional === "function")
    ? calcularCapacidadeHabitacional(grid, CATALOGO)
    : { totalCasas: Math.ceil(criaturas.length / 3) || 1, capacidadeTotal: Math.max(criaturas.length, 3) };

  const totalCasas = demografia.totalCasas;
  const capacidadeTotal = demografia.capacidadeTotal;
  const vagasLivres = Math.max(0, capacidadeTotal - criaturas.length);

  const elPop = document.getElementById("cntCriaturasDrawerPop");
  if (elPop) elPop.textContent = `${criaturas.length}/${capacidadeTotal}`;

  const elCelas = document.getElementById("cntCriaturasDrawerCelas");
  if (elCelas) elCelas.textContent = totalCasas === 0 ? "0 (Sem Casas)" : `${vagasLivres} livres (${totalCasas} moradias)`;

  const elAto = document.getElementById("cntCriaturasDrawerAto");
  if (elAto) elAto.textContent = GameState && GameState.atoAtual === 1 ? "Ato I (Floresta)" : `Ato ${GameState?.atoAtual || 2} (Talho)`;

  const container = document.getElementById("listaMutacaoCriaturas") || document.getElementById("listaCriaturasDrawer");
  if (!container) return;
  container.innerHTML = "";

  // 2. ALTAR DE CONVOCAÇÃO & COMPRA DE CRIATURAS (MERCADO DEMOGRÁFICO)
  const headerRecrutar = document.createElement("div");
  headerRecrutar.className = "secao-mercado-titulo";
  headerRecrutar.innerHTML = `
    <span>🏛️ CONVOCAÇÃO DE CRIATURAS</span>
    <span style="font-size: 9px; color: var(--gold); font-family: var(--fonte-mono);">3 cidadãos por moradia</span>
  `;
  container.appendChild(headerRecrutar);

  const boxMercado = document.createElement("div");
  boxMercado.style.display = "flex";
  boxMercado.style.flexDirection = "column";
  boxMercado.style.gap = "6px";
  boxMercado.style.marginBottom = "12px";

  const listaCompraveis = Object.values(CRIATURAS_COMPRAVEIS || {});
  for (const def of listaCompraveis) {
    const disp = typeof verificarDisponibilidadeCriatura === "function"
      ? verificarDisponibilidadeCriatura(def.id, GameState, grid, criaturas, CATALOGO)
      : { liberado: true, podePagar: true, mensagem: `Recrutar (${def.custoTexto})` };

    const card = document.createElement("div");
    card.id = `card-comprar-${def.id}`;
    card.className = "cartao-criatura";
    card.style.borderLeft = `3px solid ${def.cor}`;

    let statusBadge = "";
    let btnStyle = `border-color: ${def.cor}; color: ${def.cor};`;

    if (!disp.liberado) {
      card.style.opacity = "0.65";
      statusBadge = `<span class="badge-tier" style="color: var(--ash);">🔒 ${disp.motivo === "sem_vagas" ? "SEM VAGAS" : "BLOQUEADO"}</span>`;
    } else if (!disp.podePagar) {
      card.style.opacity = "0.85";
      statusBadge = `<span class="badge-tier" style="color: #f59e0b;">⚠️ MATÉRIA INSUFICIENTE</span>`;
    } else {
      statusBadge = `<span class="badge-tier" style="color: ${def.cor};">✨ DISPONÍVEL</span>`;
      btnStyle = `background: ${def.cor}22; border-color: ${def.cor}; color: ${def.cor}; font-weight: bold;`;
    }

    const podeClicar = disp.liberado && disp.podePagar;

    card.innerHTML = `
      <div class="info-criatura" style="flex: 1; min-width: 0;">
        <div>${statusBadge}</div>
        <span class="nome-criatura">${def.icone} ${def.nome}</span>
        <span class="funcao-criatura">${def.desc} (${def.funcao})</span>
        ${!disp.liberado ? `<small style="font-size: 8.5px; color: #f87171;">${disp.mensagem}</small>` : ""}
      </div>
      <div>
        <button class="btn-evoluir-criatura ${podeClicar ? "" : "btn-bloqueado"}" style="${btnStyle}; cursor: pointer;" id="btnComprar_${def.id}" title="${podeClicar ? 'Clique para recrutar' : disp.mensagem}">
          ${disp.mensagem}
        </button>
      </div>
    `;

    boxMercado.appendChild(card);

    const btnComp = card.querySelector(`#btnComprar_${def.id}`);
    if (btnComp && onComprarCriatura) {
      btnComp.onclick = () => {
        onComprarCriatura(def.id);
      };
    }
  }

  container.appendChild(boxMercado);

  // 3. CIDADÃOS EXISTENTES NO REINO (BANQUETE DA TRANSMUTAÇÃO)
  const headerMutacao = document.createElement("div");
  headerMutacao.className = "secao-mercado-titulo";
  headerMutacao.innerHTML = `
    <span>🧬 CIDADÃOS DO DOMÍNIO (${criaturas.length}/${capacidadeTotal})</span>
    <span style="font-size: 9px; color: var(--ash); font-family: var(--fonte-mono);">Transmutação</span>
  `;
  container.appendChild(headerMutacao);

  if (criaturas.length === 0) {
    const avisoVazio = document.createElement("div");
    avisoVazio.style.padding = "14px";
    avisoVazio.style.textAlign = "center";
    avisoVazio.style.color = "var(--ash)";
    avisoVazio.style.fontSize = "11px";
    avisoVazio.style.border = "1px dashed var(--borda-gotica)";
    avisoVazio.style.borderRadius = "6px";
    avisoVazio.textContent = totalCasas === 0
      ? "Nenhuma moradia no Domínio. Erga uma Cela Santuário para liberar vagas e convocar seus primeiros servos."
      : "O reino está sem cidadãos ativos. Convoque seus servos acima para iniciar a colheita!";
    container.appendChild(avisoVazio);
    return;
  }

  for (const cria of criaturas) {
    const tDef = TIERS_EVOLUCAO[cria.tier];
    const card = document.createElement("div");
    card.className = "cartao-criatura";

    let btnHtml = "";
    if (cria.tier === 1) {
      // Regra Soberana: No Ato I NÃO se pode criar Esfoladores
      if (GameState && GameState.atoAtual === 1) {
        btnHtml = `<button class="btn-evoluir-criatura" disabled style="opacity: 0.45; border-color: var(--ash); color: var(--ash);" title="No Ato I não se pode criar esfoladores. Erga o Talho dos Exumados para ascender ao Ato II.">🔒 Selado no Ato I (Requer Talho)</button>`;
      } else {
        const custo = tDef.custoProximo || { madeira: 20, carneOssos: 10 };
        const reqM = custo.madeira || 0;
        const reqC = custo.carneOssos || 0;
        const pode = (GameState.estoque.madeira >= reqM) && (GameState.estoque.carneOssos >= reqC);
        const partesTxt = [];
        if (reqM) partesTxt.push(`${reqM} 🪵`);
        if (reqC) partesTxt.push(`${reqC} 🦴`);
        const custoTxt = partesTxt.join(" + ") || "Grátis";
        btnHtml = `<button class="btn-evoluir-criatura" ${pode ? "" : "disabled"} id="btnEvoluir_${cria.id}">Evoluir (${custoTxt})</button>`;
      }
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
  if ((c.madeira && GameState.estoque.madeira < c.madeira) ||
      (c.carneOssos && GameState.estoque.carneOssos < c.carneOssos) ||
      (c.essencia && GameState.estoque.essencia < c.essencia)) {
    if (NotificationHub) {
      NotificationHub.erro("Recursos insuficientes para consagrar este Tomo sagrado.", "⚠️ Consagração Negada");
      NotificationHub.tremerElemento("btnConsagrarTomoProx");
    }
    return false;
  }

  registrarGastoRecurso(c, `Consagração ${tomoAlvo.titulo}`, GameState);

  GameState.tomoAtual = numeroTomo;

  const abyssal = EngineRegistry.get("AbyssalVeins");
  if (abyssal && callbacks.grid && (numeroTomo === 2 || numeroTomo === 3)) {
    abyssal.carveBiomeExpansion(numeroTomo === 2 ? "ATO_II" : "ATO_III", callbacks.grid);
  }
  const fgLayer = EngineRegistry.get("ForegroundLayer");
  if (fgLayer && typeof fgLayer.tweenCameraTo === "function") {
    fgLayer.tweenCameraTo(Math.floor(gridSize / 2), Math.floor(gridSize / 2), 1.35, 1000, callbacks.camera || null);
  }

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

  // Sincroniza os contadores de topo do Códice com os recursos reais
  const elMad = document.getElementById("hdrDrawerMadeira");
  if (elMad) {
    const w = typeof GameState !== "undefined" && GameState && GameState.estoque ? GameState.estoque.madeira : (document.getElementById("cntMadeira") ? document.getElementById("cntMadeira").textContent : 0);
    elMad.textContent = w || 0;
  }
  const elCar = document.getElementById("hdrDrawerCarne");
  if (elCar) {
    const c = typeof GameState !== "undefined" && GameState && GameState.estoque ? GameState.estoque.carneOssos : (document.getElementById("cntCarneOssos") ? document.getElementById("cntCarneOssos").textContent : 0);
    elCar.textContent = c || 0;
  }

  // Vincula navegação por setas do carrossel de categorias
  const btnPrev = document.getElementById("btnCatPrev");
  const btnNext = document.getElementById("btnCatNext");
  const catWrap = document.getElementById("catAbasMobile");
  if (btnPrev && catWrap && !btnPrev._bound) {
    btnPrev._bound = true;
    btnPrev.onclick = (e) => {
      e.stopPropagation();
      catWrap.scrollBy({ left: -140, behavior: "smooth" });
    };
  }
  if (btnNext && catWrap && !btnNext._bound) {
    btnNext._bound = true;
    btnNext.onclick = (e) => {
      e.stopPropagation();
      catWrap.scrollBy({ left: 140, behavior: "smooth" });
    };
  }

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

      <div class="saldo-celula-val" style="color: #cbd5e1;">⚰️ Cadáveres</div>
      <div class="saldo-celula-val">${acum.cadaveres || 0}</div>
      <div class="saldo-celula-val" style="color: #94a3b8;">-${gasto.cadaveres || 0}</div>
      <div class="saldo-celula-val" style="color: #cbd5e1;">${est.cadaveres || 0}</div>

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

/**
 * Renderiza o painel de objetivos com cadeados rúnicos e barras visuais de progresso
 */
export function renderizarPainelObjetivos(GameState, grid, CATALOGO) {
  if (typeof document === "undefined" || !GameState) return;

  const container = document.getElementById("listaObjetivosAto");
  const elTitulo = document.getElementById("objTituloAto");
  const elSub = document.getElementById("objSubtituloAto");
  if (!container) return;

  const ato = GameState.atoAtual || 1;
  const acumMadeira = GameState.acumulado?.madeira || GameState.estoque?.madeira || 0;
  const acumCarne = GameState.acumulado?.carneOssos || GameState.estoque?.carneOssos || 0;

  // Checagem de estruturas no reino
  let temStockpile = false;
  let temButcherTable = false;
  let qtdCelas = 0;

  if (Array.isArray(grid)) {
    for (let x = 0; x < grid.length; x++) {
      if (!grid[x]) continue;
      for (let y = 0; y < grid[x].length; y++) {
        const cel = grid[x][y];
        if (cel && cel.objeto) {
          if (cel.objeto === "stockpile") temStockpile = true;
          if (cel.objeto === "butcher_table") temButcherTable = true;
          if (cel.objeto === "tent") qtdCelas++;
        }
      }
    }
  }

  // Atualiza vagas de celas na aba de criaturas se elemento existir
  const elCelas = document.getElementById("cntCriaturasDrawerCelas");
  if (elCelas) elCelas.textContent = qtdCelas;

  let objetivos = [];

  if (ato === 1) {
    if (elTitulo) elTitulo.textContent = "ATO I: A FLORESTA NEGRA";
    if (elSub) elSub.textContent = "Extraia a matéria primal da floresta com seus servos para erguer a infraestrutura do domínio e consagrar a Mesa do Talho.";

    const meta1Completa = acumMadeira >= 40;
    const pct1 = Math.min(100, Math.round((acumMadeira / 40) * 100));
    const meta2Completa = temStockpile;
    const meta3Completa = temButcherTable;

    objetivos = [
      {
        id: "ato1_madeira",
        titulo: "🪵 Coleta de Madeira Primal",
        desc: "Seus servos talham árvores para abastecer o reino (necessário para erguer edifícios e o Talho).",
        atual: Math.min(40, acumMadeira),
        meta: 40,
        pct: pct1,
        conquistado: meta1Completa,
        emProgresso: !meta1Completa,
        bloqueado: false
      },
      {
        id: "ato1_stockpile",
        titulo: "📦 Depósito de Carga (Câmara de Despojos)",
        desc: "Erga uma estrutura de Stockpile no reino. É para onde os servos carregam toda matéria bruta e cadáveres recolhidos.",
        atual: meta2Completa ? 1 : 0,
        meta: 1,
        pct: meta2Completa ? 100 : 0,
        conquistado: meta2Completa,
        emProgresso: !meta2Completa && acumMadeira >= 20,
        bloqueado: acumMadeira < 20
      },
      {
        id: "ato1_butcher",
        titulo: "🩸 Consagração da Mesa do Talho",
        desc: "O ápice do Ato I. Erguer a Mesa do Talho (requer 40 madeiras) consagra a vitória do Ato I e liberta o Distrito do Talho (Ato II)!",
        atual: meta3Completa ? 1 : 0,
        meta: 1,
        pct: meta3Completa ? 100 : 0,
        conquistado: meta3Completa,
        emProgresso: !meta3Completa && acumMadeira >= 40,
        bloqueado: acumMadeira < 40
      }
    ];
  } else if (ato === 2) {
    if (elTitulo) elTitulo.textContent = "ATO II: O DISTRITO DO TALHO";
    if (elSub) elSub.textContent = "O ciclo visceral se iniciou. Processe os cadáveres caídos para extrair Carne & Ossos com seus Esfoladores.";

    const qtdEsfoladores = Array.isArray(GameState.criaturas) ? GameState.criaturas.filter((c) => c.tier === 2).length : 0;
    const meta1Completa = qtdCelas >= 2;
    const meta2Completa = qtdEsfoladores >= 1;
    const meta3Completa = acumCarne >= 30;

    objetivos = [
      {
        id: "ato2_celas",
        titulo: "👥 Santuário das Sombras (Celas)",
        desc: "Erga pelo menos 2 Celas Santuário (tent) para abrigar a nova legião no Distrito do Talho.",
        atual: Math.min(2, qtdCelas),
        meta: 2,
        pct: Math.min(100, Math.round((qtdCelas / 2) * 100)),
        conquistado: meta1Completa,
        emProgresso: !meta1Completa,
        bloqueado: false
      },
      {
        id: "ato2_esfolador",
        titulo: "🥩 Recrutar Esfolador Carniçal",
        desc: "Invoque um Esfolador na aba Criaturas (requer 20 Madeiras e 10 Carnes & Ossos).",
        atual: Math.min(1, qtdEsfoladores),
        meta: 1,
        pct: meta2Completa ? 100 : 0,
        conquistado: meta2Completa,
        emProgresso: !meta2Completa,
        bloqueado: false
      },
      {
        id: "ato2_carne",
        titulo: "🦴 Processamento Visceral no Talho",
        desc: "Processe cadáveres caídos no Talho para acumular 30 unidades de Carne & Ossos.",
        atual: Math.min(30, acumCarne),
        meta: 30,
        pct: Math.min(100, Math.round((acumCarne / 30) * 100)),
        conquistado: meta3Completa,
        emProgresso: !meta3Completa,
        bloqueado: false
      }
    ];
  } else {
    if (elTitulo) elTitulo.textContent = "ATO III: A CIDADELA DO VAZIO";
    if (elSub) elSub.textContent = "O Véu Cósmico se desfez. Transmute almas em Essência Pura e erga os altares e monólitos da fenda astral.";

    const acumEssencia = GameState.acumulado?.essencia || GameState.estoque?.essencia || 0;
    let temMonolito = false;
    if (Array.isArray(grid)) {
      for (let x = 0; x < grid.length; x++) {
        if (!grid[x]) continue;
        for (let y = 0; y < grid[x].length; y++) {
          const cel = grid[x][y];
          if (cel && cel.objeto) {
            if (cel.objeto === "void_obelisk" || cel.objeto === "worship_totem" || cel.objeto === "soul_well") {
              temMonolito = true;
            }
          }
        }
      }
    }

    const qtdGuardioes = Array.isArray(GameState.criaturas) ? GameState.criaturas.filter((c) => c.tier === 3).length : 0;
    const meta1Completa = acumEssencia >= 20;
    const meta2Completa = temMonolito;
    const meta3Completa = qtdGuardioes >= 1;

    objetivos = [
      {
        id: "ato3_essencia",
        titulo: "✨ Condensação de Essência Pura",
        desc: "Acumule 20 unidades de Essência Pura através de rituais ou poços de almas.",
        atual: Math.min(20, acumEssencia),
        meta: 20,
        pct: Math.min(100, Math.round((acumEssencia / 20) * 100)),
        conquistado: meta1Completa,
        emProgresso: !meta1Completa,
        bloqueado: false
      },
      {
        id: "ato3_monolito",
        titulo: "🔮 Âncora do Vazio (Monólito / Totem)",
        desc: "Erga um Monólito do Vazio ou Totem de Adoração para estabilizar a fenda cósmica no domínio.",
        atual: meta2Completa ? 1 : 0,
        meta: 1,
        pct: meta2Completa ? 100 : 0,
        conquistado: meta2Completa,
        emProgresso: !meta2Completa,
        bloqueado: false
      },
      {
        id: "ato3_guardiao",
        titulo: "👑 Despertar do Guardião Ascenso",
        desc: "Ascenda uma criatura ao Tier 3 na aba Criaturas para governar os limites do plano astral.",
        atual: Math.min(1, qtdGuardioes),
        meta: 1,
        pct: meta3Completa ? 100 : 0,
        conquistado: meta3Completa,
        emProgresso: !meta3Completa,
        bloqueado: false
      }
    ];
  }

  container.innerHTML = objetivos
    .map((obj) => {
      let classeCard = "bloqueado";
      let badgeTxt = "🔒 BLOQUEADO";
      let badgeClass = "bloqueado";

      if (obj.conquistado) {
        classeCard = "conquistado";
        badgeTxt = "🔓 CONQUISTADO";
        badgeClass = "conquistado";
      } else if (obj.emProgresso) {
        classeCard = "em-progresso";
        badgeTxt = "⏳ EM PROGRESSO";
        badgeClass = "em-progresso";
      }

      return `
        <div class="objetivo-card ${classeCard}">
          <div class="objetivo-card-topo">
            <span>${obj.titulo}</span>
            <span class="objetivo-badge ${badgeClass}">${badgeTxt}</span>
          </div>
          <div class="objetivo-barra-fundo">
            <div class="objetivo-barra-preenchimento" style="width: ${obj.pct}%;"></div>
          </div>
          <div style="display: flex; justify-content: space-between; font-size: 9px; font-family: var(--fonte-mono); color: var(--gold); margin-top: 2px;">
            <span>Progresso do Ritual</span>
            <span>${obj.atual}/${obj.meta}</span>
          </div>
          <div class="objetivo-card-desc">${obj.desc}</div>
        </div>
      `;
    })
    .join("");
}
