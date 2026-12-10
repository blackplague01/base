#!/usr/bin/env python3
"""Monta os frames 21-40 de story (9:16, 1152x2048) do ArtOfBlackPlague.
Segunda leva, 2026-12-10. Nada publicado, so arquivos, para o Marcus aprovar.

Direção do Marcus (2026-12-10): imagem MAIOR, texto MÍNIMO, só confirmar
os valores. A arte é a estrela e domina o frame. O resto é só o essencial:
masthead pequeno, série e PREÇO bem visível. Sem "Reserva via DM", sem
texto de apoio, sem "Condição Especial de Fim de Ano" no frame (isso fica
para a legenda do feed, não para o story).

Regras duras:
- Traço preto original fica preto, sobre fundo claro #ece4d3. NUNCA inverter.
- Masthead "PROJETOS EXCLUSIVOS" pequeno em Pirata One; série em
  Cormorant Garamond 700; preço grande em Cormorant Garamond 700.
- Texto #17130c; vermelho #7c1d18 só no preço (e na bolinha atual).
- Marcador de continuidade: 40 bolinhas no topo + "N/40" no canto
  superior direito (a pedido do Marcus).
- Nunca "catálogo", "promoção", "Laia Flash", "um único dono por pele".
- Ordem dos frames = ordem do Reels (alterna valores, começa impactante,
  sem "EU QUERO" em nenhum frame (Marcus, 2026-12-10: nao precisa colocar).
"""
import os
from PIL import Image, ImageDraw, ImageFont

BASE = "/home/hatch/workspace/goals/muse-raven-studio-integration/files"
ACERVO = os.path.join(BASE, "acervo-62-pngs")
FONTES = os.path.join(BASE, "fontes")
SAIDA = os.path.join(BASE, "story-frames-21-40-2026-12-10")

PAPEL = (236, 228, 211)    # #ece4d3
TITULO = (23, 19, 12)      # #17130c
VERMELHO = (124, 29, 24)   # #7c1d18

W, H = 1152, 2048

# Ordem do Reels: alterna valores, começa com o mais impactante (lobo),
# fecha com chamada final (taça, frame 10).
FRAMES = [
    # (arquivo_saida, arte, serie, preco, preco_prefixo, cta_final)
    # Segunda leva (21-40): proximos 20 DISPONIVEIS em ordem de id,
    # serie/preco do DB (catalogo-imagens.json). Sem "EU QUERO" em nenhum.
    ("story-21-espantalho-busto-principal.png", "02_espantalho_busto.png",
     "Série Principal", "R$ 500", "a partir de ", False),
    ("story-22-morte-mulher-principal.png", "03_morte_e_mulher.png",
     "Série Principal", "R$ 500", "a partir de ", False),
    ("story-23-mago-flash.png", "04_mago_espectro.png",
     "Série Flash", "R$ 300", "", False),
    ("story-24-coruja-principal.png", "05_coruja_macabra.png",
     "Série Principal", "R$ 500", "a partir de ", False),
    ("story-25-dracula-especial.png", "06_dracula_caixao.png",
     "Série Especial", "R$ 700", "", False),
    ("story-26-rainha-vampira-principal.png", "07_rainha_vampira.png",
     "Série Principal", "R$ 500", "a partir de ", False),
    ("story-27-espantalho-milho-principal.png", "11_espantalho_milho_forca.png",
     "Série Principal", "R$ 500", "a partir de ", False),
    ("story-28-assombracao-flash.png", "12_assobracao_manto.png",
     "Série Flash", "R$ 300", "", False),
    ("story-29-bobo-principal.png", "13_bobo_da_corte_sol.png",
     "Série Principal", "R$ 500", "a partir de ", False),
    ("story-30-bode-lapide-flash.png", "15_bode_lapide_cruzes.png",
     "Série Flash", "R$ 300", "", False),
    ("story-31-cavaleiro-lobo-flash.png", "16_cavaleiro_lobo.png",
     "Série Flash", "R$ 300", "", False),
    ("story-32-cobra-flores-principal.png", "17_cobra_flores.png",
     "Série Principal", "R$ 500", "a partir de ", False),
    ("story-33-calice-flash.png", "19_calice_mistico.png",
     "Série Flash", "R$ 300", "", False),
    ("story-34-esqueleto-mulher-principal.png", "21_esqueleto_mulher_danca.png",
     "Série Principal", "R$ 500", "a partir de ", False),
    ("story-35-sereia-flash.png", "22_sereia_macabra.png",
     "Série Flash", "R$ 300", "", False),
    ("story-36-mulher-aranha-flash.png", "23_mulher_aranha.png",
     "Série Flash", "R$ 300", "", False),
    ("story-37-caveira-espada-flash.png", "24_caveira_capacete_espada.png",
     "Série Flash", "R$ 300", "", False),
    ("story-38-boneco-flash.png", "28_boneco_ventriloquo.png",
     "Série Flash", "R$ 300", "", False),
    ("story-39-gato-cosmico-pequenos.png", "32_gato_preto_cosmico.png",
     "Duplas & Pequenos", "R$ 300", "2 por ", False),
    ("story-40-gato-boneco-pequenos.png", "33_gato_boneco_costurado.png",
     "Duplas & Pequenos", "R$ 300", "2 por ", False),
]


