/**
 * VOID_OS DebugSystem · O ARQUITETO DO VAZIO
 * Sistema Soberano de Inspeção e Telemetria em Tempo Real:
 * 1. Visualização 3D de Colisores Físicos e Navegabilidade da Grade (Sólido, Livre, Via e Água).
 * 2. Visualização das Bounding Boxes Reais dos Modelos FBX.
 * 3. Telemetria e Rastreamento Visual dos NPCs (Vetores de Trajetória A*, Estados FSM, Alvos).
 * 4. Painel DOM Dinâmico com Inspetor de Célula e Tabela de Colonos da Legião.
 */

import { GRID_SIZE, ehCelulaCaminhavel, ehViaPreferencial } from "./WorldSystem.js";
import { ThreeMapEngine } from "./ThreeMapEngine.js";
import { VoidParticleEngine3D, runParticleBenchmark } from "./ThreeParticleShaderSystem.js";

class DebugSystemClass {
  constructor() {
    this.ativo = false;
    this.mostrarColisores = true;
    this.mostrarBoundingBoxes = true;
    this.mostrarTrajetoriasNPC = true;
    this.mostrarMarcadoresAlvo = true;
    this.npcAutomacaoPausada = false;

    // Elementos da Interface DOM
    this.painelEl = null;
    this.abaAtiva = "colisores"; // "colisores", "npcs", "controles"

    // Recursos Three.js para Overlays de Debug
    this.colisoresGroup = null;
    this.npcsDebugGroup = null;
    this.boundingBoxesGroup = null;

    // Materiais e Geometrias Reutilizáveis
    this._matSolido = null;
    this._matAgua = null;
    this._matVia = null;
    this._matBordaLivre = null;
    this._matBoundingBox = null;
    this._geomCelula = null;
    this._geomBorda = null;

    // Cache e Throttling de Atualização DOM (5x por segundo para máxima performance)
    this._ultimoUpdateDOM = 0;
    this._domUpdateInterval = 180; // ms

    // NPC Rastreado pela Câmera
    this.npcSeguidoId = null;
  }

  /**
   * Inicializa o sistema de debug, liga listeners de teclado e monta grupos 3D
   */
  init(ThreeEngineInstance = ThreeMapEngine) {
    if (typeof document === "undefined") return;

    // 1. Cria grupos específicos dentro do debugGroup do ThreeMapEngine
    if (ThreeEngineInstance && ThreeEngineInstance.debugGroup) {
      this.colisoresGroup = new THREE.Group();
      this.npcsDebugGroup = new THREE.Group();
      this.boundingBoxesGroup = new THREE.Group();

      ThreeEngineInstance.debugGroup.add(this.colisoresGroup);
      ThreeEngineInstance.debugGroup.add(this.npcsDebugGroup);
      ThreeEngineInstance.debugGroup.add(this.boundingBoxesGroup);
      ThreeEngineInstance.debugGroup.visible = false;
    }

    // 2. Prepara materiais e geometrias reutilizáveis de debug
    this._initMateriais();

    // 3. Captura ou cria o painel DOM de debug
    this.painelEl = document.getElementById("painelDebugSoberano");
    this._bindEventosDOM();

    // 4. Atalhos de Teclado Canônicos: F3 ou Tecla D
    window.addEventListener("keydown", (e) => {
      if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
      if (e.key === "F3" || (e.key === "d" || e.key === "D") && !e.ctrlKey && !e.altKey && !e.shiftKey) {
        e.preventDefault();
        this.toggle();
      }
    });

    console.log("[DebugSystem] Nexus de Debug do Domínio inicializado (F3 / Tecla D).");
  }

