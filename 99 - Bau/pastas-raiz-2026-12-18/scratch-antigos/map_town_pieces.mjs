import fs from 'fs';

const nodes = JSON.parse(fs.readFileSync('./scratch/town_nodes.json', 'utf8'));
const manifestDark = JSON.parse(fs.readFileSync('./apps/fbx-forge/data/manifesto_dark.json', 'utf8'));

console.log('--- Inspecting all town items in manifesto_dark ---');
const townItems = manifestDark.items.filter(x => (x.id || '').includes('town_') || x.sourceGlb === 'low_poly_small_town.glb');

const nodeNames = Object.keys(nodes);

townItems.forEach(item => {
  const id = item.id;
  const currentSrc = item.sourceNode || '';
  const exists = nodeNames.includes(currentSrc);
  
  // Search potential matches
  const baseKey = id.replace(/^(dark_)?town_/, '').toLowerCase();
  const matches = nodeNames.filter(n => n.toLowerCase().includes(baseKey));
  
  console.log(`[${id}] current sourceNode='${currentSrc}' (exists: ${exists}) | matches:`, matches.slice(0, 5));
});
