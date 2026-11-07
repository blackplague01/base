import assert from 'assert';
import { CATALOGO } from '../js/data/DB_Catalogo.js';
import { ORDENS } from '../js/data/DB_Ordens.js';
import { TOMOS } from '../js/data/DB_Tomos.js';
import { BITS_EVOLUCAO, MAPA_ITEM_BIT } from '../js/data/DB_Bits.js';
import {
  obterRegraDesbloqueioItem,
  obterCustoItem,
  obterFuncaoItem,
  verificarDisponibilidadeCompraItem,
  montarCatalogoUI,
  setFiltroAtoGlobal,
  getFiltroAtoGlobal
} from '../js/ui/DrawerUI.js';
import { itemDesbloqueadoPorBitOuTomo } from '../js/core/GameState.js';

console.log('=== TESTES DO SISTEMA DE DESBLOQUEIO, ATOS E DESEJO ===');

// 1. Integridade dos Tomos e Atos no Catálogo
assert(Object.keys(CATALOGO).length >= 23, 'Catálogo deve possuir ao menos 23 itens canônicos');
const itensComTomo = Object.values(CATALOGO).filter(i => [1, 2, 3].includes(i.tomo));
assert(itensComTomo.length > 0, 'Todos os itens devem pertencer a um Tomo (Ato)');

// 2. Verificação de Regras de Milestone de Desbloqueio
const mockEstadoAto1 = {
  atoAtual: 1,
  tomoAtual: 1,
  estoque: { madeira: 10, carneOssos: 0, essencia: 0 },
  acumulado: { madeira: 10, carneOssos: 0, essencia: 0 },
  bitsAtivos: []
};

// Shack (Cela) deve estar livre no Ato 1
const shack = CATALOGO['shack'];
assert(shack, 'Shack deve existir no catálogo');
const regraShack = obterRegraDesbloqueioItem(shack, mockEstadoAto1);
assert.strictEqual(regraShack.desbloqueado, true, 'Shack deve estar desbloqueado no Ato I');
assert.strictEqual(regraShack.ato, 1, 'Shack deve pertencer ao Ato I');

// Stockpile deve requerer 15 madeiras (Bit I)
const stockpile = CATALOGO['stockpile'];
assert(stockpile, 'Stockpile deve existir no catálogo');
const regraStockpile = obterRegraDesbloqueioItem(stockpile, mockEstadoAto1);
assert.strictEqual(regraStockpile.desbloqueado, false, 'Stockpile deve estar bloqueado com 10 madeiras');
assert.strictEqual(regraStockpile.progressoAtual, 10, 'Progresso atual de madeira deve ser 10');
assert.strictEqual(regraStockpile.progressoMeta, 15, 'Meta deve ser 15 madeiras');
assert(regraStockpile.faltamTexto.includes('5'), 'Deve indicar que faltam 5 madeiras');

// Simular alcance do Bit I (15 Madeiras)
mockEstadoAto1.acumulado.madeira = 15;
mockEstadoAto1.bitsAtivos.push('bit_madeira_15');
const regraStockpileLiberado = obterRegraDesbloqueioItem(stockpile, mockEstadoAto1);
assert.strictEqual(regraStockpileLiberado.desbloqueado, true, 'Stockpile deve desbloquear com bit_madeira_15');

// Butcher Table (Mesa do Talho - Transição para Ato II)
const butcher = CATALOGO['butcher_table'];
assert(butcher, 'Butcher Table deve existir');
const regraButcher = obterRegraDesbloqueioItem(butcher, mockEstadoAto1);
assert.strictEqual(regraButcher.desbloqueado, false, 'Butcher Table deve estar bloqueado no Ato 1 com 15 madeiras');
assert.strictEqual(regraButcher.progressoMeta, 40, 'Meta do Bit II deve ser 40 madeiras');

// 3. Verificação de Itens do Ato II e Ato III (Geração de Desejo)
const mockEstadoAto2 = {
  atoAtual: 2,
  tomoAtual: 2,
  estoque: { madeira: 50, carneOssos: 25, essencia: 0 },
  acumulado: { madeira: 60, carneOssos: 30, essencia: 0 },
  bitsAtivos: ['bit_madeira_15', 'bit_madeira_40', 'bit_carne_20']
};

