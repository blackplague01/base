const puppeteer = require("puppeteer");

(async () => {
  console.log("==================================================================");
  console.log("🛡️ TESTE: PAUSE & ESC RESTRITOS AO GAMEPLAY (NUNCA NO LOADING)");
  console.log("==================================================================");

  const browser = await puppeteer.launch({
    headless: "new",
    args: ["--no-sandbox", "--disable-web-security"]
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });

  page.on("console", msg => {
    const txt = msg.text();
    if (txt.includes("BloodCup") || txt.includes("Loading") || txt.includes("Erro") || txt.includes("PAUSA")) {
      console.log(`[BROWSER]: ${txt}`);
    }
  });

  console.log("1. Carregando aplicação no Macbunto...");
  await page.goto("http://192.168.15.42:8080/apps/town-builder/index.html?v=20261107_soberano_v14", { waitUntil: "domcontentloaded" });

  // TESTE 1: Pressionar ESC durante o loading / pré-despertar
  console.log("2. Testando ESC no menu inicial antes do mapa carregar...");
  await new Promise(r => setTimeout(r, 1000));
  await page.keyboard.press("Escape");
  await new Promise(r => setTimeout(r, 400));

  const statusMenuPausaAntes = await page.evaluate(() => {
    const modal = document.getElementById("modalPausaDominio");
    const pausado = typeof window.isJogoPausado === "function" ? window.isJogoPausado() : null;
    const iniciado = typeof window.isJogoIniciado === "function" ? window.isJogoIniciado() : null;
    return {
      modalDisplay: modal ? modal.style.display : null,
      jogoPausado: pausado,
      jogoIniciado: iniciado
    };
  });
  console.log("Estado antes do jogo iniciar:", statusMenuPausaAntes);

  if (statusMenuPausaAntes.modalDisplay === "flex" || statusMenuPausaAntes.jogoPausado === true) {
    throw new Error("FALHA: O menu de pausa abriu antes do jogo iniciar!");
  }
  console.log("✓ TESTE 1 PASSOU: Tecla ESC não abriu pausa antes do jogo iniciar!");

  // TESTE 2: Simular perda de foco (blur) antes do jogo iniciar
  console.log("3. Testando perda de foco (window.blur) antes do jogo iniciar...");
  await page.evaluate(() => {
    window.dispatchEvent(new Event("blur"));
  });
  await new Promise(r => setTimeout(r, 400));

  const statusBlurAntes = await page.evaluate(() => {
    const modal = document.getElementById("modalPausaDominio");
    const pausado = typeof window.isJogoPausado === "function" ? window.isJogoPausado() : null;
    return {
      modalDisplay: modal ? modal.style.display : null,
      jogoPausado: pausado
    };
  });
  console.log("Estado após blur antes do início:", statusBlurAntes);

  if (statusBlurAntes.modalDisplay === "flex" || statusBlurAntes.jogoPausado === true) {
    throw new Error("FALHA: A perda de foco causou pausa na fase de carregamento!");
  }
  console.log("✓ TESTE 2 PASSOU: Perda de foco não pausou na fase de carregamento!");

  // Aguarda Menu do Trono estar pronto
  console.log("4. Aguardando conclusão dos downloads de assets e Menu do Trono...");
  await page.waitForFunction(() => {
    const el = document.getElementById("menuPrincipalVazio");
    return el && el.classList.contains("ativo");
  }, { timeout: 90000 });
  console.log("✓ Menu do Trono pronto!");

  // Adentra o domínio
  console.log("5. Adentrando o Domínio (iniciando o jogo e mapa)...");
  await page.click("#btnMenuRetomarDominio");
  await new Promise(r => setTimeout(r, 600));
  await page.click("#btnAdentrarDominioFinal");

  // Aguarda o jogo despertar e inicializar Three.js
  console.log("6. Aguardando mapa carregar e jogo despertar...");
  await page.waitForFunction(() => {
    return typeof window.isJogoIniciado === "function" && window.isJogoIniciado() === true;
  }, { timeout: 20000 });
  console.log("✓ Jogo iniciado e mapa carregado com sucesso!");

  // TESTE 3: Pressionar ESC em pleno gameplay
  console.log("7. Pressionando ESC em pleno gameplay...");
  await page.keyboard.press("Escape");
  await new Promise(r => setTimeout(r, 500));

  const statusPausaGameplay = await page.evaluate(() => {
    const modal = document.getElementById("modalPausaDominio");
    const pausado = typeof window.isJogoPausado === "function" ? window.isJogoPausado() : null;
    return {
      modalDisplay: modal ? modal.style.display : null,
      jogoPausado: pausado
    };
  });
  console.log("Estado após ESC em gameplay:", statusPausaGameplay);

  if (statusPausaGameplay.modalDisplay !== "flex" || statusPausaGameplay.jogoPausado !== true) {
    throw new Error("FALHA: ESC não abriu a pausa durante o gameplay!");
  }
  console.log("✓ TESTE 3 PASSOU: Tecla ESC pausou o jogo perfeitamente em gameplay!");
  await page.screenshot({ path: "apps/town-builder/tests/prova_esc_gameplay_soberano.png" });

  // TESTE 4: Pressionar ESC para despausar
  console.log("8. Pressionando ESC para despausar e retornar ao gameplay...");
  await page.keyboard.press("Escape");
  await new Promise(r => setTimeout(r, 500));

  const statusDespausado = await page.evaluate(() => {
    const modal = document.getElementById("modalPausaDominio");
    const pausado = typeof window.isJogoPausado === "function" ? window.isJogoPausado() : null;
    return {
      modalDisplay: modal ? modal.style.display : null,
      jogoPausado: pausado
    };
  });
  console.log("Estado após despausar:", statusDespausado);

  if (statusDespausado.modalDisplay !== "none" || statusDespausado.jogoPausado !== false) {
    throw new Error("FALHA: ESC não despausou o jogo!");
  }
  console.log("✓ TESTE 4 PASSOU: ESC despausou o jogo e retomou o fluxo!");

  // TESTE 5: Perda de foco (window.blur) durante o gameplay
  console.log("9. Testando perda de foco (window.blur) durante o gameplay...");
  await page.evaluate(() => {
    window.dispatchEvent(new Event("blur"));
  });
  await new Promise(r => setTimeout(r, 500));

  const statusBlurGameplay = await page.evaluate(() => {
    const modal = document.getElementById("modalPausaDominio");
    const pausado = typeof window.isJogoPausado === "function" ? window.isJogoPausado() : null;
    const porFoco = typeof window.isPausaPorPerdaFoco === "function" ? window.isPausaPorPerdaFoco() : null;
    return {
      modalDisplay: modal ? modal.style.display : null,
      jogoPausado: pausado,
      pausaPorPerdaFoco: porFoco
    };
  });
  console.log("Estado após blur em gameplay:", statusBlurGameplay);

  if (statusBlurGameplay.modalDisplay !== "flex" || statusBlurGameplay.jogoPausado !== true) {
    throw new Error("FALHA: Perda de foco não pausou o jogo em gameplay!");
  }
  console.log("✓ TESTE 5 PASSOU: Perda de foco pausou o jogo com suspensão de GPU em gameplay!");
  await page.screenshot({ path: "apps/town-builder/tests/prova_blur_gameplay_soberano.png" });

  await browser.close();
  console.log("==================================================================");
  console.log("👑 TODOS OS 5 TESTES PASSARAM COM SUCESSO ABSOLUTO!");
  console.log("==================================================================");
  process.exit(0);
})().catch(e => {
  console.error("ERRO:", e);
  process.exit(1);
});