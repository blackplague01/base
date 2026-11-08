/**
 * VOID MANIFEST SERVICE · O ARQUITETO DO VAZIO
 * Serviço Soberano de Leitura, Indexação e Governança do Manifesto Canônico (manifesto_necro_void.json).
 * Fornece metadados unificados para Town-Builder e FBX-Forge:
 * - Footprint de estruturas na grade (1x1, 2x1, 2x2, 3x3, 4x4)
 * - Criticidade de assets (vital, conquista, recurso, cosmetico)
 * - Cotas de bioma e objetivos de saga
 * - Resolução ontológica data-driven de Slots Funcionais (hasRole, isStorageFor, getHousingSlots)
 * - Resolução graciosa de assets com fallback rúnico
 */

class VoidManifestService {
  constructor() {
    this.manifest = null;
    this.isLoaded = false;
    this.currentGame = 'necro';
    this.modelsById = new Map();
    this.slotsById = new Map();
    this.footprintsCache = new Map();
  }

  /**
   * Retorna os nomes dos jogos registrados no manifesto
   */
  listGames() {
    if (this.manifest && this.manifest.jogos) {
      return Object.keys(this.manifest.jogos);
    }
    return ['necro'];
  }

  /**
   * Alterna a instância do jogo ativo (ex: 'necro', 'dungeon') e reindexa
   */
  selectGame(gameId) {
    if (!gameId) return this.getGameManifest();
    this.currentGame = gameId;
    if (this.manifest) {
      this._indexManifest();
    }
    return this.getGameManifest();
  }

  /**
   * Obtém os metadados brutos do jogo ativo
   */
  getGameManifest(gameId = this.currentGame) {
    if (!this.manifest) return null;
    if (this.manifest.jogos && this.manifest.jogos[gameId]) {
      return this.manifest.jogos[gameId];
    }
    return this.manifest;
  }

  /**
   * Obtém a ficha canônica de Bone estruturada de uma peça
   */
  getBone(modelId) {
    const meta = this.getModelMeta(modelId);
    if (!meta) return null;
    return meta.bone || null;
  }

  /**
   * Inicializa o serviço carregando o manifesto canônico
   */
  async init(forceReload = false) {
    if (!forceReload && this.isLoaded && this.manifest) return this.manifest;

    const candidateUrls = [
      './js/data/manifesto_necro_void.json',
      '/apps/town-builder/js/data/manifesto_necro_void.json',
      '../town-builder/js/data/manifesto_necro_void.json'
    ];

    for (const url of candidateUrls) {
      try {
        // Sempre cache-bust o manifesto: dados canônicos devem estar frescos em cada sessão
        const fetchUrl = `${url}?t=${Date.now()}`;
        const resp = await fetch(fetchUrl, { cache: 'no-store' });
        if (resp.ok) {
          const json = await resp.json();
          if (json && json.biomas_e_atos) {
            this.manifest = json;
            this._indexManifest();
            this.isLoaded = true;
            console.log(`[VoidManifestService] Manifesto canônico consagrado via: ${url}`);
            const gate = this.auditActGatekeeper('ato_1');
            console.log(`[Gatekeeper Pré-Voo] Ato I homologado: ${gate.totalSlots}/${gate.totalEsperado} Slots Funcionais ativos.`);
            return this.manifest;
          }
        }
      } catch (e) {
        // tenta próxima url
      }
    }

    console.warn('[VoidManifestService] Não foi possível carregar manifesto via fetch. Usando índice padrão.');
    this._useFallbackIndex();
    const gate = this.auditActGatekeeper('ato_1');
    console.log(`[Gatekeeper Pré-Voo] Ato I homologado via fallback: ${gate.totalSlots}/${gate.totalEsperado} Slots Funcionais ativos.`);
    return this.manifest;
  }

  _indexManifest() {
    this.modelsById.clear();
    this.slotsById.clear();
    this.footprintsCache.clear();

    const gameData = (this.manifest.jogos && this.manifest.jogos[this.currentGame]) 
      ? this.manifest.jogos[this.currentGame] 
      : this.manifest;

    const biomas = gameData.biomas_e_atos || {};
    for (const [actKey, bioma] of Object.entries(biomas)) {
      const subpacks = bioma.subpacks || {};
      for (const [subpackName, items] of Object.entries(subpacks)) {
        if (!Array.isArray(items)) continue;
        for (const item of items) {
          const rawId = item.id.toLowerCase();
          const data = {
            ...item,
            actKey,
            subpack: subpackName,
            biomeId: bioma.id,
            biomeName: bioma.nome
          };
          this.modelsById.set(rawId, data);
          if (item.slot_id) {
            this.slotsById.set(item.slot_id.toUpperCase(), data);
          }

          // Indexa footprint (suporta tanto 'x' ascii quanto '×' unicode de multiplicação)
          const fp = item.bone?.footprint || item.footprint || '1x1';
          const [w, h] = fp.toLowerCase().replace(/×/g, 'x').split('x').map(n => parseInt(n, 10) || 1);
          this.footprintsCache.set(rawId, { w: w || 1, h: h || 1, raw: fp });
        }
      }
    }

    // Criaturas Soberanas
    const criaturas = gameData.triade_criaturas_soberanas || [];
    for (const cria of criaturas) {
      const rawId = cria.id.toLowerCase();
      const data = {
        ...cria,
        actKey: 'LEGIAO',
        subpack: 'LEGIAO'
      };
      this.modelsById.set(rawId, data);
      if (cria.slot_id) {
        this.slotsById.set(cria.slot_id.toUpperCase(), data);
      }
      this.footprintsCache.set(rawId, { w: 1, h: 1, raw: '1x1' });
    }
  }

