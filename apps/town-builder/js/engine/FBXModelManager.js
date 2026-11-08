/**
 * FBX MODEL MANAGER · O ARQUITETO DO VAZIO
 * Sistema Soberano de Carregamento, Parsing e Renderização Isométrica 2:1 de Modelos FBX 3D Reais.
 * Carrega a geometria real (.fbx) via THREE.FBXLoader, normaliza escalas e malhas,
 * e gera projeções isométricas puras (30° elevação, 45° azimute) com iluminação dark fantasy.
 * Possui algoritmo de resolução por proximidade semântica e fonética para garantir que 100% dos itens possuam malha 3D real.
 */

import { CATALOGO } from '../data/DB_Catalogo.js';

// Catálogo dos Modelos 3D Canônicos Verificados em /assets/packs/ (Ato 1 Floresta Negra + Servos)
export const AVAILABLE_FBX_MODELS = [
  // Adereços (7 FBX)
  "packs/ato1_floresta/aderecos/bench.fbx",
  "packs/ato1_floresta/aderecos/fence_gate.fbx",
  "packs/ato1_floresta/aderecos/flowers.fbx",
  "packs/ato1_floresta/aderecos/post_lantern.fbx",
  "packs/ato1_floresta/aderecos/pumpkin_orange_jackolantern.fbx",
  "packs/ato1_floresta/aderecos/rocks_deco.fbx",
  "packs/ato1_floresta/aderecos/stump.fbx",

  // Infraestrutura (7 GLB)
  "packs/ato1_floresta/infra/cabana_pioneira_floresta.glb",
  "packs/ato1_floresta/infra/casa_enxaimel_floresta.glb",
  "packs/ato1_floresta/infra/celeiro_graos_floresta.glb",
  "packs/ato1_floresta/infra/sanctuary.glb",
  "packs/ato1_floresta/infra/sawmill.glb",
  "packs/ato1_floresta/infra/shrine.glb",
  "packs/ato1_floresta/infra/torre_vigia_floresta.glb",

  // Natureza / Flora (6 GLB)
  "packs/ato1_floresta/natureza/arvore_floresta_01.glb",
  "packs/ato1_floresta/natureza/arvore_floresta_02.glb",
  "packs/ato1_floresta/natureza/arvore_floresta_04.glb",
  "packs/ato1_floresta/natureza/arvore_floresta_06.glb",
  "packs/ato1_floresta/natureza/arvore_floresta_08.glb",
  "packs/ato1_floresta/natureza/arvore_floresta_10.glb",

  // Terrenos & Vias (2 GLB)
  "packs/ato1_floresta/vias/piso_tabuas_floresta.glb",
  "packs/ato1_floresta/vias/path_a.glb",

  // Legião / Personagens (4 FBX)
  "characters/models/tier1_cria_cadaverica.fbx",
  "characters/models/tier1_arrastador_mordecai.fbx",
  "characters/models/tier2_ceifador_carnical.fbx",
  "characters/models/tier3_guardiao_ascenso.fbx",

  // Interiores do Talho - Ato II (15 GLB)
  "packs/ato2_talho/interiores/talho_int_piso_pedra_1x1.glb",
  "packs/ato2_talho/interiores/talho_int_parede_reta_1x1.glb",
  "packs/ato2_talho/interiores/talho_int_parede_canto_1x1.glb",
  "packs/ato2_talho/interiores/talho_int_parede_ruina_vazio_1x1.glb",
  "packs/ato2_talho/interiores/talho_int_pilar_gotico_1x1.glb",
  "packs/ato2_talho/interiores/talho_int_portal_arqueado_1x1.glb",
  "packs/ato2_talho/interiores/talho_int_portas_duplas_madeira_ferro.glb",
  "packs/ato2_talho/interiores/talho_disp_gaiola_suspensa_2x2.glb",
  "packs/ato2_talho/interiores/talho_disp_gaiola_vertical_humana_1x1.glb",
  "packs/ato2_talho/interiores/talho_disp_pedestal_evisceracao_1x1.glb",
  "packs/ato2_talho/interiores/talho_prop_estante_grimoires_1x1.glb",
  "packs/ato2_talho/interiores/talho_prop_candelabro_gotico_teto.glb",
  "packs/ato2_talho/interiores/talho_prop_barril_sangue_1x1.glb",
  "packs/ato2_talho/interiores/talho_prop_caixote_ossos_1x1.glb",
  "packs/ato2_talho/interiores/talho_prop_estatua_guardiao_relevo_2x2.glb"
];

