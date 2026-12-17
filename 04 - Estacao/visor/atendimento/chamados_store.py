"""Armazenamento modular de chamados, fotos, publicações e atividades Raven <-> Mercúrio."""

from __future__ import annotations

import base64
import json
import re
import secrets
import time
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Callable

from . import chamados_higiene, db, palacio as palacio_mod

PASTA_ATENDIMENTO = Path(__file__).resolve().parent
PASTA_VISOR = PASTA_ATENDIMENTO.parent
CHAMADOS_PATH_PADRAO = PASTA_VISOR / "canal_chamados_mercurio.json"
CHAMADOS_FOTOS_PADRAO = PASTA_VISOR / "chamados_fotos"

PRIORIDADES_CHAMADO = ("urgente", "alta", "normal", "baixa")
PILARES_INSTAGRAM = ("Portfólio", "Educação", "Filosofia", "Ofertas", "Bastidores", "Marco")

_ASSINATURA_MAP = {
    "cao": "cao",
    "cão": "cao",
    "raven-nuvem": "raven-nuvem",
    "raven": "raven",
    "mercurio": "mercurio",
    "mercúrio": "mercurio",
    "marcus": "marcus",
    "goblin": "goblin",
}


def normalizar_assinatura(valor: Any, mensagem: str = "", de_padrao: str = "") -> str:
    """Deriva o autor canonico: campo assinatura explícito, sufixo '— Nome' na mensagem, ou canal 'de'."""
    bruto = str(valor or "").strip().lstrip("@").lower()
    if bruto in _ASSINATURA_MAP:
        return _ASSINATURA_MAP[bruto]
    if bruto:
        return bruto
    m = re.search(r"(?:—|--)\s*@?(c[aã]o|raven-nuvem|raven|merc[uú]rio|marcus|goblin)\s*$", str(mensagem or "").strip(), re.I)
    if m:
        return _ASSINATURA_MAP.get(m.group(1).lower(), m.group(1).lower())
    de_norm = str(de_padrao or "").strip().lower()
    return _ASSINATURA_MAP.get(de_norm, de_norm)


def extrair_mencoes(valor: Any = None, *textos: str) -> list[str]:
    """Extrai menções @agente únicas em ordem de aparição."""
    vistos: list[str] = []
    if isinstance(valor, list):
        for item in valor:
            tok = str(item or "").strip().lstrip("@").lower()
            norm = _ASSINATURA_MAP.get(tok, tok)
            if norm and norm not in vistos:
                vistos.append(norm)
    combinado = " ".join(str(t or "") for t in textos)
    for m in re.finditer(r"@(c[aã]o|raven-nuvem|raven|merc[uú]rio|marcus|goblin)\b", combinado, re.I):
        norm = _ASSINATURA_MAP.get(m.group(1).lower(), m.group(1).lower())
        if norm and norm not in vistos:
            vistos.append(norm)
    return vistos


def _dia_hora_local(valor: Any) -> tuple[str, str]:
    """(dia YYYY-MM-DD, HH:MM) em America/Sao_Paulo a partir de ISO com fuso/UTC.

    Sem fuso conta como hora local (formato historico do canal). Brasil sem
    horario de verao desde 2019: UTC-3 fixo serve os registros vivos.
    """
    s = str(valor or "").strip()
    if len(s) < 16:
        return s[:10], s[11:16]
    try:
        dt = datetime.fromisoformat(s.replace("Z", "+00:00"))
    except ValueError:
        return s[:10], s[11:16]
    if dt.tzinfo is not None:
        dt = dt.astimezone(timezone(timedelta(hours=-3)))
    return dt.date().isoformat(), dt.strftime("%H:%M")


def _epoch_atividade(valor: Any) -> float:
    """Instante numerico para ordenar atividades (0.0 quando nao se sabe ler).

    Sem fuso conta como hora local (UTC-3), a mesma regra do `_dia_hora_local`.
    """
    s = str(valor or "").strip()
    if not s:
        return 0.0
    try:
        dt = datetime.fromisoformat(s.replace("Z", "+00:00"))
    except ValueError:
        return 0.0
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone(timedelta(hours=-3)))
    return dt.timestamp()


def _atividades_finais(lista: list[dict[str, Any]], tecto: int = 8) -> list[dict[str, Any]]:
    """As mais recentes primeiro, cortadas no tecto; o `_ordem` nao sai daqui.

    Antes, o Palacio entrava primeiro e sem tecto: com 8 itens do dia a
    atividade real dos agentes (chamados) desaparecia da lista. Medido em
    2026-12-17: a lista da Raven eram 8/8 itens `pal_*` e zero chamados.
    """
    ordenadas = sorted(
        lista, key=lambda x: float(x.get("_ordem") or 0.0), reverse=True
    )[: max(0, int(tecto))]
    return [{k: v for k, v in item.items() if k != "_ordem"} for item in ordenadas]

ESTADOS_PUBLICACAO = ("ideia", "planejado", "finalizado", "agendado", "publicado")


