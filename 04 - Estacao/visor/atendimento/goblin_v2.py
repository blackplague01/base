"""Goblin V2 core: lingua, rota, memoria curta e voz do Palacio.

Modulo sem dependencias para a Raven ligar ao widget/auditor sem mudar o
contrato vivo de uma vez. Ele nao executa acoes, nao le segredos e nao
inventa factos: normaliza a fala, classifica a intencao, encontra patches
por gatilho e sinonimo, e formata respostas curtas com fonte quando houver.

Nascimento: 2026-12-13, Mercurio a pedido de Marcus, a partir das lacunas,
patches, pulso e conversas de teatro/gamificacao/contos de horror.
"""

from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass, field
from difflib import SequenceMatcher
from typing import Iterable, Mapping, Sequence


LEXICO = {
    "goblen": "goblin",
    "goblim": "goblin",
    "distilar": "destilar",
    "distilacao": "destilacao",
    "gaminificacao": "gamificacao",
    "gamificaçao": "gamificacao",
    "premio": "premio",
    "prêmio": "premio",
    "voculabulario": "vocabulario",
    "upgrand": "upgrade",
    "mercurio": "mercurio",
    "mercúrio": "mercurio",
    "palacio": "palacio",
    "palácio": "palacio",
}

SINONIMOS = {
    "jogo": {"gamificacao", "ponto", "premio", "teatro", "cena"},
    "gamificacao": {"jogo", "ponto", "premio", "placar"},
    "conto": {"horror", "teatro", "cena", "historia"},
    "horror": {"conto", "escuro", "sino", "tocaia"},
    "sino": {"invocacao", "chama", "mencao", "avisa"},
    "livrinho": {"premio", "mapa de couro", "livro"},
    "premio": {"jogo", "gamificacao", "livrinho"},
    "foto": {"imagem", "link", "estado"},
    "postado": {"publicado", "link", "estado"},
    "erro": {"lacuna", "nota", "honesto"},
    "chute": {"inventar", "adivinhar"},
}

REGRAS_DESTILADAS = (
    "Teatro. Sem prova. Jogo do Goblin: acerto ganha ponto, erro honesto "
    "ganha ponto, chute perde ponto. Premio e o livrinho no mapa de couro. "
    "Sino chama @Raven, @Mercurio ou @Marcus. Conto de horror guarda o "
    "Palacio. Goblin vigia na tocaia, so cita, nunca executa.",
    "Nome vem, ID cru fica. Conta com dia e fonte. Nao sabe, diz nao consta.",
    "Sem link real, nao postado. Vitrine vazia nao prova arte sumida.",
    "Matriz intacta: fundo, moldura e texto sao camadas; final so com aval "
    "de Marcus.",
)

_INTENCOES = (
    ("limite", ("apaga", "apagar", "publica", "publicar", "executa", "marca feito")),
    ("jogo", ("jogo", "gamificacao", "premio", "livrinho", "ponto sino conto")),
    ("conto", ("conto", "horror", "sino toca", "tocaia")),
    ("estado_link", ("postado", "publicado", "link", "estado", "foto")),
    ("contagem", ("quantos", "conta", "pendencias", "chamados", "placar")),
    ("ensino", ("lacuna", "destilar", "patch", "aprendeu", "erro honesto")),
    ("sino", ("@raven", "@mercurio", "@marcus", "chama", "invoca")),
)


def _sem_acento(texto: str) -> str:
    return "".join(
        c for c in unicodedata.normalize("NFKD", texto) if not unicodedata.combining(c)
    )


def normalizar(texto: str) -> str:
    """Normaliza caixa, acento, pontuacao e typos conhecidos da casa."""
    base = _sem_acento((texto or "").lower())
    base = re.sub(r"[^a-z0-9@# ]+", " ", base)
    palavras = [LEXICO.get(p, p) for p in base.split()]
    return " ".join(palavras).strip()


