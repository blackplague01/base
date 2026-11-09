import puppeteer from "puppeteer";

async function run() {
  console.log("=== INICIANDO VERIFICAÇÃO PUPPETEER: PAUSA EM LOADING & TRANSIÇÃO ===");
  const browser = await puppeteer.launch({
    headless: "new",
    args: ["--no-sandbox", "--disable-setuid-sandbox"]
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });

  page.on("console", (msg) => {
    console.log("[BROWSER CONSOLE]", msg.type(), msg.text());
  });
  page.on("pageerror", (err) => {
    console.error("[BROWSER ERROR]", err);
  });

  console.log("1. Navegando para http://localhost:5175/index.html...");
  await page.goto("http://localhost:5175/index.html", { waitUntil: "domcontentloaded", timeout: 15000 });

  // Aguarda EngineRegistry estar pronto
  await page.waitForFunction(() => !!window.EngineRegistry, { timeout: 10000 });
  await new Promise((r) => setTimeout(r, 1000));

  // Verifica estado inicial durante o loading / menu
  const estadoPreloader = await page.evaluate(() => {
    const pauseMgr = window.EngineRegistry ? window.EngineRegistry.get("PauseManager") : null;
    return {
      pauseMgrExiste: !!pauseMgr,
      isPausado: pauseMgr ? pauseMgr.isPausado() : null,
      isEmTransicao: pauseMgr ? pauseMgr.isEmTransicao() : null,
      isDespertou: pauseMgr ? pauseMgr.isDespertou() : null,
      criaturasCount: window.GameState?.criaturas?.length || 0,
      criaturasCoords: (window.GameState?.criaturas || []).map((c) => ({ id: c.id, x: c.x, y: c.y }))
    };
  });

  console.log("Estado no Preloader/Menu:", estadoPreloader);
  if (!estadoPreloader.isPausado) {
    throw new Error("FALHA: O jogo DEVERIA estar pausado no preloader!");
  }
  console.log("✔ [OK] O jogo está estritamente pausado no preloader!");

  // Aguarda mais 1.5s e confere que nenhuma criatura se moveu
  await new Promise((r) => setTimeout(r, 1500));
  const coordsDepois = await page.evaluate(() => {
    return (window.GameState?.criaturas || []).map((c) => ({ id: c.id, x: c.x, y: c.y }));
  });

  console.log("Coordenadas antes:", estadoPreloader.criaturasCoords);
  console.log("Coordenadas depois:", coordsDepois);
  const mudou = JSON.stringify(estadoPreloader.criaturasCoords) !== JSON.stringify(coordsDepois);
  if (mudou && coordsDepois.length > 0) {
    throw new Error("FALHA: NPCs se moveram durante o preloader!");
  }
  console.log("✔ [OK] NPCs perfeitamente congelados durante o loading!");

  // Clica no botão para adentrar o domínio ou despertar após o menu estar pronto
  console.log("2. Aguardando o Menu do Trono emergir após 100% de carregamento...");
  await page.waitForFunction(() => {
    const elMenu = document.getElementById("menuPrincipalVazio");
    return elMenu && elMenu.style.display !== "none";
  }, { timeout: 45000 });

  console.log("Menu do Trono emergiu. Clicando em RETOMAR DOMÍNIO...");
  await page.evaluate(() => {
    const btnRetomar = document.getElementById("btnMenuRetomarDominio");
    if (btnRetomar) {
      btnRetomar.click();
    }
  });

  // Aguarda a tela de campanha abrir e clica em Adentrar o Domínio
  await page.waitForFunction(() => {
    const elCamp = document.getElementById("telaDetalhesCampanha");
    return elCamp && elCamp.style.display !== "none";
  }, { timeout: 5000 });

  console.log("Tela de Campanha aberta. Clicando em ADENTRAR O DOMÍNIO...");
  await page.evaluate(() => {
    const btnAdentrar = document.getElementById("btnAdentrarDominioFinal");
    if (btnAdentrar) {
      btnAdentrar.click();
    }
  });

  // Aguarda a drenagem e o despertar acontecer com garantia soberana
  await page.waitForFunction(() => {
    const pm = window.EngineRegistry ? window.EngineRegistry.get("PauseManager") : null;
    return pm && pm.isDespertou() && !pm.isPausado();
  }, { timeout: 8000 });

  const estadoAposDespertar = await page.evaluate(() => {
    const pauseMgr = window.EngineRegistry ? window.EngineRegistry.get("PauseManager") : null;
    return {
      isPausado: pauseMgr ? pauseMgr.isPausado() : null,
      isDespertou: pauseMgr ? pauseMgr.isDespertou() : null,
      telaLoadingDisplay: document.getElementById("telaCarregamentoVazio")?.style.display
    };
  });
  console.log("Estado após despertar:", estadoAposDespertar);
  if (estadoAposDespertar.isPausado) {
    throw new Error("FALHA: O jogo deveria ter despausado após a drenagem e revelação do mapa!");
  }
  console.log("✔ [OK] Jogo despausado com sucesso quando o mapa foi visualizado!");

  // 3. Testa Mudança de Mapa para Ato II
  console.log("3. Disparando transição de mapa para Ato II (butcher_district)...");
  await page.evaluate(() => {
    // Destrava atos via debug para permitir incursão no Ato II no teste
    if (window.GameState) {
      window.GameState.conquistasAtos = { debugLiberado: true };
    }
    // Dispara a transição soberana de bioma com cortina e suspensão temporal
    if (typeof window.iniciarBiomaSelecionado === "function") {
      window.iniciarBiomaSelecionado("butcher_district", true);
    }
  });

  // Aguarda 100ms para checar se a cortina subiu e se pausou
  await new Promise((r) => setTimeout(r, 100));
  const estadoNaTransicao = await page.evaluate(() => {
    const cortina = document.getElementById("cortinaTransicaoDominio");
    const pauseMgr = window.EngineRegistry ? window.EngineRegistry.get("PauseManager") : null;
    return {
      cortinaVisivel: cortina && cortina.style.display !== "none",
      isPausado: pauseMgr ? pauseMgr.isPausado() : null,
      isEmTransicao: pauseMgr ? pauseMgr.isEmTransicao() : null
    };
  });
  console.log("Estado durante transição de mapa:", estadoNaTransicao);
  if (!estadoNaTransicao.cortinaVisivel || !estadoNaTransicao.isEmTransicao) {
    throw new Error("FALHA: A cortina de transição deveria estar visível e a simulação em suspensão temporal!");
  }
  console.log("✔ [OK] Cortina de transição erguida e simulação pausada com soberania!");

  // Aguarda a transição de mapa e fade-out concluírem com segurança
  console.log("Aguardando conclusão da transição e fade-out da cortina...");
  try {
    await page.waitForFunction(() => {
      const cortina = document.getElementById("cortinaTransicaoDominio");
      const pauseMgr = window.EngineRegistry ? window.EngineRegistry.get("PauseManager") : null;
      return cortina && cortina.style.display === "none" && pauseMgr && !pauseMgr.isEmTransicao();
    }, { timeout: 20000 });
  } catch (errWait) {
    const diagErro = await page.evaluate(() => {
      const cortina = document.getElementById("cortinaTransicaoDominio");
      const pauseMgr = window.EngineRegistry ? window.EngineRegistry.get("PauseManager") : null;
      return {
        cortinaDisplay: cortina?.style?.display,
        cortinaClasses: Array.from(cortina?.classList || []),
        isEmTransicao: pauseMgr ? pauseMgr.isEmTransicao() : null,
        isPausado: pauseMgr ? pauseMgr.isPausado() : null
      };
    });
    console.error("DIAGNÓSTICO ERRO ESPERA CORTINA:", diagErro);
    throw errWait;
  }

  const estadoAposTransicao = await page.evaluate(() => {
    const cortina = document.getElementById("cortinaTransicaoDominio");
    const pauseMgr = window.EngineRegistry ? window.EngineRegistry.get("PauseManager") : null;
    return {
      cortinaDisplay: cortina?.style.display,
      isPausado: pauseMgr ? pauseMgr.isPausado() : null,
      isEmTransicao: pauseMgr ? pauseMgr.isEmTransicao() : null,
      biomaAtivo: window.GameState?.biomaAtivo,
      atoAtual: window.GameState?.atoAtual
    };
  });
  console.log("Estado após transição:", estadoAposTransicao);
  if (estadoAposTransicao.isEmTransicao || estadoAposTransicao.cortinaDisplay !== "none") {
    throw new Error("FALHA: A cortina deveria ter sido recolhida e a simulação retomada!");
  }
  console.log("✔ [OK] Novo mapa do Ato II visualizado e simulação despausada!");

  await browser.close();
  console.log("=== TODOS OS TESTES E2E PUPPETEER DE PAUSA PASSARAM COM SUCESSO! ===");
}

run().catch((err) => {
  console.error("Erro no teste Puppeteer:", err);
  process.exit(1);
});
