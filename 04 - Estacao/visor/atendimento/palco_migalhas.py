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

import json
import re
from pathlib import Path
from typing import Any

from . import chamados_store, db

ARTE_DESKTOP_PADRAO = Path(r"C:\Users\marcu\Desktop\todos_desenhos_transparentes")
PRODUCAO_ARTES_PATH = db.DB_PATH.with_name("producao_artes.json")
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
                cols_au = {r[1] for r in con.execute("PRAGMA table_info(arte_unidades)").fetchall()}
                sql_au = (
                    "SELECT numero, titulo, palacio_id, uso FROM arte_unidades"
                    if "uso" in cols_au
                    else "SELECT numero, titulo, palacio_id, '' AS uso FROM arte_unidades"
                )
                for row in con.execute(sql_au).fetchall():
                    num = int(row["numero"])
                    chave = f"num:{num}"
                    reg = por_chave.setdefault(
                        chave,
                        {"numero": num, "nome": f"arte-{num}", "titulo": f"Arte #{num}", "palacio_ids": []},
                    )
                    if row["titulo"]:
                        reg["titulo"] = str(row["titulo"]).strip()
                    if row["uso"]:
                        reg["uso"] = str(row["uso"]).strip().lower()
                    if row["palacio_id"] is not None:
                        pid = int(row["palacio_id"])
                        if pid not in reg["palacio_ids"]:
                            reg["palacio_ids"].append(pid)
            except Exception:
                pass

            try:
                cols_aun = {r[1] for r in con.execute("PRAGMA table_info(arte_unidades_nome)").fetchall()}
                if "uso" in cols_aun:
                    for row in con.execute("SELECT nome, arte_numero, uso FROM arte_unidades_nome WHERE COALESCE(uso,'') != ''").fetchall():
                        num_n = row["arte_numero"]
                        nome_n = str(row["nome"] or "").strip().lower()
                        chave_n = f"num:{int(num_n)}" if num_n is not None else (f"arq:{nome_n}" if nome_n else "")
                        if chave_n and chave_n in por_chave and not por_chave[chave_n].get("uso"):
                            por_chave[chave_n]["uso"] = str(row["uso"]).strip().lower()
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
                    "SELECT pa.rotulo, pi.grupo, pi.nome "
                    "FROM pilhas_arte pa "
                    "JOIN pilhas_arte_itens pi ON pi.chave = pa.chave"
                ).fetchall():
                    rot = str(row["rotulo"] or "").strip()
                    arq_nome = str(row["nome"] or "").strip().lower()
                    if rot and arq_nome:
                        pilhas_por_arq.setdefault(arq_nome, []).append(rot)
                        if rot.lower() == "vendidas":
                            for reg in por_chave.values():
                                if str(reg.get("nome") or "").lower() == arq_nome and not reg.get("uso"):
                                    reg["uso"] = "vendida"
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
                "SELECT pa.chave, pa.rotulo, COUNT(pi.nome) AS cartas "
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


def resumo_auditoria_artes(
    pasta_acervo: Path | None = None,
    pasta_drive: Path | None = None,
) -> dict[str, Any]:
    """Contadores compactos (zero PII) de classificação do acervo e espelho do Drive."""
    indice = listar_indice_artes(pasta_acervo=pasta_acervo)
    cont = {
        "total": len(indice),
        "vendidas": 0,
        "disponiveis": 0,
        "reservadas": 0,
        "uso_interno": 0,
        "descartadas": 0,
        "sem_status": 0,
        "drive_arquivos": 0,
        "drive_ausentes": 0,
    }
    for it in indice:
        u = str(it.get("uso") or "").strip().lower()
        if u == "vendida":
            cont["vendidas"] += 1
        elif u == "disponivel":
            cont["disponiveis"] += 1
        elif u == "reservada":
            cont["reservadas"] += 1
        elif u == "uso_interno":
            cont["uso_interno"] += 1
        elif u == "descartada":
            cont["descartadas"] += 1
        else:
            cont["sem_status"] += 1

    # Conta também cópias/posts em arte_unidades_nome classificadas fora do índice numérico
    try:
        with db.connect() as con:
            cols = {r[1] for r in con.execute("PRAGMA table_info(arte_unidades_nome)").fetchall()}
            if "uso" in cols:
                for row in con.execute(
                    "SELECT uso FROM arte_unidades_nome WHERE arte_numero IS NULL AND COALESCE(uso, '') != ''"
                ).fetchall():
                    u = str(row["uso"] or "").strip().lower()
                    if u == "vendida":
                        cont["vendidas"] += 1
                    elif u == "disponivel":
                        cont["disponiveis"] += 1
                    elif u == "reservada":
                        cont["reservadas"] += 1
                    elif u == "uso_interno":
                        cont["uso_interno"] += 1
                    elif u == "descartada":
                        cont["descartadas"] += 1
    except Exception:
        pass

    drive_base = pasta_drive or Path(r"I:\Meu Drive\mercurio")
    manifesto_p = drive_base / "01 - Raven para Mercurio" / "publicacoes" / "palco" / "manifesto_imagens_palco.json"
    if manifesto_p.is_file():
        try:
            m = json.loads(manifesto_p.read_text(encoding="utf-8"))
            cont["drive_arquivos"] = int(m.get("total_arquivos") or 0)
            cont["drive_ausentes"] = len(m.get("ausentes") or [])
        except Exception:
            pass
    return cont


