/**
 * 📜 VOID_OS · CHARACTER & MONSTER REGISTRY (FBX / GLB Modular Expansion Catalog)
 * Catálogo soberano de Arquétipos Heroicos, Planilha GURPS, Bestiário,
 * Árvore Hierárquica de Milestones (Pais & Filhos Ocultos) e Catálogo de Relíquias de Loot.
 * Padrão canônico desacoplado do BONE Forge / Godot 4 (CharacterBody3D).
 */

export const CharacterRegistry = {
  // ================= CATÁLOGO DE ARQUÉTIPOS HEROICOS =================
  heroes: {
    sobrevivente: {
      id: 'sobrevivente',
      nome: 'Sobrevivente do Vazio',
      titulo: 'Cativo dos Sepulcros · Nível 1',
      tier: 0,
      lore: 'Um renegado sem nome desperto na cripta gélida. Armado apenas com uma lâmina improvisada, deve saciar o Altar com sangue e atingir o limiar para consagrar sua linhagem heroica definitiva.',
      estilo: 'Corpo a Corpo Rústico',
      passiva: 'Instinto de Sobrevivência (Esquiva desesperada e recuperação contida no Altar)',
      specialSkillName: 'Investida Desesperada',
      specialSkillCost: 30,
      specialSkillDesc: 'Avanço com corte rápido que repele inimigos fracos.',
      modelPath: './assets/characters/models/tier2_ceifador_carnical.fbx',
      atlasPath: './assets/characters/textures/WBA_GradientAtlas_Halloween_v1.webp',
      scale: 0.032,
      rpgAttributes: {
        forca: 10,
        destreza: 10,
        vitalidade: 10,
        armadura: 0.05
      },
      stats: {
        hp: 100,
        maxHp: 100,
        damage: 28,
        attackRange: 2.95,
        attackRate: 0.80,
        speed: 0.052,
        vampirism: 0,
        critChance: 0.05,
        critMultiplier: 1.5,
        pickupRadius: 2.45
      },
      milestones: [
        {
          id: 'ms_sob_lamina',
          nome: '🗡️ I. Lâmina Forjada no Ódio',
          desc: 'Afia a lâmina rústica (+14 Dano base | Alcance ampliado para 3.3m).',
          isParent: true,
          reqFor: 10,
          reqDes: 10,
          reqVit: 10,
          cost: { carne: 3, ossos: 4, essencia: 8 },
          bonusScore: 80,
          unlocked: false,
          apply(runtime) {
            runtime.combatStats.damage += 14;
            runtime.combatStats.attackRange = 3.3;
          }
        },
        {
          id: 'ms_sob_banquete',
          nome: '🩸 II. Banquete Cru',
          desc: 'Devora resíduos viscerais (+35 HP Máximo e regenera +6 HP por abate).',
          parentId: 'ms_sob_lamina',
          reqFor: 10,
          reqDes: 10,
          reqVit: 11,
          cost: { carne: 5, ossos: 6, essencia: 12 },
          bonusScore: 100,
          unlocked: false,
          apply(runtime) {
            runtime.playerMaxHp += 35;
            runtime.playerHp = Math.min(runtime.playerMaxHp, runtime.playerHp + 35);
            runtime.combatStats.vampirism = Math.max(runtime.combatStats.vampirism, 6);
          }
        },
        {
          id: 'ms_sob_folego',
          nome: '🌪️ III. Fôlego do Abismo',
          desc: 'Move-se mais rápido (+25% velocidade) e atrai cadáveres de 4.8m.',
          parentId: 'ms_sob_lamina',
          reqFor: 10,
          reqDes: 12,
          reqVit: 10,
          cost: { carne: 6, ossos: 8, essencia: 18 },
          bonusScore: 120,
          unlocked: false,
          apply(runtime) {
            runtime.player.speed *= 1.25;
            runtime.combatStats.pickupRadius = 4.8;
          }
        },
        {
          id: 'ms_sob_fera',
          nome: '🐺 IV. Fúria do Encurralado (Oculto)',
          desc: 'Golpes criam arco de corte duplo (+20 Dano | Onda de choque carmesim).',
          parentId: 'ms_sob_banquete',
          reqFor: 12,
          reqDes: 11,
          reqVit: 12,
          isChildHidden: true,
          cost: { carne: 8, ossos: 12, essencia: 24 },
          bonusScore: 160,
          unlocked: false,
          apply(runtime) {
            runtime.combatStats.damage += 20;
            runtime.combatStats.strikeTier = 2;
          }
        },
        {
          id: 'ms_sob_imortalidade',
          nome: '❤️ V. Cálice da Alma Imortal (Lendário)',
          desc: 'Forja um receptáculo de alma profunda (+1 Vida Máxima e recupera 1 Alma).',
          parentId: 'ms_sob_fera',
          reqFor: 13,
          reqDes: 12,
          reqVit: 14,
          isChildHidden: false,
          cost: { carne: 16, ossos: 20, essencia: 32 },
          bonusScore: 300,
          unlocked: false,
          apply(runtime) {
            runtime.playerMaxLives = (runtime.playerMaxLives || 3) + 1;
            runtime.playerLives = Math.min(runtime.playerMaxLives, (runtime.playerLives || 3) + 1);
            runtime.updateCombatHUD();
            runtime.showWaveNotification('❤️ PACTO DOS CORAÇÕES: +1 VIDA MÁXIMA DESPERTADA!');
          }
        }
      ]
    },

    cavaleiro_negro: {
      id: 'cavaleiro_negro',
      nome: 'Cavaleiro Negro',
      titulo: 'Colosso da Bastilha Abissal',
      tier: 1,
      lore: 'Envolto em placas de ferro forjadas no fogo fátuo. Cada passo seu ecoa como uma condenação, esmagando hordas com ondas de choque sísmicas e inquebrantável resistência de armadura.',
      estilo: 'Colosso / Tank de Impacto Sísmico',
      passiva: 'Forja das Bastilhas: Armadura pesada nativa (35% mitigação). Refino no Altar extrai +50% de Ossos e concede barreira de pedra por 8s.',
      specialSkillName: 'Rodopio de Sangue',
      specialSkillCost: 35,
      specialSkillDesc: 'Giro de 360° com lâmina titânica que repele hordas em área com ondas de choque sísmicas.',
      modelPath: './assets/characters/models/cavaleiro_negro.glb',
      format: 'glb',
      atlasPath: './assets/characters/textures/WBA_GradientAtlas_Halloween_v1.webp',
      scale: 3.75,
      rpgAttributes: {
        forca: 15,
        destreza: 9,
        vitalidade: 16,
        armadura: 0.35
      },
      stats: {
        hp: 240,
        maxHp: 240,
        damage: 65,
        attackRange: 3.8,
        attackRate: 0.95,
        speed: 0.045,
        vampirism: 0,
        critChance: 0.08,
        critMultiplier: 1.6,
        pickupRadius: 3.2
      },
      milestones: [
        {
          id: 'ms_cn_bastilha',
          nome: '🛡️ I. Bastião de Placas Pesadas',
          desc: 'Reforça a couraça de ferro (+70 HP Máximo e eleva a mitigação de armadura para 45%).',
          isParent: true,
          reqFor: 14,
          reqDes: 8,
          reqVit: 15,
          cost: { carne: 6, ossos: 10, essencia: 16 },
          bonusScore: 100,
          unlocked: false,
          apply(runtime) {
            runtime.playerMaxHp += 70;
            runtime.playerHp += 70;
            runtime.damageReduction = Math.max(runtime.damageReduction, 0.45);
          }
        },
        {
          id: 'ms_cn_martelo',
          nome: '🔨 II. Impacto Sísmico Terrestre',
          desc: 'Golpes causam tremor sísmico ampliado (+25 Dano e stagger radial de 4.8m).',
          parentId: 'ms_cn_bastilha',
          reqFor: 16,
          reqDes: 9,
          reqVit: 15,
          cost: { carne: 8, ossos: 14, essencia: 24 },
          bonusScore: 130,
          unlocked: false,
          apply(runtime) {
            runtime.combatStats.damage += 25;
            runtime.combatStats.attackRange = 4.8;
          }
        },
        {
          id: 'ms_cn_vortice',
          nome: '🌪️ III. Vórtice do Abismo (Oculto)',
          desc: 'Rodopio de Sangue gasta menos Burst (-10 custo) e atordoa executores elites.',
          parentId: 'ms_cn_martelo',
          reqFor: 18,
          reqDes: 10,
          reqVit: 16,
          isChildHidden: true,
          cost: { carne: 10, ossos: 18, essencia: 32 },
          bonusScore: 170,
          unlocked: false,
          apply(runtime) {
            runtime.burstState.specialCost = Math.max(15, (runtime.burstState.specialCost || 35) - 10);
            runtime.combatStats.damage += 28;
          }
        },
        {
          id: 'ms_cn_aura',
          nome: '👑 IV. Presença Inabalável do Colosso (Oculto)',
          desc: 'Aura esmagadora que desacelera todos os monstros ao redor em 40% e drena ossos no choque.',
          parentId: 'ms_cn_vortice',
          reqFor: 20,
          reqDes: 10,
          reqVit: 18,
          isChildHidden: true,
          cost: { carne: 14, ossos: 24, essencia: 45 },
          bonusScore: 220,
          unlocked: false,
          apply(runtime) {
            runtime.hasAuraSlow = true;
          }
        },
        {
          id: 'ms_cav_imortalidade',
          nome: '❤️ V. Bastião das Almas Imortais (Lendário)',
          desc: 'Ancora a armadura na própria carne (+1 Vida Máxima e restaura 1 Alma).',
          parentId: 'ms_cn_aura',
          reqFor: 22,
          reqDes: 12,
          reqVit: 20,
          isChildHidden: false,
          cost: { carne: 16, ossos: 20, essencia: 32 },
          bonusScore: 300,
          unlocked: false,
          apply(runtime) {
            runtime.playerMaxLives = (runtime.playerMaxLives || 3) + 1;
            runtime.playerLives = Math.min(runtime.playerMaxLives, (runtime.playerLives || 3) + 1);
            runtime.updateCombatHUD();
            runtime.showWaveNotification('❤️ BASTIÃO IMORTAL: +1 VIDA MÁXIMA DESPERTADA!');
          }
        }
      ]
    },

    dr_peste: {
      id: 'dr_peste',
      nome: 'Doutor da Peste',
      titulo: 'Arquimago da Decomposição',
      tier: 1,
      lore: 'Mestre da alquimia necrótica. Manipula feixes elétricos de essência esmeralda à distância, drenando a vitalidade de seus inimigos enquanto o solo se dissolve em miasma.',
      estilo: 'Mago Arcano / Ataque Elétrico à Distância',
      passiva: 'Destilação de Miasma: Armadura mediana (15% mitigação). Refino extrai +75% de Essência Arcana e emite miasma tóxico que afasta monstros.',
      specialSkillName: 'Tempestade de Raios Arcanos',
      specialSkillCost: 30,
      specialSkillDesc: 'Desaba feixes de raios esmeraldas do céu que conectam múltiplos inimigos com estática destrutiva.',
      modelPath: './assets/characters/models/dr_plague.glb',
      format: 'glb',
      atlasPath: './assets/characters/textures/WBA_GradientAtlas_Halloween_v1.webp',
      scale: 3.20,
      rpgAttributes: {
        forca: 9,
        destreza: 14,
        vitalidade: 12,
        armadura: 0.15
      },
      stats: {
        hp: 140,
        maxHp: 140,
        damage: 48,
        attackRange: 5.2,
        attackRate: 0.65,
        speed: 0.050,
        vampirism: 12,
        critChance: 0.12,
        critMultiplier: 1.8,
        pickupRadius: 3.5
      },
      milestones: [
        {
          id: 'ms_dp_catalisador',
          nome: '🧪 I. Catalisador de Miasma',
          desc: 'Aumenta alcance dos raios para 6.2m e dano para 62.',
          isParent: true,
          reqFor: 8,
          reqDes: 13,
          reqVit: 11,
          cost: { carne: 5, ossos: 8, essencia: 18 },
          bonusScore: 100,
          unlocked: false,
          apply(runtime) {
            runtime.combatStats.damage = 62;
            runtime.combatStats.attackRange = 6.2;
          }
        },
        {
          id: 'ms_dp_vampirismo',
          nome: '🩸 II. Transfusão Cadavérica',
          desc: 'Vampirismo ampliado (+18 HP curados por monstro eletrocutado) e recarga de Burst.',
          parentId: 'ms_dp_catalisador',
          reqFor: 9,
          reqDes: 14,
          reqVit: 13,
          cost: { carne: 8, ossos: 12, essencia: 26 },
          bonusScore: 130,
          unlocked: false,
          apply(runtime) {
            runtime.combatStats.vampirism = 18;
            runtime.burstState.regenRate = (runtime.burstState.regenRate || 8.5) + 3.0;
          }
        },
        {
          id: 'ms_dp_cadeia',
          nome: '⚡ III. Relâmpago em Cadeia (Oculto)',
          desc: 'Raios arcanos ricocheteiam atingindo até 3 monstros adicionais simultaneamente.',
          parentId: 'ms_dp_vampirismo',
          reqFor: 9,
          reqDes: 16,
          reqVit: 14,
          isChildHidden: true,
          cost: { carne: 10, ossos: 16, essencia: 36 },
          bonusScore: 170,
          unlocked: false,
          apply(runtime) {
            runtime.chainLightningTargets = 4;
          }
        },
        {
          id: 'ms_dp_praga',
          nome: '☣️ IV. Praga Abissal (Oculto)',
          desc: 'Inimigos eletrocutados explodem em miasma que corrói 30% da armadura dos monstros próximos.',
          parentId: 'ms_dp_cadeia',
          reqFor: 10,
          reqDes: 18,
          reqVit: 15,
          isChildHidden: true,
          cost: { carne: 14, ossos: 22, essencia: 48 },
          bonusScore: 220,
          unlocked: false,
          apply(runtime) {
            runtime.poisonMiasmaExplosion = true;
          }
        },
        {
          id: 'ms_dp_imortalidade',
          nome: '❤️ V. Elixir da Vida Eterna (Lendário)',
          desc: 'Destila o sangue primordial (+1 Vida Máxima e recupera 1 Alma).',
          parentId: 'ms_dp_praga',
          reqFor: 12,
          reqDes: 20,
          reqVit: 18,
          isChildHidden: false,
          cost: { carne: 16, ossos: 20, essencia: 32 },
          bonusScore: 300,
          unlocked: false,
          apply(runtime) {
            runtime.playerMaxLives = (runtime.playerMaxLives || 3) + 1;
            runtime.playerLives = Math.min(runtime.playerMaxLives, (runtime.playerLives || 3) + 1);
            runtime.updateCombatHUD();
            runtime.showWaveNotification('❤️ ELIXIR ETERNO: +1 VIDA MÁXIMA DESPERTADA!');
          }
        }
      ]
    },

    profanador: {
      id: 'profanador',
      nome: 'Profanador',
      titulo: 'Carrasco Ágil dos Ossários',
      tier: 1,
      lore: 'Saqueador furtivo das catacumbas ancestrais. Move-se entre as dobras da realidade com o Dash de Hades, deixando clones de sombra e ceifando gargantas com cortes críticos fatais.',
      estilo: 'Ladrão de Tumbas / Agilidade & Crítico',
      passiva: 'Talho Frenético: Armadura leve (5% mitigação, foco em evasão). Refino instantâneo (0.8s) com 35% de chance de extrair carne sem gastar corpo.',
      specialSkillName: 'Dash Fantasmagórico de Hades',
      specialSkillCost: 25,
      specialSkillDesc: 'Avanço fulminante atravessando as fileiras inimigas com invulnerabilidade e cortes críticos.',
      modelPath: './assets/characters/models/profanador.glb',
      format: 'glb',
      atlasPath: './assets/characters/textures/WBA_GradientAtlas_Halloween_v1.webp',
      scale: 3.05,
      rpgAttributes: {
        forca: 11,
        destreza: 17,
        vitalidade: 11,
        armadura: 0.05
      },
      stats: {
        hp: 160,
        maxHp: 160,
        damage: 38,
        attackRange: 3.3,
        attackRate: 0.42,
        speed: 0.062,
        vampirism: 4,
        critChance: 0.35,
        critMultiplier: 2.5,
        pickupRadius: 6.5
      },
      milestones: [
        {
          id: 'ms_pro_gume',
          nome: '🗡️ I. Gume do Sepulcro',
          desc: 'Chance de Crítico elevada para 45% causando dano triplo (3.0x).',
          isParent: true,
          reqFor: 10,
          reqDes: 16,
          reqVit: 10,
          cost: { carne: 6, ossos: 8, essencia: 16 },
          bonusScore: 100,
          unlocked: false,
          apply(runtime) {
            runtime.combatStats.critChance = 0.45;
            runtime.combatStats.critMultiplier = 3.0;
          }
        },
        {
          id: 'ms_pro_passo',
          nome: '👻 II. Passo dos Espectros',
          desc: 'Dash consome menos Burst (-8 custo) e clones causam dano de corte com repelência.',
          parentId: 'ms_pro_gume',
          reqFor: 11,
          reqDes: 18,
          reqVit: 11,
          cost: { carne: 8, ossos: 12, essencia: 24 },
          bonusScore: 130,
          unlocked: false,
          apply(runtime) {
            runtime.burstState.specialCost = Math.max(12, (runtime.burstState.specialCost || 25) - 8);
            runtime.dashState.dealsDamage = true;
          }
        },
        {
          id: 'ms_pro_pilhagem',
          nome: '💰 III. Pilhagem Visceral (Oculto)',
          desc: 'Cadáveres atraídos a 8.5m e concedem +15 de Burst imediatamente ao serem colhidos.',
          parentId: 'ms_pro_passo',
          reqFor: 12,
          reqDes: 20,
          reqVit: 12,
          isChildHidden: true,
          cost: { carne: 10, ossos: 16, essencia: 34 },
          bonusScore: 170,
          unlocked: false,
          apply(runtime) {
            runtime.combatStats.pickupRadius = 8.5;
            runtime.cadaverBurstBonus = 15;
          }
        },
        {
          id: 'ms_pro_frenesi',
          nome: '🩸 IV. Frenesi do Carrasco (Oculto)',
          desc: 'Abates resetam instantaneamente a recarga do Dash e concedem +25% velocidade de movimento por 4s.',
          parentId: 'ms_pro_pilhagem',
          reqFor: 13,
          reqDes: 22,
          reqVit: 13,
          isChildHidden: true,
          cost: { carne: 12, ossos: 20, essencia: 46 },
          bonusScore: 220,
          unlocked: false,
          apply(runtime) {
            runtime.hasKillResetDash = true;
          }
        },
        {
          id: 'ms_pro_imortalidade',
          nome: '❤️ V. Pacto das Nove Almas (Lendário)',
          desc: 'Engana a foice da morte (+1 Vida Máxima e recupera 1 Alma).',
          parentId: 'ms_pro_frenesi',
          reqFor: 15,
          reqDes: 24,
          reqVit: 16,
          isChildHidden: false,
          cost: { carne: 16, ossos: 20, essencia: 32 },
          bonusScore: 300,
          unlocked: false,
          apply(runtime) {
            runtime.playerMaxLives = (runtime.playerMaxLives || 3) + 1;
            runtime.playerLives = Math.min(runtime.playerMaxLives, (runtime.playerLives || 3) + 1);
            runtime.updateCombatHUD();
            runtime.showWaveNotification('❤️ PACTO DAS NOVE ALMAS: +1 VIDA MÁXIMA DESPERTADA!');
          }
        }
      ]
    }
  },

  // ================= CATÁLOGO DE RELÍQUIAS DE LOOT ÉPICO =================
  gearLootCatalog: [
    {
      id: 'gear_armadura_gorgona',
      nome: 'Couraça de Ferro da Górgona',
      tipo: 'armor',
      raridade: 'raro',
      icone: '🛡️',
      desc: 'Forjada nas fundições de sangue dos titãs antigos.',
      bonusHp: 65,
      armaduraBonus: 0.15,
      forcaBonus: 3,
      destrezaBonus: -1,
      vitalidadeBonus: 2,
      lore: 'Placas maciças que suportam o esmagamento das maiores abominações.'
    },
    {
      id: 'gear_manto_coveiro',
      nome: 'Manto do Coveiro Arcano',
      tipo: 'armor',
      raridade: 'raro',
      icone: '🥻',
      desc: 'Tecido com fios de essência espectral do abismo.',
      bonusHp: 35,
      armaduraBonus: 0.08,
      destrezaBonus: 2,
      vitalidadeBonus: 3,
      burstRegenBonus: 3.0,
      lore: 'Carrega o sussurro dos espíritos que pereceram sem sepultura.'
    },
    {
      id: 'gear_veste_sombra',
      nome: 'Vestes da Sombra Fugaz',
      tipo: 'armor',
      raridade: 'raro',
      icone: '🥷',
      desc: 'Quase imperceptível ao toque, dobra o vento ao redor do carrasco.',
      bonusHp: 25,
      armaduraBonus: 0.04,
      destrezaBonus: 4,
      forcaBonus: 1,
      speedBonus: 0.03,
      lore: 'Permite deslizar entre golpes mortais antes que o ar se condense.'
    },
    {
      id: 'gear_machado_colosso',
      nome: 'Machado das Bastilhas Rachadas',
      tipo: 'weapon',
      raridade: 'epico',
      icone: '🪓',
      desc: 'Lâmina dupla esculpida em granito negro abissal.',
      bonusDmg: 24,
      forcaBonus: 4,
      destrezaBonus: -1,
      burstCostMod: -5,
      lore: 'Um único golpe faz o chão ceder sob o peso do ódio contido.'
    },
    {
      id: 'gear_cajado_fatuo',
      nome: 'Cajado de Miasma Esmeralda',
      tipo: 'weapon',
      raridade: 'epico',
      icone: '🪄',
      desc: 'Canalizador de relâmpagos arcanos corrompidos.',
      bonusDmg: 18,
      destrezaBonus: 3,
      vitalidadeBonus: 2,
      vampirismoBonus: 6,
      lore: 'A madeira petrificada verte orvalho de decomposição constante.'
    },
    {
      id: 'gear_adagas_sangrentas',
      nome: 'Presas Gêmeas do Saqueador',
      tipo: 'weapon',
      raridade: 'epico',
      icone: '🗡️',
      desc: 'Adagas curvadas afiadas em ossos de feras do Vazio.',
      bonusDmg: 15,
      destrezaBonus: 5,
      critChanceBonus: 0.15,
      speedBonus: 0.02,
      lore: 'Procuram as artérias dos alvos com apetite incontrolável.'
    }
  ],

  // ================= CATÁLOGO DE BESTIÁRIO =================
  monsters: {
    monstro_01: {
      id: 'monstro_01',
      name: 'Carniçal do Vazio',
      modelPath: './assets/characters/models/monstro_01.fbx',
      atlasPath: './assets/characters/textures/WBA_GradientAtlas_Halloween_v1.webp',
      scale: 0.022,
      eliteScale: 0.029,
      animations: {
        idle: './assets/characters/animations/anim_idle.fbx',
        walk: './assets/characters/animations/anim_walk.fbx',
        attack: './assets/characters/animations/anim_attack.fbx'
      }
    }
  }
};
