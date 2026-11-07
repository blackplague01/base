import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });

  await page.goto('http://192.168.15.42:8080/apps/town-builder/', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await new Promise(r => setTimeout(r, 2000));

  const estadoDOM = await page.evaluate(() => {
    const loading = document.getElementById('telaCarregamentoVazio');
    const menu = document.getElementById('menuPrincipalVazio');
    const btnDespertar = document.getElementById('btnIniciarCampanha') || document.querySelector('.btn-iniciar');
    return {
      loadingVisivel: loading ? loading.style.display !== 'none' : false,
      menuVisivel: menu ? menu.style.display !== 'none' : false,
      temBtnDespertar: !!btnDespertar,
      btnDespertarId: btnDespertar ? btnDespertar.id : null,
      botoes: Array.from(document.querySelectorAll('button')).map(b => ({ id: b.id, text: b.textContent.trim(), class: b.className }))
    };
  });

  console.log('Estado da Interface Inicial:', JSON.stringify(estadoDOM, null, 2));
  await browser.close();
})();
