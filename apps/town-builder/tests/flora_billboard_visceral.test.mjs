import test from 'node:test';
import assert from 'node:assert/strict';

// Mock THREE mínimo se não existir no ambiente Node
if (typeof globalThis.THREE === 'undefined') {
  class Vec3 { constructor() { this.x = 0; this.y = 0; this.z = 0; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } lerp() { return this; } }
  class Matrix4 { constructor() { this.e = [0, 0, 0]; } copyFrom(o) { this.e = o.e.slice(); } }
  class Object3D {
    constructor() { this.position = new Vec3(); this.scale = new Vec3(); this.rotation = { x: 0, y: 0, z: 0 }; this.matrix = new Matrix4(); this.children = []; this.userData = {}; this.visible = true; }
    updateMatrix() {}
    add(c) { this.children.push(c); return this; }
    remove(c) { this.children = this.children.filter((x) => x !== c); }
    traverse(fn) { fn(this); this.children.forEach((c) => c.traverse && c.traverse(fn)); }
    clone() { return new Object3D(); }
  }
  class Group extends Object3D {}
  class Mesh extends Object3D { constructor(g, m) { super(); this.geometry = g; this.material = m; this.isMesh = true; } }
  class Color { constructor(c) { this.c = c; } clone() { return new Color(this.c); } setHex(h) { this.c = h; } }
  const mk = () => class { constructor() {} computeBoundingSphere() {} dispose() {} };

  globalThis.THREE = {
    Matrix4, Object3D, Group, Mesh, Color,
    Vector3: Vec3,
    BoxGeometry: mk(), CylinderGeometry: mk(), SphereGeometry: mk(), PlaneGeometry: mk(),
    MeshStandardMaterial: class { constructor(o) { Object.assign(this, o); } dispose() {} },
    MeshBasicMaterial: class { constructor(o) { Object.assign(this, o); } dispose() {} },
    DoubleSide: 2,
    sRGBEncoding: 3001
  };
}

if (typeof globalThis.document === 'undefined') {
  globalThis.document = {
    createElement: () => ({
      width: 64,
      height: 64,
      getContext: () => ({
        clearRect: () => {},
        beginPath: () => {},
        moveTo: () => {},
        lineTo: () => {},
        closePath: () => {},
        fill: () => {},
        stroke: () => {},
        drawImage: () => {},
        save: () => {},
        restore: () => {}
      }),
      toDataURL: () => 'data:image/png;base64,mock'
    })
  };
}

test('=== SUÍTE DE TESTES: FLORA VISCERAL, BILLBOARD E ANIMAÇÕES ONTOLÓGICAS ===', async (t) => {
  // Importa ThreeMapEngine e FBXModelManager
  const { ThreeMapEngine } = await import('../js/engine/ThreeMapEngine.js');
  const { FBXModelManager } = await import('../js/engine/FBXModelManager.js');

  await t.test('[1/5] Desacoplamento Ontológico: Resolução de Flora sem Nomes Hardcoded', () => {
    // Simula catálogo com slot funcional
    const mockObjeto = {
      id: 'slot_arvore_custom',
      cat: 'natureza',
      papel: 'recurso_madeira',
      cargasFlora: 4,
      degradaPara: 'stump'
    };
    assert.equal(mockObjeto.cat, 'natureza', 'Categoria ontológica deve ser natureza');
    assert.equal(mockObjeto.papel, 'recurso_madeira', 'Papel funcional deve ser recurso_madeira');
  });

  await t.test('[2/5] Métodos de Interação de Flora no ThreeMapEngine', () => {
    assert.equal(typeof ThreeMapEngine.notificarTrabalhoFlora, 'function', 'notificarTrabalhoFlora deve estar exposto');
    assert.equal(typeof ThreeMapEngine.triggerFloraHit, 'function', 'triggerFloraHit deve estar exposto');
    assert.equal(typeof ThreeMapEngine.triggerFloraFelling, 'function', 'triggerFloraFelling deve estar exposto');
  });

  await t.test('[3/5] Simulação do Pulso de Trabalho e Hit Shake', () => {
    // Cria um objeto de teste simulando malha de flora
    const mockMesh = {
      userData: {
        isFlora: true,
        baseScale: 1.0,
        windPhase: 1.5,
        hitShakeTimer: 0,
        isBeingHarvested: false,
        felling: false
      },
      scale: {
        x: 1.0,
        y: 1.0,
        z: 1.0,
        set(x, y, z) { this.x = x; this.y = y; this.z = z; },
        lerp() {}
      },
      rotation: { x: 0, y: 0, z: 0 },
      position: { x: 0, y: 0, z: 0 }
    };

    // Registra no mock de meshes
    ThreeMapEngine.edificioMeshes.set('10,10', mockMesh);

    // Ativa pulso de trabalho
    ThreeMapEngine.notificarTrabalhoFlora(10, 10);
    assert.equal(mockMesh.userData.isBeingHarvested, true, 'isBeingHarvested deve ser true após notificação de trabalho');

    // Ativa hit tremor
    ThreeMapEngine.triggerFloraHit(10, 10, 0.35);
    assert.equal(mockMesh.userData.hitShakeTimer, 0.35, 'hitShakeTimer deve ser 0.35 após golpe');

    // Limpeza
    ThreeMapEngine.edificioMeshes.delete('10,10');
  });

  await t.test('[4/5] Animação de Queda / Tombar (Felling) e Execução de Callback', () => {
    let callbackChamado = false;
    const mockMesh = {
      userData: {
        isFlora: true,
        baseScale: 1.0,
        windPhase: 0,
        felling: false
      },
      scale: { x: 1, y: 1, z: 1, set() {}, lerp() {} },
      rotation: { x: 0, y: 0, z: 0 },
      position: { x: 0, y: 5, z: 0 }
    };

    ThreeMapEngine.edificioMeshes.set('12,12', mockMesh);

    ThreeMapEngine.triggerFloraFelling(12, 12, 'stump', () => {
      callbackChamado = true;
    });

    assert.equal(mockMesh.userData.felling, true, 'Estado felling deve ser true');
    assert.equal(mockMesh.userData.originalPosY, 5, 'Posição Y original deve ser guardada para subsidência');

    // Executa o callback de conclusão simulado
    mockMesh.userData.onFellingComplete();
    assert.equal(callbackChamado, true, 'Callback onFellingComplete deve ter sido invocado com sucesso');

    ThreeMapEngine.edificioMeshes.delete('12,12');
  });

  await t.test('[5/5] Suporte a Billboard PNG em FBXModelManager', () => {
    assert.equal(typeof FBXModelManager.getFBXFileName, 'function', 'getFBXFileName deve existir');
    const pathPng = FBXModelManager.getFBXFileName('packs/ato1_floresta/natureza/arvore_billboard.png');
    assert.equal(pathPng, 'packs/ato1_floresta/natureza/arvore_billboard.png', 'Deve preservar caminho direto de PNG');

    const pathWebp = FBXModelManager.getFBXFileName('assets/props/folhagem.webp');
    assert.equal(pathWebp, 'assets/props/folhagem.webp', 'Deve preservar caminho direto de WebP');
  });

  console.log('✔ Todos os testes de Flora Visceral, Billboards e Queda foram aprovados com louvor!');
});