def inferir_pilar_publicacao(materia: Any, texto: Any = "", formato: Any = "") -> str:
    bruto = f"{materia or ''} {texto or ''}".lower()
    if any(k in bruto for k in ("oferta", "promo", "condic", "especial", "flash", "fim de ano", "lote")):
        return "Ofertas"
    if any(k in bruto for k in ("portf", "exclusiv", "bode", "lobo", "myers", "cicatriz", "tatuag")):
        return "Portfólio"
    if any(k in bruto for k in ("educa", "cuidad", "hachura", "cicatriz", "faq", "dica")):
        return "Educação"
    if any(k in bruto for k in ("filo", "arqu", "memento", "sombra", "horror")):
        return "Filosofia"
    if any(k in bruto for k in ("bastidor", "processo", "rotina", "estudio", "bancada", "playlist")):
        return "Bastidores"
    if any(k in bruto for k in ("aviso", "marco", "agenda", "curitiba", "tribo do sol", "natal")):
        return "Marco"
    return "Ofertas" if str(formato or "").lower() == "promocao" else "Portfólio"
CATEGORIAS_CHAMADO = (
    "incidente",
    "lead_quente",
    "aprovacao",
    "campanha",
    "post",
    "promocao",
    "sistema",
    "geral",
)
FORMATOS_MIDIA = ("feed", "story", "reels", "")
PESO_PRIORIDADE = {"urgente": 0, "alta": 1, "normal": 2, "baixa": 3}

EXTS_FOTO = {
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".gif": "image/gif",
}


def normalizar_prioridade(
    valor: Any,
    assunto: str = "",
    mensagem: str = "",
    categoria: str = "",
) -> str:
    bruto = str(valor or "").strip().lower()
    cat = str(categoria or "").strip().lower()
    texto = f"{assunto} {mensagem}".lower()
    if bruto in ("urgente", "alta", "baixa"):
        return bruto
    if bruto == "normal":
        return "alta" if cat == "lead_quente" else "normal"
    if any(p in texto for p in ("[urgente]", "falha critica", "403", "502", "fora do ar", "caiu")):
        return "urgente"
    if cat == "lead_quente" or any(
        p in texto
        for p in (
            "[alta]",
            "dm quente",
            "respondeu com interesse",
            "lead quente",
            "sinal pago",
            "quero tatuar",
            "quero agendar",
            "aprovação",
            "aprovacao",
        )
    ):
        return "alta"
    return "normal"


def normalizar_categoria(valor: Any) -> str:
    bruto = str(valor or "").strip().lower()
    if bruto in ("promo", "promoção"):
        return "promocao"
    return bruto if bruto in CATEGORIAS_CHAMADO else "geral"


def prioridade_efetiva(msg: dict[str, Any]) -> str:
    p = str(msg.get("prioridade") or "").strip().lower()
    return p if p in PRIORIDADES_CHAMADO else "normal"


def eh_urgente_real(msg: dict[str, Any]) -> bool:
    return (not msg.get("resolvido")) and prioridade_efetiva(msg) == "urgente"


def eh_prioritario_aberto(msg: dict[str, Any]) -> bool:
    return (not msg.get("resolvido")) and prioridade_efetiva(msg) in ("urgente", "alta")


def normalizar_foto_chamado(valor: Any) -> str:
    texto = str(valor or "").strip()
    if not texto:
        return ""
    if texto.startswith(("/ponte-admin/chamado/foto?arq=", "http://", "https://", "data:image/")):
        return texto[:2000] if not texto.startswith("data:image/") else texto[:300_000]
    raise ValueError("foto deve ser uma URL http(s), rota local ou imagem valida")


def normalizar_fotos_chamado(valor: Any, principal: str = "") -> list[str]:
    itens: list[str] = []
    vistos: set[str] = set()
    brutos: list[Any] = []
    if str(principal or "").strip():
        brutos.append(principal)
    if isinstance(valor, (list, tuple)):
        brutos.extend(valor)
    for raw in brutos:
        try:
            limpa = normalizar_foto_chamado(raw)
        except ValueError:
            continue
        if limpa and limpa not in vistos:
            vistos.add(limpa)
            itens.append(limpa)
        if len(itens) >= 10:
            break
    return itens


def _detectar_extensao_imagem(dados: bytes, nome_hint: str = "") -> str:
    if dados.startswith(b"\x89PNG\r\n\x1a\n"):
        return ".png"
    if dados.startswith(b"\xff\xd8\xff"):
        return ".jpg"
    if dados.startswith(b"RIFF") and dados[8:12] == b"WEBP":
        return ".webp"
    if dados.startswith((b"GIF87a", b"GIF89a")):
        return ".gif"
    ext = Path(str(nome_hint or "")).suffix.lower()
    if ext in EXTS_FOTO:
        return ext
    raise ValueError("formato de imagem nao suportado (use PNG, JPG, WEBP ou GIF)")


def pasta_fotos_chamado(caminho_caixa: Path | None) -> Path:
    if caminho_caixa is not None and caminho_caixa.resolve() != CHAMADOS_PATH_PADRAO.resolve():
        return caminho_caixa.parent / "chamados_fotos"
    return CHAMADOS_FOTOS_PADRAO