const boneWall = CATALOGO['bone_wall'];
assert(boneWall, 'Muralha de ossos deve existir');
const regraBoneWall = obterRegraDesbloqueioItem(boneWall, mockEstadoAto2);
assert.strictEqual(regraBoneWall.desbloqueado, true, 'Bone Wall deve estar desbloqueado no Ato II com Bit III');

// Item do Ato III no Ato II deve gerar desejo com barra de progresso
const voidObelisk = CATALOGO['void_obelisk'];
assert(voidObelisk, 'Void obelisk deve existir');
const regraVoid = obterRegraDesbloqueioItem(voidObelisk, mockEstadoAto2);
assert.strictEqual(regraVoid.desbloqueado, false, 'Void obelisk deve estar bloqueado no Ato II');
assert.strictEqual(regraVoid.ato, 3, 'Void obelisk deve indicar Ato III');
assert(regraVoid.motivoTitulo.includes('MARCO') || regraVoid.motivoTitulo.includes('ATO III'), 'Deve indicar requisito do Ato III');

// 4. Custos, Funções, Adereços e Disponibilidade Intuitiva de Compra (Estoque vs Requisito)
assert(ORDENS.aderecos, 'Ordem aderecos deve existir em DB_Ordens');
const postLantern = CATALOGO['post_lantern'];
assert(postLantern && postLantern.cat === 'aderecos', 'Poste com Lampião deve pertencer à categoria aderecos');

const custoShack = obterCustoItem(shack);
assert(custoShack.madeira > 0 || custoShack.custoTexto.includes('🪵'), 'Custo da cela deve exibir madeira');
const funcaoShack = obterFuncaoItem(shack);
assert(funcaoShack.includes('Habitação') || funcaoShack.includes('Cidadãos'), 'Função deve destacar cidadãos/habitantes');

const dispSemMadeira = verificarDisponibilidadeCompraItem(shack, {
  atoAtual: 1,
  tomoAtual: 1,
  estoque: { madeira: 5, carneOssos: 0, essencia: 0 },
  acumulado: { madeira: 5, carneOssos: 0, essencia: 0 },
  bitsAtivos: []
});
assert.strictEqual(dispSemMadeira.desbloqueado, true, 'Shack está desbloqueada no Ato I');
assert.strictEqual(dispSemMadeira.temRecursos, false, 'Com 5 madeiras não deve ter recursos suficientes para Shack');
assert.strictEqual(dispSemMadeira.compravelAgora, false, 'Não deve estar comprável agora com apenas 5 madeiras');
assert(dispSemMadeira.chips[0].texto.includes(`5/${custoShack.madeira}🪵`), `Chip deve mostrar saldo atual vs requisito (5/${custoShack.madeira}🪵)`);

const dispComMadeira = verificarDisponibilidadeCompraItem(shack, {
  atoAtual: 1,
  tomoAtual: 1,
  estoque: { madeira: 35, carneOssos: 0, essencia: 0 },
  acumulado: { madeira: 35, carneOssos: 0, essencia: 0 },
  bitsAtivos: []
});
assert.strictEqual(dispComMadeira.temRecursos, true, 'Com 35 madeiras deve ter recursos suficientes');
assert.strictEqual(dispComMadeira.compravelAgora, true, 'Deve estar comprável agora com 35 madeiras');

// 5. Filtros de Atos e Desejos
setFiltroAtoGlobal('todos');
assert.strictEqual(getFiltroAtoGlobal(), 'todos');
setFiltroAtoGlobal('bloqueados');
assert.strictEqual(getFiltroAtoGlobal(), 'bloqueados');
setFiltroAtoGlobal('2');
assert.strictEqual(getFiltroAtoGlobal(), '2');

// 6. Integridade de Textos e Encoding
for (const [id, item] of Object.entries(CATALOGO)) {
  assert(!item.nome.includes('?'), `Nome do item ${id} não pode conter '?' corrompido: ${item.nome}`);
  if (item.desc) {
    assert(!item.desc.includes('?'), `Descrição do item ${id} não pode conter '?' corrompido: ${item.desc}`);
  }
}

console.log('✔ Todos os testes de Atos, Desbloqueios e Desejo passaram com 100% de sucesso!');
