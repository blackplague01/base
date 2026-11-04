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
import { TerrainTextureGenerator } from './TerrainTextureGenerator.js';
import { CharacterSystem3D } from './CharacterSystem3D.js';

export class ThreeMapEngineClass {
  constructor() {
    this.canvas = null;
    this.container = null;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.raycaster = null;
    this.mouseNDC = null;

    // Configurações da Câmera Isométrica (Altura Default Próxima às Árvores e Detalhes)
    this.TILE_SIZE = 20; // Tamanho 3D de cada célula
    this.targetCenter = { x: 0, y: 0, z: 0 };
    this.zoom = 1.15; // Zoom default tático próximo às árvores e construções
    this.pitch = 30 * (Math.PI / 180); // 30° de elevação para projeção dimétrica 2:1 pura
    this.currentYaw = 45 * (Math.PI / 180); // Inicia na clássica perspectiva isométrica
    this.targetYaw = 45 * (Math.PI / 180);

    // Grupos da Cena
    this.terrenoGroup = null;
    this.edificiosGroup = null;
    this.criaturasGroup = null;
    this.cursorGroup = null;
    this.luzesGroup = null;
    this.debugGroup = null;

    // Mapas de Malhas Ativas
    this.tileMeshes = new Map(); // "x,y" -> Mesh
    this.edificioMeshes = new Map(); // "x,y" -> Object3D
    this.criaturaMeshes = new Map(); // id -> Object3D
    this.cursorMesh = null;
    this.pickPlane = null;

    // Sistema Soberano de Luz por Infraestrutura (Local PointLights & Halos 3D)
    this.infraLuzes = new Map(); // "x,y" -> { light, halo, corHex, baseIntensity, baseOpacity, phase }
    this._haloTextureCache = new Map(); // corHex -> THREE.CanvasTexture
    this._haloGeom = null;

    // Paleta de Materiais PBR Dark Fantasy + Iluminação Diorama Botânico (Botanics · Sujen Phea)
    this.materiaisTerreno = new Map();
    this.luzSolar = null;
    this.luzAmbiente = null;
    this.luzHemisferio = null;
    this.fillLight = null;
    this.rimLight = null;
    this.pontoLuzMarcante = null;
    this.beaconGroup = null;
    this.luzesEmanacaoPool = []; // Pool de até 4 PointLights sem sombra para santuários/forjas/lanternas

    this.isInitialized = false;
    this.isDragging = false;
    this.isRotating = false;
    this.dragStart = { x: 0, y: 0 };
    this.cameraStartTarget = { x: 0, y: 0, z: 0 };
    this.mouseGrid = { x: -1, y: -1 };

    // Callbacks do Jogo
    this.onTileClick = null;
    this.onTileHover = null;

    // Terreno instanciado: uma InstancedMesh por tipo de solo (poucas draw calls)
    this.terrenoInst = new Map(); // tipo -> { mesh, tiles: Int32Array, count }
    this.tileInfo = new Array(GRID_SIZE * GRID_SIZE).fill(null); // idx -> { tipo, slot }
    this._tmpMatriz = null;
    this._dummy = null;

    // Cache de diferenças: syncGrid só reprocessa tiles que realmente mudaram
    const total = GRID_SIZE * GRID_SIZE;
    this.cacheTerreno = new Array(total).fill(undefined);
    this.cacheElev = new Array(total).fill(undefined);
    this.cacheObjeto = new Array(total).fill(undefined);
    this.cacheNivel = new Array(total).fill(undefined);

    // Recursos compartilhados (evita criar geometria/material por entidade)
    this._fallbackGeom = null;
    this._fallbackMat = null;
    this._xrayMat = null;
    this.modoRaioX = false;
    this.floraMeshes = []; // Malhas botânicas que oscilam com o vento (estilo Botanics)
    this._criaturaCorpoGeom = null;
    this._criaturaCabecaGeom = null;
    this._criaturaCorpoMat = null;
    this._criaturaCabecaMats = new Map(); // tier -> material
    this._carimboCriaturas = 0;

    // Tempo e render sob demanda
    this.tempo = 0; // segundos acumulados de render (substitui Date.now)
    this._acumulado = 0; // dt acumulado entre renders efetivos
    this._ultimoRender = 0;
    this.activeUntil = 0; // até quando renderizar a taxa cheia
    this.IDLE_FRAME_MS = 50; // ~20 fps quando nada interage com a cena
    this._ultimoModoNoite = null;
  }

  /**
   * Marca a cena como "viva": renderiza a taxa cheia pelos próximos `ms` milissegundos.
   * Sem interação, o render cai para IDLE_FRAME_MS e poupa bateria no mobile.
   */
  markDirty(ms = 2000) {
    const limite = (typeof performance !== 'undefined' ? performance.now() : Date.now()) + ms;
    if (limite > this.activeUntil) this.activeUntil = limite;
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
    this.renderer.toneMappingExposure = 1.0; // Exposição calibrada preservando contraste tátil sem lavar os tons escuros

    // 2. Cena Abissal com Fog Atmosférico Calibrado (Névoa Suave Além das Bordas do Domínio)
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x06070a); // Preto ébano estígio
    // Neblina estígia: dissolve as bordas além da grade de 24x24 sem cortar a visão tática próxima
    this.scene.fog = new THREE.Fog(0x06070a, 380, 850);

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
    this.debugGroup = new THREE.Group();

    this.scene.add(this.terrenoGroup);
    this.scene.add(this.edificiosGroup);
    this.scene.add(this.criaturasGroup);
    this.scene.add(this.cursorGroup);
    this.scene.add(this.luzesGroup);
    this.scene.add(this.debugGroup);

    // 6. Configurar Materiais, Terreno Instanciado, Luzes Calibradas e Plano de Pick
    this._tmpMatriz = new THREE.Matrix4();
    this._dummy = new THREE.Object3D();
    this._initMaterials();
    this._initTerrainInstances();
    this._initLighting();
    this._initCursor();
    this._initPickPlane();

    // 7. Eventos de Mouse e Toque
    this._bindEvents();

    // 8. Ouve notificações de modelos FBX recém-carregados
    FBXModelManager.onModelReady((id) => {
      this.refreshBuildingsForId(id);
    });

