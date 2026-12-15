"""Gestão de unidades, pilhas, vínculos e catálogo de Debug das artes do Palco.

Extraído de `ponte_muse.py` para manter os módulos abaixo de 2.500 linhas.
"""

from __future__ import annotations

import csv
import hashlib
import json
import re
import shutil
import sys
import threading
import time
from datetime import datetime, timedelta
from pathlib import Path
from typing import Any
from urllib.parse import quote

if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
    from atendimento import db, ponte_artes_composicao as comp
else:
    from . import db, ponte_artes_composicao as comp

CHAMADOS_FOTOS_PADRAO = comp.CHAMADOS_FOTOS_PADRAO
DRIVE_MERCURIO_PADRAO = comp.DRIVE_MERCURIO_PADRAO
ARTE_DESKTOP_PADRAO = comp.ARTE_DESKTOP_PADRAO
_EXTS_ARTE_UPLOAD = comp._EXTS_ARTE_UPLOAD
_numero_de_nome = comp._numero_de_nome
_pm = comp._pm

# Re-exporta funções de composição para consumo único via `ponte_artes` ou `ponte_muse`.
_montar_composicao = comp._montar_composicao
_CORES_CAMADA = comp._CORES_CAMADA
_frac_cam = comp._frac_cam
_cor_camada = comp._cor_camada
_fonte_camada = comp._fonte_camada
_resolver_imagem_camada = comp._resolver_imagem_camada
_desenhar_moldura_e_rotulos = comp._desenhar_moldura_e_rotulos
_render_camadas = comp._render_camadas
_compor_camadas = comp._compor_camadas
_listar_versoes = comp._listar_versoes
_ler_gemini_key = comp._ler_gemini_key
_gerar_com_gemini = comp._gerar_com_gemini
_gerar_com_pollinations = comp._gerar_com_pollinations
_gerar_imagem = comp._gerar_imagem
_guardar_arte_upload = comp._guardar_arte_upload
_pasta_fundos = comp._pasta_fundos
_guardar_fundo_upload = comp._guardar_fundo_upload
_miniatura_arte = comp._miniatura_arte

_ESTADO_ARTE_CACHE: dict[tuple[str, int], tuple[str, float]] = {}
_DEBUG_DADOS_LOCK = threading.Lock()
_DEBUG_DADOS_CACHE: dict[str, Any] = {"chave": None, "expira": 0.0, "dados": None}
DEBUG_CACHE_TTL_S = 20.0


def invalidar_cache_debug() -> None:
    """Limpa o snapshot em memória após qualquer escrita em artes, pilhas ou vínculos."""
    with _DEBUG_DADOS_LOCK:
        _DEBUG_DADOS_CACHE["chave"] = None
        _DEBUG_DADOS_CACHE["expira"] = 0.0
        _DEBUG_DADOS_CACHE["dados"] = None


def _pastas_debug(pasta_drive: Path | None = None) -> dict[str, tuple[str, Path]]:
    return comp._pastas_debug(pasta_drive)


def _copiar_para_chamados_fotos(grupo: str, nome: str, numero: int | None) -> str:
    fotos_dir = _pm("CHAMADOS_FOTOS_PADRAO", CHAMADOS_FOTOS_PADRAO)
    pastas = _pastas_debug()
    base = pastas.get(grupo, (None, None))[1]
    fonte = (base / Path(nome).name) if base is not None and nome else None
    if fonte is None or not fonte.is_file():
        fonte = None
        for _rotulo, pasta in pastas.values():
            cand = pasta / Path(nome).name
            if cand.is_file():
                fonte = cand
                break
    if fonte is None:
        return ""
    seguro = re.sub(r"[^A-Za-z0-9_.-]+", "-", fonte.stem).strip("-") or "arte"
    if fonte.parent.resolve() == fotos_dir.resolve():
        return f"/ponte-admin/chamado/foto?arq={fonte.name}"
    prefixo = f"arte-{numero}-" if numero else "arte-"
    destino_nome = f"{prefixo}{seguro}{fonte.suffix.lower()}"
    destino = fotos_dir / destino_nome
    destino.parent.mkdir(parents=True, exist_ok=True)
    if not destino.exists() and fonte.resolve() != destino.resolve():
        shutil.copy2(fonte, destino)
    return f"/ponte-admin/chamado/foto?arq={destino_nome}"


def _garantir_tabelas_unidade(con) -> None:
    con.execute(
        "CREATE TABLE IF NOT EXISTS arte_unidades ("
        "numero INTEGER PRIMARY KEY, titulo TEXT NOT NULL DEFAULT '',"
        " palacio_id INTEGER, papel TEXT NOT NULL DEFAULT '',"
        " atualizado_em TEXT NOT NULL DEFAULT '')"
    )
    con.execute(
        "CREATE TABLE IF NOT EXISTS arte_unidades_nome ("
        "nome TEXT PRIMARY KEY, titulo TEXT NOT NULL DEFAULT '',"
        " serie TEXT NOT NULL DEFAULT '', preco TEXT NOT NULL DEFAULT '',"
        " arte_numero INTEGER, palacio_id INTEGER, papel TEXT NOT NULL DEFAULT '',"
        " atualizado_em TEXT NOT NULL DEFAULT '')"
    )
    con.execute(
        "CREATE TABLE IF NOT EXISTS publicacao_imagens ("
        "id INTEGER PRIMARY KEY, palacio_id INTEGER NOT NULL, ordem INTEGER NOT NULL,"
        " arte_numero INTEGER, nome TEXT NOT NULL DEFAULT '', grupo TEXT NOT NULL DEFAULT '',"
        " papel TEXT NOT NULL DEFAULT '', criado_em TEXT NOT NULL DEFAULT '')"
    )
    for tabela in ("arte_unidades", "arte_unidades_nome"):
        cols = {r[1] for r in con.execute(f"PRAGMA table_info({tabela})")}
        if "valor" not in cols:
            con.execute(f"ALTER TABLE {tabela} ADD COLUMN valor REAL")
        if "finalidade" not in cols:
            con.execute(f"ALTER TABLE {tabela} ADD COLUMN finalidade TEXT NOT NULL DEFAULT ''")
        if "agente" not in cols:
            con.execute(f"ALTER TABLE {tabela} ADD COLUMN agente TEXT NOT NULL DEFAULT ''")
        if "correcao" not in cols:
            con.execute(f"ALTER TABLE {tabela} ADD COLUMN correcao TEXT NOT NULL DEFAULT ''")
        if "correcao_chamado_id" not in cols:
            con.execute(
                f"ALTER TABLE {tabela} ADD COLUMN correcao_chamado_id TEXT NOT NULL DEFAULT ''"
            )


def _vinculos_publicacao() -> dict[tuple[str, Any], list[dict[str, Any]]]:
    try:
        with db.connect() as con:
            _garantir_tabelas_unidade(con)
            rows = con.execute(
                "SELECT palacio_id, ordem, arte_numero, nome, papel"
                " FROM publicacao_imagens ORDER BY palacio_id, ordem"
            ).fetchall()
            pubs_vinc = {
                int(rp[0]): {
                    "dia": rp[1] or "",
                    "hora": rp[2] or "",
                    "formato": rp[3] or "",
                    "estado_post": rp[4] or "",
                    "feito": bool(rp[5]),
                    "texto": rp[6] or "",
                    "observacao": rp[7] or "",
                    "materia": rp[8] or "",
                    "link_publicado": rp[9] or "",
                    "dono_vez": rp[10] or "",
                }
                for rp in con.execute(
                    "SELECT id, dia, hora, formato, estado_post, feito, texto, observacao, materia, link_publicado, dono_vez FROM palacio_itens"
                ).fetchall()
            }
    except Exception:
        return {}
    vinculos: dict[tuple[str, Any], list[dict[str, Any]]] = {}
    for r in rows:
        entrada = {
            "palacio_id": int(r[0]),
            "ordem": int(r[1]),
            "papel": r[4] or "",
            "dia": "",
            "hora": "",
            "formato": "",
            "estado_post": "",
            "feito": False,
            "texto": "",
            "observacao": "",
            "materia": "",
            "link_publicado": "",
            "dono_vez": "",
            **pubs_vinc.get(int(r[0]), {}),
        }
        if r[2] is not None:
            vinculos.setdefault(("numero", int(r[2])), []).append(entrada)
        if r[3]:
            vinculos.setdefault(("nome", str(r[3]).lower()), []).append(entrada)
    return vinculos


def _recompactar_publicacao(con, palacio_id: int) -> None:
    rows = con.execute(
        "SELECT id FROM publicacao_imagens WHERE palacio_id=? ORDER BY ordem, id",
        (palacio_id,),
    ).fetchall()
    for pos, r in enumerate(rows, start=1):
        con.execute("UPDATE publicacao_imagens SET ordem=? WHERE id=?", (pos, r[0]))


def _sincronizar_publicacao(con, palacio_id: int, palacio_mod) -> None:
    _garantir_tabelas_unidade(con)
    rows = con.execute(
        "SELECT ordem, arte_numero, nome, grupo, papel FROM publicacao_imagens"
        " WHERE palacio_id=? ORDER BY ordem, id",
        (palacio_id,),
    ).fetchall()
    if not rows:
        palacio_mod.atualizar(con, palacio_id, {"foto": ""})
        return
    primeira = rows[0]
    foto_path = _copiar_para_chamados_fotos(
        str(primeira[3] or ""), str(primeira[2] or ""), primeira[1]
    )
    dados: dict[str, Any] = {"foto": foto_path} if foto_path else {}
    if (primeira[4] or "") == "reel":
        dados["formato"] = "reels"
    elif len(rows) > 1:
        dados["formato"] = "story" if (primeira[4] or "") == "story" else "carrossel"
    elif (primeira[4] or "") == "story":
        dados["formato"] = "story"
    if dados:
        palacio_mod.atualizar(con, palacio_id, dados)


def _adicionar_membership(con, palacio_id, arte_numero, nome, grupo, papel, palacio_mod, titulo="") -> None:
    _garantir_tabelas_unidade(con)
    existe = con.execute(
        "SELECT id FROM publicacao_imagens WHERE palacio_id=?"
        " AND ((arte_numero IS NOT NULL AND arte_numero=?) OR nome=?)",
        (palacio_id, arte_numero, (nome or "").lower()),
    ).fetchone()
    if existe:
        return
    ordem = int(
        con.execute(
            "SELECT COALESCE(MAX(ordem),0)+1 FROM publicacao_imagens WHERE palacio_id=?",
            (palacio_id,),
        ).fetchone()[0]
    )
    papel_m = papel or ("capa" if ordem == 1 else "lamina")
    con.execute(
        "INSERT INTO publicacao_imagens(palacio_id, ordem, arte_numero, nome, grupo, papel, criado_em)"
        " VALUES(?,?,?,?,?,?,?)",
        (palacio_id, ordem, arte_numero, nome, grupo, papel_m, db.iso()),
    )
    _sincronizar_publicacao(con, palacio_id, palacio_mod)
    if titulo:
        palacio_mod.atualizar(con, palacio_id, {"texto": titulo})


