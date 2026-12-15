"""Operações CRM / Triagem de Leads / Drive da Ponte Mercúrio <-> Raven."""

from __future__ import annotations

import json
import re
import subprocess
import time
from pathlib import Path
from typing import Any

from . import api, clientes as clientes_mod, db, interacoes as interacoes_mod

# Etapas avançadas que um upsert automático de triagem nunca deve regredir
# acidentalmente para `nao_contatado` ou `aguardando`.
_SITUACOES_PROTEGIDAS = frozenset(
    {"sem_grana", "sem_interesse", "combinado", "pago", "agendado", "tatuei", "fechado", "perdido"}
)
_CATEGORIAS_HISTORICAS = frozenset({"tatuaram_recentemente", "clientes_antigos"})
_CATEGORIA_ALIASES = {
    "campanha_fim_de_ano": "novos_leads",
    "censo_instagram": "novos_leads",
    "instagram": "novos_leads",
}
_SITUACAO_ALIASES = {
    "ato_1": "aguardando",
    "ato_1_aguardando": "aguardando",
    "ato_2": "mostrei",
    "ato_2_mostrei": "mostrei",
}


def normalizar_instagram(valor: Any) -> str:
    """Extrai o handle limpo sem `@`, URL ou barras, em minúsculas."""
    texto = str(valor or "").strip()
    if not texto:
        return ""
    texto = re.sub(r"^https?://(www\.)?instagram\.com/", "", texto, flags=re.IGNORECASE)
    texto = texto.split("?", 1)[0].strip().strip("/")
    texto = re.sub(r"^@+", "", texto).strip()
    return texto.lower()[:120]


def normalizar_whats(valor: Any) -> str:
    """Extrai apenas dígitos do telefone/WhatsApp."""
    return re.sub(r"\D", "", str(valor or ""))


def _chave_whats(digitos: str) -> str:
    """Chave comparável tolerante ao DDI 55 (compara os últimos 10-11 dígitos)."""
    if len(digitos) < 8:
        return ""
    if digitos.startswith("55") and len(digitos) in (12, 13):
        return digitos[2:]
    return digitos


def _procurar_existente(
    conn,
    ig_norm: str,
    whats_norm: str,
    *,
    cliente_id: int = 0,
    nome: str = "",
):
    if cliente_id > 0:
        por_id = clientes_mod.pegar(conn, cliente_id)
        if por_id is not None:
            return por_id
    chave_w = _chave_whats(whats_norm)
    todos = clientes_mod.listar(conn)
    if ig_norm:
        for cli in todos:
            if normalizar_instagram(cli.instagram) == ig_norm:
                return cli
    if chave_w:
        for cli in todos:
            if _chave_whats(normalizar_whats(cli.whats)) == chave_w:
                return cli
    nome_norm = nome.strip().casefold()
    if nome_norm:
        sem_contato = [
            cli
            for cli in todos
            if cli.nome.strip().casefold() == nome_norm
            and not normalizar_instagram(cli.instagram)
            and not normalizar_whats(cli.whats)
        ]
        if len(sem_contato) == 1:
            return sem_contato[0]
    return None


def _buscar_candidatos_ambiguos(conn, nome: str) -> list[dict[str, Any]]:
    """Lista fichas sem contato com nome parecido para revisao humana (evita mesclagem cega)."""
    nome_norm = nome.strip().casefold()
    if not nome_norm or len(nome_norm) < 3:
        return []
    tokens = [t for t in re.split(r"\s+", nome_norm) if len(t) >= 3]
    candidatos: list[dict[str, Any]] = []
    for cli in clientes_mod.listar(conn):
        if normalizar_instagram(cli.instagram) or normalizar_whats(cli.whats):
            continue
        alvo = cli.nome.strip().casefold()
        if not alvo:
            continue
        if alvo == nome_norm or any(tok == alvo or tok in alvo.split() for tok in tokens):
            candidatos.append({"id": cli.id, "nome": cli.nome, "situacao": cli.situacao_valida})
            if len(candidatos) >= 5:
                break
    return candidatos


