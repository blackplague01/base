/**
 * PROJECT GOVERNANCE MANAGER · A CERTIDÃO DE NASCIMENTO DO PROJETO (ESTILO PROJECT.GODOT)
 * Governa as diretrizes estruturais de cada jogo soberano ('necro', 'dungeon'),
 * incluindo cena principal (main_scene), tipo de divisão (atos vs estratos),
 * camadas de colisão física (Collision Layers Godot 4.3+) e métricas de grade 2:1.
 */

export const DEFAULT_PROJECTS_GOVERNANCE = {
  necro: {
    id: 'necro',
    nome: 'Necro Void · Colony & Necromancy Sim',
    versao: '3.1.0-sovereign',
    engine_governance: {
      engine_alvo: 'Godot 4.3+ / Three.js PBR',
      cena_principal: 'ato_1_floresta',
      tipo_divisao: 'atos',
      rotulo_divisao: 'ATO / BIOMA',
      grid_isometrica: {
        proporcao: '2:1',
        tile_dimensao_m: [2.0, 2.0],
        elevacao_padrao_m: 0.0
      },
      collision_layers: {
        1: 'Terreno_Natural',
        2: 'Estruturas_e_Muralhas',
        3: 'Recursos_Colheitaveis',
        4: 'Servos_e_Legiao',
        5: 'Santuarios_e_Altares'
      }
    },
    cenas_do_projeto: {
      ato_1_floresta: {
        id: 'ato_1_floresta',
        actKey: 'ATO_I',
        nome: '🌲 Ato I: Floresta Negra (23)',
        icone: '🌲',
        arquivo_mapa: 'apps/town-builder/js/data/maps/act_01_floresta.json',
        cena_godot: 'res://scenes/act_01_floresta.tscn',
        status: 'homologado'
      },
      ato_2_talho: {
        id: 'ato_2_talho',
        actKey: 'ATO_II',
        nome: '🩸 Ato II: Distrito do Talho (16)',
        icone: '🩸',
        arquivo_mapa: 'apps/town-builder/js/data/maps/act_02_talho.json',
        cena_godot: 'res://scenes/act_02_talho.tscn',
        status: 'homologado'
      },
      legiao_soberana: {
        id: 'legiao_soberana',
        actKey: 'LEGIAO',
        nome: '👥 Legião & Criaturas (3)',
        icone: '👥',
        arquivo_mapa: 'apps/town-builder/js/data/maps/legiao_showcase.json',
        cena_godot: 'res://scenes/legiao_showcase.tscn',
        status: 'homologado'
      }
    }
  },
  dungeon: {
    id: 'dungeon',
    nome: 'Gothic Dungeon Builder & Crawler',
    versao: '1.1.0-sovereign',
    engine_governance: {
      engine_alvo: 'Godot 4.3+ / Three.js PBR',
      cena_principal: 'estrato_1_cripta',
      tipo_divisao: 'estratos',
      rotulo_divisao: 'ESTRATO / CÂMARA',
      grid_isometrica: {
        proporcao: '2:1',
        tile_dimensao_m: [2.0, 2.0],
        elevacao_parede_m: 4.0
      },
      collision_layers: {
        1: 'Pisos_Alvenaria',
        2: 'Paredes_e_Arcos',
        3: 'Portas_e_Grelhas',
        4: 'Mobiliario_e_Sarcofagos',
        5: 'Inimigos_e_Armadilhas'
      }
    },
    cenas_do_projeto: {
      estrato_1_cripta: {
        id: 'estrato_1_cripta',
        actKey: 'ATO_II',
        nome: '🧱 Estrato I: Cripta dos Ossos (Main)',
        icone: '🧱',
        subpacks_filtro: ['INFRA', 'ADERECOS', 'CONQUISTA'],
        arquivo_mapa: 'apps/dungeon/data/maps/strata_01_crypt.json',
        cena_godot: 'res://scenes/strata_01_crypt.tscn',
        status: 'editavel'
      },
      estrato_2_abatedouro: {
        id: 'estrato_2_abatedouro',
        actKey: 'ATO_II',
        nome: '🩸 Estrato II: Abatedouro de Sangue',
        icone: '🩸',
        subpacks_filtro: ['CONQUISTA', 'ADERECOS'],
        arquivo_mapa: 'apps/dungeon/data/maps/strata_02_slaughter.json',
        cena_godot: 'res://scenes/strata_02_slaughter.tscn',
        status: 'editavel'
      }
    }
  },
  dark: {
    id: 'dark',
    nome: 'Cólera / Malice · Survival Horror Isométrico',
    versao: '0.1.0-alpha',
    engine_governance: {
      // Cliente final = Malice Runtime (Three.js). O Godot é o *padrão mental* (cena/nó/recurso), não o destino.
      engine_alvo: 'Malice Runtime (Three.js) · padrão de nós Godot',
      cena_principal: 'setor_01_quarentena',
      tipo_divisao: 'setores',
      rotulo_divisao: 'SETOR / ZONA',
      grid_isometrica: {
        proporcao: '2:1',
        tile_dimensao_m: [2.0, 2.0],
        elevacao_parede_m: 4.0,
        // Contrato BONE ↔ Malice: grelha 24x24 de células 2m centrada na origem (±24m).
        // snap_nodes=false → o BONE NÃO arrasta props para o centro da célula; só calcula gridCoords.
        grid_size: 24,
        tile_bone_m: 2.0,
        snap_nodes: false,
        terreno_padrao: 'asfalto'
      },
      collision_layers: {
        1: 'Asfalto_e_Calcadas',
        2: 'Paredes_Brutalistas',
        3: 'Barricadas_e_Tambores',
        4: 'Infectados_e_Alvos',
        5: 'Sobrevivente'
      }
    },
    cenas_do_projeto: {
      setor_00_casa: {
        id: 'setor_00_casa',
        actKey: 'SETOR_00',
        nome: '🏠 Mapa 00: Casa do Protagonista (Refúgio Modular)',
        icone: '🏠',
        subpacks_filtro: ['INFRA', 'ADERECOS', 'CONQUISTA', 'TERRENOS'],
        arquivo_mapa: 'apps/dark/data/maps/sector_00_safehouse.json',
        cena_godot: 'res://scenes/sector_00_safehouse.tscn',
        status: 'editavel'
      },
      setor_01_quarentena: {
        id: 'setor_01_quarentena',
        actKey: 'SETOR_01',
        nome: '🩸 Setor 01: Zona de Quarentena (Noir)',
        icone: '🩸',
        subpacks_filtro: ['INFRA', 'ADERECOS', 'CONQUISTA', 'LEGIAO', 'TERRENOS'],
        arquivo_mapa: 'apps/dark/data/maps/sector_01_quarantine.json',
        cena_godot: 'res://scenes/sector_01_quarantine.tscn',
        status: 'editavel'
      }
    }
  }
};