def resumo_retrato(pasta_acervo: Path | None = None, pasta_drive: Path | None = None) -> str:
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
        def _chave_avulsa(p: dict[str, Any]) -> tuple[str, str, int]:
            try:
                pid_av = int(p.get("palacio_id") or 0)
            except (TypeError, ValueError):
                pid_av = 0
            return (str(p.get("dia") or ""), str(p.get("hora") or ""), pid_av)

        amostra_av: list[str] = []
        for p in sorted(avulsas, key=_chave_avulsa)[:12]:
            pid_av = p.get("palacio_id") or p.get("id")
            tit_av = str(p.get("titulo") or "").strip()[:48]
            marcas = [str(p.get("estado") or "?")]
            if p.get("dia"):
                marcas.append(str(p.get("dia")) + (f" {p.get('hora')}" if p.get("hora") else ""))
            if not str(p.get("foto") or "").strip():
                marcas.append("sem foto")
            amostra_av.append(f"#{pid_av} {tit_av} [{', '.join(marcas)}]")
        resto_av = f" [+{len(avulsas) - 12} restantes]" if len(avulsas) > 12 else ""
        partes_camp.append(
            f"Avulsas sem campanha: {len(avulsas)} — " + " | ".join(amostra_av) + resto_av
        )
    if arquivadas:
        partes_camp.append(f"Arquivadas totais: {len(arquivadas)}")
    pilhas_cur = listar_pilhas_em_curadoria()
    if pilhas_cur:
        cur_txt = ", ".join(f"{p['rotulo']} ({p['cartas']} cartas)" for p in pilhas_cur[:6])
        partes_camp.append(f"Pilhas em curadoria (pre-publicacao): {cur_txt}")
    camp_txt = " | ".join(partes_camp) if partes_camp else "nenhuma campanha ativa"

    indice = listar_indice_artes(pasta_acervo=pasta_acervo)
    vinculadas = sum(1 for i in indice if i.get("palacio_ids"))
    aud = resumo_auditoria_artes(pasta_acervo=pasta_acervo, pasta_drive=pasta_drive)
    amostra_nomes = ", ".join(
        f"#{i['numero']} {i['titulo']}" if i.get("numero") is not None else str(i.get("titulo"))
        for i in indice[:18]
    )
    acervo_txt = (
        f"{len(indice)} pecas no indice ({vinculadas} ligadas a publicacoes; "
        f"auditoria: {aud['vendidas']} vendidas, {aud['disponiveis']} disponiveis, "
        f"{aud['reservadas']} reservadas, {aud['uso_interno']} uso_interno, "
        f"{aud['sem_status']} sem_status; "
        f"drive palco: {aud['drive_arquivos']} arq, {aud['drive_ausentes']} ausentes)"
        + (f"; amostra: {amostra_nomes}" if amostra_nomes else "")
    )
    prod_txt = resumo_producao_artes()
    return f"PALCO CAMPANHAS: {camp_txt}; ACERVO ARTES: {acervo_txt}; {prod_txt}; "