def salvar_foto_base64(
    bruto_b64: str,
    *,
    chamado_id: str,
    nome_hint: str = "",
    pasta_fotos: Path = CHAMADOS_FOTOS_PADRAO,
) -> str:
    texto = str(bruto_b64 or "").strip()
    if not texto:
        return ""
    if texto.startswith("data:") and "," in texto:
        texto = texto.split(",", 1)[1]
    try:
        dados = base64.b64decode(texto, validate=True)
    except (ValueError, TypeError) as exc:
        raise ValueError("foto_base64 invalida") from exc
    if not dados or len(dados) > 3 * 1024 * 1024:
        raise ValueError("foto deve ter entre 1 byte e 3 MB")
    ext = _detectar_extensao_imagem(dados, nome_hint)
    seguro_id = re.sub(r"[^a-zA-Z0-9_-]", "", chamado_id)[:40] or "chamado"
    nome = f"{seguro_id}_{secrets.token_hex(4)}{ext}"
    pasta_fotos.mkdir(parents=True, exist_ok=True)
    (pasta_fotos / nome).write_bytes(dados)
    return f"/ponte-admin/chamado/foto?arq={nome}"


def remover_foto_local_se_gerenciada(foto_atual: str, pasta_fotos: Path) -> None:
    prefixo = "/ponte-admin/chamado/foto?arq="
    if not str(foto_atual or "").startswith(prefixo):
        return
    arq = Path(str(foto_atual)[len(prefixo):]).name
    if not arq:
        return
    alvo = pasta_fotos / arq
    try:
        if alvo.is_file():
            alvo.unlink()
    except OSError:
        pass


def normalizar_palacio_id(valor: Any) -> int | None:
    """A tarefa do Palacio a que o chamado se refere (None = sem ligacao).

    Sem `palacio_id` nao ha passe registado numa tarefa: um passe so soma
    pontos a uma tarefa quando esta explicitamente ligado a ela.
    """
    if valor is None or str(valor).strip() == "":
        return None
    try:
        numero = int(valor)
    except (TypeError, ValueError):
        return None
    return numero if numero > 0 else None


def resolver_cliente_ref(cliente_id: Any, cliente_nome: Any = "") -> tuple[int | None, str]:
    nome_hint = str(cliente_nome or "").strip()[:120]
    if cliente_id in (None, "", 0, "0"):
        return None, nome_hint
    try:
        cid = int(cliente_id)
    except (TypeError, ValueError) as exc:
        raise ValueError("cliente_id invalido") from exc
    if cid <= 0:
        return None, nome_hint
    try:
        with db.connect() as con:
            row = con.execute("SELECT nome, instagram FROM clientes WHERE id = ?", (cid,)).fetchone()
            if row:
                ig = f" (@{row['instagram']})" if row["instagram"] else ""
                return cid, f"{row['nome']}{ig}"[:120]
    except Exception:
        pass
    return cid, nome_hint or f"Cliente #{cid}"


def ordenar_chamados(msgs: list[dict[str, Any]]) -> list[dict[str, Any]]:
    indexed = list(enumerate(msgs))

    def chave(par: tuple[int, dict[str, Any]]) -> tuple[int, int, int]:
        idx, m = par
        resolvido = bool(m.get("resolvido"))
        prio = prioridade_efetiva(m)
        peso = PESO_PRIORIDADE.get(prio, 2) if (not resolvido and prio in ("urgente", "alta")) else 9
        return (0 if not resolvido and prio in ("urgente", "alta") else 1, peso, -idx)

    return [
        {
            **m,
            "prioridade": prioridade_efetiva(m),
            "categoria": normalizar_categoria(m.get("categoria")),
            "acao_requerida": str(m.get("acao_requerida") or ""),
            "prazo_em": str(m.get("prazo_em") or ""),
            "expira_em": str(m.get("expira_em") or ""),
            "foto": str(m.get("foto") or ""),
            "fotos": normalizar_fotos_chamado(m.get("fotos"), str(m.get("foto") or "")),
            "tipo_midia": str(m.get("tipo_midia") or ""),
            "cliente_id": m.get("cliente_id"),
            "cliente_nome": str(m.get("cliente_nome") or ""),
            "resolvido": bool(m.get("resolvido")),
            "resolvido_em": str(m.get("resolvido_em") or ""),
            "resolvido_por": str(m.get("resolvido_por") or ""),
            "pausas": m.get("pausas") or [],
        }
        for _, m in sorted(indexed, key=chave)
    ]


def ler_caixa_chamados(
    caminho: Path | None = None,
    *,
    aplicar_higiene: bool = True,
    ao_gravar: Callable[[dict[str, Any], Path], None] | None = None,
) -> dict[str, Any]:
    alvo = caminho or CHAMADOS_PATH_PADRAO
    try:
        dados = json.loads(alvo.read_text(encoding="utf-8"))
        if isinstance(dados, dict):
            dados.setdefault("mensagens", [])
            if aplicar_higiene and chamados_higiene.aplicar_expiracao_em_caixa(dados) > 0:
                if ao_gravar:
                    ao_gravar(dados, alvo)
            return dados
    except (OSError, ValueError):
        pass
    return {"mensagens": []}


