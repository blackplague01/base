const puppeteer = require("puppeteer");

(async () => {
  console.log("=== VERIFICAÇÃO VISUAL: MENU DO ESC SEM SCROLL E SEM DOURADO ===");
  const browser = await puppeteer.launch({
    headless: "new",
    args: ["--no-sandbox", "--disable-web-security"]
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });

  page.on("console", msg => {
    const txt = msg.text();
    if (txt.includes("BloodCup") || txt.includes("Loading") || txt.includes("progresso") || txt.includes("Erro") || txt.includes("THREE") || txt.includes("Menu") || txt.includes("ESC")) {
      console.log(`[BROWSER]: ${txt}`);
    }
  });

  console.log("Navegando para o domínio no Macbunto...");
  await page.goto("http://192.168.15.42:8080/apps/town-builder/index.html?v=20261107_limpo_v11", { waitUntil: "domcontentloaded" });

  console.log("Aguardando carregamento e menu inicial...");
  await page.waitForFunction(() => {
    const el = document.getElementById("menuPrincipalVazio");
    return el && el.classList.contains("ativo");
  }, { timeout: 90000 });
  console.log("✓ Menu Principal do Trono ativo!");

  // Adentra o domínio
  console.log("Abrindo tela de campanha...");
  await page.click("#btnMenuRetomarDominio");
  await new Promise(r => setTimeout(r, 600));

  console.log("Adentrando domínio do Ato I...");
  await page.click("#btnAdentrarDominioFinal");

  // Aguarda cena acordar
  await new Promise(r => setTimeout(r, 3000));

  // Pressiona ESC para abrir o Menu de Pausa
  console.log("Pressionando ESC para abrir Menu de Pausa...");
  await page.keyboard.press("Escape");
  await new Promise(r => setTimeout(r, 600));

  // Captura métricas do modal
  const metricas = await page.evaluate(() => {
    const card = document.querySelector(".modal-card-pausa-gotico");
    const grade = document.querySelector(".pausa-acoes-grade");
    const titulo = document.querySelector(".pausa-titulo");
    const btnDestaque = document.querySelector(".btn-pausa-item.destaque");
    return {
      cardClientHeight: card ? card.clientHeight : null,
      cardScrollHeight: card ? card.scrollHeight : null,
      gradeClientHeight: grade ? grade.clientHeight : null,
      gradeScrollHeight: grade ? grade.scrollHeight : null,
      hasScrollCard: card ? card.scrollHeight > card.clientHeight : false,
      hasScrollGrade: grade ? grade.scrollHeight > grade.clientHeight : false,
      gradeOverflow: grade ? window.getComputedStyle(grade).overflowY : null,
      tituloColor: titulo ? window.getComputedStyle(titulo).color : null,
      cardBorderColor: card ? window.getComputedStyle(card).borderColor : null,
      btnDestaqueBg: btnDestaque ? window.getComputedStyle(btnDestaque).backgroundImage : null,
      btnDestaqueBorder: btnDestaque ? window.getComputedStyle(btnDestaque).borderColor : null
    };
  });

  console.log("Métricas do Modal de Pausa:", JSON.stringify(metricas, null, 2));
  await page.screenshot({ path: "apps/town-builder/tests/screen_menu_pausa_sem_scroll_sem_dourado.png" });
  console.log("Screenshot do Menu de Pausa salvo!");

  if (metricas.hasScrollGrade) {
    throw new Error("Falha: A grade de botões ainda apresenta barra de rolagem!");
  }

  // Despausa e captura o jogo rodando com a nova luz neutra (sem dourado) e sem canvas-hud obsoleto
  console.log("Despausando via ESC...");
  await page.keyboard.press("Escape");
  await new Promise(r => setTimeout(r, 1000));

  await page.screenshot({ path: "apps/town-builder/tests/screen_jogo_sem_dourado_sem_obs.png" });
  console.log("Screenshot do Jogo (sem dourado e sem obs) salvo!");

  await browser.close();
  console.log("=== VERIFICAÇÃO CONCLUÍDA COM GLÓRIA! ===");
  process.exit(0);
})().catch(e => {
  console.error("ERRO:", e);
  process.exit(1);
});