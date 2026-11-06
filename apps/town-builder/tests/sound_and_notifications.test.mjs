/**
 * Testes Unitários: Sistema Global de Percepção, Notificações & Feedback Audiovisual
 * Protocolo do Arquiteto do Vazio.
 */

import assert from "node:assert";
import { SoundSystem } from "../js/core/SoundSystem.js";
import { NotificationHub } from "../js/core/NotificationHub.js";
import { EngineRegistry } from "../js/core/EngineRegistry.js";
import { dispararSussurro } from "../js/ui/DrawerUI.js";
import {
  comprarCriatura,
  CRIATURAS_COMPRAVEIS
} from "../js/engine/AgentSystem.js";
import { CATALOGO } from "../js/data/DB_Catalogo.js";

// Mock de DOM básico
global.document = {
  body: {
    contains: () => true,
    appendChild: (el) => el,
    removeChild: (el) => el
  },
  getElementById: (id) => {
    if (id === "gothicToastContainer") return null;
    if (id === "mobileDrawer") return { classList: { contains: (cls) => cls === "aberto" } };
    if (id === "cardInspecaoCultural") return { style: { display: "none" } };
    if (id === "sussurroBanner") return { style: {}, classList: { add: () => {}, remove: () => {} } };
    return null;
  },
  createElement: (tag) => {
    return {
      tagName: tag.toUpperCase(),
      className: "",
      style: {},
      classList: {
        add: function(c) { this.classes = this.classes || []; this.classes.push(c); },
        remove: function(c) { this.classes = (this.classes || []).filter(x => x !== c); },
        contains: function(c) { return (this.classes || []).includes(c); }
      },
      setAttribute: () => {},
      appendChild: () => {},
      parentNode: {
        removeChild: () => {}
      }
    };
  }
};

if (!global.navigator) {
  Object.defineProperty(global, "navigator", {
    value: { vibrate: (pattern) => { global.__ultimoVibrate = pattern; } },
    writable: true,
    configurable: true
  });
} else {
  global.navigator.vibrate = (pattern) => {
    global.__ultimoVibrate = pattern;
  };
}

console.log("=== INICIANDO TESTES: PERCEPÇÃO, SONS PROCEDURAIS & NOTIFICAÇÕES ===");

// 1. Verificação do SoundSystem
assert.strictEqual(typeof SoundSystem.playSummon, "function", "SoundSystem deve dispor de playSummon");
assert.strictEqual(typeof SoundSystem.playDenied, "function", "SoundSystem deve dispor de playDenied");
assert.strictEqual(typeof SoundSystem.playResourceGain, "function", "SoundSystem deve dispor de playResourceGain");
assert.strictEqual(typeof SoundSystem.playMilestoneUnlock, "function", "SoundSystem deve dispor de playMilestoneUnlock");
assert.strictEqual(typeof SoundSystem.playToolSwitch, "function", "SoundSystem deve dispor de playToolSwitch");
assert.strictEqual(typeof SoundSystem.playCorpseCollect, "function", "SoundSystem deve dispor de playCorpseCollect");
assert.strictEqual(typeof SoundSystem.playInspect, "function", "SoundSystem deve dispor de playInspect");
assert.strictEqual(typeof SoundSystem.playCelestial, "function", "SoundSystem deve dispor de playCelestial");

// Não deve quebrar sem AudioContext real (execução segura em Node / Headless)
SoundSystem.playSummon();
SoundSystem.playDenied();
SoundSystem.playResourceGain();
SoundSystem.playMilestoneUnlock();
SoundSystem.playToolSwitch();
SoundSystem.playCorpseCollect();
SoundSystem.playInspect();
SoundSystem.playCelestial();
console.log("✔ [SoundSystem] Todos os novos osciladores procedurais foram invocados com segurança.");

// 2. Verificação do NotificationHub & EngineRegistry
assert.ok(NotificationHub, "NotificationHub deve existir como Singleton");
EngineRegistry.register("NotificationHub", NotificationHub);
assert.strictEqual(EngineRegistry.get("NotificationHub"), NotificationHub, "NotificationHub deve estar ancorado no EngineRegistry");

