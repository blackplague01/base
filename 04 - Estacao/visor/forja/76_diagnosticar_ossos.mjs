import puppeteer from 'puppeteer-core';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const URL = 'http://localhost:8770/?captura=1';

async function diagnosticarMandibula() {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__BONES__ && window.__BONES__.mandibula, { timeout: 30000 });

  const info = await page.evaluate(() => {
    const b = window.__BONES__;
    const m = b.mandibula;
    const t = b.dentesInferiores;
    return {
      mandibula: {
        name: m.name,
        parent: m.parent ? m.parent.name : null,
        children: m.children ? m.children.map(c => c.name) : [],
        position: [m.position.x, m.position.y, m.position.z],
        rotation: [m.rotation.x, m.rotation.y, m.rotation.z, m.rotation.order],
        quaternion: [m.quaternion.x, m.quaternion.y, m.quaternion.z, m.quaternion.w],
      },
      dentesInferiores: t ? {
        name: t.name,
        parent: t.parent ? t.parent.name : null,
        position: [t.position.x, t.position.y, t.position.z],
        rotation: [t.rotation.x, t.rotation.y, t.rotation.z, t.rotation.order],
      } : null,
    };
  });

  console.log('--- DIAGNÓSTICO DE OSSOS ---');
  console.log(JSON.stringify(info, null, 2));
  await browser.close();
}

diagnosticarMandibula().catch(console.error);
