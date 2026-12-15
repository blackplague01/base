"""Testes unitários de goblin_vigilia (chamados abertos/reabertos, sino auto-limpante, tarefas Na tocaia)."""

from __future__ import annotations

import json
import sqlite3
from datetime import datetime, timedelta, timezone
from pathlib import Path

from atendimento import goblin_vigilia


def test_listar_chamados_abertos_inclui_reabertos_e_antigos(tmp_path: Path) -> None:
    p = tmp_path / "canal.json"
    p.write_text(
        json.dumps(
            {
                "mensagens": [
                    {
                        "id": "msg_old_1",
                        "quando": "2026-12-10T10:00:00+00:00",
                        "de": "Raven",
                        "para": "Marcus",
                        "assunto": "Plano fevereiro sem palavra palacio",
                        "resolvido": False,
                    },
                    {
                        "id": "msg_fechado_raiz",
                        "quando": "2026-12-14T21:00:00+00:00",
                        "de": "Mercurio",
                        "para": "Raven",
                        "assunto": "Mensagem ao Andre",
                        "resolvido": True,
                    },
                    {
                        "id": "msg_reaberto",
                        "em_resposta_a": "msg_fechado_raiz",
                        "quando": "2026-12-15T14:18:00+00:00",
                        "de": "Mercurio",
                        "para": "Marcus",
                        "assunto": "Reaberto: Gustavo respondeu",
                        "resolvido": False,
                    },
                ]
            }
        ),
        encoding="utf-8",
    )
    total, lista, n = goblin_vigilia.listar_chamados_abertos(p)
    assert total == 3
    assert n == 2
    assert lista is not None
    ids = {x["id"] for x in lista}
    assert "msg_old_1" in ids
    assert "msg_reaberto" in ids
    reab = next(x for x in lista if x["id"] == "msg_reaberto")
    assert reab["reaberto"] is True
    assert reab["para"] == "Marcus"


def test_reconciliar_invocacoes_sino_baixa_resolvidos_e_expiradas(tmp_path: Path) -> None:
    agora = datetime.now(timezone.utc)
    antiga = (agora - timedelta(hours=10)).isoformat(timespec="seconds")
    recente = (agora - timedelta(minutes=10)).isoformat(timespec="seconds")

    canal = tmp_path / "canal.json"
    canal.write_text(
        json.dumps(
            {
                "mensagens": [
                    {"id": "msg_1", "quando": antiga, "de": "Mercurio", "para": "Raven", "resolvido": True},
                    {"id": "msg_2", "quando": recente, "de": "Mercurio", "para": "Raven", "resolvido": False},
                ]
            }
        ),
        encoding="utf-8",
    )
    inv = tmp_path / "inv.json"
    inv.write_text(
        json.dumps(
            {
                "invocacoes": [
                    {"id": "i1", "quando": antiga, "origem": "chamado", "fio_id": "msg_1", "citado": "Raven", "estado": "pendente"},
                    {"id": "i2", "quando": antiga, "origem": "patch-aplicado", "fio_id": "patch_1", "citado": "Raven", "estado": "pendente"},
                    {"id": "i3", "quando": recente, "origem": "chamado", "fio_id": "msg_2", "citado": "Raven", "estado": "pendente"},
                ]
            }
        ),
        encoding="utf-8",
    )
    res = goblin_vigilia.reconciliar_invocacoes_sino(inv, canal)
    assert res["baixadas"] == 2
    assert res["pendentes"] == 1


def test_rastrear_tarefas_acompanhadas_detecta_feita_e_adiada() -> None:
    conn = sqlite3.connect(":memory:")
    conn.row_factory = sqlite3.Row
    conn.execute(
        "CREATE TABLE palacio_itens (id INTEGER PRIMARY KEY, dia TEXT, texto TEXT, status TEXT, feito INTEGER, prioridade TEXT)"
    )
    conn.execute(
        "INSERT INTO palacio_itens VALUES (10, '2026-12-16', 'Fechar agenda', 'aberto', 0, 'alta')"
    )
    conn.execute(
        "INSERT INTO palacio_itens VALUES (11, '2026-12-15', 'Revisar artes', 'feito', 1, 'media')"
    )
    prev = {
        "10": {"id": 10, "titulo": "Fechar agenda", "estado": "aberta", "dia": "2026-12-15"},
        "11": {"id": 11, "titulo": "Revisar artes", "estado": "aberta", "dia": "2026-12-15"},
    }
    novo, muds = goblin_vigilia.rastrear_tarefas_acompanhadas(conn, prev)
    assert novo["10"]["dia"] == "2026-12-16"
    assert novo["11"]["estado"] == "feita"
    assert any("adiada 15/12 -> 16/12" in m for m in muds)
    assert any("aberta -> feita" in m for m in muds)
