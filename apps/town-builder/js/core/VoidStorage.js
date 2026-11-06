/**
 * VOID_OS VoidStorage (Dexie.js / IndexedDB Sovereign Bridge)
 * Persistência assíncrona desacoplada da Main Thread com fallback triplo:
 * 1. Dexie (IndexedDB)
 * 2. localStorage síncrono
 * 3. In-Memory Store (Resiliência Absoluta contra modo anônimo, cota ou Node.js)
 * 
 * Inclui Debounce inteligente de grade (400ms) para amortecer pincéis rápidos
 * sem sobrecarregar transações no IndexedDB.
 */

const DB_NAME = "void_os_town_builder_db";
const DB_VERSION = 1;
const SLOT_META = "slot_0";
const SLOT_GRID = "grid_active";
const SLOT_CONQUISTAS = "global_conquistas";

const LEGACY_KEYS = {
  STATE: "void_os_town_builder_state_v3_5",
  GRID: "void_os_town_builder_necro_lore_v3",
  CONQUISTAS: "void_os_town_builder_meta_conquistas_v1"
};

class VoidStorageClass {
  constructor() {
    this._db = null;
    this._isReady = false;
    this._initPromise = null;
    this._memoryStore = new Map();

    // Debounce de Grade
    this._gridDebounceTimer = null;
    this._pendenteGrid = null;
    this._DEBOUNCE_GRID_MS = 400;
  }

  async init() {
    if (this._isReady && this._db?.isOpen()) return true;
    if (this._initPromise) return this._initPromise;

    this._initPromise = (async () => {
      const DexieLib = typeof window !== "undefined" ? (window.Dexie || (typeof Dexie !== "undefined" ? Dexie : null)) : null;

      if (!DexieLib) {
        this._isReady = false;
        return false;
      }

      try {
        this._db = new DexieLib(DB_NAME);
        this._db.version(DB_VERSION).stores({
          meta: "&id",
          grid: "&id",
          settings: "&key",
          conquistas: "&id"
        });

        await this._db.open();
        this._isReady = true;

        // Migração de primeiro uso: resgata dados legados do localStorage se o Dexie estiver virgem
        await this._migrarDeLocalStorage();

        return true;
      } catch (err) {
        console.warn("[VoidStorage] Falha ao abrir DexieDB, operando em fallback:", err);
        this._isReady = false;
        return false;
      } finally {
        this._initPromise = null;
      }
    })();

    return this._initPromise;
  }

  get isReady() {
    return this._isReady;
  }

  async _migrarDeLocalStorage() {
    if (!this._isReady || !this._db) return;

    try {
      if (typeof localStorage === "undefined") return;

      // 1. Migra Meta / Estado
      const metaCount = await this._db.meta.count();
      if (metaCount === 0) {
        const rawState = localStorage.getItem(LEGACY_KEYS.STATE);
        if (rawState) {
          const parsed = JSON.parse(rawState);
          await this._db.meta.put({ id: SLOT_META, data: parsed, atualizadoEm: Date.now() });
        }
      }

      // 2. Migra Grade
      const gridCount = await this._db.grid.count();
      if (gridCount === 0) {
        const rawGrid = localStorage.getItem(LEGACY_KEYS.GRID);
        if (rawGrid) {
          const parsed = JSON.parse(rawGrid);
          await this._db.grid.put({ id: SLOT_GRID, data: parsed, atualizadoEm: Date.now() });
        }
      }

      // 3. Migra Conquistas
      const conqCount = await this._db.conquistas.count();
      if (conqCount === 0) {
        const rawConq = localStorage.getItem(LEGACY_KEYS.CONQUISTAS);
        if (rawConq) {
          const parsed = JSON.parse(rawConq);
          await this._db.conquistas.put({ id: SLOT_CONQUISTAS, data: parsed, atualizadoEm: Date.now() });
        }
      }
    } catch (e) {
      console.warn("[VoidStorage] Erro durante migração suave do localStorage:", e);
    }
  }

