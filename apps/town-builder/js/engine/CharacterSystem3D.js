/**
 * CHARACTER SYSTEM 3D · O ARQUITETO DO VAZIO (VOID_OS)
 * Sistema Soberano de Gerenciamento, Rastreamento e Animação Esquelética dos Servos e Colonos 3D.
 * Implementa o padrão de esqueleto Mixamo canônico para SkinnedMeshes,
 * executando ciclos de animação (Idle, Walk, Work, Attack, Death) com Three.js AnimationMixer e Cross-Fading.
 */

import { TIERS_EVOLUCAO } from '../core/GameState.js';

export class CharacterSystem3DClass {
  constructor() {
    this.isInitialized = false;
    this.modelsBase = new Map(); // tier -> THREE.Group (master model com SkinnedMesh)
    this.animations = new Map(); // 'idle' | 'walk' | 'work' | 'attack' | 'death' -> THREE.AnimationClip
    this.instances = new Map();  // idCriatura -> { root, model, ring, mixer, actions, currentAction, currentAnim, prevPos, movingTimer }
    this.atlasTexture = null;
    this.mordecaiTextures = new Map();

    // Altura canônica no Trono Isométrico (Grid de 20 unidades de tile)
    // Um lorde ou servo tático possui 2.4 unidades de altura (encaixa perfeitamente no vão de porta das cabanas)
    this.TARGET_HEIGHT = 2.4;

    // Configuração dos caminhos canônicos (Otimizado com Textura WebP de Alta Performance)
    this.paths = {
      texture: './assets/characters/textures/WBA_GradientAtlas_Halloween_v1.webp',
      mordecaiDir: './assets/characters/textures/mordecai/',
      models: {
        'servical': './assets/characters/models/tier1_cria_cadaverica.fbx', // Zumbi Clássico (Serviçal)
        'arrastador': './assets/characters/models/tier1_arrastador_mordecai.fbx', // Mordecai Rigado (Arrastador)
        1: './assets/characters/models/tier1_cria_cadaverica.fbx',
        2: './assets/characters/models/tier2_ceifador_carnical.fbx',
        3: './assets/characters/models/tier3_guardiao_ascenso.fbx'
      },
      animations: {
        idle: './assets/characters/animations/anim_idle.fbx',
        walk: './assets/characters/animations/anim_walk.fbx',
        work: './assets/characters/animations/anim_work.fbx',
        attack: './assets/characters/animations/anim_attack.fbx',
        death: './assets/characters/animations/anim_death.fbx'
      }
    };
  }

  /**
   * Inicializa o sistema de personagens e carrega texturas, malhas e faixas de animação
   */
  init() {
    if (this.isInitialized) return;
    if (typeof THREE === 'undefined' || typeof THREE.FBXLoader === 'undefined') {
      console.warn('[CharacterSystem3D] Three.js ou FBXLoader indisponíveis.');
      return;
    }

    try {
      // 1. Carrega atlas de textura compartilhado
      const texLoader = new THREE.TextureLoader();
      this.atlasTexture = texLoader.load(this.paths.texture);
      if (typeof THREE.sRGBEncoding !== 'undefined') {
        this.atlasTexture.encoding = THREE.sRGBEncoding;
      }

      const fbxLoader = new THREE.FBXLoader();

      // 2. Carrega as animações canônicas de forma assíncrona
      for (const [key, path] of Object.entries(this.paths.animations)) {
        fbxLoader.load(
          path,
          (animObj) => {
            if (animObj.animations && animObj.animations.length > 0) {
              const clip = animObj.animations[0];
              clip.name = key;
              this._sanitizarTracks(clip);
              this.animations.set(key, clip);
              console.log(`[CharacterSystem3D] Animação '${key}' pronta (${clip.duration.toFixed(2)}s).`);

              // Se há criaturas no mapa que estão sem ação ativa, inicia a animação imediatamente
              for (const item of this.instances.values()) {
                if (!item.currentAction) {
                  this._trocarAnimacao(item, 'idle');
                }
              }
            }
          },
          undefined,
          (err) => console.warn(`[CharacterSystem3D] Falha ao carregar animação '${key}':`, err)
        );
      }

      // 3. Carrega os modelos base por Chave / Tier
      for (const [key, path] of Object.entries(this.paths.models)) {
        fbxLoader.load(
          path,
          (fbx) => {
            this._prepararModeloBase(key, fbx);
            console.log(`[CharacterSystem3D] Modelo Base '${key}' (${path.split('/').pop()}) consagrado.`);
          },
          undefined,
          (err) => {
            console.warn(`[CharacterSystem3D] Falha ao carregar modelo '${key}' (${path}), tentando fallback:`, err);
            if (key === 'arrastador') {
              fbxLoader.load('./assets/characters/models/tier1_cria_cadaverica.fbx', (fallbackFbx) => {
                this._prepararModeloBase('arrastador', fallbackFbx);
              });
            }
          }
        );
      }

      this.isInitialized = true;
    } catch (err) {
      console.error('[CharacterSystem3D] Erro na inicialização:', err);
    }
  }

