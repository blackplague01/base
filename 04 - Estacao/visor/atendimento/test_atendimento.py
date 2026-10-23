"""Teste standalone do pacote de atendimento.

Corre com um banco temporario: `DB_PATH` e `CSV_PATH` sao apontados para uma
pasta descartavel antes de qualquer chamada. Nada aqui toca no
`atendimento.db` real.

    C:\\Python314\\python.exe test_atendimento.py
"""

from __future__ import annotations

import sqlite3
import sys
import tempfile
from datetime import date, datetime, timedelta
from pathlib import Path
from urllib.parse import quote

if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
    from atendimento import api, clientes, db
else:
    from . import api, clientes, db

VERIFICACOES = 0

COLUNAS = {
    "clientes": (
        "id", "nome", "categoria", "situacao", "instagram", "whats",
        "ultima_tatuagem", "ideia", "observacao", "valor_total", "valor_pago",
        "criado_em", "proxima_acao", "proxima_acao_em", "consentimento",
        "consentimento_em", "atualizado_em",
    ),
    "interacoes": (
        "id", "cliente_id", "quando", "canal", "direcao", "tipo", "texto",
        "situacao_antes", "situacao_depois",
    ),
    "sessoes": (
        "id", "cliente_id", "dia", "ordem", "hora", "duracao_min",
        "valor_total", "valor_sinal", "status", "descricao", "criado_em",
    ),
    "meta": ("key", "value"),
}


def ok(condicao, mensagem: str) -> None:
    global VERIFICACOES
    if not condicao:
        raise AssertionError(mensagem)
    VERIFICACOES += 1


def espera_erro(funcao, mensagem: str) -> None:
    try:
        funcao()
    except ValueError:
        ok(True, mensagem)
        return
    raise AssertionError(mensagem)


def testar_migracao_de_colunas(pasta: Path) -> None:
    """Um banco no esquema antigo ganha as colunas novas ao conectar."""
    antigo = pasta / "antigo.db"
    conn = sqlite3.connect(antigo)
    conn.executescript(
        "CREATE TABLE clientes ("
        " id INTEGER PRIMARY KEY AUTOINCREMENT,"
        " nome TEXT NOT NULL,"
        " categoria TEXT NOT NULL,"
        " instagram TEXT NOT NULL DEFAULT '',"
        " whats TEXT NOT NULL DEFAULT '',"
        " ultima_tatuagem TEXT NOT NULL DEFAULT '',"
        " ideia TEXT NOT NULL DEFAULT '',"
        " observacao TEXT NOT NULL DEFAULT '',"
        " criado_em TEXT NOT NULL DEFAULT ''"
        ");"
    )
    conn.commit()
    conn.close()

    conn = db.connect(antigo)
    try:
        atuais = {linha["name"] for linha in conn.execute("PRAGMA table_info(clientes)")}
        ok(set(COLUNAS["clientes"]) <= atuais, "migracao nao criou as colunas novas")
    finally:
        conn.close()


def testar_dinheiro() -> None:
    """Valores livres: milhar, decimal e parcelamento viram numero certo."""
    casos = (
        ("700", 700.0),
        ("R$ 1.200", 1200.0),
        ("700,50", 700.5),
        ("1.200,50", 1200.5),
        ("700.50", 700.5),
        ("2x350", 700.0),
        ("3 x 350,00", 1050.0),
    )
    for texto, esperado in casos:
        ok(
            clientes.valor_numerico(texto) == esperado,
            f"valor errado para {texto!r}",
        )
    ok(clientes.valor_numerico("a combinar") is None, "texto sem numero")


def testar_schema() -> None:
    conn = db.connect(db.DB_PATH)
    try:
        tabelas = {
            linha["name"]
            for linha in conn.execute("SELECT name FROM sqlite_master WHERE type = 'table'")
        }
        ok(set(COLUNAS) <= tabelas, "faltam tabelas no schema")
        for tabela, esperadas in COLUNAS.items():
            atuais = {
                linha["name"] for linha in conn.execute(f"PRAGMA table_info({tabela})")
            }
            ok(set(esperadas) <= atuais, f"faltam colunas em {tabela}")
    finally:
        conn.close()