def clientes_filtrados(params: dict[str, Any] | None = None) -> dict[str, Any]:
    """Consulta a fila de clientes com filtros opcionais para triagem rápida."""
    dados = api.clientes()
    if not params:
        return dados

    def _p(chave: str) -> str:
        val = params.get(chave, "")
        if isinstance(val, (list, tuple)):
            val = val[0] if val else ""
        return str(val or "").strip()

    termo = _p("q").casefold()
    ig_filtro = normalizar_instagram(_p("instagram"))
    whats_filtro = _chave_whats(normalizar_whats(_p("whats")))
    cat_filtro = _p("categoria")
    sit_filtro = _p("situacao")
    apenas_vencidos = _p("apenas_vencidos").lower() in ("1", "true", "sim")
    sem_instagram = _p("sem_instagram").lower() in ("1", "true", "sim")
    limite_str = _p("limite")

    vencidos_set = set(dados.get("vencidos") or [])
    filtrados: list[dict[str, Any]] = []

    for ficha in dados.get("clientes", []):
        if ig_filtro and normalizar_instagram(ficha.get("instagram")) != ig_filtro:
            continue
        if whats_filtro and _chave_whats(normalizar_whats(ficha.get("whats"))) != whats_filtro:
            continue
        if sem_instagram and normalizar_instagram(ficha.get("instagram")):
            continue
        if cat_filtro and ficha.get("categoria") != cat_filtro:
            continue
        if sit_filtro and ficha.get("situacao") != sit_filtro:
            continue
        if apenas_vencidos and ficha.get("id") not in vencidos_set:
            continue
        if termo:
            bloco = " ".join(
                str(ficha.get(c) or "")
                for c in ("nome", "instagram", "whats", "ideia", "observacao")
            ).casefold()
            if termo not in bloco:
                continue
        filtrados.append(ficha)

    if limite_str:
        try:
            lim = max(1, min(500, int(limite_str)))
            filtrados = filtrados[:lim]
        except ValueError:
            pass

    dados["clientes"] = filtrados
    dados["total_filtrado"] = len(filtrados)
    return dados


def _carregar_ficha_com_interacoes(cliente_id: int) -> dict[str, Any] | None:
    conn = db.connect(db.DB_PATH)
    try:
        obj = clientes_mod.pegar(conn, cliente_id)
        if obj is None:
            return None
        ficha = obj.to_json()
        ficha["interacoes"] = interacoes_mod.resumo(conn, cliente_id)
        return ficha
    finally:
        conn.close()


