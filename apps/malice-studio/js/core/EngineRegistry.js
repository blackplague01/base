// =============================================================================
// 🩸 MALICE STUDIO · EngineRegistry (Singleton EventBus + State Store)
// Enforces "Véu entre Mundos": DOM UI and Three.js Stage communicate strictly
// through events and state subscriptions with explicit unsubscribe teardown.
// =============================================================================

export class EngineRegistry {
  constructor() {
    this._listeners = new Map();
    this._state = new Map();
    this._stateListeners = new Map();
    this._services = new Map();
  }

  on(event, handler) {
    if (typeof event !== 'string' || typeof handler !== 'function') {
      throw new TypeError('EngineRegistry.on requires (event: string, handler: Function)');
    }
    let set = this._listeners.get(event);
    if (!set) {
      set = new Set();
      this._listeners.set(event, set);
    }
    set.add(handler);
    return () => this.off(event, handler);
  }

  once(event, handler) {
    if (typeof event !== 'string' || typeof handler !== 'function') {
      throw new TypeError('EngineRegistry.once requires (event: string, handler: Function)');
    }
    const wrapper = (payload) => {
      this.off(event, wrapper);
      handler(payload);
    };
    return this.on(event, wrapper);
  }

  off(event, handler) {
    const set = this._listeners.get(event);
    if (!set) return;
    set.delete(handler);
    if (set.size === 0) {
      this._listeners.delete(event);
    }
  }

  emit(event, payload) {
    const set = this._listeners.get(event);
    if (!set || set.size === 0) return;
    for (const handler of Array.from(set)) {
      try {
        handler(payload);
      } catch (err) {
        console.error(`[EngineRegistry] Listener error on "${event}":`, err);
      }
    }
  }

  setState(key, value) {
    const prev = this._state.get(key);
    this._state.set(key, value);
    const set = this._stateListeners.get(key);
    if (set && set.size > 0) {
      for (const handler of Array.from(set)) {
        try {
          handler(value, prev);
        } catch (err) {
          console.error(`[EngineRegistry] State subscriber error on "${key}":`, err);
        }
      }
    }
    this.emit(`state:${key}`, { key, value, prev });
  }

  patchState(partial) {
    if (!partial || typeof partial !== 'object') return;
    for (const [key, value] of Object.entries(partial)) {
      this.setState(key, value);
    }
  }

  getState(key, fallback = undefined) {
    return this._state.has(key) ? this._state.get(key) : fallback;
  }

  getSnapshot() {
    return Object.fromEntries(this._state.entries());
  }

  subscribeState(key, handler, emitImmediate = false) {
    if (typeof key !== 'string' || typeof handler !== 'function') {
      throw new TypeError('EngineRegistry.subscribeState requires (key: string, handler: Function)');
    }
    let set = this._stateListeners.get(key);
    if (!set) {
      set = new Set();
      this._stateListeners.set(key, set);
    }
    set.add(handler);
    if (emitImmediate && this._state.has(key)) {
      handler(this._state.get(key), undefined);
    }
    return () => {
      const current = this._stateListeners.get(key);
      if (!current) return;
      current.delete(handler);
      if (current.size === 0) {
        this._stateListeners.delete(key);
      }
    };
  }

  registerService(name, instance) {
    if (typeof name !== 'string' || !name) {
      throw new TypeError('EngineRegistry.registerService requires a non-empty name');
    }
    this._services.set(name, instance);
    this.emit('service:registered', { name, instance });
    return () => this.unregisterService(name);
  }

  getService(name) {
    return this._services.get(name) ?? null;
  }

  unregisterService(name) {
    if (this._services.delete(name)) {
      this.emit('service:unregistered', { name });
    }
  }

  dispose() {
    this._listeners.clear();
    this._stateListeners.clear();
    this._state.clear();
    this._services.clear();
  }
}

export const engineRegistry = new EngineRegistry();
export default engineRegistry;
