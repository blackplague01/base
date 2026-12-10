"""Teste standalone da agenda do Palacio (SQLite + importacao Markdown)."""

from __future__ import annotations

import sys
import tempfile
from datetime import date, timedelta
from pathlib import Path

if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
    from atendimento import db, palacio, passes
else:
    from . import db, palacio, passes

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


def testar_passes(conn, dia: str) -> None:
    """Jogo do passe (desenho aprovado §2): tabela, deteccao, pontos derivados."""
    # Schema: a tabela e as colunas novas existem num banco fresco.
    tabelas = {
        r["name"]
        for r in conn.execute("SELECT name FROM sqlite_master WHERE type = 'table'")
    }
    ok("tarefa_passes" in tabelas, "tarefa_passes nao criada no schema")
    cols = {
        r["name"] for r in conn.execute("PRAGMA table_info(palacio_itens)")
    }
    ok("pontos_base" in cols and "dono_vez" in cols, "pontos_base/dono_vez em falta")

    # Valor do passe: proposta 0.25 por omissao; configuravel em meta.
    ok(passes.valor_passe(conn) == 0.25, "valor do passe por omissao devia ser 0.25")
    db.set_meta(conn, "passe_valor", "0.5")
    ok(passes.valor_passe(conn) == 0.5, "meta.passe_valor devia mandar")
    db.set_meta(conn, "passe_valor", "0.25")

    # Tarefa com base 4 e dono inicial (atribuicao inicial nao e' passe).
    tarefa = palacio.adicionar(
        conn,
        {"dia": dia, "tipo": "tarefa", "texto": "tarefa do passe", "pontos_base": 4, "dono_vez": "Mercurio"},
    )
    ok(tarefa["pontos_base"] == 4.0 and tarefa["dono_vez"] == "Mercurio", "base/dono na criacao")
    ok(tarefa["pontos_total"] == 4.0 and tarefa["passes"] == [], "pontos_total inicial = base")
    ok(passes.passes_da_tarefa(conn, tarefa["id"]) == [], "atribuicao inicial nao e' passe")

    # eh_passe: so conta com os 4 sinais; observado/informativo nunca conta.
    base_chamado = {
        "id": "msg_teste_1", "de": "Mercurio", "para": "Raven",
        "em_resposta_a": "chm_origem", "acao_requerida": "Aplicar local",
        "palacio_id": tarefa["id"], "quando": db.iso(),
    }
    ok(passes.eh_passe(base_chamado), "chamado com os 4 sinais devia ser passe")
    ok(not passes.eh_passe({**base_chamado, "acao_requerida": ""}), "sem acao pedida nao e' passe")
    ok(not passes.eh_passe({**base_chamado, "em_resposta_a": ""}), "sem em_resposta_a nao e' passe")
    ok(not passes.eh_passe({**base_chamado, "palacio_id": None}), "sem palacio_id nao e' passe")
    ok(not passes.eh_passe({**base_chamado, "para": "Mercurio"}), "passe para si proprio nao conta")
    ok(not passes.eh_passe({"mensagem": "observado"}), "observado nunca e' passe")

    # Sinal (i): registar o passe move a vez e soma os pontos.
    passe = passes.detectar_e_registrar_passe(conn, base_chamado)
    ok(passe is not None and passe["pontos"] == 0.25, "passe registado com 0.25")
    ok(passe["tarefa_id"] == tarefa["id"] and passe["de"] == "Mercurio", "passe na tarefa certa")
    ok(passes.pontos_total(conn, tarefa["id"]) == 4.25, "pontos_total = base + passes")
    item = palacio.atualizar(conn, tarefa["id"], {"texto": "tarefa do passe"})
    ok(item["dono_vez"] == "Raven", "a vez passou para a Raven")
    ok(item["pontos_total"] == 4.25 and len(item["passes"]) == 1, "payload com pontos e historico")

    # Idempotencia: o mesmo chamado nao gera dois passes.
    repetido = passes.detectar_e_registrar_passe(conn, base_chamado)
    ok(repetido is None, "mesmo chamado nao devia gerar segundo passe")
    ok(passes.pontos_total(conn, tarefa["id"]) == 4.25, "pontos sem duplicar")

    # Sinal (ii): mudar o dono da vez regista o passe; atribuicao inicial nao.
    segunda = palacio.adicionar(
        conn, {"dia": dia, "tipo": "tarefa", "texto": "segunda tarefa", "dono_vez": "Raven"}
    )
    ok(passes.passes_da_tarefa(conn, segunda["id"]) == [], "atribuicao inicial nao e' passe")
    passe2 = passes.mudar_dono_vez(conn, segunda["id"], "Marcus")
    ok(passe2 is not None and passe2["de"] == "Raven" and passe2["para"] == "Marcus", "mudanca de dono regista passe")
    ok(passes.mudar_dono_vez(conn, segunda["id"], "Marcus") is None, "mesmo dono nao e' passe")
    ok(passes.mudar_dono_vez(conn, segunda["id"], "Ninguem") is None, "dono invalido nao muda a vez")

    # Cascata: apagar a tarefa apaga o historico de passes.
    ok(palacio.remover(conn, segunda["id"]), "remover tarefa")
    ok(passes.passes_da_tarefa(conn, segunda["id"]) == [], "passes apagados com a tarefa")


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

            testar_passes(conn, dia)
        finally:
            conn.close()

    print(f"OK ({VERIFICACOES} verificacoes)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
