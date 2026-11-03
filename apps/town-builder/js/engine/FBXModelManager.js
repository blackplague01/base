/**
 * FBX MODEL MANAGER · O ARQUITETO DO VAZIO
 * Sistema Soberano de Carregamento, Parsing e Renderização Isométrica 2:1 de Modelos FBX 3D Reais.
 * Carrega a geometria real (.fbx) via THREE.FBXLoader, normaliza escalas e malhas,
 * e gera projeções isométricas puras (30° elevação, 45° azimute) com iluminação dark fantasy.
 */

import { CATALOGO } from '../data/DB_Catalogo.js';

class FBXModelManagerClass {
  constructor() {
    this.models = new Map(); // id -> { fbxObject, spriteCanvas, width, height, anchorY, meta }
    this.loadingPromises = new Map(); // id -> Promise
    this.offscreenRenderer = null;
    this.offscreenScene = null;
    this.offscreenCamera = null;
    this.offscreenCanvas = null;
    this.isInitialized = false;
    this.renderSize = 256; // Resolução do render offscreen
    this.onModelReadyCallbacks = [];
    
    // Mapeamento canônico de fallback para IDs legados
    this.idToFbxMap = {
      shack: "infra_cela_habitacao_tipo1_era1_nv1.fbx",
      cottage: "infra_cela_habitacao_tipo1_era1_nv2.fbx",
      stockpile: "infra_celeiro_provisoes_era1_nv1.fbx",
      granary: "infra_celeiro_provisoes_era1_nv2.fbx",
      tower: "militar_bastilha_flecheiros_era1_nv1.fbx",
      tree: "flora_carvalho_ancestral_1.fbx",
      pine: "flora_pinheiro_sombrio.fbx",
      oak: "flora_carvalho_ancestral_2.fbx",
      nexus_void: "poi_nexus_primordial_era2_nv1.fbx",
      butcher_table: "refino_talho_carnica_era1_nv1.fbx",
      sawmill: "infra_serraria_abissal_era1_nv1.fbx",
      blacksmith: "infra_forja_almas_era1_nv1.fbx",
      windmill: "infra_moinho_ossos_era1_nv1.fbx",
      graveyard: "magic_ossario_comunal_era1_nv1.fbx",
      obelisk: "magic_obelisco_vigia_era1_nv1.fbx",
      blood_altar: "magic_altar_sangue_era1_nv1.fbx",
      fountain: "poi_nexus_primordial_era1_nv1.fbx",
      crypt: "magic_cripta_ancestral_era1_nv1.fbx"
    };
  }

  /**
   * Inicializa o pipeline WebGL Offscreen do Three.js
   */
  init() {
    if (this.isInitialized) return;
    if (typeof THREE === 'undefined' || typeof THREE.FBXLoader === 'undefined') {
      console.warn('[FBXModelManager] Three.js ou FBXLoader ainda não disponíveis no escopo global.');
      return;
    }

    try {
      this.offscreenCanvas = document.createElement('canvas');
      this.offscreenCanvas.width = this.renderSize;
      this.offscreenCanvas.height = this.renderSize;

      this.offscreenRenderer = new THREE.WebGLRenderer({
        canvas: this.offscreenCanvas,
        alpha: true,
        antialias: true,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance'
      });
      this.offscreenRenderer.setSize(this.renderSize, this.renderSize, false);
      this.offscreenRenderer.setPixelRatio(1.0);
      this.offscreenRenderer.shadowMap.enabled = true;
      this.offscreenRenderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.offscreenRenderer.outputEncoding = THREE.sRGBEncoding;
      this.offscreenRenderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.offscreenRenderer.toneMappingExposure = 1.25;

      this.offscreenScene = new THREE.Scene();

      // Câmera Ortográfica Isométrica 2:1 Canônica
      // Elevação: 30° (sin(30°) = 0.5, proporcionando inclinação vertical perfeita de 1:2)
      // Azimute: 45°
      const aspect = 1.0;
      const d = 50;
      this.offscreenCamera = new THREE.OrthographicCamera(
        -d * aspect, d * aspect,
        d, -d,
        -1000, 1000
      );

      const elevRad = 30 * (Math.PI / 180);
      const azimRad = 45 * (Math.PI / 180);
      const dist = 100;
      const cx = dist * Math.cos(elevRad) * Math.sin(azimRad);
      const cy = dist * Math.sin(elevRad);
      const cz = dist * Math.cos(elevRad) * Math.cos(azimRad);

      this.offscreenCamera.position.set(cx, cy, cz);
      this.offscreenCamera.lookAt(0, 0, 0);

      // Iluminação Dark Fantasy de 4 Pontos
      const ambientLight = new THREE.AmbientLight(0xd4d8e8, 1.1);
      this.offscreenScene.add(ambientLight);

      const keyLight = new THREE.DirectionalLight(0xfff5e6, 2.2);
      keyLight.position.set(60, 120, 80);
      keyLight.castShadow = true;
      this.offscreenScene.add(keyLight);

      const fillLight = new THREE.DirectionalLight(0x60a5fa, 0.9);
      fillLight.position.set(-80, 50, -60);
      this.offscreenScene.add(fillLight);

      const rimLight = new THREE.DirectionalLight(0xfbbf24, 0.7);
      rimLight.position.set(0, -40, -100);
      this.offscreenScene.add(rimLight);

      this.isInitialized = true;
      console.log('[FBXModelManager] Pipeline 3D WebGL Isométrico inicializado com soberania.');
    } catch (err) {
      console.error('[FBXModelManager] Falha ao inicializar WebGL:', err);
    }
  }

