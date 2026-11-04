/**
 * CHARACTER SYSTEM 3D · O ARQUITETO DO VAZIO (VOID_OS)
 * Sistema Soberano de Gerenciamento, Rastreamento e Animação Esquelética dos Servos e Colonos 3D.
 * Implementa o padrão de esqueleto Mixamo canônico (33 bones) para SkinnedMeshes,
 * executando ciclos de animação (Idle, Walk, Work) com Three.js AnimationMixer e Cross-Fading.
 */

import { TIERS_EVOLUCAO } from '../core/GameState.js';

export class CharacterSystem3DClass {
  constructor() {
    this.isInitialized = false;
    this.modelsBase = new Map(); // tier -> THREE.Group (master model com SkinnedMesh)
    this.animations = new Map(); // 'idle' | 'walk' | 'work' -> THREE.AnimationClip
    this.instances = new Map();  // idCriatura -> { root, model, ring, mixer, actions, currentAction, currentAnim, prevPos, movingTimer }
    this.atlasTexture = null;

    // Fator de escala: converte altura original Mixamo (144u) para a escala tática do grid (9u)
    this.ESCALA_MIXAMO = 0.0625;

    // Configuração dos caminhos canônicos
    this.paths = {
      texture: './assets/characters/textures/WBA_GradientAtlas_Halloween_v1.png',
      models: {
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

      // 3. Carrega os modelos base por Tier
      for (const [tierStr, path] of Object.entries(this.paths.models)) {
        const tier = parseInt(tierStr, 10);
        fbxLoader.load(
          path,
          (fbx) => {
            this._prepararModeloBase(tier, fbx);
            console.log(`[CharacterSystem3D] Modelo Base do Tier ${tier} carregado.`);
          },
          undefined,
          (err) => console.warn(`[CharacterSystem3D] Falha ao carregar modelo do Tier ${tier}:`, err)
        );
      }

      this.isInitialized = true;
    } catch (err) {
      console.error('[CharacterSystem3D] Erro na inicialização:', err);
    }
  }

  /**
   * Prepara o modelo mestre (materiais com skinning ativo, sombras e extração de animação nativa)
   */
  _prepararModeloBase(tier, fbx) {
    fbx.traverse((child) => {
      if (child.isMesh || child.isSkinnedMesh) {
        child.castShadow = true;
        child.receiveShadow = true;

        // É MANDATÓRIO definir skinning: true em Three.js para SkinnedMesh deformar no shader
        const mat = new THREE.MeshStandardMaterial({
          map: this.atlasTexture,
          roughness: 0.72,
          metalness: 0.08,
          skinning: true
        });
        child.material = mat;
      }
    });

    this.modelsBase.set(tier, fbx);

    // Se o próprio FBX do modelo tiver a animação de Idle embutida, aproveita de imediato
    if (!this.animations.has('idle') && fbx.animations && fbx.animations.length > 0) {
      const clip = fbx.animations[0].clone();
      clip.name = 'idle';
      this.animations.set('idle', clip);
    }
  }

  /**
   * Clona um SkinnedMesh com integridade de esqueleto (SkeletonUtils)
   */
  _clonarModelo(tier) {
    const base = this.modelsBase.get(tier) || this.modelsBase.get(1);
    if (!base) return null;

    let clone = null;
    if (typeof THREE.SkeletonUtils !== 'undefined' && typeof THREE.SkeletonUtils.clone === 'function') {
      clone = THREE.SkeletonUtils.clone(base);
    } else {
      clone = base.clone(true);
    }

    // Garante que cada SkinnedMesh clonado possua material independente com skinning: true
    clone.traverse((child) => {
      if (child.isSkinnedMesh) {
        if (child.material) {
          child.material = child.material.clone();
          child.material.skinning = true;
        }
      }
    });

    return clone;
  }

  /**
   * Obtém ou instancia a entidade 3D de um servo no mapa
   */
  obterOuCriarCriatura(idCriatura, tier, parentGroup) {
    let item = this.instances.get(idCriatura);

    // Se já existe e mudou de tier, recria com o modelo do novo tier
    if (item && item.tier !== tier && this.modelsBase.has(tier)) {
      this.removerCriatura(idCriatura, parentGroup);
      item = null;
    }

    if (!item) {
      const model = this._clonarModelo(tier);
      if (!model) return null;

      const root = new THREE.Group();
      root.name = `criatura_${idCriatura}`;

      // Aplica a escala para proporção tática perfeita no grid
      model.scale.set(this.ESCALA_MIXAMO, this.ESCALA_MIXAMO, this.ESCALA_MIXAMO);
      model.position.set(0, 0, 0);
      root.add(model);

      // Anel rúnico de casta aos pés do servo (dourado, sangue ou púrpura)
      const corTier = tier === 3 ? 0xc084fc : (tier === 2 ? 0xef4444 : 0xfbbf24);
      const ringGeom = new THREE.RingGeometry(1.6, 2.2, 16);
      const ringMat = new THREE.MeshBasicMaterial({
        color: corTier,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.75
      });
      const ring = new THREE.Mesh(ringGeom, ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.15;
      root.add(ring);

      // Configuração do AnimationMixer atrelado à raiz do SkinnedMesh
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
        prevPos: { x: NaN, y: NaN },
        movingTimer: 0
      };

      this.instances.set(idCriatura, item);
      if (parentGroup) {
        parentGroup.add(root);
      }

      // Tenta iniciar a animação de Idle imediatamente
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

    // Se a animação desejada ainda não carregou, faz fallback para 'idle'
    let clip = this.animations.get(novaAnim);
    if (!clip) {
      clip = this.animations.get('idle');
      novaAnim = 'idle';
      if (!clip) return; // Ainda aguardando carregar do servidor
    }

    // Obtém ou cria a ação no mixer da criatura
    let acaoNova = item.actions.get(novaAnim);
    if (!acaoNova) {
      acaoNova = item.mixer.clipAction(clip);
      if (novaAnim === 'death') {
        acaoNova.setLoop(THREE.LoopOnce, 1);
        acaoNova.clampWhenFinished = true;
      } else {
        acaoNova.setLoop(THREE.LoopRepeat, Infinity);
      }
      item.actions.set(novaAnim, acaoNova);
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
}

export const CharacterSystem3D = new CharacterSystem3DClass();