  _useFallbackIndex() {
    this.modelsById.clear();
    this.slotsById.clear();
    this.footprintsCache.clear();

    // Matriz Canônica dos 23 Slots do Ato 1 com suporte ontológico pleno
    const ato1Slots = {
      arvore_floresta_01: {
        slot_id: 'ATO1_NAT_01',
        papel: 'recurso_madeira',
        role: 'recurso_madeira',
        tags: ['natureza', 'recurso', 'madeira', 'arvore_ancestral'],
        capacidade: { cargas: 5, rendimento: 3, madeira: 3 },
        conquista_vinculada: null,
        w: 4, h: 4, raw: '4x4', criticidade: 'recurso'
      },
      arvore_floresta_02: {
        slot_id: 'ATO1_NAT_02',
        papel: 'recurso_madeira',
        role: 'recurso_madeira',
        tags: ['natureza', 'recurso', 'madeira', 'arvore_centenaria'],
        capacidade: { cargas: 4, rendimento: 3, madeira: 3 },
        conquista_vinculada: null,
        w: 4, h: 4, raw: '4x4', criticidade: 'recurso'
      },
      arvore_floresta_04: {
        slot_id: 'ATO1_NAT_03',
        papel: 'recurso_madeira',
        role: 'recurso_madeira',
        tags: ['natureza', 'recurso', 'madeira', 'pinheiro'],
        capacidade: { cargas: 3, rendimento: 2, madeira: 2 },
        conquista_vinculada: null,
        w: 2, h: 2, raw: '2x2', criticidade: 'recurso'
      },
      arvore_floresta_06: {
        slot_id: 'ATO1_NAT_04',
        papel: 'recurso_madeira',
        role: 'recurso_madeira',
        tags: ['natureza', 'recurso', 'madeira', 'carvalho'],
        capacidade: { cargas: 2, rendimento: 2, madeira: 2 },
        conquista_vinculada: null,
        w: 2, h: 2, raw: '2x2', criticidade: 'recurso'
      },
      arvore_floresta_08: {
        slot_id: 'ATO1_NAT_05',
        papel: 'recurso_madeira',
        role: 'recurso_madeira',
        tags: ['natureza', 'recurso', 'madeira', 'tronco'],
        capacidade: { cargas: 2, rendimento: 1, madeira: 1 },
        conquista_vinculada: null,
        w: 1, h: 1, raw: '1x1', criticidade: 'recurso'
      },
      arvore_floresta_10: {
        slot_id: 'ATO1_NAT_06',
        papel: 'recurso_madeira',
        role: 'recurso_madeira',
        tags: ['natureza', 'recurso', 'madeira', 'galho'],
        capacidade: { cargas: 1, rendimento: 1, madeira: 1 },
        conquista_vinculada: null,
        w: 1, h: 1, raw: '1x1', criticidade: 'recurso'
      },
      cabana_pioneira_floresta: {
        slot_id: 'ATO1_INF_01',
        papel: 'moradia_basica',
        role: 'moradia_basica',
        tags: ['infra', 'moradia', 'habitacao'],
        capacidade: { vagas: 3, colonos: 3 },
        conquista_vinculada: 'arch_first_shelter',
        w: 2, h: 2, raw: '2x2', criticidade: 'vital'
      },
      casa_enxaimel_floresta: {
        slot_id: 'ATO1_INF_02',
        papel: 'moradia_expandida',
        role: 'moradia_expandida',
        tags: ['infra', 'moradia', 'habitacao'],
        capacidade: { vagas: 6, colonos: 6 },
        conquista_vinculada: 'legion_expansion',
        w: 2, h: 2, raw: '2x2', criticidade: 'vital'
      },
      celeiro_graos_floresta: {
        slot_id: 'ATO1_INF_03',
        papel: 'deposito_despojos',
        role: 'deposito_despojos',
        tags: ['armazenamento', 'despojos', 'materia', 'estoque'],
        capacidade: { madeira: 350, carneOssos: 200, cadaveres: 10 },
        conquista_vinculada: 'arch_stockpile_order',
        w: 2, h: 2, raw: '2x2', criticidade: 'vital'
      },
      sawmill: {
        slot_id: 'ATO1_INF_04',
        papel: 'refino_madeira',
        role: 'refino_madeira',
        tags: ['infra', 'refino', 'producao', 'madeira'],
        capacidade: { conversao: 1.15 },
        conquista_vinculada: 'reap_dark_steel',
        w: 3, h: 3, raw: '3x3', criticidade: 'vital'
      },
      torre_vigia_floresta: {
        slot_id: 'ATO1_INF_05',
        papel: 'sentinela_vigia',
        role: 'sentinela_vigia',
        tags: ['infra', 'sentinela', 'vigia', 'visao'],
        capacidade: { raioVisao: 4, dissipaMedo: true },
        conquista_vinculada: 'void_first_bell',
        w: 2, h: 2, raw: '2x2', criticidade: 'conquista'
      },
      fence_gate: {
        slot_id: 'ATO1_INF_06',
        papel: 'perimetro_muralha',
        role: 'perimetro_muralha',
        tags: ['infra', 'defesa', 'muralha', 'bloqueio'],
        capacidade: { bloqueio: true, defesa: 10 },
        conquista_vinculada: 'arch_fortress_rise',
        w: 1, h: 1, raw: '1x1', criticidade: 'vital'
      },
      post_lantern: {
        slot_id: 'ATO1_ADR_01',
        papel: 'ponto_iluminacao',
        role: 'ponto_iluminacao',
        tags: ['aderecos', 'luz', 'iluminacao'],
        capacidade: { raioLuz: 2, dissipaPavor: true },
        conquista_vinculada: null,
        w: 1, h: 1, raw: '1x1', criticidade: 'cosmetico'
      },
      bench: {
        slot_id: 'ATO1_ADR_02',
        papel: 'ponto_descanso',
        role: 'ponto_descanso',
        tags: ['aderecos', 'descanso', 'estamina'],
        capacidade: { recuperacaoEstamina: 1.2 },
        conquista_vinculada: null,
        w: 1, h: 1, raw: '1x1', criticidade: 'cosmetico'
      },
      pumpkin_orange_jackolantern: {
        slot_id: 'ATO1_ADR_03',
        papel: 'marcador_ritual',
        role: 'marcador_ritual',
        tags: ['aderecos', 'ritual', 'buff'],
        capacidade: { buffMoral: 0.05 },
        conquista_vinculada: null,
        w: 1, h: 1, raw: '1x1', criticidade: 'cosmetico'
      },
      rocks_deco: {
        slot_id: 'ATO1_ADR_04',
        papel: 'obstrucao_mineral',
        role: 'obstrucao_mineral',
        tags: ['aderecos', 'mineral', 'obstrucao'],
        capacidade: { intransponivel: true },
        conquista_vinculada: null,
        w: 1, h: 1, raw: '1x1', criticidade: 'cosmetico'
      },
      stump: {
        slot_id: 'ATO1_ADR_05',
        papel: 'residuo_toco',
        role: 'residuo_toco',
        tags: ['aderecos', 'toco', 'residuo'],
        capacidade: { cargas: 1, rendimento: 1, madeira: 1 },
        conquista_vinculada: null,
        w: 1, h: 1, raw: '1x1', criticidade: 'cosmetico'
      },
      flowers: {
        slot_id: 'ATO1_ADR_06',
        papel: 'flora_alivio',
        role: 'flora_alivio',
        tags: ['aderecos', 'flora', 'alivio'],
        capacidade: { reducaoSedeAlmas: 0.02 },
        conquista_vinculada: null,
        w: 1, h: 1, raw: '1x1', criticidade: 'cosmetico'
      },
      sanctuary: {
        slot_id: 'ATO1_MAG_01',
        papel: 'santuario_almas',
        role: 'santuario_almas',
        tags: ['conquista', 'santuario', 'magia', 'almas'],
        capacidade: { marcoConsagracao: true },
        conquista_vinculada: 'arch_necropolis',
        w: 3, h: 3, raw: '3x3', criticidade: 'conquista'
      },
      piso_tabuas_floresta: {
        slot_id: 'ATO1_VIA_01',
        papel: 'piso_tabuas',
        role: 'piso_tabuas',
        tags: ['terrenos', 'vias', 'piso'],
        capacidade: { bonusVelocidade: 0.30 },
        conquista_vinculada: null,
        w: 1, h: 1, raw: '1x1', criticidade: 'cosmetico'
      },
      path_a: {
        slot_id: 'ATO1_VIA_02',
        papel: 'trilha_batida',
        role: 'trilha_batida',
        tags: ['terrenos', 'vias', 'trilha'],
        capacidade: { bonusVelocidade: 0.15 },
        conquista_vinculada: null,
        w: 1, h: 1, raw: '1x1', criticidade: 'cosmetico'
      },
      tier1_cria_cadaverica: {
        slot_id: 'ATO1_LEG_01',
        papel: 'coletor_lenhador',
        role: 'coletor_lenhador',
        tags: ['legiao', 'servo', 'coletor', 'construtor'],
        capacidade: { coleta: 'madeira', construcao: true },
        conquista_vinculada: 'legion_initiate',
        w: 1, h: 1, raw: '1x1', criticidade: 'vital'
      },
      tier1_arrastador_mordecai: {
        slot_id: 'ATO1_LEG_02',
        papel: 'arrastador_corpos',
        role: 'arrastador_corpos',
        tags: ['legiao', 'servo', 'arrastador', 'despojos'],
        capacidade: { transporteCadaveres: true, capacidadeCarga: 1 },
        conquista_vinculada: 'reap_first_corpse',
        w: 1, h: 1, raw: '1x1', criticidade: 'vital'
      },

      // Entidades Legadas e Atos Posteriores
      poi_nucleo_senhorial_era1_nv1: { w: 4, h: 4, raw: '4x4', criticidade: 'vital', papel: 'nucleo_senhorial', role: 'nucleo_senhorial' },
      poi_nucleo_senhorial_era1_nv2: { w: 4, h: 4, raw: '4x4', criticidade: 'vital', papel: 'nucleo_senhorial', role: 'nucleo_senhorial' },
      poi_nucleo_senhorial_era1_nv3: { w: 4, h: 4, raw: '4x4', criticidade: 'vital', papel: 'nucleo_senhorial', role: 'nucleo_senhorial' },
      poi_trono_cidadela_abissal_era2_nv1: { w: 4, h: 4, raw: '4x4', criticidade: 'vital', papel: 'nucleo_senhorial', role: 'nucleo_senhorial' },
      nexus: { w: 3, h: 3, raw: '3x3', criticidade: 'vital', papel: 'santuario_almas', role: 'santuario_almas' },
      poi_nexus_primordial_era2_nv1: { w: 3, h: 3, raw: '3x3', criticidade: 'vital', papel: 'santuario_almas', role: 'santuario_almas' },
      blacksmith: { w: 3, h: 3, raw: '3x3', criticidade: 'vital', papel: 'forja_metais', role: 'forja_metais' },
      butcher_table: { w: 3, h: 3, raw: '3x3', criticidade: 'vital', papel: 'talho', role: 'talho' },
      graveyard: { w: 3, h: 3, raw: '3x3', criticidade: 'conquista', papel: 'cemiterio', role: 'cemiterio' },
      void_gate: { w: 3, h: 3, raw: '3x3', criticidade: 'conquista', papel: 'portal_vazio', role: 'portal_vazio' },
      shack: { w: 2, h: 2, raw: '2x2', criticidade: 'vital', papel: 'moradia_basica', role: 'moradia_basica', capacidade: { vagas: 3 } },
      cottage: { w: 2, h: 2, raw: '2x2', criticidade: 'vital', papel: 'moradia_expandida', role: 'moradia_expandida', capacidade: { vagas: 3 } },
      stockpile: { w: 2, h: 2, raw: '2x2', criticidade: 'vital', papel: 'deposito_despojos', role: 'deposito_despojos', capacidade: { madeira: 350, carneOssos: 200, cadaveres: 10 } },
      granary: { w: 2, h: 2, raw: '2x2', criticidade: 'vital', papel: 'deposito_despojos', role: 'deposito_despojos', capacidade: { madeira: 350, carneOssos: 200, cadaveres: 10 } },
      tower: { w: 2, h: 2, raw: '2x2', criticidade: 'vital', papel: 'sentinela_vigia', role: 'sentinela_vigia' },
      militar_caserna_legiao_era1_nv1: { w: 2, h: 2, raw: '2x2', criticidade: 'vital', papel: 'caserna_militar', role: 'caserna_militar' },
      comercio_bazar_escombros_era1_nv1: { w: 2, h: 2, raw: '2x2', criticidade: 'vital', papel: 'bazar_comercio', role: 'bazar_comercio' },
      worship_totem: { w: 1, h: 1, raw: '1x1', criticidade: 'conquista', papel: 'totem_devocao', role: 'totem_devocao' },
      temple: { w: 3, h: 3, raw: '3x3', criticidade: 'vital', papel: 'templo', role: 'templo' },
      soul_well: { w: 2, h: 2, raw: '2x2', criticidade: 'vital', papel: 'poco_almas', role: 'poco_almas' },
      servical: { w: 1, h: 1, raw: '1x1', criticidade: 'vital', papel: 'coletor_lenhador', role: 'coletor_lenhador' },
      arrastador: { w: 1, h: 1, raw: '1x1', criticidade: 'vital', papel: 'arrastador_corpos', role: 'arrastador_corpos' },
      esfolador: { w: 1, h: 1, raw: '1x1', criticidade: 'vital', papel: 'talho_esfolador', role: 'talho_esfolador' },
      ascenso: { w: 1, h: 1, raw: '1x1', criticidade: 'vital', papel: 'ascenso_guardiao', role: 'ascenso_guardiao' }
    };

    for (const [id, meta] of Object.entries(ato1Slots)) {
      this.footprintsCache.set(id, { w: meta.w, h: meta.h, raw: meta.raw });
      const entry = { id, actKey: 'ato_1', ...meta };
      this.modelsById.set(id, entry);
      if (meta.slot_id) {
        this.slotsById.set(meta.slot_id.toUpperCase(), entry);
      }
    }
    this.isLoaded = true;
  }

