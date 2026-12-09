"""Importador offline de DMs / exportacoes JSON do Instagram para o Atendimento.

Suporta dois formatos sem enviar PII para a nuvem:
1. Exportacao estruturada do Mercurio (ex.: `conta-artofblackplague.json`).
2. Pasta oficial da Meta (`Download Your Information -> messages/inbox/`).

Por seguranca, roda em modo simulacao (`--dry-run`) por padrao e so grava no
SQLite quando `--aplicar` for informado explicitamente.
"""

from __future__ import annotations

import argparse
import collections
import json
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
    from atendimento import clientes as clientes_mod, db, ponte_muse
else:
    from . import clientes as clientes_mod, db, ponte_muse


def _corrigir_mojibake_meta(texto: str) -> str:
    """Exports JSON da Meta codificam UTF-8 dentro de escapes Latin-1."""
    if not texto:
        return ""
    try:
        return texto.encode("latin1").decode("utf-8")
    except (UnicodeEncodeError, UnicodeDecodeError):
        return texto


def _extrair_mercurio_export(dados: dict[str, Any]) -> list[dict[str, Any]]:
    leads_raw = dados.get("leads")
    if not isinstance(leads_raw, list):
        raise ValueError("JSON sem lista 'leads'")
    camp = dados.get("campanha_fim_de_ano") or {}
    data_envio = str(camp.get("data_envio") or "").strip()
    saida: list[dict[str, Any]] = []
    for item in leads_raw:
        if not isinstance(item, dict):
            continue
        reg = {
            "nome": str(item.get("nome") or "").strip(),
            "instagram": item.get("instagram") or "",
            "whats": item.get("whatsapp") or item.get("whats") or "",
            "categoria": item.get("categoria") or "novos_leads",
            "status": item.get("status") or item.get("situacao") or "",
            "ideia": item.get("ideia_regiao") or item.get("ideia") or "",
            "origem": "export_mercurio_ig",
        }
        if data_envio:
            reg["ultima_interacao_em"] = f"{data_envio}T18:00:00+00:00"
            reg["ultima_direcao"] = "saiu"
        saida.append(reg)
    return saida