def _unidades_artes() -> dict[int, dict[str, Any]]:
    try:
        with db.connect() as con:
            con.execute(
                "CREATE TABLE IF NOT EXISTS arte_unidades ("
                "numero INTEGER PRIMARY KEY, titulo TEXT NOT NULL DEFAULT '',"
                " palacio_id INTEGER, papel TEXT NOT NULL DEFAULT '',"
                " atualizado_em TEXT NOT NULL DEFAULT '')"
            )
            _garantir_tabelas_unidade(con)
            rows = con.execute(
                "SELECT numero, titulo, palacio_id, papel, valor, finalidade,"
                " agente, correcao, correcao_chamado_id FROM arte_unidades"
            ).fetchall()
    except Exception:
        return {}
    return {
        int(r[0]): {
            "titulo": r[1] or "",
            "palacio_id": r[2],
            "papel": r[3] or "",
            "valor": r[4],
            "finalidade": r[5] or "",
            "agente": r[6] or "",
            "correcao": r[7] or "",
            "correcao_chamado_id": r[8] or "",
        }
        for r in rows
    }


def _estado_e_transparencia(caminho: Path, grupo: str) -> tuple[str, float]:
    """Estado pelo conteudo: 'matriz' (PNG transparente) ou 'final' (design opaco com moldura)."""
    if grupo == "previas":
        return "matriz", 0.0
    try:
        chave_cache = (str(caminho), caminho.stat().st_mtime_ns)
    except OSError:
        chave_cache = (str(caminho), 0)
    if chave_cache in _ESTADO_ARTE_CACHE:
        return _ESTADO_ARTE_CACHE[chave_cache]
    resultado = ("final" if grupo in ("posts", "flash", "curadoria") else "matriz", 0.0)
    try:
        from PIL import Image

        with Image.open(caminho) as img:
            if "A" not in img.getbands():
                resultado = ("final", 0.0)
            else:
                alpha = img.getchannel("A")
                extrema = alpha.getextrema()
                if extrema == (255, 255):
                    resultado = ("final", 0.0)
                else:
                    histograma = alpha.histogram()
                    total_px = img.width * img.height
                    pct = round(100.0 * histograma[0] / total_px, 1) if total_px else 0.0
                    resultado = ("matriz" if extrema[0] == 0 else "final", pct)
    except Exception:
        pass
    if len(_ESTADO_ARTE_CACHE) > 400:
        _ESTADO_ARTE_CACHE.pop(next(iter(_ESTADO_ARTE_CACHE)))
    _ESTADO_ARTE_CACHE[chave_cache] = resultado
    return resultado


def _nomes_arte_confirmada() -> set[str]:
    """Ficheiros validados (acervo PNG + Story 09/12). Conjunto vazio = sem filtro."""
    try:
        with db.connect() as con:
            con.execute(
                "CREATE TABLE IF NOT EXISTS arte_confirmada ("
                "nome TEXT PRIMARY KEY, nota TEXT NOT NULL DEFAULT '',"
                " criado_em TEXT NOT NULL DEFAULT '')"
            )
            return {str(r[0]).lower() for r in con.execute("SELECT nome FROM arte_confirmada")}
    except Exception:
        return set()


def _garantir_tabelas_pilhas(con: Any) -> None:
    con.execute(
        "CREATE TABLE IF NOT EXISTS pilhas_arte ("
        "chave TEXT PRIMARY KEY, rotulo TEXT NOT NULL,"
        " criado_em TEXT NOT NULL DEFAULT '', atualizado_em TEXT NOT NULL DEFAULT '')"
    )
    con.execute(
        "CREATE TABLE IF NOT EXISTS pilhas_arte_itens ("
        "chave TEXT NOT NULL, grupo TEXT NOT NULL, nome TEXT NOT NULL,"
        " ordem INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (chave, grupo, nome))"
    )


def _pilhas_arte_bd() -> list[dict[str, Any]]:
    try:
        with db.connect() as con:
            _garantir_tabelas_pilhas(con)
            rotulos = {str(r[0]): str(r[1] or "") for r in con.execute("SELECT chave, rotulo FROM pilhas_arte")}
            itens: dict[str, list[str]] = {}
            for r in con.execute("SELECT chave, grupo, nome FROM pilhas_arte_itens ORDER BY ordem, nome"):
                itens.setdefault(str(r[0]), []).append(f"{r[1]}:{r[2]}")
            return [
                {"chave": k, "rotulo": rotulos.get(k, k), "itens": v}
                for k, v in itens.items()
                if k in rotulos
            ]
    except Exception:
        return []


def _sincronizar_pilhas(payload: dict[str, Any]) -> dict[str, Any]:
    """Upsert das pilhas combinadas criadas no painel (mapa 'grupo:nome' -> rotulo)."""
    mapa = payload.get("pilhas") if isinstance(payload, dict) else None
    if not isinstance(mapa, dict):
        raise ValueError("pilhas obrigatorio (mapa grupo:nome -> rotulo)")
    por_rotulo: dict[str, list[str]] = {}
    for chave_item, rotulo in mapa.items():
        rot = str(rotulo or "").strip()[:80]
        ci = str(chave_item or "").strip()
        if not rot or ":" not in ci:
            continue
        por_rotulo.setdefault(rot, []).append(ci)
    if not por_rotulo:
        return {"ok": True, "pilhas": 0}
    agora = db.iso()
    with db.connect() as con:
        _garantir_tabelas_pilhas(con)
        for rotulo, itens_p in por_rotulo.items():
            existente = con.execute("SELECT chave FROM pilhas_arte WHERE rotulo=?", (rotulo,)).fetchone()
            if existente:
                chave_p = str(existente[0])
            else:
                chave_p = "pilha-" + hashlib.sha1(f"{rotulo}|{agora}".encode("utf-8")).hexdigest()[:10]
                con.execute(
                    "INSERT INTO pilhas_arte (chave, rotulo, criado_em, atualizado_em) VALUES (?,?,?,?)",
                    (chave_p, rotulo, agora, agora),
                )
            for ordem, ci in enumerate(itens_p):
                grupo_i, nome_i = ci.split(":", 1)
                con.execute(
                    "INSERT OR IGNORE INTO pilhas_arte_itens (chave, grupo, nome, ordem) VALUES (?,?,?,?)",
                    (chave_p, grupo_i.strip(), nome_i.strip(), ordem),
                )
            con.execute("UPDATE pilhas_arte SET atualizado_em=? WHERE chave=?", (agora, chave_p))
        con.commit()
    invalidar_cache_debug()
    return {"ok": True, "pilhas": len(por_rotulo)}


def _apagar_pilha(payload: dict[str, Any]) -> dict[str, Any]:
    """Apaga pilha manual em pilhas_arte (por chave ou rotulo) sem tocar em arquivos/matrizes."""
    chave = str((payload or {}).get("chave") or "").strip()
    rotulo = str((payload or {}).get("rotulo") or "").strip()
    if not chave and not rotulo:
        raise ValueError("chave ou rotulo obrigatorio")
    with db.connect() as con:
        _garantir_tabelas_pilhas(con)
        alvos = []
        if chave:
            alvos.extend(
                str(r[0]) for r in con.execute("SELECT chave FROM pilhas_arte WHERE chave=?", (chave,)).fetchall()
            )
        if rotulo:
            alvos.extend(
                str(r[0]) for r in con.execute("SELECT chave FROM pilhas_arte WHERE rotulo=?", (rotulo,)).fetchall()
            )
        alvos_unicos = sorted(set(alvos))
        for ch in alvos_unicos:
            con.execute("DELETE FROM pilhas_arte_itens WHERE chave=?", (ch,))
            con.execute("DELETE FROM pilhas_arte WHERE chave=?", (ch,))
        con.commit()
    invalidar_cache_debug()
    return {"ok": True, "removidas": len(alvos_unicos), "chaves": alvos_unicos}


def _unidades_por_nome() -> dict[str, dict[str, Any]]:
    try:
        with db.connect() as con:
            con.execute(
                "CREATE TABLE IF NOT EXISTS arte_unidades_nome ("
                "nome TEXT PRIMARY KEY, titulo TEXT NOT NULL DEFAULT '',"
                " serie TEXT NOT NULL DEFAULT '', preco TEXT NOT NULL DEFAULT '',"
                " arte_numero INTEGER, palacio_id INTEGER, papel TEXT NOT NULL DEFAULT '',"
                " atualizado_em TEXT NOT NULL DEFAULT '')"
            )
            _garantir_tabelas_unidade(con)
            rows = con.execute(
                "SELECT nome, titulo, serie, preco, arte_numero, palacio_id, papel, valor, finalidade,"
                " agente, correcao, correcao_chamado_id"
                " FROM arte_unidades_nome"
            ).fetchall()
    except Exception:
        return {}
    return {
        str(r[0]).lower(): {
            "titulo": r[1] or "",
            "serie": r[2] or "",
            "preco": r[3] or "",
            "arte_numero": r[4],
            "palacio_id": r[5],
            "papel": r[6] or "",
            "valor": r[7],
            "finalidade": r[8] or "",
            "agente": r[9] or "",
            "correcao": r[10] or "",
            "correcao_chamado_id": r[11] or "",
        }
        for r in rows
    }


