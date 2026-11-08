/**
 * DUNGEON VOID · GOTHIC MAP BUILDER & CRAWLER (ATO II)
 * Motor Isométrico 2:1 Desacoplado & Construtor de Masmorras
 * Arquiteto do Vazio & Raven
 */

// 1. Configurações Canônicas da Grade Isométrica 2:1
const GRID_SIZE = 24;
const TILE_SIZE = 20; // 20 unidades no Three.js correspondem a 1 tile canônico

// Paleta Oficial de Bones do Ato II
const PALETTE_CATEGORIES = [
  {
    categoria: "Alvenaria & Estrutura",
    icone: "🧱",
    itens: [
      { id: "talho_int_parede_reta_1x1", nome: "Parede Reta", icone: "🧱", file: "talho_int_parede_reta_1x1.glb", rotPadrao: 90 },
      { id: "talho_int_parede_canto_1x1", nome: "Canto 90°", icone: "📐", file: "talho_int_parede_canto_1x1.glb", rotPadrao: 90, isCorner: true },
      { id: "talho_int_pilar_gotico_1x1", nome: "Pilar Gótico", icone: "🏛", file: "talho_int_pilar_gotico_1x1.glb", rotPadrao: 0 },
      { id: "talho_int_parede_ruina_vazio_1x1", nome: "Parede Ruína", icone: "💥", file: "talho_int_parede_ruina_vazio_1x1.glb", rotPadrao: 90 }
    ]
  },
  {
    categoria: "Aberturas & Portais",
    icone: "🚪",
    itens: [
      { id: "talho_int_portal_arqueado_1x1", nome: "Arco Simples", icone: "🚪", file: "talho_int_portal_arqueado_1x1.glb", rotPadrao: 270 },
      { id: "talho_int_portas_duplas_madeira_ferro", nome: "Portas Duplas", icone: "⛩", file: "talho_int_portas_duplas_madeira_ferro.glb", rotPadrao: 270 }
    ]
  },
  {
    categoria: "Dispositivos & Anatomia",
    icone: "🥩",
    itens: [
      { id: "talho_disp_pedestal_evisceracao_1x1", nome: "Mesa Talho", icone: "🥩", file: "talho_disp_pedestal_evisceracao_1x1.glb", rotPadrao: 0 },
      { id: "talho_disp_gaiola_vertical_humana_1x1", nome: "Jaula Humana", icone: "⛓", file: "talho_disp_gaiola_vertical_humana_1x1.glb", rotPadrao: 0 },
      { id: "talho_disp_gaiola_suspensa_2x2", nome: "Gaiola Suspensa", icone: "🪤", file: "talho_disp_gaiola_suspensa_2x2.glb", rotPadrao: 0, footprint: "2x2" },
      { id: "talho_prop_estatua_guardiao_relevo_2x2", nome: "Guardião Relevo", icone: "🗿", file: "talho_prop_estatua_guardiao_relevo_2x2.glb", rotPadrao: 0, footprint: "2x2" },
      { id: "talho_prop_candelabro_gotico_teto", nome: "Candelabro Teto", icone: "🏮", file: "talho_prop_candelabro_gotico_teto.glb", rotPadrao: 0 },
      { id: "talho_prop_barril_sangue_1x1", nome: "Barril Sangue", icone: "🛢", file: "talho_prop_barril_sangue_1x1.glb", rotPadrao: 0 },
      { id: "talho_prop_caixote_ossos_1x1", nome: "Caixa Ossos", icone: "📦", file: "talho_prop_caixote_ossos_1x1.glb", rotPadrao: 0 },
      { id: "talho_prop_estante_grimoires_1x1", nome: "Grimórios", icone: "📚", file: "talho_prop_estante_grimoires_1x1.glb", rotPadrao: 0 }
    ]
  },
  {
    categoria: "Pavimentação & Solo",
    icone: "🪨",
    itens: [
      { id: "talho_int_piso_pedra_1x1", nome: "Piso Cantaria", icone: "🪨", file: "talho_int_piso_pedra_1x1.glb", rotPadrao: 0, isFloor: true },
      { id: "talho_int_piso_ritual_torus_4x4", nome: "Piso Ritual Torus", icone: "🩸", file: "talho_int_piso_ritual_torus_4x4.glb", rotPadrao: 0, isFloor: true, footprint: "4x4" }
    ]
  }
];

