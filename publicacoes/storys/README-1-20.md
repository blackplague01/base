# 20 frames de story — Projetos Exclusivos (9:16, 1152x2048)

Montados em 2026-12-10, só arquivos, nada publicado. Para o Marcus aprovar.

## Sem "EU QUERO" (Marcus, 2026-12-10 02:41 -03)

- "EU QUERO" removido de todos os frames. Nenhum frame traz a chamada.

## Textura B aplicada nos 20 (escolha do Marcus, 2026-12-10 02:38 -03)

- Um '+' gigante pela metade no canto superior direito + outro no
  inferior esquerdo, e '+' pequenos na faixa inferior. Tudo por trás
  da arte e do texto, bem suave, para não brigar com a arte nem sujar
  o preço. Implementada em `montar_story_20.py` (`textura_b`).
- **Só nos de R$ 300 (Marcus, 2026-12-10 02:42 -03):** textura B só nos
  frames de R$ 300 — Flash R$ 300 e Duplas/Pequenos 2 por R$ 300
  (11 frames: 01, 02, 04, 07, 10, 12, 15, 17, 18, 19, 20).
  Especial R$ 700 e Principal a partir de R$ 500 ficam limpos.

## Ampliação 2026-12-10 — de 10 para 20 frames (a pedido do Marcus)

- **Mesmo tamanho, mesmo layout:** 1152x2048, arte grande dominando, texto mínimo.
- **10 novos (11–20):** coveiro, guerreiro, astronauta, mulher com polvo,
  esqueleto de manto, corvo voando, enfermeira, adaga, Demogorgon e
  crânio com morcego. Séries/preços do PDF (63–73) e do registro da
  campanha (crânio morcego 18, Especial R$ 700).
- **Atualização dos 10 primeiros:** bolinhas e número agora são **N/20**
  (eram N/10) e o "EU QUERO" saiu do frame 10 e foi para o **frame 20**,
  o fechamento da série.
- **Fora desta leva:** 14 bode vendido, 55 corvo reservado ao Pablo,
  62 Krampus já no #53, e 64 Michael Myers — série/preço divergem
  (PDF Principal x campanha Flash R$ 300), aguardando confirmação do Marcus.
- **Corvo voando (67) não é o corvo do Pablo:** o do Pablo é o 55
  corvo com lírios; o 67 é outro desenho, corvo voando com corda.
- Contagem total: 8 Especial, 3 Principal, 7 Flash, 2 Duplas.
- Reels: 20 frames x 3 s = ~60 s — ou 2 Reels de 10 frames (~30 s cada).
- Script vigente: `montar_story_20.py` (o `montar_story_10.py` fica como
  referência da primeira leva). Para remontar: `python3 montar_story_20.py`.
Artes transparentes reais do acervo (traço preto original, nunca invertido),
fundo claro #ece4d3, masthead "PROJETOS EXCLUSIVOS" em Pirata One,
série em Cormorant Garamond 700, texto #17130c, vermelho #7c1d18 só no preço.
Sem "catálogo", "promoção", "Laia Flash" ou "um único dono por pele".

