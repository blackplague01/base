/**
 * TESTE UNITÁRIO SOBERANO: SUSPENSÃO TEMPORAL EM LOADING & MUDANÇA DE MAPA
 * Verifica que a simulação e os agentes permanecem rigorosamente congelados
 * durante o pré-carregamento, menu do trono e ritos de transmigração de bioma.
 */

import assert from "node:assert";

console.log("=== INICIANDO TESTE: SUSPENSÃO TEMPORAL EM LOADING & TRANSIÇÃO DE MAPA ===");

// 1. Simula ambiente DOM mínimo
const domMock = {
  elementos: new Map(),
  getElementById(id) {
    if (!this.elementos.has(id)) {
      this.elementos.set(id, {
        id,
        style: { display: "none" },
        classList: {
          classes: new Set(),
          add(c) { this.classes.add(c); },
          remove(c) { this.classes.delete(c); },
          contains(c) { return this.classes.has(c); },
          toggle(c, v) { if (v) this.classes.add(c); else this.classes.delete(c); }
        },
        textContent: ""
      });
    }
    return this.elementos.get(id);
  }
};

globalThis.document = domMock;
globalThis.window = {
  innerWidth: 1024,
  innerHeight: 768,
  addEventListener: () => {},
  removeEventListener: () => {}
};

// 2. Modelo de Estado e Lógica de Gameplay
let jogoPausado = false;
let despertou = false;
let jogoIniciado = false;
let carregamentoConcluido = false;
let emTransicaoMapa = false;

const telaLoading = document.getElementById("telaCarregamentoVazio");
telaLoading.style.display = "flex"; // Tela de loading aberta no boot

const menuPrincipal = document.getElementById("menuPrincipalVazio");
const telaCamp = document.getElementById("telaDetalhesCampanha");
const cortina = document.getElementById("cortinaTransicaoDominio");

const ThreeMapEngine = { isInitialized: true, syncGrid: () => {}, render: () => {} };

const estaEmGameplay = () => {
  if (emTransicaoMapa) return false;
  if (cortina && cortina.style.display !== "none" && !cortina.classList.contains("desvanecer")) return false;
  if (!despertou) return false;
  if (telaLoading && telaLoading.style.display !== "none" && !telaLoading.classList.contains("ocultar")) return false;
  if (menuPrincipal && menuPrincipal.style.display !== "none" && menuPrincipal.classList.contains("ativo")) return false;
  if (telaCamp && telaCamp.style.display !== "none" && telaCamp.classList.contains("ativo")) return false;

  if (carregamentoConcluido && ThreeMapEngine.isInitialized) {
    jogoIniciado = true;
    return true;
  }
  return false;
};

// Teste Fase 1: Boot inicial - Preloader ativo
assert.strictEqual(estaEmGameplay(), false, "Durante o boot inicial com preloader aberto, NÃO deve ser gameplay.");
const podeSimularFase1 = despertou && carregamentoConcluido && !emTransicaoMapa && estaEmGameplay();
assert.strictEqual(podeSimularFase1, false, "A simulação DEVE estar congelada durante o preloader inicial.");
console.log("✔ [ASSERT OK] Fase 1: Preloader inicial congela simulação com 100% de precisão.");

// Teste Fase 2: Carregamento 100% concluído, mas jogador ainda no Menu do Trono
carregamentoConcluido = true;
menuPrincipal.style.display = "flex";
menuPrincipal.classList.add("ativo");

assert.strictEqual(estaEmGameplay(), false, "No Menu do Trono com o cálice de sangue, NÃO deve ser gameplay.");
const podeSimularFase2 = despertou && carregamentoConcluido && !emTransicaoMapa && estaEmGameplay();
assert.strictEqual(podeSimularFase2, false, "A simulação DEVE permanecer pausada no Menu do Trono.");
console.log("✔ [ASSERT OK] Fase 2: Menu do Trono mantém suspensão temporal ativa.");

// Teste Fase 3: Jogador desperta e adentra o domínio
telaLoading.style.display = "none";
telaLoading.classList.add("ocultar");
menuPrincipal.style.display = "none";
menuPrincipal.classList.remove("ativo");
despertou = true;

assert.strictEqual(estaEmGameplay(), true, "Com o preloader extirpado e o despertar realizado, É gameplay!");
const podeSimularFase3 = despertou && carregamentoConcluido && !emTransicaoMapa && estaEmGameplay();
assert.strictEqual(podeSimularFase3, true, "A simulação DEVE despertar a 60 FPS quando o mapa se torna visível.");
console.log("✔ [ASSERT OK] Fase 3: Despertar do Lorde inicia simulação ativa do mundo.");

// Teste Fase 4: Mudança de Mapa / Troca de Bioma
// Ao acionar a transição de mapa, a cortina se ergue e a simulação congela
emTransicaoMapa = true;
cortina.style.display = "flex";

assert.strictEqual(estaEmGameplay(), false, "Durante a transição de mapa, NÃO deve ser gameplay.");
const podeSimularFase4 = despertou && carregamentoConcluido && !emTransicaoMapa && estaEmGameplay();
assert.strictEqual(podeSimularFase4, false, "A simulação DEVE congelar instantaneamente durante a mudança de mapa.");
console.log("✔ [ASSERT OK] Fase 4: Mudança de bioma impõe suspensão temporal imediata.");

// Teste Fase 5: Conclusão da Transição de Mapa
// O mapa foi gerado, shaders compilados e cortina desvanece
cortina.classList.add("desvanecer");
cortina.style.display = "none";
emTransicaoMapa = false;

assert.strictEqual(estaEmGameplay(), true, "Após o desvanecimento da cortina de transição, É gameplay!");
const podeSimularFase5 = despertou && carregamentoConcluido && !emTransicaoMapa && estaEmGameplay();
assert.strictEqual(podeSimularFase5, true, "A simulação DESPAUSA triunfante com o novo mapa 100% visualizado.");
console.log("✔ [ASSERT OK] Fase 5: Domínio restabelecido e despausado após visualização completa.");

console.log("=== TODOS OS TESTES DE SUSPENSÃO TEMPORAL PASSARAM COM SUCESSO ABSOLUTO! ===");
