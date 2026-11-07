const puppeteer = require("puppeteer");

(async () => {
  const browser = await puppeteer.launch({
    headless: "new",
    args: ["--no-sandbox", "--disable-web-security"]
  });
  const page = await browser.newPage();
  page.on("console", m => console.log("[PAGE]", m.text()));
  page.on("pageerror", err => console.log("[PAGEERROR]", err.message));
  page.on("response", res => {
    if (res.status() === 404) {
      console.log("[404 NOT FOUND]", res.url());
    }
  });
  console.log("Iniciando carregamento...");
  await page.goto("http://192.168.15.42:8080/apps/town-builder/index.html?purgeCache=1", { waitUntil: "domcontentloaded" });
  for (let s = 1; s <= 70; s++) {
    await new Promise(r => setTimeout(r, 1000));
    const status = await page.evaluate(() => {
      const menu = document.getElementById("menuPrincipalVazio");
      const prog = window.BloodCupLoading ? window.BloodCupLoading.progressoReal : null;
      const alvo = window.BloodCupLoading ? window.BloodCupLoading.progressoAlvo : null;
      const modo = window.BloodCupLoading ? window.BloodCupLoading.modo : null;
      return {
        menuDisplay: menu ? menu.style.display : null,
        menuClasses: menu ? menu.className : null,
        prog,
        alvo,
        modo
      };
    });
    console.log(`Segundo ${s}:`, JSON.stringify(status));
    if (status.menuClasses && status.menuClasses.includes("ativo")) {
      console.log("Menu ficou ativo no segundo", s);
      break;
    }
  }
  await browser.close();
})().catch(e => {
  console.error("ERRO:", e);
  process.exit(1);
});
