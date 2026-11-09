/**
 * ══════════════════════════════════════════════════════════════════════════════
 * BLOOD CUP LOADING & VOID MAIN MENU · VOID_OS (O ARQUITETO DO VAZIO)
 * ══════════════════════════════════════════════════════════════════════════════
 * Sistema Soberano de Carregamento Visceral e Menu do Trono.
 * Transforma a tela inteira (celular ou desktop) em um copo/cálice abissal
 * que se preenche progressivamente de sangue carmesim com física de ondas,
 * bolhas arteriais flutuantes e parallax dinâmico ao movimento ou inclinação.
 *
 * Ao atingir 100%, o próprio sangue consagrado serve de mar abissal vivo,
 * sobre o qual emerge o Menu Principal Gótico em Preto e Ouro Velho com
 * resumo dinâmico do Reino salvo no Dexie (IndexedDB), Altar de Biomas e Ações.
 *
 * O Despertar executa a drenagem visceral rápida do líquido, revelando o
 * mundo Three.js pré-aquecido a 60 FPS e cessando todo consumo de GPU do Canvas.
 * ══════════════════════════════════════════════════════════════════════════════
 */

export const BloodCupLoading = {
  // Elementos do DOM
  canvas: null,
  ctx: null,
  container: null,
  elMenu: null,
  elCamadaTextos: null,
  elTelaCampanha: null,
  elModalAudio: null,
  elModalLore: null,
  elInputNomeLegiao: null,
  elBtnGravarNomeLegiao: null,
  elItemAtualNome: null,
  elItemAtualCategoria: null,

  // Estado da Simulação
  width: 0,
  height: 0,
  dpr: 1,
  animId: null,
  ativo: false,
  modo: "CARREGANDO", // "CARREGANDO" | "MENU" | "CAMPANHA" | "DRENANDO" | "MORTO"

  // Progresso do Líquido (0 a 100)
  progressoAtual: 0,
  progressoAlvo: 0,
  alturaLiquido: 0, // Altura calculada da coluna em pixels
  taxaDrenagem: 0,

  // Física de Fluido e Parallax
  tempo: 0,
  inclinacaoX: 0,
  inclinacaoY: 0,
  alvoInclinacaoX: 0,
  alvoInclinacaoY: 0,
  velocidadeInclinacao: 0.05,

  // Partículas (Bolhas e Respingo Arterial)
  bolhas: [],
  gotasRespingo: [],
  maxBolhas: 36,

  // Callbacks e Dados
  diagnosticoAtual: null,
  biomaFaseSelecionada: "dark_forest",
  atoFaseSelecionada: 1,
  onDespertarCallback: null,
  onNovoDominioCallback: null,
  onAbrirAltarCallback: null,
  onAbrirConfigCallback: null,

  /**
   * Inicializa o Cálice de Sangue e escuta eventos de viewport e orientação
   */
  init(config = {}) {
    this.canvas = config.canvas || document.getElementById("bloodCupCanvas");
    this.container = config.container || document.getElementById("telaCarregamentoVazio");
    this.elMenu = config.elMenu || document.getElementById("menuPrincipalVazio");
    this.elCamadaTextos = config.elCamadaTextos || document.getElementById("loadingCamadaTextos");
    this.elTelaCampanha = document.getElementById("telaDetalhesCampanha");
    this.elModalAudio = document.getElementById("modalPreferenciasAudio");
    this.elModalLore = document.getElementById("modalLoreNovoJogo");
    this.elInputNomeLegiao = document.getElementById("inputNomeLegiao");
    this.elBtnGravarNomeLegiao = document.getElementById("btnGravarNomeLegiao");
    this.elItemAtualNome = document.getElementById("loadingItemAtualNome");
    this.elItemAtualCategoria = document.getElementById("loadingItemAtualCategoria");

    this.onDespertarCallback = config.onDespertar || null;
    this.onNovoDominioCallback = config.onNovoDominio || null;
    this.onAbrirAltarCallback = config.onAbrirAltar || null;
    this.onAbrirConfigCallback = config.onAbrirConfig || null;

    if (!this.canvas) {
      console.warn("[BloodCupLoading] Canvas não localizado. Operando em modo desacoplado.");
      return;
    }

    this.ctx = this.canvas.getContext("2d", { alpha: true });
    this.ativo = true;
    this.modo = "CARREGANDO";
    this.progressoAtual = 0;
    this.progressoAlvo = 0;

    this._redimensionar = this._redimensionar.bind(this);
    this._aoMoverPonteiro = this._aoMoverPonteiro.bind(this);
    this._aoMoverOrientacao = this._aoMoverOrientacao.bind(this);
    this._loop = this._loop.bind(this);

    this._redimensionar();
    this._inicializarBolhas();

    window.addEventListener("resize", this._redimensionar, { passive: true });
    window.addEventListener("pointermove", this._aoMoverPonteiro, { passive: true });
    if (window.DeviceOrientationEvent) {
      window.addEventListener("deviceorientation", this._aoMoverOrientacao, { passive: true });
    }

    this.animId = requestAnimationFrame(this._loop);
  },

  /**
   * Adapta as dimensões do Canvas à janela com proteção de High-DPI
   */
  _redimensionar() {
    if (!this.canvas) return;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2); // Limita a 2x para resguardar a GPU mobile
    this.width = window.innerWidth;
    this.height = window.innerHeight;

    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;

    if (this.ctx) {
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
  },

  /**
   * Captura o movimento do mouse/touch para simular a inclinação do cálice (Parallax e Slosh)
   */
  _aoMoverPonteiro(e) {
    if (!this.ativo) return;
    const px = e.clientX || (e.touches && e.touches[0] ? e.touches[0].clientX : this.width / 2);
    const py = e.clientY || (e.touches && e.touches[0] ? e.touches[0].clientY : this.height / 2);

    // Normaliza entre -1 e +1
    this.alvoInclinacaoX = ((px / this.width) - 0.5) * 2;
    this.alvoInclinacaoY = ((py / this.height) - 0.5) * 2;
  },

  /**
   * Suporte a giroscópio do celular (quando disponível)
   */
  _aoMoverOrientacao(e) {
    if (!this.ativo || e.gamma === null) return;
    // gamma: -90 a 90 (inclinação lateral), beta: -180 a 180 (frente/trás)
    const g = Math.max(-45, Math.min(45, e.gamma || 0));
    const b = Math.max(-45, Math.min(45, (e.beta || 0) - 45));
    this.alvoInclinacaoX = g / 45;
    this.alvoInclinacaoY = b / 45;
  },

  /**
   * Popula o pool de bolhas arteriais
   */
  _inicializarBolhas() {
    this.bolhas = [];
    for (let i = 0; i < this.maxBolhas; i++) {
      this.bolhas.push(this._criarBolha(true));
    }
  },

  /**
   * Forja uma bolha de sangue individual com propriedades viscosas
   */
  _criarBolha(aleatorioY = false) {
    const raio = 1.8 + Math.random() * 4.2;
    const hLiquido = Math.max(30, this.alturaLiquido);
    const yBase = this.height;
    const yMin = this.height - hLiquido;
    const y = aleatorioY ? (yMin + Math.random() * (yBase - yMin)) : (yBase + 5 + Math.random() * 10);

    return {
      x: Math.random() * this.width,
      y: y,
      raio: raio,
      velocidadeY: 0.8 + Math.random() * 1.6,
      faseX: Math.random() * Math.PI * 2,
      amplitudeX: 0.5 + Math.random() * 1.5,
      opacidade: 0.3 + Math.random() * 0.55,
      destruida: false
    };
  },

  /**
   * Explode uma bolha ao alcançar a crista de sangue, gerando micro-gotas carmesim
   */
  _estourarBolhaNaCrista(bx, by) {
    const qtd = 3 + Math.floor(Math.random() * 4);
    for (let i = 0; i < qtd; i++) {
      const angulo = -Math.PI * 0.15 - Math.random() * (Math.PI * 0.7);
      const vel = 1.5 + Math.random() * 3.5;
      this.gotasRespingo.push({
        x: bx,
        y: by,
        vx: Math.cos(angulo) * vel + this.inclinacaoX * 1.2,
        vy: Math.sin(angulo) * vel,
        gravidade: 0.18,
        raio: 1.0 + Math.random() * 2.0,
        vida: 1.0,
        decaimento: 0.035 + Math.random() * 0.03
      });
    }
  },

  /**
   * Atualiza a porcentagem de carregamento em tempo real (0 a 100)
   * Telemetria limpa: apenas o ticker cinza no rodapé com o item atual forjado
   */
  setProgress(pct, textoPasso = null, textoLore = null, itemNome = null, itemCategoria = null) {
    this.progressoAlvo = Math.max(0, Math.min(100, pct));

    if (itemNome && this.elItemAtualNome) {
      this.elItemAtualNome.textContent = itemNome;
    }
    if (itemCategoria && this.elItemAtualCategoria) {
      this.elItemAtualCategoria.textContent = itemCategoria;
    }

    // Quando alcança 100%, comuta para a fase do Menu Principal
    if (this.progressoAlvo >= 100 && this.modo === "CARREGANDO") {
      this.progressoAlvo = 100;
      setTimeout(() => {
        if (this.modo === "CARREGANDO") {
          this.transicionarParaMenu();
        }
      }, 400);
    }
  },

  /**
   * Transiciona suavemente do preloader de textos para o Menu Gótico sobre o Sangue
   * A logo com movimento do fundo continua viva; os botões emergem com um fade-in solene
   */
  transicionarParaMenu(saveInfo = null) {
    this.modo = "MENU";

    // Oculta apenas a telemetria de carregamento; a logo animada continua visível e pulsando
    const elRodapeItens = document.getElementById("loadingRodapeItens");
    if (elRodapeItens) {
      elRodapeItens.classList.add("desvanecer");
      setTimeout(() => {
        if (elRodapeItens) elRodapeItens.style.display = "none";
      }, 500);
    }

    // Exibe os botões do Menu Principal sobre o Sangue com FADE IN solene
    if (this.elMenu) {
      this.elMenu.style.display = "flex";
      this.elMenu.classList.remove("ativo");
      void this.elMenu.offsetHeight; // Força reflow limpo
      setTimeout(() => {
        if (this.elMenu && this.modo === "MENU") {
          this.elMenu.classList.add("ativo");
        }
      }, 60);
    }

    // Popula o Card do Save se fornecido
    if (saveInfo) {
      this.diagnosticoAtual = saveInfo;
      this.atualizarResumoSave(saveInfo);
    }
  },

  /**
   * Abre o Diálogo de Lore para Novo Jogo com batismo de legião e drenagem visceral
   */
  abrirDialogoLoreNovoJogo(nomeLegiao, onConfirmarCallback) {
    this.modo = "LORE";

    const elSub = document.getElementById("loreLegiaoNomeTexto");
    if (elSub) {
      const nomeFinal = (nomeLegiao || "Legião dos Sem Nome").trim().toUpperCase();
      elSub.textContent = `CONSAGRAÇÃO DA ${nomeFinal}`;
    }

    const inputLegiaoNovo = document.getElementById("inputNomeLegiaoNovoJogo");
    if (inputLegiaoNovo) {
      inputLegiaoNovo.value = nomeLegiao || "Legião dos Sem Nome";
      inputLegiaoNovo.oninput = () => {
        if (elSub) {
          const nomeDinamico = (inputLegiaoNovo.value || "Legião dos Sem Nome").trim().toUpperCase();
          elSub.textContent = `CONSAGRAÇÃO DA ${nomeDinamico}`;
        }
      };
    }

    if (this.elModalLore) {
      this.elModalLore.style.display = "flex";
      this.elModalLore.classList.remove("desvanecer");
      setTimeout(() => {
        if (this.elModalLore) this.elModalLore.classList.add("ativo");
      }, 10);
    }

    const btnCanc = document.getElementById("btnCancelarLoreNovoJogo");
    if (btnCanc) {
      btnCanc.onclick = () => {
        this.fecharDialogoLoreNovoJogo();
      };
    }

    const btnConf = document.getElementById("btnConfirmarLoreNovoJogo");
    if (btnConf) {
      btnConf.onclick = () => {
        const nomeDigitado = (document.getElementById("inputNomeLegiaoNovoJogo")?.value || "Legião dos Sem Nome").trim();
        if (this.elModalLore) {
          this.elModalLore.classList.add("desvanecer");
        }
        if (this.elMenu) {
          this.elMenu.classList.add("drenando-saida");
        }

        // Drena o sangue visceralmente antes de despertar o mundo 3D
        this.drenarESumir(() => {
          if (this.elModalLore) {
            this.elModalLore.classList.remove("ativo", "desvanecer");
            this.elModalLore.style.display = "none";
          }
          if (this.elMenu) {
            this.elMenu.classList.remove("ativo", "drenando-saida");
            this.elMenu.style.display = "none";
          }
          if (this.container) {
            this.container.classList.add("ocultar");
            this.container.style.display = "none";
          }
          if (typeof onConfirmarCallback === "function") {
            onConfirmarCallback(nomeDigitado);
          }
        });
      };
    }
  },

  /**
   * Fecha o diálogo de Lore e retorna ao Menu do Trono
   */
  fecharDialogoLoreNovoJogo() {
    this.modo = "MENU";
    if (this.elModalLore) {
      this.elModalLore.classList.remove("ativo");
      setTimeout(() => {
        if (this.elModalLore) this.elModalLore.style.display = "none";
      }, 350);
    }
  },

  /**
   * Abre a tela detalhada de Campanha e Mapa de Atos com os registros do Domínio
   */
  abrirTelaCampanha(diag, onAdentrarCallback) {
    this.diagnosticoAtual = diag || this.diagnosticoAtual;
    this.modo = "CAMPANHA";

    // Oculta o menu principal
    if (this.elMenu) {
      this.elMenu.classList.remove("ativo");
      this.elMenu.style.display = "none";
    }

    // Exibe e popula a tela de campanha
    if (this.elTelaCampanha) {
      this.elTelaCampanha.style.display = "flex";
      this.elTelaCampanha.classList.remove("desvanecer");
      setTimeout(() => {
        if (this.elTelaCampanha) this.elTelaCampanha.classList.add("ativo");
      }, 10);
      this.popularTelaCampanha(this.diagnosticoAtual);
    }

    // Configura campo de edição do Nome do Save
    const inputSave = document.getElementById("inputEditarNomeSave");
    const btnSalvar = document.getElementById("btnSalvarNomeSave");
    const feedSave = document.getElementById("feedbackSalvarNomeSave");

    if (inputSave) {
      inputSave.value = this.diagnosticoAtual?.nomeLegiao || "Legião dos Sem Nome";
    }

    if (btnSalvar) {
      btnSalvar.onclick = async (e) => {
        e.stopPropagation();
        const novoNome = (inputSave ? inputSave.value : "").trim() || "Legião dos Sem Nome";
        if (inputSave) inputSave.value = novoNome;
        if (this.diagnosticoAtual) this.diagnosticoAtual.nomeLegiao = novoNome;

        const elCampLegiao = document.getElementById("campanhaNomeLegiao");
        if (elCampLegiao) elCampLegiao.textContent = novoNome;

        try {
          const { default: VoidStorage } = await import("../core/VoidStorage.js");
          await VoidStorage.salvarNomeLegiao(novoNome);
        } catch (err) {
          console.warn("[BloodCupLoading] Falha ao persistir nome do save:", err);
        }

        if (feedSave) {
          feedSave.textContent = "✓ Registro do Domínio consagrado com sucesso!";
          feedSave.classList.add("sucesso");
          setTimeout(() => {
            if (feedSave) {
              feedSave.textContent = "Nome do save vinculado à persistência ativa";
              feedSave.classList.remove("sucesso");
            }
          }, 3000);
        }
      };
    }

    // Configura botões de voltar e adentrar
    const btnVoltar = document.getElementById("btnVoltarMenuTrono");
    if (btnVoltar) {
      btnVoltar.onclick = () => {
        this.fecharTelaCampanha();
      };
    }

    const btnAdentrar = document.getElementById("btnAdentrarDominioFinal");
    if (btnAdentrar) {
      btnAdentrar.onclick = () => {
        if (this.elTelaCampanha) {
          this.elTelaCampanha.classList.add("desvanecer");
        }
        if (this.elMenu) {
          this.elMenu.classList.add("drenando-saida");
        }

        // Drena o sangue visceralmente antes de adentrar a cena 3D
        this.drenarESumir(() => {
          if (this.elTelaCampanha) {
            this.elTelaCampanha.classList.remove("ativo", "desvanecer");
            this.elTelaCampanha.style.display = "none";
          }
          if (this.elMenu) {
            this.elMenu.classList.remove("ativo", "drenando-saida");
            this.elMenu.style.display = "none";
          }
          if (this.container) {
            this.container.classList.add("ocultar");
            this.container.style.display = "none";
          }
          if (typeof onAdentrarCallback === "function") {
            onAdentrarCallback(this.biomaFaseSelecionada, this.atoFaseSelecionada);
          }
        });
      };
    }
  },

  /**
   * Retorna da tela de campanha para o Menu do Trono
   */
  fecharTelaCampanha() {
    this.modo = "MENU";
    if (this.elTelaCampanha) {
      this.elTelaCampanha.classList.remove("ativo");
      this.elTelaCampanha.style.display = "none";
    }
    if (this.elMenu) {
      this.elMenu.style.display = "flex";
      this.elMenu.classList.remove("ativo");
      void this.elMenu.offsetHeight; // Força reflow limpo para o fade in
      setTimeout(() => {
        if (this.elMenu && this.modo === "MENU") {
          this.elMenu.classList.add("ativo");
        }
      }, 60);
    }
  },

  /**
   * Popula a tela de campanha com todos os dados reais do Dexie
   */
  popularTelaCampanha(diag) {
    if (!diag) return;

    // 0. Nome da Legião (DB Master)
    const elLegiao = document.getElementById("campanhaNomeLegiao");
    if (elLegiao) {
      elLegiao.textContent = diag.nomeLegiao || (this.elInputNomeLegiao ? this.elInputNomeLegiao.value : "Legião dos Sem Nome");
    }

    // 1. Info básica
    const elTomo = document.getElementById("campanhaTomoNome");
    if (elTomo) elTomo.textContent = diag.tomoNome || `Tomo ${diag.tomoAtual || 1}`;

    const elBioma = document.getElementById("campanhaBiomaNome");
    if (elBioma) elBioma.textContent = diag.biomaNome || "Ato I · Floresta Negra";

    // 2. Casas e Estruturas
    const totalCasas = diag.estruturas?.totalCasas || 0;
    const capHab = diag.populacao?.capacidadeHabitacional || (totalCasas * 3);
    const totalArmazens = diag.estruturas?.totalArmazens || 0;
    const totalTalho = diag.estruturas?.totalRefinoTalho || 0;

    const elCasas = document.getElementById("campanhaTotalCasas");
    if (elCasas) elCasas.textContent = totalCasas;

    const elCap = document.getElementById("campanhaCapacidadeHab");
    if (elCap) elCap.textContent = capHab;

    const elArm = document.getElementById("campanhaTotalArmazens");
    if (elArm) elArm.textContent = totalArmazens;

    const elTalho = document.getElementById("campanhaTotalTalho");
    if (elTalho) elTalho.textContent = totalTalho;

    // 3. Legião e NPCs
    const t1 = diag.populacao?.porTier?.tier1 || 0;
    const t2 = diag.populacao?.porTier?.tier2 || 0;
    const t3 = diag.populacao?.porTier?.tier3 || 0;

    const elT1 = document.getElementById("campanhaTier1Qtd");
    if (elT1) elT1.textContent = t1;

    const elT2 = document.getElementById("campanhaTier2Qtd");
    if (elT2) elT2.textContent = t2;

    const elT3 = document.getElementById("campanhaTier3Qtd");
    if (elT3) elT3.textContent = t3;

    // 4. Recursos
    const est = diag.estoque || {};
    const elMad = document.getElementById("campanhaRecMadeira");
    if (elMad) elMad.textContent = est.madeira || 0;

    const elCarne = document.getElementById("campanhaRecCarne");
    if (elCarne) elCarne.textContent = est.carneOssos || 0;

    const elCad = document.getElementById("campanhaRecCadaveres");
    if (elCad) elCad.textContent = est.cadaveres || 0;

    const elEss = document.getElementById("campanhaRecEssencia");
    if (elEss) elEss.textContent = est.essencia || 0;

    // 5. Configuração das Fases / Atos
    const cardFase1 = document.getElementById("cardFaseAto1");
    const badgeFase1 = document.getElementById("badgeFase1");
    const fase1Barra = document.getElementById("fase1MetaBarra");
    const fase1Txt = document.getElementById("fase1MetaTexto");

    const cardFase2 = document.getElementById("cardFaseAto2");
    const badgeFase2 = document.getElementById("badgeFase2");
    const fase2Txt = document.getElementById("fase2MetaTexto");

    const ato1Concluido = Boolean(diag.conquistas?.ato1Concluido);
    const ato2Liberado = Boolean(diag.conquistas?.ato2Liberado);
    const madeiraAtual = Math.max(est.madeira || 0, diag.acumulado?.madeira || 0);

    if (fase1Barra) {
      fase1Barra.style.width = `${diag.evolucaoAto?.progressoPct || 38}%`;
    }
    if (fase1Txt) {
      fase1Txt.textContent = ato1Concluido
        ? "✓ Assentamento Consagrado! 3 Casas e Madeira Coletadas."
        : `Meta: ${totalCasas}/3 Casas · ${madeiraAtual}/60 Madeira`;
    }
    if (badgeFase1) {
      badgeFase1.textContent = ato1Concluido ? "✓ CONSAGRADA" : "✓ ATIVA";
    }

    // Configura o Ato II
    if (cardFase2) {
      if (ato2Liberado) {
        cardFase2.classList.remove("bloqueada");
        if (badgeFase2) {
          badgeFase2.className = "fase-badge-status status-conquistada";
          badgeFase2.textContent = "✓ DESBLOQUEADA";
        }
        if (fase2Txt) {
          fase2Txt.textContent = "Liberado para Incursão! Erga a Mesa de Talho e recrute Ceifadores.";
        }
      } else {
        cardFase2.classList.add("bloqueada");
        if (badgeFase2) {
          badgeFase2.className = "fase-badge-status status-bloqueada";
          badgeFase2.textContent = "🔒 SELADA";
        }
        if (fase2Txt) {
          fase2Txt.textContent = `Requer: 3 Casas (${totalCasas}/3) & 60 Madeira (${madeiraAtual}/60)`;
        }
      }
    }

    // Interatividade de seleção de fase
    this._vincularSelecaoFases(ato2Liberado);
  },

  /**
   * Permite alternar a fase selecionada para a incursão
   */
  _vincularSelecaoFases(ato2Liberado) {
    const cardF1 = document.getElementById("cardFaseAto1");
    const cardF2 = document.getElementById("cardFaseAto2");

    if (cardF1) {
      cardF1.onclick = () => {
        this.biomaFaseSelecionada = "dark_forest";
        this.atoFaseSelecionada = 1;
        cardF1.classList.add("selecionada");
        if (cardF2) cardF2.classList.remove("selecionada");
      };
    }

    if (cardF2) {
      cardF2.onclick = () => {
        if (!ato2Liberado) return;
        this.biomaFaseSelecionada = "butcher_district";
        this.atoFaseSelecionada = 2;
        cardF2.classList.add("selecionada");
        if (cardF1) cardF1.classList.remove("selecionada");
      };
    }
  },

  /**
   * Abre o Modal de Preferências de Áudio com referências do Necro original
   */
  abrirPreferenciasAudio(soundSystem) {
    if (!this.elModalAudio) return;
    this.elModalAudio.style.display = "flex";

    const sMusic = document.getElementById("sliderMusicaVolume");
    const vMusic = document.getElementById("valorMusicaVolume");
    const btnMuteMusic = document.getElementById("btnToggleMuteMusica");

    const sSfx = document.getElementById("sliderSfxVolume");
    const vSfx = document.getElementById("valorSfxVolume");
    const btnMuteSfx = document.getElementById("btnToggleMuteSfx");

    const btnHaptic = document.getElementById("btnToggleHaptic");

    if (soundSystem) {
      if (sMusic) {
        sMusic.value = soundSystem.musicVolume;
        if (vMusic) vMusic.textContent = `${Math.round(soundSystem.musicVolume * 100)}%`;
        sMusic.oninput = (e) => {
          soundSystem.setMusicVolume(e.target.value);
          if (vMusic) vMusic.textContent = `${Math.round(e.target.value * 100)}%`;
        };
      }

      if (btnMuteMusic) {
        btnMuteMusic.onclick = () => {
          if (soundSystem.musicVolume > 0) {
            soundSystem._prevMusicVol = soundSystem.musicVolume;
            soundSystem.setMusicVolume(0);
            if (sMusic) sMusic.value = 0;
            if (vMusic) vMusic.textContent = "0%";
            btnMuteMusic.classList.add("ativo");
            btnMuteMusic.textContent = "UNMUTE";
          } else {
            const restaurar = soundSystem._prevMusicVol || 0.5;
            soundSystem.setMusicVolume(restaurar);
            if (sMusic) sMusic.value = restaurar;
            if (vMusic) vMusic.textContent = `${Math.round(restaurar * 100)}%`;
            btnMuteMusic.classList.remove("ativo");
            btnMuteMusic.textContent = "MUTE";
          }
        };
      }

      if (sSfx) {
        sSfx.value = soundSystem.sfxVolume;
        if (vSfx) vSfx.textContent = `${Math.round(soundSystem.sfxVolume * 100)}%`;
        sSfx.oninput = (e) => {
          soundSystem.setSfxVolume(e.target.value);
          if (vSfx) vSfx.textContent = `${Math.round(e.target.value * 100)}%`;
        };
      }

      if (btnMuteSfx) {
        btnMuteSfx.onclick = () => {
          if (soundSystem.sfxVolume > 0) {
            soundSystem._prevSfxVol = soundSystem.sfxVolume;
            soundSystem.setSfxVolume(0);
            if (sSfx) sSfx.value = 0;
            if (vSfx) vSfx.textContent = "0%";
            btnMuteSfx.classList.add("ativo");
            btnMuteSfx.textContent = "UNMUTE";
          } else {
            const rest = soundSystem._prevSfxVol || 0.8;
            soundSystem.setSfxVolume(rest);
            if (sSfx) sSfx.value = rest;
            if (vSfx) vSfx.textContent = `${Math.round(rest * 100)}%`;
            btnMuteSfx.classList.remove("ativo");
            btnMuteSfx.textContent = "MUTE";
          }
        };
      }

      if (btnHaptic) {
        btnHaptic.classList.toggle("ativo", soundSystem.hapticAtivo);
        btnHaptic.textContent = soundSystem.hapticAtivo ? "ATIVO" : "INATIVO";
        btnHaptic.onclick = () => {
          soundSystem.setHaptic(!soundSystem.hapticAtivo);
          btnHaptic.classList.toggle("ativo", soundSystem.hapticAtivo);
          btnHaptic.textContent = soundSystem.hapticAtivo ? "ATIVO" : "INATIVO";
        };
      }
    }

    const fechar = () => {
      this.fecharPreferenciasAudio();
    };

    const btnX = document.getElementById("btnFecharPreferenciasAudio");
    if (btnX) btnX.onclick = fechar;

    const btnSalvar = document.getElementById("btnSalvarFecharAudio");
    if (btnSalvar) btnSalvar.onclick = fechar;
  },

  /**
   * Fecha o Modal de Áudio
   */
  fecharPreferenciasAudio() {
    if (this.elModalAudio) {
      this.elModalAudio.style.display = "none";
    }
  },

  /**
   * Popula o card do botão "RETOMAR DOMÍNIO" com os dados canônicos lidos do Dexie
   */
  atualizarResumoSave(info = {}) {
    const elCard = document.getElementById("menuSaveResumoBox");
    if (!elCard) return;

    const temSave = info.temSaveValido !== false;
    const tomoNome = info.tomoNome || `Tomo ${info.tomoAtual || 1}`;
    const atoAtual = info.atoAtual || 1;
    const biomaNome = info.biomaNome || "Floresta Negra";
    const biomaIcone = info.biomaIcone || (atoAtual === 2 ? "🩸" : atoAtual === 3 ? "🧪" : "🌲");

    const totalCasas = info.estruturas?.totalCasas || 0;
    const capacidadeHab = info.populacao?.capacidadeHabitacional || (totalCasas * 3);
    const totalCriaturas = info.populacao?.totalCriaturas ?? (info.totalCriaturas || 0);
    const totalArmazens = info.estruturas?.totalArmazens || 0;

    const estoque = info.estoque || {};
    const madeira = estoque.madeira || 0;
    const carne = estoque.carneOssos || 0;
    const cadaveres = estoque.cadaveres || 0;
    const essencia = estoque.essencia || 0;

    const objetivoTexto = info.evolucaoAto?.objetivoTexto || (info.conquistas?.ato1Concluido ? "Ato I Consagrado ✓" : `Ato ${atoAtual}: Em Expansão`);
    const progressoPct = Math.min(100, Math.max(0, info.evolucaoAto?.progressoPct || (temSave ? 35 : 0)));

    if (!temSave) {
      elCard.innerHTML = `
        <div class="save-resumo-virgem">
          <span>✨ Nenhum reino prévio gravado no Dexie · Consagrar Solo Primordial</span>
        </div>
      `;
      return;
    }

    elCard.innerHTML = `
      <div class="save-resumo-linha">
        <span class="save-resumo-tomo">📖 ${tomoNome} · Ato ${atoAtual}</span>
        <span class="save-resumo-bioma">${biomaIcone} ${biomaNome}</span>
      </div>
      <div class="save-resumo-fisico">
        <span class="save-stat-tag" title="Habitações no Mapa">🏚 ${totalCasas} Casas (Cap. ${capacidadeHab})</span>
        <span class="save-stat-tag" title="Criaturas Vivas">👥 ${totalCriaturas} Almas</span>
        ${totalArmazens > 0 ? `<span class="save-stat-tag" title="Armazéns">🌾 ${totalArmazens} Depósitos</span>` : ""}
      </div>
      <div class="save-resumo-status">
        <span class="save-stat-item" title="Madeira">🪵 ${madeira}</span>
        <span class="save-stat-item" title="Carne e Ossos">🥩 ${carne}</span>
        <span class="save-stat-item" title="Cadáveres">💀 ${cadaveres}</span>
        <span class="save-stat-item" title="Essência">🔮 ${essencia}</span>
      </div>
      <div class="save-resumo-progresso-box">
        <div class="save-resumo-progresso-topo">
          <span class="save-objetivo-txt">${objetivoTexto}</span>
          <span class="save-objetivo-pct">${progressoPct}%</span>
        </div>
        <div class="save-progresso-trilho">
          <div class="save-progresso-preenchimento" style="width: ${progressoPct}%;"></div>
        </div>
      </div>
    `;
  },

  /**
   * Dispara o ritual de drenagem visceral do sangue, sucção do cálice e despertar da cena 3D
   */
  drenarESumir(onComplete) {
    if (this.modo === "DRENANDO" || this.modo === "MORTO") return;
    this.modo = "DRENANDO";
    this.taxaDrenagem = 2.5;

    // Dispara retorno tátil (vibração móvel)
    if (typeof navigator !== "undefined" && navigator.vibrate) {
      navigator.vibrate([40, 70, 110]);
    }

    // Oculta o menu suavemente
    if (this.elMenu) {
      this.elMenu.classList.add("drenando-saida");
    }

    let executou = false;
    const concluirDrenagem = () => {
      if (executou) return;
      executou = true;
      this.destruir();
      if (typeof onComplete === "function") {
        onComplete();
      }
    };

    // Trava de segurança soberana: nunca deixa a drenagem presa no limbo
    const safetyTimer = setTimeout(concluirDrenagem, 1000);

    // Aguarda o líquido esvaziar por completo (drenagem acelerada)
    const checarDrenado = () => {
      if (executou) return;
      if (this.progressoAtual <= 2.0) {
        clearTimeout(safetyTimer);
        concluirDrenagem();
      } else {
        requestAnimationFrame(checarDrenado);
      }
    };
    requestAnimationFrame(checarDrenado);
  },

  /**
   * Destrói a simulação de sangue e liberta 100% da GPU para o Three.js
   */
  destruir() {
    this.ativo = false;
    this.modo = "MORTO";

    if (this.animId) {
      cancelAnimationFrame(this.animId);
      this.animId = null;
    }

    window.removeEventListener("resize", this._redimensionar);
    window.removeEventListener("pointermove", this._aoMoverPonteiro);
    if (window.DeviceOrientationEvent) {
      window.removeEventListener("deviceorientation", this._aoMoverOrientacao);
    }

    if (this.container) {
      this.container.classList.add("ocultar");
      this.container.style.display = "none";
    }

    if (this.elTelaCampanha) {
      this.elTelaCampanha.classList.remove("ativo");
      this.elTelaCampanha.style.display = "none";
    }

    if (this.elModalLore) {
      this.elModalLore.classList.remove("ativo");
      this.elModalLore.style.display = "none";
    }

    if (this.elMenu) {
      this.elMenu.classList.remove("ativo");
      this.elMenu.style.display = "none";
    }

    // Esvazia pools para liberar memória
    this.bolhas = [];
    this.gotasRespingo = [];
    if (this.ctx && this.canvas) {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
  },

  /**
   * O carregamento não deve ser interrompido por perda de foco para não travar os pipelines de download de assets
   */
  pausar() {
    // Intencionalmente mantido contínuo durante o carregamento para evitar corrupção e engasgos nos loaders
  },

  /**
   * Restaura o loop de desenho do cálice ao recuperar o foco
   */
  retomar() {
    // No-op de proteção
  },

  /**
   * Loop Principal de Animação do Sangue (Canvas 2D Visceral)
   */
  _loop() {
    if (!this.ativo || !this.ctx || this.pausado || this.modo === "MORTO") return;

    this.tempo += 0.04;

    // 1. Interpolação suave do progresso e amortecimento da inclinação (slosh)
    if (this.modo === "DRENANDO") {
      this.taxaDrenagem += 0.35; // Aceleração gravitacional da drenagem visceral
      this.progressoAtual = Math.max(0, this.progressoAtual - this.taxaDrenagem);
    } else {
      // Subida orgânica suave em direção ao alvo
      this.progressoAtual += (this.progressoAlvo - this.progressoAtual) * 0.08;
    }

    this.inclinacaoX += (this.alvoInclinacaoX - this.inclinacaoX) * this.velocidadeInclinacao;
    this.inclinacaoY += (this.alvoInclinacaoY - this.inclinacaoY) * this.velocidadeInclinacao;

    // 2. Calcula a altura da coluna de líquido
    // Em 100%, preenche 96% no modo carregando ou 98% no modo menu para manter a crista espumosa visível ao topo
    const proporcao = this.progressoAtual / 100;
    const alturaAlvoPx = this.height * Math.min(1.0, Math.max(0, proporcao));
    this.alturaLiquido = alturaAlvoPx;

    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // Se ainda não começou, limpa e aguarda
    if (this.alturaLiquido <= 0.5) {
      if (this.modo !== "MORTO") {
        this.animId = requestAnimationFrame(this._loop);
      }
      return;
    }

    // 3. Renderiza a Coluna de Sangue com Ondas Senoidais e Parallax
    this._renderizarColunaSangue(ctx);

    // 4. Renderiza Bolhas Arteriais
    this._renderizarBolhas(ctx);

    // 5. Renderiza Gotículas e Respingos da Crista
    this._renderizarRespingos(ctx);

    this.animId = requestAnimationFrame(this._loop);
  },

  /**
   * Desenha o fluido carmesim com dupla crista senoidal, gradiente arterial e reflexo vítreo
   */
  _renderizarColunaSangue(ctx) {
    const W = this.width;
    const H = this.height;
    const baseH = H - this.alturaLiquido;

    // Inclinação lateral em pixels (efeito de segurar e girar o copo)
    const deltaSlosh = this.inclinacaoX * (W * 0.045);
    const amplitudeOnda1 = Math.min(18, 6 + (this.alturaLiquido / H) * 12);
    const amplitudeOnda2 = amplitudeOnda1 * 0.45;

    ctx.save();

    // Cria caminho da coluna de fluido
    ctx.beginPath();
    ctx.moveTo(0, H);

    const pontos = 40;
    const passo = W / pontos;

    for (let i = 0; i <= pontos; i++) {
      const x = i * passo;
      const t = x / W; // 0 a 1

      // Deslocamento por inclinação (slosh 2.5D)
      const sloshOffset = (t - 0.5) * deltaSlosh * 2;

      // Ondas senoidais combinadas para textura viscosa
      const seno1 = Math.sin(this.tempo * 1.5 + x * 0.012) * amplitudeOnda1;
      const seno2 = Math.cos(-this.tempo * 2.2 + x * 0.024) * amplitudeOnda2;
      const pulsoCardio = Math.sin(this.tempo * 0.8) * (this.modo === "MENU" ? 3.5 : 1.5);

      const y = baseH + sloshOffset + seno1 + seno2 + pulsoCardio;

      if (i === 0) {
        ctx.lineTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }

    ctx.lineTo(W, H);
    ctx.closePath();

    // Gradiente Arterial Profundo: Fundo negro/abissal -> Vermelho carmesim -> Crista viva
    const gradSangue = ctx.createLinearGradient(0, H, 0, Math.max(0, baseH - 20));
    gradSangue.addColorStop(0.0, "rgba(10, 1, 3, 0.98)");
    gradSangue.addColorStop(0.4, "rgba(75, 4, 12, 0.96)");
    gradSangue.addColorStop(0.8, "rgba(145, 12, 26, 0.94)");
    gradSangue.addColorStop(1.0, "rgba(205, 20, 42, 0.96)");

    ctx.fillStyle = gradSangue;
    ctx.fill();

    // Linha de Crista Iluminada (Espuma arterial e brilho superficial)
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "rgba(255, 60, 85, 0.75)";
    ctx.shadowColor = "#ff1a35";
    ctx.shadowBlur = 14;
    ctx.stroke();

    // Borda secundária mais fina com brilho branco/rosado
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = "rgba(255, 210, 220, 0.85)";
    ctx.shadowBlur = 4;
    ctx.stroke();

    ctx.restore();

    // Sutil vinheta e reflexo de copo nas bordas laterais
    this._renderizarReflexoVidroCopo(ctx, W, H);
  },

  /**
   * Desenha reflexos sutis nas bordas esquerda e direita para acentuar a ilusão de um cálice/copo de vidro
   */
  _renderizarReflexoVidroCopo(ctx, W, H) {
    ctx.save();
    // Reflexo esquerdo vítreo
    const gradReflexoEsq = ctx.createLinearGradient(0, 0, Math.min(32, W * 0.08), 0);
    gradReflexoEsq.addColorStop(0, "rgba(255, 255, 255, 0.08)");
    gradReflexoEsq.addColorStop(0.5, "rgba(255, 120, 140, 0.03)");
    gradReflexoEsq.addColorStop(1, "transparent");
    ctx.fillStyle = gradReflexoEsq;
    ctx.fillRect(0, 0, Math.min(32, W * 0.08), H);

    // Reflexo direito
    const gradReflexoDir = ctx.createLinearGradient(W, 0, W - Math.min(32, W * 0.08), 0);
    gradReflexoDir.addColorStop(0, "rgba(255, 255, 255, 0.08)");
    gradReflexoDir.addColorStop(0.5, "rgba(255, 120, 140, 0.03)");
    gradReflexoDir.addColorStop(1, "transparent");
    ctx.fillStyle = gradReflexoDir;
    ctx.fillRect(W - Math.min(32, W * 0.08), 0, Math.min(32, W * 0.08), H);
    ctx.restore();
  },

  /**
   * Atualiza e desenha as bolhas de sangue flutuantes
   */
  _renderizarBolhas(ctx) {
    const H = this.height;
    const topoCrista = H - this.alturaLiquido;

    ctx.save();
    for (let i = 0; i < this.bolhas.length; i++) {
      const b = this.bolhas[i];

      // Oscilação senoidal horizontal suave
      b.faseX += 0.04;
      const deslX = Math.sin(b.faseX) * b.amplitudeX;
      const posX = b.x + deslX + (this.inclinacaoX * 10);

      // Movimento ascendente
      b.y -= b.velocidadeY;

      // Ao atingir a crista, explode em micro-gotas e renasce na base
      if (b.y <= topoCrista + 8) {
        if (Math.random() < 0.45) {
          this._estourarBolhaNaCrista(posX, topoCrista);
        }
        this.bolhas[i] = this._criarBolha(false);
        continue;
      }

      // Renderiza a bolha translúcida com brilho especular
      ctx.beginPath();
      ctx.arc(posX, b.y, b.raio, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 80, 100, ${b.opacidade * 0.55})`;
      ctx.fill();

      // Ponto de luz da bolha
      ctx.beginPath();
      ctx.arc(posX - b.raio * 0.35, b.y - b.raio * 0.35, b.raio * 0.28, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${b.opacidade * 0.85})`;
      ctx.fill();
    }
    ctx.restore();
  },

  /**
   * Atualiza e desenha as micro-gotas e respingos da crista
   */
  _renderizarRespingos(ctx) {
    if (this.gotasRespingo.length === 0) return;

    ctx.save();
    for (let i = this.gotasRespingo.length - 1; i >= 0; i--) {
      const g = this.gotasRespingo[i];
      g.x += g.vx;
      g.y += g.vy;
      g.vy += g.gravidade;
      g.vida -= g.decaimento;

      if (g.vida <= 0 || g.y > this.height) {
        this.gotasRespingo.splice(i, 1);
        continue;
      }

      ctx.beginPath();
      ctx.arc(g.x, g.y, g.raio * g.vida, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 60, 80, ${g.vida * 0.9})`;
      ctx.shadowColor = "#ff2a40";
      ctx.shadowBlur = 6;
      ctx.fill();
    }
    ctx.restore();
  }
};

if (typeof window !== "undefined") {
  window.BloodCupLoading = BloodCupLoading;
}