def criar_item_mercurio(
    payload: dict[str, Any],
    caixa: dict[str, Any],
    *,
    exigir_resposta: bool = False,
) -> dict[str, Any]:
    if not isinstance(payload, dict):
        raise ValueError("payload JSON deve ser um objeto")
    texto = str(payload.get("mensagem") or payload.get("texto") or "").strip()
    if not texto:
        raise ValueError("campo 'mensagem' obrigatorio")
    assunto = str(payload.get("assunto") or ("Chamado do Mercúrio" if not exigir_resposta else "Resposta do Mercúrio")).strip()[:160]
    ref_id = str(payload.get("em_resposta_a") or "").strip()[:60]
    categoria = normalizar_categoria(payload.get("categoria"))
    prioridade = normalizar_prioridade(payload.get("prioridade"), assunto, texto, categoria=categoria)
    acao_req = str(payload.get("acao_requerida") or "").strip()[:240]
    prazo_em = str(payload.get("prazo_em") or "").strip()[:40]
    expira_em = str(payload.get("expira_em") or "").strip()[:40]
    foto = normalizar_foto_chamado(payload.get("foto") or payload.get("imagem_url") or "")
    fotos = normalizar_fotos_chamado(payload.get("fotos"), foto)
    if not foto and fotos:
        foto = fotos[0]
    tipo_midia = str(payload.get("tipo_midia") or "").strip().lower()
    if tipo_midia not in FORMATOS_MIDIA:
        tipo_midia = ""
    cid, cnome = resolver_cliente_ref(payload.get("cliente_id"), payload.get("cliente_nome") or "")
    palacio_id = normalizar_palacio_id(payload.get("palacio_id"))

    item = {
        "id": f"msg_{int(time.time())}_{secrets.token_hex(3)}",
        "quando": db.iso(),
        "de": "Mercurio",
        "para": "Raven",
        "em_resposta_a": ref_id,
        "palacio_id": palacio_id,
        "prioridade": prioridade,
        "categoria": categoria,
        "acao_requerida": acao_req,
        "prazo_em": prazo_em,
        "expira_em": expira_em,
        "foto": foto,
        "fotos": fotos,
        "tipo_midia": tipo_midia,
        "cliente_id": cid,
        "cliente_nome": cnome,
        "assunto": assunto,
        "mensagem": texto[:4000],
        "assinatura": normalizar_assinatura(payload.get("assinatura"), texto, "Mercurio"),
        "mencoes": extrair_mencoes(payload.get("mencoes"), assunto, texto),
        "resolvido": False,
    }
    caixa["mensagens"].append(item)
    caixa["ultima_resposta_mercurio"] = item["id"]
    return item


def emitir_item_raven(
    assunto: str,
    mensagem: str,
    *,
    prioridade: str = "",
    categoria: str = "geral",
    acao_requerida: str = "",
    prazo_em: str = "",
    expira_em: str = "",
    foto: str = "",
    foto_base64: str = "",
    foto_nome: str = "",
    tipo_midia: str = "",
    cliente_id: Any = None,
    cliente_nome: str = "",
    caminho: Path | None = None,
    caixa: dict[str, Any],
    em_resposta_a: str = "",
    palacio_id: Any = None,
    assinatura: str = "",
    mencoes: list[str] | None = None,
) -> dict[str, Any]:
    alvo = caminho or CHAMADOS_PATH_PADRAO
    cid = f"chm_{int(time.time())}_{secrets.token_hex(3)}"
    cat = normalizar_categoria(categoria)
    foto_final = ""
    if str(foto_base64 or "").strip():
        foto_final = salvar_foto_base64(
            foto_base64,
            chamado_id=cid,
            nome_hint=foto_nome,
            pasta_fotos=pasta_fotos_chamado(alvo),
        )
    elif str(foto or "").strip():
        foto_final = normalizar_foto_chamado(foto)
    fotos_final = normalizar_fotos_chamado(None, foto_final)
    midia = str(tipo_midia or "").strip().lower()
    if midia not in FORMATOS_MIDIA:
        midia = ""
    cli_id, cli_nome = resolver_cliente_ref(cliente_id, cliente_nome)
    item = {
        "id": cid,
        "quando": db.iso(),
        "de": "Raven",
        "para": "Mercurio",
        "em_resposta_a": str(em_resposta_a or "").strip()[:60],
        "palacio_id": normalizar_palacio_id(palacio_id),
        "prioridade": normalizar_prioridade(prioridade, assunto, mensagem, categoria=cat),
        "categoria": cat,
        "acao_requerida": str(acao_requerida or "").strip()[:240],
        "prazo_em": str(prazo_em or "").strip()[:40],
        "expira_em": str(expira_em or "").strip()[:40],
        "foto": foto_final,
        "fotos": fotos_final,
        "tipo_midia": midia,
        "cliente_id": cli_id,
        "cliente_nome": cli_nome,
        "assunto": assunto.strip()[:160],
        "mensagem": mensagem.strip()[:4000],
        "assinatura": normalizar_assinatura(assinatura, mensagem, "Raven"),
        "mencoes": extrair_mencoes(mencoes, assunto, mensagem),
        "lido_por_mercurio": False,
        "resolvido": False,
    }
    caixa["mensagens"].append(item)
    caixa["ultimo_chamado_raven"] = item["id"]
    return item


