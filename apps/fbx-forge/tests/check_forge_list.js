import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 900 });

  console.log('Navegando para o FBX Forja...');
  await page.goto('http://192.168.15.42:8080/apps/fbx-forge/', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await new Promise(r => setTimeout(r, 4000));

  // Clica no botão de carregar domínio do Vazio se a lista estiver vazia
  const carregou = await page.evaluate(async () => {
    const btnVoid = document.getElementById('btnLoadVoidDomain');
    if (btnVoid) btnVoid.click();
    await new Promise(r => setTimeout(r, 2000));
    
    const cards = Array.from(document.querySelectorAll('.model-card')).slice(0, 8).map(c => {
      const idBadge = c.querySelector('.model-card-id-badge')?.textContent?.trim();
      const modelName = c.querySelector('.model-card-name')?.textContent?.trim();
      const papel = c.querySelector('.model-item-papel')?.textContent?.trim();
      const format = c.querySelector('.format-badge')?.textContent?.trim();
      return { idBadge, modelName, format, papel };
    });

    return {
      totalCards: document.querySelectorAll('.model-card').length,
      amostra: cards
    };
  });

  console.log('Cards Renderizados no FBX Forja:', JSON.stringify(carregou, null, 2));

  await page.screenshot({ path: 'apps/fbx-forge/tests/prova_lista_id_modelo.png' });
  console.log('Screenshot salva em apps/fbx-forge/tests/prova_lista_id_modelo.png');

  await browser.close();
})();
