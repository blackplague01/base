/**
 * SPLASH SCREEN & PROJECT MANAGER LAUNCHER · O ARQUITETO DO VAZIO
 * Hub de Inicialização & Gerenciador Soberano de Projetos (Estilo Godot Project Manager & Blender Splash).
 * Prepara o carregamento seguro do pipeline, shaders e manifesto antes de ingressar no espaço 3D.
 */

export class SplashScreenUI {
  /**
   * @param {Object} options
   * @param {import('../core/ProjectGovernance.js').ProjectGovernanceManager} options.governance
   * @param {Function} options.onSelectProject
   */
  constructor({ governance, onSelectProject }) {
    this.governance = governance;
    this.onSelectProject = onSelectProject;

    this.container = null;
    this._listeners = [];

    this._createDOM();
  }

  _createDOM() {
    const existing = document.getElementById('boneSplashScreenModal');
    if (existing) existing.remove();

    this.container = document.createElement('div');
    this.container.id = 'boneSplashScreenModal';
    this.container.className = 'bone-splash-backdrop';
    this.container.style.display = 'none';

    this.container.innerHTML = `
      <div class="bone-splash-dialog" role="dialog" aria-modal="true">
        <!-- CABEÇALHO MÍSTICO DO HUB -->
        <header class="bone-splash-header">
          <div class="splash-brand">
            <span class="splash-logo">🦴</span>
            <div>
              <h1 class="splash-title">BONE · VOID ENGINE HUB</h1>
              <p class="splash-tagline">O Arquivo Visceral & Forja de Modelos 3D (v3.2 · Estilo Godot & Blender)</p>
            </div>
          </div>
          <button class="bone-splash-close" id="btnSplashClose" title="Fechar e Entrar no Workspace (ESC)">✕</button>
        </header>

        <!-- SELEÇÃO DE PROJETOS SOBERANOS -->
        <main class="bone-splash-body">
          <div class="splash-intro-text">
            Selecione o Projeto Soberano para carregar o Workspace & Pipeline:
          </div>

          <div class="splash-projects-grid">
            <!-- CARD 1: NECRO VOID -->
            <div class="splash-project-card" data-project="necro" id="cardProjectNecro">
              <div class="card-badge-top">ATOS I & II · ISOMÉTRICO 2:1</div>
              <div class="card-header">
                <span class="card-icon">🏛️</span>
                <div>
                  <h3 class="card-title">Necro Void</h3>
                  <span class="card-subtitle">Colony & Necromancy Sim RPG</span>
                </div>
              </div>
              <p class="card-desc">
                Universo procedural abissal, floresta negra, abóbadas do talho e economia visceral.
                Comporta os 23 slots canônicos do Ato I e exportação direta para Godot 4.3+.
              </p>
              <div class="card-meta">
                <span><strong>23</strong> Slots Canônicos</span>
                <span>•</span>
                <span><strong>3</strong> Atos / Biomas</span>
                <span>•</span>
                <span><strong>Three.js / Godot</strong></span>
              </div>
              <button class="splash-open-btn primary" data-project="necro">
                ⚡ ABRIR NECRO VOID
              </button>
            </div>

            <!-- CARD 2: DUNGEON VOID -->
            <div class="splash-project-card" data-project="dungeon" id="cardProjectDungeon">
              <div class="card-badge-top red">ESTRATOS I & II · GRADE 200x200</div>
              <div class="card-header">
                <span class="card-icon">🗝️</span>
                <div>
                  <h3 class="card-title">Dungeon Void</h3>
                  <span class="card-subtitle">Gothic Dungeon Builder & Crawler</span>
                </div>
              </div>
              <p class="card-desc">
                Câmaras góticas de clausura, quinas em L euclidianas, colunatas abobadadas e
                dispositivos de evisceração. Métrica cúbica 200x200 (2.0m) e mapas persistentes.
              </p>
              <div class="card-meta">
                <span><strong>16</strong> Peças Modulares</span>
                <span>•</span>
                <span><strong>2</strong> Estratos Ativos</span>
                <span>•</span>
                <span><strong>Godot .TSCN</strong></span>
              </div>
              <button class="splash-open-btn secondary" data-project="dungeon">
                ⚡ ABRIR DUNGEON VOID
              </button>
            </div>

            <!-- CARD 3: CÓLERA / MALICE -->
            <div class="splash-project-card" data-project="dark" id="cardProjectDark">
              <div class="card-badge-top" style="background: rgba(220, 38, 38, 0.25); color: #ef4444; border-color: rgba(220, 38, 38, 0.4);">SETOR 01 · NOIR BRUTALISTA 90s</div>
              <div class="card-header">
                <span class="card-icon">🩸</span>
                <div>
                  <h3 class="card-title">Cólera / Malice</h3>
                  <span class="card-subtitle">Survival Horror Isométrico & Twin-Stick</span>
                </div>
              </div>
              <p class="card-desc">
                Nihilismo urbano dos anos 90, asfalto, barricadas brutalistas e infectados silenciosos no escuro.
                Mecânica de BPM cardíaco, anel diegético de ruído e visão volumétrica de lanterna.
              </p>
              <div class="card-meta">
                <span><strong>Setor 01</strong> Quarentena</span>
                <span>•</span>
                <span><strong>Twin-Stick</strong> 2:1</span>
                <span>•</span>
                <span><strong>Three.js / Godot</strong></span>
              </div>
              <button class="splash-open-btn secondary" data-project="dark" style="border-color: #dc2626; color: #f87171;">
                ⚡ ABRIR CÓLERA / MALICE
              </button>
            </div>
          </div>

          <!-- STATUS & PROGRESSO DO PIPELINE -->
          <div class="splash-pipeline-box">
            <div class="pipeline-header">
              <span class="pipeline-status-text" id="splashPipelineStatus">✓ Pipeline Conectado: Pronto para inicialização</span>
              <span class="pipeline-pct" id="splashPipelinePct">100%</span>
            </div>
            <div class="pipeline-progress-bar">
              <div class="pipeline-progress-fill" id="splashPipelineFill" style="width: 100%;"></div>
            </div>
            <div class="pipeline-telemetry">
              <span>Servidor Macbunto: <strong id="splashServerStatus" style="color: #4ade80;">ONLINE (192.168.15.42:8080)</strong></span>
              <span>•</span>
              <span>Modo Ativo: <strong id="splashActiveGovernance">NECRO</strong></span>
            </div>
          </div>
        </main>

        <!-- RODAPÉ -->
        <footer class="bone-splash-footer">
          <label class="splash-checkbox-label">
            <input type="checkbox" id="chkSplashDontShowAgain" />
            <span>Abrir automaticamente o último projeto na inicialização</span>
          </label>
          <div class="splash-footer-shortcuts">
            <span>Dica: Alterne de projeto a qualquer momento via <code>Projeto > Alternar...</code></span>
          </div>
        </footer>
      </div>
    `;

    document.body.appendChild(this.container);
    this._bindEvents();
  }