def aplicar_edicao_chamado(
    payload: dict[str, Any],
    caixa: dict[str, Any],
    *,
    caminho: Path | None = None,
) -> dict[str, Any]:
    alvo = caminho or CHAMADOS_PATH_PADRAO
    alvo_id = str(payload.get("id") or "").strip()
    if not alvo_id:
        raise ValueError("campo 'id' obrigatorio")
    pasta_fotos = pasta_fotos_chamado(alvo)
    encontrado = None
    for m in caixa.get("mensagens", []):
        if m.get("id") == alvo_id:
            if "assunto" in payload and str(payload["assunto"]).strip():
                m["assunto"] = str(payload["assunto"]).strip()[:160]
            if "mensagem" in payload and str(payload["mensagem"]).strip():
                m["mensagem"] = str(payload["mensagem"]).strip()[:4000]
            if "categoria" in payload:
                m["categoria"] = normalizar_categoria(payload["categoria"])
            if "prioridade" in payload:
                m["prioridade"] = normalizar_prioridade(
                    payload["prioridade"],
                    str(m.get("assunto") or ""),
                    str(m.get("mensagem") or ""),
                    categoria=str(m.get("categoria") or ""),
                )
            if "acao_requerida" in payload:
                m["acao_requerida"] = str(payload["acao_requerida"] or "").strip()[:240]
            if "fixo" in payload:
                m["fixo"] = bool(payload["fixo"])
            if "de" in payload and str(payload["de"] or "").strip():
                bruto_de = str(payload["de"]).strip()[:40]
                mapa_ag = {"raven": "Raven", "mercurio": "Mercurio", "mercúrio": "Mercurio", "marcus": "Marcus"}
                m["de"] = mapa_ag.get(bruto_de.lower(), bruto_de)
            if "para" in payload and str(payload["para"] or "").strip():
                bruto_para = str(payload["para"]).strip()[:40]
                mapa_ag = {"raven": "Raven", "mercurio": "Mercurio", "mercúrio": "Mercurio", "marcus": "Marcus"}
                novo_para = mapa_ag.get(bruto_para.lower(), bruto_para)
                if novo_para != m.get("para") and novo_para == "Mercurio":
                    m["lido_por_mercurio"] = False
                m["para"] = novo_para
            if "xp_bonus" in payload:
                try:
                    bonus_val = int(payload["xp_bonus"] or 0)
                except (TypeError, ValueError):
                    bonus_val = 0
                m["xp_bonus"] = max(0, min(200, bonus_val))
            if "tipo_midia" in payload:
                midia = str(payload["tipo_midia"] or "").strip().lower()
                m["tipo_midia"] = midia if midia in FORMATOS_MIDIA else ""
            if "cliente_id" in payload or "cliente_nome" in payload:
                cli_id, cli_nome = resolver_cliente_ref(
                    payload.get("cliente_id", m.get("cliente_id")),
                    payload.get("cliente_nome", m.get("cliente_nome") or ""),
                )
                m["cliente_id"] = cli_id
                m["cliente_nome"] = cli_nome
            if "foto_base64" in payload and str(payload.get("foto_base64") or "").strip():
                nova_foto = salvar_foto_base64(
                    str(payload["foto_base64"]),
                    chamado_id=alvo_id,
                    nome_hint=str(payload.get("foto_nome") or ""),
                    pasta_fotos=pasta_fotos,
                )
                remover_foto_local_se_gerenciada(str(m.get("foto") or ""), pasta_fotos)
                m["foto"] = nova_foto
            elif "foto" in payload:
                nova_foto = normalizar_foto_chamado(payload.get("foto"))
                if nova_foto != str(m.get("foto") or ""):
                    remover_foto_local_se_gerenciada(str(m.get("foto") or ""), pasta_fotos)
                m["foto"] = nova_foto
            if "fotos" in payload:
                m["fotos"] = normalizar_fotos_chamado(payload.get("fotos"), str(m.get("foto") or ""))
                if not str(m.get("foto") or "") and m["fotos"]:
                    m["foto"] = m["fotos"][0]
            if "resolvido" in payload:
                res_flag = bool(payload["resolvido"])
                m["resolvido"] = res_flag
                m["resolvido_em"] = db.iso() if res_flag else ""
                m["resolvido_por"] = str(payload.get("autor") or "Marcus").strip()[:60] if res_flag else ""
            m["editado_em"] = db.iso()
            m["editado_por"] = str(payload.get("autor") or "Marcus").strip()[:60]
            encontrado = m
            break
    if encontrado is None:
        raise ValueError(f"chamado nao encontrado: {alvo_id}")
    return encontrado


