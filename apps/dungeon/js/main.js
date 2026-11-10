/**
 * DUNGEON VOID · RUNTIME PURIFICADO, CALIBRADO & PÓS-PROCESSAMENTO PCD (F5 GODOT)
 * 
 * O Arquiteto do Vazio · Pureza Operacional & Execução 3D de Alta Fidelidade
 * Motor de execução com iluminação PBR gótica calibrada, projeção isométrica 2:1,
 * normalização métrica canônica de bones do Ato II (conversão de 200cm para 4.0u)
 * e Efeito de Pós-Processamento PCD (Nuvem de Pontos Espectral / Lidar Scan).
 * 
 * Toda a montagem e edição de nós pertence ao estúdio soberano BONE (FBX Forge).
 */

import { ProceduralActGenerator } from './ProceduralActGenerator.js';
import { SoundFXEngine } from './engine/SoundFXEngine.js';
import { DungeonStorage } from './core/DungeonStorage.js';
import { CharacterRegistry } from './core/CharacterRegistry.js';

const TILE_SIZE = 4.0;
const GRID_SIZE = 24;

export class DungeonRuntime {
  constructor() {
    this.container = document.getElementById('canvas-container');
    if (!this.container) {
      const el = document.createElement('div');
      el.id = 'canvas-container';
      el.style.position = 'fixed';
      el.style.inset = '0';
      el.style.zIndex = '0';
      el.style.overflow = 'hidden';
      (document.body || document.documentElement).appendChild(el);
      this.container = el;
    }

    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.controls = null;
    this.gltfLoader = new THREE.GLTFLoader();

    this.currentStratumId = 'estrato_1_cripta';
    this.mapGroup = new THREE.Group();
    this.mapGroup.name = 'DungeonMapRoot';

    this.dynamicLights = [];
    this.meshCache = new Map();
    this.terrainGrid = null;

    // Sistema de Pós-Processamento PCD (Nuvem de Pontos / Point Cloud Lidar)
    this.isPcdPostEnabled = false;
    this.postRenderTarget = null;
    this.postScene = null;
    this.postCamera = null;
    this.pcdMaterial = null;
    this.postQuad = null;

    // Avatar do Jogador (Player Hero - Padrão CharacterBody3D Godot)
    this.player = {
      root: null,
      mesh: null,
      visualModel: null,
      light: null,
      cameraRig: null,
      collision: null,
      mixer: null,
      actions: {},
      currentAction: null,
      x: 12,
      z: 12,
      targetX: 12,
      targetZ: 12,
      speed: 0.052
    };
    this.lastFrameTime = performance.now();

    this.keysPressed = {};
    this.isCameraFollow = true;
    this.incursionStarted = false;
    this.cameraTween = null;
    this.isGamePaused = false;

    // Motor de Síntese de Efeitos Sonoros Nativos (Web Audio API)
    this.soundFX = new SoundFXEngine();

    // Catálogo Soberano e Gestor de Personagens / Monstros (CharacterRegistry)
    this.CharacterRegistry = CharacterRegistry;
    this.heroArchetype = 'sobrevivente'; // Início humilde: 'sobrevivente' -> 'cavaleiro_negro' | 'dr_peste' | 'profanador'
    this.selectedAscensionClass = null;
    this.isAscensionPortalReady = false;
    this.damageReduction = 0;

    // Pool de Assets de Monstros Pré-Carregados (Zero Stutter / Pre-Warming em GPU)
    this.monsterAssetPool = {
      baseModel: null,
      atlasTexture: null,
      clips: {},
      isReady: false
    };

    // Projéteis Arcanos, Raios e Partículas Three.js
    this.magicProjectiles = [];
    this.arcaneRays = [];
    this.magicParticles = [];
    this.dashGhosts = [];
    this.runicPortals = [];
    this.dashState = {
      active: false,
      timer: 0,
      duration: 0.18,
      speedMultiplier: 4.8,
      dirX: 0,
      dirZ: 0,
      cooldown: 0,
      maxCooldown: 0.65,
      ghostTimer: 0
    };
    this.whirlwindState = {
      active: false,
      timer: 0,
      duration: 0.35,
      rotationSpeed: Math.PI * 14.0
    };

    // Altar de Refino de Corpos (Torus 4x4)
    this.altarState = {
      corpos: 0,
      essencia: 0,
      emRefino: false,
      tempoRefino: 0,
      totalSacrificados: 0
    };
    this.altarSprite = null;
    this.altarCanvas = null;
    this.altarCtx = null;
    this.altarTexture = null;
    this.altarPosition = null;
    this.altarLight = null;
    this.altarColliderMesh = null;
    this.altarShaderDisc = null;

    // Shaders TSL/GLSL & Visualização de Colisores Físicos Godot 4 (Painel Debug recolhível, oculto por padrão)
    this.showDebugColliders = false;
    this.showAttackRangeRing = false;
    this.shaderUniforms = {
      uTime: { value: 0.0 },
      uRefining: { value: 0.0 }
    };

    // Sistema de Combate Automático por Aproximação & Bestiário (monstro_01)
    this.monsters = [];
    this.cadaveresNoChao = [];
    this.playerCorposBag = 0;
    this.playerHp = 100;
    this.playerMaxHp = 100;
    // Sistema de Almas e Vidas do Abismo (Inicia com 3 Vidas, Expansível via Milestones Lendários)
    this.playerLives = 3;
    this.playerMaxLives = 3;

    this.combatStats = {
      autoAttack: true,
      strikeTier: 1,
      strikeTierName: 'Tier I: Corte',
      damage: 28,
      attackRange: 2.95,
      attackRate: 0.80,
      cooldown: 0,
      vampirism: 0,
      pickupRadius: 2.45,
      attackAnimTimer: 0,
      slashFadeTimer: 0,
      shockwaveTimer: 0
    };

    // Contabilidade de Massacre, Pontuação & Limiar Perlin Calibrado (Estrato I -> Estrato II)
    this.scoreState = {
      totalKills: 0,
      score: 0,
      targetPerlinScore: 750,
      perlinGenerationsCount: 0,
      lastPerlinSeed: 666420,
      isGeneratingPerlinMap: false,
      combo: 1,
      comboTimer: 0
    };

    // Economia Visceral Calibrada (Ciclo: Cadáveres -> Talho no Altar -> Carne, Ossos & Essência -> Milestones)
    this.economy = {
      carne: 0,
      ossos: 0,
      essencia: 0
    };

    // Ficha GURPS de Atributos, Armadura & Equipamento
    const heroDef = CharacterRegistry.heroes[this.heroArchetype] || CharacterRegistry.heroes.sobrevivente;
    this.rpgStats = {
      forca: heroDef.rpgAttributes?.forca || 10,
      destreza: heroDef.rpgAttributes?.destreza || 10,
      vitalidade: heroDef.rpgAttributes?.vitalidade || 10,
      armadura: heroDef.rpgAttributes?.armadura || 0.05
    };
    this.damageReduction = this.rpgStats.armadura;

    // Recurso Universal: Burst (Ímpeto / Vigor Especial do Vazio)
    this.burstState = {
      current: 100,
      max: 100,
      regenRate: 8.5,
      specialCost: heroDef.specialSkillCost || 30
    };

    this.equippedGear = {
      weapon: null,
      armor: null
    };

    this.inventory = [];
    this.selectedInventoryIndex = -1;
    this.activeDockTab = 'character';

    this.chests = [];
    this.currentChambers = [];
    this.lastChamberId = null;
    this.nearbyChest = null;

    this.currentLootItem = null;
    this.selectedBlessing = null;

    this.milestones = JSON.parse(JSON.stringify(CharacterRegistry.heroes[this.heroArchetype].milestones));

    // Sistema de Ondas Infinitas de Inimigos (escala até atingir a meta de pontuação Perlin)
    this.waveState = {
      currentWave: 1,
      maxWaves: 999,
      monstersAlive: 0,
      totalKilledInWave: 0,
      isSpawningWave: false,
      stratumCleared: false
    };

    this.init();
  }

  updateLoadingScreen(pct, statusText) {
    const bar = document.getElementById('loadingBarFill');
    const txt = document.getElementById('loadingStatusText');
    if (bar) bar.style.width = `${Math.min(100, Math.max(5, pct))}%`;
    if (txt && statusText) txt.textContent = statusText;
  }

  showLoadingScreen(initialPct = 10, initialText = 'Transmutando Estrato do Vazio...') {
    const overlay = document.getElementById('dungeonLoadingOverlay');
    const btnStart = document.getElementById('btnStartIncursion');
    if (overlay) {
      overlay.classList.remove('fade-out');
    }
    if (btnStart) {
      btnStart.classList.add('hidden');
    }
    this.updateLoadingScreen(initialPct, initialText);
  }

  async getCharacterAtlasTexture() {
    if (this._characterAtlasTexture) {
      return this._characterAtlasTexture;
    }
    const texLoader = new THREE.TextureLoader();
    this._characterAtlasTexture = await new Promise((resolve) => {
      texLoader.load(
        './assets/characters/textures/WBA_GradientAtlas_Halloween_v1.webp',
        (tex) => {
          if (typeof THREE.sRGBEncoding !== 'undefined') tex.encoding = THREE.sRGBEncoding;
          resolve(tex);
        },
        undefined,
        () => {
          texLoader.load('./assets/characters/textures/WBA_GradientAtlas_Halloween_v1.png', (tex) => {
            if (typeof THREE.sRGBEncoding !== 'undefined') tex.encoding = THREE.sRGBEncoding;
            resolve(tex);
          });
        }
      );
    });
    return this._characterAtlasTexture;
  }

  _deepDisposeObject(obj) {
    if (!obj) return;
    obj.traverse((node) => {
      // 1. Geometria: não descarta geometrias compartilhadas de partículas ou fantasmas
      if (node.geometry) {
        if (node.geometry !== this._sharedParticleGeo && node.geometry !== this._sharedDashGhostGeo) {
          node.geometry.dispose();
        }
      }
      // 2. Materiais e Texturas
      if (node.material) {
        const mats = Array.isArray(node.material) ? node.material : [node.material];
        mats.forEach((m) => {
          // PROTEÇÃO DO VAZIO: Nunca descarta materiais compartilhados do Pool Bestiário ou Cadáveres!
          const isSharedPoolMat = (
            m === this.monsterAssetPool?.sharedMaterial ||
            m === this.monsterAssetPool?.sharedEliteMaterial ||
            m === this._sharedCadaverMaterial
          );
          if (isSharedPoolMat) return;

          // Nunca descarta a textura atlas mestra dos personagens nem o token de cadáver
          if (m.map && m.map !== this._characterAtlasTexture && m.map !== this._sharedCadaverTexture) {
            m.map.dispose();
          }
          if (m.lightMap) m.lightMap.dispose();
          if (m.normalMap) m.normalMap.dispose();
          if (m.emissiveMap) m.emissiveMap.dispose();
          m.dispose();
        });
      }
    });
  }

  hideLoadingScreen() {
    this.updateLoadingScreen(100, 'Cripta Consagrada. Clique em INICIAR INCURSÃO para mergulhar ao Player.');
    const btnStart = document.getElementById('btnStartIncursion');
    if (btnStart) {
      btnStart.classList.remove('hidden');
    } else {
      this.startIncursion();
    }
  }

  startIncursion() {
    if (this.incursionStarted) return;
    this.incursionStarted = true;

    const overlay = document.getElementById('dungeonLoadingOverlay');
    if (overlay) {
      overlay.classList.add('fade-out');
    }

    // Dispara Tween de Câmera Three.js (estilo Void Tower App) aproximando bem perto do Player Hero
    this.tweenCameraToPlayer({ targetZoom: 3.15, durationMs: 1350 });
  }

  /**
   * Tween suave de câmera 3D inspirado no Void Tower App (ThreeMapEngine.tweenCamera3D).
   * Interpola zoom ortográfico e alvo (controls.target + camera.position) com easeInOutCubic
   * preservando rigorosamente a projeção isométrica sagrada 2:1.
   */
  tweenCamera3D({ targetX, targetZ, targetZoom = 3.15, durationMs = 1350 } = {}) {
    if (!this.camera) return;

    const currentTargetX = this.controls ? this.controls.target.x : 0;
    const currentTargetZ = this.controls ? this.controls.target.z : 0;

    this.cameraTween = {
      active: true,
      startTimeMs: performance.now(),
      durationMs: Math.max(120, durationMs),
      startX: currentTargetX,
      startZ: currentTargetZ,
      endX: Number.isFinite(targetX) ? targetX : currentTargetX,
      endZ: Number.isFinite(targetZ) ? targetZ : currentTargetZ,
      startZoom: this.camera.zoom || 0.72,
      endZoom: Math.max(0.35, Math.min(5.0, targetZoom))
    };
  }

  tweenCameraToPlayer({ targetZoom = 3.15, durationMs = 1350 } = {}) {
    const px = this.player ? (this.player.x - GRID_SIZE / 2) * TILE_SIZE : 0;
    const pz = this.player ? (this.player.z - GRID_SIZE / 2) * TILE_SIZE : 0;
    this.tweenCamera3D({
      targetX: px,
      targetZ: pz,
      targetZoom,
      durationMs
    });
  }

  _updateCameraTween() {
    const tw = this.cameraTween;
    if (!tw || !tw.active || !this.camera) return;

    const elapsedMs = Math.max(0, performance.now() - tw.startTimeMs);
    const rawT = Math.min(1, elapsedMs / tw.durationMs);
    // EaseInOutCubic idêntico ao Void Tower App (ThreeMapEngine._updateCameraTween3D)
    const t = rawT < 0.5
      ? 4 * rawT * rawT * rawT
      : 1 - Math.pow(-2 * rawT + 2, 3) / 2;

    // Atualiza destino dinamicamente caso o Player se mova durante o tween
    if (this.player) {
      tw.endX = (this.player.x - GRID_SIZE / 2) * TILE_SIZE;
      tw.endZ = (this.player.z - GRID_SIZE / 2) * TILE_SIZE;
    }

    const curX = tw.startX + (tw.endX - tw.startX) * t;
    const curZ = tw.startZ + (tw.endZ - tw.startZ) * t;
    const curZoom = tw.startZoom + (tw.endZoom - tw.startZoom) * t;

    this.camera.zoom = curZoom;
    this.camera.updateProjectionMatrix();

    const dist = 320;
    this.camera.position.set(curX + dist, dist * Math.SQRT2, curZ + dist);
    this.camera.lookAt(curX, 0, curZ);

    if (this.controls) {
      this.controls.target.set(curX, 0, curZ);
    }

    if (rawT >= 1) {
      tw.active = false;
    }
  }

  async init() {
    this.updateLoadingScreen(12, 'Inicializando motor Three.js & DexieDB...');
    this.DungeonStorage = DungeonStorage;
    await DungeonStorage.init();
    this.initThree();
    this.initLighting();
    this.updateLoadingScreen(32, 'Pré-carregando Bestiário do Vazio (Zero Stutter)...');
    await this.initMonsterAssetPool();
    this.updateLoadingScreen(52, 'Despertando Sobrevivente do Vazio...');
    this.initPlayer();
    this.initPostProcessing();
    this.setupEvents();
    this.recalculateDerivedStats();
    this.renderMilestonesUI();
    this.updateCharacterSheetUI();
    this.renderInventoryUI();
    this.updateCombatHUD();
    this.animate();

    const safetyTimer = setTimeout(() => this.hideLoadingScreen(), 4500);
    try {
      this.updateLoadingScreen(72, 'Forjando malhas góticas e Altar Torus 4x4...');
      await this.loadStratum(this.currentStratumId);
    } finally {
      clearTimeout(safetyTimer);
      this.hideLoadingScreen();
    }
  }

