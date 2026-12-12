// =============================================================================
// 🩸 MALICE STUDIO · Audited Godot 4 Schemas, Presets & Campaign Defaults
// =============================================================================

export const SCHEMA_TYPES = {
  EnemyData: {
    enemy_id: 'StringName',
    enemy_name: 'String',
    archetype: 'int',
    variant: 'int',
    weight_kg: 'float',
    max_hp: 'float',
    speed: 'float',
    attack_damage: 'float',
    attack_range: 'float',
    attack_cooldown: 'float',
    sombrio_bpm_threshold: 'float',
    stealth_detection_radius: 'float',
    hearing_sensitivity: 'float',
    flashlight_detection_range: 'float',
    taquicardia_hearing_radius: 'float',
    allowed_animations: 'Array[String]'
  },
  DesgarradoData: {
    npc_id: 'StringName',
    display_name: 'String',
    visual_archetype: 'int',
    max_hp: 'float',
    walk_speed: 'float',
    flee_speed: 'float',
    panic_duration: 'float',
    panic_contagion_radius: 'float',
    max_stamina: 'float',
    is_invulnerable: 'bool',
    is_talkable: 'bool',
    speaker_name: 'String',
    narrative_flow_path: 'String',
    dialogue_lines: 'Array[String]',
    is_merchant: 'bool',
    trade_offered_item: 'ExtResource',
    trade_requested_item: 'ExtResource',
    allowed_animations: 'Array[String]'
  }
};

export const ENEMY_ARCHETYPE_PRESETS = {
  0: {
    weight_kg: 85.0,
    max_hp: 60.0,
    speed: 3.2,
    attack_damage: 20.0,
    attack_range: 1.8,
    attack_cooldown: 1.2,
    sombrio_bpm_threshold: 130.0,
    stealth_detection_radius: 3.5,
    hearing_sensitivity: 1.0,
    flashlight_detection_range: 22.0,
    taquicardia_hearing_radius: 28.0,
    allowed_animations: ['attack', 'death', 'idle', 'run', 'walk']
  },
  1: {
    weight_kg: 70.0,
    max_hp: 70.0,
    speed: 2.3,
    attack_damage: 25.0,
    attack_range: 1.6,
    attack_cooldown: 0.9,
    sombrio_bpm_threshold: 999.0,
    stealth_detection_radius: 4.6,
    hearing_sensitivity: 1.3,
    flashlight_detection_range: 24.0,
    taquicardia_hearing_radius: 20.0,
    allowed_animations: ['attack', 'death', 'idle', 'run', 'walk']
  }
};

export const NPC_ARCHETYPE_PRESETS = {
  1: {
    max_hp: 35.0,
    walk_speed: 1.35,
    flee_speed: 4.1,
    panic_duration: 7.5,
    panic_contagion_radius: 12.0,
    max_stamina: 100.0,
    is_invulnerable: false,
    is_talkable: false,
    is_merchant: true,
    allowed_animations: ['cansado', 'death', 'hit', 'idle', 'idle_nervous', 'run', 'scavenge', 'walk']
  },
  2: {
    max_hp: 120.0,
    walk_speed: 1.2,
    flee_speed: 3.8,
    panic_duration: 6.0,
    panic_contagion_radius: 10.0,
    max_stamina: 120.0,
    is_invulnerable: false,
    is_talkable: false,
    is_merchant: true,
    allowed_animations: ['cansado', 'death', 'hit', 'idle', 'idle_nervous', 'run', 'scavenge', 'walk']
  },
  3: {
    max_hp: 25.0,
    walk_speed: 1.1,
    flee_speed: 4.6,
    panic_duration: 9.0,
    panic_contagion_radius: 16.0,
    max_stamina: 80.0,
    is_invulnerable: false,
    is_talkable: false,
    is_merchant: true,
    allowed_animations: ['cansado', 'death', 'hit', 'idle', 'idle_nervous', 'run', 'scavenge', 'walk']
  },
  4: {
    max_hp: 100.0,
    walk_speed: 1.25,
    flee_speed: 3.6,
    panic_duration: 0.0,
    panic_contagion_radius: 0.0,
    max_stamina: 140.0,
    is_invulnerable: true,
    is_talkable: true,
    is_merchant: true,
    allowed_animations: ['death', 'hit', 'idle', 'idle_nervous', 'run', 'walk']
  }
};

export const DEFAULT_CAMPAIGN_TEMPLATE = {
  schemaVersion: '1.0.0',
  project: 'malice',
  storyFlagsCatalog: [
    'mote_ativo',
    'falou_homem_torre',
    'investigando_torre',
    'trocou_pessoa_torre_agua',
    'encontrou_pessoa_torre',
    'confianca_homem_torre',
    'homem_migrou_setor_2'
  ],
  parametricField: {
    paranoia: 0.35,
    escassez: 0.5,
    estranheza: 0.25,
    pressao_acustica: 0.4,
    profundidade_poco: 1
  },
  sectors: [
    {
      id: 'local_00_refugio',
      nome: 'Local 00 — Refúgio',
      scene: 'res://scenes/interiores/casa_refugio_interior.tscn'
    },
    {
      id: 'setor_01_cidade',
      nome: 'Setor 01 — Cidade Urbana',
      scene: 'res://scenes/setores/setor_01_cidade.tscn'
    },
    {
      id: 'setor_02_distrito',
      nome: 'Setor 02 — Distrito',
      scene: 'res://scenes/setores/setor_02_distrito.tscn'
    }
  ],
  events: [
    {
      id: 'evt_vigilia_torre',
      titulo: "Vigília na Torre d'Água",
      sector: 'setor_01_cidade',
      weight: 1.0,
      ephemeral: true,
      conditions: {
        requiresFlags: ['mote_ativo'],
        forbidsFlags: ['homem_migrou_setor_2'],
        minParanoia: 0.0,
        maxParanoia: 1.0,
        minEstranheza: 0.0,
        minProfundidade: 0
      },
      actors: ['homem_que_nao_dorme', 'pessoa_torre_agua'],
      effects: {
        herdBehavior: 'WATCH_DOOR',
        atmospherePreset: 'sodio_denso',
        grantFlagOnComplete: 'encontrou_pessoa_torre'
      }
    }
  ]
};

export function resolveActorModelPath(kind, fields = {}) {
  if (kind === 'enemy') {
    const id = String(fields.enemy_id || '').toLowerCase();
    const arch = Number(fields.archetype);
    if (id === 'enemy_emboscador' || arch === 1) {
      return 'assets/characters/emboscador.glb';
    }
    return 'assets/characters/sombrio.glb';
  }

  const visualArch = Number(fields.visual_archetype);
  switch (visualArch) {
    case 1:
      return 'assets/characters/desgarrado_errante.glb';
    case 2:
      return 'assets/characters/desgarrado_coletor.glb';
    case 3:
      return 'assets/characters/desgarrado_acuado.glb';
    case 4:
      return 'assets/characters/desgarrado_coletor.glb';
    default:
      return 'assets/characters/desgarrado_errante.glb';
  }
}