class DungeonEngine {
  constructor() {
    this.container = document.getElementById('canvas-container');
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    this.plane = null;

    // Estado da Grade
    this.gridData = Array.from({ length: GRID_SIZE }, () => Array.from({ length: GRID_SIZE }, () => ({
      terreno: 'dungeon_stone',
      objetoId: null,
      mesh: null,
      floorMesh: null,
      rotacao: 0
    })));

    // Cache de Modelos GLTF
    this.modelTemplates = new Map();
    this.gltfLoader = new THREE.GLTFLoader();

    // Ferramentas e Modos
    this.currentStratumId = 'estrato_1_cripta';
    this.activeMode = 'unit'; // 'unit' | 'box' | 'erase' | 'floor'
    this.activePiece = PALETTE_CATEGORIES[0].itens[0];
    this.currentRotation = 90; // 0, 90, 180, 270
    this.boxStart = null;
    this.isPlaytest = false;

    // Ghost Preview
    this.ghostMesh = null;
    this.hoverCell = { x: -1, y: -1 };

    // Avatar do Jogador (Playtest)
    this.player = {
      mesh: null,
      x: 12,
      y: 12,
      targetX: 12,
      targetY: 12,
      speed: 0.12
    };
    this.keysPressed = {};
    this.dynamicLightNodes = [];

    this.init();
  }

  async init() {
    this.initThree();
    this.initLighting();
    this.initGroundGrid();
    this.buildUI();
    this.setupEvents();
    this.updateGhostMesh();

    // Carrega blueprint padrão do laboratório se existir
    await this.carregarBlueprintPadrao();

    this.animate();
  }