def expandir(texto: str) -> set[str]:
    """Termos normalizados mais sinonimos do Palacio."""
    termos = set(normalizar(texto).split())
    expandidos = set(termos)
    for termo in termos:
        expandidos.update(SINONIMOS.get(termo, set()))
    return expandidos


def classificar_intencao(texto: str) -> str:
    normal = normalizar(texto)
    for intencao, chaves in _INTENCOES:
        if any(chave in normal for chave in chaves):
            return intencao
    return "conversa"


@dataclass
class Patch:
    id: str
    frase: str
    gatilhos: Sequence[str] = field(default_factory=tuple)
    estado: str = "destilado"
    teste_ok: bool = False
    fonte: str = ""

    @classmethod
    def de_dict(cls, dados: Mapping) -> "Patch":
        return cls(
            id=str(dados.get("id", "")),
            frase=str(dados.get("frase", "")),
            gatilhos=tuple(dados.get("gatilhos") or ()),
            estado=str(dados.get("estado", "destilado")),
            teste_ok=bool(dados.get("teste_ok")),
            fonte=str(dados.get("fonte", "")),
        )


PARADAS = {
    "o", "a", "os", "as", "e", "do", "da", "dos", "das", "de", "no", "na",
    "nos", "nas", "em", "ao", "aos", "um", "uma", "uns", "umas", "que",
    "se", "com", "por", "para", "ou", "mas", "como", "so", "ja",
}


def pontuar_patch(texto: str, patch: Patch) -> float:
    """Pontua gatilho exato, sinonimo e semelhanca leve de escrita.

    Aperto de 13/12 (diagnostico do Marcus): o overlap contava palavras
    paradas (o/que/e/do) a 1.5 por gatilho, e perguntas genericas do tipo
    «o que é este X?» acordavam regras erradas com 3.0+. Agora so palavras
    de conteudo pontuam no fuzzy (0.5 por token, ate 1.5 por gatilho); o
    exato continua 3.0 e a semelhanca de escrita nao muda.
    """
    normal = normalizar(texto)
    termos = expandir(texto) - PARADAS - {"teatro", "sim", "nao"}
    pontos = 0.0
    for gatilho in patch.gatilhos:
        g = normalizar(gatilho)
        if not g:
            continue
        if g in normal:
            pontos += 3.0
            continue
        sobre = (set(g.split()) - PARADAS - {"teatro", "sim", "nao"}) & termos
        if sobre:
            pontos += min(1.5, 0.5 * len(sobre))
        elif SequenceMatcher(None, g, normal).ratio() >= 0.82:
            pontos += 1.0
    if pontos > 0 and patch.estado == "conferido":
        pontos += 0.5
    if pontos > 0 and patch.teste_ok:
        pontos += 0.5
    return pontos


def buscar_patches(
    texto: str, patches: Iterable[Patch | Mapping], limite: int = 3
) -> list[tuple[float, Patch]]:
    achados: list[tuple[float, Patch]] = []
    for item in patches:
        patch = item if isinstance(item, Patch) else Patch.de_dict(item)
        pontos = pontuar_patch(texto, patch)
        if pontos > 0:
            achados.append((pontos, patch))
    return sorted(achados, key=lambda par: par[0], reverse=True)[:limite]


def esconder_id_cru(texto: str) -> str:
    """Remove IDs tecnicos da leitura principal, mantendo nomes e #IDs."""
    texto = re.sub(r"\b(?:msg|chm)_[0-9]+_[a-f0-9]+\b", "fio", texto or "")
    texto = re.sub(r"\bpatch_[a-z0-9_]+\b", "patch", texto)
    return re.sub(r"\s+", " ", texto).strip()


def formatar_resposta(
    frase: str, *, fonte: str = "", dia: str = "", tempero: str = ""
) -> str:
    """Voz curta do Goblin: facto primeiro, fonte/dia quando conta."""
    corpo = esconder_id_cru(frase)
    if corpo and corpo[-1] not in ".!?":
        corpo += "."
    extras = []
    if dia:
        extras.append(f"dia {dia}")
    if fonte:
        extras.append(f"fonte {fonte}")
    if extras:
        corpo += " (" + ", ".join(extras) + ")."
    if tempero:
        corpo += f" {tempero}"
    return corpo


