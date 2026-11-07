const puppeteer = require("puppeteer");

(async () => {
  console.log("=== DIAGNÓSTICO PROFUNDO: INVESTIGAÇÃO DE ESC E SAÍDA DE FOCO ===");
  const browser = await puppeteer.launch({
    headless: "new",
    args: ["--no-sandbox", "--disable-web-security"]
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });

  page.on("console", msg => console.log(`[CONSOLE ${msg.type()}]: ${msg.text()}`));
  page.on("pageerror", err => console.error(`[PAGE ERROR]: ${err}`));

  console.log("Navegando para URL normal...");
  await page.goto("http://192.168.15.42:8080/apps/town-builder/index.html", { waitUntil: "domcontentloaded" });

  // Aguarda até o Menu do Trono estar ativo
  console.log("Aguardando carregamento e menu...");
  await page.waitForFunction(() => {
    const el = document.getElementById("menuPrincipalVazio");
    return el && el.classList.contains("ativo");
  }, { timeout: 90000 });
  console.log("✓ Menu do Trono pronto!");

  // Inspeciona variáveis expostas
  let estadoInicial = await page.evaluate(() => {
    return {
      isJogoIniciado: typeof window.isJogoIniciado === "function" ? window.isJogoIniciado() : "não existe",
      isJogoPausado: typeof window.isJogoPausado === "function" ? window.isJogoPausado() : "não existe",
      modalPausaDisplay: document.getElementById("modalPausaDominio")?.style.display
    };
  });
  console.log("Estado no Menu do Trono:", estadoInicial);

  // Usuário clica em RETOMAR DOMÍNIO
  console.log("Clicando em RETOMAR DOMÍNIO (#btnMenuRetomarDominio)...");
  await page.click("#btnMenuRetomarDominio");
  await new Promise(r => setTimeout(r, 800));

  let estadoAposRetomar = await page.evaluate(() => {
    const camp = document.getElementById("telaDetalhesCampanha");
    return {
      campDisplay: camp ? camp.style.display : null,
      campClasses: camp ? camp.className : null,
      isJogoIniciado: typeof window.isJogoIniciado === "function" ? window.isJogoIniciado() : "não existe"
    };
  });
  console.log("Estado na tela de Campanha:", estadoAposRetomar);

  // Usuário clica em ADENTRAR DOMÍNIO
  console.log("Clicando em ADENTRAR DOMÍNIO (#btnAdentrarDominioFinal)...");
  await page.click("#btnAdentrarDominioFinal");
  await new Promise(r => setTimeout(r, 2000));

  let estadoAposAdentrar = await page.evaluate(() => {
    const camp = document.getElementById("telaDetalhesCampanha");
    const menu = document.getElementById("menuPrincipalVazio");
    const load = document.getElementById("telaCarregamentoVazio");
    const modalPausa = document.getElementById("modalPausaDominio");
    return {
      isJogoIniciado: typeof window.isJogoIniciado === "function" ? window.isJogoIniciado() : "não existe",
      isJogoPausado: typeof window.isJogoPausado === "function" ? window.isJogoPausado() : "não existe",
      campDisplay: camp ? camp.style.display : null,
      menuDisplay: menu ? menu.style.display : null,
      loadDisplay: load ? load.style.display : null,
      modalPausaDisplay: modalPausa ? modalPausa.style.display : null
    };
  });
  console.log("Estado após Adentrar:", estadoAposAdentrar);

  // Pressiona ESC
  console.log("Pressionando tecla ESC...");
  await page.keyboard.press("Escape");
  await new Promise(r => setTimeout(r, 500));

  let estadoAposEsc = await page.evaluate(() => {
    const modalPausa = document.getElementById("modalPausaDominio");
    return {
      modalPausaDisplay: modalPausa ? modalPausa.style.display : null,
      isJogoPausado: typeof window.isJogoPausado === "function" ? window.isJogoPausado() : "não existe",
      activeElementTag: document.activeElement ? document.activeElement.tagName : null,
      activeElementId: document.activeElement ? document.activeElement.id : null
    };
  });
  console.log("Estado após ESC:", estadoAposEsc);

  // Simula blur (saída de foco)
  console.log("Simulando saída de foco (window.blur e document.hidden)...");
  await page.evaluate(() => {
    window.dispatchEvent(new Event("blur"));
  });
  await new Promise(r => setTimeout(r, 500));

  let estadoAposBlur = await page.evaluate(() => {
    const modalPausa = document.getElementById("modalPausaDominio");
    return {
      modalPausaDisplay: modalPausa ? modalPausa.style.display : null,
      isJogoPausado: typeof window.isJogoPausado === "function" ? window.isJogoPausado() : "não existe",
      isPausaPorPerdaFoco: typeof window.isPausaPorPerdaFoco === "function" ? window.isPausaPorPerdaFoco() : "não existe"
    };
  });
  console.log("Estado após Blur:", estadoAposBlur);

  await page.screenshot({ path: "apps/town-builder/tests/diag_real_estado.png" });
  await browser.close();
  console.log("=== DIAGNÓSTICO FINALIZADO ===");
})().catch(e => {
  console.error("ERRO NO DIAGNÓSTICO:", e);
  process.exit(1);
});