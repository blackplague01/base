/**
 * VOID_OS EngineRegistry
 * Singleton de comunicação global e orquestração de subsistemas.
 * Protocolo do Arquiteto do Vazio.
 */

class EngineRegistrySingleton {
  constructor() {
    this.modules = new Map();
  }

  /**
   * Registra um subsistema na árvore do motor
   * @param {string} name Nome do subsistema
   * @param {any} instance Instância do serviço
   */
  register(name, instance) {
    this.modules.set(name, instance);
    if (typeof window !== "undefined") {
      window[name + "System"] = instance;
    }
    return instance;
  }

  /**
   * Obtém um subsistema registrado
   * @param {string} name Nome do subsistema
   * @returns {any|null}
   */
  get(name) {
    return this.modules.get(name) || null;
  }

  /**
   * Verifica se o subsistema existe
   * @param {string} name
   * @returns {boolean}
   */
  has(name) {
    return this.modules.has(name);
  }

  /**
   * Lista todos os módulos ativos
   * @returns {string[]}
   */
  list() {
    return Array.from(this.modules.keys());
  }
}

export const EngineRegistry = new EngineRegistrySingleton();

if (typeof window !== "undefined") {
  window.EngineRegistry = EngineRegistry;
}