  /**
   * Prepara os materiais com profundidade e blending para sobreposições de debug no Three.js
   */
  _initMateriais() {
    if (typeof THREE === "undefined") return;

    const s = 20; // TILE_SIZE padrão
    this._geomCelula = new THREE.BoxGeometry(s * 0.96, 6, s * 0.96);
    this._geomBorda = new THREE.EdgesGeometry(this._geomCelula);

    // Vermelho translúcido para Colisores Sólidos (edifícios, montanhas, árvores)
    this._matSolido = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.32,
      depthWrite: false
    });

    // Púrpura para Água / Abismo
    this._matAgua = new THREE.MeshBasicMaterial({
      color: 0x8b5cf6,
      transparent: true,
      opacity: 0.28,
      depthWrite: false
    });

    // Ciano para Vias Rápidas (pontes, pedras, estradas)
    this._matVia = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.25,
      depthWrite: false
    });

    // Linha aramada vermelha para bordas de colisão
    this._matBordaSolido = new THREE.LineBasicMaterial({
      color: 0xff4d4d,
      linewidth: 2,
      transparent: true,
      opacity: 0.85
    });

    // Linha aramada ciano para bordas de vias
    this._matBordaVia = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      linewidth: 1.5,
      transparent: true,
      opacity: 0.75
    });

    // Bounding Box Amarelo Ouro para Malhas FBX
    this._matBoundingBox = new THREE.LineBasicMaterial({
      color: 0xfbbf24,
      linewidth: 1.5,
      transparent: true,
      opacity: 0.8
    });
  }

  /**
   * Liga botões, abas e checkboxes do painel DOM
   */
  _bindEventosDOM() {
    // Botão de fechar
    const btnFechar = document.getElementById("btnFecharDebug");
    if (btnFechar) btnFechar.onclick = () => this.desativar();

    // Botões de alternância de abas
    document.querySelectorAll(".debug-tab-btn").forEach((btn) => {
      btn.onclick = () => {
        document.querySelectorAll(".debug-tab-btn").forEach((b) => b.classList.remove("ativa"));
        document.querySelectorAll(".debug-aba-painel").forEach((p) => p.classList.remove("ativa"));
        btn.classList.add("ativa");
        this.abaAtiva = btn.dataset.dtab;
        const painel = document.getElementById(`debugAba_${this.abaAtiva}`);
        if (painel) painel.classList.add("ativa");
      };
    });

    // Checkboxes de Controle
    const chkColisores = document.getElementById("chkDebugColisores");
    if (chkColisores) {
      chkColisores.checked = this.mostrarColisores;
      chkColisores.onchange = (e) => {
        this.mostrarColisores = e.target.checked;
        if (this.colisoresGroup) this.colisoresGroup.visible = this.mostrarColisores;
        ThreeMapEngine.markDirty(300);
      };
    }

    const chkBBoxes = document.getElementById("chkDebugBoundingBoxes");
    if (chkBBoxes) {
      chkBBoxes.checked = this.mostrarBoundingBoxes;
      chkBBoxes.onchange = (e) => {
        this.mostrarBoundingBoxes = e.target.checked;
        if (this.boundingBoxesGroup) this.boundingBoxesGroup.visible = this.mostrarBoundingBoxes;
        ThreeMapEngine.markDirty(300);
      };
    }

    const chkNPCs = document.getElementById("chkDebugNPCs");
    if (chkNPCs) {
      chkNPCs.checked = this.mostrarTrajetoriasNPC;
      chkNPCs.onchange = (e) => {
        this.mostrarTrajetoriasNPC = e.target.checked;
        if (this.npcsDebugGroup) this.npcsDebugGroup.visible = this.mostrarTrajetoriasNPC;
        ThreeMapEngine.markDirty(300);
      };
    }

    const chkAlvos = document.getElementById("chkDebugAlvos");
    if (chkAlvos) {
      chkAlvos.checked = this.mostrarMarcadoresAlvo;
      chkAlvos.onchange = (e) => {
        this.mostrarMarcadoresAlvo = e.target.checked;
        ThreeMapEngine.markDirty(300);
      };
    }

    const chkParticulas = document.getElementById("chkDebugParticulasShader");
    if (chkParticulas) {
      chkParticulas.onchange = (e) => {
        if (VoidParticleEngine3D.group) {
          VoidParticleEngine3D.group.visible = e.target.checked;
        }
        ThreeMapEngine.markDirty(300);
      };
    }

    const btnToggleVortex = document.getElementById("btnDebugToggleVortex5000");
    if (btnToggleVortex) {
      btnToggleVortex.onclick = () => {
        const ativo = VoidParticleEngine3D.toggleBenchmarkVortexInScene();
        btnToggleVortex.classList.toggle("ativo", ativo);
        btnToggleVortex.textContent = ativo ? "🌀 Remover Vórtice 5000" : "🌀 Vórtice 5000 (Cena)";
        ThreeMapEngine.markDirty(2000);
      };
    }

    const btnRunBench = document.getElementById("btnDebugRunBenchmark");
    if (btnRunBench) {
      btnRunBench.onclick = async () => {
        const box = document.getElementById("dbgBenchmarkResultadoBox");
        btnRunBench.disabled = true;
        btnRunBench.textContent = "⏳ Medindo 300f...";
        if (box) box.textContent = "Iniciando Warmup (60 frames) + Medição (300 frames) com 5000 partículas...";
        try {
          await runParticleBenchmark({
            scene: ThreeMapEngine.scene,
            renderer: ThreeMapEngine.renderer,
            camera: ThreeMapEngine.camera,
            onProgress: (prog) => {
              if (box && prog.metrics) {
                const m = prog.metrics;
                box.innerHTML = `Progresso: <strong>${prog.framesCompleted}/${prog.totalFrames}</strong> · FPS: <strong>${m.fps.toFixed(1)}</strong> · Update avg/p95: <strong>${m.avgUpdateTime.toFixed(2)}ms / ${m.p95UpdateTime.toFixed(2)}ms</strong>`;
              }
            },
            onResult: (res) => {
              VoidParticleEngine3D.lastBenchmarkMetrics = res.metrics;
              if (box && res.metrics) {
                const m = res.metrics;
                box.innerHTML = `
                  <div style="color: #4ade80; font-weight: bold;">✓ Benchmark Concluído (5000 Partículas)</div>
                  <div>FPS: <strong style="color: #c9a227;">${m.fps.toFixed(1)}</strong> · Frame (avg/p95): <strong>${m.avgFrameTime.toFixed(2)}ms / ${m.p95FrameTime.toFixed(2)}ms</strong></div>
                  <div>Update (avg/p95): <strong>${m.avgUpdateTime.toFixed(2)}ms / ${m.p95UpdateTime.toFixed(2)}ms</strong> · Render: <strong>${m.avgRenderTime.toFixed(2)}ms</strong></div>
                `;
              }
            }
          });
        } finally {
          btnRunBench.disabled = false;
          btnRunBench.textContent = "⚡ Benchmark (300 Frames)";
        }
      };
    }

    // Botão de pausa de NPCs
    const btnPausarNPCs = document.getElementById("btnDebugPausarNPCs");
    if (btnPausarNPCs) {
      btnPausarNPCs.onclick = () => {
        this.npcAutomacaoPausada = !this.npcAutomacaoPausada;
        btnPausarNPCs.textContent = this.npcAutomacaoPausada ? "▶ Retomar Automação" : "⏸ Pausar Automação";
        btnPausarNPCs.classList.toggle("ativo", this.npcAutomacaoPausada);
      };
    }
  }

  /**
   * Alterna estado ativo do sistema de debug
   */
  toggle() {
    if (this.ativo) this.desativar();
    else this.ativar();
  }

  /**
   * Ativa a visualização de debug
   */
  ativar() {
    this.ativo = true;
    if (ThreeMapEngine.debugGroup) {
      ThreeMapEngine.debugGroup.visible = true;
    }
    if (this.painelEl) {
      this.painelEl.style.display = "flex";
      this.painelEl.classList.add("aberto");
    }
    const btnMapa = document.getElementById("btnMapaDebug");
    if (btnMapa) btnMapa.classList.add("ativo");
    const btnTopo = document.getElementById("btnTopoDebug");
    if (btnTopo) btnTopo.classList.add("ativo");

    ThreeMapEngine.markDirty(1200);
  }

  /**
   * Desativa a visualização de debug
   */
  desativar() {
    this.ativo = false;
    this.npcSeguidoId = null;
    if (ThreeMapEngine.debugGroup) {
      ThreeMapEngine.debugGroup.visible = false;
    }
    if (this.painelEl) {
      this.painelEl.style.display = "none";
      this.painelEl.classList.remove("aberto");
    }
    const btnMapa = document.getElementById("btnMapaDebug");
    if (btnMapa) btnMapa.classList.remove("ativo");
    const btnTopo = document.getElementById("btnTopoDebug");
    if (btnTopo) btnTopo.classList.remove("ativo");

    ThreeMapEngine.markDirty(400);
  }

  /**
   * Atualização contínua a cada frame da cena 3D e da telemetria DOM
   */
  update(dt, grid, criaturas, CATALOGO, GameState) {
    if (!this.ativo) return;

    // 1. Atualiza Overlays 3D no ThreeMapEngine
    this._reconstruirOverlays3D(grid, criaturas, CATALOGO);

    // 2. Se a câmera estiver perseguindo um NPC selecionado
    if (this.npcSeguidoId && criaturas) {
      const npcAlvo = criaturas.find((c) => c.id === this.npcSeguidoId);
      if (npcAlvo) {
        const offset = (GRID_SIZE - 1) / 2;
        const wx = (npcAlvo.x - offset) * ThreeMapEngine.TILE_SIZE;
        const wz = (npcAlvo.y - offset) * ThreeMapEngine.TILE_SIZE;
        ThreeMapEngine.targetCenter.x += (wx - ThreeMapEngine.targetCenter.x) * 0.12;
        ThreeMapEngine.targetCenter.z += (wz - ThreeMapEngine.targetCenter.z) * 0.12;
        ThreeMapEngine.markDirty(200);
      }
    }

    // 3. Atualização Periódica do Painel DOM (Throttled a cada 180ms)
    const agora = performance.now();
    if (agora - this._ultimoUpdateDOM > this._domUpdateInterval) {
      this._ultimoUpdateDOM = agora;
      this._atualizarPainelDOM(grid, criaturas, CATALOGO, GameState);
    }
  }

  /**
   * Reconstitui os gráficos 3D de colisores, vetores de movimento e bounding boxes
   */
  _reconstruirOverlays3D(grid, criaturas, CATALOGO) {
    if (!ThreeMapEngine || !ThreeMapEngine.isInitialized || !grid) return;

    // A. Reconstrução dos Colisores da Grade
    if (this.colisoresGroup && this.mostrarColisores) {
      this._limparGrupo(this.colisoresGroup);

      const offset = (GRID_SIZE - 1) / 2;
      const s = ThreeMapEngine.TILE_SIZE;

      for (let x = 0; x < GRID_SIZE; x++) {
        for (let y = 0; y < GRID_SIZE; y++) {
          const caminhavel = ehCelulaCaminhavel(x, y, grid);
          const via = ehViaPreferencial(x, y, grid);
          const cell = grid[x][y];
          const ehAgua = cell && cell.terreno && cell.terreno.startsWith("water");
          const temObjetoSolido = cell && cell.objeto && !caminhavel;

          const wx = (x - offset) * s;
          const wz = (y - offset) * s;

          if (temObjetoSolido) {
            // Colisor Sólido: Prisma vermelho com arame destacado
            const mesh = new THREE.Mesh(this._geomCelula, this._matSolido);
            const line = new THREE.LineSegments(this._geomBorda, this._matBordaSolido);
            mesh.position.set(wx, 3, wz);
            line.position.set(wx, 3, wz);
            this.colisoresGroup.add(mesh);
            this.colisoresGroup.add(line);
          } else if (ehAgua) {
            // Água: Prisma púrpura de contenção
            const mesh = new THREE.Mesh(this._geomCelula, this._matAgua);
            mesh.position.set(wx, 1.5, wz);
            this.colisoresGroup.add(mesh);
          } else if (via) {
            // Via Rápida: Marcador Ciano no solo
            const mesh = new THREE.Mesh(this._geomCelula, this._matVia);
            mesh.scale.set(1, 0.2, 1);
            mesh.position.set(wx, 0.6, wz);
            this.colisoresGroup.add(mesh);
          }
        }
      }
    }

    // B. Reconstrução dos Vetores de Automação dos NPCs
    if (this.npcsDebugGroup && this.mostrarTrajetoriasNPC && criaturas) {
      this._limparGrupo(this.npcsDebugGroup);

      const offset = (GRID_SIZE - 1) / 2;
      const s = ThreeMapEngine.TILE_SIZE;

      for (const cria of criaturas) {
        const sx = (cria.x - offset) * s;
        const sz = (cria.y - offset) * s;
        const tx = (cria.tx - offset) * s;
        const tz = (cria.ty - offset) * s;

        // Cor por estado da FSM
        let corLinha = 0xf59e0b; // amarelo âmbar (procurar)
        if (cria.estado === "coletando") corLinha = 0x10b981; // verde
        else if (cria.estado === "retornando") corLinha = 0x06b6d4; // azul ciano
        else if (cria.estado === "a_caminho") corLinha = 0xf97316; // laranja
        else if (cria.fomeEscassez > 10) corLinha = 0xef4444; // alerta de fome

        // Linha 3D de trajetória da criatura até seu ponto de destino
        const pontos = [new THREE.Vector3(sx, 1.2, sz), new THREE.Vector3(tx, 1.2, tz)];
        const geomLinha = new THREE.BufferGeometry().setFromPoints(pontos);
        const matLinha = new THREE.LineBasicMaterial({
          color: corLinha,
          linewidth: 2,
          transparent: true,
          opacity: 0.88
        });
        const line = new THREE.Line(geomLinha, matLinha);
        this.npcsDebugGroup.add(line);

        // Marcador no solo sob o destino final
        if (this.mostrarMarcadoresAlvo) {
          const ringGeom = new THREE.RingGeometry(2.5, 3.4, 16);
          ringGeom.rotateX(-Math.PI / 2);
          const ringMat = new THREE.MeshBasicMaterial({
            color: corLinha,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.75,
            depthWrite: false
          });
          const ringMesh = new THREE.Mesh(ringGeom, ringMat);
          ringMesh.position.set(tx, 0.4, tz);
          this.npcsDebugGroup.add(ringMesh);
        }
      }
    }

    // C. Bounding Boxes Reais dos Modelos FBX em Relação à Célula
    if (this.boundingBoxesGroup && this.mostrarBoundingBoxes && ThreeMapEngine.edificioMeshes) {
      this._limparGrupo(this.boundingBoxesGroup);

      ThreeMapEngine.edificioMeshes.forEach((mesh) => {
        if (!mesh) return;
        const box = new THREE.Box3().setFromObject(mesh);
        if (!box.isEmpty()) {
          const helper = new THREE.Box3Helper(box, 0xfbbf24);
          this.boundingBoxesGroup.add(helper);
        }
      });
    }

    ThreeMapEngine.markDirty(300);
  }

  /**
   * Limpa recursivamente os objetos e geometrias temporárias de um grupo Three.js
   */
  _limparGrupo(grupo) {
    while (grupo.children.length > 0) {
      const obj = grupo.children[0];
      grupo.remove(obj);
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else if (typeof obj.material.dispose === "function") obj.material.dispose();
      }
    }
  }

  /**
   * Atualiza as informações do painel HTML de Debug
   */
  _atualizarPainelDOM(grid, criaturas, CATALOGO, GameState) {
    if (!this.painelEl || !this.painelEl.classList.contains("aberto")) return;

    // 1. Aba de Colisões & Inspeção de Célula
    if (this.abaAtiva === "colisores") {
      let totalBloqueados = 0;
      let totalLivres = 0;
      let totalVias = 0;

      for (let x = 0; x < GRID_SIZE; x++) {
        for (let y = 0; y < GRID_SIZE; y++) {
          if (!ehCelulaCaminhavel(x, y, grid)) totalBloqueados++;
          else totalLivres++;
          if (ehViaPreferencial(x, y, grid)) totalVias++;
        }
      }

      const elTotBlq = document.getElementById("dbgStatBloqueados");
      if (elTotBlq) elTotBlq.textContent = totalBloqueados;
      const elTotLiv = document.getElementById("dbgStatLivres");
      if (elTotLiv) elTotLiv.textContent = totalLivres;
      const elTotVias = document.getElementById("dbgStatVias");
      if (elTotVias) elTotVias.textContent = totalVias;

      // Célula sob o mouse do Raycaster
      const mg = ThreeMapEngine.mouseGrid;
      const elCoord = document.getElementById("dbgInspCoord");
      const elTerreno = document.getElementById("dbgInspTerreno");
      const elCaminhavel = document.getElementById("dbgInspCaminhavel");
      const elObjeto = document.getElementById("dbgInspObjeto");
      const elMalhaFBX = document.getElementById("dbgInspMalhaFBX");
      const elLuz = document.getElementById("dbgInspLuz");

      if (mg && mg.x >= 0 && mg.x < GRID_SIZE && mg.y >= 0 && mg.y < GRID_SIZE && grid[mg.x] && grid[mg.x][mg.y]) {
        const c = grid[mg.x][mg.y];
        const cam = ehCelulaCaminhavel(mg.x, mg.y, grid);
        const objDef = c.objeto && CATALOGO ? CATALOGO[c.objeto] : null;

        if (elCoord) elCoord.textContent = `(${mg.x}, ${mg.y})`;
        if (elTerreno) elTerreno.textContent = `${c.terreno || "dark_grass"}`;
        if (elCaminhavel) {
          elCaminhavel.textContent = cam ? "LIVRE (SIM)" : "BLOQUEADO (NÃO)";
          elCaminhavel.style.color = cam ? "#22c55e" : "#ef4444";
        }
        if (elObjeto) {
          elObjeto.textContent = c.objeto ? `${c.objeto} (Nv. ${c.nivel || 1})` : "Nenhum";
          elObjeto.style.color = c.objeto ? "#fbbf24" : "#94a3b8";
        }
        if (elMalhaFBX) {
          const mesh = ThreeMapEngine.edificioMeshes.get(`${mg.x},${mg.y}`);
          if (mesh && mesh.userData) {
            elMalhaFBX.textContent = mesh.userData.isFBX ? "FBX 3D Autêntico" : "Fallback Volumétrico";
            elMalhaFBX.style.color = mesh.userData.isFBX ? "#38bdf8" : "#f59e0b";
          } else {
            elMalhaFBX.textContent = "-";
            elMalhaFBX.style.color = "#94a3b8";
          }
        }
        if (elLuz) {
          elLuz.textContent = objDef && objDef.luz ? `Emissão: ${objDef.luz[3]}` : "Sem Luz";
          elLuz.style.color = objDef && objDef.luz ? "#f59e0b" : "#64748b";
        }
      }
    }

    // 2. Aba de Automação dos NPCs
    if (this.abaAtiva === "npcs") {
      const container = document.getElementById("dbgListaNPCs");
      if (container && criaturas) {
        if (criaturas.length === 0) {
          container.innerHTML = `<div style="padding: 10px; color: var(--ash); font-size: 10px; text-align: center;">Nenhum NPC ativo no reino.</div>`;
          return;
        }

        container.innerHTML = criaturas
          .map((c) => {
            let estadoCor = "#f59e0b";
            if (c.estado === "coletando") estadoCor = "#10b981";
            else if (c.estado === "retornando") estadoCor = "#06b6d4";
            else if (c.fomeEscassez > 10) estadoCor = "#ef4444";

            const seguido = this.npcSeguidoId === c.id;

            return `
              <div class="dbg-npc-row ${seguido ? "seguido" : ""}">
                <div class="dbg-npc-cab">
                  <strong>${c.nome}</strong> (Tier ${c.tier})
                  <span class="dbg-badge-estado" style="background: ${estadoCor}22; border-color: ${estadoCor}; color: ${estadoCor};">
                    ${c.estado.toUpperCase()}
                  </span>
                </div>
                <div class="dbg-npc-detalhe">
                  <span>Pos: (${c.x.toFixed(1)}, ${c.y.toFixed(1)})</span>
                  <span>Alvo: (${c.tx.toFixed(1)}, ${c.ty.toFixed(1)})</span>
                  <span>Carga: ${c.carga || 0}</span>
                  <span>Fome: ${(c.fomeEscassez || 0).toFixed(1)}s</span>
                  <button class="dbg-btn-seguir ${seguido ? "ativo" : ""}" data-npcid="${c.id}">
                    ${seguido ? "Parar Seguir" : "⌖ Seguir Câmera"}
                  </button>
                </div>
              </div>
            `;
          })
          .join("");

        // Liga cliques para seguir NPC com a câmera
        container.querySelectorAll(".dbg-btn-seguir").forEach((btn) => {
          btn.onclick = () => {
            const id = btn.dataset.npcid;
            if (this.npcSeguidoId === id) this.npcSeguidoId = null;
            else this.npcSeguidoId = id;
            ThreeMapEngine.markDirty(300);
          };
        });
      }
    }

    // 3. Aba de Controles 3D & Partículas ShaderMaterial
    const elPartCount = document.getElementById("dbgStatParticulasShader");
    if (elPartCount) {
      elPartCount.textContent = String(VoidParticleEngine3D.getTotalActiveParticles());
    }
  }
}

export const DebugSystem = new DebugSystemClass();