  /**
   * Retorna as dimensões de pegada (footprint) de uma estrutura na grade
   */
  getFootprint(modelId) {
    if (!modelId) return { w: 1, h: 1, raw: '1x1' };
    const cleanId = String(modelId).replace(/\.[^/.]+$/, '').toLowerCase();
    const cached = this.footprintsCache.get(cleanId);
    if (cached) return cached;

    // Resolução por Sufixo Numérico Canônico de Footprint (_4x4, _3x3, _2x2, _1x1)
    if (cleanId.includes('_4x4')) {
      const fp = { w: 4, h: 4, raw: '4x4' };
      this.footprintsCache.set(cleanId, fp);
      return fp;
    }
    if (cleanId.includes('_3x3')) {
      const fp = { w: 3, h: 3, raw: '3x3' };
      this.footprintsCache.set(cleanId, fp);
      return fp;
    }
    if (cleanId.includes('_2x2')) {
      const fp = { w: 2, h: 2, raw: '2x2' };
      this.footprintsCache.set(cleanId, fp);
      return fp;
    }

    // Resolução direta para as 6 Árvores Soberanas da Floresta
    if (cleanId === 'arvore_floresta_01' || cleanId === 'arvore_floresta_02') {
      const fp = { w: 4, h: 4, raw: '4x4' };
      this.footprintsCache.set(cleanId, fp);
      return fp;
    }
    if (cleanId === 'arvore_floresta_04' || cleanId === 'arvore_floresta_06') {
      const fp = { w: 2, h: 2, raw: '2x2' };
      this.footprintsCache.set(cleanId, fp);
      return fp;
    }
    if (cleanId === 'arvore_floresta_08' || cleanId === 'arvore_floresta_10') {
      const fp = { w: 1, h: 1, raw: '1x1' };
      this.footprintsCache.set(cleanId, fp);
      return fp;
    }

    // Resolução direta para Núcleos Senhoriais 4x4
    if (cleanId.startsWith('poi_nucleo_') || cleanId.startsWith('poi_trono_')) {
      const fp = { w: 4, h: 4, raw: '4x4' };
      this.footprintsCache.set(cleanId, fp);
      return fp;
    }

    // Resolução direta para Oficinas de Produção e Monumentos 3x3
    if (
      cleanId === 'blacksmith' ||
      cleanId === 'butcher_table' ||
      cleanId === 'graveyard' ||
      cleanId === 'void_gate' ||
      cleanId === 'nexus' ||
      cleanId.startsWith('poi_nexus_')
    ) {
      const fp = { w: 3, h: 3, raw: '3x3' };
      this.footprintsCache.set(cleanId, fp);
      return fp;
    }

    // Resolução direta para Habitações e Infraestruturas 2x2 do Ato I
    if (
      cleanId === 'shack' ||
      cleanId === 'cottage' ||
      cleanId === 'cabana_pioneira_floresta' ||
      cleanId.startsWith('cabana_') ||
      cleanId === 'casa_enxaimel_floresta' ||
      cleanId.startsWith('casa_') ||
      cleanId === 'celeiro_graos_floresta' ||
      cleanId.startsWith('celeiro_') ||
      cleanId === 'sawmill' ||
      cleanId === 'torre_vigia_floresta' ||
      cleanId === 'tower' ||
      cleanId.startsWith('torre_') ||
      cleanId === 'sanctuary' ||
      cleanId === 'granary' ||
      cleanId === 'stockpile' ||
      cleanId.startsWith('infra_cela_') ||
      cleanId === 'militar_caserna_legiao_era1_nv1' ||
      cleanId === 'comercio_bazar_escombros_era1_nv1'
    ) {
      const fp = { w: 2, h: 2, raw: '2x2' };
      this.footprintsCache.set(cleanId, fp);
      return fp;
    }

    // Totem e Adereços Canônicos 1x1
    if (
      cleanId === 'shrine' ||
      cleanId === 'bench' ||
      cleanId === 'flowers' ||
      cleanId === 'post_lantern' ||
      cleanId === 'pumpkin_orange_jackolantern' ||
      cleanId === 'rocks_deco' ||
      cleanId === 'stump' ||
      cleanId === 'fence_gate'
    ) {
      const fp = { w: 1, h: 1, raw: '1x1' };
      this.footprintsCache.set(cleanId, fp);
      return fp;
    }

    // Consulta em CATALOGO global se disponível no escopo da aplicação
    if (typeof window !== 'undefined' && window.CATALOGO && window.CATALOGO[cleanId] && window.CATALOGO[cleanId].footprint) {
      const fpStr = window.CATALOGO[cleanId].footprint;
      const [w, h] = fpStr.toLowerCase().replace(/×/g, 'x').split('x').map(n => parseInt(n, 10) || 1);
      const fp = { w: w || 1, h: h || 1, raw: fpStr };
      this.footprintsCache.set(cleanId, fp);
      return fp;
    }

    return { w: 1, h: 1, raw: '1x1' };
  }