def fonte_pirata(tamanho):
    return ImageFont.truetype(os.path.join(FONTES, "PirataOne.ttf"), tamanho)


def fonte_cormorant(tamanho, peso="Bold"):
    f = ImageFont.truetype(os.path.join(FONTES, "CormorantGaramond.ttf"), tamanho)
    try:
        f.set_variation_by_name(peso)
    except Exception:
        pass
    return f


def texto_centralizado(draw, y, texto, font, cor, tracking=0):
    """Desenha texto centralizado em W, com tracking opcional (px entre letras)."""
    if tracking:
        # desenha letra a letra para aplicar tracking
        larguras = [draw.textlength(c, font=font) for c in texto]
        total = sum(larguras) + tracking * (len(texto) - 1)
        x = (W - total) / 2
        for c, lw in zip(texto, larguras):
            draw.text((x, y), c, font=font, fill=cor)
            x += lw + tracking
        return total
    larg = draw.textlength(texto, font=font)
    draw.text(((W - larg) / 2, y), texto, font=font, fill=cor)
    return larg


def ajustar_fonte(texto, font_fn, tamanho_inicial, largura_max):
    """Reduz o tamanho até o texto caber na largura máxima."""
    tamanho = tamanho_inicial
    while tamanho > 20:
        f = font_fn(tamanho)
        img = Image.new("RGB", (10, 10))
        d = ImageDraw.Draw(img)
        if d.textlength(texto, font=f) <= largura_max:
            return f
        tamanho -= 2
    return font_fn(20)



def textura_b(img):
    """Textura B (escolha do Marcus, 2026-12-10): um '+' gigante pela
    metade no canto superior direito + outro no inferior esquerdo, e
    '+' pequenos na faixa inferior. Tudo POR TRAS da arte e do texto,
    bem suave, para nao brigar com a arte nem sujar o preco.
    """
    from PIL import Image as _Im
    overlay = _Im.new("RGBA", (W, H), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    def plus(cx, cy, s, alpha, wdt):
        cor = (190, 175, 145, alpha)
        od.line([(cx - s, cy), (cx + s, cy)], fill=cor, width=wdt)
        od.line([(cx, cy - s), (cx, cy + s)], fill=cor, width=wdt)
    plus(W - 40, 180, 260, 70, 28)   # gigante, metade fora, topo direito
    plus(60, 1950, 180, 70, 22)      # gigante, metade fora, base esquerda
    for x in [200, 500, 800, 1000]:
        plus(x, 1990, 18, 90, 5)     # pequenos, faixa inferior
    return _Im.alpha_composite(img.convert("RGBA"), overlay).convert("RGB")


def marcador_continuidade(draw, indice, total=40):
    """Migalhas de pão no topo: 40 bolinhas + 'N/40' à direita.

    Com 40 bolinhas, raio e espacamento menores para nao bater no "N/40".

    Bolinhas já vistas: preenchidas em #17130c. A atual: preenchida em
    vermelho #7c1d18 e um pouco maior. As próximas: só contorno.
    Discreto, no topo, acima do masthead.
    """
    cy = 40
    raio = 5 if total > 20 else 7
    espacamento = 18 if total > 20 else 26
    largura_total = (total - 1) * espacamento + raio * 2
    x0 = (W - largura_total) / 2
    for i in range(total):
        cx = x0 + raio + i * espacamento
        if i < indice:
            draw.ellipse([cx - raio, cy - raio, cx + raio, cy + raio],
                         fill=TITULO)
        elif i == indice:
            r = raio + 2
            draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=VERMELHO)
        else:
            draw.ellipse([cx - raio, cy - raio, cx + raio, cy + raio],
                         outline=TITULO, width=2)
    # Número "N/40" no canto superior direito
    f_num = fonte_cormorant(36, "Regular")
    texto = f"{indice + 1}/{total}"
    larg = draw.textlength(texto, font=f_num)
    draw.text((W - 70 - larg, 24), texto, font=f_num, fill=TITULO)


