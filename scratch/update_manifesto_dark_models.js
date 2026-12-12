import fs from 'node:fs';

const paths = [
  'apps/dark/data/manifesto_dark.json',
  'apps/fbx-forge/data/manifesto_dark.json'
];

const newEntries = [
  {
    id: 'dr_plague',
    modelId: 'dr_plague',
    name: 'Dr. Plague · O Protagonista da Peste',
    category: 'HERO',
    subpack: 'HERO',
    footprint: '1x1',
    format: 'glb',
    path: 'apps/dark/assets/models/dr_plague.glb',
    colisor: 'capsule_1x2',
    criticidade: 'vital',
    role: 'player_hero'
  },
  {
    id: 'cavaleiro_negro',
    modelId: 'cavaleiro_negro',
    name: 'Cavaleiro Negro das Sombras',
    category: 'LEGIAO',
    subpack: 'LEGIAO',
    footprint: '1x1',
    format: 'glb',
    path: 'apps/dark/assets/models/cavaleiro_negro.glb',
    colisor: 'capsule_1x2',
    criticidade: 'inimigo',
    role: 'inimigo_cavaleiro'
  }
];

const purgeIds = new Set([
  'dark_infectado_cambaleante_1x1',
  'dark_infectado_corredor_1x1',
  'monstro_01',
  'tier1_arrastador_mordecai',
  'tier1_cria_cadaverica',
  'tier2_ceifador_carnical',
  'tier3_guardiao_ascenso'
]);

for (const p of paths) {
  if (!fs.existsSync(p)) continue;
  const data = JSON.parse(fs.readFileSync(p, 'utf8'));
  
  // Find where enemies were
  const insertIdx = data.items.findIndex(i => purgeIds.has(i.id));
  
  // Filter out purged
  data.items = data.items.filter(i => !purgeIds.has(i.id));
  
  const targetIdx = insertIdx !== -1 ? insertIdx : data.items.length;
  // Insert newEntries if not present
  if (!data.items.some(i => i.id === 'dr_plague')) {
    data.items.splice(targetIdx, 0, ...newEntries);
  }
  
  fs.writeFileSync(p, JSON.stringify(data, null, 2), 'utf8');
  console.log(`Updated ${p}! Items count: ${data.items.length}`);
}
