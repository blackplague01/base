/**
 * VOID_OS NotificationHub
 * Motor Soberano de Notificações, Toasts Góticos e Feedback Audiovisual.
 * Orquestra toasts no DOM (z-index 10000), haptics e chamadas procedurais do SoundSystem.
 * Protocolo do Arquiteto do Vazio.
 */

import { SoundSystem } from "./SoundSystem.js";
import { EngineRegistry } from "./EngineRegistry.js";

class NotificationHubClass {
  constructor() {
    this.container = null;
    this.maxToasts = 3;
    this.toastsAtivos = [];
    this.ultimoSomRecurso = 0;
  }

  /**
   * Garante a existência do container soberano de toasts no DOM
   */
  garantirContainer() {
    if (typeof document === "undefined") return null;
    if (this.container && document.body.contains(this.container)) {
      return this.container;
    }

    let el = document.getElementById("gothicToastContainer");
    if (!el) {
      el = document.createElement("div");
      el.id = "gothicToastContainer";
      el.className = "gothic-toast-container";
      document.body.appendChild(el);
    }
    this.container = el;
    return this.container;
  }

  /**
   * Dispara um toast gótico estruturado na tela
   * @param {Object} opcoes
   * @param {'sucesso'|'erro'|'aviso'|'marco'|'info'} opcoes.tipo
   * @param {string} opcoes.mensagem
   * @param {string} [opcoes.titulo]
   * @param {number} [opcoes.duracao]
   * @param {boolean} [opcoes.tocarSom]
   */
  notificar({
    tipo = "info",
    mensagem = "",
    titulo = null,
    duracao = 3800,
    tocarSom = true
  } = {}) {
    if (!mensagem) return;
    const container = this.garantirContainer();
    if (!container) return;

    // Despacha haptic feedback se disponível no navegador mobile
    if (typeof navigator !== "undefined" && navigator.vibrate) {
      if (tipo === "erro") {
        navigator.vibrate([40, 50, 40]);
      } else if (tipo === "marco") {
        navigator.vibrate([50, 40, 100]);
      } else if (tipo === "sucesso") {
        navigator.vibrate([25, 40]);
      }
    }

    // Gerencia som conforme o tipo
    if (tocarSom && SoundSystem) {
      SoundSystem.iniciar();
      if (tipo === "erro" || tipo === "aviso") {
        SoundSystem.playDenied();
      } else if (tipo === "marco") {
        SoundSystem.playMilestoneUnlock();
      } else if (tipo === "sucesso") {
        SoundSystem.playClick();
      }
    }

    // Configuração de ícones e títulos padrão góticos
    const CONFIG_TIPO = {
      sucesso: {
        icone: "✨",
        tituloPadrao: "Conquista do Domínio",
        classe: "toast-sucesso"
      },
      erro: {
        icone: "⚠️",
        tituloPadrao: "Vontade Impedida",
        classe: "toast-erro"
      },
      aviso: {
        icone: "💀",
        tituloPadrao: "Alerta do Vazio",
        classe: "toast-aviso"
      },
      marco: {
        icone: "🔮",
        tituloPadrao: "Marco Rúnico Atingido",
        classe: "toast-marco"
      },
      info: {
        icone: "📜",
        tituloPadrao: "Registro Canônico",
        classe: "toast-info"
      }
    };

    const cfg = CONFIG_TIPO[tipo] || CONFIG_TIPO.info;
    const tituloFinal = titulo || cfg.tituloPadrao;

    // Remove o toast mais antigo se atingir o teto de 3
    if (this.toastsAtivos.length >= this.maxToasts) {
      const maisAntigo = this.toastsAtivos.shift();
      if (maisAntigo && maisAntigo.el) {
        this.removerToast(maisAntigo.el);
      }
    }

    // Cria o elemento visual do toast
    const toastEl = document.createElement("div");
    toastEl.className = `gothic-toast ${cfg.classe}`;
    toastEl.setAttribute("role", "alert");

    toastEl.innerHTML = `
      <div class="toast-glifo">${cfg.icone}</div>
      <div class="toast-corpo">
        <div class="toast-titulo">${tituloFinal}</div>
        <div class="toast-mensagem">${mensagem}</div>
      </div>
      <div class="toast-barra-tempo" style="animation-duration: ${duracao}ms;"></div>
    `;

    container.appendChild(toastEl);
    const toastObj = { el: toastEl, timeout: null };
    this.toastsAtivos.push(toastObj);

    // Timeout para fechamento automático suave
    toastObj.timeout = setTimeout(() => {
      this.removerToast(toastEl);
    }, duracao);
  }