  /**
   * Salva o estado meta do jogo (economia, tomo, telemetria, criaturas)
   */
  async salvarMeta(dados) {
    this._memoryStore.set(SLOT_META, dados);

    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(LEGACY_KEYS.STATE, JSON.stringify(dados));
      }
    } catch (e) {}

    if (this._isReady && this._db) {
      try {
        await this._db.meta.put({ id: SLOT_META, data: dados, atualizadoEm: Date.now() });
        return true;
      } catch (err) {
        console.warn("[VoidStorage] Erro ao salvar meta no DexieDB:", err);
      }
    }
    return true;
  }

  /**
   * Carrega o estado meta do jogo
   */
  async carregarMeta() {
    if (this._isReady && this._db) {
      try {
        const reg = await this._db.meta.get(SLOT_META);
        if (reg && reg.data) return reg.data;
      } catch (err) {
        console.warn("[VoidStorage] Erro ao ler meta do DexieDB, consultando fallback:", err);
      }
    }

    try {
      if (typeof localStorage !== "undefined") {
        const raw = localStorage.getItem(LEGACY_KEYS.STATE);
        if (raw) return JSON.parse(raw);
      }
    } catch (e) {}

    if (this._memoryStore.has(SLOT_META)) {
      return this._memoryStore.get(SLOT_META);
    }

    return null;
  }

  /**
   * Salva a matriz de grade com amortecimento (debounce) para permitir pintura contínua
   */
  salvarGrid(gridArray, imediato = false) {
    this._memoryStore.set(SLOT_GRID, gridArray);
    this._pendenteGrid = gridArray;

    // Atualização rápida de fallback no localStorage
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(LEGACY_KEYS.GRID, JSON.stringify(gridArray));
      }
    } catch (e) {}

    if (imediato) {
      return this.forcarSalvarGridImediato();
    }

    if (this._gridDebounceTimer) {
      clearTimeout(this._gridDebounceTimer);
    }

    this._gridDebounceTimer = setTimeout(() => {
      this._flushSalvarGrid();
    }, this._DEBOUNCE_GRID_MS);

    return Promise.resolve(true);
  }

  /**
   * Executa a gravação da grade pendente no Dexie (IndexedDB)
   */
  async _flushSalvarGrid() {
    if (this._gridDebounceTimer) {
      clearTimeout(this._gridDebounceTimer);
      this._gridDebounceTimer = null;
    }

    const gridParaGravar = this._pendenteGrid;
    if (!gridParaGravar) return true;

    if (this._isReady && this._db) {
      try {
        await this._db.grid.put({ id: SLOT_GRID, data: gridParaGravar, atualizadoEm: Date.now() });
      } catch (err) {
        console.warn("[VoidStorage] Erro ao salvar grade no DexieDB:", err);
      }
    }

    this._pendenteGrid = null;
    return true;
  }

  /**
   * Força a sincronização imediata de qualquer modificação de terreno pendente
   */
  forcarSalvarGridImediato() {
    return this._flushSalvarGrid();
  }

  /**
   * Carrega a matriz de grade
   */
  async carregarGrid(size = 24) {
    if (this._isReady && this._db) {
      try {
        const reg = await this._db.grid.get(SLOT_GRID);
        if (reg && Array.isArray(reg.data) && reg.data.length === size) {
          return reg.data;
        }
      } catch (err) {
        console.warn("[VoidStorage] Erro ao ler grade do DexieDB, consultando fallback:", err);
      }
    }

    try {
      if (typeof localStorage !== "undefined") {
        const raw = localStorage.getItem(LEGACY_KEYS.GRID);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length === size) {
            return parsed;
          }
        }
      }
    } catch (e) {}

    if (this._memoryStore.has(SLOT_GRID)) {
      const data = this._memoryStore.get(SLOT_GRID);
      if (Array.isArray(data) && data.length === size) return data;
    }

    return null;
  }

  /**
   * Salva as meta-conquistas permanentes
   */
  async salvarMetaConquistas(dados) {
    this._memoryStore.set(SLOT_CONQUISTAS, dados);

    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(LEGACY_KEYS.CONQUISTAS, JSON.stringify(dados));
      }
    } catch (e) {}

    if (this._isReady && this._db) {
      try {
        await this._db.conquistas.put({ id: SLOT_CONQUISTAS, data: dados, atualizadoEm: Date.now() });
        return true;
      } catch (err) {
        console.warn("[VoidStorage] Erro ao salvar conquistas no DexieDB:", err);
      }
    }
    return true;
  }

  /**
   * Lê as meta-conquistas permanentes
   */
  async carregarMetaConquistas() {
    if (this._isReady && this._db) {
      try {
        const reg = await this._db.conquistas.get(SLOT_CONQUISTAS);
        if (reg && reg.data) return reg.data;
      } catch (err) {
        console.warn("[VoidStorage] Erro ao ler conquistas do DexieDB:", err);
      }
    }

    try {
      if (typeof localStorage !== "undefined") {
        const raw = localStorage.getItem(LEGACY_KEYS.CONQUISTAS);
        if (raw) return JSON.parse(raw);
      }
    } catch (e) {}

    if (this._memoryStore.has(SLOT_CONQUISTAS)) {
      return this._memoryStore.get(SLOT_CONQUISTAS);
    }

    return { maxTomo: 1, bitsHistoricos: [] };
  }

  /**
   * Purgar save atual (com opção de preservar ou deletar conquistas)
   */
  async apagarSave(apagarMetaConquistas = false) {
    if (this._gridDebounceTimer) {
      clearTimeout(this._gridDebounceTimer);
      this._gridDebounceTimer = null;
    }
    this._pendenteGrid = null;

    this._memoryStore.delete(SLOT_META);
    this._memoryStore.delete(SLOT_GRID);
    if (apagarMetaConquistas) {
      this._memoryStore.delete(SLOT_CONQUISTAS);
    }

    if (this._isReady && this._db) {
      try {
        await this._db.meta.delete(SLOT_META);
        await this._db.grid.delete(SLOT_GRID);
        if (apagarMetaConquistas) {
          await this._db.conquistas.delete(SLOT_CONQUISTAS);
        }
      } catch (e) {}
    }

    try {
      if (typeof localStorage !== "undefined") {
        localStorage.removeItem(LEGACY_KEYS.STATE);
        localStorage.removeItem(LEGACY_KEYS.GRID);
        if (apagarMetaConquistas) {
          localStorage.removeItem(LEGACY_KEYS.CONQUISTAS);
        }
      }
    } catch (e) {}
    return true;
  }

  /**
   * Obtém a radiografia física e econômica completa do Reino gravado no Dexie (IndexedDB).
   * Varre simultaneamente:
   * 1. Meta / Estado (Tomo, Estoque, Almas/Criaturas, Atos)
   * 2. Grade Isométrica (Contagem de Casas, Capacidade Habitacional, Armazéns, Indústrias)
   * 3. Conquistas Permanentes (Max Tomo, Bits de Evolução, Biomas Desbloqueados)
   */
  async obterDiagnosticoDominioCompleto() {
    await this.init();

    const [meta, grid, conquistas] = await Promise.all([
      this.carregarMeta(),
      this.carregarGrid(24),
      this.carregarMetaConquistas()
    ]);

    const temSaveValido = Boolean(meta || (grid && grid.some(col => col && col.some(cell => cell && cell.objeto))));

    // 1. ANÁLISE FÍSICA DA GRADE ISOMÉTRICA (Casas, Capacidade, Infraestrutura)
    let totalCasas = 0;
    let capacidadeHabitacional = 0;
    let totalArmazens = 0;
    let totalRefinoTalho = 0;
    let totalEstruturas = 0;
    let totalFlora = 0;
    const contagemObjetos = {};

    if (Array.isArray(grid)) {
      for (let x = 0; x < grid.length; x++) {
        const col = grid[x];
        if (!Array.isArray(col)) continue;
        for (let y = 0; y < col.length; y++) {
          const cell = col[y];
          if (!cell || !cell.objeto) continue;
          const obj = cell.objeto;
          contagemObjetos[obj] = (contagemObjetos[obj] || 0) + 1;

          // Habitações (Cada cabana/casa abriga exatamente 3 cidadãos/almas)
          if (obj === "shack" || obj === "cottage" || obj.includes("casa") || obj.includes("cabana")) {
            totalCasas++;
            const nivel = cell.nivel || 1;
            capacidadeHabitacional += (obj === "cottage" ? 4 : 3) * nivel;
            totalEstruturas++;
          }
          // Armazenamento
          else if (obj === "granary" || obj === "stockpile" || obj.includes("celeiro") || obj.includes("deposito")) {
            totalArmazens++;
            totalEstruturas++;
          }
          // Talho e Refino
          else if (obj === "butcher_table" || obj.includes("talho") || obj.includes("tannery")) {
            totalRefinoTalho++;
            totalEstruturas++;
          }
          // Outras estruturas humanas/arcanas
          else if (obj.startsWith("poi_") || obj.startsWith("infra_") || obj === "blacksmith" || obj === "sawmill") {
            totalEstruturas++;
          }
          // Flora / Recursos Naturais
          else if (obj.startsWith("flora_") || obj.startsWith("arvore_floresta_") || obj === "arvore_seca" || obj === "arbusto_visceral") {
            totalFlora++;
          }
        }
      }
    }

    // 2. ANÁLISE BIOLÓGICA E POPULACIONAL (NPCs / Legião)
    const criaturasLista = Array.isArray(meta?.criaturas) ? meta.criaturas : [];
    const totalCriaturas = criaturasLista.length;
    const criaturasPorTier = { tier1: 0, tier2: 0, tier3: 0 };
    const criaturasPorPapel = {};

    for (const c of criaturasLista) {
      const t = c.tier || 1;
      if (t === 1) criaturasPorTier.tier1++;
      else if (t === 2) criaturasPorTier.tier2++;
      else if (t === 3) criaturasPorTier.tier3++;

      const papel = c.papelEspecial || (t === 1 ? "servical" : "guerreiro");
      criaturasPorPapel[papel] = (criaturasPorPapel[papel] || 0) + 1;
    }

    // 3. ANÁLISE ECONÔMICA E TOMOS
    const estoque = meta?.estoque || { madeira: 25, carneOssos: 15, cadaveres: 0, essencia: 0 };
    const acumulado = meta?.acumulado || { madeira: 25, carneOssos: 15, cadaveres: 0, essencia: 0 };
    const tomoAtual = meta?.tomoAtual || 1;
    const atoAtual = meta?.atoAtual || 1;
    const biomaAtivo = meta?.biomaAtivo || "dark_forest";

    // 4. ANÁLISE DAS META-CONQUISTAS E EVOLUÇÃO DE ATOS
    const maxTomoHistorico = Math.max(tomoAtual, conquistas?.maxTomo || 1);
    const bitsSet = new Set([...(meta?.bitsAtivos || []), ...(conquistas?.bitsHistoricos || [])]);
    const totalBits = bitsSet.size;

    // Regras canônicas de desbloqueio de Atos
    const metaMadeiraAto1 = 60;
    const madeiraAtual = Math.max(estoque.madeira || 0, acumulado.madeira || 0);
    const ato1Concluido = (totalCasas >= 3 && madeiraAtual >= metaMadeiraAto1) || tomoAtual >= 2 || maxTomoHistorico >= 2 || Boolean(meta?.conquistasAtos?.ato1Concluido);
    const ato2Liberado = ato1Concluido || Boolean(meta?.conquistasAtos?.ato2Liberado) || bitsSet.has("bit_madeira_60");

    const metaCarneAto2 = 50;
    const carneAtual = Math.max(estoque.carneOssos || 0, acumulado.carneOssos || 0);
    const ato2Concluido = (totalRefinoTalho >= 1 && carneAtual >= metaCarneAto2) || tomoAtual >= 3 || maxTomoHistorico >= 3 || Boolean(meta?.conquistasAtos?.ato2Concluido);
    const ato3Liberado = ato2Concluido || Boolean(meta?.conquistasAtos?.ato3Liberado) || bitsSet.has("bit_carne_50");

    // Progresso percentual do Ato atual
    let progressoAtoPct = 0;
    let objetivoTextoAto = "";

    if (atoAtual === 1) {
      const pctCasas = Math.min(1, totalCasas / 3) * 50;
      const pctMadeira = Math.min(1, madeiraAtual / metaMadeiraAto1) * 50;
      progressoAtoPct = Math.round(pctCasas + pctMadeira);
      objetivoTextoAto = ato1Concluido ? "Ato I Consagrado ✓ (Distrito do Talho Liberado)" : `Ato I: ${totalCasas}/3 Casas · ${madeiraAtual}/${metaMadeiraAto1} Madeira`;
    } else if (atoAtual === 2) {
      const pctTalho = Math.min(1, totalRefinoTalho / 1) * 40;
      const pctCarne = Math.min(1, carneAtual / metaCarneAto2) * 60;
      progressoAtoPct = Math.round(pctTalho + pctCarne);
      objetivoTextoAto = ato2Concluido ? "Ato II Consagrado ✓ (Pântano da Peste Liberado)" : `Ato II: ${totalRefinoTalho}/1 Mesa de Talho · ${carneAtual}/${metaCarneAto2} Carne`;
    } else {
      progressoAtoPct = 100;
      objetivoTextoAto = "Domínio Abissal Consagrado";
    }

    // Nome Mestre da Legião do Soberano
    const nomeLegiaoSalvo = meta?.nomeLegiao || (await this.obterNomeLegiao());

    return {
      temSaveValido,
      nomeLegiao: nomeLegiaoSalvo,
      atoAtual,
      biomaAtivo,
      tomoAtual,
      maxTomoHistorico,
      estoque,
      acumulado,
      populacao: {
        totalCriaturas,
        capacidadeHabitacional,
        vagasLivres: Math.max(0, capacidadeHabitacional - totalCriaturas),
        porTier: criaturasPorTier,
        porPapel: criaturasPorPapel
      },
      estruturas: {
        totalCasas,
        totalArmazens,
        totalRefinoTalho,
        totalEstruturas,
        totalFlora,
        contagemObjetos
      },
      conquistas: {
        totalBits,
        bitsHistoricos: Array.from(bitsSet),
        ato1Concluido,
        ato2Liberado,
        ato2Concluido,
        ato3Liberado,
        debugLiberado: Boolean(meta?.conquistasAtos?.debugLiberado)
      },
      evolucaoAto: {
        progressoPct: Math.min(100, Math.max(0, progressoAtoPct)),
        objetivoTexto: objetivoTextoAto
      }
    };
  }

  /**
   * Resgata o Nome da Legião (DB Master do Soberano) persistido no Dexie ou fallback
   */
  async obterNomeLegiao() {
    if (this._isReady && this._db) {
      try {
        const reg = await this._db.settings.get("nome_legiao");
        if (reg && reg.valor) return String(reg.valor).trim();
      } catch (e) {}
    }

    try {
      if (typeof localStorage !== "undefined") {
        const salvo = localStorage.getItem("void_os_nome_legiao");
        if (salvo) return String(salvo).trim();
      }
    } catch (e) {}

    return "Legião dos Sem Nome";
  }

  /**
   * Grava o Nome da Legião no Dexie (IndexedDB), localStorage e atualiza o estado meta
   */
  async salvarNomeLegiao(nome) {
    const nomeLimpo = (nome || "").trim() || "Legião dos Sem Nome";

    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem("void_os_nome_legiao", nomeLimpo);
      }
    } catch (e) {}

    if (this._isReady && this._db) {
      try {
        await this._db.settings.put({ key: "nome_legiao", valor: nomeLimpo, atualizadoEm: Date.now() });
      } catch (err) {
        console.warn("[VoidStorage] Falha ao persistir nome_legiao no Dexie:", err);
      }
    }

    // Sincroniza atômico dentro do registro meta
    const metaAtual = await this.carregarMeta();
    if (metaAtual) {
      metaAtual.nomeLegiao = nomeLimpo;
      await this.salvarMeta(metaAtual);
    }

    return nomeLimpo;
  }

  /**
   * ZERA COMPLETAMENTE O DOMÍNIO (NOVO JOGO):
   * Expura o save anterior do Dexie (IndexedDB), grade e localStorage,
   * preservando ou reconsagrando o Nome da Legião e gerando o estado inicial virgem.
   */
  async zerarDominio(novoNomeLegiao = null) {
    const nomeFinal = (novoNomeLegiao || (await this.obterNomeLegiao())).trim() || "Legião dos Sem Nome";

    // 1. Limpa memória interna e timers de debounce
    if (this._gridDebounceTimer) {
      clearTimeout(this._gridDebounceTimer);
      this._gridDebounceTimer = null;
    }
    this._memoryStore.clear();
    this._pendenteGrid = null;

    // 2. Limpa localStorage
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.removeItem(LEGACY_KEYS.STATE);
        localStorage.removeItem(LEGACY_KEYS.GRID);
        localStorage.setItem("void_os_nome_legiao", nomeFinal);
      }
    } catch (e) {}

    // 3. Purga tabelas do Dexie
    if (this._isReady && this._db) {
      try {
        await this._db.meta.clear();
        await this._db.grid.clear();
        await this._db.settings.put({ key: "nome_legiao", valor: nomeFinal, atualizadoEm: Date.now() });
      } catch (err) {
        console.warn("[VoidStorage] Alerta ao expurgar tabelas do Dexie:", err);
      }
    }

    // 4. Cria o snapshot virgem do Ato I
    const estadoVirgem = {
      atoAtual: 1,
      biomaAtivo: "dark_forest",
      nomeLegiao: nomeFinal,
      tomoAtual: 1,
      estoque: {
        madeira: 25,
        carneOssos: 15,
        cadaveres: 0,
        essencia: 0
      },
      acumulado: {
        madeira: 25,
        carneOssos: 15,
        cadaveres: 0,
        essencia: 0
      },
      gasto: {
        madeira: 0,
        carneOssos: 0,
        cadaveres: 0,
        essencia: 0
      },
      bitsAtivos: [],
      conquistasAtos: {
        ato1Concluido: false,
        ato2Liberado: false,
        debugLiberado: false
      },
      telemetria: {
        entregas: 0,
        mortesConflito: 0,
        conflitosEscassez: 0,
        tensaoEscassez: 0,
        ledger: []
      },
      criaturas: []
    };

    await this.salvarMeta(estadoVirgem);
    return estadoVirgem;
  }
}

export const VoidStorage = new VoidStorageClass();
