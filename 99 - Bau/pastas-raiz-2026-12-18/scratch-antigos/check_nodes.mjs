import { ProceduralActGenerator } from '../apps/dungeon/js/ProceduralActGenerator.js';

const map = ProceduralActGenerator.generateMapData({ archetypeId: "dungeon_catacombs", gridSize: 44, seed: 12345 });
console.log("Total nós:", map.nodes.length);
console.log("Baús:", map.nodes.filter(n => n.instanceId && n.instanceId.startsWith("bau_")).map(n => ({ id: n.instanceId, pos: n.transform.position, coords: n.gridCoords })));
console.log("Câmaras:", map.chambers);
console.log("Player spawn:", map.playerSpawn);
