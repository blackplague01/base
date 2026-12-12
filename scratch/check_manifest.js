const fs = require('fs');

const manifestDark = JSON.parse(fs.readFileSync('./apps/fbx-forge/data/manifesto_dark.json', 'utf8'));
console.log("manifest dark keys:", Object.keys(manifestDark));
const items = Array.isArray(manifestDark) ? manifestDark : (manifestDark.assets || manifestDark.itens || manifestDark.models || []);
console.log("items count:", items.length);

const relevant = items.filter(x => 
  (x.id && (x.id.includes("profanador") || x.id.includes("infectado") || x.id.includes("zombie") || x.id.includes("cavaleiro") || x.id.includes("plague") || x.id.includes("monstro") || x.id.includes("tier")))
);
console.log("Relevant items in manifesto_dark:", JSON.stringify(relevant, null, 2));

const sector1 = JSON.parse(fs.readFileSync('./apps/dark/data/maps/sector_01_quarantine.json', 'utf8'));
console.log("sector1 keys:", Object.keys(sector1));
if (sector1.playerConfig) console.log("sector1 playerConfig:", sector1.playerConfig);
if (sector1.entities) console.log("entities:", sector1.entities);
if (sector1.nodes) console.log("nodes count:", sector1.nodes.length);
if (sector1.hostileNPCs) console.log("hostileNPCs:", sector1.hostileNPCs);
