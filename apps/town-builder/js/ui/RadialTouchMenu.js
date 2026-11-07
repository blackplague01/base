/**
 * VOID_OS · RadialTouchMenu (Menu Circular Glassmórfico Soberano)
 * Mantém o ecrã do iPad, iPhone e Desktop 100% livre de docks permanentes.
 * Emerge ao clicar e segurar (Long-Press) sobre itens do cenário ou ao tocar
 * no Selo Glassmórfico discreto, isolando eventos para impedir vazamento de estado
 * ou cliques fantasmas no Canvas WebGL.
 *
 * Hierarquia do Disco Radial:
 * - Topo (Maior · 66px): Mão Soberana (✋) ou Último Seletor Aplicado (🖌️/🧹)
 * - Lado Direito Superior (Menor · 48px): Ordens (🏛️)
 * - Lado Direito Inferior (Menor · 48px): Criaturas (👥)
 * - Parte Inferior do Disco (Sul · 50px): Coração / Desejos & Objetivos (❤️)
 * - Centro do Disco (Núcleo · 54px): Centro da Câmera (⌖)
 * - Arco Esquerdo (Auxiliares · 44px): Rotação de Câmera 3D com Tween (⟲ / ⟳)
 */

import { EngineRegistry } from "../core/EngineRegistry.js";

const LONG_PRESS_DURATION_MS = 340;
const RADIAL_SAFE_MARGIN_PX = 128;

const TOOL_ICONS = {
  cursor: "✋",
  mao: "✋",
  zoom: "🔍",
  pintar: "🖌️",
  apagar: "🧹",
  gotas: "🧪",
  balde: "🪣"
};

const TOOL_LABELS = {
  cursor: "Mão Soberana",
  mao: "Mão Soberana",
  zoom: "Lupa de Foco",
  pintar: "Pintar / Erguer",
  apagar: "Demolir",
  gotas: "Pipeta",
  balde: "Balde"
};

class RadialTouchMenuController {
  constructor() {
    this.isOpenState = false;
    this.anchorScreen = { x: 0, y: 0 };
    this.contextData = {
      gx: -1,
      gy: -1,
      rootGx: -1,
      rootGy: -1,
      objetoId: null,
      objetoNome: null,
      hasScenarioItem: false
    };

    this.currentTool = "cursor";
    this.lastAppliedSelector = {
      tool: "pintar",
      tileId: "tent",
      tileNome: "Cela Santuário",
      icon: "🖌️"
    };

    this.callbacks = {
      onSelectPrimaryTool: null,
      onOpenFerramentas: null,
      onOpenOrdens: null,
      onOpenCriaturas: null,
      onOpenCoracao: null,
      onCenterCamera: null,
      onRotateLeft: null,
      onRotateRight: null,
      onInspectContext: null
    };

    this._longPressTimer = null;
    this._longPressTriggered = false;
    this._longPressStartPos = { x: 0, y: 0 };
    this._boundRoot = null;
    this._boundTriggerBtn = null;
    this._cleanupFns = [];
  }

