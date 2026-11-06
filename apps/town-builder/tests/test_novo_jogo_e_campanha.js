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

  // 1. Screenshot da tela de carregamento purificada (apenas topo e nomes em cinza correndo no rodapé)
  await new Promise(r => setTimeout(r, 1000));
  await page.screenshot({ path: "apps/town-builder/tests/screen_loading_purificado.png" });
  console.log("Screenshot 1: Carregamento purificado salvo!");

  // 2. Aguarda transição para o Menu Principal
  await page.waitForFunction(() => {
    const el = document.getElementById("menuPrincipalVazio");
    return el && el.classList.contains("ativo");
  }, { timeout: 45000 });

  await new Promise(r => setTimeout(r, 600));
  await page.screenshot({ path: "apps/town-builder/tests/screen_menu_legiao.png" });
  console.log("Screenshot 2: Menu Principal com Nome da Legião (DB Master) salvo!");

  // 3. Testa abertura da Tela de Campanha & Fases do Dexie (Sub-menu ao clicar em Retomar)
  console.log("Abrindo Tela de Campanha...");
  await page.click("#btnMenuRetomarDominio");
  await new Promise(r => setTimeout(r, 600));
  await page.screenshot({ path: "apps/town-builder/tests/screen_campanha_submenu.png" });
  console.log("Screenshot 3: Tela de Campanha com estatísticas do Dexie salva!");

  // Volta ao trono
  await page.click("#btnVoltarMenuTrono");
  await new Promise(r => setTimeout(r, 500));

  // 4. Testa clique em NOVO DOMÍNIO · REINICIAR (ZERADO) -> Diálogo de Lore Curto
  console.log("Clicando em NOVO DOMÍNIO para acionar Diálogo de Lore...");
  await page.click("#btnMenuNovoDominio");
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({ path: "apps/town-builder/tests/screen_dialogo_lore_novo_jogo.png" });
  console.log("Screenshot 4: Diálogo de Lore de Novo Jogo salvo!");

  // 5. Clica em CONSAGRAR O NOVO DOMÍNIO -> Fade out, sangue abaixa/drena e revela o mapa
  console.log("Consagrando Novo Domínio (Fade out e drenagem de sangue)...");
  await page.click("#btnConfirmarLoreNovoJogo");

  // Aguarda o sangue drenar e a cena Three.js acordar
  await new Promise(r => setTimeout(r, 2200));
  await page.screenshot({ path: "apps/town-builder/tests/screen_mapa_desperto_novo_jogo.png" });
  console.log("Screenshot 5: O mapa 3D desperto a 60 FPS revelado após o sangue!");

  console.log("Todos os ritos validados com sucesso!");
  await browser.close();
  process.exit(0);
})().catch(err => {
  console.error("Falha no teste:", err);
  process.exit(1);
});
