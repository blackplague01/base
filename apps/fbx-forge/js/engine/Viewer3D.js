/**
 * VIEWER 3D · O VISOR DO VAZIO
 * Gerenciador de renderização WebGL pura (Three.js) para inspeção de FBX.
 * Isola a física e matemática do 3D das camadas etéreas do DOM.
 * Sistema de iluminação de 4 pontos com Farol de Câmera (Headlight) e zero neblina intrusiva.
 */

export class Viewer3D {
  constructor(canvasElement) {
    this.canvas = canvasElement;
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.controls = null;
    this.clock = new THREE.Clock();

    // Entidades Ativas
    this.currentModel = null;
    this.currentMixer = null;
    this.currentAction = null;
    this.currentAnimations = [];
    this.activeClipIndex = 0;
    this.isPlaying = false;
    this.playbackSpeed = 1.0;
    this.loopMode = THREE.LoopRepeat;

    // Helpers Visuais
    this.gridHelper = null;
    this.skeletonHelper = null;
    this.boxHelper = null;
    this.isWireframe = false;
    this.showSkeleton = false;
    this.showBox = false;
    this.showGrid = true;
    this.isClayMode = false;
    this.originalMaterials = new Map(); // mesh -> original material(s)

    // Textura Externa Complementar
    this.externalTexture = null;

    // Iluminação
    this.lights = {
      headlight: null,
      ambient: null,
      hemi: null,
      key: null,
      fill: null,
      rim: null
    };
    this.lightIntensityMultiplier = 1.0;
    this.activeLightingPreset = 'studio';

    // Callbacks para UI
    this.onAnimationTick = null; // (currentTime, totalDuration, frame)
    this.onModelLoaded = null;    // (metadata, animations)

    this._reqId = null;
    this._init();
  }

  _init() {
    const width = this.canvas.clientWidth || window.innerWidth;
    const height = this.canvas.clientHeight || window.innerHeight;

    // 1. Cena Abissal Limpa (Sem neblina para máxima nitidez e iluminação cristalina)
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0a0c13);

    // 2. Câmera Perspectiva com enquadramento dinâmico
    this.camera = new THREE.PerspectiveCamera(45, width / height, 0.05, 50000);
    this.camera.position.set(100, 80, 120);
    this.scene.add(this.camera);

    // 3. Renderizador WebGL de Alta Precisão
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
    this.renderer.toneMappingExposure = 1.1;

    // 4. OrbitControls
    this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.maxDistance = 50000;
    this.controls.minDistance = 0.1;
    this.controls.target.set(0, 0, 0);

    // 5. Grid Isométrica / Rúnica de Referência
    this._setupGrid();

    // 6. Sistema Radiante de Iluminação 3D (Com Headlight acoplado à Câmera)
    this._setupLighting();

    // 7. Eventos de Redimensionamento
    this._onResize = this._onResize.bind(this);
    window.addEventListener('resize', this._onResize);