  /**
   * Inicializa o DOM do Menu Circular Glassmórfico e do Selo Discreto de Invocação
   */
  init(callbacks = {}) {
    this.callbacks = { ...this.callbacks, ...callbacks };
    if (typeof document === "undefined") return this;

    this.destroy();

    const host = document.getElementById("canvasEmbrulho") || document.body;
    if (!host) return this;

    // 1. Selo Glassmórfico Discreto (Permite abrir com 1 clique mesmo sem segurar num item)
    let triggerBtn = document.getElementById("btnRadialTriggerOrb");
    if (!triggerBtn) {
      triggerBtn = document.createElement("button");
      triggerBtn.id = "btnRadialTriggerOrb";
      triggerBtn.type = "button";
      triggerBtn.className = "radial-glass-trigger-orb";
      triggerBtn.title = "Abrir Menu Circular Glassmórfico (ou segure num item do cenário)";
      triggerBtn.innerHTML = `
        <span class="radial-trigger-ring"></span>
        <span class="radial-trigger-icon" id="radialTriggerActiveIcon">✋</span>
      `;
      host.appendChild(triggerBtn);
    }
    this._boundTriggerBtn = triggerBtn;

    // 2. Estrutura do Disco Radial Glassmórfico
    let root = document.getElementById("radialTouchMenu");
    if (!root) {
      root = document.createElement("div");
      root.id = "radialTouchMenu";
      root.className = "radial-glass-overlay";
      root.setAttribute("aria-hidden", "true");
      root.innerHTML = `
        <div class="radial-glass-disc" id="radialGlassDisc">
          <!-- Anel Ornamental Glassmórfico -->
          <div class="radial-glass-ring-track"></div>

          <!-- Rótulo Contextual do Item do Cenário -->
          <div class="radial-context-pill" id="radialContextPill">DOMÍNIO DO VAZIO</div>

          <!-- CENTRO DO DISCO: Centralizar Câmera (⌖) -->
          <button type="button" class="radial-orb radial-orb-center" id="radialOrbCentro" data-radial-action="centro" title="Centro: Focar Câmera">
            <span class="radial-orb-icon">⌖</span>
            <span class="radial-orb-label">Centro</span>
          </button>

          <!-- TOPO (MAIOR): Mão Soberana ou Último Seletor Aplicado -->
          <button type="button" class="radial-orb radial-orb-primary" id="radialOrbPrimary" data-radial-action="primary" title="Alternar Mão Soberana / Último Seletor Aplicado">
            <span class="radial-orb-icon" id="radialPrimaryIcon">✋</span>
            <span class="radial-orb-subbadge" id="radialPrimaryBadge" title="Último seletor">🖌️</span>
            <span class="radial-orb-label" id="radialPrimaryLabel">Mão / Seletor</span>
          </button>

          <!-- LADO DIREITO SUPERIOR (MENOR 1): Ordens (🏛️) -->
          <button type="button" class="radial-orb radial-orb-ordens" id="radialOrbOrdens" data-radial-action="ordens" title="Ordens: Códice de Edifícios e Terrenos">
            <span class="radial-orb-icon">🏛️</span>
            <span class="radial-orb-label">Ordens</span>
          </button>

          <!-- LADO DIREITO INFERIOR (MENOR 2): Criaturas (👥) -->
          <button type="button" class="radial-orb radial-orb-criaturas" id="radialOrbCriaturas" data-radial-action="criaturas" title="Criaturas: Legião e Metamorfose">
            <span class="radial-orb-icon">👥</span>
            <span class="radial-orb-label">Criaturas</span>
          </button>

          <!-- PARTE INFERIOR DO DISCO (SUL): Coração / Desejos & Objetivos (❤️) -->
          <button type="button" class="radial-orb radial-orb-coracao" id="radialOrbCoracao" data-radial-action="coracao" title="Coração: Desejos, Metas e Vitalidade do Reino">
            <span class="radial-orb-icon">❤️</span>
            <span class="radial-orb-label">Desejos</span>
          </button>

          <!-- ARCO ESQUERDO INFERIOR: Ferramentas / Paleta Rápida (🛠️) -->
          <button type="button" class="radial-orb radial-orb-ferramentas" id="radialOrbFerramentas" data-radial-action="ferramentas" title="Modos de Operação e Escala de Pincel">
            <span class="radial-orb-icon">🛠️</span>
            <span class="radial-orb-label">Modos</span>
          </button>

          <!-- ARCO ESQUERDO SUPERIOR: Girar Câmera (⟲ / ⟳) -->
          <button type="button" class="radial-orb radial-orb-rot-left" id="radialOrbRotLeft" data-radial-action="rot-left" title="Girar Câmera Esquerda (Q)">
            <span class="radial-orb-icon">⟲</span>
          </button>
          <button type="button" class="radial-orb radial-orb-rot-right" id="radialOrbRotRight" data-radial-action="rot-right" title="Girar Câmera Direita (E)">
            <span class="radial-orb-icon">⟳</span>
          </button>
        </div>
      `;
      host.appendChild(root);
    }
    this._boundRoot = root;

    this._bindDOMListeners();
    this.syncToolDisplay(this.currentTool);
    return this;
  }