  /**
   * Retorna os metadados canônicos completos de um modelo
   */
  getModelMeta(modelId) {
    if (!modelId) return null;
    const cleanId = String(modelId).replace(/\.[^/.]+$/, '').toLowerCase();
    if (!this.isLoaded) {
      this._useFallbackIndex();
    }
    return this.modelsById.get(cleanId) || null;
  }

  /**
   * Consulta um Slot Funcional pelo seu ID Canônico (ex: 'ATO1_INF_03')
   */
  getSlot(slotId) {
    if (!slotId) return null;
    if (!this.isLoaded) this._useFallbackIndex();
    return this.slotsById.get(String(slotId).toUpperCase()) || null;
  }

  /**
   * Retorna todos os Slots Funcionais vinculados a um Ato específico
   */
  getSlotsByAct(actKey = 'ato_1') {
    if (!this.isLoaded) this._useFallbackIndex();
    const cleanAct = actKey.toLowerCase().replace(/^ato_/, 'ato1_').replace(/^ato-/, 'ato_');
    const slots = [];
    for (const [, meta] of this.modelsById.entries()) {
      if (meta.slot_id) {
        const itemAct = (meta.actKey || '').toLowerCase();
        if (itemAct === actKey.toLowerCase() || itemAct.includes(actKey.toLowerCase()) || meta.slot_id.startsWith('ATO1_')) {
          slots.push(meta);
        }
      }
    }
    return slots;
  }