def _criar_chamado_correcao(payload: dict[str, Any]) -> dict[str, Any]:
    """Transforma a correcao da unidade num chamado direto ao agente responsavel."""
    _AG = {"raven": "Raven", "mercurio": "Mercurio", "mercúrio": "Mercurio", "marcus": "Marcus"}
    bruto_ag = str(payload.get("agente") or "").strip().lower()
    agente = _AG.get(bruto_ag, "")
    if not agente:
        raise ValueError("agente obrigatorio")
    correcao = str(payload.get("correcao") or "").strip()[:2000]
    if not correcao:
        raise ValueError("correcao obrigatoria")
    prio = str(payload.get("prioridade") or "normal").strip().lower()
    if prio not in ("normal", "alta", "urgente"):
        raise ValueError("prioridade invalida")
    nome = Path(str(payload.get("nome") or "")).name
    titulo = str(payload.get("titulo") or "").strip()[:160]
    try:
        numero = int(payload.get("numero") or 0)
    except (TypeError, ValueError) as exc:
        raise ValueError("numero invalido") from exc
    rotulo_art = f"arte #{numero}" if numero > 0 else nome
    assunto = f"Correcao: {(titulo or nome)[:80]} ({rotulo_art})"[:160]
    mensagem = (
        f"Correcao pedida na imagem {rotulo_art} ({nome}).\n\n{correcao}\n\n"
        "Definida na Unidade do Debug das artes (Palco)."
    )
    emitir_fn = _pm("emitir_chamado_raven", None)
    ler_fn = _pm("_ler_caixa_chamados", None)
    gravar_fn = _pm("_gravar_caixa_chamados", None)
    if not callable(emitir_fn):
        raise ValueError("emissor de chamados indisponivel")
    item = emitir_fn(
        assunto,
        mensagem,
        prioridade=prio,
        categoria="sistema",
        acao_requerida=f"{agente}: corrigir a imagem indicada e reconfirmar.",
    )
    chamado_id = str(item.get("id") or "")
    if agente != "Mercurio" and chamado_id and callable(ler_fn) and callable(gravar_fn):
        caixa = ler_fn()
        for m in caixa.get("mensagens", []):
            if m.get("id") == chamado_id:
                m["para"] = agente
                break
        gravar_fn(caixa)
        item["para"] = agente
    with db.connect() as con:
        _garantir_tabelas_unidade(con)
        if numero > 0:
            con.execute(
                "INSERT INTO arte_unidades(numero, titulo, palacio_id, papel, valor, finalidade, agente, correcao, correcao_chamado_id, atualizado_em)"
                " VALUES(?,?,?,?,?,?,?,?,?,?)"
                " ON CONFLICT(numero) DO UPDATE SET agente=excluded.agente,"
                " correcao=excluded.correcao, correcao_chamado_id=excluded.correcao_chamado_id,"
                " atualizado_em=excluded.atualizado_em",
                (numero, titulo, None, "", None, "", agente, correcao, chamado_id, db.iso()),
            )
        elif nome:
            con.execute(
                "INSERT INTO arte_unidades_nome(nome, titulo, serie, preco, arte_numero, palacio_id, papel, valor, finalidade, agente, correcao, correcao_chamado_id, atualizado_em)"
                " VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)"
                " ON CONFLICT(nome) DO UPDATE SET agente=excluded.agente,"
                " correcao=excluded.correcao, correcao_chamado_id=excluded.correcao_chamado_id,"
                " atualizado_em=excluded.atualizado_em",
                (nome, titulo, "", "", None, None, "", None, "", agente, correcao, chamado_id, db.iso()),
            )
        con.commit()
    invalidar_cache_debug()
    return {"ok": True, "chamado": item}


def _apagar_arte(payload: dict[str, Any]) -> dict[str, Any]:
    """Apaga uma imagem da pasta do seu grupo quando não ligada a publicação."""
    grupo = str(payload.get("grupo") or "").strip()
    nome = Path(str(payload.get("nome") or "")).name
    if not grupo or not nome:
        raise ValueError("grupo e nome obrigatorios")
    if Path(nome).suffix.lower() not in _EXTS_ARTE_UPLOAD:
        raise ValueError("formato nao suportado (png, jpg, webp)")
    pasta = _pastas_debug().get(grupo, (None, None))[1]
    if pasta is None:
        raise ValueError("grupo desconhecido")
    alvo = pasta / nome
    if not alvo.is_file():
        raise ValueError("arquivo nao encontrado")

    def _existe(sql: str, params: tuple) -> bool:
        con_ap = db.connect(db.DB_PATH)
        try:
            return con_ap.execute(sql, params).fetchone() is not None
        except Exception:
            return False
        finally:
            con_ap.close()

    ligado = _existe(
        "SELECT 1 FROM publicacao_imagens pi "
        "JOIN palacio_itens p ON p.id = pi.palacio_id "
        "WHERE lower(pi.nome) = ? AND p.tipo = 'publicacao' "
        "AND COALESCE(p.status, 'aberto') != 'cancelado' LIMIT 1",
        (nome.lower(),),
    ) or _existe(
        "SELECT 1 FROM palacio_itens "
        "WHERE foto LIKE ? AND tipo = 'publicacao' "
        "AND COALESCE(status, 'aberto') != 'cancelado' LIMIT 1",
        (f"%{nome}%",),
    )
    if ligado:
        raise ValueError(
            "imagem ligada a uma publicacao - desliga-a primeiro e depois apaga"
        )
    tamanho = alvo.stat().st_size
    alvo.unlink()
    con_ap_del = None
    try:
        con_ap_del = db.connect(db.DB_PATH)
        for sql_del, params_del in (
            ("DELETE FROM arte_confirmada WHERE nome = ?", (nome.lower(),)),
            ("DELETE FROM publicacao_imagens WHERE lower(nome) = ?", (nome.lower(),)),
            ("DELETE FROM arte_unidades_nome WHERE lower(nome) = ?", (nome.lower(),)),
            (
                "DELETE FROM pilhas_arte_itens WHERE lower(item_chave) = ?",
                (f"{grupo}:{nome}".lower(),),
            ),
        ):
            try:
                con_ap_del.execute(sql_del, params_del)
            except Exception:
                pass
        con_ap_del.commit()
    except Exception:
        pass
    finally:
        if con_ap_del is not None:
            con_ap_del.close()
    invalidar_cache_debug()
    return {"ok": True, "nome": nome, "grupo": grupo, "bytes": tamanho}


def _copiar_arte(payload: dict[str, Any]) -> dict[str, Any]:
    """Copia uma imagem na mesma pasta do grupo (o original fica intacto)."""
    grupo = str(payload.get("grupo") or "").strip()
    nome = Path(str(payload.get("nome") or "")).name
    if not grupo or not nome:
        raise ValueError("grupo e nome obrigatorios")
    if Path(nome).suffix.lower() not in _EXTS_ARTE_UPLOAD:
        raise ValueError("formato nao suportado (png, jpg, webp)")
    pasta = _pastas_debug().get(grupo, (None, None))[1]
    if pasta is None:
        raise ValueError("grupo desconhecido")
    origem = pasta / nome
    if not origem.is_file():
        raise ValueError("arquivo nao encontrado")
    sufixo = Path(nome).suffix.lower()
    bruto_novo = str(payload.get("nome_novo") or "").strip()
    if bruto_novo:
        base_nova = (
            re.sub(r"[^A-Za-z0-9._-]+", "_", Path(bruto_novo).stem).strip("._-")[:80]
            or "imagem"
        )
        alvo = pasta / f"{base_nova}{sufixo}"
        if alvo.exists():
            raise ValueError("ja existe um ficheiro com esse nome nesta pasta")
    else:
        base = Path(nome).stem
        alvo = pasta / f"{base}_copia{sufixo}"
        indice = 2
        while alvo.exists():
            alvo = pasta / f"{base}_copia_{indice}{sufixo}"
            indice += 1
    dados_copia = origem.read_bytes()
    alvo.write_bytes(dados_copia)
    con_cp = db.connect(db.DB_PATH)
    try:
        con_cp.execute(
            "CREATE TABLE IF NOT EXISTS arte_confirmada ("
            "nome TEXT PRIMARY KEY, nota TEXT NOT NULL DEFAULT '',"
            " criado_em TEXT NOT NULL DEFAULT '')"
        )
        con_cp.execute(
            "INSERT OR REPLACE INTO arte_confirmada (nome, nota, criado_em) VALUES (?,?,?)",
            (alvo.name.lower(), "copia no Palco", db.iso()),
        )
        con_cp.commit()
    finally:
        con_cp.close()
    invalidar_cache_debug()
    return {"ok": True, "nome": alvo.name, "nome_antigo": nome, "grupo": grupo, "bytes": len(dados_copia)}