  /**
   * Conecta os eventos com isolamento estrito (stopPropagation) para nunca vazar cliques para o Canvas
   */
  _bindDOMListeners() {
    if (!this._boundRoot || !this._boundTriggerBtn) return;

    const swallowPointer = (e) => {
      e.stopPropagation();
    };

    const onTriggerClick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (this.isOpenState) {
        this.close();
        return;
      }
      const host = document.getElementById("canvasEmbrulho") || document.body;
      const rect = host.getBoundingClientRect();
      // Abre centralizado de forma ergonômica próximo ao quadrante direito ou centro da tela
      const targetX = Math.min(Math.max(rect.width * 0.5, RADIAL_SAFE_MARGIN_PX), rect.width - RADIAL_SAFE_MARGIN_PX);
      const targetY = Math.min(Math.max(rect.height * 0.52, RADIAL_SAFE_MARGIN_PX), rect.height - RADIAL_SAFE_MARGIN_PX);
      this.openAt(rect.left + targetX, rect.top + targetY, {
        gx: -1,
        gy: -1,
        hasScenarioItem: false,
        objetoNome: "DOMÍNIO DO VAZIO"
      });
    };

    this._boundTriggerBtn.addEventListener("pointerdown", swallowPointer);
    this._boundTriggerBtn.addEventListener("pointerup", swallowPointer);
    this._boundTriggerBtn.addEventListener("click", onTriggerClick);

    const onOverlayPointerDown = (e) => {
      e.stopPropagation();
      // Se tocou no fundo fora do disco, fecha o menu radial sem vazar o clique para o mapa
      if (e.target === this._boundRoot) {
        e.preventDefault();
        this.close();
      }
    };

    this._boundRoot.addEventListener("pointerdown", onOverlayPointerDown);
    this._boundRoot.addEventListener("pointerup", swallowPointer);
    this._boundRoot.addEventListener("click", swallowPointer);

