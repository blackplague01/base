/**
 * FBX MODEL MANAGER · O ARQUITETO DO VAZIO
 * Sistema Soberano de Carregamento, Parsing e Renderização Isométrica 2:1 de Modelos FBX 3D Reais.
 * Carrega a geometria real (.fbx) via THREE.FBXLoader, normaliza escalas e malhas,
 * e gera projeções isométricas puras (30° elevação, 45° azimute) com iluminação dark fantasy.
 * Possui algoritmo de resolução por proximidade semântica e fonética para garantir que 100% dos itens possuam malha 3D real.
 */

import { CATALOGO } from '../data/DB_Catalogo.js';

// Catálogo dos 128 Modelos FBX Físicos Verificados em /assets/models/
export const AVAILABLE_FBX_MODELS = [
  "comercio_ancoradouro_estigio_era1.fbx",
  "comercio_bazar_escombros_era1_nv1.fbx",
  "comercio_bazar_escombros_era1_nv2.fbx",
  "comercio_bazar_escombros_era1_nv3.fbx",
  "comercio_entreposto_almas_era2_nv1.fbx",
  "comercio_entreposto_almas_era2_nv2.fbx",
  "comercio_entreposto_almas_era2_nv3.fbx",
  "comercio_porto_abissal_era2_nv1.fbx",
  "comercio_porto_abissal_era2_nv2.fbx",
  "comercio_porto_abissal_era2_nv3.fbx",
  "comercio_porto_pesqueiro_era1_nv1.fbx",
  "comercio_porto_pesqueiro_era1_nv2.fbx",
  "comercio_porto_pesqueiro_era1_nv3.fbx",
  "flora_arvoredo_ancestral.fbx",
  "flora_arvoredo_ancestral_degradado.fbx",
  "flora_bosque_pinheiros_degradado.fbx",
  "flora_bosque_pinheiros_sombrios.fbx",
  "flora_carvalho_ancestral_1.fbx",
  "flora_carvalho_ancestral_2.fbx",
  "flora_pinheiro_sombrio.fbx",
  "infra_camara_despojos_era1_nv1.fbx",
  "infra_camara_despojos_era1_nv2.fbx",
  "infra_camara_despojos_era1_nv3.fbx",
  "infra_camara_relicario_era2_nv1.fbx",
  "infra_camara_relicario_era2_nv2.fbx",
  "infra_camara_relicario_era2_nv3.fbx",
  "infra_campo_cultivo_terroso_nv1.fbx",
  "infra_campo_cultivo_terroso_nv2.fbx",
  "infra_campo_cultivo_terroso_nv3.fbx",
  "infra_cela_habitacao_tipo1_era1_nv1.fbx",
  "infra_cela_habitacao_tipo1_era1_nv2.fbx",
  "infra_cela_habitacao_tipo1_era1_nv3.fbx",
  "infra_cela_habitacao_tipo2_era1_nv1.fbx",
  "infra_cela_habitacao_tipo2_era1_nv2.fbx",
  "infra_cela_habitacao_tipo2_era1_nv3.fbx",
  "infra_cela_habitacao_tipo3_era1_nv1.fbx",
  "infra_cela_habitacao_tipo3_era1_nv2.fbx",
  "infra_cela_habitacao_tipo3_era1_nv3.fbx",
  "infra_granja_visceral_era1_nv1.fbx",
  "infra_granja_visceral_era1_nv1_trigo.fbx",
  "infra_granja_visceral_era1_nv2.fbx",
  "infra_granja_visceral_era1_nv2_trigo.fbx",
  "infra_granja_visceral_era1_nv3.fbx",
  "infra_granja_visceral_era1_nv3_trigo.fbx",
  "infra_herdade_abissal_era2_nv1.fbx",
  "infra_herdade_abissal_era2_nv1_trigo.fbx",
  "infra_herdade_abissal_era2_nv2.fbx",
  "infra_herdade_abissal_era2_nv2_trigo.fbx",
  "infra_herdade_abissal_era2_nv3.fbx",
  "infra_herdade_abissal_era2_nv3_trigo.fbx",
  "infra_mansao_abissal_tipo1_era2_nv1.fbx",
  "infra_mansao_abissal_tipo1_era2_nv2.fbx",
  "infra_mansao_abissal_tipo1_era2_nv3.fbx",
  "infra_mansao_abissal_tipo2_era2_nv1.fbx",
  "infra_mansao_abissal_tipo2_era2_nv2.fbx",
  "infra_mansao_abissal_tipo2_era2_nv3.fbx",
  "infra_mansao_abissal_tipo3_era2_nv1.fbx",
  "infra_mansao_abissal_tipo3_era2_nv2.fbx",
  "infra_mansao_abissal_tipo3_era2_nv3.fbx",
  "infra_morada_torre_vigia_era1.fbx",
  "infra_morada_torre_vigia_era2.fbx",
  "magia_santuario_devocao_era1_nv1.fbx",
  "magia_santuario_devocao_era1_nv2.fbx",
  "magia_santuario_devocao_era1_nv3.fbx",
  "magia_templo_primordial_era2_nv1.fbx",
  "magia_templo_primordial_era2_nv2.fbx",
  "magia_templo_primordial_era2_nv3.fbx",
  "militar_baluarte_espectral_era2_nv1.fbx",
  "militar_baluarte_espectral_era2_nv2.fbx",
  "militar_baluarte_espectral_era2_nv3.fbx",
  "militar_bastilha_flecheiros_era1_nv1.fbx",
  "militar_bastilha_flecheiros_era1_nv2.fbx",
  "militar_bastilha_flecheiros_era1_nv3.fbx",
  "militar_caserna_legiao_era1_nv1.fbx",
  "militar_caserna_legiao_era1_nv2.fbx",
  "militar_caserna_legiao_era1_nv3.fbx",
  "militar_guarnicao_abissal_era2_nv1.fbx",
  "militar_guarnicao_abissal_era2_nv2.fbx",
  "militar_guarnicao_abissal_era2_nv3.fbx",
  "militar_muralha_baluarte_era2.fbx",
  "militar_muralha_pedra_era1.fbx",
  "militar_portico_levadico_aberto_era1.fbx",
  "militar_portico_levadico_aberto_era2.fbx",
  "militar_portico_levadico_fechado_era1.fbx",
  "militar_portico_levadico_fechado_era2.fbx",
  "militar_torreao_muralha_era1.fbx",
  "militar_torreao_muralha_era2.fbx",
  "poi_circulo_monolitico_maravilha_era1.fbx",
  "poi_circulo_runico_nexus_era2.fbx",
  "poi_cordilheira_espectros_1.fbx",
  "poi_cordilheira_espectros_2.fbx",
  "poi_maravilha_ancestral_era1_nv1.fbx",
  "poi_maravilha_ancestral_era1_nv2.fbx",
  "poi_maravilha_ancestral_era1_nv3.fbx",
  "poi_mina_extracao_carvao_e_ossos.fbx",
  "poi_montanha_escarpada_solitaria.fbx",
  "poi_montanha_penedo_monolitico.fbx",
  "poi_nexus_primordial_era2_nv1.fbx",
  "poi_nexus_primordial_era2_nv2.fbx",
  "poi_nexus_primordial_era2_nv3.fbx",
  "poi_nucleo_senhorial_era1_nv1.fbx",
  "poi_nucleo_senhorial_era1_nv2.fbx",
  "poi_nucleo_senhorial_era1_nv3.fbx",
  "poi_torre_vigia_obsidiana_era1_nv1.fbx",
  "poi_torre_vigia_obsidiana_era1_nv2.fbx",
  "poi_torre_vigia_obsidiana_era1_nv3.fbx",
  "poi_torre_vigilante_espectro_era2_nv1.fbx",
  "poi_torre_vigilante_espectro_era2_nv2.fbx",
  "poi_torre_vigilante_espectro_era2_nv3.fbx",
  "poi_trono_cidadela_abissal_era2_nv1.fbx",
  "poi_trono_cidadela_abissal_era2_nv2.fbx",
  "poi_trono_cidadela_abissal_era2_nv3.fbx",
  "prop_agrupamento_rochas_abissais.fbx",
  "prop_barril_visceral.fbx",
  "prop_caixote_despojos.fbx",
  "prop_monolito_rocha_negra.fbx",
  "prop_pilha_caixotes_1.fbx",
  "prop_pilha_caixotes_2.fbx",
  "prop_pilha_caixotes_grande.fbx",
  "prop_pilha_toras_negras.fbx",
  "recurso_jazida_ouro_almas_1.fbx",
  "recurso_jazida_ouro_almas_2.fbx",
  "recurso_jazida_ouro_almas_3.fbx",
  "recurso_jazida_pedra_vazio_1.fbx",
  "recurso_jazida_pedra_vazio_2.fbx",
  "recurso_jazida_pedra_vazio_3.fbx",
  "refino_moinho_arcano_era2.fbx",
  "refino_moinho_vento_era1.fbx"
];

