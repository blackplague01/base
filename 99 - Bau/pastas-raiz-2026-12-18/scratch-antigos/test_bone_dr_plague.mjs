import puppeteer from 'puppeteer';
import path from 'path';

const ARTIFACT_DIR = 'C:\\Users\\marcu\\.gemini\\antigravity\\brain\\34a6f845-1bc2-4720-951d-c5f7c606a714';

async function testBoneDrPlague() {
  console.log('🚀 Iniciando verificação no BONE FBX Forge...');
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1500, height: 950 });

  page.on('console', msg => {
    const text = msg.text();
    if (text.includes('BONE') || text.includes('Model') || text.includes('Anim') || text.includes('Error')) {
      console.log(`[BONE CONSOLE] ${text}`);
    }
  });

  const url = 'http://192.168.15.42:8080/apps/fbx-forge/';
  console.log(`📡 Navegando para ${url}...`);
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });

  // Aguarda inicialização do window.FBX_FORGE
  await page.waitForFunction(() => window.FBX_FORGE && window.FBX_FORGE.viewer, { timeout: 25000 });
  console.log('✅ BONE FBX Forge inicializado!');

  // Fecha o splash modal se aberto
  await page.evaluate(() => {
    const splash = document.getElementById('splashOverlay');
    if (splash) splash.classList.add('hidden');
    const modal = document.querySelector('.modal-overlay');
    if (modal) modal.classList.remove('active');
  });

  await new Promise(r => setTimeout(r, 800));

  // Carrega o dr_plague.glb no viewer do BONE
  console.log('🦴 Carregando dr_plague.glb no BONE Studio...');
  const loadResult = await page.evaluate(async () => {
    const forge = window.FBX_FORGE;
    const resp = await fetch('./assets/characters/models/dr_plague.glb');
    if (!resp.ok) return { error: `HTTP ${resp.status}` };

    const arrayBuf = await resp.arrayBuffer();
    const meta = await forge.viewer.loadModelFromBuffer(arrayBuf, 'dr_plague.glb');

    // Ativa exibição de ossos / esqueleto
    forge.viewer.toggleSkeleton();

    // Obtém lista de animações detectadas pelo BONE
    const anims = forge.viewer.currentAnimations.map(a => ({
      name: a.name,
      duration: Number(a.duration.toFixed(2)),
      tracks: a.tracks.length
    }));

    return {
      success: true,
      meta,
      anims,
      isPlaying: forge.viewer.isPlaying,
      activeClip: forge.viewer.activeClipIndex,
      duration: forge.viewer.getClipDuration()
    };
  });

  console.log('📊 Resultado do carregamento no BONE:', JSON.stringify(loadResult, null, 2));

  await new Promise(r => setTimeout(r, 1500));

  // Captura Prova 1: Visualização do Dr. Peste com esqueleto visível no BONE Forge
  const screenshot1 = path.join(ARTIFACT_DIR, 'prova_bone_dr_plague_esqueleto.png');
  await page.screenshot({ path: screenshot1 });
  console.log(`📸 Prova 1 capturada: ${screenshot1}`);

  // Desativa esqueleto para renderização limpa e ajusta ângulo da câmera
  await page.evaluate(() => {
    const forge = window.FBX_FORGE;
    forge.viewer.toggleSkeleton();
    // Inicia rotação suave ou avança animação
    if (forge.viewer.currentMixer) {
      forge.viewer.currentMixer.update(0.5);
    }
  });

  await new Promise(r => setTimeout(r, 800));

  const screenshot2 = path.join(ARTIFACT_DIR, 'prova_bone_dr_plague_viewport.png');
  await page.screenshot({ path: screenshot2 });
  console.log(`📸 Prova 2 capturada: ${screenshot2}`);

  await browser.close();
  console.log('🎉 Verificação concluída com sucesso!');
}

testBoneDrPlague().catch(err => {
  console.error('❌ Falha no teste:', err);
  process.exit(1);
});
