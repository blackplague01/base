/**
 * THREE MAP ENGINE · O ARQUITETO DO VAZIO
 * Sistema Soberano de Renderização 3D Isométrica em Tempo Real (Three.js WebGL).
 * Sustenta o mapa completo em 3D, com terrenos em relevo prismático, modelos FBX reais,
 * rotação dinâmica da câmera (360° / 45° snaps), ciclo dia/noite e seleção por Raycaster.
 * Iluminação Global calibrada com ponto de luz marcante focal e neblina estígia (Fog) para economia e atmosfera.
 */

import { GRID_SIZE } from './WorldSystem.js';
import { FBXModelManager } from './FBXModelManager.js';
import { CATALOGO } from '../data/DB_Catalogo.js';
import { TIERS_EVOLUCAO } from '../core/GameState.js';

export class ThreeMapEngineClass {
  constructor() {
    this.canvas = null;
    this.container = null;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.raycaster = null;
    this.mouseNDC = null;

    // Configurações da Câmera Isométrica
    this.TILE_SIZE = 20; // Tamanho 3D de cada célula
    this.targetCenter = { x: 0, y: 0, z: 0 };
    this.zoom = 1.0;
    this.pitch = 30 * (Math.PI / 180); // 30° de elevação para projeção dimétrica 2:1 pura
    this.currentYaw = 45 * (Math.PI / 180); // Inicia na clássica perspectiva isométrica
    this.targetYaw = 45 * (Math.PI / 180);

    // Grupos da Cena
    this.terrenoGroup = null;
    this.edificiosGroup = null;
    this.criaturasGroup = null;
    this.cursorGroup = null;
    this.luzesGroup = null;

    // Mapas de Malhas Ativas
    this.tileMeshes = new Map(); // "x,y" -> Mesh
    this.edificioMeshes = new Map(); // "x,y" -> Object3D
    this.criaturaMeshes = new Map(); // id -> Object3D
    this.cursorMesh = null;
    this.pickPlane = null;

    // Paleta de Materiais PBR Dark Fantasy
    this.materiaisTerreno = new Map();
    this.luzSolar = null;
    this.luzAmbiente = null;
    this.fillLight = null;
    this.pontoLuzMarcante = null;
    this.beaconGroup = null;

    this.isInitialized = false;
    this.isDragging = false;
    this.isRotating = false;
    this.dragStart = { x: 0, y: 0 };
    this.cameraStartTarget = { x: 0, y: 0, z: 0 };
    this.mouseGrid = { x: -1, y: -1 };

    // Callbacks do Jogo
    this.onTileClick = null;
    this.onTileHover = null;
  }