  /**
   * Remove o toast com animação de desvanecimento
   */
  removerToast(toastEl) {
    if (!toastEl) return;
    toastEl.classList.add("saindo");
    this.toastsAtivos = this.toastsAtivos.filter(t => t.el !== toastEl);

    setTimeout(() => {
      if (toastEl && toastEl.parentNode) {
        toastEl.parentNode.removeChild(toastEl);
      }
    }, 280);
  }

  // Atalhos canônicos
  sucesso(mensagem, titulo = "✨ Conquista do Domínio", duracao = 3800) {
    this.notificar({ tipo: "sucesso", mensagem, titulo, duracao });
  }

  erro(mensagem, titulo = "⚠️ Vontade Impedida", duracao = 4200) {
    this.notificar({ tipo: "erro", mensagem, titulo, duracao });
  }

  aviso(mensagem, titulo = "💀 Alerta do Vazio", duracao = 4200) {
    this.notificar({ tipo: "aviso", mensagem, titulo, duracao });
  }

  marco(mensagem, titulo = "🔮 Marco Rúnico Atingido", duracao = 5200) {
    this.notificar({ tipo: "marco", mensagem, titulo, duracao });
  }

  info(mensagem, titulo = "📜 Registro Canônico", duracao = 3200) {
    this.notificar({ tipo: "info", mensagem, titulo, duracao });
  }

  /**
   * Feedback sonoro e visual para ganho de recurso (com throttle de áudio para evitar clipping)
   */
  notificarGanhoRecurso(recursoNome, qtd, icone = "🪵", gx = null, gy = null) {
    const agora = performance.now();
    if (agora - this.ultimoSomRecurso > 100) {
      if (SoundSystem) SoundSystem.playResourceGain();
      this.ultimoSomRecurso = agora;
    }

    // Se ThreeMapEngine estiver ativo e tiver coordenadas, despacha spawn flutuante e pulsação mágica 3D
    const threeMap = (typeof EngineRegistry !== "undefined" && EngineRegistry.get("ThreeMap")) || (typeof window !== "undefined" ? window.ThreeMapEngine : null);
    if (threeMap && gx !== null && gy !== null) {
      if (typeof threeMap.spawnFloatingText === "function") {
        threeMap.spawnFloatingText(`+${qtd} ${icone}`, gx, gy, "#c9a227");
      }
      if (typeof threeMap.dispararNotificacaoVisual === "function") {
        threeMap.dispararNotificacaoVisual(gx, gy, "recurso");
      }
    }
  }

  /**
   * Aplica um efeito de tremor (shake) num botão ou card para acusar impedimento
   */
  tremerElemento(elementoOuId) {
    if (typeof document === "undefined") return;
    const el = typeof elementoOuId === "string" ? document.getElementById(elementoOuId) : elementoOuId;
    if (!el) return;

    el.classList.remove("gothic-shake");
    // Força reflow para reiniciar a animação
    void el.offsetWidth;
    el.classList.add("gothic-shake");
    setTimeout(() => {
      if (el) el.classList.remove("gothic-shake");
    }, 450);
  }
}

export const NotificationHub = new NotificationHubClass();