def _descobrir_dono_meta(pastas_inbox: list[Path], conta_explicita: str = "") -> str:
    if conta_explicita.strip():
        return conta_explicita.strip()
    contagem: collections.Counter[str] = collections.Counter()
    for pasta in pastas_inbox[:60]:
        arq = pasta / "message_1.json"
        if not arq.is_file():
            continue
        try:
            dados = json.loads(arq.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            continue
        for p in dados.get("participants") or []:
            nome = _corrigir_mojibake_meta(str(p.get("name") or "")).strip()
            if nome:
                contagem[nome] += 1
    if not contagem:
        return ""
    return contagem.most_common(1)[0][0]


def _extrair_takeout_meta(pasta_raiz: Path, conta_dono: str = "") -> list[dict[str, Any]]:
    inbox = pasta_raiz / "messages" / "inbox"
    if not inbox.is_dir():
        inbox = pasta_raiz
    threads = [p for p in sorted(inbox.iterdir()) if p.is_dir() and (p / "message_1.json").is_file()]
    dono = _descobrir_dono_meta(threads, conta_dono)
    dono_cf = dono.casefold()

    saida: list[dict[str, Any]] = []
    for thread in threads:
        mensagens: list[dict[str, Any]] = []
        participantes: list[str] = []
        for arq in sorted(thread.glob("message_*.json")):
            try:
                dados = json.loads(arq.read_text(encoding="utf-8"))
            except (OSError, ValueError):
                continue
            if not participantes:
                participantes = [
                    _corrigir_mojibake_meta(str(p.get("name") or "")).strip()
                    for p in (dados.get("participants") or [])
                ]
            for m in dados.get("messages") or []:
                if isinstance(m, dict):
                    mensagens.append(m)

        outros = [p for p in participantes if p and p.casefold() != dono_cf]
        if len(outros) != 1 or not mensagens:
            continue
        nome_contato = outros[0]
        mensagens.sort(key=lambda m: int(m.get("timestamp_ms") or 0))
        ultima = mensagens[-1]
        ts_ms = int(ultima.get("timestamp_ms") or 0)
        quando_iso = (
            datetime.fromtimestamp(ts_ms / 1000.0, tz=timezone.utc).isoformat(timespec="seconds")
            if ts_ms > 0
            else ""
        )
        sender = _corrigir_mojibake_meta(str(ultima.get("sender_name") or "")).strip()
        direcao = "saiu" if sender.casefold() == dono_cf else "chegou"
        handle_inferido = thread.name.rsplit("_", 1)[0] if "_" in thread.name else ""

        saida.append(
            {
                "nome": nome_contato,
                "instagram": handle_inferido,
                "situacao": "nao_contatado",
                "observacao": f"[takeout_ig] {len(mensagens)} msgs no historico",
                "nota_triagem": f"Historico Instagram ({len(mensagens)} mensagens)",
                "ultima_interacao_em": quando_iso,
                "ultima_direcao": direcao,
                "origem": "takeout_instagram_json",
            }
        )
    return saida


def carregar_candidatos(caminho: Path, conta_dono: str = "") -> list[dict[str, Any]]:
    if caminho.is_file():
        dados = json.loads(caminho.read_text(encoding="utf-8"))
        if isinstance(dados, dict) and isinstance(dados.get("leads"), list):
            return _extrair_mercurio_export(dados)
        raise ValueError("Arquivo JSON nao possui lista 'leads'")
    if caminho.is_dir():
        return _extrair_takeout_meta(caminho, conta_dono=conta_dono)
    raise ValueError(f"Caminho nao encontrado: {caminho}")


def executar_importacao(
    caminho: Path,
    *,
    aplicar: bool = False,
    conta_dono: str = "",
) -> dict[str, Any]:
    itens = carregar_candidatos(caminho, conta_dono=conta_dono)
    if not aplicar:
        conn = db.connect(db.DB_PATH)
        try:
            clientes_mod.garantir_schema(conn)
            atualizados = 0
            novos = 0
            ambiguos = 0
            protegidos = 0
            for item in itens:
                ig = ponte_muse.normalizar_instagram(item.get("instagram"))
                whats = ponte_muse.normalizar_whats(item.get("whats"))
                nome = str(item.get("nome") or "").strip()
                ex = ponte_muse._procurar_existente(conn, ig, whats, nome=nome)
                if ex is not None:
                    atualizados += 1
                    sit = ponte_muse._SITUACAO_ALIASES.get(
                        str(item.get("status") or item.get("situacao") or "").strip(),
                        str(item.get("status") or item.get("situacao") or "").strip(),
                    )
                    if ex.situacao_valida in ponte_muse._SITUACOES_PROTEGIDAS and sit in (
                        "nao_contatado",
                        "aguardando",
                    ):
                        protegidos += 1
                else:
                    novos += 1
                    if ponte_muse._buscar_candidatos_ambiguos(conn, nome):
                        ambiguos += 1
        finally:
            conn.close()
        return {
            "ok": True,
            "modo": "simulacao",
            "total_lido": len(itens),
            "atualizariam": atualizados,
            "criariam_novos": novos,
            "protegidos_contra_regressao": protegidos,
            "possiveis_ambiguos": ambiguos,
        }

    criados = 0
    atualizados = 0
    ambiguos_lista: list[dict[str, Any]] = []
    erros: list[dict[str, Any]] = []
    for idx, item in enumerate(itens):
        try:
            r = ponte_muse.lead_upsert(item)
            if r["acao"] == "criado":
                criados += 1
            else:
                atualizados += 1
            if r.get("candidatos_ambiguos"):
                ambiguos_lista.append(
                    {
                        "cliente_id": r["cliente"]["id"],
                        "nome": r["cliente"]["nome"],
                        "candidatos": r["candidatos_ambiguos"],
                    }
                )
        except ValueError as exc:
            erros.append({"indice": idx, "error": str(exc)})
    return {
        "ok": len(erros) == 0,
        "modo": "aplicado",
        "total_lido": len(itens),
        "criados": criados,
        "atualizados": atualizados,
        "revisar_ambiguos": ambiguos_lista,
        "erros": erros,
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Importador offline de JSON do Instagram")
    parser.add_argument("caminho", type=Path, help="Arquivo conta-*.json ou pasta messages/inbox do Takeout")
    parser.add_argument("--aplicar", action="store_true", help="Grava de fato no atendimento.db (padrao: simulacao)")
    parser.add_argument("--conta", default="", help="Nome exato da conta propria no Takeout Meta")
    args = parser.parse_args(argv)
    res = executar_importacao(args.caminho, aplicar=args.aplicar, conta_dono=args.conta)
    print(json.dumps(res, ensure_ascii=False, indent=2))
    return 0 if res.get("ok") else 1


if __name__ == "__main__":
    raise SystemExit(main())
