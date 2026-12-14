"""Migalhas estruturadas do Palco (Campanhas, Fases e Índice leve de Artes) para o Goblin.

Módulo isolado (regra anti-monólito) que fornece:
1. `resumo_retrato()`: segmento curto e zero-PII para `_pulso_bater()` no `api.py`:
   - `PALCO CAMPANHAS`: campanhas ativas com estado derivado e contagem por fase
     (publicadas, agendadas, planejadas, ideias, nao_validadas, divergentes, arquivadas).
   - `ACERVO ARTES`: contagem do acervo canónico + índice de títulos/nomes limpos
     para que o Goblin saiba se existe um desenho (ex.: goblin, krampus, bode) e
     se ele já está ligado a alguma publicação, sem poluir a aba Publicações.
2. `consultar_arte_no_acervo(termo)`: busca leve por termo em nomes/títulos de artes.
"""

from __future__ import annotations

import re
from pathlib import Path
from typing import Any

from . import chamados_store, db

ARTE_DESKTOP_PADRAO = Path(r"C:\Users\marcu\Desktop\todos_desenhos_transparentes")
_EXTS_ARTE = {".png", ".jpg", ".jpeg", ".webp"}


def _limpar_nome_arte(nome: str) -> str:
    stem = Path(nome).stem
    stem = re.sub(r"^\d+[\s_.-]*", "", stem)
    return re.sub(r"[_\-]+", " ", stem).strip()


def listar_indice_artes(pasta_acervo: Path | None = None) -> list[dict[str, Any]]:
    """Lista índice leve de artes (número, título/nome limpo, série e publicação vinculada)."""
    pasta = pasta_acervo or ARTE_DESKTOP_PADRAO
    por_chave: dict[str, dict[str, Any]] = {}

    if pasta.is_dir():
        for arq in sorted(pasta.iterdir()):
            if not arq.is_file() or arq.suffix.lower() not in _EXTS_ARTE:
                continue
            m = re.match(r"^(\d+)", arq.name)
            num = int(m.group(1)) if m else None
            chave = f"num:{num}" if num is not None else f"arq:{arq.name.lower()}"
            por_chave[chave] = {
                "numero": num,
                "nome": arq.name,
                "titulo": _limpar_nome_arte(arq.name) or arq.stem,
                "palacio_ids": [],
            }

    try:
        with db.connect() as con:
            try:
                for row in con.execute("SELECT numero, titulo, palacio_id FROM arte_unidades").fetchall():
                    num = int(row["numero"])
                    chave = f"num:{num}"
                    reg = por_chave.setdefault(
                        chave,
                        {"numero": num, "nome": f"arte-{num}", "titulo": f"Arte #{num}", "palacio_ids": []},
                    )
                    if row["titulo"]:
                        reg["titulo"] = str(row["titulo"]).strip()
                    if row["palacio_id"] is not None:
                        pid = int(row["palacio_id"])
                        if pid not in reg["palacio_ids"]:
                            reg["palacio_ids"].append(pid)
            except Exception:
                pass

            try:
                for row in con.execute(
                    "SELECT pi.palacio_id, pi.arte_numero, pi.nome "
                    "FROM publicacao_imagens pi "
                    "JOIN palacio_itens p ON p.id = pi.palacio_id "
                    "WHERE p.tipo = 'publicacao' AND COALESCE(p.status, 'aberto') != 'cancelado'"
                ).fetchall():
                    pid = int(row["palacio_id"])
                    num = int(row["arte_numero"]) if row["arte_numero"] is not None else None
                    nome = str(row["nome"] or "").strip()
                    chave = f"num:{num}" if num is not None else (f"arq:{nome.lower()}" if nome else "")
                    if not chave:
                        continue
                    reg = por_chave.setdefault(
                        chave,
                        {
                            "numero": num,
                            "nome": nome or f"arte-{num}",
                            "titulo": _limpar_nome_arte(nome) if nome else f"Arte #{num}",
                            "palacio_ids": [],
                        },
                    )
                    if pid not in reg["palacio_ids"]:
                        reg["palacio_ids"].append(pid)
            except Exception:
                pass

            try:
                pilhas_por_arq: dict[str, list[str]] = {}
                for row in con.execute(
                    "SELECT pa.rotulo, pi.item_chave "
                    "FROM pilhas_arte pa "
                    "JOIN pilhas_arte_itens pi ON pi.chave = pa.chave"
                ).fetchall():
                    rot = str(row["rotulo"] or "").strip()
                    ic = str(row["item_chave"] or "").strip()
                    if rot and ":" in ic:
                        arq_nome = ic.split(":", 1)[1].lower()
                        pilhas_por_arq.setdefault(arq_nome, []).append(rot)
                for reg in por_chave.values():
                    rotulos = pilhas_por_arq.get(str(reg.get("nome") or "").lower(), [])
                    if rotulos:
                        reg["pilhas_curadoria"] = sorted(set(rotulos))
            except Exception:
                pass
    except Exception:
        pass

    return list(por_chave.values())