    // 9. Inicializa o subsistema de animações esqueléticas de personagens (Mixamo SkinnedMesh)
    CharacterSystem3D.init();

    this.isInitialized = true;
    this.markDirty();
    console.log('[ThreeMapEngine] Reino Isométrico 3D ancorado com iluminação focal e fog estígio.');
  }

  /**
   * Prepara os materiais PBR táteis para cada bioma de solo com mapas procedurais e bump maps
   */
  _initMaterials() {
    const tipos = [
      'dark_grass',
      'grass',
      'corrupted_soil',
      'dirt',
      'sand',
      'cobblestone',
      'snow',
      'rock',
      'water_deep',
      'water_shallow'
    ];

    for (const tipo of tipos) {
      const pbr = TerrainTextureGenerator.getMaps(tipo);
      const mat = new THREE.MeshStandardMaterial({
        map: pbr.map,
        bumpMap: pbr.bumpMap,
        bumpScale: pbr.bumpScale || 0.45,
        roughness: tipo === 'cobblestone' ? 0.78 : (tipo.startsWith('water') ? 0.12 : 0.88),
        metalness: tipo.startsWith('water') ? 0.22 : 0.04
      });

      if (tipo === 'dark_grass') {
        mat.emissive = new THREE.Color(0x05140b);
        mat.emissiveIntensity = 0.12;
      } else if (tipo === 'corrupted_soil') {
        mat.emissive = new THREE.Color(0x2e1065);
        mat.emissiveIntensity = 0.35;
      } else if (tipo === 'water_deep') {
        mat.emissive = new THREE.Color(0x041326);
        mat.emissiveIntensity = 0.22;
      }

      this.materiaisTerreno.set(tipo, mat);
    }
  }

  /**
   * Cria uma InstancedMesh por tipo de solo, compartilhando uma única geometria de tile.
   * Cada malha comporta no máximo GRID_SIZE² instâncias; `count` define quantas são desenhadas.
   */
  _initTerrainInstances() {
    const capacidade = GRID_SIZE * GRID_SIZE;
    const geom = new THREE.BoxGeometry(this.TILE_SIZE * 0.99, 10, this.TILE_SIZE * 0.99);

    for (const [tipo, mat] of this.materiaisTerreno.entries()) {
      const mesh = new THREE.InstancedMesh(geom, mat, capacidade);
      mesh.count = 0;
      mesh.receiveShadow = true;
      mesh.castShadow = false; // o solo plano não precisa projetar sombra
      mesh.frustumCulled = false; // instâncias espalhadas: a esfera de contenção base não as cobre
      this.terrenoGroup.add(mesh);
      this.terrenoInst.set(tipo, { mesh, tiles: new Int32Array(capacidade), count: 0 });
    }
  }

  /**
   * Posiciona (ou move de tipo) o tile de índice `idx` na InstancedMesh correta.
   * Remoção por troca com o último slot mantém as instâncias compactas.
   */
  _definirTileTerreno(idx, tipo, gx, gy, elev) {
    if (!this.terrenoInst.has(tipo)) tipo = 'dark_grass';
    const inst = this.terrenoInst.get(tipo);
    let info = this.tileInfo[idx];

    if (info && info.tipo !== tipo) {
      this._removerDoTipo(info.tipo, info.slot);
      info = null;
    }

    if (!info) {
      info = { tipo, slot: inst.count };
      inst.tiles[inst.count] = idx;
      inst.count++;
      inst.mesh.count = inst.count;
      this.tileInfo[idx] = info;
    }

    const offset = (GRID_SIZE - 1) / 2;
    this._dummy.position.set(
      (gx - offset) * this.TILE_SIZE,
      elev * 6 - 5,
      (gy - offset) * this.TILE_SIZE
    );
    this._dummy.updateMatrix();
    inst.mesh.setMatrixAt(info.slot, this._dummy.matrix);
    inst.mesh.instanceMatrix.needsUpdate = true;
  }

  /**
   * Remove a instância do slot informado trocando-a pela última instância ativa do tipo.
   */
  _removerDoTipo(tipo, slot) {
    const inst = this.terrenoInst.get(tipo);
    if (!inst) return;
    const ultimo = inst.count - 1;
    if (slot !== ultimo) {
      const idxMovido = inst.tiles[ultimo];
      inst.mesh.getMatrixAt(ultimo, this._tmpMatriz);
      inst.mesh.setMatrixAt(slot, this._tmpMatriz);
      inst.tiles[slot] = idxMovido;
      this.tileInfo[idxMovido].slot = slot;
    }
    inst.count = ultimo;
    inst.mesh.count = inst.count;
    inst.mesh.instanceMatrix.needsUpdate = true;
  }

  /**
   * Iluminação Global Calibrada Dark Fantasy (Sem Estouros Atmosféricos)
   * Administra sol direcional dourado suave, atmosfera hemisférica balanceada,
   * contraluz de silhueta (rimLight) e baliza rúnica contida.
   */
  _initLighting() {
    // 1. Luz Ambiente Rica e Sombria (Slate Noturno 0x273449 sem lavar os contrastes e texturas)
    this.luzAmbiente = new THREE.AmbientLight(0x273449, 0.28);
    this.luzesGroup.add(this.luzAmbiente);

    // 1.b Luz Hemisférica Calibrada (Céu Dourado Suave 0xfef3c7 + Sombra Pinho Profundo 0x071e13)
    if (typeof THREE.HemisphereLight !== 'undefined') {
      this.luzHemisferio = new THREE.HemisphereLight(0xfef3c7, 0x071e13, 0.28);
      this.luzHemisferio.position.set(0, 320, 0);
      this.luzesGroup.add(this.luzHemisferio);
    }

    // 2. Sol Direcional (Key Light) dourado nítido para projetar relevos de cantaria e terra
    this.luzSolar = new THREE.DirectionalLight(0xffeedb, 1.30);
    this.luzSolar.position.set(200, 360, 180);
    this.luzSolar.castShadow = true;
    // Mapa de sombra adaptativo: 1024² em telas de toque (mobile), 2048² no desktop
    const ehToque = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    const tamSombra = ehToque ? 1024 : 2048;
    this.luzSolar.shadow.mapSize.width = tamSombra;
    this.luzSolar.shadow.mapSize.height = tamSombra;
    this.luzSolar.shadow.camera.near = 50;
    this.luzSolar.shadow.camera.far = 1000;
    const d = 350;
    this.luzSolar.shadow.camera.left = -d;
    this.luzSolar.shadow.camera.right = d;
    this.luzSolar.shadow.camera.top = d;
    this.luzSolar.shadow.camera.bottom = -d;
    this.luzSolar.shadow.bias = -0.0004;
    if ('normalBias' in this.luzSolar.shadow) {
      this.luzSolar.shadow.normalBias = 0.02;
    }
    this.luzesGroup.add(this.luzSolar);

    // 3. Luz de Preenchimento Celeste Suave nas sombras
    this.fillLight = new THREE.DirectionalLight(0x38bdf8, 0.25);
    this.fillLight.position.set(-250, 120, -150);
    this.luzesGroup.add(this.fillLight);

    // 3.b Contraluz Botânica de Silhueta (Rim Light esmeralda para árvores e telhados)
    this.rimLight = new THREE.DirectionalLight(0x86efac, 0.35);
    this.rimLight.position.set(-180, 160, -220);
    this.luzesGroup.add(this.rimLight);

    // 4. BALIZA FOCAL RÚNICA (Chama Mística Suave e Contida sem Queimar o Solo)
    this.pontoLuzMarcante = new THREE.PointLight(0xfbbf24, 1.4, 160, 2.0);
    this.pontoLuzMarcante.position.set(0, 32, 0);
    this.pontoLuzMarcante.castShadow = false;
    this.luzesGroup.add(this.pontoLuzMarcante);

    // 5. Geometria da Baliza Rúnica Focal (Beacon Físico Visível)
    this.beaconGroup = new THREE.Group();
    this.beaconGroup.position.set(0, 32, 0);

    const coreGeom = new THREE.OctahedronGeometry(2.6, 0);
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb });
    const coreMesh = new THREE.Mesh(coreGeom, coreMat);
    this.beaconGroup.add(coreMesh);

    const haloGeom = new THREE.RingGeometry(3.8, 4.8, 24);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.82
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
   * Mantém a altura default de enquadramento próxima às copas das árvores e detalhes dos edifícios.
   */
  updateCameraProjection() {
    if (!this.container || !this.camera) return;
    const width = this.container.clientWidth || 800;
    const height = this.container.clientHeight || 600;
    const aspect = width / height;

    // Span calibrado em 260 para garantir visão tática diorama próxima dos itens e árvores
    const baseSpan = 260;
    const currentSpan = baseSpan / Math.max(0.65, this.zoom);

    this.camera.left = (-currentSpan * aspect) / 2;
    this.camera.right = (currentSpan * aspect) / 2;
    this.camera.top = currentSpan / 2;
    this.camera.bottom = -currentSpan / 2;
    this.camera.updateProjectionMatrix();

    if (this.renderer) {
      this.renderer.setSize(width, height, false);
    }
    this.markDirty();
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
   * Sincroniza o 3D com a matriz do jogo reprocessando APENAS os tiles que mudaram
   * (terreno, elevação, objeto ou nível), comparando com o cache da última sincronização.
   */
  syncGrid(grid) {
    if (!grid || !this.isInitialized) return;

    let mudou = false;

    for (let x = 0; x < GRID_SIZE; x++) {
      for (let y = 0; y < GRID_SIZE; y++) {
        const idx = x * GRID_SIZE + y;
        const c = grid[x][y];
        const elev = c.elevacao || 0;
        const objeto = c.objeto || null;
        const nivel = c.nivel || 1;

        // 1. Terreno: só mexe na instância se o solo ou a elevação mudaram
        if (this.cacheTerreno[idx] !== c.terreno || this.cacheElev[idx] !== elev) {
          this.cacheTerreno[idx] = c.terreno;
          this.cacheElev[idx] = elev;
          this._definirTileTerreno(idx, c.terreno, x, y, elev);
          mudou = true;
        }

        // 2. Edifício / árvore / prop: só reprocessa se o objeto ou o nível mudaram
        //    (ou se o modelo FBX ainda não chegou e precisa de nova tentativa de carga)
        const pendente = objeto && !this._edificioCompleto(x, y);
        const objetoMudou = this.cacheObjeto[idx] !== objeto || this.cacheNivel[idx] !== nivel;
        if (objetoMudou || pendente) {
          this.cacheObjeto[idx] = objeto;
          this.cacheNivel[idx] = nivel;
          this.updateBuildingTile(x, y, objeto, nivel);
          if (objetoMudou) mudou = true;
        }
      }
    }

    if (mudou) {
      this._sincronizarLuzesEmanacao();
      this._reconstruirListaFlora();
      this.markDirty();
    }
  }

  /**
   * Reconstrói a lista compacta de malhas botânicas para oscilação de vento (Botanics wind sway)
   */
  _reconstruirListaFlora() {
    this.floraMeshes.length = 0;
    for (const [, mesh] of this.edificioMeshes.entries()) {
      if (mesh.userData && mesh.userData.isFlora) {
        this.floraMeshes.push(mesh);
      }
    }
  }

  /**
   * Ativa ou desativa a Visão Espectral (Raio-X) nas estruturas 3D
   */
  setXRayMode(ativo) {
    this.modoRaioX = !!ativo;
    if (!this._xrayMat && typeof THREE !== 'undefined' && THREE.MeshStandardMaterial) {
      this._xrayMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: new THREE.Color(0x0284c7),
        emissiveIntensity: 0.55,
        roughness: 0.2,
        wireframe: true,
        transparent: true,
        opacity: 0.45
      });
    }
    for (const [, obj3D] of this.edificioMeshes.entries()) {
      this._aplicarMaterialRaioX(obj3D, this.modoRaioX);
    }
    this.markDirty();
  }

  _aplicarMaterialRaioX(obj3D, ativo) {
    if (!obj3D || !obj3D.traverse) return;
    obj3D.traverse((child) => {
      if (child.isMesh) {
        if (!child.userData) child.userData = {};
        if (!child.userData.origMaterial) {
          child.userData.origMaterial = child.material;
        }
        child.material = (ativo && this._xrayMat) ? this._xrayMat : child.userData.origMaterial;
      }
    });
  }

  /**
   * Posiciona até 4 PointLights sem sombra sobre estruturas com emanação luminosa (forjas, altares, lanternas, talho)
   */
  _sincronizarLuzesEmanacao() {
    if (!this.luzesEmanacaoPool || this.luzesEmanacaoPool.length === 0) return;
    let slot = 0;
    const maxSlots = this.luzesEmanacaoPool.length;

    for (const [, mesh] of this.edificioMeshes.entries()) {
      if (slot >= maxSlots) break;
      const id = mesh.userData.objetoId;
      const def = CATALOGO[id];
      if (!def || !def.luz) continue;
      // Evita duplicar a baliza central no exato centro (12,12)
      if (mesh.userData.gx === 12 && mesh.userData.gy === 12) continue;

      const pt = this.luzesEmanacaoPool[slot++];
      const wpos = this.gridToWorld(mesh.userData.gx, mesh.userData.gy, 0);
      pt.position.set(wpos.x, wpos.y + 18, wpos.z);

      const corStr = String(def.luz[3] || '');
      let hexCor = 0xf59e0b;
      if (corStr.includes('220,38,38') || corStr.includes('244,63,94')) hexCor = 0xef4444;
      else if (corStr.includes('192,132,252') || corStr.includes('168,85,247') || corStr.includes('147,51,234')) hexCor = 0xa855f7;
      else if (corStr.includes('34,211,238') || corStr.includes('56,189,248')) hexCor = 0x38bdf8;
      else if (corStr.includes('74,222,128')) hexCor = 0x4ade80;

      pt.color.setHex(hexCor);
      pt.userData.baseIntensity = 2.2;
      pt.intensity = 2.2;
      pt.visible = true;
    }

    for (let i = slot; i < maxSlots; i++) {
      const pt = this.luzesEmanacaoPool[i];
      pt.visible = false;
      pt.intensity = 0;
      pt.userData.baseIntensity = 0;
    }
  }

  /**
   * Indica se o tile já tem seu modelo FBX real montado (e não o volume provisório).
   */
  _edificioCompleto(gx, gy) {
    const existing = this.edificioMeshes.get(`${gx},${gy}`);
    return !!(existing && existing.userData.isFBX);
  }

  /**
   * Atualiza ou instancia o modelo FBX 3D de um tile específico
   */
  updateBuildingTile(gx, gy, objetoId, nivel = 1) {
    const key = `${gx},${gy}`;
    const existing = this.edificioMeshes.get(key);

    if (!objetoId) {
      if (existing) {
        this._removerLuzInfraestrutura(key);
        if (existing.userData && existing.userData.hitCollider) {
          this.edificiosGroup.remove(existing.userData.hitCollider);
          if (existing.userData.hitCollider.geometry) existing.userData.hitCollider.geometry.dispose();
          if (existing.userData.hitCollider.material) existing.userData.hitCollider.material.dispose();
        }
        this.edificiosGroup.remove(existing);
        this.edificioMeshes.delete(key);
      }
      return;
    }

    // Se já é o mesmo objeto montado e já é um FBX completo, preserva
    if (existing && existing.userData.objetoId === objetoId && existing.userData.nivel === nivel && existing.userData.isFBX) {
      return;
    }

    // Volume provisório do mesmo objeto: só retenta a carga do FBX, sem recriar a malha
    if (existing && existing.userData.objetoId === objetoId && existing.userData.nivel === nivel && !existing.userData.isFBX) {
      const dados = FBXModelManager.getModelData(objetoId);
      if (!dados || !dados.fbxObject) {
        FBXModelManager.loadModel(objetoId);
        return;
      }
    }

    if (existing) {
      this._removerLuzInfraestrutura(key);
      if (existing.userData && existing.userData.hitCollider) {
        this.edificiosGroup.remove(existing.userData.hitCollider);
        if (existing.userData.hitCollider.geometry) existing.userData.hitCollider.geometry.dispose();
        if (existing.userData.hitCollider.material) existing.userData.hitCollider.material.dispose();
      }
      this.edificiosGroup.remove(existing);
      this.edificioMeshes.delete(key);
    }

    const wpos = this.gridToWorld(gx, gy, 0);

    // Consulta o modelo FBX real do gerenciador
    const fbxData = FBXModelManager.getModelData(objetoId);
    let obj3D = null;
    let isFBX = false;
    const idStr = String(objetoId);
    const isFlora = (
      idStr === 'tree' ||
      idStr === 'pine' ||
      idStr === 'oak' ||
      idStr === 'flowers' ||
      idStr === 'stump' ||
      idStr.startsWith('flora_')
    );
    const windPhase = gx * 0.73 + gy * 1.17;
    let escalaCalculada = 1.0;

    if (fbxData && fbxData.fbxObject) {
      obj3D = fbxData.fbxObject.clone(true);
      isFBX = true;

      // Normaliza escala proporcional à célula 3D + variação orgânica determinística para flora (Botanics)
      const maxDim = Math.max(fbxData.dimensions.x, fbxData.dimensions.z) || 30;
      const targetSize = this.TILE_SIZE * 0.88;
      const fatorOrg = isFlora ? (0.91 + ((gx * 19 + gy * 43) % 18) * 0.01) : 1.0;
      escalaCalculada = (targetSize / maxDim) * fatorOrg;

      obj3D.scale.set(escalaCalculada, escalaCalculada, escalaCalculada);
      obj3D.position.set(wpos.x, wpos.y, wpos.z);
      if (isFlora && obj3D.rotation) {
        obj3D.rotation.y = ((gx * 73 + gy * 37) % 8) * (Math.PI / 4);
      }
      obj3D.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          if (!child.userData) child.userData = {};
          if (!child.userData.origMaterial) {
            child.userData.origMaterial = child.material;
          }
          child.userData.gx = gx;
          child.userData.gy = gy;
          child.userData.objetoId = objetoId;
        }
      });
    } else {
      // Dispara o carregamento do FBX real se ainda pendente
      FBXModelManager.loadModel(objetoId);

      // Fallback volumétrico temporário enquanto a malha 3D carrega (geometria/material compartilhados)
      const h = 14;
      if (!this._fallbackGeom) {
        this._fallbackGeom = new THREE.BoxGeometry(this.TILE_SIZE * 0.65, h, this.TILE_SIZE * 0.65);
        this._fallbackMat = new THREE.MeshStandardMaterial({
          color: 0x475569,
          roughness: 0.8
        });
      }
      obj3D = new THREE.Mesh(this._fallbackGeom, this._fallbackMat);
      obj3D.position.set(wpos.x, wpos.y + h / 2, wpos.z);
      obj3D.userData = { gx, gy, objetoId };
    }

    // Hit-Collider Físico 3D Soberano: volume cúbico que envolve o objeto e intercepta Raycasts com 100% de precisão
    let colAlt = 20;
    if (isFBX && fbxData && fbxData.dimensions && fbxData.dimensions.y > 0) {
      colAlt = Math.max(fbxData.dimensions.y * escalaCalculada, 18);
    }
    const colLarg = this.TILE_SIZE * 0.94;
    const hitGeom = new THREE.BoxGeometry(colLarg, colAlt, colLarg);
    const hitMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false
    });
    const hitCollider = new THREE.Mesh(hitGeom, hitMat);
    hitCollider.position.set(wpos.x, colAlt / 2, wpos.z);
    hitCollider.name = `hit_collider_${gx}_${gy}`;
    hitCollider.userData = { gx, gy, objetoId, isHitCollider: true };

    obj3D.userData = { objetoId, nivel, gx, gy, isFBX, isFlora, windPhase, hitCollider };
    if (this.modoRaioX) {
      this._aplicarMaterialRaioX(obj3D, true);
    }
    this.edificiosGroup.add(obj3D);
    this.edificiosGroup.add(hitCollider);
    this.edificioMeshes.set(key, obj3D);

    // Anexa emissão de luz e halo de solo se a infraestrutura possuir definição de luz
    this._anexarLuzInfraestrutura(key, obj3D, objetoId, gx, gy);

    this.markDirty();
  }

  /**
   * Converte uma string de cor (hex ou rgba) em número hexadecimal Three.js
   */
  _parseColorHex(corStr) {
    if (!corStr) return 0xfbbf24;
    if (typeof corStr === 'number') return corStr;
    const str = String(corStr).trim();
    if (str.startsWith('#')) {
      return parseInt(str.slice(1), 16);
    }
    const match = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
    if (match) {
      const r = parseInt(match[1], 10);
      const g = parseInt(match[2], 10);
      const b = parseInt(match[3], 10);
      return (r << 16) | (g << 8) | b;
    }
    return 0xfbbf24;
  }

  /**
   * Cria ou reutiliza uma textura radial de luz suave para o halo de chão com blending aditivo
   */
  _obterTexturaHalo(corHex) {
    if (this._haloTextureCache.has(corHex)) {
      return this._haloTextureCache.get(corHex);
    }
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    const c = new THREE.Color(corHex);
    const r = Math.round(c.r * 255);
    const g = Math.round(c.g * 255);
    const b = Math.round(c.b * 255);

    const grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 31);
    grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.88)`);
    grad.addColorStop(0.35, `rgba(${r}, ${g}, ${b}, 0.45)`);
    grad.addColorStop(0.72, `rgba(${r}, ${g}, ${b}, 0.12)`);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);

    const tex = new THREE.CanvasTexture(canvas);
    this._haloTextureCache.set(corHex, tex);
    return tex;
  }

  /**
   * Anexa a fonte de luz pontual e o halo emissivo de chão para uma infraestrutura
   */
  _anexarLuzInfraestrutura(key, obj3D, objetoId, gx, gy) {
    const def = CATALOGO ? CATALOGO[objetoId] : null;
    if (!def || !def.luz) return;

    // Remove eventual luz anterior desta célula
    this._removerLuzInfraestrutura(key);

    const [offsetX, offsetY, raioOriginal, corStr] = def.luz;
    const corHex = this._parseColorHex(corStr);
    const raioMundo = Math.min(Math.max(raioOriginal * 0.72, 22), 48);

    // 1. Halo de Chão Emissivo (Ground Light Disc com Additive Blending fiel ao backup 2D)
    let haloMesh = null;
    const tex = this._obterTexturaHalo(corHex);
    if (tex) {
      if (!this._haloGeom) {
        this._haloGeom = new THREE.PlaneGeometry(1, 1);
        this._haloGeom.rotateX(-Math.PI / 2);
      }
      const haloMat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.55
      });
      haloMesh = new THREE.Mesh(this._haloGeom, haloMat);
      haloMesh.position.set(0, 0.25, 0);
      haloMesh.scale.set(raioMundo, 1, raioMundo);
      obj3D.add(haloMesh);
    }

    // 2. PointLight Local Dinâmica Suave (sem sombras para alta taxa de quadros e sem estourar o cenário)
    const alturaLuz = Math.min(Math.max(-offsetY * 0.45, 8), 24);
    const pointLight = new THREE.PointLight(corHex, 0.85, raioMundo * 1.5, 2.0);
    pointLight.position.set(offsetX * 0.35, alturaLuz, 0);
    pointLight.castShadow = false;
    obj3D.add(pointLight);

    const phase = (gx * 37 + gy * 71) % 12;
    this.infraLuzes.set(key, {
      light: pointLight,
      halo: haloMesh,
      corHex,
      baseIntensity: 0.85,
      baseOpacity: 0.55,
      phase
    });
  }

  /**
   * Remove luz e halo de infraestrutura quando a célula é limpa ou demolida
   */
  _removerLuzInfraestrutura(key) {
    const item = this.infraLuzes.get(key);
    if (item) {
      if (item.light && item.light.parent) item.light.parent.remove(item.light);
      if (item.halo && item.halo.parent) item.halo.parent.remove(item.halo);
      this.infraLuzes.delete(key);
    }
  }

  /**
   * Re-instancia modelos quando o FBXLoader conclui o carregamento assíncrono
   */
  refreshBuildingsForId(objetoId) {
    this.markDirty();
    for (const [key, mesh] of this.edificioMeshes.entries()) {
      const currentId = mesh.userData.objetoId;
      if (currentId === objetoId || FBXModelManager.getFBXFileName(currentId) === objetoId) {
        const [gx, gy] = key.split(',').map(Number);
        this.updateBuildingTile(gx, gy, currentId, mesh.userData.nivel);
      }
    }
    this._reconstruirListaFlora();
  }

  /**
   * Sincroniza a posição, tier e animações 3D reais dos servos e colonos (Mixamo SkinnedMesh)
   */
  syncCreatures(criaturas) {
    if (!criaturas || !this.isInitialized) return;

    // Carimbo por frame: evita alocar um Set de ids ativos a cada chamada
    const carimbo = ++this._carimboCriaturas;
    const offset = (GRID_SIZE - 1) / 2;
    const tile = this.TILE_SIZE;
    const idsAtivos = [];

    for (let i = 0; i < criaturas.length; i++) {
      const cr = criaturas[i];
      idsAtivos.push(cr.id);
      const tier = TIERS_EVOLUCAO[cr.tier] ? cr.tier : 1;
      const posX = (cr.x - offset) * tile;
      const posZ = (cr.y - offset) * tile;

      // 1. Tenta posicionar e animar via SkinnedMesh 3D (Mixamo)
      const item3D = CharacterSystem3D.obterOuCriarCriatura(cr.id, tier, this.criaturasGroup);
      if (item3D) {
        CharacterSystem3D.atualizarServo(cr.id, cr, posX, posZ, 0.016);

        // Se existia um fallback antigo de cápsula, remove para dar lugar ao modelo 3D real
        if (this.criaturaMeshes.has(cr.id)) {
          const oldMesh = this.criaturaMeshes.get(cr.id);
          this.criaturasGroup.remove(oldMesh);
          this.criaturaMeshes.delete(cr.id);
        }

        this.markDirty(300);
        continue;
      }

      // 2. Fallback de cápsula provisória caso os FBX de personagens ainda estejam carregando
      if (!this._criaturaCorpoGeom) {
        this._criaturaCorpoGeom = new THREE.CylinderGeometry(1.6, 2.4, 7, 8);
        this._criaturaCabecaGeom = new THREE.SphereGeometry(1.9, 8, 8);
        this._criaturaCorpoMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
      }

      let mesh = this.criaturaMeshes.get(cr.id);
      if (!mesh) {
        mesh = new THREE.Group();

        const body = new THREE.Mesh(this._criaturaCorpoGeom, this._criaturaCorpoMat);
        body.position.y = 3.5;
        mesh.add(body);

        // Crânio / Aura com emissão rúnica da casta (material compartilhado por tier)
        const head = new THREE.Mesh(this._criaturaCabecaGeom, this._materialCabecaTier(tier));
        head.position.y = 8;
        mesh.add(head);

        mesh.userData = { id: cr.id, tier, cabeca: head, corpo: body, px: NaN, py: NaN, carimbo };
        body.userData = mesh.userData;
        head.userData = mesh.userData;
        this.criaturasGroup.add(mesh);
        this.criaturaMeshes.set(cr.id, mesh);
        this.markDirty(300);
      } else if (mesh.userData.tier !== tier) {
        // Evolução de casta: troca o material da cabeça sem recriar a criatura
        mesh.userData.tier = tier;
        mesh.userData.cabeca.material = this._materialCabecaTier(tier);
        this.markDirty(300);
      }

      mesh.userData.carimbo = carimbo;

      if (mesh.userData.px !== cr.x || mesh.userData.py !== cr.y) {
        mesh.userData.px = cr.x;
        mesh.userData.py = cr.y;
        mesh.position.set(posX, 0, posZ);
        this.markDirty(300);
      }
    }

    // Limpa criaturas órfãs (mortas ou dissolvidas) em ambos os subsistemas
    CharacterSystem3D.limparOrfas(idsAtivos, this.criaturasGroup);
    if (this.criaturaMeshes.size !== criaturas.length) {
      this.criaturaMeshes.forEach(this._removerCriaturaOrfa, this);
    }
  }

  /**
   * Callback de Map.forEach: remove a criatura cujo carimbo não foi renovado neste frame.
   */
  _removerCriaturaOrfa(mesh, id) {
    if (mesh.userData.carimbo !== this._carimboCriaturas) {
      this.criaturasGroup.remove(mesh);
      this.criaturaMeshes.delete(id);
      this.markDirty(300);
    }
  }

  /**
   * Material emissivo da cabeça por casta, criado uma vez e reutilizado.
   */
  _materialCabecaTier(tier) {
    let mat = this._criaturaCabecaMats.get(tier);
    if (!mat) {
      const tierDef = TIERS_EVOLUCAO[tier] || TIERS_EVOLUCAO[1];
      const cor = new THREE.Color(tierDef.cor || 0xfbbf24);
      mat = new THREE.MeshStandardMaterial({
        color: cor,
        emissive: cor.clone(),
        emissiveIntensity: 0.8
      });
      this._criaturaCabecaMats.set(tier, mat);
    }
    return mat;
  }

  /**
   * Controles de Câmera: Rotação para a esquerda (Q / Botão HUD)
   */
  rotateLeft() {
    this.targetYaw -= Math.PI / 4; // 45° de rotação suave
    this.markDirty();
  }

  /**
   * Controles de Câmera: Rotação para a direita (E / Botão HUD)
   */
  rotateRight() {
    this.targetYaw += Math.PI / 4;
    this.markDirty();
  }

  /**
   * Centraliza a câmera no coração do reino preservando a altura default próxima aos itens
   */
  centerCamera() {
    this.targetCenter.x = 0;
    this.targetCenter.y = 0;
    this.targetCenter.z = 0;
    this.targetYaw = 45 * (Math.PI / 180);
    this.zoom = 1.15; // Altura default tática próxima às árvores e construções
    this.updateCameraProjection();
    this._updateCameraTransform();
    this.markDirty();
  }

  /**
   * Atualiza a posição cartesiana e a matriz da câmera baseada em targetCenter, pitch e currentYaw
   */
  _updateCameraTransform() {
    if (!this.camera) return;
    const dist = 600;
    const cx = this.targetCenter.x + dist * Math.cos(this.pitch) * Math.sin(this.currentYaw);
    const cy = this.targetCenter.y + dist * Math.sin(this.pitch);
    const cz = this.targetCenter.z + dist * Math.cos(this.pitch) * Math.cos(this.currentYaw);

    this.camera.position.set(cx, cy, cz);
    this.camera.lookAt(this.targetCenter.x, this.targetCenter.y, this.targetCenter.z);
    if (typeof this.camera.updateMatrixWorld === "function") {
      this.camera.updateMatrixWorld(true);
    }
  }

  /**
   * Executa Zoom-to-Cursor centrado no ponto do terreno sob o ponteiro do mouse ou toque.
   * Preserva a estabilidade visual do ponto do mundo 3D diretamente sob o cursor.
   */
  zoomToCursor(screenX, screenY, zoomFactor) {
    if (!this.canvas || !this.camera || !this.raycaster || !this.pickPlane) {
      this.zoom = Math.min(Math.max(this.zoom * zoomFactor, 0.25), 4.0);
      this.updateCameraProjection();
      return;
    }

    const rect = this.canvas.getBoundingClientRect();
    const ndcX = ((screenX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((screenY - rect.top) / rect.height) * 2 + 1;

    // 1. Raycast antes do zoom para capturar o ponto exato no plano Y=0
    this._updateCameraTransform();
    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
    const hitsBefore = this.raycaster.intersectObject(this.pickPlane);

    let pBefore = null;
    if (hitsBefore.length > 0) {
      pBefore = hitsBefore[0].point.clone();
    }

    // 2. Aplica o novo zoom com limites estritos (evita encolhimento excessivo além da escala tática)
    const novoZoom = Math.min(Math.max(this.zoom * zoomFactor, 0.65), 3.2);
    if (Math.abs(novoZoom - this.zoom) < 0.001) return;
    this.zoom = novoZoom;
    this.updateCameraProjection();

    // 3. Raycast após o zoom para compensar o deslocamento do targetCenter
    if (pBefore) {
      this._updateCameraTransform();
      this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
      const hitsAfter = this.raycaster.intersectObject(this.pickPlane);

      if (hitsAfter.length > 0) {
        const pAfter = hitsAfter[0].point;
        this.targetCenter.x += (pBefore.x - pAfter.x);
        this.targetCenter.z += (pBefore.z - pAfter.z);
        this._updateCameraTransform();
      }
    }

    this._updateRaycastHover();
    this.markDirty(500);
  }

  /**
   * Ligações de Eventos de Interação (Pan, Rotação Livre, Zoom, Raycasting)
   */
  _bindEvents() {
    if (!this.canvas) return;

    // Movimento do Mouse (Picking & Retícula)
    this.canvas.addEventListener('pointermove', (e) => {
      this.markDirty(600);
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
      this.markDirty();
      const rect = this.canvas.getBoundingClientRect();
      this.mouseNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.mouseNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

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

    // Zoom Contínuo com a Roda do Mouse (Zoom-to-Cursor Soberano)
    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const zoomFactor = e.deltaY < 0 ? 1.14 : 0.88;
      this.zoomToCursor(e.clientX, e.clientY, zoomFactor);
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
   * Calcula a célula da grade sob o ponteiro via Raycasting no plano 3D e nos objetos físicos
   */
  _updateRaycastHover() {
    if (!this.raycaster || !this.camera || !this.pickPlane) return;

    this.raycaster.setFromCamera(this.mouseNDC, this.camera);

    let targetGridX = -1;
    let targetGridY = -1;
    let menorDistancia = Infinity;

    // 1. Prioridade A: Interseção com Edifícios, Modelos FBX, Árvores e Hit-Colliders
    if (this.edificiosGroup && this.edificiosGroup.children.length > 0) {
      const hitsEdifs = this.raycaster.intersectObjects(this.edificiosGroup.children, true);
      if (hitsEdifs.length > 0) {
        for (let i = 0; i < hitsEdifs.length; i++) {
          const hit = hitsEdifs[i];
          let curr = hit.object;
          let gx = -1, gy = -1;
          while (curr && curr !== this.edificiosGroup) {
            if (curr.userData && curr.userData.gx !== undefined && curr.userData.gy !== undefined) {
              gx = curr.userData.gx;
              gy = curr.userData.gy;
              break;
            }
            curr = curr.parent;
          }
          if (gx >= 0 && gx < GRID_SIZE && gy >= 0 && gy < GRID_SIZE) {
            targetGridX = gx;
            targetGridY = gy;
            menorDistancia = hit.distance;
            break;
          }
        }
      }
    }

    // 2. Prioridade B: Interseção com Criaturas / Servos
    if (this.criaturasGroup && this.criaturasGroup.children.length > 0) {
      const hitsCriaturas = this.raycaster.intersectObjects(this.criaturasGroup.children, true);
      if (hitsCriaturas.length > 0 && hitsCriaturas[0].distance < menorDistancia) {
        let curr = hitsCriaturas[0].object;
        while (curr && curr !== this.criaturasGroup) {
          if (curr.userData && !isNaN(curr.userData.px) && !isNaN(curr.userData.py)) {
            const cgx = Math.round(curr.userData.px);
            const cgy = Math.round(curr.userData.py);
            if (cgx >= 0 && cgx < GRID_SIZE && cgy >= 0 && cgy < GRID_SIZE) {
              targetGridX = cgx;
              targetGridY = cgy;
              menorDistancia = hitsCriaturas[0].distance;
              break;
            }
          }
          curr = curr.parent;
        }
      }
    }

    // 3. Prioridade C: Interseção com o Plano do Solo (quando o raio não colide com objetos superiores)
    const hitsChao = this.raycaster.intersectObject(this.pickPlane);
    if (hitsChao.length > 0 && hitsChao[0].distance < menorDistancia) {
      const p = hitsChao[0].point;
      const g = this.worldToGrid(p.x, p.z);
      if (g.x >= 0 && g.x < GRID_SIZE && g.y >= 0 && g.y < GRID_SIZE) {
        targetGridX = g.x;
        targetGridY = g.y;
      }
    }

    if (targetGridX >= 0 && targetGridX < GRID_SIZE && targetGridY >= 0 && targetGridY < GRID_SIZE) {
      this.mouseGrid.x = targetGridX;
      this.mouseGrid.y = targetGridY;

      const wpos = this.gridToWorld(targetGridX, targetGridY, 0);
      this.cursorMesh.position.set(wpos.x, wpos.y + 0.3, wpos.z);
      this.cursorMesh.visible = true;

      if (this.onTileHover) {
        this.onTileHover(targetGridX, targetGridY);
      }
      return;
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

    // 0. Render sob demanda: sem interação nem mudança, cai para IDLE_FRAME_MS (~20 fps)
    const agora = performance.now();
    this._acumulado += dt;
    if (this._ultimoModoNoite !== modoNoite) {
      this._ultimoModoNoite = modoNoite;
      this.markDirty();
    }
    // Mantém o render fluido a 60 fps se houver personagens 3D animando
    if (CharacterSystem3D && CharacterSystem3D.instances && CharacterSystem3D.instances.size > 0) {
      this.activeUntil = Math.max(this.activeUntil, agora + 250);
    }
    if (agora >= this.activeUntil && (agora - this._ultimoRender) < this.IDLE_FRAME_MS) return;

    // Passo efetivo desde o último render real (limitado para evitar saltos após aba oculta)
    const passo = Math.min(this._acumulado, 0.1);
    this._acumulado = 0;
    this._ultimoRender = agora;
    this.tempo += passo;

    // 1. Interpolação Suave do Ângulo de Rotação (independente do framerate)
    const yawDiff = this.targetYaw - this.currentYaw;
    if (Math.abs(yawDiff) > 0.0005) {
      this.currentYaw += yawDiff * (1 - Math.pow(1 - 0.12, passo * 60));
      this.markDirty(300);
    } else {
      this.currentYaw = this.targetYaw;
    }

    // 2. Posicionamento da Câmera em Órbita Isométrica
    this._updateCameraTransform();

    // 3. Ajuste Dinâmico da Iluminação Solar, Hemisférica e Contraluz Botânica (Sem Estouro)
    if (this.luzSolar) {
      const sunAngle = this.currentYaw + (modoNoite ? Math.PI : 0.6);
      const sx = Math.sin(sunAngle) * 280;
      const sz = Math.cos(sunAngle) * 280;
      this.luzSolar.position.set(sx, modoNoite ? 85 : 360, sz);
      if (this.luzSolar.color && this.luzSolar.color.setHex) {
        this.luzSolar.color.setHex(modoNoite ? 0x6366f1 : 0xffeedb);
      }
      this.luzSolar.intensity = modoNoite ? 0.28 : 1.35; // Contido para preservar contrastes sem queimar o solo

      if (this.rimLight) {
        this.rimLight.position.set(-sx * 0.75, 160, -sz * 0.75);
        this.rimLight.color.setHex(modoNoite ? 0xa855f7 : 0x86efac);
        this.rimLight.intensity = modoNoite ? 0.25 : 0.35;
      }
    }

    if (this.luzHemisferio) {
      this.luzHemisferio.color.setHex(modoNoite ? 0x312e81 : 0xffedd5);
      if (this.luzHemisferio.groundColor) {
        this.luzHemisferio.groundColor.setHex(modoNoite ? 0x0f172a : 0x14532d);
      }
      this.luzHemisferio.intensity = modoNoite ? 0.16 : 0.42;
    }

    if (this.luzAmbiente) {
      this.luzAmbiente.color.setHex(modoNoite ? 0x1e1b4b : 0x94a3b8);
      this.luzAmbiente.intensity = modoNoite ? 0.12 : 0.26;
    }

    // 4. Pulsação e Rotação da Baliza Rúnica Focal (Contida e Suave)
    if (this.pontoLuzMarcante) {
      const pulse = Math.sin(this.tempo * 2.5);
      this.pontoLuzMarcante.intensity = (modoNoite ? 1.6 : 1.2) + pulse * 0.22;

      if (this.beaconGroup) {
        this.beaconGroup.rotation.y += 0.9 * passo; // 0,9 rad/s (equivale aos 0,015 rad/frame a 60 fps)
        this.beaconGroup.position.y = 32 + pulse * 1.2;
      }
    }

    // 4.b Animação Orgânica de Tremulação (Flicker) das Luzes de Cada Infraestrutura do Domínio
    if (this.infraLuzes && this.infraLuzes.size > 0) {
      this.infraLuzes.forEach((item) => {
        const osc = Math.sin(this.tempo * 4.6 + item.phase) * 0.12 + Math.cos(this.tempo * 2.1 + item.phase) * 0.06;
        if (item.light) {
          const mult = modoNoite ? 1.35 : 0.82;
          item.light.intensity = mult * (item.baseIntensity + osc);
        }
        if (item.halo && item.halo.material) {
          const multOp = modoNoite ? 1.3 : 0.75;
          item.halo.material.opacity = multOp * (item.baseOpacity + osc * 0.15);
        }
      });
    }

    // 4.b Oscilação Orgânica de Vento nas Copas Botânicas (Botanics Wind Sway)
    if (this.floraMeshes && this.floraMeshes.length > 0) {
      for (let i = 0; i < this.floraMeshes.length; i++) {
        const fm = this.floraMeshes[i];
        if (fm.rotation && fm.userData) {
          fm.rotation.z = Math.sin(this.tempo * 1.85 + fm.userData.windPhase) * 0.024;
        }
      }
    }

    // 5. Sincronização do Fog com Ciclo Noturno
    if (this.scene.fog) {
      this.scene.fog.color.setHex(modoNoite ? 0x030305 : 0x06070a);
    }

    // 5.b Atualização dos AnimationMixers de Personagens (Mixamo SkinnedMesh)
    CharacterSystem3D.update(passo);

    // 6. Renderização WebGL pura
    this.renderer.render(this.scene, this.camera);
  }
}

export const ThreeMapEngine = new ThreeMapEngineClass();
