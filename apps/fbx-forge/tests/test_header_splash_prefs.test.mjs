/**
 * TESTE DE INTEGRIDADE: HEADER MODERNO, SPLASH SCREEN & PREFERÊNCIAS DO PROJETO
 * O Arquiteto do Vazio · Verificação da Camada de Apresentação & Protocolo de Eventos
 */

import assert from 'node:assert';
import test from 'node:test';
import { ProjectGovernanceManager } from '../js/core/ProjectGovernance.js';
import { ProjectPreferencesUI } from '../js/ui/ProjectPreferencesUI.js';
import { SplashScreenUI } from '../js/ui/SplashScreenUI.js';

// Setup de mock leve de DOM
function createMockElement(id = '', tag = 'div') {
  const el = {
    id,
    tagName: tag.toUpperCase(),
    className: '',
    style: {},
    innerHTML: '',
    value: '',
    dataset: {},
    children: [],
    listeners: {},
    addEventListener(evt, fn) {
      if (!this.listeners[evt]) this.listeners[evt] = [];
      this.listeners[evt].push(fn);
    },
    removeEventListener(evt, fn) {
      if (this.listeners[evt]) {
        this.listeners[evt] = this.listeners[evt].filter(f => f !== fn);
      }
    },
    dispatchEvent(evt) {
      if (this.listeners[evt.type]) {
        this.listeners[evt.type].forEach(fn => fn(evt));
      }
    },
    querySelector(selector) {
      return null;
    },
    querySelectorAll(selector) {
      return [];
    },
    remove() {
      if (globalThis.document.elements[this.id]) {
        delete globalThis.document.elements[this.id];
      }
    },
    appendChild(child) {
      this.children.push(child);
      return child;
    },
    classList: {
      _classes: new Set(),
      add(c) { this._classes.add(c); },
      remove(c) { this._classes.delete(c); },
      toggle(c, force) {
        if (force !== undefined) {
          if (force) this._classes.add(c); else this._classes.delete(c);
        } else {
          if (this._classes.has(c)) this._classes.delete(c); else this._classes.add(c);
        }
      },
      contains(c) { return this._classes.has(c); }
    }
  };
  return el;
}

globalThis.document = {
  elements: {},
  body: createMockElement('body', 'body'),
  getElementById(id) {
    if (!this.elements[id]) {
      this.elements[id] = createMockElement(id);
    }
    return this.elements[id];
  },
  createElement(tag) {
    return createMockElement('', tag);
  },
  addEventListener() {},
  removeEventListener() {}
};

globalThis.window = {
  addEventListener() {},
  removeEventListener() {}
};

globalThis.localStorage = {
  _data: {},
  getItem(k) { return this._data[k] || null; },
  setItem(k, v) { this._data[k] = String(v); },
  removeItem(k) { delete this._data[k]; }
};

test('Governança, Header Cascata, Splash Launcher & Preferences Modal', async (t) => {
  const governance = new ProjectGovernanceManager();

  await t.test('1. SplashScreenUI monta, abre, alterna projeto e fecha', () => {
    let chosenProject = null;
    const splash = new SplashScreenUI({
      governance,
      onSelectProject: (projId) => { chosenProject = projId; }
    });

    assert.ok(splash.container, 'Container do Splash deve existir');
    assert.strictEqual(splash.isOpen(), false, 'Inicia fechado');

    splash.open();
    assert.strictEqual(splash.isOpen(), true, 'Abre modal');

    splash.updatePipelineProgress(50, 'Carregando...');
    const fill = document.getElementById('splashPipelineFill');
    const pct = document.getElementById('splashPipelinePct');
    assert.strictEqual(fill.style.width, '50%');
    assert.strictEqual(pct.textContent, '50%');

    splash._chooseProject('dungeon');
    assert.strictEqual(chosenProject, 'dungeon', 'Callback de seleção de projeto executado');
    assert.strictEqual(splash.isOpen(), false, 'Fecha após escolha');

    splash.destroy();
    assert.strictEqual(splash.container, null, 'Limpeza total de container no destroy()');
  });

  await t.test('2. ProjectPreferencesUI carrega campos canônicos e grava governança', () => {
    let savedDesc = null;
    const prefs = new ProjectPreferencesUI({
      governance,
      viewer: null,
      onSave: (desc) => { savedDesc = desc; }
    });

    assert.ok(prefs.container, 'Container de Preferências deve existir');
    prefs.open();
    assert.strictEqual(prefs.isOpen(), true, 'Abre modal');

    const nameInput = document.getElementById('prefProjectName');
    nameInput.value = 'Necro Void - Edição Master';
    prefs._save();

    assert.strictEqual(prefs.isOpen(), false, 'Fecha após salvar');
    assert.ok(savedDesc, 'Callback onSave executado com descriptor');
    assert.strictEqual(savedDesc.nome, 'Necro Void - Edição Master');

    prefs.destroy();
    assert.strictEqual(prefs.container, null, 'Limpeza total no destroy()');
  });
});