export class ProjectGovernanceManager {
  constructor() {
    this.currentProjectId = 'necro';
    this.currentSceneId = 'ato_1_floresta';
    this.projects = JSON.parse(JSON.stringify(DEFAULT_PROJECTS_GOVERNANCE));
    this.listeners = new Set();
  }

  /**
   * Sincroniza os dados de governança a partir do manifesto canônico carregado.
   * @param {Object} manifestJson
   */
  syncFromManifest(manifestJson) {
    if (!manifestJson || !manifestJson.jogos) return;
    for (const [gameId, gameObj] of Object.entries(manifestJson.jogos)) {
      if (!this.projects[gameId]) {
        this.projects[gameId] = {
          id: gameId,
          nome: gameObj.nome || gameId.toUpperCase(),
          versao: gameObj.versao || '1.0.0',
          engine_governance: gameObj.engine_governance || DEFAULT_PROJECTS_GOVERNANCE.necro.engine_governance,
          cenas_do_projeto: gameObj.cenas_do_projeto || {}
        };
      } else {
        if (gameObj.engine_governance) {
          this.projects[gameId].engine_governance = {
            ...this.projects[gameId].engine_governance,
            ...gameObj.engine_governance
          };
        }
        if (gameObj.cenas_do_projeto) {
          this.projects[gameId].cenas_do_projeto = {
            ...this.projects[gameId].cenas_do_projeto,
            ...gameObj.cenas_do_projeto
          };
        }
      }
    }
  }

