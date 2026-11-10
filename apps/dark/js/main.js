/**
 * CÓLERA / MALICE · PROJETO DARK v3.0 (SURVIVAL HORROR ISOMÉTRICO · CICLO ZOMBONK)
 * Arquitetura Híbrida GDD + Engenharia Zombonk:
 * - Início "Zero-Menu" diretamente no Mapa 00: A Casa do Protagonista (sector_00_safehouse.json)
 * - Solo Híbrido Residencial & Urbano no terrainGrid (Assoalho, Ladrilho, Tapete, Concreto, Asfalto, Óleo, Sangue)
 * - Transição Sem Reload: Casa do Protagonista (Refúgio) <-> Setor 01 (Rua da Quarentena)
 * - Câmera Tática Orbital com Look-Ahead Frontal (N5 = 4.2m), Pitch/Yaw Livre & Zoom Exponencial
 * - Combate Evoluído em Duas Camadas (Melee 125° com Knockback + Tiro Lock-On com Tracer 3D)
 * - "A Rua é a Arma": Tambores Explosivos & Zonas de Incêndio (fire-patch) + Cartas 1-de-3 em Campo
 */

// Paleta canónica do terrainGrid (Solo Residencial da Casa do Protagonista + Solo Urbano Noir)
const DARK_TERRAIN = {
  // Solos Interiores (Mapa 00: Casa do Protagonista)
  assoalho_madeira: { color: 0x2b1e16, roughness: 0.78, metalness: 0.05 },
  ladrilho_frio:    { color: 0x222a33, roughness: 0.45, metalness: 0.16 },
  tapete_gasto:     { color: 0x3b171e, roughness: 0.94, metalness: 0.02 },
  concreto_interno: { color: 0x1e232b, roughness: 0.85, metalness: 0.10 },
  // Solos Exteriores (Mapa 01: Rua da Quarentena)
  asfalto:          { color: 0x181c24, roughness: 0.85, metalness: 0.08 },
  calcada:          { color: 0x262d3b, roughness: 0.90, metalness: 0.05 },
  faixa:            { color: 0x786024, roughness: 0.65, metalness: 0.05, emissive: 0x120d02 },
  oleo:             { color: 0x090b10, roughness: 0.12, metalness: 0.85 },
  bueiro:           { color: 0x1f2530, roughness: 0.50, metalness: 0.60 },
  sangue:           { color: 0x450a14, roughness: 0.28, metalness: 0.10, emissive: 0x140205 },
  grama:            { color: 0x243e22, roughness: 0.95, metalness: 0.02 },
  grama_parque:     { color: 0x2d5427, roughness: 0.92, metalness: 0.02 }
};

// Névoa de Guerra (GDD p.1 §2.3)
const FOG_OF_WAR = {
  touchRadius: 3.4,
  coneMarginRad: 0.18,
  updateHz: 15,
  occluderPatterns: ['muro_concreto', 'portao_garagem', 'lixeira_conteiner', 'dark_casa_parede', 'dark_casa_quina', 'dark_casa_janela']
};

// Bandas Canônicas do Rig Orbital da Câmera (Zombonk class bbA / M5)
const CAMERA_BANDS = {
  pitchMin: 34 * (Math.PI / 180),
  pitchMax: 68 * (Math.PI / 180),
  distMin: 8.5,
  distMax: 28.0,
  wheelRate: 0.0011,
  lookAheadDist: 4.0,
  aimLeadDist: 1.3
};

class DarkEngine {
  constructor() {
    this.container = document.getElementById('canvasContainer');
    this.floatingLayer = document.getElementById('floatingCombatLayer');
    this.clock = new THREE.Clock();

    // Cena Atual: Inicia na Casa do Protagonista ('sector_00_safehouse')
    const urlParams = (typeof window !== 'undefined' && window.location) ? new URLSearchParams(window.location.search) : null;
    this.currentMapId = urlParams?.get('map') || 'sector_01_quarantine';
    this.sceneNodesGroup = null;

    // Estado de Sobrevivência & Persistência (Salvo entre incursões)
    this.survival = {
      day: 1,
      hour: 22,
      minute: 15,
      timeScale: 60,
      bpm: 65,
      targetBpm: 65,
      stamina: 100,
      noiseRadius: 1.0,
      targetNoiseRadius: 1.0,
      ammo: 7,
      maxAmmo: 7,
      reserveAmmo: 14,
      bandages: 2,
      flashlightOn: true,
      lootedCount: 0,
      totalLootCount: 8,
      harvestedFlesh: 2,
      harvestedBones: 2,
      voidEssence: 1,
      runKills: 0,
      runLevelUpTriggered: false,
      bonusBulletDmg: 0,
      bonusMeleeRange: 0,
      // Adaptação Somática (State of Decay Progression)
      somaticLevel: 1,
      somaticXP: 0,
      xpNextLevel: 120,
      // Recursos Táticos de Modificação & Forja Coletados na Cidade
      scrapMetal: 4,
      electronics: 2,
      gunpowder: 3,
      chemicalsMeds: 1,
      // Modificações de Armamento Instaladas na Casa
      weaponMods: {
        silencer: false,
        extendedMag: false,
        laserSight: false,
        bayonet: false
      },
      panicTimer: 0,
      panicCooldown: 0
    };
    this.loadPersistentStash();

    // Rig Orbital de Câmera Tática (Zombonk Architecture)
    this.cameraRig = {
      phi: Math.PI / 4,
      targetPhi: Math.PI / 4,
      pitch: 48 * (Math.PI / 180),
      targetPitch: 48 * (Math.PI / 180),
      dist: 15.0,
      targetDist: 15.0,
      followPoint: new THREE.Vector3(-3, 0, -2),
      lookTarget: new THREE.Vector3(0, 1, 0),
      shakeIntensity: 0,
      isOrbitDragging: false,
      dragStartX: 0,
      dragStartY: 0
    };

    // Sistema de Combate Híbrido
    this.combat = {
      autoMode: true,
      meleeCooldown: 0,
      meleeRate: 0.72,
      meleeRange: 2.65,
      meleeArcRad: (125 * Math.PI) / 180,
      meleeKnockback: 1.9,
      fireCooldown: 0,
      fireRate: 0.58,
      autoFireRange: 11.5,
      maxTargetRange: 22.0,
      lockedTarget: null,
      targetLockRing: null,
      activeEffects: [],
      firePatches: []
    };

    // Estado do Modal de Inventário Tático
    this.inventoryState = {
      isOpen: false,
      activeCategory: 'ALL',
      selectedItemId: 'pistol_9mm'
    };

    // Entidade do Jogador
    this.player = {
      mesh: null,
      flashlight: null,
      beamMesh: null,
      laserLine: null,
      noiseRing: null,
      position: new THREE.Vector3(-3, 0, -2),
      velocity: new THREE.Vector3(0, 0, 0),
      speed: 5.2,
      rotation: 0
    };

    // Coleções Dinâmicas por Mapa
    this.targets = [];
    this.bloodDecals = [];
    this.interactables = [];
    this.explosiveHazards = [];
    this.stationRings = [];
    this.activeContext = null;
    this.solidColliders = [];
    this.dynamicLights = [];
    this.moonLight = null;
    this.moonOffset = new THREE.Vector3(24, 48, 24);

    // Névoa de Guerra & Cutaway de Paredes
    this.occluders = [];
    this.cutawayMeshes = new Set();
    this.cutawayRaycaster = new THREE.Raycaster();
    this.flashlightConfig = { range: 38, color: null, energy: 14.0, shadow: true };
    this.fow = { enabled: true, accumulator: 0, raycaster: new THREE.Raycaster(), visibleCount: 0 };
    this._characterAtlas = null;

    // Inputs
    this.keys = {
      KeyW: false, KeyS: false, KeyA: false, KeyD: false,
      ShiftLeft: false, KeyQ: false, KeyC: false
    };
    this.mouse = { x: 0, y: 0, worldPos: new THREE.Vector3(), active: false };
    this.joysticks = {
      left: { active: false, startX: 0, startY: 0, currentX: 0, currentY: 0, vector: { x: 0, y: 0 } },
      right: { active: false, startX: 0, startY: 0, currentX: 0, currentY: 0, vector: { x: 0, y: 0 } }
    };

    // Cache Global de GLTFs & Padrões Necro Void de Transição Fluida
    this.gltfCache = new Map();
    this.townGlbCache = null;
    this.isTransitioning = false;
    this.loadingScreen = {
      overlay: document.getElementById('loadingScreenOverlay'),
      title: document.getElementById('loadingTitle'),
      subtitle: document.getElementById('loadingSubtitle'),
      barFill: document.getElementById('loadingBarFill'),
      statusText: document.getElementById('loadingStatusText'),
      percentText: document.getElementById('loadingPercentText'),
      loreQuote: document.getElementById('loadingLoreQuote')
    };
    this.loreQuotes = [
      "O asfalto bebeu o sangue dos primeiros; as cinzas não deixam pegadas.",
      "Ancorando a geometria somática contra a entropia do Vazio...",
      "Sintonizando transceptor de onda curta e biometria cardíaca...",
      "Pré-compilando shaders balísticos e malhas de colisão...",
      "O Vazio não dorme. Carregando munições e talhos anatômicos...",
      "A névoa de contenção avança. Mantenha a lanterna alimentada...",
      "Recolhendo cartuchos deflagrados no refúgio do sobrevivente...",
      "Ajustando colimadores óticos e matrizes de oclusão do cenário..."
    ];

    this.initThree();
    this.initAudioFX();
    this.initLighting();
    this.initPlayer();
    this.initCombatVisuals();
    this.bindInputs();
    this.initInventoryModalUI();
    this.initWorkbenchModalUI();
    this.updateSomaticUI();
    this.updateMaterialsUI();
    this.bootInitialScene();
    this.startSurvivalClock();
    this.animate();
  }

  savePersistentStash() {
    try {
      const payload = {
        ammo: this.survival.ammo,
        maxAmmo: this.survival.maxAmmo,
        reserveAmmo: this.survival.reserveAmmo,
        bandages: this.survival.bandages,
        harvestedFlesh: this.survival.harvestedFlesh,
        harvestedBones: this.survival.harvestedBones,
        voidEssence: this.survival.voidEssence,
        bonusBulletDmg: this.survival.bonusBulletDmg,
        bonusMeleeRange: this.survival.bonusMeleeRange,
        somaticLevel: this.survival.somaticLevel,
        somaticXP: this.survival.somaticXP,
        xpNextLevel: this.survival.xpNextLevel,
        scrapMetal: this.survival.scrapMetal,
        electronics: this.survival.electronics,
        gunpowder: this.survival.gunpowder,
        chemicalsMeds: this.survival.chemicalsMeds,
        weaponMods: this.survival.weaponMods
      };
      localStorage.setItem('malice_dark_stash_v3', JSON.stringify(payload));
    } catch (e) {}
  }

  loadPersistentStash() {
    try {
      const raw = localStorage.getItem('malice_dark_stash_v3');
      if (!raw) return;
      const data = JSON.parse(raw);
      if (Number.isFinite(data.ammo)) this.survival.ammo = data.ammo;
      if (Number.isFinite(data.maxAmmo)) this.survival.maxAmmo = data.maxAmmo;
      if (Number.isFinite(data.reserveAmmo)) this.survival.reserveAmmo = data.reserveAmmo;
      if (Number.isFinite(data.bandages)) this.survival.bandages = data.bandages;
      if (Number.isFinite(data.harvestedFlesh)) this.survival.harvestedFlesh = data.harvestedFlesh;
      if (Number.isFinite(data.harvestedBones)) this.survival.harvestedBones = data.harvestedBones;
      if (Number.isFinite(data.voidEssence)) this.survival.voidEssence = data.voidEssence;
      if (Number.isFinite(data.bonusBulletDmg)) this.survival.bonusBulletDmg = data.bonusBulletDmg;
      if (Number.isFinite(data.bonusMeleeRange)) this.survival.bonusMeleeRange = data.bonusMeleeRange;
      if (Number.isFinite(data.somaticLevel)) this.survival.somaticLevel = data.somaticLevel;
      if (Number.isFinite(data.somaticXP)) this.survival.somaticXP = data.somaticXP;
      if (Number.isFinite(data.xpNextLevel)) this.survival.xpNextLevel = data.xpNextLevel;
      if (Number.isFinite(data.scrapMetal)) this.survival.scrapMetal = data.scrapMetal;
      if (Number.isFinite(data.electronics)) this.survival.electronics = data.electronics;
      if (Number.isFinite(data.gunpowder)) this.survival.gunpowder = data.gunpowder;
      if (Number.isFinite(data.chemicalsMeds)) this.survival.chemicalsMeds = data.chemicalsMeds;
      if (data.weaponMods && typeof data.weaponMods === 'object') {
        this.survival.weaponMods = Object.assign(this.survival.weaponMods, data.weaponMods);
      }
    } catch (e) {}
  }

  // ================= 1.0 PROGRESSÃO SOMÁTICA & RECURSOS (STATE OF DECAY STYLE) =================
  addSomaticXP(amount) {
    if (!amount || amount <= 0) return;
    this.survival.somaticXP += amount;
    this.spawnFloatingCombatTag(this.player.position, `+${amount} XP SOMÁTICO`, 'crit');

    while (this.survival.somaticXP >= this.survival.xpNextLevel) {
      this.survival.somaticLevel++;
      this.survival.somaticXP -= this.survival.xpNextLevel;
      this.survival.xpNextLevel = Math.round(this.survival.xpNextLevel * 1.55);
      this.playHeartbeatFX();
      this.addCameraShake(0.5);
      this.showContextPrompt(`⚡ GRANDE EVOLUÇÃO SOMÁTICA! NÍVEL ${this.survival.somaticLevel} ALCANÇADO!`, 3200);
      setTimeout(() => this.showUpgradeCardsModal(), 700);
    }
    this.updateSomaticUI();
    this.savePersistentStash();
  }

  updateSomaticUI() {
    const lvlEl = document.getElementById('hudSomaticLevel');
    if (lvlEl) lvlEl.textContent = `ADAPTAÇÃO NV. ${this.survival.somaticLevel}`;
    const fillEl = document.getElementById('hudSomaticXpFill');
    if (fillEl) {
      const pct = Math.min(100, Math.round((this.survival.somaticXP / this.survival.xpNextLevel) * 100));
      fillEl.style.width = `${pct}%`;
    }
    const numEl = document.getElementById('hudSomaticXpNum');
    if (numEl) numEl.textContent = `${this.survival.somaticXP} / ${this.survival.xpNextLevel} XP`;
  }

  updateMaterialsUI() {
    const scrapEl = document.getElementById('valScrap');
    if (scrapEl) scrapEl.textContent = this.survival.scrapMetal;
    const electEl = document.getElementById('valElectronics');
    if (electEl) electEl.textContent = this.survival.electronics;
    const gunpEl = document.getElementById('valGunpowder');
    if (gunpEl) gunpEl.textContent = this.survival.gunpowder;
    const fleshEl = document.getElementById('valFlesh');
    if (fleshEl) fleshEl.textContent = this.survival.harvestedFlesh;
  }