def montar(saida, arte, serie, preco, preco_prefixo, cta_final, indice=0):
    img = Image.new("RGB", (W, H), PAPEL)
    # Textura B SO nos de R$ 300 (Marcus, 2026-12-10): Flash R$ 300 e
    # Duplas/Pequenos 2 por R$ 300. Especial e Principal ficam limpos.
    # Por tras de tudo (arte e texto por cima, limpos).
    if preco == "R$ 300":
        img = textura_b(img)
    draw = ImageDraw.Draw(img)

    # Marcador de continuidade (migalhas de pão + N/40)
    marcador_continuidade(draw, indice)

    # Masthead pequeno (a arte é a estrela)
    f_mast = ajustar_fonte("PROJETOS EXCLUSIVOS", fonte_pirata, 48, W - 120)
    texto_centralizado(draw, 78, "PROJETOS EXCLUSIVOS", f_mast, TITULO)

    # Arte GRANDE, dominando o frame — escala máxima sem cortar.
    # Caixa: x 50..1102 (1052 px), y 165..1700 (1535 px).
    arte_img = Image.open(os.path.join(ACERVO, arte)).convert("RGBA")
    caixa_x0, caixa_y0 = 50, 165
    caixa_x1, caixa_y1 = W - 50, 1700
    caixa_w, caixa_h = caixa_x1 - caixa_x0, caixa_y1 - caixa_y0
    escala = min(caixa_w / arte_img.width, caixa_h / arte_img.height)
    novo_w = max(1, int(arte_img.width * escala))
    novo_h = max(1, int(arte_img.height * escala))
    arte_img = arte_img.resize((novo_w, novo_h), Image.LANCZOS)
    px = caixa_x0 + (caixa_w - novo_w) // 2
    py = caixa_y0 + (caixa_h - novo_h) // 2
    img.paste(arte_img, (px, py), arte_img)

    # Série (Cormorant 700, discreta)
    f_serie = ajustar_fonte(serie, lambda t: fonte_cormorant(t, "Bold"), 64, W - 120)
    texto_centralizado(draw, 1745, serie, f_serie, TITULO)

    # Preço GRANDE (o valor é o que precisa ser confirmado):
    # prefixo em #17130c, valor em vermelho.
    texto_preco = preco_prefixo + preco
    f_preco = ajustar_fonte(texto_preco, lambda t: fonte_cormorant(t, "Bold"), 100, W - 120)
    if preco_prefixo:
        larg_prefixo = draw.textlength(preco_prefixo, font=f_preco)
        larg_total = draw.textlength(texto_preco, font=f_preco)
        x0 = (W - larg_total) / 2
        draw.text((x0, 1825), preco_prefixo, font=f_preco, fill=TITULO)
        draw.text((x0 + larg_prefixo, 1825), preco, font=f_preco, fill=VERMELHO)
    else:
        texto_centralizado(draw, 1825, preco, f_preco, VERMELHO)

    # Chamada final só no frame 20 (fecha o Reels): "EU QUERO" em destaque
    if cta_final:
        f_cta = ajustar_fonte("EU QUERO", fonte_pirata, 60, W - 120)
        texto_centralizado(draw, 1935, "EU QUERO", f_cta, VERMELHO)

    os.makedirs(SAIDA, exist_ok=True)
    caminho = os.path.join(SAIDA, saida)
    img.save(caminho, "PNG")
    print("ok", saida, img.size, "arte", arte, "escala", round(escala, 3),
          "arte_px", novo_w, "x", novo_h)
    return caminho


if __name__ == "__main__":
    # indice 20..39 -> "21/40" .. "40/40"; as 20 primeiras bolinhas
    # ja aparecem preenchidas (frames 1-20 da primeira leva).
    for i, args in enumerate(FRAMES):
        montar(*args, indice=20 + i)
    print("20 frames (21-40) em", SAIDA)
