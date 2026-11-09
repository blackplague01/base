/**
 * 📜 VOID_OS · DUNGEON STORAGE (Dexie.js / IndexedDB Sovereign Bridge)
 * Persistência sagrada de Incursões, Pontuações, Bestiário e Milestones.
 * Arquitetura Necro desacoplada com espelho síncrono e resiliência absoluta.
 */

const DB_NAME = 'void_os_dungeon_db';
const DB_VERSION = 1;

class DungeonStorageClass {
  constructor() {
    this._db = null;
    this._isReady = false;
    this._initPromise = null;
  }

  async init() {
    if (this._isReady && this._db?.isOpen()) return true;
    if (this._initPromise) return this._initPromise;

    this._initPromise = (async () => {
      const DexieLib = typeof window !== 'undefined' ? (window.Dexie || (typeof Dexie !== 'undefined' ? Dexie : null)) : null;

      if (!DexieLib) {
        console.warn('[DungeonStorage] Dexie.js não encontrado no escopo global. Usando fallback localStorage.');
        this._isReady = false;
        return false;
      }

      try {
        this._db = new DexieLib(DB_NAME);
        this._db.version(DB_VERSION).stores({
          incursoes: '++id, timestamp, estratoOrigem, estratoDestino, score, abates, classeEscolhida',
          meta: '&id'
        });

        await this._db.open();
        this._isReady = true;
        console.log('🗝️ [DungeonStorage] Grimório Dexie (IndexedDB) Conectado com Sucesso!');
        return true;
      } catch (err) {
        console.warn('[DungeonStorage] Alerta ao abrir DexieDB, operando em fallback:', err);
        this._isReady = false;
        return false;
      } finally {
        this._initPromise = null;
      }
    })();

    return this._initPromise;
  }

  /**
   * Salva o encerramento e purificação de um Estrato com pontuação e telemetria
   */
  async salvarIncursao(dados = {}) {
    const registro = {
      timestamp: Date.now(),
      dataStr: new Date().toLocaleString('pt-BR'),
      estratoOrigem: dados.estratoOrigem || 'estrato_1_cripta',
      estratoDestino: dados.estratoDestino || 'estrato_2_abatedouro',
      score: dados.score || 0,
      abates: dados.abates || 0,
      onda: dados.onda || 1,
      classeEscolhida: dados.classeEscolhida || 'ceifador',
      recursos: dados.recursos || { carne: 0, ossos: 0, essencia: 0, corpos: 0 },
      milestones: dados.milestones || []
    };

    // 1. Grava no Dexie (IndexedDB)
    if (this._isReady && this._db) {
      try {
        const idInserido = await this._db.incursoes.add(registro);
        
        // Atualiza metadados do Grimório
        const metaAtual = await this._db.meta.get('dungeon_master_meta') || { id: 'dungeon_master_meta', highScore: 0, totalIncursoes: 0 };
        metaAtual.highScore = Math.max(metaAtual.highScore, registro.score);
        metaAtual.totalIncursoes = (metaAtual.totalIncursoes || 0) + 1;
        metaAtual.ultimoScore = registro.score;
        metaAtual.ultimaClasse = registro.classeEscolhida;
        metaAtual.atualizadoEm = Date.now();
        await this._db.meta.put(metaAtual);

        console.log(`📜 [DungeonStorage] Incursão #${idInserido} salva no Dexie com ${registro.score} PTS! Recorde: ${metaAtual.highScore} PTS.`);
      } catch (err) {
        console.warn('[DungeonStorage] Erro ao gravar incursão no Dexie:', err);
      }
    }

    // 2. Espelho síncrono no localStorage (resiliência contra perda de sessão)
    try {
      if (typeof localStorage !== 'undefined') {
        const key = 'void_os_dungeon_historico_incursoes';
        const raw = localStorage.getItem(key);
        const lista = raw ? JSON.parse(raw) : [];
        lista.unshift(registro);
        if (lista.length > 50) lista.pop();
        localStorage.setItem(key, JSON.stringify(lista));
        localStorage.setItem('void_os_dungeon_ultimo_score', String(registro.score));
      }
    } catch (e) {
      console.warn('[DungeonStorage] Alerta no fallback localStorage:', e);
    }

    return registro;
  }

  /**
   * Obtém histórico recente de incursões salvas
   */
  async obterHistorico(limite = 10) {
    if (this._isReady && this._db) {
      try {
        return await this._db.incursoes.orderBy('timestamp').reverse().limit(limite).toArray();
      } catch (e) {
        console.warn('[DungeonStorage] Erro ao consultar Dexie:', e);
      }
    }

    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem('void_os_dungeon_historico_incursoes');
        return raw ? JSON.parse(raw).slice(0, limite) : [];
      }
    } catch (e) {}

    return [];
  }
}

export const DungeonStorage = new DungeonStorageClass();