let toastRecebido = null;
const origNotificar = NotificationHub.notificar.bind(NotificationHub);
NotificationHub.notificar = (opcoes) => {
  toastRecebido = opcoes;
  origNotificar(opcoes);
};

NotificationHub.sucesso("Serviçal convocado!");
assert.strictEqual(toastRecebido.tipo, "sucesso", "Deve emitir toast de sucesso");
assert.strictEqual(toastRecebido.mensagem, "Serviçal convocado!");

NotificationHub.erro("Teto habitacional excedido!");
assert.strictEqual(toastRecebido.tipo, "erro", "Deve emitir toast de erro");
assert.deepStrictEqual(global.__ultimoVibrate, [40, 50, 40], "Erro deve despachar vibração háptica padrão");

NotificationHub.marco("Bit I Conquistado!");
assert.strictEqual(toastRecebido.tipo, "marco", "Deve emitir toast de marco rúnico");
assert.deepStrictEqual(global.__ultimoVibrate, [50, 40, 100], "Marco deve despachar vibração triunfante");
console.log("✔ [NotificationHub] Fila soberana de toasts, categorias e haptics testados com sucesso.");

// 3. Verificação do Redirecionamento de dispararSussurro quando Drawer Aberto
let sussurroEncaminhado = null;
NotificationHub.notificar = (opcoes) => {
  sussurroEncaminhado = opcoes;
};

// Com o drawer aberto (conforme mock acima), dispararSussurro não deve mais descartar mensagens
dispararSussurro("⚠️ Teto Habitacional atingido: 3/3.");
assert.ok(sussurroEncaminhado, "dispararSussurro com erro e drawer aberto DEVE encaminhar para NotificationHub!");
assert.strictEqual(sussurroEncaminhado.tipo, "erro");

dispararSussurro("✨ Invocação confirmada!");
assert.strictEqual(sussurroEncaminhado.tipo, "sucesso");
console.log("✔ [DrawerUI] dispararSussurro não descarta mensagens críticas quando a gaveta está aberta.");

// 4. Verificação de comprarCriatura com Gatilhos Sonoros e Toasts
let somTocado = null;
SoundSystem.playDenied = () => { somTocado = "denied"; };
SoundSystem.playSummon = () => { somTocado = "summon"; };

// Teste de rejeição por falta de recursos
const gameStateSemRecursos = {
  estoque: { madeira: 0, carneOssos: 0, cadaveres: 0, essencia: 0 },
  bitsAtivos: [],
  atoAtual: 1
};
const gridMock = Array.from({ length: 24 }, () => Array.from({ length: 24 }, () => ({ terreno: "grass", objeto: "shack" })));
const criaturasMock = [];

const resRecusa = comprarCriatura(
  "servical",
  gridMock,
  criaturasMock,
  CATALOGO,
  { val: 1 },
  () => true,
  gameStateSemRecursos,
  16,
  24,
  null,
  dispararSussurro
);

assert.strictEqual(resRecusa.sucesso, false, "Deve falhar por recursos insuficientes");
assert.strictEqual(somTocado, "denied", "Deve tocar SoundSystem.playDenied() na recusa");

// Teste de sucesso com recursos suficientes
const gameStateComRecursos = {
  estoque: { madeira: 50, carneOssos: 0, cadaveres: 0, essencia: 0 },
  bitsAtivos: [],
  atoAtual: 1
};
const resSucesso = comprarCriatura(
  "servical",
  gridMock,
  criaturasMock,
  CATALOGO,
  { val: 1 },
  () => true,
  gameStateComRecursos,
  16,
  24,
  null,
  dispararSussurro
);

assert.strictEqual(resSucesso.sucesso, true, "Deve suceder com madeira suficiente");
assert.strictEqual(somTocado, "summon", "Deve tocar SoundSystem.playSummon() no sucesso da compra");
assert.strictEqual(criaturasMock.length, 1, "Criatura deve ser adicionada à lista");
assert.strictEqual(gameStateComRecursos.estoque.madeira, 35, "Deve deduzir 15 de madeira (50 - 15 = 35)");
console.log("✔ [AgentSystem] Convocação de criatura responde sonoramente com playSummon e playDenied.");

console.log("=== TODOS OS TESTES DE PERCEPÇÃO E NOTIFICAÇÃO PASSARAM COM LOUVOR! ===");