def _renomear_arte(payload: dict[str, Any]) -> dict[str, Any]:
    """Renomeia o ficheiro fisico da carta e guarda a categoria no mesmo gesto."""
    grupo = str(payload.get("grupo") or "").strip()
    nome_atual = Path(str(payload.get("nome_atual") or payload.get("nome") or "")).name
    nome_pedido = Path(str(payload.get("nome_novo") or "")).name
    if not grupo or not nome_atual or not nome_pedido:
        raise ValueError("grupo, nome_atual e nome_novo obrigatorios")
    if Path(nome_atual).suffix.lower() not in _EXTS_ARTE_UPLOAD:
        raise ValueError("formato nao suportado (png, jpg, webp)")
    pasta = _pastas_debug().get(grupo, (None, None))[1]
    if pasta is None:
        raise ValueError("grupo desconhecido")
    origem = pasta / nome_atual
    if not origem.is_file():
        raise ValueError("arquivo nao encontrado")
    sufixo_atual = Path(nome_atual).suffix.lower()
    sufixo_pedido = Path(nome_pedido).suffix.lower()
    if sufixo_pedido and sufixo_pedido != sufixo_atual:
        raise ValueError("a extensao fica a mesma")
    base_nova = (
        re.sub(r"[^A-Za-z0-9._-]+", "_", Path(nome_pedido).stem).strip("._-")[:80]
        or "imagem"
    )
    nome_novo = f"{base_nova}{sufixo_atual}"
    destino = pasta / nome_novo
    renomeado = nome_novo.lower() != nome_atual.lower()
    if renomeado and destino.exists():
        raise ValueError("ja existe um ficheiro com esse nome nesta pasta")
    if renomeado:
        origem.rename(destino)
        con_rn = db.connect(db.DB_PATH)
        try:
            con_rn.execute(
                "CREATE TABLE IF NOT EXISTS publicacao_imagens ("
                "id INTEGER PRIMARY KEY AUTOINCREMENT, palacio_id INTEGER NOT NULL,"
                " ordem INTEGER NOT NULL DEFAULT 1, arte_numero INTEGER,"
                " nome TEXT NOT NULL DEFAULT '', grupo TEXT NOT NULL DEFAULT 'posts',"
                " papel TEXT NOT NULL DEFAULT 'capa', criado_em TEXT NOT NULL DEFAULT '')"
            )
            con_rn.execute(
                "CREATE TABLE IF NOT EXISTS arte_confirmada ("
                "nome TEXT PRIMARY KEY, nota TEXT NOT NULL DEFAULT '',"
                " criado_em TEXT NOT NULL DEFAULT '')"
            )
            con_rn.execute(
                "UPDATE publicacao_imagens SET nome = ? WHERE lower(nome) = ?",
                (nome_novo, nome_atual.lower()),
            )
            con_rn.execute(
                "DELETE FROM arte_confirmada WHERE nome = ?", (nome_novo.lower(),)
            )
            con_rn.execute(
                "UPDATE arte_confirmada SET nome = ? WHERE nome = ?",
                (nome_novo.lower(), nome_atual.lower()),
            )
            try:
                con_rn.execute(
                    "UPDATE arte_unidades_nome SET nome = ? WHERE lower(nome) = ?",
                    (nome_novo, nome_atual.lower()),
                )
            except Exception:
                pass
            for _id_foto, _foto in con_rn.execute(
                "SELECT id, foto FROM palacio_itens WHERE foto LIKE ?",
                (f"%{nome_atual}%",),
            ).fetchall():
                con_rn.execute(
                    "UPDATE palacio_itens SET foto = ? WHERE id = ?",
                    (str(_foto).replace(nome_atual, nome_novo), _id_foto),
                )
            con_rn.commit()
        finally:
            con_rn.close()
    categoria: dict[str, Any] = {}
    for _chave in ("titulo", "serie", "preco", "arte_numero", "finalidade", "valor"):
        if _chave in payload:
            categoria[_chave] = payload.get(_chave)
    if categoria:
        numero_cat = _numero_de_nome(nome_novo)
        con_cat = db.connect(db.DB_PATH)
        try:
            _garantir_tabelas_unidade(con_cat)
            atual_cat = con_cat.execute(
                "SELECT titulo, serie, preco, arte_numero, valor, finalidade"
                " FROM arte_unidades_nome WHERE nome = ?",
                (nome_novo,),
            ).fetchone()

            def _cat(chave: str, idx: int, padrao=None):
                if chave in categoria:
                    return categoria.get(chave)
                return atual_cat[idx] if atual_cat is not None else padrao

            valor_cat = _cat("valor", 4)
            if valor_cat in (None, ""):
                valor_cat = None
            else:
                valor_cat = float(str(valor_cat).replace(",", "."))
            con_cat.execute(
                "INSERT INTO arte_unidades_nome(nome, titulo, serie, preco, arte_numero, valor, finalidade, atualizado_em)"
                " VALUES(?,?,?,?,?,?,?,?)"
                " ON CONFLICT(nome) DO UPDATE SET titulo=excluded.titulo,"
                " serie=excluded.serie, preco=excluded.preco,"
                " arte_numero=excluded.arte_numero, valor=excluded.valor,"
                " finalidade=excluded.finalidade, atualizado_em=excluded.atualizado_em",
                (
                    nome_novo,
                    str(_cat("titulo", 0, "") or "")[:200],
                    str(_cat("serie", 1, "") or "")[:120],
                    str(_cat("preco", 2, "") or "")[:80],
                    _cat("arte_numero", 3),
                    valor_cat,
                    str(_cat("finalidade", 5, "") or "").strip().lower(),
                    db.iso(),
                ),
            )
            if numero_cat is not None:
                atual_u = con_cat.execute(
                    "SELECT titulo, palacio_id, papel, valor, finalidade"
                    " FROM arte_unidades WHERE numero = ?",
                    (numero_cat,),
                ).fetchone()
                titulo_u = (
                    categoria.get("titulo")
                    if "titulo" in categoria
                    else (atual_u[0] if atual_u is not None else "")
                )
                valor_u = (
                    valor_cat
                    if "valor" in categoria
                    else (atual_u[3] if atual_u is not None else None)
                )
                finalidade_u = (
                    categoria.get("finalidade")
                    if "finalidade" in categoria
                    else (atual_u[4] if atual_u is not None else "")
                )
                con_cat.execute(
                    "INSERT INTO arte_unidades(numero, titulo, palacio_id, papel, valor, finalidade, atualizado_em)"
                    " VALUES(?,?,?,?,?,?,?)"
                    " ON CONFLICT(numero) DO UPDATE SET titulo=excluded.titulo,"
                    " valor=excluded.valor, finalidade=excluded.finalidade,"
                    " atualizado_em=excluded.atualizado_em",
                    (
                        numero_cat,
                        str(titulo_u or "")[:200],
                        atual_u[1] if atual_u is not None else None,
                        atual_u[2] if atual_u is not None else "",
                        valor_u,
                        str(finalidade_u or "").strip().lower(),
                        db.iso(),
                    ),
                )
            con_cat.commit()
        finally:
            con_cat.close()
    palacio_id_int: int | None = None
    bruto_pal_int = payload.get("palacio_id")
    if bruto_pal_int not in (None, ""):
        try:
            palacio_id_int = int(bruto_pal_int)  # type: ignore[arg-type]
        except (TypeError, ValueError) as exc:
            raise ValueError("palacio_id invalido") from exc
        papel_int = str(payload.get("papel") or "").strip().lower()
        if papel_int not in ("", "capa", "post", "story", "reel", "lamina"):
            raise ValueError("papel invalido")
        try:
            from . import palacio as palacio_mod
        except ImportError:
            from atendimento import palacio as palacio_mod
        con_int = db.connect(db.DB_PATH)
        try:
            if (
                con_int.execute(
                    "SELECT id FROM palacio_itens WHERE id=?", (palacio_id_int,)
                ).fetchone()
                is None
            ):
                raise ValueError("publicacao nao encontrada")
            _adicionar_membership(
                con_int,
                palacio_id_int,
                _numero_de_nome(nome_novo),
                nome_novo,
                grupo,
                papel_int,
                palacio_mod,
                "",
            )
            con_int.commit()
        finally:
            con_int.close()
    invalidar_cache_debug()
    retorno_ren: dict[str, Any] = {
        "ok": True,
        "nome_antigo": nome_atual,
        "nome": nome_novo,
        "grupo": grupo,
        "renomeado": renomeado,
        "numero": _numero_de_nome(nome_novo),
    }
    if palacio_id_int is not None:
        retorno_ren["palacio_id"] = palacio_id_int
    return retorno_ren