Não usados aqui: 14_bode_cranios.png (vendido), 55_corvo_lirios.png
(reservado ao Pablo), 62_krampus_cranios.png (já no carrossel #53).

## Reforma 2026-12-10 — imagem maior, texto mínimo (direção do Marcus)

- **Arte MAIOR, dominando o frame:** a arte é a estrela. Caixa da arte
  ampliada para x 50..1102, y 165..1700 (1052 x 1535 px) — escala máxima
  sem cortar. Ex: lobo 1052x1369, Chatterer 710x1534, médico 816x1535,
  taça 731x1535.
- **Texto MÍNIMO:** só o essencial. "PROJETOS EXCLUSIVOS" pequeno (Pirata
  One, ~48), série em Cormorant 700 (~64) e PREÇO GRANDE (~100, valor em
  vermelho — o valor é o que precisa ser confirmado). Saiu o subtítulo
  "CONDIÇÃO ESPECIAL DE FIM DE ANO" (vai para a legenda do feed, não para
  o story), saiu a linha vermelha sob o masthead e saiu o rodapé "Reserva
  via DM @artofblackplague". O frame 10 mantém o "EU QUERO" em destaque
  abaixo do preço, como chamada final do Reels.
- **Correção de valores pelo PDF/DB (2026-12-10):** o DB cruzou as 73
  artes com o PDF página por página e eu conferi nas páginas: lobo 46
  é Flash R$ 300 (p. 25, não Especial), médico 63 é Principal a partir
  de R$ 500 (p. 4, não Especial), bode ritualístico 09 é Especial R$ 700
  (p. 14, não Principal) e crânio com morcego 18 é Flash R$ 300 (p. 21,
  não Especial). Os 4 frames foram refeitos com o preço certo. O lobo
  Especial da campanha era o lobo sobre carneiro da p. 14, que não está
  no acervo como PNG.
- **Continuidade mantida:** 20 bolinhas no topo + "N/20" no canto superior
  direito em todos os frames.

## Atualização 2026-12-10 — continuidade + médico da peste de corpo inteiro

- **Marcador de continuidade em todos os 10 frames** (a pedido do Marcus):
  migalhas de pão no topo — 10 bolinhas centralizadas — mais o número
  "N/10" no canto superior direito. Bolinhas já vistas: preenchidas em
  #17130c. A atual: preenchida em vermelho #7c1d18 e um pouco maior.
  As próximas: só contorno. Discreto, acima do masthead, sem mudar a
  arte, o texto, a série nem o preço.
- **Story-05 trocado:** saiu o busto em moldura oval
  (`41_medico_da_peste_moldura.png`) e entrou o médico da peste **de corpo
  inteiro** (`63_medico_da_peste_corpo_inteiro.png`, novo no acervo, recorte
  do PDF p. 4). O recorte ficou limpo, então a troca foi feita. Série
  continua Especial R$ 700.
- **Acervo atualizado:** 11 artes do PDF que não estavam na pasta foram
  recortadas e entraram como 63–73 (ver `../acervo-62-pngs/
  INDICE_PNGS_TRANSPARENTES.md`). O acervo agora tem 73 PNGs.

## Os 10 frames (na ordem do Reels)

| # | Arquivo | Arte | Série | Preço |
|---|---------|------|-------|-------|
| 1 | story-01-lobo-flash.png | 46_lobo_espinhos.png (lobo) | Série Flash | R$ 300 |
| 2 | story-02-goblin-flash.png | 27_goblin_saltando.png (goblin) | Série Flash | R$ 300 |
| 3 | story-03-chatterer-especial.png | 10_chatterer_hellraiser.png (Chatterer) | Série Especial | R$ 700 |
| 4 | story-04-gatinhos-duplas.png | 31_par_dois_gatinhos.png (dois gatinhos) | Duplas & Pequenos | 2 por R$ 300 |
| 5 | story-05-medico-principal.png | 63_medico_da_peste_corpo_inteiro.png (médico da peste, corpo inteiro) | Série Principal | a partir de R$ 500 |
| 6 | story-06-sucubo-principal.png | 01_sucubo_lampiao.png (sucubo) | Série Principal | a partir de R$ 500 |
| 7 | story-07-maca-flash.png | 49_maca_medieval_caveira.png (maça medieval / caveira) | Série Flash | R$ 300 |
| 8 | story-08-choptop-especial.png | 08_retrato_punk.png (Chop Top) | Série Especial | R$ 700 |
| 9 | story-09-bode-ritualistico-especial.png | 09_bode_ritualistico.png (bode ritualístico) | Série Especial | R$ 700 |
| 10 | story-10-taca-duplas.png | 30_taca_chorando.png (taça chorando) | Duplas & Pequenos | 2 por R$ 300 |
| 11 | story-11-coveiro-especial.png | 66_coveiro_com_pa.png (coveiro) | Série Especial | R$ 700 |
| 12 | story-12-guerreiro-flash.png | 69_guerreiro_esqueleto_com_lanca.png (guerreiro esqueleto) | Série Flash | R$ 300 |
| 13 | story-13-astronauta-principal.png | 65_astronauta_esqueleto.png (astronauta esqueleto) | Série Principal | a partir de R$ 500 |
| 14 | story-14-mulher-polvo-especial.png | 68_mulher_com_polvo.png (mulher com polvo) | Série Especial | R$ 700 |
| 15 | story-15-esqueleto-manto-flash.png | 70_esqueleto_de_manto.png (esqueleto de manto) | Série Flash | R$ 300 |
| 16 | story-16-corvo-voando-especial.png | 67_corvo_voando.png (corvo voando) | Série Especial | R$ 700 |
| 17 | story-17-enfermeira-flash.png | 71_enfermeira_com_faca.png (enfermeira) | Série Flash | R$ 300 |
| 18 | story-18-adaga-flash.png | 73_adaga_com_caveira_de_carneiro.png (adaga) | Série Flash | R$ 300 |
| 19 | story-19-demogorgon-flash.png | 72_demogorgon.png (Demogorgon) | Série Flash | R$ 300 |
| 20 | story-20-cranio-morcego-flash.png | 18_cranio_morcego.png (crânio com morcego) | Série Flash | R$ 300 |

Contagem por valor (20 frames, corrigida pelo PDF/DB): 6 Especial, 3 Principal, 9 Flash, 2 Duplas.

## ATENÇÃO — frame 20 vendido (Marcus, 2026-12-10 02:40 -03)

- O crânio com morcego (18) **já foi tatuado no evento da Laia, por R$ 300**.
  Cliente não lembrado pelo Marcus — registrado assim no DB, sem inventar nome.
- O frame 20/20, que fecha a série com o 'EU QUERO', **não pode mais ser
  oferecido como disponível**. Falta decidir o novo fechamento: trocar por
  outra arte disponível ou fechar a série no 19 e remontar.
Os mais especiais (Especial R$ 700) em destaque: lobo, Chatterer, médico da peste, Chop Top.

## Ordem do Reels (sugerida)

A numeração dos arquivos JÁ é a ordem do Reels. A sequência alterna os
valores para não ficar repetitiva, começa com o mais impactante (lobo
Especial) e fecha com chamada final (frame 10, taça, com "EU QUERO" em
destaque abaixo do preço).

| Frame | Valor | Duração sugerida |
|-------|-------|------------------|
| 1 — lobo | Especial | 3 s |
| 2 — goblin | Flash | 3 s |
| 3 — Chatterer | Especial | 3 s |
| 4 — gatinhos | Duplas | 3 s |
| 5 — médico da peste | Especial | 3 s |
| 6 — sucubo | Principal | 3 s |
| 7 — maça | Flash | 3 s |
| 8 — Chop Top | Especial | 3 s |
| 9 — bode ritualístico | Principal | 3 s |
| 10 — taça | Duplas | 3 s |
| 11–20 — segunda leva | Especial / Principal / Flash | 3 s cada |
| 20 — crânio com morcego | Flash | 3 s |
| **Total** | | **~60 s** |

Cada frame traz: arte grande e centralizada, masthead pequeno, série e
preço grande. O vídeo ainda não foi montado — os frames estão prontos
para virar Reels no final.

## Arquivos

- `montar_story_20.py` — script vigente, monta os 20 frames (PIL, fontes em
  `../fontes/`: PirataOne.ttf e CormorantGaramond.ttf). Para remontar:
  `python3 montar_story_20.py` dentro desta pasta.
- `montar_story_10.py` — primeira leva, só referência.