// Dicionário de Sinônimos Semânticos para mapeamento de conceitos aos 23 itens canônicos do Ato 1
const SEMANTIC_SYNONYMS = {
  tree: ['arvore_floresta_01', 'arvore_floresta_02', 'arvore_floresta_04', 'arvore_floresta_06', 'arvore_floresta_08', 'arvore_floresta_10'],
  arvore: ['arvore_floresta_01', 'arvore_floresta_02', 'arvore_floresta_04', 'arvore_floresta_06', 'arvore_floresta_08', 'arvore_floresta_10'],
  oak: ['arvore_floresta_01', 'arvore_floresta_06'],
  pine: ['arvore_floresta_08', 'arvore_floresta_04'],
  wood: ['sawmill', 'stump', 'arvore_floresta_01'],
  forest: ['arvore_floresta_01', 'arvore_floresta_04'],
  flora: ['arvore_floresta_01', 'flowers', 'stump'],
  stump: ['stump'],
  shack: ['cabana_pioneira_floresta'],
  cottage: ['casa_enxaimel_floresta'],
  house: ['cabana_pioneira_floresta', 'casa_enxaimel_floresta'],
  granary: ['celeiro_graos_floresta'],
  stockpile: ['celeiro_graos_floresta'],
  store: ['celeiro_graos_floresta'],
  tower: ['torre_vigia_floresta'],
  sawmill: ['sawmill'],
  blacksmith: ['sawmill', 'torre_vigia_floresta'],
  windmill: ['sawmill'],
  nexus: ['sanctuary'],
  temple: ['sanctuary', 'shrine'],
  shrine: ['shrine', 'sanctuary'],
  totem: ['sanctuary', 'shrine'],
  obelisk: ['sanctuary'],
  altar: ['sanctuary', 'shrine'],
  crypt: ['sanctuary', 'celeiro_graos_floresta'],
  wall: ['fence_gate'],
  wall_h: ['fence_gate'],
  wall_v: ['fence_gate'],
  bone_wall: ['fence_gate'],
  gate: ['fence_gate'],
  void_gate: ['fence_gate'],
  fountain: ['sanctuary'],
  soul_well: ['sanctuary'],
  lantern: ['post_lantern'],
  post: ['post_lantern'],
  crates: ['celeiro_graos_floresta'],
  graveyard: ['sanctuary'],
  flowers: ['flowers'],
  rocks_deco: ['rocks_deco']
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

    // Mapeamento Canônico Direto de IDs para Arquivos 3D Reais Existentes do Ato 1
    this.idToFbxMap = {
      // 1. Infraestrutura Canônica & Aliases
      "cabana_pioneira_floresta": "packs/ato1_floresta/infra/cabana_pioneira_floresta.glb",
      "shack": "packs/ato1_floresta/infra/cabana_pioneira_floresta.glb",
      "house": "packs/ato1_floresta/infra/cabana_pioneira_floresta.glb",
      "infra_cela_habitacao_tipo1_era1_nv1": "packs/ato1_floresta/infra/cabana_pioneira_floresta.glb",
      "casa_enxaimel_floresta": "packs/ato1_floresta/infra/casa_enxaimel_floresta.glb",
      "cottage": "packs/ato1_floresta/infra/casa_enxaimel_floresta.glb",
      "infra_cela_habitacao_tipo1_era1_nv2": "packs/ato1_floresta/infra/casa_enxaimel_floresta.glb",
      "infra_cela_habitacao_tipo1_era1_nv3": "packs/ato1_floresta/infra/casa_enxaimel_floresta.glb",
      "infra_cela_habitacao_tipo2_era1_nv1": "packs/ato1_floresta/infra/casa_enxaimel_floresta.glb",
      "celeiro_graos_floresta": "packs/ato1_floresta/infra/celeiro_graos_floresta.glb",
      "stockpile": "packs/ato1_floresta/infra/celeiro_graos_floresta.glb",
      "granary": "packs/ato1_floresta/infra/celeiro_graos_floresta.glb",
      "butcher_table": "packs/ato1_floresta/infra/celeiro_graos_floresta.glb",
      "infra_camara_despojos_era1_nv1": "packs/ato1_floresta/infra/celeiro_graos_floresta.glb",
      "infra_granja_visceral_era1_nv1": "packs/ato1_floresta/infra/celeiro_graos_floresta.glb",
      "infra_granja_visceral_era1_nv2": "packs/ato1_floresta/infra/celeiro_graos_floresta.glb",
      "sawmill": "packs/ato1_floresta/infra/sawmill.glb",
      "refino_moinho_vento_era1": "packs/ato1_floresta/infra/sawmill.glb",
      "blacksmith": "packs/ato1_floresta/infra/sawmill.glb",
      "windmill": "packs/ato1_floresta/infra/sawmill.glb",
      "torre_vigia_floresta": "packs/ato1_floresta/infra/torre_vigia_floresta.glb",
      "tower": "packs/ato1_floresta/infra/torre_vigia_floresta.glb",
      "poi_torre_vigia_obsidiana_era1_nv1": "packs/ato1_floresta/infra/torre_vigia_floresta.glb",
      "poi_torre_vigia_obsidiana_era1_nv2": "packs/ato1_floresta/infra/torre_vigia_floresta.glb",
      "poi_torre_vigia_obsidiana_era1_nv3": "packs/ato1_floresta/infra/torre_vigia_floresta.glb",
      "infra_morada_torre_vigia_era1": "packs/ato1_floresta/infra/torre_vigia_floresta.glb",
      "shrine": "packs/ato1_floresta/infra/shrine.glb",
      "ancient_prayer_altar": "packs/ato1_floresta/infra/shrine.glb",
      "sanctuary": "packs/ato1_floresta/infra/sanctuary.glb",
      "temple": "packs/ato1_floresta/infra/sanctuary.glb",
      "nexus": "packs/ato1_floresta/infra/sanctuary.glb",
      "nexus_void": "packs/ato1_floresta/infra/sanctuary.glb",
      "soul_well": "packs/ato1_floresta/infra/sanctuary.glb",
      "crypt": "packs/ato1_floresta/infra/sanctuary.glb",
      "blood_altar": "packs/ato1_floresta/infra/sanctuary.glb",
      "worship_totem": "packs/ato1_floresta/infra/sanctuary.glb",
      "void_obelisk": "packs/ato1_floresta/infra/sanctuary.glb",
      "fountain": "packs/ato1_floresta/infra/sanctuary.glb",

      // 2. Natureza / Flora Canônica & Aliases
      "arvore_floresta_01": "packs/ato1_floresta/natureza/arvore_floresta_01.glb",
      "tree": "packs/ato1_floresta/natureza/arvore_floresta_01.glb",
      "oak": "packs/ato1_floresta/natureza/arvore_floresta_01.glb",
      "flora_carvalho_ancestral_1": "packs/ato1_floresta/natureza/arvore_floresta_01.glb",
      "flora_carvalho_ancestral_2": "packs/ato1_floresta/natureza/arvore_floresta_01.glb",
      "arvore_floresta_02": "packs/ato1_floresta/natureza/arvore_floresta_02.glb",
      "flora_arvoredo_ancestral": "packs/ato1_floresta/natureza/arvore_floresta_02.glb",
      "arvore_floresta_04": "packs/ato1_floresta/natureza/arvore_floresta_04.glb",
      "tree_pine_orange_large": "packs/ato1_floresta/natureza/arvore_floresta_04.glb",
      "flora_bosque_pinheiros_degradado": "packs/ato1_floresta/natureza/arvore_floresta_04.glb",
      "arvore_floresta_06": "packs/ato1_floresta/natureza/arvore_floresta_06.glb",
      "tree_dead_large": "packs/ato1_floresta/natureza/arvore_floresta_06.glb",
      "tree_pine_yellow_large": "packs/ato1_floresta/natureza/arvore_floresta_06.glb",
      "arvore_floresta_08": "packs/ato1_floresta/natureza/arvore_floresta_08.glb",
      "pine": "packs/ato1_floresta/natureza/arvore_floresta_08.glb",
      "flora_pinheiro_sombrio": "packs/ato1_floresta/natureza/arvore_floresta_08.glb",
      "flora_bosque_pinheiros_sombrios": "packs/ato1_floresta/natureza/arvore_floresta_08.glb",
      "arvore_floresta_10": "packs/ato1_floresta/natureza/arvore_floresta_10.glb",
      "tree_dead_medium": "packs/ato1_floresta/natureza/arvore_floresta_10.glb",

      // 3. Adereços & Ambientação Canônica
      "bench": "packs/ato1_floresta/aderecos/bench.fbx",
      "bench_decorated": "packs/ato1_floresta/aderecos/bench.fbx",
      "fence_gate": "packs/ato1_floresta/aderecos/fence_gate.fbx",
      "fence": "packs/ato1_floresta/aderecos/fence_gate.fbx",
      "fence_broken": "packs/ato1_floresta/aderecos/fence_gate.fbx",
      "fence_seperate": "packs/ato1_floresta/aderecos/fence_gate.fbx",
      "fence_seperate_broken": "packs/ato1_floresta/aderecos/fence_gate.fbx",
      "gate": "packs/ato1_floresta/aderecos/fence_gate.fbx",
      "iron_gate": "packs/ato1_floresta/aderecos/fence_gate.fbx",
      "void_gate": "packs/ato1_floresta/aderecos/fence_gate.fbx",
      "bone_wall": "packs/ato1_floresta/aderecos/fence_gate.fbx",
      "wall": "packs/ato1_floresta/aderecos/fence_gate.fbx",
      "wall_h": "packs/ato1_floresta/aderecos/fence_gate.fbx",
      "wall_v": "packs/ato1_floresta/aderecos/fence_gate.fbx",
      "flowers": "packs/ato1_floresta/aderecos/flowers.fbx",
      "post_lantern": "packs/ato1_floresta/aderecos/post_lantern.fbx",
      "lantern": "packs/ato1_floresta/aderecos/post_lantern.fbx",
      "post": "packs/ato1_floresta/aderecos/post_lantern.fbx",
      "post_skull": "packs/ato1_floresta/aderecos/post_lantern.fbx",
      "pumpkin_orange_jackolantern": "packs/ato1_floresta/aderecos/pumpkin_orange_jackolantern.fbx",
      "pumpkin_orange": "packs/ato1_floresta/aderecos/pumpkin_orange_jackolantern.fbx",
      "rocks_deco": "packs/ato1_floresta/aderecos/rocks_deco.fbx",
      "prop_agrupamento_rochas_abissais": "packs/ato1_floresta/aderecos/rocks_deco.fbx",
      "prop_monolito_rocha_negra": "packs/ato1_floresta/aderecos/rocks_deco.fbx",
      "poi_montanha_penedo_monolitico": "packs/ato1_floresta/aderecos/rocks_deco.fbx",
      "stump": "packs/ato1_floresta/aderecos/stump.fbx",
      "flora_arvoredo_ancestral_degradado": "packs/ato1_floresta/aderecos/stump.fbx",
      "crates": "packs/ato1_floresta/infra/celeiro_graos_floresta.glb",
      "prop_caixote_despojos": "packs/ato1_floresta/infra/celeiro_graos_floresta.glb",
      "prop_pilha_caixotes_grande": "packs/ato1_floresta/infra/celeiro_graos_floresta.glb",
      "prop_pilha_toras_negras": "packs/ato1_floresta/infra/sawmill.glb",
      "coffin": "packs/ato1_floresta/aderecos/rocks_deco.fbx",
      "graveyard": "packs/ato1_floresta/infra/sanctuary.glb",

      // 4. Terrenos & Vias
      "piso_tabuas_floresta": "packs/ato1_floresta/vias/piso_tabuas_floresta.glb",
      "wood_bridge": "packs/ato1_floresta/vias/piso_tabuas_floresta.glb",
      "path_a": "packs/ato1_floresta/vias/path_a.glb",

      // 5. Legião / Servos
      "tier1_cria_cadaverica": "characters/models/tier1_cria_cadaverica.fbx",
      "tier1_arrastador_mordecai": "characters/models/tier1_arrastador_mordecai.fbx",
      "tier2_ceifador_carnical": "characters/models/tier2_ceifador_carnical.fbx",
      "tier3_guardiao_ascenso": "characters/models/tier3_guardiao_ascenso.fbx",

      // 6. Interiores do Talho (Ato II - Modular GLB Real)
      "talho_int_piso_pedra_1x1": "packs/ato2_talho/interiores/talho_int_piso_pedra_1x1.glb",
      "talho_int_parede_reta_1x1": "packs/ato2_talho/interiores/talho_int_parede_reta_1x1.glb",
      "talho_int_parede_canto_1x1": "packs/ato2_talho/interiores/talho_int_parede_canto_1x1.glb",
      "talho_int_parede_ruina_vazio_1x1": "packs/ato2_talho/interiores/talho_int_parede_ruina_vazio_1x1.glb",
      "talho_int_pilar_gotico_1x1": "packs/ato2_talho/interiores/talho_int_pilar_gotico_1x1.glb",
      "talho_int_portal_arqueado_1x1": "packs/ato2_talho/interiores/talho_int_portal_arqueado_1x1.glb",
      "talho_int_portas_duplas_madeira_ferro": "packs/ato2_talho/interiores/talho_int_portas_duplas_madeira_ferro.glb",
      "talho_disp_gaiola_suspensa_2x2": "packs/ato2_talho/interiores/talho_disp_gaiola_suspensa_2x2.glb",
      "talho_disp_gaiola_vertical_humana_1x1": "packs/ato2_talho/interiores/talho_disp_gaiola_vertical_humana_1x1.glb",
      "talho_disp_pedestal_evisceracao_1x1": "packs/ato2_talho/interiores/talho_disp_pedestal_evisceracao_1x1.glb",
      "talho_prop_estante_grimoires_1x1": "packs/ato2_talho/interiores/talho_prop_estante_grimoires_1x1.glb",
      "talho_prop_candelabro_gotico_teto": "packs/ato2_talho/interiores/talho_prop_candelabro_gotico_teto.glb",
      "talho_prop_barril_sangue_1x1": "packs/ato2_talho/interiores/talho_prop_barril_sangue_1x1.glb",
      "talho_prop_caixote_ossos_1x1": "packs/ato2_talho/interiores/talho_prop_caixote_ossos_1x1.glb",
      "talho_prop_estatua_guardiao_relevo_2x2": "packs/ato2_talho/interiores/talho_prop_estatua_guardiao_relevo_2x2.glb"
    };

    this.kaykitAtlasTexture = null;
    this.characterAtlasTexture = null;
    this.failedModels = new Set();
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

      // Carrega texturas atlas canônicas com sRGB encoding (Otimizado com WebP + Re-bake automático de thumbnails)
      if (typeof THREE.TextureLoader !== 'undefined') {
        const texLoader = new THREE.TextureLoader();
        this.kaykitAtlasTexture = texLoader.load(
          './assets/packs/ato1_floresta/texturas/halloweenbits_texture.webp',
          () => {
            if (this.kaykitAtlasTexture) this.kaykitAtlasTexture.needsUpdate = true;
            this.rebakeAllSprites();
          }
        );
        if (this.kaykitAtlasTexture) this.kaykitAtlasTexture.encoding = THREE.sRGBEncoding;

        this.characterAtlasTexture = texLoader.load(
          './assets/characters/textures/WBA_GradientAtlas_Halloween_v1.webp',
          () => {
            if (this.characterAtlasTexture) this.characterAtlasTexture.needsUpdate = true;
            this.rebakeAllSprites();
          }
        );
        if (this.characterAtlasTexture) this.characterAtlasTexture.encoding = THREE.sRGBEncoding;
      }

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
    if (!id) return "packs/ato1_floresta/natureza/arvore_floresta_01.glb";

    const cleanId = String(id).toLowerCase().trim().replace(/\.(fbx|glb)$/i, '');

    // 1. Mapeamento direto pré-definido
    if (this.idToFbxMap[cleanId]) {
      return this.idToFbxMap[cleanId];
    }

    // 2. Coincidência direta exata na lista de arquivos físicos
    for (const f of AVAILABLE_FBX_MODELS) {
      const baseName = f.split('/').pop();
      const fClean = baseName.toLowerCase().replace(/\.(fbx|glb)$/i, '');
      if (fClean === cleanId || baseName.toLowerCase() === `${cleanId}.fbx` || baseName.toLowerCase() === `${cleanId}.glb` || f.toLowerCase() === cleanId) {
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

    // 4. Pontuação ponderada contra os modelos físicos
    let bestFile = null;
    let bestScore = -1;
    let minLenDiff = 999;

    for (const f of AVAILABLE_FBX_MODELS) {
      const baseName = f.split('/').pop();
      const fClean = baseName.toLowerCase().replace(/\.(fbx|glb)$/i, '');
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
      return "packs/ato1_floresta/natureza/arvore_floresta_01.glb";
    }

    return "packs/ato1_floresta/infra/cabana_pioneira_floresta.glb";
  }

  /**
   * Obtém o nome do arquivo FBX, GLB ou PNG Billboard associado a um ID, garantindo existência física
   */
  getFBXFileName(id) {
    if (!id) return "packs/ato1_floresta/natureza/arvore_floresta_01.glb";

    const cleanId = String(id).toLowerCase().trim().replace(/\.(fbx|glb|png|webp)$/i, '');

    // 0. Mapeamento Canônico Direto tem prioridade máxima absoluta (Assets recém-forjados)
    if (this.idToFbxMap[cleanId]) {
      return this.idToFbxMap[cleanId];
    }

    // 1. Se o catálogo declara um glb/arquivo/png físico válido (packs de bioma ou billboard)
    if (CATALOGO[id]) {
      if (CATALOGO[id].glb) return CATALOGO[id].glb;
      if (CATALOGO[id].arquivo) return CATALOGO[id].arquivo;
      if (CATALOGO[id].png) return CATALOGO[id].png;
    }

    // 2. Se já é um path ou arquivo direto de glb/gltf, fbx ou png/webp em packs
    if (typeof id === 'string' && (id.startsWith('packs/') || id.startsWith('assets/'))) {
      return id;
    }
    if (typeof id === 'string' && (id.endsWith('.glb') || id.endsWith('.gltf') || id.endsWith('.png') || id.endsWith('.webp'))) {
      return id;
    }

    // 3. Se o catálogo declara um fbx físico válido (com subdiretório em pack ou na lista base)
    if (CATALOGO[id] && CATALOGO[id].fbx) {
      const fbxPath = CATALOGO[id].fbx;
      if (fbxPath.startsWith('packs/') || fbxPath.startsWith('assets/')) {
        return fbxPath;
      }
      for (const f of AVAILABLE_FBX_MODELS) {
        if (f.endsWith('/' + fbxPath) || f === fbxPath) return f;
      }
      return fbxPath;
    }

    // 4. Se já coincide com algum arquivo em AVAILABLE_FBX_MODELS
    for (const f of AVAILABLE_FBX_MODELS) {
      const baseName = f.split('/').pop();
      if (f === id || baseName === id) {
        return f;
      }
    }

    // 5. Resolução por proximidade semântica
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
   * Expulsa um modelo do cache Three.js para permitir que substituições assíncronas do Bone Studio
   * recarreguem a geometria física imediatamente sem exigir reinício da página.
   */
  evictModel(id) {
    if (!id) return;
    this.models.delete(id);
    const fileName = this.getFBXFileName(id);
    if (fileName) {
      this.models.delete(fileName);
      this.failedModels.delete(fileName);
      this.loadingPromises.delete(fileName);
    }
    this.failedModels.delete(id);
    this.loadingPromises.delete(id);
    console.log(`[FBXModelManager] Cache do modelo '${id}' purgado com sucesso para recarga assíncrona.`);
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
    if (this.failedModels.has(id)) return null;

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
    if (!fileName || this.failedModels.has(fileName)) return null;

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
      : (fileName.startsWith('assets/') ? `./${fileName}` : `./assets/packs/${fileName}`);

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
          this.failedModels.add(id);
          if (fileName) this.failedModels.add(fileName);
          resolve(null);
        }
      };

      const onModelError = (err) => {
        console.warn(`[FBXModelManager] Falha de carga em '${url}':`, err);
        this.loadingPromises.delete(id);
        this.failedModels.add(id);
        if (fileName) this.failedModels.add(fileName);
        resolve(null);
      };

      // Carregador Polimórfico Resiliente do Vazio:
      // Busca o binário real e autodetecta se é GLB ou FBX pelos Magic Bytes ('glTF')
      const carregarComFallback = async () => {
        const urlsCandidatas = [url];
        const baseName = fileName.split('/').pop().replace(/\.[^/.]+$/, '');

        const packCandidates = [
          `./assets/packs/ato2_talho/interiores/${baseName}.glb`,
          `./assets/packs/ato1_floresta/infra/${baseName}.glb`,
          `./assets/packs/ato1_floresta/infra/${baseName}.fbx`,
          `./assets/packs/ato1_floresta/natureza/${baseName}.glb`,
          `./assets/packs/ato1_floresta/natureza/${baseName}.fbx`,
          `./assets/packs/ato1_floresta/aderecos/${baseName}.glb`,
          `./assets/packs/ato1_floresta/aderecos/${baseName}.fbx`,
          `./assets/packs/ato1_floresta/vias/${baseName}.glb`
        ];

        for (const cand of packCandidates) {
          if (!urlsCandidatas.includes(cand)) {
            urlsCandidatas.push(cand);
          }
        }

        const fallbackCanon = this.idToFbxMap[id] || this.resolveClosestFBX(id);
        if (fallbackCanon) {
          const fallbackUrl = fallbackCanon.startsWith('packs/')
            ? `./assets/${fallbackCanon}`
            : (fallbackCanon.startsWith('assets/') ? `./${fallbackCanon}` : `./assets/packs/${fallbackCanon}`);
          if (!urlsCandidatas.includes(fallbackUrl)) {
            urlsCandidatas.push(fallbackUrl);
          }
        }

        if (id === 'shrine' || baseName === 'shrine') {
          urlsCandidatas.push('./assets/packs/ato1_floresta/infra/shrine.glb');
        }

        let buffer = null;
        let finalOriginUrl = url;
        const cacheVer = (typeof localStorage !== 'undefined' && localStorage.getItem('necro_manifest_version'))
          ? `?v=${localStorage.getItem('necro_manifest_version')}`
          : '';

        for (const candidate of urlsCandidatas) {
          try {
            const fetchUrl = candidate.includes('?') ? candidate : `${candidate}${cacheVer}`;
            const resp = await fetch(fetchUrl, { cache: 'no-cache' });
            if (resp.ok) {
              buffer = await resp.arrayBuffer();
              finalOriginUrl = candidate;
              break;
            }
          } catch (e) {}
        }

        if (!buffer || buffer.byteLength === 0) {
          // Último recurso resiliente: tenta a cabana ou a árvore primordial se for flora
          const emergencyUrl = (id.includes('tree') || id.includes('flora') || id.includes('arvore'))
            ? './assets/packs/ato1_floresta/natureza/arvore_floresta_01.glb'
            : './assets/packs/ato1_floresta/infra/cabana_pioneira_floresta.glb';
          try {
            const fetchUrl = emergencyUrl.includes('?') ? emergencyUrl : `${emergencyUrl}${cacheVer}`;
            const resp = await fetch(fetchUrl, { cache: 'no-cache' });
            if (resp.ok) {
              buffer = await resp.arrayBuffer();
              finalOriginUrl = emergencyUrl;
            }
          } catch (e) {}
        }

        if (!buffer || buffer.byteLength === 0) {
          onModelError(new Error(`Nenhum arquivo 3D localizado para '${id}' em: ${urlsCandidatas.join(', ')}`));
          return;
        }

        this._parseBufferPolymorphic(buffer, finalOriginUrl, onModelLoaded, onModelError);
      };

      carregarComFallback();
    });

    this.loadingPromises.set(id, promise);
    return promise;
  }

  /**
   * Parseador polimórfico: inspeciona magic bytes e escolhe TextureLoader (Billboard PNG/WebP), GLTFLoader ou FBXLoader dinamicamente
   */
  _parseBufferPolymorphic(buffer, originUrl, onModelLoaded, onModelError) {
    try {
      // 1. Checa Magic Bytes do PNG: 0x89, 0x50, 0x4E, 0x47 ou extensão PNG/WebP (Billboard 2.5D do Vazio)
      const isPNG = buffer.byteLength >= 4 &&
        new Uint8Array(buffer, 0, 4)[0] === 0x89 &&
        new Uint8Array(buffer, 0, 4)[1] === 0x50 &&
        new Uint8Array(buffer, 0, 4)[2] === 0x4E &&
        new Uint8Array(buffer, 0, 4)[3] === 0x47;

      if (isPNG || originUrl.toLowerCase().endsWith('.png') || originUrl.toLowerCase().endsWith('.webp')) {
        if (typeof THREE !== 'undefined' && THREE.TextureLoader) {
          const mime = originUrl.toLowerCase().endsWith('.webp') ? 'image/webp' : 'image/png';
          let blobUrl;
          if (typeof Blob !== 'undefined' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
            const blob = new Blob([buffer], { type: mime });
            blobUrl = URL.createObjectURL(blob);
          } else {
            blobUrl = originUrl;
          }

          const texLoader = new THREE.TextureLoader();
          texLoader.load(blobUrl, (texture) => {
            if (blobUrl.startsWith('blob:') && typeof URL.revokeObjectURL === 'function') {
              URL.revokeObjectURL(blobUrl);
            }
            texture.encoding = THREE.sRGBEncoding;

            const imgW = (texture.image && texture.image.width) || 256;
            const imgH = (texture.image && texture.image.height) || 256;
            const aspect = imgW / imgH;
            const alturaQuad = 18.0;
            const larguraQuad = alturaQuad * aspect;

            const geom = new THREE.PlaneGeometry(larguraQuad, alturaQuad);
            // Ancoragem Soberana na Raiz: Y=0 na base do solo
            geom.translate(0, alturaQuad / 2, 0);

            const mat = new THREE.MeshStandardMaterial({
              map: texture,
              transparent: true,
              alphaTest: 0.15,
              side: THREE.DoubleSide,
              roughness: 0.85,
              metalness: 0.05
            });
            mat.userData = { origAlphaTest: 0.15 };

            const mesh = new THREE.Mesh(geom, mat);
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            mesh.name = `billboard_quad_${originUrl.split('/').pop().replace(/\.[^/.]+$/, '')}`;
            mesh.userData = { isBillboard: true, isFlora: true, larguraQuad, alturaQuad };

            const group = new THREE.Group();
            group.add(mesh);
            group.userData = { isBillboard: true, isFlora: true };

            onModelLoaded(group);
          }, undefined, onModelError);
          return;
        }
      }

      // 2. Checa Magic Bytes do GLB: 'glTF' (0x67, 0x6C, 0x54, 0x46)
      const isGLB = buffer.byteLength >= 4 &&
        new Uint8Array(buffer, 0, 4)[0] === 0x67 &&
        new Uint8Array(buffer, 0, 4)[1] === 0x6C &&
        new Uint8Array(buffer, 0, 4)[2] === 0x54 &&
        new Uint8Array(buffer, 0, 4)[3] === 0x46;

      if (isGLB || originUrl.toLowerCase().endsWith('.glb') || originUrl.toLowerCase().endsWith('.gltf')) {
        if (typeof THREE.GLTFLoader !== 'undefined') {
          const gltfLoader = new THREE.GLTFLoader();
          gltfLoader.parse(buffer, '', (gltf) => {
            const obj = gltf.scene || (gltf.scenes && gltf.scenes[0]) || gltf;
            onModelLoaded(obj);
          }, onModelError);
          return;
        }
      }

      // 3. Senão, processa via FBXLoader nativo
      if (typeof THREE.FBXLoader !== 'undefined') {
        const fbxLoader = new THREE.FBXLoader();
        const obj = fbxLoader.parse(buffer, '');
        onModelLoaded(obj);
        return;
      }

      throw new Error('Nenhum parser 3D disponível no escopo para carregar buffer');
    } catch (err) {
      onModelError(err);
    }
  }

  /**
   * Normaliza a malha 3D, atribui materiais dark fantasy e assa o sprite isométrico
   */
  _processAndBakeModel(id, object, fileName) {
    let vertexCount = 0;
    let triangleCount = 0;

    // 0. Remove planos de sombra/chão fakes (meshes planas com altura y < 0.1 e span horizontal > 5)
    const discardMeshes = [];
    object.traverse((child) => {
      if (child.isMesh) {
        if (child.userData && child.userData.isBillboard) return;
        const b = new THREE.Box3().setFromObject(child);
        const s = b.getSize(new THREE.Vector3());
        if (s.y < 0.1 && (s.x > 5 || s.z > 5)) {
          discardMeshes.push(child);
        }
      }
    });
    for (const dm of discardMeshes) {
      if (dm.parent) dm.parent.remove(dm);
    }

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

    // Otimização Soberana do Arquiteto do Vazio:
    // Funde centenas de sub-meshes de folhas ou peças modulares em geometrias atômicas contíguas
    this._fundirSubmeshesPorMaterial(object, id, fileName);

    const box = new THREE.Box3().setFromObject(object);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());

    // Centraliza internamente para que o pivô do modelo coincida com o centro da base
    object.position.x = -center.x;
    object.position.y = -box.min.y;
    object.position.z = -center.z;

    const centeredGroup = new THREE.Group();
    centeredGroup.name = 'centered_' + id;
    centeredGroup.add(object);
    centeredGroup.updateMatrixWorld(true);

    const spriteCanvas = document.createElement('canvas');
    spriteCanvas.width = this.renderSize;
    spriteCanvas.height = this.renderSize;

    const entry = {
      id,
      fileName,
      fbxObject: centeredGroup,
      spriteCanvas,
      thumbnailDataUrl: null,
      width: 64,
      height: 64,
      anchorX: 32,
      anchorY: 52,
      vertices: Math.round(vertexCount),
      triangles: Math.round(triangleCount),
      dimensions: {
        x: parseFloat(size.x.toFixed(3)),
        y: parseFloat(size.y.toFixed(3)),
        z: parseFloat(size.z.toFixed(3))
      }
    };

    this.bakeSpriteForModel(entry);
    return entry;
  }

  /**
   * Assa (ou re-assa) o sprite isométrico 3D para um modelo carregado,
   * tratando matrizes de mundo, frustum ortográfico simétrico e texturas assíncronas pendentes.
   */
  bakeSpriteForModel(entry) {
    if (!entry || !entry.fbxObject || !this.offscreenRenderer || !this.offscreenScene || !this.offscreenCamera) {
      return entry;
    }

    const { id, fbxObject } = entry;
    fbxObject.updateMatrixWorld(true);
    const baseBox = new THREE.Box3().setFromObject(fbxObject);
    const baseSize = baseBox.getSize(new THREE.Vector3());

    const maxDimension = Math.max(baseSize.x, baseSize.z, baseSize.y * 0.65) || 1;
    const targetBaseSize = 36;
    const scaleFactor = targetBaseSize / maxDimension;

    const modelGroup = new THREE.Group();
    const clonedObj = fbxObject.clone(true);

    // Se alguma textura ainda não decodificou (.image incompleta), aplica fallback temporário visível e agenda re-bake
    const restoredMaterials = [];
    let hasPendingTexture = false;

    clonedObj.traverse((child) => {
      if (!child.isMesh || !child.material) return;
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      const clonedMats = mats.map((mat) => {
        if (!mat) return mat;
        const mapImg = mat.map ? mat.map.image : null;
        const imgReady = mapImg && (
          (typeof mapImg.complete === 'boolean' ? mapImg.complete && (mapImg.naturalWidth > 0 || mapImg.width > 0) : true)
        );
        if (mat.map && !imgReady) {
          hasPendingTexture = true;
          const fallbackMat = mat.clone();
          fallbackMat.map = null;
          const idLow = (id || '').toLowerCase();
          if (idLow.includes('pine') || idLow.includes('tree') || idLow.includes('flora') || idLow.includes('arvore') || idLow.includes('stump')) {
            fallbackMat.color = new THREE.Color(idLow.includes('orange') ? 0xd97706 : 0x2d6a4f);
            fallbackMat.emissive = new THREE.Color(0x14281d);
            fallbackMat.emissiveIntensity = 0.28;
          } else {
            fallbackMat.color = new THREE.Color(0x94a3b8);
            fallbackMat.emissive = new THREE.Color(0x1e293b);
            fallbackMat.emissiveIntensity = 0.22;
          }
          fallbackMat.needsUpdate = true;
          return fallbackMat;
        }
        return mat;
      });
      if (Array.isArray(child.material)) {
        restoredMaterials.push({ mesh: child, orig: child.material });
        child.material = clonedMats;
      } else {
        restoredMaterials.push({ mesh: child, orig: child.material });
        child.material = clonedMats[0];
      }
    });

    modelGroup.add(clonedObj);
    modelGroup.scale.set(scaleFactor, scaleFactor, scaleFactor);
    modelGroup.updateMatrixWorld(true);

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
    this.offscreenScene.updateMatrixWorld(true);

    const scaledBox = new THREE.Box3().setFromObject(modelGroup);
    const scaledCenter = scaledBox.getCenter(new THREE.Vector3());
    const scaledSize = scaledBox.getSize(new THREE.Vector3());

    const maxSpan = Math.max(scaledSize.x, scaledSize.y, scaledSize.z) * 1.25;
    const halfSpan = Math.max(maxSpan / 2, 20);

    const elevRad = 30 * (Math.PI / 180);
    const azimRad = 45 * (Math.PI / 180);
    const dist = 120;
    const cx = dist * Math.cos(elevRad) * Math.sin(azimRad);
    const cy = dist * Math.sin(elevRad);
    const cz = dist * Math.cos(elevRad) * Math.cos(azimRad);

    this.offscreenCamera.position.set(
      scaledCenter.x + cx,
      scaledCenter.y + cy,
      scaledCenter.z + cz
    );
    this.offscreenCamera.left = -halfSpan;
    this.offscreenCamera.right = halfSpan;
    this.offscreenCamera.top = halfSpan;
    this.offscreenCamera.bottom = -halfSpan;
    this.offscreenCamera.updateProjectionMatrix();
    this.offscreenCamera.lookAt(scaledCenter.x, scaledCenter.y, scaledCenter.z);

    this.offscreenRenderer.clear();
    this.offscreenRenderer.render(this.offscreenScene, this.offscreenCamera);

    const spriteCanvas = entry.spriteCanvas || document.createElement('canvas');
    spriteCanvas.width = this.renderSize;
    spriteCanvas.height = this.renderSize;
    const ctx = spriteCanvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, this.renderSize, this.renderSize);
      // Desenha pedestal isométrico sutil sob o modelo 3D para leitura imediata de base
      const midX = this.renderSize / 2;
      const baseY = this.renderSize * 0.78;
      const rx = this.renderSize * 0.34;
      const ry = this.renderSize * 0.17;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(midX, baseY - ry);
      ctx.lineTo(midX + rx, baseY);
      ctx.lineTo(midX, baseY + ry);
      ctx.lineTo(midX - rx, baseY);
      ctx.closePath();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(201, 162, 39, 0.42)';
      ctx.stroke();
      ctx.restore();

      ctx.drawImage(this.offscreenCanvas, 0, 0);
    }

    entry.spriteCanvas = spriteCanvas;
    try {
      if (typeof spriteCanvas.toDataURL === 'function') {
        entry.thumbnailDataUrl = spriteCanvas.toDataURL();
      }
    } catch (e) {}

    const visualWidth = Math.round(Math.max(64, scaledSize.x * 2.2));
    const visualHeight = Math.round(visualWidth * (scaledSize.y / Math.max(1, scaledSize.x)) + 16);
    entry.width = visualWidth;
    entry.height = Math.max(visualHeight, 48);
    entry.anchorX = visualWidth / 2;
    entry.anchorY = Math.max(visualHeight, 48) - 12;

    if (hasPendingTexture && typeof setTimeout === 'function' && !entry._rebakeScheduled) {
      entry._rebakeScheduled = true;
      setTimeout(() => {
        entry._rebakeScheduled = false;
        this.bakeSpriteForModel(entry);
        for (const cb of this.onModelReadyCallbacks) {
          try { cb(entry.id, entry); } catch (e) {}
        }
      }, 450);
    }

    return entry;
  }

  /**
   * Re-assa todos os sprites 3D em cache quando uma textura atlas compartilhada termina de carregar
   */
  rebakeAllSprites() {
    if (!this.models || this.models.size === 0) return;
    for (const [id, entry] of this.models.entries()) {
      if (entry && entry.fbxObject) {
        this.bakeSpriteForModel(entry);
        for (const cb of this.onModelReadyCallbacks) {
          try { cb(id, entry); } catch (e) {}
        }
      }
    }
  }

  /**
   * Renderiza a miniatura 3D de um item diretamente em um <canvas> ou <img>,
   * disparando o carregamento assíncrono caso o modelo ainda não esteja em cache.
   */
  renderModelPreviewToElement(id, targetCanvas = null, targetImg = null, options = {}) {
    const { locked = false, onReady = null } = options;

    const drawEntry = (entry) => {
      if (!entry || !entry.spriteCanvas) return false;
      if (!entry.thumbnailDataUrl) {
        this.bakeSpriteForModel(entry);
      }
      if (targetCanvas && typeof targetCanvas.getContext === 'function') {
        const ctx = targetCanvas.getContext('2d');
        if (ctx) {
          const w = targetCanvas.width || 64;
          const h = targetCanvas.height || 64;
          ctx.clearRect(0, 0, w, h);
          ctx.save();
          if (locked) {
            ctx.globalAlpha = 0.38;
            ctx.filter = 'grayscale(70%) brightness(65%)';
          }
          ctx.drawImage(entry.spriteCanvas, 0, 0, w, h);
          ctx.restore();
        }
      }
      if (targetImg) {
        const dataUrl = entry.thumbnailDataUrl || (typeof entry.spriteCanvas.toDataURL === 'function' ? entry.spriteCanvas.toDataURL() : '');
        if (dataUrl) {
          targetImg.src = dataUrl;
          targetImg.style.display = 'block';
        }
      }
      if (typeof onReady === 'function') {
        onReady(entry);
      }
      return true;
    };

    const existing = this.models.get(id);
    if (existing && existing.spriteCanvas) {
      drawEntry(existing);
      return Promise.resolve(existing);
    }

    return this.loadModel(id).then((loaded) => {
      if (loaded) {
        drawEntry(loaded);
      }
      return loaded;
    }).catch(() => null);
  }

  /**
   * Aprimora materiais crus ou escuros com shaders e tons canônicos do Necro
   */
  _enhanceMaterials(child, id, fileName) {
    if (!child.material) return;
    const isArray = Array.isArray(child.material);
    let materials = isArray ? child.material : [child.material];

    // Sanitização profunda: substitui materiais legados ou com extensões quebradas (KHR_materials_pbrSpecularGlossiness)
    materials = materials.map((mat) => {
      if (mat.isGLTFSpecularGlossinessMaterial || (mat.defines && (mat.defines.USE_SPECULARMAP !== undefined || mat.defines.USE_GLOSSINESSMAP !== undefined))) {
        const cleanMat = new THREE.MeshStandardMaterial({
          color: mat.color ? mat.color.clone() : new THREE.Color(0xffffff),
          map: mat.map || null,
          roughness: mat.roughness != null ? mat.roughness : 0.8,
          metalness: 0.05,
          side: THREE.DoubleSide
        });
        cleanMat.name = mat.name;
        return cleanMat;
      }
      return mat;
    });

    if (isArray) {
      child.material = materials;
    } else {
      child.material = materials[0];
    }

    materials.forEach((mat) => {
      mat.side = THREE.DoubleSide;

      if (mat.metalness > 0.3 && !((mat.name || '').toLowerCase().includes('metal'))) {
        mat.metalness = 0.05;
      }

      const matName = (mat.name || '').toLowerCase();
      const nodeName = (child.name || '').toLowerCase();
      const fileLower = (fileName || '').toLowerCase();
      const idLower = (id || '').toLowerCase();

      // 1. Injeção de Atlas de Textura Canônico em modelos FBX sem textura embutida
      if (!mat.map && this.kaykitAtlasTexture && (fileLower.includes('kaykit') || idLower.includes('crypt') || idLower.includes('tree_dead') || idLower.includes('grave') || idLower.includes('coffin') || idLower.includes('fence') || idLower.includes('arch') || idLower.includes('bench'))) {
        mat.map = this.kaykitAtlasTexture;
        if (mat.color) mat.color.setHex(0xffffff);
        mat.needsUpdate = true;
      } else if (!mat.map && this.characterAtlasTexture && (fileLower.includes('character') || idLower.includes('tier') || idLower.includes('mordecai'))) {
        mat.map = this.characterAtlasTexture;
        if (mat.color) mat.color.setHex(0xffffff);
        mat.needsUpdate = true;
      }

      // 2. Se o modelo já possui textura mapeada (como assets de GLTF/GLB), respeita o mapa original e garante cores vivas
      if (mat.map) {
        if (mat.map.encoding !== THREE.sRGBEncoding) {
          mat.map.encoding = THREE.sRGBEncoding;
          mat.map.needsUpdate = true;
        }
        if (mat.color) {
          mat.color.setHex(0xffffff);
        }
        if (mat.metalness > 0.2 && !matName.includes('metal')) {
          mat.metalness = 0.05;
        }
        mat.roughness = mat.roughness != null ? mat.roughness : 0.75;

        // Se for folhagem, billboard quad ou textura com canal alpha, assegura alphaTest e recorte estrito do fundo preto
        const isBillboardOrLeaf = nodeName.includes('billboard') || nodeName.includes('quad') ||
                                  matName.includes('leaf') || matName.includes('foliage') ||
                                  fileLower.includes('flora') || fileLower.includes('arvore') || idLower.includes('arvore') ||
                                  (child.userData && child.userData.isBillboard);
        if (isBillboardOrLeaf || mat.transparent || (mat.alphaTest != null && mat.alphaTest > 0)) {
          mat.alphaTest = (mat.alphaTest && mat.alphaTest > 0) ? mat.alphaTest : 0.25;
          mat.depthWrite = true;
          mat.side = THREE.DoubleSide;
          if (!mat.userData) mat.userData = {};
          mat.userData.origAlphaTest = mat.alphaTest;
          child.userData.isBillboard = true;
        }
        return;
      }

      if (matName.includes('wood') || nodeName.includes('wood') || matName.includes('timber') || matName.includes('tronco') || matName.includes('bark') || nodeName.includes('bark')) {
        mat.color = new THREE.Color(0x5c3a21);
        mat.roughness = 0.82;
      } else if (matName.includes('leaf') || matName.includes('foliage') || nodeName.includes('leaf') || fileLower.includes('flora') || fileLower.includes('arvore') || idLower.includes('arvore')) {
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
          mat.metalness = 0.05;
          mat.roughness = 0.76;
        }
      }
    });
  }

  /**
   * Fusão Atômica de Geometrias:
   * Une centenas de sub-meshes fragmentadas (ex: folhagens de árvores GLB)
   * em uma única BufferGeometry contígua por material, reduzindo draw calls de 3.300+ para < 80.
   */
  _fundirSubmeshesPorMaterial(rootObject, id, fileName) {
    if (!rootObject || typeof THREE === 'undefined') return;
    if (rootObject.userData && rootObject.userData.isBillboard) return;

    const meshesPorMaterial = new Map();
    const todasMeshes = [];

    rootObject.updateMatrixWorld(true);
    const rootInv = new THREE.Matrix4().copy(rootObject.matrixWorld).invert();

    const getMatSignature = (m) => {
      if (!m) return 'padrao';
      const mapId = m.map ? (m.map.uuid || m.map.name || 'map') : 'nomap';
      const col = m.color ? m.color.getHexString() : 'ffffff';
      const r = Math.round((m.roughness || 0) * 10);
      const met = Math.round((m.metalness || 0) * 10);
      const op = Math.round((m.opacity || 1) * 10);
      return `${m.type}_${mapId}_${col}_${r}_${met}_${op}`;
    };

    rootObject.traverse((child) => {
      if (child.isMesh && child.geometry && child.geometry.attributes && child.geometry.attributes.position) {
        todasMeshes.push(child);
        const mat = child.material;
        const matKey = Array.isArray(mat) ? mat.map(getMatSignature).join('_') : getMatSignature(mat);
        if (!meshesPorMaterial.has(matKey)) {
          meshesPorMaterial.set(matKey, { material: mat, meshes: [] });
        }
        meshesPorMaterial.get(matKey).meshes.push(child);
      }
    });

    // Se o modelo tem poucas meshes (ex: 1 ou 2), não necessita de merge
    if (todasMeshes.length <= 2) return;

    const isFlora = (typeof id === 'string' && (id.startsWith('arvore_') || id.startsWith('flora_'))) ||
                    (typeof fileName === 'string' && fileName.includes('natureza'));

    todasMeshes.forEach((m) => {
      if (m.parent) m.parent.remove(m);
    });

    for (const [matKey, grupo] of meshesPorMaterial.entries()) {
      const { material, meshes } = grupo;
      if (!meshes.length) continue;

      let totalPos = 0;
      let totalIdx = 0;
      let temNormals = true;
      let temUvs = true;

      for (const m of meshes) {
        const geom = m.geometry;
        totalPos += geom.attributes.position.count;
        if (geom.index) totalIdx += geom.index.count;
        else totalIdx += geom.attributes.position.count;
        if (!geom.attributes.normal) temNormals = false;
        if (!geom.attributes.uv) temUvs = false;
      }

      const positions = new Float32Array(totalPos * 3);
      const normals = temNormals ? new Float32Array(totalPos * 3) : null;
      const uvs = temUvs ? new Float32Array(totalPos * 2) : null;
      const indices = new Uint32Array(totalIdx);

      let posOffset = 0;
      let idxOffset = 0;
      let vertexOffset = 0;

      const v = new THREE.Vector3();
      const n = new THREE.Vector3();
      const localMat = new THREE.Matrix4();

      for (const m of meshes) {
        localMat.multiplyMatrices(rootInv, m.matrixWorld);
        const normalMat = new THREE.Matrix3();
        try {
          normalMat.getNormalMatrix(localMat);
        } catch (e) {
          normalMat.identity();
        }

        const geom = m.geometry;
        const pAttr = geom.attributes.position;
        const nAttr = geom.attributes.normal;
        const uAttr = geom.attributes.uv;

        for (let i = 0; i < pAttr.count; i++) {
          v.fromBufferAttribute(pAttr, i).applyMatrix4(localMat);
          positions[(posOffset + i) * 3] = isFinite(v.x) ? v.x : 0;
          positions[(posOffset + i) * 3 + 1] = isFinite(v.y) ? v.y : 0;
          positions[(posOffset + i) * 3 + 2] = isFinite(v.z) ? v.z : 0;

          if (normals && nAttr) {
            n.fromBufferAttribute(nAttr, i).applyMatrix3(normalMat).normalize();
            normals[(posOffset + i) * 3] = isFinite(n.x) ? n.x : 0;
            normals[(posOffset + i) * 3 + 1] = isFinite(n.y) ? n.y : 1;
            normals[(posOffset + i) * 3 + 2] = isFinite(n.z) ? n.z : 0;
          }

          if (uvs && uAttr) {
            const u = uAttr.getX(i);
            const w = uAttr.getY(i);
            uvs[(posOffset + i) * 2] = isFinite(u) ? u : 0;
            uvs[(posOffset + i) * 2 + 1] = isFinite(w) ? w : 0;
          }
        }

        if (geom.index) {
          for (let i = 0; i < geom.index.count; i++) {
            indices[idxOffset + i] = geom.index.getX(i) + vertexOffset;
          }
          idxOffset += geom.index.count;
        } else {
          for (let i = 0; i < pAttr.count; i++) {
            indices[idxOffset + i] = i + vertexOffset;
          }
          idxOffset += pAttr.count;
        }

        vertexOffset += pAttr.count;
        posOffset += pAttr.count;
      }

      const mergedGeom = new THREE.BufferGeometry();
      mergedGeom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      if (normals) mergedGeom.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
      if (uvs) mergedGeom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      mergedGeom.setIndex(new THREE.BufferAttribute(indices, 1));
      try {
        mergedGeom.computeBoundingBox();
        mergedGeom.computeBoundingSphere();
      } catch (e) {}

      const mergedMesh = new THREE.Mesh(mergedGeom, material);
      const matName = (material && material.name) ? material.name.toLowerCase() : '';
      const ehFloraGeral = isFlora || (typeof id === 'string' && (id.includes('tree') || id.includes('arvore') || id.includes('flora') || id.includes('pinheiro') || id.includes('carvalho')));
      const ehTronco = matName.includes('bark') || matName.includes('trunk') || matName.includes('tronco') || matName.includes('wood');

      // Flora: apenas troncos sólidos projetam sombra; ramagens/folhas nunca projetam sombra
      mergedMesh.castShadow = ehFloraGeral ? ehTronco : true;
      mergedMesh.receiveShadow = true;
      mergedMesh.name = `${id}_merged_${matKey}`;

      rootObject.add(mergedMesh);
    }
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
      'arvore_floresta_04',
      'arvore_floresta_06',
      'arvore_floresta_08',
      'arvore_floresta_10',
      'stump',
      'rocks_deco',
      'prop_agrupamento_rochas_abissais',
      'flowers',
      'fence',
      'fence_broken',
      'fence_gate',
      'post',
      'post_lantern',
      'bench',
      'bench_decorated',
      'pumpkin_orange_jackolantern',
      'pumpkin_yellow_jackolantern',
      'pumpkin_orange',
      'pumpkin_yellow',
      'tree_dead_large',
      'tree_dead_medium',
      'tree_pine_orange_large',
      'tree_pine_yellow_large',
      'shrine',
      'coffin',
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
   * Precarrega lista de modelos retornando promessa aguardável e progresso
   */
  async preloadModelsList(idList, onProgress = null) {
    if (!this.isInitialized) {
      this.init();
    }
    const unicos = [...new Set(idList.filter(Boolean))];
    let concluidos = 0;
    const total = unicos.length;

    const promessas = unicos.map(async (id) => {
      try {
        await this.loadModel(id);
      } catch (e) {
        // Ignora falhas pontuais
      } finally {
        concluidos++;
        if (onProgress) {
          onProgress(concluidos, total, id);
        }
      }
    });

    await Promise.all(promessas);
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
          : (fileName.startsWith('assets/') ? `./${fileName}` : `./assets/packs/${fileName}`);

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