  /**
   * Inicializa o renderizador WebGL, cena 3D e iluminação calibrada
   */
  init(canvasElement, containerElement) {
    if (this.isInitialized || !canvasElement) return;
    this.canvas = canvasElement;
    this.container = containerElement || canvasElement.parentElement;

    const width = this.container.clientWidth || 800;
    const height = this.container.clientHeight || 600;

    // 1. Renderizador WebGL de Alta Precisão e Contenção Térmica
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(width, height, false);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.0));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputEncoding = THREE.sRGBEncoding;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.25;

    // 2. Cena Abissal com Fog Atmosférico para Otimização de Processamento
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x06070a); // Preto ébano estígio
    // Neblina estígia: dissolve as bordas além da grade de 24x24 (240 a 520 unidades)
    this.scene.fog = new THREE.Fog(0x06070a, 240, 520);

    // 3. Câmera Ortográfica Isométrica
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 3000);
    this.updateCameraProjection();

    // 4. Raycaster para detecção de cliques
    this.raycaster = new THREE.Raycaster();
    this.mouseNDC = new THREE.Vector2(-999, -999);

    // 5. Hierarquia de Grupos
    this.terrenoGroup = new THREE.Group();
    this.edificiosGroup = new THREE.Group();
    this.criaturasGroup = new THREE.Group();
    this.cursorGroup = new THREE.Group();
    this.luzesGroup = new THREE.Group();

    this.scene.add(this.terrenoGroup);
    this.scene.add(this.edificiosGroup);
    this.scene.add(this.criaturasGroup);
    this.scene.add(this.cursorGroup);
    this.scene.add(this.luzesGroup);

    // 6. Configurar Materiais, Luzes Calibradas e Plano de Pick
    this._initMaterials();
    this._initLighting();
    this._initCursor();
    this._initPickPlane();

    // 7. Eventos de Mouse e Toque
    this._bindEvents();

    // 8. Ouve notificações de modelos FBX recém-carregados
    FBXModelManager.onModelReady((id) => {
      this.refreshBuildingsForId(id);
    });

    this.isInitialized = true;
    console.log('[ThreeMapEngine] Reino Isométrico 3D ancorado com iluminação focal e fog estígio.');
  }

  /**
   * Prepara os materiais PBR para cada bioma de solo
   */
  _initMaterials() {
    const cores = {
      dark_grass: { cor: 0x183b2b, rugoso: 0.85 },
      grass: { cor: 0x226738, rugoso: 0.8 },
      corrupted_soil: { cor: 0x281232, rugoso: 0.9, emissive: 0x14061a },
      dirt: { cor: 0x5a3d28, rugoso: 0.95 },
      sand: { cor: 0xa88b32, rugoso: 0.85 },
      cobblestone: { cor: 0x3e4756, rugoso: 0.75 },
      snow: { cor: 0xdde5ed, rugoso: 0.6 },
      rock: { cor: 0x475569, rugoso: 0.85 },
      water_deep: { cor: 0x0f2b5c, rugoso: 0.1, metal: 0.2 },
      water_shallow: { cor: 0x196090, rugoso: 0.15, metal: 0.1 }
    };

    for (const [key, val] of Object.entries(cores)) {
      const mat = new THREE.MeshStandardMaterial({
        color: val.cor,
        roughness: val.rugoso,
        metalness: val.metal || 0.05
      });
      if (val.emissive) {
        mat.emissive = new THREE.Color(val.emissive);
      }
      this.materiaisTerreno.set(key, mat);
    }
  }

  /**
   * Iluminação Global Calibrada com Ponto de Luz Marcante Central
   */
  _initLighting() {
    // 1. Luz Ambiente Calibrada para preservar contrastes dramáticos
    this.luzAmbiente = new THREE.AmbientLight(0xd4d8e8, 0.55);
    this.luzesGroup.add(this.luzAmbiente);

    // 2. Sol Direcional (Key Light) em tom âmbar quente suave
    this.luzSolar = new THREE.DirectionalLight(0xffecd1, 2.0);
    this.luzSolar.position.set(200, 360, 180);
    this.luzSolar.castShadow = true;
    this.luzSolar.shadow.mapSize.width = 2048;
    this.luzSolar.shadow.mapSize.height = 2048;
    this.luzSolar.shadow.camera.near = 50;
    this.luzSolar.shadow.camera.far = 1000;
    const d = 350;
    this.luzSolar.shadow.camera.left = -d;
    this.luzSolar.shadow.camera.right = d;
    this.luzSolar.shadow.camera.top = d;
    this.luzSolar.shadow.camera.bottom = -d;
    this.luzSolar.shadow.bias = -0.0005;
    this.luzesGroup.add(this.luzSolar);

    // 3. Luz de Preenchimento Espectral (Fill celeste/espectral suave)
    this.fillLight = new THREE.DirectionalLight(0x38bdf8, 0.45);
    this.fillLight.position.set(-250, 120, -150);
    this.luzesGroup.add(this.fillLight);

    // 4. PONTO DE LUZ MARCANTE (Baliza Focal do Domínio)
    // Ponto de luz áureo-ametista vigoroso sobre o centro do reino
    this.pontoLuzMarcante = new THREE.PointLight(0xfbbf24, 3.8, 320, 1.6);
    this.pontoLuzMarcante.position.set(0, 36, 0);
    this.pontoLuzMarcante.castShadow = true;
    this.pontoLuzMarcante.shadow.mapSize.width = 1024;
    this.pontoLuzMarcante.shadow.mapSize.height = 1024;
    this.pontoLuzMarcante.shadow.bias = -0.001;
    this.luzesGroup.add(this.pontoLuzMarcante);

    // 5. Geometria da Baliza Rúnica Focal (Beacon Físico Visível)
    this.beaconGroup = new THREE.Group();
    this.beaconGroup.position.set(0, 36, 0);

    const coreGeom = new THREE.OctahedronGeometry(3.0, 0);
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb });
    const coreMesh = new THREE.Mesh(coreGeom, coreMat);
    this.beaconGroup.add(coreMesh);

    const haloGeom = new THREE.RingGeometry(4.5, 5.5, 24);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85
    });
    const haloMesh = new THREE.Mesh(haloGeom, haloMat);
    haloMesh.rotation.x = Math.PI / 2;
    this.beaconGroup.add(haloMesh);

    this.luzesGroup.add(this.beaconGroup);
  }

  /**
   * Cursor 3D em formato de losango rúnico
   */
  _initCursor() {
    const s = this.TILE_SIZE;
    const geom = new THREE.PlaneGeometry(s * 0.96, s * 0.96);
    const edges = new THREE.EdgesGeometry(geom);
    const lineMat = new THREE.LineBasicMaterial({
      color: 0xc9a227,
      linewidth: 2,
      depthTest: false,
      transparent: true,
      opacity: 0.95
    });
    const fillMat = new THREE.MeshBasicMaterial({
      color: 0xc9a227,
      transparent: true,
      opacity: 0.22,
      depthWrite: false
    });

    this.cursorMesh = new THREE.Group();
    const fill = new THREE.Mesh(geom, fillMat);
    fill.rotation.x = -Math.PI / 2;
    const lines = new THREE.LineSegments(edges, lineMat);
    lines.rotation.x = -Math.PI / 2;

    this.cursorMesh.add(fill);
    this.cursorMesh.add(lines);
    this.cursorMesh.position.y = 0.5;
    this.cursorMesh.visible = false;
    this.cursorGroup.add(this.cursorMesh);
  }

  /**
   * Plano horizontal infinito para Raycaster de picking do mouse
   */
  _initPickPlane() {
    const geom = new THREE.PlaneGeometry(3000, 3000);
    const mat = new THREE.MeshBasicMaterial({ visible: false });
    this.pickPlane = new THREE.Mesh(geom, mat);
    this.pickPlane.rotation.x = -Math.PI / 2;
    this.pickPlane.position.y = 0;
    this.scene.add(this.pickPlane);
  }

  /**
   * Atualiza a matriz de projeção da câmera ortográfica conforme zoom e viewport
   */
  updateCameraProjection() {
    if (!this.container || !this.camera) return;
    const width = this.container.clientWidth || 800;
    const height = this.container.clientHeight || 600;
    const aspect = width / height;

    const baseSpan = 420;
    const currentSpan = baseSpan / Math.max(0.2, this.zoom);

    this.camera.left = (-currentSpan * aspect) / 2;
    this.camera.right = (currentSpan * aspect) / 2;
    this.camera.top = currentSpan / 2;
    this.camera.bottom = -currentSpan / 2;
    this.camera.updateProjectionMatrix();

    if (this.renderer) {
      this.renderer.setSize(width, height, false);
    }
  }

  /**
   * Converte coordenadas de grade (gx, gz) em posição cartesiana 3D
   */
  gridToWorld(gx, gz, elev = 0) {
    const offset = (GRID_SIZE - 1) / 2;
    const wx = (gx - offset) * this.TILE_SIZE;
    const wz = (gz - offset) * this.TILE_SIZE;
    const wy = elev * 6;
    return { x: wx, y: wy, z: wz };
  }

  /**
   * Converte coordenadas 3D do mundo em coordenadas da grade (gx, gz)
   */
  worldToGrid(wx, wz) {
    const offset = (GRID_SIZE - 1) / 2;
    const gx = Math.round(wx / this.TILE_SIZE + offset);
    const gz = Math.round(wz / this.TILE_SIZE + offset);
    return { x: gx, y: gz };
  }

  /**
   * Sincroniza o terreno 3D completo a partir da matriz do jogo
   */
  syncGrid(grid) {
    if (!grid || !this.isInitialized) return;

    for (let x = 0; x < GRID_SIZE; x++) {
      for (let y = 0; y < GRID_SIZE; y++) {
        const key = `${x},${y}`;
        const c = grid[x][y];
        const elev = c.elevacao || 0;
        const wpos = this.gridToWorld(x, y, elev);

        // 1. Atualizar ou Criar Tile de Terreno
        let tileMesh = this.tileMeshes.get(key);
        const mat = this.materiaisTerreno.get(c.terreno) || this.materiaisTerreno.get('dark_grass');

        if (!tileMesh) {
          const thickness = 10;
          const geom = new THREE.BoxGeometry(this.TILE_SIZE * 0.98, thickness, this.TILE_SIZE * 0.98);
          tileMesh = new THREE.Mesh(geom, mat);
          tileMesh.receiveShadow = true;
          tileMesh.castShadow = true;
          this.terrenoGroup.add(tileMesh);
          this.tileMeshes.set(key, tileMesh);
        } else {
          tileMesh.material = mat;
        }

        tileMesh.position.set(wpos.x, wpos.y - 5, wpos.z);

        // 2. Atualizar ou Instanciar Edifício / Árvore / Prop FBX 3D Real
        this.updateBuildingTile(x, y, c.objeto, c.nivel || 1);
      }
    }
  }

  /**
   * Atualiza ou instancia o modelo FBX 3D de um tile específico
   */
  updateBuildingTile(gx, gy, objetoId, nivel = 1) {
    const key = `${gx},${gy}`;
    const existing = this.edificioMeshes.get(key);

    if (!objetoId) {
      if (existing) {
        this.edificiosGroup.remove(existing);
        this.edificioMeshes.delete(key);
      }
      return;
    }

    // Se já é o mesmo objeto montado e já é um FBX completo, preserva
    if (existing && existing.userData.objetoId === objetoId && existing.userData.nivel === nivel && existing.userData.isFBX) {
      return;
    }

    if (existing) {
      this.edificiosGroup.remove(existing);
      this.edificioMeshes.delete(key);
    }

    const wpos = this.gridToWorld(gx, gy, 0);

    // Consulta o modelo FBX real do gerenciador
    const fbxData = FBXModelManager.getModelData(objetoId);
    let obj3D = null;
    let isFBX = false;

    if (fbxData && fbxData.fbxObject) {
      obj3D = fbxData.fbxObject.clone(true);
      isFBX = true;

      // Normaliza escala proporcional à célula 3D
      const maxDim = Math.max(fbxData.dimensions.x, fbxData.dimensions.z) || 30;
      const targetSize = this.TILE_SIZE * 0.88;
      const scale = targetSize / maxDim;

      obj3D.scale.set(scale, scale, scale);
      obj3D.position.set(wpos.x, wpos.y, wpos.z);
      obj3D.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });
    } else {
      // Dispara o carregamento do FBX real se ainda pendente
      FBXModelManager.loadModel(objetoId);

      // Fallback volumétrico temporário enquanto a malha 3D carrega
      const h = 14;
      const geom = new THREE.BoxGeometry(this.TILE_SIZE * 0.65, h, this.TILE_SIZE * 0.65);
      const mat = new THREE.MeshStandardMaterial({
        color: 0x475569,
        roughness: 0.8
      });
      obj3D = new THREE.Mesh(geom, mat);
      obj3D.position.set(wpos.x, wpos.y + h / 2, wpos.z);
    }

    obj3D.userData = { objetoId, nivel, gx, gy, isFBX };
    this.edificiosGroup.add(obj3D);
    this.edificioMeshes.set(key, obj3D);
  }

  /**
   * Re-instancia modelos quando o FBXLoader conclui o carregamento assíncrono
   */
  refreshBuildingsForId(objetoId) {
    for (const [key, mesh] of this.edificioMeshes.entries()) {
      const currentId = mesh.userData.objetoId;
      if (currentId === objetoId || FBXModelManager.getFBXFileName(currentId) === objetoId) {
        const [gx, gy] = key.split(',').map(Number);
        this.updateBuildingTile(gx, gy, currentId, mesh.userData.nivel);
      }
    }
  }

  /**
   * Sincroniza as criaturas soberanas em 3D
   */
  syncCreatures(criaturas) {
    if (!criaturas || !this.isInitialized) return;

    const idsAtivos = new Set();

    for (const cr of criaturas) {
      idsAtivos.add(cr.id);
      let mesh = this.criaturaMeshes.get(cr.id);
      const wpos = this.gridToWorld(cr.x, cr.y, 0);
      const tierDef = TIERS_EVOLUCAO[cr.tier] || TIERS_EVOLUCAO[1];

      if (!mesh) {
        mesh = new THREE.Group();

        // Corpo estilizado do servo
        const bodyGeom = new THREE.CylinderGeometry(1.6, 2.4, 7, 8);
        const bodyMat = new THREE.MeshStandardMaterial({
          color: 0x1e293b,
          roughness: 0.5
        });
        const body = new THREE.Mesh(bodyGeom, bodyMat);
        body.position.y = 3.5;
        mesh.add(body);

        // Crânio / Aura com emissão rúnica da casta
        const headGeom = new THREE.SphereGeometry(1.9, 8, 8);
        const headMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(tierDef.cor || 0xfbbf24),
          emissive: new THREE.Color(tierDef.cor || 0xfbbf24),
          emissiveIntensity: 0.8
        });
        const head = new THREE.Mesh(headGeom, headMat);
        head.position.y = 8;
        mesh.add(head);

        this.criaturasGroup.add(mesh);
        this.criaturaMeshes.set(cr.id, mesh);
      }

      mesh.position.set(wpos.x, wpos.y, wpos.z);
    }

    // Remove criaturas mortas ou dissolvidas
    for (const [id, mesh] of this.criaturaMeshes.entries()) {
      if (!idsAtivos.has(id)) {
        this.criaturasGroup.remove(mesh);
        this.criaturaMeshes.delete(id);
      }
    }
  }

  /**
   * Controles de Câmera: Rotação para a esquerda (Q / Botão HUD)
   */
  rotateLeft() {
    this.targetYaw -= Math.PI / 4; // 45° de rotação suave
  }

  /**
   * Controles de Câmera: Rotação para a direita (E / Botão HUD)
   */
  rotateRight() {
    this.targetYaw += Math.PI / 4;
  }

  /**
   * Centraliza a câmera no coração do reino
   */
  centerCamera() {
    this.targetCenter.x = 0;
    this.targetCenter.y = 0;
    this.targetCenter.z = 0;
    this.targetYaw = 45 * (Math.PI / 180);
    this.zoom = 1.0;
    this.updateCameraProjection();
  }

  /**
   * Ligações de Eventos de Interação (Pan, Rotação Livre, Zoom, Raycasting)
   */
  _bindEvents() {
    if (!this.canvas) return;

    // Movimento do Mouse (Picking & Retícula)
    this.canvas.addEventListener('pointermove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouseNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.mouseNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (this.isRotating) {
        const dx = e.clientX - this.dragStart.x;
        this.targetYaw += dx * 0.008;
        this.dragStart.x = e.clientX;
        this.dragStart.y = e.clientY;
      } else if (this.isDragging) {
        const dx = e.clientX - this.dragStart.x;
        const dy = e.clientY - this.dragStart.y;
        const speed = 0.85 / this.zoom;

        const sinY = Math.sin(this.currentYaw);
        const cosY = Math.cos(this.currentYaw);

        this.targetCenter.x = this.cameraStartTarget.x - (dx * cosY - dy * sinY) * speed;
        this.targetCenter.z = this.cameraStartTarget.z - (dx * sinY + dy * cosY) * speed;
      } else {
        this._updateRaycastHover();
      }
    });

    // Pressionar Botão
    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.button === 1 || (e.button === 0 && e.altKey)) {
        this.isRotating = true;
        this.dragStart.x = e.clientX;
        this.dragStart.y = e.clientY;
        e.preventDefault();
        return;
      }

      if (e.button === 2 || (e.button === 0 && e.shiftKey)) {
        this.isDragging = true;
        this.dragStart.x = e.clientX;
        this.dragStart.y = e.clientY;
        this.cameraStartTarget = { ...this.targetCenter };
        e.preventDefault();
        return;
      }

      if (e.button === 0) {
        this._updateRaycastHover();
        if (this.mouseGrid.x >= 0 && this.mouseGrid.x < GRID_SIZE &&
            this.mouseGrid.y >= 0 && this.mouseGrid.y < GRID_SIZE) {
          if (this.onTileClick) {
            this.onTileClick(this.mouseGrid.x, this.mouseGrid.y, e);
          }
        }
      }
    });

    const stopDrag = () => {
      this.isDragging = false;
      this.isRotating = false;
    };

    window.addEventListener('pointerup', stopDrag);
    window.addEventListener('pointercancel', stopDrag);

    // Zoom Contínuo com a Roda do Mouse
    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const zoomFactor = e.deltaY < 0 ? 1.12 : 0.89;
      this.zoom = Math.min(Math.max(this.zoom * zoomFactor, 0.35), 3.5);
      this.updateCameraProjection();
    }, { passive: false });

    // Atalhos de Teclado Canônicos (Q = Girar Esquerda, E = Girar Direita)
    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'q' || e.key === 'Q') {
        this.rotateLeft();
      } else if (e.key === 'e' || e.key === 'E') {
        this.rotateRight();
      }
    });
  }

  /**
   * Calcula a célula da grade sob o ponteiro via Raycasting no plano 3D
   */
  _updateRaycastHover() {
    if (!this.raycaster || !this.camera || !this.pickPlane) return;

    this.raycaster.setFromCamera(this.mouseNDC, this.camera);
    const intersects = this.raycaster.intersectObject(this.pickPlane);

    if (intersects.length > 0) {
      const p = intersects[0].point;
      const g = this.worldToGrid(p.x, p.z);

      if (g.x >= 0 && g.x < GRID_SIZE && g.y >= 0 && g.y < GRID_SIZE) {
        this.mouseGrid.x = g.x;
        this.mouseGrid.y = g.y;

        const wpos = this.gridToWorld(g.x, g.y, 0);
        this.cursorMesh.position.set(wpos.x, wpos.y + 0.3, wpos.z);
        this.cursorMesh.visible = true;

        if (this.onTileHover) {
          this.onTileHover(g.x, g.y);
        }
        return;
      }
    }

    this.mouseGrid.x = -1;
    this.mouseGrid.y = -1;
    if (this.cursorMesh) this.cursorMesh.visible = false;
  }

  /**
   * Loop de Renderização e Animação 3D com Iluminação Dinâmica e Fog
   */
  render(dt = 0.016, modoNoite = false, opacidadeNoite = 0) {
    if (!this.renderer || !this.scene || !this.camera) return;

    // 1. Interpolação Suave do Ângulo de Rotação (Soberania Cinética)
    const yawDiff = this.targetYaw - this.currentYaw;
    this.currentYaw += yawDiff * 0.12;

    // 2. Posicionamento da Câmera em Órbita Isométrica
    const dist = 600;
    const cx = this.targetCenter.x + dist * Math.cos(this.pitch) * Math.sin(this.currentYaw);
    const cy = this.targetCenter.y + dist * Math.sin(this.pitch);
    const cz = this.targetCenter.z + dist * Math.cos(this.pitch) * Math.cos(this.currentYaw);

    this.camera.position.set(cx, cy, cz);
    this.camera.lookAt(this.targetCenter.x, this.targetCenter.y, this.targetCenter.z);

    // 3. Ajuste Dinâmico da Iluminação Solar (Ciclo Cósmico Dia / Noite)
    if (this.luzSolar) {
      const sunAngle = this.currentYaw + (modoNoite ? Math.PI : 0.6);
      this.luzSolar.position.set(
        Math.sin(sunAngle) * 280,
        modoNoite ? 70 : 360,
        Math.cos(sunAngle) * 280
      );
      this.luzSolar.intensity = modoNoite ? 0.35 : 2.0;
    }

    if (this.luzAmbiente) {
      this.luzAmbiente.color.setHex(modoNoite ? 0x1e1b4b : 0xd4d8e8);
      this.luzAmbiente.intensity = modoNoite ? 0.22 : 0.55;
    }

    // 4. Pulsação e Rotação do Ponto de Luz Marcante
    if (this.pontoLuzMarcante) {
      const pulse = Math.sin(Date.now() * 0.0025);
      this.pontoLuzMarcante.intensity = (modoNoite ? 4.4 : 3.8) + pulse * 0.5;

      if (this.beaconGroup) {
        this.beaconGroup.rotation.y += 0.015;
        this.beaconGroup.position.y = 36 + pulse * 1.5;
      }
    }

    // 5. Sincronização do Fog com Ciclo Noturno
    if (this.scene.fog) {
      this.scene.fog.color.setHex(modoNoite ? 0x030305 : 0x06070a);
    }

    // 6. Renderização WebGL pura
    this.renderer.render(this.scene, this.camera);
  }
}

export const ThreeMapEngine = new ThreeMapEngineClass();
