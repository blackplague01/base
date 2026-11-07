/**
 * THREE MAP ENGINE · O ARQUITETO DO VAZIO
 * Sistema Soberano de Renderização 3D Isométrica em Tempo Real (Three.js WebGL).
 * Sustenta o mapa completo em 3D, com terrenos em relevo prismático, modelos FBX reais,
 * rotação dinâmica da câmera (360° / 45° snaps), ciclo dia/noite e seleção por Raycaster.
 * Iluminação Global calibrada com ponto de luz marcante focal e neblina estígia (Fog) para economia e atmosfera.
 */

import { GRID_SIZE } from './WorldSystem.js';
import { EngineRegistry } from '../core/EngineRegistry.js';
import { FBXModelManager } from './FBXModelManager.js';
import { CATALOGO } from '../data/DB_Catalogo.js';
import { TIERS_EVOLUCAO, GameState } from '../core/GameState.js';
import { TerrainTextureGenerator } from './TerrainTextureGenerator.js';
import { CharacterSystem3D } from './CharacterSystem3D.js';
import { VoidParticleEngine3D } from './ThreeParticleShaderSystem.js';
import { setParticleBridge3D } from '../core/ParticlePool.js';
import { manifestService } from '../core/VoidManifestService.js';
import { InfluenceSphereSystem } from './InfluenceSphereSystem.js';
import { ForegroundLayerSystem, easeInOutCubic, lerp } from './ForegroundLayerSystem.js';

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
    this.collidersGroup = null;
    this.criaturasGroup = null;
    this.cursorGroup = null;
    this.influenceRingsGroup = null;
    this.luzesGroup = null;
    this.debugGroup = null;

    // Estado 3D de Seleção, Anéis de Influência, Pulsos Elásticos e Tween de Câmera
    this.selectedCell = { x: -1, y: -1 };
    this.activeInfluenceRing = null;
    this.activePulses = new Map();
    this.cameraTween = null;
    this.isTweeningRotation = false;
    this.lastGridRef = null;

    // Mapas de Malhas Ativas
    this.tileMeshes = new Map(); // "x,y" -> Mesh
    this.edificioMeshes = new Map(); // "x,y" -> Object3D
    this.criaturaMeshes = new Map(); // id -> Object3D
    this.cursorMesh = null;
    this.cursorFootprint = { w: 1, h: 1 };
    this.cursorStatus = 'valid';
    this.pickPlane = null;

    // Sistema Soberano de Luz Física por Infraestrutura (webgl_lights_physical)
    this.infraLuzes = new Map(); // "x,y" -> { light, halo, ember, bulbHalo, corHex, baseIntensity, baseOpacity, phase }
    this._haloTextureCache = new Map(); // corHex -> THREE.CanvasTexture
    this._haloGeom = null;
    this._emberGeom = null;

    // Height Fog Volumétrico por Altitude (webgpu_fog_height)
    const createColorSafe = (hex) => (typeof THREE !== 'undefined' && THREE.Color)
      ? new THREE.Color(hex)
      : { hex, setHex(h) { this.hex = h; return this; }, clone() { return createColorSafe(this.hex); } };
    this.fogUniforms = {
      uFogTime: { value: 0.0 },
      uFogHeight: { value: 11.5 },
      uFogFalloff: { value: 0.21 },
      uFogDensity: { value: 0.56 },
      uFogNight: { value: 0.0 },
      uFogMistColor: { value: createColorSafe(0x1b332b) },
      uFogAbyssColor: { value: createColorSafe(0x06070a) }
    };
    this.groundMistGroup = null;
    this.groundMistLayers = [];
    this.celestialStars = null;
    this._mistTexture = null;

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
    this.modoCameraLivre = true; // Inicia com câmera livre ativa (Modo Mão / Navegação Soberana)
    this.isDragging = false;
    this.isRotating = false;
    this.dragStart = { x: 0, y: 0 };
    this.pointerDownPos = null;
    this.hasMovedDrag = false;
    this.cameraStartTarget = { x: 0, y: 0, z: 0 };
    this.mouseGrid = { x: -1, y: -1 };

    // Callbacks do Jogo
    this.onTileClick = null;
    this.onTileHover = null;
    this.onTileHold = null;

    // Isolamento de Estado Touch/Pointer (Zero Clique Fantasma)
    this._pointerStartedOnCanvas = false;
    this._activePointers = new Set();
    this._hadMultiTouchInGesture = false;
    this._longPressConsumed = false;
    this._holdTimer = null;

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
    this.cacheRotacao = new Array(total).fill(undefined);
    this.cursorRotation = 0; // Ângulo Y de orientação na construção (0, 90, 180, 270 graus)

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
    this.animacoesAtivas = false; // flag sincronizada com o loop principal para manter 60 fps fluidos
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
    this.collidersGroup = new THREE.Group();
    this.collidersGroup.name = "CollidersGroup";
    this.criaturasGroup = new THREE.Group();
    this.cursorGroup = new THREE.Group();
    this.influenceRingsGroup = new THREE.Group();
    this.influenceRingsGroup.name = "InfluenceRingsGroup";
    this.luzesGroup = new THREE.Group();
    this.debugGroup = new THREE.Group();

    this.scene.add(this.terrenoGroup);
    this.scene.add(this.edificiosGroup);
    this.scene.add(this.collidersGroup);
    this.scene.add(this.criaturasGroup);
    this.scene.add(this.cursorGroup);
    this.scene.add(this.influenceRingsGroup);
    this.scene.add(this.luzesGroup);
    this.scene.add(this.debugGroup);

    // 6. Configurar Materiais, Terreno Instanciado, Height Fog, Luzes Físicas e Plano de Pick
    this._tmpMatriz = new THREE.Matrix4();
    this._dummy = new THREE.Object3D();
    this._initMaterials();
    this._initTerrainInstances();
    this._initHeightFog();
    this._initCelestialStars();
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

    // 10. Inicializa o Motor de Partículas GLSL (THREE.ShaderMaterial · three-particles)
    VoidParticleEngine3D.init(this.scene, this.TILE_SIZE);
    setParticleBridge3D((px, py, vx, vy, vida, tamanho, tipo) => {
      VoidParticleEngine3D.emitFromIso2D(px, py, vx, vy, vida, tamanho, tipo);
      this.markDirty(400);
    });

    this.isInitialized = true;
    this.markDirty();
    console.log('[ThreeMapEngine] Reino Isométrico 3D ancorado com Height Fog, Luzes Físicas e ShaderMaterial Particles.');
  }

  /**
   * Injeta o shader de Height Fog (webgpu_fog_height) em qualquer MeshStandardMaterial:
   * - Calcula posição global (X, Y, Z) mesmo em InstancedMesh
   * - Aplica neblina densa ao nível do solo/água (Y <= 4.0) com ondulação de vento
   * - Permite que luzes físicas noturnas (webgl_lights_physical) perfurem a bruma
   * - Dissolve suavemente o perímetro externo da grade 24x24 para o Vazio
   */
  _aplicarShaderHeightFog(mat) {
    if (!mat || mat.userData?._hasHeightFog) return;
    if (!mat.userData) mat.userData = {};
    mat.userData._hasHeightFog = true;

    const fogUniforms = this.fogUniforms;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uFogTime = fogUniforms.uFogTime;
      shader.uniforms.uFogHeight = fogUniforms.uFogHeight;
      shader.uniforms.uFogFalloff = fogUniforms.uFogFalloff;
      shader.uniforms.uFogDensity = fogUniforms.uFogDensity;
      shader.uniforms.uFogNight = fogUniforms.uFogNight;
      shader.uniforms.uFogMistColor = fogUniforms.uFogMistColor;
      shader.uniforms.uFogAbyssColor = fogUniforms.uFogAbyssColor;

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <fog_pars_vertex>',
          `#include <fog_pars_vertex>
          varying vec3 vWorldFogPos;`
        )
        .replace(
          '#include <fog_vertex>',
          `#include <fog_vertex>
          vec4 worldPosFog = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            worldPosFog = instanceMatrix * worldPosFog;
          #endif
          worldPosFog = modelMatrix * worldPosFog;
          vWorldFogPos = worldPosFog.xyz;`
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <fog_pars_fragment>',
          `#include <fog_pars_fragment>
          varying vec3 vWorldFogPos;
          uniform float uFogTime;
          uniform float uFogHeight;
          uniform float uFogFalloff;
          uniform float uFogDensity;
          uniform float uFogNight;
          uniform vec3 uFogMistColor;
          uniform vec3 uFogAbyssColor;`
        )
        .replace(
          '#include <fog_fragment>',
          `#ifdef USE_FOG
            // 1. Ondulação orgânica de bancos de bruma rasteira (estilo webgpu_fog_height)
            float waveA = sin(vWorldFogPos.x * 0.045 + uFogTime * 0.38) * cos(vWorldFogPos.z * 0.045 - uFogTime * 0.29);
            float waveB = sin((vWorldFogPos.x + vWorldFogPos.z) * 0.028 - uFogTime * 0.22);
            float mistNoise = 0.72 + 0.28 * (waveA * 0.6 + waveB * 0.4);
            float localRoof = uFogHeight + waveA * 2.2;

            // 2. Decaimento exponencial por altitude Y: denso nos vales/pântanos, limpo nas copas e telhados
            float hNorm = max(0.0, vWorldFogPos.y + 1.8);
            float heightFog = exp(-hNorm * uFogFalloff) * smoothstep(localRoof + 6.0, -2.0, vWorldFogPos.y) * uFogDensity * mistNoise;

            // 3. Interação com Luz Física (webgl_lights_physical): pontos iluminados por tochas/lanternas perfuram e aquecem a névoa
            float fragLuma = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));
            float lightPierce = clamp(1.0 - fragLuma * (0.42 + uFogNight * 0.35), 0.18, 1.0);
            heightFog *= lightPierce;

            vec3 warmMistTint = mix(uFogMistColor, gl_FragColor.rgb * 1.15 + uFogMistColor * 0.45, clamp(fragLuma * 0.65, 0.0, 0.75));
            gl_FragColor.rgb = mix(gl_FragColor.rgb, warmMistTint, clamp(heightFog, 0.0, 0.55));

            // 4. Dissolução abissal radial suave nas bordas externas do domínio 24x24
            float radialDist = length(vWorldFogPos.xz) / 215.0;
            float edgeFog = smoothstep(0.84, 1.26, radialDist);
            gl_FragColor.rgb = mix(gl_FragColor.rgb, uFogAbyssColor, clamp(edgeFog, 0.0, 0.95));
          #endif`
        );
    };
  }

  /**
   * Cria o ShaderMaterial Volumétrico estilo webgl_volume_cloud / threeui landscape night
   * Renderiza névoa procedural contínua com FBM, iluminação dinâmica e vinheta radial suave no Vazio
   */
  _criarMaterialBrumaVolumetrica(cfg) {
    if (typeof THREE === 'undefined') return null;

    if (!THREE.ShaderMaterial) {
      return new THREE.MeshBasicMaterial({
        color: (cfg.dayColor && typeof cfg.dayColor.getHex === 'function') ? cfg.dayColor.getHex() : 0x22485c,
        transparent: true,
        opacity: cfg.opacity,
        depthWrite: false
      });
    }

    const vertexShader = `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `;

    const fragmentShader = `
      uniform float uTime;
      uniform float uNight;
      uniform vec3 uColorDay;
      uniform vec3 uColorNight;
      uniform float uOpacity;
      uniform float uRadius;

      varying vec3 vWorldPos;

      // FBM procedural harmônica contínua estilo webgl_volume_cloud (zero texturas, zero repetições visíveis)
      float hash(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; ++i) {
          v += a * noise(p);
          p = p * 2.05 + vec2(100.0);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        // Coordenadas espaciais com fluxo contínuo
        vec2 uv = vWorldPos.xz * 0.0032;
        vec2 flow = vec2(uTime * 0.012, uTime * 0.008);
        
        // 1. Densidade volumétrica multi-octave FBM
        float n1 = fbm(uv + flow);
        float n2 = fbm(uv * 1.85 - flow * 0.5 + n1 * 0.38);
        
        // Suavização orgânica inspirada em webgl_volume_cloud (threshold & range)
        float density = smoothstep(0.24, 0.78, n2);

        // 2. Vinheta radial suave (dissolução estígia no Vazio sem cortes geométricos)
        float dist = length(vWorldPos.xz);
        float radialMask = smoothstep(uRadius, uRadius * 0.28, dist);
        radialMask = radialMask * radialMask; // atenuação quadrática suave
        
        float alpha = density * radialMask * uOpacity;
        if (alpha < 0.004) discard;

        // 3. Shading volumétrico com absorção e espalhamento de luz (Beer-Lambert scattering)
        vec2 lightDir = normalize(vec2(0.58, 0.81));
        float nLight = fbm((uv + lightDir * 0.038) + flow);
        float lightScattering = clamp((n1 - nLight) * 3.4 + 0.55, 0.18, 1.30);

        // 4. Cores atmosféricas calibradas no estilo ThreeUI Landscape Night
        vec3 baseCol = mix(uColorDay, uColorNight, uNight);
        vec3 shadowCol = mix(baseCol * 0.38, vec3(0.02, 0.05, 0.09), uNight);
        vec3 rimCol = mix(vec3(0.60, 0.78, 0.88), vec3(0.38, 0.65, 0.98), uNight);

        vec3 shadedColor = mix(shadowCol, mix(baseCol, rimCol, 0.35), lightScattering);

        gl_FragColor = vec4(shadedColor, alpha);
      }
    `;

    return new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uTime: { value: 0.0 },
        uNight: { value: 0.0 },
        uColorDay: { value: cfg.dayColor || new THREE.Color(0x22485c) },
        uColorNight: { value: cfg.nightColor || new THREE.Color(0x0c1e2b) },
        uOpacity: { value: cfg.opacity },
        uRadius: { value: cfg.radius }
      },
      transparent: true,
      depthWrite: false,
      depthTest: true
    });
  }

  /**
   * Inicializa as 2 camadas volumétricas otimizadas de névoa e bruma
   * Camada 1: Abismo Profundo (Y = -15) abaixo da ilha flutuante
   * Camada 2: Bruma Rasteira Terrestre (Y = 1.0) sobre os mananciais e vales
   */
  _initHeightFog() {
    this.groundMistGroup = new THREE.Group();
    this.groundMistLayers = [];

    const span = GRID_SIZE * this.TILE_SIZE * 1.35;
    const camadas = [
      // 1. Névoa Abissal Profunda: serpenteia no fundo do fosso estígio sob o terreno
      {
        y: -15.0,
        opacity: 0.60,
        radius: span * 1.15,
        scale: 2.3,
        dayColor: (typeof THREE !== 'undefined' && THREE.Color) ? new THREE.Color(0x183844) : null,
        nightColor: (typeof THREE !== 'undefined' && THREE.Color) ? new THREE.Color(0x07151e) : null
      },
      // 2. Bruma Rasteira dos Vales: abraça suavemente a relva e corpos d'água sem ofuscar a visão tática
      {
        y: 1.0,
        opacity: 0.28,
        radius: span * 0.65,
        scale: 1.35,
        dayColor: (typeof THREE !== 'undefined' && THREE.Color) ? new THREE.Color(0x3d6b58) : null,
        nightColor: (typeof THREE !== 'undefined' && THREE.Color) ? new THREE.Color(0x182c38) : null
      }
    ];

    for (const cfg of camadas) {
      const geom = new THREE.PlaneGeometry(span * cfg.scale, span * cfg.scale);
      geom.rotateX(-Math.PI / 2);

      const mat = this._criarMaterialBrumaVolumetrica(cfg);
      const mesh = new THREE.Mesh(geom, mat);
      mesh.position.set(0, cfg.y, 0);
      mesh.renderOrder = cfg.y < 0 ? 1 : 4;
      this.groundMistGroup.add(mesh);
      this.groundMistLayers.push({ mesh, mat, cfg });
    }

    this.scene.add(this.groundMistGroup);
  }

  /**
   * Inicializa o Campo Celestial de Estrelas Noturnas (ThreeUI Landscape Night)
   * Renderiza 380 estrelas efêmeras na abóbada estígia com cintilação suave e rotação sideral imperceptível.
   */
  _initCelestialStars() {
    if (typeof THREE === 'undefined' || !THREE.BufferGeometry || !THREE.Points) return;

    try {
      const count = 380;
      const positions = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const radius = 650 + Math.random() * 450;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * Math.PI * 0.42 + 0.08; // abóbada superior

        positions[i * 3 + 0] = radius * Math.cos(theta) * Math.sin(phi);
        positions[i * 3 + 1] = radius * Math.cos(phi) - 40;
        positions[i * 3 + 2] = radius * Math.sin(theta) * Math.sin(phi);
      }

      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));

      const mat = new THREE.PointsMaterial({
        color: 0x93c5fd,
        size: 3.2,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
        depthTest: false
      });

      this.celestialStars = new THREE.Points(geom, mat);
      this.celestialStars.visible = false;
      this.scene.add(this.celestialStars);
    } catch (e) {
      console.warn('[ThreeMapEngine] Estrelas celestiais suprimidas:', e);
    }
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
        roughnessMap: pbr.roughnessMap || null,
        roughness: tipo === 'cobblestone' ? 0.68 : (tipo.startsWith('water') ? 0.10 : 0.84),
        metalness: tipo.startsWith('water') ? 0.25 : 0.06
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

      this._aplicarShaderHeightFog(mat);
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
    let info = this.tileInfo[idx];

    // Se o terreno for Vazio abissal ("void"), remove de qualquer InstancedMesh e não aloca chão físico
    if (tipo === 'void') {
      if (info) {
        this._removerDoTipo(info.tipo, info.slot);
        delete this.tileInfo[idx];
      }
      return;
    }

    if (!this.terrenoInst.has(tipo)) tipo = 'dark_grass';
    const inst = this.terrenoInst.get(tipo);
    if (!inst) return;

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

    // 1.b Luz Hemisférica Calibrada Dark Fantasy (Céu Ardósia 0xcfd8dc + Sombra Abissal 0x071e13)
    if (typeof THREE.HemisphereLight !== 'undefined') {
      this.luzHemisferio = new THREE.HemisphereLight(0xcfd8dc, 0x071e13, 0.28);
      this.luzHemisferio.position.set(0, 320, 0);
      this.luzesGroup.add(this.luzHemisferio);
    }

    // 2. Sol Direcional (Key Light) argênteo límpido (sem amarelamento dourado)
    this.luzSolar = new THREE.DirectionalLight(0xedf2f7, 1.30);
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

    // 6. Pool de 4 PointLights sem sombra para emanações focais (Zero Shadow Cubemap)
    this.luzesEmanacaoPool = [];
    for (let i = 0; i < 4; i++) {
      const pt = new THREE.PointLight(0xfbbf24, 0, 88, 2.0);
      pt.castShadow = false;
      this.luzesGroup.add(pt);
      this.luzesEmanacaoPool.push(pt);
    }
  }

  /**
   * Cursor 3D Dinâmico Rúnico do Vazio com suporte a pegada W x H
   */
  _initCursor() {
    this.cursorMesh = new THREE.Group();
    this.cursorMesh.position.y = 0.5;
    this.cursorMesh.visible = false;
    this.cursorGroup.add(this.cursorMesh);
    this.setCursorFootprint(1, 1, 'valid');
  }

  /**
   * Redefine o ângulo azimutal de rotação do cursor no plano Y (0, 90, 180, 270 graus)
   */
  setCursorRotation(graus = 0) {
    this.cursorRotation = (graus % 360 + 360) % 360;
    if (this.cursorMesh) {
      this.cursorMesh.rotation.y = this.cursorRotation * (Math.PI / 180);
    }
    this.markDirty();
  }

  /**
   * Redefine a pegada tridimensional do cursor (W x H tiles) com Halo Rúnico Radiante
   * Suporta estruturas 1x1, 2x2, 4x4 do Vazio com anel de energia, cantoneiras em L e vetor frontal
   * @param {number} w Largura em células
   * @param {number} h Profundidade em células
   * @param {'valid'|'invalid'} status Estado de viabilidade de construção
   */
  setCursorFootprint(w = 1, h = 1, status = 'valid') {
    w = Math.max(1, Math.round(w));
    h = Math.max(1, Math.round(h));

    if (
      this.cursorFootprint &&
      this.cursorFootprint.w === w &&
      this.cursorFootprint.h === h &&
      this.cursorStatus === status &&
      this.cursorMesh &&
      this.cursorMesh.children.length > 0
    ) {
      return;
    }

    this.cursorFootprint = { w, h };
    this.cursorStatus = status;

    if (!this.cursorMesh) return;

    // Destrói malhas antigas do cursor para purgar memória sem podridão
    while (this.cursorMesh.children.length > 0) {
      const child = this.cursorMesh.children[0];
      this.cursorMesh.remove(child);
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
        else child.material.dispose();
      }
    }

    const corHex = status === 'invalid' ? 0xef4444 : 0xc9a227;
    const corGlow = status === 'invalid' ? 0xf87171 : 0xfbbf24;
    const opacityFill = status === 'invalid' ? 0.35 : 0.22;

    const larg = w * this.TILE_SIZE * 0.96;
    const prof = h * this.TILE_SIZE * 0.96;
    const halfW = larg / 2;
    const halfP = prof / 2;
    const diag = Math.sqrt(larg * larg + prof * prof);

    // 1. Plano de preenchimento suave da pegada no solo
    const geom = new THREE.PlaneGeometry(larg, prof);
    const fillMat = new THREE.MeshBasicMaterial({
      color: corHex,
      transparent: true,
      opacity: opacityFill,
      depthWrite: false,
      depthTest: false
    });
    const fill = new THREE.Mesh(geom, fillMat);
    fill.rotation.x = -Math.PI / 2;
    fill.position.y = 0.05;
    fill.renderOrder = 998;
    this.cursorMesh.add(fill);

    // 2. Halo Rúnico Radiante Primário (Anel Externo Pulsante Circunscrito)
    const rOuter = diag * 0.58;
    const rInner = rOuter * 0.84;
    const haloGeom = new THREE.RingGeometry(rInner, rOuter, 36);
    haloGeom.rotateX(-Math.PI / 2);
    const haloMat = new THREE.MeshBasicMaterial({
      color: corGlow,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      depthTest: false,
      blending: (typeof THREE !== 'undefined' && THREE.AdditiveBlending) ? THREE.AdditiveBlending : THREE.NormalBlending
    });
    const haloMesh = new THREE.Mesh(haloGeom, haloMat);
    haloMesh.name = "cursorHalo";
    haloMesh.position.y = 0.12;
    haloMesh.renderOrder = 999;
    this.cursorMesh.add(haloMesh);

    // 3. Halo Rúnico Secundário Interno (Anel Fino Concéntrico)
    const rInner2 = rInner * 0.72;
    const haloGeom2 = new THREE.RingGeometry(rInner2 * 0.95, rInner2, 28);
    haloGeom2.rotateX(-Math.PI / 2);
    const haloMat2 = new THREE.MeshBasicMaterial({
      color: corHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.40,
      depthWrite: false,
      depthTest: false
    });
    const haloMesh2 = new THREE.Mesh(haloGeom2, haloMat2);
    haloMesh2.name = "cursorInnerRing";
    haloMesh2.position.y = 0.11;
    haloMesh2.renderOrder = 999;
    this.cursorMesh.add(haloMesh2);

    // 4. Cantoneiras Góticas em "L" nas Quinas da Pegada
    const armLen = Math.min(larg, prof) * 0.28;
    const corners = [
      [-halfW, -halfP, 1, 1],
      [halfW, -halfP, -1, 1],
      [halfW, halfP, -1, -1],
      [-halfW, halfP, 1, -1]
    ];
    const cornerPts = [];
    for (const [cx, cz, dx, dz] of corners) {
      cornerPts.push(cx, 0.18, cz, cx + dx * armLen, 0.18, cz);
      cornerPts.push(cx, 0.18, cz, cx, 0.18, cz + dz * armLen);
    }
    const cornerGeom = new THREE.BufferGeometry();
    cornerGeom.setAttribute('position', new THREE.Float32BufferAttribute(cornerPts, 3));
    const cornerMat = new THREE.LineBasicMaterial({
      color: corGlow,
      linewidth: 3,
      depthTest: false,
      transparent: true,
      opacity: 0.95
    });
    const cornerLines = new THREE.LineSegments(cornerGeom, cornerMat);
    cornerLines.renderOrder = 1000;
    this.cursorMesh.add(cornerLines);

    // 5. Divisões Internas de Célula (se pegada multi-tile > 1x1)
    if (w > 1 || h > 1) {
      const subGridPts = [];
      for (let ix = 1; ix < w; ix++) {
        const x = -halfW + ix * (larg / w);
        subGridPts.push(x, 0.14, -halfP, x, 0.14, halfP);
      }
      for (let iz = 1; iz < h; iz++) {
        const z = -halfP + iz * (prof / h);
        subGridPts.push(-halfW, 0.14, z, halfW, 0.14, z);
      }
      if (subGridPts.length > 0) {
        const subGeom = new THREE.BufferGeometry();
        subGeom.setAttribute('position', new THREE.Float32BufferAttribute(subGridPts, 3));
        const subMat = new THREE.LineBasicMaterial({
          color: corHex,
          linewidth: 1,
          depthTest: false,
          transparent: true,
          opacity: 0.55
        });
        const subLines = new THREE.LineSegments(subGeom, subMat);
        subLines.renderOrder = 999;
        this.cursorMesh.add(subLines);
      }
    }

    // 6. Chevron / Flecha Rúnica Frontal (Vetor de Orientação Y)
    const arrowTipZ = -halfP - 3.2;
    const arrowPts = new Float32Array([
      0, 0.25, arrowTipZ,
      -3.4, 0.25, -halfP + 1.2,
      0, 0.25, arrowTipZ,
      3.4, 0.25, -halfP + 1.2,
      0, 0.25, arrowTipZ,
      0, 0.25, -halfP + 2.0
    ]);
    const arrowGeom = new THREE.BufferGeometry();
    arrowGeom.setAttribute('position', new THREE.BufferAttribute(arrowPts, 3));
    const arrowMat = new THREE.LineBasicMaterial({
      color: corGlow,
      linewidth: 3,
      depthTest: false,
      transparent: true,
      opacity: 0.95
    });
    const arrowLine = new THREE.LineSegments(arrowGeom, arrowMat);
    arrowLine.renderOrder = 1000;
    this.cursorMesh.add(arrowLine);

    this.cursorMesh.rotation.y = (this.cursorRotation || 0) * (Math.PI / 180);
    this.markDirty();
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
   * Spawna um texto ou número flutuante tridimensional sobre uma célula da grade
   * Projetado na matriz de câmera ortográfica com elevação e desvanecimento
   * Protocolo de Feedback Visual Espacial do Arquiteto do Vazio
   */
  spawnFloatingText(texto, gx, gy, cor = "#e2e8f0") {
    if (!this.isInitialized || !this.container || !this.camera) return;
    if (gx < 0 || gx >= GRID_SIZE || gy < 0 || gy >= GRID_SIZE) return;

    try {
      const wpos = this.gridToWorld(gx, gy, 0);
      const v = new THREE.Vector3(wpos.x, wpos.y + 14, wpos.z);
      v.project(this.camera);

      const w = this.container.clientWidth || 800;
      const h = this.container.clientHeight || 600;

      const screenX = (v.x * 0.5 + 0.5) * w;
      const screenY = (-(v.y * 0.5) + 0.5) * h;

      const el = document.createElement("div");
      el.className = "world-floating-text";
      el.textContent = texto;
      el.style.left = `${screenX}px`;
      el.style.top = `${screenY}px`;
      el.style.color = cor;

      this.container.appendChild(el);

      setTimeout(() => {
        if (el && el.parentNode) {
          el.parentNode.removeChild(el);
        }
      }, 1250);
    } catch (e) {
      console.warn("[ThreeMapEngine] Falha ao projetar texto flutuante espacial:", e);
    }
  }

  /**
   * Dispara um efeito visual e espacial de notificação no mapa 3D (auras místicas, pulsação de luz e partículas)
   * Protocolo de Feedback Mágico do Arquiteto do Vazio
   */
  dispararNotificacaoVisual(gx, gy, tipo = "recurso") {
    if (!this.isInitialized || gx < 0 || gx >= GRID_SIZE || gy < 0 || gy >= GRID_SIZE) return;

    this.markDirty(2500);

    const corHex = (tipo === "alerta" || tipo === "perigo" || tipo === "conflito")
      ? 0xef4444 // Rubro visceral
      : (tipo === "magia" || tipo === "evolucao" || tipo === "tomo"
        ? 0xa855f7 // Púrpura cósmica
        : 0xfbbf24); // Ouro / Âmbar

    // 1. Se a célula tiver luz física ancorada, energiza o feitiço de luz
    const key = `${gx},${gy}`;
    const itemLuz = this.infraLuzes ? this.infraLuzes.get(key) : null;
    if (itemLuz) {
      itemLuz.notificacaoAte = (typeof performance !== "undefined" ? performance.now() : Date.now()) + 2400;
      itemLuz.notificacaoCor = corHex;
    }

    // 2. Dispara dispersão de partículas GLSL (ThreeParticleShaderSystem)
    if (VoidParticleEngine3D && VoidParticleEngine3D.isInitialized) {
      const wpos = this.gridToWorld(gx, gy, 0);
      const tipoParticula = (tipo === "alerta" || tipo === "perigo" || tipo === "conflito")
        ? "sangue"
        : (tipo === "magia" || tipo === "evolucao" ? "magia" : "faisca");
      VoidParticleEngine3D.emitBurst3D(wpos.x, wpos.y + 12, wpos.z, tipoParticula, 14, {
        lifetime: 1.5,
        size: 5.0
      });
    }
  }

  /**
   * Sincroniza o 3D com a matriz do jogo reprocessando APENAS os tiles que mudaram
   * (terreno, elevação, objeto ou nível), comparando com o cache da última sincronização.
   */
  syncGrid(grid) {
    if (!grid || !this.isInitialized) return;
    this.lastGridRef = grid;

    let mudou = false;

    for (let x = 0; x < GRID_SIZE; x++) {
      for (let y = 0; y < GRID_SIZE; y++) {
        const idx = x * GRID_SIZE + y;
        const c = grid[x][y];
        const elev = c.elevacao || 0;
        const objeto = c.objeto || null;
        const nivel = c.nivel || 1;
        const rot = c.rotacao || 0;

        // 1. Terreno: só mexe na instância se o solo ou a elevação mudaram
        if (this.cacheTerreno[idx] !== c.terreno || this.cacheElev[idx] !== elev) {
          this.cacheTerreno[idx] = c.terreno;
          this.cacheElev[idx] = elev;
          this._definirTileTerreno(idx, c.terreno, x, y, elev);
          mudou = true;
        }

        // 2. Edifício / árvore / prop: só reprocessa se o objeto, nível ou rotação mudaram
        //    (ou se o modelo FBX ainda não chegou e precisa de nova tentativa de carga)
        const pendente = objeto && !this._edificioCompleto(x, y);
        const objetoMudou = this.cacheObjeto[idx] !== objeto || this.cacheNivel[idx] !== nivel || this.cacheRotacao[idx] !== rot;
        if (objetoMudou || pendente) {
          this.cacheObjeto[idx] = objeto;
          this.cacheNivel[idx] = nivel;
          this.cacheRotacao[idx] = rot;
          this.updateBuildingTile(x, y, objeto, nivel, rot);
          if (objetoMudou) mudou = true;
        }
      }
    }

    if (mudou) {
      if (InfluenceSphereSystem) {
        InfluenceSphereSystem.rebuildSpheresFromWorld(grid);
      }
      if (this.selectedCell && this.selectedCell.x >= 0 && this.selectedCell.y >= 0) {
        this._atualizarAnelInfluencia3D(this.selectedCell.x, this.selectedCell.y);
      }
      this._sincronizarLuzesEmanacao();
      this._reconstruirListaFlora();
      if (VoidParticleEngine3D.isInitialized) {
        VoidParticleEngine3D.syncGridEmitters(grid);
      }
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
   * Atualiza ou instancia o modelo FBX 3D de um tile específico com nível e rotação Y
   */
  updateBuildingTile(gx, gy, objetoId, nivel = 1, rotacao = 0) {
    const key = `${gx},${gy}`;
    const existing = this.edificioMeshes.get(key);

    if (!objetoId) {
      if (existing) {
        this._removerLuzInfraestrutura(key);
        if (existing.userData && existing.userData.hitCollider) {
          if (this.collidersGroup) this.collidersGroup.remove(existing.userData.hitCollider);
          this.edificiosGroup.remove(existing.userData.hitCollider);
          if (existing.userData.hitCollider.geometry) existing.userData.hitCollider.geometry.dispose();
          if (existing.userData.hitCollider.material) existing.userData.hitCollider.material.dispose();
        }
        this.edificiosGroup.remove(existing);
        this.edificioMeshes.delete(key);
      }
      return;
    }

    // Se já é o mesmo objeto montado e já é um FBX completo com mesmo nível e rotação, preserva
    if (
      existing &&
      existing.userData.objetoId === objetoId &&
      existing.userData.nivel === nivel &&
      (existing.userData.rotacao || 0) === (rotacao || 0) &&
      existing.userData.isFBX
    ) {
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
        if (this.collidersGroup) this.collidersGroup.remove(existing.userData.hitCollider);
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
      idStr.startsWith('flora_') ||
      idStr.startsWith('arvore_floresta_')
    );
    const windPhase = gx * 0.73 + gy * 1.17;
    let escalaCalculada = 1.0;

    const fp = (typeof manifestService !== 'undefined' && manifestService.getFootprint)
      ? manifestService.getFootprint(objetoId)
      : { w: 1, h: 1 };
    const fpW = fp.w || 1;
    const fpH = fp.h || 1;
    const offsetX = (fpW - 1) * (this.TILE_SIZE / 2);
    const offsetZ = (fpH - 1) * (this.TILE_SIZE / 2);

    if (fbxData && fbxData.fbxObject) {
      obj3D = fbxData.fbxObject.clone(true);
      isFBX = true;

      // Normaliza escala proporcional à célula 3D + pegada (footprint) canônica
      const tileSpan = Math.max(fpW, fpH);
      const maxDim = Math.max(fbxData.dimensions.x, fbxData.dimensions.z) || 30;
      const targetSize = this.TILE_SIZE * (tileSpan > 1 ? (tileSpan * 0.90) : 0.88);
      const fatorOrg = isFlora ? (0.91 + ((gx * 19 + gy * 43) % 18) * 0.01) : 1.0;
      escalaCalculada = (targetSize / maxDim) * fatorOrg;

      obj3D.scale.set(escalaCalculada, escalaCalculada, escalaCalculada);
      obj3D.position.set(wpos.x + offsetX, wpos.y, wpos.z + offsetZ);
      if (obj3D.rotation) {
        if (isFlora) {
          obj3D.rotation.y = ((gx * 73 + gy * 37) % 8) * (Math.PI / 4);
        } else {
          obj3D.rotation.y = (rotacao || 0) * (Math.PI / 180);
        }
      }
      obj3D.traverse((child) => {
        if (child.isMesh) {
          if (child.geometry && !child.geometry.boundingSphere) {
            child.geometry.computeBoundingSphere();
          }
          child.frustumCulled = true;
          const matName = (child.material && child.material.name) ? child.material.name.toLowerCase() : '';
          const childName = (child.name || '').toLowerCase();
          const ehTronco = childName.includes('trunk') || childName.includes('tronco') || matName.includes('bark') || matName.includes('tronco') || matName.includes('wood');
          // Flora: somente tronco projeta sombra; galhos, folhas e copas não projetam sombra (poupa centenas de milhares de polígonos no shadow pass)
          child.castShadow = isFlora ? ehTronco : true;
          child.receiveShadow = true;

          // Compartilhamento Soberano de Materiais (Arquitetura do Vazio):
          // Não clonamos o material a cada nova instância de árvore/estrutura no mapa (elimina 2.000+ draw calls).
          // Todos os objetos do mesmo tipo compartilham o mesmo programa de shader da GPU com Early-Z ativo.
          if (child.material) {
            const configurarMaterialInstancia = (m) => {
              if (!m) return m;
              if (m.isGLTFSpecularGlossinessMaterial || (m.defines && (m.defines.USE_SPECULARMAP !== undefined || m.defines.USE_GLOSSINESSMAP !== undefined))) {
                if (m.defines) {
                  delete m.defines.USE_SPECULARMAP;
                  delete m.defines.USE_GLOSSINESSMAP;
                }
              }
              // Early-Z Fast Rejection: materiais opacos permanecem com transparent = false
              const temAlpha = (m.opacity != null && m.opacity < 0.99);
              m.transparent = temAlpha;
              m.depthWrite = true;
              this._aplicarShaderHeightFog(m);
              return m;
            };
            if (Array.isArray(child.material)) {
              child.material.forEach(configurarMaterialInstancia);
            } else {
              configurarMaterialInstancia(child.material);
            }
          }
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
          roughness: 0.8,
          transparent: false,
          opacity: 1.0
        });
        this._aplicarShaderHeightFog(this._fallbackMat);
      }
      obj3D = new THREE.Mesh(this._fallbackGeom, this._fallbackMat);
      if (obj3D.scale && typeof obj3D.scale.set === 'function') {
        obj3D.scale.set(1, 1, 1);
      }
      obj3D.position.set(wpos.x + offsetX, wpos.y + h / 2, wpos.z + offsetZ);
      obj3D.userData = { gx, gy, objetoId };
    }

    // Hit-Collider Físico 3D Soberano: volume cúbico que envolve o objeto e intercepta Raycasts com 100% de precisão
    let colAlt = 20;
    if (isFBX && fbxData && fbxData.dimensions && fbxData.dimensions.y > 0) {
      colAlt = Math.max(fbxData.dimensions.y * escalaCalculada, 18);
    }
    const colLargX = this.TILE_SIZE * fpW * 0.94;
    const colLargZ = this.TILE_SIZE * fpH * 0.94;
    const hitGeom = new THREE.BoxGeometry(colLargX, colAlt, colLargZ);
    const hitMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      colorWrite: false
    });
    const hitCollider = new THREE.Mesh(hitGeom, hitMat);
    hitCollider.position.set(wpos.x + offsetX, colAlt / 2, wpos.z + offsetZ);
    hitCollider.name = `hit_collider_${gx}_${gy}`;
    hitCollider.userData = { gx, gy, objetoId, isHitCollider: true };

    obj3D.userData = {
      objetoId,
      nivel,
      rotacao: rotacao || 0,
      gx,
      gy,
      isFBX,
      isFlora,
      windPhase,
      hitCollider,
      baseScale: escalaCalculada,
      occlusionOpacity: 1.0
    };
    if (this.modoRaioX) {
      this._aplicarMaterialRaioX(obj3D, true);
    }
    this.edificiosGroup.add(obj3D);
    if (this.collidersGroup) {
      this.collidersGroup.add(hitCollider);
    } else {
      this.edificiosGroup.add(hitCollider);
    }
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
    if (typeof document === 'undefined' || !THREE.CanvasTexture) return null;
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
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
   * Anexa a fonte de luz pontual física (webgl_lights_physical), núcleo incandescente (ember)
   * e halo de rebatimento no solo para uma infraestrutura canônica
   * Protocolo do Arquiteto do Vazio: Nem toda estrutura emite luz à noite.
   * Apenas Luminárias, Efeitos Mágicos, Balizas de Vigília e o Trono do Domínio acendem.
   */
  _anexarLuzInfraestrutura(key, obj3D, objetoId, gx, gy) {
    const def = CATALOGO ? CATALOGO[objetoId] : null;
    if (!def || !def.luz) return;

    // Remove eventual luz anterior desta célula
    this._removerLuzInfraestrutura(key);

    const tipoLuz = def.tipoLuz || (def.cat === "magic" ? "magico" : (objetoId === "lantern" ? "luminaria" : "magico"));
    const luzDef = def.luz;

    const [offsetX, offsetY, raioOriginal, corStr] = luzDef;
    const corHex = this._parseColorHex(corStr);
    const raioMundo = Math.min(Math.max(raioOriginal * 0.82, 26), 56);
    const lx = offsetX * 0.35;
    const alturaLuz = Math.min(Math.max(-offsetY * 0.45, 9), 24);

    // 1. Halo de Rebatimento Físico no Solo (Ground Bounce Disc com Additive Blending)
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
        opacity: tipoLuz === "luminaria" ? 0.72 : 0.62
      });
      haloMesh = new THREE.Mesh(this._haloGeom, haloMat);
      haloMesh.position.set(0, 0.28, 0);
      haloMesh.scale.set(raioMundo * 1.28, 1, raioMundo * 1.28);
      obj3D.add(haloMesh);
    }

    // 2. Núcleo Físico Incandescente (Bulb/Ember Core + Volumetric Glow estilo webgl_lights_physical)
    if (!this._emberGeom) {
      this._emberGeom = new THREE.OctahedronGeometry(0.95, 1);
    }
    const emberMat = new THREE.MeshBasicMaterial({
      color: 0xfff7ed,
      transparent: true,
      opacity: 0.92
    });
    const emberMesh = new THREE.Mesh(this._emberGeom, emberMat);
    emberMesh.position.set(lx, alturaLuz, 0);
    obj3D.add(emberMesh);

    let bulbHaloMesh = null;
    if (tex && this._haloGeom) {
      const bulbHaloMat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.72,
        side: THREE.DoubleSide
      });
      bulbHaloMesh = new THREE.Mesh(this._haloGeom, bulbHaloMat);
      bulbHaloMesh.position.set(lx, alturaLuz, 0);
      bulbHaloMesh.scale.set(7.5, 1, 7.5);
      obj3D.add(bulbHaloMesh);
    }

    // 3. PointLight Física Calibrada (Inverse-Square decay = 2.0 e alcance generoso para banhar telhados e árvores)
    const alcanceFisico = Math.max(raioMundo * 3.1, 82);
    const baseInt = tipoLuz === "luminaria" ? 1.6 : (tipoLuz === "vigilia" ? 1.5 : 1.35);
    const pointLight = new THREE.PointLight(corHex, baseInt, alcanceFisico, 2.0);
    pointLight.position.set(lx, alturaLuz, 0);
    pointLight.castShadow = false;
    obj3D.add(pointLight);

    const phase = (gx * 37 + gy * 71) % 12;
    this.infraLuzes.set(key, {
      light: pointLight,
      halo: haloMesh,
      ember: emberMesh,
      bulbHalo: bulbHaloMesh,
      corHex,
      baseIntensity: baseInt,
      baseOpacity: tipoLuz === "luminaria" ? 0.72 : 0.62,
      phase,
      tipoLuz,
      objetoId,
      gx,
      gy,
      notificacaoAte: 0,
      notificacaoCor: 0
    });
  }

  /**
   * Remove luz, núcleo incandescente e halo de infraestrutura quando a célula é limpa ou demolida
   */
  _removerLuzInfraestrutura(key) {
    const item = this.infraLuzes.get(key);
    if (item) {
      if (item.light && item.light.parent) item.light.parent.remove(item.light);
      if (item.halo && item.halo.parent) item.halo.parent.remove(item.halo);
      if (item.ember && item.ember.parent) item.ember.parent.remove(item.ember);
      if (item.bulbHalo && item.bulbHalo.parent) item.bulbHalo.parent.remove(item.bulbHalo);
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
      const item3D = CharacterSystem3D.obterOuCriarCriatura(cr.id, tier, cr.papelEspecial, this.criaturasGroup);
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
   * Localiza a malha 3D de um edifício/estrutura na grade (suporta chaves 'x,y', 'x_y' e resolução de âncora)
   */
  _obterEdificioMesh(gx, gy) {
    if (gx === undefined || gy === undefined || gx < 0 || gy < 0) return null;
    let rx = gx;
    let ry = gy;
    if (this.lastGridRef && this.lastGridRef[gx] && this.lastGridRef[gx][gy] && this.lastGridRef[gx][gy].ancora) {
      rx = this.lastGridRef[gx][gy].ancora.x;
      ry = this.lastGridRef[gx][gy].ancora.y;
    }
    return (
      this.edificioMeshes.get(`${rx},${ry}`) ||
      this.edificioMeshes.get(`${rx}_${ry}`) ||
      this.edificioMeshes.get(`${gx},${gy}`) ||
      this.edificioMeshes.get(`${gx}_${gy}`) ||
      null
    );
  }

  /**
   * Define a célula atualmente selecionada/inspecionada e projeta o Anel 3D de Esfera de Influência
   */
  setSelectedCell(gx, gy) {
    if (gx === null || gy === null || gx === undefined || gy === undefined || gx < 0 || gy < 0) {
      this.selectedCell = { x: -1, y: -1 };
      this._atualizarAnelInfluencia3D(-1, -1);
      this.markDirty(600);
      return;
    }
    let rx = gx;
    let ry = gy;
    if (this.lastGridRef && this.lastGridRef[gx] && this.lastGridRef[gx][gy] && this.lastGridRef[gx][gy].ancora) {
      rx = this.lastGridRef[gx][gy].ancora.x;
      ry = this.lastGridRef[gx][gy].ancora.y;
    }
    this.selectedCell = { x: rx, y: ry };
    this._atualizarAnelInfluencia3D(rx, ry);
    this.markDirty(1200);
  }

  /**
   * Constrói ou remove o Anel Rúnico 3D de Esfera de Influência no solo (y = 0.35)
   */
  _atualizarAnelInfluencia3D(gx, gy) {
    if (typeof THREE === "undefined") return;
    if (!this.influenceRingsGroup) {
      this.influenceRingsGroup = new THREE.Group();
      this.influenceRingsGroup.name = "InfluenceRings3D";
      if (this.scene) this.scene.add(this.influenceRingsGroup);
    }

    while (this.influenceRingsGroup.children.length > 0) {
      const child = this.influenceRingsGroup.children[0];
      this.influenceRingsGroup.remove(child);
      if (child.children) {
        for (let i = 0; i < child.children.length; i++) {
          const sub = child.children[i];
          if (sub.geometry && sub.geometry.dispose) sub.geometry.dispose();
          if (sub.material && sub.material.dispose) sub.material.dispose();
        }
      }
    }
    this.activeInfluenceRing = null;

    if (gx < 0 || gy < 0 || gx >= GRID_SIZE || gy >= GRID_SIZE) return;

    let rx = gx;
    let ry = gy;
    if (this.lastGridRef && this.lastGridRef[gx] && this.lastGridRef[gx][gy] && this.lastGridRef[gx][gy].ancora) {
      rx = this.lastGridRef[gx][gy].ancora.x;
      ry = this.lastGridRef[gx][gy].ancora.y;
    }

    let sphere = InfluenceSphereSystem ? InfluenceSphereSystem.getSphereAtRoot(rx, ry) : null;
    if (!sphere && this.lastGridRef && this.lastGridRef[rx] && this.lastGridRef[rx][ry]) {
      const cel = this.lastGridRef[rx][ry];
      if (cel.objeto && InfluenceSphereSystem) {
        sphere = InfluenceSphereSystem.registerSphere(rx, ry, cel.objeto, cel.nivel || 1);
      }
    }
    if (!sphere) return;

    const idStr = String(sphere.buildingId || "");
    let corHex = 0xdc2626; // Carmesim visceral default
    if (idStr === "butcher_table" || idStr === "cowking" || idStr === "talho_carnificina") {
      corHex = 0xdc2626; // Carmesim visceral
    } else if (idStr === "tower" || idStr === "torre_vigia_floresta") {
      corHex = 0x38bdf8; // Azul arcano de vigília
    }

    const radiusWorld = sphere.radius * this.TILE_SIZE;
    const wpos = this.gridToWorld(sphere.gx, sphere.gy, 0);

    const ringGroup = new THREE.Group();
    ringGroup.position.set(wpos.x, (wpos.y || 0) + 0.35, wpos.z);

    const ringGeom = new THREE.RingGeometry(Math.max(0.5, radiusWorld - 0.8), radiusWorld, 48);
    const ringMat = new THREE.MeshBasicMaterial({
      color: corHex,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const ringMesh = new THREE.Mesh(ringGeom, ringMat);
    if (ringMesh.rotation) ringMesh.rotation.x = -Math.PI / 2;

    const discGeom = THREE.CircleGeometry
      ? new THREE.CircleGeometry(radiusWorld, 48)
      : new THREE.RingGeometry(0.01, radiusWorld, 32);
    const discMat = new THREE.MeshBasicMaterial({
      color: corHex,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const discMesh = new THREE.Mesh(discGeom, discMat);
    if (discMesh.rotation) discMesh.rotation.x = -Math.PI / 2;

    ringGroup.add(discMesh);
    ringGroup.add(ringMesh);
    ringGroup.userData = {
      gx: sphere.gx,
      gy: sphere.gy,
      buildingId: sphere.buildingId,
      type: sphere.type,
      radius: sphere.radius,
      radiusWorld,
      colorHex: corHex,
      ringMesh,
      discMesh
    };

    this.influenceRingsGroup.add(ringGroup);
    this.activeInfluenceRing = ringGroup;
  }

  /**
   * Dispara uma pulsação elástica 3D (scale 1.0 -> 1.15 -> 1.0 em 320ms) ao clicar ou aprimorar edifício
   */
  triggerBuildingPulse(gx, gy, durationMs = 320) {
    let rx = gx;
    let ry = gy;
    if (this.lastGridRef && this.lastGridRef[gx] && this.lastGridRef[gx][gy] && this.lastGridRef[gx][gy].ancora) {
      rx = this.lastGridRef[gx][gy].ancora.x;
      ry = this.lastGridRef[gx][gy].ancora.y;
    }

    const mesh = this._obterEdificioMesh(rx, ry);
    const key = `${rx},${ry}`;
    const pulseEntry = {
      gx: rx,
      gy: ry,
      elapsedMs: 0,
      durationMs: Math.max(80, durationMs),
      maxScale: 1.15,
      currentMultiplier: 1.08
    };
    this.activePulses.set(key, pulseEntry);

    if (mesh && mesh.scale && typeof mesh.scale.set === "function") {
      const base = (mesh.userData && mesh.userData.baseScale) || 1.0;
      const s = base * pulseEntry.currentMultiplier;
      mesh.scale.set(s, s, s);
    }
    this.markDirty(durationMs + 200);
    return pulseEntry;
  }

  /**
   * Atualiza todas as pulsações elásticas 3D ativas (1.0 -> 1.15 -> 1.0)
   */
  _atualizarPulsosEdificios3D(passoSegundos) {
    if (!this.activePulses || this.activePulses.size === 0) return;
    const dtMs = Math.max(1, passoSegundos * 1000);

    for (const [key, pulse] of this.activePulses.entries()) {
      pulse.elapsedMs += dtMs;
      const t = Math.min(1.0, pulse.elapsedMs / pulse.durationMs);
      const wave = Math.sin(t * Math.PI); // 0 -> 1 -> 0
      const mult = 1.0 + (pulse.maxScale - 1.0) * wave;
      pulse.currentMultiplier = t >= 1.0 ? 1.0 : mult;

      const mesh = this._obterEdificioMesh(pulse.gx, pulse.gy);
      if (mesh && mesh.scale && typeof mesh.scale.set === "function") {
        const base = (mesh.userData && mesh.userData.baseScale) || 1.0;
        const finalScale = base * pulse.currentMultiplier;
        mesh.scale.set(finalScale, finalScale, finalScale);
      }

      if (t >= 1.0) {
        this.activePulses.delete(key);
      } else {
        this.markDirty(100);
      }
    }
  }

  /**
   * Oclusão Dinâmica 3D: reduz a opacidade para 0.35 em árvores e estruturas altas
   * quando servos, Mordecai ou o cursor estão atrás delas em relação ao yaw da câmera.
   * Não alterna `material.transparent` para erradicar recompilações de shaders WebGL e flickers na tela.
   */
  _atualizarOclusao3D() {
    if (!this.edificioMeshes || this.edificioMeshes.size === 0 || !ForegroundLayerSystem) return;

    const cursorRef = (this.mouseGrid && this.mouseGrid.x >= 0 && this.mouseGrid.y >= 0)
      ? this.mouseGrid
      : null;

    let mudouQualquer = false;

    for (const [, obj3D] of this.edificioMeshes.entries()) {
      if (!obj3D || !obj3D.userData) continue;
      const { gx, gy, objetoId } = obj3D.userData;
      const targetAlpha = ForegroundLayerSystem.getTileOcclusionAlpha(gx, gy, objetoId, {
        cursor: cursorRef,
        yaw: this.currentYaw
      });

      const currentAlpha = obj3D.userData.occlusionOpacity !== undefined ? obj3D.userData.occlusionOpacity : 1.0;
      if (Math.abs(currentAlpha - targetAlpha) < 0.001) continue;

      obj3D.userData.occlusionOpacity = targetAlpha;
      mudouQualquer = true;
      const isOccluded = targetAlpha < 0.99;

      const aplicarAlphaMesh = (meshNode) => {
        if (!meshNode || !meshNode.material) return;
        // Se usa o material fallback compartilhado e precisa ficar translúcido, instancia material próprio
        if (meshNode.material === this._fallbackMat && isOccluded && typeof THREE !== "undefined" && THREE.MeshStandardMaterial) {
          meshNode.material = new THREE.MeshStandardMaterial({
            color: 0x475569,
            roughness: 0.8,
            transparent: true,
            opacity: targetAlpha,
            depthWrite: !isOccluded
          });
          return;
        }
        const mats = Array.isArray(meshNode.material) ? meshNode.material : [meshNode.material];
        for (let i = 0; i < mats.length; i++) {
          const m = mats[i];
          m.opacity = targetAlpha;
          // depthWrite desativado suavemente enquanto translúcido para revelar atores sem recompilar shader
          m.depthWrite = !isOccluded;
        }
      };

      if (typeof obj3D.traverse === "function") {
        obj3D.traverse((child) => {
          if (child.isMesh || child.material) aplicarAlphaMesh(child);
        });
      } else {
        aplicarAlphaMesh(obj3D);
      }
    }

    if (mudouQualquer) {
      this.markDirty(120);
    }
  }

  /**
   * Inicia um Tween suave de câmera 3D (pan X/Z, zoom e rotação yaw) usando easeInOutCubic
   */
  tweenCamera3D({ targetX, targetZ, targetZoom, targetYaw, durationMs = 450 } = {}) {
    const startX = this.targetCenter.x;
    const startZ = this.targetCenter.z;
    const startZoom = this.zoom;
    const startYaw = this.currentYaw;

    const endX = typeof targetX === "number" ? targetX : startX;
    const endZ = typeof targetZ === "number" ? targetZ : startZ;
    const endZoom = typeof targetZoom === "number" ? Math.min(Math.max(targetZoom, 0.3), 4.5) : startZoom;
    const endYaw = typeof targetYaw === "number" ? targetYaw : this.targetYaw;

    if (typeof targetYaw === "number") {
      this.targetYaw = endYaw;
      this.isTweeningRotation = true;
    }

    this.cameraTween = {
      startX,
      startZ,
      startZoom,
      startYaw,
      targetX: endX,
      targetZ: endZ,
      targetZoom: endZoom,
      targetYaw: endYaw,
      elapsedMs: 0,
      durationMs: Math.max(50, durationMs),
      active: true
    };

    this.markDirty(durationMs + 250);
    return this.cameraTween;
  }

  /**
   * Centraliza suavemente a câmera 3D sobre uma célula da grade (gx, gy) com zoom cinematográfico
   */
  tweenToGrid(gx, gy, targetZoom = 1.35, durationMs = 600) {
    const wpos = this.gridToWorld(gx, gy, 0);
    return this.tweenCamera3D({
      targetX: wpos.x,
      targetZ: wpos.z,
      targetZoom,
      durationMs
    });
  }

  /**
   * Atualiza o estado de interpolação do Tween 3D de câmera a cada frame
   */
  _updateCameraTween3D(dtMs) {
    if (!this.cameraTween || !this.cameraTween.active) return false;
    const tw = this.cameraTween;
    tw.elapsedMs += Math.max(0, dtMs);
    const rawT = Math.min(1.0, tw.elapsedMs / tw.durationMs);
    const eased = easeInOutCubic(rawT);

    this.targetCenter.x = lerp(tw.startX, tw.targetX, eased);
    this.targetCenter.z = lerp(tw.startZ, tw.targetZ, eased);
    this.zoom = lerp(tw.startZoom, tw.targetZoom, eased);
    this.currentYaw = lerp(tw.startYaw, tw.targetYaw, eased);

    this.updateCameraProjection();

    if (rawT >= 1.0) {
      this.targetCenter.x = tw.targetX;
      this.targetCenter.z = tw.targetZ;
      this.zoom = tw.targetZoom;
      this.currentYaw = tw.targetYaw;
      this.targetYaw = tw.targetYaw;
      tw.active = false;
      this.cameraTween = null;
      this.isTweeningRotation = false;
    } else {
      this.markDirty(120);
    }
    return true;
  }

  /**
   * Controles de Câmera: Rotação para a esquerda (Q / Botão HUD) com Tween suave
   */
  rotateLeft() {
    const nextYaw = this.targetYaw - Math.PI / 4; // 45° de rotação suave
    this.tweenCamera3D({ targetYaw: nextYaw, durationMs: 420 });
    this.markDirty(500);
  }

  /**
   * Controles de Câmera: Rotação para a direita (E / Botão HUD) com Tween suave
   */
  rotateRight() {
    const nextYaw = this.targetYaw + Math.PI / 4;
    this.tweenCamera3D({ targetYaw: nextYaw, durationMs: 420 });
    this.markDirty(500);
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

    // 2. Aplica o novo zoom com limites estendidos (0.3x visão ampla até 4.5x macro)
    const novoZoom = Math.min(Math.max(this.zoom * zoomFactor, 0.3), 4.5);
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
   * Alterna ou define explicitamente o modo de Câmera Livre (Ferramenta Mão)
   */
  setModoCameraLivre(ativo) {
    this.modoCameraLivre = !!ativo;
    if (this.canvas) {
      this.canvas.style.cursor = this.modoCameraLivre ? "grab" : "crosshair";
    }
  }

  /**
   * Ligações de Eventos de Interação (Pan, Rotação Livre, Zoom, Raycasting, Isolamento Touch & Long-Press Radial)
   */
  _bindEvents() {
    if (!this.canvas) return;

    const clearHoldTimer = () => {
      if (this._holdTimer) {
        clearTimeout(this._holdTimer);
        this._holdTimer = null;
      }
    };

    // Movimento do Mouse e Toque (Pan Suave 1:1, Rotação e Picking)
    const onPointerMove = (e) => {
      this.markDirty(600);
      const rect = this.canvas.getBoundingClientRect();
      this.mouseNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.mouseNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (this.pointerDownPos) {
        const d = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
        if (d > 7) {
          this.hasMovedDrag = true;
          clearHoldTimer();
        }
      }

      if (this._activePointers && this._activePointers.size >= 2) {
        this._hadMultiTouchInGesture = true;
        clearHoldTimer();
        return;
      }

      if (this.isRotating) {
        const dx = e.clientX - this.dragStart.x;
        this.targetYaw += dx * 0.008;
        this.dragStart.x = e.clientX;
        this.dragStart.y = e.clientY;
      } else if (this.isDragging) {
        // CÁLCULO ISOMÉTRICO 1:1 ANCORADO NO PONTO DO MUNDO
        // Garante que o ponto do terreno onde o cursor/mão segurou permaneça travado sob a mão
        const height = rect.height || 600;
        const baseSpan = 260;
        const currentSpan = baseSpan / Math.max(0.65, this.zoom);
        const pixelSize = currentSpan / height;

        const dx = e.clientX - this.dragStart.x;
        const dy = e.clientY - this.dragStart.y;

        const sinY = Math.sin(this.currentYaw);
        const cosY = Math.cos(this.currentYaw);
        const sinPitch = Math.sin(this.pitch);

        const deltaX = pixelSize * (dx * cosY + (dy * sinY) / sinPitch);
        const deltaZ = pixelSize * (-dx * sinY + (dy * cosY) / sinPitch);

        this.targetCenter.x = this.cameraStartTarget.x - deltaX;
        this.targetCenter.z = this.cameraStartTarget.z - deltaZ;
        this._updateCameraTransform();
      } else {
        this._updateRaycastHover();
      }
    };

    this.canvas.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointermove', (e) => {
      if (this.isDragging || this.isRotating) {
        onPointerMove(e);
      }
    });

    // Pressionar Botão ou Toque (Exclusivo e Isolado ao Canvas)
    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.target && e.target !== this.canvas) {
        this._pointerStartedOnCanvas = false;
        return;
      }

      // Se o Disco Radial Glassmórfico estiver aberto, tocar no mapa apenas o recolhe sem disparar ação fantasma
      const radialMenu = EngineRegistry ? EngineRegistry.get("RadialTouchMenu") : null;
      if (radialMenu && typeof radialMenu.isOpen === "function" && radialMenu.isOpen()) {
        radialMenu.close();
        this._pointerStartedOnCanvas = false;
        return;
      }

      if (e.pointerId !== undefined) {
        this._activePointers.add(e.pointerId);
      }

      if (this._activePointers.size >= 2) {
        this._hadMultiTouchInGesture = true;
        this.isDragging = false;
        this.isRotating = false;
        clearHoldTimer();
        return;
      }

      this._pointerStartedOnCanvas = true;
      this._hadMultiTouchInGesture = false;
      this._longPressConsumed = false;

      this.markDirty();
      const rect = this.canvas.getBoundingClientRect();
      this.mouseNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.mouseNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      this.pointerDownPos = { x: e.clientX, y: e.clientY };
      this.hasMovedDrag = false;
      this._updateRaycastHover();

      // Inicia detecção de Long-Press (Segurar num item do cenário abre o Disco Radial Glassmórfico)
      clearHoldTimer();
      const startGx = this.mouseGrid.x;
      const startGy = this.mouseGrid.y;
      const startClientX = e.clientX;
      const startClientY = e.clientY;

      if (startGx >= 0 && startGx < GRID_SIZE && startGy >= 0 && startGy < GRID_SIZE) {
        this._holdTimer = setTimeout(() => {
          this._holdTimer = null;
          if (!this.hasMovedDrag && !this._hadMultiTouchInGesture && this._activePointers.size <= 1) {
            if (typeof this.onTileHold === "function") {
              const opened = this.onTileHold(startGx, startGy, startClientX, startClientY, e);
              if (opened) {
                this._longPressConsumed = true;
                this.isDragging = false;
              }
            }
          }
        }, 340);
      }

      // 1. Rotação livre (Botão do meio / scroll, ou Alt + Clique)
      if (e.button === 1 || (e.button === 0 && e.altKey)) {
        clearHoldTimer();
        this.isRotating = true;
        this.dragStart.x = e.clientX;
        this.dragStart.y = e.clientY;
        e.preventDefault();
        return;
      }

      // 2. Pan com botão direito ou Shift
      if (e.button === 2 || (e.button === 0 && e.shiftKey)) {
        clearHoldTimer();
        this.isDragging = true;
        this.dragStart.x = e.clientX;
        this.dragStart.y = e.clientY;
        this.cameraStartTarget = { ...this.targetCenter };
        try {
          if (typeof this.canvas.setPointerCapture === 'function' && e.pointerId !== undefined) {
            this.canvas.setPointerCapture(e.pointerId);
            this._capturedPointerId = e.pointerId;
          }
        } catch (_) {}
        e.preventDefault();
        return;
      }

      // 3. MODO MÃO / CÂMERA LIVRE: botão esquerdo ou toque inicia Pan suave 1:1 pelo reino!
      if (this.modoCameraLivre && (e.button === 0 || e.pointerType === "touch")) {
        this.isDragging = true;
        this.dragStart.x = e.clientX;
        this.dragStart.y = e.clientY;
        this.cameraStartTarget = { ...this.targetCenter };
        if (this.canvas) this.canvas.style.cursor = "grabbing";
        try {
          if (typeof this.canvas.setPointerCapture === 'function' && e.pointerId !== undefined) {
            this.canvas.setPointerCapture(e.pointerId);
            this._capturedPointerId = e.pointerId;
          }
        } catch (_) {}
        return;
      }

      // 4. Modos de Ação (Pintar / Apagar):
      // No Desktop (mouse), aplica imediatamente; no Touch (iPad/iPhone), aguarda confirmação no pointerup
      // para nunca colidir com Pinch-to-Zoom (2 dedos) ou Long-Press Radial!
      if (e.button === 0 && e.pointerType !== "touch") {
        if (this.mouseGrid.x >= 0 && this.mouseGrid.x < GRID_SIZE &&
            this.mouseGrid.y >= 0 && this.mouseGrid.y < GRID_SIZE) {
          if (this.onTileClick) {
            this.onTileClick(this.mouseGrid.x, this.mouseGrid.y, e);
          }
        }
      }
    });

    const stopDrag = (e) => {
      clearHoldTimer();

      if (e && e.pointerId !== undefined) {
        this._activePointers.delete(e.pointerId);
      }

      try {
        if (this.canvas && typeof this.canvas.releasePointerCapture === 'function' && this._capturedPointerId !== undefined && this._capturedPointerId !== null) {
          this.canvas.releasePointerCapture(this._capturedPointerId);
          this._capturedPointerId = null;
        }
      } catch (_) {}

      const isValidSingleTap =
        this._pointerStartedOnCanvas &&
        !this.hasMovedDrag &&
        !this._hadMultiTouchInGesture &&
        !this._longPressConsumed &&
        e &&
        e.type !== "pointercancel" &&
        (e.button === 0 || e.pointerType === "touch");

      // Dispara o clique validado se estávamos em Modo Câmera Livre OU se foi um toque mobile (adiado do pointerdown)
      if (isValidSingleTap && (this.modoCameraLivre || e.pointerType === "touch")) {
        this._updateRaycastHover();
        if (this.mouseGrid.x >= 0 && this.mouseGrid.x < GRID_SIZE &&
            this.mouseGrid.y >= 0 && this.mouseGrid.y < GRID_SIZE) {
          if (this.onTileClick) {
            this.onTileClick(this.mouseGrid.x, this.mouseGrid.y, e);
          }
        }
      }

      this.isDragging = false;
      this.isRotating = false;
      this.pointerDownPos = null;
      if (this._activePointers.size === 0) {
        this._pointerStartedOnCanvas = false;
        this._hadMultiTouchInGesture = false;
        this._longPressConsumed = false;
      }
      if (this.canvas && this.modoCameraLivre) {
        this.canvas.style.cursor = "grab";
      }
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

    // 1. Prioridade A: Interseção Soberana ultra-otimizada contra Hit-Colliders (não-recursivo, zero lag com GLB pesados)
    if (this.collidersGroup && this.collidersGroup.children.length > 0) {
      const hitsColliders = this.raycaster.intersectObjects(this.collidersGroup.children, false);
      if (hitsColliders.length > 0) {
        for (let i = 0; i < hitsColliders.length; i++) {
          const hit = hitsColliders[i];
          const col = hit.object;
          if (col && col.userData && col.userData.gx !== undefined && col.userData.gy !== undefined) {
            const gx = col.userData.gx;
            const gy = col.userData.gy;
            if (gx >= 0 && gx < GRID_SIZE && gy >= 0 && gy < GRID_SIZE) {
              targetGridX = gx;
              targetGridY = gy;
              menorDistancia = hit.distance;
              break;
            }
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

      const fpW = (this.cursorFootprint && this.cursorFootprint.w) || 1;
      const fpH = (this.cursorFootprint && this.cursorFootprint.h) || 1;
      const offsetX = (fpW - 1) * (this.TILE_SIZE / 2);
      const offsetZ = (fpH - 1) * (this.TILE_SIZE / 2);

      // Calcula a elevação máxima sobre a pegada para nunca enterrar o cursor no solo
      let maxElev = 0;
      if (this.cacheElev) {
        for (let dy = 0; dy < fpH; dy++) {
          for (let dx = 0; dx < fpW; dx++) {
            const cx = targetGridX + dx;
            const cy = targetGridY + dy;
            if (cx < GRID_SIZE && cy < GRID_SIZE) {
              const el = this.cacheElev[cy * GRID_SIZE + cx] || 0;
              if (el > maxElev) maxElev = el;
            }
          }
        }
      }

      const wpos = this.gridToWorld(targetGridX, targetGridY, maxElev);
      this.cursorMesh.position.set(wpos.x + offsetX, (maxElev * 6) + 0.42, wpos.z + offsetZ);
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
    // Mantém o render fluido a 60 fps se animações estiverem ativas (névoa volumétrica, personagens ou partículas)
    if (this.animacoesAtivas) {
      this.activeUntil = Math.max(this.activeUntil, agora + 600);
    }
    if (CharacterSystem3D && CharacterSystem3D.instances && CharacterSystem3D.instances.size > 0) {
      this.activeUntil = Math.max(this.activeUntil, agora + 250);
    }
    if (agora >= this.activeUntil && (agora - this._ultimoRender) < this.IDLE_FRAME_MS) return;

    // Passo efetivo desde o último render real (limitado para evitar saltos após aba oculta)
    const passo = Math.min(this._acumulado, 0.1);
    this._acumulado = 0;
    this._ultimoRender = agora;
    this.tempo += passo;

    // 1. Tween Suave de Câmera 3D (easeInOutCubic para pan, zoom e rotação)
    const tweenAtivo = this._updateCameraTween3D(passo * 1000);
    if (!tweenAtivo) {
      const yawDiff = this.targetYaw - this.currentYaw;
      if (Math.abs(yawDiff) > 0.0005) {
        this.currentYaw += yawDiff * (1 - Math.pow(1 - 0.12, passo * 60));
        this.markDirty(300);
      } else {
        this.currentYaw = this.targetYaw;
      }
    }

    // 1.b Pulsação Elástica de Estruturas 3D, Anel de Influência 3D e Oclusão Dinâmica 3D
    this._atualizarPulsosEdificios3D(passo);
    this._atualizarOclusao3D();
    if (this.activeInfluenceRing && this.activeInfluenceRing.userData) {
      const ud = this.activeInfluenceRing.userData;
      const pulseAura = Math.sin(this.tempo * 3.2) * 0.035 + 1.0;
      if (this.activeInfluenceRing.scale && typeof this.activeInfluenceRing.scale.set === "function") {
        this.activeInfluenceRing.scale.set(pulseAura, 1, pulseAura);
      }
      if (ud.ringMesh && ud.ringMesh.material) {
        ud.ringMesh.material.opacity = 0.72 + Math.sin(this.tempo * 4.0) * 0.18;
      }
      if (ud.discMesh && ud.discMesh.material) {
        ud.discMesh.material.opacity = 0.14 + Math.sin(this.tempo * 3.0) * 0.06;
      }
      this.markDirty(120);
    }

    // 2. Posicionamento da Câmera em Órbita Isométrica
    this._updateCameraTransform();

    // 3. Calibração Física Dia / Noite (webgl_lights_physical + Botanics)
    const nightFactor = opacidadeNoite > 0 ? Math.min(1.0, opacidadeNoite / 0.56) : (modoNoite ? 1.0 : 0.0);
    if ('toneMappingExposure' in this.renderer) {
      this.renderer.toneMappingExposure = 1.0 + nightFactor * 0.22;
    }

    if (this.luzSolar) {
      const sunAngle = this.currentYaw + (modoNoite ? Math.PI : 0.6);
      const sx = Math.sin(sunAngle) * 280;
      const sz = Math.cos(sunAngle) * 280;
      this.luzSolar.position.set(sx, modoNoite ? 95 : 360, sz);
      if (this.luzSolar.color && this.luzSolar.color.setHex) {
        this.luzSolar.color.setHex(modoNoite ? 0x5b7cfa : 0xedf2f7);
      }
      // Luar argênteo contido à noite (0.22) para destacar as PointLights físicas quentes (2200K)
      this.luzSolar.intensity = modoNoite ? 0.22 : 1.35;

      if (this.rimLight) {
        this.rimLight.position.set(-sx * 0.75, 160, -sz * 0.75);
        this.rimLight.color.setHex(modoNoite ? 0x818cf8 : 0x86efac);
        this.rimLight.intensity = modoNoite ? 0.22 : 0.35;
      }
    }

    if (this.luzHemisferio) {
      this.luzHemisferio.color.setHex(modoNoite ? 0x172554 : 0xcfd8dc);
      if (this.luzHemisferio.groundColor) {
        this.luzHemisferio.groundColor.setHex(modoNoite ? 0x050b14 : 0x14532d);
      }
      this.luzHemisferio.intensity = modoNoite ? 0.14 : 0.42;
    }

    if (this.luzAmbiente) {
      this.luzAmbiente.color.setHex(modoNoite ? 0x0b1120 : 0x94a3b8);
      this.luzAmbiente.intensity = modoNoite ? 0.09 : 0.26;
    }

    // 4. Pulsação e Rotação da Baliza Rúnica Focal
    if (this.pontoLuzMarcante) {
      const pulse = Math.sin(this.tempo * 2.5);
      this.pontoLuzMarcante.intensity = (modoNoite ? 2.25 : 1.2) + pulse * 0.28;

      if (this.beaconGroup) {
        this.beaconGroup.rotation.y += 0.9 * passo;
        this.beaconGroup.position.y = 32 + pulse * 1.2;
      }
    }

    // 4.b Animação Física de Incandescência e Tremulação Diferenciada (webgl_lights_physical)
    // Protocolo do Arquiteto do Vazio: Luminárias acendem estritamente à noite;
    // itens mágicos e vigília respondem com modulação arcana; notificações pulsam sob demanda.
    if (this.infraLuzes && this.infraLuzes.size > 0) {
      const agoraMs = (typeof performance !== "undefined" ? performance.now() : Date.now());
      this.infraLuzes.forEach((item) => {
        const osc = Math.sin(this.tempo * 5.2 + item.phase) * 0.14 + Math.cos(this.tempo * 2.3 + item.phase) * 0.07;
        const tipo = item.tipoLuz || "magico";

        // Notificação efêmera ativa no tile (disparada por ganho de recurso, tomo ou alerta)
        const temNotificacao = item.notificacaoAte > agoraMs;
        const fatorNotificacao = temNotificacao ? Math.min(1.0, (item.notificacaoAte - agoraMs) / 1000) : 0;
        const pulsoNotificacao = temNotificacao ? Math.sin(this.tempo * 14.0) * 0.35 + 0.65 : 0;

        let multIntensidade = 0;
        let multOpacidade = 0;
        let emberVisivel = true;

        if (tipo === "luminaria") {
          // LUMINÁRIA (Postes e tochas públicas): Apagada durante o dia pleno (nightFactor <= 0.05).
          // Acende no crepúsculo e brilha majestosa na escuridão da noite.
          if (nightFactor <= 0.05 && !temNotificacao) {
            multIntensidade = 0;
            multOpacidade = 0;
            emberVisivel = false;
          } else {
            multIntensidade = (nightFactor * 2.2) + (fatorNotificacao * pulsoNotificacao * 1.8);
            multOpacidade = (nightFactor * 1.55) + (fatorNotificacao * 0.45);
            emberVisivel = true;
          }
        } else if (tipo === "magico") {
          // EFEITOS MÁGICOS / RITUAIS (Forjas, Portais, Poços de Alma, Altares, Monólitos):
          // Brilho arcano contido de dia (0.45), exuberante e saturado à noite (2.1).
          const baseDia = 0.45;
          const boostNoite = nightFactor * 1.65;
          multIntensidade = (baseDia + boostNoite) + (fatorNotificacao * pulsoNotificacao * 2.2);
          multOpacidade = (0.5 + nightFactor * 0.95) + (fatorNotificacao * 0.5);
          emberVisivel = true;
        } else if (tipo === "vigilia") {
          // VIGÍLIA / SENTINELAS (Torres e Guarnições):
          // Tocha de prontidão contida de dia (0.25), pira de alerta alto à noite (2.2).
          const baseDia = 0.25;
          const boostNoite = nightFactor * 1.95;
          multIntensidade = (baseDia + boostNoite) + (fatorNotificacao * pulsoNotificacao * 1.8);
          multOpacidade = (0.35 + nightFactor * 1.1) + (fatorNotificacao * 0.4);
          emberVisivel = true;
        } else if (tipo === "trono") {
          // TRONO DO DOMÍNIO (Núcleo Senhorial / Cidadela):
          // Chama senhorial imponente perene.
          const baseDia = 0.6;
          const boostNoite = nightFactor * 1.65;
          multIntensidade = (baseDia + boostNoite) + (fatorNotificacao * pulsoNotificacao * 1.6);
          multOpacidade = (0.65 + nightFactor * 0.8) + (fatorNotificacao * 0.35);
          emberVisivel = true;
        }

        // Aplicação na PointLight
        if (item.light) {
          const finalIntensity = multIntensidade * (item.baseIntensity + osc);
          item.light.intensity = finalIntensity;
          item.light.visible = finalIntensity > 0.02;

          if (temNotificacao && item.notificacaoCor) {
            item.light.color.setHex(item.notificacaoCor);
          } else if (item.corHex) {
            item.light.color.setHex(item.corHex);
          }
        }

        // Aplicação no Halo de Rebatimento no Solo
        if (item.halo && item.halo.material) {
          const finalOp = Math.min(0.95, multOpacidade * (item.baseOpacity + osc * 0.16));
          item.halo.material.opacity = finalOp;
          item.halo.visible = finalOp > 0.02;
        }

        // Aplicação no Núcleo Incandescente (Ember)
        if (item.ember) {
          item.ember.visible = emberVisivel && (multIntensidade > 0.04);
          if (item.ember.visible) {
            const sEmber = (0.85 + (modoNoite ? 0.35 : 0) + (temNotificacao ? pulsoNotificacao * 0.4 : 0)) + osc * 0.22;
            item.ember.scale.set(sEmber, sEmber, sEmber);
          }
        }

        // Aplicação no Halo Volumétrico do Bulbo
        if (item.bulbHalo && item.bulbHalo.material) {
          const finalBulbOp = Math.min(0.95, multOpacidade * (0.68 + osc * 0.18));
          item.bulbHalo.material.opacity = finalBulbOp;
          item.bulbHalo.visible = finalBulbOp > 0.02;
        }
      });
    }

    // 4.c Oscilação Orgânica de Vento nas Copas Botânicas (Botanics Wind Sway)
    if (this.floraMeshes && this.floraMeshes.length > 0) {
      for (let i = 0; i < this.floraMeshes.length; i++) {
        const fm = this.floraMeshes[i];
        if (fm.rotation && fm.userData) {
          fm.rotation.z = Math.sin(this.tempo * 1.85 + fm.userData.windPhase) * 0.024;
        }
      }
    }

    // 4.d Animação Dinâmica do Cursor 3D: pulsação radiante do halo e rotação sutil dos anéis rúnicos
    if (this.cursorMesh && this.cursorMesh.visible) {
      const halo = this.cursorMesh.getObjectByName("cursorHalo");
      if (halo) {
        halo.rotation.z = this.tempo * 0.45;
        const pulse = 1.0 + 0.05 * Math.sin(this.tempo * 3.5);
        halo.scale.set(pulse, pulse, 1);
        if (halo.material) {
          const baseOp = this.cursorStatus === "invalid" ? 0.70 : 0.55;
          halo.material.opacity = baseOp + 0.20 * Math.sin(this.tempo * 4.2);
        }
      }
      const innerRing = this.cursorMesh.getObjectByName("cursorInnerRing");
      if (innerRing) {
        innerRing.rotation.z = -this.tempo * 0.70;
        if (innerRing.material) {
          innerRing.material.opacity = 0.35 + 0.15 * Math.cos(this.tempo * 3.8);
        }
      }
    }

    // 5. Sincronização do Height Fog (webgpu_fog_height) e Bruma Volumétrica Rasteira
    if (this.fogUniforms) {
      this.fogUniforms.uFogTime.value = this.tempo;
      this.fogUniforms.uFogNight.value = nightFactor;
      this.fogUniforms.uFogDensity.value = modoNoite ? 0.68 : 0.54;
      this.fogUniforms.uFogMistColor.value.setHex(modoNoite ? 0x0c1428 : 0x22483d);
      this.fogUniforms.uFogAbyssColor.value.setHex(modoNoite ? 0x030305 : 0x06070a);
    }
    if (this.groundMistLayers && this.groundMistLayers.length > 0) {
      for (let i = 0; i < this.groundMistLayers.length; i++) {
        const layer = this.groundMistLayers[i];
        if (layer.mat && layer.mat.uniforms) {
          if (layer.mat.uniforms.uTime) layer.mat.uniforms.uTime.value = this.tempo;
          if (layer.mat.uniforms.uNight) layer.mat.uniforms.uNight.value = nightFactor;
        } else if (layer.mat && layer.mat.color && layer.cfg.dayColor && layer.cfg.nightColor) {
          layer.mat.color.lerpColors(layer.cfg.dayColor, layer.cfg.nightColor, nightFactor);
        }
        if (layer.mesh) {
          layer.mesh.position.y = layer.cfg.y + Math.sin(this.tempo * 0.55 + i * 1.5) * 0.25;
        }
      }
    }
    const bgColorHex = modoNoite ? 0x030305 : 0x06070a;
    if (this.scene.background && this.scene.background.setHex) {
      this.scene.background.setHex(bgColorHex);
    }
    if (this.scene.fog) {
      this.scene.fog.color.setHex(bgColorHex);
    }

    // 5.b Sincronização do Campo Celestial de Estrelas Noturnas (ThreeUI Landscape Night)
    if (this.celestialStars) {
      if (nightFactor > 0.02) {
        this.celestialStars.visible = true;
        if (this.celestialStars.material) {
          const twinkle = Math.sin(this.tempo * 2.2) * 0.08;
          this.celestialStars.material.opacity = Math.max(0.0, nightFactor * 0.65 + twinkle);
        }
        this.celestialStars.rotation.y = this.tempo * 0.006;
      } else {
        this.celestialStars.visible = false;
      }
    }

    // 5.b Atualização dos AnimationMixers de Personagens (Mixamo SkinnedMesh) e Partículas ShaderMaterial
    CharacterSystem3D.update(passo);
    if (VoidParticleEngine3D.isInitialized) {
      VoidParticleEngine3D.update(passo, this.zoom);
    }

    // 6. Renderização WebGL pura com blindagem contra quebras de shader
    try {
      this.renderer.render(this.scene, this.camera);
    } catch (err) {
      console.error('[ThreeMapEngine] Erro no render WebGL:', err);
    }
  }
}

export const ThreeMapEngine = new ThreeMapEngineClass();

if (EngineRegistry) {
  EngineRegistry.register('ThreeMap', ThreeMapEngine);
  EngineRegistry.register('threeMap', ThreeMapEngine);
}