// Dicionário de Sinônimos Semânticos para mapeamento de conceitos
const SEMANTIC_SYNONYMS = {
  tree: ['flora', 'carvalho', 'arvoredo', 'pinheiro'],
  arvore: ['flora', 'carvalho', 'arvoredo', 'pinheiro'],
  oak: ['flora_carvalho', 'carvalho', 'flora'],
  pine: ['flora_pinheiro', 'pinheiro', 'flora'],
  wood: ['toras', 'madeira', 'flora'],
  forest: ['bosque', 'flora'],
  flora: ['flora', 'carvalho', 'pinheiro'],
  stump: ['arvoredo_ancestral_degradado', 'flora'],
  shack: ['cela_habitacao', 'cela', 'infra'],
  cottage: ['cela_habitacao_tipo1_era1_nv2', 'mansao', 'infra'],
  house: ['cela', 'habitacao', 'infra'],
  granary: ['granja_visceral', 'camara_despojos', 'granja'],
  stockpile: ['camara_despojos', 'despojos'],
  store: ['camara_despojos', 'bazar'],
  tower: ['torre_vigia', 'bastilha', 'militar'],
  sawmill: ['moinho_vento', 'torre_vigia', 'refino', 'toras'],
  blacksmith: ['morada_torre_vigia_era2', 'mina', 'refino'],
  windmill: ['moinho_vento', 'moinho_arcano', 'refino'],
  nexus: ['poi_nexus_primordial', 'nexus'],
  temple: ['santuario_devocao', 'templo_primordial', 'magia'],
  shrine: ['santuario_devocao', 'magia'],
  totem: ['monolito_rocha_negra', 'prop'],
  obelisk: ['monolito_rocha_negra', 'prop'],
  altar: ['circulo_monolitico', 'magia'],
  crypt: ['mina_extracao', 'cordilheira_espectros', 'ossos'],
  wall: ['muralha_pedra', 'bastilha', 'militar'],
  wall_h: ['militar_muralha_pedra_era1', 'muralha'],
  wall_v: ['militar_muralha_pedra_era1', 'muralha'],
  bone_wall: ['militar_muralha_pedra_era1', 'muralha'],
  gate: ['portico_levadico_aberto', 'militar'],
  void_gate: ['guarnicao_abissal', 'militar'],
  fountain: ['circulo_runico_nexus', 'nexus'],
  soul_well: ['circulo_runico_nexus', 'nexus'],
  lantern: ['monolito_rocha_negra', 'prop'],
  crates: ['pilha_caixotes_grande', 'caixote'],
  graveyard: ['cordilheira_espectros_1', 'ossos'],
  flowers: ['flora_carvalho_ancestral_2', 'flora'],
  rocks_deco: ['montanha_penedo_monolitico', 'rochas']
};