  /**
   * Precarrega os modelos de personagens e animações essenciais aguardando o carregamento real
   */
  async preloadCharacters(onProgress = null) {
    if (!this.isInitialized) {
      this.init();
    }
    if (typeof THREE === 'undefined' || typeof THREE.FBXLoader === 'undefined') {
      return;
    }

    const fbxLoader = new THREE.FBXLoader();
    const tasks = [];

    // Modelos dos Tiers e Papéis Especiais
    for (const [key, path] of Object.entries(this.paths.models)) {
      if (this.modelsBase.has(key)) continue;

      tasks.push(new Promise((resolve) => {
        fbxLoader.load(
          path,
          (fbx) => {
            this._prepararModeloBase(key, fbx);
            if (onProgress) onProgress(`Lacaio '${key}' consagrado`);
            resolve();
          },
          undefined,
          () => {
            if (key === 'arrastador') {
              fbxLoader.load('./assets/characters/models/tier1_cria_cadaverica.fbx', (fb) => {
                this._prepararModeloBase('arrastador', fb);
                resolve();
              }, undefined, () => resolve());
            } else {
              resolve();
            }
          }
        );
      }));
    }

    // Animações críticas (idle, walk, work)
    for (const [key, path] of Object.entries(this.paths.animations)) {
      if (this.animations.has(key)) continue;

      tasks.push(new Promise((resolve) => {
        fbxLoader.load(
          path,
          (animObj) => {
            if (animObj.animations && animObj.animations.length > 0) {
              const clip = animObj.animations[0];
              clip.name = key;
              this._sanitizarTracks(clip);
              this.animations.set(key, clip);
              if (onProgress) onProgress(`Gesto rúnico '${key}' sintetizado`);
            }
            resolve();
          },
          undefined,
          () => resolve()
        );
      }));
    }

    await Promise.all(tasks);
  }

  /**
   * Normaliza os nomes das faixas de animação para garantir correspondência com a hierarquia Mixamo
   */
  _sanitizarTracks(clip) {
    if (!clip || !clip.tracks) return;
    for (const track of clip.tracks) {
      // Remove prefixos de armature (ex: "Armature|mixamorigHips.quaternion" -> "mixamorigHips.quaternion")
      if (track.name.includes('|')) {
        track.name = track.name.split('|').pop();
      }
      if (track.name.includes('/')) {
        track.name = track.name.split('/').pop();
      }
    }
  }