def editar_foto_palacio_item(payload: dict[str, Any]) -> dict[str, Any]:
    """Atualiza, envia via base64 ou remove a foto de um item de publicação no Palácio."""
    if not isinstance(payload, dict):
        raise ValueError("payload JSON deve ser um objeto")
    try:
        item_id = int(payload.get("id") or 0)
    except (TypeError, ValueError) as exc:
        raise ValueError("campo 'id' obrigatorio") from exc
    if item_id <= 0:
        raise ValueError("campo 'id' obrigatorio")
    with db.connect() as con:
        atual = con.execute("SELECT * FROM palacio_itens WHERE id = ?", (item_id,)).fetchone()
        if atual is None:
            raise ValueError(f"item nao encontrado: {item_id}")
        foto_antiga = str(atual["foto"] if "foto" in atual.keys() else "")
        if str(payload.get("foto_base64") or "").strip():
            nova_foto = salvar_foto_base64(
                str(payload["foto_base64"]),
                chamado_id=f"palacio_{item_id}",
                nome_hint=str(payload.get("foto_nome") or ""),
                pasta_fotos=CHAMADOS_FOTOS_PADRAO,
            )
            remover_foto_local_se_gerenciada(foto_antiga, CHAMADOS_FOTOS_PADRAO)
        else:
            nova_foto = normalizar_foto_chamado(payload.get("foto"))
            if nova_foto != foto_antiga:
                remover_foto_local_se_gerenciada(foto_antiga, CHAMADOS_FOTOS_PADRAO)
        item = palacio_mod.atualizar(con, item_id, {"foto": nova_foto})
    return {"ok": True, "item": item}


def _palavra_formato(formato: str) -> str:
    fmt = (formato or "").strip().lower()
    if fmt == "story":
        return "Story"
    if fmt in ("reels", "reel"):
        return "Reel"
    if fmt == "carrossel":
        return "Carrossel"
    return "Post"


def _derivar_estado_campanha(
    camp: dict[str, Any],
    contagens: dict[str, int],
    dia_ref: str,
) -> str:
    """Deriva naturalmente o ciclo de vida da campanha a partir das filhas e do prazo."""
    est_explicit = str(camp.get("estado_post") or "").strip().lower()
    ativas = contagens["total_ativas"]
    arquivadas = contagens["arquivadas"]
    if est_explicit == "arquivado" or (ativas == 0 and arquivadas > 0):
        return "arquivada"
    if ativas == 0:
        return "planejada"
    if contagens["publicadas"] == ativas:
        return "concluida"
    em_curso = (
        contagens["publicadas"] > 0
        or contagens["agendadas"] > 0
        or contagens["finalizadas"] > 0
        or contagens["divergentes"] > 0
    )
    dia_ini = str(camp.get("dia") or "")
    prazo = str(camp.get("prazo") or "")
    na_janela = bool(dia_ini and dia_ini <= dia_ref and (not prazo or dia_ref <= prazo))
    if em_curso or na_janela:
        return "em_andamento"
    return "planejada"


