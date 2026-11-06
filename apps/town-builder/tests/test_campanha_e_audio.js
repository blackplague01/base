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

  console.log("Navegando para o Void no Macbunto...");
  await page.goto("http://192.168.15.42:8080/apps/town-builder/?purgeCache=1", { waitUntil: "networkidle2", timeout: 30000 });

  // 1. Screenshot da tela de carregamento com os itens reais sendo forjados
  await new Promise(r => setTimeout(r, 1200));
  await page.screenshot({ path: "apps/town-builder/tests/screen_loading_itens_reais.png" });
  console.log("Screenshot do carregamento com itens reais salvo!");

  // 2. Aguarda 100% e transição para o Menu Principal
  await page.waitForFunction(() => {
    const el = document.getElementById("menuPrincipalVazio");
    return el && el.classList.contains("ativo");
  }, { timeout: 20000 });

  await new Promise(r => setTimeout(r, 800));
  await page.screenshot({ path: "apps/town-builder/tests/screen_menu_principal.png" });
  console.log("Screenshot do Menu Principal salvo!");

  // 3. Testa abertura do Modal de Preferências de Áudio
  console.log("Abrindo Preferências & Som...");
  await page.click("#btnMenuPreferenciaAudio");
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({ path: "apps/town-builder/tests/screen_preferencias_audio.png" });
  console.log("Screenshot do Modal de Preferências de Áudio salvo!");

  // Fecha modal de áudio
  await page.click("#btnFecharPreferenciasAudio");
  await new Promise(r => setTimeout(r, 400));

  // 4. Clica em RETOMAR DOMÍNIO para abrir a Tela de Campanha & Detalhes da Partida
  console.log("Clicando em RETOMAR DOMÍNIO para abrir Tela de Campanha...");
  await page.click("#btnMenuRetomarDominio");
  await new Promise(r => setTimeout(r, 600));

  await page.screenshot({ path: "apps/town-builder/tests/screen_tela_campanha_dexie.png" });
  console.log("Screenshot da Tela de Campanha e Fases salvo!");

  // Verifica dados do Dexie renderizados na tela de campanha
  const campanhaInfo = await page.evaluate(() => {
    const el = document.getElementById("telaDetalhesCampanha");
    return {
      visivel: el ? el.classList.contains("ativo") : false,
      casas: document.getElementById("campanhaTotalCasas")?.innerText,
      capacidade: document.getElementById("campanhaCapacidadeHab")?.innerText,
      tier1: document.getElementById("campanhaTier1Qtd")?.innerText,
      tier2: document.getElementById("campanhaTier2Qtd")?.innerText,
      madeira: document.getElementById("campanhaRecMadeira")?.innerText,
      carne: document.getElementById("campanhaRecCarne")?.innerText,
      fase1Badge: document.getElementById("badgeFase1")?.innerText,
      fase2Badge: document.getElementById("badgeFase2")?.innerText
    };
  });
  console.log("Dados do Dexie na Tela de Campanha:", JSON.stringify(campanhaInfo, null, 2));

  // 5. Clica em ADENTRAR O DOMÍNIO para testar a drenagem visceral e despertar 3D
  console.log("Clicando em ADENTRAR O DOMÍNIO...");
  await page.click("#btnAdentrarDominioFinal");
  await new Promise(r => setTimeout(r, 1200));

  await page.screenshot({ path: "apps/town-builder/tests/screen_jogo_apos_campanha.png" });
  console.log("Screenshot do Jogo Desperto salvo!");

  await browser.close();
  console.log("Validação concluída com êxito!");
})();