def _guardar_unidade_arte(payload: dict[str, Any]) -> dict[str, Any]:
    """Unidade mutavel da imagem: nome, papel, ligacao a publicacao e vinculo em campanha."""
    try:
        from . import palacio as palacio_mod
    except ImportError:
        from atendimento import palacio as palacio_mod

    try:
        bruto_numero = payload.get("numero")
        numero = int(bruto_numero) if bruto_numero not in (None, "") else 0
    except (TypeError, ValueError) as exc:
        raise ValueError("numero invalido") from exc
    if numero < 0:
        raise ValueError("numero invalido")
    titulo = str(payload.get("titulo") or "").strip()[:200]
    papel = str(payload.get("papel") or "").strip().lower()
    if papel not in ("", "capa", "post", "story", "reel", "lamina"):
        raise ValueError("papel invalido")
    bruto_valor = payload.get("valor")
    valor: float | None = None
    if bruto_valor not in (None, ""):
        try:
            valor = float(bruto_valor)
        except (TypeError, ValueError) as exc:
            raise ValueError("valor invalido") from exc
        if valor < 0:
            raise ValueError("valor invalido")
    finalidade = str(payload.get("finalidade") or "").strip().lower()
    if finalidade not in ("", "fotografia", "desenho", "post", "composicao", "textura", "fundo", "frame"):
        raise ValueError("finalidade invalida")
    bruto_camp = payload.get("campanha_id")
    campanha_id: int | None = None
    if bruto_camp not in (None, ""):
        try:
            campanha_id = int(bruto_camp)
        except (TypeError, ValueError) as exc:
            raise ValueError("campanha_id invalido") from exc
    _AGENTES = {"raven": "Raven", "mercurio": "Mercurio", "mercúrio": "Mercurio", "marcus": "Marcus"}
    bruto_agente = str(payload.get("agente") or "").strip().lower()
    agente = _AGENTES.get(bruto_agente, "")
    if bruto_agente and bruto_agente not in _AGENTES:
        raise ValueError("agente invalido")
    correcao = str(payload.get("correcao") or "").strip()[:2000]
    bruto_pal = payload.get("palacio_id")
    palacio_id: int | None = None
    if bruto_pal not in (None, ""):
        try:
            palacio_id = int(bruto_pal)
        except (TypeError, ValueError) as exc:
            raise ValueError("palacio_id invalido") from exc
    grupo = str(payload.get("grupo") or "acervo").strip()
    nome = Path(str(payload.get("nome") or "")).name

    with db.connect() as con:
        con.execute(
            "CREATE TABLE IF NOT EXISTS arte_unidades ("
            "numero INTEGER PRIMARY KEY, titulo TEXT NOT NULL DEFAULT '',"
            " palacio_id INTEGER, papel TEXT NOT NULL DEFAULT '',"
            " atualizado_em TEXT NOT NULL DEFAULT '')"
        )
        _garantir_tabelas_unidade(con)
        acao_pub = str(payload.get("acao") or "").strip()

        if acao_pub == "criar_campanha":
            dia_c = palacio_mod.hoje()
            prazo_c = (datetime.fromisoformat(dia_c).date() + timedelta(days=30)).isoformat()
            nova_c = palacio_mod.adicionar(
                con,
                {
                    "dia": dia_c,
                    "tipo": "campanha",
                    "texto": titulo or "Campanha",
                    "prioridade": "alta",
                    "prazo": prazo_c,
                    "origem": "arte-unidade",
                },
            )
            con.commit()
            invalidar_cache_debug()
            return {"ok": True, "acao": "criar_campanha", "campanha_id": int(nova_c["id"])}

        if acao_pub == "vincular_campanha":
            if campanha_id is None:
                raise ValueError("campanha_id obrigatorio")
            if (
                con.execute(
                    "SELECT id FROM palacio_itens WHERE id = ? AND tipo = 'campanha'",
                    (campanha_id,),
                ).fetchone()
                is None
            ):
                raise ValueError("campanha nao encontrada")
            pids_bruto = payload.get("palacio_ids")
            pids_alvo: list[int] = []
            if isinstance(pids_bruto, list):
                for item_pid in pids_bruto:
                    try:
                        val_pid = int(item_pid)
                        if val_pid > 0 and val_pid not in pids_alvo:
                            pids_alvo.append(val_pid)
                    except (TypeError, ValueError):
                        continue
            if palacio_id is not None and palacio_id > 0 and palacio_id not in pids_alvo:
                pids_alvo.append(palacio_id)
            if not pids_alvo:
                raise ValueError("palacio_id ou palacio_ids obrigatorio")
            vinculados: list[int] = []
            for pid_item in pids_alvo:
                if (
                    con.execute(
                        "SELECT id FROM palacio_itens WHERE id = ?",
                        (pid_item,),
                    ).fetchone()
                    is not None
                ):
                    palacio_mod.atualizar(con, pid_item, {"subtarefa_de": campanha_id})
                    vinculados.append(pid_item)
            if not vinculados:
                raise ValueError("publicacao nao encontrada")
            con.commit()
            invalidar_cache_debug()
            return {
                "ok": True,
                "acao": "vincular_campanha",
                "campanha_id": campanha_id,
                "palacio_ids": vinculados,
            }

        if acao_pub == "editar_post":
            if palacio_id is None:
                raise ValueError("palacio_id obrigatorio")
            if (
                con.execute(
                    "SELECT id FROM palacio_itens WHERE id = ?", (palacio_id,)
                ).fetchone()
                is None
            ):
                raise ValueError("publicacao nao encontrada")
            campos_post: dict[str, Any] = {}
            for _cp in ("texto", "observacao", "dia", "hora", "formato", "estado_post", "materia", "link_publicado"):
                if _cp in payload:
                    campos_post[_cp] = str(payload.get(_cp) or "").strip()
            if "texto" in campos_post and not campos_post["texto"]:
                raise ValueError("nome do post nao pode ficar vazio")
            item_att = palacio_mod.atualizar(con, palacio_id, campos_post) if campos_post else None
            con.commit()
            invalidar_cache_debug()
            return {"ok": True, "acao": "editar_post", "palacio_id": palacio_id, "item": item_att}

        if acao_pub in ("adicionar", "remover", "mover"):
            if palacio_id is None:
                raise ValueError("palacio_id obrigatorio")
            if (
                con.execute(
                    "SELECT id FROM palacio_itens WHERE id = ?", (palacio_id,)
                ).fetchone()
                is None
            ):
                raise ValueError("publicacao nao encontrada")
            bruto_arte = payload.get("arte_numero")
            arte_numero: int | None = None
            if bruto_arte not in (None, ""):
                arte_numero = int(bruto_arte)
            elif numero > 0:
                arte_numero = numero
            if arte_numero is not None:
                cond = "(arte_numero = ? OR nome = ?)"
                params: tuple[Any, ...] = (arte_numero, nome.lower())
            else:
                cond = "nome = ?"
                params = (nome.lower(),)
            if acao_pub == "adicionar":
                _adicionar_membership(
                    con, palacio_id, arte_numero, nome, grupo, papel, palacio_mod, titulo
                )
            elif acao_pub == "remover":
                con.execute(
                    f"DELETE FROM publicacao_imagens WHERE palacio_id=? AND {cond}",
                    (palacio_id, *params),
                )
                _recompactar_publicacao(con, palacio_id)
                _sincronizar_publicacao(con, palacio_id, palacio_mod)
                if (
                    con.execute(
                        "SELECT 1 FROM publicacao_imagens WHERE lower(nome) = ? LIMIT 1",
                        (nome.lower(),),
                    ).fetchone()
                    is None
                ):
                    con.execute(
                        "UPDATE arte_unidades_nome SET palacio_id = NULL, papel = ''"
                        " WHERE lower(nome) = ?",
                        (nome.lower(),),
                    )
                if arte_numero is not None and (
                    con.execute(
                        "SELECT 1 FROM publicacao_imagens WHERE arte_numero = ? LIMIT 1",
                        (arte_numero,),
                    ).fetchone()
                    is None
                ):
                    con.execute(
                        "UPDATE arte_unidades SET palacio_id = NULL, papel = '' WHERE numero = ?",
                        (arte_numero,),
                    )
            else:
                direcao = int(payload.get("direcao") or 1)
                rows = con.execute(
                    "SELECT id, ordem FROM publicacao_imagens WHERE palacio_id=?"
                    " ORDER BY ordem, id",
                    (palacio_id,),
                ).fetchall()
                alvo = con.execute(
                    f"SELECT id, ordem FROM publicacao_imagens WHERE palacio_id=? AND {cond}",
                    (palacio_id, *params),
                ).fetchone()
                if alvo is None:
                    raise ValueError("imagem nao esta nesta publicacao")
                idx = [r[1] for r in rows].index(alvo[1])
                jdx = idx + direcao
                if 0 <= jdx < len(rows):
                    rows[idx], rows[jdx] = rows[jdx], rows[idx]
                    for pos, (rid, _ord) in enumerate(rows, start=1):
                        con.execute(
                            "UPDATE publicacao_imagens SET ordem=? WHERE id=?",
                            (pos, rid),
                        )
                _sincronizar_publicacao(con, palacio_id, palacio_mod)
            con.commit()
            invalidar_cache_debug()
            return {"ok": True, "acao": acao_pub, "palacio_id": palacio_id}

        atual = con.execute(
            "SELECT titulo, palacio_id, papel, valor, finalidade, agente, correcao, correcao_chamado_id"
            " FROM arte_unidades WHERE numero = ?",
            (numero,),
        ).fetchone()
        if palacio_id is None and atual is not None:
            palacio_id = atual[1]
        if not titulo and atual is not None:
            titulo = atual[0] or ""
        formato = "story" if papel == "story" else ("reels" if papel == "reel" else ("post" if papel == "post" else "feed"))

        def _copiar_foto() -> str:
            caminho = _copiar_para_chamados_fotos(
                grupo, nome, numero if numero > 0 else None
            )
            if not caminho:
                raise ValueError("arquivo da arte nao encontrado")
            return caminho

        if numero <= 0:
            if not nome:
                raise ValueError("numero ou nome obrigatorio")
            con.execute(
                "CREATE TABLE IF NOT EXISTS arte_unidades_nome ("
                "nome TEXT PRIMARY KEY, titulo TEXT NOT NULL DEFAULT '',"
                " serie TEXT NOT NULL DEFAULT '', preco TEXT NOT NULL DEFAULT '',"
                " arte_numero INTEGER, palacio_id INTEGER, papel TEXT NOT NULL DEFAULT '',"
                " atualizado_em TEXT NOT NULL DEFAULT '')"
            )
            atual_n = con.execute(
                "SELECT palacio_id, valor, finalidade, agente, correcao, correcao_chamado_id"
                " FROM arte_unidades_nome WHERE nome = ?",
                (nome,),
            ).fetchone()
            if palacio_id is None and atual_n is not None:
                palacio_id = atual_n[0]
            serie_u = str(payload.get("serie") or "").strip()[:120]
            preco_u = str(payload.get("preco") or "").strip()[:80]
            bruto_arte = payload.get("arte_numero")
            arte_numero: int | None = None
            if bruto_arte not in (None, ""):
                try:
                    arte_numero = int(bruto_arte)
                except (TypeError, ValueError) as exc:
                    raise ValueError("arte_numero invalido") from exc
            formato_nome = "story" if papel == "story" else ("reels" if papel == "reel" else ("post" if papel == "post" else "feed"))
            if payload.get("criar_publicacao"):
                novo_n = palacio_mod.adicionar(
                    con,
                    {
                        "dia": palacio_mod.normalizar_dia(payload.get("dia")) or palacio_mod.hoje(),
                        "tipo": "publicacao",
                        "texto": titulo or nome,
                        "formato": formato_nome,
                        "foto": _copiar_foto(),
                        "origem": "arte-unidade",
                    },
                )
                palacio_id = int(novo_n["id"])
                _adicionar_membership(
                    con, palacio_id, arte_numero, nome, grupo, papel, palacio_mod, ""
                )
            elif palacio_id is not None:
                _adicionar_membership(
                    con, palacio_id, arte_numero, nome, grupo, papel, palacio_mod, titulo
                )
            if "valor" not in payload and atual_n is not None:
                valor = atual_n[1]
            if "finalidade" not in payload and atual_n is not None:
                finalidade = atual_n[2] or ""
            if "agente" not in payload and atual_n is not None:
                agente = atual_n[3] or ""
            if "correcao" not in payload and atual_n is not None:
                correcao = atual_n[4] or ""
            correcao_chamado_id_exist_n = (atual_n[5] or "") if atual_n is not None else ""
            if campanha_id is not None and palacio_id is not None:
                if con.execute(
                    "SELECT id FROM palacio_itens WHERE id = ?", (campanha_id,)
                ).fetchone() is None:
                    raise ValueError("campanha nao encontrada")
                palacio_mod.atualizar(con, palacio_id, {"subtarefa_de": campanha_id})
            con.execute(
                "INSERT INTO arte_unidades_nome(nome, titulo, serie, preco, arte_numero, palacio_id, papel, valor, finalidade, agente, correcao, correcao_chamado_id, atualizado_em)"
                " VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)"
                " ON CONFLICT(nome) DO UPDATE SET titulo=excluded.titulo,"
                " serie=excluded.serie, preco=excluded.preco, arte_numero=excluded.arte_numero,"
                " palacio_id=excluded.palacio_id, papel=excluded.papel,"
                " valor=excluded.valor, finalidade=excluded.finalidade,"
                " agente=excluded.agente, correcao=excluded.correcao,"
                " correcao_chamado_id=excluded.correcao_chamado_id,"
                " atualizado_em=excluded.atualizado_em",
                (nome, titulo, serie_u, preco_u, arte_numero, palacio_id, papel, valor, finalidade, agente, correcao, correcao_chamado_id_exist_n, db.iso()),
            )
            con.commit()
            invalidar_cache_debug()
            return {
                "ok": True,
                "numero": None,
                "nome": nome,
                "titulo": titulo,
                "palacio_id": palacio_id,
                "papel": papel,
            }

        if payload.get("criar_publicacao"):
            novo = palacio_mod.adicionar(
                con,
                {
                    "dia": palacio_mod.normalizar_dia(payload.get("dia")) or palacio_mod.hoje(),
                    "tipo": "publicacao",
                    "texto": titulo or nome,
                    "formato": formato,
                    "foto": _copiar_foto(),
                    "origem": "arte-unidade",
                },
            )
            palacio_id = int(novo["id"])
            _adicionar_membership(
                con, palacio_id, numero if numero > 0 else None, nome, grupo, papel, palacio_mod, ""
            )
        elif palacio_id is not None:
            _adicionar_membership(
                con,
                palacio_id,
                numero if numero > 0 else None,
                nome,
                grupo,
                papel,
                palacio_mod,
                titulo,
            )
        if "valor" not in payload and atual is not None:
            valor = atual[3]
        if "finalidade" not in payload and atual is not None:
            finalidade = atual[4] or ""
        if "agente" not in payload and atual is not None:
            agente = atual[5] or ""
        if "correcao" not in payload and atual is not None:
            correcao = atual[6] or ""
        correcao_chamado_id_exist = (atual[7] or "") if atual is not None else ""
        if campanha_id is not None and palacio_id is not None:
            if con.execute(
                "SELECT id FROM palacio_itens WHERE id = ?", (campanha_id,)
            ).fetchone() is None:
                raise ValueError("campanha nao encontrada")
            palacio_mod.atualizar(con, palacio_id, {"subtarefa_de": campanha_id})
        con.execute(
            "INSERT INTO arte_unidades(numero, titulo, palacio_id, papel, valor, finalidade, agente, correcao, correcao_chamado_id, atualizado_em)"
            " VALUES(?,?,?,?,?,?,?,?,?,?)"
            " ON CONFLICT(numero) DO UPDATE SET titulo=excluded.titulo,"
            " palacio_id=excluded.palacio_id, papel=excluded.papel,"
            " valor=excluded.valor, finalidade=excluded.finalidade,"
            " agente=excluded.agente, correcao=excluded.correcao,"
            " correcao_chamado_id=excluded.correcao_chamado_id,"
            " atualizado_em=excluded.atualizado_em",
            (numero, titulo, palacio_id, papel, valor, finalidade, agente, correcao, correcao_chamado_id_exist, db.iso()),
        )
        con.commit()
    invalidar_cache_debug()
    return {"ok": True, "numero": numero, "titulo": titulo, "palacio_id": palacio_id, "papel": papel}