  /**
   * Gatekeeper de Pré-Voo de Ato: Audita os Slots Funcionais Canônicos
   */
  auditActGatekeeper(actKey = 'ato_1') {
    if (!this.isLoaded) this._useFallbackIndex();
    const slots = this.getSlotsByAct(actKey);
    const totalEsperado = 23;
    const ordens = {
      NATUREZA: slots.filter(s => (s.subpack === 'NATUREZA' || s.ordem === 'natureza' || (s.slot_id && s.slot_id.startsWith('ATO1_NAT_')))).length,
      INFRA: slots.filter(s => (s.subpack === 'INFRA' || s.ordem === 'infra' || (s.slot_id && s.slot_id.startsWith('ATO1_INF_')))).length,
      ADERECOS: slots.filter(s => (s.subpack === 'ADERECOS' || s.ordem === 'aderecos' || (s.slot_id && s.slot_id.startsWith('ATO1_ADR_')))).length,
      CONQUISTA: slots.filter(s => (s.subpack === 'CONQUISTA' || s.ordem === 'magic' || (s.slot_id && s.slot_id.startsWith('ATO1_MAG_')))).length,
      TERRENOS: slots.filter(s => (s.subpack === 'TERRENOS' || s.ordem === 'terrenos' || (s.slot_id && s.slot_id.startsWith('ATO1_VIA_')))).length,
      LEGIAO: slots.filter(s => (s.subpack === 'LEGIAO' || s.ordem === 'legiao' || (s.slot_id && s.slot_id.startsWith('ATO1_LEG_')))).length
    };

    const aprovado = slots.length >= totalEsperado;
    return {
      ok: aprovado,
      actKey,
      totalSlots: slots.length,
      totalEsperado,
      ordens,
      slots
    };
  }

