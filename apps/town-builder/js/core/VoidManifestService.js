/**
 * VOID MANIFEST SERVICE · O ARQUITETO DO VAZIO
 * Serviço Soberano de Leitura, Indexação e Governança do Manifesto Canônico (manifesto_necro_void.json).
 * Fornece metadados unificados para Town-Builder e FBX-Forge:
 * - Footprint de estruturas na grade (1x1, 2x1, 2x2, 3x3, 4x4)
 * - Criticidade de assets (vital, conquista, recurso, cosmetico)
 * - Cotas de bioma e objetivos de saga
 * - Resolução graciosa de assets com fallback rúnico
 */

class VoidManifestService {
  constructor() {
    this.manifest = null;
    this.isLoaded = false;
    this.modelsById = new Map();
    this.footprintsCache = new Map();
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
            return this.manifest;
          }
        }
      } catch (e) {
        // tenta próxima url
      }
    }

    console.warn('[VoidManifestService] Não foi possível carregar manifesto via fetch. Usando índice padrão.');
    this._useFallbackIndex();
    return this.manifest;
  }

  _indexManifest() {
    this.modelsById.clear();
    this.footprintsCache.clear();

    const biomas = this.manifest.biomas_e_atos || {};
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

          // Indexa footprint (suporta tanto 'x' ascii quanto '×' unicode de multiplicação)
          const fp = item.footprint || '1x1';
          const [w, h] = fp.toLowerCase().replace(/×/g, 'x').split('x').map(n => parseInt(n, 10) || 1);
          this.footprintsCache.set(rawId, { w: w || 1, h: h || 1, raw: fp });
        }
      }
    }

    // Criaturas Soberanas
    const criaturas = this.manifest.triade_criaturas_soberanas || [];
    for (const cria of criaturas) {
      const rawId = cria.id.toLowerCase();
      this.modelsById.set(rawId, {
        ...cria,
        actKey: 'LEGIAO',
        subpack: 'LEGIAO'
      });
      this.footprintsCache.set(rawId, { w: 1, h: 1, raw: '1x1' });
    }
  }

  _useFallbackIndex() {
    // Pegadas canônicas essenciais
    const defaults = {
      // Núcleos e Cidadelas Heroicas 4x4
      poi_nucleo_senhorial_era1_nv1: { w: 4, h: 4, raw: '4x4', criticidade: 'vital' },
      poi_nucleo_senhorial_era1_nv2: { w: 4, h: 4, raw: '4x4', criticidade: 'vital' },
      poi_nucleo_senhorial_era1_nv3: { w: 4, h: 4, raw: '4x4', criticidade: 'vital' },
      poi_trono_cidadela_abissal_era2_nv1: { w: 4, h: 4, raw: '4x4', criticidade: 'vital' },

      // Oficinas de Produção e Monumentos 3x3
      sawmill: { w: 3, h: 3, raw: '3x3', criticidade: 'vital' },
      blacksmith: { w: 3, h: 3, raw: '3x3', criticidade: 'vital' },
      butcher_table: { w: 3, h: 3, raw: '3x3', criticidade: 'vital' },
      graveyard: { w: 3, h: 3, raw: '3x3', criticidade: 'conquista' },
      void_gate: { w: 3, h: 3, raw: '3x3', criticidade: 'conquista' },
      nexus: { w: 3, h: 3, raw: '3x3', criticidade: 'vital' },
      poi_nexus_primordial_era2_nv1: { w: 3, h: 3, raw: '3x3', criticidade: 'vital' },

      // Habitações e Infraestruturas 2x2
      cabana_pioneira_floresta: { w: 2, h: 2, raw: '2x2', criticidade: 'vital' },
      casa_enxaimel_floresta: { w: 2, h: 2, raw: '2x2', criticidade: 'vital' },
      celeiro_graos_floresta: { w: 2, h: 2, raw: '2x2', criticidade: 'vital' },
      torre_vigia_floresta: { w: 2, h: 2, raw: '2x2', criticidade: 'conquista' },
      tower: { w: 2, h: 2, raw: '2x2', criticidade: 'vital' },
      shack: { w: 2, h: 2, raw: '2x2', criticidade: 'vital' },
      cottage: { w: 2, h: 2, raw: '2x2', criticidade: 'vital' },
      stockpile: { w: 2, h: 2, raw: '2x2', criticidade: 'vital' },
      granary: { w: 2, h: 2, raw: '2x2', criticidade: 'vital' },
      militar_caserna_legiao_era1_nv1: { w: 2, h: 2, raw: '2x2', criticidade: 'vital' },
      comercio_bazar_escombros_era1_nv1: { w: 2, h: 2, raw: '2x2', criticidade: 'vital' },
      worship_totem: { w: 1, h: 1, raw: '1x1', criticidade: 'conquista' },

      // Ecossistema Florestal do Ato I (Soberania de Footprints 4x4, 2x2 e 1x1)
      arvore_floresta_01: { w: 4, h: 4, raw: '4x4', criticidade: 'recurso' },
      arvore_floresta_02: { w: 4, h: 4, raw: '4x4', criticidade: 'recurso' },
      arvore_floresta_03: { w: 4, h: 4, raw: '4x4', criticidade: 'recurso' },
      arvore_floresta_04: { w: 2, h: 2, raw: '2x2', criticidade: 'recurso' },
      arvore_floresta_05: { w: 2, h: 2, raw: '2x2', criticidade: 'recurso' },
      arvore_floresta_06: { w: 2, h: 2, raw: '2x2', criticidade: 'recurso' },
      arvore_floresta_07: { w: 2, h: 2, raw: '2x2', criticidade: 'recurso' },
      arvore_floresta_08: { w: 1, h: 1, raw: '1x1', criticidade: 'recurso' },
      arvore_floresta_09: { w: 1, h: 1, raw: '1x1', criticidade: 'recurso' },
      arvore_floresta_10: { w: 1, h: 1, raw: '1x1', criticidade: 'recurso' }
    };

    for (const [id, meta] of Object.entries(defaults)) {
      this.footprintsCache.set(id, { w: meta.w, h: meta.h, raw: meta.raw });
      this.modelsById.set(id, { id, footprint: meta.raw, criticidade: meta.criticidade });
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

    // Resolução direta para as 10 Árvores Soberanas da Floresta
    if (cleanId === 'arvore_floresta_01' || cleanId === 'arvore_floresta_02' || cleanId === 'arvore_floresta_03') {
      const fp = { w: 4, h: 4, raw: '4x4' };
      this.footprintsCache.set(cleanId, fp);
      return fp;
    }
    if (cleanId === 'arvore_floresta_04' || cleanId === 'arvore_floresta_05' || cleanId === 'arvore_floresta_06' || cleanId === 'arvore_floresta_07') {
      const fp = { w: 2, h: 2, raw: '2x2' };
      this.footprintsCache.set(cleanId, fp);
      return fp;
    }
    if (cleanId === 'arvore_floresta_08' || cleanId === 'arvore_floresta_09' || cleanId === 'arvore_floresta_10') {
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
      cleanId === 'sawmill' ||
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

    // Resolução direta para Habitações e Infraestruturas 2x2
    if (
      cleanId === 'shack' ||
      cleanId === 'cottage' ||
      cleanId.startsWith('cabana_') ||
      cleanId.startsWith('casa_') ||
      cleanId.startsWith('infra_cela_') ||
      cleanId === 'tower' ||
      cleanId.startsWith('torre_') ||
      cleanId === 'granary' ||
      cleanId === 'stockpile' ||
      cleanId.startsWith('celeiro_') ||
      cleanId === 'militar_caserna_legiao_era1_nv1' ||
      cleanId === 'comercio_bazar_escombros_era1_nv1'
    ) {
      const fp = { w: 2, h: 2, raw: '2x2' };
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
    return this.modelsById.get(cleanId) || null;
  }

  /**
   * Retorna lista de itens pertencentes a um Bioma
   */
  getBiomeItems(actKey = 'ato_1') {
    const items = [];
    for (const [id, meta] of this.modelsById.entries()) {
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

    for (const [actKey, bioma] of Object.entries(biomas)) {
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
   * Quando o Bone Studio deletar, substituir GLB ou salvar metadados, o jogo atualiza em tempo real.
   */
  setupLiveSync(CATALOGO, FBXModelManager, onCatalogChanged) {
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
            onCatalogChanged();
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
        }
      });
    }
  }
}

export const manifestService = new VoidManifestService();
export default manifestService;