def publicacoes_e_atividades_hoje(caixa: dict[str, Any], dia: str | None = None) -> dict[str, Any]:
    """Consolida Publicações (com hierarquia de campanhas, fases e arquivadas) e Atividades."""
    dia_ref = dia or palacio_mod.hoje()
    itens_dia: list[dict[str, Any]] = []
    itens_pubs: list[dict[str, Any]] = []
    itens_camps: list[dict[str, Any]] = []
    cartas_por_pub: dict[int, int] = {}
    try:
        with db.connect() as con:
            itens_dia = palacio_mod.listar(con, dia_ref)
            rows_camp = con.execute(
                "SELECT * FROM palacio_itens "
                "WHERE tipo = 'campanha' "
                "AND COALESCE(status, 'aberto') != 'cancelado' "
                "ORDER BY dia, id"
            ).fetchall()
            itens_camps = [palacio_mod.item_json(r) for r in rows_camp]
            rows_pub = con.execute(
                "SELECT * FROM palacio_itens "
                "WHERE tipo = 'publicacao' "
                "AND COALESCE(status, 'aberto') != 'cancelado' "
                "ORDER BY dia, hora, ordem, id"
            ).fetchall()
            itens_pubs = [palacio_mod.item_json(r) for r in rows_pub]
            try:
                for row_c in con.execute(
                    "SELECT palacio_id, COUNT(*) AS n FROM publicacao_imagens GROUP BY palacio_id"
                ).fetchall():
                    cartas_por_pub[int(row_c["palacio_id"])] = int(row_c["n"])
            except Exception:
                cartas_por_pub = {}
    except Exception:
        itens_dia = []
        itens_pubs = []
        itens_camps = []
        cartas_por_pub = {}

    camps_por_id: dict[int, dict[str, Any]] = {int(c["id"]): c for c in itens_camps}

    # Calcula post_ref cronológico dentro de cada campanha (apenas itens não arquivados)
    ordem_por_camp: dict[int, list[dict[str, Any]]] = {}
    for it in itens_pubs:
        est_raw_c = str(it.get("estado_post") or "").strip().lower()
        if est_raw_c == "arquivado":
            continue
        sub = it.get("subtarefa_de")
        if sub is not None and int(sub) in camps_por_id:
            ordem_por_camp.setdefault(int(sub), []).append(it)
    post_ref_por_id: dict[int, str] = {}
    for cid, lista_c in ordem_por_camp.items():
        tot_c = len(lista_c)
        for idx_c, it_c in enumerate(lista_c, start=1):
            palavra = _palavra_formato(str(it_c.get("formato") or "feed"))
            post_ref_por_id[int(it_c["id"])] = f"{palavra} {idx_c}/{tot_c}"

    # Agregadores de conferência rápida por campanha
    agg_camp: dict[int, dict[str, Any]] = {}
    for cid in camps_por_id:
        agg_camp[cid] = {
            "total_ativas": 0,
            "publicadas": 0,
            "agendadas": 0,
            "finalizadas": 0,
            "planejadas": 0,
            "ideias": 0,
            "nao_validadas": 0,
            "divergentes": 0,
            "arquivadas": 0,
            "sem_foto": 0,
            "sem_link": 0,
            "por_formato": {"feed": 0, "carrossel": 0, "story": 0, "reels": 0},
        }

    publicacoes: list[dict[str, Any]] = []
    publicacoes_mercurio: list[dict[str, Any]] = []
    publicacoes_arquivadas: list[dict[str, Any]] = []
    atividades_merc: list[dict[str, Any]] = []
    atividades_raven: list[dict[str, Any]] = []

    for it in itens_pubs:
        formato = str(it.get("formato") or "post").lower()
        formato_norm = formato if formato in ("feed", "story", "reels", "carrossel") else "feed"
        mat_raw = str(it.get("materia") or "")
        mat_low = mat_raw.lower()
        txt_low = str(it.get("texto") or "").lower()
        if "campanha" in mat_low:
            categoria_post = "campanha"
        elif mat_low.startswith("post ·") or mat_low == "post":
            categoria_post = "post"
        elif mat_low.startswith("promo") or formato == "promocao" or any(
            k in mat_low or k in txt_low for k in ("promo", "condic", "especial", "oferta", "flash")
        ):
            categoria_post = "promocao"
        else:
            categoria_post = "post"
        est_raw = str(
            it.get("estado_post")
            or ("publicado" if it.get("link_publicado") or it.get("feito") else "ideia")
        ).strip().lower()
        est_post = "ideia" if est_raw == "rascunho" else est_raw
        dia_it = str(it.get("dia") or dia_ref)
        hora_it = str(it.get("hora") or "")
        horario_fmt = f"{dia_it[8:10]}/{dia_it[5:7]} {hora_it}".strip() if dia_it != dia_ref else hora_it
        pilar_it = inferir_pilar_publicacao(mat_raw, it.get("texto"), formato)
        foto_raw = str(it.get("foto") or "").strip()
        fotos_item: list[str] = []
        if foto_raw.startswith("["):
            try:
                fotos_item = normalizar_fotos_chamado(json.loads(foto_raw))
            except ValueError:
                fotos_item = []
        elif foto_raw:
            fotos_item = [foto_raw]
        foto_principal = fotos_item[0] if fotos_item else ""

        sub_val = it.get("subtarefa_de")
        camp_id = int(sub_val) if sub_val is not None and int(sub_val) in camps_por_id else None
        camp_nome = str(camps_por_id[camp_id].get("texto") or "") if camp_id is not None else ""
        pid_int = int(it["id"])
        cartas_n = cartas_por_pub.get(pid_int, 0)

        item_pub = {
            "id": f"palacio_{pid_int}",
            "palacio_id": pid_int,
            "fonte": "palacio",
            "categoria": categoria_post,
            "pilar": pilar_it,
            "materia": mat_raw,
            "formato": formato_norm,
            "titulo": it.get("texto", ""),
            "arte": it.get("alvo") or mat_raw or "",
            "legenda": it.get("observacao") or "",
            "dia": dia_it,
            "hora": hora_it,
            "horario": horario_fmt,
            "estado": est_post,
            "link_publicado": it.get("link_publicado") or "",
            "foto": foto_principal,
            "fotos": fotos_item,
            "feito": bool(it.get("feito")),
            "campanha_id": camp_id,
            "campanha_nome": camp_nome,
            "post_ref": post_ref_por_id.get(pid_int, ""),
            "cartas_total": cartas_n,
        }

        if camp_id is not None:
            ag = agg_camp[camp_id]
            if est_post == "arquivado":
                ag["arquivadas"] += 1
            else:
                ag["total_ativas"] += 1
                ag["por_formato"][formato_norm] = ag["por_formato"].get(formato_norm, 0) + 1
                if not foto_principal and not fotos_item:
                    ag["sem_foto"] += 1
                if not item_pub["link_publicado"]:
                    ag["sem_link"] += 1
                if est_post == "publicado" or item_pub["feito"]:
                    ag["publicadas"] += 1
                elif est_post == "agendado":
                    ag["agendadas"] += 1
                elif est_post == "finalizado":
                    ag["finalizadas"] += 1
                elif est_post == "planejado":
                    ag["planejadas"] += 1
                elif est_post == "divergente":
                    ag["divergentes"] += 1
                elif est_post in ("nao_validada", "congelada"):
                    ag["nao_validadas"] += 1
                else:
                    ag["ideias"] += 1

        if est_post == "arquivado":
            publicacoes_arquivadas.append(item_pub)
        elif est_post in ("planejado", "agendado", "finalizado"):
            publicacoes.append(item_pub)
        else:
            publicacoes_mercurio.append(item_pub)

    campanhas_palco: list[dict[str, Any]] = []
    for c in itens_camps:
        cid = int(c["id"])
        ag = agg_camp[cid]
        estado_deriv = _derivar_estado_campanha(c, ag, dia_ref)
        prazo_c = str(c.get("prazo") or "")
        atrasada = bool(
            prazo_c
            and prazo_c < dia_ref
            and estado_deriv not in ("concluida", "arquivada")
            and ag["total_ativas"] > ag["publicadas"]
        )
        campanhas_palco.append({
            "id": cid,
            "titulo": str(c.get("texto") or f"Campanha #{cid}"),
            "dia": str(c.get("dia") or ""),
            "prazo": prazo_c,
            "estado": estado_deriv,
            "atrasada": atrasada,
            **ag,
        })

    for it in itens_dia:
        estado = "feito" if it.get("feito") else ("fazendo" if it.get("status") == "fazendo" else "aguardando")
        tipo_it = str(it.get("tipo") or "")
        alvo_lista = atividades_merc if str(it.get("origem") or "") == "mercurio" else atividades_raven
        hora_it = str(it.get("hora") or "")
        # A ordem e o instante do item (hora marcada no dia; senao a criacao),
        # para o corte de 8 escolher os mais recentes e nao os primeiros da fila.
        quando_it = (
            f"{it.get('dia') or dia_ref}T{hora_it}:00"
            if hora_it
            else str(it.get("criado_em") or "")
        )
        alvo_lista.append({
            "id": f"pal_{it['id']}",
            "titulo": it.get("texto", ""),
            "horario": it.get("hora") or _dia_hora_local(it.get("criado_em"))[1],
            "estado": estado,
            "tipo": tipo_it,
            "_ordem": _epoch_atividade(quando_it),
        })

    for m in ordenar_chamados(caixa.get("mensagens", [])):
        cat = str(m.get("categoria") or "geral")
        quando_dia, hora_m = _dia_hora_local(m.get("quando"))
        if not m.get("resolvido") and (
            cat in ("post", "promocao")
            or (cat == "campanha" and (m.get("foto") or m.get("fotos")))
        ):
            fotos_m = normalizar_fotos_chamado(m.get("fotos"), str(m.get("foto") or ""))
            publicacoes.append({
                "id": m["id"],
                "chamado_id": m["id"],
                "fonte": "chamado",
                "categoria": "promocao" if cat == "promocao" else ("campanha" if cat == "campanha" else "post"),
                "pilar": inferir_pilar_publicacao(cat, m.get("assunto"), m.get("tipo_midia")),
                "formato": m.get("tipo_midia") or ("story" if "story" in str(m.get("assunto") or "").lower() else "feed"),
                "titulo": m.get("assunto", ""),
                "arte": "",
                "legenda": m.get("mensagem", ""),
                "horario": hora_m,
                "estado": "publicado" if m.get("resolvido") else "aguardando_marcus",
                "link_publicado": "",
                "foto": m.get("foto") or (fotos_m[0] if fotos_m else ""),
                "fotos": fotos_m,
                "feito": bool(m.get("resolvido")),
            })
        if quando_dia == dia_ref or not m.get("resolvido"):
            estado_c = "feito" if m.get("resolvido") else ("aguardando" if m.get("para") == "Mercurio" else "fazendo")
            if m.get("de") == "Mercurio" or m.get("para") == "Mercurio":
                item_atv = {
                    "id": m["id"],
                    "titulo": m.get("assunto", ""),
                    "horario": hora_m,
                    "estado": estado_c,
                    "tipo": cat,
                    "_ordem": _epoch_atividade(m.get("quando")),
                }
                if m.get("de") == "Mercurio":
                    atividades_merc.append(item_atv)
                elif m.get("de") == "Raven":
                    atividades_raven.append(item_atv)

    return {
        "dia": dia_ref,
        "publicacoes_hoje": publicacoes,
        "publicacoes_mercurio": publicacoes_mercurio,
        "publicacoes_arquivadas": publicacoes_arquivadas,
        "campanhas_palco": campanhas_palco,
        "atividades_hoje": {
            "mercurio": _atividades_finais(atividades_merc),
            "raven": _atividades_finais(atividades_raven),
        },
    }