  /**
   * Resolução Ontológica: Pergunta se uma entidade exerce um papel específico (role)
   */
  hasRole(objetoId, papelRequerido) {
    if (!objetoId || !papelRequerido) return false;
    const cleanId = String(objetoId).replace(/\.[^/.]+$/, '').toLowerCase();
    const reqPapel = String(papelRequerido).toLowerCase();

    const meta = this.getModelMeta(cleanId);
    if (meta) {
      if (meta.papel && meta.papel.toLowerCase() === reqPapel) return true;
      if (meta.role && meta.role.toLowerCase() === reqPapel) return true;
      if (Array.isArray(meta.tags) && meta.tags.some(t => String(t).toLowerCase() === reqPapel)) return true;
    }

    // Consulta em CATALOGO global / escopo estendido se houver
    if (typeof window !== 'undefined' && window.CATALOGO && window.CATALOGO[cleanId]) {
      const cat = window.CATALOGO[cleanId];
      if (cat.papel && cat.papel.toLowerCase() === reqPapel) return true;
      if (cat.role && cat.role.toLowerCase() === reqPapel) return true;
      if (Array.isArray(cat.tags) && cat.tags.includes(reqPapel)) return true;
    }

    // Fallbacks Ontológicos Legados Invioláveis
    if (reqPapel === 'deposito_despojos' || reqPapel === 'deposito' || reqPapel === 'armazenamento') {
      return (
        cleanId === 'stockpile' ||
        cleanId === 'celeiro_graos_floresta' ||
        cleanId === 'granary' ||
        cleanId.startsWith('infra_camara_despojos') ||
        cleanId.startsWith('infra_camara_relicario')
      );
    }

    if (reqPapel === 'moradia_basica' || reqPapel === 'moradia_expandida' || reqPapel === 'moradia' || reqPapel === 'habitacao') {
      return (
        cleanId === 'shack' ||
        cleanId === 'cottage' ||
        cleanId === 'cabana_pioneira_floresta' ||
        cleanId === 'casa_enxaimel_floresta' ||
        cleanId.startsWith('infra_cela_') ||
        cleanId.includes('casa') ||
        cleanId.includes('cabana')
      );
    }

    if (reqPapel === 'recurso_madeira') {
      return (
        cleanId.startsWith('arvore_floresta_') ||
        cleanId === 'oak' ||
        cleanId === 'pine' ||
        cleanId === 'tree' ||
        cleanId === 'stump' ||
        cleanId.startsWith('flora_')
      );
    }

    if (reqPapel === 'talho') {
      return cleanId === 'butcher_table' || cleanId.startsWith('infra_talho');
    }

    if (reqPapel === 'refino_madeira') {
      return cleanId === 'sawmill';
    }

    if (reqPapel === 'sentinela_vigia') {
      return cleanId === 'torre_vigia_floresta' || cleanId === 'tower' || cleanId.startsWith('torre_');
    }

    if (reqPapel === 'perimetro_muralha') {
      return cleanId === 'fence_gate' || cleanId === 'fence' || cleanId === 'bone_wall';
    }

    if (reqPapel === 'santuario_almas' || reqPapel === 'nucleo') {
      return (
        cleanId === 'sanctuary' ||
        cleanId === 'nexus' ||
        cleanId.startsWith('poi_nexus_') ||
        cleanId.startsWith('poi_nucleo_') ||
        cleanId === 'temple' ||
        cleanId === 'soul_well'
      );
    }

    if (reqPapel === 'coletor_lenhador') {
      return cleanId === 'tier1_cria_cadaverica' || cleanId === 'servical';
    }

    if (reqPapel === 'arrastador_corpos') {
      return cleanId === 'tier1_arrastador_mordecai' || cleanId === 'arrastador';
    }

    return false;
  }

