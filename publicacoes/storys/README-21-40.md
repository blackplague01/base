# Frames 21–40 de story — Projetos Exclusivos (9:16, 1152x2048)

Segunda leva, montada em 2026-12-10, só arquivos, nada publicado.
Para o Marcus aprovar. Artes transparentes reais do acervo (traço preto
original, nunca invertido), fundo claro #ece4d3, masthead
"PROJETOS EXCLUSIVOS" em Pirata One, série em Cormorant Garamond 700,
texto #17130c, vermelho #7c1d18 só no preço.
Sem "catálogo", "promoção", "Laia Flash" ou "um único dono por pele".
Sem "EU QUERO" em nenhum frame (Marcus removeu, 2026-12-10).

## Regras seguidas (mesmas da primeira leva)

- **Arte grande, dominando o frame:** caixa x 50..1102, y 165..1700
  (1052 x 1535 px), escala máxima sem cortar.
- **Texto mínimo:** só masthead pequeno, série e preço grande.
- **Continuidade N/40:** 40 bolinhas no topo (menores que as da
  primeira leva, para caberem sem bater no "N/40") + "N/40" no canto
  superior direito. As 20 primeiras bolinhas já aparecem preenchidas
  (frames 1–20 da primeira leva), a atual em vermelho #7c1d18.
- **Textura B ("+") SÓ nos de R$ 300:** Flash R$ 300 e Duplas/Pequenos
  2 por R$ 300. Especial R$ 700 e Principal a partir de R$ 500 ficam
  limpos. Textura por trás da arte e do texto.
- **Fonte de série/preço:** `../catalogo-imagens-db/catalogo-imagens.json`
  (73 registros). Nada inventado.

## ATENÇÃO — os 20 primeiros ainda estão N/20

A série total agora é 40 frames (20 antigos + estes 20). Esta leva já
usa N/40. Os 20 antigos, na pasta `story-10-frames-2026-12-10/`,
continuam com bolinhas e "N/20". **Quando a série fechar em 40, os 20
primeiros precisarão ser remontados para N/40** (remontar
`montar_story_20.py` com total 40). Não foram remontados agora, por
instrução expressa.

## Os 20 frames (21–40, em ordem de id do acervo)

| # | Arquivo | Arte | Série | Preço |
|---|---------|------|-------|-------|
| 21 | story-21-espantalho-busto-principal.png | 02_espantalho_busto.png (espantalho, busto) | Série Principal | a partir de R$ 500 |
| 22 | story-22-morte-mulher-principal.png | 03_morte_e_mulher.png (morte e mulher) | Série Principal | a partir de R$ 500 |
| 23 | story-23-mago-flash.png | 04_mago_espectro.png (mago espectro) | Série Flash | R$ 300 |
| 24 | story-24-coruja-principal.png | 05_coruja_macabra.png (coruja macabra) | Série Principal | a partir de R$ 500 |
| 25 | story-25-dracula-especial.png | 06_dracula_caixao.png (Drácula no caixão) | Série Especial | R$ 700 |
| 26 | story-26-rainha-vampira-principal.png | 07_rainha_vampira.png (rainha vampira) | Série Principal | a partir de R$ 500 |
| 27 | story-27-espantalho-milho-principal.png | 11_espantalho_milho_forca.png (espantalho do milho) | Série Principal | a partir de R$ 500 |
| 28 | story-28-assombracao-flash.png | 12_assobracao_manto.png (assombração de manto) | Série Flash | R$ 300 |
| 29 | story-29-bobo-principal.png | 13_bobo_da_corte_sol.png (bobo da corte com sol) | Série Principal | a partir de R$ 500 |
| 30 | story-30-bode-lapide-flash.png | 15_bode_lapide_cruzes.png (bode com lápide e cruzes) | Série Flash | R$ 300 |
| 31 | story-31-cavaleiro-lobo-flash.png | 16_cavaleiro_lobo.png (cavaleiro com lobo) | Série Flash | R$ 300 |
| 32 | story-32-cobra-flores-principal.png | 17_cobra_flores.png (cobra com flores) | Série Principal | a partir de R$ 500 |
| 33 | story-33-calice-flash.png | 19_calice_mistico.png (cálice místico) | Série Flash | R$ 300 |
| 34 | story-34-esqueleto-mulher-principal.png | 21_esqueleto_mulher_danca.png (esqueleto e mulher dançando) | Série Principal | a partir de R$ 500 |
| 35 | story-35-sereia-flash.png | 22_sereia_macabra.png (sereia macabra) | Série Flash | R$ 300 |
| 36 | story-36-mulher-aranha-flash.png | 23_mulher_aranha.png (mulher aranha) | Série Flash | R$ 300 |
| 37 | story-37-caveira-espada-flash.png | 24_caveira_capacete_espada.png (caveira com capacete e espada) | Série Flash | R$ 300 |
| 38 | story-38-boneco-flash.png | 28_boneco_ventriloquo.png (boneco ventríloquo) | Série Flash | R$ 300 |
| 39 | story-39-gato-cosmico-pequenos.png | 32_gato_preto_cosmico.png (gato preto cósmico) | Duplas & Pequenos | 2 por R$ 300 |
| 40 | story-40-gato-boneco-pequenos.png | 33_gato_boneco_costurado.png (gato boneco costurado) | Duplas & Pequenos | 2 por R$ 300 |

