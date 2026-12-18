import fs from 'fs';

let code = fs.readFileSync('apps/dark/js/main.js', 'utf8');
code = code.replace(
  "this.currentMapId = 'sector_00_safehouse';",
  "const urlParams = (typeof window !== 'undefined' && window.location) ? new URLSearchParams(window.location.search) : null;\n    this.currentMapId = urlParams?.get('map') || 'sector_01_quarantine';"
);
fs.writeFileSync('apps/dark/js/main.js', code, 'utf8');
console.log('✅ apps/dark/js/main.js atualizado com sucesso para iniciar no Setor 01!');