  /**
   * Registra callback para quando um modelo terminar de renderizar
   */
  onModelReady(cb) {
    if (typeof cb === 'function') {
      this.onModelReadyCallbacks.push(cb);
    }
  }

  _notifyReady(id, item) {
    for (const cb of this.onModelReadyCallbacks) {
      try {
        cb(id, item);
      } catch (e) {
        console.error(e);
      }
    }
  }

  /**
   * Obtém o nome do arquivo FBX associado a um ID
   */
  getFBXFileName(id) {
    if (!id) return null;
    if (id.toLowerCase().endsWith('.fbx')) return id;
    if (CATALOGO[id] && CATALOGO[id].fbx) return CATALOGO[id].fbx;
    if (this.idToFbxMap[id]) return this.idToFbxMap[id];
    return `${id}.fbx`;
  }

  /**
   * Retorna o sprite renderizado em 3D ou dispara o carregamento se ausente
   */
  getSprite(id) {
    if (!this.isInitialized) {
      this.init();
    }

    if (this.models.has(id)) {
      return this.models.get(id);
    }

    this.loadModel(id);
    return null;
  }

  /**
   * Carrega e renderiza um modelo FBX real
   */
  async loadModel(id) {
    if (this.models.has(id)) {
      return this.models.get(id);
    }

    if (this.loadingPromises.has(id)) {
      return this.loadingPromises.get(id);
    }

    if (!this.isInitialized) {
      this.init();
      if (!this.isInitialized) return null;
    }

    const fileName = this.getFBXFileName(id);
    if (!fileName) return null;

    const url = `./assets/models/${fileName}`;

    const promise = new Promise((resolve) => {
      const loader = new THREE.FBXLoader();
      
      loader.load(
        url,
        (object) => {
          try {
            const renderedItem = this._processAndBakeModel(id, object, fileName);
            this.models.set(id, renderedItem);
            this.loadingPromises.delete(id);
            this._notifyReady(id, renderedItem);
            resolve(renderedItem);
          } catch (err) {
            console.error(`[FBXModelManager] Erro ao processar malha 3D de '${id}':`, err);
            this.loadingPromises.delete(id);
            resolve(null);
          }
        },
        undefined,
        (err) => {
          // Arquivo pode não existir localmente; silencia e remove pendência
          this.loadingPromises.delete(id);
          resolve(null);
        }
      );
    });

    this.loadingPromises.set(id, promise);
    return promise;
  }