Contagem por valor (esta leva): **8 Principal, 1 Especial, 9 Flash,
2 Pequenos** (0 Duplas).

Observação: no DB, 32 e 33 são série **Pequenos** (2 por R$ 300). No
frame, o rótulo usado é "Duplas & Pequenos", igual ao da primeira leva
(taça 30, também Pequenos no DB), porque o preço é o mesmo.

## Com textura B (só R$ 300)

11 frames: 23, 28, 30, 31, 33, 35, 36, 37, 38, 39, 40.
Sem textura: 21, 22, 24, 25, 26, 27, 29, 32, 34.

## Ficaram de fora — e por quê

- **Já emoldurados (20):** 46, 27, 10, 31, 63, 1, 49, 8, 9, 30, 66,
  69, 65, 68, 70, 67, 71, 73, 72, 18 (frames 1–20).
- **Vendidos (2):** 14 bode dos crânios (cliente "Sem nome", R$ 300) e
  18 crânio com morcego (tatuado no evento da Laia, R$ 300, cliente
  não lembrado). O 18 já estava no frame 20/20 — o fechamento da
  primeira leva precisa ser trocado; decisão pendente do Marcus
  (Drácula Especial ou fantasma Flash).
- **Reservado (1):** 55 corvo com lírios, reservado ao Pablo
  (Principal R$ 500, cobrança 15/12).
- **Série a confirmar no DB (10):** 20, 25, 26, 42, 45, 53, 56, 57,
  58, 59 — não estão no PDF, nada inventado, fora desta leva.
- **Myers 64:** série divergente (PDF Principal x campanha Flash
  R$ 300), aguardando confirmação do Marcus.
- **Velociraptor 29:** **pago, confirmar se já foi tatuado** — Rodrigo pagou R$ 300. Não usado nesta leva até confirmar se a peça
  já saiu (se já foi tatuada, vira vendido como o 14 e o 18).

## Próximos disponíveis (para uma eventual leva 41–60)

Em ordem de id, já com os filtros acima: 34, 35, 36, 37, 38, 39, 40,
41, 43, 44, 47, 48, 50, 51, 52, 54, 60, 61, 62 — e depois os
pendentes de confirmação (20, 25, 26, 29, 42, 45, 53, 56, 57, 58,
59, 64), se o Marcus confirmar série/preço ou status.

## Verificação visual (2026-12-10)

Lidos os arquivos: **25 Drácula (Especial, 25/40, sem textura, sem
"EU QUERO")**, **21 espantalho (Principal, 21/40, sem textura, sem
"EU QUERO")** e **23 mago (Flash, 23/40, com textura B, sem
"EU QUERO")**. Todos 1152x2048, arte grande, texto mínimo, 40
bolinhas sem bater no "N/40".

## Arquivos

- `montar_story_21_40.py` — script que monta os 20 frames (PIL,
  fontes em `../fontes/`). Para remontar:
  `python3 montar_story_21_40.py` dentro desta pasta.