def testar_cliente_e_timeline() -> int:
    criado = api.cliente_add(
        {
            "nome": "Ana Teste",
            "categoria": "novos_leads",
            "instagram": "@ana.teste",
            "whats": "(11) 99999-8888",
            "ideia": "flor pequena",
        }
    )
    cliente_id = criado["cliente"]["id"]
    ok(cliente_id > 0, "cliente sem id")
    ok(criado["cliente"]["situacao"] == "nao_contatado", "situacao inicial errada")
    ok(bool(criado["cliente"]["mensagem"]), "mensagem da categoria vazia")

    lista = api.clientes()
    ok(any(c["id"] == cliente_id for c in lista["clientes"]), "cliente nao apareceu na lista")
    ok(lista["abertos"] >= 1, "contagem de abertos nao subiu")
    ok(lista["contagens"]["novos_leads"] >= 1, "contagem por categoria errada")

    atualizado = api.cliente_update({"id": cliente_id, "situacao": "respondeu"})
    ok(atualizado["cliente"]["situacao"] == "respondeu", "situacao nao mudou")

    timeline = api.cliente_interacoes(cliente_id)["interacoes"]
    mudancas = [i for i in timeline if i["tipo"] == "mudanca"]
    ok(len(mudancas) == 1, "mudanca de situacao nao gerou uma interacao")
    ok(mudancas[0]["situacao_antes"] == "nao_contatado", "situacao_antes errada")
    ok(mudancas[0]["situacao_depois"] == "respondeu", "situacao_depois errada")

    item = api.cliente_interacao(
        {
            "cliente_id": cliente_id,
            "tipo": "nota",
            "canal": "presencial",
            "direcao": "chegou",
            "texto": "preferiu flor pequena",
        }
    )
    ok(item["interacao"]["tipo"] == "nota", "interacao nao gravada")
    timeline = api.cliente_interacoes(cliente_id)["interacoes"]
    ok(any(i["tipo"] == "nota" for i in timeline), "nota sumiu da timeline")

    return cliente_id


def testar_agenda(cliente_id: int) -> int:
    dia = date.today().isoformat()
    criada = api.sessao_add(
        {
            "cliente_id": cliente_id,
            "dia": dia,
            "hora": "10h",
            "duracao_min": 120,
            "valor_total": "R$ 800",
            "valor_sinal": "R$ 400",
            "status": "planejada",
        }
    )
    sessao_id = criada["sessao"]["id"]
    ok(criada["sessao"]["dia"] == dia, "sessao criada noutro dia")

    visao_dia = api.agenda({"dia": [dia]})
    ok(visao_dia["dia"]["total"] == 1, "visao do dia nao tem a sessao")
    ok(visao_dia["dia"]["minutos"] == 120, "soma de minutos errada")
    ok("a_agendar" in visao_dia and "retoques" in visao_dia, "tray/retoques ausentes")

    visao_semana = api.agenda({"de": [dia]})
    ok(len(visao_semana["semana"]["dias"]) == 7, "semana nao tem 7 dias")

    hoje = date.today()
    visao_mes = api.agenda({"ano": [str(hoje.year)], "mes": [str(hoje.month)]})
    ok(visao_mes["mes"]["mes"] == hoje.month, "visao do mes errada")
    ok(len(visao_mes["mes"]["dias"]) >= 28, "grade do mes incompleta")

    alterada = api.sessao_update({"id": sessao_id, "duracao_min": 180})
    ok(alterada["sessao"]["duracao_min"] == 180, "sessao nao atualizou")

    return sessao_id