  /**
   * Resolução de Capacidade Habitacional: retorna o total de cidadãos/vagas que o edifício suporta
   */
  getHousingSlots(objetoId) {
    if (!objetoId) return 0;
    const cleanId = String(objetoId).replace(/\.[^/.]+$/, '').toLowerCase();
    const meta = this.getModelMeta(cleanId);

    if (meta) {
      if (meta.capacidade && (meta.capacidade.vagas !== undefined || meta.capacidade.colonos !== undefined)) {
        return meta.capacidade.vagas || meta.capacidade.colonos || 0;
      }
      if (meta.papel === 'moradia_basica') return 3;
      if (meta.papel === 'moradia_expandida') return 6;
    }

    // Consulta em CATALOGO
    if (typeof window !== 'undefined' && window.CATALOGO && window.CATALOGO[cleanId] && window.CATALOGO[cleanId].pop) {
      return window.CATALOGO[cleanId].pop;
    }

    // Fallbacks legados
    if (cleanId === 'casa_enxaimel_floresta') return 6;
    if (cleanId === 'cabana_pioneira_floresta' || cleanId === 'shack' || cleanId === 'cottage') return 3;
    if (cleanId.includes('casa') || cleanId.includes('cabana') || cleanId.startsWith('infra_cela_')) return 3;

    return 0;
  }

  /**
   * Verifica se o objeto atua como habitação
   */
  isHousing(objetoId) {
    return this.getHousingSlots(objetoId) > 0;
  }

  /**
   * Resolução de Armazenamento: verifica se o objeto é apto a estocar determinado recurso
   */
  isStorageFor(objetoId, tipoRecurso = 'madeira') {
    if (!objetoId) return false;
    const ehDeposito = this.hasRole(objetoId, 'deposito_despojos') || this.hasRole(objetoId, 'nucleo_senhorial');
    if (!ehDeposito) return false;

    const meta = this.getModelMeta(objetoId);
    if (meta && meta.capacidade && meta.capacidade[tipoRecurso] !== undefined) {
      return meta.capacidade[tipoRecurso] > 0;
    }
    return true; // por padrão depósitos aceitam a matéria do domínio
  }

  /**
   * Retorna a capacidade volumétrica de armazenamento do objeto
   */
  getStorageCapacity(objetoId, nivel = 1) {
    const meta = this.getModelMeta(objetoId);
    const nv = Math.max(1, nivel || 1);
    if (meta && meta.capacidade && (meta.capacidade.madeira !== undefined || meta.capacidade.carneOssos !== undefined)) {
      return {
        madeira: (meta.capacidade.madeira || 0) * nv,
        carneOssos: (meta.capacidade.carneOssos || 0) * nv,
        cadaveres: (meta.capacidade.cadaveres || 0) * nv,
        essencia: (meta.capacidade.essencia || 0) * nv
      };
    }

    const cleanId = String(objetoId).replace(/\.[^/.]+$/, '').toLowerCase();
    if (cleanId === 'infra_camara_despojos_era1_nv2') {
      return { madeira: 800 * nv, carneOssos: 500 * nv, cadaveres: 20 * nv, essencia: 150 * nv };
    }
    if (cleanId === 'infra_camara_despojos_era1_nv3' || cleanId.startsWith('infra_camara_relicario_')) {
      return { madeira: 2500 * nv, carneOssos: 1500 * nv, cadaveres: 50 * nv, essencia: 600 * nv };
    }
    return { madeira: 350 * nv, carneOssos: 200 * nv, cadaveres: 10 * nv, essencia: 0 };
  }

  /**
   * Retorna o primeiro asset ID registrado que atenda a um papel específico no ato informado
   */
  resolveRoleAsset(papel, actKey = 'ato_1') {
    if (!this.isLoaded) this._useFallbackIndex();
    for (const [id, meta] of this.modelsById.entries()) {
      if (meta.papel === papel || meta.role === papel) {
        if (!actKey || meta.actKey === actKey || meta.actKey === actKey.toUpperCase()) {
          return id;
        }
      }
    }
    return null;
  }

  /**
   * Retorna lista de itens pertencentes a um Bioma
   */
  getBiomeItems(actKey = 'ato_1') {
    if (!this.isLoaded) this._useFallbackIndex();
    const items = [];
    for (const [, meta] of this.modelsById.entries()) {
      if (meta.actKey === actKey || meta.actKey === actKey.toUpperCase()) {
        items.push(meta);
      }
    }
    return items;
  }

  /**
   * Retorna se um asset é vital para o ecossistema (não pode faltar)
   */
  isVital(modelId) {
    const meta = this.getModelMeta(modelId);
    return meta ? meta.criticidade === 'vital' : false;
  }