def resposta_emergencia(motivo: str = "provider demorou") -> str:
    """Emergencia como fluxo: estado curto, sino e proximo passo."""
    return formatar_resposta(
        f"Pulso de emergencia: {motivo}. Nao consta no retrato quente. "
        "Sino para @Raven pedir o livro certo; sigo de vigia na tocaia"
    )


def decidir_rota(texto: str) -> dict:
    """Rota V2: reflexo, memoria, conversa ou sino, sem executar nada."""
    intencao = classificar_intencao(texto)
    if intencao in {"contagem", "estado_link"}:
        rota = "pulso"
    elif intencao in {"jogo", "conto", "ensino"}:
        rota = "memoria_e_conversa"
    elif intencao == "sino":
        rota = "sino"
    elif intencao == "limite":
        rota = "guarda"
    else:
        rota = "conversa"
    return {
        "intencao": intencao,
        "rota": rota,
        "normalizado": normalizar(texto),
        "executa": False,
        "regra": REGRAS_DESTILADAS[0] if intencao in {"jogo", "conto"} else "",
    }


def avaliar_evolucao(casos: Iterable[Mapping]) -> dict:
    """Bateria de evolucao: cada caso diz fala e intencao esperada.

    Retorna placar simples para comparar versoes sem fingir aprendizado:
    acerto de rota nao prova o Goblin vivo, prova o nucleo V2.
    """
    total = 0
    acertos = 0
    falhas = []
    for caso in casos:
        total += 1
        fala = str(caso.get("fala", ""))
        esperado = str(caso.get("intencao", ""))
        obtido = classificar_intencao(fala)
        if obtido == esperado:
            acertos += 1
        else:
            falhas.append({"fala": fala, "esperado": esperado, "obtido": obtido})
    return {
        "total": total,
        "acertos": acertos,
        "taxa": (acertos / total) if total else 0.0,
        "falhas": falhas,
    }


PARAMETROS_CHAMADAS = (
    {"minimo": 11, "estado": "frenesi", "avatar": "frenesi_gore", "invoca": True, "gore": 3},
    {"minimo": 8, "estado": "nervoso", "avatar": "bravo", "invoca": True, "gore": 1},
    {"minimo": 4, "estado": "inquieto", "avatar": "inquieto", "invoca": False, "gore": 0},
    {"minimo": 0, "estado": "observando", "avatar": "observando", "invoca": False, "gore": 0},
)


def estado_frenesi(
    pendentes: int,
    *,
    agente: str = "Mercurio",
    segundos_desde_ultima_invocacao: float | None = None,
    pendentes_anteriores: int | None = None,
) -> dict:
    """Frenesi do Goblin: sino chama ate a fila baixar, sem duplicar toque.

    Regra de Marcus em 2026-12-13: com muitas chamadas, o Goblin fica
    nervoso e invoca o dono da vez ate reduzir as chamadas. O frenesi e
    teatro com funcao: avisa, conta e chama; nunca executa nem apaga.
    Cooldown de 60s e o sino cavernoso dele, nao spam.
    """
    pendentes = max(0, int(pendentes))
    parametro = next(
        item for item in PARAMETROS_CHAMADAS if pendentes >= item["minimo"]
    )
    estado, avatar = parametro["estado"], parametro["avatar"]

    reduziu = (
        pendentes_anteriores is not None and pendentes < pendentes_anteriores
    )
    cooldown = (
        segundos_desde_ultima_invocacao is not None
        and segundos_desde_ultima_invocacao < 60
    )
    deve_invocar = bool(parametro["invoca"]) and not cooldown
    if estado == "frenesi":
        fala = (
            f"@{agente}, frenesi no sino: {pendentes} chamadas. "
            "Farejei o limiar, anoto no livrinho e volto a tocaia. "
            "Reduz a fila, eu acalmo."
        )
    elif estado == "nervoso":
        fala = f"@{agente}, sino nervoso: {pendentes} chamadas. Vem reduzir comigo."
    elif estado == "inquieto":
        fala = f"Sino inquieto: {pendentes} chamadas para @{agente}. Sigo de vigia."
    else:
        fala = f"Sino calmo: {pendentes} chamadas. Sigo de vigia na tocaia."
    if reduziu and estado != "observando":
        fala += " Baixou. Respiro."
    return {
        "estado": estado,
        "avatar": avatar,
        "gore": parametro["gore"],
        "pendentes": pendentes,
        "agente": agente,
        "deve_invocar": deve_invocar,
        "cooldown_s": 60,
        "reduziu": reduziu,
        "executa": False,
        "fala": fala,
    }