def lead_upsert(payload: dict[str, Any]) -> dict[str, Any]:
    """Cria ou atualiza um lead sem duplicar por `@instagram` ou `whats`."""
    if not isinstance(payload, dict):
        raise ValueError("payload JSON deve ser um objeto")

    ig_norm = normalizar_instagram(payload.get("instagram"))
    whats_bruto = str(payload.get("whats") or payload.get("whatsapp") or "").strip()
    whats_norm = normalizar_whats(whats_bruto)
    nome = str(payload.get("nome") or "").strip()
    if not nome and ig_norm:
        nome = ig_norm
    if not nome:
        raise ValueError("nome (ou instagram) obrigatorio")

    cat_bruta = str(payload.get("categoria") or "").strip()
    categoria = _CATEGORIA_ALIASES.get(cat_bruta, cat_bruta) or clientes_mod.CATEGORIA_PADRAO
    if not clientes_mod.categoria_valida(categoria):
        raise ValueError(f"categoria invalida: {cat_bruta or categoria}")

    sit_bruta = str(payload.get("situacao") or payload.get("status") or "").strip()
    situacao = _SITUACAO_ALIASES.get(sit_bruta, sit_bruta)
    if situacao and not clientes_mod.situacao_valida(situacao):
        raise ValueError(f"situacao invalida: {sit_bruta or situacao}")

    ideia = str(payload.get("ideia") or payload.get("ideia_regiao") or "").strip()
    observacao = str(payload.get("observacao") or "").strip()
    nota_triagem = str(payload.get("nota_triagem") or payload.get("resumo_conversa") or "").strip()
    origem = str(payload.get("origem") or "mercurio").strip()[:60]
    canal = str(payload.get("canal") or ("instagram" if ig_norm else "whatsapp")).strip().lower()
    if canal not in interacoes_mod.CANAIS:
        canal = "instagram"
    direcao = str(payload.get("ultima_direcao") or payload.get("direcao") or "chegou").strip().lower()
    if direcao not in interacoes_mod.DIRECOES:
        direcao = "chegou"
    quando_interacao = str(payload.get("ultima_interacao_em") or payload.get("quando") or "").strip()

    try:
        cliente_id_ref = int(payload.get("id") or payload.get("cliente_id") or 0)
    except (TypeError, ValueError):
        cliente_id_ref = 0

    conn = db.connect(db.DB_PATH)
    candidatos_ambiguos: list[dict[str, Any]] = []
    try:
        clientes_mod.garantir_schema(conn)
        existente = _procurar_existente(
            conn,
            ig_norm,
            whats_norm,
            cliente_id=cliente_id_ref,
            nome=nome,
        )
        if existente is None:
            candidatos_ambiguos = _buscar_candidatos_ambiguos(conn, nome)
    finally:
        conn.close()

    if existente is not None:
        if existente.situacao_valida == "bloqueado":
            return {
                "ok": True,
                "acao": "ignorado_bloqueado",
                "duplicado_evitado": True,
                "bloqueado": True,
                "cliente": existente.to_dict(),
            }
        campos_upd: dict[str, Any] = {"id": existente.id}
        if ig_norm and not existente.instagram:
            campos_upd["instagram"] = ig_norm
        if whats_bruto and not existente.whats:
            campos_upd["whats"] = whats_bruto
        if nome and existente.nome == normalizar_instagram(existente.instagram) and nome != ig_norm:
            campos_upd["nome"] = nome

        if payload.get("categoria"):
            forcar_cat = bool(payload.get("forcar_categoria"))
            if forcar_cat or existente.categoria not in _CATEGORIAS_HISTORICAS:
                campos_upd["categoria"] = categoria

        if situacao:
            forcar_sit = bool(payload.get("forcar_situacao"))
            if forcar_sit or not (
                existente.situacao_valida in _SITUACOES_PROTEGIDAS
                and situacao in ("nao_contatado", "aguardando")
            ):
                campos_upd["situacao"] = situacao

        if ideia:
            if not existente.ideia or bool(payload.get("forcar_ideia")):
                campos_upd["ideia"] = ideia
            elif ideia.casefold() not in existente.ideia.casefold():
                campos_upd["ideia"] = f"{existente.ideia} | {ideia}"[:200]

        if observacao:
            if not existente.observacao:
                campos_upd["observacao"] = observacao
            elif observacao.casefold() not in existente.observacao.casefold():
                campos_upd["observacao"] = f"{existente.observacao} | {observacao}"[:400]

        for extra in ("proxima_acao", "proxima_acao_em"):
            if extra in payload:
                campos_upd[extra] = payload[extra]

        res = api.cliente_update(campos_upd)
        texto_nota = nota_triagem or observacao or ideia
        if texto_nota:
            inter_payload: dict[str, Any] = {
                "cliente_id": existente.id,
                "tipo": "nota",
                "canal": canal,
                "direcao": direcao,
                "texto": f"[{origem}] Triagem atualizada: {texto_nota}"[:400],
                "idempotente": True,
            }
            if quando_interacao:
                inter_payload["quando"] = quando_interacao
            api.cliente_interacao(inter_payload)
            ficha = _carregar_ficha_com_interacoes(existente.id)
            if ficha is not None:
                res["cliente"] = ficha

        return {
            "ok": True,
            "acao": "atualizado",
            "duplicado_evitado": True,
            "cliente": res["cliente"],
        }

    obs_final = observacao
    if candidatos_ambiguos and "[revisar_censo]" not in obs_final:
        ids_txt = ", ".join(f"#{c['id']} {c['nome']}" for c in candidatos_ambiguos)
        tag = f"[revisar_censo] possíveis fichas sem @: {ids_txt}"
        obs_final = f"{obs_final} | {tag}".strip(" |")[:400] if obs_final else tag[:400]

    novo_payload: dict[str, Any] = {"nome": nome, "categoria": categoria}
    if ig_norm:
        novo_payload["instagram"] = ig_norm
    if whats_bruto:
        novo_payload["whats"] = whats_bruto
    if situacao:
        novo_payload["situacao"] = situacao
    if ideia:
        novo_payload["ideia"] = ideia
    if obs_final:
        novo_payload["observacao"] = obs_final
    for extra in ("proxima_acao", "proxima_acao_em"):
        if extra in payload:
            novo_payload[extra] = payload[extra]

    criado_res = api.cliente_add(novo_payload)
    cliente_id = int(criado_res["cliente"]["id"])
    detalhe_inicial = nota_triagem or observacao or ideia or "Lead captado via Mercúrio"
    inter_ini: dict[str, Any] = {
        "cliente_id": cliente_id,
        "tipo": "nota",
        "canal": canal,
        "direcao": direcao,
        "texto": f"[{origem}] {detalhe_inicial}"[:400],
        "idempotente": True,
    }
    if quando_interacao:
        inter_ini["quando"] = quando_interacao
    api.cliente_interacao(inter_ini)
    ficha_final = _carregar_ficha_com_interacoes(cliente_id) or criado_res["cliente"]

    return {
        "ok": True,
        "acao": "criado",
        "duplicado_evitado": False,
        "candidatos_ambiguos": candidatos_ambiguos,
        "cliente": ficha_final,
    }


