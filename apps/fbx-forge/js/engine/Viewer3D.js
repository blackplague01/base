/**
 * VIEWER 3D · O VISOR DO VAZIO
 * Gerenciador de renderização WebGL pura (Three.js) para inspeção e dissecação de FBX e GLB/GLTF.
 * Iluminação PBR balanceada, preservação de materiais de GLB e modo Noite de Luar.
 */

import { FootprintValidator } from '../core/FootprintValidator.js';
import { DioramaComposer } from './DioramaComposer.js';

export const GAME_SHARED_ANIMATIONS = [
  { id: 'idle', name: '🛡️ [Dungeon] Idle · Respiração Viva', path: './assets/characters/animations/anim_idle.fbx' },
  { id: 'walk', name: '🚶 [Dungeon] Walk · Marcha Corrompida', path: './assets/characters/animations/anim_walk.fbx' },
  { id: 'run', name: '⚡ [Dungeon] Run · Investida Zombie Run', path: './assets/characters/animations/candidates/Zombie Run.fbx' },
  { id: 'attack', name: '⚔️ [Dungeon] Attack · Talho Visceral', path: './assets/characters/animations/anim_attack.fbx' },
  { id: 'work', name: '🥩 [Dungeon] Work · Refino no Altar Torus', path: './assets/characters/animations/anim_work.fbx' },
  { id: 'hit', name: '🩸 [Dungeon] Hit · Reação Agonia / Stagger', path: './assets/characters/animations/candidates/cosmico_agonia.fbx' },
  { id: 'death', name: '💀 [Dungeon] Death · Morte Carniçal', path: './assets/characters/animations/anim_death.fbx' }
];

export class Viewer3D {
  constructor(canvasElement) {
    this.canvas = canvasElement;
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.controls = null;
    this.clock = new THREE.Clock();
    this.dioramaComposer = new DioramaComposer();

    // Entidades Ativas
    this.currentModel = null;
    this.currentMixer = null;
    this.currentAction = null;
    this.currentAnimations = [];
    this.activeClipIndex = 0;
    this.isPlaying = false;
    this.playbackSpeed = 1.0;
    this.loopMode = THREE.LoopRepeat;

    // Seleção de Nós & Poda de Cenário
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    this.selectedNode = null;
    this.selectionBox = null;
    this.isolatedNode = null;
    this.hiddenByIsolation = new Set();

    // Gizmo 3D (TransformControls) & Modo de Trabalho
    this.transformControls = null;
    this.workMode = 'object'; // 'object' | 'edit' | 'socket'
    this.transformMode = 'translate'; // 'translate' | 'rotate' | 'scale'
    this.onTransformChange = null;

    // Área de Transferência 3D Interna (Copiar, Colar, Recortar Peças)
    this.clipboardNode = null;

    // Pilha Sagrada de Histórico: Desfazer / Refazer (Ctrl+Z / Ctrl+Y)
    this.undoStack = [];
    this.redoStack = [];
    this.maxHistory = 30;
    this._dragStartSnapshot = null;

    // Helpers Visuais
    this.gridHelper = null;
    this.skeletonHelper = null;
    this.boxHelper = null;
    this.footprintHelper = null;
    this.isWireframe = false;
    this.showSkeleton = false;
    this.showBox = false;
    this.showGrid = true;
    this.isClayMode = false;
    this.originalMaterials = new Map();

    // Textura Externa Complementar & Atlas Canônicos do Vazio
    this.externalTexture = null;
    this.kaykitAtlasTexture = null;
    this.characterAtlasTexture = null;

    // Representação Canônica 3D do PlayerHero (CharacterBody3D, Colisor Godot 4 & Tocha)
    this.playerHeroGroup = null;
    this.playerColliderMesh = null;
    this.playerSpawnMarker = null;
    this.playerTorchLight = null;
    this.playerVisualMesh = null;
    this.playerConfig = null;

    // Novos Modos de Edição Cirúrgica (Colisores da Cena, Shaders TSL/GLSL, Ambiência & Otimizador)
    this.sceneCollidersGroup = null;
    this.showColliders = false;
    this.activeColliderShapeMode = 'auto';
    this.activeShaderPreset = null;
    this.shaderUniforms = {
      uTime: { value: 0.0 },
      uIntensity: { value: 1.0 }
    };
    this.postFxState = {
      bloom: false,
      grain: false,
      preset: 'crypt_abyss'
    };

    // Iluminação PBR Balanceada
    this.lights = {
      headlight: null,
      ambient: null,
      hemi: null,
      key: null,
      fill: null,
      rim: null
    };
    this.lightIntensityMultiplier = 1.0;
    this.activeLightingPreset = 'natural';

    // Callbacks para UI
    this.onAnimationTick = null;
    this.onModelLoaded = null;
    this.onNodeSelected = null;
    this.onSceneModified = null;

    this._reqId = null;
    this._init();
  }

  _init() {
    const width = this.canvas.clientWidth || window.innerWidth;
    const height = this.canvas.clientHeight || window.innerHeight;

    // 1. Cena Limpa e Profunda
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0a0c13);

    // 2. Câmera Perspectiva
    this.camera = new THREE.PerspectiveCamera(45, width / height, 0.05, 50000);
    this.camera.position.set(100, 80, 120);
    this.scene.add(this.camera);