  /**
   * Prepara o modelo mestre (materiais com skinning ativo, sombras e extração de animação nativa)
   */
  _prepararModeloBase(modelKey, fbx) {
    const isMordecai = (modelKey === 'arrastador');

    fbx.traverse((child) => {
      if (child.isMesh || child.isSkinnedMesh) {
        child.castShadow = true;
        child.receiveShadow = true;

        if (isMordecai) {
          // Mordecai: Se já possui textura mapeada do FBX, ativa skinning e suavização
          if (child.material) {
            const mats = Array.isArray(child.material) ? child.material : [child.material];
            mats.forEach((m) => {
              m.skinning = true;
              m.roughness = 0.65;
              m.metalness = 0.12;
            });
          }
        } else {
          // Zumbi e Tiers genéricos: aplica o atlas canônico Halloween com skinning ativo
          const mat = new THREE.MeshStandardMaterial({
            map: this.atlasTexture,
            roughness: 0.72,
            metalness: 0.08,
            skinning: true
          });
          child.material = mat;
        }
      }
    });

    this.modelsBase.set(modelKey, fbx);
    this.modelsBase.set(String(modelKey), fbx);

    // Se o próprio FBX possuir clipe nativo embutido, guarda como clipe alternativo
    if (fbx.animations && fbx.animations.length > 0) {
      const clip = fbx.animations[0].clone();
      clip.name = `idle_${modelKey}`;
      this._sanitizarTracks(clip);
      this.animations.set(`idle_${modelKey}`, clip);
      if (!this.animations.has('idle')) {
        this.animations.set('idle', clip);
      }
    }
  }

  /**
   * Clona profundamente um SkinnedMesh com integridade de esqueleto.
   * Utiliza THREE.SkeletonUtils.clone nativo ou fallback rigoroso que reconecta bones.
   */
  _clonarModelo(modelKey) {
    const base = this.modelsBase.get(modelKey) ||
                 this.modelsBase.get(String(modelKey)) ||
                 this.modelsBase.get('servical') ||
                 this.modelsBase.get('1') ||
                 this.modelsBase.get(1);
    if (!base) return null;

    let clone = null;
    if (typeof THREE.SkeletonUtils !== 'undefined' && typeof THREE.SkeletonUtils.clone === 'function') {
      clone = THREE.SkeletonUtils.clone(base);
    } else {
      clone = this._skeletonCloneFallback(base);
    }

    // Garante que cada SkinnedMesh clonado possua material independente com skinning: true
    clone.traverse((child) => {
      if (child.isSkinnedMesh && child.material) {
        if (Array.isArray(child.material)) {
          child.material = child.material.map((m) => {
            const cm = m.clone();
            cm.skinning = true;
            return cm;
          });
        } else {
          child.material = child.material.clone();
          child.material.skinning = true;
        }
      }
    });

    return clone;
  }

  /**
   * Implementação soberana de Skeleton Clone para garantir re-vinculação dos ossos sem dependência externa
   */
  _skeletonCloneFallback(source) {
    const sourceLookup = new Map();
    const cloneLookup = new Map();
    const clone = source.clone();

    const parallelTraverse = (a, b) => {
      sourceLookup.set(b, a);
      cloneLookup.set(a, b);
      for (let i = 0; i < a.children.length; i++) {
        if (b.children[i]) {
          parallelTraverse(a.children[i], b.children[i]);
        }
      }
    };
    parallelTraverse(source, clone);

    clone.traverse((node) => {
      if (!node.isSkinnedMesh) return;
      const clonedMesh = node;
      const sourceMesh = sourceLookup.get(node);
      if (!sourceMesh || !sourceMesh.skeleton) return;

      const sourceBones = sourceMesh.skeleton.bones;
      clonedMesh.skeleton = sourceMesh.skeleton.clone();
      if (sourceMesh.bindMatrix) {
        clonedMesh.bindMatrix.copy(sourceMesh.bindMatrix);
      }

      clonedMesh.skeleton.bones = sourceBones.map((bone) => {
        return cloneLookup.get(bone) || bone;
      });

      clonedMesh.bind(clonedMesh.skeleton, clonedMesh.bindMatrix);
    });

    return clone;
  }

