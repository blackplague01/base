const puppeteer = require("puppeteer");

(async () => {
  console.log("=== DIAGNÓSTICO EM TEMPO REAL DE ESC E FOCO ===");
  const browser = await puppeteer.launch({
    headless: "new",
    args: ["--no-sandbox", "--disable-web-security"]
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });

  page.on("console", m => console.log("[PAGE]", m.text()));
  page.on("pageerror", e => console.log("[PAGEERROR]", e.message));

  console.log("Navegando...");
  await page.goto("http://192.168.15.42:8080/apps/town-builder/index.html", { waitUntil: "domcontentloaded" });

  console.log("Aguardando 45 segundos para atingir o Menu Principal ou Cena...");
  await new Promise(r => setTimeout(r, 45000));

  const estado1 = await page.evaluate(() => {
    return {
      despertou: typeof window.despertou !== "undefined" ? window.despertou : (window.isJogoPausado ? "tem_fn" : "nao_tem_fn"),
      isJogoPausado: typeof window.isJogoPausado === "function" ? window.isJogoPausado() : null,
      loadingVisible: document.getElementById("telaCarregamentoVazio") ? window.getComputedStyle(document.getElementById("telaCarregamentoVazio")).display : null,
      menuVisible: document.getElementById("menuPrincipalVazio") ? window.getComputedStyle(document.getElementById("menuPrincipalVazio")).display : null,
      campanhaVisible: document.getElementById("telaDetalhesCampanha") ? window.getComputedStyle(document.getElementById("telaDetalhesCampanha")).display : null,
      modalPausaVisible: document.getElementById("modalPausaDominio") ? window.getComputedStyle(document.getElementById("modalPausaDominio")).display : null
    };
  });
  console.log("Estado após 45s:", estado1);
  await page.screenshot({ path: "apps/town-builder/tests/diag_1_pos_loading.png" });

  console.log("Pressionando ESC na fase atual...");
  await page.keyboard.press("Escape");
  await new Promise(r => setTimeout(r, 500));
  const estadoEsc1 = await page.evaluate(() => {
    return {
      isJogoPausado: typeof window.isJogoPausado === "function" ? window.isJogoPausado() : null,
      modalPausaVisible: document.getElementById("modalPausaDominio") ? window.getComputedStyle(document.getElementById("modalPausaDominio")).display : null
    };
  });
  console.log("Estado após ESC na tela inicial:", estadoEsc1);

  // Agora se o menu estiver visível, clica em RETOMAR DOMÍNIO
  if (estado1.menuVisible === "flex") {
    console.log("Clicando em RETOMAR DOMÍNIO...");
    await page.click("#btnMenuRetomarDominio");
    await new Promise(r => setTimeout(r, 1000));
    await page.screenshot({ path: "apps/town-builder/tests/diag_2_campanha.png" });

    console.log("Pressionando ESC na tela de campanha...");
    await page.keyboard.press("Escape");
    await new Promise(r => setTimeout(r, 500));
    const estadoEscCamp = await page.evaluate(() => {
      return {
        campanhaVisible: document.getElementById("telaDetalhesCampanha") ? window.getComputedStyle(document.getElementById("telaDetalhesCampanha")).display : null,
        modalPausaVisible: document.getElementById("modalPausaDominio") ? window.getComputedStyle(document.getElementById("modalPausaDominio")).display : null
      };
    });
    console.log("Estado após ESC na campanha:", estadoEscCamp);

    console.log("Clicando em ADENTRAR O DOMÍNIO...");
    await page.click("#btnAdentrarDominioFinal");
    await new Promise(r => setTimeout(r, 3000));
    await page.screenshot({ path: "apps/town-builder/tests/diag_3_cena_desperta.png" });

    const estadoCena = await page.evaluate(() => {
      return {
        isJogoPausado: typeof window.isJogoPausado === "function" ? window.isJogoPausado() : null,
        loadingDisplay: document.getElementById("telaCarregamentoVazio") ? window.getComputedStyle(document.getElementById("telaCarregamentoVazio")).display : null,
        loadingClasses: document.getElementById("telaCarregamentoVazio") ? document.getElementById("telaCarregamentoVazio").className : null,
        modalPausaVisible: document.getElementById("modalPausaDominio") ? window.getComputedStyle(document.getElementById("modalPausaDominio")).display : null
      };
    });
    console.log("Estado na cena 3D após adentrar:", estadoCena);

    console.log("Pressionando ESC na cena 3D...");
    await page.keyboard.press("Escape");
    await new Promise(r => setTimeout(r, 500));
    const estadoEscCena = await page.evaluate(() => {
      return {
        isJogoPausado: typeof window.isJogoPausado === "function" ? window.isJogoPausado() : null,
        modalPausaVisible: document.getElementById("modalPausaDominio") ? window.getComputedStyle(document.getElementById("modalPausaDominio")).display : null
      };
    });
    console.log("Estado após ESC na cena 3D:", estadoEscCena);
    await page.screenshot({ path: "apps/town-builder/tests/diag_4_cena_esc.png" });
  }

  await browser.close();
  console.log("Diagnóstico concluído!");
})().catch(e => {
  console.error("Erro no diagnóstico:", e);
  process.exit(1);
});