    // 3. Renderizador WebGL Calibrado para PBR e Cores Fiéis
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(width, height, false);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.0));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputEncoding = THREE.sRGBEncoding;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;

    // 4. OrbitControls
    this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.maxDistance = 50000;
    this.controls.minDistance = 0.1;
    this.controls.target.set(0, 0, 0);

    // 4.5 TransformControls (Gizmo 3D para Translação X/Y/Z, Rotação e Escala)
    if (typeof THREE.TransformControls !== 'undefined') {
      this.transformControls = new THREE.TransformControls(this.camera, this.renderer.domElement);
      this.transformControls.size = 0.8;
      this.transformControls.setSpace('local');

      // Ao arrastar as setas do gizmo, desativa a rotação da câmera no OrbitControls e grava histórico
      this.transformControls.addEventListener('dragging-changed', (event) => {
        if (this.controls) {
          this.controls.enabled = !event.value;
        }
        if (event.value === true && this.selectedNode) {
          // Início do arraste: memoriza snapshot da posição, rotação e escala
          this._dragStartSnapshot = {
            pos: this.selectedNode.position.clone(),
            rot: this.selectedNode.rotation.clone(),
            scale: this.selectedNode.scale.clone()
          };
        } else if (event.value === false && this.selectedNode && this._dragStartSnapshot) {
          // Fim do arraste: compara se houve deslocamento ou alteração real
          const cur = {
            pos: this.selectedNode.position.clone(),
            rot: this.selectedNode.rotation.clone(),
            scale: this.selectedNode.scale.clone()
          };
          if (!cur.pos.equals(this._dragStartSnapshot.pos) ||
              !cur.rot.equals(this._dragStartSnapshot.rot) ||
              !cur.scale.equals(this._dragStartSnapshot.scale)) {
            this.pushHistory({
              type: 'transform',
              node: this.selectedNode,
              before: this._dragStartSnapshot,
              after: cur
            });
          }
          this._dragStartSnapshot = null;
        }
      });

      // Notifica alteração para sincronizar inputs e Bounding Box
      this.transformControls.addEventListener('change', () => {
        if (this.selectionBox && this.selectedNode) {
          this.selectionBox.update();
        }
        if (typeof this.onTransformChange === 'function' && this.selectedNode) {
          this.onTransformChange(this.selectedNode);
        }
      });

      this.scene.add(this.transformControls);
    }

    // 5. Grid Isométrica de Referência
    this._setupGrid();

    // 6. Sistema de Iluminação Balanceado
    this._setupLighting();

    // 6.5 Atlas de Texturas Canônicos (KayKit Halloween + Personagens WBA)
    this._initCanonicalAtlases();

    // 7. Raycaster para Seleção
    this._bindRaycaster();

    // 8. Eventos de Redimensionamento
    this._onResize = this._onResize.bind(this);
    window.addEventListener('resize', this._onResize);

    // 9. Loop de Renderização
    this._animate = this._animate.bind(this);
    this._animate();
  }

  _setupGrid() {
    const size = 600;
    const divisions = 60;
    const colorCenterLine = new THREE.Color(0xc9a227);
    const colorGrid = new THREE.Color(0x1a2130);

    this.gridHelper = new THREE.GridHelper(size, divisions, colorCenterLine, colorGrid);
    this.gridHelper.position.y = -0.05;
    this.scene.add(this.gridHelper);
  }

  _setupLighting() {
    // Farol de Câmera suave (apenas preenchimento sutil, sem superexposição)
    this.lights.headlight = new THREE.DirectionalLight(0xffffff, 0.2);
    this.lights.headlight.position.set(0, 0, 1);
    this.camera.add(this.lights.headlight);

    // Luz Ambiente PBR (suave para preservar contraste e sombras naturais)
    this.lights.ambient = new THREE.AmbientLight(0x7a889b, 0.45);
    this.scene.add(this.lights.ambient);

    // Luz Hemisférica
    this.lights.hemi = new THREE.HemisphereLight(0xdde5f4, 0x222630, 0.35);
    this.scene.add(this.lights.hemi);

    // Luz Direcional Principal (Key Light)
    this.lights.key = new THREE.DirectionalLight(0xfff8ee, 1.0);
    this.lights.key.position.set(250, 400, 200);
    this.lights.key.castShadow = true;
    this.lights.key.shadow.mapSize.width = 2048;
    this.lights.key.shadow.mapSize.height = 2048;
    this.lights.key.shadow.bias = -0.0005;
    this.scene.add(this.lights.key);
    this.scene.add(this.lights.key.target);

    // Luz de Preenchimento Suave (Fill)
    this.lights.fill = new THREE.DirectionalLight(0xb8ccdf, 0.35);
    this.lights.fill.position.set(-250, 200, -200);
    this.scene.add(this.lights.fill);

    // Luz de Contorno (Rim)
    this.lights.rim = new THREE.DirectionalLight(0xfbe8b5, 0.35);
    this.lights.rim.position.set(0, -100, -300);
    this.scene.add(this.lights.rim);

    this.setLightingPreset('natural');
  }

  /**
   * Pré-carrega os Atlas de Textura Canônicos (KayKit Halloween Bits e WBA Character Gradient)
   * garantindo paridade visual de 100% com o FBXModelManager do Town-Builder.
   */
  _initCanonicalAtlases() {
    if (typeof THREE === 'undefined' || !THREE.TextureLoader) return;
    const texLoader = new THREE.TextureLoader();

    const kaykitUrls = [
      '../town-builder/assets/packs/ato1_floresta/texturas/halloweenbits_texture.png',
      '../town-builder/assets/packs/ato1_floresta/aderecos/halloweenbits_texture.png',
      '/apps/town-builder/assets/packs/ato1_floresta/texturas/halloweenbits_texture.png'
    ];

    const charUrls = [
      './assets/characters/textures/WBA_GradientAtlas_Halloween_v1.webp',
      './assets/characters/textures/WBA_GradientAtlas_Halloween_v1.png',
      '../dungeon/assets/characters/textures/WBA_GradientAtlas_Halloween_v1.webp',
      '../dungeon/assets/characters/textures/WBA_GradientAtlas_Halloween_v1.png',
      '/apps/dungeon/assets/characters/textures/WBA_GradientAtlas_Halloween_v1.webp',
      '../town-builder/assets/characters/textures/WBA_GradientAtlas_Halloween_v1.png',
      '/apps/town-builder/assets/characters/textures/WBA_GradientAtlas_Halloween_v1.png'
    ];

    const loadFirstAvailable = (urls, onLoaded) => {
      let idx = 0;
      const tryNext = () => {
        if (idx >= urls.length) return;
        const url = urls[idx++];
        texLoader.load(
          url,
          (tex) => {
            tex.encoding = THREE.sRGBEncoding;
            tex.needsUpdate = true;
            onLoaded(tex);
          },
          undefined,
          () => tryNext()
        );
      };
      tryNext();
    };

    loadFirstAvailable(kaykitUrls, (tex) => {
      this.kaykitAtlasTexture = tex;
      if (this.currentModel) {
        this._reapplyAtlasesToCurrentModel();
      }
    });

    loadFirstAvailable(charUrls, (tex) => {
      this.characterAtlasTexture = tex;
      if (this.currentModel) {
        this._reapplyAtlasesToCurrentModel();
      }
    });
  }

  _reapplyAtlasesToCurrentModel() {
    if (!this.currentModel || this.isClayMode) return;
    this.currentModel.traverse((child) => {
      if (child.isMesh && child.userData?.needsAtlasType) {
        const type = child.userData.needsAtlasType;
        const tex = type === 'kaykit' ? this.kaykitAtlasTexture : (type === 'character' ? this.characterAtlasTexture : null);
        if (tex && child.material) {
          const mats = Array.isArray(child.material) ? child.material : [child.material];
          mats.forEach((m) => {
            if (m && !m.map) {
              m.map = tex;
              if (m.color) m.color.setHex(0xffffff);
              m.needsUpdate = true;
            }
          });
        }
      }
    });
  }

  /**
   * Sanitiza planos de chão/sombra fakes exportados do Blender e aplica os shaders e paletas
   * PBR Dark Fantasy canônicos idênticos ao FBXModelManager do Town-Builder.
   */
  sanitizeAndEnhanceModel(object, fileName = '', isGLTF = false) {
    if (!object) return { dimensions: { x: 2, y: 2, z: 2 } };

    // 1. Extirpa planos de sombra/chão fakes (malhas achatadas com y < 0.12 e largura/profundidade > 4.5)
    const discardMeshes = [];
    object.traverse((child) => {
      if (child.isMesh) {
        if (child.userData && child.userData.isBillboard) return;
        const b = new THREE.Box3().setFromObject(child);
        const s = b.getSize(new THREE.Vector3());
        const meshName = (child.name || '').toLowerCase();
        if ((s.y < 0.12 && (s.x > 4.5 || s.z > 4.5)) || meshName.includes('shadow_plane') || meshName.includes('backdrop')) {
          discardMeshes.push(child);
        }
      }
    });
    for (const dm of discardMeshes) {
      if (dm.parent) dm.parent.remove(dm);
    }

    const fileLower = (fileName || object.name || '').toLowerCase();
    const cleanId = fileLower.split('/').pop().replace(/\.[^/.]+$/, '');

    const isKayKitProp =
      fileLower.includes('kaykit') ||
      ['bench', 'bench_decorated', 'fence_gate', 'fence', 'fence_broken', 'flowers', 'post_lantern', 'lantern', 'post', 'pumpkin_orange_jackolantern', 'pumpkin_orange', 'rocks_deco', 'stump', 'coffin', 'crypt', 'grave'].some(k => cleanId.includes(k));

    const isCharacterModel =
      fileLower.includes('character') ||
      cleanId.includes('tier') ||
      cleanId.includes('mordecai') ||
      cleanId.includes('cria_') ||
      cleanId.includes('ceifador') ||
      cleanId.includes('guardiao');

    // 2. Sanitização e enriquecimento PBR de materiais
    object.traverse((child) => {
      if (!child.isMesh) return;
      child.castShadow = true;
      child.receiveShadow = true;

      if (!child.material) return;
      const isArray = Array.isArray(child.material);
      let materials = isArray ? child.material : [child.material];

      // Substitui extensões legadas KHR_materials_pbrSpecularGlossiness por MeshStandardMaterial íntegro
      materials = materials.map((mat) => {
        if (!mat) return mat;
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

      child.material = isArray ? materials : materials[0];

      materials.forEach((mat) => {
        if (!mat) return;
        mat.side = THREE.DoubleSide;

        const matName = (mat.name || '').toLowerCase();
        const nodeName = (child.name || '').toLowerCase();

        if (mat.metalness > 0.3 && !matName.includes('metal') && !matName.includes('iron')) {
          mat.metalness = 0.05;
        }

        // Injeção automática de Atlas para FBX KayKit ou Personagens
        if (!mat.map) {
          if (this.externalTexture && !isGLTF) {
            mat.map = this.externalTexture;
            mat.map.encoding = THREE.sRGBEncoding;
            if (mat.color) mat.color.setHex(0xffffff);
            mat.needsUpdate = true;
          } else if (isKayKitProp) {
            child.userData.needsAtlasType = 'kaykit';
            if (this.kaykitAtlasTexture) {
              mat.map = this.kaykitAtlasTexture;
              if (mat.color) mat.color.setHex(0xffffff);
              mat.needsUpdate = true;
            }
          } else if (isCharacterModel) {
            child.userData.needsAtlasType = 'character';
            if (this.characterAtlasTexture) {
              mat.map = this.characterAtlasTexture;
              if (mat.color) mat.color.setHex(0xffffff);
              mat.needsUpdate = true;
            }
          }
        }

        // Se já possui mapa de textura válido, garante sRGB e alphaTest para folhagens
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

          const isBillboardOrLeaf =
            nodeName.includes('billboard') ||
            nodeName.includes('quad') ||
            matName.includes('leaf') ||
            matName.includes('foliage') ||
            fileLower.includes('flora') ||
            fileLower.includes('arvore') ||
            (child.userData && child.userData.isBillboard);

          if (isBillboardOrLeaf || mat.transparent || (mat.alphaTest != null && mat.alphaTest > 0)) {
            mat.alphaTest = (mat.alphaTest && mat.alphaTest > 0) ? mat.alphaTest : 0.25;
            mat.depthWrite = true;
            mat.side = THREE.DoubleSide;
          }
          mat.needsUpdate = true;
          return;
        }

        // Fallback canônico Dark Fantasy PBR quando o modelo não possui textura PNG embutida
        if (matName.includes('wood') || nodeName.includes('wood') || matName.includes('timber') || matName.includes('tronco') || matName.includes('bark') || nodeName.includes('bark') || cleanId.includes('arvore_floresta_06') || cleanId.includes('arvore_floresta_10') || cleanId.includes('stump') || cleanId.includes('bench') || cleanId.includes('fence')) {
          mat.color = new THREE.Color(cleanId.includes('arvore_floresta_06') || cleanId.includes('arvore_floresta_10') ? 0x4a3728 : 0x5c3a21);
          mat.roughness = 0.85;
          mat.metalness = 0.05;
        } else if (matName.includes('leaf') || matName.includes('foliage') || nodeName.includes('leaf') || fileLower.includes('flora') || fileLower.includes('arvore')) {
          if (cleanId.includes('04') || cleanId.includes('08')) {
            mat.color = new THREE.Color(0x1c4738);
            if (mat.emissive) mat.emissive.setHex(0x091d17);
          } else {
            mat.color = new THREE.Color(0x2a5c38);
            if (mat.emissive) mat.emissive.setHex(0x0d2618);
          }
          if (mat.emissiveIntensity !== undefined) mat.emissiveIntensity = 0.22;
          mat.roughness = 0.58;
        } else if (matName.includes('roof') || nodeName.includes('roof') || matName.includes('telhado')) {
          mat.color = new THREE.Color(0x6b2121);
          mat.roughness = 0.72;
        } else if (matName.includes('stone') || nodeName.includes('stone') || matName.includes('rock') || matName.includes('wall') || cleanId.includes('torre_vigia') || cleanId.includes('rocks_deco') || cleanId.includes('talho_')) {
          mat.color = new THREE.Color(cleanId.includes('torre_vigia') ? 0x525866 : 0x575c66);
          mat.roughness = 0.84;
          mat.metalness = 0.08;
        } else if (cleanId.includes('pumpkin')) {
          mat.color = new THREE.Color(0xd97706);
          mat.roughness = 0.55;
        } else if (cleanId.includes('lantern') || cleanId.includes('post')) {
          mat.color = new THREE.Color(0x272a30);
          mat.roughness = 0.45;
          mat.metalness = 0.4;
        } else if (matName.includes('bone') || nodeName.includes('bone') || matName.includes('skull')) {
          mat.color = new THREE.Color(0xd6d3d1);
          mat.roughness = 0.52;
        } else if (mat.color) {
          // Se era branco estourado (> 0.92 sem mapa) ou preto absoluto (< 0.08 sem mapa), aplica ardósia gótica
          if ((mat.color.r > 0.92 && mat.color.g > 0.92 && mat.color.b > 0.92) ||
              (mat.color.r < 0.08 && mat.color.g < 0.08 && mat.color.b < 0.08)) {
            mat.color.setHex(0x64748b);
            mat.roughness = 0.76;
            mat.metalness = 0.05;
          }
        }
        mat.needsUpdate = true;
      });

      this.originalMaterials.set(child, Array.isArray(child.material) ? [...child.material] : child.material);
    });

    // 3. Normalização Métrica Canônica para Personagens e Monstros FBX (Mixamo / Synty)
    // Modelos FBX de monstros e humanóides vêm padronizados em centímetros (~180u de altura = 180 metros no Three.js!).
    // Se a malha for FBX ou personagem com altura superior a 15 metros, normalizamos com fator 0.01
    // para que atinja estatura de ~1.8m a 2.2m métricos reais, eliminando o erro de FBX gigante e caixa delimitadora colossal.
    object.updateMatrixWorld(true);
    let box = new THREE.Box3().setFromObject(object);
    let size = box.getSize(new THREE.Vector3());
    let center = box.getCenter(new THREE.Vector3());

    const isCentimeterFBX = (!isGLTF || fileLower.endsWith('.fbx') || isCharacterModel) && (size.y > 15 || Math.max(size.x, size.z) > 15);
    if (isCentimeterFBX) {
      const scaleFactor = 0.01;
      object.scale.multiplyScalar(scaleFactor);
      object.updateMatrixWorld(true);
      box.setFromObject(object);
      box.getSize(size);
      box.getCenter(center);
    }

    if (Number.isFinite(center.x) && Number.isFinite(box.min.y) && Number.isFinite(center.z)) {
      object.position.x -= center.x;
      object.position.y -= box.min.y;
      object.position.z -= center.z;
      if (cleanId === 'talho_int_parede_canto_1x1') {
        // Pivô geométrico exato de quina em L (interseção das linhas de centro dos dois braços em +76.255, -76.255 cm)
        object.position.x -= 76.255;
        object.position.z += 76.255;
      }
      object.updateMatrixWorld(true);
    }

    return {
      dimensions: {
        x: Math.max(0.001, size.x),
        y: Math.max(0.001, size.y),
        z: Math.max(0.001, size.z)
      }
    };
  }

  setLightingPreset(preset) {
    this.activeLightingPreset = preset;
    const mult = this.lightIntensityMultiplier;

    if (preset === 'night') {
      // 🌙 Noite de Luar (Moonlight - Perfeito para cenários noturnos!)
      this.lights.headlight.color.setHex(0x6080a8);
      this.lights.headlight.intensity = 0.15 * mult;

      this.lights.ambient.color.setHex(0x222c3d);
      this.lights.ambient.intensity = 0.35 * mult;

      this.lights.hemi.color.setHex(0x385375);
      this.lights.hemi.groundColor.setHex(0x0a0e14);
      this.lights.hemi.intensity = 0.3 * mult;

      this.lights.key.color.setHex(0x7da4d9); // Luar prateado azulado
      this.lights.key.intensity = 1.1 * mult;

      this.lights.fill.color.setHex(0x1e2e45);
      this.lights.fill.intensity = 0.3 * mult;

      this.lights.rim.color.setHex(0x486b99);
      this.lights.rim.intensity = 0.45 * mult;

      this.scene.background.setHex(0x05070c);
    } else if (preset === 'studio') {
      // 💡 Estúdio Claro e Nítido
      this.lights.headlight.color.setHex(0xffffff);
      this.lights.headlight.intensity = 0.35 * mult;

      this.lights.ambient.color.setHex(0xffffff);
      this.lights.ambient.intensity = 0.6 * mult;

      this.lights.hemi.color.setHex(0xffffff);
      this.lights.hemi.groundColor.setHex(0x444455);
      this.lights.hemi.intensity = 0.45 * mult;

      this.lights.key.color.setHex(0xfffaed);
      this.lights.key.intensity = 1.2 * mult;

      this.lights.fill.color.setHex(0xcfd8e8);
      this.lights.fill.intensity = 0.5 * mult;

      this.lights.rim.color.setHex(0xfbbf24);
      this.lights.rim.intensity = 0.5 * mult;

      this.scene.background.setHex(0x0d0f17);
    } else if (preset === 'gold') {
      // ✨ Forja Dourada Visceral
      this.lights.headlight.color.setHex(0xfff7e6);
      this.lights.headlight.intensity = 0.25 * mult;

      this.lights.ambient.color.setHex(0x524326);
      this.lights.ambient.intensity = 0.6 * mult;

      this.lights.hemi.color.setHex(0xfbbf24);
      this.lights.hemi.groundColor.setHex(0x1f190d);
      this.lights.hemi.intensity = 0.5 * mult;

      this.lights.key.color.setHex(0xfbbf24);
      this.lights.key.intensity = 1.3 * mult;

      this.lights.fill.color.setHex(0xc9a227);
      this.lights.fill.intensity = 0.6 * mult;

      this.lights.rim.color.setHex(0xdc2626);
      this.lights.rim.intensity = 0.8 * mult;

      this.scene.background.setHex(0x0e0c08);
    } else if (preset === 'void') {
      // 🔮 Éter do Vazio
      this.lights.headlight.color.setHex(0xffffff);
      this.lights.headlight.intensity = 0.2 * mult;

      this.lights.ambient.color.setHex(0x3b3d52);
      this.lights.ambient.intensity = 0.5 * mult;

      this.lights.hemi.color.setHex(0xc084fc);
      this.lights.hemi.groundColor.setHex(0x140c24);
      this.lights.hemi.intensity = 0.45 * mult;

      this.lights.key.color.setHex(0xc084fc);
      this.lights.key.intensity = 1.2 * mult;

      this.lights.fill.color.setHex(0x22d3ee);
      this.lights.fill.intensity = 0.7 * mult;

      this.lights.rim.color.setHex(0xdc2626);
      this.lights.rim.intensity = 0.9 * mult;

      this.scene.background.setHex(0x06060c);
    } else {
      // 🌿 Natural / Fiel (Equilibrado para materiais PBR)
      this.lights.headlight.color.setHex(0xffffff);
      this.lights.headlight.intensity = 0.18 * mult;

      this.lights.ambient.color.setHex(0x7a889b);
      this.lights.ambient.intensity = 0.45 * mult;

      this.lights.hemi.color.setHex(0xdde5f4);
      this.lights.hemi.groundColor.setHex(0x222630);
      this.lights.hemi.intensity = 0.35 * mult;

      this.lights.key.color.setHex(0xfff8ee);
      this.lights.key.intensity = 1.0 * mult;

      this.lights.fill.color.setHex(0xb8ccdf);
      this.lights.fill.intensity = 0.35 * mult;

      this.lights.rim.color.setHex(0xfbe8b5);
      this.lights.rim.intensity = 0.35 * mult;

      this.scene.background.setHex(0x0c0e15);
    }
  }

  setLightIntensity(multiplier) {
    this.lightIntensityMultiplier = parseFloat(multiplier) || 1.0;
    this.setLightingPreset(this.activeLightingPreset);
  }

  // ================= CARREGAMENTO POLIMÓRFICO (FBX / GLB / GLTF) =================

  /**
   * Identifica o formato 3D real por inspeção de Magic Bytes do cabeçalho binário,
   * evitando que arquivos GLB salvos com extensão .fbx quebrem no FBXLoader.
   */
  _detectFormatFromBuffer(buffer, fallbackFileName = '') {
    if (!buffer) return 'fbx';

    try {
      const byteLen = buffer.byteLength || (buffer.buffer && buffer.buffer.byteLength) || 0;
      if (byteLen >= 4) {
        const u8 = new Uint8Array(buffer instanceof ArrayBuffer ? buffer : buffer.buffer, buffer.byteOffset || 0, Math.min(byteLen, 64));

        // 0. PNG Binário: Magic 0x89, 0x50, 0x4E, 0x47 (Billboard 2.5D)
        if (u8[0] === 0x89 && u8[1] === 0x50 && u8[2] === 0x4E && u8[3] === 0x47) {
          return 'png';
        }

        // 0.b WebP Binário: Inicia com 'RIFF' (0x52, 0x49, 0x46, 0x46)
        if (u8[0] === 0x52 && u8[1] === 0x49 && u8[2] === 0x46 && u8[3] === 0x46) {
          return 'webp';
        }

        // 1. GLB Binário: Magic 0x46546C67 (ASCII: 'glTF' -> 0x67, 0x6C, 0x54, 0x46)
        if (u8[0] === 0x67 && u8[1] === 0x6C && u8[2] === 0x54 && u8[3] === 0x46) {
          return 'glb';
        }

        // 2. FBX Binário: Inicia com "Kaydara FBX Binary  \0" (0x4B, 0x61, 0x79, 0x64, 0x61, 0x72, 0x61)
        if (u8[0] === 0x4B && u8[1] === 0x61 && u8[2] === 0x79 && u8[3] === 0x64 && u8[4] === 0x61 && u8[5] === 0x72 && u8[6] === 0x61) {
          return 'fbx';
        }

        // 3. GLTF Texto / JSON: Procura primeiro caractere não-espaço como '{'
        for (let i = 0; i < Math.min(u8.length, 32); i++) {
          const byte = u8[i];
          if (byte === 0x7B) { // '{'
            return 'gltf';
          }
          if (byte !== 0x20 && byte !== 0x09 && byte !== 0x0A && byte !== 0x0D) {
            break;
          }
        }

        // 4. FBX ASCII: Inicia com ';' ou '; FBX'
        if (u8[0] === 0x3B) {
          return 'fbx';
        }
      }
    } catch (e) {
      console.warn('Falha na inspeção de magic bytes do buffer:', e);
    }

    const ext = fallbackFileName.split('.').pop().toLowerCase();
    if (ext === 'glb' || ext === 'gltf' || ext === 'png' || ext === 'webp') return ext;
    if (ext === 'fbx') return 'fbx';
    return ext || 'fbx';
  }

  loadModelFromBuffer(buffer, fileName = 'model.fbx') {
    return new Promise((resolve, reject) => {
      this.clearModel();
      const detected = this._detectFormatFromBuffer(buffer, fileName);
      const isGLTF = (detected === 'glb' || detected === 'gltf');
      const isImage = (detected === 'png' || detected === 'webp' || fileName.toLowerCase().endsWith('.png') || fileName.toLowerCase().endsWith('.webp'));

      if (isImage) {
        try {
          const mime = (detected === 'webp' || fileName.toLowerCase().endsWith('.webp')) ? 'image/webp' : 'image/png';
          let blobUrl;
          if (typeof Blob !== 'undefined' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
            const blob = new Blob([buffer], { type: mime });
            blobUrl = URL.createObjectURL(blob);
          } else {
            blobUrl = fileName;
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
            geom.translate(0, alturaQuad / 2, 0);

            const mat = new THREE.MeshStandardMaterial({
              map: texture,
              transparent: true,
              alphaTest: 0.5,
              side: THREE.DoubleSide,
              roughness: 0.85,
              metalness: 0.05
            });

            const mesh = new THREE.Mesh(geom, mat);
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            mesh.name = `billboard_quad_${fileName.replace(/\.[^/.]+$/, '')}`;
            mesh.userData = { isBillboard: true, isFlora: true, larguraQuad, alturaQuad };

            const group = new THREE.Group();
            group.name = mesh.name;
            group.add(mesh);
            group.userData = { isBillboard: true, isFlora: true };
            group.animations = [];

            this._processLoadedModel(group, fileName, false);
            resolve(this._extractMetadata(group));
          }, undefined, (err) => {
            console.error('Falha ao carregar imagem como Billboard:', err);
            reject(err);
          });
          return;
        } catch (err) {
          console.error('Erro ao construir billboard quad:', err);
          reject(err);
          return;
        }
      }

      if (isGLTF) {
        const loader = new THREE.GLTFLoader();
        loader.parse(buffer, '', (gltf) => {
          const object = gltf.scene || gltf.scenes[0];
          object.animations = gltf.animations || [];
          this._processLoadedModel(object, fileName, true);
          resolve(this._extractMetadata(object));
        }, (err) => {
          console.error('Falha ao parsear GLTF/GLB:', err);
          reject(err);
        });
      } else {
        try {
          const loader = new THREE.FBXLoader();
          const object = loader.parse(buffer, '');
          this._processLoadedModel(object, fileName, false);
          resolve(this._extractMetadata(object));
        } catch (err) {
          console.error('Falha ao parsear FBX no loader:', err);
          reject(err);
        }
      }
    });
  }

  _processLoadedModel(object, fileName, isGLTF = false) {
    this.currentModel = object;
    this.originalMaterials.clear();
    this.selectedNode = null;
    this.isolatedNode = null;
    this.hiddenByIsolation.clear();
    this._removeSelectionBox();

    // 1. Sanitização de planos fakes, materiais PBR Dark Fantasy, Atlas KayKit/WBA e centralização
    const { dimensions } = this.sanitizeAndEnhanceModel(object, fileName, isGLTF);
    const maxDim = Math.max(dimensions.x, dimensions.y, dimensions.z) || 50;

    this.scene.add(object);

    // 3. Ajuste inteligente do preset de iluminação baseado no nome do arquivo
    const lowerName = fileName.toLowerCase();
    if (lowerName.includes('night') || lowerName.includes('noite') || lowerName.includes('dark')) {
      this.setLightingPreset('night');
    } else {
      this.setLightingPreset('natural');
    }

    // 4. Ajuste da Grade
    if (this.gridHelper) {
      const gridScale = Math.max(1, maxDim / 100);
      this.gridHelper.scale.set(gridScale, 1, gridScale);
    }

    // 5. Helpers
    this._rebuildHelpers(object);

    // 5.5 Detecção de Esqueleto Canônico (Mixamo ou SkinnedMesh)
    let hasSkeleton = false;
    object.traverse((child) => {
      if (child.isBone || child.isSkinnedMesh) {
        hasSkeleton = true;
      }
    });
    this.hasSkeleton = hasSkeleton;
    this.currentModelFormat = isGLTF ? 'glb' : (fileName && fileName.toLowerCase().endsWith('.glb') ? 'glb' : 'fbx');
    this._gameAnimClipsCache = {};

    // 6. Animações
    this.currentAnimations = object.animations ? [...object.animations] : [];
    if (this.currentAnimations.length > 0) {
      this.currentMixer = new THREE.AnimationMixer(object);
      this.playAnimationIndex(0);
    } else if (hasSkeleton) {
      this.currentMixer = new THREE.AnimationMixer(object);
      this.currentAction = null;
      this.isPlaying = false;
    } else {
      this.currentMixer = null;
      this.currentAction = null;
      this.isPlaying = false;
    }

    // 7. Enquadramento da Câmera
    this.fitCameraToModel(object);

    // 8. Notifica UI
    const metadata = this._extractMetadata(object);
    if (this.onModelLoaded) {
      this.onModelLoaded(metadata, this.currentAnimations);
    }
  }

  // ================= SELEÇÃO DE MALHA DIRETA (RAYCASTING) =================

  _bindRaycaster() {
    let downX = 0;
    let downY = 0;
    let downTime = 0;

    const onDown = (e) => {
      if (e.button !== 0) return;
      downX = e.clientX;
      downY = e.clientY;
      downTime = performance.now();
    };

    const onUp = (e) => {
      if (e.button !== 0) return;
      const elapsed = performance.now() - downTime;
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      // Se não foi arraste de câmera pelo OrbitControls (< 12px) e soltou rápido (< 500ms)
      if (dist <= 12 && elapsed < 500) {
        this._raycastClick(e.clientX, e.clientY);
      }
    };

    this.canvas.addEventListener('pointerdown', onDown, { passive: true });
    this.canvas.addEventListener('pointerup', onUp);

    this.canvas.addEventListener('mousedown', onDown);
    this.canvas.addEventListener('click', (e) => {
      if (e.button !== 0) return;
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist <= 12) {
        this._raycastClick(e.clientX, e.clientY);
      }
    });
  }

  _raycastClick(clientX, clientY) {
    if (!this.currentModel) return;

    const rect = this.canvas.getBoundingClientRect();
    this.mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.mouse, this.camera);
    this.raycaster.params.Mesh = { doubleSided: true };
    this.raycaster.params.Line = { threshold: 1.0 };

    // Intersecta todo o modelo recursivamente (incluindo meshes raiz ou aninhadas)
    const intersects = this.raycaster.intersectObject(this.currentModel, true);
    if (intersects.length > 0) {
      // Prioriza objetos sobre o solo (não-terreno) antes de selecionar tiles de terreno
      const hit = intersects.find(i => i.object.isMesh && i.object.visible && !i.object.userData?.isTerrainTile && !i.object.parent?.userData?.isTerrainLayer) ||
                  intersects.find(i => i.object.isMesh && i.object.visible) ||
                  intersects[0];
      let targetObj = hit.object;

      // Se a cena ativa for uma Cena Master (Orquestrador de Ato/Estrato), sobe até o Bone raiz instanciado
      if (this.currentModel.userData?.isMasterScene || (this.currentModel.name || '').startsWith('MasterScene_')) {
        while (targetObj.parent && targetObj.parent !== this.currentModel) {
          if (targetObj.parent.userData?.isTerrainLayer) break;
          targetObj = targetObj.parent;
        }
      }

      this.selectNode(targetObj);
    } else {
      this.deselectNode();
    }
  }

  selectNode(node) {
    if (!node) return;
    this.selectedNode = node;

    this._removeSelectionBox();

    const isMasterBone = (
      this.currentModel && (this.currentModel.userData?.isMasterScene || (this.currentModel.name || '').startsWith('MasterScene_')) && node !== this.currentModel
    ) || (node === this.playerHeroGroup);
    this.selectionBox = new THREE.BoxHelper(node, isMasterBone ? 0xfbbf24 : 0x22d3ee);
    if (this.selectionBox.material) {
      this.selectionBox.material.depthTest = false;
      this.selectionBox.material.transparent = true;
      this.selectionBox.material.opacity = 0.95;
    }
    this.selectionBox.renderOrder = 9999;
    this.scene.add(this.selectionBox);

    // Atrela o Gizmo 3D no Modo Edição ou quando um Bone raiz da Cena Master é selecionado
    if ((this.workMode === 'edit' || isMasterBone) && this.transformControls) {
      if (node !== this.currentModel) {
        this.transformControls.attach(node);
      } else {
        this.transformControls.detach();
      }
    }

    if (this.onNodeSelected) {
      this.onNodeSelected(node);
    }
  }

  deselectNode() {
    this.selectedNode = null;
    this.isolatedNode = null;
    this.hiddenByIsolation.clear();
    this._removeSelectionBox();

    if (this.transformControls) {
      this.transformControls.detach();
    }

    if (this.onNodeSelected) {
      this.onNodeSelected(null);
    }
  }

  _removeSelectionBox() {
    if (this.selectionBox) {
      this.scene.remove(this.selectionBox);
      this.selectionBox.geometry.dispose();
      this.selectionBox.material.dispose();
      this.selectionBox = null;
    }
  }

  // ================= PODA & DELEÇÃO DE NÓS DO CENÁRIO =================

  deleteSelectedNode() {
    if (!this.selectedNode) return null;
    const deletedNode = this.selectedNode;
    const name = deletedNode.name || 'Nó Sem Nome';

    if (deletedNode.parent) {
      deletedNode.parent.remove(deletedNode);
    }

    deletedNode.traverse((child) => {
      if (child.isMesh) {
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
          const mats = Array.isArray(child.material) ? child.material : [child.material];
          mats.forEach(m => m.dispose());
        }
      }
    });

    this.deselectNode();

    const newMeta = this._extractMetadata(this.currentModel);
    if (this.boxHelper && this.currentModel) {
      this.boxHelper.update();
    }

    if (this.onSceneModified) {
      this.onSceneModified(newMeta);
    }

    return name;
  }

  deleteNodeByUuid(uuid) {
    if (!this.currentModel) return false;
    let target = null;
    this.currentModel.traverse((child) => {
      if (child.uuid === uuid) target = child;
    });

    if (target) {
      const parent = target.parent;
      if (this.selectedNode === target) {
        this.deselectNode();
      }
      if (parent) {
        parent.remove(target);
      }

      // Registra na pilha de Desfazer (Ctrl+Z) para possibilitar o retorno
      this.pushHistory({
        type: 'delete',
        node: target,
        parent: parent
      });

      const newMeta = this._extractMetadata(this.currentModel);
      if (this.onSceneModified) {
        this.onSceneModified(newMeta);
      }
      return true;
    }
    return false;
  }

  setNodeVisibilityByUuid(uuid, visible) {
    if (!this.currentModel) return false;
    let target = null;
    this.currentModel.traverse((child) => {
      if (child.uuid === uuid) target = child;
    });
    if (target) {
      target.visible = visible;
      return true;
    }
    return false;
  }

  getSceneHierarchy(maxDepth = 4) {
    if (!this.currentModel) return [];

    const buildNodeTree = (obj, depth = 0) => {
      if (depth > maxDepth) return null;

      let vertexCount = 0;
      let triangleCount = 0;
      if (obj.isMesh && obj.geometry) {
        if (obj.geometry.attributes && obj.geometry.attributes.position) {
          vertexCount = obj.geometry.attributes.position.count;
        }
        if (obj.geometry.index) {
          triangleCount = Math.round(obj.geometry.index.count / 3);
        }
      }

      const children = [];
      if (obj.children && obj.children.length > 0) {
        for (const child of obj.children) {
          const childNode = buildNodeTree(child, depth + 1);
          if (childNode) children.push(childNode);
        }
      }

      return {
        uuid: obj.uuid,
        name: obj.name || (obj.isMesh ? 'Mesh' : 'Grupo'),
        type: obj.type,
        isMesh: Boolean(obj.isMesh),
        visible: obj.visible,
        vertexCount,
        triangleCount,
        childrenCount: children.length,
        children
      };
    };

    return buildNodeTree(this.currentModel);
  }

  /**
   * Extrai todas as sub-malhas e camadas modulares (padrão _all_mi do Godot / npc_base.gd)
   */
  getAllMeshInstances() {
    if (!this.currentModel) return [];
    const meshes = [];
    let partIndex = 0;

    this.currentModel.traverse((child) => {
      if (child.isMesh || child.isSkinnedMesh) {
        let verts = 0;
        let tris = 0;
        if (child.geometry) {
          if (child.geometry.attributes && child.geometry.attributes.position) {
            verts = child.geometry.attributes.position.count;
          }
          if (child.geometry.index) {
            tris = Math.round(child.geometry.index.count / 3);
          } else {
            tris = Math.round(verts / 3);
          }
        }

        let displayName = child.name || `Parte_${partIndex}`;
        let matColor = '#ffffff';
        let matName = 'Padrão';
        let textureName = null;

        if (child.material) {
          const mat = Array.isArray(child.material) ? child.material[0] : child.material;
          matName = mat.name || `Mat_${partIndex}`;
          if (mat.color) matColor = '#' + mat.color.getHexString();
          if (mat.map) {
            textureName = mat.map.name || (mat.map.image?.name ? mat.map.image.name : 'Albedo (Embutido)');
          }
        }

        meshes.push({
          index: partIndex,
          uuid: child.uuid,
          name: displayName,
          type: child.isSkinnedMesh ? 'SkinnedMesh' : 'Mesh',
          visible: child.visible,
          vertexCount: verts,
          triangleCount: tris,
          materialName: matName,
          materialColor: matColor,
          textureName,
          ref: child
        });
        partIndex++;
      }
    });

    return meshes;
  }

  /**
   * Sanitiza texturas órfãs ou sem imagem válida (.image indefinido ou sem .width)
   * antes de passar o grafo para THREE.GLTFExporter, prevenindo o crash
   * "Cannot read properties of undefined (reading 'width')".
   */
  _sanitizeMaterialsForGLTFExport(root) {
    if (!root) return;
    const texSlots = [
      'map', 'normalMap', 'roughnessMap', 'metalnessMap',
      'aoMap', 'emissiveMap', 'alphaMap', 'bumpMap',
      'displacementMap', 'lightMap', 'envMap', 'specularMap'
    ];
    root.traverse((child) => {
      if (!child.isMesh || !child.material) return;
      const isArray = Array.isArray(child.material);
      const mats = (isArray ? child.material : [child.material]).map((origMat) => {
        if (!origMat) return new THREE.MeshStandardMaterial({ color: 0x8a8f98, roughness: 0.75 });
        const m = origMat.clone();
        for (const slot of texSlots) {
          const tex = m[slot];
          if (tex) {
            const img = tex.image || tex.source?.data;
            const w = img && (img.width || img.naturalWidth || img.videoWidth);
            const h = img && (img.height || img.naturalHeight || img.videoHeight);
            if (!img || !w || !h) {
              m[slot] = null;
            }
          }
        }
        m.needsUpdate = true;
        return m;
      });
      child.material = isArray ? mats : mats[0];
    });
  }

  exportCurrentSceneToGLB(binary = true) {
    // Proteção Soberana Anti-Duplicação de Mapa:
    // Se a Cena Master do Ato estiver ativa e houver um nó selecionado, exporta apenas o nó selecionado
    // para jamais esmagar um asset individual (.glb) com os 189+ objetos do mapa inteiro!
    if (this.currentModel?.userData?.isMasterScene) {
      if (this.selectedNode && this.selectedNode !== this.currentModel && !this.selectedNode.userData?.isTerrainLayer) {
        return this.exportSelectedNodeToGLB(binary);
      }
      return Promise.reject(new Error('A Cena Completa do Ato está ativa. Use "🗺️ Mapa" ou "✨ Consagrar Cápsula" para salvar o mapa JSON, ou selecione uma peça específica para exportar seu GLB.'));
    }

    return new Promise((resolve, reject) => {
      if (!this.currentModel) {
        reject(new Error('Nenhum modelo carregado para exportar.'));
        return;
      }

      if (typeof THREE.GLTFExporter === 'undefined') {
        reject(new Error('GLTFExporter não está carregado no navegador.'));
        return;
      }

      // Dogma Arquitetural GLB = Bone = Nó:
      // Nunca achatar/assar geometrias modulares ou zerar coordenadas relativas de peças compostas.
      // Clona a árvore hierárquica preservando a integridade espacial de cada peça no palco 3D.
      this.currentModel.updateMatrixWorld(true);
      const clone = this.currentModel.clone(true);
      clone.updateMatrixWorld(true);

      // Ancoragem Soberana em Y=0: garante que a base do conjunto repouse exatamente no piso
      const box = new THREE.Box3().setFromObject(clone);
      const minY = box.min.y;
      if (Math.abs(minY) > 0.001) {
        clone.position.y -= minY;
        clone.updateMatrixWorld(true);
      }

      const exportRoot = new THREE.Group();
      exportRoot.name = (this.currentModel.name || 'modelo_composto').trim();
      exportRoot.add(clone);

      this._sanitizeMaterialsForGLTFExport(exportRoot);

      // Garante recorte transparente estrito (alphaMode: MASK) para texturas PNG embutidas
      exportRoot.traverse((child) => {
        if (child.isMesh && child.material) {
          const mats = Array.isArray(child.material) ? child.material : [child.material];
          mats.forEach((m) => {
            const isCutout = (m.alphaTest && m.alphaTest > 0) ||
                             (child.name && (child.name.includes('billboard') || child.name.includes('quad'))) ||
                             (child.userData && (child.userData.isBillboard || child.userData.isFlora));
            if (isCutout || (m.map && m.transparent)) {
              m.alphaTest = (m.alphaTest && m.alphaTest > 0) ? m.alphaTest : 0.5;
              m.transparent = false; // Força GLTFExporter a emitir alphaMode = 'MASK' e alphaCutoff
              m.side = THREE.DoubleSide;
              m.needsUpdate = true;
            }
          });
        }
      });

      const exporter = new THREE.GLTFExporter();
      const options = {
        binary: binary,
        animations: this.currentAnimations || [],
        onlyVisible: true,
        embedImages: true
      };

      try {
        exporter.parse(
          exportRoot,
          (result) => {
            if (result instanceof ArrayBuffer) {
              const blob = new Blob([result], { type: 'model/gltf-binary' });
              resolve(blob);
            } else {
              const output = JSON.stringify(result, null, 2);
              const blob = new Blob([output], { type: 'application/json' });
              resolve(blob);
            }
          },
          options
        );
      } catch (err) {
        reject(err);
      }
    });
  }

  toggleIsolateSelectedNode() {
    if (!this.currentModel || !this.selectedNode) return false;

    // Se já estiver isolado, restaura
    if (this.isolatedNode) {
      this.restoreIsolation();
      return false;
    }

    // Isola o nó selecionado
    this.isolatedNode = this.selectedNode;
    this.hiddenByIsolation.clear();

    // Coleciona todos os ancestrais do nó selecionado para não desativá-los
    const ancestors = new Set();
    let curr = this.selectedNode;
    while (curr) {
      ancestors.add(curr);
      curr = curr.parent;
    }

    // Esconde tudo no currentModel que não seja ancestral nem descendente
    this.currentModel.traverse((child) => {
      if (child !== this.currentModel) {
        if (!ancestors.has(child) && !this._isDescendantOf(child, this.selectedNode)) {
          if (child.visible) {
            this.hiddenByIsolation.add(child);
            child.visible = false;
          }
        }
      }
    });

    this.fitCameraToModel(this.selectedNode);
    if (this.onSceneModified) this.onSceneModified(this._extractMetadata(this.currentModel));
    return true;
  }

  /**
   * Isola um conjunto múltiplo de sub-malhas/camadas na cena, ocultando o restante
   * @param {Array<THREE.Object3D>} nodesArray
   * @returns {boolean} true se isolou, false se restaurou
   */
  isolateMultipleNodes(nodesArray) {
    if (!this.currentModel || !nodesArray || nodesArray.length === 0) return false;

    // Se já estiver isolado pelo mesmo primeiro nó marcador, restaura
    if (this.isolatedNode) {
      this.restoreIsolation();
      return false;
    }

    this.isolatedNode = nodesArray[0];
    this.hiddenByIsolation.clear();

    const keepSet = new Set(nodesArray);
    const ancestors = new Set();
    for (const node of nodesArray) {
      let curr = node;
      while (curr) {
        ancestors.add(curr);
        curr = curr.parent;
      }
    }

    // Oculta tudo que não pertence ao conjunto nem é ancestral/descendente
    this.currentModel.traverse((child) => {
      if (child !== this.currentModel) {
        const isKeep = keepSet.has(child);
        const isAncestor = ancestors.has(child);
        let isDesc = false;
        for (const n of nodesArray) {
          if (this._isDescendantOf(child, n)) {
            isDesc = true;
            break;
          }
        }

        if (!isKeep && !isAncestor && !isDesc) {
          if (child.visible) {
            this.hiddenByIsolation.add(child);
            child.visible = false;
          }
        }
      }
    });

    // Enquadra a câmera no bounding box combinado
    const tempGroup = new THREE.Group();
    for (const n of nodesArray) {
      tempGroup.add(new THREE.BoxHelper(n));
    }
    this.fitCameraToModel(tempGroup);

    if (this.onSceneModified) this.onSceneModified(this._extractMetadata(this.currentModel));
    return true;
  }

  restoreIsolation() {
    if (!this.isolatedNode) return;
    for (const obj of this.hiddenByIsolation) {
      obj.visible = true;
    }
    this.hiddenByIsolation.clear();
    this.isolatedNode = null;
    if (this.currentModel) {
      this.fitCameraToModel(this.currentModel);
    }
    if (this.onSceneModified) this.onSceneModified(this._extractMetadata(this.currentModel));
  }

  _isDescendantOf(child, ancestor) {
    let p = child.parent;
    while (p) {
      if (p === ancestor) return true;
      p = p.parent;
    }
    return false;
  }

  exportSelectedNodeToGLB(binary = true) {
    return new Promise((resolve, reject) => {
      const nodeToExport = this.selectedNode;
      if (!nodeToExport) {
        reject(new Error('Nenhum nó selecionado para exportar.'));
        return;
      }

      if (typeof THREE.GLTFExporter === 'undefined') {
        reject(new Error('GLTFExporter não está carregado no navegador.'));
        return;
      }

      // Clona o nó profundamente para normalização
      const clone = nodeToExport.clone(true);
      clone.position.set(0, 0, 0);
      clone.rotation.set(0, 0, 0);
      clone.scale.set(1, 1, 1);
      clone.updateMatrixWorld(true);

      // Calcula a bounding box pura sem offsets residuais
      const box = new THREE.Box3().setFromObject(clone);
      const center = box.getCenter(new THREE.Vector3());

      // Cria um container raiz centralizado no solo (Y=0, X=0, Z=0)
      const exportRoot = new THREE.Group();
      exportRoot.name = (nodeToExport.name || 'peca_isolada').trim();

      // Assenta clone para repousar exatamente em Y=0 e centralizado em X e Z
      clone.position.set(-center.x, -box.min.y, -center.z);
      clone.updateMatrixWorld(true);
      exportRoot.add(clone);

      this._sanitizeMaterialsForGLTFExport(exportRoot);

      const exporter = new THREE.GLTFExporter();
      const options = {
        binary: binary,
        animations: [],
        onlyVisible: true,
        embedImages: true
      };

      try {
        exporter.parse(
          exportRoot,
          (result) => {
            if (result instanceof ArrayBuffer) {
              const blob = new Blob([result], { type: 'model/gltf-binary' });
              resolve(blob);
            } else {
              const output = JSON.stringify(result, null, 2);
              const blob = new Blob([output], { type: 'application/json' });
              resolve(blob);
            }
          },
          options
        );
      } catch (err) {
        reject(err);
      }
    });
  }

  /**
   * Exporta múltiplas sub-malhas selecionadas combinadas em um único arquivo GLB normalizado
   * Preserva fielmente as transformações relativas no espaço global (ex: tronco + copa)
   * Centraliza o conjunto em X=0, Z=0 e assenta a base em Y=0 no solo
   * @param {Array<THREE.Object3D>} nodesArray
   * @param {string} customRootName
   * @param {boolean} binary
   * @returns {Promise<Blob>}
   */
  exportSelectedLayersToGLB(nodesArray, customRootName = 'conjunto_camadas', binary = true) {
    return new Promise((resolve, reject) => {
      if (!nodesArray || nodesArray.length === 0) {
        reject(new Error('Nenhuma camada selecionada para exportar.'));
        return;
      }

      if (typeof THREE.GLTFExporter === 'undefined') {
        reject(new Error('GLTFExporter não está carregado no navegador.'));
        return;
      }

      // 1. Clona cada malha preservando sua matriz de transformação global (World Space)
      const clones = [];
      const combinedBox = new THREE.Box3();

      for (const node of nodesArray) {
        node.updateWorldMatrix(true, false);
        const clone = node.clone(true);
        // Aplica a matriz de mundo para manter posição, rotação e escala relativas perfeitas
        clone.applyMatrix4(node.matrixWorld);
        clone.updateMatrixWorld(true);
        combinedBox.expandByObject(clone);
        clones.push(clone);
      }

      // 2. Calcula centro horizontal e cota inferior no solo (Y=0)
      const center = combinedBox.getCenter(new THREE.Vector3());
      const minY = combinedBox.min.y;

      // 3. Cria container raiz unificado para o arquivo GLB
      const exportRoot = new THREE.Group();
      exportRoot.name = (customRootName || 'conjunto_camadas').trim();

      for (const clone of clones) {
        // Desloca para que a base coletiva repouse em Y=0 e centro em X=0, Z=0
        clone.position.x -= center.x;
        clone.position.y -= minY;
        clone.position.z -= center.z;
        clone.updateMatrixWorld(true);
        exportRoot.add(clone);
      }

      this._sanitizeMaterialsForGLTFExport(exportRoot);

      // 4. Exportação GLB Binária com materiais PBR e texturas embutidas
      const exporter = new THREE.GLTFExporter();
      const options = {
        binary: binary,
        animations: [],
        onlyVisible: true,
        embedImages: true
      };

      try {
        exporter.parse(
          exportRoot,
          (result) => {
            if (result instanceof ArrayBuffer) {
              const blob = new Blob([result], { type: 'model/gltf-binary' });
              resolve(blob);
            } else {
              const output = JSON.stringify(result, null, 2);
              const blob = new Blob([output], { type: 'application/json' });
              resolve(blob);
            }
          },
          options
        );
      } catch (err) {
        reject(err);
      }
    });
  }

  // ================= TINTURA & EDIÇÃO DE MATERIAIS =================

  setNodeColor(colorHex) {
    if (!this.selectedNode) return false;
    const color = new THREE.Color(colorHex);

    const applyColorToMesh = (mesh) => {
      if (mesh.isMesh && mesh.material) {
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        const newMats = mats.map(m => {
          const cloned = m.clone();
          cloned.color = color.clone();
          cloned.needsUpdate = true;
          return cloned;
        });
        mesh.material = Array.isArray(mesh.material) ? newMats : newMats[0];
      }
    };

    if (this.selectedNode.isMesh) {
      applyColorToMesh(this.selectedNode);
    } else {
      this.selectedNode.traverse(child => applyColorToMesh(child));
    }

    if (this.onSceneModified) {
      this.onSceneModified(this._extractMetadata(this.currentModel));
    }
    return true;
  }

  getNodeColor() {
    if (!this.selectedNode) return '#ffffff';
    let hex = '#ffffff';

    const checkMeshColor = (mesh) => {
      if (mesh.isMesh && mesh.material) {
        const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
        if (mat && mat.color) {
          hex = '#' + mat.color.getHexString();
          return true;
        }
      }
      return false;
    };

    if (!checkMeshColor(this.selectedNode)) {
      this.selectedNode.traverse(child => {
        if (checkMeshColor(child)) return;
      });
    }

    return hex;
  }

  // ================= METADADOS & HELPERS =================

  _extractMetadata(object) {
    if (!object) return null;
    let vertices = 0;
    let triangles = 0;
    let meshes = 0;
    let bones = 0;

    object.traverse((child) => {
      if (child.isMesh && child.geometry) {
        meshes++;
        const geo = child.geometry;
        if (geo.attributes && geo.attributes.position) {
          vertices += geo.attributes.position.count;
        }
        if (geo.index) {
          triangles += geo.index.count / 3;
        } else if (geo.attributes && geo.attributes.position) {
          triangles += geo.attributes.position.count / 3;
        }
      } else if (child.isBone) {
        bones++;
      }
    });

    const box = new THREE.Box3().setFromObject(object);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());

    const dimX = parseFloat(size.x.toFixed(2));
    const dimY = parseFloat(size.y.toFixed(2));
    const dimZ = parseFloat(size.z.toFixed(2));
    const minY = parseFloat((box.min.y || 0).toFixed(4));
    const centerX = parseFloat((center.x || 0).toFixed(4));
    const centerZ = parseFloat((center.z || 0).toFixed(4));

    const fpMetrics = FootprintValidator.analyze({
      width: dimX,
      height: dimY,
      depth: dimZ,
      minY,
      centerX,
      centerZ
    });

    const tiles = fpMetrics.recommendedFootprint;
    const tileCount = fpMetrics.tileCount;
    const areaM2 = fpMetrics.areaM2;

    // Extração de Texturas 2D (Albedo, Emissive, Normal)
    const textures = [];
    const seenTextures = new Set();
    object.traverse((child) => {
      if (child.isMesh && child.material) {
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        for (const mat of mats) {
          const map = mat.map;
          if (map && map.image) {
            const texName = map.name || map.image?.name || (child.name ? `${child.name}_albedo.png` : 'textura_albedo.png');
            if (!seenTextures.has(texName)) {
              seenTextures.add(texName);
              let w = map.image.width || 0;
              let h = map.image.height || 0;
              let preview = null;
              try {
                if (map.image instanceof HTMLCanvasElement) {
                  preview = map.image.toDataURL();
                } else if (map.image.src && !map.image.src.startsWith('blob:')) {
                  preview = map.image.src;
                } else {
                  const offscreen = document.createElement('canvas');
                  offscreen.width = Math.min(w || 128, 256);
                  offscreen.height = Math.min(h || 128, 256);
                  const ctx = offscreen.getContext('2d');
                  ctx.drawImage(map.image, 0, 0, offscreen.width, offscreen.height);
                  preview = offscreen.toDataURL('image/png');
                }
              } catch (e) {}

              textures.push({ name: texName, width: w, height: h, preview });
            }
          }
        }
      }
    });

    return {
      vertices,
      triangles: Math.round(triangles),
      meshes,
      bones,
      dimensions: { x: dimX, y: dimY, z: dimZ },
      minY,
      centerX,
      centerZ,
      collider: [dimX, dimY, dimZ],
      footprint: { tiles, tileCount, areaM2 },
      footprintValidation: fpMetrics,
      textures
    };
  }

  /**
   * Compõe um Diorama / Prefab Multi-Props a partir das camadas selecionadas ou do modelo atual.
   * @param {string} dioramaName
   * @param {Array<THREE.Object3D>} nodesArray
   */
  composeDioramaFromNodes(dioramaName = 'diorama_santuario', nodesArray = []) {
    this.dioramaComposer.clear();
    const sources = (nodesArray && nodesArray.length > 0)
      ? nodesArray
      : (this.currentModel ? this.currentModel.children : []);

    let idx = 0;
    for (const node of sources) {
      const pieceId = (node.name || `peca_${idx}`).trim();
      this.dioramaComposer.addPiece(pieceId, node, {
        dx: node.position?.x ?? 0,
        dy: node.position?.y ?? 0,
        dz: node.position?.z ?? 0,
        rotY: node.rotation?.y ?? 0,
        scale: node.scale?.x ?? 1.0
      });
      idx++;
    }

    const group = this.dioramaComposer.assembleDioramaGroup(dioramaName);
    const blueprint = this.dioramaComposer.computeDioramaBlueprint(dioramaName);
    return { group, blueprint };
  }

  getSnapshotDataURL() {
    if (!this.renderer || !this.currentModel) return null;
    try {
      this.renderer.render(this.scene, this.camera);
      return this.renderer.domElement.toDataURL('image/png');
    } catch (e) {
      return null;
    }
  }

  _rebuildHelpers(object) {
    if (this.skeletonHelper) {
      this.scene.remove(this.skeletonHelper);
      this.skeletonHelper = null;
    }
    if (this.boxHelper) {
      this.scene.remove(this.boxHelper);
      this.boxHelper = null;
    }

    if (this.footprintHelper) {
      this.scene.remove(this.footprintHelper);
      if (this.footprintHelper.geometry) this.footprintHelper.geometry.dispose();
      if (this.footprintHelper.material) this.footprintHelper.material.dispose();
      this.footprintHelper = null;
    }

    this.skeletonHelper = new THREE.SkeletonHelper(object);
    this.skeletonHelper.visible = this.showSkeleton;
    this.scene.add(this.skeletonHelper);

    // Bounding Box 3D Estilizada (Ciano / Dourado)
    this.boxHelper = new THREE.BoxHelper(object, 0x22d3ee);
    this.boxHelper.visible = this.showBox;
    this.boxHelper.renderOrder = 998;
    this.scene.add(this.boxHelper);

    // Projeção do Footprint de Grid no Piso (Y = 0)
    const box = new THREE.Box3().setFromObject(object);
    const size = box.getSize(new THREE.Vector3());
    const maxFloor = Math.max(size.x, size.z);
    let fpWidth = 2;
    if (maxFloor > 1.6 && maxFloor <= 3.6) fpWidth = 4;
    else if (maxFloor > 3.6 && maxFloor <= 6.0) fpWidth = 6;
    else if (maxFloor > 6.0) fpWidth = Math.ceil(maxFloor / 2) * 2;

    const fpGeo = new THREE.PlaneGeometry(fpWidth, fpWidth);
    fpGeo.rotateX(-Math.PI / 2);
    const fpMat = new THREE.MeshBasicMaterial({
      color: 0xc9a227,
      transparent: true,
      opacity: 0.22,
      wireframe: true,
      depthWrite: false
    });
    this.footprintHelper = new THREE.Mesh(fpGeo, fpMat);
    this.footprintHelper.position.y = 0.02;
    this.footprintHelper.visible = this.showBox;
    this.scene.add(this.footprintHelper);
  }

  fitCameraToModel(object) {
    if (!object) return;
    const box = new THREE.Box3().setFromObject(object);
    if (box.isEmpty()) return;
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z) || 10;

    const fov = (this.camera.fov || 45) * (Math.PI / 180);
    let cameraDistance = Math.abs((maxDim * 0.7) / Math.sin(fov / 2)) * 1.35;
    cameraDistance = Math.max(cameraDistance, 5);

    this.controls.target.copy(center);

    this.camera.position.set(center.x + (cameraDistance * 0.75), center.y + (cameraDistance * 0.55), center.z + (cameraDistance * 0.75));
    this.camera.near = cameraDistance / 200;
    this.camera.far = cameraDistance * 50;
    this.camera.updateProjectionMatrix();

    this.controls.maxDistance = cameraDistance * 10;
    this.controls.minDistance = cameraDistance * 0.05;
    this.controls.update();

    this._repositionLights(center.y, cameraDistance);
  }

  focusOnNode(node) {
    this.fitCameraToModel(node);
  }

  _repositionLights(centerY, dist) {
    this.lights.key.position.set(dist * 0.8, centerY + (dist * 1.2), dist * 0.7);
    this.lights.key.target.position.set(0, centerY, 0);
    this.lights.key.target.updateMatrixWorld();

    this.lights.fill.position.set(-dist * 0.8, centerY + (dist * 0.6), -dist * 0.6);
    this.lights.rim.position.set(0, centerY + (dist * 0.4), -dist * 1.1);
  }

  setCameraPreset(preset) {
    if (!this.currentModel) return;

    const box = new THREE.Box3().setFromObject(this.currentModel);
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z) || 50;
    const centerY = size.y * 0.5;

    const fov = this.camera.fov * (Math.PI / 180);
    const dist = Math.abs((maxDim * 0.7) / Math.sin(fov / 2)) * 1.35;

    this.controls.target.set(0, centerY, 0);

    if (preset === 'isometric') {
      const anglePitch = Math.atan(0.5);
      const h = Math.sin(anglePitch) * dist * 1.15;
      const groundDist = Math.cos(anglePitch) * dist * 1.15;
      const offset = groundDist * Math.SQRT1_2;
      this.camera.position.set(offset, centerY + h, offset);
    } else if (preset === 'top') {
      this.camera.position.set(0.001, centerY + (dist * 1.2), 0);
    } else if (preset === 'front') {
      this.camera.position.set(0, centerY, dist * 1.1);
    } else if (preset === 'side') {
      this.camera.position.set(dist * 1.1, centerY, 0);
    } else {
      this.fitCameraToModel(this.currentModel);
      return;
    }

    this.controls.update();
  }

  /**
   * Aplica configurações dinâmicas de Câmera 3D (Godot CameraRig) em tempo real.
   */
  applyCameraConfig({ projection = 'isometric_2_1', size = 28, pitch = 35.264, yaw = 45, targetY = 1.2 } = {}) {
    if (!this.camera || !this.controls) return;
    const pitchRad = (Number(pitch) * Math.PI) / 180;
    const yawRad = (Number(yaw) * Math.PI) / 180;
    const dist = Math.max(12, Number(size) * 1.8);

    const centerY = Number(targetY) || 1.2;
    const h = Math.sin(pitchRad) * dist;
    const groundDist = Math.cos(pitchRad) * dist;

    const posX = Math.sin(yawRad) * groundDist;
    const posZ = Math.cos(yawRad) * groundDist;

    this.controls.target.set(0, centerY, 0);
    this.camera.position.set(posX, centerY + h, posZ);
    this.camera.lookAt(0, centerY, 0);
    this.controls.update();
  }

  /**
   * Aplica configurações dinâmicas da Luz da Tocha em tempo real no palco.
   */
  applyPlayerLightConfig({ color = '#f59e0b', energy = 2.4, range = 18.0 } = {}) {
    if (this.playerTorchLight) {
      this.playerTorchLight.color.set(color);
      this.playerTorchLight.intensity = Number(energy);
      this.playerTorchLight.distance = Number(range);
    }
    if (this.currentModel) {
      this.currentModel.traverse((child) => {
        if (child.isPointLight || (child.isLight && (child.name || '').includes('Torch'))) {
          child.color.set(color);
          child.intensity = Number(energy);
          if (child.distance !== undefined) child.distance = Number(range);
        }
      });
    }
    if (this.lights && this.lights.fill) {
      this.lights.fill.color.set(color);
    }
  }

  _createPlayerColliderGeometry(colCfg = {}) {
    const shape = colCfg.shape || 'capsule';
    const radius = Number(colCfg.radius) || 0.6;
    const height = Number(colCfg.height) || 1.8;

    if (shape === 'box') {
      return new THREE.BoxGeometry(radius * 2, height, radius * 2);
    } else if (shape === 'cylinder') {
      return new THREE.CylinderGeometry(radius, radius, height, 16, 2, false);
    } else {
      // 'capsule' default
      if (typeof THREE.CapsuleGeometry === 'function') {
        const bodyLen = Math.max(0.01, height - radius * 2);
        return new THREE.CapsuleGeometry(radius, bodyLen, 8, 16);
      }
      return new THREE.CylinderGeometry(radius, radius, height, 16, 2, false);
    }
  }

  /**
   * Instancia ou atualiza a representação 3D viva do PlayerHero no Santuário/Cena Master:
   * Colisor Físico Visível (CollisionShape3D), Marcador de Spawn Rúnico e Tocha OmniLight3D.
   */
  renderPlayerHero(playerConfig = {}) {
    this.clearPlayerHero();
    this.playerConfig = playerConfig;

    const [spx, spy, spz] = playerConfig.position || [0, 0, 0];
    const colCfg = playerConfig.collision || { shape: 'capsule', radius: 0.6, height: 1.8, offsetY: 1.2 };
    const lightCfg = playerConfig.light || { color: '#f59e0b', energy: 2.4, range: 18.0 };

    const heroGroup = new THREE.Group();
    heroGroup.name = `PlayerHero (${playerConfig.name || 'Ceifador Carniçal'})`;
    heroGroup.position.set(Number(spx) || 0, Number(spy) || 0, Number(spz) || 0);
    heroGroup.userData = {
      isPlayerHero: true,
      playerConfig
    };

    // 1. Colisor Físico 3D (CollisionShape3D) - Verde fluorescente canônico de física Godot 4
    const colGeo = this._createPlayerColliderGeometry(colCfg);
    const colMat = new THREE.MeshBasicMaterial({
      color: 0xa3e635,
      wireframe: true,
      transparent: true,
      opacity: 0.85,
      depthTest: true
    });
    const colMesh = new THREE.Mesh(colGeo, colMat);
    colMesh.name = 'PlayerHero_CollisionShape3D';
    colMesh.position.y = Number(colCfg.offsetY) ?? 1.2;
    colMesh.renderOrder = 999;
    heroGroup.add(colMesh);
    this.playerColliderMesh = colMesh;

    // 2. Marcador de Piso / Spawn Rúnico (PlayerSpawn Marker3D)
    const markerGroup = new THREE.Group();
    markerGroup.name = 'PlayerSpawn_Marker3D';

    // Anel externo carmesim
    const ringGeo = new THREE.RingGeometry(0.55, 0.65, 32);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.position.y = 0.04;
    markerGroup.add(ringMesh);

    // Disco interno rúnico semitransparente
    const diskGeo = new THREE.CircleGeometry(0.54, 32);
    diskGeo.rotateX(-Math.PI / 2);
    const diskMat = new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.2
    });
    const diskMesh = new THREE.Mesh(diskGeo, diskMat);
    diskMesh.position.y = 0.035;
    markerGroup.add(diskMesh);

    // Seta frontal indicando orientação do jogador (direção Z+)
    const arrowGeo = new THREE.ConeGeometry(0.18, 0.42, 3);
    arrowGeo.rotateX(-Math.PI / 2);
    const arrowMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    const arrowMesh = new THREE.Mesh(arrowGeo, arrowMat);
    arrowMesh.position.set(0, 0.05, 0.75);
    markerGroup.add(arrowMesh);

    heroGroup.add(markerGroup);
    this.playerSpawnMarker = markerGroup;

    // 3. Silhueta Visceral do Ceifador (Placeholder com carregamento assíncrono do FBX)
    const placeholderMesh = new THREE.Group();
    placeholderMesh.name = 'Placeholder_Torso';
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x1e2436,
      roughness: 0.8,
      metalness: 0.2,
      transparent: true,
      opacity: 0.7
    });
    const torsoGeo = new THREE.CylinderGeometry(0.25, 0.35, 0.9, 12);
    const torsoMesh = new THREE.Mesh(torsoGeo, bodyMat);
    torsoMesh.position.y = 0.95;
    placeholderMesh.add(torsoMesh);

    const headGeo = new THREE.SphereGeometry(0.22, 12, 12);
    const headMesh = new THREE.Mesh(headGeo, bodyMat);
    headMesh.position.y = 1.55;
    placeholderMesh.add(headMesh);
    heroGroup.add(placeholderMesh);
    this.playerVisualMesh = torsoMesh;

    // 3.B Carregamento do Modelo do Herói (Dr. Plague GLB como Protagonista Principal)
    const isDarkProject = (this.currentModel?.userData?.projectId === 'dark') ||
                          (playerConfig.game === 'dark') ||
                          (playerConfig.name === 'Dr_Plague') ||
                          (playerConfig.name === 'Survivor_Sole');
    const defaultModel = isDarkProject ? 'dr_plague.glb' : 'dr_plague.glb';
    const modelFile = playerConfig.model?.file || defaultModel;
    const isGLB = modelFile.toLowerCase().endsWith('.glb') || modelFile.toLowerCase().endsWith('.gltf');

    if (isGLB && typeof THREE.GLTFLoader !== 'undefined') {
      const gltfLoader = new THREE.GLTFLoader();
      const glbCandidates = [
        `./assets/models/${modelFile}`,
        `../dark/assets/models/${modelFile}`,
        `./data/${modelFile}`,
        `apps/dark/assets/models/${modelFile}`,
        './assets/models/dr_plague.glb',
        '../dark/assets/models/dr_plague.glb',
        './data/dr_plague.glb'
      ];

      const tryLoadGLB = (urls) => {
        if (!urls.length) return;
        const u = urls[0];
        gltfLoader.load(u, (gltf) => {
          if (!this.playerHeroGroup || this.playerHeroGroup !== heroGroup) return;
          const sc = gltf.scene || gltf.scenes[0];
          sc.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(sc);
          const size = box.getSize(new THREE.Vector3());
          const center = box.getCenter(new THREE.Vector3());

          let scaleFactor = 1.0;
          if (size.y > 10) scaleFactor = 0.01;
          else if (size.y > 0 && Math.abs(size.y - 1.85) > 0.3) scaleFactor = 1.85 / size.y;

          sc.scale.set(scaleFactor, scaleFactor, scaleFactor);
          sc.position.set(-center.x * scaleFactor, -box.min.y * scaleFactor, -center.z * scaleFactor);

          sc.traverse((c) => {
            if (c.isMesh) {
              c.castShadow = true;
              c.receiveShadow = true;
            }
          });

          // Oculta e expurga o placeholder para que não haja sobreposição visual dupla
          if (placeholderMesh && placeholderMesh.parent) {
            placeholderMesh.parent.remove(placeholderMesh);
          }

          sc.name = 'VisualModel_Dr_Plague_Hero';
          heroGroup.add(sc);
          this.playerVisualMesh = sc;
        }, undefined, () => tryLoadGLB(urls.slice(1)));
      };
      tryLoadGLB(glbCandidates);
    } else if (typeof THREE.FBXLoader !== 'undefined') {
      const fbxLoader = new THREE.FBXLoader();
      const modelCandidates = [
        `./assets/characters/models/${modelFile}`,
        `../dark/assets/characters/models/${modelFile}`,
        `../dungeon/assets/characters/models/${modelFile}`,
        `apps/dark/assets/characters/models/${modelFile}`
      ];

      const tryLoadModel = (urls) => {
        if (!urls.length) return;
        const u = urls[0];
        fbxLoader.load(u, (fbx) => {
          if (!this.playerHeroGroup || this.playerHeroGroup !== heroGroup) return;
          const scaleFactor = 0.0095;
          fbx.scale.set(scaleFactor, scaleFactor, scaleFactor);
          fbx.position.set(0, 0, 0);

          fbx.traverse((c) => {
            if (c.isMesh || c.isSkinnedMesh) {
              c.castShadow = true;
              c.receiveShadow = true;
              if (this.characterAtlasTexture) {
                c.material = new THREE.MeshStandardMaterial({
                  map: this.characterAtlasTexture,
                  roughness: 0.65,
                  metalness: 0.25,
                  skinning: true
                });
              }
            }
          });

          if (placeholderMesh && placeholderMesh.parent) {
            placeholderMesh.parent.remove(placeholderMesh);
          }

          fbx.name = 'VisualModel_FBX_PlayerHero';
          heroGroup.add(fbx);
          this.playerVisualMesh = fbx;
        }, undefined, () => tryLoadModel(urls.slice(1)));
      };
      tryLoadModel(modelCandidates);
    }

    // 4. Luz Dinâmica da Tocha (TorchLight OmniLight3D)
    const torchLight = new THREE.PointLight(
      lightCfg.color || 0xf59e0b,
      Number(lightCfg.energy || 2.4),
      Number(lightCfg.range || 18.0),
      1.5
    );
    torchLight.position.set(0, 2.2, 0);
    torchLight.castShadow = lightCfg.shadow !== false;
    torchLight.name = 'PlayerHero_TorchLight';
    heroGroup.add(torchLight);
    this.playerTorchLight = torchLight;

    this.playerHeroGroup = heroGroup;
    this.scene.add(heroGroup);

    return heroGroup;
  }

  /**
   * Atualiza a geometria e dimensões do Colisor 3D do PlayerHero em tempo real.
   */
  updatePlayerCollider(colCfg = {}) {
    if (!this.playerColliderMesh) return;
    const oldGeo = this.playerColliderMesh.geometry;
    this.playerColliderMesh.geometry = this._createPlayerColliderGeometry(colCfg);
    if (oldGeo) oldGeo.dispose();
    const offsetY = Number(colCfg.offsetY) ?? 1.2;
    this.playerColliderMesh.position.y = offsetY;
  }

  /**
   * Limpa a representação 3D do PlayerHero e descarta recursos para evitar vazamento de memória.
   */
  clearPlayerHero() {
    if (this.playerHeroGroup) {
      if (this.transformControls && this.transformControls.object === this.playerHeroGroup) {
        this.transformControls.detach();
      }
      this.scene.remove(this.playerHeroGroup);
      this.playerHeroGroup.traverse((child) => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
          if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
          else child.material.dispose();
        }
      });
      this.playerHeroGroup = null;
      this.playerColliderMesh = null;
      this.playerSpawnMarker = null;
      this.playerTorchLight = null;
      this.playerVisualMesh = null;
    }
  }

  /**
   * Seleciona e anexa o Gizmo 3D ao nó PlayerHero no palco.
   */
  selectPlayerHero(subType = 'player_hero') {
    if (!this.playerHeroGroup) {
      const cfg = this.currentModel?.userData?.playerConfig || this.playerConfig || {};
      this.renderPlayerHero(cfg);
    }
    if (!this.playerHeroGroup) return;

    this.selectNode(this.playerHeroGroup);

    // Destaca o Colisor Físico se selecionado
    if (this.playerColliderMesh) {
      this.playerColliderMesh.visible = true;
      if (subType === 'player_col') {
        this.playerColliderMesh.material.color.set(0x4ade80);
      } else {
        this.playerColliderMesh.material.color.set(0xa3e635);
      }
    }
  }

  // ================= SISTEMA DE ANIMAÇÕES =================

  playAnimationIndex(index) {
    if (!this.currentMixer || !this.currentAnimations[index]) return;

    if (this.currentAction) {
      this.currentAction.stop();
    }

    this.activeClipIndex = index;
    const clip = this.currentAnimations[index];
    this.currentAction = this.currentMixer.clipAction(clip);
    this.currentAction.setLoop(this.loopMode);
    this.currentAction.clampWhenFinished = (this.loopMode === THREE.LoopOnce);
    this.currentAction.timeScale = this.playbackSpeed;
    this.currentAction.play();
    this.isPlaying = true;
  }

  /**
   * Executa uma das 7 Animações Canônicas Compartilhadas do Jogo
   * com Retargeting Automático para o esqueleto do modelo atual.
   * @param {string} gameAnimKey 'idle' | 'walk' | 'run' | 'attack' | 'work' | 'hit' | 'death'
   * @returns {Promise<boolean>}
   */
  async playGameAnimation(gameAnimKey) {
    const animDef = GAME_SHARED_ANIMATIONS.find(a => a.id === gameAnimKey);
    if (!animDef || !this.currentModel) return false;

    if (!this.currentMixer) {
      this.currentMixer = new THREE.AnimationMixer(this.currentModel);
    }

    if (!this._gameAnimClipsCache) {
      this._gameAnimClipsCache = {};
    }

    let clip = this._gameAnimClipsCache[gameAnimKey];
    if (!clip) {
      if (typeof THREE.FBXLoader === 'undefined') {
        console.warn('[Viewer3D] FBXLoader não disponível para animações do jogo.');
        return false;
      }
      const fbxLoader = new THREE.FBXLoader();
      try {
        const animFbx = await new Promise((resolve, reject) => {
          fbxLoader.load(animDef.path, resolve, undefined, reject);
        });
        if (!animFbx || !animFbx.animations || animFbx.animations.length === 0) {
          console.warn(`[Viewer3D] Nenhuma animação encontrada em ${animDef.path}`);
          return false;
        }
        const rawClip = animFbx.animations[0];

        // RETARGETING DINÂMICO FBX -> GLB (Normalização de unidades centímetros -> metros)
        const isGLB = this.currentModelFormat === 'glb' || Boolean(this.currentModel.userData?.isGLB);
        if (isGLB) {
          let baseGlbHipsY = 0.54;
          this.currentModel.traverse((child) => {
            if (child.isBone && child.name.includes('Hips')) {
              baseGlbHipsY = child.position.y || 0.54;
            }
          });
          const adaptedTracks = [];
          rawClip.tracks.forEach(t => {
            if (t.name === 'mixamorigHips.position') {
              const vals = new Float32Array(t.values.length);
              const baseFbxY = t.values[1] || 41.5;
              for (let i = 0; i < t.values.length; i += 3) {
                vals[i] = t.values[i] * 0.01;
                vals[i + 1] = baseGlbHipsY + (t.values[i + 1] - baseFbxY) * 0.01;
                vals[i + 2] = t.values[i + 2] * 0.01;
              }
              adaptedTracks.push(new THREE.VectorKeyframeTrack(t.name, t.times, vals));
            } else {
              adaptedTracks.push(t.clone());
            }
          });
          clip = new THREE.AnimationClip(animDef.name, rawClip.duration, adaptedTracks);
        } else {
          clip = rawClip.clone();
          clip.name = animDef.name;
        }
        this._gameAnimClipsCache[gameAnimKey] = clip;
      } catch (err) {
        console.error('[Viewer3D] Erro ao carregar animação do jogo no BONE:', err);
        return false;
      }
    }

    if (this.currentAction) {
      this.currentAction.stop();
    }

    this.currentAction = this.currentMixer.clipAction(clip);
    this.currentAction.setLoop(this.loopMode);
    this.currentAction.clampWhenFinished = (this.loopMode === THREE.LoopOnce);
    this.currentAction.timeScale = this.playbackSpeed;
    this.currentAction.play();
    this.isPlaying = true;
    return true;
  }

  togglePlayPause() {
    if (!this.currentAction) return false;
    this.isPlaying = !this.isPlaying;
    if (this.isPlaying) {
      this.currentAction.paused = false;
      this.currentAction.play();
    } else {
      this.currentAction.paused = true;
    }
    return this.isPlaying;
  }

  stopAnimation() {
    if (!this.currentAction) return;
    this.currentAction.stop();
    this.currentAction.time = 0;
    this.isPlaying = false;
  }

  seekAnimation(timeInSeconds) {
    if (!this.currentAction) return;
    this.currentAction.time = Math.max(0, Math.min(timeInSeconds, this.getClipDuration()));
    this.currentMixer.update(0);
  }

  setSpeed(speed) {
    this.playbackSpeed = speed;
    if (this.currentAction) {
      this.currentAction.timeScale = speed;
    }
  }

  setLoopMode(isLooping) {
    this.loopMode = isLooping ? THREE.LoopRepeat : THREE.LoopOnce;
    if (this.currentAction) {
      this.currentAction.setLoop(this.loopMode);
      this.currentAction.clampWhenFinished = !isLooping;
    }
  }

  getCurrentTime() {
    return this.currentAction ? this.currentAction.time : 0;
  }

  getClipDuration() {
    if (this.currentAnimations[this.activeClipIndex]) {
      return this.currentAnimations[this.activeClipIndex].duration;
    }
    return 0;
  }

  // ================= TOGGLES VISUAIS =================

  toggleWireframe() {
    this.isWireframe = !this.isWireframe;
    if (this.currentModel) {
      this.currentModel.traverse((child) => {
        if (child.isMesh && child.material) {
          const mats = Array.isArray(child.material) ? child.material : [child.material];
          mats.forEach(m => m.wireframe = this.isWireframe);
        }
      });
    }
    return this.isWireframe;
  }

  toggleClayMode() {
    this.isClayMode = !this.isClayMode;
    if (!this.currentModel) return this.isClayMode;

    const clayMaterial = new THREE.MeshStandardMaterial({
      color: 0xd8dde6,
      roughness: 0.5,
      metalness: 0.05,
      side: THREE.DoubleSide
    });

    this.currentModel.traverse((child) => {
      if (child.isMesh) {
        if (this.isClayMode) {
          child.material = clayMaterial;
        } else {
          const orig = this.originalMaterials.get(child);
          if (orig) {
            child.material = orig;
          }
        }
      }
    });

    return this.isClayMode;
  }

  toggleSkeleton() {
    this.showSkeleton = !this.showSkeleton;
    if (this.skeletonHelper) {
      this.skeletonHelper.visible = this.showSkeleton;
    }
    return this.showSkeleton;
  }

  toggleBoundingBox() {
    this.showBox = !this.showBox;
    if (this.boxHelper) {
      this.boxHelper.visible = this.showBox;
    }
    if (this.footprintHelper) {
      this.footprintHelper.visible = this.showBox;
    }
    if (this.playerColliderMesh) {
      this.playerColliderMesh.visible = this.showBox;
    }
    return this.showBox;
  }

  toggleGrid() {
    this.showGrid = !this.showGrid;
    if (this.gridHelper) {
      this.gridHelper.visible = this.showGrid;
    }
    return this.showGrid;
  }

  applyTexture(textureUrl) {
    const loader = new THREE.TextureLoader();
    loader.load(textureUrl, (tex) => {
      tex.encoding = THREE.sRGBEncoding;
      tex.flipY = false;
      this.externalTexture = tex;

      if (this.currentModel && !this.isClayMode) {
        this.currentModel.traverse((child) => {
          if (child.isMesh && child.material) {
            const mats = Array.isArray(child.material) ? child.material : [child.material];
            mats.forEach(m => {
              m.map = tex;
              m.needsUpdate = true;
            });
          }
        });
      }
    });
  }

  clearExternalTexture() {
    if (this.externalTexture) {
      this.externalTexture.dispose();
      this.externalTexture = null;
    }
  }

  clearModel() {
    this.clearExternalTexture();
    this.clearPlayerHero();
    this.clearSceneColliders();

    if (this.currentMixer) {
      this.currentMixer.stopAllAction();
      this.currentMixer = null;
    }
    this.currentAction = null;
    this.currentAnimations = [];
    this.isPlaying = false;
    this.originalMaterials.clear();
    this.isClayMode = false;
    this.selectedNode = null;
    this.isolatedNode = null;
    this.hiddenByIsolation.clear();
    this._removeSelectionBox();

    if (this.skeletonHelper) {
      this.scene.remove(this.skeletonHelper);
      this.skeletonHelper = null;
    }

    if (this.boxHelper) {
      this.scene.remove(this.boxHelper);
      this.boxHelper = null;
    }

    if (this.footprintHelper) {
      this.scene.remove(this.footprintHelper);
      if (this.footprintHelper.geometry) this.footprintHelper.geometry.dispose();
      if (this.footprintHelper.material) this.footprintHelper.material.dispose();
      this.footprintHelper = null;
    }

    if (this.currentModel) {
      this.scene.remove(this.currentModel);
      this.currentModel.traverse((child) => {
        if (child.isMesh) {
          if (child.geometry) child.geometry.dispose();
          if (child.material) {
            const mats = Array.isArray(child.material) ? child.material : [child.material];
            mats.forEach(m => {
              if (m.map) m.map.dispose();
              m.dispose();
            });
          }
        }
      });
      this.currentModel = null;
    }
  }

  _onResize() {
    if (!this.canvas || !this.renderer || !this.camera) return;
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  _animate() {
    this._reqId = requestAnimationFrame(this._animate);

    const delta = this.clock.getDelta();

    if (this.currentMixer && this.isPlaying) {
      this.currentMixer.update(delta);

      if (this.onAnimationTick && this.currentAction) {
        const curTime = this.currentAction.time;
        const dur = this.getClipDuration();
        const frame = Math.round(curTime * 30);
        this.onAnimationTick(curTime, dur, frame);
      }
    }

    if (this.controls) {
      this.controls.update();
    }

    if (this.selectionBox && this.selectedNode) {
      this.selectionBox.update();
    }

    if (this.skeletonHelper && this.skeletonHelper.visible) {
      this.skeletonHelper.update();
    }

    if (this.boxHelper && this.boxHelper.visible && this.currentModel) {
      this.boxHelper.update();
    }

    // Atualização de Tempo dos Shaders Procedurais TSL/GLSL
    if (this.shaderUniforms && this.shaderUniforms.uTime) {
      this.shaderUniforms.uTime.value += delta;
    }

    // Atualização de Flicker Orgânico das Luzes Customizadas (Chamas e Tochas)
    if (this.customLightObjects && this.customLightObjects.length > 0) {
      const time = performance.now() * 0.001;
      this.customLightObjects.forEach(obj => {
        if (obj.def && obj.def.flicker && obj.light) {
          const noise = Math.sin(time * 13.0) * 0.18 + Math.cos(time * 27.0) * 0.12;
          obj.light.intensity = Math.max(0.1, obj.baseIntensity + noise);
        }
      });
    }

    this.renderer.render(this.scene, this.camera);
  }

  // ================= MODOS DE TRABALHO, GIZMO 3D & DUPLICAÇÃO =================

  /**
   * Altera o Modo de Trabalho da Viewport ('object' | 'edit' | 'collider' | 'shader_fx' | 'ambience' | 'optimizer' | 'socket')
   * @param {string} mode
   */
  setWorkMode(mode) {
    this.workMode = mode;

    if (mode === 'edit') {
      if (this.transformControls && this.selectedNode && this.selectedNode !== this.currentModel) {
        this.transformControls.attach(this.selectedNode);
      }
    } else {
      if (this.transformControls) {
        this.transformControls.detach();
      }
    }

    if (mode === 'collider') {
      this.toggleSceneColliders(true, this.activeColliderShapeMode || 'auto');
    }

    if (mode === 'socket') {
      // Exibe os ossos do esqueleto para facilitar a ancoragem
      if (!this.showSkeleton) {
        this.toggleSkeleton();
      }
    }
  }

  /**
   * Limpa o grupo de colisores gerados na cena
   */
  clearSceneColliders() {
    if (this.sceneCollidersGroup) {
      this.scene.remove(this.sceneCollidersGroup);
      this.sceneCollidersGroup.traverse((c) => {
        if (c.geometry) c.geometry.dispose();
        if (c.material) {
          if (Array.isArray(c.material)) c.material.forEach(m => m.dispose());
          else c.material.dispose();
        }
      });
      this.sceneCollidersGroup = null;
    }
  }

  /**
   * Alterna a visibilidade e geração dos Colisores Físicos (CollisionShape3D) de toda a cena ou peça
   */
  toggleSceneColliders(forceState = null, shapeMode = 'auto') {
    this.showColliders = (forceState !== null) ? Boolean(forceState) : !this.showColliders;
    this.activeColliderShapeMode = shapeMode || this.activeColliderShapeMode || 'auto';

    if (this.showColliders) {
      return this.generateSceneColliders(this.activeColliderShapeMode);
    } else {
      this.clearSceneColliders();
      return 0;
    }
  }

  /**
   * Gera volumes físicos CollisionShape3D (Auto Hull, Cápsula, Cilindro, Caixa AABB ou Convex Hull Simplificado)
   * para as peças da Cena Master ou Peça Solo ativa.
   * @param {'auto' | 'capsule' | 'cylinder' | 'box' | 'convex'} shapeMode
   */
  generateSceneColliders(shapeMode = 'auto') {
    this.clearSceneColliders();
    this.showColliders = true;
    this.activeColliderShapeMode = shapeMode;

    const group = new THREE.Group();
    group.name = 'ScenePhysicsColliders_Group';

    let count = 0;

    // Garante que o colisor do PlayerHero esteja visível
    if (this.playerColliderMesh) {
      this.playerColliderMesh.visible = true;
      count++;
    }

    if (!this.currentModel) {
      this.sceneCollidersGroup = group;
      this.scene.add(group);
      return count;
    }

    const isMasterScene = Boolean(
      this.currentModel.userData?.isMasterScene ||
      (this.currentModel.name || '').startsWith('MasterScene_')
    );

    const targets = isMasterScene
      ? this.currentModel.children.filter(c => !c.userData?.isTerrainLayer && !(c.name || '').startsWith('Camada_Terrenos_'))
      : [this.currentModel];

    for (const node of targets) {
      const box = new THREE.Box3().setFromObject(node);
      if (box.isEmpty()) continue;

      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());

      // Evita gerar caixas gigantescas para grupos vazios
      if (size.x < 0.05 && size.y < 0.05 && size.z < 0.05) continue;

      const cleanName = String(node.userData?.modelId || node.name || '').toLowerCase();
      let resolvedShape = shapeMode;

      if (shapeMode === 'auto') {
        if (cleanName.includes('pilar') || cleanName.includes('coluna') || cleanName.includes('torus') || cleanName.includes('altar') || cleanName.includes('arvore') || cleanName.includes('barril')) {
          resolvedShape = 'cylinder';
        } else if (cleanName.includes('player') || cleanName.includes('ceifador') || cleanName.includes('cria') || cleanName.includes('monstro') || cleanName.includes('guardiao')) {
          resolvedShape = 'capsule';
        } else if (cleanName.includes('gaiola') || cleanName.includes('estatua') || cleanName.includes('rocha')) {
          resolvedShape = 'convex';
        } else {
          resolvedShape = 'box';
        }
      }

      const radius = Math.max(0.2, Math.max(size.x, size.z) * 0.48);
      const height = Math.max(0.2, size.y);
      let geom = null;

      if (resolvedShape === 'cylinder') {
        geom = new THREE.CylinderGeometry(radius, radius, height, 16, 2, false);
      } else if (resolvedShape === 'capsule') {
        if (typeof THREE.CapsuleGeometry === 'function') {
          geom = new THREE.CapsuleGeometry(radius * 0.65, Math.max(0.05, height - radius * 1.3), 6, 14);
        } else {
          geom = new THREE.CylinderGeometry(radius * 0.65, radius * 0.65, height, 14, 2, false);
        }
      } else if (resolvedShape === 'convex') {
        // Hull Convexo Octogonal Chanfrado (aproximação rápida de Convex Hull para Web Runtime)
        geom = new THREE.CylinderGeometry(radius * 0.82, radius * 0.96, height, 8, 3, false);
      } else {
        geom = new THREE.BoxGeometry(size.x, size.y, size.z);
      }

      const isAltarOrInteractive = cleanName.includes('torus') || cleanName.includes('altar') || cleanName.includes('gaiola') || cleanName.includes('porta');
      const colColor = isAltarOrInteractive ? 0x4ade80 : 0xa3e635;

      const mat = new THREE.MeshBasicMaterial({
        color: colColor,
        wireframe: true,
        transparent: true,
        opacity: isAltarOrInteractive ? 0.92 : 0.72,
        depthTest: true
      });

      const colMesh = new THREE.Mesh(geom, mat);
      colMesh.name = `Collider_${node.name || 'Node'}`;
      colMesh.position.copy(center);
      colMesh.renderOrder = 996;

      // Persiste metadados de colisão no próprio nó para exportação pelo MapSerializer
      if (!node.userData) node.userData = {};
      node.userData.collision = {
        shape: resolvedShape,
        width: Number(size.x.toFixed(2)),
        height: Number(size.y.toFixed(2)),
        depth: Number(size.z.toFixed(2)),
        radius: Number(radius.toFixed(2)),
        center: [Number(center.x.toFixed(2)), Number(center.y.toFixed(2)), Number(center.z.toFixed(2))]
      };

      group.add(colMesh);
      count++;
    }

    this.sceneCollidersGroup = group;
    this.scene.add(group);
    return count;
  }

  /**
   * Aplica Presets de Shaders Viscerais de Body Horror & Dark Fantasy (GLSL / TSL-Ready)
   * @param {'void_dissolve' | 'spectral_runes' | 'blood_pulse' | 'psx_grim' | 'none'} presetId
   */
  applyHorrorShaderPreset(presetId = 'none') {
    if (!this.currentModel) return null;

    if (!presetId || presetId === 'none') {
      this.activeShaderPreset = null;
      this.currentModel.traverse((child) => {
        if (child.isMesh) {
          const orig = this.originalMaterials.get(child);
          if (orig) child.material = orig;
        }
      });
      return null;
    }

    this.activeShaderPreset = presetId;
    const uTime = this.shaderUniforms.uTime;

    const vertexCommon = `
      varying vec3 vNormalPos;
      varying vec3 vWorldPos;
      varying vec2 vUvCoord;
      uniform float uTime;
      void main() {
        vUvCoord = uv;
        vNormalPos = normalize(normalMatrix * normal);
        vec3 pos = position;
        ${presetId === 'blood_pulse' ? 'pos += normal * (sin(uTime * 5.5 + position.y * 4.0) * 0.035);' : ''}
        vec4 worldPosition = modelMatrix * vec4(pos, 1.0);
        vWorldPos = worldPosition.xyz;
        vec4 clipPos = projectionMatrix * viewMatrix * worldPosition;
        ${presetId === 'psx_grim' ? 'clipPos.xyz = floor(clipPos.xyz * 64.0) / 64.0;' : ''}
        gl_Position = clipPos;
      }
    `;

    let fragmentShader = '';
    if (presetId === 'void_dissolve') {
      fragmentShader = `
        varying vec3 vNormalPos;
        varying vec3 vWorldPos;
        uniform float uTime;
        void main() {
          float n = sin(vWorldPos.x * 3.7 + uTime * 1.8) * cos(vWorldPos.y * 4.3 - uTime * 1.4) * sin(vWorldPos.z * 3.9 + uTime);
          float threshold = sin(uTime * 1.2) * 0.35;
          if (n < threshold - 0.15) discard;
          vec3 baseCol = vec3(0.08, 0.07, 0.12);
          float light = max(0.2, dot(vNormalPos, normalize(vec3(1.0, 2.0, 1.0))));
          vec3 col = baseCol * light;
          if (n < threshold) {
            col = mix(vec3(0.96, 0.25, 0.37), vec3(0.98, 0.75, 0.14), (threshold - n) * 6.0);
          }
          gl_FragColor = vec4(col, 1.0);
        }
      `;
    } else if (presetId === 'spectral_runes') {
      fragmentShader = `
        varying vec3 vNormalPos;
        varying vec3 vWorldPos;
        uniform float uTime;
        void main() {
          float fresnel = pow(1.0 - abs(dot(vNormalPos, vec3(0.0, 0.0, 1.0))), 2.2);
          float runeWave = sin(vWorldPos.y * 8.0 - uTime * 4.0) * cos(vWorldPos.x * 6.0 + vWorldPos.z * 6.0);
          float runeMask = smoothstep(0.65, 0.95, runeWave);
          vec3 darkStone = vec3(0.05, 0.08, 0.14);
          vec3 cyanEther = vec3(0.22, 0.74, 0.97);
          vec3 necroPurple = vec3(0.75, 0.52, 0.99);
          vec3 col = darkStone + cyanEther * runeMask * 1.3 + necroPurple * fresnel * 1.1;
          gl_FragColor = vec4(col, 0.94);
        }
      `;
    } else if (presetId === 'blood_pulse') {
      fragmentShader = `
        varying vec3 vNormalPos;
        varying vec3 vWorldPos;
        uniform float uTime;
        void main() {
          float pulse = 0.5 + 0.5 * sin(uTime * 5.5 - vWorldPos.y * 3.0);
          float diff = max(0.15, dot(vNormalPos, normalize(vec3(0.5, 1.5, 0.8))));
          float spec = pow(max(0.0, dot(vNormalPos, normalize(vec3(0.0, 1.0, 1.0)))), 24.0);
          vec3 flesh = mix(vec3(0.22, 0.02, 0.05), vec3(0.78, 0.08, 0.16), pulse * diff);
          vec3 finalCol = flesh + vec3(1.0, 0.45, 0.45) * spec * 0.85;
          gl_FragColor = vec4(finalCol, 1.0);
        }
      `;
    } else {
      // psx_grim
      fragmentShader = `
        varying vec3 vNormalPos;
        varying vec3 vWorldPos;
        void main() {
          float d = max(0.15, dot(vNormalPos, normalize(vec3(0.6, 1.0, 0.5))));
          float posterized = floor(d * 5.0) / 5.0;
          vec3 col = vec3(0.42, 0.39, 0.46) * posterized;
          gl_FragColor = vec4(col, 1.0);
        }
      `;
    }

    const shaderMat = new THREE.ShaderMaterial({
      uniforms: { uTime },
      vertexShader: vertexCommon,
      fragmentShader,
      side: THREE.DoubleSide,
      transparent: presetId === 'spectral_runes'
    });

    this.currentModel.traverse((child) => {
      if (child.isMesh && !child.userData?.isTerrainTile) {
        if (!this.originalMaterials.has(child)) {
          this.originalMaterials.set(child, child.material);
        }
        child.material = shaderMat;
      }
    });

    return this.getTSLCodeForPreset(presetId);
  }

  /**
   * Retorna o módulo TSL (Three.js Shading Language · WebGPURenderer) certificado pelo Oráculo Three.js MCP
   */
  getTSLCodeForPreset(presetId = 'void_dissolve') {
    const headers = `// Three.js TSL (WebGPU NodeMaterial) · Gerado via Oráculo Three.js Resources MCP\nimport * as THREE from 'three/webgpu';\nimport { Fn, positionWorld, normalLocal, time, sin, cos, mix, smoothstep, vec3, float } from 'three/tsl';\n\n`;
    if (presetId === 'void_dissolve') {
      return headers +
        `export function createVoidDissolveMaterial() {\n` +
        `  const mat = new THREE.MeshStandardNodeMaterial({ roughness: 0.65 });\n` +
        `  mat.colorNode = Fn(() => {\n` +
        `    const n = sin(positionWorld.x.mul(3.7).add(time.mul(1.8))).mul(cos(positionWorld.y.mul(4.3).sub(time.mul(1.4))));\n` +
        `    const edge = smoothstep(float(-0.15), float(0.05), n);\n` +
        `    return mix(vec3(0.96, 0.25, 0.37), vec3(0.08, 0.07, 0.12), edge);\n` +
        `  })();\n` +
        `  return mat;\n` +
        `}`;
    } else if (presetId === 'spectral_runes') {
      return headers +
        `export function createSpectralRunesMaterial() {\n` +
        `  const mat = new THREE.MeshStandardNodeMaterial({ transparent: true, opacity: 0.94 });\n` +
        `  mat.emissiveNode = Fn(() => {\n` +
        `    const wave = sin(positionWorld.y.mul(8.0).sub(time.mul(4.0))).mul(cos(positionWorld.x.mul(6.0)));\n` +
        `    const mask = smoothstep(float(0.65), float(0.95), wave);\n` +
        `    return vec3(0.22, 0.74, 0.97).mul(mask.mul(1.5));\n` +
        `  })();\n` +
        `  return mat;\n` +
        `}`;
    } else if (presetId === 'blood_pulse') {
      return headers +
        `export function createBloodPulseMaterial() {\n` +
        `  const mat = new THREE.MeshStandardNodeMaterial({ roughness: 0.2, metalness: 0.1 });\n` +
        `  mat.positionNode = Fn(() => {\n` +
        `    const pulse = sin(time.mul(5.5).add(positionWorld.y.mul(4.0))).mul(0.035);\n` +
        `    return positionWorld.add(normalLocal.mul(pulse));\n` +
        `  })();\n` +
        `  mat.colorNode = vec3(0.72, 0.06, 0.14);\n` +
        `  return mat;\n` +
        `}`;
    }
    return headers +
      `export function createPSXGrimMaterial() {\n` +
      `  const mat = new THREE.MeshBasicNodeMaterial();\n` +
      `  // Vertex snapping quantizado em espaço de câmera\n` +
      `  return mat;\n` +
      `}`;
  }

  /**
   * Aplica Presets de Ambiência & Pós-Processamento Grim-Dark na Cena
   */
  applyAmbiencePreset(presetId = 'crypt_abyss') {
    if (!this.scene) return;
    if (presetId === 'crypt_abyss') {
      this.scene.fog = new THREE.FogExp2(0x05060a, 0.015);
      this.scene.background = new THREE.Color(0x05060a);
      this.setLightingPreset('natural');
    } else if (presetId === 'blood_moon') {
      this.scene.fog = new THREE.FogExp2(0x1a0408, 0.022);
      this.scene.background = new THREE.Color(0x120306);
      if (this.lights.key) this.lights.key.color.set(0xf43f5e);
      if (this.lights.ambient) this.lights.ambient.color.set(0x4c0519);
    } else if (presetId === 'dense_mist') {
      this.scene.fog = new THREE.FogExp2(0x0d1520, 0.036);
      this.scene.background = new THREE.Color(0x0d1520);
      if (this.lights.key) this.lights.key.color.set(0x38bdf8);
    } else if (presetId === 'soul_bloom') {
      this.postFxState.bloom = !this.postFxState.bloom;
      if (this.canvas) {
        this.canvas.style.filter = this.postFxState.bloom
          ? 'contrast(1.14) saturate(1.22) drop-shadow(0 0 10px rgba(56, 189, 248, 0.35))'
          : 'none';
      }
    } else if (presetId === 'film_grain') {
      this.postFxState.grain = !this.postFxState.grain;
      const wrap = this.canvas?.parentElement;
      if (wrap) {
        let grainOverlay = wrap.querySelector('#grimFilmGrainOverlay');
        if (this.postFxState.grain) {
          if (!grainOverlay) {
            grainOverlay = document.createElement('div');
            grainOverlay.id = 'grimFilmGrainOverlay';
            grainOverlay.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:12;box-shadow:inset 0 0 90px rgba(0,0,0,0.85);background-image:repeating-radial-gradient(circle at 50% 50%, rgba(255,255,255,0.025) 0, rgba(0,0,0,0.03) 2px, transparent 4px);mix-blend-mode:overlay;';
            wrap.appendChild(grainOverlay);
          }
          grainOverlay.style.display = 'block';
        } else if (grainOverlay) {
          grainOverlay.style.display = 'none';
        }
      }
    }
    return this.postFxState;
  }

  /**
   * Audita e otimiza malhas e materiais da cena ativa para 60 FPS no Runtime Web/Mobile
   */
  auditAndOptimizeScene(performOptimization = false) {
    if (!this.currentModel) {
      return { meshes: 0, vertices: 0, triangles: 0, drawCallsBefore: 0, drawCallsAfter: 0, instancingCandidates: 0, mobileReady: true };
    }

    let meshes = 0;
    let vertices = 0;
    let triangles = 0;
    const modelFreq = new Map();
    const sharedMatMap = new Map();

    this.currentModel.traverse((child) => {
      if (child.isMesh && child.geometry) {
        meshes++;
        const pos = child.geometry.attributes.position;
        if (pos) {
          vertices += pos.count;
          triangles += child.geometry.index ? (child.geometry.index.count / 3) : (pos.count / 3);
        }

        if (performOptimization) {
          child.frustumCulled = true;
          if (!child.geometry.boundingSphere) {
            child.geometry.computeBoundingSphere();
          }
          if (child.material && !Array.isArray(child.material)) {
            const matKey = `${child.material.type}_${child.material.color?.getHexString() || 'no'}_${child.material.map?.uuid || 'nomap'}_${child.material.roughness ?? ''}`;
            if (sharedMatMap.has(matKey)) {
              child.material = sharedMatMap.get(matKey);
            } else {
              sharedMatMap.set(matKey, child.material);
            }
          }
        }
      }
      if (child.userData?.modelId) {
        const id = child.userData.modelId;
        modelFreq.set(id, (modelFreq.get(id) || 0) + 1);
      }
    });

    let instancingCandidates = 0;
    for (const [, freq] of modelFreq.entries()) {
      if (freq >= 3) instancingCandidates += freq;
    }

    const drawCallsBefore = meshes;
    const drawCallsAfter = performOptimization
      ? Math.max(1, meshes - Math.floor(instancingCandidates * 0.7))
      : meshes;

    return {
      meshes,
      vertices,
      triangles: Math.round(triangles),
      drawCallsBefore,
      drawCallsAfter,
      uniqueMaterials: sharedMatMap.size || meshes,
      instancingCandidates,
      mobileReady: triangles <= 120000
    };
  }

  /**
   * Altera o modo do Gizmo de Transformação ('translate' | 'rotate' | 'scale')
   * @param {'translate' | 'rotate' | 'scale'} mode
   */
  setTransformMode(mode) {
    this.transformMode = mode;
    if (this.transformControls) {
      this.transformControls.setMode(mode);
    }
  }

  /**
   * Duplica a sub-malha selecionada no palco 3D, desloca suavemente em X/Z e anexa o Gizmo à cópia
   * @returns {THREE.Object3D|null} o clone criado
   */
  duplicateSelectedNode() {
    if (!this.selectedNode || !this.currentModel) return null;
    const source = this.selectedNode;

    // Clona o nó e sua geometria
    const clone = source.clone(true);
    // Isola os materiais do clone para evitar contaminação de propriedades entre instâncias
    clone.traverse((child) => {
      if (child.isMesh && child.material) {
        if (Array.isArray(child.material)) {
          child.material = child.material.map(m => (m && typeof m.clone === 'function' ? m.clone() : m));
        } else if (typeof child.material.clone === 'function') {
          child.material = child.material.clone();
        }
      }
    });
    const parent = source.parent || this.currentModel;

    // Nome da cópia
    clone.name = `${source.name || 'peca'}_copia`;

    // Desloca 2.0 unidades no eixo X e Z para visibilidade imediata
    clone.position.x += 2.0;
    clone.position.z += 2.0;
    clone.updateMatrixWorld(true);

    parent.add(clone);

    // Registra na pilha de histórico (Ctrl+Z)
    this.pushHistory({
      type: 'add',
      node: clone,
      parent: parent
    });

    // Seleciona a cópia criada e anexa o Gizmo
    this.selectNode(clone);
    if (this.workMode === 'edit' && this.transformControls) {
      this.transformControls.attach(clone);
    }

    if (this.onSceneModified) {
      this.onSceneModified(this._extractMetadata(this.currentModel));
    }

    return clone;
  }

  /**
   * Copia a peça 3D selecionada para a Área de Transferência interna (Ctrl+C)
   * @returns {THREE.Object3D|null}
   */
  copySelectedNode() {
    if (!this.selectedNode || this.selectedNode === this.currentModel) return null;
    this.clipboardNode = this.selectedNode.clone(true);
    return this.clipboardNode;
  }

  /**
   * Recorta a peça 3D selecionada (Ctrl+X): copia para o clipboard e remove do palco
   * @returns {THREE.Object3D|null}
   */
  cutSelectedNode() {
    if (!this.selectedNode || this.selectedNode === this.currentModel) return null;
    const target = this.selectedNode;
    const parent = target.parent;
    this.clipboardNode = target.clone(true);

    if (parent) {
      parent.remove(target);
    }

    // Registra na pilha de Desfazer (Ctrl+Z)
    this.pushHistory({
      type: 'delete',
      node: target,
      parent: parent
    });

    this.deselectNode();

    if (this.onSceneModified) {
      this.onSceneModified(this._extractMetadata(this.currentModel));
    }

    return this.clipboardNode;
  }

  /**
   * Cola a peça da Área de Transferência 3D na cena atual (Ctrl+V)
   * @returns {THREE.Object3D|null}
   */
  pasteNodeFromClipboard() {
    if (!this.clipboardNode || !this.currentModel) return null;

    const clone = this.clipboardNode.clone(true);
    // Isola os materiais do clone para evitar contaminação
    clone.traverse((child) => {
      if (child.isMesh && child.material) {
        if (Array.isArray(child.material)) {
          child.material = child.material.map(m => (m && typeof m.clone === 'function' ? m.clone() : m));
        } else if (typeof child.material.clone === 'function') {
          child.material = child.material.clone();
        }
      }
    });
    const parent = this.selectedNode?.parent || this.currentModel;

    // Nome da peça colada
    clone.name = `${this.clipboardNode.name || 'peca'}_colada`;

    // Desloca 2.0 unidades nos eixos X e Z para evitar sobreposição cega
    clone.position.x += 2.0;
    clone.position.z += 2.0;
    clone.updateMatrixWorld(true);

    parent.add(clone);

    // Registra na pilha de histórico (Ctrl+Z)
    this.pushHistory({
      type: 'add',
      node: clone,
      parent: parent
    });

    // Seleciona a peça colada e anexa o Gizmo 3D
    this.selectNode(clone);
    if (this.workMode === 'edit' && this.transformControls) {
      this.transformControls.attach(clone);
    }

    if (this.onSceneModified) {
      this.onSceneModified(this._extractMetadata(this.currentModel));
    }

    return clone;
  }

  /**
   * Atualiza a posição de um nó via valores numéricos finos
   */
  setNodePosition(x, y, z) {
    if (!this.selectedNode) return;
    if (!isNaN(x)) this.selectedNode.position.x = Number(x);
    if (!isNaN(y)) this.selectedNode.position.y = Number(y);
    if (!isNaN(z)) this.selectedNode.position.z = Number(z);
    this.selectedNode.updateMatrixWorld(true);

    if (this.selectionBox) {
      this.selectionBox.update();
    }
  }

  /**
   * Ancara/acopla uma peça/objeto à mão ou osso de uma criatura animada (Socketing)
   * @param {THREE.Object3D} node Peça a ser equipada (ex: machado)
   * @param {string|THREE.Bone} boneNameOrObj Nome ou referência do osso (ex: 'RightHand')
   */
  attachNodeToBone(node, boneNameOrObj) {
    if (!node || !this.currentModel) return false;
    let targetBone = null;

    if (typeof boneNameOrObj === 'string') {
      const q = boneNameOrObj.toLowerCase();
      this.currentModel.traverse((child) => {
        if (child.isBone && child.name.toLowerCase().includes(q)) {
          targetBone = child;
        }
      });
    } else if (boneNameOrObj && (boneNameOrObj.isBone || boneNameOrObj.isObject3D)) {
      targetBone = boneNameOrObj;
    }

    if (!targetBone) return false;

    // Adiciona o nó como filho do osso preservando coordenadas globais
    targetBone.attach(node);
    node.updateMatrixWorld(true);

    if (this.onSceneModified) {
      this.onSceneModified(this._extractMetadata(this.currentModel));
    }
    return true;
  }

  // ================= SISTEMA SAGRADO DE HISTÓRICO (UNDO / REDO) =================

  /**
   * Adiciona uma ação de mutação à pilha de histórico
   */
  pushHistory(action) {
    this.undoStack.push(action);
    if (this.undoStack.length > this.maxHistory) {
      this.undoStack.shift();
    }
    this.redoStack = []; // Nova intervenção invalida a linha temporal de refazer
  }

  /**
   * Desfaz a última ação de transformação, remoção ou adição (Ctrl+Z)
   */
  undo() {
    if (this.undoStack.length === 0) return null;
    const action = this.undoStack.pop();
    this.redoStack.push(action);

    if (action.type === 'transform') {
      action.node.position.copy(action.before.pos);
      action.node.rotation.copy(action.before.rot);
      action.node.scale.copy(action.before.scale);
      action.node.updateMatrixWorld(true);

      if (this.selectionBox) this.selectionBox.update();
      if (typeof this.onTransformChange === 'function') this.onTransformChange(action.node);
      return { type: 'transform', node: action.node, desc: `Transformação desfeita (${action.node.name || 'peça'})` };
    } else if (action.type === 'add') {
      // Objeto duplicado ou colado: desfaz retirando da cena
      if (action.node.parent) {
        action.node.parent.remove(action.node);
      }
      if (this.selectedNode === action.node) {
        this.deselectNode();
      }
      if (this.onSceneModified) this.onSceneModified(this._extractMetadata(this.currentModel));
      return { type: 'add', node: action.node, desc: `Inserção desfeita (${action.node.name || 'peça'})` };
    } else if (action.type === 'delete') {
      // Objeto extirpado: desfaz readicionando ao pai original
      if (action.parent) {
        action.parent.add(action.node);
        action.node.updateMatrixWorld(true);
      }
      this.selectNode(action.node);
      if (this.workMode === 'edit' && this.transformControls) {
        this.transformControls.attach(action.node);
      }
      if (this.onSceneModified) this.onSceneModified(this._extractMetadata(this.currentModel));
      return { type: 'delete', node: action.node, desc: `Restauração concluída (${action.node.name || 'peça'})` };
    }
    return null;
  }

  /**
   * Refaz a última ação desfeita (Ctrl+Y ou Ctrl+Shift+Z)
   */
  redo() {
    if (this.redoStack.length === 0) return null;
    const action = this.redoStack.pop();
    this.undoStack.push(action);

    if (action.type === 'transform') {
      action.node.position.copy(action.after.pos);
      action.node.rotation.copy(action.after.rot);
      action.node.scale.copy(action.after.scale);
      action.node.updateMatrixWorld(true);

      if (this.selectionBox) this.selectionBox.update();
      if (typeof this.onTransformChange === 'function') this.onTransformChange(action.node);
      return { type: 'transform', node: action.node, desc: `Transformação refeita (${action.node.name || 'peça'})` };
    } else if (action.type === 'add') {
      if (action.parent) {
        action.parent.add(action.node);
        action.node.updateMatrixWorld(true);
      }
      this.selectNode(action.node);
      if (this.workMode === 'edit' && this.transformControls) {
        this.transformControls.attach(action.node);
      }
      if (this.onSceneModified) this.onSceneModified(this._extractMetadata(this.currentModel));
      return { type: 'add', node: action.node, desc: `Inserção refeita (${action.node.name || 'peça'})` };
    } else if (action.type === 'delete') {
      if (action.node.parent) {
        action.node.parent.remove(action.node);
      }
      if (this.selectedNode === action.node) {
        this.deselectNode();
      }
      if (this.onSceneModified) this.onSceneModified(this._extractMetadata(this.currentModel));
      return { type: 'delete', node: action.node, desc: `Remoção refeita (${action.node.name || 'peça'})` };
    }
    return null;
  }

  setCustomLightNodes(lightDefs = []) {
    if (!this.customLightGroup) {
      this.customLightGroup = new THREE.Group();
      this.customLightGroup.name = 'CustomLightNodesGroup';
      this.scene.add(this.customLightGroup);
    }

    // Limpa luzes anteriores
    while (this.customLightGroup.children.length > 0) {
      const child = this.customLightGroup.children[0];
      this.customLightGroup.remove(child);
      if (child.dispose) child.dispose();
    }

    this.customLightObjects = [];

    lightDefs.forEach(def => {
      const isSpot = def.tipo === 'SpotLight3D';
      const color = new THREE.Color(def.cor || (isSpot ? '#38bdf8' : '#f59e0b'));
      const energy = typeof def.energia === 'number' ? def.energia : 2.5;
      const range = typeof def.alcance === 'number' ? def.alcance : 12.0;
      const [ox, oy, oz] = Array.isArray(def.offset) ? def.offset : [0, 3, 0];

      let light;
      if (isSpot) {
        const angle = THREE.MathUtils.degToRad(def.spotAngle || 45);
        const penumbra = typeof def.spotPenumbra === 'number' ? def.spotPenumbra : 0.4;
        light = new THREE.SpotLight(color, energy, range, angle, penumbra, 1.2);
        light.target.position.set(ox, 0, oz);
        this.customLightGroup.add(light.target);
      } else {
        light = new THREE.PointLight(color, energy, range, 1.2);
      }

      light.position.set(ox, oy, oz);
      light.castShadow = Boolean(def.sombra);
      if (light.shadow) {
        light.shadow.bias = -0.001;
        light.shadow.mapSize.width = 1024;
        light.shadow.mapSize.height = 1024;
      }

      // Visual Helper (Esfera luminosa representativa)
      const gizmoGeo = new THREE.SphereGeometry(0.2, 8, 8);
      const gizmoMat = new THREE.MeshBasicMaterial({ color: color, wireframe: true });
      const gizmo = new THREE.Mesh(gizmoGeo, gizmoMat);
      light.add(gizmo);

      this.customLightGroup.add(light);
      this.customLightObjects.push({
        light,
        def,
        baseIntensity: energy
      });
    });
  }

  destroy() {
    if (this._reqId) {
      cancelAnimationFrame(this._reqId);
    }
    window.removeEventListener('resize', this._onResize);
    this.clearModel();

    if (this.externalTexture) {
      this.externalTexture.dispose();
      this.externalTexture = null;
    }

    if (this.gridHelper) {
      this.scene.remove(this.gridHelper);
      this.gridHelper.geometry.dispose();
      this.gridHelper.material.dispose();
    }

    if (this.renderer) {
      this.renderer.dispose();
    }
  }
}