def carregar_producao_artes(path: Path | None = None) -> dict[str, Any]:
    """Lê o índice de recibos de produção de artes (`producao_artes.json`)."""
    alvo = path or PRODUCAO_ARTES_PATH
    base: dict[str, Any] = {"versao": 1, "atualizado_em": "", "presets_aprovados": [], "pecas": []}
    if not alvo.is_file():
        return base
    try:
        bruto = json.loads(alvo.read_text(encoding="utf-8"))
        if isinstance(bruto, dict):
            base["atualizado_em"] = str(bruto.get("atualizado_em") or "")
            base["presets_aprovados"] = [str(p) for p in (bruto.get("presets_aprovados") or []) if str(p).strip()]
            base["pecas"] = [p for p in (bruto.get("pecas") or []) if isinstance(p, dict)]
    except Exception:
        pass
    return base


def registrar_producao_arte(
    palacio_id: int,
    *,
    formato: str,
    preset: str,
    matrizes: list[str] | tuple[str, ...] = (),
    matriz_intacta: bool = True,
    rodadas: int = 1,
    arte_final: str = "",
    path: Path | None = None,
) -> dict[str, Any]:
    """Grava ou atualiza um recibo mensurável de produção de arte (sem PII)."""
    alvo = path or PRODUCAO_ARTES_PATH
    dados = carregar_producao_artes(alvo)
    pid = int(palacio_id)
    agora = db.iso()
    item = {
        "palacio_id": pid,
        "formato": str(formato or "").strip().lower(),
        "preset": str(preset or "").strip(),
        "matrizes": [str(m).strip() for m in matrizes if str(m).strip()],
        "matriz_intacta": bool(matriz_intacta),
        "rodadas": max(1, int(rodadas)),
        "arte_final": str(arte_final or "").strip(),
        "atualizado_em": agora,
    }
    pecas = [p for p in dados["pecas"] if int(p.get("palacio_id") or 0) != pid]
    pecas.append(item)
    dados["pecas"] = pecas
    dados["atualizado_em"] = agora
    alvo.parent.mkdir(parents=True, exist_ok=True)
    alvo.write_text(json.dumps(dados, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return item


def resumo_producao_artes(path: Path | None = None) -> str:
    """Migalha compacta de produção de artes para o pulso do Goblin (zero PII)."""
    dados = carregar_producao_artes(path)
    recibos_por_id = {
        int(p.get("palacio_id") or 0): p for p in dados.get("pecas") or [] if p.get("palacio_id") is not None
    }

    prontas_aval: list[str] = []
    sem_foto: list[str] = []
    try:
        with db.connect() as con:
            rows = con.execute(
                "SELECT id, formato, texto, foto, estado_post FROM palacio_itens "
                "WHERE tipo = 'publicacao' AND COALESCE(status, 'aberto') != 'cancelado' "
                "AND COALESCE(estado_post, '') NOT IN ('publicado', 'arquivada') "
                "ORDER BY id"
            ).fetchall()
            for r in rows:
                pid = int(r["id"])
                fmt = str(r["formato"] or "post").strip()
                txt_curto = " ".join(str(r["texto"] or "").split())[:28]
                foto = str(r["foto"] or "").strip()
                est = str(r["estado_post"] or "").strip()
                rec = recibos_por_id.get(pid)
                extra_r = f" {rec['rodadas']}r" if rec and rec.get("rodadas") else ""
                if not foto:
                    sem_foto.append(f"#{pid} {fmt} {txt_curto}".strip())
                elif est == "nao_validada":
                    prontas_aval.append(f"#{pid} {fmt}{extra_r}".strip())
    except Exception:
        pass

    pecas = dados.get("pecas") or []
    media_r = (sum(int(p.get("rodadas") or 1) for p in pecas) / len(pecas)) if pecas else 0.0
    intactas = sum(1 for p in pecas if p.get("matriz_intacta"))
    taxa_intacta = int(round((intactas / len(pecas)) * 100)) if pecas else 100
    presets = ", ".join(dados.get("presets_aprovados") or [])

    bloco_aval = f"prontas p/ aval {len(prontas_aval)}" + (f" ({', '.join(prontas_aval[:5])})" if prontas_aval else "")
    bloco_sem = f"sem foto {len(sem_foto)}" + (f" ({', '.join(sem_foto[:4])})" if sem_foto else "")
    bloco_met = f"recibos {len(pecas)} (media {media_r:.1f}r/peca, matriz intacta {taxa_intacta}%)"
    if presets:
        bloco_met += f" · presets: {presets}"
    return f"PRODUCAO ARTES: {bloco_aval} | {bloco_sem} | {bloco_met}"
