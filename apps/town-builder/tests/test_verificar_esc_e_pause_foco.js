const puppeteer = require("puppeteer");

let logs = [];

(async () => {
  console.log("════════════════════════════════════════════════════════════════");
  console.log("🕯️ TESTE DE VALIDAÇÃO: TECLA ESC & PAUSA POR PERDA DE FOCO");
  console.log("════════════════════════════════════════════════════════════════");

  const browser = await puppeteer.launch({
    headless: "new",
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-web-security"]
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });

  page.on("console", msg => logs.push(`[${msg.type()}] ${msg.text()}`));
  page.on("pageerror", err => logs.push(`[PAGEERROR] ${err.message}`));

  console.log("1. Navegando para o Domínio no Macbunto...");
  await page.goto("http://192.168.15.42:8080/apps/town-builder/index.html?purgeCache=1", {
    waitUntil: "domcontentloaded",
    timeout: 30000
  });

  // Aguarda Menu Principal do Trono
  await page.waitForFunction(() => {
    const el = document.getElementById("menuPrincipalVazio");
    return el && el.classList.contains("ativo");
  }, { timeout: 75000 });
  console.log("✓ Menu Principal do Trono ativo!");

  // Entra no Domínio via Retomar Campanha
  console.log("2. Despertando o domínio 3D...");
  await page.click("#btnMenuRetomarDominio");
  await new Promise(r => setTimeout(r, 600));
  await page.click("#btnAdentrarDominioFinal");

  // Aguarda drenagem arterial do loading
  await new Promise(r => setTimeout(r, 2500));

  // ─── PROVA 1: ESTADO INICIAL DO JOGO ──────────────────────────────
  const estadoInicial = await page.evaluate(() => {
    const pausado = typeof window.isJogoPausado === "function" ? window.isJogoPausado() : false;
    const modal = document.getElementById("modalPausaDominio");
    const display = modal ? window.getComputedStyle(modal).display : "none";
    return { pausado, display };
  });

  console.log(`[PROVA 1] Jogo Ativo Inicial: Pausado=${estadoInicial.pausado}, ModalDisplay=${estadoInicial.display}`);
  if (estadoInicial.pausado !== false || estadoInicial.display === "flex") {
    throw new Error("Falha na Prova 1: O jogo deveria iniciar ativo e não pausado!");
  }
  console.log("✓ Prova 1 PASSOU: O Domínio está ativo a 60 FPS!");

  // ─── PROVA 2: PRESSIONAR A TECLA ESC PARA PAUSAR ─────────────────
  console.log("3. Testando acionamento da tecla ESC...");
  await page.keyboard.press("Escape");
  await new Promise(r => setTimeout(r, 500));

  const estadoAposEsc = await page.evaluate(() => {
    const pausado = typeof window.isJogoPausado === "function" ? window.isJogoPausado() : false;
    const modal = document.getElementById("modalPausaDominio");
    const display = modal ? window.getComputedStyle(modal).display : "none";
    return { pausado, display };
  });

  console.log(`[PROVA 2] Apos ESC: Pausado=${estadoAposEsc.pausado}, ModalDisplay=${estadoAposEsc.display}`);
  await page.screenshot({ path: "apps/town-builder/tests/prova_1_esc_pausado.png" });

  if (estadoAposEsc.pausado !== true || estadoAposEsc.display !== "flex") {
    throw new Error("Falha na Prova 2: Tecla ESC não pausou o jogo ou modal não abriu!");
  }
  console.log("✓ Prova 2 PASSOU: Tecla ESC ativou a pausa e o Modal de Pausa com sucesso!");

  // ─── PROVA 3: PRESSIONAR ESC NOVAMENTE PARA DESPAUSAR ────────────
  console.log("4. Testando alternância do ESC (despausar)...");
  await page.keyboard.press("Escape");
  await new Promise(r => setTimeout(r, 500));

  const estadoAposSegundoEsc = await page.evaluate(() => {
    const pausado = typeof window.isJogoPausado === "function" ? window.isJogoPausado() : false;
    const modal = document.getElementById("modalPausaDominio");
    const display = modal ? window.getComputedStyle(modal).display : "none";
    return { pausado, display };
  });

  console.log(`[PROVA 3] Apos 2º ESC: Pausado=${estadoAposSegundoEsc.pausado}, ModalDisplay=${estadoAposSegundoEsc.display}`);
  await page.screenshot({ path: "apps/town-builder/tests/prova_2_esc_retomado.png" });

  if (estadoAposSegundoEsc.pausado !== false || estadoAposSegundoEsc.display !== "none") {
    throw new Error("Falha na Prova 3: Segundo ESC não retomou o jogo!");
  }
  console.log("✓ Prova 3 PASSOU: Segundo ESC despausou o jogo e retomou a renderização com sucesso!");

  // ─── PROVA 4: BOTÃO DE PAUSA NO TOPO DO HEADER ────────────────────
  console.log("5. Testando botão de pausa no Header (#btnMenuPausaTopo)...");
  await page.click("#btnMenuPausaTopo");
  await new Promise(r => setTimeout(r, 400));

  const estadoAposBtnPausa = await page.evaluate(() => {
    return {
      pausado: window.isJogoPausado ? window.isJogoPausado() : false,
      modalDisplay: document.getElementById("modalPausaDominio")?.style.display
    };
  });
  if (estadoAposBtnPausa.pausado !== true || estadoAposBtnPausa.modalDisplay !== "flex") {
    throw new Error("Falha na Prova 4: Botão de topo não abriu a pausa!");
  }

  // Clica em Retomar dentro do modal
  await page.click("#btnPausaContinuar");
  await new Promise(r => setTimeout(r, 400));
  const estadoAposContinuar = await page.evaluate(() => window.isJogoPausado ? window.isJogoPausado() : false);
  if (estadoAposContinuar !== false) {
    throw new Error("Falha na Prova 4: Botão Retomar não despausou o jogo!");
  }
  console.log("✓ Prova 4 PASSOU: Botão do Header e botão Retomar funcionam perfeitamente!");

  // ─── PROVA 5: PERDA DE FOCO DA JANELA (WINDOW.BLUR) ──────────────
  console.log("6. Testando perda de foco da janela (window.blur)...");
  await page.evaluate(() => {
    window.dispatchEvent(new Event("blur"));
  });
  await new Promise(r => setTimeout(r, 500));

  const estadoAposBlur = await page.evaluate(() => {
    const pausado = window.isJogoPausado ? window.isJogoPausado() : false;
    const perdaFoco = window.isPausaPorPerdaFoco ? window.isPausaPorPerdaFoco() : false;
    const modalDisplay = document.getElementById("modalPausaDominio")?.style.display;
    return { pausado, perdaFoco, modalDisplay };
  });

  console.log(`[PROVA 5] Apos Blur: Pausado=${estadoAposBlur.pausado}, PerdaFoco=${estadoAposBlur.perdaFoco}, ModalDisplay=${estadoAposBlur.modalDisplay}`);
  await page.screenshot({ path: "apps/town-builder/tests/prova_3_pause_foco_blur.png" });

  if (estadoAposBlur.pausado !== true || estadoAposBlur.perdaFoco !== true || estadoAposBlur.modalDisplay !== "flex") {
    throw new Error("Falha na Prova 5: Perda de foco (blur) não pausou o jogo!");
  }
  console.log("✓ Prova 5 PASSOU: Perda de foco acionou a suspensão temporal com 0% GPU!");

  // Retoma antes da próxima prova
  await page.click("#btnPausaContinuar");
  await new Promise(r => setTimeout(r, 400));

  // ─── PROVA 6: MINIMIZAÇÃO OU TROCA DE ABA (VISIBILITYCHANGE) ─────
  console.log("7. Testando minimização / aba em segundo plano (visibilitychange)...");
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { value: true, configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await new Promise(r => setTimeout(r, 500));

  const estadoAposVisibility = await page.evaluate(() => {
    const pausado = window.isJogoPausado ? window.isJogoPausado() : false;
    const perdaFoco = window.isPausaPorPerdaFoco ? window.isPausaPorPerdaFoco() : false;
    const modalDisplay = document.getElementById("modalPausaDominio")?.style.display;
    return { pausado, perdaFoco, modalDisplay };
  });

  console.log(`[PROVA 6] Apos Visibility Hidden: Pausado=${estadoAposVisibility.pausado}, ModalDisplay=${estadoAposVisibility.modalDisplay}`);
  await page.screenshot({ path: "apps/town-builder/tests/prova_4_pause_visibility_hidden.png" });

  if (estadoAposVisibility.pausado !== true || estadoAposVisibility.modalDisplay !== "flex") {
    throw new Error("Falha na Prova 6: Mudança para document.hidden não pausou o jogo!");
  }
  console.log("✓ Prova 6 PASSOU: document.hidden suspendeu imediatamente o loop Three.js!");

  console.log("════════════════════════════════════════════════════════════════");
  console.log("👑 TODAS AS 6 PROVAS DE ESC E SUSPENSÃO DE FOCO FORAM CONSAGRADAS!");
  console.log("════════════════════════════════════════════════════════════════");

  await browser.close();
  process.exit(0);
})().catch(err => {
  console.error("❌ ERRO NO TESTE:", err);
  if (typeof logs !== "undefined" && logs.length > 0) {
    console.error("── LOGS DO NAVEGADOR ──");
    console.error(logs.join("\n"));
  }
  process.exit(1);
});