  initThree() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x050508);
    this.scene.fog = new THREE.FogExp2(0x050508, 0.0035);

    const aspect = window.innerWidth / window.innerHeight;
    const d = 260; // Extensão ortográfica
    this.camera = new THREE.OrthographicCamera(-d * aspect, d * aspect, d, -d, 1, 2000);

    // Ângulo Isométrico Sagrado 2:1
    this.camera.position.set(300, 300 * Math.SQRT2, 300);
    this.camera.lookAt(0, 0, 0);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2.0));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;

    this.container.appendChild(this.renderer.domElement);

    // Plano invisível para Raycast
    const planeGeo = new THREE.PlaneGeometry(GRID_SIZE * TILE_SIZE * 2, GRID_SIZE * TILE_SIZE * 2);
    planeGeo.rotateX(-Math.PI / 2);
    const planeMat = new THREE.MeshBasicMaterial({ visible: false });
    this.plane = new THREE.Mesh(planeGeo, planeMat);
    this.scene.add(this.plane);
  }

  initLighting() {
    // 1. Luz Ambiente Sombria (Dark Fantasy Crypt · Penumbra com Contraste)
    const ambientLight = new THREE.AmbientLight(0x0a0c16, 0.7);
    this.scene.add(ambientLight);

    // 2. Luz Direcional Luar / Frestas Superiores (Luar Frio Isométrico com Sombras)
    const dirLight = new THREE.DirectionalLight(0x94a3b8, 1.4);
    dirLight.position.set(160, 320, 160);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.bias = -0.0005;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 850;
    const d = 260;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    this.scene.add(dirLight);

    // 3. Névoa Criptográfica Volumétrica
    this.scene.fog = new THREE.FogExp2(0x050508, 0.0022);
  }

  initGroundGrid() {
    // Grid Helper Isométrico sutil
    const gridHelper = new THREE.GridHelper(GRID_SIZE * TILE_SIZE, GRID_SIZE, 0xc9a227, 0x1e293b);
    gridHelper.position.set(0, 0.05, 0);
    this.scene.add(gridHelper);

    // Cria os ladrilhos básicos de pedra
    const floorGeo = new THREE.BoxGeometry(TILE_SIZE * 0.98, 1, TILE_SIZE * 0.98);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x1e222d,
      roughness: 0.85,
      metalness: 0.1
    });

    const offset = (GRID_SIZE * TILE_SIZE) / 2 - TILE_SIZE / 2;

    for (let x = 0; x < GRID_SIZE; x++) {
      for (let y = 0; y < GRID_SIZE; y++) {
        const floorMesh = new THREE.Mesh(floorGeo, floorMat);
        const worldX = x * TILE_SIZE - offset;
        const worldZ = y * TILE_SIZE - offset;
        floorMesh.position.set(worldX, -0.5, worldZ);
        floorMesh.receiveShadow = true;
        this.scene.add(floorMesh);
        this.gridData[x][y].floorMesh = floorMesh;
      }
    }
  }

  gridToWorld(gx, gy) {
    const offset = (GRID_SIZE * TILE_SIZE) / 2 - TILE_SIZE / 2;
    return {
      x: gx * TILE_SIZE - offset,
      z: gy * TILE_SIZE - offset
    };
  }

  worldToGrid(wx, wz) {
    const offset = (GRID_SIZE * TILE_SIZE) / 2 - TILE_SIZE / 2;
    const gx = Math.round((wx + offset) / TILE_SIZE);
    const gy = Math.round((wz + offset) / TILE_SIZE);
    if (gx < 0 || gx >= GRID_SIZE || gy < 0 || gy >= GRID_SIZE) return null;
    return { gx, gy };
  }

  async loadModelTemplate(piece) {
    if (this.modelTemplates.has(piece.id)) {
      return this.modelTemplates.get(piece.id);
    }

    // Caminho canônico e soberano local ao próprio Dungeon
    const candidateUrls = [
      `assets/packs/ato2_talho/interiores/${piece.file}`,
      `/apps/dungeon/assets/packs/ato2_talho/interiores/${piece.file}`
    ];

    for (const url of candidateUrls) {
      try {
        const gltf = await new Promise((resolve, reject) => {
          this.gltfLoader.load(url, resolve, undefined, reject);
        });

        const root = gltf.scene;
        root.traverse(child => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });

        // Normalização de Escala Métrica Uniforme (1 tile de 20u = 200cm Blender -> fator 0.10)
        const bbox = new THREE.Box3().setFromObject(root);
        const size = bbox.getSize(new THREE.Vector3());
        const maxHoriz = Math.max(size.x, size.z);
        let factor = 1.0;
        if (maxHoriz > 0) {
          if (piece.id === 'talho_int_piso_ritual_torus_4x4') {
            factor = 76 / maxHoriz;
          } else if (Math.max(size.x, size.y, size.z) > 20) {
            factor = TILE_SIZE / 200.0;
          } else {
            const target = piece.footprint === '2x2' ? 36 : (piece.footprint === '4x4' ? 76 : 20);
            factor = target / maxHoriz;
          }
          root.scale.set(factor, factor, factor);
        }

        // Centralização XZ + Pivô de Quina em L + Ancoragem estrita Y_min = 0
        root.updateMatrixWorld(true);
        const postBox = new THREE.Box3().setFromObject(root);
        const postCenter = postBox.getCenter(new THREE.Vector3());
        root.position.x = -postCenter.x;
        root.position.y = -postBox.min.y;
        root.position.z = -postCenter.z;
        if (piece.id === 'talho_int_parede_canto_1x1') {
          root.position.x -= 76.255 * factor;
          root.position.z += 76.255 * factor;
        }

        const container = new THREE.Group();
        container.add(root);

        this.modelTemplates.set(piece.id, container);
        return container;
      } catch (e) {
        // tenta próxima url
      }
    }

    // Fallback geométrico elegante se GLB não for encontrado imediatamente
    const fallback = new THREE.Group();
    const geo = piece.isFloor ? new THREE.BoxGeometry(19, 1, 19) : new THREE.BoxGeometry(18, 28, 6);
    const mat = new THREE.MeshStandardMaterial({
      color: piece.isFloor ? 0x991b1b : (piece.isCorner ? 0xc9a227 : 0x475569),
      roughness: 0.6
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = piece.isFloor ? 0.5 : 14;
    fallback.add(mesh);
    this.modelTemplates.set(piece.id, fallback);
    return fallback;
  }

  updateGhostMesh() {
    if (this.ghostMesh) {
      this.scene.remove(this.ghostMesh);
      this.ghostMesh = null;
    }

    if (this.activeMode === 'erase' || this.isPlaytest) return;

    this.loadModelTemplate(this.activePiece).then(template => {
      this.ghostMesh = template.clone();
      this.ghostMesh.traverse(child => {
        if (child.isMesh) {
          child.material = new THREE.MeshBasicMaterial({
            color: 0x22d3ee,
            transparent: true,
            opacity: 0.45,
            wireframe: false
          });
        }
      });
      this.ghostMesh.rotation.y = THREE.MathUtils.degToRad(this.currentRotation);
      this.ghostMesh.visible = false;
      this.scene.add(this.ghostMesh);
    });
  }

  buildUI() {
    const list = document.getElementById('paletteList');
    list.innerHTML = '';

    PALETTE_CATEGORIES.forEach(cat => {
      const catTitle = document.createElement('div');
      catTitle.className = 'palette-category-title';
      catTitle.textContent = `${cat.icone} ${cat.categoria}`;
      list.appendChild(catTitle);

      cat.itens.forEach(item => {
        const card = document.createElement('div');
        card.className = `palette-item-card ${item.id === this.activePiece.id ? 'selected' : ''}`;
        card.innerHTML = `
          <div class="palette-item-icon">${item.icone}</div>
          <div class="palette-item-meta">
            <span class="palette-item-name">${item.nome}</span>
            <span class="palette-item-sub">${item.footprint || '1x1'} · Rot: ${item.rotPadrao}°</span>
          </div>
        `;
        card.addEventListener('click', () => {
          document.querySelectorAll('.palette-item-card').forEach(c => c.classList.remove('selected'));
          card.classList.add('selected');
          this.activePiece = item;
          this.currentRotation = item.rotPadrao || 0;
          this.updateRotationLabel();
          this.updateGhostMesh();
          document.getElementById('telemetryActivePiece').textContent = item.nome;
        });
        list.appendChild(card);
      });
    });
  }

  updateRotationLabel() {
    document.getElementById('lblRotation').textContent = `${this.currentRotation}°`;
    if (this.ghostMesh) {
      this.ghostMesh.rotation.y = THREE.MathUtils.degToRad(this.currentRotation);
    }
  }

  rotateCurrent() {
    this.currentRotation = (this.currentRotation + 90) % 360;
    this.updateRotationLabel();
  }

  setupEvents() {
    window.addEventListener('resize', () => {
      const aspect = window.innerWidth / window.innerHeight;
      const d = 260;
      this.camera.left = -d * aspect;
      this.camera.right = d * aspect;
      this.camera.top = d;
      this.camera.bottom = -d;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    window.addEventListener('keydown', e => {
      this.keysPressed[e.key.toLowerCase()] = true;
      if (e.key === 'r' || e.key === 'R') {
        this.rotateCurrent();
      }
      if (e.key === 'F2') {
        this.togglePlaytest();
      }
    });

    window.addEventListener('keyup', e => {
      this.keysPressed[e.key.toLowerCase()] = false;
    });

    // Pincéis e Modos
    document.querySelectorAll('.btn-mode').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.btn-mode').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.activeMode = btn.dataset.mode;
        this.boxStart = null;
        this.updateGhostMesh();
      });
    });

    document.getElementById('btnRotate').addEventListener('click', () => this.rotateCurrent());
    document.getElementById('btnClear').addEventListener('click', () => this.limparGrade());
    document.getElementById('btnExport').addEventListener('click', () => this.abrirExportModal());
    document.getElementById('btnImport').addEventListener('click', () => this.abrirImportModal());
    document.getElementById('btnPlaytest').addEventListener('click', () => this.togglePlaytest());

    const selStratum = document.getElementById('selectDungeonStratum');
    if (selStratum) {
      selStratum.addEventListener('change', async (e) => {
        this.currentStratumId = e.target.value || 'estrato_1_cripta';
        await this.carregarBlueprintPadrao();
      });
    }

    document.getElementById('btnCloseModal').addEventListener('click', () => {
      document.getElementById('blueprintModal').style.display = 'none';
    });

    document.getElementById('btnCopyJson').addEventListener('click', () => {
      const txt = document.getElementById('txtBlueprint');
      navigator.clipboard.writeText(txt.value);
      alert('Blueprint copiado para a área de transferência!');
    });

    document.getElementById('btnApplyJson').addEventListener('click', () => {
      try {
        const json = JSON.parse(document.getElementById('txtBlueprint').value);
        this.aplicarBlueprint(json);
        document.getElementById('blueprintModal').style.display = 'none';
      } catch (err) {
        alert('Erro ao processar JSON de blueprint: ' + err.message);
      }
    });

    // Raycast Mouse Move
    this.container.addEventListener('mousemove', e => {
      this.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
      this.raycaster.setFromCamera(this.mouse, this.camera);
      const intersects = this.raycaster.intersectObject(this.plane);

      if (intersects.length > 0) {
        const pt = intersects[0].point;
        const cell = this.worldToGrid(pt.x, pt.z);
        if (cell) {
          this.hoverCell = cell;
          document.getElementById('telemetryCoord').textContent = `${cell.gx} , ${cell.gy}`;

          if (this.ghostMesh && !this.isPlaytest) {
            const worldPos = this.gridToWorld(cell.gx, cell.gy);
            this.ghostMesh.position.x = worldPos.x;
            this.ghostMesh.position.z = worldPos.z;
            this.ghostMesh.visible = true;
          }
        }
      }
    });

    // Clique do Mouse (Pincel)
    this.container.addEventListener('pointerdown', e => {
      if (e.button !== 0 || this.isPlaytest) return;
      if (this.hoverCell.gx < 0) return;

      const { gx, gy } = this.hoverCell;

      if (this.activeMode === 'unit') {
        this.colocarObjetoNaCelula(gx, gy, this.activePiece, this.currentRotation);
      } else if (this.activeMode === 'erase') {
        this.removerObjetoDaCelula(gx, gy);
      } else if (this.activeMode === 'box') {
        if (!this.boxStart) {
          this.boxStart = { gx, gy };
        } else {
          this.concluirSalaBox(this.boxStart, { gx, gy });
          this.boxStart = null;
        }
      }
    });
  }

  getPieceLightDefs(pieceId) {
    const id = (pieceId || '').toLowerCase();
    if (id.includes('candelabro')) {
      return [{
        tipo: 'OmniLight3D',
        nome: 'Chama_Candelabro',
        cor: 0xf59e0b,
        energia: 3.2,
        alcance: 16.0,
        offset: [0, 8.0, 0],
        flicker: true,
        sombra: true
      }];
    }
    if (id.includes('pedestal_evisceracao')) {
      return [{
        tipo: 'OmniLight3D',
        nome: 'Brasa_Talho',
        cor: 0xdc2626,
        energia: 1.8,
        alcance: 9.0,
        offset: [0, 3.0, 0],
        flicker: false,
        sombra: false
      }];
    }
    if (id.includes('ritual_torus')) {
      return [{
        tipo: 'OmniLight3D',
        nome: 'Vortice_Torus',
        cor: 0xa855f7,
        energia: 3.5,
        alcance: 20.0,
        offset: [0, 2.5, 0],
        flicker: true,
        sombra: true
      }];
    }
    if (id.includes('grimoires')) {
      return [{
        tipo: 'OmniLight3D',
        nome: 'Vela_Grimorios',
        cor: 0xfef08a,
        energia: 1.4,
        alcance: 7.0,
        offset: [0, 4.5, 0],
        flicker: true,
        sombra: false
      }];
    }
    return null;
  }

  async colocarObjetoNaCelula(gx, gy, piece, rot) {
    if (gx < 0 || gx >= GRID_SIZE || gy < 0 || gy >= GRID_SIZE) return;

    // Remove anterior se existir
    this.removerObjetoDaCelula(gx, gy);

    const template = await this.loadModelTemplate(piece);
    const instance = template.clone();
    const worldPos = this.gridToWorld(gx, gy);

    const fpRaw = String(piece.footprint || '1x1').toLowerCase().replace(/×/g, 'x');
    const [fpW, fpH] = fpRaw.split('x').map(n => parseInt(n, 10) || 1);
    const offsetX = (fpW - 1) * (TILE_SIZE / 2);
    const offsetZ = (fpH - 1) * (TILE_SIZE / 2);

    instance.position.set(worldPos.x + offsetX, 0, worldPos.z + offsetZ);
    instance.rotation.y = THREE.MathUtils.degToRad(rot);

    this.scene.add(instance);

    this.gridData[gx][gy].objetoId = piece.id;
    this.gridData[gx][gy].mesh = instance;
    this.gridData[gx][gy].rotacao = rot;

    // Cria luzes dinâmicas associadas ao Bone (Estilo Godot 4 OmniLight3D / SpotLight3D)
    const lightDefs = piece.luzes || this.getPieceLightDefs(piece.id);
    if (lightDefs && lightDefs.length > 0) {
      this.gridData[gx][gy].lights = [];
      lightDefs.forEach(lDef => {
        const color = new THREE.Color(lDef.cor || 0xf59e0b);
        const energy = lDef.energia || 2.5;
        const range = lDef.alcance || 14.0;
        const [lx, ly, lz] = lDef.offset || [0, 4, 0];

        const pointLight = new THREE.PointLight(color, energy, range * 2.2, 1.2);
        pointLight.position.set(worldPos.x + offsetX + lx, ly, worldPos.z + offsetZ + lz);
        pointLight.castShadow = Boolean(lDef.sombra);
        if (pointLight.shadow) {
          pointLight.shadow.bias = -0.001;
          pointLight.shadow.mapSize.width = 1024;
          pointLight.shadow.mapSize.height = 1024;
        }

        this.scene.add(pointLight);
        this.gridData[gx][gy].lights.push(pointLight);

        if (lDef.flicker) {
          this.dynamicLightNodes.push({
            light: pointLight,
            baseIntensity: energy,
            seed: Math.random() * 100
          });
        }
      });
    }

    this.atualizarContadorBones();
  }

  removerObjetoDaCelula(gx, gy) {
    if (gx < 0 || gx >= GRID_SIZE || gy < 0 || gy >= GRID_SIZE) return;
    const cell = this.gridData[gx][gy];
    if (cell.mesh) {
      this.scene.remove(cell.mesh);
      cell.mesh = null;
      cell.objetoId = null;
      cell.rotacao = 0;
    }
    // Remove e purifica os nós de luz da célula
    if (cell.lights && cell.lights.length > 0) {
      cell.lights.forEach(l => {
        this.scene.remove(l);
        if (l.dispose) l.dispose();
        this.dynamicLightNodes = this.dynamicLightNodes.filter(d => d.light !== l);
      });
      cell.lights = [];
    }
    this.atualizarContadorBones();
  }

  concluirSalaBox(start, end) {
    const minX = Math.min(start.gx, end.gx);
    const maxX = Math.max(start.gx, end.gx);
    const minY = Math.min(start.gy, end.gy);
    const maxY = Math.max(start.gy, end.gy);

    const cantoPiece = PALETTE_CATEGORIES[0].itens.find(i => i.isCorner) || PALETTE_CATEGORIES[0].itens[1];
    const paredePiece = PALETTE_CATEGORIES[0].itens[0];

    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const isLeft = (x === minX);
        const isRight = (x === maxX);
        const isTop = (y === minY);
        const isBottom = (y === maxY);

        if (isLeft && isTop) {
          this.colocarObjetoNaCelula(x, y, cantoPiece, 90);
        } else if (isRight && isTop) {
          this.colocarObjetoNaCelula(x, y, cantoPiece, 0);
        } else if (isRight && isBottom) {
          this.colocarObjetoNaCelula(x, y, cantoPiece, 270);
        } else if (isLeft && isBottom) {
          this.colocarObjetoNaCelula(x, y, cantoPiece, 180);
        } else if (isTop || isBottom) {
          this.colocarObjetoNaCelula(x, y, paredePiece, 90);
        } else if (isLeft || isRight) {
          this.colocarObjetoNaCelula(x, y, paredePiece, 0);
        }
      }
    }
  }

  limparGrade() {
    if (!confirm('Deseja purificar a grade da masmorra?')) return;
    for (let x = 0; x < GRID_SIZE; x++) {
      for (let y = 0; y < GRID_SIZE; y++) {
        this.removerObjetoDaCelula(x, y);
      }
    }
  }

  atualizarContadorBones() {
    let count = 0;
    for (let x = 0; x < GRID_SIZE; x++) {
      for (let y = 0; y < GRID_SIZE; y++) {
        if (this.gridData[x][y].objetoId) count++;
      }
    }
    document.getElementById('telemetryObjectCount').textContent = count;
  }

  exportarBlueprint() {
    const pecas = [];
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const cell = this.gridData[x][y];
        if (cell.objetoId) {
          pecas.push({
            x,
            y,
            terreno: cell.terreno,
            objeto: cell.objetoId,
            rotacao: cell.rotacao,
            nivel: 1
          });
        }
      }
    }

    return {
      id: "dungeon_custom_blueprint",
      nome: "Masmorra Consagrada do Vazio",
      bioma: "ato_2_talho_interiores",
      versao: "2.0.0-dungeon-soberana",
      grid_dimensao: GRID_SIZE,
      timestamp: new Date().toISOString(),
      pecas
    };
  }

  abrirExportModal() {
    const bp = this.exportarBlueprint();
    document.getElementById('modalTitle').textContent = 'Exportar Blueprint (JSON)';
    document.getElementById('txtBlueprint').value = JSON.stringify(bp, null, 2);
    document.getElementById('btnApplyJson').style.display = 'none';
    document.getElementById('blueprintModal').style.display = 'flex';
  }

  abrirImportModal() {
    document.getElementById('modalTitle').textContent = 'Importar Blueprint (JSON)';
    document.getElementById('txtBlueprint').value = '';
    document.getElementById('btnApplyJson').style.display = 'inline-block';
    document.getElementById('blueprintModal').style.display = 'flex';
  }

  async aplicarBlueprint(bp) {
    if (!bp) return;
    const hasTerrainGrid = Array.isArray(bp.terrainGrid) && bp.terrainGrid.length > 0;
    for (let x = 0; x < GRID_SIZE; x++) {
      for (let y = 0; y < GRID_SIZE; y++) {
        this.removerObjetoDaCelula(x, y);
        const savedCell = hasTerrainGrid ? bp.terrainGrid[x]?.[y] : null;
        const tType = savedCell?.terreno || 'dungeon_stone';
        this.gridData[x][y].terreno = tType;
        if (this.gridData[x][y].floorMesh) {
          this.gridData[x][y].floorMesh.visible = (tType !== 'void');
        }
      }
    }

    const flatItens = PALETTE_CATEGORIES.flatMap(c => c.itens);

    // Suporte ao formato 3.1.0-persistent-map (FBX Forge / MapSerializer)
    if (Array.isArray(bp.nodes)) {
      for (const n of bp.nodes) {
        const piece = flatItens.find(i => i.id === n.modelId);
        if (piece) {
          const rawPx = n.transform?.position?.[0] ?? 0;
          const rawPz = n.transform?.position?.[2] ?? 0;
          const gx = typeof n.gridCoords?.col === 'number'
            ? Math.max(0, Math.min(GRID_SIZE - 1, n.gridCoords.col))
            : Math.max(0, Math.min(GRID_SIZE - 1, Math.round((rawPx + 46.0) / 4.0)));
          const gy = typeof n.gridCoords?.row === 'number'
            ? Math.max(0, Math.min(GRID_SIZE - 1, n.gridCoords.row))
            : Math.max(0, Math.min(GRID_SIZE - 1, Math.round((rawPz + 46.0) / 4.0)));
          const rotDeg = Math.round(((n.transform?.rotation?.[1] || 0) * 180) / Math.PI);
          await this.colocarObjetoNaCelula(gx, gy, piece, rotDeg);
        }
      }
      return;
    }

    if (!Array.isArray(bp.pecas)) return;
    for (const p of bp.pecas) {
      if (p.objeto) {
        const piece = flatItens.find(i => i.id === p.objeto);
        if (piece) {
          await this.colocarObjetoNaCelula(p.x, p.y, piece, p.rotacao || 0);
        }
      }
    }
  }

  async carregarBlueprintPadrao() {
    const stratumId = this.currentStratumId || 'estrato_1_cripta';
    const mapFile = stratumId === 'estrato_2_abatedouro'
      ? './data/maps/strata_02_slaughter.json'
      : './data/maps/strata_01_crypt.json';
    const storageKey = `fbx_forge_map_dungeon_${stratumId}`;

    // 0. Conecta escuta em tempo real (Live Sync) com o Orquestrador FBX Forge
    if (!this._liveSyncBound) {
      this._liveSyncBound = true;
      try {
        this._syncChannel = new BroadcastChannel('necro_void_sync');
        this._syncChannel.onmessage = async (evt) => {
          if (evt.data && evt.data.type === 'MAP_UPDATED' && evt.data.projectId === 'dungeon' && evt.data.mapData) {
            if (evt.data.sceneId && evt.data.sceneId !== this.currentStratumId) {
              this.currentStratumId = evt.data.sceneId;
              const sel = document.getElementById('selectDungeonStratum');
              if (sel) sel.value = this.currentStratumId;
            }
            await this.aplicarBlueprint(evt.data.mapData);
          } else if (evt.data && evt.data.type === 'MANIFEST_UPDATED') {
            this.modelTemplates.clear();
            await this.carregarBlueprintPadrao();
          }
        };
      } catch (e) {}
    }

    // 1. Verifica se há mapa editado salvo pelo Orquestrador FBX Forge no cache persistente
    try {
      const cached = localStorage.getItem(storageKey);
      if (cached) {
        const parsed = JSON.parse(cached);
        const isStaleDungeonCache =
          parsed?.topologySolverVersion !== 3 &&
          parsed?.generatorMeta?.topologySolverVersion !== 3;
        if (isStaleDungeonCache) {
          localStorage.removeItem(storageKey);
        } else if (parsed && (Array.isArray(parsed.nodes) || Array.isArray(parsed.pecas))) {
          await this.aplicarBlueprint(parsed);
          return;
        }
      }
    } catch (e) {}

    // 2. Carrega o mapa persistente canônico do Estrato ativo (strata_01_crypt.json ou strata_02_slaughter.json)
    try {
      const cacheVer = (typeof localStorage !== 'undefined' && localStorage.getItem('necro_map_version')) || Date.now();
      const respStrata = await fetch(`${mapFile}?v=${cacheVer}`, { cache: 'no-cache' });
      if (respStrata.ok) {
        const jsonStrata = await respStrata.json();
        await this.aplicarBlueprint(jsonStrata);
        return;
      }
    } catch (e) {}

    // 3. Fallback para blueprint legado ou câmara procedural inicial
    try {
      const resp = await fetch('assets/packs/ato2_talho/mapa_camara_talho_blueprint.json');
      if (resp.ok) {
        const json = await resp.json();
        await this.aplicarBlueprint(json);
      } else {
        this.concluirSalaBox({ gx: 4, gy: 4 }, { gx: 14, gy: 14 });
      }
    } catch (e) {
      this.concluirSalaBox({ gx: 4, gy: 4 }, { gx: 14, gy: 14 });
    }
  }

  togglePlaytest() {
    this.isPlaytest = !this.isPlaytest;
    const btn = document.getElementById('btnPlaytest');

    if (this.isPlaytest) {
      btn.classList.add('active');
      btn.innerHTML = '🛑 Parar Playtest';
      if (this.ghostMesh) this.ghostMesh.visible = false;
      this.spawnPlayerAvatar();
    } else {
      btn.classList.remove('active');
      btn.innerHTML = '⚔️ Modo Explorador';
      if (this.player.mesh) {
        this.scene.remove(this.player.mesh);
        this.player.mesh = null;
      }
      this.updateGhostMesh();
    }
  }

  spawnPlayerAvatar() {
    if (this.player.mesh) this.scene.remove(this.player.mesh);

    const group = new THREE.Group();

    // Corpo de Cavaleiro do Vazio (Representação PBR estilizada)
    const bodyGeo = new THREE.CylinderGeometry(2.5, 3.5, 12, 8);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x991b1b,
      metalness: 0.8,
      roughness: 0.3
    });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 6;
    body.castShadow = true;
    group.add(body);

    const headGeo = new THREE.SphereGeometry(2.5, 8, 8);
    const headMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      metalness: 0.9,
      roughness: 0.2
    });
    const head = new THREE.Mesh(headGeo, headMat);
    head.position.y = 13.5;
    group.add(head);

    // Lanterna de Almas sob o jogador
    const lantern = new THREE.PointLight(0xfbbf24, 2.5, 90, 1.2);
    lantern.position.y = 12;
    group.add(lantern);

    const pos = this.gridToWorld(this.player.x, this.player.y);
    group.position.set(pos.x, 0, pos.z);

    this.scene.add(group);
    this.player.mesh = group;
  }

  updatePlayerMovement() {
    if (!this.isPlaytest || !this.player.mesh) return;

    let dx = 0;
    let dz = 0;

    // Controles WASD / Setas alinhados à isometria
    if (this.keysPressed['w'] || this.keysPressed['arrowup']) {
      dx -= 1;
      dz -= 1;
    }
    if (this.keysPressed['s'] || this.keysPressed['arrowdown']) {
      dx += 1;
      dz += 1;
    }
    if (this.keysPressed['a'] || this.keysPressed['arrowleft']) {
      dx -= 1;
      dz += 1;
    }
    if (this.keysPressed['d'] || this.keysPressed['arrowright']) {
      dx += 1;
      dz -= 1;
    }

    if (dx !== 0 || dz !== 0) {
      const moveVec = new THREE.Vector3(dx, 0, dz).normalize().multiplyScalar(this.player.speed * TILE_SIZE);
      const nextX = this.player.mesh.position.x + moveVec.x;
      const nextZ = this.player.mesh.position.z + moveVec.z;

      // Colisão básica com a grade
      const targetCell = this.worldToGrid(nextX, nextZ);
      let blocked = false;
      if (targetCell) {
        const cellData = this.gridData[targetCell.gx][targetCell.gy];
        if (cellData.objetoId && (cellData.objetoId.includes('parede') || cellData.objetoId.includes('pilar') || cellData.objetoId.includes('porta'))) {
          blocked = true;
        }
      }

      if (!blocked) {
        this.player.mesh.position.x = nextX;
        this.player.mesh.position.z = nextZ;

        // Câmera segue o jogador suavemente (Lerp)
        this.camera.position.x += (this.player.mesh.position.x + 300 - this.camera.position.x) * 0.05;
        this.camera.position.z += (this.player.mesh.position.z + 300 - this.camera.position.z) * 0.05;
      }
    }
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    if (this.isPlaytest) {
      this.updatePlayerMovement();
    }

    // Flicker Orgânico das Chamas das Tochas e Candelabros (Estilo Dark Fantasy)
    if (this.dynamicLightNodes && this.dynamicLightNodes.length > 0) {
      const time = performance.now() * 0.001;
      this.dynamicLightNodes.forEach(item => {
        const noise = Math.sin(time * 12.0 + item.seed) * 0.22 + Math.cos(time * 26.0 + item.seed) * 0.15;
        item.light.intensity = Math.max(0.2, item.baseIntensity + noise);
      });
    }

    this.renderer.render(this.scene, this.camera);
  }
}

// Inicializa o motor ao carregar a página
window.addEventListener('DOMContentLoaded', () => {
  window.dungeonEngine = new DungeonEngine();
});