class FBXModelManagerClass {
  constructor() {
    this.models = new Map(); // id ou fileName -> { fbxObject, spriteCanvas, width, height, anchorY, meta }
    this.loadingPromises = new Map(); // id -> Promise
    this.offscreenRenderer = null;
    this.offscreenScene = null;
    this.offscreenCamera = null;
    this.offscreenCanvas = null;
    this.isInitialized = false;
    this.renderSize = 256;
    this.onModelReadyCallbacks = [];

    // Mapeamento Canônico Direto de IDs para FBX Reais Existentes
    this.idToFbxMap = {
      tree: "flora_carvalho_ancestral_1.fbx",
      oak: "flora_carvalho_ancestral_1.fbx",
      pine: "flora_pinheiro_sombrio.fbx",
      stump: "flora_arvoredo_ancestral_degradado.fbx",
      shack: "infra_cela_habitacao_tipo1_era1_nv1.fbx",
      cottage: "infra_cela_habitacao_tipo1_era1_nv2.fbx",
      stockpile: "infra_camara_despojos_era1_nv1.fbx",
      granary: "infra_granja_visceral_era1_nv1.fbx",
      tower: "poi_torre_vigia_obsidiana_era1_nv1.fbx",
      butcher_table: "infra_granja_visceral_era1_nv2.fbx",
      sawmill: "infra_morada_torre_vigia_era1.fbx",
      blacksmith: "infra_morada_torre_vigia_era2.fbx",
      windmill: "refino_moinho_vento_era1.fbx",
      nexus: "poi_nexus_primordial_era2_nv1.fbx",
      nexus_void: "poi_nexus_primordial_era2_nv1.fbx",
      temple: "magia_santuario_devocao_era1_nv1.fbx",
      worship_totem: "prop_monolito_rocha_negra.fbx",
      blood_altar: "poi_circulo_monolitico_maravilha_era1.fbx",
      soul_well: "poi_circulo_runico_nexus_era2.fbx",
      crypt: "poi_mina_extracao_carvao_e_ossos.fbx",
      void_obelisk: "prop_monolito_rocha_negra.fbx",
      void_gate: "militar_portico_levadico_aberto_era2.fbx",
      bone_wall: "militar_muralha_baluarte_era2.fbx",
      gate: "militar_portico_levadico_aberto_era1.fbx",
      wood_bridge: "comercio_ancoradouro_estigio_era1.fbx",
      wall_h: "militar_muralha_pedra_era1.fbx",
      wall_v: "militar_torreao_muralha_era1.fbx",
      fountain: "poi_circulo_runico_nexus_era2.fbx",
      lantern: "prop_monolito_rocha_negra.fbx",
      crates: "prop_pilha_caixotes_grande.fbx",
      graveyard: "poi_cordilheira_espectros_1.fbx",
      flowers: "flora_carvalho_ancestral_2.fbx",
      rocks_deco: "poi_montanha_penedo_monolitico.fbx"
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

      // Câmera Ortográfica Isométrica 2:1 Canônica (30° elevação, 45° azimute)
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

      // Iluminação Diorama Botânico Dark Fantasy (inspirada em Botanics · Sujen Phea)
      const ambientLight = new THREE.AmbientLight(0xd4d8e8, 0.75);
      this.offscreenScene.add(ambientLight);

      const hemiLight = new THREE.HemisphereLight(0xffe8c2, 0x1b3b2b, 0.95);
      this.offscreenScene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(0xfff1d0, 2.35);
      keyLight.position.set(60, 120, 80);
      keyLight.castShadow = true;
      this.offscreenScene.add(keyLight);

      const fillLight = new THREE.DirectionalLight(0x60a5fa, 0.75);
      fillLight.position.set(-80, 50, -60);
      this.offscreenScene.add(fillLight);

      const rimLight = new THREE.DirectionalLight(0x86efac, 0.65);
      rimLight.position.set(-40, 60, -100);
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
   * Algoritmo de resolução inteligente por proximidade semântica e fonética.
   * Garante que mesmo itens desconhecidos ou árvores variantes encontrem o FBX real mais adequado.
   */
  resolveClosestFBX(id) {
    if (!id) return "flora_carvalho_ancestral_1.fbx";

    const cleanId = String(id).toLowerCase().trim().replace(/\.fbx$/i, '');

    // 1. Mapeamento direto pré-definido
    if (this.idToFbxMap[cleanId]) {
      return this.idToFbxMap[cleanId];
    }

    // 2. Coincidência direta exata na lista de arquivos físicos
    for (const f of AVAILABLE_FBX_MODELS) {
      const fClean = f.toLowerCase().replace(/\.fbx$/i, '');
      if (fClean === cleanId || f.toLowerCase() === `${cleanId}.fbx`) {
        return f;
      }
    }

    // 3. Expansão semântica de tokens via glossário
    const rawTokens = cleanId.split(/[^a-z0-9]+/i).filter(t => t.length >= 2);
    const searchTokens = new Set(rawTokens);
    for (const t of rawTokens) {
      if (SEMANTIC_SYNONYMS[t]) {
        for (const s of SEMANTIC_SYNONYMS[t]) {
          searchTokens.add(s);
        }
      }
    }

    // 4. Pontuação ponderada contra os 128 modelos FBX físicos
    let bestFile = null;
    let bestScore = -1;
    let minLenDiff = 999;

    for (const f of AVAILABLE_FBX_MODELS) {
      const fClean = f.toLowerCase().replace(/\.fbx$/i, '');
      let score = 0;

      for (const t of searchTokens) {
        if (fClean.includes(t)) {
          score += t.length * 3;
        }
      }

      const lenDiff = Math.abs(fClean.length - cleanId.length);
      if (score > bestScore || (score === bestScore && lenDiff < minLenDiff)) {
        bestScore = score;
        minLenDiff = lenDiff;
        bestFile = f;
      }
    }

    if (bestFile && bestScore > 0) {
      return bestFile;
    }

    // 5. Fallback por categoria (árvore vs estrutura)
    if (cleanId.includes('tree') || cleanId.includes('flora') || cleanId.includes('arvore') || cleanId.includes('mato')) {
      return "flora_carvalho_ancestral_1.fbx";
    }

    return "infra_cela_habitacao_tipo1_era1_nv1.fbx";
  }

  /**
   * Obtém o nome do arquivo FBX ou GLB associado a um ID, garantindo existência física
   */
  getFBXFileName(id) {
    if (!id) return "flora_carvalho_ancestral_1.fbx";

    // 0. Se o catálogo declara um glb físico válido (packs de bioma)
    if (CATALOGO[id] && CATALOGO[id].glb) {
      return CATALOGO[id].glb;
    }

    // 0.1 Se já é um path ou arquivo direto de glb/gltf
    if (typeof id === 'string' && (id.endsWith('.glb') || id.endsWith('.gltf') || id.includes('.glb'))) {
      return id;
    }

    // 1. Se já é um arquivo .fbx presente na lista física
    if (AVAILABLE_FBX_MODELS.includes(id)) {
      return id;
    }

    // 2. Se o catálogo declara um fbx físico válido
    if (CATALOGO[id] && CATALOGO[id].fbx && AVAILABLE_FBX_MODELS.includes(CATALOGO[id].fbx)) {
      return CATALOGO[id].fbx;
    }

    // 3. Resolução por proximidade semântica
    return this.resolveClosestFBX(id);
  }

  /**
   * Obtém dados do modelo em cache pelo ID original ou pelo nome de arquivo resolvido
   */
  getModelData(id) {
    if (!id) return null;
    if (this.models.has(id)) {
      return this.models.get(id);
    }
    const fileName = this.getFBXFileName(id);
    if (fileName && this.models.has(fileName)) {
      return this.models.get(fileName);
    }
    return null;
  }

  /**
   * Retorna o sprite renderizado em 3D ou dispara o carregamento se ausente
   */
  getSprite(id) {
    if (!this.isInitialized) {
      this.init();
    }

    const cached = this.getModelData(id);
    if (cached) {
      return cached;
    }

    this.loadModel(id);
    return null;
  }

  /**
   * Carrega e renderiza um modelo 3D real (FBX ou GLB/GLTF)
   */
  async loadModel(id) {
    const existing = this.getModelData(id);
    if (existing) {
      if (!this.models.has(id)) {
        this.models.set(id, existing);
      }
      return existing;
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

    // Se o arquivo já foi carregado por outro alias/id
    if (this.models.has(fileName)) {
      const baked = this.models.get(fileName);
      this.models.set(id, baked);
      this._notifyReady(id, baked);
      return baked;
    }

    const isGLB = typeof fileName === 'string' && (fileName.toLowerCase().endsWith('.glb') || fileName.toLowerCase().endsWith('.gltf'));
    const url = fileName.startsWith('packs/')
      ? `./assets/${fileName}`
      : (fileName.startsWith('assets/') ? `./${fileName}` : `./assets/models/${fileName}`);

    const promise = new Promise((resolve) => {
      const onModelLoaded = (object) => {
        try {
          const renderedItem = this._processAndBakeModel(id, object, fileName);
          this.models.set(id, renderedItem);
          this.models.set(fileName, renderedItem);
          this.loadingPromises.delete(id);
          this._notifyReady(id, renderedItem);
          this._notifyReady(fileName, renderedItem);
          resolve(renderedItem);
        } catch (err) {
          console.error(`[FBXModelManager] Erro ao processar malha 3D de '${id}':`, err);
          this.loadingPromises.delete(id);
          resolve(null);
        }
      };

      const onModelError = (err) => {
        console.warn(`[FBXModelManager] Falha de carga em '${url}':`, err);
        this.loadingPromises.delete(id);
        resolve(null);
      };

      if (isGLB) {
        if (typeof THREE.GLTFLoader === 'undefined') {
          console.warn('[FBXModelManager] GLTFLoader ainda não disponível no escopo global para carregar:', url);
          this.loadingPromises.delete(id);
          resolve(null);
          return;
        }
        const gltfLoader = new THREE.GLTFLoader();
        gltfLoader.load(url, (gltf) => {
          const obj = gltf.scene || (gltf.scenes && gltf.scenes[0]) || gltf;
          onModelLoaded(obj);
        }, undefined, onModelError);
      } else {
        const fbxLoader = new THREE.FBXLoader();
        fbxLoader.load(url, onModelLoaded, undefined, onModelError);
      }
    });

    this.loadingPromises.set(id, promise);
    return promise;
  }

  /**
   * Normaliza a malha 3D, atribui materiais dark fantasy e assa o sprite isométrico
   */
  _processAndBakeModel(id, object, fileName) {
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

        this._enhanceMaterials(child, id, fileName);
      }
    });

    const box = new THREE.Box3().setFromObject(object);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());

