import fs from 'node:fs';

const p = 'apps/fbx-forge/data/manifesto_dark.json';
const data = JSON.parse(fs.readFileSync(p, 'utf8'));

const newMonsters = [
  {
    id: 'monstro_01',
    modelId: 'monstro_01',
    name: 'Monstro Alpha Abissal (FBX)',
    category: 'LEGIAO',
    subpack: 'LEGIAO',
    footprint: '2x2',
    format: 'fbx',
    path: 'apps/dark/assets/characters/models/monstro_01.fbx',
    colisor: 'capsule_2x2',
    criticidade: 'inimigo',
    role: 'chefe_mutante'
  },
  {
    id: 'tier1_arrastador_mordecai',
    modelId: 'tier1_arrastador_mordecai',
    name: 'Mordecai · O Arrastador Cadavérico (FBX)',
    category: 'LEGIAO',
    subpack: 'LEGIAO',
    footprint: '1x1',
    format: 'fbx',
    path: 'apps/dark/assets/characters/models/tier1_arrastador_mordecai.fbx',
    colisor: 'capsule_1x2',
    criticidade: 'inimigo',
    role: 'arrastador_mutilado'
  },
  {
    id: 'tier1_cria_cadaverica',
    modelId: 'tier1_cria_cadaverica',
    name: 'Cria Cadavérica Rastejante (FBX)',
    category: 'LEGIAO',
    subpack: 'LEGIAO',
    footprint: '1x1',
    format: 'fbx',
    path: 'apps/dark/assets/characters/models/tier1_cria_cadaverica.fbx',
    colisor: 'capsule_1x1',
    criticidade: 'inimigo',
    role: 'rastejante_agil'
  },
  {
    id: 'tier2_ceifador_carnical',
    modelId: 'tier2_ceifador_carnical',
    name: 'Carniçal Ceifador (FBX)',
    category: 'LEGIAO',
    subpack: 'LEGIAO',
    footprint: '1x1',
    format: 'fbx',
    path: 'apps/dark/assets/characters/models/tier2_ceifador_carnical.fbx',
    colisor: 'capsule_1x2',
    criticidade: 'inimigo',
    role: 'carnical_estripador'
  },
  {
    id: 'tier3_guardiao_ascenso',
    modelId: 'tier3_guardiao_ascenso',
    name: 'Guardião Ascenso das Sombras (FBX)',
    category: 'LEGIAO',
    subpack: 'LEGIAO',
    footprint: '2x2',
    format: 'fbx',
    path: 'apps/dark/assets/characters/models/tier3_guardiao_ascenso.fbx',
    colisor: 'capsule_2x3',
    criticidade: 'inimigo',
    role: 'guardiao_colossal'
  }
];

const idx = data.items.findIndex(i => i.id === 'dark_infectado_corredor_1x1');
if (idx !== -1) {
  if (!data.items.some(i => i.id === 'monstro_01')) {
    data.items.splice(idx + 1, 0, ...newMonsters);
    fs.writeFileSync(p, JSON.stringify(data, null, 2), 'utf8');
    console.log('Successfully updated manifesto_dark.json! Items count:', data.items.length);
  } else {
    console.log('Monsters already exist.');
  }
} else {
  console.log('dark_infectado_corredor_1x1 not found');
}
