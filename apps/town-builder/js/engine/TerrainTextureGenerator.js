/**
 * TERRAIN TEXTURE GENERATOR · O ARQUITETO DO VAZIO (VOID_OS)
 * Sistema Soberano de Geração Procedural de Texturas PBR e Mapas de Relevo (Bump) para Terrenos.
 * Transforma solos planos e lavados em superfícies táteis Dark Fantasy:
 * - Calçada Medieval (Cobblestone): 16 pedras de cantaria irregulares por tile, juntas de argamassa profunda e musgo.
 * - Relva Sombria (Dark Grass): Manto denso de gramíneas, terra úmida, tufos de musgo e vinheta de profundidade.
 * - Terra Batida (Dirt): Sulcos de rodas de carroça, cascalho miúdo, fissuras e clodos de argila.
 * - Solo Corrompido (Corrupted Soil): Fissuras de medula necrótica e emanações abissais.
 * - Demais biomas: Rochas fraturadas, areia sedimentar com dunas e águas abissais com caustics.
 */

class TerrainTextureGeneratorClass {
  constructor() {
    this.cache = new Map();
  }

  /**
   * Gera ou recupera o conjunto de mapas PBR (diffuse, bumpMap) para um tipo de solo
   */
  getMaps(tipo) {
    if (this.cache.has(tipo)) {
      return this.cache.get(tipo);
    }

    if (typeof document === 'undefined' || !THREE.CanvasTexture) {
      const fallback = { map: null, bumpMap: null, roughnessMap: null, bumpScale: 0.45 };
      this.cache.set(tipo, fallback);
      return fallback;
    }

    const size = 256;
    const diffuseCanvas = document.createElement('canvas');
    diffuseCanvas.width = size;
    diffuseCanvas.height = size;
    const dctx = diffuseCanvas.getContext('2d');

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    const bctx = bumpCanvas.getContext('2d');

    const roughnessCanvas = document.createElement('canvas');
    roughnessCanvas.width = size;
    roughnessCanvas.height = size;
    const rctx = roughnessCanvas.getContext('2d');

    if (!dctx || !bctx || !rctx) {
      const fallback = { map: null, bumpMap: null, roughnessMap: null, bumpScale: 0.45 };
      this.cache.set(tipo, fallback);
      return fallback;
    }

    switch (tipo) {
      case 'cobblestone':
        this._desenharCobblestone(dctx, bctx, rctx, size);
        break;
      case 'dungeon_stone':
        this._desenharDungeonStone(dctx, bctx, rctx, size);
        break;
      case 'dungeon_ritual':
        this._desenharDungeonRitual(dctx, bctx, rctx, size);
        break;
      case 'dark_grass':
        this._desenharDarkGrass(dctx, bctx, rctx, size);
        break;
      case 'grass':
        this._desenharGrass(dctx, bctx, rctx, size);
        break;
      case 'dirt':
        this._desenharDirt(dctx, bctx, rctx, size);
        break;
      case 'sand':
        this._desenharSand(dctx, bctx, rctx, size);
        break;
      case 'rock':
        this._desenharRock(dctx, bctx, rctx, size);
        break;
      case 'corrupted_soil':
        this._desenharCorrupted(dctx, bctx, rctx, size);
        break;
      case 'snow':
        this._desenharSnow(dctx, bctx, rctx, size);
        break;
      case 'water_deep':
        this._desenharWater(dctx, bctx, rctx, size, true);
        break;
      case 'water_shallow':
        this._desenharWater(dctx, bctx, rctx, size, false);
        break;
      default:
        this._desenharDarkGrass(dctx, bctx, rctx, size);
    }

    const diffuseTexture = new THREE.CanvasTexture(diffuseCanvas);
    diffuseTexture.wrapS = THREE.RepeatWrapping;
    diffuseTexture.wrapT = THREE.RepeatWrapping;
    if (typeof THREE.sRGBEncoding !== 'undefined') {
      diffuseTexture.encoding = THREE.sRGBEncoding;
    }

    const bumpTexture = new THREE.CanvasTexture(bumpCanvas);
    bumpTexture.wrapS = THREE.RepeatWrapping;
    bumpTexture.wrapT = THREE.RepeatWrapping;

    const roughnessTexture = new THREE.CanvasTexture(roughnessCanvas);
    roughnessTexture.wrapS = THREE.RepeatWrapping;
    roughnessTexture.wrapT = THREE.RepeatWrapping;

    const result = {
      map: diffuseTexture,
      bumpMap: bumpTexture,
      roughnessMap: roughnessTexture,
      bumpScale: tipo === 'cobblestone' ? 0.75 : (tipo === 'rock' ? 0.85 : 0.45)
    };

    this.cache.set(tipo, result);
    return result;
  }