def _assinatura_debug(drive: Path, defs: dict[str, tuple[str, Path]]) -> tuple[Any, ...]:
    """Assinatura barata de mtime (banco + pastas) para invalidar o cache em mudanças reais."""
    def _mtime(p: Path) -> int:
        try:
            return p.stat().st_mtime_ns
        except OSError:
            return 0

    wal = Path(str(db.DB_PATH) + "-wal")
    pastas_sig = tuple((k, str(p), _mtime(p)) for k, (_, p) in sorted(defs.items()))
    return (str(drive), _mtime(db.DB_PATH), _mtime(wal), pastas_sig)


def debug_artes_dados(pasta_drive: Path | None = None) -> dict[str, Any]:
    """Acervo para a seção Debug das artes do Palco: metadados + listagens + pilhas."""
    pasta_drive = pasta_drive or _pm("DRIVE_MERCURIO_PADRAO", DRIVE_MERCURIO_PADRAO)
    defs = _pastas_debug(pasta_drive)
    assinatura = _assinatura_debug(pasta_drive, defs)
    agora_mono = time.monotonic()
    with _DEBUG_DADOS_LOCK:
        if (
            _DEBUG_DADOS_CACHE["chave"] == assinatura
            and agora_mono < float(_DEBUG_DADOS_CACHE["expira"])
            and _DEBUG_DADOS_CACHE["dados"] is not None
        ):
            return _DEBUG_DADOS_CACHE["dados"]

    grupos: dict[str, Any] = {}
    series: set[str] = set()
    por_png: dict[str, dict[str, Any]] = {}

    def _ext_grupo(chave_g: str) -> set[str]:
        # `acervo` guarda apenas matrizes PNG transparentes canônicas.
        return {".png"} if chave_g == "acervo" else {".png", ".jpg", ".jpeg", ".webp"}

    def _nomes_pasta(pasta: Path, chave_g: str = "") -> list[str]:
        if not pasta.is_dir():
            return []
        exts = _ext_grupo(chave_g)
        return sorted(
            arq.name
            for arq in pasta.iterdir()
            if arq.is_file() and arq.suffix.lower() in exts
        )

    nomes_acervo = _nomes_pasta(defs["acervo"][1], "acervo") if "acervo" in defs else []
    nomes_previas = _nomes_pasta(defs["previas"][1], "previas") if "previas" in defs else []

    def _campo(item: dict[str, Any], *nomes: str) -> str:
        for nome in nomes:
            valor = item.get(nome)
            if valor not in (None, ""):
                return str(valor)
        return ""

    if "previas" in defs:
        for cand in (
            defs["previas"][1] / "catalogo-imagens.json",
            defs["previas"][1].parent / "catalogo-imagens.json",
            Path.home() / "Downloads" / "catalogo-imagens.json",
        ):
            if not cand.is_file():
                continue
            try:
                bruto = json.loads(cand.read_text(encoding="utf-8"))
            except (OSError, ValueError):
                continue
            lista = bruto if isinstance(bruto, list) else next(
                (
                    bruto.get(k)
                    for k in ("itens", "artes", "catalogo", "imagens")
                    if isinstance(bruto.get(k), list)
                ),
                [],
            )
            for item in lista:
                if not isinstance(item, dict):
                    continue
                png = _campo(item, "png", "png_original", "arquivo_png", "arquivo")
                jpg = _campo(item, "jpg", "arquivo_jpg")
                nome = jpg or png
                if not nome:
                    continue
                serie = _campo(item, "serie", "série")
                if serie and not serie.lower().startswith("a confirmar"):
                    series.add(serie)
                numero_txt = _campo(item, "numero", "id", "n")
                por_png[(png or nome).lower()] = {
                    "numero": int(numero_txt) if str(numero_txt).isdigit() else _numero_de_nome(png or nome),
                    "nome": nome,
                    "titulo": _campo(item, "nome", "titulo"),
                    "png": png,
                    "serie": serie,
                    "preco": _campo(item, "preco_texto", "preco", "preço", "price"),
                    "dimensoes": _campo(item, "dimensoes", "dimensoes_originais"),
                    "proporcao": _campo(item, "proporcao", "proporcao_bbox"),
                    "uso": _campo(item, "uso", "uso_conhecido", "status", "estado"),
                    "observacao": _campo(item, "observacao", "observação"),
                }
            break

        for cand_md in (
            defs["previas"][1].parent / "catalogo-imagens.md",
            Path.home() / "Downloads" / "catalogo-imagens.md",
        ):
            if not cand_md.is_file():
                continue
            try:
                linhas = cand_md.read_text(encoding="utf-8-sig").splitlines()
            except OSError:
                continue
            for linha in linhas:
                t = linha.strip()
                if not t.startswith("|"):
                    continue
                partes = [p.strip() for p in t.strip("|").split("|")]
                if len(partes) < 6 or partes[0].lower() in ("id", "#", "numero", "número"):
                    continue
                if set(partes[0]) <= {"-", ":", " "}:
                    continue
                id_txt, nome_disp, serie, preco, pag, status_md = partes[:6]
                if not id_txt.isdigit():
                    continue
                numero_md = int(id_txt)
                png_md = next((n for n in nomes_acervo if _numero_de_nome(n) == numero_md), "")
                jpg_md = next((n for n in nomes_previas if _numero_de_nome(n) == numero_md), "")
                chave_md = (png_md or jpg_md or nome_disp).lower()
                if chave_md in por_png or any(
                    v.get("numero") == numero_md for v in por_png.values()
                ):
                    continue
                if serie and not serie.lower().startswith("a confirmar"):
                    series.add(serie)
                por_png[chave_md] = {
                    "numero": numero_md,
                    "nome": jpg_md or png_md or nome_disp,
                    "png": png_md,
                    "serie": serie,
                    "preco": preco,
                    "dimensoes": "",
                    "proporcao": "",
                    "uso": status_md,
                    "observacao": f"Pág. PDF {pag}" if pag else "",
                }
            break

        csv_path = defs["previas"][1] / "catalogo-completo.csv"
        if csv_path.is_file():
            try:
                with csv_path.open("r", encoding="utf-8-sig", newline="") as fh:
                    for row in csv.DictReader(fh):
                        numero_txt = str(row.get("numero") or "").strip()
                        jpg = str(row.get("arquivo_jpg") or "").strip()
                        png = str(row.get("png_original") or "").strip()
                        serie = str(row.get("serie_se_conhecida") or "").strip()
                        if serie and not serie.lower().startswith("a confirmar"):
                            series.add(serie)
                        por_png.setdefault(png.lower(), {
                            "numero": int(numero_txt) if numero_txt.isdigit() else None,
                            "nome": jpg or png,
                            "png": png,
                            "serie": serie,
                            "preco": str(row.get("preco_se_conhecido") or "").strip(),
                            "dimensoes": str(row.get("dimensoes_originais") or "").strip(),
                            "proporcao": str(row.get("proporcao_bbox") or "").strip(),
                            "uso": str(row.get("uso_conhecido") or "").strip(),
                            "observacao": str(row.get("observacao") or "").strip(),
                        })
            except (OSError, csv.Error):
                por_png = {}

    foto_para_item: dict[str, dict[str, Any]] = {}
    try:
        with db.connect() as _conn:
            for r in _conn.execute(
                "SELECT id, texto, dia, feito, formato, foto, observacao FROM palacio_itens WHERE foto != ''"
            ):
                foto_txt = str(r[5] or "")
                nome_arq = (
                    foto_txt.rsplit("arq=", 1)[-1].split("&")[0]
                    if "arq=" in foto_txt
                    else Path(foto_txt).name
                )
                if nome_arq:
                    foto_para_item[nome_arq.lower()] = {
                        "numero": int(r[0]),
                        "titulo": str(r[1] or ""),
                        "uso": f"Palácio #{int(r[0])} · {r[2]}",
                        "postado": bool(r[3]),
                        "formato": str(r[4] or ""),
                        "dia_palacio": str(r[2] or ""),
                        "observacao": str(r[6] or ""),
                        "palacio_id": int(r[0]),
                    }
    except Exception:
        foto_para_item = {}

    por_numero = {
        v["numero"]: v for v in por_png.values() if v.get("numero") is not None
    }
    for chave, (rotulo, pasta) in defs.items():
        itens: list[dict[str, Any]] = []
        exts_g = _ext_grupo(chave)
        if chave == "previas" and por_png:
            vistos_num_pv: set[int] = set()
            if pasta.is_dir():
                for arq in sorted(pasta.iterdir(), key=lambda p: p.name.lower()):
                    if not arq.is_file() or arq.suffix.lower() not in exts_g:
                        continue
                    numero_pv = _numero_de_nome(arq.name)
                    meta_pv = por_numero.get(numero_pv or -1) or {}
                    estado_i, pct_i = _estado_e_transparencia(arq, chave)
                    itens.append(
                        {
                            "numero": numero_pv,
                            "nome": arq.name,
                            "titulo": meta_pv.get("titulo", ""),
                            "grupo": chave,
                            "pasta": str(pasta),
                            "estado_arte": estado_i,
                            "transparente_pct": pct_i,
                            "serie": meta_pv.get("serie", ""),
                            "preco": meta_pv.get("preco", ""),
                            "dimensoes": meta_pv.get("dimensoes", ""),
                            "proporcao": meta_pv.get("proporcao", ""),
                            "uso": meta_pv.get("uso", ""),
                            "postado": False,
                            "formato": "",
                            "dia_palacio": "",
                            "observacao": meta_pv.get("observacao", ""),
                            "palacio_id": None,
                            "tamanho_bytes": arq.stat().st_size,
                            "thumb": f"/ponte-admin/arte/foto?g={chave}&a={quote(arq.name)}&w=200",
                            "full": f"/ponte-admin/arte/foto?g={chave}&a={quote(arq.name)}&w=1200",
                        }
                    )
                    if numero_pv is not None:
                        vistos_num_pv.add(numero_pv)
            for item in sorted(
                por_png.values(), key=lambda x: (x["numero"] is None, x["numero"] or 0, x["nome"])
            ):
                if item.get("numero") is not None and item.get("numero") in vistos_num_pv:
                    continue
                arq_thumb = item["nome"]
                g_thumb = "previas"
                if (
                    item.get("png")
                    and not (defs["previas"][1] / arq_thumb).is_file()
                    and "acervo" in defs
                    and (defs["acervo"][1] / item["png"]).is_file()
                ):
                    arq_thumb = item["png"]
                    g_thumb = "acervo"
                tem_arquivo = (defs[g_thumb][1] / arq_thumb).is_file()
                if not tem_arquivo:
                    continue
                estado_i, pct_i = _estado_e_transparencia(defs[g_thumb][1] / arq_thumb, chave)
                itens.append(
                    {
                        **item,
                        "grupo": chave,
                        "estado_arte": estado_i,
                        "transparente_pct": pct_i,
                        "pasta": str(defs[g_thumb][1]),
                        "thumb": f"/ponte-admin/arte/foto?g={g_thumb}&a={quote(arq_thumb)}&w=200",
                        "full": f"/ponte-admin/arte/foto?g={g_thumb}&a={quote(arq_thumb)}&w=1200",
                    }
                )
            nomes_vistos_pv = {str(it.get("nome") or "").lower() for it in itens}
            numeros_vistos_pv = {it.get("numero") for it in itens}
            for arq in sorted(pasta.iterdir() if pasta.is_dir() else [], key=lambda p: p.name.lower()):
                if not arq.is_file() or arq.suffix.lower() not in exts_g:
                    continue
                if arq.name.lower() in nomes_vistos_pv or _numero_de_nome(arq.name) in numeros_vistos_pv:
                    continue
                estado_i, pct_i = _estado_e_transparencia(arq, chave)
                itens.append(
                    {
                        "numero": _numero_de_nome(arq.name),
                        "nome": arq.name,
                        "titulo": "",
                        "grupo": chave,
                        "pasta": str(pasta),
                        "estado_arte": estado_i,
                        "transparente_pct": pct_i,
                        "serie": "",
                        "preco": "",
                        "dimensoes": "",
                        "proporcao": "",
                        "uso": "",
                        "postado": False,
                        "formato": "",
                        "dia_palacio": "",
                        "observacao": "",
                        "palacio_id": None,
                        "tamanho_bytes": arq.stat().st_size,
                        "thumb": f"/ponte-admin/arte/foto?g={chave}&a={quote(arq.name)}&w=200",
                        "full": f"/ponte-admin/arte/foto?g={chave}&a={quote(arq.name)}&w=1200",
                    }
                )
        elif pasta.is_dir():
            for arq in sorted(pasta.iterdir(), key=lambda p: p.name.lower()):
                if not arq.is_file() or arq.suffix.lower() not in exts_g:
                    continue
                if chave in ("acervo", "recortes"):
                    meta = por_png.get(arq.name.lower()) or por_numero.get(
                        _numero_de_nome(arq.name) or -1
                    )
                elif chave == "posts":
                    meta = foto_para_item.get(arq.name.lower())
                elif chave in ("flash", "curadoria"):
                    achado = re.search(r"(\d+)$", arq.stem)
                    meta = por_numero.get(int(achado.group(1))) if achado else None
                else:
                    meta = None
                estado_i, pct_i = _estado_e_transparencia(arq, chave)
                itens.append(
                    {
                        "numero": (meta or {}).get("numero")
                        if meta
                        else (_numero_de_nome(arq.name) if chave in ("acervo", "recortes") else None),
                        "nome": arq.name,
                        "titulo": (meta or {}).get("titulo", ""),
                        "grupo": chave,
                        "pasta": str(pasta),
                        "estado_arte": estado_i,
                        "transparente_pct": pct_i,
                        "serie": (meta or {}).get("serie", ""),
                        "preco": (meta or {}).get("preco", ""),
                        "dimensoes": (meta or {}).get("dimensoes", ""),
                        "proporcao": (meta or {}).get("proporcao", ""),
                        "uso": (meta or {}).get("uso", ""),
                        "postado": bool((meta or {}).get("postado")),
                        "formato": (meta or {}).get("formato", "")
                        or ("story" if "story" in arq.name.lower() else ""),
                        "dia_palacio": (meta or {}).get("dia_palacio", ""),
                        "observacao": (meta or {}).get("observacao", ""),
                        "palacio_id": (meta or {}).get("palacio_id"),
                        "tamanho_bytes": arq.stat().st_size,
                        "thumb": f"/ponte-admin/arte/foto?g={chave}&a={quote(arq.name)}&w=200",
                        "full": f"/ponte-admin/arte/foto?g={chave}&a={quote(arq.name)}&w=1200",
                    }
                )
        grupos[chave] = {"rotulo": rotulo, "total": len(itens), "itens": itens}

    unidades = _unidades_artes()
    if unidades:
        for chave in ("acervo", "previas", "recortes"):
            for item in grupos.get(chave, {}).get("itens", []):
                u = unidades.get(item.get("numero") or -1)
                if not u:
                    continue
                if u["titulo"]:
                    item["titulo"] = u["titulo"]
                item["palacio_id"] = u["palacio_id"]
                item["papel"] = u["papel"]
                if u.get("valor") is not None:
                    item["valor"] = u["valor"]
                if u.get("finalidade"):
                    item["finalidade"] = u["finalidade"]
                if u.get("agente"):
                    item["agente"] = u["agente"]
                if u.get("correcao"):
                    item["correcao"] = u["correcao"]
                if u.get("correcao_chamado_id"):
                    item["correcao_chamado_id"] = u["correcao_chamado_id"]
    unidades_nome = _unidades_por_nome()
    if unidades_nome:
        for chave in ("acervo", "previas", "recortes", "flash", "curadoria", "posts", "fundos"):
            for item in grupos.get(chave, {}).get("itens", []):
                u = unidades_nome.get(str(item.get("nome") or "").lower())
                if not u:
                    continue
                if u["titulo"]:
                    item["titulo"] = u["titulo"]
                if u["serie"]:
                    item["serie"] = u["serie"]
                if u["preco"]:
                    item["preco"] = u["preco"]
                if u["arte_numero"] is not None:
                    item["arte_numero"] = u["arte_numero"]
                if u["palacio_id"] is not None:
                    item["palacio_id"] = u["palacio_id"]
                if u["papel"]:
                    item["papel"] = u["papel"]
                if u.get("valor") is not None:
                    item["valor"] = u["valor"]
                if u.get("finalidade"):
                    item["finalidade"] = u["finalidade"]
                if u.get("agente"):
                    item["agente"] = u["agente"]
                if u.get("correcao"):
                    item["correcao"] = u["correcao"]
                if u.get("correcao_chamado_id"):
                    item["correcao_chamado_id"] = u["correcao_chamado_id"]
    vinculos = _vinculos_publicacao()
    if vinculos:
        for chave in ("acervo", "previas", "recortes", "flash", "curadoria", "posts"):
            for item in grupos.get(chave, {}).get("itens", []):
                lst: list[dict[str, Any]] = []
                if chave in ("acervo", "previas", "recortes"):
                    lst = vinculos.get(("numero", item.get("numero"))) or []
                if not lst:
                    lst = vinculos.get(("nome", str(item.get("nome") or "").lower())) or []
                if not lst:
                    continue
                item["publicacoes"] = lst
                if item.get("palacio_id") is None:
                    item["palacio_id"] = lst[0]["palacio_id"]
                    if not item.get("papel"):
                        item["papel"] = lst[0]["papel"]
    try:
        with db.connect() as _conn:
            _pub_map = {
                int(rp[0]): {
                    "palacio_id": int(rp[0]),
                    "dia": rp[1] or "",
                    "hora": rp[2] or "",
                    "formato": rp[3] or "",
                    "estado_post": rp[4] or "",
                    "feito": bool(rp[5]),
                    "texto": rp[6] or "",
                    "observacao": rp[7] or "",
                    "materia": rp[8] or "",
                    "link_publicado": rp[9] or "",
                    "dono_vez": rp[10] or "",
                }
                for rp in _conn.execute(
                    "SELECT id, dia, hora, formato, estado_post, feito, texto, observacao, materia, link_publicado, dono_vez FROM palacio_itens"
                ).fetchall()
            }
        for _g_pub in grupos.values():
            for _item_pub in _g_pub.get("itens", []):
                _pid_pub = _item_pub.get("palacio_id")
                if _pid_pub is not None and int(_pid_pub) in _pub_map:
                    _item_pub["pub"] = _pub_map[int(_pid_pub)]
    except Exception:
        pass
    try:
        with db.connect() as _conn:
            submap = {
                int(r[0]): int(r[1])
                for r in _conn.execute(
                    "SELECT id, subtarefa_de FROM palacio_itens"
                    " WHERE subtarefa_de IS NOT NULL AND subtarefa_de != ''"
                )
                if r[1] is not None
            }
    except Exception:
        submap = {}
    if submap:
        for chave in ("acervo", "previas", "recortes", "flash", "curadoria", "posts"):
            for item in grupos.get(chave, {}).get("itens", []):
                pid = item.get("palacio_id")
                if pid is None and chave == "posts":
                    pid = item.get("numero")
                cid = submap.get(pid) if pid is not None else None
                if cid is not None:
                    item["campanha_id"] = cid
    if vinculos:
        try:
            with db.connect() as _conn:
                feito_map = {
                    int(r[0]): bool(r[1])
                    for r in _conn.execute("SELECT id, feito FROM palacio_itens")
                }
        except Exception:
            feito_map = {}
        if feito_map:
            for chave in ("acervo", "previas", "recortes", "flash", "curadoria", "posts"):
                for item in grupos.get(chave, {}).get("itens", []):
                    pubs = item.get("publicacoes") or []
                    if any(feito_map.get(v["palacio_id"]) for v in pubs):
                        item["postado"] = True
    try:
        with db.connect() as _conn:
            camps = {
                int(r[0]): str(r[1] or "")
                for r in _conn.execute(
                    "SELECT id, texto FROM palacio_itens WHERE tipo='campanha'"
                )
            }
            filhos_camp: dict[int, list[int]] = {}
            for r in _conn.execute(
                "SELECT id, subtarefa_de FROM palacio_itens"
                " WHERE subtarefa_de IS NOT NULL ORDER BY dia, id"
            ):
                if r[1] is not None:
                    filhos_camp.setdefault(int(r[1]), []).append(int(r[0]))
            fmt_map = {
                int(r[0]): str(r[1] or "")
                for r in _conn.execute("SELECT id, formato FROM palacio_itens")
            }
    except Exception:
        camps, filhos_camp, fmt_map = {}, {}, {}
    if camps and filhos_camp:
        def _ref_post(pid):
            if pid is None:
                return None
            for cid_camp, lst in filhos_camp.items():
                if pid in lst:
                    pos = lst.index(pid) + 1
                    palavra = {"story": "Story", "reels": "Reel", "carrossel": "Carrossel"}.get(
                        fmt_map.get(pid, ""), "Post"
                    )
                    return {
                        "campanha_id": cid_camp,
                        "campanha_nome": camps.get(cid_camp, ""),
                        "posicao": pos,
                        "total": len(lst),
                        "rotulo": f"{palavra} {pos}/{len(lst)}",
                    }
            return None

        for chave in ("acervo", "previas", "recortes", "flash", "curadoria", "posts"):
            for item in grupos.get(chave, {}).get("itens", []):
                pid = item.get("numero") if chave == "posts" else item.get("palacio_id")
                ref = _ref_post(pid)
                if ref:
                    item["post_ref"] = ref

    confirmados = _nomes_arte_confirmada()
    pilhas_debug: list[dict[str, Any]] = []
    avulsas_debug: list[dict[str, Any]] = list(grupos.get("acervo", {}).get("itens", []))
    for _it_posts in grupos.get("posts", {}).get("itens", []):
        _pid_posts = _it_posts.get("palacio_id")
        if _pid_posts is None:
            _pid_posts = _it_posts.get("numero")
        if _pid_posts is None and not _it_posts.get("publicacoes"):
            avulsas_debug.append(_it_posts)
    avulsas_debug.extend(grupos.get("fundos", {}).get("itens", []))

    def _pilha(
        chave_p: str, rotulo_p: str, itens_p: list[dict[str, Any]], tipo_p: str = "post"
    ) -> dict[str, Any]:
        return {
            "chave": chave_p,
            "rotulo": rotulo_p,
            "tipo": tipo_p,
            "itens": sorted(itens_p, key=lambda x: str(x.get("nome") or "")),
            "postados": sum(1 for it in itens_p if it.get("postado")),
        }

    # Coleções de origem (pastas brutas) não entram como pilhas: ficam nas avulsas/matrizes para compor livremente.

    pubs_vivas: set[int] = set()
    try:
        with db.connect() as _conn_sub:
            texto_map = {
                int(r[0]): str(r[1] or "")
                for r in _conn_sub.execute(
                    "SELECT id, texto FROM palacio_itens "
                    "WHERE tipo = 'publicacao' AND COALESCE(status, 'aberto') != 'cancelado'"
                )
            }
            dia_map = {
                int(r[0]): str(r[1] or "")
                for r in _conn_sub.execute(
                    "SELECT id, dia FROM palacio_itens "
                    "WHERE tipo = 'publicacao' AND COALESCE(status, 'aberto') != 'cancelado'"
                )
            }
            pubs_vivas = set(texto_map.keys())
    except Exception:
        texto_map, dia_map, pubs_vivas = {}, {}, set()

    subpilhas: list[dict[str, Any]] = []
    try:
        por_pid2: dict[int, list[dict[str, Any]]] = {}
        for _g in grupos.values():
            for _it in _g["itens"]:
                _pid = _it.get("palacio_id")
                if _pid is not None and int(_pid) in pubs_vivas:
                    por_pid2.setdefault(int(_pid), []).append(_it)

        def _montar_sub(
            chave_s: str,
            rotulo_s: str,
            tipo_s: str,
            pids_s: list[int],
            itens_s: list[dict[str, Any]],
        ) -> dict[str, Any]:
            d = _pilha(chave_s, rotulo_s, itens_s, tipo_s)
            d["campanha_id"] = submap.get(pids_s[0]) if pids_s else None
            d["pais"] = sorted({f"campanha-{submap[p]}" for p in pids_s if p in submap})
            d["palacio_ids"] = sorted(pids_s)
            if not d["pais"] and tipo_s == "post" and pids_s:
                _pid0 = pids_s[0]
                _dia0 = dia_map.get(_pid0, "")
                _dia_curto = f"{_dia0[8:10]}/{_dia0[5:7]}" if len(_dia0) >= 10 else ""
                _base0 = (texto_map.get(_pid0, "") or "").strip()
                _palavra0 = {"story": "Story", "reels": "Reel", "carrossel": "Carrossel"}.get(
                    fmt_map.get(_pid0, ""), "Post"
                )
                if _dia_curto and not _base0.lower().startswith(
                    ("post", "carrossel", "story", "reel")
                ):
                    d["rotulo"] = (
                        f"{_palavra0} dia {_dia_curto} — {_base0[:48]}"
                        if _base0
                        else f"{_palavra0} dia {_dia_curto} (#{_pid0})"
                    )
            return d

        grupos_story: dict[str, list[int]] = {}
        for _pid in por_pid2:
            if fmt_map.get(_pid) == "story":
                _dia = dia_map.get(_pid, "")
                _chave_story = f"story-{_dia.replace('-', '')}" if _dia else f"story-{_pid}"
                grupos_story.setdefault(_chave_story, []).append(_pid)
        for _chave_story, _pids in grupos_story.items():
            _itens_story: list[dict[str, Any]] = []
            _vistos_story: set[str] = set()
            for _pid in _pids:
                for _it in por_pid2[_pid]:
                    _marca = f'{_it.get("grupo")}:{_it.get("nome")}'
                    if _marca not in _vistos_story:
                        _vistos_story.add(_marca)
                        _itens_story.append(_it)
            _dia0 = dia_map.get(_pids[0], "") if _pids else ""
            _rot_story = f"Story {_dia0[8:10]}/{_dia0[5:7]}" if len(_dia0) >= 10 else "Story"
            subpilhas.append(
                _montar_sub(_chave_story, _rot_story, "story", sorted(_pids), _itens_story)
            )
        _pids_story = {p for _lst in grupos_story.values() for p in _lst}
        for _pid in sorted(por_pid2):
            if _pid in _pids_story:
                continue
            _fmt = fmt_map.get(_pid, "post")
            _tipo_post = "story" if _fmt == "story" else "post"
            _dia_p = dia_map.get(_pid, "")
            _dia_curto_p = f"{_dia_p[8:10]}/{_dia_p[5:7]}" if len(_dia_p) >= 10 else ""
            _palavra_p = {"story": "Story", "reels": "Reel", "carrossel": "Carrossel"}.get(
                _fmt, "Post"
            )
            _rot_post = (
                f"{_palavra_p} {_dia_curto_p} (#{_pid})"
                if _dia_curto_p
                else f"{_palavra_p} #{_pid}"
            )
            subpilhas.append(
                _montar_sub(f"post-{_pid}", _rot_post, _tipo_post, [_pid], por_pid2[_pid])
            )
    except Exception:
        subpilhas = []

    if camps and filhos_camp:
        _rotulos_bd = {str(pb.get("rotulo") or "") for pb in _pilhas_arte_bd()}
        _final_ano_existe = "Campanha Final de Ano" in _rotulos_bd
        por_pid: dict[int, list[dict[str, Any]]] = {}
        for g in grupos.values():
            for it in g["itens"]:
                pid = it.get("palacio_id")
                if pid is None:
                    continue
                por_pid.setdefault(int(pid), []).append(it)
        for cid, nome_camp in camps.items():
            itens_c: list[dict[str, Any]] = []
            vistos: set[str] = set()
            for pid in filhos_camp.get(cid, []):
                for it in por_pid.get(int(pid), []):
                    marca = f'{it.get("grupo")}:{it.get("nome")}'
                    if marca in vistos:
                        continue
                    vistos.add(marca)
                    itens_c.append(it)
            if itens_c and not (cid == 96 and _final_ano_existe):
                camp_p = _pilha(f"campanha-{cid}", nome_camp, itens_c, "campanha")
                camp_p["campanha_id"] = int(cid)
                pilhas_debug.append(camp_p)

    try:
        pilhas_bd = _pilhas_arte_bd()
    except Exception:
        pilhas_bd = []
    if pilhas_bd:
        por_item: dict[str, dict[str, Any]] = {}
        for g in grupos.values():
            for it in g["itens"]:
                por_item[f'{it.get("grupo")}:{it.get("nome")}'] = it
        for pb in pilhas_bd:
            itens_b = [por_item[m] for m in pb["itens"] if m in por_item]
            if not itens_b:
                continue
            tipo_b = (
                "campanha"
                if str(pb["rotulo"]).strip().lower().startswith("campanha")
                else "minha"
            )
            pilhas_debug.append(_pilha(pb["chave"], pb["rotulo"], itens_b, tipo_b))

    _camp_bd: dict[str, int] = {}
    for _p in pilhas_debug:
        if _p.get("tipo") != "campanha" or _p.get("campanha_id") is not None:
            if _p.get("campanha_id") is not None:
                _camp_bd[_p["chave"]] = int(_p["campanha_id"])
            continue
        _rot_camp = str(_p.get("rotulo") or "").strip().lower()
        for _cid_camp, _nome_camp in (camps or {}).items():
            _nc_camp = str(_nome_camp).strip().lower()
            if _rot_camp and _nc_camp and (
                _rot_camp in _nc_camp
                or _nc_camp in _rot_camp
                or ("final de ano" in _rot_camp and "fim de ano" in _nc_camp)
            ):
                _camp_bd[_p["chave"]] = int(_cid_camp)
                break
    for _p in pilhas_debug:
        if _p.get("tipo") not in ("campanha", "minha"):
            continue
        _marcas_pilha = {f'{_it.get("grupo")}:{_it.get("nome")}' for _it in _p["itens"]}
        _pids_pilha = {
            int(_it["palacio_id"])
            for _it in _p["itens"]
            if _it.get("palacio_id") is not None
        }
        _cid_vinculado = _camp_bd.get(_p["chave"])
        if _cid_vinculado is not None:
            _p["campanha_id"] = _cid_vinculado
        for _sp in subpilhas:
            _marcas_sp = {f'{_it.get("grupo")}:{_it.get("nome")}' for _it in _sp["itens"]}
            _pids_sp = {int(x) for x in (_sp.get("palacio_ids") or [])}
            _mesma_campanha = _cid_vinculado is not None and (
                _sp.get("campanha_id") == _cid_vinculado
                or f"campanha-{_cid_vinculado}" in (_sp.get("pais") or [])
            )
            if (
                _marcas_sp
                and (
                    _marcas_sp <= _marcas_pilha
                    or (_pids_sp and _pids_sp & _pids_pilha)
                    or _mesma_campanha
                )
                and _p["chave"] not in _sp["pais"]
            ):
                _sp["pais"] = sorted([*_sp["pais"], _p["chave"]])
    for _sp in subpilhas:
        if not _sp["pais"]:
            pilhas_debug.append(_sp)
    for _p in pilhas_debug:
        _filhas = [_sp for _sp in subpilhas if _p["chave"] in _sp.get("pais", [])]
        _p["cartas"] = len(_p["itens"])
        _p["posts"] = sum(1 for _sp in _filhas if _sp.get("tipo") == "post")
        _p["stories"] = sum(1 for _sp in _filhas if _sp.get("tipo") == "story")

    resultado = {
        "ok": True,
        "drive_ok": pasta_drive.is_dir(),
        "gerado_em": db.iso(),
        "grupos": grupos,
        "series": sorted(series),
        "pilhas": pilhas_debug,
        "subpilhas": subpilhas,
        "avulsas": avulsas_debug,
        "confirmados": sorted(confirmados),
    }
    with _DEBUG_DADOS_LOCK:
        _DEBUG_DADOS_CACHE["chave"] = assinatura
        _DEBUG_DADOS_CACHE["expira"] = time.monotonic() + DEBUG_CACHE_TTL_S
        _DEBUG_DADOS_CACHE["dados"] = resultado
    return resultado