    object.position.x = -center.x;
    object.position.y = -box.min.y;
    object.position.z = -center.z;

    const maxDimension = Math.max(size.x, size.z);
    const targetBaseSize = 34;
    const scaleFactor = targetBaseSize / (maxDimension || 1);

    const modelGroup = new THREE.Group();
    modelGroup.add(object);
    modelGroup.scale.set(scaleFactor, scaleFactor, scaleFactor);

    // Limpa a cena offscreen mantendo apenas as luzes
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

    this.offscreenCamera.lookAt(scaledCenter.x, scaledCenter.y, scaledCenter.z);

    this.offscreenRenderer.clear();
    this.offscreenRenderer.render(this.offscreenScene, this.offscreenCamera);

    const spriteCanvas = document.createElement('canvas');
    spriteCanvas.width = this.renderSize;
    spriteCanvas.height = this.renderSize;
    const ctx = spriteCanvas.getContext('2d');
    ctx.drawImage(this.offscreenCanvas, 0, 0);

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

      // Se o modelo já possui textura mapeada (como assets extraídos de GLTF/GLB), respeita o mapa original
      if (mat.map) {
        mat.roughness = mat.roughness != null ? mat.roughness : 0.75;
        return;
      }

      const matName = (mat.name || '').toLowerCase();
      const nodeName = (child.name || '').toLowerCase();
      const fileLower = (fileName || '').toLowerCase();