  /**
   * 1. CALÇADA MEDIEVAL DE PEDRAS (COBBLESTONE)
   * Gera pavimento de cantaria feudal composto por uma grade de 4x4 pedras chanfradas
   * com juntas de argamassa profunda, lascas de basalto e musgo nas reentrâncias.
   */
  _desenharCobblestone(dctx, bctx, rctx, size) {
    // Fundo de argamassa úmida e cascalho
    dctx.fillStyle = '#111419';
    dctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#080808';
    bctx.fillRect(0, 0, size, size);
    rctx.fillStyle = '#404040'; // Juntas úmidas mais reflexivas
    rctx.fillRect(0, 0, size, size);

    // Grade de pedras de cantaria (4x4 = 16 pedras principais por tile)
    const rows = 4;
    const cols = 4;
    const cellW = size / cols;
    const cellH = size / rows;

    const stonePalettes = [
      { base: '#363d47', light: '#4d5663', dark: '#22272e' },
      { base: '#2b313a', light: '#424a56', dark: '#1c2026' },
      { base: '#404954', light: '#56616f', dark: '#272d35' },
      { base: '#313740', light: '#474f5b', dark: '#1f242a' }
    ];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        // Deslocamento orgânico e variação de formato
        const seed = (r * 13 + c * 37) % 100;
        const padX = 3 + (seed % 3);
        const padY = 3 + ((seed * 7) % 3);
        const x = c * cellW + padX;
        const y = r * cellH + padY;
        const w = cellW - padX * 2;
        const h = cellH - padY * 2;

        const pal = stonePalettes[(r + c * 2 + seed) % stonePalettes.length];

        // Gradiente convexo da pedra (mais iluminado no canto superior-esquerdo)
        const grad = dctx.createRadialGradient(x + w * 0.35, y + h * 0.35, 2, x + w * 0.5, y + h * 0.5, w * 0.75);
        grad.addColorStop(0, pal.light);
        grad.addColorStop(0.65, pal.base);
        grad.addColorStop(1, pal.dark);

        dctx.fillStyle = grad;
        this._desenharPoligonoArredondado(dctx, x, y, w, h, 4);
        dctx.fill();

        // Chanfro rúnico e bisel (Highlight superior / Sombra inferior)
        dctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
        dctx.lineWidth = 1.5;
        dctx.beginPath();
        dctx.moveTo(x + 2, y + h - 3);
        dctx.lineTo(x + 2, y + 2);
        dctx.lineTo(x + w - 3, y + 2);
        dctx.stroke();

        dctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
        dctx.lineWidth = 1.5;
        dctx.beginPath();
        dctx.moveTo(x + 2, y + h - 2);
        dctx.lineTo(x + w - 2, y + h - 2);
        dctx.lineTo(x + w - 2, y + 2);
        dctx.stroke();

        // Bump map: centro elevado em branco/cinza claro, bordas decrescentes
        const bgrad = bctx.createRadialGradient(x + w * 0.4, y + h * 0.4, 2, x + w * 0.5, y + h * 0.5, w * 0.7);
        bgrad.addColorStop(0, '#e0e0e0');
        bgrad.addColorStop(0.7, '#888888');
        bgrad.addColorStop(1, '#202020');
        bctx.fillStyle = bgrad;
        this._desenharPoligonoArredondado(bctx, x, y, w, h, 4);
        bctx.fill();

        // Roughness map: topo das pedras moderadamente rugoso, pedras gastas mais polidas
        rctx.fillStyle = (seed % 3 === 0) ? '#6a6a6a' : '#a8a8a8';
        this._desenharPoligonoArredondado(rctx, x, y, w, h, 4);
        rctx.fill();

        // Micro-fissuras e lascas de pedra
        if (seed % 3 === 0) {
          dctx.strokeStyle = 'rgba(10, 12, 15, 0.65)';
          dctx.lineWidth = 1;
          dctx.beginPath();
          dctx.moveTo(x + w * 0.2, y + h * 0.3);
          dctx.lineTo(x + w * 0.5, y + h * 0.6);
          dctx.lineTo(x + w * 0.7, y + h * 0.55);
          dctx.stroke();
        }

        // Tufos de musgo estígio nas frestas
        if (seed % 2 === 0) {
          dctx.fillStyle = '#1c3622';
          dctx.beginPath();
          dctx.arc(x + (seed % 4) * 2, y + h, 2.5, 0, Math.PI * 2);
          dctx.fill();

          rctx.fillStyle = '#3a3a3a';
          rctx.beginPath();
          rctx.arc(x + (seed % 4) * 2, y + h, 2.5, 0, Math.PI * 2);
          rctx.fill();
        }
      }
    }

    // Granulação geral de micro-relevo
    this._aplicarRuido(dctx, size, 0.08, true);
    this._aplicarRuido(bctx, size, 0.12, false);
    this._aplicarRuido(rctx, size, 0.08, false);
  }

  /**
   * 1.B LAJES DE PEDRA DE MASMORRA & CRIPTA (DUNGEON STONE)
   * Pavimento de grandes lajes retangulares polidas pelo sangue com sulcos profundos e bisel escuro
   */
  _desenharDungeonStone(dctx, bctx, rctx, size) {
    dctx.fillStyle = '#14171d';
    dctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#0a0a0a';
    bctx.fillRect(0, 0, size, size);
    rctx.fillStyle = '#333333';
    rctx.fillRect(0, 0, size, size);

    // 2x2 Grandes Lajes de Cantaria Pesada por Tile (Padrão 200u Modular)
    const cols = 2;
    const rows = 2;
    const cw = size / cols;
    const ch = size / rows;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * cw + 2;
        const y = r * ch + 2;
        const w = cw - 4;
        const h = ch - 4;

        // Gradiente de relevo e reflexo de pedra úmida
        const g = dctx.createLinearGradient(x, y, x + w, y + h);
        g.addColorStop(0, '#2b303a');
        g.addColorStop(0.5, '#20242c');
        g.addColorStop(1, '#181b22');
        dctx.fillStyle = g;
        dctx.fillRect(x, y, w, h);

        // Bisel de luz e sombra
        dctx.fillStyle = 'rgba(200, 215, 230, 0.15)';
        dctx.fillRect(x, y, w, 2);
        dctx.fillRect(x, y, 2, h);
        dctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
        dctx.fillRect(x, y + h - 2, w, 2);
        dctx.fillRect(x + w - 2, y, 2, h);

        // Bump
        bctx.fillStyle = '#7a7a7a';
        bctx.fillRect(x, y, w, h);
        bctx.fillStyle = '#ffffff';
        bctx.fillRect(x, y, w, 2);
        bctx.fillStyle = '#000000';
        bctx.fillRect(x, y + h - 2, w, 2);

        // Roughness (superfície polida nos centros das lajes)
        rctx.fillStyle = '#555555';
        rctx.fillRect(x, y, w, h);
      }
    }

    this._aplicarRuido(dctx, size, 0.05, true);
    this._aplicarRuido(bctx, size, 0.08, false);
    this._aplicarRuido(rctx, size, 0.05, false);
  }

  /**
   * 1.C PISO RITUAL CONCÊNTRICO DO ABISMO (DUNGEON RITUAL)
   * Círculos rúnicos e inscrições de sacrifício sob alvenaria circular
   */
  _desenharDungeonRitual(dctx, bctx, rctx, size) {
    this._desenharDungeonStone(dctx, bctx, rctx, size);
    const mid = size / 2;

    dctx.strokeStyle = 'rgba(168, 85, 247, 0.45)';
    dctx.lineWidth = 3;
    dctx.beginPath();
    dctx.arc(mid, mid, size * 0.42, 0, Math.PI * 2);
    dctx.stroke();

    dctx.strokeStyle = 'rgba(201, 162, 39, 0.55)';
    dctx.lineWidth = 1.5;
    dctx.beginPath();
    dctx.arc(mid, mid, size * 0.28, 0, Math.PI * 2);
    dctx.stroke();

    // Glifo central
    dctx.fillStyle = 'rgba(239, 68, 68, 0.4)';
    dctx.beginPath();
    dctx.arc(mid, mid, 6, 0, Math.PI * 2);
    dctx.fill();
  }

  /**
   * 2. RELVA SOMBRIA DA FLORESTA NEGRA (DARK GRASS)
   * Solo denso, úmido e musgoso com clodos de terra e lâminas de capim botânico
   */
  _desenharDarkGrass(dctx, bctx, rctx, size) {
    // Base esmeralda escura abissal
    const bgGrad = dctx.createRadialGradient(size / 2, size / 2, 20, size / 2, size / 2, size * 0.75);
    bgGrad.addColorStop(0, '#153323');
    bgGrad.addColorStop(0.7, '#0f261a');
    bgGrad.addColorStop(1, '#091810'); // Vinheta natural nas bordas do tile
    dctx.fillStyle = bgGrad;
    dctx.fillRect(0, 0, size, size);

    bctx.fillStyle = '#404040';
    bctx.fillRect(0, 0, size, size);

    rctx.fillStyle = '#c5c5c5'; // Manto de relva fosco
    rctx.fillRect(0, 0, size, size);

    // Tufos e clodos de terra úmida
    for (let i = 0; i < 45; i++) {
      const tx = (i * 47) % size;
      const ty = (i * 83) % size;
      const r = 4 + (i % 6);
      dctx.fillStyle = i % 2 === 0 ? '#1b402c' : '#0a1a11';
      dctx.beginPath();
      dctx.arc(tx, ty, r, 0, Math.PI * 2);
      dctx.fill();

      bctx.fillStyle = i % 2 === 0 ? '#686868' : '#252525';
      bctx.beginPath();
      bctx.arc(tx, ty, r, 0, Math.PI * 2);
      bctx.fill();

      // Manchas úmidas com menor rugosidade (orvalho estígio)
      rctx.fillStyle = i % 2 === 0 ? '#585858' : '#727272';
      rctx.beginPath();
      rctx.arc(tx, ty, r, 0, Math.PI * 2);
      rctx.fill();
    }

    // Lâminas de grama em traços finos orgânicos
    for (let j = 0; j < 380; j++) {
      const gx = (j * 31 + (j % 7) * 11) % (size - 6) + 3;
      const gy = (j * 59 + (j % 5) * 13) % (size - 8) + 4;
      const len = 3 + (j % 5);
      const angle = -Math.PI / 2 + ((j % 9) - 4) * 0.15;

      const colors = ['#224f36', '#2d6344', '#163825', '#102b1c'];
      dctx.strokeStyle = colors[j % colors.length];
      dctx.lineWidth = 1;
      dctx.beginPath();
      dctx.moveTo(gx, gy);
      dctx.lineTo(gx + Math.cos(angle) * len, gy + Math.sin(angle) * len);
      dctx.stroke();

      bctx.strokeStyle = '#858585';
      bctx.lineWidth = 1;
      bctx.beginPath();
      bctx.moveTo(gx, gy);
      bctx.lineTo(gx + Math.cos(angle) * len, gy + Math.sin(angle) * len);
      bctx.stroke();
    }

    this._aplicarRuido(dctx, size, 0.09, true);
    this._aplicarRuido(bctx, size, 0.14, false);
    this._aplicarRuido(rctx, size, 0.10, false);
  }

  /**
   * 3. GRAMADO VERDE (GRASS)
   */
  _desenharGrass(dctx, bctx, rctx, size) {
    const bgGrad = dctx.createRadialGradient(size / 2, size / 2, 20, size / 2, size / 2, size * 0.75);
    bgGrad.addColorStop(0, '#2b6939');
    bgGrad.addColorStop(0.7, '#20522b');
    bgGrad.addColorStop(1, '#153b1e');
    dctx.fillStyle = bgGrad;
    dctx.fillRect(0, 0, size, size);

    bctx.fillStyle = '#505050';
    bctx.fillRect(0, 0, size, size);

    rctx.fillStyle = '#b8b8b8';
    rctx.fillRect(0, 0, size, size);

    for (let j = 0; j < 350; j++) {
      const gx = (j * 29) % size;
      const gy = (j * 67) % size;
      const len = 4 + (j % 4);
      dctx.strokeStyle = j % 2 === 0 ? '#38854a' : '#1c4726';
      dctx.lineWidth = 1;
      dctx.beginPath();
      dctx.moveTo(gx, gy);
      dctx.lineTo(gx + 1, gy - len);
      dctx.stroke();
    }

    this._aplicarRuido(dctx, size, 0.08, true);
    this._aplicarRuido(bctx, size, 0.12, false);
    this._aplicarRuido(rctx, size, 0.08, false);
  }

  /**
   * 4. TERRA BATIDA / CAMINHO DE SERVOS (DIRT)
   * Solo argiloso compacto com sulcos e poças de água e lama especulares (Stylized Station)
   */
  _desenharDirt(dctx, bctx, rctx, size) {
    // Base marrom terra intensa e contrastada
    const bgGrad = dctx.createRadialGradient(size / 2, size / 2, 20, size / 2, size / 2, size * 0.75);
    bgGrad.addColorStop(0, '#4a3320');
    bgGrad.addColorStop(0.7, '#3d2817');
    bgGrad.addColorStop(1, '#2c1c0f');
    dctx.fillStyle = bgGrad;
    dctx.fillRect(0, 0, size, size);

    bctx.fillStyle = '#484848';
    bctx.fillRect(0, 0, size, size);

    rctx.fillStyle = '#bfbfbf'; // Terra seca moderadamente fosca
    rctx.fillRect(0, 0, size, size);

    // Sulcos orgânicos diagonais (marcas de tração / trilha)
    for (let s = 0; s < 6; s++) {
      const yBase = (s * 45 + 20) % size;
      dctx.strokeStyle = 'rgba(28, 18, 10, 0.45)';
      dctx.lineWidth = 4 + (s % 3);
      dctx.beginPath();
      dctx.moveTo(0, yBase - 8);
      dctx.quadraticCurveTo(size * 0.5, yBase + 8, size, yBase - 4);
      dctx.stroke();

      bctx.strokeStyle = '#222222';
      bctx.lineWidth = 4 + (s % 3);
      bctx.beginPath();
      bctx.moveTo(0, yBase - 8);
      bctx.quadraticCurveTo(size * 0.5, yBase + 8, size, yBase - 4);
      bctx.stroke();

      rctx.strokeStyle = '#555555';
      rctx.lineWidth = 4 + (s % 3);
      rctx.beginPath();
      rctx.moveTo(0, yBase - 8);
      rctx.quadraticCurveTo(size * 0.5, yBase + 8, size, yBase - 4);
      rctx.stroke();
    }

    // Poças de lama e água especulares (Masterpiece: poças que refletem a luz do sol/lua)
    const pocoesLama = [
      { x: size * 0.35, y: size * 0.42, rx: 34, ry: 18, rot: 0.25 },
      { x: size * 0.70, y: size * 0.65, rx: 26, ry: 15, rot: -0.30 }
    ];
    for (const p of pocoesLama) {
      // Diffuse: tonalidade de lama encharcada e espelho escurecido
      const pGradD = dctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.rx);
      pGradD.addColorStop(0, '#181109');
      pGradD.addColorStop(0.7, '#24190f');
      pGradD.addColorStop(1, '#3d2817');
      dctx.fillStyle = pGradD;
      dctx.beginPath();
      dctx.ellipse(p.x, p.y, p.rx, p.ry, p.rot, 0, Math.PI * 2);
      dctx.fill();

      // Bump: suave depressão
      bctx.fillStyle = '#1c1c1c';
      bctx.beginPath();
      bctx.ellipse(p.x, p.y, p.rx, p.ry, p.rot, 0, Math.PI * 2);
      bctx.fill();

      // Roughness escuro (#161616) cria o reflexo especular d'água sob luz
      const pGradR = rctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.rx);
      pGradR.addColorStop(0, '#161616');
      pGradR.addColorStop(0.7, '#2c2c2c');
      pGradR.addColorStop(1, '#959595');
      rctx.fillStyle = pGradR;
      rctx.beginPath();
      rctx.ellipse(p.x, p.y, p.rx, p.ry, p.rot, 0, Math.PI * 2);
      rctx.fill();
    }

    // Cascalhos e seixos incrustados
    for (let p = 0; p < 70; p++) {
      const px = (p * 53) % size;
      const py = (p * 97) % size;
      const r = 1.5 + (p % 3);

      dctx.fillStyle = p % 3 === 0 ? '#635b4f' : '#24170d';
      dctx.beginPath();
      dctx.arc(px, py, r, 0, Math.PI * 2);
      dctx.fill();

      bctx.fillStyle = p % 3 === 0 ? '#999999' : '#181818';
      bctx.beginPath();
      bctx.arc(px, py, r, 0, Math.PI * 2);
      bctx.fill();
    }

    this._aplicarRuido(dctx, size, 0.12, true);
    this._aplicarRuido(bctx, size, 0.16, false);
    this._aplicarRuido(rctx, size, 0.10, false);
  }

  /**
   * 5. AREIA SEDIMENTAR DOURADA (SAND)
   */
  _desenharSand(dctx, bctx, rctx, size) {
    dctx.fillStyle = '#a68532';
    dctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#606060';
    bctx.fillRect(0, 0, size, size);
    rctx.fillStyle = '#c5c5c5';
    rctx.fillRect(0, 0, size, size);

    // Ondulações de dunas
    for (let w = 0; w < 8; w++) {
      const y = w * 32 + 10;
      dctx.strokeStyle = w % 2 === 0 ? 'rgba(214, 181, 96, 0.35)' : 'rgba(117, 92, 33, 0.35)';
      dctx.lineWidth = 3;
      dctx.beginPath();
      dctx.moveTo(0, y);
      dctx.quadraticCurveTo(size * 0.5, y + 10, size, y);
      dctx.stroke();
    }

    this._aplicarRuido(dctx, size, 0.14, true);
    this._aplicarRuido(bctx, size, 0.18, false);
    this._aplicarRuido(rctx, size, 0.12, false);
  }

  /**
   * 6. ENCOSTA ROCHOSA (ROCK)
   */
  _desenharRock(dctx, bctx, rctx, size) {
    dctx.fillStyle = '#313742';
    dctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#505050';
    bctx.fillRect(0, 0, size, size);
    rctx.fillStyle = '#909090';
    rctx.fillRect(0, 0, size, size);

    // Fissuras e placas de ardósia
    for (let f = 0; f < 12; f++) {
      const fx = (f * 43) % size;
      const fy = (f * 71) % size;
      dctx.strokeStyle = '#181c22';
      dctx.lineWidth = 2;
      dctx.beginPath();
      dctx.moveTo(fx, fy);
      dctx.lineTo(fx + 35, fy + 25);
      dctx.stroke();

      bctx.strokeStyle = '#0a0a0a';
      bctx.lineWidth = 2;
      bctx.beginPath();
      bctx.moveTo(fx, fy);
      bctx.lineTo(fx + 35, fy + 25);
      bctx.stroke();

      rctx.strokeStyle = '#353535';
      rctx.lineWidth = 2;
      rctx.beginPath();
      rctx.moveTo(fx, fy);
      rctx.lineTo(fx + 35, fy + 25);
      rctx.stroke();
    }

    this._aplicarRuido(dctx, size, 0.15, true);
    this._aplicarRuido(bctx, size, 0.22, false);
    this._aplicarRuido(rctx, size, 0.14, false);
  }

  /**
   * 7. SOLO CORROMPIDO / VAZIO NECRÓTICO (CORRUPTED SOIL)
   */
  _desenharCorrupted(dctx, bctx, rctx, size) {
    const bgGrad = dctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size * 0.75);
    bgGrad.addColorStop(0, '#240d33');
    bgGrad.addColorStop(0.7, '#180724');
    bgGrad.addColorStop(1, '#0e0314');
    dctx.fillStyle = bgGrad;
    dctx.fillRect(0, 0, size, size);

    bctx.fillStyle = '#303030';
    bctx.fillRect(0, 0, size, size);
    rctx.fillStyle = '#555555'; // Solo abissal vítreo
    rctx.fillRect(0, 0, size, size);

    // Fissuras de essência pulsante
    for (let v = 0; v < 8; v++) {
      const vx = (v * 53) % size;
      const vy = (v * 79) % size;
      dctx.strokeStyle = '#7c2d12';
      dctx.lineWidth = 2.5;
      dctx.beginPath();
      dctx.moveTo(vx, vy);
      dctx.lineTo(vx + 40, vy + 30);
      dctx.stroke();

      dctx.strokeStyle = '#a855f7';
      dctx.lineWidth = 1;
      dctx.beginPath();
      dctx.moveTo(vx, vy);
      dctx.lineTo(vx + 40, vy + 30);
      dctx.stroke();

      rctx.strokeStyle = '#1a1a1a';
      rctx.lineWidth = 2;
      rctx.beginPath();
      rctx.moveTo(vx, vy);
      rctx.lineTo(vx + 40, vy + 30);
      rctx.stroke();
    }

    this._aplicarRuido(dctx, size, 0.12, true);
    this._aplicarRuido(bctx, size, 0.16, false);
    this._aplicarRuido(rctx, size, 0.10, false);
  }

  /**
   * 8. NEVE NÓRDICA (SNOW)
   */
  _desenharSnow(dctx, bctx, rctx, size) {
    dctx.fillStyle = '#d9e3ed';
    dctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#b0b0b0';
    bctx.fillRect(0, 0, size, size);
    rctx.fillStyle = '#909090'; // Crosta de gelo e neve semi-reflexiva
    rctx.fillRect(0, 0, size, size);

    for (let s = 0; s < 8; s++) {
      const y = s * 34 + 10;
      dctx.fillStyle = 'rgba(164, 185, 207, 0.35)';
      dctx.beginPath();
      dctx.arc(size * 0.5, y, 25, 0, Math.PI * 2);
      dctx.fill();
    }

    this._aplicarRuido(dctx, size, 0.06, true);
    this._aplicarRuido(bctx, size, 0.08, false);
    this._aplicarRuido(rctx, size, 0.08, false);
  }

  /**
   * 9. ÁGUAS ABISSAIS (WATER)
   */
  _desenharWater(dctx, bctx, rctx, size, isDeep) {
    const c1 = isDeep ? '#061730' : '#0c3859';
    const c2 = isDeep ? '#0a2347' : '#14517d';
    const grad = dctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, c1);
    grad.addColorStop(1, c2);
    dctx.fillStyle = grad;
    dctx.fillRect(0, 0, size, size);

    bctx.fillStyle = '#606060';
    bctx.fillRect(0, 0, size, size);
    rctx.fillStyle = '#101010'; // Superfície d'água espelhada com baixa rugosidade
    rctx.fillRect(0, 0, size, size);

    // Caustics suaves
    dctx.strokeStyle = isDeep ? 'rgba(56, 189, 248, 0.18)' : 'rgba(125, 211, 252, 0.32)';
    dctx.lineWidth = 2;
    for (let w = 0; w < 6; w++) {
      const y = w * 42 + 20;
      dctx.beginPath();
      dctx.moveTo(0, y);
      dctx.bezierCurveTo(size * 0.33, y - 8, size * 0.66, y + 8, size, y);
      dctx.stroke();
    }

    this._aplicarRuido(dctx, size, 0.05, false);
    this._aplicarRuido(rctx, size, 0.04, false);
  }

  /**
   * Desenha um retângulo com cantos levemente arredondados
   */
  _desenharPoligonoArredondado(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  /**
   * Aplica ruído per-pixel sutil para erradicar o aspecto plástico artificial
   */
  _aplicarRuido(ctx, size, amount, colorVariations) {
    const imgData = ctx.getImageData(0, 0, size, size);
    const data = imgData.data;
    const len = data.length;

    for (let i = 0; i < len; i += 4) {
      const n = (Math.random() - 0.5) * amount * 255;
      data[i] = Math.min(255, Math.max(0, data[i] + n));
      data[i + 1] = Math.min(255, Math.max(0, data[i + 1] + n));
      data[i + 2] = Math.min(255, Math.max(0, data[i + 2] + n));
    }

    ctx.putImageData(imgData, 0, 0);
  }
}

export const TerrainTextureGenerator = new TerrainTextureGeneratorClass();
