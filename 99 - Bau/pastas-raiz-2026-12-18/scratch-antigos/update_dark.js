const fs = require('fs');
let content = fs.readFileSync('apps/dark/js/main.js', 'utf8');

const target = "this.spawnPortalMarker(0, -10.2, 0x84cc16, 'extract_to_safehouse', 'PORTA DE RETORNO À CASA (EXTRAÇÃO)');\r\n        }";
const replacement = `this.spawnPortalMarker(0, -10.2, 0x84cc16, 'extract_to_safehouse', 'PORTA DE RETORNO À CASA (EXTRAÇÃO)');

          // Spawn programado e duplicado a partir dos 2 arquétipos canônicos (Shambler e Runner)
          if (this.targets.length === 0) {
            const patrolPoints = [
              [-7.0, -3.0, false],
              [14.0, -8.0, true],
              [18.0, -24.0, true],
              [-20.0, 6.0, false],
              [0.0, 14.0, false],
              [-12.0, 18.0, false],
              [15.0, 20.0, true],
              [2.0, 28.0, true]
            ];
            patrolPoints.forEach(([px, pz, isRunner]) => {
              this.spawnDynamicInfected(px, pz, isRunner);
            });
          }
        }`;

if (content.includes(target)) {
  content = content.replace(target, replacement);
  fs.writeFileSync('apps/dark/js/main.js', content, 'utf8');
  console.log('Successfully updated dark/js/main.js with programmatic patrol spawners!');
} else {
  console.error('Target not found in dark/js/main.js');
}