    // 8. Loop de Animação
    this._animate = this._animate.bind(this);
    this._animate();
  }

  _setupGrid() {
    const size = 600;
    const divisions = 60;
    const colorCenterLine = new THREE.Color(0xc9a227); // Ouro
    const colorGrid = new THREE.Color(0x222a3d);       // Cinza Rúnico Visível

    this.gridHelper = new THREE.GridHelper(size, divisions, colorCenterLine, colorGrid);
    this.gridHelper.position.y = -0.05;
    this.scene.add(this.gridHelper);
  }

  _setupLighting() {
    // A. FAROL DA CÂMERA (Headlight): Acompanha sempre a direção da visão
    this.lights.headlight = new THREE.DirectionalLight(0xffffff, 0.9);
    this.lights.headlight.position.set(0, 0, 1);
    this.camera.add(this.lights.headlight);

    // B. LUZ AMBIENTE RADIANTE: Garante que nenhuma face fique escura como breu
    this.lights.ambient = new THREE.AmbientLight(0xffffff, 0.85);
    this.scene.add(this.lights.ambient);

    // C. LUZ HEMISFÉRICA: Céu Claro e Solo Sutilmente Contrastado
    this.lights.hemi = new THREE.HemisphereLight(0xffffff, 0x3d4354, 0.7);
    this.scene.add(this.lights.hemi);

    // D. LUZ PRINCIPAL DIRECIONAL (Key Light): Sombras suaves e relevo
    this.lights.key = new THREE.DirectionalLight(0xfffaed, 1.4);
    this.lights.key.position.set(250, 400, 200);
    this.lights.key.castShadow = true;
    this.lights.key.shadow.mapSize.width = 2048;
    this.lights.key.shadow.mapSize.height = 2048;
    this.lights.key.shadow.bias = -0.0005;
    this.scene.add(this.lights.key);
    this.scene.add(this.lights.key.target);

    // E. LUZ DE PREENCHIMENTO (Fill Light): Do quadrante oposto
    this.lights.fill = new THREE.DirectionalLight(0xcfd8e8, 0.8);
    this.lights.fill.position.set(-250, 200, -200);
    this.scene.add(this.lights.fill);

    // F. LUZ DE CONTORNO (Rim Light): Realce dourado na silhueta
    this.lights.rim = new THREE.DirectionalLight(0xfbbf24, 0.9);
    this.lights.rim.position.set(0, -100, -300);
    this.scene.add(this.lights.rim);

    this.setLightingPreset('studio');
  }

  /**
   * Presets Artísticos e Funcionais de Iluminação
   */
  setLightingPreset(preset) {
    this.activeLightingPreset = preset;
    const mult = this.lightIntensityMultiplier;

    if (preset === 'sun') {
      // Luz Solar Natural Branca
      this.lights.headlight.color.setHex(0xffffff);
      this.lights.headlight.intensity = 0.8 * mult;
      this.lights.ambient.color.setHex(0xffffff);
      this.lights.ambient.intensity = 0.9 * mult;
      this.lights.hemi.color.setHex(0xffffff);
      this.lights.hemi.groundColor.setHex(0x555555);
      this.lights.hemi.intensity = 0.7 * mult;
      this.lights.key.color.setHex(0xfffbe8);
      this.lights.key.intensity = 1.6 * mult;
      this.lights.fill.color.setHex(0xd0e2ff);
      this.lights.fill.intensity = 0.7 * mult;
      this.lights.rim.color.setHex(0xffe29a);
      this.lights.rim.intensity = 0.8 * mult;
      this.scene.background.setHex(0x10131d);
    } else if (preset === 'gold') {
      // Forja Dourada Visceral
      this.lights.headlight.color.setHex(0xfff7e6);
      this.lights.headlight.intensity = 0.7 * mult;
      this.lights.ambient.color.setHex(0x75603b);
      this.lights.ambient.intensity = 0.9 * mult;
      this.lights.hemi.color.setHex(0xfbbf24);
      this.lights.hemi.groundColor.setHex(0x1f190d);
      this.lights.hemi.intensity = 0.8 * mult;
      this.lights.key.color.setHex(0xfbbf24);
      this.lights.key.intensity = 1.8 * mult;
      this.lights.fill.color.setHex(0xc9a227);
      this.lights.fill.intensity = 1.0 * mult;
      this.lights.rim.color.setHex(0xdc2626);
      this.lights.rim.intensity = 1.2 * mult;
      this.scene.background.setHex(0x0e0c08);
    } else if (preset === 'void') {
      // Éter do Vazio (Dark Fantasy com Luz Púrpura / Carmesim)
      this.lights.headlight.color.setHex(0xffffff);
      this.lights.headlight.intensity = 0.7 * mult;
      this.lights.ambient.color.setHex(0x5b617a);
      this.lights.ambient.intensity = 0.75 * mult;
      this.lights.hemi.color.setHex(0xc084fc);
      this.lights.hemi.groundColor.setHex(0x181028);
      this.lights.hemi.intensity = 0.7 * mult;
      this.lights.key.color.setHex(0xc084fc);
      this.lights.key.intensity = 1.6 * mult;
      this.lights.fill.color.setHex(0x22d3ee);
      this.lights.fill.intensity = 1.1 * mult;
      this.lights.rim.color.setHex(0xdc2626);
      this.lights.rim.intensity = 1.5 * mult;
      this.scene.background.setHex(0x06060c);
    } else {
      // Estúdio Radiante (Padrão: Visibilidade Cristalina Total)
      this.lights.headlight.color.setHex(0xffffff);
      this.lights.headlight.intensity = 1.0 * mult;
      this.lights.ambient.color.setHex(0xffffff);
      this.lights.ambient.intensity = 0.95 * mult;
      this.lights.hemi.color.setHex(0xffffff);
      this.lights.hemi.groundColor.setHex(0x404859);
      this.lights.hemi.intensity = 0.75 * mult;
      this.lights.key.color.setHex(0xfffaed);
      this.lights.key.intensity = 1.5 * mult;
      this.lights.fill.color.setHex(0xcfd8e8);
      this.lights.fill.intensity = 0.8 * mult;
      this.lights.rim.color.setHex(0xfbbf24);
      this.lights.rim.intensity = 0.9 * mult;
      this.scene.background.setHex(0x0d0f17);
    }
  }

  /**
   * Modifica a intensidade global da iluminação
   */
  setLightIntensity(multiplier) {
    this.lightIntensityMultiplier = parseFloat(multiplier) || 1.0;
    this.setLightingPreset(this.activeLightingPreset);
  }

  /**
   * Carrega um modelo FBX a partir de um ArrayBuffer puro
   */
  loadFBXFromBuffer(buffer, fileName = 'model.fbx') {
    return new Promise((resolve, reject) => {
      // 1. Limpa o modelo anterior da memória (Zero Leaks)
      this.clearModel();

      const loader = new THREE.FBXLoader();

      try {
        const object = loader.parse(buffer, '');
        this._processLoadedModel(object, fileName);
        resolve(this._extractMetadata(object));
      } catch (err) {
        console.error('Falha ao parsear FBX no loader:', err);
        reject(err);
      }
    });
  }

  /**
   * Processa geometrias, centraliza no solo e extrai animações
   */
  _processLoadedModel(object, fileName) {
    this.currentModel = object;
    this.originalMaterials.clear();

    // 1. Centralização e ajuste de solo baseado na BoundingBox
    const box = new THREE.Box3().setFromObject(object);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z) || 50;

    // Desloca o modelo para que o solo fique exatamente em y = 0 e centralizado em X e Z
    object.position.x -= center.x;
    object.position.y -= box.min.y;
    object.position.z -= center.z;

    // 2. Ajuste dos Materiais e Prevenção de "Malha Preta"
    object.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;

        if (child.material) {
          const materials = Array.isArray(child.material) ? child.material : [child.material];
          
          // Salva os materiais originais
          this.originalMaterials.set(child, Array.isArray(child.material) ? [...child.material] : child.material);

          materials.forEach((mat) => {
            mat.side = THREE.DoubleSide;

            // Se o FBX exportou cor preta/muito escura sem textura, aplicamos tom neutro claro
            if (mat.color && (mat.color.r < 0.08 && mat.color.g < 0.08 && mat.color.b < 0.08)) {
              mat.color.setHex(0xd0d5dd);
            }

            if (mat.roughness !== undefined) {
              mat.roughness = 0.55;
            }
            if (mat.metalness !== undefined) {
              mat.metalness = 0.1;
            }

            if (this.externalTexture) {
              mat.map = this.externalTexture;
              mat.needsUpdate = true;
            }
          });
        }
      }
    });

    this.scene.add(object);

    // 3. Ajuste de Escala da Grade para acompanhar o tamanho do modelo
    if (this.gridHelper) {
      const gridScale = Math.max(1, maxDim / 100);
      this.gridHelper.scale.set(gridScale, 1, gridScale);
    }

    // 4. Helpers
    this._rebuildHelpers(object);

    // 5. Configuração de Animações
    this.currentAnimations = object.animations || [];
    if (this.currentAnimations.length > 0) {
      this.currentMixer = new THREE.AnimationMixer(object);
      this.playAnimationIndex(0);
    } else {
      this.currentMixer = null;
      this.currentAction = null;
      this.isPlaying = false;
    }

    // 6. Ajuste automático de câmera e reposicionamento de luzes
    this.fitCameraToModel(object);

    // 7. Notifica metadados extraídos
    const metadata = this._extractMetadata(object);
    if (this.onModelLoaded) {
      this.onModelLoaded(metadata, this.currentAnimations);
    }
  }

  /**
   * Extrai contagem de vértices, triângulos, ossos e dimensões
   */
  _extractMetadata(object) {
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

    return {
      vertices,
      triangles: Math.round(triangles),
      meshes,
      bones,
      dimensions: {
        x: parseFloat(size.x.toFixed(2)),
        y: parseFloat(size.y.toFixed(2)),
        z: parseFloat(size.z.toFixed(2))
      }
    };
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

    // Skeleton Helper com ossos visíveis
    this.skeletonHelper = new THREE.SkeletonHelper(object);
    this.skeletonHelper.visible = this.showSkeleton;
    this.scene.add(this.skeletonHelper);

    // Bounding Box Helper Dourada
    this.boxHelper = new THREE.BoxHelper(object, 0xc9a227);
    this.boxHelper.visible = this.showBox;
    this.scene.add(this.boxHelper);
  }

  /**
   * Enquadra a câmera perfeitamente ao tamanho da entidade
   */
  fitCameraToModel(object) {
    const box = new THREE.Box3().setFromObject(object);
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z) || 50;

    const fov = this.camera.fov * (Math.PI / 180);
    let cameraDistance = Math.abs((maxDim * 0.7) / Math.sin(fov / 2)) * 1.35;
    cameraDistance = Math.max(cameraDistance, 5);

    const centerY = size.y * 0.5;
    this.controls.target.set(0, centerY, 0);

    // Posiciona a câmera em ângulo harmônico 3/4
    this.camera.position.set(cameraDistance * 0.75, centerY + (cameraDistance * 0.55), cameraDistance * 0.75);
    this.camera.near = cameraDistance / 200;
    this.camera.far = cameraDistance * 50;
    this.camera.updateProjectionMatrix();

    this.controls.maxDistance = cameraDistance * 10;
    this.controls.minDistance = cameraDistance * 0.05;
    this.controls.update();

    // Reposiciona as luzes em torno da escala do modelo
    this._repositionLights(centerY, cameraDistance);
  }

  _repositionLights(centerY, dist) {
    // Luz Direcional Principal
    this.lights.key.position.set(dist * 0.8, centerY + (dist * 1.2), dist * 0.7);
    this.lights.key.target.position.set(0, centerY, 0);
    this.lights.key.target.updateMatrixWorld();

    // Luz de Preenchimento
    this.lights.fill.position.set(-dist * 0.8, centerY + (dist * 0.6), -dist * 0.6);

    // Luz de Contorno (Rim)
    this.lights.rim.position.set(0, centerY + (dist * 0.4), -dist * 1.1);
  }

  /**
   * Presets de Ângulo de Câmera (Com Isometria 2:1 Pura do Necro)
   */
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
      // ISOMETRIA 2:1 PURA (Ângulo canônico dimétrico do Necro: ~26.565° com rotação de 45°)
      const anglePitch = Math.atan(0.5);
      const h = Math.sin(anglePitch) * dist * 1.15;
      const groundDist = Math.cos(anglePitch) * dist * 1.15;
      const offset = groundDist * Math.SQRT1_2;

      this.camera.position.set(offset, centerY + h, offset);
    } else if (preset === 'top') {
      // VISTA SUPERIOR (TOP-DOWN)
      this.camera.position.set(0.001, centerY + (dist * 1.2), 0);
    } else if (preset === 'front') {
      // VISTA FRONTAL
      this.camera.position.set(0, centerY, dist * 1.1);
    } else if (preset === 'side') {
      // VISTA LATERAL
      this.camera.position.set(dist * 1.1, centerY, 0);
    } else {
      // RESET / PERSPECTIVA LIVRE
      this.fitCameraToModel(this.currentModel);
      return;
    }

    this.controls.update();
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
          // Restaura material original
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

  // ================= LIMPEZA DE MEMÓRIA (ZERO LEAKS) =================

  clearModel() {
    if (this.currentMixer) {
      this.currentMixer.stopAllAction();
      this.currentMixer = null;
    }
    this.currentAction = null;
    this.currentAnimations = [];
    this.isPlaying = false;
    this.originalMaterials.clear();
    this.isClayMode = false;

    if (this.skeletonHelper) {
      this.scene.remove(this.skeletonHelper);
      this.skeletonHelper = null;
    }

    if (this.boxHelper) {
      this.scene.remove(this.boxHelper);
      this.boxHelper = null;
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
        const frame = Math.round(curTime * 30); // 30 FPS estimado
        this.onAnimationTick(curTime, dur, frame);
      }
    }

    if (this.controls) {
      this.controls.update();
    }

    if (this.skeletonHelper && this.skeletonHelper.visible) {
      this.skeletonHelper.update();
    }

    if (this.boxHelper && this.boxHelper.visible && this.currentModel) {
      this.boxHelper.update();
    }

    this.renderer.render(this.scene, this.camera);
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