def listar_pilhas_em_curadoria() -> list[dict[str, Any]]:
    """Lista pilhas manuais (pré-publicação) criadas no Debug que podem virar publicação."""
    out: list[dict[str, Any]] = []
    try:
        with db.connect() as con:
            rows = con.execute(
                "SELECT pa.chave, pa.rotulo, COUNT(pi.item_chave) AS cartas "
                "FROM pilhas_arte pa "
                "LEFT JOIN pilhas_arte_itens pi ON pi.chave = pa.chave "
                "GROUP BY pa.chave, pa.rotulo "
                "HAVING cartas > 0 "
                "ORDER BY pa.rotulo"
            ).fetchall()
            for r in rows:
                out.append({
                    "chave": str(r["chave"]),
                    "rotulo": str(r["rotulo"]),
                    "cartas": int(r["cartas"]),
                })
    except Exception:
        pass
    return out


def consultar_arte_no_acervo(termo: str, pasta_acervo: Path | None = None) -> list[dict[str, Any]]:
    """Busca desenhos no índice leve por termo (ex.: 'goblin', 'bode', 'krampus')."""
    q = (termo or "").strip().lower()
    if not q:
        return []
    achados: list[dict[str, Any]] = []
    for item in listar_indice_artes(pasta_acervo=pasta_acervo):
        alvo = f"{item.get('numero') or ''} {item.get('titulo') or ''} {item.get('nome') or ''}".lower()
        if q in alvo:
            achados.append(item)
    return achados


def resumo_retrato(pasta_acervo: Path | None = None) -> str:
    """Devolve segmentos `PALCO CAMPANHAS` e `ACERVO ARTES` prontos para o retrato do Goblin."""
    try:
        blocos = chamados_store.publicacoes_e_atividades_hoje({"mensagens": []})
    except Exception:
        blocos = {"campanhas_palco": [], "publicacoes_hoje": [], "publicacoes_mercurio": [], "publicacoes_arquivadas": []}

    camps = blocos.get("campanhas_palco") or []
    ativas = (blocos.get("publicacoes_hoje") or []) + (blocos.get("publicacoes_mercurio") or [])
    avulsas = [p for p in ativas if p.get("campanha_id") is None]
    arquivadas = blocos.get("publicacoes_arquivadas") or []

    partes_camp: list[str] = []
    for c in camps[:6]:
        partes_camp.append(
            f"#{c['id']} {c['titulo']} [{c['estado']}] "
            f"({c['publicadas']}/{c['total_ativas']} pub, "
            f"{c['agendadas']} agend, {c['planejadas']} plan, {c['ideias']} ideia, "
            f"{c['nao_validadas']} nao_val, {c['divergentes']} div, {c['arquivadas']} arq)"
        )
    if avulsas:
        partes_camp.append(f"Avulsas: {len(avulsas)}")
    if arquivadas:
        partes_camp.append(f"Arquivadas totais: {len(arquivadas)}")
    pilhas_cur = listar_pilhas_em_curadoria()
    if pilhas_cur:
        cur_txt = ", ".join(f"{p['rotulo']} ({p['cartas']} cartas)" for p in pilhas_cur[:6])
        partes_camp.append(f"Pilhas em curadoria (pre-publicacao): {cur_txt}")
    camp_txt = " | ".join(partes_camp) if partes_camp else "nenhuma campanha ativa"

    indice = listar_indice_artes(pasta_acervo=pasta_acervo)
    vinculadas = sum(1 for i in indice if i.get("palacio_ids"))
    amostra_nomes = ", ".join(
        f"#{i['numero']} {i['titulo']}" if i.get("numero") is not None else str(i.get("titulo"))
        for i in indice[:18]
    )
    acervo_txt = (
        f"{len(indice)} pecas no indice ({vinculadas} ligadas a publicacoes)"
        + (f"; amostra: {amostra_nomes}" if amostra_nomes else "")
    )
    return f"PALCO CAMPANHAS: {camp_txt}; ACERVO ARTES: {acervo_txt}; "