  /**
   * Seleciona o projeto ativo ('necro' ou 'dungeon') e ajusta a cena principal.
   * @param {string} projectId
   */
  selectProject(projectId) {
    if (!this.projects[projectId]) {
      throw new Error(`[ProjectGovernance] Projeto desconhecido: ${projectId}`);
    }
    this.currentProjectId = projectId;
    const gov = this.projects[projectId].engine_governance;
    this.currentSceneId = gov.cena_principal || Object.keys(this.projects[projectId].cenas_do_projeto)[0];
    this._notify('project_changed', this.getActiveProjectDescriptor());
    return this.getActiveProjectDescriptor();
  }

  /**
   * Seleciona uma cena/estrato/ato dentro do projeto ativo.
   * @param {string} sceneId
   */
  selectScene(sceneId) {
    const proj = this.projects[this.currentProjectId];
    if (proj && proj.cenas_do_projeto && proj.cenas_do_projeto[sceneId]) {
      this.currentSceneId = sceneId;
      this._notify('scene_changed', this.getActiveSceneDescriptor());
    }
    return this.getActiveSceneDescriptor();
  }

  /**
   * Retorna o descritor completo do projeto ativo.
   */
  getActiveProjectDescriptor() {
    return this.projects[this.currentProjectId] || this.projects.necro;
  }

  /**
   * Retorna o descritor da cena/ato/estrato ativo.
   */
  getActiveSceneDescriptor() {
    const proj = this.getActiveProjectDescriptor();
    const scenes = proj.cenas_do_projeto || {};
    return scenes[this.currentSceneId] || Object.values(scenes)[0] || null;
  }

  /**
   * Lista todas as cenas/atos/estratos do projeto ativo para popular o seletor de UI.
   */
  listScenesForActiveProject() {
    const proj = this.getActiveProjectDescriptor();
    return Object.values(proj.cenas_do_projeto || {});
  }

  /**
   * Resolve a camada de colisão (Collision Layer Godot) para um bone/item.
   * @param {Object} item
   */
  resolveCollisionLayer(item) {
    const proj = this.getActiveProjectDescriptor();
    const layers = proj.engine_governance?.collision_layers || {};
    if (this.currentProjectId === 'dungeon') {
      const id = (item.modelId || item.name || '').toLowerCase();
      if (id.includes('piso') || id.includes('laje') || id.includes('degrau')) {
        return { layerId: 1, layerName: layers[1] || 'Pisos_Alvenaria' };
      }
      if (id.includes('parede') || id.includes('coluna') || id.includes('arco')) {
        return { layerId: 2, layerName: layers[2] || 'Paredes_e_Arcos' };
      }
      if (id.includes('porta') || id.includes('grade')) {
        return { layerId: 3, layerName: layers[3] || 'Portas_e_Grelhas' };
      }
      return { layerId: 4, layerName: layers[4] || 'Mobiliario_e_Sarcofagos' };
    } else {
      if (item.category === 'NATUREZA') {
        return { layerId: 3, layerName: layers[3] || 'Recursos_Colheitaveis' };
      }
      if (item.category === 'CRIATURAS') {
        return { layerId: 4, layerName: layers[4] || 'Servos_e_Legiao' };
      }
      return { layerId: 2, layerName: layers[2] || 'Estruturas_e_Muralhas' };
    }
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  _notify(event, payload) {
    for (const fn of this.listeners) {
      try {
        fn(event, payload);
      } catch (e) {
        console.error('[ProjectGovernance] Erro em listener:', e);
      }
    }
  }
}
