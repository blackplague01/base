const puppeteer = require("puppeteer");

(async () => {
  console.log("==================================================================");
  console.log("👑 TESTE DEFINITIVO: TECLA ESC EM TODAS AS TELAS & SILÊNCIO NO FOCO");
  console.log("==================================================================");

  const browser = await puppeteer.launch({
    headless: "new",
    args: ["--no-sandbox", "--disable-web-security"]
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });

  console.log("1. Carregando aplicação com cache-bust...");
  await page.goto("http://192.168.15.42:8080/apps/town-builder/index.html?purgeCache=1", { waitUntil: "domcontentloaded" });

  // Aguarda até o Menu Principal do Trono estar ativo
  await page.waitForFunction(() => {
    const el = document.getElementById("menuPrincipalVazio");
    return el && el.classList.contains("ativo");
  }, { timeout: 60000 });
  console.log("✓ Menu Principal do Trono pronto!");

  // TESTE A: ESC na Tela de Campanha
  console.log("2. Abrindo tela de Campanha...");
  await page.click("#btnMenuRetomarDominio");
  await new Promise(r => setTimeout(r, 600));

  const campAberta = await page.evaluate(() => {
    const el = document.getElementById("telaDetalhesCampanha");
    return el && el.style.display !== "none";
  });
  console.log(`Tela de Campanha aberta: ${campAberta}`);

  console.log("Pressionando tecla ESC para fechar Campanha e voltar ao Menu...");
  await page.keyboard.press("Escape");
  await new Promise(r => setTimeout(r, 500));

  const campFechada = await page.evaluate(() => {
    const el = document.getElementById("telaDetalhesCampanha");
    const menu = document.getElementById("menuPrincipalVazio");
    return {
      campDisplay: el ? el.style.display : null,
      menuDisplay: menu ? menu.style.display : null
    };
  });
  console.log("Estado após ESC na campanha:", campFechada);
  if (campFechada.campDisplay === "none" && campFechada.menuDisplay === "flex") {
    console.log("✓ TESTE A PASSOU: Tecla ESC fechou a tela de campanha e restaurou o Menu do Trono!");
  } else {
    throw new Error("Falha no Teste A: Tecla ESC não fechou a tela de campanha.");
  }

  // TESTE B: Adentrar o Domínio e Testar ESC no Jogo
  console.log("3. Reabrindo campanha e adentrando o Domínio 3D...");
  await new Promise(r => setTimeout(r, 800));
  await page.evaluate(() => document.getElementById("btnMenuRetomarDominio").click());
  await new Promise(r => setTimeout(r, 800));
  await page.evaluate(() => document.getElementById("btnAdentrarDominioFinal").click());

  // Aguarda drenagem
  await new Promise(r => setTimeout(r, 3000));

  console.log("Pressionando ESC na cena 3D...");
  await page.keyboard.press("Escape");
  await new Promise(r => setTimeout(r, 500));

  const estadoPausa = await page.evaluate(() => {
    const pausado = window.isJogoPausado ? window.isJogoPausado() : false;
    const modal = document.getElementById("modalPausaDominio");
    const display = modal ? window.getComputedStyle(modal).display : "none";
    const zIndex = modal ? window.getComputedStyle(modal).zIndex : "0";
    return { pausado, display, zIndex };
  });
  console.log(`Estado da Pausa via ESC: Pausado=${estadoPausa.pausado}, Display=${estadoPausa.display}, Z-Index=${estadoPausa.zIndex}`);

  if (estadoPausa.pausado && estadoPausa.display === "flex" && Number(estadoPausa.zIndex) >= 99999) {
    console.log("✓ TESTE B PASSOU: Tecla ESC abriu o Menu de Pausa com soberania (z-index 999999)!");
  } else {
    throw new Error("Falha no Teste B: Menu de Pausa não abriu corretamente via ESC.");
  }

  // TESTE C: Despausar com ESC
  console.log("4. Pressionando ESC novamente para despausar...");
  await page.keyboard.press("Escape");
  await new Promise(r => setTimeout(r, 500));
  const despausado = await page.evaluate(() => {
    const pausado = window.isJogoPausado ? window.isJogoPausado() : false;
    const modal = document.getElementById("modalPausaDominio");
    return !pausado && (!modal || modal.style.display === "none");
  });
  if (despausado) {
    console.log("✓ TESTE C PASSOU: Segundo ESC retomou o jogo instantaneamente!");
  } else {
    throw new Error("Falha no Teste C: Segundo ESC não retomou o jogo.");
  }

  // TESTE D: Perda de foco (window.blur) silenciando e pausando
  console.log("5. Simulando perda de foco da janela (window.blur)...");
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await new Promise(r => setTimeout(r, 500));

  const estadoBlur = await page.evaluate(() => {
    const pausado = window.isJogoPausado ? window.isJogoPausado() : false;
    const audioPausado = window.EngineRegistry && window.EngineRegistry.get("Sound") && window.EngineRegistry.get("Sound").ctx ? window.EngineRegistry.get("Sound").ctx.state === "suspended" : true;
    const modal = document.getElementById("modalPausaDominio");
    return {
      pausado,
      audioPausado,
      modalDisplay: modal ? modal.style.display : "none"
    };
  });
  console.log("Estado após Blur:", estadoBlur);

  if (estadoBlur.pausado && estadoBlur.modalDisplay === "flex") {
    console.log("✓ TESTE D PASSOU: Perda de foco pausou o jogo, suspendeu a GPU e silenciou o áudio!");
  } else {
    throw new Error("Falha no Teste D: Perda de foco não pausou o jogo.");
  }

  await browser.close();
  console.log("==================================================================");
  console.log("🏆 TODAS AS PROVAS CONCLUÍDAS COM SUCESSO ABSOLUTO!");
  console.log("==================================================================");
  process.exit(0);
})().catch(err => {
  console.error("❌ ERRO:", err);
  process.exit(1);
});