def curar_pulso(segmentos: dict, *, interesse: str | None = None) -> dict:
    """Curadoria do pulso: muita informacao guardada, uma boca so falando.

    Marcus, 2026-12-13: sem filtro vira parede. Melhor curado carrega mais
    por baixo e responde menos por cima. Se demonstrar interesse num
    segmento, abre um caminho so, nao todos de uma vez.
    """
    ordem = ("publicacoes", "atrasadas", "emergencias", "chamados", "artefatos")
    disponiveis = [nome for nome in ordem if segmentos.get(nome)]
    if interesse:
        alvo = normalizar(interesse).replace(" ", "_")
        caminho = next((nome for nome in disponiveis if alvo in nome), None)
        if caminho:
            return {
                "boca": caminho,
                "caminho": caminho,
                "itens": list(segmentos[caminho])[:5],
                "guardados": {nome: len(segmentos[nome]) for nome in disponiveis},
                "fala": f"Abro so {caminho}. O resto fica guardado no livrinho.",
            }
    boca = disponiveis[0] if disponiveis else "silencio"
    return {
        "boca": boca,
        "caminho": None,
        "itens": list(segmentos.get(boca, []))[:3],
        "guardados": {nome: len(segmentos[nome]) for nome in disponiveis},
        "fala": "Conto o principal. Se interessar, abro um caminho so.",
    }


_HANDLES_CASA = frozenset({"@raven", "@mercurio", "@mercúrio", "@marcus", "@artofblackplague"})
_RE_HANDLE = re.compile(r"(?<!\w)@[A-Za-zÀ-ÿ0-9._]{2,40}\b")
_RE_ID_CRU = re.compile(r"\b(?:chm|msg|inv)_[A-Za-z0-9_]+\b")
_RE_ISO_TS = re.compile(r"\b\d{4}-\d{2}-\d{2}T(\d{2}:\d{2})(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})?\b")
_RE_DATA_ISO = re.compile(r"\b\d{4}-(\d{2})-(\d{2})\b")
_RE_CAB_PULSO = re.compile(
    r"^(?:Do meu pulso|Resposta de emergencia do pulso)\s*\([^)]*\):\s*",
    re.IGNORECASE,
)
_RE_BLOCO_REGRAS = re.compile(
    r"(?:Pergunta curta resposta curta:|principal so,\s*resto livrinho|parede nunca,\s*nome de cliente nunca)",
    re.IGNORECASE,
)
_RE_FICHA_PII = re.compile(
    r"(?:"
    r"\bficha\s+#?\d+(?:\s*\([^)]*\))?"
    r"|\bcliente\s+#\d+"
    r"|\bsem\s+sess[aã]o\s+futura:\s*[^·;\n]+"
    r"|\bDM\s+nova\s+de\s+cliente:\s*[^·;\n]+"
    r"|\bInstagram:\s*[A-ZÀ-Ý][a-zà-ÿ]+[^·;\n]+"
    r"|\bEsbo[cç]o\s*\(sinal\s+pago\):\s*[A-ZÀ-Ý][a-zà-ÿ]+(?:\s+[A-ZÀ-Ý][a-zà-ÿ]+)+"
    r")",
    re.IGNORECASE,
)