    const buttons = this._boundRoot.querySelectorAll("[data-radial-action]");
    buttons.forEach((btn) => {
      const handler = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const action = btn.getAttribute("data-radial-action");
        this.executeAction(action);
      };
      btn.addEventListener("click", handler);
      this._cleanupFns.push(() => btn.removeEventListener("click", handler));
    });

    this._cleanupFns.push(() => {
      if (this._boundTriggerBtn) {
        this._boundTriggerBtn.removeEventListener("pointerdown", swallowPointer);
        this._boundTriggerBtn.removeEventListener("pointerup", swallowPointer);
        this._boundTriggerBtn.removeEventListener("click", onTriggerClick);
      }
      if (this._boundRoot) {
        this._boundRoot.removeEventListener("pointerdown", onOverlayPointerDown);
        this._boundRoot.removeEventListener("pointerup", swallowPointer);
        this._boundRoot.removeEventListener("click", swallowPointer);
      }
    });
  }

  /**
   * Registra a ferramenta ou seletor aplicado para que o Orbe Maior saiba alternar entre Mão e Último Seletor
   */
  recordAppliedSelector(tool, tileId = null, tileNome = null) {
    this.currentTool = tool || "cursor";
    if (tool && tool !== "cursor" && tool !== "mao") {
      this.lastAppliedSelector = {
        tool,
        tileId: tileId || this.lastAppliedSelector.tileId,
        tileNome: tileNome || this.lastAppliedSelector.tileNome || TOOL_LABELS[tool] || tool,
        icon: TOOL_ICONS[tool] || "🖌️"
      };
    }
    this.syncToolDisplay(this.currentTool);
  }

  /**
   * Atualiza visualmente o Orbe Maior e o Selo Discreto
   */
  syncToolDisplay(tool) {
    this.currentTool = tool || "cursor";
    const isHandMode = this.currentTool === "cursor" || this.currentTool === "mao";
    const mainIcon = isHandMode ? "✋" : (TOOL_ICONS[this.currentTool] || "🖌️");
    const badgeIcon = isHandMode ? (this.lastAppliedSelector.icon || "🖌️") : "✋";
    const labelTxt = isHandMode
      ? `Mão ⇄ ${this.lastAppliedSelector.tileNome ? this.lastAppliedSelector.tileNome.split(" ")[0] : "Pintar"}`
      : `${TOOL_LABELS[this.currentTool] || "Seletor"} ⇄ Mão`;

    if (typeof document !== "undefined") {
      const elTrig = document.getElementById("radialTriggerActiveIcon");
      if (elTrig) elTrig.textContent = mainIcon;

      const elPrimaryIcon = document.getElementById("radialPrimaryIcon");
      if (elPrimaryIcon) elPrimaryIcon.textContent = mainIcon;

      const elBadge = document.getElementById("radialPrimaryBadge");
      if (elBadge) elBadge.textContent = badgeIcon;

      const elLabel = document.getElementById("radialPrimaryLabel");
      if (elLabel) elLabel.textContent = labelTxt;

      const orbPrimary = document.getElementById("radialOrbPrimary");
      if (orbPrimary) {
        orbPrimary.classList.toggle("modo-seletor-ativo", !isHandMode);
      }
    }
  }

  /**
   * Inicia contagem de Long-Press (Segurar num item do cenário)
   */
  startLongPress(clientX, clientY, contextResolver, onTriggered = null) {
    this.cancelLongPress();
    this._longPressStartPos = { x: clientX, y: clientY };
    this._longPressTriggered = false;

    this._longPressTimer = setTimeout(() => {
      this._longPressTimer = null;
      const ctx = typeof contextResolver === "function" ? contextResolver() : (contextResolver || {});
      // Abre quando segurou sobre um item do cenário (ou quando requerido)
      if (ctx && ctx.hasScenarioItem) {
        this._longPressTriggered = true;
        this.openAt(clientX, clientY, ctx);
        if (typeof onTriggered === "function") onTriggered(ctx);
      }
    }, LONG_PRESS_DURATION_MS);
  }

  /**
   * Cancela o Long-Press caso o usuário mova o dedo (Pan) ou inicie Pinça (2 dedos)
   */
  cancelLongPress() {
    if (this._longPressTimer) {
      clearTimeout(this._longPressTimer);
      this._longPressTimer = null;
    }
  }

  wasLongPressTriggered() {
    return this._longPressTriggered;
  }

  resetLongPressFlag() {
    this._longPressTriggered = false;
  }

  isOpen() {
    return this.isOpenState;
  }

  /**
   * Abre o Disco Radial Glassmórfico nas coordenadas de toque (ajustadas às margens seguras da viewport)
   */
  openAt(clientX, clientY, context = {}) {
    this.contextData = {
      gx: context.gx ?? -1,
      gy: context.gy ?? -1,
      rootGx: context.rootGx ?? context.gx ?? -1,
      rootGy: context.rootGy ?? context.gy ?? -1,
      objetoId: context.objetoId || null,
      objetoNome: context.objetoNome || null,
      hasScenarioItem: Boolean(context.hasScenarioItem)
    };

    this.isOpenState = true;

    if (typeof navigator !== "undefined" && navigator.vibrate) {
      navigator.vibrate(25);
    }

    if (typeof document !== "undefined" && this._boundRoot) {
      const host = document.getElementById("canvasEmbrulho") || document.body;
      const rect = host.getBoundingClientRect();

      const relX = clientX - rect.left;
      const relY = clientY - rect.top;

      const clampedX = Math.min(
        Math.max(relX, RADIAL_SAFE_MARGIN_PX),
        Math.max(RADIAL_SAFE_MARGIN_PX, rect.width - RADIAL_SAFE_MARGIN_PX)
      );
      const clampedY = Math.min(
        Math.max(relY, RADIAL_SAFE_MARGIN_PX),
        Math.max(RADIAL_SAFE_MARGIN_PX, rect.height - RADIAL_SAFE_MARGIN_PX)
      );

      this.anchorScreen = { x: clampedX, y: clampedY };

      const disc = document.getElementById("radialGlassDisc");
      if (disc) {
        disc.style.left = `${clampedX}px`;
        disc.style.top = `${clampedY}px`;
      }

      const pill = document.getElementById("radialContextPill");
      if (pill) {
        if (this.contextData.hasScenarioItem && this.contextData.objetoNome) {
          pill.textContent = `✦ ${this.contextData.objetoNome.toUpperCase()} (${this.contextData.rootGx}, ${this.contextData.rootGy})`;
        } else {
          pill.textContent = "DOMÍNIO DO VAZIO · COMANDO RADIAL";
        }
      }

      this._boundRoot.classList.add("aberto");
      this._boundRoot.setAttribute("aria-hidden", "false");
      if (this._boundTriggerBtn) {
        this._boundTriggerBtn.classList.add("ativo");
      }
    }

    return this.contextData;
  }

  /**
   * Fecha o Disco Radial Glassmórfico
   */
  close() {
    this.cancelLongPress();
    this.isOpenState = false;
    if (typeof document !== "undefined") {
      if (this._boundRoot) {
        this._boundRoot.classList.remove("aberto");
        this._boundRoot.setAttribute("aria-hidden", "true");
      }
      if (this._boundTriggerBtn) {
        this._boundTriggerBtn.classList.remove("ativo");
      }
    }
  }

  /**
   * Executa a ação do Orbe clicado no Disco Radial e fecha o menu (exceto rotação contínua)
   */
  executeAction(action) {
    if (typeof navigator !== "undefined" && navigator.vibrate) {
      navigator.vibrate(18);
    }

    switch (action) {
      case "primary": {
        // Alterna entre a Mão Soberana (cursor) e o Último Seletor Aplicado (pintar/apagar/etc.)
        const isHand = this.currentTool === "cursor" || this.currentTool === "mao";
        const nextTool = isHand ? (this.lastAppliedSelector.tool || "pintar") : "cursor";
        this.syncToolDisplay(nextTool);
        this.close();
        if (typeof this.callbacks.onSelectPrimaryTool === "function") {
          this.callbacks.onSelectPrimaryTool(nextTool, this.lastAppliedSelector.tileId);
        }
        break;
      }
      case "ordens": {
        this.close();
        if (typeof this.callbacks.onOpenOrdens === "function") {
          this.callbacks.onOpenOrdens(this.contextData);
        }
        break;
      }
      case "criaturas": {
        this.close();
        if (typeof this.callbacks.onOpenCriaturas === "function") {
          this.callbacks.onOpenCriaturas(this.contextData);
        }
        break;
      }
      case "coracao": {
        this.close();
        if (typeof this.callbacks.onOpenCoracao === "function") {
          this.callbacks.onOpenCoracao(this.contextData);
        }
        break;
      }
      case "centro": {
        const ctx = { ...this.contextData };
        this.close();
        if (typeof this.callbacks.onCenterCamera === "function") {
          this.callbacks.onCenterCamera(ctx);
        }
        break;
      }
      case "ferramentas": {
        this.close();
        if (typeof this.callbacks.onOpenFerramentas === "function") {
          this.callbacks.onOpenFerramentas(this.contextData);
        }
        break;
      }
      case "rot-left": {
        // Mantém o disco aberto ou gira suavemente a câmera 3D
        if (typeof this.callbacks.onRotateLeft === "function") {
          this.callbacks.onRotateLeft();
        }
        break;
      }
      case "rot-right": {
        if (typeof this.callbacks.onRotateRight === "function") {
          this.callbacks.onRotateRight();
        }
        break;
      }
      default:
        this.close();
        break;
    }
  }

  /**
   * Remove todos os listeners para evitar vazamento de memória (Protocolo do Arquiteto do Vazio)
   */
  destroy() {
    this.cancelLongPress();
    while (this._cleanupFns.length > 0) {
      const fn = this._cleanupFns.pop();
      try {
        fn();
      } catch (_) {}
    }
  }
}

export const RadialTouchMenu = new RadialTouchMenuController();

if (EngineRegistry && typeof EngineRegistry.register === "function") {
  EngineRegistry.register("RadialTouchMenu", RadialTouchMenu);
  EngineRegistry.register("radialTouchMenu", RadialTouchMenu);
}
