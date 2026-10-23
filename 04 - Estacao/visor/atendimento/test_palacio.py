"""Teste standalone da agenda do Palacio (SQLite + importacao Markdown)."""

from __future__ import annotations

import sys
import tempfile
from datetime import date, timedelta
from pathlib import Path

if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
    from atendimento import db, palacio
else:
    from . import db, palacio

VERIFICACOES = 0


def ok(condicao, mensagem: str) -> None:
    global VERIFICACOES
    if not condicao:
        raise AssertionError(mensagem)
    VERIFICACOES += 1


def nota_md(dia: str) -> str:
    return f"""# Dia {dia}

data:: {dia}

## Tarefas

- [x] **Teste de conclusao** (tipo:: estudo) (prioridade:: baixa)
- [ ] **Concluir este teste** (tipo:: estudo) (materia:: agenda) (prioridade:: alta)

## Obrigacoes (Raven avisa)

- [ ] **Teste da agenda** (tipo:: obrigacao) (hora:: 10:00) (aviso:: 09:30)

## Conclusoes

* aprendi a importar
* (nada registrado neste dia ainda)
"""


def main() -> int:
    hoje = date.today()
    dia = hoje.isoformat()
    ontem = (hoje - timedelta(days=1)).isoformat()
    amanha = (hoje + timedelta(days=1)).isoformat()
    primeiro = hoje.replace(day=1).isoformat()
    proximo_mes = date(hoje.year + hoje.month // 12, hoje.month % 12 + 1, 1)
    ultimo = (proximo_mes - timedelta(days=1)).isoformat()

    with tempfile.TemporaryDirectory() as pasta:
        base = Path(pasta)
        db_path = base / "atendimento.db"
        conn = db.connect(db_path)
        try:
            nota = base / f"dia_{dia}.md"
            nota.write_text(nota_md(dia), encoding="utf-8")

            r = palacio.importar_nota(conn, nota)
            ok(r["itens"] == 3, "importou tres itens")
            resumo = palacio.resumo_dia(conn, dia)
            ok(resumo["contagens"]["tarefas"] == 2, "duas tarefas")
            ok(resumo["contagens"]["obrigacoes"] == 1, "uma obrigacao")
            ok(resumo["contagens"]["feitas"] == 1, "uma feita")
            ok(resumo["conclusoes"] == ["aprendi a importar"], "conclusoes importadas")
            ok(nota.exists(), "nota markdown preservada")

            r2 = palacio.importar_nota(conn, nota)
            ok(r2["ja_existia"] and r2["itens"] == 0, "reimportacao ignorada")

            novo = palacio.adicionar(
                conn,
                {
                    "dia": dia,
                    "tipo": "tarefa",
                    "texto": "manual",
                    "prioridade": "media",
                    "observacao": "uma nota qualquer",
                    "prazo": dia,
                },
            )
            ok(novo["origem"] == "manual", "item manual")
            ok(novo["observacao"] == "uma nota qualquer", "observacao gravada")
            ok(novo["vence_hoje"], "prazo de hoje")

            vencido = palacio.adicionar(
                conn,
                {
                    "dia": dia,
                    "tipo": "tarefa",
                    "texto": "atrasada",
                    "prazo": ontem,
                },
            )
            ok(vencido["atrasado"] and vencido["dias_atraso"] == 1, "atraso calculado")
            ok(
                any(i["id"] == vencido["id"] for i in palacio.atrasados(conn, dia)),
                "atrasada listada",
            )

            editado = palacio.atualizar(
                conn,
                vencido["id"],
                {"texto": "adiada", "prazo": amanha},
            )
            ok(editado["texto"] == "adiada" and not editado["atrasado"], "editar prazo")
            ok(
                any(i["id"] == novo["id"] for i in palacio.vencem_hoje(conn, dia)),
                "vence hoje listada",
            )

            feito = palacio.marcar_feito(conn, novo["id"])
            ok(feito["feito"] and feito["status"] == "feito", "marcar feito")

            fechado = palacio.fechar_dia(conn, dia, ["fim do dia"])
            ok(fechado["fechado"], "dia fechado")
            ok(len(palacio.arquivo(conn)) == 1, "arquivo com um dia")

            periodo = palacio.resumo_periodo(conn, primeiro, ultimo)
            ok(len(periodo) == 1 and periodo[0]["dia"] == dia, "periodo")

            reaberto = palacio.reabrir_dia(conn, dia)
            ok(not reaberto["fechado"], "reabrir dia")
        finally:
            conn.close()

    print(f"OK ({VERIFICACOES} verificacoes)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