def leads_lote(payload: dict[str, Any]) -> dict[str, Any]:
    """Importa um lote estruturado (`leads_entrada.json`) de uma só vez."""
    if not isinstance(payload, dict):
        raise ValueError("payload JSON deve ser um objeto")
    lista = payload.get("leads")
    if not isinstance(lista, list):
        raise ValueError("campo 'leads' obrigatorio (lista)")
    if len(lista) > 200:
        raise ValueError("lote excede o limite de 200 leads por chamada")

    origem = str(payload.get("origem") or "mercurio_lote").strip()[:60]
    criados = 0
    atualizados = 0
    erros: list[dict[str, Any]] = []
    resultados: list[dict[str, Any]] = []
    revisar_ambiguos: list[dict[str, Any]] = []

    for idx, item in enumerate(lista):
        if not isinstance(item, dict):
            erros.append({"indice": idx, "error": "item invalido"})
            continue
        copia = dict(item)
        copia.setdefault("origem", origem)
        try:
            r = lead_upsert(copia)
            if r["acao"] == "criado":
                criados += 1
            else:
                atualizados += 1
            amb = r.get("candidatos_ambiguos") or []
            if amb:
                revisar_ambiguos.append(
                    {
                        "cliente_id": r["cliente"]["id"],
                        "nome": r["cliente"]["nome"],
                        "instagram": r["cliente"].get("instagram") or "",
                        "candidatos": amb,
                    }
                )
            resultados.append(
                {
                    "indice": idx,
                    "acao": r["acao"],
                    "cliente_id": r["cliente"]["id"],
                    "candidatos_ambiguos": amb,
                }
            )
        except ValueError as exc:
            erros.append({"indice": idx, "error": str(exc)})

    return {
        "ok": len(erros) == 0,
        "lote_data": str(payload.get("lote_data") or ""),
        "origem": origem,
        "total": len(lista),
        "criados": criados,
        "atualizados": atualizados,
        "revisar_ambiguos": revisar_ambiguos,
        "erros": erros,
        "resultados": resultados,
    }


def _normalizar_fotos_palacio_payload(dados: dict[str, Any]) -> None:
    if isinstance(dados.get("fotos"), (list, tuple)) and not dados.get("foto"):
        lista = [str(x).strip() for x in dados["fotos"] if str(x).strip()]
        if lista:
            dados["foto"] = json.dumps(lista[:10], ensure_ascii=False)


def palacio_item_mercurio(payload: dict[str, Any]) -> dict[str, Any]:
    """Adiciona tarefa/pauta sugerida pelo Mercúrio na Agenda do Palácio."""
    if not isinstance(payload, dict):
        raise ValueError("payload JSON deve ser um objeto")
    dados = dict(payload)
    dados.setdefault("origem", "mercurio")
    _normalizar_fotos_palacio_payload(dados)
    return api.palacio_add(dados)


def palacio_update_mercurio(payload: dict[str, Any]) -> dict[str, Any]:
    """Edita item do Palácio pelo Mercúrio (suportando `fotos[]` para carrossel)."""
    if not isinstance(payload, dict):
        raise ValueError("payload JSON deve ser um objeto")
    dados = dict(payload)
    _normalizar_fotos_palacio_payload(dados)
    return api.palacio_update(dados)