      if (matName.includes('wood') || nodeName.includes('wood') || matName.includes('timber') || matName.includes('tronco')) {
        mat.color = new THREE.Color(0x6b4226);
        mat.roughness = 0.78;
      } else if (matName.includes('leaf') || matName.includes('foliage') || nodeName.includes('leaf') || fileLower.includes('flora')) {
        // Estética Botanics (Sujen Phea): variação de clorofila por espécie + transluscência suave de copa
        if (fileLower.includes('carvalho_ancestral_2')) {
          mat.color = new THREE.Color(0x4d6b2c);
          mat.emissive = new THREE.Color(0x18260b);
        } else if (fileLower.includes('pinheiro')) {
          mat.color = new THREE.Color(0x1c4738);
          mat.emissive = new THREE.Color(0x091d17);
        } else if (fileLower.includes('arvoredo')) {
          mat.color = new THREE.Color(0x346b42);
          mat.emissive = new THREE.Color(0x0f2918);
        } else {
          mat.color = new THREE.Color(0x2a5c38);
          mat.emissive = new THREE.Color(0x0d2618);
        }
        mat.emissiveIntensity = 0.24;
        mat.roughness = 0.54;
      } else if (matName.includes('stone') || nodeName.includes('stone') || matName.includes('rock') || matName.includes('wall')) {
        mat.color = new THREE.Color(0x575c66);
        mat.roughness = 0.85;
      } else if (matName.includes('roof') || nodeName.includes('roof') || matName.includes('telhado')) {
        mat.color = new THREE.Color(0x7f1d1d);
        mat.roughness = 0.7;
      } else if (matName.includes('gold') || matName.includes('relic') || fileLower.includes('nexus') || fileLower.includes('templo') || fileLower.includes('santuario') || matName.includes('main')) {
        if (fileLower.includes('nexus') || fileLower.includes('templo') || fileLower.includes('santuario')) {
          mat.color = new THREE.Color(0x8b5cf6);
          mat.emissive = new THREE.Color(0x3b0764);
          mat.emissiveIntensity = 0.45;
          mat.roughness = 0.42;
        } else {
          mat.color = new THREE.Color(0xd97706);
          mat.roughness = 0.48;
        }
      } else if (matName.includes('bone') || nodeName.includes('bone') || matName.includes('skull')) {
        mat.color = new THREE.Color(0xd6d3d1);
        mat.roughness = 0.52;
      } else {
        if (mat.color && (mat.color.r < 0.1 && mat.color.g < 0.1 && mat.color.b < 0.1)) {
          mat.color = new THREE.Color(0x64748b);
          mat.roughness = 0.76;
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
      'flora_pinheiro_sombrio',
      'infra_cela_habitacao_tipo1_era1_nv1',
      'infra_camara_despojos_era1_nv1',
      'infra_granja_visceral_era1_nv1',
      'infra_granja_visceral_era1_nv2',
      'infra_morada_torre_vigia_era1',
      'infra_morada_torre_vigia_era2',
      'refino_moinho_vento_era1',
      'magia_santuario_devocao_era1_nv1',
      'prop_monolito_rocha_negra',
      'prop_pilha_caixotes_grande',
      'poi_torre_vigia_obsidiana_era1_nv1',
      'torre_vigia_floresta',
      'celeiro_graos_floresta',
      'casa_enxaimel_floresta',
      'cabana_pioneira_floresta',
      'piso_tabuas_floresta',
      'arvore_floresta_01',
      'arvore_floresta_02',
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
      'windmill',
      'nexus'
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

    let controls = null;
    if (typeof THREE.OrbitControls !== 'undefined') {
      controls = new THREE.OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.minDistance = 10;
      controls.maxDistance = 150;
      controls.target.set(0, 10, 0);
    }

    const amb = new THREE.AmbientLight(0xffffff, 1.2);
    scene.add(amb);

    const key = new THREE.DirectionalLight(0xfbbf24, 2.0);
    key.position.set(40, 60, 40);
    scene.add(key);

    const fill = new THREE.DirectionalLight(0x38bdf8, 1.0);
    fill.position.set(-40, 20, -30);
    scene.add(fill);

    const grid = new THREE.GridHelper(30, 10, 0xc9a227, 0x1f293d);
    grid.position.y = 0;
    scene.add(grid);

    let modelInstance = null;
    let animId = null;

    const cached = this.getModelData(modelId);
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
      const fileName = this.getFBXFileName(modelId);
      if (fileName) {
        const isGLB = typeof fileName === 'string' && (fileName.toLowerCase().endsWith('.glb') || fileName.toLowerCase().endsWith('.gltf'));
        const url = fileName.startsWith('packs/')
          ? `./assets/${fileName}`
          : (fileName.startsWith('assets/') ? `./${fileName}` : `./assets/models/${fileName}`);

        const onInteractiveLoaded = (obj) => {
          this._processAndBakeModel(modelId, obj, fileName);
          const c = this.getModelData(modelId);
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
        };

        if (isGLB && typeof THREE.GLTFLoader !== 'undefined') {
          new THREE.GLTFLoader().load(url, (gltf) => {
            const obj = gltf.scene || (gltf.scenes && gltf.scenes[0]) || gltf;
            onInteractiveLoaded(obj);
          });
        } else {
          new THREE.FBXLoader().load(url, onInteractiveLoaded);
        }
      }
    }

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
