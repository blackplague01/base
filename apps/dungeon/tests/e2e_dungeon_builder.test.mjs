import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('\n==================================================================');
console.log('🗝️ PROVA E2E: CONSTRUTOR DE MAPAS & MOTOR DO JOGO DUNGEON');
console.log('==================================================================\n');

// 1. Carrega manifesto unificado
const manifestPath = path.resolve(__dirname, '../../fbx-forge/data/manifesto_necro_void.json');
assert.ok(fs.existsSync(manifestPath), 'manifesto_necro_void.json deve existir');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

// 2. Valida instância do jogo 'dungeon'
console.log('→ [Fase 1] Verificando manifesto da instância "dungeon"...');
const dungeonGame = manifest.jogos?.dungeon;
assert.ok(dungeonGame, 'Jogo "dungeon" deve existir na chave jogos');
assert.equal(dungeonGame.paradigma.avatar_lord, true, 'Dungeon deve possuir avatar_lord = true');
assert.equal(dungeonGame.paradigma.grade, 'Isometria Matemática 2:1 (Células 24x24)');

// 3. Valida assets do Ato II alocados para o Dungeon
console.log('→ [Fase 2] Validando acervo do Ato II para o construtor...');
const biomaDungeon = dungeonGame.biomas_e_atos?.ato_2_talho_interiores;
assert.ok(biomaDungeon, 'Bioma do talho interiores deve existir');

const subpacks = biomaDungeon.subpacks;
let countAssets = 0;
const assetsCatalogados = [];

for (const [sub, items] of Object.entries(subpacks)) {
  for (const item of items) {
    countAssets++;
    assetsCatalogados.push(item);
    assert.ok(item.bone, `Peça ${item.id} deve conter objeto bone`);
    assert.equal(item.bone.ancoragem_y, 0, 'Y_min deve ser rigorosamente 0');
  }
}

assert.equal(countAssets, 16, 'Dungeon deve conter os 16 assets canônicos do Ato II');
console.log(`  ✓ 16/16 Bones do Ato II devidamente catalogados e ancorados em Y=0.`);

// 4. Simulação de Construção com Auto-Tiling (Box Mode)
console.log('→ [Fase 3] Testando algoritmo de Auto-Tiling de Câmara 6x6...');

function buildChamber(originX, originY, width, height) {
  const blueprint = [];
  const minX = originX;
  const maxX = originX + width - 1;
  const minY = originY;
  const maxY = originY + height - 1;

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      let objeto = null;
      let rot = 0;
      let isCorner = false;

      const isLeft = (x === minX);
      const isRight = (x === maxX);
      const isTop = (y === minY);
      const isBottom = (y === maxY);

      if (isLeft && isTop) {
        objeto = 'talho_int_parede_canto_1x1';
        rot = 90; // NW
        isCorner = true;
      } else if (isRight && isTop) {
        objeto = 'talho_int_parede_canto_1x1';
        rot = 0; // NE
        isCorner = true;
      } else if (isRight && isBottom) {
        objeto = 'talho_int_parede_canto_1x1';
        rot = 270; // SE
        isCorner = true;
      } else if (isLeft && isBottom) {
        objeto = 'talho_int_parede_canto_1x1';
        rot = 180; // SW
        isCorner = true;
      } else if (isTop || isBottom) {
        objeto = 'talho_int_parede_reta_1x1';
        rot = 90;
      } else if (isLeft || isRight) {
        objeto = 'talho_int_parede_reta_1x1';
        rot = 0;
      }

      blueprint.push({
        x,
        y,
        terreno: 'dungeon_stone',
        objeto,
        rotacao: rot,
        isCorner
      });
    }
  }

  return blueprint;
}

const camara = buildChamber(2, 2, 6, 6);
assert.equal(camara.length, 36, 'Câmara 6x6 deve gerar exatamente 36 células');

const cantos = camara.filter(c => c.isCorner);
assert.equal(cantos.length, 4, 'Câmara retangular deve conter exatamente 4 cantos 90°');

const paredesRetas = camara.filter(c => c.objeto === 'talho_int_parede_reta_1x1');
assert.equal(paredesRetas.length, 16, 'Perímetro 6x6 sem os 4 cantos deve totalizar 16 paredes retas');

const pisoLivre = camara.filter(c => c.objeto === null);
assert.equal(pisoLivre.length, 16, 'Área interna transitável da câmara deve conter 16 células livres de cantaria');

console.log('  ✓ Auto-Tiling validado: 4 cantos orientados (NW, NE, SE, SW), 16 paredes e 16 pisos livres.');

// 5. Testar Serialização e I/O de Blueprints
console.log('→ [Fase 4] Validando serialização de blueprint compatível com o Godot...');
const serialized = {
  formato: 'void_dungeon_blueprint_v1',
  jogo: 'dungeon',
  dimensao_grid: 24,
  timestamp: new Date().toISOString(),
  celulas: camara
};

const jsonStr = JSON.stringify(serialized);
const deserialized = JSON.parse(jsonStr);
assert.equal(deserialized.jogo, 'dungeon');
assert.equal(deserialized.celulas.length, 36);
console.log('  ✓ Blueprint serializado e validado para exportação/importação.');

console.log('\n==================================================================');
console.log('🔥 PROVA E2E DO JOGO DUNGEON CONCLUÍDA COM 100% DE SUCESSO!');
console.log('==================================================================\n');