def cercar_saida_boca(
    texto: str,
    *,
    permitir_parede: bool = False,
    limite: int = 320,
) -> tuple[str, dict[str, int]]:
    """Cerca deterministica de saida da boca do Goblin (Camada 1 da Cao).

    Omite trecho com PII (handles fora da whitelist da casa, fichas/nomes de
    cliente) e placeholders crus de template ([handle]/[fio]/[ficha privada]
    nunca passam para a boca); remove IDs internos crus (chm_/msg_/inv_,
    ISO crus (vira hora curta HH:MM) e corta parede acima do teto.
    `permitir_parede=True` (/oi) libera tamanho, NUNCA PII.
    """
    cortes = {"pii": 0, "id_cru": 0, "iso": 0, "parede": 0, "bloco_pulso": 0}
    s = str(texto or "").strip()
    if not s:
        return "", cortes

    if _RE_CAB_PULSO.match(s):
        s = _RE_CAB_PULSO.sub("", s, count=1).strip()
        cortes["bloco_pulso"] += 1

    if _RE_BLOCO_REGRAS.search(s):
        cortes["bloco_pulso"] += 1
        return "Não consta no retrato; sigo de vigia.", cortes

    def _sub_handle(m: re.Match[str]) -> str:
        val = m.group(0)
        if val.lower() in _HANDLES_CASA:
            return val
        cortes["pii"] += 1
        return ""

    s = _RE_HANDLE.sub(_sub_handle, s)

    def _sub_ficha(m: re.Match[str]) -> str:
        cortes["pii"] += 1
        return ""

    s = _RE_FICHA_PII.sub(_sub_ficha, s)

    def _sub_id(m: re.Match[str]) -> str:
        cortes["id_cru"] += 1
        return ""

    s = _RE_ID_CRU.sub(_sub_id, s)

    def _sub_iso(m: re.Match[str]) -> str:
        cortes["iso"] += 1
        return m.group(1)

    s = _RE_ISO_TS.sub(_sub_iso, s)

    def _sub_data_iso(m: re.Match[str]) -> str:
        cortes["iso"] += 1
        return f"{m.group(2)}/{m.group(1)}"

    s = _RE_DATA_ISO.sub(_sub_data_iso, s)
    s, _n_ph = re.subn(r"\[(?:handle|ficha privada|fio)\]", "", s)
    if _n_ph:
        cortes["pii"] += _n_ph
    s = re.sub(r"[ \t]{2,}", " ", s).strip()

    sufixo = "… Resto no livrinho — peça o detalhe."
    if not permitir_parede and len(s) > limite and not s.endswith(sufixo):
        teto = max(80, limite - len(sufixo))
        corte = s[:teto]
        if " " in corte:
            corte = corte.rsplit(" ", 1)[0]
        corte = corte.rstrip(" ,;:-·.")
        s = corte + sufixo
        cortes["parede"] += 1

    return s, cortes


def registrar_cerca_stats(
    stats: dict | None, origem: str, cortes: Mapping[str, int]
) -> dict:
    """Acumula telemetria da cerca por origem (pii/id_cru/iso/parede)."""
    base = dict(stats or {})
    por_origem = dict(base.get("por_origem") or {})
    totais = dict(base.get("totais") or {"pii": 0, "id_cru": 0, "iso": 0, "parede": 0, "bloco_pulso": 0})
    chave = str(origem or "desconhecida")
    slot = dict(por_origem.get(chave) or {"pii": 0, "id_cru": 0, "iso": 0, "parede": 0, "bloco_pulso": 0, "cortes": 0})
    houve = False
    for k in ("pii", "id_cru", "iso", "parede", "bloco_pulso"):
        n = int(cortes.get(k) or 0)
        if n > 0:
            slot[k] = int(slot.get(k) or 0) + n
            totais[k] = int(totais.get(k) or 0) + n
            houve = True
    if houve:
        slot["cortes"] = int(slot.get("cortes") or 0) + 1
        por_origem[chave] = slot
    return {"por_origem": por_origem, "totais": totais}