def testar_mensagem() -> int:
    criado = api.cliente_add(
        {
            "nome": "Bruno Teste",
            "categoria": "perguntaram_e_nao_agendaram",
            "whats": "+55 (11) 98888-7777",
            "instagram": "@bruno.teste",
            "ideia": "dragão",
        }
    )
    cliente_id = criado["cliente"]["id"]

    resposta = api.mensagem({"cliente_id": cliente_id, "canal": "whatsapp"})
    ok(resposta["ok"], "mensagem nao devolveu ok")
    ok(bool(resposta["texto"]), "texto da mensagem vazio")
    ok(
        resposta["url"].startswith("https://wa.me/5511988887777?text="),
        "link do WhatsApp sem os digitos certos",
    )
    ok(
        quote(resposta["texto"], safe="") in resposta["url"],
        "texto nao foi percent-encoded no link",
    )
    ok(resposta["cliente"]["situacao"] == "aguardando", "nao passou a aguardando")
    ok(resposta["cliente"]["proxima_acao"] == "mensagem", "proxima acao nao marcada")
    ok(bool(resposta["cliente"]["proxima_acao_em"]), "data da proxima acao vazia")

    quando = datetime.fromisoformat(
        resposta["cliente"]["proxima_acao_em"].replace("Z", "+00:00")
    )
    esperado = db.utcnow() + timedelta(days=3)
    ok(abs((quando - esperado).total_seconds()) < 120, "proxima acao nao e hoje+3")

    timeline = api.cliente_interacoes(cliente_id)["interacoes"]
    ok(
        any(
            i["tipo"] == "mensagem" and i["canal"] == "whatsapp" and i["direcao"] == "saiu"
            for i in timeline
        ),
        "interacao da mensagem nao foi registada",
    )
    ok(
        any(
            i["tipo"] == "mudanca"
            and i["situacao_antes"] == "nao_contatado"
            and i["situacao_depois"] == "aguardando"
            for i in timeline
        ),
        "mensagem nao gerou a linha mudanca",
    )

    instagram = api.mensagem({"cliente_id": cliente_id, "canal": "instagram"})
    ok(instagram["url"] == "https://instagram.com/bruno.teste", "link do perfil errado")

    espera_erro(
        lambda: api.mensagem({"cliente_id": cliente_id, "canal": "email"}),
        "canal invalido deveria falhar",
    )
    return cliente_id


def testar_status() -> None:
    dados = api.status()
    ok(dados["disponivel"] is True, "status indisponivel")
    ok(dados["versao"] == "1.0.0", "versao errada")
    for chave in (
        "abertos", "vencidos", "sessoes_hoje", "a_agendar", "retoques",
        "horas_por_dia",
    ):
        ok(chave in dados, f"status sem {chave}")


def testar_cascata(cliente_id: int, sessao_id: int) -> None:
    conn = db.connect(db.DB_PATH)
    try:
        antes_interacoes = conn.execute(
            "SELECT COUNT(*) AS n FROM interacoes WHERE cliente_id = ?", (cliente_id,)
        ).fetchone()["n"]
        antes_sessoes = conn.execute(
            "SELECT COUNT(*) AS n FROM sessoes WHERE cliente_id = ?", (cliente_id,)
        ).fetchone()["n"]
    finally:
        conn.close()
    ok(antes_interacoes > 0, "cliente sem interacoes para testar cascata")
    ok(antes_sessoes > 0, "cliente sem sessoes para testar cascata")

    api.cliente_delete({"id": cliente_id})

    conn = db.connect(db.DB_PATH)
    try:
        depois_interacoes = conn.execute(
            "SELECT COUNT(*) AS n FROM interacoes WHERE cliente_id = ?", (cliente_id,)
        ).fetchone()["n"]
        depois_sessoes = conn.execute(
            "SELECT COUNT(*) AS n FROM sessoes WHERE cliente_id = ?", (cliente_id,)
        ).fetchone()["n"]
        existe = conn.execute(
            "SELECT COUNT(*) AS n FROM clientes WHERE id = ?", (cliente_id,)
        ).fetchone()["n"]
    finally:
        conn.close()

    ok(depois_interacoes == 0, "interacoes ficaram apos apagar o cliente")
    ok(depois_sessoes == 0, "sessoes ficaram apos apagar o cliente")
    ok(existe == 0, "cliente nao foi apagado")
    espera_erro(
        lambda: api.sessao_update({"id": sessao_id, "status": "feita"}),
        "sessao apagada ainda pode ser atualizada",
    )


def main() -> int:
    with tempfile.TemporaryDirectory(prefix="atendimento-") as temporaria:
        pasta = Path(temporaria)
        db.DB_PATH = pasta / "atendimento.db"
        clientes.CSV_PATH = pasta / "clientes.csv"

        testar_migracao_de_colunas(pasta)
        testar_dinheiro()
        testar_schema()
        cliente_id = testar_cliente_e_timeline()
        sessao_id = testar_agenda(cliente_id)
        testar_mensagem()
        testar_status()
        testar_cascata(cliente_id, sessao_id)

    print(f"OK ({VERIFICACOES} verificacoes)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
