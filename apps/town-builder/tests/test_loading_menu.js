const puppeteer = require("puppeteer");

(async () => {
  const browser = await puppeteer.launch({
    headless: "new",
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-web-security"]
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });

  const logs = [];
  page.on("console", msg => logs.push(`[${msg.type()}] ${msg.text()}`));
  page.on("pageerror", err => logs.push(`[PAGEERROR] ${err.message}`));

  console.log("Navegando para http://192.168.15.42:8080/apps/town-builder/ ...");
  await page.goto("http://192.168.15.42:8080/apps/town-builder/?purgeCache=1", { waitUntil: "networkidle2", timeout: 30000 });

  // Aguarda 1 segundo e tira screenshot do loading subindo
  await new Promise(r => setTimeout(r, 1200));
  await page.screenshot({ path: "apps/town-builder/tests/screen_loading_sangue.png" });
  console.log("Screenshot do carregamento com sangue salvo!");

  // Aguarda carregar tudo e transicionar para o menu (cerca de 3-4 segundos)
  await page.waitForFunction(() => {
    const el = document.getElementById("menuPrincipalVazio");
    return el && el.classList.contains("ativo");
  }, { timeout: 20000 }).catch(e => console.log("Aguardando menu:", e.message));

  await new Promise(r => setTimeout(r, 800));
  await page.screenshot({ path: "apps/town-builder/tests/screen_menu_trono_preto.png" });
  console.log("Screenshot do Menu do Trono em Preto sobre o Sangue salvo!");

  // Verifica estado do DOM
  const menuInfo = await page.evaluate(() => {
    const menu = document.getElementById("menuPrincipalVazio");
    const canvas = document.getElementById("bloodCupCanvas");
    const saveResumo = document.getElementById("menuSaveResumoBox");
    return {
      menuVisivel: menu ? window.getComputedStyle(menu).display : null,
      menuAtivo: menu ? menu.classList.contains("ativo") : false,
      canvasWidth: canvas ? canvas.width : null,
      canvasHeight: canvas ? canvas.height : null,
      resumoTexto: saveResumo ? saveResumo.innerText.trim() : null
    };
  });
  console.log("Informações do Menu:", JSON.stringify(menuInfo, null, 2));

  // Simula clique em Retomar Domínio para testar drenagem
  console.log("Clicando em RETOMAR DOMÍNIO...");
  await page.click("#btnMenuRetomarDominio");
  await new Promise(r => setTimeout(r, 1200));

  await page.screenshot({ path: "apps/town-builder/tests/screen_jogo_desperto.png" });
  console.log("Screenshot do Jogo Desperto a 60 FPS salvo!");

  const telaLoadingOculta = await page.evaluate(() => {
    const el = document.getElementById("telaCarregamentoVazio");
    return el ? (el.classList.contains("ocultar") || window.getComputedStyle(el).display === "none") : false;
  });
  console.log("Tela de loading oculta após despertar?", telaLoadingOculta);

  console.log("Logs relevantes do console:", logs.slice(-15));

  await browser.close();
})();