def ingerir_lote_drive(pasta_drive: Path) -> dict[str, Any]:
    """Modo Drop-and-Burn local: lê `03 - Atendimento/leads_entrada.json` e apaga do Drive."""
    pasta_atend = pasta_drive / "03 - Atendimento"
    arquivo_leads = pasta_atend / "leads_entrada.json"
    if not arquivo_leads.is_file():
        return {"ok": True, "encontrado": False, "mensagem": "nenhum leads_entrada.json pendente"}

    bruto = json.loads(arquivo_leads.read_text(encoding="utf-8"))
    resumo = leads_lote(bruto)
    recibo = {
        "ingerido_em": db.iso(),
        "lote_data": resumo["lote_data"],
        "origem": resumo["origem"],
        "total": resumo["total"],
        "criados": resumo["criados"],
        "atualizados": resumo["atualizados"],
        "erros_count": len(resumo["erros"]),
    }
    recibo_path = pasta_atend / "ultimo_recibo_ingestao.json"
    recibo_path.write_text(json.dumps(recibo, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    if len(resumo["erros"]) == 0:
        arquivo_leads.unlink(missing_ok=True)
        recibo["arquivo_removido"] = True
    else:
        recibo["arquivo_removido"] = False
        recibo["erros"] = resumo["erros"]
    return {"ok": resumo["ok"], "encontrado": True, "recibo": recibo}


_COMMITS_CACHE: dict[str, Any] = {"expira_em": 0.0, "limite": 0, "dados": None}


def identificar_autor_commit(autor_git: str, assunto: str) -> str:
    txt = f"{assunto} {autor_git}".lower()
    if "(raven" in txt or "por raven" in txt:
        return "Raven"
    if "(mercurio" in txt or "por mercurio" in txt:
        return "Mercúrio"
    if "atendimento:" in assunto.lower() or "feat(" in assunto.lower() or "fix(" in assunto.lower():
        return "Raven"
    return autor_git or "Marcus"


def ultimos_commits_atendimento(raiz: Path, limite: int = 8, ttl_s: float = 15.0) -> dict[str, Any]:
    """Lê os últimos commits locais do módulo Atendimento com cache curto (sem PII)."""
    agora = time.monotonic()
    if (
        ttl_s > 0
        and _COMMITS_CACHE["dados"] is not None
        and _COMMITS_CACHE["limite"] == limite
        and agora < float(_COMMITS_CACHE["expira_em"])
    ):
        return _COMMITS_CACHE["dados"]
    try:
        rem = subprocess.run(
            ["git", "-C", str(raiz), "remote"],
            capture_output=True,
            text=True,
            timeout=2,
            check=False,
        )
        remote_cfg = bool(rem.stdout.strip())
        branch_res = subprocess.run(
            ["git", "-C", str(raiz), "branch", "--show-current"],
            capture_output=True,
            text=True,
            timeout=2,
            check=False,
        )
        branch = branch_res.stdout.strip() or "master"
        res = subprocess.run(
            [
                "git",
                "-C",
                str(raiz),
                "log",
                f"-n{max(1, min(limite, 15))}",
                "--date=iso-strict",
                "--format=%x1e%h%x1f%an%x1f%ad%x1f%s",
                "--name-only",
                "--",
                "04 - Estacao/consola/atendimento",
                "04 - Estacao/visor/atendimento",
            ],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=3,
            check=False,
        )
        if res.returncode != 0:
            return {"ok": False, "branch": branch, "remote_configurado": remote_cfg, "itens": []}
        itens: list[dict[str, Any]] = []
        for bloco in res.stdout.split("\x1e"):
            bloco = bloco.strip()
            if not bloco:
                continue
            linhas = [ln.strip() for ln in bloco.splitlines() if ln.strip()]
            partes = linhas[0].split("\x1f")
            if len(partes) < 4:
                continue
            h, autor_git, quando, assunto = partes[0], partes[1], partes[2], partes[3]
            arquivos = [ln.rsplit("/", 1)[-1] for ln in linhas[1:]][:5]
            itens.append(
                {
                    "hash": h,
                    "autor": identificar_autor_commit(autor_git, assunto),
                    "autor_git": autor_git,
                    "quando": quando,
                    "assunto": assunto,
                    "arquivos": arquivos,
                    "total_arquivos": len(linhas[1:]),
                }
            )
        dados = {"ok": True, "branch": branch, "remote_configurado": remote_cfg, "itens": itens}
        _COMMITS_CACHE["expira_em"] = agora + ttl_s
        _COMMITS_CACHE["limite"] = limite
        _COMMITS_CACHE["dados"] = dados
        return dados
    except Exception:  # noqa: BLE001
        return {"ok": False, "branch": "master", "remote_configurado": False, "itens": []}