  /**
   * Normaliza a malha 3D, atribui materiais dark fantasy e assa o sprite isométrico
   */
  _processAndBakeModel(id, object, fileName) {
    // 1. Extração de Estatísticas e Metadados
    let vertexCount = 0;
    let triangleCount = 0;

    object.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;

        if (child.geometry) {
          if (child.geometry.attributes && child.geometry.attributes.position) {
            vertexCount += child.geometry.attributes.position.count;
          }
          if (child.geometry.index) {
            triangleCount += child.geometry.index.count / 3;
          } else if (child.geometry.attributes && child.geometry.attributes.position) {
            triangleCount += child.geometry.attributes.position.count / 3;
          }
        }

        // Refinamento de Materiais
        this._enhanceMaterials(child, id, fileName);
      }
    });

    // 2. Cálculo da Bounding Box e Centralização na Base
    const box = new THREE.Box3().setFromObject(object);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());

    // Alinha a base da malha em y = 0 e centraliza em X e Z
    object.position.x = -center.x;
    object.position.y = -box.min.y;
    object.position.z = -center.z;

    // Normalização de Escala para enquadrar na grade isométrica
    // Uma casa de 1x1 na tela tem largura aproximada de 64 a 90px
    const maxDimension = Math.max(size.x, size.z);
    const targetBaseSize = 34; // Tamanho ideal da base em unidades 3D
    const scaleFactor = targetBaseSize / (maxDimension || 1);
    
    // Altura relativa
    const modelGroup = new THREE.Group();
    modelGroup.add(object);
    modelGroup.scale.set(scaleFactor, scaleFactor, scaleFactor);

    // 3. Montagem na Cena Offscreen
    // Limpa objetos anteriores mantendo apenas as luzes
    const toRemove = [];
    for (const child of this.offscreenScene.children) {
      if (!child.isLight) {
        toRemove.push(child);
      }
    }
    for (const child of toRemove) {
      this.offscreenScene.remove(child);
    }

    this.offscreenScene.add(modelGroup);

    // Ajusta o enquadramento da câmera ortográfica ao objeto escalado
    const scaledBox = new THREE.Box3().setFromObject(modelGroup);
    const scaledCenter = scaledBox.getCenter(new THREE.Vector3());
    const scaledSize = scaledBox.getSize(new THREE.Vector3());

    const maxSpan = Math.max(scaledSize.x, scaledSize.y, scaledSize.z) * 1.35;
    const halfSpan = Math.max(maxSpan / 2, 24);

    this.offscreenCamera.left = -halfSpan;
    this.offscreenCamera.right = halfSpan;
    this.offscreenCamera.top = halfSpan + scaledSize.y * 0.25;
    this.offscreenCamera.bottom = -halfSpan + scaledSize.y * 0.25;
    this.offscreenCamera.updateProjectionMatrix();

    // Mira a câmera no centro de massa
    this.offscreenCamera.lookAt(scaledCenter.x, scaledCenter.y, scaledCenter.z);

    // 4. Renderização do Frame Isométrico
    this.offscreenRenderer.clear();
    this.offscreenRenderer.render(this.offscreenScene, this.offscreenCamera);

    // 5. Transferência para Canvas 2D Dedicado
    const spriteCanvas = document.createElement('canvas');
    spriteCanvas.width = this.renderSize;
    spriteCanvas.height = this.renderSize;
    const ctx = spriteCanvas.getContext('2d');
    ctx.drawImage(this.offscreenCanvas, 0, 0);

    // Calcula dimensões de exibição no Canvas Isométrico do jogo
    // Altura visual em pixels adaptada à proporção do modelo
    const visualWidth = Math.round(Math.max(64, scaledSize.x * 2.2));
    const visualHeight = Math.round(visualWidth * (scaledSize.y / Math.max(1, scaledSize.x)) + 16);

    return {
      id,
      fileName,
      fbxObject: object.clone(),
      spriteCanvas,
      width: visualWidth,
      height: Math.max(visualHeight, 48),
      anchorX: visualWidth / 2,
      anchorY: Math.max(visualHeight, 48) - 12,
      vertices: Math.round(vertexCount),
      triangles: Math.round(triangleCount),
      dimensions: {
        x: Math.round(size.x * 10) / 10,
        y: Math.round(size.y * 10) / 10,
        z: Math.round(size.z * 10) / 10
      }
    };
  }

  /**
   * Aprimora materiais crus ou escuros com shaders e tons canônicos do Necro
   */
  _enhanceMaterials(child, id, fileName) {
    if (!child.material) return;
    const materials = Array.isArray(child.material) ? child.material : [child.material];

    materials.forEach((mat) => {
      mat.side = THREE.DoubleSide;

      const matName = (mat.name || '').toLowerCase();
      const nodeName = (child.name || '').toLowerCase();
      const fileLower = (fileName || '').toLowerCase();

      // Paleta PBR Dark Fantasy Baseada na Semântica do Modelo
      if (matName.includes('wood') || nodeName.includes('wood') || matName.includes('timber') || matName.includes('tronco')) {
        mat.color = new THREE.Color(0x6b4226);
        mat.roughness = 0.8;
      } else if (matName.includes('leaf') || matName.includes('foliage') || nodeName.includes('leaf') || fileLower.includes('flora')) {
        mat.color = new THREE.Color(0x1e3a29);
        mat.roughness = 0.65;
      } else if (matName.includes('stone') || nodeName.includes('stone') || matName.includes('rock') || matName.includes('wall')) {
        mat.color = new THREE.Color(0x575c66);
        mat.roughness = 0.9;
      } else if (matName.includes('roof') || nodeName.includes('roof') || matName.includes('telhado')) {
        mat.color = new THREE.Color(0x7f1d1d); // Telha carmesim envelhecida
        mat.roughness = 0.75;
      } else if (matName.includes('gold') || matName.includes('relic') || fileLower.includes('nexus') || matName.includes('main')) {
        if (fileLower.includes('nexus')) {
          mat.color = new THREE.Color(0x8b5cf6); // Ametista primordial
          mat.emissive = new THREE.Color(0x2e1065);
          mat.emissiveIntensity = 0.4;
        } else {
          mat.color = new THREE.Color(0xd97706);
          mat.roughness = 0.5;
        }
      } else if (matName.includes('bone') || nodeName.includes('bone') || matName.includes('skull')) {
        mat.color = new THREE.Color(0xd6d3d1);
        mat.roughness = 0.55;
      } else {
        // Fallback para modelos sem nome nos materiais: previne pretume absoluto
        if (mat.color && (mat.color.r < 0.1 && mat.color.g < 0.1 && mat.color.b < 0.1)) {
          mat.color = new THREE.Color(0x64748b);
          mat.roughness = 0.8;
        }
      }
    });
  }

  /**
   * Precarrega os principais modelos essenciais para o mapa inicial
   */
  preloadEssentialModels() {
    const essentials = [
      'poi_nexus_primordial_era2_nv1',
      'flora_carvalho_ancestral_1',
      'flora_carvalho_ancestral_2',
      'infra_cela_habitacao_tipo1_era1_nv1',
      'infra_mansao_abissal_tipo1_era2_nv1',
      'militar_guarnicao_abissal_era2_nv1',
      'militar_bastilha_flecheiros_era1_nv1',
      'refino_talho_carnica_era1_nv1',
      'magic_santuario_almas_era2_nv1',
      'tree',
      'pine',
      'oak',
      'shack',
      'cottage',
      'stockpile',
      'granary',
      'tower',
      'butcher_table',
      'sawmill',
      'blacksmith',
      'windmill'
    ];

    for (const id of essentials) {
      this.loadModel(id);
    }
  }

  /**
   * Monta uma visualização interativa 3D em tempo real com OrbitControls para a janela de inspeção
   */
  mountInteractive3D(canvasElement, modelId) {
    if (!canvasElement || typeof THREE === 'undefined') return null;

    const width = canvasElement.clientWidth || 280;
    const height = canvasElement.clientHeight || 180;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x07090e);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 1000);
    camera.position.set(35, 28, 35);

    const renderer = new THREE.WebGLRenderer({
      canvas: canvasElement,
      antialias: true,
      alpha: true
    });
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.0));
    renderer.shadowMap.enabled = true;
    renderer.outputEncoding = THREE.sRGBEncoding;

    // Controles de Órbita
    let controls = null;
    if (typeof THREE.OrbitControls !== 'undefined') {
      controls = new THREE.OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.minDistance = 10;
      controls.maxDistance = 150;
      controls.target.set(0, 10, 0);
    }

    // Luzes
    const amb = new THREE.AmbientLight(0xffffff, 1.2);
    scene.add(amb);

    const key = new THREE.DirectionalLight(0xfbbf24, 2.0);
    key.position.set(40, 60, 40);
    scene.add(key);

    const fill = new THREE.DirectionalLight(0x38bdf8, 1.0);
    fill.position.set(-40, 20, -30);
    scene.add(fill);

    // Grid Rúnica de Referência
    const grid = new THREE.GridHelper(30, 10, 0xc9a227, 0x1f293d);
    grid.position.y = 0;
    scene.add(grid);

    // Carregamento do Modelo Específico
    let modelInstance = null;
    let animId = null;

    const cached = this.models.get(modelId);
    if (cached && cached.fbxObject) {
      modelInstance = cached.fbxObject.clone();
      scene.add(modelInstance);
      const box = new THREE.Box3().setFromObject(modelInstance);
      const size = box.getSize(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      const s = 20 / maxDim;
      modelInstance.scale.set(s, s, s);
      modelInstance.position.y = 0;
    } else {
      // Carrega em tempo real se ainda não cacheado
      const fileName = this.getFBXFileName(modelId);
      if (fileName) {
        const loader = new THREE.FBXLoader();
        loader.load(`./assets/models/${fileName}`, (obj) => {
          this._processAndBakeModel(modelId, obj, fileName);
          const c = this.models.get(modelId);
          if (c && c.fbxObject) {
            modelInstance = c.fbxObject.clone();
            scene.add(modelInstance);
            const box = new THREE.Box3().setFromObject(modelInstance);
            const size = box.getSize(new THREE.Vector3());
            const maxDim = Math.max(size.x, size.y, size.z) || 1;
            const s = 20 / maxDim;
            modelInstance.scale.set(s, s, s);
            modelInstance.position.y = 0;
          }
        });
      }
    }

    // Loop de Renderização Interativo
    let angle = 0;
    const animate = () => {
      animId = requestAnimationFrame(animate);

      if (modelInstance && (!controls || !controls.state || controls.state === -1)) {
        angle += 0.008;
        modelInstance.rotation.y = angle;
      }

      if (controls) controls.update();
      renderer.render(scene, camera);
    };

    animate();

    return {
      destroy: () => {
        if (animId) cancelAnimationFrame(animId);
        if (controls) controls.dispose();
        renderer.dispose();
      }
    };
  }
}

export const FBXModelManager = new FBXModelManagerClass();
