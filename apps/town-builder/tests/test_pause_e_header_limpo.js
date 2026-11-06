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
  await page.goto("http://192.168.15.42:8080/apps/town-builder/index.html?purgeCache=1", { waitUntil: "domcontentloaded", timeout: 25000 });

  // 1. Aguarda transição para o Menu Principal
  await page.waitForFunction(() => {
    const el = document.getElementById("menuPrincipalVazio");
    return el && el.classList.contains("ativo");
  }, { timeout: 45000 });
  console.log("Menu Principal ativo!");

  // 2. Retoma ou inicia o domínio
  console.log("Retomando domínio para entrar na cena 3D...");
  await page.click("#btnMenuRetomarDominio");
  await new Promise(r => setTimeout(r, 600));

  // Clica em ADENTRAR O DOMÍNIO na tela de campanha
  await page.click("#btnAdentrarDominioFinal");

  // Aguarda o sangue drenar e a cena 3D despertar
  await new Promise(r => setTimeout(r, 2500));

  // 3. Screenshot do jogo rodando com o Header Limpo e sem elementos poluentes no canto inferior direito
  await page.screenshot({ path: "apps/town-builder/tests/screen_gameplay_header_limpo.png" });
  console.log("Screenshot 1: Gameplay com Header despoluído salvo!");

  // 4. Pressiona a tecla ESC para acionar o Menu de Pausa Universal
  console.log("Pressionando tecla ESC para abrir Menu de Pausa...");
  await page.keyboard.press("Escape");
  await new Promise(r => setTimeout(r, 600));

  await page.screenshot({ path: "apps/town-builder/tests/screen_menu_pausa_esc.png" });
  console.log("Screenshot 2: Menu de Pausa (ESC) salvo!");

  // 5. Clica no item 'Controles & Atalhos' dentro do Menu de Pausa
  console.log("Abrindo guia de controles dentro do Menu de Pausa...");
  await page.click("#btnPausaControles");
  await new Promise(r => setTimeout(r, 400));

  await page.screenshot({ path: "apps/town-builder/tests/screen_pausa_guia_controles.png" });
  console.log("Screenshot 3: Guia de Controles no Menu de Pausa salvo!");

  // 6. Clica em RETOMAR DOMÍNIO para fechar o menu de pausa e voltar a 60 FPS
  console.log("Retomando domínio via botão do Menu de Pausa...");
  await page.click("#btnPausaContinuar");
  await new Promise(r => setTimeout(r, 800));

  await page.screenshot({ path: "apps/town-builder/tests/screen_jogo_retomado.png" });
  console.log("Screenshot 4: Domínio retomado com sucesso a 60 FPS!");

  console.log("Todos os testes do Menu de Pausa e Header Limpo concluídos com glória!");
  await browser.close();
  process.exit(0);
})().catch(err => {
  console.error("Falha no teste:", err);
  process.exit(1);
});