  initThree() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x050508);
    // Névoa linear suave nas bordas do abismo (não bloqueia a câmara central)
    this.scene.fog = new THREE.Fog(0x050508, 480, 1200);

    this.scene.add(this.mapGroup);

    // Câmera Isométrica Ortográfica 2:1 calibrada
    const aspect = window.innerWidth / window.innerHeight;
    const d = 75; // Zoom equilibrado para visibilidade detalhada do cenário
    this.camera = new THREE.OrthographicCamera(-d * aspect, d * aspect, d, -d, 1, 3000);
    this.resetCamera();

    // Renderizador WebGL Calibrado
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.2;

    this.container.appendChild(this.renderer.domElement);

    // Controles de Órbita Suaves
    if (typeof THREE.OrbitControls !== 'undefined') {
      this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
      this.controls.enableDamping = true;
      this.controls.dampingFactor = 0.08;
      this.controls.screenSpacePanning = true;
      this.controls.mouseButtons = {
        LEFT: null,
        MIDDLE: THREE.MOUSE.DOLLY,
        RIGHT: THREE.MOUSE.ROTATE
      };
      this.controls.target.set(0, 0, 0);
    }
  }

  initPostProcessing() {
    const width = window.innerWidth;
    const height = window.innerHeight;

    // RenderTarget para capturar a cena 3D bruta
    this.postRenderTarget = new THREE.WebGLRenderTarget(width, height, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      depthBuffer: true
    });

    // Cena e Câmera 2D ortográfica para o Quad de Tela Cheia
    this.postScene = new THREE.Scene();
    this.postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    // Shader Material de Nuvem de Pontos PCD (Inspirado em webgl_loader_pcd)
    this.pcdMaterial = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: null },
        resolution: { value: new THREE.Vector2(width, height) },
        pointSize: { value: 3.5 },
        time: { value: 0 }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform vec2 resolution;
        uniform float pointSize;
        uniform float time;
        varying vec2 vUv;

        void main() {
          vec2 coord = vUv * resolution;
          vec2 gridCoord = floor(coord / pointSize) * pointSize + (pointSize * 0.5);
          vec2 gridUv = gridCoord / resolution;

          vec4 sceneColor = texture2D(tDiffuse, gridUv);

          // Distância radial até o centro da célula de ponto PCD
          vec2 delta = coord - gridCoord;
          float dist = length(delta);
          float baseRadius = pointSize * 0.44;

          // Luminância da cena
          float luma = dot(sceneColor.rgb, vec3(0.299, 0.587, 0.114));

          // Se a área for breu puro, mantém o fundo abissal escuro
          if (luma < 0.035) {
            gl_FragColor = vec4(0.02, 0.02, 0.035, 1.0);
            return;
          }

          // Pontos mais iluminados têm raio maior e intensidade vibrante
          float activeRadius = baseRadius * clamp(pow(luma, 0.6) * 1.15 + 0.25, 0.35, 1.0);
          float alpha = smoothstep(activeRadius, activeRadius - 1.1, dist);

          // Tonalidade espectral PCD viva (estilo Zaghetto / Lidar scan)
          vec3 pcdColor = sceneColor.rgb;
          
          // Pulsação espectral rúnica sutil
          float pulse = sin(gridCoord.y * 0.4 + time * 2.5) * 0.06;
          pcdColor += pulse * vec3(0.12, 0.08, 0.25);

          // Fundo escuro do Vazio
          vec3 bgColor = vec3(0.02, 0.02, 0.035);
          vec3 finalRgb = mix(bgColor, pcdColor * 1.3, alpha);

          gl_FragColor = vec4(finalRgb, 1.0);
        }
      `
    });

    const quadGeo = new THREE.PlaneGeometry(2, 2);
    this.postQuad = new THREE.Mesh(quadGeo, this.pcdMaterial);
    this.postScene.add(this.postQuad);
  }

  togglePCD(forceState) {
    if (typeof forceState === 'boolean') {
      this.isPcdPostEnabled = forceState;
    } else {
      this.isPcdPostEnabled = !this.isPcdPostEnabled;
    }

    const btn = document.getElementById('btnTogglePCD');
    if (btn) {
      btn.textContent = this.isPcdPostEnabled ? '✨ Pós PCD: ON' : '✨ Pós PCD: OFF';
      btn.classList.toggle('active-pcd', this.isPcdPostEnabled);
    }

    console.log(`🔮 [DungeonRuntime] Efeito de Pós-Processamento PCD: ${this.isPcdPostEnabled ? 'ATIVADO' : 'DESATIVADO'}`);
  }

  resetCamera() {
    // Alinha rigorosamente na Projeção Isométrica Sagrada 2:1
    const dist = 320;
    const targetX = this.player ? (this.player.x - GRID_SIZE / 2) * TILE_SIZE : 0;
    const targetZ = this.player ? (this.player.z - GRID_SIZE / 2) * TILE_SIZE : 0;

    if (!this.incursionStarted) {
      // Vista panorâmica inicial da Cripta antes de clicar em INICIAR INCURSÃO
      this.camera.zoom = 0.72;
      this.camera.updateProjectionMatrix();
      this.camera.position.set(dist, dist * Math.SQRT2, dist);
      this.camera.lookAt(0, 0, 0);
      if (this.controls) {
        this.controls.target.set(0, 0, 0);
      }
      return;
    }

    // Se já em incursão, faz tween suave até próximo ao Player (como no Void Tower App)
    this.tweenCameraToPlayer({ targetZoom: 3.15, durationMs: 950 });
  }

  initLighting() {
    // 1. Luz Ambiente Gótica (Cripta de Dark Fantasy rica e contrastada)
    const ambientLight = new THREE.AmbientLight(0x23293a, 1.35);
    ambientLight.name = 'AmbientLight_Void';
    this.scene.add(ambientLight);

    // 2. Luz Direcional Luar Superior (Sombra Isométrica Principal)
    const moonLight = new THREE.DirectionalLight(0xdbeafe, 1.8);
    moonLight.name = 'DirectionalLight_Moon';
    moonLight.position.set(160, 320, 160);
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.width = 1024;
    moonLight.shadow.mapSize.height = 1024;
    moonLight.shadow.camera.near = 10;
    moonLight.shadow.camera.far = 1000;
    const shadowD = 120;
    moonLight.shadow.camera.left = -shadowD;
    moonLight.shadow.camera.right = shadowD;
    moonLight.shadow.camera.top = shadowD;
    moonLight.shadow.camera.bottom = -shadowD;
    moonLight.shadow.bias = -0.0005;
    this.scene.add(moonLight);
  }

  initPlayer() {
    const playerGroup = new THREE.Group();
    playerGroup.name = 'PlayerCharacterBody3D';

    // 1. Placeholder Provisório imediato
    const placeholderGroup = new THREE.Group();
    placeholderGroup.name = 'PlaceholderAvatar';

    const bodyGeo = new THREE.CylinderGeometry(0.45, 0.55, 2.2, 16);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x9333ea,
      roughness: 0.35,
      metalness: 0.2,
      emissive: 0x581c87,
      emissiveIntensity: 0.4
    });
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    bodyMesh.position.y = 1.1;
    bodyMesh.castShadow = true;
    placeholderGroup.add(bodyMesh);

    const headGeo = new THREE.SphereGeometry(0.38, 16, 16);
    const headMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.4 });
    const headMesh = new THREE.Mesh(headGeo, headMat);
    headMesh.position.y = 2.35;
    headMesh.castShadow = true;
    placeholderGroup.add(headMesh);

    playerGroup.add(placeholderGroup);
    this.player.visualModel = placeholderGroup;

    // 2. Colisor Rúnico (CollisionShape3D Canônico Godot 4)
    const colGeo = (typeof THREE.CapsuleGeometry === 'function')
      ? new THREE.CapsuleGeometry(0.6, 0.6, 6, 14)
      : new THREE.CylinderGeometry(0.6, 0.6, 1.8, 14, 2);
    const colMat = new THREE.MeshBasicMaterial({
      color: 0xa3e635,
      wireframe: true,
      transparent: true,
      opacity: 0.78
    });
    const colMesh = new THREE.Mesh(colGeo, colMat);
    colMesh.name = 'CollisionShape3D';
    colMesh.position.y = 1.1;
    colMesh.visible = this.showDebugColliders;
    playerGroup.add(colMesh);
    this.player.collision = colMesh;

    // 2.5 Anel de Perímetro de Auto-Attack (Debug) & Arco de Corte Visceral (SlashArc3D)
    const ringGeo = new THREE.RingGeometry(this.combatStats.attackRange - 0.08, this.combatStats.attackRange, 36);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.55,
      depthWrite: false
    });
    const rangeRing = new THREE.Mesh(ringGeo, ringMat);
    rangeRing.rotation.x = -Math.PI / 2;
    rangeRing.position.y = 0.05;
    rangeRing.visible = this.showAttackRangeRing;
    playerGroup.add(rangeRing);
    this.player.rangeRing = rangeRing;

    const slashGeo = new THREE.RingGeometry(1.1, this.combatStats.attackRange, 24, 1, -Math.PI * 0.42, Math.PI * 0.84);
    const slashMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.0,
      depthWrite: false
    });
    const slashArc = new THREE.Mesh(slashGeo, slashMat);
    slashArc.rotation.x = -Math.PI / 2;
    slashArc.position.y = 1.05;
    slashArc.visible = false;
    playerGroup.add(slashArc);
    this.player.slashArc = slashArc;

    // Anel de Onda de Choque Evoluída (Tiers II, III e IV)
    const shockGeo = new THREE.RingGeometry(0.6, 1.4, 36);
    const shockMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.0,
      depthWrite: false
    });
    const shockwaveRing = new THREE.Mesh(shockGeo, shockMat);
    shockwaveRing.rotation.x = -Math.PI / 2;
    shockwaveRing.position.y = 0.25;
    shockwaveRing.visible = false;
    playerGroup.add(shockwaveRing);
    this.player.shockwaveRing = shockwaveRing;

    // Anel de Rodopio Whirlwind 360° (Cavaleiro Negro)
    const whirlwindGeo = new THREE.RingGeometry(0.8, 3.8, 36);
    const whirlwindMat = new THREE.MeshBasicMaterial({
      color: 0xdc2626,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const whirlwindRing = new THREE.Mesh(whirlwindGeo, whirlwindMat);
    whirlwindRing.rotation.x = -Math.PI / 2;
    whirlwindRing.position.y = 0.45;
    whirlwindRing.visible = false;
    playerGroup.add(whirlwindRing);
    this.player.whirlwindRing = whirlwindRing;

    // 3. Tocha de Luz Âmbar do Jogador
    const playerLight = new THREE.PointLight(0xf59e0b, 3.2, 22, 1.4);
    playerLight.name = 'TorchLight_Omni3D';
    playerLight.position.set(0, 2.2, 0);
    playerLight.castShadow = false;
    playerGroup.add(playerLight);
    this.player.light = playerLight;

    // 4. Câmera Rig
    const cameraRig = new THREE.Group();
    cameraRig.name = 'CameraRig_3D';
    playerGroup.add(cameraRig);
    this.player.cameraRig = cameraRig;

    this.player.root = playerGroup;
    this.player.mesh = playerGroup;
    this.scene.add(playerGroup);

    this.updatePlayerVisualPosition();

    // Carrega o modelo correspondente ao arquétipo ativo
    if (this.heroArchetype && this.heroArchetype !== 'sobrevivente') {
      this._switchHeroVisualModel(this.heroArchetype);
    } else {
      this._loadTier2Character(playerGroup, placeholderGroup);
    }
  }

  async _loadTier2Character(playerGroup, placeholderGroup) {
    if (typeof THREE.FBXLoader === 'undefined') {
      console.warn('[DungeonRuntime] FBXLoader indisponível.');
      return;
    }

    try {
      const fbxLoader = new THREE.FBXLoader();
      const atlasTexture = await this.getCharacterAtlasTexture();

      const fbxModel = await new Promise((resolve, reject) => {
        fbxLoader.load(
          './assets/characters/models/tier2_ceifador_carnical.fbx',
          resolve,
          undefined,
          reject
        );
      });

      if (!fbxModel) return;

      const box = new THREE.Box3().setFromObject(fbxModel);
      const sizeY = box.max.y - box.min.y;
      const targetHeight = 2.80;
      const scaleFactor = sizeY > 0 ? (targetHeight / sizeY) : 0.028;
      fbxModel.scale.set(scaleFactor, scaleFactor, scaleFactor);

      fbxModel.traverse((child) => {
        if (child.isMesh || child.isSkinnedMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          if (atlasTexture) {
            child.material = new THREE.MeshStandardMaterial({
              map: atlasTexture,
              roughness: 0.65,
              metalness: 0.25,
              skinning: true
            });
          }
        }
      });

      fbxModel.name = 'VisualModel_Tier2_Ceifador';
      fbxModel.position.set(0, 0, 0);

      if (this.player.mixer) {
        this.player.mixer.stopAllAction();
        this.player.mixer = null;
      }

      const mixer = new THREE.AnimationMixer(fbxModel);
      this.player.mixer = mixer;
      this.player.actions = {};

      const loadAnim = (name, path) => {
        return new Promise((resolve) => {
          fbxLoader.load(path, (animFbx) => {
            if (animFbx.animations && animFbx.animations.length > 0) {
              const clip = animFbx.animations[0];
              clip.name = name;
              const action = mixer.clipAction(clip);
              this.player.actions[name] = action;
            }
            resolve();
          }, undefined, () => resolve());
        });
      };

      await Promise.all([
        loadAnim('idle', './assets/characters/animations/anim_idle.fbx'),
        loadAnim('walk', './assets/characters/animations/anim_walk.fbx'),
        loadAnim('attack', './assets/characters/animations/anim_attack.fbx'),
        loadAnim('attack_raios', './assets/characters/animations/anim_attack_raios.fbx'),
        loadAnim('work', './assets/characters/animations/anim_work.fbx'),
        loadAnim('death', './assets/characters/animations/anim_death.fbx')
      ]);

      if (this.player.actions.attack) {
        this.player.actions.attack.setLoop(THREE.LoopOnce, 1);
        this.player.actions.attack.clampWhenFinished = true;
      }

      if (this.player.actions.attack_raios) {
        this.player.actions.attack_raios.setLoop(THREE.LoopOnce, 1);
        this.player.actions.attack_raios.clampWhenFinished = true;
      }

      if (this.player.actions.death) {
        this.player.actions.death.setLoop(THREE.LoopOnce, 1);
        this.player.actions.death.clampWhenFinished = true;
      }

      if (this.player.actions.work) {
        this.player.actions.work.setLoop(THREE.LoopRepeat);
      }

      if (this.player.actions.idle) {
        this.player.actions.idle.play();
        this.player.currentAction = this.player.actions.idle;
      }

      playerGroup.remove(placeholderGroup);
      playerGroup.add(fbxModel);
      this.player.visualModel = fbxModel;

      console.log('⚔️ [DungeonRuntime] Player Encarnado com Sucesso: Tier 2 (Ceifador Carniçal)!');
    } catch (err) {
      console.warn('⚠️ [DungeonRuntime] Falha ao carregar Tier 2 FBX:', err);
    }
  }

  async loadStratum(stratumId) {
    this.currentStratumId = stratumId;
    this.clearMap();

    const telemetryObj = document.getElementById('telemetryObjectCount');
    const telemetryLights = document.getElementById('telemetryLightsCount');

    let mapData = null;
    const localKey = `fbx_forge_map_dungeon_${stratumId}`;
    try {
      if (typeof localStorage !== 'undefined') {
        const rawLocal = localStorage.getItem(localKey);
        if (rawLocal) {
          const parsed = JSON.parse(rawLocal);
          if (parsed && Array.isArray(parsed.nodes) && parsed.nodes.length > 0) {
            mapData = parsed;
            console.log(`🗝️ [DungeonRuntime] Carregado mapa do cache BONE (${localKey}) com ${parsed.nodes.length} nós.`);
          }
        }
      }
    } catch (e) {
      console.warn('[DungeonRuntime] Falha ao ler localStorage:', e);
    }

    if (!mapData) {
      if (stratumId === 'estrato_3_catacumbas') {
        const seed = this.scoreState?.lastPerlinSeed || Math.floor(Math.random() * 999999);
        if (this.scoreState) this.scoreState.lastPerlinSeed = seed;
        mapData = ProceduralActGenerator.generateMapData({
          seed: seed,
          archetypeId: 'dungeon_catacombs',
          gridSize: 44,
          density: 'balanced'
        });
        console.log(`🏰 [DungeonRuntime] Estrato III Catacumbas Multi-Salas forjado proceduralmente (44x44, ${mapData.nodes.length} nós, 6 câmaras).`);
      } else {
        const fileMap = {
          'estrato_1_cripta': './data/maps/strata_01_crypt.json',
          'estrato_2_abatedouro': './data/maps/strata_02_slaughter.json'
        };

        const mapUrl = fileMap[stratumId] || './data/maps/strata_01_crypt.json';

        try {
          const response = await fetch(mapUrl);
          if (!response.ok) {
            throw new Error(`HTTP ${response.status} ao carregar mapa`);
          }
          mapData = await response.json();
        } catch (err) {
          console.warn('[DungeonRuntime] Falha ao carregar arquivo de mapa salvo:', err);
        }
      }
    }

    if (mapData) {
      await this.renderMapData(mapData);
    }

    if (telemetryObj) telemetryObj.textContent = this.mapGroup.children.length;
    if (telemetryLights) telemetryLights.textContent = this.dynamicLights.length;
  }

  clearMap() {
    this.dynamicLights.forEach(item => {
      if (item.light && item.light.parent) {
        item.light.parent.remove(item.light);
      }
    });
    this.dynamicLights = [];

    // Purga profunda de monstros, mixers e colisores
    this.monsters.forEach(m => {
      if (m.mixer) m.mixer.stopAllAction();
      if (m.root) {
        if (m.root.parent) m.root.parent.remove(m.root);
        this._deepDisposeObject(m.root);
      }
      if (m.colliderMesh) {
        if (m.colliderMesh.parent) m.colliderMesh.parent.remove(m.colliderMesh);
        this._deepDisposeObject(m.colliderMesh);
      }
      if (m.hpBar) {
        if (m.hpBar.parent) m.hpBar.parent.remove(m.hpBar);
        this._deepDisposeObject(m.hpBar);
      }
    });
    this.monsters = [];

    // Purga de cadáveres no solo
    this.cadaveresNoChao.forEach(cad => {
      if (cad.sprite) {
        if (cad.sprite.parent) cad.sprite.parent.remove(cad.sprite);
        this._deepDisposeObject(cad.sprite);
      }
    });
    this.cadaveresNoChao = [];

    // Purga de raios, partículas e clones fantasmas
    this.arcaneRays.forEach(r => {
      if (r.line) { this.scene.remove(r.line); this._deepDisposeObject(r.line); }
      if (r.light) this.scene.remove(r.light);
    });
    this.arcaneRays = [];

    this.magicParticles.forEach(p => {
      if (p.mesh) { this.scene.remove(p.mesh); this._deepDisposeObject(p.mesh); }
    });
    this.magicParticles = [];

    this.dashGhosts.forEach(g => {
      if (g.mesh) { this.scene.remove(g.mesh); this._deepDisposeObject(g.mesh); }
    });
    this.dashGhosts = [];

    this.runicPortals.forEach(p => {
      if (p.ring && p.ring.parent) p.ring.parent.remove(p.ring);
      if (p.geo) p.geo.dispose();
      if (p.mat) p.mat.dispose();
    });
    this.runicPortals = [];

    if (this.altarSprite) {
      this._deepDisposeObject(this.altarSprite);
      this.mapGroup.remove(this.altarSprite);
      this.altarSprite = null;
      this.altarPosition = null;
      this.altarLight = null;
    }

    this.chests = [];
    this.currentChambers = [];
    this.lastChamberId = null;
    this.nearbyChest = null;
    const badge = document.getElementById('hudChamberBadge');
    if (badge) badge.classList.add('hidden');
    const chestBanner = document.getElementById('chestPromptBanner');
    if (chestBanner) chestBanner.classList.add('hidden');

    while (this.mapGroup.children.length > 0) {
      const child = this.mapGroup.children[0];
      this.mapGroup.remove(child);
      this._deepDisposeObject(child);
    }
  }

  async renderMapData(mapData) {
    if (!mapData || !Array.isArray(mapData.nodes)) return;

    this.terrainGrid = mapData.terrainGrid || null;
    this.currentChambers = mapData.chambers || [];
    this.chests = [];
    this.lastChamberId = null;

    const gridDim = Array.isArray(mapData.terrainGrid) ? mapData.terrainGrid.length : GRID_SIZE;
    const halfGrid = (gridDim * 0.5) - 0.5;

    // 1. Pavimentação e Solo Base via InstancedMesh (1 única Draw Call)
    if (Array.isArray(mapData.terrainGrid)) {
      const validCells = [];
      for (let gx = 0; gx < mapData.terrainGrid.length; gx++) {
        const col = mapData.terrainGrid[gx];
        if (!Array.isArray(col)) continue;
        for (let gy = 0; gy < col.length; gy++) {
          const cell = col[gy];
          if (cell?.terreno === 'void') continue;
          validCells.push({ gx, gy });
        }
      }

      if (validCells.length > 0) {
        const tileGeom = new THREE.BoxGeometry(TILE_SIZE * 0.98, 0.14, TILE_SIZE * 0.98);
        const stoneMat = new THREE.MeshStandardMaterial({
          color: 0x141724,
          roughness: 0.88,
          metalness: 0.1
        });
        const instancedFloor = new THREE.InstancedMesh(tileGeom, stoneMat, validCells.length);
        instancedFloor.name = 'Camada_Terrenos_Instanced';
        instancedFloor.receiveShadow = true;

        const dummy = new THREE.Object3D();
        validCells.forEach((c, idx) => {
          const wx = (c.gx - halfGrid) * TILE_SIZE;
          const wz = (c.gy - halfGrid) * TILE_SIZE;
          dummy.position.set(wx, -0.07, wz);
          dummy.updateMatrix();
          instancedFloor.setMatrixAt(idx, dummy.matrix);
        });
        instancedFloor.instanceMatrix.needsUpdate = true;
        this.mapGroup.add(instancedFloor);
      }
    }

    // 2. Configura Ponto de Nascimento
    if (mapData.playerSpawn && Array.isArray(mapData.playerSpawn.position)) {
      const [spx, , spz] = mapData.playerSpawn.position;
      this.player.x = Math.round(spx / TILE_SIZE + halfGrid);
      this.player.z = Math.round(spz / TILE_SIZE + halfGrid);
      this.player.targetX = this.player.x;
      this.player.targetZ = this.player.z;
      this.updatePlayerVisualPosition();
    }

    // 3. Carrega cada nó do grafo do mapa com Normalização de Escala Canônica
    const totalNodes = mapData.nodes.length || 1;
    let loadedNodes = 0;
    for (const node of mapData.nodes) {
      loadedNodes++;
      if (loadedNodes % 10 === 0 || loadedNodes === totalNodes) {
        const pct = Math.round(65 + (loadedNodes / totalNodes) * 28);
        this.updateLoadingScreen(pct, `Forjando arquitetura da cripta (${loadedNodes}/${totalNodes} peças)...`);
      }
      const rawModelId = node.modelId || node.file || node.name || '';
      const baseModelId = rawModelId.replace(/\.[^/.]+$/, '').replace(/_\d+$/, '');
      const filePath = `./assets/packs/ato2_talho/interiores/${baseModelId}.glb`;

      try {
        const gltf = await this.loadGLTF(filePath);
        if (!gltf) continue;

        const clone = gltf.scene.clone(true);
        clone.name = node.instanceId || `${baseModelId}_${Date.now()}`;

        // Posicionamento 3D absoluto
        if (node.transform && Array.isArray(node.transform.position)) {
          const [px, py, pz] = node.transform.position;
          clone.position.set(px, py, pz);
        } else if (node.gridCoords) {
          const px = (node.gridCoords.col - halfGrid) * TILE_SIZE;
          const pz = (node.gridCoords.row - halfGrid) * TILE_SIZE;
          clone.position.set(px, 0, pz);
        }

        // Rotação
        if (node.transform && Array.isArray(node.transform.rotation)) {
          clone.rotation.set(node.transform.rotation[0], node.transform.rotation[1], node.transform.rotation[2]);
        }

        // Medição e Normalização Canônica de Escala:
        // Modelos brutos do kit do Ato II foram exportados em centímetros (span de 100u a 600u).
        // Se a malha exceder 20u de span, aplicamos o fator 0.02 (200cm -> 4.0u por célula).
        clone.scale.set(1, 1, 1);
        clone.updateMatrixWorld(true);

        const bbox = new THREE.Box3().setFromObject(clone);
        const spanX = bbox.max.x - bbox.min.x;
        const spanZ = bbox.max.z - bbox.min.z;
        const spanY = bbox.max.y - bbox.min.y;
        const maxHoriz = Math.max(spanX, spanZ);

        let autoScale = 1.0;
        if (maxHoriz > 20.0 || spanY > 20.0) {
          autoScale = 0.02;
        }

        const [sx, sy, sz] = (node.transform && Array.isArray(node.transform.scale))
          ? node.transform.scale
          : [1, 1, 1];

        clone.scale.set(sx * autoScale, sy * autoScale, sz * autoScale);
        clone.updateMatrixWorld(true);

        // Assentamento perfeito no solo Y=0
        const updatedBox = new THREE.Box3().setFromObject(clone);
        if (Math.abs(updatedBox.min.y) > 0.01) {
          clone.position.y -= updatedBox.min.y;
        }

        // Habilita Sombras e Materiais PBR
        clone.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
            if (child.material) {
              child.material.roughness = Math.max(child.material.roughness, 0.45);
            }
          }
        });

        this.mapGroup.add(clone);

        // Anexa Camadas de Luz Filhas
        this.attachNodeLights(clone, node, baseModelId);

        // Se for Baú ou Arca de Câmara, registra no subsistema de exploração
        if (node.instanceId && node.instanceId.startsWith('bau_')) {
          const chestName = node.instanceId === 'bau_ossario' ? 'Arca do Ossário dos Titãs'
              : node.instanceId === 'bau_santuario' ? 'Relicário Ancestral Oculto'
              : 'Cálice Alquímico da Bile';
          this.chests.push({
            id: node.instanceId,
            name: chestName,
            mesh: clone,
            opened: false,
            position: clone.position.clone()
          });
        }

        // Se for o Torus 4x4 ou Altar de Sacrifício, ancora o Contador Flutuante de Refino sobre o Tile
        if (baseModelId.includes('torus') || baseModelId.includes('altar_sacrificio')) {
          this.createAltarTileCounter(clone.position.x, clone.position.y, clone.position.z, clone);
        }

      } catch (err) {
        console.warn(`[DungeonRuntime] Erro ao carregar peça ${baseModelId}: ${err?.message || err}`);
      }
    }

    this.resetCamera();

    // Inicia a Ronda de Combate: Onda 1 (Progressão até a Onda 4)
    await this.startWave(1);

    // Se for Estrato III Catacumbas, semeia os Guardiões de Câmaras que dormem além de 26m
    if (this.currentStratumId === 'estrato_3_catacumbas') {
      setTimeout(async () => {
        // Guardiões do Ossário (Oeste)
        await this.spawnMonster(7, 21, true);
        await this.spawnMonster(9, 25, false);
        // Guardiões da Bile (Leste)
        await this.spawnMonster(35, 21, false);
        await this.spawnMonster(37, 25, true);
        // Guardião do Santuário Oculto (Sudoeste)
        await this.spawnMonster(8, 36, true);
        // Guardião da Câmara do Portal Ancestral (Sul)
        await this.spawnMonster(22, 38, true);
        console.log(`🏰 [DungeonRuntime] 6 Guardiões das Câmaras alocados no Estrato III (em suspensão dormente).`);
      }, 500);
    }
  }

  attachNodeLights(parentMesh, node, modelId) {
    let lightDefs = (Array.isArray(node.luzes) && node.luzes.length > 0) ? node.luzes : null;

    if (!lightDefs) {
      if (modelId.includes('candelabro')) {
        lightDefs = [
          { name: 'VelaCentral', tipo: 'OmniLight3D', cor: '#f59e0b', energia: 2.8, alcance: 18.0, offset: [0, 1.8, 0], sombras: false, flicker: true },
          { name: 'VelaAura', tipo: 'OmniLight3D', cor: '#ef4444', energia: 1.2, alcance: 10.0, offset: [0, 1.5, 0], sombras: false, flicker: true }
        ];
      } else if (modelId.includes('pedestal')) {
        lightDefs = [
          { name: 'PedestalFogo', tipo: 'OmniLight3D', cor: '#fb923c', energia: 2.2, alcance: 14.0, offset: [0, 1.2, 0], sombras: false, flicker: true }
        ];
      } else if (modelId.includes('torus')) {
        lightDefs = [
          { name: 'TorusAura', tipo: 'OmniLight3D', cor: '#dc2626', energia: 3.2, alcance: 20.0, offset: [0, 0.8, 0], sombras: false, flicker: true }
        ];
      }
    }

    if (!lightDefs) return;

    for (const def of lightDefs) {
      const colorHex = parseInt((def.cor || '#fbbf24').replace('#', '0x'), 16);
      const intensity = def.energia || 2.2;
      const range = def.alcance || 16.0;
      const [ox, oy, oz] = def.offset || [0, 1.5, 0];

      let light;
      if (def.tipo === 'SpotLight3D') {
        light = new THREE.SpotLight(colorHex, intensity, range, (def.spotAngle || 45) * Math.PI / 180, 0.4);
      } else {
        light = new THREE.PointLight(colorHex, intensity, range, 1.4);
      }

      light.position.set(ox, oy, oz);
      light.castShadow = false;

      parentMesh.add(light);

      if (modelId.includes('torus') && def.name === 'TorusAura') {
        this.altarLight = light;
      }

      if (def.flicker !== false) {
        this.dynamicLights.push({
          light,
          baseIntensity: intensity,
          seed: Math.random() * 1000
        });
      }
    }
  }

  createAltarTileCounter(wx, wy, wz, parentMesh) {
    this.altarPosition = new THREE.Vector3(wx, wy, wz);

    // Superfície Diegética Quadrada do Próprio Tile Vermelho do Altar 4x4 (8.0m x 8.0m)
    // Encaixa milimetricamente sobre a face superior do piso ritual sem inclinação z
    const groundCanvas = document.createElement('canvas');
    groundCanvas.width = 1024;
    groundCanvas.height = 1024;
    this.altarGroundCanvas = groundCanvas;
    this.altarGroundCtx = groundCanvas.getContext('2d');

    const groundTex = new THREE.CanvasTexture(groundCanvas);
    groundTex.minFilter = THREE.LinearFilter;
    groundTex.magFilter = THREE.LinearFilter;
    this.altarGroundTexture = groundTex;

    // Dimensão exata do bloco 4x4 (8m x 8m)
    const groundGeo = new THREE.PlaneGeometry(7.90, 7.90);
    groundGeo.rotateX(-Math.PI / 2); // 100% horizontal sobre o plano XZ do chão
    const groundMat = new THREE.MeshBasicMaterial({
      map: groundTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      side: THREE.DoubleSide
    });
    const groundTile = new THREE.Mesh(groundGeo, groundMat);
    groundTile.name = 'AltarGroundDiegeticTile';
    groundTile.renderOrder = 30;
    groundTile.position.set(wx, wy + 0.31, wz);
    groundTile.rotation.set(0, 0, 0); // Sem rotação z (elimina a rampa diagonal cortando o piso)
    this.mapGroup.add(groundTile);
    this.altarGroundDisc = groundTile;

    this.altarCanvas = groundCanvas;
    this.altarCtx = this.altarGroundCtx;
    this.altarTexture = groundTex;

    // Desativa billboards flutuantes e auras legadas
    if (this.altarSprite) {
      this.altarSprite.visible = false;
    }
    if (this.altarShaderDisc) {
      this.altarShaderDisc.visible = false;
    }

    // Colisor Cilíndrico Area3D do AltarRefinoCorpos (Torus 4x4)
    const altarColGeo = new THREE.CylinderGeometry(3.8, 3.8, 1.2, 24, 1, true);
    const altarColMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      wireframe: true,
      transparent: true,
      opacity: 0.45
    });
    const altarColMesh = new THREE.Mesh(altarColGeo, altarColMat);
    altarColMesh.name = 'AltarRefinoCorpos_CollisionShape3D';
    altarColMesh.position.set(wx, wy + 0.6, wz);
    altarColMesh.visible = this.showDebugColliders;
    this.mapGroup.add(altarColMesh);
    this.altarColliderMesh = altarColMesh;

    this.drawAltarCanvas();
    this.updateAltarHUD();
  }

  drawAltarCanvas() {
    if (!this.altarGroundCtx || !this.altarGroundCanvas) return;
    const ctx = this.altarGroundCtx;
    const w = 1024;
    const h = 1024;
    const cx = 512;
    const cy = 512;

    ctx.clearRect(0, 0, w, h);

    const isRefining = Boolean(this.altarState?.emRefino);
    const bodies = this.altarState?.corpos || 0;
    const maxBodies = 3;
    const isNear = this.isPlayerNearAltar();

    // 1. Base do Tile Vermelho (O Próprio Altar como Botão)
    const baseGrad = ctx.createLinearGradient(0, 0, w, h);
    if (isRefining) {
      baseGrad.addColorStop(0, '#581c87');
      baseGrad.addColorStop(0.5, '#7f1d1d');
      baseGrad.addColorStop(1, '#3b0764');
    } else {
      baseGrad.addColorStop(0, '#7f1d1d');
      baseGrad.addColorStop(0.5, '#991b1b');
      baseGrad.addColorStop(1, '#450a0a');
    }
    ctx.fillStyle = baseGrad;
    ctx.beginPath();
    ctx.roundRect(16, 16, w - 32, h - 32, 28);
    ctx.fill();

    // 2. Efeito de Loading / Preenchimento no Próprio Tile (Como um Botão Preenchendo!)
    if (isRefining) {
      const maxT = this.altarState?.tempoRefinoMax || 1.85;
      const currT = Math.max(0, this.altarState?.tempoRefino || 0);
      const ratio = Math.max(0, Math.min(1, 1 - (currT / maxT)));

      // O nível de energia líquida/sangue sobe cobrindo o tile da borda inferior para a superior
      const fillHeight = (h - 32) * ratio;
      const fillY = (h - 16) - fillHeight;

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(16, fillY, w - 32, fillHeight, [0, 0, 28, 28]);
      ctx.clip();

      const liquidGrad = ctx.createLinearGradient(0, fillY, 0, h);
      liquidGrad.addColorStop(0, 'rgba(251, 191, 36, 0.95)');
      liquidGrad.addColorStop(0.3, 'rgba(245, 158, 11, 0.9)');
      liquidGrad.addColorStop(1, 'rgba(220, 38, 38, 0.95)');

      ctx.fillStyle = liquidGrad;
      ctx.fillRect(16, fillY, w - 32, fillHeight);

      // Linha de crista incandescente da transmutação
      ctx.strokeStyle = '#fef08a';
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 24;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(16, fillY);
      ctx.lineTo(w - 16, fillY);
      ctx.stroke();
      ctx.restore();
    }

    // 3. Moldura Gótica de Ouro & Chanfros
    ctx.save();
    ctx.strokeStyle = isRefining ? '#fde047' : (isNear ? '#fbbf24' : '#c9a227');
    ctx.lineWidth = isRefining ? 12 : 8;
    ctx.shadowColor = isRefining ? 'rgba(250, 204, 21, 0.9)' : (isNear ? 'rgba(251, 191, 36, 0.6)' : 'rgba(0,0,0,0.5)');
    ctx.shadowBlur = isRefining ? 24 : 12;
    ctx.beginPath();
    ctx.roundRect(24, 24, w - 48, h - 48, 24);
    ctx.stroke();
    ctx.restore();

    // 4. Marcadores de Canto
    const corners = [
      [52, 52], [w - 52, 52], [52, h - 52], [w - 52, h - 52]
    ];
    ctx.fillStyle = '#fbbf24';
    corners.forEach(([cxp, cyp]) => {
      ctx.beginPath();
      ctx.arc(cxp, cyp, 12, 0, Math.PI * 2);
      ctx.fill();
    });

    // 5. Os Crânios Físicos de Sacrifício sobre a Superfície (Como no Esboço do Usuário)
    const skullPositions = [
      { x: cx - 260, y: cy - 70, label: '01' },
      { x: cx,        y: cy - 160, label: '02' },
      { x: cx + 260, y: cy - 70, label: '03' }
    ];

    skullPositions.forEach((pos, idx) => {
      const isFilled = bodies > idx;

      ctx.save();
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 64, 0, Math.PI * 2);
      if (isFilled) {
        ctx.fillStyle = isRefining ? 'rgba(254, 240, 138, 0.35)' : 'rgba(239, 68, 68, 0.5)';
        ctx.strokeStyle = isRefining ? '#fef08a' : '#fca5a5';
        ctx.shadowColor = isRefining ? '#f59e0b' : '#dc2626';
        ctx.shadowBlur = 22;
        ctx.lineWidth = 4;
      } else {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.6)';
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
        ctx.shadowBlur = 0;
        ctx.lineWidth = 2;
      }
      ctx.fill();
      ctx.stroke();

      // Crânio Gigante e Nítido
      ctx.textAlign = 'center';
      ctx.font = '76px sans-serif';
      ctx.fillStyle = isFilled ? '#ffffff' : '#64748b';
      ctx.shadowBlur = isFilled ? 20 : 0;
      ctx.shadowColor = '#fbbf24';
      ctx.fillText('💀', pos.x, pos.y + 26);

      // Texto de Status do Crânio
      ctx.font = 'bold 22px "Consolas", monospace';
      ctx.fillStyle = isFilled ? (isRefining ? '#fef08a' : '#fed7aa') : '#94a3b8';
      ctx.shadowBlur = 0;
      ctx.fillText(isFilled ? (isRefining ? 'CANALIZANDO' : 'ENTREGUE') : `SLOT ${pos.label}`, pos.x, pos.y + 96);
      ctx.restore();
    });

    // 6. Texto Litúrgico & Feedback do Botão (Metade Inferior da Face)
    ctx.textAlign = 'center';
    if (isRefining) {
      const currT = Math.max(0, this.altarState?.tempoRefino || 0);
      ctx.font = 'bold 44px "Cinzel", Georgia, serif';
      ctx.fillStyle = '#fef08a';
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 18;
      ctx.fillText('⚡ TRANSMUTANDO EM ESSÊNCIA PURA', cx, cy + 200);

      ctx.font = 'bold 80px "Consolas", monospace';
      ctx.fillStyle = '#fbbf24';
      ctx.fillText(`${currT.toFixed(1)}s`, cx, cy + 295);
    } else {
      ctx.font = 'bold 46px "Cinzel", Georgia, serif';
      ctx.fillStyle = '#fbbf24';
      ctx.shadowColor = '#000';
      ctx.shadowBlur = 10;
      ctx.fillText('🩸 ALTAR DE REFINO · TALHO', cx, cy + 190);

      ctx.font = 'bold 30px "Cinzel", Georgia, serif';
      ctx.fillStyle = '#fca5a5';
      if (this.playerCorposBag > 0 && isNear) {
        ctx.fillText('👉 TOQUE / CLIQUE NO ALTAR PARA SACRIFICAR (E)', cx, cy + 250);
      } else if (isNear) {
        ctx.fillText('💀 COLETE CADÁVERES PARA SACRIFICAR', cx, cy + 250);
      } else {
        ctx.fillText('APROXIME-SE COM CADÁVERES', cx, cy + 250);
      }

      ctx.font = 'bold 28px "Consolas", monospace';
      ctx.fillStyle = '#7dd3fc';
      ctx.fillText(`💀 CADÁVERES: ${bodies} / ${maxBodies} · ${this.economy?.carne || 0}🥩 ${this.economy?.ossos || 0}🦴 ${this.economy?.essencia || 0}✨`, cx, cy + 325);
    }

    if (this.altarGroundTexture) {
      this.altarGroundTexture.needsUpdate = true;
    }
  }

  depositarCorpoAltar(quantidade = 1) {
    if (this.altarState.emRefino) return;

    if (this.playerCorposBag <= 0) {
      this.showWaveNotification('💀 NENHUM CADÁVER COLETADO! ABATA INIMIGOS E APROXIME-SE DELES.');
      return;
    }

    const consumidos = Math.min(quantidade, this.playerCorposBag);
    this.playerCorposBag -= consumidos;

    this.altarState.corpos += consumidos;
    this.altarState.totalSacrificados += consumidos;
    this.altarState.ultimoLote = consumidos;

    // Inicia transmutação com delay litúrgico proporcional à classe
    this.iniciarRefinoAltar(consumidos);
    this.showWaveNotification(`🩸 ${consumidos} CADÁVER(ES) NO ALTAR · CANALIZANDO TALHO EM ESSÊNCIA...`);
    this.updateCombatHUD();
  }

  iniciarRefinoAltar(lote = 1) {
    this.altarState.emRefino = true;
    // Delay Litúrgico: Profanador refina rápido (0.85s), outros requerem canalização (1.85s)
    this.altarState.tempoRefino = this.heroArchetype === 'profanador' ? 0.85 : 1.85;
    this.altarState.tempoRefinoMax = this.altarState.tempoRefino;
    this.altarState.loteAtivo = lote;
    this.drawAltarCanvas();
    this.updateAltarHUD();

    if (this.altarLight) {
      this.altarLight.intensity = 7.5;
      this.altarLight.color.setHex(0xf59e0b);
    }

    if (this.player?.actions?.work) {
      this.player.currentAction?.fadeOut(0.15);
      this.player.actions.work.reset().fadeIn(0.15).play();
      this.player.currentAction = this.player.actions.work;
    }
  }

  updateAltar(delta) {
    if (!this.altarState.emRefino) return;

    this.altarState.tempoRefino -= delta;

    // Otimização Matemática: Reduz chamadas de redesenho do canvas para ~25 FPS (poupa 60% de CPU/GPU!)
    this._altarRedrawTimer = (this._altarRedrawTimer || 0) + delta;
    if (this._altarRedrawTimer >= 0.04) {
      this._altarRedrawTimer = 0;
      this.drawAltarCanvas();
    }

    if (this.altarLight) {
      const pulse = Math.sin(performance.now() * 0.02) * 2.0;
      this.altarLight.intensity = Math.max(3.0, 6.5 + pulse);
    }

    if (this.altarState.tempoRefino <= 0) {
      const lote = this.altarState.loteAtivo || 1;
      this.altarState.corpos = Math.max(0, this.altarState.corpos - lote);

      // Curva de Rendimento Calibrada: Início da Sobrevivência (Onda 1) gera recursos contidos
      const isEarlyWave = this.waveState.currentWave <= 1 && this.currentStratumId === 'estrato_1_cripta';
      let ganhoCarne = isEarlyWave ? lote : (lote >= 3 ? 10 : lote * 3);
      let ganhoOssos = isEarlyWave ? lote : (lote >= 3 ? 12 : lote * 4);
      let ganhoEssencia = isEarlyWave ? lote : (lote >= 3 ? 26 : lote * 8);
      let scoreGanho = isEarlyWave ? lote * 12 : lote * 22;

      // Especialização e Bônus Litúrgicos por Classe Heroica
      if (this.heroArchetype === 'cavaleiro_negro') {
        ganhoOssos = Math.round(ganhoOssos * 1.5);
        this.damageReduction = 0.35; // Armadura temporária de pedra
        setTimeout(() => { this.damageReduction = 0; }, 8000);
      } else if (this.heroArchetype === 'dr_peste') {
        ganhoEssencia = Math.round(ganhoEssencia * 1.75);
        if (this.altarPosition) {
          this.spawnMagicParticles(this.altarPosition, 18, 0x34d399);
        }
      } else if (this.heroArchetype === 'profanador') {
        ganhoCarne = Math.round(ganhoCarne * 1.5);
        if (Math.random() < 0.35) {
          this.playerCorposBag += 1; // Chance de preservar cadáver
        }
      }

      const curaRitual = Math.min(this.playerMaxHp - this.playerHp, isEarlyWave ? lote * 8 : lote * 15);

      this.economy.carne += ganhoCarne;
      this.economy.ossos += ganhoOssos;
      this.economy.essencia += ganhoEssencia;
      this.playerHp = Math.min(this.playerMaxHp, this.playerHp + curaRitual);
      this.altarState.essencia = this.economy.essencia;
      this.altarState.emRefino = false;
      this.scoreState.score += scoreGanho;

      if (this.player?.actions?.idle && this.player.currentAction === this.player.actions.work) {
        this.player.actions.work.fadeOut(0.2);
        this.player.actions.idle.reset().fadeIn(0.2).play();
        this.player.currentAction = this.player.actions.idle;
      }

      this.soundFX.playAltarTransmute();

      // Notificação e feedback visual vigoroso sobre o Talho de Corpos -> Essência
      const curaTexto = curaRitual > 0 ? ` · +${curaRitual}❤️` : '';
      const msgColheita = `+${ganhoEssencia}✨ ESSÊNCIA PURA · +${ganhoCarne}🥩 CARNE · +${ganhoOssos}🦴 OSSOS${curaTexto}`;
      this.showHarvestToast('✨ TALHO CONSAGRADO NO ALTAR', msgColheita);
      this.showWaveNotification(`⚡ TALHO CONSAGRADO: +${ganhoEssencia}✨ ESSÊNCIA · +${ganhoCarne}🥩 CARNE · +${ganhoOssos}🦴 OSSOS${curaTexto}!`);

      if (this.altarPosition) {
        this.spawnFloatingPopup(
          { x: this.altarPosition.x, y: 3.2, z: this.altarPosition.z },
          `+${ganhoEssencia}✨ ESSÊNCIA · +${ganhoCarne}🥩 +${ganhoOssos}🦴`,
          '#fbbf24'
        );
        this.spawnMagicParticles(this.altarPosition, 28, 0xf59e0b);
      }

      if (this.altarLight) {
        this.altarLight.intensity = 3.2;
        this.altarLight.color.setHex(0xdc2626);
      }

      this.drawAltarCanvas();
      this.updateAltarHUD();
      this.updateCombatHUD();
      this.updateCharacterSheetUI();
      this.renderMilestonesUI();
      this.checkPerlinScoreThreshold();
    }
  }

  updateAltarHUD() {
    const hudCorpos = document.getElementById('hudAltarCorpos');
    const hudEssencia = document.getElementById('hudAltarEssencia');
    if (hudCorpos) hudCorpos.textContent = `${this.altarState.corpos} / 3`;
    if (hudEssencia) {
      hudEssencia.textContent = `${this.economy.carne}🥩 · ${this.economy.ossos}🦴 · ${this.economy.essencia}✨`;
    }
  }

  isPlayerNearAltar() {
    if (!this.altarPosition || !this.player || !this.player.root) return false;
    const pPos = this.player.root.position;
    const dx = pPos.x - this.altarPosition.x;
    const dz = pPos.z - this.altarPosition.z;
    return (dx * dx + dz * dz) < 81.0; // 9.0 * 9.0 = 81.0 (Zero Math.hypot / Otimização Quadrática)
  }

  spawnFloatingPopup(worldPos, text, color = '#f87171') {
    const layer = document.getElementById('dungeonFloatingLayer');
    if (!layer || !this.camera) return;

    const vec = new THREE.Vector3(worldPos.x, worldPos.y || 1.8, worldPos.z);
    vec.project(this.camera);

    const x = (vec.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-(vec.y * 0.5) + 0.5) * window.innerHeight;

    const el = document.createElement('div');
    el.className = 'dmg-popup';
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.color = color;
    el.textContent = text;
    layer.appendChild(el);

    setTimeout(() => {
      el.remove();
    }, 850);
  }

  renderMilestonesUI(force = false) {
    const badge = document.getElementById('econMilestoneProgressBadge');
    const unlockedCount = this.milestones.filter(m => m.unlocked).length;
    if (badge) {
      badge.textContent = `${unlockedCount} / ${this.milestones.length}`;
    }

    const dock = document.getElementById('economyMilestoneDock');
    const isDockOpen = dock && !dock.classList.contains('collapsed');
    if (!isDockOpen && !force) return;

    const container = document.getElementById('milestoneListContainer');
    if (!container) return;

    container.innerHTML = '';
    this.milestones.forEach((ms) => {
      // Verificação Hierárquica de Pais e Filhos / Atributos GURPS
      const meetsParent = !ms.parentId || this.milestones.some(p => p.id === ms.parentId && p.unlocked);
      const meetsFor = !ms.reqFor || this.rpgStats.forca >= ms.reqFor;
      const meetsDes = !ms.reqDes || this.rpgStats.destreza >= ms.reqDes;
      const meetsVit = !ms.reqVit || this.rpgStats.vitalidade >= ms.reqVit;
      const isHiddenPrereq = ms.isChildHidden && (!meetsParent || !meetsFor || !meetsDes || !meetsVit);

      if (isHiddenPrereq) {
        const card = document.createElement('div');
        card.className = 'milestone-card locked-hidden';
        const reqTexts = [];
        if (ms.reqFor && this.rpgStats.forca < ms.reqFor) reqTexts.push(`FOR ${ms.reqFor}`);
        if (ms.reqDes && this.rpgStats.destreza < ms.reqDes) reqTexts.push(`DES ${ms.reqDes}`);
        if (ms.reqVit && this.rpgStats.vitalidade < ms.reqVit) reqTexts.push(`VIT ${ms.reqVit}`);
        if (!meetsParent) reqTexts.push('Marco Pai Antecessor');
        card.innerHTML = `
          <div class="milestone-header">
            <span class="milestone-name">🔒 ??? [Marco Oculto]</span>
            <span class="milestone-badge" style="color: #64748b; border-color: #334155;">BLOQUEADO</span>
          </div>
          <div class="milestone-desc">Permanece oculto no abismo. Requer evolução dos atributos: ${reqTexts.join(' · ')}.</div>
        `;
        container.appendChild(card);
        return;
      }

      const canAfford = !ms.unlocked &&
        this.economy.carne >= ms.cost.carne &&
        this.economy.ossos >= ms.cost.ossos &&
        this.economy.essencia >= ms.cost.essencia;

      const card = document.createElement('div');
      card.className = `milestone-card${ms.unlocked ? ' unlocked' : ''}${canAfford ? ' affordable' : ''}`;

      const costParts = [];
      if (ms.cost.carne > 0) costParts.push(`${ms.cost.carne}🥩`);
      if (ms.cost.ossos > 0) costParts.push(`${ms.cost.ossos}🦴`);
      if (ms.cost.essencia > 0) costParts.push(`${ms.cost.essencia}✨`);

      card.innerHTML = `
        <div class="milestone-header">
          <span class="milestone-name">${ms.nome}</span>
          <span class="milestone-badge">${ms.unlocked ? '✓ CONSAGRADO' : 'PENDENTE'}</span>
        </div>
        <div class="milestone-desc">${ms.desc}</div>
        <div class="milestone-footer">
          <span class="milestone-cost">Custo: ${costParts.join(' + ')}</span>
          <button class="btn-buy-milestone" data-ms-id="${ms.id}" ${ms.unlocked || !canAfford ? 'disabled' : ''}>
            ${ms.unlocked ? 'Ativo' : 'Forjar'}
          </button>
        </div>
      `;

      const btn = card.querySelector('.btn-buy-milestone');
      if (btn && !ms.unlocked) {
        btn.addEventListener('click', () => this.buyMilestone(ms.id));
      }
      container.appendChild(card);
    });
  }

  buyMilestone(msId) {
    const ms = this.milestones.find(m => m.id === msId);
    if (!ms || ms.unlocked) return;

    if (
      this.economy.carne < ms.cost.carne ||
      this.economy.ossos < ms.cost.ossos ||
      this.economy.essencia < ms.cost.essencia
    ) {
      return;
    }

    this.economy.carne -= ms.cost.carne;
    this.economy.ossos -= ms.cost.ossos;
    this.economy.essencia -= ms.cost.essencia;
    this.altarState.essencia = this.economy.essencia;
    ms.unlocked = true;

    // Pontuação bônus por consagração do marco
    const bonusPts = ms.bonusScore || 50;
    this.scoreState.score += bonusPts;

    // Executa o efeito mecânico do Milestone da classe específica
    if (typeof ms.apply === 'function') {
      ms.apply(this);
    } else {
      // Fallback para milestones legados
      if (ms.id === 'ms_lamina_ossuda' || ms.id.includes('lamina')) {
        this.combatStats.damage = Math.max(this.combatStats.damage, 46);
        this.combatStats.attackRange = Math.max(this.combatStats.attackRange, 3.45);
      } else if (ms.id === 'ms_banquete_carnical' || ms.id.includes('banquete')) {
        this.playerMaxHp += 45;
        this.playerHp += 45;
        this.combatStats.vampirism = Math.max(this.combatStats.vampirism, 8);
      } else if (ms.id === 'ms_sede_almas' || ms.id.includes('sede') || ms.id.includes('folego')) {
        this.player.speed *= 1.22;
        this.combatStats.pickupRadius = Math.max(this.combatStats.pickupRadius, 4.8);
      } else if (ms.id.includes('arconte') || ms.id.includes('fera')) {
        this.combatStats.damage += 24;
      }
    }

    this._recomputeStrikeTier();
    this.soundFX.playMilestoneUnlock();

    if (this.player?.root) {
      this.spawnFloatingPopup(
        { x: this.player.root.position.x, y: 2.8, z: this.player.root.position.z },
        `✨ ${ms.nome}`,
        '#4ade80'
      );
    }

    this.updateCombatHUD();
    this.updateAltarHUD();
    this.updateCharacterSheetUI();
    this.renderMilestonesUI();
    this.checkPerlinScoreThreshold();
  }

  _recomputeStrikeTier() {
    const unlockedCount = this.milestones.filter(m => m.unlocked).length;
    const tier = Math.min(4, 1 + unlockedCount);
    this.combatStats.strikeTier = tier;

    const tierConfigs = {
      1: { name: 'Tier I: Corte', color: 0xef4444, shockColor: 0xef4444 },
      2: { name: 'Tier II: Ceifa Ossuda', color: 0xf59e0b, shockColor: 0xf97316 },
      3: { name: 'Tier III: Vórtice 360°', color: 0xc084fc, shockColor: 0xa855f7 },
      4: { name: 'Tier IV: Arconte Solar', color: 0xfbbf24, shockColor: 0xfef08a }
    };
    const cfg = tierConfigs[tier] || tierConfigs[1];
    this.combatStats.strikeTierName = cfg.name;

    if (this.player?.slashArc?.material) {
      this.player.slashArc.material.color.setHex(cfg.color);
      this.player.slashArc.scale.set(1 + (tier - 1) * 0.16, 1 + (tier - 1) * 0.16, 1);
    }
    if (this.player?.shockwaveRing?.material) {
      this.player.shockwaveRing.material.color.setHex(cfg.shockColor);
    }
  }

  // ================= POOL DE ASSETS & SPAWN DINÂMICO DE MONSTROS =================

  async initMonsterAssetPool() {
    if (this.monsterAssetPool?.isReady) return;
    this.monsterAssetPool = {
      baseModel: null,
      atlasTexture: null,
      clips: {},
      isReady: false
    };

    if (typeof THREE.FBXLoader === 'undefined') return;

    try {
      const fbxLoader = new THREE.FBXLoader();

      // 1. Textura Atlas Única Compartilhada em Cache Global
      const atlas = await this.getCharacterAtlasTexture();
      this.monsterAssetPool.atlasTexture = atlas;

      // 2. Modelo FBX Base do Monstro 01
      const fbx = await new Promise((resolve, reject) => {
        fbxLoader.load('./assets/characters/models/monstro_01.fbx', resolve, undefined, reject);
      });
      this.monsterAssetPool.baseModel = fbx;

      // 3. Clipes de Animação Compartilhados (Idle, Walk, Attack)
      const loadClip = (name, path) => {
        return new Promise((resolve) => {
          fbxLoader.load(path, (animFbx) => {
            if (animFbx.animations && animFbx.animations.length > 0) {
              const clip = animFbx.animations[0];
              clip.name = name;
              this.monsterAssetPool.clips[name] = clip;
            }
            resolve();
          }, undefined, () => resolve());
        });
      };

      await Promise.all([
        loadClip('idle', './assets/characters/animations/anim_idle.fbx'),
        loadClip('walk', './assets/characters/animations/anim_walk.fbx'),
        loadClip('attack', './assets/characters/animations/anim_attack.fbx')
      ]);

      // 4. Materiais Compartilhados na GPU (Zero Realocação / Zero Recompilação de Shaders)
      this.monsterAssetPool.sharedMaterial = new THREE.MeshStandardMaterial({
        map: atlas,
        roughness: 0.65,
        metalness: 0.25,
        skinning: true
      });
      this.monsterAssetPool.sharedEliteMaterial = new THREE.MeshStandardMaterial({
        map: atlas,
        roughness: 0.45,
        metalness: 0.45,
        emissive: new THREE.Color(0x450a0a),
        emissiveIntensity: 0.35,
        skinning: true
      });

      this.monsterAssetPool.isReady = true;
      console.log('💀 [MonsterAssetPool] Bestiário pré-carregado na GPU com sucesso (Zero Stutter)!');
    } catch (err) {
      console.warn('[MonsterAssetPool] Falha ao pré-carregar monstro:', err);
    }
  }

  _cloneMonsterModel(sourceGroup) {
    if (!sourceGroup) return null;
    if (typeof THREE.SkeletonUtils !== 'undefined' && THREE.SkeletonUtils.clone) {
      return THREE.SkeletonUtils.clone(sourceGroup);
    }
    const clone = sourceGroup.clone(true);
    const skinnedMeshes = {};
    sourceGroup.traverse(node => {
      if (node.isSkinnedMesh) skinnedMeshes[node.name] = node;
    });

    const cloneBones = {};
    const cloneSkinnedMeshes = {};
    clone.traverse(node => {
      if (node.isBone) cloneBones[node.name] = node;
      if (node.isSkinnedMesh) cloneSkinnedMeshes[node.name] = node;
    });

    for (const name in cloneSkinnedMeshes) {
      const cloneMesh = cloneSkinnedMeshes[name];
      const origMesh = skinnedMeshes[name];
      if (!origMesh || !origMesh.skeleton) continue;

      const orderedBones = [];
      for (let i = 0; i < origMesh.skeleton.bones.length; i++) {
        const origBone = origMesh.skeleton.bones[i];
        orderedBones.push(cloneBones[origBone.name] || origBone);
      }
      cloneMesh.bind(new THREE.Skeleton(orderedBones, origMesh.skeleton.boneInverses), cloneMesh.matrixWorld);
    }
    return clone;
  }

  spawnSummonRunicPortal(wx, wz, duration = 0.8) {
    const geo = new THREE.RingGeometry(0.3, 1.45, 24);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xdc2626,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending
    });
    const ring = new THREE.Mesh(geo, mat);
    ring.position.set(wx, 0.05, wz);
    this.mapGroup.add(ring);

    // Gerenciado pelo loop central RAF updateHeroSpecialFx (Zero setInterval / Zero PointLight que recompile shaders)
    this.runicPortals.push({
      ring,
      geo,
      mat,
      life: duration,
      maxLife: duration,
      time: 0
    });
  }

  updateCharacterSheetUI(force = false) {
    const hero = this.CharacterRegistry?.heroes[this.heroArchetype] || this.CharacterRegistry?.heroes.sobrevivente;
    if (!hero) return;

    const badge = document.getElementById('hudHeroClassBadge');
    const icons = { sobrevivente: '👤', cavaleiro_negro: '🛡️', dr_peste: '🧪', profanador: '🗡️' };
    if (badge) {
      badge.textContent = `${icons[this.heroArchetype] || '👤'} ${hero.nome}`;
    }

    // Atualização de Ícone e Notificação Tátil do Botão Mobile FAB (Grimório / Ficha)
    const fabIcon = document.getElementById('fabHeroIcon');
    if (fabIcon) {
      fabIcon.textContent = icons[this.heroArchetype] || '👤';
    }
    const fabBadge = document.getElementById('fabHeroBadge');
    if (fabBadge) {
      const canUpgrade = (this.economy.carne >= 4) || (this.economy.essencia >= 4) || (this.economy.ossos >= 4);
      if (canUpgrade) {
        fabBadge.classList.remove('hidden');
      } else {
        fabBadge.classList.add('hidden');
      }
    }

    const dock = document.getElementById('economyMilestoneDock');
    const isDockOpen = dock && !dock.classList.contains('collapsed');
    if (!isDockOpen && !force) return;

    const elIcon = document.getElementById('charSheetIcon');
    const elName = document.getElementById('charSheetName');
    const elTitle = document.getElementById('charSheetTitle');
    const elLore = document.getElementById('charSheetLore');
    const elPassive = document.getElementById('charSheetPassive');
    const elHp = document.getElementById('charStatHp');
    const elDmg = document.getElementById('charStatDmg');
    const elRange = document.getElementById('charStatRange');
    const elSpeed = document.getElementById('charStatSpeed');
    const elCrit = document.getElementById('charStatCrit');
    const elVamp = document.getElementById('charStatVamp');

    if (elIcon) elIcon.textContent = icons[this.heroArchetype] || '👤';
    if (elName) elName.textContent = hero.nome;
    if (elTitle) elTitle.textContent = hero.titulo;
    if (elLore) elLore.textContent = hero.lore;
    if (elPassive) elPassive.innerHTML = `✨ <strong>Passiva:</strong> ${hero.passiva}`;
    if (elHp) elHp.textContent = this.playerMaxHp;
    if (elDmg) elDmg.textContent = this.combatStats.damage;
    if (elRange) elRange.textContent = `${this.combatStats.attackRange.toFixed(1)}m`;
    const speedPct = Math.round((this.player.speed / 0.17) * 100);
    if (elSpeed) elSpeed.textContent = `${speedPct}%`;
    const critPct = Math.round((this.combatStats.critChance || 0.05) * 100);
    if (elCrit) elCrit.textContent = `${critPct}%`;
    const elArmadura = document.getElementById('charStatArmadura');
    const elBurst = document.getElementById('charStatBurst');
    if (elArmadura) elArmadura.textContent = `${Math.round(this.damageReduction * 100)}%`;
    if (elBurst) elBurst.textContent = `${Math.round(this.burstState?.current || 100)}/${this.burstState?.max || 100}`;

    const elFor = document.getElementById('gurpsForVal');
    const elDes = document.getElementById('gurpsDesVal');
    const elVit = document.getElementById('gurpsVitVal');
    if (elFor) elFor.textContent = this.rpgStats.forca;
    if (elDes) elDes.textContent = this.rpgStats.destreza;
    if (elVit) elVit.textContent = this.rpgStats.vitalidade;

    const btnFor = document.getElementById('btnUpForca');
    const btnDes = document.getElementById('btnUpDestreza');
    const btnVit = document.getElementById('btnUpVitalidade');
    if (btnFor) btnFor.disabled = this.economy.carne < 4;
    if (btnDes) btnDes.disabled = this.economy.essencia < 4;
    if (btnVit) btnVit.disabled = this.economy.ossos < 4;

    const elWeapon = document.getElementById('gearWeaponName');
    const elArmor = document.getElementById('gearArmorName');
    if (elWeapon) {
      elWeapon.textContent = this.equippedGear.weapon
        ? `${this.equippedGear.weapon.icone} ${this.equippedGear.weapon.nome}`
        : 'Lâmina Improvisada';
    }
    if (elArmor) {
      elArmor.textContent = this.equippedGear.armor
        ? `${this.equippedGear.armor.icone} ${this.equippedGear.armor.nome} (${Math.round(this.damageReduction * 100)}%)`
        : `Farrapos (${Math.round(this.damageReduction * 100)}%)`;
    }

    // Atualiza pílulas de seleção de linhagem ativa no TAB
    document.querySelectorAll('.btn-class-pill').forEach(btn => {
      const isCurrent = btn.dataset.class === this.heroArchetype;
      btn.style.background = isCurrent ? '#c9a227' : '#1e293b';
      btn.style.borderColor = isCurrent ? '#fbbf24' : '#475569';
      btn.style.color = isCurrent ? '#0b0c10' : '#cbd5e1';
      btn.style.fontWeight = isCurrent ? 'bold' : 'normal';
    });
  }

  async spawnMonster(col, row, isElite = false) {
    try {
      let fbxModel = null;
      let atlasTexture = this.monsterAssetPool?.atlasTexture || null;

      // 1. Instanciação Imediata via Pool em Memória (Zero Stutter!)
      if (this.monsterAssetPool?.isReady && this.monsterAssetPool.baseModel) {
        fbxModel = this._cloneMonsterModel(this.monsterAssetPool.baseModel);
      } else {
        // Fallback síncrono/assíncrono resiliente caso o pool ainda não tenha finalizado
        const fbxLoader = new THREE.FBXLoader();
        fbxModel = await new Promise((res, rej) => {
          fbxLoader.load('./assets/characters/models/monstro_01.fbx', res, undefined, rej);
        });
      }

      if (!fbxModel) return;

      const monsterGroup = new THREE.Group();
      monsterGroup.name = isElite ? 'Monstro01_EliteExecutor' : 'Monstro01_Entity';

      const box = new THREE.Box3().setFromObject(fbxModel);
      const sizeY = box.max.y - box.min.y;
      const targetHeight = isElite ? 2.65 : 2.0;
      const scaleFactor = sizeY > 0 ? (targetHeight / sizeY) : (isElite ? 0.029 : 0.022);
      fbxModel.scale.set(scaleFactor, scaleFactor, scaleFactor);

      const sharedMat = isElite
        ? (this.monsterAssetPool?.sharedEliteMaterial || null)
        : (this.monsterAssetPool?.sharedMaterial || null);

      fbxModel.traverse((child) => {
        if (child.isMesh || child.isSkinnedMesh) {
          child.castShadow = true;
          child.receiveShadow = false; // Desativa receiveShadow em SkinnedMesh: acelera Three.js 10x sem perder sombras no piso!
          if (sharedMat) {
            child.material = sharedMat;
          } else if (atlasTexture) {
            child.material = new THREE.MeshStandardMaterial({
              map: atlasTexture,
              roughness: isElite ? 0.45 : 0.65,
              metalness: isElite ? 0.45 : 0.25,
              emissive: isElite ? new THREE.Color(0x450a0a) : new THREE.Color(0x000000),
              emissiveIntensity: isElite ? 0.35 : 0.0,
              skinning: true
            });
          }
        }
      });

      monsterGroup.add(fbxModel);

      // Posiciona no grid com centralização dinâmica (24x24 ou 44x44)
      const gridDim = this.terrainGrid ? this.terrainGrid.length : GRID_SIZE;
      const halfGrid = (gridDim * 0.5) - 0.5;
      const wx = (col - halfGrid) * TILE_SIZE;
      const wz = (row - halfGrid) * TILE_SIZE;
      monsterGroup.position.set(wx, 0, wz);

      // Mixer de Animação com ações pré-carregadas instantaneamente
      const mixer = new THREE.AnimationMixer(fbxModel);
      const actions = {};

      if (this.monsterAssetPool?.clips?.idle) {
        actions.idle = mixer.clipAction(this.monsterAssetPool.clips.idle);
      }
      if (this.monsterAssetPool?.clips?.walk) {
        actions.walk = mixer.clipAction(this.monsterAssetPool.clips.walk);
      }
      if (this.monsterAssetPool?.clips?.attack) {
        actions.attack = mixer.clipAction(this.monsterAssetPool.clips.attack);
      }

      if (actions.idle) {
        actions.idle.play();
      }

      // Escalonamento Progressivo Balanceado (Onda 1 começa acessível: 38 HP | 7 DMG)
      const isStratum2 = this.currentStratumId === 'estrato_2_abatedouro';
      const isStratum3 = this.currentStratumId === 'estrato_3_catacumbas';
      const waveIdx = Math.max(1, this.waveState.currentWave);
      const perlinCycle = this.scoreState.perlinGenerationsCount || 0;
      const baseHp = isStratum3 ? 110 : (isStratum2 ? 88 : (waveIdx === 1 ? 38 : 50));
      const scaledMaxHp = Math.round((baseHp + (waveIdx - 1) * 12 + perlinCycle * 25) * (isElite ? 1.85 : 1.0));
      const scaledDmg = Math.round(((isStratum3 ? 15 : (isStratum2 ? 12 : (waveIdx === 1 ? 7 : 8))) + Math.floor(waveIdx * 1.4) + perlinCycle * 3) * (isElite ? 1.35 : 1.0));
      const scaledSpeed = Math.min(3.05, (isStratum3 ? 2.35 : (isStratum2 ? 2.25 : 1.95)) + waveIdx * 0.06 + (isElite ? 0.15 : 0));

      // Barra de Vida & Dano 3D Soberana sobre a cabeça do Monstro
      const hpCanvas = document.createElement('canvas');
      hpCanvas.width = 160;
      hpCanvas.height = 40;
      const hpCtx = hpCanvas.getContext('2d');
      const hpTex = new THREE.CanvasTexture(hpCanvas);
      hpTex.minFilter = THREE.LinearFilter;
      hpTex.magFilter = THREE.LinearFilter;
      const hpMat = new THREE.SpriteMaterial({
        map: hpTex,
        depthTest: false,
        depthWrite: false,
        transparent: true
      });
      const hpSprite = new THREE.Sprite(hpMat);
      hpSprite.renderOrder = 9999;
      hpSprite.scale.set(isElite ? 2.35 : 1.95, isElite ? 0.58 : 0.48, 1);
      hpSprite.position.set(0, isElite ? 2.85 : 2.20, 0);
      monsterGroup.add(hpSprite);

      const updateHpBar = (curr, max) => {
        hpCtx.clearRect(0, 0, 160, 40);
        // Moldura de Fundo Negra
        hpCtx.fillStyle = 'rgba(5, 5, 8, 0.94)';
        hpCtx.fillRect(0, 2, 160, 36);

        // Barra Residual de Dano (Vermelho Sangue Escuro)
        hpCtx.fillStyle = '#7f1d1d';
        hpCtx.fillRect(3, 5, 154, 30);

        // Barra de Vida Viva
        const pct = Math.max(0, Math.min(1, curr / max));
        hpCtx.fillStyle = isElite ? '#f59e0b' : (pct <= 0.35 ? '#ef4444' : '#22c55e');
        hpCtx.fillRect(3, 5, 154 * pct, 30);

        // Borda Gótica de Ouro
        hpCtx.strokeStyle = isElite ? '#fef08a' : '#c9a227';
        hpCtx.lineWidth = isElite ? 3 : 2;
        hpCtx.strokeRect(3, 5, 154, 30);

        // Texto Numérico de HP
        hpCtx.font = 'bold 18px "Consolas", monospace';
        hpCtx.fillStyle = '#ffffff';
        hpCtx.textAlign = 'center';
        hpCtx.shadowColor = 'rgba(0, 0, 0, 0.95)';
        hpCtx.shadowBlur = 6;
        hpCtx.fillText(`${Math.max(0, curr)} / ${max}`, 80, 27);
        hpCtx.shadowBlur = 0;

        hpTex.needsUpdate = true;
      };
      updateHpBar(scaledMaxHp, scaledMaxHp);

      // Colisor de Impacto / Hitbox do Inimigo (CollisionShape3D)
      const mColGeo = new THREE.CylinderGeometry(isElite ? 0.72 : 0.55, isElite ? 0.72 : 0.55, isElite ? 2.3 : 1.7, 12);
      const mColMat = new THREE.MeshBasicMaterial({
        color: isElite ? 0xf59e0b : 0xdc2626,
        wireframe: true,
        transparent: true,
        opacity: 0.55,
        depthWrite: false
      });
      const mColliderMesh = new THREE.Mesh(mColGeo, mColMat);
      mColliderMesh.name = 'MonsterCollisionShape3D';
      mColliderMesh.position.y = isElite ? 1.15 : 0.85;
      mColliderMesh.visible = this.showDebugColliders;
      monsterGroup.add(mColliderMesh);

      const monsterObj = {
        root: monsterGroup,
        model: fbxModel,
        mixer,
        actions,
        currentAction: actions.idle,
        hp: scaledMaxHp,
        maxHp: scaledMaxHp,
        damage: scaledDmg,
        moveSpeed: scaledSpeed,
        isElite,
        isDead: false,
        isDormant: false,
        state: 'idle',
        timer: 0,
        knockbackVx: 0,
        knockbackVz: 0,
        hitStaggerTimer: 0,
        hitTilt: 0,
        deathCollapseProgress: 0,
        deathYaw: 0,
        updateHpBar,
        hpSprite,
        colliderMesh: mColliderMesh
      };

      this.mapGroup.add(monsterGroup);
      this.monsters.push(monsterObj);
      console.log(`💀 [DungeonRuntime] ${isElite ? 'ELITE ' : ''}Monstro invocado (${scaledMaxHp} HP | ${scaledDmg} DMG) em`, col, row);
    } catch (e) {
      console.warn('[DungeonRuntime] Falha ao spawnar monstro_01:', e);
    }
  }

  killMonster(m, dirX = 0, dirZ = 0) {
    if (m.isDead) return;
    m.isDead = true;
    m.state = 'death';
    this.soundFX.playMonsterDeath();

    // 1. Interrompe IMEDIATAMENTE todas as ações de animação no mixer (NUNCA toca ataque no chão)
    if (m.mixer) {
      m.mixer.stopAllAction();
    }

    // 2. Remove barra de vida 3D flutuante e oculta colisor ativo
    if (m.hpSprite && m.root) {
      m.root.remove(m.hpSprite);
    }
    if (m.colliderMesh) {
      m.colliderMesh.visible = false;
    }

    // 3. Inicia queda cadavérica suave (interpolada em updateMonsters, sem snap brusco)
    m.deathCollapseProgress = 0.01;
    m.deathYaw = Math.atan2(dirX, dirZ);
    m.knockbackVx = dirX * 2.8;
    m.knockbackVz = dirZ * 2.8;

    // 4. Modifica material para tom cadavérico escurecido (cinza carniçal)
    m.model.traverse(c => {
      if (c.isMesh && c.material) {
        c.material.color.setHex(0x374151);
        c.material.roughness = 0.95;
      }
    });

    // 5. Vampirismo se Milestone II estiver ativo
    if (this.combatStats.vampirism > 0) {
      this.playerHp = Math.min(this.playerMaxHp, this.playerHp + this.combatStats.vampirism);
      this.spawnFloatingPopup(
        { x: this.player.root.position.x, y: 2.3, z: this.player.root.position.z },
        `+${this.combatStats.vampirism} HP`,
        '#4ade80'
      );
    }

    // 6. Desova o token de cadáver interativo para o Altar (Elite rende 2 cadáveres)
    const mPos = m.root.position;
    this.spawnCadaverNoChao(mPos.x, 0.2, mPos.z);
    if (m.isElite) {
      this.spawnCadaverNoChao(mPos.x + 0.65, 0.2, mPos.z - 0.55);
    }

    // 7. Atualiza contabilidade da Onda
    this.onMonsterDefeated(m);
  }

  async onMonsterDefeated(m) {
    this.waveState.totalKilledInWave += 1;

    // Atualiza contador de mortos e pontuação calibrada (Curva Contida de Combo: 1.0x a 1.36x)
    this.scoreState.totalKills += 1;
    if (this.scoreState.comboTimer > 0) {
      this.scoreState.combo = Math.min(4, this.scoreState.combo + 1);
    } else {
      this.scoreState.combo = 1;
    }
    this.scoreState.comboTimer = 5.5;
    const comboMult = Number((1 + (this.scoreState.combo - 1) * 0.12).toFixed(2));
    const baseKillPts = 12 + this.waveState.currentWave * 3 + (this.currentStratumId === 'estrato_2_abatedouro' ? 8 : 0);
    const ptsGanhos = Math.round(baseKillPts * comboMult * (m?.isElite ? 1.35 : 1.0));
    this.scoreState.score += ptsGanhos;

    if (m && m.root) {
      this.spawnFloatingPopup(
        { x: m.root.position.x, y: 2.6, z: m.root.position.z },
        `+${ptsGanhos} PTS (${comboMult}x)`,
        m.isElite ? '#f59e0b' : '#fbbf24'
      );
    }

    // Ganho de Burst por abate
    if (this.burstState) {
      const burstGain = this.cadaverBurstBonus || 10;
      this.burstState.current = Math.min(this.burstState.max, this.burstState.current + burstGain);
    }

    // Drop de Relíquia / Loot Épico (Garantido em Elites ou com chance em hordas avançadas)
    if (m?.isElite || (this.waveState.currentWave >= 3 && this.waveState.totalKilledInWave === 1 && Math.random() < 0.45)) {
      setTimeout(() => {
        if (!this.isGamePaused && !this.scoreState.isGeneratingPerlinMap) {
          this.spawnLootDrop();
        }
      }, 750);
    }

    this.checkWaveProgression();
    await this.checkPerlinScoreThreshold();
  }

  checkWaveProgression() {
    const aliveMonsters = this.monsters.filter(m => !m.isDead);
    this.waveState.monstersAlive = aliveMonsters.length;
    this.updateCombatHUD();

    if (!this.waveState.isSpawningWave && aliveMonsters.length === 0 && !this.scoreState.isGeneratingPerlinMap) {
      this.advanceToNextWave();
    }
  }

  advanceToNextWave() {
    if (this.waveState.isTransitioningWave || this.scoreState.isGeneratingPerlinMap) return;
    this.waveState.isTransitioningWave = true;
    const nextWave = this.waveState.currentWave + 1;
    const waveClearBonus = 35 + this.waveState.currentWave * 10;
    this.scoreState.score += waveClearBonus;
    this.updateCombatHUD();

    this.showWaveNotification(`✨ ONDA ${this.waveState.currentWave} PURIFICADA (+${waveClearBonus} PTS)! ONDA ${nextWave} SE APROXIMA...`);

    setTimeout(() => {
      this.waveState.isTransitioningWave = false;
      if (!this.scoreState.isGeneratingPerlinMap && !this.isGamePaused) {
        this.startWave(nextWave);
      }
    }, 2200);
  }

  /**
   * Verifica se a pontuação atingiu a meta (targetPerlinScore).
   * Em vez de mudar de mapa do nada (o que causava o "piscar" abrupto),
   * agora purifica o Estrato I, congela o mundo (pausa total) e abre o Portal / Modal de Ascensão Heroica!
   */
  async checkPerlinScoreThreshold(forceGenerate = false) {
    if (this.scoreState.isGeneratingPerlinMap) return false;
    if (!forceGenerate && this.scoreState.score < this.scoreState.targetPerlinScore) return false;

    // Se já estiver com o portal pronto aguardando a escolha do jogador, não re-dispara
    if (this.isAscensionPortalReady && !forceGenerate) return false;

    this.isAscensionPortalReady = true;
    this.isGamePaused = true; // CONGELAMENTO NO TEMPO: O jogo para imediatamente e não roda no background!
    this.soundFX.playAscensionPortal();

    // Persistência Sagrada Necro via DexieDB (IndexedDB Sovereign)
    try {
      await DungeonStorage.salvarIncursao({
        tipo: 'purificacao_estrato',
        score: this.scoreState.score,
        abates: this.scoreState.totalKills,
        onda: this.waveState.currentWave,
        estratoOrigem: this.currentStratumId,
        estratoDestino: 'estrato_2_abatedouro',
        recursos: { ...this.economy },
        classeEscolhida: this.heroArchetype,
        milestones: this.milestones.filter(m => m.unlocked).map(m => m.id)
      });
      console.log('📜 [DungeonRuntime] Pontuação do Estrato persistida no DexieDB com sucesso!');
    } catch (err) {
      console.warn('[DungeonRuntime] Alerta ao gravar marco no DexieDB:', err);
    }

    // Se ainda for sobrevivente: Escolha de Classe Fundadora.
    // Se já consagrou uma classe: Abre Bênção Hierárquica do Abismo (NUNCA volta a reescolher classe!)
    if (this.heroArchetype === 'sobrevivente') {
      this.showWaveNotification('👑 ESTRATO I PURIFICADO! O TEMPO CONGELOU E O PORTAL DO VAZIO SE ABRIU!');
      this.openAscensionModal();
    } else {
      this.showWaveNotification('🌀 ESTRATO PURIFICADO! O TEMPO CONGELOU E A BÊNÇÃO DO ABISMO FOI INVOCADA!');
      this.openStratumBlessingModal();
    }
    return true;
  }

  openAscensionModal() {
    this.isGamePaused = true; // Assegura pausa absoluta no mundo e física
    const modal = document.getElementById('ascensionModalOverlay');
    if (modal) {
      modal.style.display = 'flex';
      modal.style.opacity = '1';
      modal.style.visibility = 'visible';
      modal.style.pointerEvents = 'auto';
      modal.classList.remove('hidden');
      if (!this.selectedAscensionClass) {
        this.selectAscensionArchetype('cavaleiro_negro');
      }
      this.soundFX.playAscensionPortal();
    }
  }

  closeAscensionModal() {
    const modal = document.getElementById('ascensionModalOverlay');
    if (modal) {
      modal.classList.add('hidden');
      modal.style.display = 'none';
      modal.style.opacity = '0';
      modal.style.visibility = 'hidden';
      modal.style.pointerEvents = 'none';
    }
    // Se o modal foi fechado manualmente pelo "✕" e não estamos gerando novo estrato, retoma o jogo
    if (!this.scoreState.isGeneratingPerlinMap) {
      this.isGamePaused = false;
    }
  }

  selectAscensionArchetype(archetypeKey) {
    this.selectedAscensionClass = archetypeKey;
    const cards = document.querySelectorAll('.ascension-class-card');
    cards.forEach(c => {
      c.classList.toggle('selected', c.dataset.archetype === archetypeKey);
    });

    const btnConfirm = document.getElementById('btnConfirmAscension');
    const notice = document.getElementById('ascensionSelectedNotice');

    const archetypesMeta = {
      cavaleiro_negro: { name: '🛡️ Cavaleiro Negro (Colosso / Tank)', msg: 'Classe selecionada: Alta resistência, 240 HP, Dano 65 e ondas sísmicas de stagger.' },
      dr_peste: { name: '🧪 Doutor da Peste (Mago Arcano)', msg: 'Classe selecionada: Ataque à distância (5.2m), raios arcanos em zigue-zague e vampirismo.' },
      profanador: { name: '🗡️ Profanador (Ladrão de Tumbas)', msg: 'Classe selecionada: Velocidade furiosa (+35%), Dash de Hades (Shift/RMB) e clones de sombra.' }
    };

    const sel = archetypesMeta[archetypeKey];
    if (btnConfirm && sel) {
      btnConfirm.disabled = false;
      if (notice) notice.textContent = sel.msg;
      this.soundFX.playSlash(archetypeKey, 1);
    }
  }

  async executeHeroicAscension() {
    if (!this.selectedAscensionClass) {
      this.selectedAscensionClass = 'cavaleiro_negro';
    }
    if (this.scoreState.isGeneratingPerlinMap) return;

    this.scoreState.isGeneratingPerlinMap = true;
    this.isAscensionPortalReady = false;
    this.isGamePaused = true; // MANTÉM PAUSADO DURANTE TODO O CARREGAMENTO

    this.closeAscensionModal();

    // 1. Exibe a tela de carregamento gótica (Loading Overlay)
    this.showLoadingScreen(12, 'Registrando Incursão & Ascensão no DexieDB...');
    await new Promise(r => setTimeout(r, 60));

    try {
      this.soundFX.playAscensionPortal();
      this.heroArchetype = this.selectedAscensionClass;

      // 2. Transmuta a Árvore de Milestones do TAB para a linhagem da nova classe
      if (this.CharacterRegistry?.heroes[this.heroArchetype]?.milestones) {
        this.milestones = JSON.parse(JSON.stringify(this.CharacterRegistry.heroes[this.heroArchetype].milestones));
      }
      this.updateCharacterSheetUI();
      this.renderMilestonesUI();

      // 3. Persiste a Incursão Consagrada no DexieDB (IndexedDB Sovereign)
      try {
        await DungeonStorage.salvarIncursao({
          tipo: 'ascensao_consagrada',
          score: this.scoreState.score,
          abates: this.scoreState.totalKills,
          onda: this.waveState.currentWave,
          estratoOrigem: 'estrato_1_cripta',
          estratoDestino: 'estrato_2_abatedouro',
          recursos: { ...this.economy },
          classeEscolhida: this.heroArchetype,
          milestones: this.milestones.filter(m => m.unlocked).map(m => m.id)
        });
      } catch (e) {
        console.warn('[DungeonRuntime] Alerta ao persistir no Dexie:', e);
      }

      this.updateLoadingScreen(28, 'Purgando resíduos e entidades do Estrato I (Zero Leaks)...');
      await new Promise(r => setTimeout(r, 80));

      // 3. Aplica atributos GURPS e recalcula stats da nova classe
      const heroDef = CharacterRegistry.heroes[this.heroArchetype];
      if (heroDef?.rpgAttributes) {
        this.rpgStats = { ...heroDef.rpgAttributes };
      }
      this.combatStats.strikeTierName = heroDef.nome;
      this.burstState.specialCost = heroDef.specialSkillCost || 30;
      this.recalculateDerivedStats();

      // 4. Purga completa de memória Three.js e modelos anteriores
      this.clearMap();

      this.updateLoadingScreen(50, `Forjando avatar 3D: ${this.combatStats.strikeTierName}...`);
      await this._switchHeroVisualModel(this.heroArchetype);

      // 5. Gera novo Estrato II via Perlin com Semente Única
      this.scoreState.perlinGenerationsCount += 1;
      const newSeed = Math.floor(100000 + Math.random() * 899999);
      this.scoreState.lastPerlinSeed = newSeed;
      const increment = 1000 + (this.scoreState.perlinGenerationsCount - 1) * 350;
      this.scoreState.targetPerlinScore += increment;

      const densities = ['balanced', 'dense', 'sparse'];
      const chosenDensity = densities[this.scoreState.perlinGenerationsCount % densities.length];

      this.currentStratumId = 'estrato_2_abatedouro';
      const sel = document.getElementById('selectDungeonStratum');
      if (sel) sel.value = 'estrato_2_abatedouro';

      this.updateLoadingScreen(72, `Invocando Semente Perlin #${newSeed} (Densidade ${chosenDensity})...`);
      await new Promise(r => setTimeout(r, 60));

      const generatedMap = ProceduralActGenerator.generateMapData({
        seed: newSeed,
        archetypeId: 'dungeon_slaughter',
        borderMode: 'clausura_dungeon',
        density: chosenDensity,
        projectDesc: { id: 'dungeon', nome: 'DUNGEON VOID' },
        sceneDesc: {
          id: 'estrato_2_abatedouro',
          nome: `Estrato II · Abatedouro Perlin #${newSeed}`
        }
      });

      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem('fbx_forge_map_dungeon_estrato_2_abatedouro', JSON.stringify(generatedMap));
        }
      } catch (e) {
        console.warn('[DungeonRuntime] Aviso ao salvar mapa Perlin no localStorage:', e);
      }

      this.player.x = 12;
      this.player.z = 12;
      this.updatePlayerVisualPosition();

      this.updateLoadingScreen(88, 'Erguendo arquitetura gótica e Altar Torus 4x4...');
      await this.renderMapData(generatedMap);

      const telemetryObj = document.getElementById('telemetryObjectCount');
      const telemetryLights = document.getElementById('telemetryLightsCount');
      if (telemetryObj) telemetryObj.textContent = this.mapGroup.children.length;
      if (telemetryLights) telemetryLights.textContent = this.dynamicLights.length;

      // Alinha câmera isométrica
      this.camera.zoom = 1.15;
      this.camera.updateProjectionMatrix();

      // 6. CARREGAMENTO 100% CONCLUÍDO
      this.updateLoadingScreen(100, 'Estrato II Consagrado a 100%. Iniciando Incursão...');
      await new Promise(r => setTimeout(r, 450)); // Pausa visual para ver 100%

      // Oculta a tela de loading com fade-out
      const loadingOverlay = document.getElementById('dungeonLoadingOverlay');
      if (loadingOverlay) {
        loadingOverlay.classList.add('fade-out');
      }

      // 7. DESPAUSA O JOGO E INICIA A INCURSÃO NOVO ESTRATO
      this.isGamePaused = false;
      this.tweenCameraToPlayer({ targetZoom: 3.15, durationMs: 1200 });
      this.updateCombatHUD();
      this.updateCharacterSheetUI();
      this.renderMilestonesUI();
      this.showWaveNotification(`👑 ENCARNADO COMO ${this.combatStats.strikeTierName.toUpperCase()} · BEM-VINDO AO ABATEDOURO!`);

      // Inicia a primeira onda do Estrato II
      await this.startWave(1);
    } catch (err) {
      console.error('[DungeonRuntime] Erro crítico na ascensão heroica:', err);
      this.isGamePaused = false;
      const loadingOverlay = document.getElementById('dungeonLoadingOverlay');
      if (loadingOverlay) loadingOverlay.classList.add('fade-out');
    } finally {
      this.scoreState.isGeneratingPerlinMap = false;
    }
  }

  async _switchHeroVisualModel(archetypeKey) {
    if (!this.player || !this.player.root) return;

    const isGLB = archetypeKey === 'dr_peste' || archetypeKey === 'cavaleiro_negro' || archetypeKey === 'profanador';
    const targetPath = archetypeKey === 'dr_peste'
      ? './assets/characters/models/dr_peste.glb'
      : (archetypeKey === 'cavaleiro_negro'
        ? './assets/characters/models/cavaleiro_negro.glb'
        : (archetypeKey === 'profanador'
          ? './assets/characters/models/profanador.glb'
          : './assets/characters/models/tier2_ceifador_carnical.fbx'));

    try {
      const fbxLoader = new THREE.FBXLoader();
      let heroModel = null;
      let nativeAnimations = [];

      if (isGLB) {
        const glbCandidates = [
          `/apps/shared/assets/models/${archetypeKey}.glb`,
          targetPath
        ];
        let gltf = null;
        for (const cand of glbCandidates) {
          try {
            gltf = await this.loadGLTF(cand);
            if (gltf) break;
          } catch (_) {}
        }
        if (!gltf) throw new Error(`Falha ao carregar modelo GLB: ${targetPath}`);
        
        // PUREZA THREE.JS: SkeletonUtils.clone é OBRIGATÓRIO para SkinnedMeshes com esqueletos
        heroModel = THREE.SkeletonUtils ? THREE.SkeletonUtils.clone(gltf.scene) : gltf.scene.clone(true);
        nativeAnimations = gltf.animations || [];
      } else {
        heroModel = await new Promise((resolve, reject) => {
          fbxLoader.load(targetPath, resolve, undefined, reject);
        });
      }

      if (!heroModel) return;

      // Imunização de Frustum Culling e Configuração PBR dos Materiais
      heroModel.traverse((child) => {
        if (child.isMesh || child.isSkinnedMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          child.frustumCulled = false; // GARANTE que o modelo nunca suma no Three.js

          if (isGLB) {
            if (child.material) {
              child.material.skinning = true;
              child.material.needsUpdate = true;
              if (archetypeKey === 'dr_peste') {
                // TINT VERDE REMOVIDO: Texturas originais PBR sem saturação artificial
                child.material.emissive = new THREE.Color(0x000000);
                child.material.emissiveIntensity = 0.0;
                child.material.roughness = 0.65;
                child.material.metalness = 0.30;
              } else if (archetypeKey === 'cavaleiro_negro') {
                child.material.emissive = new THREE.Color(0x38200f);
                child.material.emissiveIntensity = 0.25;
                child.material.metalness = 0.70;
                child.material.roughness = 0.50;
              } else if (archetypeKey === 'profanador') {
                child.material.emissive = new THREE.Color(0x1e1035);
                child.material.emissiveIntensity = 0.15;
                child.material.metalness = 0.40;
                child.material.roughness = 0.60;
              }
            }
          }
        }
      });

      if (!isGLB) {
        const atlasTexture = await this.getCharacterAtlasTexture();
        heroModel.traverse((child) => {
          if (child.isMesh || child.isSkinnedMesh) {
            if (atlasTexture) {
              child.material = new THREE.MeshStandardMaterial({
                map: atlasTexture,
                roughness: 0.6,
                metalness: 0.2,
                emissive: new THREE.Color(0x000000),
                emissiveIntensity: 0.0,
                skinning: true
              });
            }
          }
        });
      }

      // Normalização da altura métrica após atualização de matrizes (Escalas calibradas maiores)
      heroModel.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(heroModel);
      const sizeY = box.max.y - box.min.y;
      const targetHeight = archetypeKey === 'cavaleiro_negro'
        ? 3.75
        : (archetypeKey === 'dr_peste'
          ? 3.40
          : (archetypeKey === 'profanador' ? 3.05 : 2.80));
      const scaleFactor = sizeY > 0 ? (targetHeight / sizeY) : (isGLB ? targetHeight : 0.032);
      heroModel.scale.set(scaleFactor, scaleFactor, scaleFactor);

      if (this.player.mixer) {
        this.player.mixer.stopAllAction();
        this.player.mixer = null;
      }

      const mixer = new THREE.AnimationMixer(heroModel);
      this.player.mixer = mixer;
      this.player.actions = {};

      const loadAnim = (name, filename) => {
        return new Promise((resolve) => {
          const candidates = [
            `/apps/shared/assets/animations/${filename}`,
            `./assets/characters/animations/${filename}`
          ];
          const tryNext = (idx) => {
            if (idx >= candidates.length) return resolve();
            fbxLoader.load(candidates[idx], (animFbx) => {
              if (animFbx.animations && animFbx.animations.length > 0) {
                const clip = animFbx.animations[0];
                clip.name = name;

                if (isGLB) {
                  // RETARGETING DINÂMICO FBX -> GLB (Normalização de unidades centímetros -> metros)
                  const adaptedTracks = [];
                  const baseGlbHipsY = archetypeKey === 'cavaleiro_negro' ? 0.544 : (archetypeKey === 'dr_peste' ? 0.502 : 0.535);
                  clip.tracks.forEach(t => {
                    if (t.name === 'mixamorigHips.position' || t.name === 'mixamorig:Hips.position') {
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
                  const adaptedClip = new THREE.AnimationClip(name, clip.duration, adaptedTracks);
                  this.player.actions[name] = mixer.clipAction(adaptedClip);
                } else {
                  this.player.actions[name] = mixer.clipAction(clip);
                }
                resolve();
              } else {
                tryNext(idx + 1);
              }
            }, undefined, () => tryNext(idx + 1));
          };
          tryNext(0);
        });
      };

      // CANÔNICO: As Animações Compartilhadas Carregadas da Fonte Única Soberana
      await Promise.all([
        loadAnim('idle', 'anim_idle.fbx'),
        loadAnim('walk', 'anim_walk.fbx'),
        loadAnim('attack', 'anim_attack.fbx'),
        loadAnim('attack_raios', 'anim_attack_raios.fbx'),
        loadAnim('work', 'anim_work.fbx'),
        loadAnim('death', 'anim_death.fbx')
      ]);

      if (this.player.actions.attack) {
        this.player.actions.attack.setLoop(THREE.LoopOnce, 1);
        this.player.actions.attack.clampWhenFinished = true;
      }

      if (this.player.actions.attack_raios) {
        this.player.actions.attack_raios.setLoop(THREE.LoopOnce, 1);
        this.player.actions.attack_raios.clampWhenFinished = true;
      }
      if (this.player.actions.death) {
        this.player.actions.death.setLoop(THREE.LoopOnce, 1);
        this.player.actions.death.clampWhenFinished = true;
      }
      if (this.player.actions.work) {
        this.player.actions.work.setLoop(THREE.LoopRepeat);
      }
      if (this.player.actions.idle) {
        this.player.actions.idle.play();
        this.player.currentAction = this.player.actions.idle;
      }

      if (this.player.visualModel) {
        this.player.root.remove(this.player.visualModel);
        this.player.visualModel = null;
      }
      this.player.visualModel = heroModel;
      this.player.root.add(heroModel);
      heroModel.position.set(0, 0, 0);

      // Recalibra anel de alcance e cores do golpe
      if (this.player.rangeRing) {
        const ringScale = this.combatStats.attackRange / 2.95;
        this.player.rangeRing.scale.set(ringScale, ringScale, 1);
      }
      if (this.player.slashArc?.material) {
        const slashCol = archetypeKey === 'dr_peste' ? 0x10b981 : (archetypeKey === 'cavaleiro_negro' ? 0xf59e0b : 0xa855f7);
        this.player.slashArc.material.color.setHex(slashCol);
      }

      console.log(`⚔️ [DungeonRuntime] Avatar Heroico Transformado com Sucesso: ${archetypeKey} (${isGLB ? 'GLB nativo' : 'FBX'})`);
    } catch (e) {
      console.warn('[DungeonRuntime] Falha ao trocar avatar heroico:', e);
    }
  }

  async selectHeroArchetypeDirectly(archetypeKey) {
    if (!CharacterRegistry.heroes[archetypeKey]) return;
    this.heroArchetype = archetypeKey;
    if (CharacterRegistry.heroes[archetypeKey]?.milestones) {
      this.milestones = JSON.parse(JSON.stringify(CharacterRegistry.heroes[archetypeKey].milestones));
    }
    const heroDef = CharacterRegistry.heroes[archetypeKey];
    if (heroDef?.rpgAttributes) {
      this.rpgStats = { ...heroDef.rpgAttributes };
    }
    this.combatStats.strikeTierName = heroDef.nome;
    this.burstState.specialCost = heroDef.specialSkillCost || 30;
    this.recalculateDerivedStats();
    await this._switchHeroVisualModel(archetypeKey);
    this.updateCharacterSheetUI(true);
    this.renderMilestonesUI();
    this.updateCombatHUD();
    this.showWaveNotification(`⚔️ Linhagem Consagrada: ${heroDef.nome.toUpperCase()}`);
  }

  showWaveNotification(texto) {
    const banner = document.getElementById('waveNotificationBanner');
    const textEl = document.getElementById('waveNotificationText');
    if (banner && textEl) {
      textEl.textContent = texto;
      banner.classList.remove('hidden');
      if (this._waveBannerTimer) clearTimeout(this._waveBannerTimer);
      this._waveBannerTimer = setTimeout(() => {
        banner.classList.add('hidden');
      }, 2800);
    }
  }

  showHarvestToast(title, details) {
    const toast = document.getElementById('altarHarvestToast');
    const toastDetails = document.getElementById('harvestToastDetails');
    if (toast && toastDetails) {
      const titleEl = toast.querySelector('.harvest-toast-title');
      if (titleEl && title) titleEl.textContent = title;
      toastDetails.textContent = details;
      toast.classList.remove('hidden');
      if (this._harvestToastTimer) clearTimeout(this._harvestToastTimer);
      this._harvestToastTimer = setTimeout(() => {
        toast.classList.add('hidden');
      }, 4200);
    }
  }

  async startWave(waveNum) {
    this.waveState.currentWave = waveNum;
    this.waveState.isSpawningWave = true;

    const isStratum2 = this.currentStratumId === 'estrato_2_abatedouro';
    // Curva de horda calibrada: começa em 2 inimigos e cresce gradualmente até o limite tático de 7 simultâneos
    const countToSpawn = Math.min(7, 1 + Math.ceil(waveNum * 0.75) + (isStratum2 ? 1 : 0));
    const hasElite = (waveNum >= 3 && waveNum % 2 === 1) || (isStratum2 && waveNum >= 2);

    this.waveState.monstersAlive = countToSpawn;
    this.waveState.totalKilledInWave = 0;
    this.updateCombatHUD();

    this.showWaveNotification(`🌊 ONDA ${waveNum} INICIADA (${countToSpawn} INIMIGOS${hasElite ? ' + 💀 EXECUTOR ELITE' : ''})`);

    // Posições radiais táticas dispersas no grid (elimina a fila reta!)
    const gridDim = this.terrainGrid ? this.terrainGrid.length : GRID_SIZE;
    const halfGrid = (gridDim * 0.5) - 0.5;
    const pX = this.player?.x || halfGrid;
    const pZ = this.player?.z || halfGrid;
    const angleStep = (Math.PI * 2) / countToSpawn;
    const baseRadius = 7.5;

    for (let i = 0; i < countToSpawn; i++) {
      const angle = i * angleStep + (Math.random() - 0.5) * 0.45;
      const dist = baseRadius + (Math.random() - 0.5) * 2.5;
      const targetCol = Math.max(3, Math.min(gridDim - 4, Math.round(pX + (Math.cos(angle) * dist) / TILE_SIZE)));
      const targetRow = Math.max(3, Math.min(gridDim - 4, Math.round(pZ + (Math.sin(angle) * dist) / TILE_SIZE)));
      const spawnAsElite = hasElite && i === countToSpawn - 1;

      const wx = (targetCol - halfGrid) * TILE_SIZE;
      const wz = (targetRow - halfGrid) * TILE_SIZE;

      // 1. Abre portal rúnico carmesim no piso
      this.spawnSummonRunicPortal(wx, wz, 0.75);

      // 2. Invocação escalonada (stagger delay de 280ms)
      await new Promise(r => setTimeout(r, 280));
      await this.spawnMonster(targetCol, targetRow, spawnAsElite);
    }
    this.waveState.isSpawningWave = false;
    this.checkWaveProgression();
  }

  updatePlayerCombat(delta) {
    if (!this.player || !this.player.root) return;

    // Regeneração contínua de Burst (Vigor Especial)
    if (this.burstState) {
      this.burstState.current = Math.min(this.burstState.max, this.burstState.current + (this.burstState.regenRate || 8.5) * delta);
    }

    if (this.scoreState.comboTimer > 0) {
      this.scoreState.comboTimer = Math.max(0, this.scoreState.comboTimer - delta);
      if (this.scoreState.comboTimer <= 0) {
        this.scoreState.combo = 1;
      }
    }

    if (this.combatStats.cooldown > 0) {
      this.combatStats.cooldown = Math.max(0, this.combatStats.cooldown - delta);
    }
    if (this.combatStats.attackAnimTimer > 0) {
      this.combatStats.attackAnimTimer = Math.max(0, this.combatStats.attackAnimTimer - delta);
      if (this.combatStats.attackAnimTimer <= 0 && !this.isPlayerDead) {
        const isMoving = Boolean(
          this.keysPressed['KeyW'] || this.keysPressed['KeyS'] || 
          this.keysPressed['KeyA'] || this.keysPressed['KeyD'] ||
          this.keysPressed['ArrowUp'] || this.keysPressed['ArrowDown'] ||
          this.keysPressed['ArrowLeft'] || this.keysPressed['ArrowRight']
        );
        if (isMoving && this.player.actions?.walk) {
          this.player.currentAction?.fadeOut(0.12);
          this.player.actions.walk.reset().fadeIn(0.12).play();
          this.player.currentAction = this.player.actions.walk;
        } else if (this.player.actions?.idle) {
          this.player.currentAction?.fadeOut(0.18);
          this.player.actions.idle.reset().fadeIn(0.18).play();
          this.player.currentAction = this.player.actions.idle;
        }
      }
    }
    if (this.combatStats.slashFadeTimer > 0 && this.player.slashArc) {
      this.combatStats.slashFadeTimer = Math.max(0, this.combatStats.slashFadeTimer - delta);
      this.player.slashArc.material.opacity = (this.combatStats.slashFadeTimer / 0.24) * 0.85;
      if (this.combatStats.slashFadeTimer <= 0) {
        this.player.slashArc.visible = false;
      }
    }
    if (this.combatStats.shockwaveTimer > 0 && this.player.shockwaveRing) {
      this.combatStats.shockwaveTimer = Math.max(0, this.combatStats.shockwaveTimer - delta);
      const progress = 1 - (this.combatStats.shockwaveTimer / 0.32);
      const maxScale = 1.6 + this.combatStats.strikeTier * 0.65;
      const s = 0.8 + progress * maxScale;
      this.player.shockwaveRing.scale.set(s, s, 1);
      this.player.shockwaveRing.material.opacity = (1 - progress) * 0.8;
      if (this.combatStats.shockwaveTimer <= 0) {
        this.player.shockwaveRing.visible = false;
      }
    }

    // Auto-Ataque quando qualquer monstro vivo entra no perímetro de corte
    if (this.combatStats.autoAttack && this.combatStats.cooldown <= 0) {
      const pPos = this.player.root.position;
      let closestMonster = null;
      let minDist = this.combatStats.attackRange;

      for (const m of this.monsters) {
        if (m.isDead || !m.root) continue;
        const d = Math.hypot(m.root.position.x - pPos.x, m.root.position.z - pPos.z);
        if (d <= minDist) {
          minDist = d;
          closestMonster = m;
        }
      }

      if (closestMonster) {
        this.playerAttack(closestMonster);
      }
    }
  }

  // ================= SISTEMA DE MAGIAS, RAIOS & PARTÍCULAS THREE.JS =================

  spawnArcaneLightning(startPos, endPos, color = 0x34d399) {
    const points = [];
    const segments = 8;
    const startY = (startPos.y || 1.1) + 1.4;
    const endY = (endPos.y || 0) + 1.2;
    const dx = endPos.x - startPos.x;
    const dy = endY - startY;
    const dz = endPos.z - startPos.z;

    points.push(new THREE.Vector3(startPos.x, startY, startPos.z));

    for (let i = 1; i < segments; i++) {
      const t = i / segments;
      const jitterX = (Math.random() - 0.5) * 0.42;
      const jitterY = (Math.random() - 0.5) * 0.35;
      const jitterZ = (Math.random() - 0.5) * 0.42;

      points.push(new THREE.Vector3(
        startPos.x + dx * t + jitterX,
        startY + dy * t + jitterY,
        startPos.z + dz * t + jitterZ
      ));
    }

    points.push(new THREE.Vector3(endPos.x, endY, endPos.z));

    const geo = new THREE.BufferGeometry().setFromPoints(points);
    const mat = new THREE.LineBasicMaterial({
      color: color,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      linewidth: 2
    });

    const line = new THREE.Line(geo, mat);
    this.scene.add(line);

    this.arcaneRays.push({
      line,
      life: 0.16,
      maxLife: 0.16
    });

    this.spawnMagicParticles(endPos, 14, color);
  }

  spawnMagicParticles(pos, count = 14, color = 0x34d399) {
    if (!this._sharedParticleGeo) {
      this._sharedParticleGeo = new THREE.OctahedronGeometry(0.09, 0);
    }
    const baseY = (pos.y || 0) + 1.1;

    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: color,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending
      });
      const mesh = new THREE.Mesh(this._sharedParticleGeo, mat);
      mesh.position.set(
        pos.x + (Math.random() - 0.5) * 0.25,
        baseY + (Math.random() - 0.5) * 0.35,
        pos.z + (Math.random() - 0.5) * 0.25
      );

      const angle = Math.random() * Math.PI * 2;
      const speed = 2.2 + Math.random() * 3.5;
      const vx = Math.cos(angle) * speed;
      const vy = 1.4 + Math.random() * 3.0;
      const vz = Math.sin(angle) * speed;

      this.scene.add(mesh);
      this.magicParticles.push({
        mesh,
        mat,
        vx,
        vy,
        vz,
        life: 0.32 + Math.random() * 0.18,
        maxLife: 0.45
      });
    }
  }

  triggerWhirlwind() {
    this.whirlwindState.active = true;
    this.whirlwindState.timer = this.whirlwindState.duration;

    if (this.player.whirlwindRing) {
      this.player.whirlwindRing.visible = true;
      this.player.whirlwindRing.scale.set(0.7, 0.7, 1);
      this.player.whirlwindRing.material.opacity = 0.95;
    }

    this.soundFX.playWhirlwind();
    this.spawnMagicParticles(this.player.root.position, 18, 0xef4444);
  }

  performProfanadorDash() {
    if (!this.player || !this.player.root) return;
    if (this.dashState.cooldown > 0 || this.dashState.active) return;

    let dx = 0;
    let dz = 0;
    if (this.keysPressed['KeyW'] || this.keysPressed['ArrowUp']) { dx -= 1; dz -= 1; }
    if (this.keysPressed['KeyS'] || this.keysPressed['ArrowDown']) { dx += 1; dz += 1; }
    if (this.keysPressed['KeyA'] || this.keysPressed['ArrowLeft']) { dx -= 1; dz += 1; }
    if (this.keysPressed['KeyD'] || this.keysPressed['ArrowRight']) { dx += 1; dz += 1; }

    if (dx === 0 && dz === 0) {
      const rotY = this.player.visualModel?.rotation.y || 0;
      dx = Math.sin(rotY);
      dz = Math.cos(rotY);
    }

    const len = Math.hypot(dx, dz) || 1;
    this.dashState.dirX = dx / len;
    this.dashState.dirZ = dz / len;
    this.dashState.active = true;
    this.dashState.timer = this.dashState.duration;
    this.dashState.cooldown = this.dashState.maxCooldown;
    this.dashState.ghostTimer = 0;

    this.player.isInvulnerableDuringDash = true;
    this.soundFX.playDash();

    this.spawnDashGhost();
    this.spawnMagicParticles(this.player.root.position, 12, 0xa855f7);
  }

  spawnDashGhost() {
    if (!this.player || !this.player.visualModel) return;

    if (!this._sharedDashGhostGeo) {
      this._sharedDashGhostGeo = new THREE.CylinderGeometry(0.42, 0.52, 2.1, 12);
    }
    const ghostMat = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending
    });
    const ghostMesh = new THREE.Mesh(this._sharedDashGhostGeo, ghostMat);
    ghostMesh.position.copy(this.player.root.position);
    ghostMesh.position.y += 1.05;
    ghostMesh.rotation.y = this.player.visualModel.rotation.y;

    this.scene.add(ghostMesh);
    this.dashGhosts.push({
      mesh: ghostMesh,
      mat: ghostMat,
      life: 0.22,
      maxLife: 0.22
    });
  }

  updateHeroSpecialFx(delta) {
    // 0. Portais Rúnicos de Invocação (Sincronizados a 60 FPS no RAF, sem timer externo)
    for (let i = this.runicPortals.length - 1; i >= 0; i--) {
      const p = this.runicPortals[i];
      p.life -= delta;
      p.time += delta;
      const progress = 1 - (p.life / p.maxLife);
      const pulse = 1.0 + Math.sin(p.time * 16.0) * 0.22;
      p.ring.scale.set(pulse, pulse, pulse);
      p.mat.opacity = Math.max(0, 0.85 * (1 - progress));
      if (p.life <= 0) {
        if (p.ring.parent) p.ring.parent.remove(p.ring);
        p.geo.dispose();
        p.mat.dispose();
        this.runicPortals.splice(i, 1);
      }
    }

    // 1. Raios Arcanos
    for (let i = this.arcaneRays.length - 1; i >= 0; i--) {
      const r = this.arcaneRays[i];
      r.life -= delta;
      const alpha = Math.max(0, r.life / r.maxLife);
      if (r.line?.material) r.line.material.opacity = alpha * 0.95;
      if (r.life <= 0) {
        if (r.line) { this.scene.remove(r.line); r.line.geometry.dispose(); r.line.material.dispose(); }
        this.arcaneRays.splice(i, 1);
      }
    }

    // 2. Partículas Mágicas
    for (let i = this.magicParticles.length - 1; i >= 0; i--) {
      const p = this.magicParticles[i];
      p.life -= delta;
      p.mesh.position.x += p.vx * delta;
      p.mesh.position.y += p.vy * delta;
      p.mesh.position.z += p.vz * delta;
      p.vy -= 9.8 * delta;
      const alpha = Math.max(0, p.life / p.maxLife);
      p.mat.opacity = alpha;
      p.mesh.scale.set(alpha, alpha, alpha);

      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        p.mat.dispose();
        this.magicParticles.splice(i, 1);
      }
    }

    // 3. Clones Fantasmas do Dash de Hades
    for (let i = this.dashGhosts.length - 1; i >= 0; i--) {
      const g = this.dashGhosts[i];
      g.life -= delta;
      const alpha = Math.max(0, g.life / g.maxLife);
      g.mat.opacity = alpha * 0.72;
      if (g.life <= 0) {
        this.scene.remove(g.mesh);
        g.mat.dispose();
        this.dashGhosts.splice(i, 1);
      }
    }

    // 4. Rodopio do Cavaleiro Negro
    if (this.whirlwindState.active) {
      this.whirlwindState.timer -= delta;
      if (this.player.visualModel) {
        this.player.visualModel.rotation.y += this.whirlwindState.rotationSpeed * delta;
      }
      if (this.player.whirlwindRing) {
        const progress = 1 - (this.whirlwindState.timer / this.whirlwindState.duration);
        const s = 0.7 + progress * 0.65;
        this.player.whirlwindRing.scale.set(s, s, 1);
        this.player.whirlwindRing.rotation.z += 12.0 * delta;
        this.player.whirlwindRing.material.opacity = (1 - progress) * 0.95;
      }
      if (this.whirlwindState.timer <= 0) {
        this.whirlwindState.active = false;
        if (this.player.whirlwindRing) this.player.whirlwindRing.visible = false;
      }
    }

    // 5. Cooldown do Dash
    if (this.dashState.cooldown > 0) {
      this.dashState.cooldown = Math.max(0, this.dashState.cooldown - delta);
    }

    // 6. Movimentação do Dash de Hades
    if (this.dashState.active) {
      this.dashState.timer -= delta;
      this.dashState.ghostTimer += delta;

      if (this.dashState.ghostTimer >= 0.035) {
        this.dashState.ghostTimer = 0;
        this.spawnDashGhost();
      }

      const dashSpeed = this.player.speed * this.dashState.speedMultiplier;
      const stepX = this.dashState.dirX * dashSpeed;
      const stepZ = this.dashState.dirZ * dashSpeed;

      if (this.canPlayerStandAt(this.player.x + stepX, this.player.z + stepZ)) {
        this.player.x += stepX;
        this.player.z += stepZ;
      } else if (this.canPlayerStandAt(this.player.x + stepX, this.player.z)) {
        this.player.x += stepX;
      } else if (this.canPlayerStandAt(this.player.x, this.player.z + stepZ)) {
        this.player.z += stepZ;
      }

      this.updatePlayerVisualPosition();

      // Dash Strike: corta inimigos no caminho com crítico
      const pPos = this.player.root.position;
      this.monsters.forEach(m => {
        if (m.isDead || m.dashHitCooldown > 0) return;
        const d = Math.hypot(m.root.position.x - pPos.x, m.root.position.z - pPos.z);
        if (d <= 2.2) {
          m.dashHitCooldown = 0.35;
          const critDmg = Math.round(this.combatStats.damage * 1.85);
          m.hp = Math.max(0, m.hp - critDmg);
          m.updateHpBar(m.hp, m.maxHp);
          m.knockbackVx = this.dashState.dirX * 5.8;
          m.knockbackVz = this.dashState.dirZ * 5.8;
          m.hitStaggerTimer = 0.35;
          this.soundFX.playHitImpact(true);
          this.spawnFloatingPopup({ x: m.root.position.x, y: 2.1, z: m.root.position.z }, `⚡ DASH -${critDmg}!`, '#c084fc');
          if (m.hp <= 0) this.onMonsterDefeated(m);
        }
      });

      if (this.dashState.timer <= 0) {
        this.dashState.active = false;
        this.player.isInvulnerableDuringDash = false;
      }
    }
  }

  // ================= SISTEMA GURPS: RECÁLCULO DE ATRIBUTOS DERIVADOS =================
  recalculateDerivedStats() {
    const heroDef = CharacterRegistry.heroes[this.heroArchetype] || CharacterRegistry.heroes.sobrevivente;
    const baseStats = heroDef.stats;

    // FORÇA: Amplia dano base (+2.5 por ponto acima de 10) e capacidade de corpos
    const forDiff = (this.rpgStats.forca || 10) - 10;
    const weaponDmg = this.equippedGear.weapon?.bonusDmg || 0;
    this.combatStats.damage = Math.max(15, Math.round(baseStats.damage + forDiff * 2.5 + weaponDmg));

    // VITALIDADE: Amplia HP Máximo (+12 por ponto acima de 10) e cura de Altar
    const vitDiff = (this.rpgStats.vitalidade || 10) - 10;
    const armorHp = this.equippedGear.armor?.bonusHp || 0;
    const prevMaxHp = this.playerMaxHp;
    this.playerMaxHp = Math.max(80, Math.round(baseStats.maxHp + vitDiff * 12 + armorHp));
    if (this.playerMaxHp > prevMaxHp) {
      this.playerHp += (this.playerMaxHp - prevMaxHp);
    }
    this.playerHp = Math.min(this.playerMaxHp, this.playerHp);

    // DESTREZA: Amplia velocidade (+2% por ponto), crítico (+1.5% por ponto) e recarga de Burst
    const desDiff = (this.rpgStats.destreza || 10) - 10;
    const speedBonus = (this.equippedGear.armor?.speedBonus || 0) + (this.equippedGear.weapon?.speedBonus || 0);
    if (this.player) {
      this.player.speed = baseStats.speed * (1 + desDiff * 0.02) + speedBonus;
    }
    const critBonus = this.equippedGear.weapon?.critChanceBonus || 0;
    this.combatStats.critChance = Math.min(0.85, (baseStats.critChance || 0.05) + desDiff * 0.015 + critBonus);

    const burstRegenBonus = this.equippedGear.armor?.burstRegenBonus || 0;
    this.burstState.regenRate = 8.5 * (1 + desDiff * 0.04) + burstRegenBonus;

    // ARMADURA: Mitigação passiva da classe + bônus de equipamento
    const armorBonus = this.equippedGear.armor?.armaduraBonus || 0;
    this.damageReduction = Math.min(0.75, (this.rpgStats.armadura || 0.05) + armorBonus);

    // Custo de Burst da Skill Especial
    const burstCostMod = this.equippedGear.weapon?.burstCostMod || 0;
    this.burstState.specialCost = Math.max(12, (heroDef.specialSkillCost || 30) + burstCostMod);

    this.updateCombatHUD();
    this.updateCharacterSheetUI(true);
    this.renderMilestonesUI(true);
  }

  evolveAttribute(attrKey) {
    const costs = {
      forca: { carne: 4, ossos: 0, essencia: 0, name: 'FORÇA' },
      destreza: { carne: 0, ossos: 0, essencia: 4, name: 'DESTREZA' },
      vitalidade: { carne: 0, ossos: 4, essencia: 0, name: 'VITALIDADE' }
    };
    const cfg = costs[attrKey];
    if (!cfg) return;

    if (
      this.economy.carne < cfg.carne ||
      this.economy.ossos < cfg.ossos ||
      this.economy.essencia < cfg.essencia
    ) {
      this.soundFX.playUiClick?.();
      if (this.player?.root) {
        this.spawnFloatingPopup(
          { x: this.player.root.position.x, y: 2.5, z: this.player.root.position.z },
          `Recursos Insuficientes para ${cfg.name}!`,
          '#f87171'
        );
      }
      return;
    }

    this.economy.carne -= cfg.carne;
    this.economy.ossos -= cfg.ossos;
    this.economy.essencia -= cfg.essencia;
    this.rpgStats[attrKey] = (this.rpgStats[attrKey] || 10) + 1;

    this.soundFX.playMilestoneUnlock?.();
    if (this.player?.root) {
      this.spawnFloatingPopup(
        { x: this.player.root.position.x, y: 2.7, z: this.player.root.position.z },
        `✨ ${cfg.name} ELEVADA PARA ${this.rpgStats[attrKey]}!`,
        '#fbbf24'
      );
    }

    this.recalculateDerivedStats();
    this.updateAltarHUD();
  }

  // ================= SISTEMA DE LOOT & INVENTÁRIO (MOCHILA DE RELÍQUIAS) =================
  spawnLootDrop(forcedItem = null) {
    const catalog = CharacterRegistry.gearLootCatalog || [];
    if (catalog.length === 0) return null;
    const item = forcedItem || catalog[Math.floor(Math.random() * catalog.length)];

    if (this.inventory.length >= 8) {
      if (this.player?.root) {
        this.spawnFloatingPopup(
          { x: this.player.root.position.x, y: 2.8, z: this.player.root.position.z },
          `⚠️ MOCHILA CHEIA! Relíquia perdida no Vazio.`,
          '#ef4444'
        );
      }
      return null;
    }

    this.inventory.push(item);
    this.soundFX.playMilestoneUnlock?.();

    if (this.player?.root) {
      this.spawnFloatingPopup(
        { x: this.player.root.position.x, y: 2.8, z: this.player.root.position.z },
        `🎁 RELÍQUIA PILHADA: ${item.icone} ${item.nome}! [TAB/I]`,
        '#fbbf24'
      );
    }

    const btnTab = document.getElementById('btnToggleEconomy');
    if (btnTab) {
      btnTab.textContent = `🏛️ Milestones & Mochila (${this.inventory.length})`;
    }

    this.renderInventoryUI();
    return item;
  }

  renderInventoryUI() {
    const grid = document.getElementById('inventorySlotsGrid');
    const badge = document.getElementById('inventoryCountBadge');
    const inspector = document.getElementById('inventoryItemInspector');
    if (badge) badge.textContent = `${this.inventory.length} / 8`;
    if (!grid) return;

    grid.innerHTML = '';
    const totalSlots = 8;
    for (let i = 0; i < totalSlots; i++) {
      const item = this.inventory[i];
      const slot = document.createElement('div');
      slot.className = 'inventory-slot';

      if (item) {
        slot.classList.add(item.raridade || 'raro');
        if (this.selectedInventoryIndex === i) slot.classList.add('selected');
        const dotColor = item.raridade === 'ancestral' ? '#fbbf24' : (item.raridade === 'epico' ? '#c084fc' : '#38bdf8');
        slot.innerHTML = `
          <span class="slot-item-icon">${item.icone || '⚔️'}</span>
          <span class="slot-item-rarity-dot" style="background:${dotColor}"></span>
        `;
        slot.title = `${item.nome} (${(item.raridade || 'raro').toUpperCase()}) - Clique para Inspecionar`;
        slot.addEventListener('click', () => this.selectInventoryItem(i));
      } else {
        slot.classList.add('empty');
        slot.innerHTML = `<span style="font-size:0.65rem; color:#475569;">+</span>`;
      }
      grid.appendChild(slot);
    }

    if (inspector) {
      const item = this.inventory[this.selectedInventoryIndex];
      if (item) {
        inspector.classList.remove('hidden');
        const elIcon = document.getElementById('inspItemIcon');
        const elName = document.getElementById('inspItemName');
        const elRarity = document.getElementById('inspItemRarity');
        const elDesc = document.getElementById('inspItemDesc');
        const elStats = document.getElementById('inspItemStats');

        if (elIcon) elIcon.textContent = item.icone || '⚔️';
        if (elName) elName.textContent = item.nome;
        if (elRarity) {
          const colors = { raro: '#38bdf8', epico: '#c084fc', ancestral: '#fbbf24' };
          elRarity.textContent = `RELÍQUIA ${(item.raridade || 'rara').toUpperCase()}`;
          elRarity.style.color = colors[item.raridade] || '#38bdf8';
        }
        if (elDesc) elDesc.textContent = item.desc || item.lore || '';

        if (elStats) {
          const lines = [];
          if (item.bonusDmg) lines.push(`⚔️ +${item.bonusDmg} Dano Base`);
          if (item.bonusHp) lines.push(`❤️ +${item.bonusHp} Vida Máxima`);
          if (item.armaduraBonus) lines.push(`🛡️ +${Math.round(item.armaduraBonus * 100)}% Armadura Passiva`);
          if (item.forcaBonus) lines.push(`💪 ${item.forcaBonus > 0 ? '+' : ''}${item.forcaBonus} FORÇA`);
          if (item.destrezaBonus) lines.push(`🏃 ${item.destrezaBonus > 0 ? '+' : ''}${item.destrezaBonus} DESTREZA`);
          if (item.vitalidadeBonus) lines.push(`🛡️ ${item.vitalidadeBonus > 0 ? '+' : ''}${item.vitalidadeBonus} VITALIDADE`);
          if (item.burstCostMod) lines.push(`⚡ ${item.burstCostMod} Custo de Burst`);
          if (item.burstRegenBonus) lines.push(`⚡ +${item.burstRegenBonus}/s Recarga de Burst`);
          if (item.critChanceBonus) lines.push(`💥 +${Math.round(item.critChanceBonus * 100)}% Crítico`);
          if (item.vampirismoBonus) lines.push(`🩸 +${item.vampirismoBonus} HP por Abate`);
          elStats.innerHTML = lines.map(l => `<div class="insp-stat-item">${l}</div>`).join('');
        }
      } else {
        inspector.classList.add('hidden');
      }
    }
  }

  selectInventoryItem(index) {
    if (this.selectedInventoryIndex === index) {
      this.selectedInventoryIndex = -1;
    } else {
      this.selectedInventoryIndex = index;
      this.soundFX.playUiClick?.();
    }
    this.renderInventoryUI();
  }

  equipInventoryItem(index) {
    const item = this.inventory[index];
    if (!item) return;

    if (item.tipo === 'armor') {
      const oldArmor = this.equippedGear.armor;
      this.equippedGear.armor = item;
      if (oldArmor) {
        this.inventory[index] = oldArmor;
      } else {
        this.inventory.splice(index, 1);
      }
    } else {
      const oldWeapon = this.equippedGear.weapon;
      this.equippedGear.weapon = item;
      if (oldWeapon) {
        this.inventory[index] = oldWeapon;
      } else {
        this.inventory.splice(index, 1);
      }
    }

    this.selectedInventoryIndex = -1;
    this.soundFX.playHitImpact?.(true);

    if (this.player?.root) {
      this.spawnFloatingPopup(
        { x: this.player.root.position.x, y: 2.7, z: this.player.root.position.z },
        `⚔️ EQUIPADO: ${item.icone} ${item.nome}!`,
        '#4ade80'
      );
    }

    this.recalculateDerivedStats();
    this.renderInventoryUI();
    this.updateCharacterSheetUI(true);
  }

  salvageInventoryItem(index) {
    const item = this.inventory[index];
    if (!item) return;

    this.economy.carne += 8;
    this.economy.ossos += 8;
    this.economy.essencia += 14;
    this.inventory.splice(index, 1);
    this.selectedInventoryIndex = -1;

    this.soundFX.playUiClick?.();
    if (this.player?.root) {
      this.spawnFloatingPopup(
        { x: this.player.root.position.x, y: 2.7, z: this.player.root.position.z },
        `🩸 TALHADO: +8🥩 +8🦴 +14✨!`,
        '#fbbf24'
      );
    }

    this.updateAltarHUD();
    this.updateCombatHUD();
    this.renderInventoryUI();
    this.updateCharacterSheetUI(true);
  }

  equipCurrentLoot() {
    if (this.currentLootItem) {
      if (this.currentLootItem.tipo === 'armor') this.equippedGear.armor = this.currentLootItem;
      else this.equippedGear.weapon = this.currentLootItem;
      this.currentLootItem = null;
      document.getElementById('lootModalOverlay')?.classList.add('hidden');
      this.recalculateDerivedStats();
    } else if (this.selectedInventoryIndex >= 0) {
      this.equipInventoryItem(this.selectedInventoryIndex);
    }
  }

  salvageCurrentLoot() {
    if (this.currentLootItem) {
      this.economy.carne += 8;
      this.economy.ossos += 8;
      this.economy.essencia += 14;
      this.currentLootItem = null;
      document.getElementById('lootModalOverlay')?.classList.add('hidden');
      this.updateAltarHUD();
      this.updateCombatHUD();
    } else if (this.selectedInventoryIndex >= 0) {
      this.salvageInventoryItem(this.selectedInventoryIndex);
    }
  }

  // ================= MODAL DE BÊNÇÃO DO ABISMO (TRANSIÇÃO ESTRATOS II EM DIANTE) =================
  openStratumBlessingModal() {
    const overlay = document.getElementById('stratumBlessingModalOverlay');
    const container = document.getElementById('blessingCardsContainer');
    const btnConfirm = document.getElementById('btnConfirmBlessing');
    if (!overlay || !container) return;

    this.isAscensionPortalReady = true;
    this.isGamePaused = true;
    this.soundFX.playAscensionPortal();

    const blessingsByClass = {
      cavaleiro_negro: [
        { id: 'bless_cn_1', icon: '🛡️', name: 'Bastião Titânico', desc: '+3 FOR, +2 VIT e +10% de mitigação de armadura passiva.', apply: () => { this.rpgStats.forca += 3; this.rpgStats.vitalidade += 2; this.rpgStats.armadura += 0.10; } },
        { id: 'bless_cn_2', icon: '💥', name: 'Fúria do Rodopio', desc: '-10 Custo de Burst no Rodopio e +25 de dano de esmagamento.', apply: () => { this.burstState.specialCost = Math.max(15, this.burstState.specialCost - 10); this.combatStats.damage += 25; } },
        { id: 'bless_cn_3', icon: '👑', name: 'Presença Aterradora', desc: 'Aura esmagadora desacelera monstros em 45% e refino rende o dobro de ossos.', apply: () => { this.hasAuraSlow = true; } }
      ],
      dr_peste: [
        { id: 'bless_dp_1', icon: '🧪', name: 'Alquimia das Chamas Fátuas', desc: '+3 DES, +2 VIT e +8 de cura vampírica por monstro atingido.', apply: () => { this.rpgStats.destreza += 3; this.rpgStats.vitalidade += 2; this.combatStats.vampirism += 8; } },
        { id: 'bless_dp_2', icon: '⚡', name: 'Sobrecarga de Tempestade', desc: 'Raios arcanos ricocheteiam em até +2 alvos extras com estática destrutiva.', apply: () => { this.chainLightningTargets = (this.chainLightningTargets || 3) + 2; } },
        { id: 'bless_dp_3', icon: '☣️', name: 'Miasma Corrosivo', desc: 'Inimigos eletrocutados perdem 25% de sua velocidade e resistência.', apply: () => { this.poisonMiasmaExplosion = true; } }
      ],
      profanador: [
        { id: 'bless_pro_1', icon: '💨', name: 'Sombra Inalcançável', desc: '+4 DES, +12% velocidade de corrida e -8 custo de Burst no Dash.', apply: () => { this.rpgStats.destreza += 4; this.burstState.specialCost = Math.max(10, this.burstState.specialCost - 8); } },
        { id: 'bless_pro_2', icon: '🗡️', name: 'Lâmina do Carrasco', desc: '+25% de dano crítico adicional e +2 FOR.', apply: () => { this.rpgStats.forca += 2; this.combatStats.critMultiplier = (this.combatStats.critMultiplier || 2.5) + 0.5; } },
        { id: 'bless_pro_3', icon: '💰', name: 'Pilhagem de Almas', desc: 'Colheita de cadáveres concede +20 Burst imediato e 50% chance de carne dupla.', apply: () => { this.cadaverBurstBonus = 20; this.doubleHarvestChance = 0.5; } }
      ]
    };

    const options = blessingsByClass[this.heroArchetype] || blessingsByClass.cavaleiro_negro;
    this.selectedBlessing = null;
    if (btnConfirm) btnConfirm.disabled = true;

    container.innerHTML = '';
    options.forEach((bless) => {
      const card = document.createElement('div');
      card.className = 'blessing-card';
      card.innerHTML = `
        <div class="blessing-card-icon">${bless.icon}</div>
        <div class="blessing-card-name">${bless.name}</div>
        <div class="blessing-card-desc">${bless.desc}</div>
      `;
      card.addEventListener('click', () => {
        container.querySelectorAll('.blessing-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        this.selectedBlessing = bless;
        if (btnConfirm) btnConfirm.disabled = false;
      });
      container.appendChild(card);
    });

    overlay.classList.remove('hidden');
  }

  async confirmStratumBlessingAndDescend() {
    if (!this.selectedBlessing) return;
    this.selectedBlessing.apply();
    this.selectedBlessing = null;

    const overlay = document.getElementById('stratumBlessingModalOverlay');
    if (overlay) overlay.classList.add('hidden');

    this.recalculateDerivedStats();
    await this.executeProceduralStratumDescend();
  }

  async executeProceduralStratumDescend() {
    if (this.scoreState.isGeneratingPerlinMap) return;
    this.scoreState.isGeneratingPerlinMap = true;
    this.isAscensionPortalReady = false;
    this.isGamePaused = true;

    this.showLoadingScreen(15, 'Sondando camadas mais profundas do Abatedouro...');
    await new Promise(r => setTimeout(r, 60));

    try {
      this.soundFX.playAscensionPortal();
      this.updateLoadingScreen(35, 'Purgando resíduos e reerguendo malhas góticas...');
      await new Promise(r => setTimeout(r, 80));

      this.clearMap();

      this.scoreState.perlinGenerationsCount += 1;
      const newSeed = Math.floor(100000 + Math.random() * 899999);
      this.scoreState.lastPerlinSeed = newSeed;
      const increment = 1000 + (this.scoreState.perlinGenerationsCount - 1) * 350;
      this.scoreState.targetPerlinScore += increment;

      const densities = ['balanced', 'dense', 'sparse'];
      const chosenDensity = densities[this.scoreState.perlinGenerationsCount % densities.length];

      this.updateLoadingScreen(70, `Invocando Semente Perlin #${newSeed} (Densidade ${chosenDensity})...`);
      await new Promise(r => setTimeout(r, 60));

      const generatedMap = ProceduralActGenerator.generateMapData({
        seed: newSeed,
        archetypeId: 'dungeon_slaughter',
        borderMode: 'clausura_dungeon',
        density: chosenDensity,
        projectDesc: { id: 'dungeon', nome: 'DUNGEON VOID' },
        sceneDesc: {
          id: 'estrato_2_abatedouro',
          nome: `Estrato Profundo · Abatedouro Perlin #${newSeed}`
        }
      });

      this.player.x = 12;
      this.player.z = 12;
      this.updatePlayerVisualPosition();

      this.updateLoadingScreen(88, 'Consagrando Altar Torus 4x4 e iluminação viva...');
      await this.renderMapData(generatedMap);

      this.camera.zoom = 1.15;
      this.camera.updateProjectionMatrix();

      this.updateLoadingScreen(100, 'Camada Consagrada a 100%. Mergulhando...');
      await new Promise(r => setTimeout(r, 450));

      const loadingOverlay = document.getElementById('dungeonLoadingOverlay');
      if (loadingOverlay) loadingOverlay.classList.add('fade-out');

      this.isGamePaused = false;
      this.tweenCameraToPlayer({ targetZoom: 3.15, durationMs: 1200 });
      this.updateCombatHUD();
      this.updateCharacterSheetUI();
      this.renderMilestonesUI();
      this.showWaveNotification(`👑 DESCIDA CONSUMADA · BEM-VINDO À CAMADA #${this.scoreState.perlinGenerationsCount}!`);

      await this.startWave(1);
    } catch (err) {
      console.error('[DungeonRuntime] Erro na descida procedural:', err);
      this.isGamePaused = false;
      const loadingOverlay = document.getElementById('dungeonLoadingOverlay');
      if (loadingOverlay) loadingOverlay.classList.add('fade-out');
    } finally {
      this.scoreState.isGeneratingPerlinMap = false;
    }
  }

  // ================= SISTEMA DE BURST: GOLPES ESPECIAIS =================
  executeSpecialSkill() {
    if (!this.player || !this.player.root || this.isPlayerDead) return;
    const cost = this.burstState.specialCost || 30;
    if (this.burstState.current < cost) {
      this.soundFX.playUiClick?.();
      this.spawnFloatingPopup(
        { x: this.player.root.position.x, y: 2.5, z: this.player.root.position.z },
        `⚡ BURST INSUFICIENTE (${Math.round(this.burstState.current)}/${cost})!`,
        '#38bdf8'
      );
      return;
    }

    this.burstState.current -= cost;
    this.updateCombatHUD();
    this.combatStats.attackAnimTimer = 0.52;

    // Dispara animação de golpe corporal em sintonia com o burst
    const attackAction = (this.heroArchetype === 'dr_peste' && this.player.actions?.attack_raios)
      ? this.player.actions.attack_raios
      : this.player.actions?.attack;
    if (attackAction) {
      this.player.currentAction?.fadeOut(0.08);
      attackAction.reset().fadeIn(0.06).play();
      this.player.currentAction = attackAction;
    }

    if (this.heroArchetype === 'cavaleiro_negro') {
      this.executeCavaleiroWhirlwindBurst();
    } else if (this.heroArchetype === 'dr_peste') {
      this.executeDrPesteLightningBurst();
    } else if (this.heroArchetype === 'profanador') {
      this.performProfanadorDash();
    } else {
      this.executeSobreviventeHeavyStrike();
    }
  }

  executeCavaleiroWhirlwindBurst() {
    this.triggerWhirlwind();
    const pPos = this.player.root.position;
    const burstDmg = Math.round(this.combatStats.damage * 1.55);

    this.monsters.forEach(m => {
      if (m.isDead || !m.root) return;
      const mPos = m.root.position;
      const dist = Math.hypot(pPos.x - mPos.x, pPos.z - mPos.z);
      if (dist <= this.combatStats.attackRange + 1.2) {
        this.soundFX.playHitImpact(true);
        m.hp = Math.max(0, m.hp - burstDmg);
        m.updateHpBar(m.hp, m.maxHp);

        const dirX = dist > 0.001 ? (mPos.x - pPos.x) / dist : 1.0;
        const dirZ = dist > 0.001 ? (mPos.z - pPos.z) / dist : 0.0;
        m.knockbackVx = dirX * 9.5;
        m.knockbackVz = dirZ * 9.5;
        m.hitStaggerTimer = 0.55;
        m.hitTilt = -0.45;

        this.spawnFloatingPopup(
          { x: mPos.x, y: 2.3, z: mPos.z },
          `💥 RODOPIO -${burstDmg}!`,
          '#ef4444'
        );

        m.model.traverse(c => {
          if (c.isMesh && c.material) {
            c.material.emissive = new THREE.Color(0xef4444);
            c.material.emissiveIntensity = 0.9;
            setTimeout(() => {
              if (c.material && !m.isDead) c.material.emissiveIntensity = 0.0;
            }, 140);
          }
        });

        if (m.hp <= 0) {
          this.killMonster(m, dirX, dirZ);
        }
      }
    });

    if (this.controls) {
      const shake = (Math.random() - 0.5) * 0.45;
      this.camera.position.x += shake;
      this.camera.position.z += shake;
    }
  }

  executeDrPesteLightningBurst() {
    this.soundFX.playArcaneLightning();
    const pPos = this.player.root.position;
    const burstDmg = Math.round(this.combatStats.damage * 1.45);
    const maxTargets = this.chainLightningTargets || 3;

    const targetsInRange = [];
    for (const m of this.monsters) {
      if (m.isDead || !m.root) continue;
      const d = Math.hypot(m.root.position.x - pPos.x, m.root.position.z - pPos.z);
      if (d <= this.combatStats.attackRange + 1.5) {
        targetsInRange.push({ monster: m, dist: d });
      }
    }
    targetsInRange.sort((a, b) => a.dist - b.dist);
    const chosenTargets = targetsInRange.slice(0, maxTargets).map(t => t.monster);

    chosenTargets.forEach(m => {
      const mPos = m.root.position;
      const dist = Math.hypot(pPos.x - mPos.x, pPos.z - mPos.z);

      this.spawnArcaneLightning(pPos, mPos, 0x34d399);

      m.hp = Math.max(0, m.hp - burstDmg);
      m.updateHpBar(m.hp, m.maxHp);

      const dirX = dist > 0.001 ? (mPos.x - pPos.x) / dist : 1.0;
      const dirZ = dist > 0.001 ? (mPos.z - pPos.z) / dist : 0.0;
      m.knockbackVx = dirX * 4.5;
      m.knockbackVz = dirZ * 4.5;
      m.hitStaggerTimer = 0.38;
      m.hitTilt = -0.35;

      this.spawnFloatingPopup(
        { x: mPos.x, y: 2.2, z: mPos.z },
        `⚡ TEMPESTADE -${burstDmg}!`,
        '#34d399'
      );

      m.model.traverse(c => {
        if (c.isMesh && c.material) {
          c.material.emissive = new THREE.Color(0x10b981);
          c.material.emissiveIntensity = 0.95;
          setTimeout(() => {
            if (c.material && !m.isDead) c.material.emissiveIntensity = 0.0;
          }, 140);
        }
      });

      if (m.hp <= 0) {
        this.killMonster(m, dirX, dirZ);
      }
    });
  }

  executeSobreviventeHeavyStrike() {
    this.soundFX.playSlash('sobrevivente', 2);
    const pPos = this.player.root.position;
    const burstDmg = Math.round(this.combatStats.damage * 1.6);

    this.monsters.forEach(m => {
      if (m.isDead || !m.root) return;
      const mPos = m.root.position;
      const dist = Math.hypot(pPos.x - mPos.x, pPos.z - mPos.z);
      if (dist <= this.combatStats.attackRange + 0.6) {
        this.soundFX.playHitImpact(true);
        m.hp = Math.max(0, m.hp - burstDmg);
        m.updateHpBar(m.hp, m.maxHp);

        const dirX = dist > 0.001 ? (mPos.x - pPos.x) / dist : 1.0;
        const dirZ = dist > 0.001 ? (mPos.z - pPos.z) / dist : 0.0;
        m.knockbackVx = dirX * 5.5;
        m.knockbackVz = dirZ * 5.5;
        m.hitStaggerTimer = 0.42;

        this.spawnFloatingPopup(
          { x: mPos.x, y: 2.2, z: mPos.z },
          `💥 INVESTIDA -${burstDmg}!`,
          '#fbbf24'
        );

        if (m.hp <= 0) {
          this.killMonster(m, dirX, dirZ);
        }
      }
    });
  }

  handlePlayerDeath() {
    if (this.isPlayerDead) return;
    this.isPlayerDead = true;
    this.playerHp = 0;
    this.soundFX.playPlayerHurt();

    // 1. Dispara animação de morte / queda visceral
    if (this.player.actions?.death) {
      this.player.currentAction?.fadeOut(0.12);
      this.player.actions.death.reset().fadeIn(0.12).play();
      this.player.currentAction = this.player.actions.death;
    }

    const pPos = this.player.root.position;
    this.spawnMagicParticles(pPos, 32, 0xef4444);

    // Consome 1 vida do jogador
    this.playerLives = Math.max(0, (this.playerLives || 3) - 1);
    this.updateCombatHUD();

    if (this.playerLives > 0) {
      this.showWaveNotification(`💀 ALMA CONSUMIDA! Restam ${this.playerLives} Vidas do Pacto!`);

      setTimeout(() => {
        this.playerHp = Math.round(this.playerMaxHp * 0.75);
        this.scoreState.score = Math.max(0, Math.round(this.scoreState.score * 0.85));

        const gridDim = this.terrainGrid ? this.terrainGrid.length : GRID_SIZE;
        const halfGrid = (gridDim * 0.5) - 0.5;

        if (this.altarPosition) {
          this.player.x = (this.altarPosition.x / TILE_SIZE) + halfGrid;
          this.player.z = (this.altarPosition.z / TILE_SIZE) + halfGrid;
        } else {
          this.player.x = halfGrid;
          this.player.z = halfGrid;
        }
        this.updatePlayerVisualPosition();

        // Transição suave de volta para Idle na ressurreição do Altar
        if (this.player.actions?.idle) {
          this.player.currentAction?.fadeOut(0.28);
          this.player.actions.idle.reset().fadeIn(0.28).play();
          this.player.currentAction = this.player.actions.idle;
        }

        this.isPlayerDead = false;
        this.updateCombatHUD();
        this.showWaveNotification(`🩸 PACTO DO ALTAR: RESSURREIÇÃO SANGUÍNEA (${this.playerLives} VIDAS RESTANTES)!`);
        this.soundFX.playAscensionPortal();
      }, 1600);
    } else {
      // GAME OVER TOTAL DO VAZIO (3 VIDAS ESGOTADAS)
      setTimeout(() => {
        this.handleGameOver();
      }, 1200);
    }
  }

  handleGameOver() {
    this.isGamePaused = true;
    this.soundFX.playMonsterDeath();

    const overlay = document.getElementById('dungeonGameOverModalOverlay');
    if (!overlay) return;

    const elStratum = document.getElementById('goStatStratum');
    const elWave = document.getElementById('goStatWave');
    const elKills = document.getElementById('goStatKills');
    const elSacrifices = document.getElementById('goStatSacrifices');
    const elScore = document.getElementById('goStatScore');

    const stratumNames = {
      estrato_1_cripta: 'Cripta dos Ossos',
      estrato_2_abatedouro: 'Abatedouro de Sangue',
      estrato_3_catacumbas: 'Catacumbas das Câmaras'
    };

    if (elStratum) elStratum.textContent = stratumNames[this.currentStratumId] || this.currentStratumId;
    if (elWave) elWave.textContent = `Onda ${this.waveState.currentWave}`;
    if (elKills) elKills.textContent = this.scoreState.totalKills;
    if (elSacrifices) elSacrifices.textContent = this.altarState.totalSacrificados || 0;
    if (elScore) elScore.textContent = this.scoreState.score.toLocaleString();

    overlay.classList.remove('hidden');
  }

  restartIncursionAfterGameOver() {
    const overlay = document.getElementById('dungeonGameOverModalOverlay');
    if (overlay) overlay.classList.add('hidden');

    this.playerLives = this.playerMaxLives || 3;
    this.playerHp = this.playerMaxHp;
    this.isPlayerDead = false;
    this.isGamePaused = false;
    this.scoreState.score = 0;
    this.scoreState.totalKills = 0;
    this.playerCorposBag = 0;
    this.altarState.corpos = 0;
    this.altarState.emRefino = false;

    this.loadStratum(this.currentStratumId);
    this.updateCombatHUD();
    this.showWaveNotification('🩸 NOVA ALMA DESPERTA: A INCURSÃO RECOMEÇA COM 3 VIDAS!');
  }

  playerAttack(preferredTarget = null) {
    if (!this.player || !this.player.root || this.isPlayerDead) return;
    if (this.combatStats.cooldown > 0 && preferredTarget) return;

    this.combatStats.cooldown = this.combatStats.attackRate;
    this.combatStats.attackAnimTimer = 0.46;

    // Dispara animação de ataque corporal em todos os arquétipos heroicos
    const attackAction = (this.heroArchetype === 'dr_peste' && this.player.actions?.attack_raios)
      ? this.player.actions.attack_raios
      : this.player.actions?.attack;
    if (attackAction) {
      this.player.currentAction?.fadeOut(0.08);
      attackAction.reset().fadeIn(0.06).play();
      this.player.currentAction = attackAction;
    }

    const pPos = this.player.root.position;
    const isDrPeste = this.heroArchetype === 'dr_peste';
    const isCavaleiro = this.heroArchetype === 'cavaleiro_negro';
    const isProfanador = this.heroArchetype === 'profanador';
    const tier = this.combatStats.strikeTier || 1;

    // ================= 1. MAGO / DOUTOR DA PESTE: RAIOS ARCANOS & PARTÍCULAS =================
    if (isDrPeste) {
      this.soundFX.playArcaneLightning();

      const targetsInRange = [];
      for (const m of this.monsters) {
        if (m.isDead || !m.root) continue;
        const d = Math.hypot(m.root.position.x - pPos.x, m.root.position.z - pPos.z);
        if (d <= this.combatStats.attackRange) {
          targetsInRange.push({ monster: m, dist: d });
        }
      }
      targetsInRange.sort((a, b) => a.dist - b.dist);
      const chosenTargets = targetsInRange.slice(0, 3).map(t => t.monster);

      if (chosenTargets.length > 0) {
        const primary = chosenTargets[0];
        const angle = Math.atan2(primary.root.position.x - pPos.x, primary.root.position.z - pPos.z);
        if (this.player.visualModel) this.player.visualModel.rotation.y = angle;

        chosenTargets.forEach(m => {
          const mPos = m.root.position;
          const dist = Math.hypot(pPos.x - mPos.x, pPos.z - mPos.z);

          this.spawnArcaneLightning(pPos, mPos, 0x34d399);

          const dmg = this.combatStats.damage;
          m.hp = Math.max(0, m.hp - dmg);
          m.updateHpBar(m.hp, m.maxHp);

          const dirX = dist > 0.001 ? (mPos.x - pPos.x) / dist : 1.0;
          const dirZ = dist > 0.001 ? (mPos.z - pPos.z) / dist : 0.0;
          m.knockbackVx = dirX * 3.8;
          m.knockbackVz = dirZ * 3.8;
          m.hitStaggerTimer = 0.32;
          m.hitTilt = -0.3;

          this.spawnFloatingPopup(
            { x: mPos.x, y: 2.1, z: mPos.z },
            `⚡ RAIO -${dmg}!`,
            '#34d399'
          );

          m.model.traverse(c => {
            if (c.isMesh && c.material) {
              c.material.emissive = new THREE.Color(0x10b981);
              c.material.emissiveIntensity = 0.9;
              setTimeout(() => {
                if (c.material && !m.isDead) c.material.emissiveIntensity = 0.0;
              }, 120);
            }
          });

          if (m.hp <= 0) {
            this.killMonster(m, dirX, dirZ);
          }
        });
        if (this.burstState) {
          this.burstState.current = Math.min(this.burstState.max, this.burstState.current + 4);
          this.updateCombatHUD();
        }
      }
      return;
    }

    // ================= 2. CAVALEIRO NEGRO: CORTE PESADO FRONTAL =================
    if (isCavaleiro) {
      let hitAny = false;
      const baseDmg = this.combatStats.damage;

      this.monsters.forEach(m => {
        if (m.isDead) return;
        const mPos = m.root.position;
        const dist = Math.hypot(pPos.x - mPos.x, pPos.z - mPos.z);

        if (dist <= this.combatStats.attackRange) {
          hitAny = true;
          this.soundFX.playHitImpact(false);

          m.hp = Math.max(0, m.hp - baseDmg);
          m.updateHpBar(m.hp, m.maxHp);

          const dirX = dist > 0.001 ? (mPos.x - pPos.x) / dist : 1.0;
          const dirZ = dist > 0.001 ? (mPos.z - pPos.z) / dist : 0.0;
          m.knockbackVx = dirX * 5.5;
          m.knockbackVz = dirZ * 5.5;
          m.hitStaggerTimer = 0.42;
          m.hitTilt = -0.35;

          this.spawnFloatingPopup(
            { x: mPos.x, y: 2.2, z: mPos.z },
            `💥 CORTE -${baseDmg}!`,
            '#ef4444'
          );

          m.model.traverse(c => {
            if (c.isMesh && c.material) {
              c.material.emissive = new THREE.Color(0xef4444);
              c.material.emissiveIntensity = 0.85;
              setTimeout(() => {
                if (c.material && !m.isDead) c.material.emissiveIntensity = 0.0;
              }, 120);
            }
          });

          if (m.hp <= 0) {
            this.killMonster(m, dirX, dirZ);
          }
        }
      });

      if (hitAny && this.burstState) {
        this.burstState.current = Math.min(this.burstState.max, this.burstState.current + 4);
        this.updateCombatHUD();
      }

      if (hitAny && this.controls) {
        const shake = (Math.random() - 0.5) * 0.35;
        this.camera.position.x += shake;
        this.camera.position.z += shake;
      }
      return;
    }

    // ================= 3. PROFANADOR / CEIFADOR PADRÃO: CORTE COM CRÍTICO =================
    this.soundFX.playSlash(this.heroArchetype, this.combatStats.strikeTier);

    let targetForAngle = preferredTarget;
    if (!targetForAngle) {
      let bestD = this.combatStats.attackRange + 0.5;
      for (const m of this.monsters) {
        if (m.isDead || !m.root) continue;
        const d = Math.hypot(m.root.position.x - pPos.x, m.root.position.z - pPos.z);
        if (d < bestD) {
          bestD = d;
          targetForAngle = m;
        }
      }
    }

    if (targetForAngle && this.player.visualModel) {
      const angle = Math.atan2(
        targetForAngle.root.position.x - pPos.x,
        targetForAngle.root.position.z - pPos.z
      );
      this.player.visualModel.rotation.y = angle;
      if (this.player.slashArc) {
        this.player.slashArc.rotation.z = -angle + Math.PI / 2;
      }
    }

    if (attackAction) {
      this.player.currentAction?.fadeOut(0.1);
      attackAction.reset().fadeIn(0.08).play();
      this.player.currentAction = attackAction;
    }

    if (this.player.slashArc) {
      this.player.slashArc.visible = true;
      this.player.slashArc.material.opacity = 0.85;
      this.combatStats.slashFadeTimer = 0.24;
    }
    if (this.player.shockwaveRing && this.combatStats.strikeTier >= 2) {
      this.player.shockwaveRing.visible = true;
      this.player.shockwaveRing.scale.set(0.8, 0.8, 1);
      this.player.shockwaveRing.material.opacity = 0.85;
      this.combatStats.shockwaveTimer = 0.32;
    }

    let hitAny = false;
    let baseDmg = this.combatStats.damage;
    const isCrit = isProfanador && (Math.random() < 0.35);
    const finalDmg = isCrit ? Math.round(baseDmg * 2.5) : baseDmg;

    this.monsters.forEach(m => {
      if (m.isDead) return;
      const mPos = m.root.position;
      const dist = Math.hypot(pPos.x - mPos.x, pPos.z - mPos.z);

      if (dist <= this.combatStats.attackRange + 0.25) {
        hitAny = true;
        this.soundFX.playHitImpact(isCrit);

        m.hp = Math.max(0, m.hp - finalDmg);
        m.updateHpBar(m.hp, m.maxHp);

        const dirX = dist > 0.001 ? (mPos.x - pPos.x) / dist : 1.0;
        const dirZ = dist > 0.001 ? (mPos.z - pPos.z) / dist : 0.0;
        const baseKnock = (tier >= 4) ? 2.2 : (tier >= 3 ? 1.6 : 0.85);
        const knockbackPower = m.isElite ? (baseKnock * 0.45) : baseKnock;
        m.knockbackVx = dirX * knockbackPower;
        m.knockbackVz = dirZ * knockbackPower;
        m.hitStaggerTimer = 0.20 + (tier - 1) * 0.04;
        m.hitTilt = -0.28;

        this.spawnFloatingPopup(
          { x: mPos.x, y: 2.1, z: mPos.z },
          isCrit ? `⚡ CRÍTICO -${finalDmg}!` : `-${finalDmg}`,
          isCrit ? '#c084fc' : (finalDmg >= 50 ? '#fbbf24' : '#f87171')
        );

        m.model.traverse(c => {
          if (c.isMesh && c.material) {
            c.material.emissive = new THREE.Color(0x991b1b);
            c.material.emissiveIntensity = 0.85;
            setTimeout(() => {
              if (c.material && !m.isDead) c.material.emissiveIntensity = 0.0;
            }, 120);
          }
        });

        if (m.hp <= 0) {
          this.killMonster(m, dirX, dirZ);
        }
      }
    });

    if (hitAny && this.burstState) {
      this.burstState.current = Math.min(this.burstState.max, this.burstState.current + 4);
      this.updateCombatHUD();
    }

    if (hitAny && this.controls) {
      const shakeX = (Math.random() - 0.5) * 0.22;
      const shakeZ = (Math.random() - 0.5) * 0.22;
      this.camera.position.x += shakeX;
      this.camera.position.z += shakeZ;
    }
  }

  _getCadaverMaterial() {
    if (!this._sharedCadaverMaterial) {
      const canvas = document.createElement('canvas');
      canvas.width = 128;
      canvas.height = 128;
      const ctx = canvas.getContext('2d');
      ctx.font = '72px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('💀', 64, 64);

      const tex = new THREE.CanvasTexture(canvas);
      tex.minFilter = THREE.LinearFilter;
      this._sharedCadaverTexture = tex;
      this._sharedCadaverMaterial = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        depthTest: false
      });
    }
    return this._sharedCadaverMaterial;
  }

  spawnCadaverNoChao(wx, wy, wz) {
    const mat = this._getCadaverMaterial();
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(2.0, 2.0, 1.0);
    sprite.position.set(wx, wy + 0.6, wz);
    this.mapGroup.add(sprite);

    this.cadaveresNoChao.push({
      sprite,
      x: wx,
      z: wz,
      collected: false
    });
  }

  checkCadaverPickup(delta = 0.016) {
    if (!this.player || !this.player.root) return;
    const pPos = this.player.root.position;
    const pickupRad = this.combatStats.pickupRadius || 2.35;
    const pickupRadSq = pickupRad * pickupRad;
    let anyCollected = false;

    this.cadaveresNoChao.forEach(cad => {
      if (cad.collected) return;
      const dx = pPos.x - cad.x;
      const dz = pPos.z - cad.z;
      const distSq = dx * dx + dz * dz;

      // Otimização Matemática: Ignora cadáveres fora do raio sem calcular Math.sqrt
      if (distSq > pickupRadSq) return;

      const dist = Math.sqrt(distSq);

      // Atração magnética suave quando dentro do raio
      if (dist <= pickupRad && dist > 0.9) {
        const pull = 6.5 * delta;
        cad.x += (dx / dist) * pull;
        cad.z += (dz / dist) * pull;
        if (cad.sprite) {
          cad.sprite.position.x = cad.x;
          cad.sprite.position.z = cad.z;
        }
      }

      if (dist <= 1.65) {
        cad.collected = true;
        anyCollected = true;
        this.soundFX.playPickup();
        if (cad.sprite && cad.sprite.parent) {
          cad.sprite.parent.remove(cad.sprite);
        }
        this.playerCorposBag += 1;
        this.spawnFloatingPopup({ x: pPos.x, y: 2.2, z: pPos.z }, '+1 💀 Cadáver', '#fca5a5');
        this.updateCombatHUD();
      this.updateCharacterSheetUI();
      this.renderMilestonesUI();
      }
    });

    if (anyCollected) {
      this.cadaveresNoChao = this.cadaveresNoChao.filter(c => !c.collected);
    }
  }

  updateCombatHUD() {
    const elHp = document.getElementById('hudPlayerHp');
    const elMaxHp = document.getElementById('hudPlayerMaxHp');
    const elHpFill = document.getElementById('hudPlayerHpFill');
    const elHpDmgBar = document.getElementById('hudPlayerHpDamageBar');
    const elDmg = document.getElementById('hudPlayerDmg');
    const elStrikeName = document.getElementById('hudStrikeTierName');
    const elCorpos = document.getElementById('hudPlayerCorpos');
    const elCarne = document.getElementById('hudResCarne');
    const elOssos = document.getElementById('hudResOssos');
    const elEssencia = document.getElementById('hudResEssencia');
    const elWaveNum = document.getElementById('hudWaveNum');
    const elEnemiesAlive = document.getElementById('hudEnemiesAlive');
    const elTotalKills = document.getElementById('hudTotalKills');
    const elTotalScore = document.getElementById('hudTotalScore');
    const elTargetScore = document.getElementById('hudTargetScore');

    const curHp = Math.max(0, this.playerHp);
    const maxHp = Math.max(1, this.playerMaxHp);
    if (elHp) elHp.textContent = curHp;
    if (elMaxHp) elMaxHp.textContent = maxHp;

    const hpPct = Math.max(0, Math.min(100, (curHp / maxHp) * 100));
    if (elHpFill) elHpFill.style.width = `${hpPct}%`;
    if (elHpDmgBar) elHpDmgBar.style.width = `${hpPct}%`;

    const elLives = document.getElementById('hudLivesIcons');
    if (elLives) {
      let hearts = '';
      const maxL = this.playerMaxLives || 3;
      const currL = Math.max(0, this.playerLives !== undefined ? this.playerLives : 3);
      for (let i = 0; i < maxL; i++) {
        hearts += i < currL ? '❤️' : '🖤';
      }
      elLives.textContent = hearts;
    }
    if (elDmg) elDmg.textContent = this.combatStats.damage;
    if (elStrikeName) elStrikeName.textContent = this.combatStats.strikeTierName || 'Tier I: Corte';
    if (elCorpos) elCorpos.textContent = this.playerCorposBag;
    if (elCarne) elCarne.textContent = this.economy.carne;
    if (elOssos) elOssos.textContent = this.economy.ossos;
    if (elEssencia) elEssencia.textContent = this.economy.essencia;
    if (elWaveNum) elWaveNum.textContent = this.waveState.currentWave;
    if (elEnemiesAlive) elEnemiesAlive.textContent = this.waveState.monstersAlive;
    if (elTotalKills) elTotalKills.textContent = this.scoreState.totalKills;
    if (elTotalScore) elTotalScore.textContent = this.scoreState.score;
    if (elTargetScore) elTargetScore.textContent = this.scoreState.targetPerlinScore;

    const elBurstVal = document.getElementById('hudPlayerBurstVal');
    const elBurstMax = document.getElementById('hudPlayerBurstMax');
    const elBurstHint = document.getElementById('hudPlayerBurstHint');
    const elArmadura = document.getElementById('hudPlayerArmadura');
    if (elBurstVal) elBurstVal.textContent = Math.round(this.burstState?.current || 100);
    if (elBurstMax) elBurstMax.textContent = Math.round(this.burstState?.max || 100);
    if (elArmadura) elArmadura.textContent = `${Math.round((this.damageReduction || 0.05) * 100)}%`;
    if (elBurstHint) {
      const heroDef = CharacterRegistry.heroes[this.heroArchetype];
      elBurstHint.textContent = `[F/Espaço: ${heroDef?.specialSkillName || 'Especial'}]`;
    }

    // Atualiza também os contadores do Dock Esquerdo de Economia [TAB]
    const dCorpos = document.getElementById('dockResCorpos');
    const dCarne = document.getElementById('dockResCarne');
    const dOssos = document.getElementById('dockResOssos');
    const dEssencia = document.getElementById('dockResEssencia');
    const dKills = document.getElementById('dockTotalKills');
    const dScore = document.getElementById('dockTotalScore');
    const dTargetScore = document.getElementById('dockTargetScore');
    const dTier = document.getElementById('dockStrikeTier');
    if (dCorpos) dCorpos.textContent = this.playerCorposBag;
    if (dCarne) dCarne.textContent = this.economy.carne;
    if (dOssos) dOssos.textContent = this.economy.ossos;
    if (dEssencia) dEssencia.textContent = this.economy.essencia;
    if (dKills) dKills.textContent = this.scoreState.totalKills;
    if (dScore) dScore.textContent = this.scoreState.score;
    if (dTargetScore) dTargetScore.textContent = this.scoreState.targetPerlinScore;
    if (dTier) dTier.textContent = this.combatStats.strikeTierName || 'Tier I: Corte';
  }

  updateMonsters(delta) {
    if (!this.player || !this.player.root) return;
    const pPos = this.player.root.position;
    const gridDim = this.terrainGrid ? this.terrainGrid.length : GRID_SIZE;
    const halfGrid = (gridDim * 0.5) - 0.5;

    // 1. Repulsão mútua entre monstros vivos despertos (evita sobreposição no mesmo tile)
    for (let i = 0; i < this.monsters.length; i++) {
      const m1 = this.monsters[i];
      if (m1.isDead || m1.isDormant) continue;
      for (let j = i + 1; j < this.monsters.length; j++) {
        const m2 = this.monsters[j];
        if (m2.isDead || m2.isDormant) continue;
        const d = Math.hypot(m1.root.position.x - m2.root.position.x, m1.root.position.z - m2.root.position.z);
        if (d < 1.3 && d > 0.01) {
          const pushX = (m1.root.position.x - m2.root.position.x) / d * (1.3 - d) * 0.5;
          const pushZ = (m1.root.position.z - m2.root.position.z) / d * (1.3 - d) * 0.5;
          m1.root.position.x += pushX;
          m1.root.position.z += pushZ;
          m2.root.position.x -= pushX;
          m2.root.position.z -= pushZ;
        }
      }
    }

    // 2. Física de Knockback Amortecido, Queda Cadavérica Suave, Culling Dormant e IA
    const damping = Math.exp(-9.5 * delta);

    this.monsters.forEach(m => {
      // Se morto: interpola suavemente a queda ao solo sem rodar o mixer!
      if (m.isDead) {
        if (m.deathCollapseProgress > 0 && m.deathCollapseProgress < 1) {
          m.deathCollapseProgress = Math.min(1, m.deathCollapseProgress + delta * 3.4);
          const ease = 1 - Math.pow(1 - m.deathCollapseProgress, 3);
          m.root.rotation.x = -Math.PI * 0.5 * ease;
          m.root.rotation.z = m.deathYaw * ease;
          m.root.position.y = 0.15 * ease;
        } else if (m.deathCollapseProgress >= 1) {
          m.corpseFadeTimer = (m.corpseFadeTimer || 0) + delta;
          // Após a queda suave (1.5s), purga a entidade 3D para liberar polígonos e GPU
          if (m.corpseFadeTimer >= 1.5) {
            if (m.root && m.root.parent) {
              m.root.parent.remove(m.root);
            }
            if (m.mixer) {
              m.mixer.stopAllAction();
            }
            if (m.hpSprite && m.hpSprite.material) {
              m.hpSprite.material.dispose();
              if (m.hpSprite.material.map) m.hpSprite.material.map.dispose();
            }
            m.isPurged = true;
          }
        }
        return;
      }

      // CULLING DORMENTE (MONSTROS DISTANTES > 26m):
      // Congela IA, colisões e renderização do Three.js para entidades em outras salas
      const mPos = m.root.position;
      const distToPlayer = Math.hypot(pPos.x - mPos.x, pPos.z - mPos.z);
      if (distToPlayer > 26.0) {
        if (!m.isDormant) {
          m.isDormant = true;
          m.root.visible = false;
        }
        return;
      } else if (m.isDormant) {
        m.isDormant = false;
        m.root.visible = true;
      }

      // Deslizamento de Knockback amortecido
      if (Math.abs(m.knockbackVx) > 0.02 || Math.abs(m.knockbackVz) > 0.02) {
        const nextX = m.root.position.x + m.knockbackVx * delta;
        const nextZ = m.root.position.z + m.knockbackVz * delta;
        const gridC = Math.floor(nextX / TILE_SIZE + halfGrid);
        const gridR = Math.floor(nextZ / TILE_SIZE + halfGrid);
        if (this.isCellWalkable(gridC, gridR)) {
          m.root.position.x = nextX;
          m.root.position.z = nextZ;
        }
        m.knockbackVx *= damping;
        m.knockbackVz *= damping;
      }

      if (m.mixer) m.mixer.update(delta);

      // Recuperação suave da inclinação de impacto (hitTilt)
      if (Math.abs(m.hitTilt) > 0.005) {
        m.hitTilt *= Math.exp(-12.0 * delta);
        if (m.model) m.model.rotation.x = m.hitTilt;
      } else if (m.model) {
        m.model.rotation.x = 0;
      }

      // Se estiver em stagger de impacto, aguarda recuperar antes de andar/atacar
      if (m.hitStaggerTimer > 0) {
        m.hitStaggerTimer = Math.max(0, m.hitStaggerTimer - delta);
        return;
      }

      const dist = distToPlayer;

      if (dist <= 2.85) {
        m.timer += delta;
        if (m.state !== 'attack' && m.timer >= 0.40) {
          m.state = 'attack';
          m.timer = 0;
          if (m.actions.attack) {
            m.currentAction?.fadeOut(0.15);
            m.actions.attack.reset().fadeIn(0.15).play();
            m.currentAction = m.actions.attack;
          }

          // Salto / investida visceral para fechar a guarda do jogador
          const lungeX = (pPos.x - mPos.x) / dist;
          const lungeZ = (pPos.z - mPos.z) / dist;
          m.root.position.x += lungeX * 0.45;
          m.root.position.z += lungeZ * 0.45;
          m.root.lookAt(pPos.x, mPos.y, pPos.z);

          setTimeout(() => {
            if (!m.isDead && this.player && this.player.root) {
              const currentDist = Math.hypot(this.player.root.position.x - m.root.position.x, this.player.root.position.z - m.root.position.z);
              if (currentDist <= 3.25) {
                if (this.player.isInvulnerableDuringDash) return;
                const rawDmg = m.damage || 10;
                const dmgTaken = Math.max(1, Math.round(rawDmg * (1 - (this.damageReduction || 0))));
                this.playerHp = Math.max(0, this.playerHp - dmgTaken);
                this.soundFX.playPlayerHurt();

                // Se a vida chegar a 0: Dispara Animação de Morte e Ressurreição Sanguínea no Altar
                if (this.playerHp <= 0) {
                  this.handlePlayerDeath();
                  return;
                }

                this.updateCombatHUD();
                this.spawnFloatingPopup(
                  { x: this.player.root.position.x, y: 2.3, z: this.player.root.position.z },
                  `-${dmgTaken} HP`,
                  '#ef4444'
                );

                if (this.player.light) {
                  this.player.light.color.setHex(0xef4444);
                  setTimeout(() => {
                    if (this.player.light) this.player.light.color.setHex(0xf59e0b);
                  }, 200);
                }
              }
              m.state = 'idle';
              m.timer = -0.45; // Intervalo rítmico antes do próximo ataque
            }
          }, 320);
        }
      } else if (dist < 22) {
        m.state = 'walk';
        const dirX = (pPos.x - mPos.x) / dist;
        const dirZ = (pPos.z - mPos.z) / dist;
        const mSpeed = m.moveSpeed || 2.1;

        if (dist > 1.45) {
          m.root.position.x += dirX * mSpeed * delta;
          m.root.position.z += dirZ * mSpeed * delta;
        }
        m.root.lookAt(pPos.x, mPos.y, pPos.z);

        if (m.actions.walk && m.currentAction !== m.actions.walk) {
          m.currentAction?.fadeOut(0.2);
          m.actions.walk.reset().fadeIn(0.2).play();
          m.currentAction = m.actions.walk;
        }
      } else {
        if (m.actions.idle && m.currentAction !== m.actions.idle) {
          m.currentAction?.fadeOut(0.2);
          m.actions.idle.reset().fadeIn(0.2).play();
          m.currentAction = m.actions.idle;
        }
      }
    });

    // Purga monstros colapsados da lista de entidades ativas (evita leak de memória e acúmulo de polígonos)
    if (this.monsters.some(m => m.isPurged)) {
      this.monsters = this.monsters.filter(m => !m.isPurged);
    }

    this.checkCadaverPickup(delta);
  }

  loadGLTF(url) {
    if (this.meshCache.has(url)) {
      return Promise.resolve(this.meshCache.get(url));
    }
    return new Promise((resolve, reject) => {
      this.gltfLoader.load(
        url,
        (gltf) => {
          this.meshCache.set(url, gltf);
          resolve(gltf);
        },
        undefined,
        (err) => {
          reject(err);
        }
      );
    });
  }

  setupEvents() {
    window.addEventListener('resize', () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const aspect = width / height;
      const d = 75;
      this.camera.left = -d * aspect;
      this.camera.right = d * aspect;
      this.camera.top = d;
      this.camera.bottom = -d;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(width, height);

      if (this.postRenderTarget) {
        this.postRenderTarget.setSize(width, height);
      }
      if (this.pcdMaterial && this.pcdMaterial.uniforms.resolution) {
        this.pcdMaterial.uniforms.resolution.value.set(width, height);
      }
    });

    window.addEventListener('keydown', (e) => {
      if (!this.incursionStarted && (e.code === 'Enter' || e.code === 'Space')) {
        const btnStart = document.getElementById('btnStartIncursion');
        if (btnStart && !btnStart.classList.contains('hidden')) {
          e.preventDefault();
          this.startIncursion();
          return;
        }
      }
      this.keysPressed[e.code] = true;
      if (e.code === 'KeyP') {
        this.togglePCD();
      }
      if (e.code === 'KeyC') {
        this.toggleDebugPanel();
      }
      if (e.code === 'Tab' || e.code === 'KeyM') {
        e.preventDefault();
        this.toggleEconomyDock();
      }
      if (e.code === 'KeyI') {
        e.preventDefault();
        this.toggleEconomyDock('character');
      }
      if (e.code === 'KeyE') {
        if (this.isPlayerNearAltar()) {
          this.depositarCorpoAltar(1);
        } else if (this.nearbyChest) {
          this.interactWithNearbyChest();
        }
      }
      if (e.code === 'KeyF') {
        e.preventDefault();
        this.executeSpecialSkill();
      }
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        if (this.heroArchetype === 'profanador') {
          e.preventDefault();
          this.executeSpecialSkill();
        }
      }
      if (e.code === 'Space') {
        e.preventDefault();
        this.executeSpecialSkill();
      }
      if (e.code === 'Escape') {
        e.preventDefault();
        this.handleEscapeKey();
      }
    });

    // Clique com botão direito para Golpe Especial de Burst
    window.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      this.executeSpecialSkill();
    });

    window.addEventListener('keyup', (e) => {
      this.keysPressed[e.code] = false;
    });

    // Botões de Interação do Altar
    const btnSacrificar = document.getElementById('btnSacrificarCorpo');
    if (btnSacrificar) {
      btnSacrificar.addEventListener('click', () => {
        this.depositarCorpoAltar(1);
      });
    }

    const btnLote = document.getElementById('btnLoteCorpos');
    if (btnLote) {
      btnLote.addEventListener('click', () => {
        this.depositarCorpoAltar(3);
      });
    }

    // Botão de Economia & Milestones
    const btnToggleEconomy = document.getElementById('btnToggleEconomy');
    if (btnToggleEconomy) {
      btnToggleEconomy.addEventListener('click', () => {
        this.toggleEconomyDock('milestones');
      });
    }

    // Clique no Badge do Herói abre a Ficha & Mochila
    document.getElementById('hudHeroClassBadge')?.addEventListener('click', () => {
      this.toggleEconomyDock('character');
    });

    const btnCloseEconomyDock = document.getElementById('btnCloseEconomyDock');
    if (btnCloseEconomyDock) {
      btnCloseEconomyDock.addEventListener('click', () => {
        document.getElementById('economyMilestoneDock')?.classList.add('collapsed');
      });
    }

    // Botão de Pós-Processamento PCD
    const btnTogglePCD = document.getElementById('btnTogglePCD');
    if (btnTogglePCD) {
      btnTogglePCD.addEventListener('click', () => {
        this.togglePCD();
      });
    }

    // Botão do Painel Debug (C)
    const btnToggleColliders = document.getElementById('btnToggleColliders');
    if (btnToggleColliders) {
      btnToggleColliders.addEventListener('click', () => {
        this.toggleDebugPanel();
      });
    }

    const btnCloseDebug = document.getElementById('btnCloseDebugPanel');
    if (btnCloseDebug) {
      btnCloseDebug.addEventListener('click', () => {
        document.getElementById('dungeonDebugPanel')?.classList.add('hidden');
      });
    }

    // Checkboxes do Painel Debug
    const chkColliders = document.getElementById('chkDebugColliders');
    if (chkColliders) {
      chkColliders.addEventListener('change', (e) => {
        this.setDebugColliders(e.target.checked);
      });
    }

    const chkRing = document.getElementById('chkDebugAttackRing');
    if (chkRing) {
      chkRing.addEventListener('change', (e) => {
        this.showAttackRangeRing = e.target.checked;
        if (this.player?.rangeRing) {
          this.player.rangeRing.visible = this.showAttackRangeRing;
        }
      });
    }

    const chkAutoAtk = document.getElementById('chkDebugAutoAttack');
    if (chkAutoAtk) {
      chkAutoAtk.addEventListener('change', (e) => {
        this.combatStats.autoAttack = e.target.checked;
      });
    }

    const chkAltarShader = document.getElementById('chkDebugAltarShader');
    if (chkAltarShader) {
      chkAltarShader.addEventListener('change', (e) => {
        if (this.altarShaderDisc) {
          this.altarShaderDisc.visible = e.target.checked;
        }
      });
    }

    // Ações Rápidas do Painel Debug
    document.getElementById('btnDbgAddBodies')?.addEventListener('click', () => {
      this.playerCorposBag += 3;
      this.updateCombatHUD();
      this.updateCharacterSheetUI();
      this.renderMilestonesUI();
    });
    document.getElementById('btnDbgTransmuteNow')?.addEventListener('click', () => {
      this.depositarCorpoAltar(3);
    });
    document.getElementById('btnDbgHealHero')?.addEventListener('click', () => {
      this.playerHp = this.playerMaxHp;
      this.updateCombatHUD();
      this.updateCharacterSheetUI();
      this.renderMilestonesUI();
    });
    document.getElementById('btnDbgNextWave')?.addEventListener('click', () => {
      const nextW = this.waveState.currentWave + 1;
      this.startWave(nextW);
    });
    document.getElementById('btnDbgPerlinStratum2')?.addEventListener('click', () => {
      this.scoreState.score = Math.max(this.scoreState.score, this.scoreState.targetPerlinScore);
      this.updateCombatHUD();
      this.updateCharacterSheetUI();
      this.renderMilestonesUI();
      this.checkPerlinScoreThreshold(true);
    });

    document.getElementById('btnOpenChest')?.addEventListener('click', () => {
      this.interactWithNearbyChest();
    });

    // Seletor de Estrato
    const selStratum = document.getElementById('selectDungeonStratum');
    if (selStratum) {
      selStratum.addEventListener('change', (e) => {
        this.loadStratum(e.target.value);
      });
    }

    // Botões do Cabeçalho
    const btnReload = document.getElementById('btnReloadMap');
    if (btnReload) {
      btnReload.addEventListener('click', () => {
        this.loadStratum(this.currentStratumId);
      });
    }

    const btnResetCam = document.getElementById('btnResetCam');
    if (btnResetCam) {
      btnResetCam.addEventListener('click', () => {
        this.resetCamera();
      });
    }

    const btnStartIncursion = document.getElementById('btnStartIncursion');
    if (btnStartIncursion) {
      btnStartIncursion.addEventListener('click', () => {
        this.startIncursion();
      });
    }

    // Modal de Ascensão Heroica (Transição de Estrato e Escolha de Classes)
    const btnConfirmAscension = document.getElementById('btnConfirmAscension');
    if (btnConfirmAscension) {
      btnConfirmAscension.addEventListener('click', () => {
        this.executeHeroicAscension();
      });
    }

    const btnCloseAscensionModal = document.getElementById('btnCloseAscensionModal');
    if (btnCloseAscensionModal) {
      btnCloseAscensionModal.addEventListener('click', () => {
        this.closeAscensionModal();
      });
    }

    const ascensionCards = document.querySelectorAll('.ascension-class-card');
    ascensionCards.forEach((card) => {
      card.addEventListener('click', () => {
        const archetype = card.dataset.archetype;
        if (archetype) {
          this.selectAscensionArchetype(archetype);
        }
      });

      // Botão "Assumir Vontade" interno do card consagra e fecha imediatamente
      const btnInner = card.querySelector('.btn-select-class');
      if (btnInner) {
        btnInner.addEventListener('click', (e) => {
          e.stopPropagation();
          const archetype = card.dataset.archetype;
          if (archetype) {
            this.selectAscensionArchetype(archetype);
          }
          this.executeHeroicAscension();
        });
      }
    });

    // Pílulas de Seleção Instantânea de Linhagem Heroica no TAB
    document.querySelectorAll('.btn-class-pill').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const cls = e.currentTarget.dataset.class;
        if (cls) {
          this.selectHeroArchetypeDirectly(cls);
        }
      });
    });

    // Botão de Alternância de Som (Web Audio Sintético do Vazio)
    const btnToggleAudio = document.getElementById('btnToggleAudio');
    if (btnToggleAudio) {
      btnToggleAudio.addEventListener('click', () => {
        const enabled = this.soundFX.toggle();
        btnToggleAudio.textContent = enabled ? '🔊 Som: ON' : '🔇 Som: OFF';
        btnToggleAudio.style.borderColor = enabled ? '#d97706' : '#475569';
        btnToggleAudio.style.color = enabled ? '#fde68a' : '#94a3b8';
      });
    }

    // Botões de Evolução de Atributos GURPS na Ficha [TAB]
    document.getElementById('btnUpForca')?.addEventListener('click', () => this.evolveAttribute('forca'));
    document.getElementById('btnUpDestreza')?.addEventListener('click', () => this.evolveAttribute('destreza'));
    document.getElementById('btnUpVitalidade')?.addEventListener('click', () => this.evolveAttribute('vitalidade'));

    // Abas do Grimório (Ficha & Mochila vs Milestones)
    document.getElementById('tabBtnCharacter')?.addEventListener('click', () => this.switchEconDockTab('character'));
    document.getElementById('tabBtnMilestones')?.addEventListener('click', () => this.switchEconDockTab('milestones'));

    // Botões de Ação no Inspetor de Item da Mochila
    document.getElementById('btnInspEquip')?.addEventListener('click', () => {
      if (this.selectedInventoryIndex >= 0) this.equipInventoryItem(this.selectedInventoryIndex);
    });
    document.getElementById('btnInspSalvage')?.addEventListener('click', () => {
      if (this.selectedInventoryIndex >= 0) this.salvageInventoryItem(this.selectedInventoryIndex);
    });

    // Botões do Modal de Loot Épico / Relíquia
    document.getElementById('btnEquipLoot')?.addEventListener('click', () => this.equipCurrentLoot());
    document.getElementById('btnTalharLoot')?.addEventListener('click', () => this.salvageCurrentLoot());

    // Botão do Modal de Bênção do Abismo Profundo
    document.getElementById('btnConfirmBlessing')?.addEventListener('click', () => this.confirmStratumBlessingAndDescend());

    // Atalhos Mobile First (Botão FAB Redondo TAB & Pausa)
    document.getElementById('btnMobileHeroTab')?.addEventListener('click', () => {
      this.toggleEconomyDock('character');
    });
    document.getElementById('btnMobilePause')?.addEventListener('click', () => {
      this.togglePauseMenu();
    });

    // Controles do Modal de Pausa Universal Gótica
    document.getElementById('btnResumeGame')?.addEventListener('click', () => {
      this.togglePauseMenu(false);
    });
    document.getElementById('btnPauseRestart')?.addEventListener('click', () => {
      this.togglePauseMenu(false);
      this.loadStratum(this.currentStratumId);
    });
    document.getElementById('pauseSliderSfx')?.addEventListener('input', (e) => {
      const val = parseFloat(e.target.value);
      this.soundFX.setVolume(val);
    });

    // Botão de Reinício da Incursão no Game Over Total
    document.getElementById('btnRestartIncursionAfterGameOver')?.addEventListener('click', () => {
      this.restartIncursionAfterGameOver();
    });

    // Clique / Toque no Próprio Altar (O Tile Vermelho como Botão 3D Diegético)
    this.renderer.domElement.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      const rect = this.renderer.domElement.getBoundingClientRect();
      const mouse = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(mouse, this.camera);
      if (this.altarGroundDisc) {
        const hits = raycaster.intersectObject(this.altarGroundDisc);
        if (hits.length > 0) {
          if (this.isPlayerNearAltar()) {
            this.depositarCorpoAltar(1);
          } else {
            this.showWaveNotification('⚠️ APROXIME-SE DO ALTAR PARA SACRIFICAR CADÁVERES!');
          }
        }
      }
    });
  }

  togglePauseMenu(forceState = null) {
    const modal = document.getElementById('dungeonPauseModalOverlay');
    if (!modal) return;
    const isHidden = modal.classList.contains('hidden');
    const shouldPause = forceState !== null ? forceState : isHidden;

    if (shouldPause) {
      modal.classList.remove('hidden');
      this.isGamePaused = true;
    } else {
      modal.classList.add('hidden');
      this.isGamePaused = false;
      this.lastFrameTime = performance.now();
    }
  }

  handleEscapeKey() {
    const gameOverModal = document.getElementById('dungeonGameOverModalOverlay');
    if (gameOverModal && !gameOverModal.classList.contains('hidden')) {
      return; // Game Over final: requer clique em Renascer
    }

    const pauseModal = document.getElementById('dungeonPauseModalOverlay');
    const ascensionModal = document.getElementById('ascensionModalOverlay');
    const stratumBlessingModal = document.getElementById('stratumBlessingModalOverlay');
    const lootModal = document.getElementById('lootModalOverlay');
    const econDock = document.getElementById('economyMilestoneDock');
    const debugPanel = document.getElementById('dungeonDebugPanel');

    // Nível 1 (LIFO): Se o menu de pausa estiver aberto, fecha e despausa imediatamente
    if (pauseModal && !pauseModal.classList.contains('hidden')) {
      this.togglePauseMenu(false);
      return;
    }

    // Nível 2: Se houver modais litúrgicos / loot abertos, fecha-os
    if (ascensionModal && !ascensionModal.classList.contains('hidden')) {
      this.closeAscensionModal();
      return;
    }
    if (stratumBlessingModal && !stratumBlessingModal.classList.contains('hidden')) {
      stratumBlessingModal.classList.add('hidden');
      return;
    }
    if (lootModal && !lootModal.classList.contains('hidden')) {
      lootModal.classList.add('hidden');
      return;
    }

    // Nível 3: Se o Grimório / Ficha de Personagem estiver aberto, fecha-o
    if (econDock && !econDock.classList.contains('collapsed')) {
      econDock.classList.add('collapsed');
      return;
    }

    // Nível 4: Se o painel de debug estiver aberto, fecha-o
    if (debugPanel && !debugPanel.classList.contains('hidden')) {
      debugPanel.classList.add('hidden');
      return;
    }

    // Nível 5: Em gameplay puro, congela o mundo e abre o menu de pausa universal
    this.togglePauseMenu(true);
  }

  toggleEconomyDock(forceTab = null) {
    const dock = document.getElementById('economyMilestoneDock');
    if (!dock) return;
    const isCollapsed = dock.classList.contains('collapsed');

    if (forceTab) {
      if (isCollapsed) {
        dock.classList.remove('collapsed');
        this.switchEconDockTab(forceTab);
      } else {
        if (this.activeDockTab === forceTab) {
          dock.classList.add('collapsed');
        } else {
          this.switchEconDockTab(forceTab);
        }
      }
    } else {
      dock.classList.toggle('collapsed');
      if (isCollapsed) {
        this.switchEconDockTab(this.activeDockTab || 'milestones');
      }
    }
  }

  switchEconDockTab(tabName) {
    this.activeDockTab = tabName;
    const btnChar = document.getElementById('tabBtnCharacter');
    const btnMiles = document.getElementById('tabBtnMilestones');
    const viewChar = document.getElementById('tabViewCharacter');
    const viewMiles = document.getElementById('tabViewMilestones');

    if (tabName === 'character') {
      btnChar?.classList.add('active');
      btnMiles?.classList.remove('active');
      viewChar?.classList.remove('hidden');
      viewMiles?.classList.add('hidden');
      this.updateCharacterSheetUI(true);
      this.renderInventoryUI();
    } else {
      btnMiles?.classList.add('active');
      btnChar?.classList.remove('active');
      viewMiles?.classList.remove('hidden');
      viewChar?.classList.add('hidden');
      this.renderMilestonesUI(true);
    }
  }

  toggleDebugPanel() {
    const panel = document.getElementById('dungeonDebugPanel');
    if (!panel) return;
    const isHidden = panel.classList.toggle('hidden');
    const btn = document.getElementById('btnToggleColliders');
    if (btn) {
      btn.style.color = !isHidden ? '#38bdf8' : '#94a3b8';
      btn.style.borderColor = !isHidden ? '#38bdf8' : '#334155';
    }
  }

  setDebugColliders(enabled) {
    this.showDebugColliders = Boolean(enabled);
    if (this.player && this.player.collision) {
      this.player.collision.visible = this.showDebugColliders;
    }
    if (this.altarColliderMesh) {
      this.altarColliderMesh.visible = this.showDebugColliders;
    }
    for (const m of this.monsters) {
      if (m.colliderMesh && !m.isDead) {
        m.colliderMesh.visible = this.showDebugColliders;
      }
    }
    const chk = document.getElementById('chkDebugColliders');
    if (chk && chk.checked !== this.showDebugColliders) {
      chk.checked = this.showDebugColliders;
    }
  }

  toggleDebugColliders() {
    this.setDebugColliders(!this.showDebugColliders);
  }

  isCellWalkable(col, row) {
    const maxGrid = this.terrainGrid ? this.terrainGrid.length : GRID_SIZE;
    if (col < 0 || col >= maxGrid || row < 0 || row >= maxGrid) return false;
    if (!this.terrainGrid) return true;
    const cell = this.terrainGrid[col]?.[row];
    if (!cell) return false;
    if (cell.terreno === 'void') return false;
    if (cell.objeto) {
      const objId = String(cell.objeto).toLowerCase();
      if (
        objId.includes('parede') ||
        objId.includes('pilar') ||
        objId.includes('estatua') ||
        objId.includes('caixote') ||
        objId.includes('barril') ||
        objId.includes('estante')
      ) {
        return false;
      }
    }
    return true;
  }

  canPlayerStandAt(targetX, targetZ) {
    const r = 0.35;
    const minC = Math.floor(targetX - r);
    const maxC = Math.floor(targetX + r);
    const minR = Math.floor(targetZ - r);
    const maxR = Math.floor(targetZ + r);

    for (let c = minC; c <= maxC; c++) {
      for (let row = minR; row <= maxR; row++) {
        if (!this.isCellWalkable(c, row)) {
          return false;
        }
      }
    }

    if (this.monsters && this.monsters.length > 0) {
      const gridDim = this.terrainGrid ? this.terrainGrid.length : GRID_SIZE;
      const halfGrid = (gridDim * 0.5) - 0.5;
      const targetWorldX = (targetX - halfGrid) * TILE_SIZE;
      const targetWorldZ = (targetZ - halfGrid) * TILE_SIZE;
      for (const m of this.monsters) {
        if (m.isDead || m.isDormant || !m.root) continue;
        const mPos = m.root.position;
        const dist = Math.hypot(targetWorldX - mPos.x, targetWorldZ - mPos.z);
        if (dist < 1.35) {
          return false;
        }
      }
    }

    return true;
  }

  updatePlayerMovement() {
    if (this.isPlayerDead) return;
    if (this.dashState?.active) return;
    let dx = 0;
    let dz = 0;

    if (this.keysPressed['KeyW'] || this.keysPressed['ArrowUp']) {
      dx -= 1;
      dz -= 1;
    }
    if (this.keysPressed['KeyS'] || this.keysPressed['ArrowDown']) {
      dx += 1;
      dz += 1;
    }
    if (this.keysPressed['KeyA'] || this.keysPressed['ArrowLeft']) {
      dx -= 1;
      dz += 1;
    }
    if (this.keysPressed['KeyD'] || this.keysPressed['ArrowRight']) {
      dx += 1;
      dz -= 1;
    }

    const isAttackingAnim = this.combatStats.attackAnimTimer > 0;

    if (dx !== 0 || dz !== 0) {
      const len = Math.hypot(dx, dz);
      const moveSpeed = this.player.speed;
      const stepX = (dx / len) * moveSpeed;
      const stepZ = (dz / len) * moveSpeed;

      if (this.canPlayerStandAt(this.player.x + stepX, this.player.z + stepZ)) {
        this.player.x += stepX;
        this.player.z += stepZ;
      } else if (this.canPlayerStandAt(this.player.x + stepX, this.player.z)) {
        this.player.x += stepX;
      } else if (this.canPlayerStandAt(this.player.x, this.player.z + stepZ)) {
        this.player.z += stepZ;
      }

      if (!isAttackingAnim) {
        const targetAngle = Math.atan2(dx, dz);
        if (this.player.visualModel) {
          let diff = targetAngle - this.player.visualModel.rotation.y;
          while (diff < -Math.PI) diff += Math.PI * 2;
          while (diff > Math.PI) diff -= Math.PI * 2;
          this.player.visualModel.rotation.y += diff * 0.25;
        }

        if (this.player.actions?.walk) {
          // Sincronização Matemática: timeScale da animação calibrado proporcionalmente ao moveSpeed
          // Elimina completamente o foot sliding (patinação de pés no piso)
          const baseSpeedRef = 0.052;
          const animSpeedRatio = Math.max(0.75, Math.min(2.2, (moveSpeed / baseSpeedRef) * 1.15));
          this.player.actions.walk.timeScale = animSpeedRatio;

          if (this.player.currentAction !== this.player.actions.walk) {
            this.player.currentAction?.fadeOut(0.18);
            this.player.actions.walk.reset().fadeIn(0.18).play();
            this.player.currentAction = this.player.actions.walk;
          }
        }
      }

      this.updatePlayerVisualPosition();

      const coordEl = document.getElementById('telemetryCoord');
      if (coordEl) {
        coordEl.textContent = `${this.player.x.toFixed(1)} , ${this.player.z.toFixed(1)}`;
      }
    } else if (!isAttackingAnim) {
      if (this.player.actions?.idle && this.player.currentAction !== this.player.actions.idle) {
        this.player.actions.idle.timeScale = 1.0;
        this.player.currentAction?.fadeOut(0.22);
        this.player.actions.idle.reset().fadeIn(0.22).play();
        this.player.currentAction = this.player.actions.idle;
      }
    }
  }

  updatePlayerVisualPosition() {
    if (!this.player.mesh) return;

    const gridDim = this.terrainGrid ? this.terrainGrid.length : GRID_SIZE;
    const halfGrid = (gridDim * 0.5) - 0.5;
    const px = (this.player.x - halfGrid) * TILE_SIZE;
    const pz = (this.player.z - halfGrid) * TILE_SIZE;
    this.player.mesh.position.set(px, 0, pz);

    if (this.isCameraFollow && this.controls && this.incursionStarted && !this.cameraTween?.active) {
      const target = this.controls.target;
      target.x += (px - target.x) * 0.14;
      target.z += (pz - target.z) * 0.14;
      const dist = 320;
      this.camera.position.set(target.x + dist, dist * Math.SQRT2, target.z + dist);
    }
  }

  updateCurrentChamber() {
    if (!this.player || !this.currentChambers || this.currentChambers.length === 0) return;
    const pCol = Math.round(this.player.x);
    const pRow = Math.round(this.player.z);
    let activeChamber = null;
    for (const ch of this.currentChambers) {
      if (pCol >= ch.minCol && pCol <= ch.maxCol && pRow >= ch.minRow && pRow <= ch.maxRow) {
        activeChamber = ch;
        break;
      }
    }

    const badge = document.getElementById('hudChamberBadge');
    if (activeChamber) {
      if (this.lastChamberId !== activeChamber.id) {
        this.lastChamberId = activeChamber.id;
        if (badge) {
          badge.textContent = `📍 ${activeChamber.name}`;
          badge.classList.remove('hidden');
        }
        if (this.incursionStarted) {
          this.spawnFloatingPopup(
            { x: this.player.root.position.x, y: 2.5, z: this.player.root.position.z },
            `🏛️ ${activeChamber.name}`,
            '#c9a227'
          );
        }
      }
    } else {
      if (this.lastChamberId !== 'corredor') {
        this.lastChamberId = 'corredor';
        if (badge) {
          badge.textContent = `📍 Corredores Sombrios`;
          badge.classList.remove('hidden');
        }
      }
    }
  }

  updateChestProximity() {
    if (!this.player || !this.player.root || !this.chests || this.chests.length === 0) {
      const banner = document.getElementById('chestPromptBanner');
      if (banner) banner.classList.add('hidden');
      this.nearbyChest = null;
      return;
    }

    const pPos = this.player.root.position;
    let closestChest = null;
    let minDist = 3.6;

    for (const chest of this.chests) {
      if (chest.opened) continue;
      const dist = Math.hypot(pPos.x - chest.position.x, pPos.z - chest.position.z);
      if (dist < minDist) {
        minDist = dist;
        closestChest = chest;
      }
    }

    this.nearbyChest = closestChest;
    const banner = document.getElementById('chestPromptBanner');
    if (banner) {
      if (closestChest) {
        banner.classList.remove('hidden');
        const titleEl = document.getElementById('hudChestTitle');
        const descEl = document.getElementById('hudChestDesc');
        if (titleEl) titleEl.textContent = closestChest.name.toUpperCase();
        if (descEl) descEl.textContent = closestChest.id === 'bau_santuario'
          ? 'Relíquia Ancestral Oculta (+60🦴 +45✨)'
          : closestChest.id === 'bau_bile'
          ? 'Frasco Alquímico Transmutador (+50🥩 +40✨)'
          : 'Tesouro do Ossário dos Titãs (+35🦴 +25✨)';
      } else {
        banner.classList.add('hidden');
      }
    }
  }

  interactWithNearbyChest() {
    if (!this.nearbyChest || this.nearbyChest.opened) return;
    const chest = this.nearbyChest;
    chest.opened = true;

    let bonusCarne = 20;
    let bonusOssos = 35;
    let bonusEssencia = 25;
    let itemRarity = 'raro';
    let itemName = 'Manopla de Osso Estilhaçado';

    if (chest.id === 'bau_santuario') {
      bonusCarne = 40;
      bonusOssos = 60;
      bonusEssencia = 45;
      itemRarity = 'ancestral';
      itemName = 'Coroa do Soberano do Vazio';
    } else if (chest.id === 'bau_bile') {
      bonusCarne = 50;
      bonusOssos = 25;
      bonusEssencia = 40;
      itemRarity = 'epico';
      itemName = 'Manto da Podridão Alquímica';
    }

    this.economy.carne += bonusCarne;
    this.economy.ossos += bonusOssos;
    this.economy.essencia += bonusEssencia;

    const chestLoot = {
      id: `${chest.id}_loot_${Date.now()}`,
      name: itemName,
      rarity: itemRarity,
      slot: 'armor',
      icon: itemRarity === 'ancestral' ? '👑' : itemRarity === 'epico' ? '🦹' : '🧤',
      statsDesc: itemRarity === 'ancestral' ? '+25% Armadura · +35% Burst Max' : '+15% Armadura · +20 HP',
      statMods: { armaduraBonus: itemRarity === 'ancestral' ? 0.25 : 0.15, maxHpBonus: itemRarity === 'ancestral' ? 40 : 20 }
    };

    if (this.inventory.length < 8) {
      this.inventory.push(chestLoot);
      this.renderInventoryUI();
    }

    this.soundFX.playAltarTransmute();
    this.spawnMagicParticles(chest.position, 28, itemRarity === 'ancestral' ? 0xfbbf24 : 0x38bdf8);

    this.spawnFloatingPopup(
      { x: chest.position.x, y: 2.8, z: chest.position.z },
      `🗝️ ${chest.name}: ${itemName}! (+${bonusOssos}🦴 +${bonusEssencia}✨)`,
      itemRarity === 'ancestral' ? '#fbbf24' : '#38bdf8'
    );

    this.updateCombatHUD();
    this.updateChestProximity();
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    if (document.hidden) return;

    const now = performance.now();
    const delta = Math.min((now - (this.lastFrameTime || now)) * 0.001, 0.1);
    this.lastFrameTime = now;

    if (this.shaderUniforms) {
      this.shaderUniforms.uTime.value += delta;
      this.shaderUniforms.uRefining.value = this.altarState?.emRefino ? 1.0 : 0.0;
    }

    // Atualiza Tween 3D de câmera (estilo Void Tower App)
    this._updateCameraTween(delta);

    // CONGELAMENTO NO TEMPO: Se o jogo estiver pausado (Ascensão Heroica / Carregamento), o mundo para completamente
    if (this.isGamePaused) {
      if (this.controls) this.controls.update();
      if (this.isPcdPostEnabled && this.postRenderTarget) {
        this.renderer.setRenderTarget(this.postRenderTarget);
        this.renderer.render(this.scene, this.camera);
        this.renderer.setRenderTarget(null);
        this.pcdMaterial.uniforms.tDiffuse.value = this.postRenderTarget.texture;
        this.pcdMaterial.uniforms.time.value = now * 0.001;
        this.renderer.render(this.postScene, this.postCamera);
      } else {
        this.renderer.setRenderTarget(null);
        this.renderer.render(this.scene, this.camera);
      }
      return;
    }

    this.updatePlayerMovement();
    this.updatePlayerCombat(delta);
    this.updateHeroSpecialFx(delta);

    // Atualiza lógica visceral do Altar Torus 4x4
    this.updateAltar(delta);

    // Atualiza rastreamento de câmaras ativas e proximidade de arcas/baús
    this.updateCurrentChamber();
    this.updateChestProximity();

    // Atualiza IA, knockback físico amortecido e combate dos monstros do Vazio
    this.updateMonsters(delta);

    // Atualiza visibilidade do Banner de Interação do Altar
    const nearAltar = this.isPlayerNearAltar();
    const banner = document.getElementById('altarPromptBanner');
    if (banner) {
      if (nearAltar) {
        banner.classList.remove('hidden');
      } else {
        banner.classList.add('hidden');
      }
    }

    if (this.player.mixer) {
      this.player.mixer.update(delta);
    }

    if (this.dynamicLights.length > 0) {
      const time = now * 0.001;
      this.dynamicLights.forEach(item => {
        const noise = Math.sin(time * 12.0 + item.seed) * 0.25 + Math.cos(time * 24.0 + item.seed) * 0.15;
        item.light.intensity = Math.max(0.2, item.baseIntensity + noise);
      });
    }

    if (this.controls) {
      this.controls.update();
    }

    // Pipeline de Renderização: Normal vs Pós-Processamento PCD Espectral
    if (this.isPcdPostEnabled && this.postRenderTarget) {
      this.renderer.setRenderTarget(this.postRenderTarget);
      this.renderer.render(this.scene, this.camera);

      this.renderer.setRenderTarget(null);
      this.pcdMaterial.uniforms.tDiffuse.value = this.postRenderTarget.texture;
      this.pcdMaterial.uniforms.time.value = now * 0.001;
      this.renderer.render(this.postScene, this.postCamera);
    } else {
      this.renderer.setRenderTarget(null);
      this.renderer.render(this.scene, this.camera);
    }
  }
}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', () => {
    window.dungeonRuntime = new DungeonRuntime();
  });
} else {
  window.dungeonRuntime = new DungeonRuntime();
}