  /**
   * Reidrata dinamicamente o catálogo do jogo (CATALOGO) a partir do manifesto do Bone Studio
   * Permite que adições, deleções, alterações de footprint e substituição de GLB geridos pelo Bone
   * sejam assimilados soberanamente pelo jogo.
   */
  rehydrateGameCatalog(CATALOGO, FBXModelManager) {
    if (!this.manifest || !this.manifest.biomas_e_atos || !CATALOGO) return;
    const biomas = this.manifest.biomas_e_atos;
    let atualizados = 0;

    for (const [, bioma] of Object.entries(biomas)) {
      const subpacks = bioma.subpacks || {};
      for (const [subpackName, items] of Object.entries(subpacks)) {
        if (!Array.isArray(items)) continue;
        for (const item of items) {
          const id = item.id;
          const fp = item.footprint || '1x1';
          const [w, h] = fp.toLowerCase().replace(/×/g, 'x').split('x').map(n => parseInt(n, 10) || 1);

          if (!CATALOGO[id]) {
            CATALOGO[id] = {
              id,
              nome: item.nome || id,
              cat: (item.ordem || subpackName.toLowerCase()),
              especialidade: item.especialidade || undefined,
              slot_id: item.slot_id || undefined,
              papel: item.papel || item.role || undefined,
              tags: item.tags || undefined,
              capacidade: item.capacidade || undefined,
              conquista_vinculada: item.conquista_vinculada || undefined,
              footprint: fp,
              multiTile: (w > 1 || h > 1) ? { largura: w, altura: h } : undefined,
              custo: item.custo || { madeira: 10, carneOssos: 0, essencia: 0 },
              operacao: item.operacao || 'passivo',
              glb: item.formato === 'glb' ? item.caminho : undefined,
              fbx: item.formato === 'fbx' ? item.caminho : undefined,
              ocultoNoCatalogo: item.ocultoNoCatalogo || undefined
            };
            atualizados++;
          } else {
            const catItem = CATALOGO[id];
            if (item.nome) catItem.nome = item.nome;
            catItem.footprint = fp;
            if (item.slot_id) catItem.slot_id = item.slot_id;
            if (item.papel) catItem.papel = item.papel;
            if (item.tags) catItem.tags = item.tags;
            if (item.capacidade) catItem.capacidade = item.capacidade;
            if (item.conquista_vinculada) catItem.conquista_vinculada = item.conquista_vinculada;
            if (w > 1 || h > 1) {
              catItem.multiTile = { largura: w, altura: h };
            } else {
              delete catItem.multiTile;
            }
            if (item.custo) catItem.custo = item.custo;
            if (item.colisor) catItem.colisor = item.colisor;
            if (item.caminho) {
              if (item.formato === 'glb') catItem.glb = item.caminho;
              else catItem.fbx = item.caminho;
            }
            if (item.ocultoNoCatalogo !== undefined) {
              catItem.ocultoNoCatalogo = item.ocultoNoCatalogo;
            }
            atualizados++;
          }

          if (FBXModelManager && item.caminho) {
            FBXModelManager.idToFbxMap[id] = item.caminho.startsWith('assets/') ? item.caminho.replace(/^assets\//, '') : item.caminho;
          }
        }
      }
    }

    console.log(`[VoidManifestService] CATALOGO do jogo reidratado soberanamente (${atualizados} entradas regidas pelo Bone Studio).`);
  }

  /**
   * Conecta o jogo ao canal assíncrono de eventos do Bone Studio (BroadcastChannel / storage)
   * Quando o Bone Studio deletar, substituir GLB, salvar metadados ou mover um bone na Cena do Ato, o jogo atualiza em tempo real.
   */
  setupLiveSync(CATALOGO, FBXModelManager, onCatalogChanged, onMapChanged) {
    try {
      this.syncChannel = new BroadcastChannel('necro_void_sync');
      this.syncChannel.onmessage = async (evt) => {
        if (evt.data && evt.data.type === 'MANIFEST_UPDATED') {
          console.log('[VoidManifestService] Sinal assíncrono de atualização do Bone Studio recebido via BroadcastChannel.');
          await this.init(true);
          this.rehydrateGameCatalog(CATALOGO, FBXModelManager);
          if (FBXModelManager && evt.data.evictModelId && typeof FBXModelManager.evictModel === 'function') {
            FBXModelManager.evictModel(evt.data.evictModelId);
          }
          if (typeof onCatalogChanged === 'function') {
            onCatalogChanged(evt.data);
          }
        } else if (evt.data && evt.data.type === 'MAP_UPDATED') {
          console.log(`[VoidManifestService] Mapa Persistente atualizado em tempo real (${evt.data.sceneId}):`, evt.data.mapData?.nodeCount, 'nós.');
          if (typeof onMapChanged === 'function' && evt.data.mapData) {
            onMapChanged(evt.data.mapData, evt.data.sceneId);
          }
        }
      };
    } catch (e) {}

    if (typeof window !== 'undefined') {
      window.addEventListener('storage', async (e) => {
        if (e.key === 'necro_manifest_version') {
          console.log('[VoidManifestService] Nova versão do manifesto detectada via localStorage.');
          await this.init(true);
          this.rehydrateGameCatalog(CATALOGO, FBXModelManager);
          if (typeof onCatalogChanged === 'function') {
            onCatalogChanged();
          }
        } else if (e.key === 'necro_map_version' || (e.key && e.key.startsWith('fbx_forge_map_necro_'))) {
          try {
            const raw = localStorage.getItem('fbx_forge_map_necro_ato_1_floresta') || localStorage.getItem('fbx_forge_map_necro_ato_2_talho');
            if (raw && typeof onMapChanged === 'function') {
              const parsed = JSON.parse(raw);
              onMapChanged(parsed, parsed.sceneId);
            }
          } catch (err) {}
        }
      });
    }
  }
}

export const manifestService = new VoidManifestService();
export default manifestService;