  /**
   * Obtém ou instancia a entidade 3D de um servo no mapa
   */
  obterOuCriarCriatura(idCriatura, tier, papelEspecial, parentGroup) {
    let modelKey = tier;
    if (tier === 1) {
      modelKey = (papelEspecial === 'arrastador') ? 'arrastador' : 'servical';
    }

    let item = this.instances.get(idCriatura);

    // Se já existe e mudou de modelo/tier, recria com o modelo do novo papel
    if (item && item.modelKey !== modelKey && this.modelsBase.has(modelKey)) {
      this.removerCriatura(idCriatura, parentGroup);
      item = null;
    }

    if (!item) {
      const model = this._clonarModelo(modelKey);
      if (!model) return null;

      const root = new THREE.Group();
      root.name = `criatura_${idCriatura}`;

      // NORMALIZAÇÃO DINÂMICA DE ESCALA:
      // Mede o bounding box real do modelo e aplica o fator de escala proporcional à escala tática
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      const rawHeight = (size.y > 0.5) ? size.y : 80;
      
      // Mordecai tem cartola que estende a altura vertical; compensamos para manter proporção visceral com as casas
      const targetH = (modelKey === 'arrastador') ? 2.55 : 2.40;
      const scale = targetH / rawHeight;

      model.scale.set(scale, scale, scale);
      // Alinha os pés rigorosamente no plano do solo Y=0
      model.position.set(0, -box.min.y * scale, 0);
      root.add(model);

      // Anel rúnico sutil aos pés do servo (0.42 a 0.62 unidades)
      const corTier = tier === 3 ? 0xc084fc : (tier === 2 ? 0xef4444 : (modelKey === 'arrastador' ? 0x10b981 : 0xfbbf24));
      const ringGeom = new THREE.RingGeometry(0.42, 0.62, 16);
      const ringMat = new THREE.MeshBasicMaterial({
        color: corTier,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.75
      });
      const ring = new THREE.Mesh(ringGeom, ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.04;
      root.add(ring);

      // Configuração do AnimationMixer atrelado à raiz do modelo clonado
      const mixer = new THREE.AnimationMixer(model);
      const actions = new Map();

      item = {
        root,
        model,
        ring,
        mixer,
        actions,
        currentAction: null,
        currentAnim: null,
        tier,
        modelKey,
        prevPos: { x: NaN, y: NaN },
        movingTimer: 0
      };

      this.instances.set(idCriatura, item);
      if (parentGroup) {
        parentGroup.add(root);
      }

      // Inicia o repouso rúnico imediatamente
      this._trocarAnimacao(item, 'idle');
    }

    return item;
  }

  /**
   * Atualiza a posição, rotação e transição de animações do servo com base na FSM
   */
  atualizarServo(idCriatura, cr, posX, posZ, delta) {
    const item = this.instances.get(idCriatura);
    if (!item) return;

    // 1. Atualiza posição no mundo 3D
    item.root.position.set(posX, 0, posZ);

    // 2. Calcula vetor de movimento e orienta a rotação suavemente
    const dx = posX - (item.prevPos.x || posX);
    const dz = posZ - (item.prevPos.y || posZ);
    const distSq = dx * dx + dz * dz;

    if (distSq > 0.0001) {
      const targetAngle = Math.atan2(dx, dz);
      let curAngle = item.model.rotation.y;
      let diff = targetAngle - curAngle;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      item.model.rotation.y += diff * Math.min(1, delta * 12);

      item.movingTimer = 0.35;
    } else if (item.movingTimer > 0) {
      item.movingTimer -= delta;
    }

    item.prevPos.x = posX;
    item.prevPos.y = posZ;

    // 3. Determina o estado da animação conforme os estados canônicos do AgentSystem
    let animAlvo = 'idle';
    const estado = (cr.estado || '').toLowerCase();

    if (estado === 'morte' || estado === 'morrendo' || estado === 'morto') {
      animAlvo = 'death';
    } else if (
      estado === 'ataque' ||
      estado === 'atacando' ||
      estado === 'conflito' ||
      estado === 'conflito_lutar' ||
      estado === 'lutando'
    ) {
      animAlvo = 'attack';
    } else if (
      item.movingTimer > 0 ||
      estado === 'a_caminho' ||
      estado === 'retornando' ||
      estado === 'vagando' ||
      estado === 'ordem_mover' ||
      estado === 'conflito_aproximar' ||
      estado === 'a_caminho_cadaver' ||
      estado === 'arrastando_corpo'
    ) {
      animAlvo = 'walk';
    } else if (estado === 'coletando' || estado === 'trabalhando') {
      animAlvo = 'work';
    } else {
      animAlvo = 'idle';
    }

    this._trocarAnimacao(item, animAlvo);
  }

  /**
   * Executa transição suave (Cross-Fade) entre clipes de animação
   */
  _trocarAnimacao(item, novaAnim) {
    if (item.currentAnim === novaAnim && item.currentAction && item.currentAction.isRunning()) {
      return;
    }

    // Procura clipe da animação alvo; se não houver, busca clipe nativo do tier ou fallback para 'idle'
    let clip = this.animations.get(novaAnim);
    if (!clip && novaAnim === 'idle') {
      clip = this.animations.get(`idle_tier_${item.tier}`);
    }
    if (!clip) {
      clip = this.animations.get('idle');
      novaAnim = 'idle';
      if (!clip) return; // Ainda aguardando carregar do armazém
    }

    // Obtém ou cria a ação no mixer da criatura
    let acaoNova = item.actions.get(novaAnim);
    if (!acaoNova) {
      try {
        acaoNova = item.mixer.clipAction(clip);
        if (novaAnim === 'death') {
          acaoNova.setLoop(THREE.LoopOnce, 1);
          acaoNova.clampWhenFinished = true;
        } else {
          acaoNova.setLoop(THREE.LoopRepeat, Infinity);
        }
        item.actions.set(novaAnim, acaoNova);
      } catch (err) {
        console.warn(`[CharacterSystem3D] Erro ao instanciar ação '${novaAnim}':`, err);
        return;
      }
    }

    const acaoAntiga = item.currentAction;
    if (acaoAntiga && acaoAntiga !== acaoNova) {
      acaoAntiga.fadeOut(0.2);
    }

    acaoNova.reset();
    acaoNova.setEffectiveTimeScale(1);
    acaoNova.setEffectiveWeight(1);
    acaoNova.fadeIn(0.2);
    acaoNova.play();

    item.currentAction = acaoNova;
    item.currentAnim = novaAnim;
  }

  /**
   * Atualiza todos os AnimationMixers ativos a cada frame
   */
  update(delta) {
    if (!this.isInitialized) return;

    for (const item of this.instances.values()) {
      if (item.mixer) {
        item.mixer.update(delta);
      }
    }
  }

  /**
   * Remove uma criatura do sistema e da cena 3D
   */
  removerCriatura(idCriatura, parentGroup) {
    const item = this.instances.get(idCriatura);
    if (!item) return;

    if (item.mixer) {
      item.mixer.stopAllAction();
    }

    if (parentGroup && item.root) {
      parentGroup.remove(item.root);
    }

    this.instances.delete(idCriatura);
  }

  /**
   * Remove criaturas órfãs (mortas ou dissolvidas)
   */
  limparOrfas(idsAtivos, parentGroup) {
    const setAtivos = new Set(idsAtivos);
    for (const id of this.instances.keys()) {
      if (!setAtivos.has(id)) {
        this.removerCriatura(id, parentGroup);
      }
    }
  }

  /**
   * Limpa todas as instâncias 3D de criaturas do mundo (Zero Memory Leak)
   */
  limpar(parentGroup = null) {
    this.limparOrfas([], parentGroup);
  }
}

export const CharacterSystem3D = new CharacterSystem3DClass();