  // ================= 1.0.1 BANCADA DO ARMEIRO & CUSTOMIZAÇÃO TÁTICA (SAFEHOUSE WORKBENCH) =================
  initWorkbenchModalUI() {
    const modal = document.getElementById('workbenchModal');
    const btnClose = document.getElementById('btnCloseWorkbench');
    if (btnClose && modal) {
      btnClose.addEventListener('click', () => this.closeWorkbenchModal());
    }

    const bindCraft = (id, fn) => {
      const btn = document.getElementById(id);
      if (btn) {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          fn();
        });
      }
    };

    bindCraft('btnCraftSilencer', () => this.craftWeaponMod('silencer'));
    bindCraft('btnCraftExtendedMag', () => this.craftWeaponMod('extendedMag'));
    bindCraft('btnCraftLaserSight', () => this.craftWeaponMod('laser'));
    bindCraft('btnCraftBayonet', () => this.craftWeaponMod('bayonet'));
    bindCraft('btnCraftAmmo', () => this.craftSupply('ammo'));
    bindCraft('btnCraftSedative', () => this.craftSupply('sedative'));
    bindCraft('btnCraftMolotov', () => this.craftSupply('molotov'));

    this.updateWorkbenchUI();
  }

  openWorkbenchModal() {
    const modal = document.getElementById('workbenchModal');
    if (!modal) return;
    this.keys.KeyW = this.keys.KeyS = this.keys.KeyA = this.keys.KeyD = false;
    this.updateWorkbenchUI();
    modal.style.display = 'flex';
  }

  closeWorkbenchModal() {
    const modal = document.getElementById('workbenchModal');
    if (modal) modal.style.display = 'none';
  }

  updateWorkbenchUI() {
    this.updateMaterialsUI();
    const mods = this.survival.weaponMods || {};

    const updateModBtn = (btnId, installed, canAfford, installedText = 'INSTALADO') => {
      const btn = document.getElementById(btnId);
      if (!btn) return;
      if (installed) {
        btn.textContent = installedText;
        btn.classList.add('installed');
        btn.disabled = true;
      } else {
        btn.classList.remove('installed');
        btn.disabled = !canAfford;
        btn.textContent = canAfford ? 'INSTALAR' : 'FALTAM MATERIAIS';
      }
    };

    updateModBtn('btnCraftSilencer', mods.silencer, this.survival.scrapMetal >= 4 && this.survival.electronics >= 2);
    updateModBtn('btnCraftExtendedMag', mods.extendedMag, this.survival.scrapMetal >= 4 && this.survival.gunpowder >= 2);
    updateModBtn('btnCraftLaserSight', mods.laser, this.survival.electronics >= 3 && this.survival.voidEssence >= 1);
    updateModBtn('btnCraftBayonet', mods.bayonet, this.survival.scrapMetal >= 3 && this.survival.harvestedBones >= 2);

    const btnAmmo = document.getElementById('btnCraftAmmo');
    if (btnAmmo) {
      const can = this.survival.scrapMetal >= 1 && this.survival.gunpowder >= 1;
      btnAmmo.disabled = !can;
      btnAmmo.textContent = can ? 'FORJAR (+7)' : 'FALTAM MATERIAIS';
    }

    const btnSed = document.getElementById('btnCraftSedative');
    if (btnSed) {
      const can = this.survival.bandages >= 1 && this.survival.voidEssence >= 1;
      btnSed.disabled = !can;
      btnSed.textContent = can ? 'SINTETIZAR' : 'FALTAM MATERIAIS';
    }

    const btnMol = document.getElementById('btnCraftMolotov');
    if (btnMol) {
      const can = this.survival.scrapMetal >= 2 && this.survival.gunpowder >= 2;
      btnMol.disabled = !can;
      btnMol.textContent = can ? 'CONSTRUIR' : 'FALTAM MATERIAIS';
    }
  }

  craftWeaponMod(key) {
    if (!this.survival.weaponMods) this.survival.weaponMods = {};
    if (this.survival.weaponMods[key]) return;

    if (key === 'silencer') {
      if (this.survival.scrapMetal < 4 || this.survival.electronics < 2) return;
      this.survival.scrapMetal -= 4;
      this.survival.electronics -= 2;
      this.survival.weaponMods.silencer = true;
      this.showContextPrompt('🔧 SILENCIADOR DE TITÂNIO INSTALADO! (Ruído 24m ➔ 5.5m)', 2800);
    } else if (key === 'extendedMag') {
      if (this.survival.scrapMetal < 4 || this.survival.gunpowder < 2) return;
      this.survival.scrapMetal -= 4;
      this.survival.gunpowder -= 2;
      this.survival.weaponMods.extendedMag = true;
      this.survival.maxAmmo = 14;
      this.survival.ammo = Math.min(14, this.survival.ammo + 7);
      this.showContextPrompt('🔧 PENTE ESTENDIDO INSTALADO! (Capacidade 7 ➔ 14)', 2800);
    } else if (key === 'laser') {
      if (this.survival.electronics < 3 || this.survival.voidEssence < 1) return;
      this.survival.electronics -= 3;
      this.survival.voidEssence -= 1;
      this.survival.weaponMods.laser = true;
      this.combat.autoFireRange = 18.0;
      this.showContextPrompt('🔧 MIRA LASER COLIMADA INSTALADA! (Alcance 11m ➔ 18m)', 2800);
    } else if (key === 'bayonet') {
      if (this.survival.scrapMetal < 3 || this.survival.harvestedBones < 2) return;
      this.survival.scrapMetal -= 3;
      this.survival.harvestedBones -= 2;
      this.survival.weaponMods.bayonet = true;
      this.survival.bonusMeleeRange += 0.5;
      this.combat.meleeKnockback += 0.8;
      this.showContextPrompt('🔧 BAIONETA SERRADA ACOPLADA! (+Alcance e Empurrão)', 2800);
    }

    this.playGunshotFX();
    this.addCameraShake(0.3);
    this.addSomaticXP(40);
    this.savePersistentStash();
    this.updateWorkbenchUI();
    this.updateInventoryUI();
  }

  craftSupply(key) {
    if (key === 'ammo') {
      if (this.survival.scrapMetal < 1 || this.survival.gunpowder < 1) return;
      this.survival.scrapMetal -= 1;
      this.survival.gunpowder -= 1;
      this.survival.reserveAmmo += 7;
      this.showContextPrompt('📦 +7 BALAS 9mm FORJADAS NA BANCADA', 2200);
    } else if (key === 'sedative') {
      if (this.survival.bandages < 1 || this.survival.voidEssence < 1) return;
      this.survival.bandages -= 1;
      this.survival.voidEssence -= 1;
      this.survival.targetBpm = 64;
      this.survival.bpm = 64;
      this.survival.panicTimer = 0;
      this.showContextPrompt('💉 INJEÇÃO SEDATIVA APLICADA! BPM NORMALIZADO EM 64', 2500);
    } else if (key === 'molotov') {
      if (this.survival.scrapMetal < 2 || this.survival.gunpowder < 2) return;
      this.survival.scrapMetal -= 2;
      this.survival.gunpowder -= 2;
      this.survival.chemicalsMeds = (this.survival.chemicalsMeds || 0) + 1;
      const forward = new THREE.Vector3(Math.sin(this.player.rotation), 0, Math.cos(this.player.rotation)).multiplyScalar(3.2);
      const throwPos = this.player.position.clone().add(forward);
      this.spawnFirePatch(throwPos, 4.5, 9.0);
      this.showContextPrompt('🔥 COQUETEL MOLOTOV LANÇADO! ZONA DE FOGO ATIVA', 2500);
    }

    this.playHeartbeatFX();
    this.addSomaticXP(25);
    this.savePersistentStash();
    this.updateWorkbenchUI();
    this.updateInventoryUI();
  }


  // ================= 1.1 CARREGAMENTO & TRANSIÇÃO VISCERAL (NECRO VOID STANDARD) =================
  async bootInitialScene() {
    this.showLoadingScreen('CÓLERA // MALICE', 'ANCIENT SURVIVAL PROTOCOL', 'Ancorando realidade e carregando refúgio...');
    this.setLoadingProgress(25, 'Carregando malhas estruturais da Casa do Protagonista...');
    await this.loadSceneMap(this.currentMapId);
    this.setLoadingProgress(80, 'Pré-aquecendo shaders do Vazio e buffers WebGL...');
    if (this.renderer && this.scene && this.camera) {
      this.renderer.compile(this.scene, this.camera);
      this.renderer.render(this.scene, this.camera);
    }
    this.setLoadingProgress(100, 'Refúgio consolidado. Pronto.');
    setTimeout(() => {
      this.hideLoadingScreen(350);
    }, 450);
  }

  showLoadingScreen(title, subtitle, statusText) {
    if (!this.loadingScreen.overlay) return;
    this.isTransitioning = true;
    this.loadingScreen.overlay.style.display = 'flex';
    if (title && this.loadingScreen.title) this.loadingScreen.title.textContent = title;
    if (subtitle && this.loadingScreen.subtitle) this.loadingScreen.subtitle.textContent = subtitle;
    if (statusText && this.loadingScreen.statusText) this.loadingScreen.statusText.textContent = statusText;
    if (this.loadingScreen.loreQuote) {
      const q = this.loreQuotes[Math.floor(Math.random() * this.loreQuotes.length)];
      this.loadingScreen.loreQuote.textContent = `"${q}"`;
    }
    this.loadingScreen.overlay.classList.remove('fade-out');
  }

  setLoadingProgress(pct, statusText) {
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    if (this.loadingScreen.barFill) {
      this.loadingScreen.barFill.style.width = `${clamped}%`;
    }
    if (this.loadingScreen.percentText) {
      this.loadingScreen.percentText.textContent = `${clamped}%`;
    }
    if (statusText && this.loadingScreen.statusText) {
      this.loadingScreen.statusText.textContent = statusText;
    }
  }

  hideLoadingScreen(delayMs = 400) {
    if (!this.loadingScreen.overlay) return;
    setTimeout(() => {
      this.loadingScreen.overlay.classList.add('fade-out');
      setTimeout(() => {
        this.loadingScreen.overlay.style.display = 'none';
        this.isTransitioning = false;
      }, 500);
    }, delayMs);
  }

  loadGLTF(url) {
    if (this.gltfCache.has(url)) {
      return Promise.resolve(this.gltfCache.get(url));
    }
    return new Promise((resolve) => {
      if (typeof THREE.GLTFLoader !== 'function') {
        resolve(null);
        return;
      }
      const loader = new THREE.GLTFLoader();
      loader.load(url, (gltf) => {
        this.gltfCache.set(url, gltf);
        resolve(gltf);
      }, undefined, (err) => {
        console.warn(`[DarkEngine] Falha ao carregar GLTF (${url}):`, err.message);
        resolve(null);
      });
    });
  }

  async loadTownSubmesh(targetKey) {
    if (!targetKey) return null;
    this.townPiecesCache = this.townPiecesCache || new Map();
    if (this.townPiecesCache.has(targetKey)) {
      return this.townPiecesCache.get(targetKey).clone(true);
    }

    const modelToSourceNode = {
      town_house_01: 'house01_1_3',
      town_house_02: 'house02_1_18',
      town_house_03: 'house03_1_7',
      town_barrack_01: 'barrack01_1_47',
      town_barrack_02: 'barrack02_1_49',
      town_barrack_03: 'barrack03_1_51',
      town_barrack_04: 'barrack04_1_20',
      town_barn_01: 'barn01_1_16',
      town_barn_02: 'barn01_2_39',
      town_barn_03: 'barn03_1_9',
      town_van_ambulance: 'van_1_200',
      town_van_cargo: 'van_2_202',
      town_truck_01: 'truck01_1_88',
      town_trailer_01: 'trailer01_1_96',
      town_container_01: 'container01_1_86',
      town_container_02: 'container02_1_105',
      town_container_03: 'container03_1_94',
      town_generator_01: 'generator01_1_90',
      town_watertank_01: 'watertank01_1_84',
      town_utilitybox_01: 'utilitybox01_1_92',
      town_fence_01: 'fence01_1_115',
      town_fence_02: 'fence02_1_133',
      town_street_lamp: 'Object_21',
      town_pylon_pole: 'pole_8_174',
      town_bench_01: 'bench01_1_176',
      town_sign_01: 'sign01_1_188',
      town_tree_01: 'Object_16',
      town_tree_02: 'Object_17'
    };

    const targetSrc = modelToSourceNode[targetKey] || targetKey;
    const cleanKey = targetSrc.replace(/^dark_town_/, '').replace(/^town_/, '').toLowerCase();
    
    const candidateUrls = [
      './assets/models/low_poly_small_town.glb',
      '/apps/dark/assets/models/low_poly_small_town.glb',
      '../fbx-forge/data/low_poly_small_town.glb'
    ];

    let gltf = null;
    for (const u of candidateUrls) {
      gltf = await this.loadGLTF(u);
      if (gltf && gltf.scene) break;
    }
    if (!gltf || !gltf.scene) return null;

    let targetNode = null;
    gltf.scene.traverse((node) => {
      if (targetNode) return;
      if (!node.name) return;
      const nName = node.name.toLowerCase();
      if (nName === cleanKey || nName === targetSrc.toLowerCase()) {
        targetNode = node;
      }
    });

    if (!targetNode) {
      gltf.scene.traverse((node) => {
        if (targetNode) return;
        if (!node.name) return;
        const nName = node.name.toLowerCase();
        if (nName.startsWith(cleanKey) || nName.includes(`_${cleanKey}`)) {
          targetNode = node;
        }
      });
    }

    if (!targetNode) return null;

    const cloned = targetNode.clone(true);
    cloned.position.set(0, 0, 0);
    cloned.rotation.set(0, 0, 0);
    cloned.scale.set(1, 1, 1);
    cloned.updateMatrixWorld(true);

    const bbox = new THREE.Box3().setFromObject(cloned);
    const center = bbox.getCenter(new THREE.Vector3());
    const minY = bbox.min.y;

    const rootGroup = new THREE.Group();
    rootGroup.name = targetKey;
    cloned.position.x = -center.x;
    cloned.position.z = -center.z;
    cloned.position.y = -minY;
    rootGroup.add(cloned);

    // Identifica e marca telhados para cutaway FOW em casas
    rootGroup.traverse(child => {
      if (child.name && child.name.toLowerCase().includes('roof')) {
        child.userData.isRoof = true;
      }
    });

    this.townPiecesCache.set(targetKey, rootGroup);
    return rootGroup.clone(true);
  }

  async loadTownFullDistrict() {
    const candidateUrls = [
      './assets/models/low_poly_small_town.glb',
      '/apps/dark/assets/models/low_poly_small_town.glb',
      '../fbx-forge/data/low_poly_small_town.glb'
    ];
    let gltf = null;
    for (const u of candidateUrls) {
      gltf = await this.loadGLTF(u);
      if (gltf && gltf.scene) break;
    }
    if (!gltf || !gltf.scene) return null;

    let townRoot = null;
    gltf.scene.traverse((node) => {
      if (townRoot) return;
      if (node.name && node.name.includes('SmallTown')) {
        townRoot = node;
      }
    });
    if (!townRoot) townRoot = gltf.scene;

    const clonedTown = townRoot.clone(true);
    clonedTown.position.set(0, 0, 0);

    clonedTown.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    // Registra colisores sólidos para todos os 28 prédios de Buildings_218
    const buildingsGroup = clonedTown.getObjectByName('Buildings_218');
    if (buildingsGroup && Array.isArray(buildingsGroup.children)) {
      buildingsGroup.children.forEach((building) => {
        building.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(building);
        if (!box.isEmpty()) {
          this.solidColliders.push({
            name: building.name || 'Edificio_Quarentena',
            minX: box.min.x + 0.35,
            maxX: box.max.x - 0.35,
            minZ: box.min.z + 0.35,
            maxZ: box.max.z - 0.35
          });
          this.occluders.push(building);
        }
      });
      console.log(`🏙️ [DarkEngine] Quarteirão Urbano instanciado: ${buildingsGroup.children.length} prédios com colisão sólida e oclusão.`);
    }

    return clonedTown;
  }

  async getCharacterAtlasTexture() {
    if (this._characterAtlas) return this._characterAtlas;
    if (typeof THREE === 'undefined' || !THREE.TextureLoader) return null;
    const texLoader = new THREE.TextureLoader();
    const candidateUrls = [
      './assets/characters/textures/WBA_GradientAtlas_Halloween_v1.webp',
      './assets/characters/textures/WBA_GradientAtlas_Halloween_v1.png',
      '/apps/dungeon/assets/characters/textures/WBA_GradientAtlas_Halloween_v1.webp'
    ];
    for (const url of candidateUrls) {
      try {
        const tex = await new Promise((resolve, reject) => {
          texLoader.load(url, resolve, undefined, reject);
        });
        if (tex) {
          if (typeof THREE.sRGBEncoding !== 'undefined') tex.encoding = THREE.sRGBEncoding;
          this._characterAtlas = tex;
          return tex;
        }
      } catch (e) {}
    }
    return null;
  }

  async loadFBXCharacter(modelPath) {
    if (typeof THREE === 'undefined' || typeof THREE.FBXLoader === 'undefined') return null;
    try {
      const fbxLoader = new THREE.FBXLoader();
      const tex = await this.getCharacterAtlasTexture();
      const fbx = await new Promise((resolve, reject) => {
        fbxLoader.load(modelPath, resolve, undefined, reject);
      });
      if (!fbx) return null;

      const box = new THREE.Box3().setFromObject(fbx);
      // Normalização métrica canônica Mixamo/Synty para o combate e rua:
      const scaleFactor = 0.0095;
      fbx.scale.set(scaleFactor, scaleFactor, scaleFactor);

      fbx.traverse((c) => {
        if (c.isMesh || c.isSkinnedMesh) {
          c.castShadow = true;
          c.receiveShadow = true;
          if (tex) {
            c.material = new THREE.MeshStandardMaterial({
              map: tex,
              roughness: 0.72,
              metalness: 0.18,
              skinning: true
            });
          }
        }
      });

      const mixer = new THREE.AnimationMixer(fbx);
      const actions = {};
      const loadAnim = (name, animPath) => {
        return new Promise((resolve) => {
          fbxLoader.load(animPath, (animFbx) => {
            if (animFbx.animations && animFbx.animations.length > 0) {
              const clip = animFbx.animations[0];
              clip.name = name;
              actions[name] = mixer.clipAction(clip);
            }
            resolve();
          }, undefined, () => resolve());
        });
      };

      await Promise.all([
        loadAnim('idle', './assets/characters/animations/anim_idle.fbx'),
        loadAnim('walk', './assets/characters/animations/anim_walk.fbx'),
        loadAnim('attack', './assets/characters/animations/anim_attack.fbx')
      ]);

      if (actions.idle) actions.idle.play();

      return { mesh: fbx, mixer, actions };
    } catch (e) {
      console.warn('[DarkEngine] Falha ao carregar FBX de Personagem:', modelPath, e);
      return null;
    }
  }

  async _loadPlayerCharacter(playerGroup, placeholderGroup) {
    if (typeof THREE === 'undefined' || typeof THREE.GLTFLoader === 'undefined') return;
    try {
      const gltfLoader = new THREE.GLTFLoader();
      const modelCandidates = [
        './assets/models/survivor.glb',
        '../dark/assets/models/survivor.glb',
        'apps/dark/assets/models/survivor.glb'
      ];
      let gltf = null;
      for (const mUrl of modelCandidates) {
        try {
          gltf = await new Promise((resolve, reject) => {
            gltfLoader.load(mUrl, resolve, undefined, reject);
          });
          if (gltf) break;
        } catch (e) {}
      }
      if (!gltf) return;

      const model = gltf.scene || gltf.scenes[0];
      model.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());

      let scale = 1.0;
      if (size.y > 10) scale = 0.01;
      else if (size.y > 0 && Math.abs(size.y - 1.80) > 0.3) scale = 1.80 / size.y;

      model.scale.set(scale, scale, scale);
      model.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

      model.traverse((c) => {
        if (c.isMesh) {
          c.castShadow = true;
          c.receiveShadow = true;
        }
      });

      if (gltf.animations && gltf.animations.length > 0) {
        const mixer = new THREE.AnimationMixer(model);
        this.player.mixer = mixer;
        this.player.actions = {};
        gltf.animations.forEach((clip) => {
          const name = clip.name.toLowerCase();
          const action = mixer.clipAction(clip);
          this.player.actions[name] = action;
          if (name.includes('idle')) this.player.actions['idle'] = action;
          if (name.includes('walk') || name.includes('run')) this.player.actions['walk'] = action;
          if (name.includes('attack')) this.player.actions['attack'] = action;
        });
        if (this.player.actions.idle) {
          this.player.actions.idle.play();
          this.player.currentAction = 'idle';
        }
      }

      if (placeholderGroup && placeholderGroup.parent) {
        placeholderGroup.parent.remove(placeholderGroup);
      }

      model.name = 'VisualModel_Survivor';
      playerGroup.add(model);
      console.log('⚔️ [DarkEngine] Protagonista Sobrevivente Niilista acoplado com sucesso ao jogador!');
    } catch (e) {
      console.warn('[DarkEngine] Falha ao carregar Sobrevivente:', e);
    }
  }

  // ================= 1. INICIALIZAÇÃO THREE.JS & CÂMERA ORBITAL ZOMBONK =================
  initThree() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x070a0f);
    this.scene.fog = new THREE.Fog(0x070a0f, 26, 56);

    const aspect = window.innerWidth / window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(42, aspect, 0.1, 250);

    // Solo exterior base permanente
    const floorGeo = new THREE.PlaneGeometry(120, 120);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x0b0e14,
      roughness: 0.95,
      metalness: 0.05
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.name = 'Solo_Exterior_Setor';
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.02;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Grupo container para nós dinâmicos do mapa atual
    this.sceneNodesGroup = new THREE.Group();
    this.sceneNodesGroup.name = 'Grupo_Nos_Mapa_Ativo';
    this.scene.add(this.sceneNodesGroup);

    this.updateCameraRig(0.016, true);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    this.container.appendChild(this.renderer.domElement);

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  computeOrbitPose(phi, pitch, dist, focusX, focusZ, aimOffsetX = 0, aimOffsetZ = 0) {
    const horizDist = dist * Math.cos(pitch);
    const vertDist = dist * Math.sin(pitch);

    const lookAhead = CAMERA_BANDS.lookAheadDist * (dist / 16.5);
    const tx = focusX - Math.cos(phi) * lookAhead + aimOffsetX;
    const ty = 1.0;
    const tz = focusZ - Math.sin(phi) * lookAhead + aimOffsetZ;

    return {
      x: focusX + Math.cos(phi) * horizDist + aimOffsetX * 0.5,
      y: vertDist + 1.2,
      z: focusZ + Math.sin(phi) * horizDist + aimOffsetZ * 0.5,
      tx,
      ty,
      tz
    };
  }

  updateCameraRig(delta, instant = false) {
    const rig = this.cameraRig;

    if (!this.inventoryState.isOpen && !this.isTransitioning) {
      if (this.keys.KeyQ) rig.targetPhi += 1.8 * delta;
      if (this.keys.KeyC) rig.targetPhi -= 1.8 * delta;
    }

    const lerpFactor = instant ? 1.0 : Math.min(1.0, delta * 9.0);
    rig.phi += (rig.targetPhi - rig.phi) * lerpFactor;
    rig.pitch += (rig.targetPitch - rig.pitch) * lerpFactor;
    rig.dist += (rig.targetDist - rig.dist) * lerpFactor;

    if (instant) {
      rig.followPoint.copy(this.player.position);
    } else {
      rig.followPoint.x += (this.player.position.x - rig.followPoint.x) * Math.min(1.0, delta * 7.5);
      rig.followPoint.z += (this.player.position.z - rig.followPoint.z) * Math.min(1.0, delta * 7.5);
    }

    const aimX = Math.sin(this.player.rotation) * CAMERA_BANDS.aimLeadDist;
    const aimZ = Math.cos(this.player.rotation) * CAMERA_BANDS.aimLeadDist;

    const pose = this.computeOrbitPose(
      rig.phi,
      rig.pitch,
      rig.dist,
      rig.followPoint.x,
      rig.followPoint.z,
      aimX,
      aimZ
    );

    let shakeX = 0, shakeY = 0, shakeZ = 0;
    if (rig.shakeIntensity > 0.001) {
      shakeX = (Math.random() - 0.5) * rig.shakeIntensity;
      shakeY = (Math.random() - 0.5) * rig.shakeIntensity * 0.7;
      shakeZ = (Math.random() - 0.5) * rig.shakeIntensity;
      rig.shakeIntensity *= Math.max(0, 1 - delta * 12);
    } else {
      rig.shakeIntensity = 0;
    }

    this.camera.position.set(pose.x + shakeX, pose.y + shakeY, pose.z + shakeZ);
    rig.lookTarget.set(pose.tx + shakeX * 0.4, pose.ty, pose.tz + shakeZ * 0.4);
    this.camera.lookAt(rig.lookTarget);

    if (this.moonLight) {
      const snap = 0.5;
      const sx = Math.floor(rig.followPoint.x / snap) * snap;
      const sz = Math.floor(rig.followPoint.z / snap) * snap;
      this.moonLight.target.position.set(sx, 0, sz);
      this.moonLight.position.set(sx + this.moonOffset.x, this.moonOffset.y, sz + this.moonOffset.z);
    }

    const telEl = document.getElementById('hudCamTelemetry');
    if (telEl) {
      const degYaw = Math.round((((rig.phi * 180) / Math.PI) % 360 + 360) % 360);
      const degPitch = Math.round((rig.pitch * 180) / Math.PI);
      telEl.textContent = `${degYaw}° · Pitch ${degPitch}° · ${rig.dist.toFixed(1)}m`;
    }
  }

  addCameraShake(amount = 0.35) {
    this.cameraRig.shakeIntensity = Math.min(1.2, this.cameraRig.shakeIntensity + amount);
  }

  // ================= 2. SÍNTESE DE ÁUDIO PROCEDURAL DIEGÉTICO =================
  initAudioFX() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (AudioContext) {
      this.audioCtx = new AudioContext();
    }
  }

  playGunshotFX() {
    if (!this.audioCtx) return;
    try {
      const now = this.audioCtx.currentTime;
      const bufferSize = this.audioCtx.sampleRate * 0.18;
      const buffer = this.audioCtx.createBuffer(1, bufferSize, this.audioCtx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.15));
      }
      const noise = this.audioCtx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(3200, now);
      filter.frequency.exponentialRampToValueAtTime(120, now + 0.18);

      const gain = this.audioCtx.createGain();
      gain.gain.setValueAtTime(0.7, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.18);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.audioCtx.destination);
      noise.start(now);
    } catch (e) {}
  }

  playMeleeSwingFX(hit = false) {
    if (!this.audioCtx) return;
    try {
      const now = this.audioCtx.currentTime;
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.type = hit ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(hit ? 190 : 140, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);

      gain.gain.setValueAtTime(hit ? 0.55 : 0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.14);

      osc.connect(gain);
      gain.connect(this.audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    } catch (e) {}
  }

  playHeartbeatFX() {
    if (!this.audioCtx) return;
    try {
      const now = this.audioCtx.currentTime;
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(55, now);
      osc.frequency.exponentialRampToValueAtTime(30, now + 0.12);

      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);

      osc.connect(gain);
      gain.connect(this.audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.14);
    } catch (e) {}
  }

  // ================= 3. ILUMINAÇÃO NOIR & PENUMBRA EQUILIBRADA =================
  initLighting() {
    const hemi = new THREE.HemisphereLight(0x28354a, 0x0d111a, 0.78);
    hemi.name = 'HemisphereLight_NoirUrbano';
    this.scene.add(hemi);

    const moon = new THREE.DirectionalLight(0x475569, 0.88);
    moon.name = 'DirectionalLight_Luar';
    moon.position.copy(this.moonOffset);
    moon.castShadow = true;
    moon.shadow.mapSize.width = 2048;
    moon.shadow.mapSize.height = 2048;
    moon.shadow.camera.near = 10;
    moon.shadow.camera.far = 140;
    const shadowDim = 26;
    moon.shadow.camera.left = -shadowDim;
    moon.shadow.camera.right = shadowDim;
    moon.shadow.camera.top = shadowDim;
    moon.shadow.camera.bottom = -shadowDim;
    moon.shadow.bias = -0.0005;
    this.scene.add(moon);
    this.scene.add(moon.target);
    this.moonLight = moon;
  }

  // ================= 4. TRANSIÇÃO DE MAPAS (CASA DO PROTAGONISTA <-> SETOR 01) =================
  clearCurrentMapScene() {
    // Remove nós, luzes dinâmicas, terreno e decalques do mapa anterior
    while (this.sceneNodesGroup.children.length > 0) {
      const child = this.sceneNodesGroup.children[0];
      this.sceneNodesGroup.remove(child);
    }
    this.targets = [];
    this.interactables = [];
    this.explosiveHazards = [];
    this.stationRings = [];
    this.solidColliders = [];
    this.dynamicLights = [];
    this.occluders = [];
    this.cutawayMeshes.clear();
    this.combat.lockedTarget = null;
    if (this.combat.targetLockRing) this.combat.targetLockRing.visible = false;
    this.combat.firePatches.forEach(fp => this.scene.remove(fp.mesh));
    this.combat.firePatches = [];
    this.bloodDecals.forEach(d => this.scene.remove(d));
    this.bloodDecals = [];
  }

  async switchMap(targetMapId) {
    if (this.isTransitioning) return;
    this.isTransitioning = true;

    const isSafehouse = (targetMapId === 'sector_00_safehouse');
    const title = isSafehouse ? '🏠 REFÚGIO DO PROTAGONISTA' : '⛈️ ZONA DE QUARENTENA · SETOR 01';
    const subtitle = isSafehouse ? 'ÁREA DE CONTENÇÃO E ESTOCAGEM SEGURA' : 'ALTO RISCO BIOLÓGICO · SAQUEIE E EXTRAIA';

    this.showLoadingScreen(title, subtitle, 'Desvanecendo setor e trancando oclusões...');
    this.setLoadingProgress(15, 'Fechando cortina visual...');

    // Aguarda o desvanecimento completo da cortina preta (380ms) para não haver piscada
    await new Promise(r => setTimeout(r, 380));

    this.currentMapId = targetMapId;
    this.setLoadingProgress(45, `Instanciando malhas e geometrias de [${targetMapId}]...`);
    await this.loadSceneMap(targetMapId);

    if (isSafehouse) {
      this.survival.targetBpm = 64;
      this.survival.bpm = 65;
      this.cameraRig.targetDist = 14.5; // Zoom mais intimista dentro da Casa
      this.savePersistentStash();
      this.showContextPrompt('🏠 DENTRO DA CASA DO PROTAGONISTA (ZONA SEGURA)', 2400);
    } else {
      this.survival.lootedCount = 0;
      this.survival.runKills = 0;
      this.survival.runLevelUpTriggered = false;
      this.cameraRig.targetDist = 17.5; // Zoom tático mais amplo na Rua
      this.showContextPrompt('⛈️ ZONA DE QUARENTENA · SAQUEIE E EXTRAIA VIVO!', 2600);
    }
    this.updateInventoryUI();
    this.updateMissionTicker();

    // Pré-aquecimento de shaders no novo cenário (Pre-warming sem engasgos)
    this.setLoadingProgress(85, 'Pré-aquecendo shaders do Vazio e buffers WebGL...');
    if (this.renderer && this.scene && this.camera) {
      this.renderer.compile(this.scene, this.camera);
      this.renderer.render(this.scene, this.camera);
    }

    this.setLoadingProgress(100, 'Transição concluída.');
    await new Promise(r => setTimeout(r, 220));
    this.hideLoadingScreen(300);
  }

  async loadSceneMap(mapId = 'sector_00_safehouse') {
    this.clearCurrentMapScene();

    try {
      const candidateUrls = [
        `./data/maps/${mapId}.json?v=3.0.0_safehouse_loop`,
        `/apps/dark/data/maps/${mapId}.json?v=3.0.0_safehouse_loop`
      ];
      let mapData = null;
      for (const u of candidateUrls) {
        try {
          const res = await fetch(u);
          if (res.ok) {
            mapData = await res.json();
            break;
          }
        } catch (e) {}
      }

      if (mapData && Array.isArray(mapData.nodes) && mapData.nodes.length > 0) {
        console.log(`🩸 [DarkEngine] Carregado mapa (${mapId}) com ${mapData.nodes.length} nós persistentes.`);
        this.mapData = mapData;
        this.applyPlayerConfig(mapData.playerConfig);
        if (Array.isArray(mapData.terrainGrid) && mapData.terrainGrid.length > 0) {
          this.renderTerrainGrid(mapData.terrainGrid, mapData.gridSpecs);
        }
        await this.buildSceneFromMap(mapData);

        // Se estivermos no Setor 01 (Rua), cria o Portal de Extração no Portão Norte ([0, 0, -10.2])
        if (mapId === 'sector_01_quarantine') {
          this.player.position.set(0, 0, -9.2); // Nasce junto ao portão pelo qual saiu da casa
          this.updateCameraRig(0.016, true);
          this.spawnPortalMarker(0, -10.2, 0x84cc16, 'extract_to_safehouse', 'PORTA DE RETORNO À CASA (EXTRAÇÃO)');

          // Spawn programado e duplicado a partir dos 2 arquétipos canônicos (Shambler e Runner)
          if (this.targets.length === 0) {
            const patrolPoints = [
              [-7.0, -3.0, 'cavaleiro', false],
              [14.0, -8.0, 'dr_peste', true],
              [18.0, -24.0, 'cavaleiro', true],
              [-20.0, 6.0, 'dr_peste', false],
              [0.0, 14.0, 'cavaleiro', false],
              [-12.0, 18.0, 'dr_peste', true],
              [15.0, 20.0, 'cavaleiro', true],
              [2.0, 28.0, 'dr_peste', false]
            ];
            patrolPoints.forEach(([px, pz, enemyType, isRunner]) => {
              this.spawnDynamicInfected(px, pz, enemyType, isRunner);
            });
          }
        }

        const lootContainers = this.interactables.filter(i => ['ammo', 'body', 'medical'].includes(i.type));
        this.survival.totalLootCount = Math.max(1, lootContainers.length);
        this.updateMissionTicker();
        return;
      }
    } catch (e) {
      console.warn('[DarkEngine] Falha ao carregar mapa persistente:', e);
    }
  }

  spawnPortalMarker(x, z, colorHex, stationType, label) {
    const ringGeo = new THREE.RingGeometry(0.95, 1.25, 28);
    const ringMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.12, z);
    this.sceneNodesGroup.add(ring);
    this.stationRings.push(ring);

    const dummyObj = new THREE.Object3D();
    dummyObj.position.set(x, 0, z);
    this.sceneNodesGroup.add(dummyObj);

    this.interactables.push({
      mesh: dummyObj,
      modelId: 'portal_marker',
      instanceId: stationType,
      type: stationType,
      label,
      looted: false
    });
  }

  applyPlayerConfig(cfg) {
    if (!cfg) return;
    if (Array.isArray(cfg.position)) {
      this.player.position.set(cfg.position[0] || 0, 0, cfg.position[2] || 0);
      if (this.player.mesh) this.player.mesh.position.copy(this.player.position);
      this.updateCameraRig(0.016, true);
    }
    if (Number.isFinite(cfg.speed) && cfg.speed > 0) {
      this.player.speed = cfg.speed;
    }
    if (cfg.light) {
      this.flashlightConfig = {
        range: Number(cfg.light.range) || this.flashlightConfig.range,
        color: cfg.light.color || null,
        energy: Number(cfg.light.energy) || null,
        shadow: cfg.light.shadow !== false
      };
      this.applyFlashlightConfig();
    }
  }

  applyFlashlightConfig() {
    const fl = this.player.flashlight;
    if (!fl || !this.flashlightConfig) return;
    fl.distance = this.flashlightConfig.range;
    if (this.flashlightConfig.color) fl.color.set(this.flashlightConfig.color);
    if (this.flashlightConfig.energy) fl.intensity = this.flashlightConfig.energy;
    fl.castShadow = this.flashlightConfig.shadow;
  }

  // ================= 4.B GRELHA CELULAR 24x24 (terrainGrid · contrato BONE) =================
  renderTerrainGrid(grid, gridSpecs) {
    const tile = Number(gridSpecs?.tile_bone_m) || Number(gridSpecs?.tile_dimensao_m?.[0]) || 2.0;
    const half = (grid.length - 1) / 2;
    const buckets = {};
    for (let c = 0; c < grid.length; c++) {
      const col = grid[c];
      if (!Array.isArray(col)) continue;
      for (let r = 0; r < col.length; r++) {
        const cell = col[r];
        const t = (cell && cell.terreno) || 'asfalto';
        if (t === 'void') continue;
        (buckets[t] = buckets[t] || []).push({ c, r, elev: Number(cell && cell.elevacao) || 0 });
      }
    }

    const group = new THREE.Group();
    group.name = 'Camada_Terrenos_Setor';
    const geo = new THREE.BoxGeometry(tile * 0.985, 0.1, tile * 0.985);
    const dummy = new THREE.Object3D();
    Object.keys(buckets).forEach(t => {
      const spec = DARK_TERRAIN[t] || DARK_TERRAIN.asfalto;
      const mat = new THREE.MeshStandardMaterial({
        color: spec.color,
        roughness: spec.roughness,
        metalness: spec.metalness,
        emissive: spec.emissive || 0x000000
      });
      const cells = buckets[t];
      const inst = new THREE.InstancedMesh(geo, mat, cells.length);
      inst.name = `Terreno_${t}`;
      inst.receiveShadow = true;
      cells.forEach((cell, i) => {
        dummy.position.set((cell.c - half) * tile, -0.05 + cell.elev, (cell.r - half) * tile);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      });
      inst.instanceMatrix.needsUpdate = true;
      group.add(inst);
    });
    this.sceneNodesGroup.add(group);
    this.terrain = { grid, tile, half, group };
    console.log(`🩸 [DarkEngine] terrainGrid ${grid.length}x${grid.length} · ${Object.keys(buckets).length} tipos · tile ${tile}m`);
  }

  async buildSceneFromMap(mapData) {
    for (const node of mapData.nodes) {
      if (node.category === 'HERO' || node.instanceId === 'player_hero_spawner') {
        continue;
      }

      const modelId = node.modelId || node.name.replace(/\.[^/.]+$/, '');
      const isFBX = (node.format === 'fbx') || (node.path && node.path.endsWith('.fbx')) ||
                    (modelId === 'monstro_01') || (modelId === 'tier1_arrastador_mordecai') || (modelId === 'tier2_ceifador_carnical');

      let objMesh = null;
      let targetMixer = null;
      let targetActions = {};

      if (isFBX) {
        const fbxPath = node.path ? `./${node.path}` : `./assets/characters/models/${modelId}.fbx`;
        const fbxRes = await this.loadFBXCharacter(fbxPath);
        if (fbxRes) {
          objMesh = fbxRes.mesh;
          targetMixer = fbxRes.mixer;
          targetActions = fbxRes.actions;
        }
      }

      if (!objMesh) {
        // Suporte à Cidade Completa (Ruas, Calçadas, Marcações, Prédios e Postes)
        if (modelId === 'town_full_district' || modelId === 'small_town_master_district' || node.sourcePack === 'small_town_full') {
          objMesh = await this.loadTownFullDistrict();
        }

        // Suporte ao Pacote Urban/Militar low_poly_small_town
        const isTownAsset = node.sourcePack === 'small_town' || node.subMesh ||
          modelId.startsWith('town_') || modelId.startsWith('dark_town_') ||
          modelId.startsWith('barrack') || modelId.startsWith('container') ||
          modelId.startsWith('van_') || modelId.startsWith('truck') ||
          modelId.startsWith('generator') || modelId.startsWith('fence') ||
          modelId.startsWith('trailer') || modelId.startsWith('watertank');

        if (!objMesh && isTownAsset) {
          objMesh = await this.loadTownSubmesh(node.subMesh || modelId);
        }

        if (!objMesh) {
          const glbUrl = `./assets/models/${modelId}.glb`;
          const gltf = await this.loadGLTF(glbUrl);
          if (gltf && gltf.scene) {
            objMesh = gltf.scene.clone(true);
          } else {
            // Fallback para submesh da cidade pequena antes de usar bloco neutro
            objMesh = await this.loadTownSubmesh(modelId);
          }
        }

        if (!objMesh) {
          const boxGeo = new THREE.BoxGeometry(2, 2, 2);
          const boxMat = new THREE.MeshStandardMaterial({ color: 0x222630 });
          objMesh = new THREE.Mesh(boxGeo, boxMat);
        }
      }

      objMesh.name = node.instanceId || node.name;
      if (node.transform && node.transform.position) {
        objMesh.position.set(node.transform.position[0], node.transform.position[1], node.transform.position[2]);
      }
      if (node.transform && node.transform.rotation) {
        objMesh.rotation.set(node.transform.rotation[0], node.transform.rotation[1], node.transform.rotation[2]);
      }
      if (node.transform && node.transform.scale) {
        if (isFBX) {
          objMesh.scale.multiply(new THREE.Vector3(node.transform.scale[0], node.transform.scale[1], node.transform.scale[2]));
        } else {
          objMesh.scale.set(node.transform.scale[0], node.transform.scale[1], node.transform.scale[2]);
        }
      }

      objMesh.traverse(c => {
        if (c.isMesh || c.isSkinnedMesh) {
          c.castShadow = true;
          c.receiveShadow = true;
        }
      });
      this.sceneNodesGroup.add(objMesh);

      if (Array.isArray(node.luzes)) {
        node.luzes.forEach(l => {
          if (l.tipo === 'SpotLight3D') {
            const spot = new THREE.SpotLight(
              new THREE.Color(l.cor || 0xf59e0b),
              l.energia || 4.2,
              l.alcance || 22.0,
              (l.spotAngle || 45) * (Math.PI / 180),
              0.4,
              1.1
            );
            const [ox, oy, oz] = l.offset || [0, 5, 0];
            spot.position.set(objMesh.position.x + ox, objMesh.position.y + oy, objMesh.position.z + oz);
            spot.target.position.set(objMesh.position.x + ox, 0, objMesh.position.z + oz);
            spot.castShadow = l.sombras !== false;
            this.sceneNodesGroup.add(spot);
            this.sceneNodesGroup.add(spot.target);
            this.dynamicLights.push({
              light: spot,
              baseIntensity: l.energia || 4.2,
              type: 'sodium'
            });
          } else {
            const omni = new THREE.PointLight(
              new THREE.Color(l.cor || 0xef4444),
              l.energia || 3.4,
              l.alcance || 16.0
            );
            const [ox, oy, oz] = l.offset || [0, 1.2, 0];
            omni.position.set(objMesh.position.x + ox, objMesh.position.y + oy, objMesh.position.z + oz);
            omni.castShadow = l.sombras !== false;
            this.sceneNodesGroup.add(omni);
            this.dynamicLights.push({
              light: omni,
              baseIntensity: l.energia || 3.4,
              type: 'fire'
            });
          }
        });
      }

      // Estaçōes Interativas da Casa do Protagonista & Portais (Suporta tanto nós explícitos quanto os gerados pelo Perlin do BONE)
      const instLower = String(node.instanceId || node.name || '').toLowerCase();
      let inferredStationType = node.stationType || null;
      if (!inferredStationType && this.currentMapId === 'sector_00_safehouse') {
        if (instLower.includes('porta_rua') || instLower.includes('saida_para_rua') || modelId === 'dark_casa_porta_madeira_1x1') {
          inferredStationType = 'exit_to_street';
        } else if (instLower.includes('cofre') || instLower.includes('arsenal')) {
          inferredStationType = 'stash_arsenal';
        } else if (instLower.includes('bancada') || instLower.includes('talho')) {
          inferredStationType = 'butcher_bench';
        } else if (instLower.includes('cama') || instLower.includes('radio') || instLower.includes('colchao')) {
          inferredStationType = 'rest_bed';
        }
      }

      if (node.category === 'SAFEHOUSE_STATION' || node.category === 'PORTAL' || inferredStationType) {
        const stType = inferredStationType || 'stash_arsenal';
        const ringColor = stType === 'exit_to_street' ? 0xf59e0b :
                          stType === 'butcher_bench' ? 0x38bdf8 :
                          stType === 'stash_arsenal' ? 0x84cc16 : 0xcbd5e1;
        const ringGeo = new THREE.RingGeometry(0.85, 1.08, 24);
        const ringMat = new THREE.MeshBasicMaterial({
          color: ringColor,
          transparent: true,
          opacity: 0.65,
          side: THREE.DoubleSide,
          depthWrite: false
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(objMesh.position.x, 0.12, objMesh.position.z);
        this.sceneNodesGroup.add(ring);
        this.stationRings.push(ring);

        const labelMap = {
          exit_to_street: 'PORTA DA RUA (IR PARA SETOR 01: QUARENTENA)',
          stash_arsenal: 'COFRE DE ARSENAL & INVENTÁRIO [TAB]',
          butcher_bench: 'BANCADA DE TALHO & SÍNTESE VISCERAL',
          rest_bed: 'LEITO DE REPOUSO (ESTABILIZAR BPM)'
        };
        this.interactables.push({
          mesh: objMesh,
          modelId,
          instanceId: node.instanceId || node.name,
          type: stType,
          label: labelMap[stType] || node.name,
          looted: false
        });
      }

      // Colisores Físicos Sólidos (Ignora a porta de saída da casa para permitir aproximação e travessia)
      if (!inferredStationType && ['muro', 'portao', 'grade', 'barricada', 'carro', 'lixeira', 'tambor', 'poste', 'casa', 'barrack', 'barn', 'container', 'truck', 'van', 'trailer', 'watertank', 'generator', 'street_lamp'].some(p => modelId.toLowerCase().includes(p))) {
        const [px, , pz] = (node.transform && node.transform.position) || [0, 0, 0];
        const fp = String(node.footprint || '1x1').toLowerCase();
        let hw = 0.9, hd = 0.9;
        if (fp === '2x1') { hw = 1.9; hd = 0.55; }
        else if (fp === '2x2') { hw = 1.8; hd = 1.8; }
        else if (fp === '1x1') { hw = 0.75; hd = 0.75; }

        const ry = (node.transform && node.transform.rotation && node.transform.rotation[1]) || 0;
        if (Math.abs(Math.sin(ry)) > 0.7) {
          const t = hw; hw = hd; hd = t;
        }
        this.solidColliders.push({
          name: node.name || node.instanceId,
          minX: px - hw,
          maxX: px + hw,
          minZ: pz - hd,
          maxZ: pz + hd
        });
      }

      // Tambores de Combustão Explosivos ("A Rua é a Arma")
      if (modelId.includes('tambor_combustao')) {
        this.explosiveHazards.push({
          mesh: objMesh,
          exploded: false,
          radius: 5.2
        });
      }

      // Alvos Hostis / Infectados
      if (modelId.includes('infectado') || node.category === 'LEGIAO' || modelId === 'monstro_01' || modelId === 'tier1_arrastador_mordecai') {
        objMesh.visible = !this.fow.enabled;
        const isRunner = modelId.includes('corredor') || modelId.includes('mordecai') || modelId.includes('runner');
        this.targets.push({
          mesh: objMesh,
          hp: isRunner ? 3 : 5,
          maxHp: isRunner ? 3 : 5,
          alive: true,
          instanceId: node.instanceId || node.name,
          modelId,
          seen: false,
          state: 'IDLE',
          speed: isRunner ? 3.6 : 1.9,
          attackCooldown: 0,
          spawnPos: objMesh.position.clone(),
          investigatePos: null,
          runner: isRunner,
          mixer: targetMixer,
          actions: targetActions,
          currentAnim: 'idle'
        });
      }

      // Pontos de Saque na Rua (Sucata, Eletrônicos, Pólvora, Medicina, Balística)
      const isLoot = node.category !== 'SAFEHOUSE_STATION' && !inferredStationType && (
        modelId.includes('caixa_municao') ||
        modelId.includes('cadaver') ||
        modelId.includes('armario_medico') ||
        modelId.includes('carro_sucata') ||
        modelId.includes('cacamba_sucata') ||
        modelId.includes('gerador_diesel') ||
        modelId.includes('van_resgate') ||
        modelId.includes('container_militar') ||
        instLower.includes('sucata') ||
        instLower.includes('gerador') ||
        instLower.includes('ambulancia') ||
        instLower.includes('arsenal')
      );

      if (isLoot) {
        let type = 'ammo';
        let label = 'CAIXA DE MUNIÇÃO';
        if (modelId.includes('carro_sucata') || modelId.includes('cacamba_sucata') || instLower.includes('sucata')) {
          type = 'scrap';
          label = 'CARCAÇA DE VEÍCULO (DESMANCHAR SUCATA)';
        } else if (modelId.includes('gerador_diesel') || instLower.includes('gerador')) {
          type = 'electronics';
          label = 'GERADOR DIESEL (EXTRAIR COMPONENTES ELÉTRICOS)';
        } else if (modelId.includes('van_resgate') || modelId.includes('armario_medico') || instLower.includes('ambulancia')) {
          type = 'medical';
          label = 'VAN DE RESGATE / ARMÁRIO (SUPRIMENTOS MÉDICOS)';
        } else if (modelId.includes('container_militar') || instLower.includes('arsenal')) {
          type = 'gunpowder';
          label = 'CONTAINER MILITAR (PÓLVORA & BALÍSTICA)';
        } else if (modelId.includes('cadaver')) {
          type = 'body';
          label = 'CADÁVER DE SOLDADO (TALHO DE RECURSOS)';
        }

        this.interactables.push({
          mesh: objMesh,
          modelId,
          instanceId: node.instanceId || node.name,
          type,
          label,
          looted: false
        });
      }

      if (FOG_OF_WAR.occluderPatterns.some(p => modelId.includes(p))) {
        objMesh.userData.isOccluder = true;
        this.occluders.push(objMesh);
      }
    }

    this.scene.updateMatrixWorld(true);
  }

  // ================= 5. ENTIDADE DO SOBREVIVENTE & VISUAIS DE COMBATE =================
  initPlayer() {
    const playerGroup = new THREE.Group();

    const placeholderGroup = new THREE.Group();
    placeholderGroup.name = 'Placeholder_PlayerSilhouette';
    const bodyGeo = new THREE.CylinderGeometry(0.38, 0.44, 1.4, 12);
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x252d3d, roughness: 0.8 });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 1.0;
    body.castShadow = true;
    placeholderGroup.add(body);

    const armGeo = new THREE.BoxGeometry(0.18, 0.18, 0.8);
    const armMat = new THREE.MeshStandardMaterial({ color: 0x1c222e });
    const arm = new THREE.Mesh(armGeo, armMat);
    arm.position.set(0.32, 1.15, 0.4);
    placeholderGroup.add(arm);

    playerGroup.add(placeholderGroup);

    const heroPresenceLight = new THREE.PointLight(0x60a5fa, 1.15, 6.0);
    heroPresenceLight.position.set(0, 1.8, 0);
    playerGroup.add(heroPresenceLight);

    const flConfig = this.flashlightConfig || { range: 38, energy: 14.0, color: '#fff8ee' };
    const flashlight = new THREE.SpotLight(
      flConfig.color || 0xfffaed,
      Number(flConfig.energy) || 14.0,
      Number(flConfig.range) || 38,
      Math.PI / 4.2,
      0.5,
      1.0
    );
    flashlight.position.set(0.2, 1.45, 0.5);
    flashlight.target.position.set(0.2, -0.2, 14);
    flashlight.castShadow = true;
    flashlight.shadow.mapSize.width = 1024;
    flashlight.shadow.mapSize.height = 1024;
    flashlight.shadow.bias = -0.0008;
    playerGroup.add(flashlight);
    playerGroup.add(flashlight.target);
    this.player.flashlight = flashlight;

    const coneLen = 15.0;
    const coneRadius = 4.6;
    const coneGeo = new THREE.ConeGeometry(coneRadius, coneLen, 24, 1, true);
    coneGeo.translate(0, -coneLen / 2, 0);
    coneGeo.rotateX(-Math.PI / 2);
    const coneMat = new THREE.MeshBasicMaterial({
      color: 0xfff8e7,
      transparent: true,
      opacity: 0.065,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const beamMesh = new THREE.Mesh(coneGeo, coneMat);
    beamMesh.position.set(0.2, 1.25, 0.55);
    beamMesh.rotation.x = 0.07;
    playerGroup.add(beamMesh);
    this.player.beamMesh = beamMesh;

    const laserMat = new THREE.LineBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.82 });
    const laserGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0.2, 1.35, 0.6),
      new THREE.Vector3(0.2, 1.35, 18)
    ]);
    const laserLine = new THREE.Line(laserGeo, laserMat);
    playerGroup.add(laserLine);
    this.player.laserLine = laserLine;

    const ringGeo = new THREE.RingGeometry(0.9, 1.0, 32);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.25, side: THREE.DoubleSide });
    const noiseRing = new THREE.Mesh(ringGeo, ringMat);
    noiseRing.rotation.x = -Math.PI / 2;
    noiseRing.position.y = 0.02;
    playerGroup.add(noiseRing);
    this.player.noiseRing = noiseRing;

    this.scene.add(playerGroup);
    this.player.mesh = playerGroup;
    this.player.mixer = null;
    this.player.actions = {};
    this.player.currentAction = 'idle';

    this._loadPlayerCharacter(playerGroup, placeholderGroup);
  }

  initCombatVisuals() {
    const lockGeo = new THREE.RingGeometry(0.62, 0.78, 24);
    const lockMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const lockRing = new THREE.Mesh(lockGeo, lockMat);
    lockRing.rotation.x = -Math.PI / 2;
    lockRing.position.y = 0.04;
    lockRing.visible = false;
    this.scene.add(lockRing);
    this.combat.targetLockRing = lockRing;
  }

  // ================= 6. ENTRADAS TOUCH, ORBIT CAMERA & DESKTOP =================
  bindInputs() {
    window.addEventListener('contextmenu', (e) => e.preventDefault());

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Tab' || e.code === 'KeyI') {
        e.preventDefault();
        this.toggleTacticalInventory();
        return;
      }
      if (e.code === 'Escape' && this.inventoryState.isOpen) {
        this.toggleTacticalInventory(false);
        return;
      }

      if (this.keys[e.code] !== undefined) {
        this.keys[e.code] = true;
      }
      if (e.code === 'KeyE') {
        this.handleContextAction();
      } else if (e.code === 'KeyR') {
        this.reloadWeapon();
      } else if (e.code === 'KeyF') {
        this.toggleFlashlight();
      } else if (e.code === 'Space') {
        e.preventDefault();
        this.triggerMeleeSweep(true);
      } else if (e.code === 'KeyV') {
        this.toggleAutoCombat();
      }
    });

    window.addEventListener('keyup', (e) => {
      if (this.keys[e.code] !== undefined) {
        this.keys[e.code] = false;
      }
    });

    window.addEventListener('wheel', (e) => {
      if (this.inventoryState.isOpen) return;
      const nextDist = this.cameraRig.targetDist * Math.exp(e.deltaY * CAMERA_BANDS.wheelRate);
      this.cameraRig.targetDist = Math.min(CAMERA_BANDS.distMax, Math.max(CAMERA_BANDS.distMin, nextDist));
    }, { passive: true });

    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const raycaster = new THREE.Raycaster();

    window.addEventListener('mousemove', (e) => {
      if (this.inventoryState.isOpen) return;

      if (this.cameraRig.isOrbitDragging) {
        const dx = e.clientX - this.cameraRig.dragStartX;
        const dy = e.clientY - this.cameraRig.dragStartY;
        this.cameraRig.dragStartX = e.clientX;
        this.cameraRig.dragStartY = e.clientY;

        this.cameraRig.targetPhi += dx * 0.0065;
        this.cameraRig.targetPitch = Math.min(
          CAMERA_BANDS.pitchMax,
          Math.max(CAMERA_BANDS.pitchMin, this.cameraRig.targetPitch + dy * 0.005)
        );
        return;
      }

      this.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
      this.mouse.active = true;

      raycaster.setFromCamera(new THREE.Vector2(this.mouse.x, this.mouse.y), this.camera);
      const hit = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(groundPlane, hit)) {
        this.mouse.worldPos.copy(hit);
        if (!this.joysticks.right.active && !this.combat.lockedTarget) {
          const dx = hit.x - this.player.position.x;
          const dz = hit.z - this.player.position.z;
          this.player.rotation = Math.atan2(dx, dz);
        }
      }
    });

    window.addEventListener('mousedown', (e) => {
      if (this.inventoryState.isOpen) return;
      if (e.button === 2 || e.button === 1) {
        this.cameraRig.isOrbitDragging = true;
        this.cameraRig.dragStartX = e.clientX;
        this.cameraRig.dragStartY = e.clientY;
        return;
      }
      if (
        e.button === 0 &&
        e.target.tagName !== 'BUTTON' &&
        !e.target.closest('.quick-drawer') &&
        !e.target.closest('.camera-rig-bar') &&
        !e.target.closest('.dark-overlay-modal')
      ) {
        if (this.survival.ammo <= 0 && this.survival.reserveAmmo <= 0) {
          this.triggerMeleeSweep(true);
        } else {
          this.fireWeapon();
        }
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 2 || e.button === 1) {
        this.cameraRig.isOrbitDragging = false;
      }
    });

    const btnRotL = document.getElementById('btnCamRotLeft');
    if (btnRotL) btnRotL.addEventListener('click', () => { this.cameraRig.targetPhi += Math.PI / 4; });
    const btnRotR = document.getElementById('btnCamRotRight');
    if (btnRotR) btnRotR.addEventListener('click', () => { this.cameraRig.targetPhi -= Math.PI / 4; });
    const btnReset = document.getElementById('btnCamReset');
    if (btnReset) {
      btnReset.addEventListener('click', () => {
        this.cameraRig.targetPhi = Math.PI / 4;
        this.cameraRig.targetPitch = 48 * (Math.PI / 180);
        this.cameraRig.targetDist = this.currentMapId === 'sector_00_safehouse' ? 14.5 : 16.5;
      });
    }

    // Botão rápido de transição no banner de missão (Casa <-> Rua)
    const btnPortalQuick = document.getElementById('btnPortalQuick');
    if (btnPortalQuick) {
      btnPortalQuick.addEventListener('click', () => {
        if (this.currentMapId === 'sector_00_safehouse') {
          this.switchMap('sector_01_quarantine');
        } else {
          this.openExtractionReportModal();
        }
      });
    }

    const btnConfirmExtract = document.getElementById('btnConfirmExtract');
    if (btnConfirmExtract) {
      btnConfirmExtract.addEventListener('click', () => {
        const modal = document.getElementById('extractionReportModal');
        if (modal) modal.style.display = 'none';
        this.switchMap('sector_00_safehouse');
      });
    }

    // Touch Zones Mobile
    const zoneLeft = document.getElementById('touchZoneLeft');
    const zoneRight = document.getElementById('touchZoneRight');
    const joyLeftEl = document.getElementById('joystickLeft');
    const thumbLeftEl = document.getElementById('thumbLeft');
    const joyRightEl = document.getElementById('joystickRight');
    const thumbRightEl = document.getElementById('thumbRight');

    const handleTouchStart = (e, joy, el, thumb) => {
      if (this.inventoryState.isOpen) return;
      for (let t of e.changedTouches) {
        if (!joy.active) {
          joy.active = true;
          joy.touchId = t.identifier;
          joy.startX = t.clientX;
          joy.startY = t.clientY;
          joy.currentX = t.clientX;
          joy.currentY = t.clientY;

          el.style.left = `${joy.startX}px`;
          el.style.top = `${joy.startY}px`;
          el.style.display = 'block';
          thumb.style.transform = `translate(-50%, -50%) translate(0px, 0px)`;
          break;
        }
      }
    };

    const handleTouchMove = (e, joy, thumb, isAim = false) => {
      for (let t of e.changedTouches) {
        if (joy.active && t.identifier === joy.touchId) {
          const dx = t.clientX - joy.startX;
          const dy = t.clientY - joy.startY;
          const maxDist = 45;
          const dist = Math.hypot(dx, dy);
          const angle = Math.atan2(dy, dx);
          const clampedDist = Math.min(dist, maxDist);

          const tx = Math.cos(angle) * clampedDist;
          const ty = Math.sin(angle) * clampedDist;
          thumb.style.transform = `translate(-50%, -50%) translate(${tx}px, ${ty}px)`;

          joy.vector.x = tx / maxDist;
          joy.vector.y = ty / maxDist;

          if (isAim && dist > 10) {
            const phi = this.cameraRig.phi;
            const aimWorldX = joy.vector.x * Math.sin(phi) + joy.vector.y * Math.cos(phi);
            const aimWorldZ = -joy.vector.x * Math.cos(phi) + joy.vector.y * Math.sin(phi);
            this.player.rotation = Math.atan2(aimWorldX, aimWorldZ);
          }
          break;
        }
      }
    };

    const handleTouchEnd = (e, joy, el) => {
      for (let t of e.changedTouches) {
        if (joy.active && t.identifier === joy.touchId) {
          joy.active = false;
          joy.vector.x = 0;
          joy.vector.y = 0;
          el.style.display = 'none';
          break;
        }
      }
    };

    if (zoneLeft) {
      zoneLeft.addEventListener('touchstart', (e) => handleTouchStart(e, this.joysticks.left, joyLeftEl, thumbLeftEl), { passive: true });
      zoneLeft.addEventListener('touchmove', (e) => handleTouchMove(e, this.joysticks.left, thumbLeftEl, false), { passive: true });
      zoneLeft.addEventListener('touchend', (e) => handleTouchEnd(e, this.joysticks.left, joyLeftEl), { passive: true });
      zoneLeft.addEventListener('touchcancel', (e) => handleTouchEnd(e, this.joysticks.left, joyLeftEl), { passive: true });
    }

    if (zoneRight) {
      zoneRight.addEventListener('touchstart', (e) => handleTouchStart(e, this.joysticks.right, joyRightEl, thumbRightEl), { passive: true });
      zoneRight.addEventListener('touchmove', (e) => handleTouchMove(e, this.joysticks.right, thumbRightEl, true), { passive: true });
      zoneRight.addEventListener('touchend', (e) => handleTouchEnd(e, this.joysticks.right, joyRightEl), { passive: true });
      zoneRight.addEventListener('touchcancel', (e) => handleTouchEnd(e, this.joysticks.right, joyRightEl), { passive: true });
    }

    const btnFire = document.getElementById('btnFireAction');
    if (btnFire) {
      btnFire.addEventListener('click', (e) => {
        e.stopPropagation();
        this.fireWeapon();
      });
    }

    const btnMelee = document.getElementById('btnMeleeAction');
    if (btnMelee) {
      btnMelee.addEventListener('click', (e) => {
        e.stopPropagation();
        this.triggerMeleeSweep(true);
      });
    }

    const btnContext = document.getElementById('btnContextAction');
    if (btnContext) {
      btnContext.addEventListener('click', (e) => {
        e.stopPropagation();
        this.handleContextAction();
      });
    }

    const slotWeapon = document.getElementById('slotWeapon');
    if (slotWeapon) slotWeapon.addEventListener('click', () => this.reloadWeapon());
    const slotFlashlight = document.getElementById('slotFlashlight');
    if (slotFlashlight) slotFlashlight.addEventListener('click', () => this.toggleFlashlight());
    const slotBandage = document.getElementById('slotBandage');
    if (slotBandage) slotBandage.addEventListener('click', () => this.useBandage());
    const slotAutoCombat = document.getElementById('slotAutoCombat');
    if (slotAutoCombat) slotAutoCombat.addEventListener('click', () => this.toggleAutoCombat());
    const slotBackpack = document.getElementById('slotBackpack');
    if (slotBackpack) slotBackpack.addEventListener('click', () => this.toggleTacticalInventory());
  }

  toggleAutoCombat() {
    this.combat.autoMode = !this.combat.autoMode;
    const slotEl = document.getElementById('slotAutoCombat');
    const statusEl = document.getElementById('slotAutoStatus');
    if (slotEl) slotEl.classList.toggle('auto-active', this.combat.autoMode);
    if (statusEl) {
      statusEl.textContent = this.combat.autoMode ? 'AUTO' : 'MAN';
      statusEl.style.color = this.combat.autoMode ? '#84cc16' : '#94a3b8';
    }
    this.showContextPrompt(
      this.combat.autoMode
        ? '🎯 COMBATE POR APROXIMAÇÃO & MIRA ASSISTIDA: ATIVO'
        : '🎯 MODO MANUAL PURO ATIVADO',
      1600
    );
  }

  // ================= 6.B MODAL DE INVENTÁRIO, CARTAS 1-DE-3 & RELATÓRIO DE EXTRAÇÃO =================
  initInventoryModalUI() {
    const closeBtn = document.getElementById('btnCloseInventory');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.toggleTacticalInventory(false));
    }

    const tabsBar = document.getElementById('invTabsBar');
    if (tabsBar) {
      tabsBar.querySelectorAll('.inv-tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          tabsBar.querySelectorAll('.inv-tab-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          this.inventoryState.activeCategory = btn.dataset.cat || 'ALL';
          this.renderInventoryModal();
        });
      });
    }

    const useBtn = document.getElementById('btnInspectUse');
    if (useBtn) {
      useBtn.addEventListener('click', () => this.useInspectedItem());
    }
  }

  getTacticalInventoryCatalog() {
    return [
      {
        id: 'pistol_9mm',
        name: 'Pistola Tática 9mm',
        category: 'WEAPON',
        badge: 'ARMA DE FOGO',
        icon: '🔫',
        countText: `${this.survival.ammo}/${this.survival.maxAmmo}`,
        desc: 'Pistola semiautomática de serviço militar recuperada no bloqueio. Alto estampido acústico no breu; letal a curta e média distância.',
        stats: [
          ['Calibre', '9x19mm Parabellum'],
          ['Dano Base', `${2 + this.survival.bonusBulletDmg} HP`],
          ['No Pente', `${this.survival.ammo} projéteis`]
        ],
        actionLabel: 'RECARREGAR ARMA [R]'
      },
      {
        id: 'tactical_axe',
        name: 'Machadinha de Trincheira',
        category: 'WEAPON',
        badge: 'COMBATE POR APROXIMAÇÃO',
        icon: '🪓',
        countText: '125° ARC',
        desc: 'Lâmina pesada de abordagem para repulsão visceral (Bonk Contact). Dispara automaticamente quando infectados invadem o raio ou via [ESPAÇO].',
        stats: [
          ['Alcance de Varredura', `${(this.combat.meleeRange + this.survival.bonusMeleeRange).toFixed(2)}m`],
          ['Repulsão (Knockback)', `${this.combat.meleeKnockback.toFixed(2)}m`],
          ['Ruído Acústico', 'Baixo (4.0m)']
        ],
        actionLabel: 'GOLPE DE VARREDURA [ESPAÇO]'
      },
      {
        id: 'ammo_9mm',
        name: 'Munição 9mm Parabellum',
        category: 'AMMO',
        badge: 'MUNIÇÃO MILITAR',
        icon: '🧱',
        countText: `x${this.survival.reserveAmmo}`,
        desc: 'Caixas de cartuchos 9x19mm FMJ seladas contra chuva ácida. Essenciais para conter corredores no perímetro.',
        stats: [
          ['Reserva Total', `${this.survival.reserveAmmo} cartuchos`],
          ['Pente Máximo', `${this.survival.maxAmmo} cartuchos`],
          ['Origem', 'Cofre / Bloqueio']
        ],
        actionLabel: 'CARREGAR PENTE [R]'
      },
      {
        id: 'bandage_hemo',
        name: 'Bandagem Hemostática',
        category: 'CONSUMABLE',
        badge: 'SUPRIMENTO MÉDICO',
        icon: '🩹',
        countText: `x${this.survival.bandages}`,
        desc: 'Compressa cirúrgica impregnada com agente coagulante. Estanca lacerações de mordidas e reduz imediatamente a taquicardia.',
        stats: [
          ['Redução Cardíaca', '-30 BPM'],
          ['Efeito', 'Estanca Sangria'],
          ['Quantidade', `${this.survival.bandages} unid.`]
        ],
        actionLabel: 'APLICAR CURATIVO'
      },
      {
        id: 'flashlight_tactical',
        name: 'Lanterna Militar LED',
        category: 'EQUIPMENT',
        badge: 'EQUIPAMENTO TÁTICO',
        icon: '🔦',
        countText: this.survival.flashlightOn ? 'ON' : 'OFF',
        desc: 'Lanterna acoplada de longo alcance (38m). Rasga a névoa de guerra e revela infectados ocultos, mas denuncia sua posição.',
        stats: [
          ['Alcance do Facho', `${this.flashlightConfig.range}m`],
          ['Estado Atual', this.survival.flashlightOn ? 'Ligada' : 'Apagada'],
          ['Atalho Rápido', 'Tecla [F]']
        ],
        actionLabel: this.survival.flashlightOn ? 'APAGAR LANTERNA [F]' : 'LIGAR LANTERNA [F]'
      },
      {
        id: 'visceral_flesh',
        name: 'Tecido Necrótico (Talho)',
        category: 'VISCERAL',
        badge: 'CICLO VISCERAL',
        icon: '🥩',
        countText: `x${this.survival.harvestedFlesh}`,
        desc: 'Amostra biológica extraída de infectados abatidos. Na Bancada da Casa, 2 amostras destilam 1 Essência de Sangue Escuro.',
        stats: [
          ['Origem', 'Talho de Cadáveres'],
          ['Receita', '2x Carne -> +1 Essência'],
          ['Estoque', `${this.survival.harvestedFlesh} amostras`]
        ],
        actionLabel: 'DESTILAR ESSÊNCIA (2x)'
      },
      {
        id: 'visceral_bones',
        name: 'Ossos Calcificados',
        category: 'VISCERAL',
        badge: 'CICLO VISCERAL',
        icon: '🦴',
        countText: `x${this.survival.harvestedBones}`,
        desc: 'Fragmentos ósseos densificados pela mutação. Na Bancada da Casa, 2 ossos forjam +1 Bandagem Tala e +4 projéteis reciclados.',
        stats: [
          ['Rigidez', 'Grau 2 (Mutante)'],
          ['Receita', '2x Ossos -> +1 Bandagem'],
          ['Estoque', `${this.survival.harvestedBones} frag.`]
        ],
        actionLabel: 'FORJAR TALA & MUNIÇÃO (2x)'
      },
      {
        id: 'void_essence',
        name: 'Essência de Sangue Escuro',
        category: 'VISCERAL',
        badge: 'SEDE DE ALMAS',
        icon: '🩸',
        countText: `x${this.survival.voidEssence}`,
        desc: 'Coágulo luminescente colhido após execuções viscerais. Acalma o pânico do sistema nervoso no escuro.',
        stats: [
          ['Estabilização', '-25 BPM'],
          ['Pureza', 'Concentrada'],
          ['Frascos', `${this.survival.voidEssence} unid.`]
        ],
        actionLabel: 'CONSUMIR ESSÊNCIA'
      }
    ];
  }

  toggleTacticalInventory(forceState) {
    const modal = document.getElementById('tacticalInventoryModal');
    if (!modal) return;

    this.inventoryState.isOpen = typeof forceState === 'boolean' ? forceState : !this.inventoryState.isOpen;
    modal.style.display = this.inventoryState.isOpen ? 'flex' : 'none';

    if (this.inventoryState.isOpen) {
      this.keys.KeyW = this.keys.KeyS = this.keys.KeyA = this.keys.KeyD = false;
      this.renderInventoryModal();
    }
  }

  renderInventoryModal() {
    const gridEl = document.getElementById('invSlotsGrid');
    if (!gridEl) return;

    const catalog = this.getTacticalInventoryCatalog();
    const cat = this.inventoryState.activeCategory;
    const filtered = cat === 'ALL' ? catalog : catalog.filter(item => item.category === cat);

    gridEl.innerHTML = '';
    filtered.forEach(item => {
      const card = document.createElement('div');
      card.className = `inv-slot-card ${this.inventoryState.selectedItemId === item.id ? 'selected' : ''}`;
      card.innerHTML = `
        <span class="inv-slot-label">${item.category}</span>
        <span class="inv-slot-icon">${item.icon}</span>
        <span class="inv-slot-count-badge">${item.countText}</span>
      `;
      card.addEventListener('click', () => {
        this.inventoryState.selectedItemId = item.id;
        this.renderInventoryModal();
      });
      gridEl.appendChild(card);
    });

    const selected = catalog.find(i => i.id === this.inventoryState.selectedItemId) || filtered[0] || catalog[0];
    if (selected) {
      this.inspectInventoryItem(selected);
    }
  }

  inspectInventoryItem(item) {
    const iconEl = document.getElementById('inspectIcon');
    const nameEl = document.getElementById('inspectName');
    const badgeEl = document.getElementById('inspectBadge');
    const descEl = document.getElementById('inspectDesc');
    const statsEl = document.getElementById('inspectStats');
    const useBtn = document.getElementById('btnInspectUse');

    if (iconEl) iconEl.textContent = item.icon;
    if (nameEl) nameEl.textContent = item.name;
    if (badgeEl) badgeEl.textContent = item.badge;
    if (descEl) descEl.textContent = item.desc;
    if (statsEl) {
      statsEl.innerHTML = item.stats.map(([k, v]) => `
        <div class="inspect-stat-row"><span>${k}:</span><strong>${v}</strong></div>
      `).join('');
    }
    if (useBtn) {
      useBtn.textContent = item.actionLabel;
    }
  }

  useInspectedItem() {
    const id = this.inventoryState.selectedItemId;
    if (id === 'pistol_9mm' || id === 'ammo_9mm') {
      this.reloadWeapon();
    } else if (id === 'tactical_axe') {
      this.toggleTacticalInventory(false);
      this.triggerMeleeSweep(true);
    } else if (id === 'bandage_hemo') {
      this.useBandage();
    } else if (id === 'flashlight_tactical') {
      this.toggleFlashlight();
    } else if (id === 'void_essence') {
      if (this.survival.voidEssence > 0) {
        this.survival.voidEssence--;
        this.survival.targetBpm = Math.max(62, this.survival.bpm - 25);
        this.showContextPrompt('🩸 ESSÊNCIA CONSUMIDA · PULSO ESTABILIZADO', 2000);
      } else {
        this.showContextPrompt('SEM ESSÊNCIA DISPONÍVEIS!', 1500);
      }
    } else if (id === 'visceral_flesh') {
      if (this.survival.harvestedFlesh >= 2) {
        this.survival.harvestedFlesh -= 2;
        this.survival.voidEssence += 1;
        this.showContextPrompt('⚗️ +1 ESSÊNCIA DESTILADA DO TALHO', 2000);
      } else {
        this.showContextPrompt('NECESSÁRIO 2x TECIDO NECRÓTICO!', 1500);
      }
    } else if (id === 'visceral_bones') {
      if (this.survival.harvestedBones >= 2) {
        this.survival.harvestedBones -= 2;
        this.survival.bandages += 1;
        this.survival.reserveAmmo += 4;
        this.showContextPrompt('🦴 +1 BANDAGEM & +4 BALAS FORJADAS!', 2000);
      } else {
        this.showContextPrompt('NECESSÁRIO 2x OSSOS CALCIFICADOS!', 1500);
      }
    }
    this.savePersistentStash();
    this.updateInventoryUI();
  }

  // Modal de Cartas 1-de-3 de Evolução em Campo (Estilo Zombonk Level-Up)
  showUpgradeCardsModal() {
    const modal = document.getElementById('upgradeCardsModal');
    const container = document.getElementById('upgradeCardsContainer');
    if (!modal || !container) return;

    this.keys.KeyW = this.keys.KeyS = this.keys.KeyA = this.keys.KeyD = false;

    const allCards = [
      {
        id: 'hollow_point',
        icon: '💥',
        title: 'Munição Ponta-Oca',
        desc: 'Projéteis expansivos de alto impacto visceral. Aumenta o dano balístico em +1 HP e o recuo nos infectados.',
        tag: '+1 DANO BALÍSTICO',
        apply: () => {
          this.survival.bonusBulletDmg += 1;
          this.showContextPrompt('⚡ EVOLUÇÃO: MUNIÇÃO PONTA-OCA (+1 DANO)', 2200);
        }
      },
      {
        id: 'butcher_blade',
        icon: '🪓',
        title: 'Lâmina de Açougueiro',
        desc: 'Amplia o alcance da varredura por aproximação em +0.65m e empurra a horda com mais força (Bonk Contact).',
        tag: '+0.65m ALCANCE MELEE',
        apply: () => {
          this.survival.bonusMeleeRange += 0.65;
          this.combat.meleeKnockback += 0.5;
          this.showContextPrompt('⚡ EVOLUÇÃO: LÂMINA DE AÇOUGUEIRO (+ALCANCE)', 2200);
        }
      },
      {
        id: 'synthetic_adrenaline',
        icon: '💉',
        title: 'Adrenalina Sintética',
        desc: 'Acelera o passo tático do sobrevivente em +18%, reduz o BPM imediatamente e fornece +7 cartuchos 9mm.',
        tag: '+18% VELOCIDADE & +7 BALAS',
        apply: () => {
          this.player.speed *= 1.18;
          this.survival.reserveAmmo += 7;
          this.survival.targetBpm = 68;
          this.updateInventoryUI();
          this.showContextPrompt('⚡ EVOLUÇÃO: ADRENALINA SINTÉTICA ATIVA!', 2200);
        }
      },
      {
        id: 'cardiac_control',
        icon: '🫀',
        title: 'Ritmo Cardíaco Controlado',
        desc: 'Reduz em 40% a geração de BPM por sprint/disparo e acalma 2x mais rápido na escuridão sem lanterna.',
        tag: '-40% BPM & CALMA ACELERADA',
        apply: () => {
          this.survival.cardiacCalmRate = (this.survival.cardiacCalmRate || 1.0) * 1.8;
          this.survival.targetBpm = Math.max(60, this.survival.targetBpm - 30);
          this.showContextPrompt('⚡ EVOLUÇÃO: RITMO CARDÍACO CONTROLADO!', 2200);
        }
      },
      {
        id: 'acoustic_stealth',
        icon: '🤫',
        title: 'Atenuação Acústica',
        desc: 'Amortece os passos e reverberação dos impactos, reduzindo o raio de ruído acústico emitido em 35%.',
        tag: '-35% RAIO DE RUÍDO',
        apply: () => {
          this.survival.noiseDampening = 0.65;
          this.survival.noiseRadius *= 0.65;
          this.showContextPrompt('⚡ EVOLUÇÃO: ATENUAÇÃO ACÚSTICA SOMÁTICA!', 2200);
        }
      },
      {
        id: 'visceral_scavenger',
        icon: '🔍',
        title: 'Percepção de Saqueador',
        desc: 'Identifica componentes nobres em destroços urbanos. Dobra os materiais metálicos e eletrônicos obtidos.',
        tag: 'DOBRO DE MATERIAIS DE SAQUE',
        apply: () => {
          this.survival.scavengerMultiplier = 2;
          this.survival.scrapMetal += 4;
          this.survival.electronics += 2;
          this.updateMaterialsUI();
          this.showContextPrompt('⚡ EVOLUÇÃO: PERCEPÇÃO DE SAQUEADOR ATIVA!', 2200);
        }
      }
    ];

    const shuffled = [...allCards].sort(() => 0.5 - Math.random());
    const selectedCards = shuffled.slice(0, 3);

    container.innerHTML = '';
    selectedCards.forEach(c => {
      const el = document.createElement('div');
      el.className = 'upgrade-card';
      el.innerHTML = `
        <div class="upgrade-card-icon">${c.icon}</div>
        <div class="upgrade-card-title">${c.title}</div>
        <div class="upgrade-card-desc">${c.desc}</div>
        <div class="upgrade-card-tag">${c.tag}</div>
      `;
      el.addEventListener('click', () => {
        c.apply();
        this.savePersistentStash();
        modal.style.display = 'none';
      });
      container.appendChild(el);
    });

    modal.style.display = 'flex';
  }

  openExtractionReportModal() {
    const modal = document.getElementById('extractionReportModal');
    const grid = document.getElementById('extractStatsGrid');
    if (!modal || !grid) return;

    this.keys.KeyW = this.keys.KeyS = this.keys.KeyA = this.keys.KeyD = false;
    this.savePersistentStash();

    grid.innerHTML = `
      <div class="extract-stat-line"><span>Setor Explorado:</span><strong>Setor 01 (Zona de Quarentena)</strong></div>
      <div class="extract-stat-line"><span>Infectados Abatidos na Run:</span><strong>${this.survival.runKills}</strong></div>
      <div class="extract-stat-line"><span>Suprimentos Saqueados:</span><strong>${this.survival.lootedCount} / ${this.survival.totalLootCount}</strong></div>
      <div class="extract-stat-line"><span>Munição 9mm Assegurada:</span><strong>${this.survival.ammo} + ${this.survival.reserveAmmo} res.</strong></div>
      <div class="extract-stat-line"><span>Estoque Visceral (Carne / Ossos / Essência):</span><strong>${this.survival.harvestedFlesh} / ${this.survival.harvestedBones} / ${this.survival.voidEssence}</strong></div>
    `;
    modal.style.display = 'flex';
  }

  updateMissionTicker() {
    const tagEl = document.getElementById('missionHazardTag');
    const tickerEl = document.getElementById('missionTickerText');
    const locEl = document.getElementById('hudLocationBadge');
    const portalBtn = document.getElementById('btnPortalQuick');

    if (this.currentMapId === 'sector_00_safehouse') {
      if (locEl) locEl.textContent = '🏠 REFÚGIO: CASA DO PROTAGONISTA';
      if (tagEl) tagEl.textContent = 'REFÚGIO';
      if (tickerEl) {
        tickerEl.textContent = 'Use o Cofre [Nordeste] ou a Bancada de Talho [Sudoeste] e vá à Porta Sul [E] para sair à Rua';
        tickerEl.style.color = '#e2e8f0';
      }
      if (portalBtn) portalBtn.textContent = '🚪 SAIR P/ RUA';
    } else {
      if (locEl) locEl.textContent = '⛈️ SETOR 01: ZONA DE QUARENTENA';
      if (tagEl) tagEl.textContent = 'QUARENTENA';
      if (portalBtn) portalBtn.textContent = '🏃 EXTRAIR P/ CASA';

      const looted = this.survival.lootedCount;
      const total = this.survival.totalLootCount;
      if (tickerEl) {
        if (looted >= total) {
          tickerEl.textContent = 'SAQUE COMPLETO! Retorne ao Portão Norte [E] para Extrair de volta à Casa do Protagonista';
          tickerEl.style.color = '#84cc16';
        } else {
          tickerEl.textContent = `INCURSÃO: Saqueie os suprimentos (${looted}/${total}), detone tambores e retorne vivo ao Portão Norte`;
          tickerEl.style.color = '#e2e8f0';
        }
      }
    }
  }

  // ================= 7. SISTEMA DE COMBATE EVOLUÍDO & EXPLOSÕES AMBIENTAIS =================
  spawnFloatingCombatTag(worldPos, text, variant = '') {
    if (!this.floatingLayer) return;
    const v = worldPos.clone();
    v.y += 1.9;
    v.project(this.camera);

    const x = (v.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-(v.y * 0.5) + 0.5) * window.innerHeight;

    const tag = document.createElement('div');
    tag.className = `floating-dmg-tag ${variant}`;
    tag.style.left = `${x}px`;
    tag.style.top = `${y}px`;
    tag.textContent = text;
    this.floatingLayer.appendChild(tag);

    setTimeout(() => {
      if (tag.parentNode) tag.remove();
    }, 780);
  }

  flashTargetMesh(target, colorHex = 0xff3333) {
    if (!target || !target.mesh) return;
    target.mesh.traverse(c => {
      if ((c.isMesh || c.isSkinnedMesh) && c.material) {
        if (!c.userData.combatClonedMat) {
          c.material = c.material.clone();
          c.userData.combatClonedMat = true;
        }
        if (c.material.emissive) {
          c.material.emissive.setHex(colorHex);
          c.material.emissiveIntensity = 1.6;
        }
      }
    });
    setTimeout(() => {
      if (!target.mesh) return;
      target.mesh.traverse(c => {
        if ((c.isMesh || c.isSkinnedMesh) && c.material && c.material.emissive) {
          c.material.emissive.setHex(0x000000);
          c.material.emissiveIntensity = 0;
        }
      });
    }, 115);
  }

  applyDamageToTarget(target, baseDmg, knockbackDist = 0.8, isMelee = false) {
    if (!target || !target.alive || !target.mesh) return;

    const isCrit = Math.random() < 0.28;
    const finalDmg = isCrit ? baseDmg + 1 : baseDmg;
    target.hp -= finalDmg;

    const dx = target.mesh.position.x - this.player.position.x;
    const dz = target.mesh.position.z - this.player.position.z;
    const dist = Math.max(0.001, Math.hypot(dx, dz));
    const nx = dx / dist;
    const nz = dz / dist;

    const pushX = target.mesh.position.x + nx * knockbackDist;
    const pushZ = target.mesh.position.z + nz * knockbackDist;
    if (this.canMoveTo(pushX, pushZ, 0.4)) {
      target.mesh.position.x = pushX;
      target.mesh.position.z = pushZ;
    }

    this.flashTargetMesh(target, isCrit ? 0xfbbf24 : 0xef4444);
    this.spawnBloodSplatter(target.mesh.position);

    if (target.hp <= 0) {
      target.alive = false;
      target.mesh.rotation.x = Math.PI / 2;
      target.mesh.position.y = 0.3;
      this.survival.runKills++;
      this.spawnFloatingCombatTag(target.mesh.position, '💀 ABATIDO!', 'kill');
      this.survival.targetBpm = Math.max(68, this.survival.bpm - 8);

      // Progressão Somática Orgânica (State of Decay: XP acumula até atingir o próximo nível somático)
      const xpGained = target.runner ? 55 : 35;
      this.addSomaticXP(xpGained);
    } else {
      const label = isMelee
        ? (isCrit ? `⚡ BONK CRIT! -${finalDmg}` : `🪓 BONK! -${finalDmg}`)
        : (isCrit ? `💥 CRIT! -${finalDmg}` : `-${finalDmg} HP`);
      this.spawnFloatingCombatTag(target.mesh.position, label, isCrit ? 'crit' : (isMelee ? 'melee' : ''));
      target.state = 'PURSUIT';
    }
  }

  // Detonação de Tambor de Combustão ("The City is Your Weapon" do Zombonk)
  triggerBarrelExplosion(hazard) {
    if (!hazard || hazard.exploded || !hazard.mesh) return;
    hazard.exploded = true;
    const pos = hazard.mesh.position.clone();

    this.playGunshotFX();
    this.addCameraShake(0.85);
    this.survival.targetNoiseRadius = 28.0;

    // Anel de Choque Térmico 3D
    const shockGeo = new THREE.RingGeometry(0.4, hazard.radius, 32);
    const shockMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const shockMesh = new THREE.Mesh(shockGeo, shockMat);
    shockMesh.rotation.x = -Math.PI / 2;
    shockMesh.position.set(pos.x, 0.4, pos.z);
    this.scene.add(shockMesh);
    this.combat.activeEffects.push({ mesh: shockMesh, type: 'slash', age: 0, maxAge: 0.35 });

    // Cria Fire-Patch persistente no chão por 12 segundos
    const fireGeo = new THREE.CircleGeometry(3.2, 20);
    const fireMat = new THREE.MeshBasicMaterial({
      color: 0xea580c,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const firePatch = new THREE.Mesh(fireGeo, fireMat);
    firePatch.rotation.x = -Math.PI / 2;
    firePatch.position.set(pos.x, 0.06, pos.z);
    this.sceneNodesGroup.add(firePatch);
    this.combat.firePatches.push({ mesh: firePatch, x: pos.x, z: pos.z, radius: 3.2, tickTimer: 0 });

    this.spawnFloatingCombatTag(pos, '🔥 TAMBOR DETONADO!', 'crit');

    // Aplica dano explosivo a todos os infectados no raio
    for (const t of this.targets) {
      if (!t.alive || !t.mesh) continue;
      const d = Math.hypot(t.mesh.position.x - pos.x, t.mesh.position.z - pos.z);
      if (d <= hazard.radius) {
        this.applyDamageToTarget(t, 4, 2.8, false);
      }
    }
  }

  spawnSlashArcFX(facingAngle) {
    const arc = this.combat.meleeArcRad;
    const reach = this.combat.meleeRange + this.survival.bonusMeleeRange;
    const geo = new THREE.RingGeometry(0.65, reach, 20, 1, -arc / 2, arc);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = facingAngle - Math.PI / 2;
    mesh.position.set(this.player.position.x, 1.05, this.player.position.z);
    this.scene.add(mesh);

    this.combat.activeEffects.push({
      mesh,
      type: 'slash',
      age: 0,
      maxAge: 0.18
    });
  }

  spawnBulletTracerFX(startPoint, endPoint, isCrit = false) {
    const mat = new THREE.LineBasicMaterial({
      color: isCrit ? 0xfbbf24 : 0xfff3c4,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending
    });
    const geo = new THREE.BufferGeometry().setFromPoints([startPoint, endPoint]);
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);

    this.combat.activeEffects.push({
      mesh: line,
      type: 'tracer',
      age: 0,
      maxAge: 0.09
    });
  }

  triggerMeleeSweep(manual = false) {
    if (this.isTransitioning || this.combat.meleeCooldown > 0) return false;

    const pPos = this.player.position;
    const reach = this.combat.meleeRange + this.survival.bonusMeleeRange;
    let closestInReach = null;
    let minD = reach;

    for (const t of this.targets) {
      if (!t.alive || !t.mesh) continue;
      const d = Math.hypot(t.mesh.position.x - pPos.x, t.mesh.position.z - pPos.z);
      if (d <= minD) {
        minD = d;
        closestInReach = t;
      }
    }

    if (!manual && !closestInReach) return false;

    if (closestInReach) {
      const dx = closestInReach.mesh.position.x - pPos.x;
      const dz = closestInReach.mesh.position.z - pPos.z;
      this.player.rotation = Math.atan2(dx, dz);
    }

    this.combat.meleeCooldown = this.combat.meleeRate;
    this.spawnSlashArcFX(this.player.rotation);

    if (this.player.actions && this.player.actions.attack) {
      this.player.actions.attack.reset().fadeIn(0.08).play();
      setTimeout(() => {
        if (this.player.actions.attack) this.player.actions.attack.fadeOut(0.15);
      }, 320);
    }

    const facingX = Math.sin(this.player.rotation);
    const facingZ = Math.cos(this.player.rotation);
    const halfArc = this.combat.meleeArcRad * 0.55;
    let hitsCount = 0;

    for (const t of this.targets) {
      if (!t.alive || !t.mesh) continue;
      const dx = t.mesh.position.x - pPos.x;
      const dz = t.mesh.position.z - pPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= reach) {
        const cos = (dx * facingX + dz * facingZ) / Math.max(0.0001, dist);
        const angle = Math.acos(Math.max(-1, Math.min(1, cos)));
        if (angle <= halfArc || dist <= 1.35) {
          this.applyDamageToTarget(t, 1, this.combat.meleeKnockback, true);
          hitsCount++;
        }
      }
    }

    this.playMeleeSwingFX(hitsCount > 0);
    this.addCameraShake(hitsCount > 0 ? 0.28 : 0.1);
    this.survival.targetNoiseRadius = Math.max(this.survival.targetNoiseRadius, 4.2);
    return hitsCount > 0;
  }

  findPriorityTarget() {
    const pPos = this.player.position;
    let bestTarget = null;
    let bestScore = Infinity;

    for (const t of this.targets) {
      if (!t.alive || !t.mesh || !t.mesh.visible) continue;
      const dx = t.mesh.position.x - pPos.x;
      const dz = t.mesh.position.z - pPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > this.combat.maxTargetRange) continue;

      let score = dist;
      if (t.runner) score *= 0.72;
      if (this.mouse.active) {
        const md = Math.hypot(t.mesh.position.x - this.mouse.worldPos.x, t.mesh.position.z - this.mouse.worldPos.z);
        if (md < 4.5) score *= 0.55;
      }

      if (score < bestScore) {
        bestScore = score;
        bestTarget = t;
      }
    }

    return bestTarget;
  }

  updateCombatSystem(delta) {
    if (this.combat.meleeCooldown > 0) this.combat.meleeCooldown -= delta;
    if (this.combat.fireCooldown > 0) this.combat.fireCooldown -= delta;

    for (let i = this.combat.activeEffects.length - 1; i >= 0; i--) {
      const fx = this.combat.activeEffects[i];
      fx.age += delta;
      if (fx.age >= fx.maxAge) {
        this.scene.remove(fx.mesh);
        if (fx.mesh.geometry) fx.mesh.geometry.dispose();
        if (fx.mesh.material) fx.mesh.material.dispose();
        this.combat.activeEffects.splice(i, 1);
      } else {
        const progress = fx.age / fx.maxAge;
        if (fx.type === 'slash') {
          const s = 0.85 + progress * 0.35;
          fx.mesh.scale.set(s, s, s);
          fx.mesh.material.opacity = 0.72 * (1 - progress);
        } else if (fx.type === 'tracer') {
          fx.mesh.material.opacity = 0.95 * (1 - progress);
        }
      }
    }

    // Atualiza dano contínuo das Zonas de Incêndio (fire-patches)
    for (const fp of this.combat.firePatches) {
      fp.tickTimer += delta;
      if (fp.tickTimer >= 0.75) {
        fp.tickTimer = 0;
        for (const t of this.targets) {
          if (t.alive && t.mesh) {
            const d = Math.hypot(t.mesh.position.x - fp.x, t.mesh.position.z - fp.z);
            if (d <= fp.radius) {
              this.applyDamageToTarget(t, 1, 0.25, false);
            }
          }
        }
      }
    }

    if (this.inventoryState.isOpen) return;

    const priorityTarget = this.findPriorityTarget();
    this.combat.lockedTarget = priorityTarget;
    if (this.combat.targetLockRing) {
      if (priorityTarget && priorityTarget.mesh) {
        this.combat.targetLockRing.visible = true;
        this.combat.targetLockRing.position.x = priorityTarget.mesh.position.x;
        this.combat.targetLockRing.position.z = priorityTarget.mesh.position.z;
        const pulse = 1.0 + Math.sin(this.clock.getElapsedTime() * 10) * 0.12;
        this.combat.targetLockRing.scale.set(pulse, pulse, 1);
      } else {
        this.combat.targetLockRing.visible = false;
      }
    }

    const reach = this.combat.meleeRange + this.survival.bonusMeleeRange;
    if (this.combat.autoMode && priorityTarget && priorityTarget.mesh) {
      const dx = priorityTarget.mesh.position.x - this.player.position.x;
      const dz = priorityTarget.mesh.position.z - this.player.position.z;
      const dist = Math.hypot(dx, dz);

      if (dist <= reach && this.combat.meleeCooldown <= 0) {
        this.triggerMeleeSweep(false);
        return;
      }

      if (dist <= this.combat.autoFireRange) {
        const targetAngle = Math.atan2(dx, dz);
        let diff = targetAngle - this.player.rotation;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.player.rotation += diff * Math.min(1.0, delta * 14.0);

        if (Math.abs(diff) < 0.22 && this.combat.fireCooldown <= 0 && this.survival.ammo > 0) {
          this.fireWeapon();
        }
      }
    }
  }

  fireWeapon() {
    if (this.isTransitioning || this.combat.fireCooldown > 0) return;
    if (this.survival.ammo <= 0) {
      this.reloadWeapon();
      return;
    }

    if (this.combat.lockedTarget && this.combat.lockedTarget.mesh) {
      const tPos = this.combat.lockedTarget.mesh.position;
      const dx = tPos.x - this.player.position.x;
      const dz = tPos.z - this.player.position.z;
      const lockAngle = Math.atan2(dx, dz);
      let diff = lockAngle - this.player.rotation;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      if (Math.abs(diff) < 0.38) {
        this.player.rotation = lockAngle;
      }
    }

    const hasSilencer = !!(this.survival.weaponMods && this.survival.weaponMods.silencer);
    const hasLaser = !!(this.survival.weaponMods && this.survival.weaponMods.laser);

    this.combat.fireCooldown = this.combat.fireRate;
    this.survival.ammo--;
    this.updateInventoryUI();

    if (this.player.actions && this.player.actions.shoot) {
      this.player.actions.shoot.reset().fadeIn(0.04).play();
      setTimeout(() => {
        if (this.player.actions && this.player.actions.shoot) {
          this.player.actions.shoot.fadeOut(0.12);
        }
      }, 260);
    }

    this.playGunshotFX();
    this.addCameraShake(hasSilencer ? 0.12 : 0.32);

    // Silenciador reduz drasticamente a emissão sonora e o estresse cardíaco
    this.survival.targetNoiseRadius = hasSilencer ? 5.5 : 24.0;
    this.survival.targetBpm = Math.min(185, this.survival.bpm + (hasSilencer ? 5 : 18));

    const flash = new THREE.PointLight(0xfff5ea, 9, 9);
    flash.position.set(0.35, 1.25, 1.0);
    this.player.mesh.add(flash);
    setTimeout(() => this.player.mesh.remove(flash), 50);

    const shootDir = new THREE.Vector3(Math.sin(this.player.rotation), 0, Math.cos(this.player.rotation)).normalize();
    const muzzleWorld = new THREE.Vector3(
      this.player.position.x + shootDir.x * 0.65,
      1.32,
      this.player.position.z + shootDir.z * 0.65
    );
    const ray = new THREE.Raycaster(muzzleWorld, shootDir, 0.1, 28);

    // Verifica impacto em Tambores Explosivos ("A Rua é a Arma")
    for (const hz of this.explosiveHazards) {
      if (!hz.exploded && hz.mesh) {
        const hits = ray.intersectObject(hz.mesh, true);
        if (hits.length > 0) {
          this.spawnBulletTracerFX(muzzleWorld, hits[0].point, true);
          this.triggerBarrelExplosion(hz);
          return;
        }
      }
    }

    const hitTargets = [];
    this.targets.forEach(t => {
      if (t.alive && t.mesh) {
        const intersects = ray.intersectObject(t.mesh, true);
        if (intersects.length > 0) hitTargets.push({ target: t, dist: intersects[0].distance, point: intersects[0].point });
      }
    });

    hitTargets.sort((a, b) => a.dist - b.dist);
    if (hitTargets.length > 0) {
      const hit = hitTargets[0];
      this.spawnBulletTracerFX(muzzleWorld, hit.point, true);
      this.applyDamageToTarget(hit.target, 2 + this.survival.bonusBulletDmg, 1.15, false);
    } else {
      const endPoint = muzzleWorld.clone().add(shootDir.clone().multiplyScalar(22));
      this.spawnBulletTracerFX(muzzleWorld, endPoint, false);
    }
  }

  spawnBloodSplatter(point) {
    const decalGeo = new THREE.CircleGeometry(0.65 + Math.random() * 0.5, 8);
    const decalMat = new THREE.MeshBasicMaterial({ color: 0xdc2626, transparent: true, opacity: 0.85 });
    const decal = new THREE.Mesh(decalGeo, decalMat);
    decal.rotation.x = -Math.PI / 2;
    decal.position.set(point.x, 0.025, point.z);
    this.scene.add(decal);
    this.bloodDecals.push(decal);
  }

  executeNearestTarget() {
    let nearest = null;
    let minDist = 3.5;

    this.targets.forEach(t => {
      if (!t.alive && t.mesh) {
        const d = this.player.position.distanceTo(t.mesh.position);
        if (d < minDist) {
          minDist = d;
          nearest = t;
        }
      }
    });

    if (nearest) {
      if (this.player.actions && this.player.actions.harvest) {
        this.player.actions.harvest.reset().fadeIn(0.06).play();
        setTimeout(() => {
          if (this.player.actions && this.player.actions.harvest) {
            this.player.actions.harvest.fadeOut(0.15);
          }
        }, 550);
      }
      this.playMeleeSwingFX(true);
      this.spawnBloodSplatter(nearest.mesh.position);
      this.survival.targetBpm = Math.max(65, this.survival.bpm - 35);
      this.survival.harvestedFlesh += 1;
      this.survival.harvestedBones += 1;
      this.survival.voidEssence += 1;
      this.spawnFloatingCombatTag(nearest.mesh.position, '+1 CARNE · +1 ESSÊNCIA', 'crit');
      this.sceneNodesGroup.remove(nearest.mesh);
      nearest.mesh = null;
      this.savePersistentStash();
      this.updateInventoryUI();
    }
  }

  // ================= 8. CICLO DE DIAS & TEMPO ACELERADO =================
  startSurvivalClock() {
    setInterval(() => {
      this.survival.minute += 5;
      if (this.survival.minute >= 60) {
        this.survival.minute = 0;
        this.survival.hour++;
        if (this.survival.hour >= 24) {
          this.survival.hour = 0;
          this.survival.day++;
        }
      }

      const hStr = String(this.survival.hour).padStart(2, '0');
      const mStr = String(this.survival.minute).padStart(2, '0');
      const dayEl = document.getElementById('hudDayCount');
      if (dayEl) {
        dayEl.textContent = `DIA ${String(this.survival.day).padStart(2, '0')} — ${hStr}:${mStr}`;
      }

      this.survival.targetNoiseRadius = Math.max(1.0, this.survival.targetNoiseRadius - 3.0);
      this.survival.targetBpm = Math.max(65, this.survival.targetBpm - 2);
    }, 2500);

    setInterval(() => {
      if (this.survival.bpm > 100) {
        this.playHeartbeatFX();
      }
    }, 800);
  }

  // ================= 9. NÉVOA DE GUERRA & TRANSPARÊNCIA CUTAWAY DE PAREDES =================
  updateFogOfWar(delta) {
    if (!this.fow.enabled) return;
    this.fow.accumulator += delta;
    if (this.fow.accumulator < 1 / FOG_OF_WAR.updateHz) return;
    this.fow.accumulator = 0;

    const fl = this.player.flashlight;
    const range = fl ? fl.distance : this.flashlightConfig.range;
    const halfCone = (fl ? fl.angle : Math.PI / 4.2) + FOG_OF_WAR.coneMarginRad;
    const eye = new THREE.Vector3(this.player.position.x, 1.25, this.player.position.z);
    const facingX = Math.sin(this.player.rotation);
    const facingZ = Math.cos(this.player.rotation);
    const ray = this.fow.raycaster;
    let visibleCount = 0;

    for (const t of this.targets) {
      if (!t.mesh) continue;
      if (!t.alive) {
        t.mesh.visible = true;
        continue;
      }
      const dx = t.mesh.position.x - eye.x;
      const dz = t.mesh.position.z - eye.z;
      const dist = Math.hypot(dx, dz);
      let visible = false;

      if (dist <= FOG_OF_WAR.touchRadius) {
        visible = true;
      } else if (this.survival.flashlightOn && dist <= range) {
        const cos = (dx * facingX + dz * facingZ) / Math.max(0.0001, dist);
        const angle = Math.acos(Math.max(-1, Math.min(1, cos)));
        if (angle <= halfCone) {
          visible = true;
          if (this.occluders.length > 0) {
            const dir = new THREE.Vector3(dx, 0, dz).normalize();
            ray.set(eye, dir);
            ray.far = dist - 0.4;
            const hits = ray.intersectObjects(this.occluders, true);
            if (hits.length > 0) visible = false;
          }
        }
      }

      t.mesh.visible = visible;
      if (visible) {
        t.seen = true;
        visibleCount++;
      }
    }

    if (visibleCount > this.fow.visibleCount) {
      this.survival.targetBpm = Math.min(170, this.survival.targetBpm + 12);
    }
    this.fow.visibleCount = visibleCount;

    this.updateWallCutaways();
  }

  updateWallCutaways() {
    if (!this.occluders || this.occluders.length === 0) return;

    const camPos = this.camera.position;
    const targetPos = new THREE.Vector3(this.player.position.x, 1.1, this.player.position.z);
    const dir = targetPos.clone().sub(camPos);
    const dist = dir.length();
    dir.normalize();

    this.cutawayRaycaster.set(camPos, dir);
    this.cutawayRaycaster.far = dist - 0.3;

    const hits = this.cutawayRaycaster.intersectObjects(this.occluders, true);
    const currentlyHitRoots = new Set();

    for (let i = 0; i < hits.length; i++) {
      let obj = hits[i].object;
      while (obj.parent && obj.parent !== this.sceneNodesGroup && obj.parent !== this.scene) {
        obj = obj.parent;
      }
      currentlyHitRoots.add(obj);
    }

    // No Mapa 00 (Casa do Protagonista), se o jogador estiver dentro da casa (x: -8.5..6.8, z: -8.2..6.2),
    // aplica Cutaway automático nas paredes da fachada Sul e Leste para visão limpa do interior (Estilo Bunker Zombonk)!
    if (this.currentMapId === 'sector_00_safehouse') {
      const px = this.player.position.x;
      const pz = this.player.position.z;
      if (px >= -8.8 && px <= 6.8 && pz >= -8.2 && pz <= 6.2) {
        this.occluders.forEach(occ => {
          if (occ.position.z >= 3.8 || occ.position.x >= 4.8) {
            currentlyHitRoots.add(occ);
          }
        });
      }
    }

    this.cutawayMeshes.forEach(rootObj => {
      if (!currentlyHitRoots.has(rootObj)) {
        rootObj.traverse(c => {
          if (c.isMesh && c.material) {
            c.material.opacity = 1.0;
            c.material.transparent = false;
          }
        });
        this.cutawayMeshes.delete(rootObj);
      }
    });

    currentlyHitRoots.forEach(rootObj => {
      if (!this.cutawayMeshes.has(rootObj)) {
        rootObj.traverse(c => {
          if (c.isMesh && c.material) {
            if (!c.userData.clonedMat) {
              c.material = c.material.clone();
              c.userData.clonedMat = true;
            }
            c.material.transparent = true;
            c.material.opacity = 0.28;
          }
        });
        this.cutawayMeshes.add(rootObj);
      }
    });
  }

  // ================= 9.B COLISOR FÍSICO CONTÍNUO & BOUNDS =================
  canMoveTo(worldX, worldZ, radius = 0.42) {
    const maxBound = 22.5;
    if (Math.abs(worldX) > maxBound || Math.abs(worldZ) > maxBound) return false;

    for (let i = 0; i < this.solidColliders.length; i++) {
      const c = this.solidColliders[i];
      if (worldX + radius >= c.minX && worldX - radius <= c.maxX &&
          worldZ + radius >= c.minZ && worldZ - radius <= c.maxZ) {
        return false;
      }
    }

    if (this.terrain && this.terrain.grid) {
      const tile = this.terrain.tile || 2.0;
      const half = this.terrain.half || 11.5;
      const gx = Math.floor((worldX + (half + 0.5) * tile) / tile);
      const gz = Math.floor((worldZ + (half + 0.5) * tile) / tile);
      const cell = this.terrain.grid[gx]?.[gz];
      if (cell && cell.terreno === 'void') return false;
    }

    return true;
  }

  // ================= 10. FSM DE HORDA & REAÇÃO AO RUÍDO =================
  updateInfectedFSM(delta) {
    if (!this.targets || this.targets.length === 0) return;

    const playerPos = this.player.position;
    const noiseR = this.survival.noiseRadius;

    for (const t of this.targets) {
      if (!t.alive || !t.mesh) continue;

      if (t.attackCooldown > 0) {
        t.attackCooldown -= delta;
      }

      const tPos = t.mesh.position;
      const dx = playerPos.x - tPos.x;
      const dz = playerPos.z - tPos.z;
      const distToPlayer = Math.hypot(dx, dz);

      if (distToPlayer <= noiseR && t.state !== 'PURSUIT') {
        t.state = 'INVESTIGATING';
        t.investigatePos = playerPos.clone();
      }

      if (t.mesh.visible && distToPlayer <= 18.0) {
        t.state = 'PURSUIT';
      }

      switch (t.state) {
        case 'IDLE': {
          if (t.actions && t.actions.idle && t.currentAnim !== 'idle') {
            if (t.actions[t.currentAnim]) t.actions[t.currentAnim].fadeOut(0.25);
            t.actions.idle.reset().fadeIn(0.25).play();
            t.currentAnim = 'idle';
          }
          if (t.spawnPos) {
            const time = this.clock.getElapsedTime();
            const wanderAngle = (tPos.x * 3.7 + tPos.z * 1.3) + time * 0.4;
            t.mesh.rotation.y = wanderAngle;
          }
          break;
        }

        case 'INVESTIGATING': {
          if (t.actions && t.actions.walk && t.currentAnim !== 'walk') {
            if (t.actions[t.currentAnim]) t.actions[t.currentAnim].fadeOut(0.2);
            t.actions.walk.reset().fadeIn(0.2).play();
            t.currentAnim = 'walk';
          }
          if (!t.investigatePos) {
            t.state = 'IDLE';
            break;
          }
          const ix = t.investigatePos.x - tPos.x;
          const iz = t.investigatePos.z - tPos.z;
          const dInvestigate = Math.hypot(ix, iz);

          if (dInvestigate <= 1.2) {
            t.state = 'IDLE';
            t.investigatePos = null;
          } else {
            const dirX = ix / dInvestigate;
            const dirZ = iz / dInvestigate;
            const moveSpeed = t.speed * 0.65;
            const stepX = dirX * moveSpeed * delta;
            const stepZ = dirZ * moveSpeed * delta;
            if (this.canMoveTo(tPos.x + stepX, tPos.z + stepZ, 0.4)) {
              tPos.x += stepX;
              tPos.z += stepZ;
            } else if (this.canMoveTo(tPos.x + stepX, tPos.z, 0.4)) {
              tPos.x += stepX;
            } else if (this.canMoveTo(tPos.x, tPos.z + stepZ, 0.4)) {
              tPos.z += stepZ;
            }
            t.mesh.rotation.y = Math.atan2(dirX, dirZ);
          }
          break;
        }

        case 'PURSUIT': {
          if (t.actions && t.actions.walk && t.currentAnim !== 'walk') {
            if (t.actions[t.currentAnim]) t.actions[t.currentAnim].fadeOut(0.2);
            t.actions.walk.reset().fadeIn(0.2).play();
            t.currentAnim = 'walk';
          }
          if (distToPlayer > 26.0 && !t.mesh.visible) {
            t.state = 'IDLE';
            break;
          }

          const dirX = dx / Math.max(0.001, distToPlayer);
          const dirZ = dz / Math.max(0.001, distToPlayer);
          t.mesh.rotation.y = Math.atan2(dirX, dirZ);

          if (distToPlayer > 1.35) {
            const stepX = dirX * t.speed * delta;
            const stepZ = dirZ * t.speed * delta;
            if (this.canMoveTo(tPos.x + stepX, tPos.z + stepZ, 0.4)) {
              tPos.x += stepX;
              tPos.z += stepZ;
            } else if (this.canMoveTo(tPos.x + stepX, tPos.z, 0.4)) {
              tPos.x += stepX;
            } else if (this.canMoveTo(tPos.x, tPos.z + stepZ, 0.4)) {
              tPos.z += stepZ;
            }
          } else {
            if (t.attackCooldown <= 0) {
              t.attackCooldown = t.runner ? 1.2 : 1.8;
              this.playHeartbeatFX();
              this.addCameraShake(0.45);

              if (t.actions && t.actions.attack) {
                if (t.actions[t.currentAnim]) t.actions[t.currentAnim].fadeOut(0.15);
                t.actions.attack.reset().fadeIn(0.15).play();
                t.currentAnim = 'attack';
              }

              this.survival.targetBpm = Math.min(185, this.survival.bpm + 26);

              const pushX = this.player.position.x + dirX * 0.55;
              const pushZ = this.player.position.z + dirZ * 0.55;
              if (this.canMoveTo(pushX, pushZ, 0.42)) {
                this.player.position.x = pushX;
                this.player.position.z = pushZ;
              }

              const vignette = document.getElementById('vignetteOverlay');
              if (vignette) {
                vignette.classList.add('panic');
                setTimeout(() => {
                  if (this.survival.bpm <= 140) vignette.classList.remove('panic');
                }, 450);
              }

              this.showContextPrompt('MORDIDA! RECUAR!', 1200);
            }
          }
          break;
        }
      }
    }
  }

  // ================= 11. ESTAÇÕES DA CASA, PORTAIS DE TRANSIÇÃO & SAQUE CONTEXTUAL =================
  checkContextInteractions() {
    const playerPos = this.player.position;
    const btnContext = document.getElementById('btnContextAction');
    const iconEl = document.getElementById('btnContextIcon');
    const labelEl = document.getElementById('btnContextLabel');
    const promptToast = document.getElementById('contextPromptToast');

    let nearestInteract = null;
    let minInteractDist = 2.6;
    for (const item of this.interactables) {
      if (!item.looted && item.mesh) {
        const d = playerPos.distanceTo(item.mesh.position);
        if (d < minInteractDist) {
          minInteractDist = d;
          nearestInteract = item;
        }
      }
    }

    if (nearestInteract) {
      if (btnContext) btnContext.classList.add('active-loot');
      const isPortal = nearestInteract.type === 'exit_to_street' || nearestInteract.type === 'extract_to_safehouse';
      const isStation = ['stash_arsenal', 'butcher_bench', 'rest_bed'].includes(nearestInteract.type);

      if (iconEl) iconEl.textContent = isPortal ? '🚪' : (isStation ? '⚙️' : '🎒');
      if (labelEl) labelEl.textContent = isPortal ? 'PORTA' : (isStation ? 'USAR' : 'SAQUEAR');
      if (promptToast && !promptToast.dataset.temporary) {
        promptToast.textContent = `[E] ${nearestInteract.label}`;
        promptToast.style.display = 'block';
      }
      this.activeContext = { type: nearestInteract.type, target: nearestInteract };
      return;
    }

    let nearestDead = null;
    let minDeadDist = 3.0;
    for (const t of this.targets) {
      if (!t.alive && t.mesh) {
        const d = playerPos.distanceTo(t.mesh.position);
        if (d < minDeadDist) {
          minDeadDist = d;
          nearestDead = t;
        }
      }
    }

    if (nearestDead) {
      if (btnContext) btnContext.classList.add('active-loot');
      if (iconEl) iconEl.textContent = '⚡';
      if (labelEl) labelEl.textContent = 'TALHAR';
      if (promptToast && !promptToast.dataset.temporary) {
        promptToast.textContent = '[E] TALHAR CADÁVER (+ESSÊNCIA)';
        promptToast.style.display = 'block';
      }
      this.activeContext = { type: 'execute', target: nearestDead };
      return;
    }

    if (btnContext) btnContext.classList.remove('active-loot');
    if (iconEl) iconEl.textContent = '⚡';
    if (labelEl) labelEl.textContent = 'AÇÃO';
    if (promptToast && !promptToast.dataset.temporary) {
      promptToast.style.display = 'none';
    }
    this.activeContext = null;
  }

  handleContextAction() {
    if (!this.activeContext) return;

    const ctxType = this.activeContext.type;
    const item = this.activeContext.target;

    // 1. Portais de Transição Casa <-> Rua
    if (ctxType === 'exit_to_street') {
      this.switchMap('sector_01_quarantine');
      return;
    }
    if (ctxType === 'extract_to_safehouse') {
      this.openExtractionReportModal();
      return;
    }

    // 2. Estações Interativas da Casa do Protagonista
    if (ctxType === 'stash_arsenal') {
      this.inventoryState.activeCategory = 'ALL';
      this.toggleTacticalInventory(true);
      return;
    }
    if (ctxType === 'butcher_bench') {
      this.openWorkbenchModal();
      return;
    }
    if (ctxType === 'rest_bed') {
      this.survival.targetBpm = 62;
      this.survival.bpm = 62;
      this.survival.panicTimer = 0;
      this.showContextPrompt('🛏️ PULSO ESTABILIZADO EM 62 BPM · PRONTO PARA INCURSÃO', 2200);
      return;
    }

    // 3. Containers de Saque na Rua (Sucata, Eletrônicos, Pólvora, Balística, Medicina)
    if (['ammo', 'body', 'medical', 'scrap', 'electronics', 'gunpowder'].includes(ctxType)) {
      item.looted = true;
      this.survival.lootedCount++;
      const mult = this.survival.scavengerMultiplier || 1;

      if (ctxType === 'scrap') {
        const amt = (3 + Math.floor(Math.random() * 2)) * mult;
        this.survival.scrapMetal += amt;
        this.addSomaticXP(25);
        this.showContextPrompt(`🔩 +${amt} SUCATA DE METAL COLETADA`, 2200);
      } else if (ctxType === 'electronics') {
        const amtE = (2 + Math.floor(Math.random() * 2)) * mult;
        const amtS = 2 * mult;
        this.survival.electronics += amtE;
        this.survival.scrapMetal += amtS;
        this.addSomaticXP(35);
        this.showContextPrompt(`🔌 +${amtE} ELETRÔNICOS & +${amtS} SUCATA OBTIDOS`, 2200);
      } else if (ctxType === 'gunpowder') {
        const amtG = (2 + Math.floor(Math.random() * 2)) * mult;
        this.survival.gunpowder += amtG;
        this.survival.reserveAmmo += 7;
        this.addSomaticXP(30);
        this.showContextPrompt(`💥 +${amtG} PÓLVORA & +7 BALAS 9mm COLETADAS`, 2200);
      } else if (ctxType === 'medical') {
        const amtB = 2 * mult;
        this.survival.bandages += amtB;
        this.survival.chemicalsMeds = (this.survival.chemicalsMeds || 0) + 2;
        this.survival.targetBpm = Math.max(68, this.survival.bpm - 25);
        this.addSomaticXP(25);
        this.showContextPrompt(`💉 +${amtB} BANDAGENS & MATERIAIS MÉDICOS`, 2200);
      } else if (ctxType === 'ammo') {
        const amtA = 14 * mult;
        this.survival.reserveAmmo += amtA;
        this.survival.gunpowder += 1;
        this.addSomaticXP(20);
        this.showContextPrompt(`📦 +${amtA} BALAS 9mm & +1 PÓLVORA`, 2200);
      } else if (ctxType === 'body') {
        this.survival.reserveAmmo += 7;
        this.survival.bandages += 1;
        this.survival.harvestedBones += 2;
        this.survival.harvestedFlesh += 1;
        this.addSomaticXP(30);
        this.showContextPrompt('💀 TALHO: +7 BALAS, +2 OSSOS, +1 CARNE', 2200);
      }

      this.survival.targetBpm = Math.max(68, this.survival.targetBpm - 8);
      this.savePersistentStash();
      this.updateInventoryUI();
      this.updateMaterialsUI();
      this.updateMissionTicker();
      return;
    }

    if (ctxType === 'execute') {
      this.executeNearestTarget();
      this.showContextPrompt('⚡ TALHO VISCERAL (+1 CARNE / +1 ESSÊNCIA)', 2000);
    }
  }

  showContextPrompt(msg, duration = 2000) {
    const promptToast = document.getElementById('contextPromptToast');
    if (!promptToast) return;
    promptToast.textContent = msg;
    promptToast.style.display = 'block';
    promptToast.dataset.temporary = 'true';
    if (this._promptTimeout) clearTimeout(this._promptTimeout);
    this._promptTimeout = setTimeout(() => {
      promptToast.dataset.temporary = '';
      if (!this.activeContext) promptToast.style.display = 'none';
    }, duration);
  }

  reloadWeapon() {
    const needed = this.survival.maxAmmo - this.survival.ammo;
    if (needed <= 0) return;
    if (this.survival.reserveAmmo <= 0) {
      this.showContextPrompt('SEM MUNIÇÃO RESERVA!', 1500);
      return;
    }
    const load = Math.min(needed, this.survival.reserveAmmo);
    this.survival.ammo += load;
    this.survival.reserveAmmo -= load;

    this.survival.targetNoiseRadius = Math.max(this.survival.targetNoiseRadius, 9.0);
    this.showContextPrompt(`🔄 RECARREGADO (${this.survival.ammo}/${this.survival.reserveAmmo})`, 1500);
    this.savePersistentStash();
    this.updateInventoryUI();
  }

  toggleFlashlight() {
    this.survival.flashlightOn = !this.survival.flashlightOn;
    if (this.player.flashlight) {
      this.player.flashlight.visible = this.survival.flashlightOn;
    }
    if (this.player.beamMesh) {
      this.player.beamMesh.visible = this.survival.flashlightOn;
    }
    this.showContextPrompt(this.survival.flashlightOn ? '🔦 LANTERNA ATIVADA' : '🌑 LANTERNA APAGADA', 1400);
    this.updateInventoryUI();
  }

  useBandage() {
    if (this.survival.bandages <= 0) {
      this.showContextPrompt('SEM BANDAGENS DISPONÍVEIS!', 1500);
      return;
    }
    this.survival.bandages--;
    this.survival.targetBpm = Math.max(65, this.survival.bpm - 30);
    this.showContextPrompt('🩹 CURATIVO APLICADO · SANGRIA CONTIDA', 2000);
    this.savePersistentStash();
    this.updateInventoryUI();
  }

  updateInventoryUI() {
    const ammoEl = document.getElementById('slotAmmoCount');
    if (ammoEl) {
      ammoEl.textContent = `${this.survival.ammo} / ${this.survival.reserveAmmo}`;
    }
    const bandageEl = document.getElementById('slotBandageCount');
    if (bandageEl) {
      bandageEl.textContent = `x${this.survival.bandages}`;
    }
    const flEl = document.getElementById('slotFlashlightStatus');
    if (flEl) {
      flEl.textContent = this.survival.flashlightOn ? 'ON' : 'OFF';
      flEl.style.color = this.survival.flashlightOn ? '#84cc16' : '#ef4444';
    }
    if (this.inventoryState.isOpen) {
      this.renderInventoryModal();
    }
  }

  // ================= 10.1 MODELOS DE INIMIGOS (CAVALEIRO NECRO & DR. PESTE) =================
  getDrPlagueTemplate() {
    if (this._drPlagueTemplate) return Promise.resolve(this._drPlagueTemplate);
    if (this._drPlagueLoadingPromise) return this._drPlagueLoadingPromise;
    this._drPlagueLoadingPromise = new Promise((resolve) => {
      if (typeof THREE === 'undefined' || typeof THREE.GLTFLoader === 'undefined') {
        resolve(null);
        return;
      }
      const loader = new THREE.GLTFLoader();
      const urls = [
        './assets/models/dr_plague.glb',
        '../dark/assets/models/dr_plague.glb',
        'apps/dark/assets/models/dr_plague.glb'
      ];
      const tryLoad = (idx) => {
        if (idx >= urls.length) { resolve(null); return; }
        loader.load(urls[idx], (gltf) => {
          const sc = gltf.scene || gltf.scenes[0];
          sc.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(sc);
          const size = box.getSize(new THREE.Vector3());
          const center = box.getCenter(new THREE.Vector3());
          let scaleFactor = 1.0;
          if (size.y > 10) scaleFactor = 0.01;
          else if (size.y > 0 && Math.abs(size.y - 1.82) > 0.3) scaleFactor = 1.82 / size.y;
          sc.scale.set(scaleFactor, scaleFactor, scaleFactor);
          sc.position.set(-center.x * scaleFactor, -box.min.y * scaleFactor, -center.z * scaleFactor);
          sc.traverse((c) => {
            if (c.isMesh) {
              c.castShadow = true;
              c.receiveShadow = true;
            }
          });
          const wrapper = new THREE.Group();
          wrapper.add(sc);
          wrapper.userData = { animations: gltf.animations || [] };
          this._drPlagueTemplate = wrapper;
          resolve(wrapper);
        }, undefined, () => tryLoad(idx + 1));
      };
      tryLoad(0);
    });
    return this._drPlagueLoadingPromise;
  }

  getCavaleiroNegroTemplate() {
    if (this._cavaleiroNegroTemplate) return Promise.resolve(this._cavaleiroNegroTemplate);
    if (this._cavaleiroLoadingPromise) return this._cavaleiroLoadingPromise;
    this._cavaleiroLoadingPromise = new Promise((resolve) => {
      if (typeof THREE === 'undefined' || typeof THREE.GLTFLoader === 'undefined') {
        resolve(null);
        return;
      }
      const loader = new THREE.GLTFLoader();
      const urls = [
        './assets/models/cavaleiro_negro.glb',
        '../dark/assets/models/cavaleiro_negro.glb',
        'apps/dark/assets/models/cavaleiro_negro.glb'
      ];
      const tryLoad = (idx) => {
        if (idx >= urls.length) { resolve(null); return; }
        loader.load(urls[idx], (gltf) => {
          const sc = gltf.scene || gltf.scenes[0];
          sc.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(sc);
          const size = box.getSize(new THREE.Vector3());
          const center = box.getCenter(new THREE.Vector3());
          let scaleFactor = 1.0;
          if (size.y > 10) scaleFactor = 0.01;
          else if (size.y > 0 && Math.abs(size.y - 1.85) > 0.4) scaleFactor = 1.85 / size.y;
          sc.scale.set(scaleFactor, scaleFactor, scaleFactor);
          sc.position.set(-center.x * scaleFactor, -box.min.y * scaleFactor, -center.z * scaleFactor);
          sc.traverse((c) => {
            if (c.isMesh) {
              c.castShadow = true;
              c.receiveShadow = true;
            }
          });
          const wrapper = new THREE.Group();
          wrapper.add(sc);
          wrapper.userData = { animations: gltf.animations || [] };
          this._cavaleiroNegroTemplate = wrapper;
          resolve(wrapper);
        }, undefined, () => tryLoad(idx + 1));
      };
      tryLoad(0);
    });
    return this._cavaleiroLoadingPromise;
  }

  spawnDynamicInfected(x, z, enemyType = 'cavaleiro', isRunner = false) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    this.sceneNodesGroup.add(group);

    const isPlague = enemyType === 'dr_peste' || enemyType === 'plague';
    const hpVal = isPlague ? (isRunner ? 6 : 10) : (isRunner ? 4 : 7);
    const speedVal = isPlague ? (isRunner ? 4.6 : 3.0) : (isRunner ? 4.2 : 2.6);
    const enemyName = isPlague 
      ? (isRunner ? '☣️ Dr. Peste Fanático' : '☣️ Dr. Peste Cirurgião do Vazio')
      : (isRunner ? '🗡️ Cavaleiro Necro Ágil' : '🛡️ Cavaleiro Necro Brutalista');

    const loaderPromise = isPlague ? this.getDrPlagueTemplate() : this.getCavaleiroNegroTemplate();

    loaderPromise.then((tmpl) => {
      if (tmpl) {
        const cloned = tmpl.clone(true);
        if (isRunner) {
          cloned.traverse((c) => {
            if (c.isMesh && c.material) {
              c.material = c.material.clone();
              c.material.color.setHex(isPlague ? 0x22c55e : 0xa82020);
            }
          });
          cloned.scale.multiplyScalar(0.94);
        }
        group.add(cloned);
      }
    });

    const targetObj = {
      mesh: group,
      hp: hpVal,
      maxHp: hpVal,
      alive: true,
      instanceId: `${isPlague ? 'dr_peste' : 'cavaleiro'}_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      modelId: isPlague ? 'dr_plague' : 'cavaleiro_negro',
      name: enemyName,
      enemyType: isPlague ? 'dr_peste' : 'cavaleiro',
      seen: true,
      state: 'PURSUIT',
      speed: speedVal,
      attackCooldown: 0,
      spawnPos: new THREE.Vector3(x, 0, z),
      investigatePos: this.player.position.clone(),
      runner: isRunner,
      mixer: null,
      actions: null,
      currentAnim: 'walk'
    };

    this.targets.push(targetObj);
    return targetObj;
  }

  triggerHordePanicSpawn() {
    if (this.currentMapId !== 'sector_01_quarantine') return;
    this.showContextPrompt('⚠️ TAQUICARDIA CRÍTICA! O RUÍDO CARDÍACO ATRAIU UMA HORDA!', 3500);
    this.addCameraShake(0.7);
    this.playHeartbeatFX();

    const spawnCount = 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < spawnCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 16.0 + Math.random() * 6.0;
      const sx = this.player.position.x + Math.sin(angle) * dist;
      const sz = this.player.position.z + Math.cos(angle) * dist;
      const isRunner = i === 0 || Math.random() < 0.45;
      const enemyType = Math.random() < 0.5 ? 'dr_peste' : 'cavaleiro';
      this.spawnDynamicInfected(sx, sz, enemyType, isRunner);
    }
  }

  // ================= 12. LOOP PRINCIPAL DE SIMULAÇÃO (60 FPS) =================
  animate() {
    requestAnimationFrame(() => this.animate());
    const delta = Math.min(this.clock.getDelta(), 0.1);

    let moveX = 0;
    let moveZ = 0;

    if (!this.inventoryState.isOpen && !this.isTransitioning) {
      if (this.keys.KeyW) moveZ -= 1;
      if (this.keys.KeyS) moveZ += 1;
      if (this.keys.KeyA) moveX -= 1;
      if (this.keys.KeyD) moveX += 1;

      if (this.joysticks.left.active) {
        moveX += this.joysticks.left.vector.x;
        moveZ += this.joysticks.left.vector.y;
      }
    }

    const inputLen = Math.hypot(moveX, moveZ);
    if (inputLen > 0) {
      const isRunning = this.keys.ShiftLeft || inputLen > 0.85;
      const curSpeed = isRunning ? this.player.speed * 1.55 : this.player.speed;
      const normX = (moveX / inputLen) * curSpeed * delta;
      const normZ = (moveZ / inputLen) * curSpeed * delta;

      const phi = this.cameraRig.phi;
      const sinPhi = Math.sin(phi);
      const cosPhi = Math.cos(phi);
      const worldStepX = normX * sinPhi + normZ * cosPhi;
      const worldStepZ = -normX * cosPhi + normZ * sinPhi;

      const targetX = this.player.position.x + worldStepX;
      const targetZ = this.player.position.z + worldStepZ;

      if (this.canMoveTo(targetX, targetZ, 0.45)) {
        this.player.position.x = targetX;
        this.player.position.z = targetZ;
      } else if (this.canMoveTo(targetX, this.player.position.z, 0.45)) {
        this.player.position.x = targetX;
      } else if (this.canMoveTo(this.player.position.x, targetZ, 0.45)) {
        this.player.position.z = targetZ;
      }

      if (!this.joysticks.right.active && !this.mouse.active && !this.combat.lockedTarget) {
        this.player.rotation = Math.atan2(worldStepX, worldStepZ);
      }

      this.survival.targetNoiseRadius = Math.max(this.survival.targetNoiseRadius, isRunning ? 5.5 : 2.5);
      if (this.currentMapId !== 'sector_00_safehouse') {
        this.survival.targetBpm = Math.min(160, this.survival.targetBpm + 0.3);
      }
    }

    // Pulso dos anéis das estações da Casa e do Portal de Extração
    const elapsed = this.clock.getElapsedTime();
    for (let i = 0; i < this.stationRings.length; i++) {
      const sr = this.stationRings[i];
      const sc = 1.0 + Math.sin(elapsed * 4.5 + i) * 0.08;
      sr.scale.set(sc, sc, 1);
    }

    this.updateCombatSystem(delta);

    if (this.player.mesh) {
      this.player.mesh.position.copy(this.player.position);
      this.player.mesh.rotation.y = this.player.rotation;
    }

    if (this.player.mixer) {
      this.player.mixer.update(delta);
      const isMoving = inputLen > 0;
      const targetAnim = isMoving ? 'walk' : 'idle';
      if (this.player.currentAction !== targetAnim && this.player.actions && this.player.actions[targetAnim]) {
        const cur = this.player.actions[this.player.currentAction];
        const next = this.player.actions[targetAnim];
        if (cur) cur.fadeOut(0.2);
        next.reset().fadeIn(0.2).play();
        this.player.currentAction = targetAnim;
      }
    }

    for (let i = 0; i < this.targets.length; i++) {
      const tgt = this.targets[i];
      if (tgt.mixer && tgt.alive) {
        tgt.mixer.update(delta);
      }
    }

    this.updateFogOfWar(delta);
    this.updateInfectedFSM(delta);
    this.checkContextInteractions();

    // Acalmar batimento cardíaco (State of Decay style: sem sprint, parado ou na escuridão)
    const calmRate = this.survival.cardiacCalmRate || 1.0;
    if (inputLen === 0) {
      if (this.currentMapId === 'sector_00_safehouse') {
        this.survival.targetBpm = Math.max(62, this.survival.targetBpm - delta * 12.0 * calmRate);
      } else {
        const flOff = !this.survival.flashlightOn;
        const decaySpeed = flOff ? 6.5 : 2.8;
        this.survival.targetBpm = Math.max(flOff ? 68 : 82, this.survival.targetBpm - delta * decaySpeed * calmRate);
      }
    }

    // Ruído acústico derivado diretamente do BPM cardíaco e estresse
    const cardiacNoise = Math.max(0, (this.survival.bpm - 72) / 80) * 12.0;
    const damp = this.survival.noiseDampening || 1.0;
    this.survival.targetNoiseRadius = Math.max(this.survival.targetNoiseRadius, cardiacNoise * damp);

    // Sistema de Alerta de Taquicardia e Horda por Pânico
    const panicPill = document.getElementById('pillPanicAlert');
    if (this.survival.bpm > 135 && this.currentMapId === 'sector_01_quarantine') {
      if (panicPill) panicPill.classList.add('panic-state');
      this.survival.panicTimer = (this.survival.panicTimer || 0) + delta;
      if (this.survival.panicTimer >= 5.0 && (this.survival.panicCooldown || 0) <= 0) {
        this.triggerHordePanicSpawn();
        this.survival.panicCooldown = 28.0;
        this.survival.panicTimer = 0;
      }
    } else {
      if (panicPill) panicPill.classList.remove('panic-state');
      this.survival.panicTimer = Math.max(0, (this.survival.panicTimer || 0) - delta * 2.0);
    }
    if ((this.survival.panicCooldown || 0) > 0) {
      this.survival.panicCooldown -= delta;
    }

    this.survival.noiseRadius += (this.survival.targetNoiseRadius - this.survival.noiseRadius) * (delta * 6);
    if (this.player.noiseRing) {
      const s = Math.max(0.2, this.survival.noiseRadius);
      this.player.noiseRing.scale.set(s, s, s);
      const isLoud = this.survival.noiseRadius > 8;
      this.player.noiseRing.material.color.setHex(isLoud ? 0xef4444 : 0xffffff);
      this.player.noiseRing.material.opacity = Math.min(0.65, 0.2 + (this.survival.noiseRadius / 30));
    }

    this.survival.bpm += (this.survival.targetBpm - this.survival.bpm) * (delta * 2);
    const bpmVal = document.getElementById('hudBpmValue');
    if (bpmVal) {
      bpmVal.textContent = Math.round(this.survival.bpm);
    }
    const vignette = document.getElementById('vignetteOverlay');
    if (vignette) {
      if (this.survival.bpm > 140) {
        vignette.classList.add('panic');
      } else {
        vignette.classList.remove('panic');
      }
    }

    this.updateCameraRig(delta, false);

    const noiseMeter = document.getElementById('noiseMeterVal');
    if (noiseMeter) {
      const pct = Math.min(100, Math.round((this.survival.noiseRadius / 24) * 100));
      noiseMeter.style.width = `${pct}%`;
      if (pct > 50) noiseMeter.classList.add('loud');
      else noiseMeter.classList.remove('loud');
    }

    for (let i = 0; i < this.dynamicLights.length; i++) {
      const dl = this.dynamicLights[i];
      if (dl.type === 'fire') {
        const f = Math.sin(elapsed * 14.0) * 0.35 + Math.sin(elapsed * 27.0) * 0.2;
        dl.light.intensity = dl.baseIntensity + f;
      } else if (dl.type === 'sodium') {
        const hum = Math.sin(elapsed * 30.0) * 0.12;
        const dip = (Math.random() < 0.02) ? -0.8 : 0;
        dl.light.intensity = Math.max(0.6, dl.baseIntensity + hum + dip);
      }
    }

    this.renderer.render(this.scene, this.camera);
  }
}

// Inicialização Canônica
if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', () => {
    window.darkEngine = new DarkEngine();
  });
} else {
  window.darkEngine = new DarkEngine();
}