  _bindEvents() {
    const btnClose = this.container.querySelector('#btnSplashClose');
    const handleClose = () => this.close();
    btnClose?.addEventListener('click', handleClose);
    this._listeners.push({ el: btnClose, ev: 'click', fn: handleClose });

    // Botões e Cards de seleção de projeto
    const cards = this.container.querySelectorAll('.splash-project-card');
    cards.forEach(card => {
      const projId = card.dataset.project;
      const fn = () => this._chooseProject(projId);
      card.addEventListener('click', (e) => {
        // Se clicou no botão ou no corpo do card
        fn();
      });
      this._listeners.push({ el: card, ev: 'click', fn });
    });

    const openBtns = this.container.querySelectorAll('.splash-open-btn');
    openBtns.forEach(btn => {
      const projId = btn.dataset.project;
      const fn = (e) => {
        e.stopPropagation();
        this._chooseProject(projId);
      };
      btn.addEventListener('click', fn);
      this._listeners.push({ el: btn, ev: 'click', fn });
    });

    // Checkbox de lembrar
    const chk = this.container.querySelector('#chkSplashDontShowAgain');
    if (chk) {
      chk.checked = localStorage.getItem('bone_skip_splash') === 'true';
      chk.addEventListener('change', () => {
        localStorage.setItem('bone_skip_splash', chk.checked ? 'true' : 'false');
      });
    }

    // Fechar ao clicar no backdrop ou ESC
    const handleBackdrop = (e) => {
      if (e.target === this.container) this.close();
    };
    this.container.addEventListener('click', handleBackdrop);
    this._listeners.push({ el: this.container, ev: 'click', fn: handleBackdrop });

    const handleKeydown = (e) => {
      if (this.isOpen() && e.key === 'Escape') {
        this.close();
      }
    };
    window.addEventListener('keydown', handleKeydown);
    this._listeners.push({ el: window, ev: 'keydown', fn: handleKeydown });
  }

  _chooseProject(projectId) {
    if (typeof this.onSelectProject === 'function') {
      this.onSelectProject(projectId);
    }
    this.close();
  }

  open() {
    const currProj = this.governance?.currentProjectId || 'necro';
    const activeLabel = document.getElementById('splashActiveGovernance');
    if (activeLabel) activeLabel.textContent = currProj.toUpperCase();

    // Destaque visual no card ativo
    const cards = this.container.querySelectorAll('.splash-project-card');
    cards.forEach(c => {
      c.classList.toggle('active-project', c.dataset.project === currProj);
    });

    this.container.style.display = 'flex';
  }

  close() {
    this.container.style.display = 'none';
  }

  isOpen() {
    return this.container && this.container.style.display === 'flex';
  }

  updatePipelineProgress(pct, message) {
    const fill = document.getElementById('splashPipelineFill');
    const text = document.getElementById('splashPipelineStatus');
    const pVal = document.getElementById('splashPipelinePct');
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));

    if (fill) fill.style.width = `${clamped}%`;
    if (pVal) pVal.textContent = `${clamped}%`;
    if (text && message) text.textContent = message;
  }

  destroy() {
    this._listeners.forEach(({ el, ev, fn }) => {
      el?.removeEventListener(ev, fn);
    });
    this._listeners = [];
    this.container?.remove();
    this.container = null;
  }
}
