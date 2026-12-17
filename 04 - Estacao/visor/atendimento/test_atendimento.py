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
    from atendimento import api, clientes, db, interacoes
else:
    from . import api, clientes, db, interacoes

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
        "situacao_antes", "situacao_depois", "classificacao",
    ),
    "sessoes": (
        "id", "cliente_id", "dia", "ordem", "hora", "duracao_min",
        "valor_total", "valor_sinal", "status", "descricao", "criado_em",
    ),
    "meta": ("key", "value"),
    "tarefa_passes": (
        "id", "tarefa_id", "chamado_id", "de", "para", "quando", "pontos",
    ),
    "palacio_itens": ("pontos_base", "dono_vez"),
    "cliente_publicacoes": (
        "id", "cliente_id", "palacio_id", "papel", "estado", "criado_em",
    ),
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


def _criar_cliente_bloco(nome: str, situacao: str) -> int:
    criado = api.cliente_add({"nome": nome, "categoria": "novos_leads"})
    cid = criado["cliente"]["id"]
    if situacao != "nao_contatado":
        api.cliente_update({"id": cid, "situacao": situacao})
    return cid


def testar_blocos_e_regras() -> None:
    """Os 8 blocos (§5) como vistas + as regras de estado (§6) com as travas."""
    from atendimento import blocos, palacio, publicacoes

    # Clientes em varias situacoes para os blocos de situacao.
    c_aguard = _criar_cliente_bloco("Bloco Aguard", "aguardando")
    c_mostrei = _criar_cliente_bloco("Bloco Mostrei", "mostrei")
    c_resp = _criar_cliente_bloco("Bloco Resp", "respondeu")
    c_comb = _criar_cliente_bloco("Bloco Comb", "combinado")
    c_tat = _criar_cliente_bloco("Bloco Tat", "tatuei")
    c_grana = _criar_cliente_bloco("Bloco Grana", "sem_grana")
    c_fora = _criar_cliente_bloco("Bloco Fora", "perdido")

    resumo = api.blocos({})
    ok(resumo["ok"] is True and len(resumo["blocos"]) == 8, "resumo devia ter 8 blocos")
    totais = resumo["totais"]
    ok(totais["aguardando_resposta"] >= 2, "aguardando devia ter os 2")
    ok(totais["responderam"] >= 1, "responderam devia ter 1")
    ok(totais["em_andamento"] >= 1, "em andamento devia ter 1")
    ok(totais["tatuaram"] >= 1, "tatuaram devia ter 1")
    ok(totais["sem_grana"] >= 1, "sem grana devia ter 1")
    ok(totais["fora"] >= 1, "fora devia ter 1")

    aguard = api.blocos({"bloco": "aguardando_resposta"})
    ok(
        any(c["id"] == c_aguard for c in aguard["clientes"])
        and any(c["id"] == c_mostrei for c in aguard["clientes"]),
        "aguardando devia trazer aguardando + mostrei",
    )
    try:
        api.blocos({"bloco": "nao_existe"})
        ok(False, "bloco invalido devia levantar ValueError")
    except ValueError:
        ok(True, "bloco invalido levanta ValueError")

    # Blocos de publicacao: ligar agendada e publicar o #ID.
    conn = db.connect(db.DB_PATH)
    try:
        pub = palacio.adicionar(
            conn,
            {"dia": "2026-12-09", "tipo": "publicacao", "texto": "Post bloco",
             "estado_post": "agendado"},
        )
        publicacoes.ligar(conn, c_resp, pub["id"], papel="projeto")
    finally:
        conn.close()
    agendada = api.blocos({"bloco": "publicacao_agendada"})
    ok(any(c["id"] == c_resp for c in agendada["clientes"]), "publicacao agendada devia trazer o cliente")
    conn = db.connect(db.DB_PATH)
    try:
        palacio.atualizar(conn, pub["id"], {"estado_post": "publicado"})
    finally:
        conn.close()
    publicada = api.blocos({"bloco": "projeto_publicado"})
    ok(any(c["id"] == c_resp for c in publicada["clientes"]), "projeto publicado devia trazer o cliente")

    # Regras §6: resposta classificada muda o estado; reacao nao muda.
    conn = db.connect(db.DB_PATH)
    try:
        from atendimento import clientes as clientes_mod

        ok(
            clientes_mod.aplicar_classificacao(conn, c_aguard, "interessado") == "respondeu",
            "aguardando + interessado devia ir para respondeu",
        )
        ok(
            clientes_mod.aplicar_classificacao(conn, c_mostrei, "duvida") == "respondeu",
            "mostrei + duvida devia ir para respondeu",
        )
        ok(
            clientes_mod.aplicar_classificacao(conn, c_comb, "interessado") is None,
            "combinado + interessado nao devia regredir",
        )
        ok(
            clientes_mod.aplicar_classificacao(conn, c_resp, "reacao") is None,
            "reacao sozinha nao devia mudar o estado",
        )
        ok(
            clientes_mod.aplicar_classificacao(conn, c_resp, "") is None,
            "sem classificacao nao devia mudar o estado",
        )
        # sem_interesse / sem_grana valem de qualquer estado.
        ok(
            clientes_mod.aplicar_classificacao(conn, c_comb, "sem_grana") == "sem_grana",
            "combinado + sem_grana devia ir para sem_grana",
        )
        # O valor nunca muda por resposta: o cliente tinha valor fixo.
        api.cliente_update({"id": c_tat, "valor_total": "500"})
        antes = clientes_mod.pegar(conn, c_tat)
        clientes_mod.aplicar_classificacao(conn, c_tat, "sem_interesse")
        depois = clientes_mod.pegar(conn, c_tat)
        ok(
            antes.valor_total == depois.valor_total == "500",
            "valor_total nao devia mudar por resposta",
        )
        ok(depois.situacao_valida == "sem_interesse", "tatuei + sem_interesse devia ir para sem_interesse")
    finally:
        conn.close()

    # Via api: registar com classificacao devolve a situacao nova.
    c_api = _criar_cliente_bloco("Bloco Api", "aguardando")
    reg = api.cliente_interacao(
        {
            "cliente_id": c_api,
            "tipo": "mensagem",
            "canal": "instagram",
            "direcao": "chegou",
            "texto": "Quero!",
            "classificacao": "interessado",
        }
    )
    ok(reg.get("situacao_nova") == "respondeu", "api devia devolver situacao_nova=respondeu")
    resp = api.blocos({"bloco": "responderam"})
    alvo = [c for c in resp["clientes"] if c["id"] == c_api]
    ok(
        len(alvo) == 1 and alvo[0].get("ultima_classificacao") == "interessado",
        "responderam devia trazer a ultima_classificacao",
    )


def testar_classificacao(cliente_id: int) -> None:
    """Classificacao de respostas (desenho aprovado §4): enum fechado, so'
    para tipo='mensagem' e direcao='chegou'; '' = sem classificacao."""
    conn = db.connect(db.DB_PATH)
    try:
        # Registar ja' com classificacao (resposta que chegou).
        chegada = interacoes.registrar(
            conn,
            cliente_id,
            "mensagem",
            canal="instagram",
            direcao="chegou",
            texto="Gostei, tudo lindo!",
            classificacao="sem_interesse",
        )
        ok(chegada.classificacao == "sem_interesse", "registar com classificacao")
        ok(chegada.to_json()["classificacao"] == "sem_interesse", "classificacao no json")

        # Classificar uma que ja' existe.
        outra = interacoes.registrar(
            conn, cliente_id, "mensagem", canal="instagram", direcao="chegou",
            texto="Dahora esse Krampus hein",
        )
        ok(outra.classificacao == "", "sem classificacao fica ''")
        feita = interacoes.classificar(conn, outra.id, "interessado")
        ok(feita is not None and feita.classificacao == "interessado", "classificar existente")
        ok(interacoes.classificar(conn, 999999, "interessado") is None, "classificar inexistente devia dar None")

        # Travas: enum invalido, e classificacao fora de mensagem+chegou.
        try:
            interacoes.registrar(
                conn, cliente_id, "mensagem", canal="instagram", direcao="chegou",
                texto="x", classificacao="talvez",
            )
            ok(False, "classificacao invalida devia levantar ValueError")
        except ValueError:
            ok(True, "classificacao invalida levanta ValueError")
        try:
            interacoes.registrar(
                conn, cliente_id, "mensagem", canal="instagram", direcao="saiu",
                texto="x", classificacao="interessado",
            )
            ok(False, "classificar 'saiu' devia levantar ValueError")
        except ValueError:
            ok(True, "classificar 'saiu' levanta ValueError")
        try:
            interacoes.registrar(
                conn, cliente_id, "nota", canal="instagram", direcao="chegou",
                texto="x", classificacao="interessado",
            )
            ok(False, "classificar 'nota' devia levantar ValueError")
        except ValueError:
            ok(True, "classificar 'nota' levanta ValueError")
        nota = interacoes.registrar(
            conn, cliente_id, "nota", canal="instagram", direcao="chegou", texto="y",
        )
        try:
            interacoes.classificar(conn, nota.id, "interessado")
            ok(False, "classificar nota existente devia levantar ValueError")
        except ValueError:
            ok(True, "classificar nota existente levanta ValueError")

        # Via api: registar com classificacao e classificar depois.
        via_api = api.cliente_interacao(
            {
                "cliente_id": cliente_id,
                "tipo": "mensagem",
                "canal": "instagram",
                "direcao": "chegou",
                "texto": "Quero fechar!",
                "classificacao": "interessado",
            }
        )
        ok(
            via_api["interacao"]["classificacao"] == "interessado",
            "api regista com classificacao",
        )
        sem = api.cliente_interacao(
            {
                "cliente_id": cliente_id,
                "tipo": "mensagem",
                "canal": "instagram",
                "direcao": "chegou",
                "texto": "Vou pensar",
            }
        )
        ok(sem["interacao"]["classificacao"] == "", "api sem classificacao fica ''")
        feita_api = api.classificar_interacao(
            {"id": sem["interacao"]["id"], "classificacao": "duvida"}
        )
        ok(
            feita_api["interacao"]["classificacao"] == "duvida",
            "api classifica existente",
        )
        try:
            api.classificar_interacao({"id": sem["interacao"]["id"], "classificacao": "nao_sei"})
            ok(False, "api com classificacao invalida devia dar ValueError")
        except ValueError:
            ok(True, "api com classificacao invalida levanta ValueError")
    finally:
        conn.close()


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
        "horas_por_dia", "dms_hoje", "dms_pendentes", "teto_dms",
    ):
        ok(chave in dados, f"status sem {chave}")


def testar_dms_pendentes_e_contador() -> None:
    """Direcao "pendente" + contador diario de DMs do Instagram.

    Uma DM aprovada e bloqueada pelo limite diario (~29-30/dia) vira
    "pendente" com a data da nova tentativa; o contador de hoje so soma
    "saiu" do Instagram no dia atual (UTC) e o teto de planejamento e 25.
    """
    criado = api.cliente_add(
        {
            "nome": "Carla DM",
            "categoria": "novos_leads",
            "instagram": "@carla.dm",
            "ideia": "gato",
        }
    )
    cliente_id = criado["cliente"]["id"]
    base = api.status()
    ok(base["teto_dms"] == 25, "teto_dms deveria ser 25")

    agora = db.utcnow()
    ontem = agora - timedelta(days=1)
    amanha = agora + timedelta(days=1)
    # Minutos distintos: a checagem de duplicata por `quando` usa o minuto.
    t_chegou = agora + timedelta(minutes=1)
    t_whats = agora + timedelta(minutes=2)
    t_saiu2 = agora + timedelta(minutes=5)
    t_pend2 = amanha + timedelta(minutes=5)

    # 1 "saiu" hoje (Instagram) conta; 1 "saiu" ontem nao conta.
    api.cliente_interacao(
        {
            "cliente_id": cliente_id,
            "tipo": "mensagem",
            "canal": "instagram",
            "direcao": "saiu",
            "texto": "DM enviada hoje",
            "quando": agora.isoformat(timespec="seconds"),
        }
    )
    api.cliente_interacao(
        {
            "cliente_id": cliente_id,
            "tipo": "mensagem",
            "canal": "instagram",
            "direcao": "saiu",
            "texto": "DM enviada ontem",
            "quando": ontem.isoformat(timespec="seconds"),
        }
    )
    # "chegou" e WhatsApp nao contam no teto de envio.
    api.cliente_interacao(
        {
            "cliente_id": cliente_id,
            "tipo": "mensagem",
            "canal": "instagram",
            "direcao": "chegou",
            "texto": "resposta da cliente",
            "quando": t_chegou.isoformat(timespec="seconds"),
        }
    )
    api.cliente_interacao(
        {
            "cliente_id": cliente_id,
            "tipo": "mensagem",
            "canal": "whatsapp",
            "direcao": "saiu",
            "texto": "DM enviada hoje no WhatsApp",
            "quando": t_whats.isoformat(timespec="seconds"),
        }
    )
    depois = api.status()
    ok(depois["dms_hoje"] == base["dms_hoje"] + 1, "dms_hoje deveria contar so a DM de hoje")
    ok(
        depois["dms_pendentes"] == base["dms_pendentes"],
        "pendente nao deveria contar em dms_hoje",
    )

    # 1 "pendente" (DM aprovada, bloqueada pelo limite) conta como pendente.
    pendente = api.cliente_interacao(
        {
            "cliente_id": cliente_id,
            "tipo": "mensagem",
            "canal": "instagram",
            "direcao": "pendente",
            "texto": "Resposta aprovada, aguardando o limite",
            "quando": amanha.isoformat(timespec="seconds"),
        }
    )
    ok(pendente["interacao"]["direcao"] == "pendente", "direcao pendente nao foi gravada")
    final = api.status()
    ok(
        final["dms_pendentes"] == base["dms_pendentes"] + 1,
        "dms_pendentes deveria contar a pendente",
    )
    ok(final["dms_hoje"] == depois["dms_hoje"], "pendente nao deveria contar em dms_hoje")

    # Um registo com outro formato de fuso ('Z') conta pelo INSTANTE, nao pelo
    # texto: a janela do dia e comparada com datetime(quando).
    conn = db.connect(db.DB_PATH)
    try:
        cur = conn.execute(
            "INSERT INTO interacoes (cliente_id, quando, canal, direcao, tipo, texto)"
            " VALUES (?, ?, 'instagram', 'saiu', 'mensagem', 'DM com fuso Z')",
            (cliente_id, agora.strftime("%Y-%m-%dT%H:%M:%SZ")),
        )
        linha_z = cur.lastrowid
        conn.commit()
    finally:
        conn.close()
    com_z = api.status()
    ok(
        com_z["dms_hoje"] == final["dms_hoje"] + 1,
        "a DM gravada com 'Z' deveria contar pelo instante",
    )
    # Limpa a linha crua para nao inflar as contagens seguintes do mesmo teste.
    conn = db.connect(db.DB_PATH)
    try:
        conn.execute("DELETE FROM interacoes WHERE id = ?", (linha_z,))
        conn.commit()
    finally:
        conn.close()

    # Envio pelo conector externo: a atualizacao da ficha com dm_enviada grava
    # a interacao mensagem/saiu que o contador canonico le.
    _antes_flag = api.status()["dms_hoje"]
    api.cliente_update(
        {"id": cliente_id, "situacao": "aguardando", "dm_enviada": True, "dm_texto": "DM via conector externo"}
    )
    ok(
        api.status()["dms_hoje"] == _antes_flag + 1,
        "dm_enviada na atualizacao deveria contar em dms_hoje",
    )

    # A duplicata vale por direcao: o mesmo texto como "saiu" e como
    # "pendente" sao dois registros; o mesmo texto e direcao, um so.
    r1 = api.cliente_interacao(
        {
            "cliente_id": cliente_id,
            "tipo": "mensagem",
            "canal": "instagram",
            "direcao": "saiu",
            "texto": "Texto igual, direcoes diferentes",
            "quando": t_saiu2.isoformat(timespec="seconds"),
            "idempotente": True,
        }
    )
    r2 = api.cliente_interacao(
        {
            "cliente_id": cliente_id,
            "tipo": "mensagem",
            "canal": "instagram",
            "direcao": "pendente",
            "texto": "Texto igual, direcoes diferentes",
            "quando": t_pend2.isoformat(timespec="seconds"),
            "idempotente": True,
        }
    )
    ok(
        r2["interacao"]["id"] != r1["interacao"]["id"],
        "pendente com o mesmo texto da enviada deveria criar outro registro",
    )
    r3 = api.cliente_interacao(
        {
            "cliente_id": cliente_id,
            "tipo": "mensagem",
            "canal": "instagram",
            "direcao": "pendente",
            "texto": "Texto igual, direcoes diferentes",
            "quando": t_pend2.isoformat(timespec="seconds"),
            "idempotente": True,
        }
    )
    ok(
        r3["interacao"]["id"] == r2["interacao"]["id"],
        "mesmo texto e direcao deveria deduplicar (idempotente)",
    )
    fechamento = api.status()
    ok(
        fechamento["dms_hoje"] == base["dms_hoje"] + 3,
        "dms_hoje final soma as duas 'saiu' diretas + a do dm_enviada",
    )
    ok(
        fechamento["dms_pendentes"] == base["dms_pendentes"] + 2,
        "dms_pendentes final deveria somar as duas pendentes",
    )

    # Descartar uma pendente: sai da fila, nunca e' enviada, texto preservado.
    pendente_id = pendente["interacao"]["id"]
    conn = db.connect(db.DB_PATH)
    try:
        descartada = interacoes.descartar_dm(
            conn, pendente_id, motivo="cliente sem interesse"
        )
        ok(
            descartada is not None and descartada.direcao == "cancelada",
            "descartar pendente deveria virar cancelada",
        )
        ok(
            descartada.texto.startswith("Resposta aprovada")
            and "nao reenviar" in descartada.texto,
            "texto original deveria ficar, com o motivo anexado",
        )
        ok(
            interacoes.descartar_dm(conn, 999999) is None,
            "descartar inexistente devia dar None",
        )
        espera_erro(
            lambda: interacoes.descartar_dm(conn, pendente_id),
            "descartar o que ja' nao e' pendente devia falhar",
        )
    finally:
        conn.close()
    apos_descarte = api.status()
    ok(
        apos_descarte["dms_pendentes"] == base["dms_pendentes"] + 1,
        "descartada nao deveria contar como pendente",
    )
    ok(
        apos_descarte["dms_hoje"] == fechamento["dms_hoje"],
        "descartada nao deveria contar como enviada",
    )
    # 'cancelada' nao se cria pela porta normal: so via descartar_dm.
    espera_erro(
        lambda: api.cliente_interacao(
            {
                "cliente_id": cliente_id,
                "tipo": "mensagem",
                "canal": "instagram",
                "direcao": "cancelada",
                "texto": "cancelada direta nao vale",
            }
        ),
        "criar direto como cancelada deveria falhar",
    )

    # Direcao invalida continua sendo rejeitada.
    espera_erro(
        lambda: api.cliente_interacao(
            {
                "cliente_id": cliente_id,
                "tipo": "mensagem",
                "canal": "instagram",
                "direcao": "enviado",
                "texto": "direcao inexistente",
            }
        ),
        "direcao invalida deveria falhar",
    )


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


def testar_gatilhos_financeiro_e_lembretes() -> None:
    """Sinal pago abre esboco no Palacio; sessao futura gera lembrete 48h/24h; feita cobra saldo."""
    c = api.cliente_add(
        {
            "nome": "Carlos Sinal",
            "whats": "41999112233",
            "ideia": "Corvo antebraco",
            "situacao": "combinado",
            "valor_total": "R$ 1.000",
        }
    )
    cid = c["cliente"]["id"]

    # 1. Sinal pago -> situacao vira pago, proxima_acao = esboco e cria tarefa no Palacio
    upd = api.cliente_update({"id": cid, "valor_pago": "R$ 500"})
    ok(upd["cliente"]["situacao"] == "pago", "sinal pago deveria avancar para 'pago'")
    ok(upd["cliente"]["proxima_acao"] == "esboco", "sinal pago deveria abrir proxima_acao 'esboco'")
    pal = api.agenda_palacio({"dia": date.today().isoformat()})
    ok(
        any(f"cliente:{cid}" == t["alvo"] and "Esboço" in t["texto"] for t in pal["dia"]["tarefas"]),
        "sinal pago deveria criar tarefa de esboco no Palacio",
    )

    # 2. Sessao amanha -> entra nos lembretes 24h e no resumo semanal financeiro
    amanha = (date.today() + timedelta(days=1)).isoformat()
    ses = api.sessao_add(
        {
            "cliente_id": cid,
            "dia": amanha,
            "hora": "14:00",
            "duracao_min": 180,
            "valor_total": "1000",
            "valor_sinal": "500",
            "status": "sinal_pago",
            "descricao": "Corvo gravura",
        }
    )
    sid = ses["sessao"]["id"]
    # Semana corrente e seg-dom: se amanha cair na semana seguinte (ex.:
    # teste corrido no domingo), o resumo semanal nao a conta — sessao de
    # hoje garante o agregado sem depender do dia da semana da corrida.
    api.sessao_add(
        {
            "cliente_id": cid,
            "dia": date.today().isoformat(),
            "hora": "10:00",
            "duracao_min": 180,
            "valor_total": "1000",
            "valor_sinal": "500",
            "status": "sinal_pago",
            "descricao": "Corvo gravura (semana)",
        }
    )
    ag = api.agenda({"dia": [amanha]})
    lems = [l for l in ag.get("lembretes", []) if l["sessao_id"] == sid]
    ok(len(lems) == 1 and lems[0]["janela"] == "24h", "sessao de amanha deveria gerar lembrete 24h")
    ok("wa.me/41999112233" in lems[0]["url_whats"], "lembrete deveria montar link wa.me")

    cli_data = api.clientes()
    sem = cli_data["financeiro"].get("semana")
    ok(sem is not None and sem["sessoes"] >= 1, "resumo semanal financeiro ausente")
    ok(sem["entrou"] >= 500.0 and sem["a_receber"] >= 500.0, "valores semanais errados")

    # 3. Sessao feita com saldo pendente -> tatuei + proxima_acao = cobrar
    api.sessao_update({"id": sid, "status": "feita"})
    lista = api.clientes()
    carlos = next(x for x in lista["clientes"] if x["id"] == cid)
    ok(carlos["situacao"] == "tatuei", "sessao feita deveria marcar cliente como tatuei")
    ok(carlos["proxima_acao"] == "cobrar", "sessao feita com saldo deveria marcar cobranca")

    api.cliente_delete({"id": cid})


def testar_preferencias_painel(pasta: Path) -> None:
    anterior = api.PREFERENCIAS_PATH
    api.PREFERENCIAS_PATH = pasta / "preferencias_painel.json"
    try:
        ini = api.preferencias()
        ok(ini["ok"] is True and ini["preferencias"]["hoje"]["meta_contatos_dia"] == 5, "preferencias padrao erradas")
        salvo = api.preferencias_salvar({
            "hoje": {"layout": "focado", "meta_contatos_dia": 8, "sidebar_ipad": "expandida"},
            "aparencia": {"modo": "escuro", "contraste": "forte", "preset": "cyber-gotico"},
        })
        ok(salvo["ok"] is True, "preferencias_salvar deveria retornar ok")
        lido = api.preferencias()["preferencias"]
        ok(lido["hoje"]["layout"] == "focado" and lido["hoje"]["meta_contatos_dia"] == 8, "preferencias do hoje nao persistiram")
        ok(lido["hoje"]["sidebar_ipad"] == "expandida", "preferencia sidebar_ipad nao persistiu")
        ok(lido["aparencia"]["preset"] == "cyber-gotico", "preferencia aparencia nao persistiu")
    finally:
        api.PREFERENCIAS_PATH = anterior


def testar_mesclagem_e_idempotencia() -> None:
    p1 = api.cliente_add({"nome": "Lucas Antigo", "situacao": "sem_grana"})["cliente"]["id"]
    p2 = api.cliente_add({"nome": "Lucas Novo", "instagram": "@lucasguita", "ideia": "corvo"})["cliente"]["id"]
    r1 = api.cliente_interacao({
        "cliente_id": p2,
        "tipo": "nota",
        "canal": "instagram",
        "direcao": "chegou",
        "texto": "DM historica 2026-12-07",
        "quando": "2026-12-07T15:00:00+00:00",
        "idempotente": True,
    })
    r2 = api.cliente_interacao({
        "cliente_id": p2,
        "tipo": "nota",
        "canal": "instagram",
        "direcao": "chegou",
        "texto": "DM historica 2026-12-07",
        "quando": "2026-12-07T15:00:00+00:00",
        "idempotente": True,
    })
    ok(r1["interacao"]["id"] == r2["interacao"]["id"], "interacao idempotente nao deveria duplicar")
    mesclado = api.cliente_mesclar({"origem_id": p2, "destino_id": p1})
    ok(mesclado["ok"] is True and mesclado["removido_id"] == p2, "mesclagem falhou")
    ok(mesclado["cliente"]["instagram"] == "lucasguita", "mesclagem deveria transferir @instagram")
    ok(mesclado["cliente"]["interacoes"]["total"] >= 1, "mesclagem deveria transferir timeline")
    api.cliente_delete({"id": p1})


def testar_frenesi_episodio() -> None:
    """Episodio de frenesi (Cao R4, 13/12): um grito por mudanca relevante."""
    ok(api._frenesi_limiar(0) == 0 and api._frenesi_limiar(7) == 4, "limiar abaixo de 8 nao grita")
    ok(api._frenesi_limiar(8) == 8 and api._frenesi_limiar(10) == 8, "limiar 8 entre 8 e 10")
    ok(api._frenesi_limiar(11) == 11 and api._frenesi_limiar(40) == 11, "limiar 11 a partir de 11")
    ok(api._frenesi_chave_episodio("Mercurio", 8) == "Mercurio:8", "chave do episodio ao cruzar 8")
    ok(api._frenesi_chave_episodio("Mercurio", 10) == "Mercurio:8", "mesmo episodio dentro do limiar nao muda a chave")
    ok(api._frenesi_chave_episodio("Mercurio", 11) == "Mercurio:11", "cruzar 11 muda a chave")
    ok(api._frenesi_chave_episodio("Raven", 9) == "Raven:8", "trocar de dono muda a chave")
    ok(api._frenesi_chave_episodio("Raven", 7) == "", "abaixo do limiar nao ha episodio")
    ok(api._frenesi_chave_episodio("", 20) == "", "sem dono nao ha episodio")


def testar_migalha_pendencias() -> None:
    """Migalha de pendencias por dono (Cao, 13/12): leitura pura dos segmentos."""
    seg = {
        "SINO @AGENTES": (
            "@Raven 39 · @Mercurio 38 · @Marcus 14 pendentes; pendencia mais antiga: "
            "@Marcus de 2026-12-13T16:18:14+00:00 (fio msg_1_a); "
            "@Marcus mais antiga: 2026-12-10 (Jogo do passe: bonus…); "
            "@Raven mais antiga: 2026-12-11 (LOTE 11/12…); obsessao do vigia"
        ),
        "GOVERNANCA dono da vez": "Marcus 9 · Raven 8 · Mercurio 6",
        "PRECISA DO MARCUS": (
            "PRECISA DO MARCUS (exclusivos, a Raven nao avanca): "
            "#75 (2026-12-09, Jogo do passe…) | #31 (2026-12-09, Story Frame 4…)"
        ),
        "ATRASADAS ABERTAS": (
            "ATRASADAS ABERTAS (total 15): "
            "#98 (2026-12-11, LOTE 11/12, aberta, dono:Raven, pontos:0) | "
            "#99 (2026-12-11, Outra, aberta, dono:Marcus, pontos:1)"
        ),
        "EMERGENCIAS": "sinal #1 cliente secreto",
    }
    m = api._migalha_pendencias(seg, "Marcus")
    ok(m.startswith("@Marcus"), "migalha do Marcus abre com o dono")
    ok("14 no sino" in m, "migalha traz a contagem do sino do Marcus")
    ok("#75" in m and "#31" in m, "migalha traz os exclusivos principais do Marcus")
    ok("msg_1_a" not in m and "cliente secreto" not in m, "migalha sem ID cru e sem o segmento de emergencias")
    ok(len(m) <= 430, "migalha cabe no teto de leitura")
    ok("2026-12-10" in m and "Jogo do passe" in m, "migalha usa a mais antiga do dono com tema (fase 2)")
    mr = api._migalha_pendencias(seg, "Raven")
    ok("#98" in mr and "#99" not in mr, "migalha da Raven so traz itens com dono Raven")
    ok("2026-12-11" in mr and "LOTE 11/12" in mr, "migalha da Raven usa a mais antiga dela com tema")
    ok(api._pendencias_dono("quais são as minhas pendências?") == "Marcus", "minhas pendencias pergunta ao Marcus")
    ok(api._pendencias_dono("e as pendências da Raven?") == "Raven", "dono nomeado vence na pergunta")
    ok(api._pendencias_dono("o que eu tenho para decidir?") == "Marcus", "decidir sem dono nomeado cai no Marcus")
    ok(api._pendencias_dono("o que são chamados Marcus?") is None, "pergunta de dono nao vira pendencias")
    ok(api._migalha_pendencias({}, "Marcus") == "", "sem segmentos nao ha migalha inventada")


def testar_em_curso_lease() -> None:
    """Lease de em_curso (Cao, 13/12): pegar sai da conta; vencido devolve."""
    anterior = api._INVOCACOES_PATH
    pasta_tmp = Path(tempfile.mkdtemp(prefix="emcurso-"))
    api._INVOCACOES_PATH = pasta_tmp / "invocacoes_goblin.json"
    try:
        api._guardar_invocacoes_store(
            {
                "invocacoes": [
                    {"id": "inv_t1", "estado": "pendente", "citado": "Raven",
                     "quando": "2026-12-13T10:00:00+00:00", "trecho": "tarefa teste"},
                    {"id": "inv_t2", "estado": "pendente", "citado": "Marcus",
                     "quando": "2026-12-13T10:01:00+00:00", "trecho": "outra"},
                ]
            }
        )
        r = api.auditor_invocacao_pegar({"id": "inv_t1", "autor": "Raven"})
        ok(r["invocacao"]["estado"] == "em_curso", "pegar poe a invocacao em curso")
        ok(bool(r["invocacao"].get("lease_expira_em")), "pegar carimba o lease")
        r2 = api.auditor_invocacao_progresso(
            {"id": "inv_t1", "lease_epoch": r["invocacao"]["lease_epoch"]}
        )
        ok(r2["invocacao"]["em_curso_progresso"] == 1, "progresso conta e renova o lease")
        store = api._ler_invocacoes_store()
        for i in store["invocacoes"]:
            if i["id"] == "inv_t1":
                i["lease_expira_em"] = "2020-01-01T00:00:00+00:00"
        dev = api._devolver_leases_expirados(store)
        api._guardar_invocacoes_store(store)
        ok(dev == ["Raven"], "lease vencido devolve a pendente do dono certo")
        depois = api._ler_invocacoes_store()
        it = next(i for i in depois["invocacoes"] if i["id"] == "inv_t1")
        ok(it["estado"] == "pendente", "apos vencer volta a contar como pendente")
        espera_erro(
            lambda: api.auditor_invocacao_progresso({"id": "inv_t1"}),
            "progresso sem lease activo e erro",
        )
        espera_erro(
            lambda: api.auditor_invocacao_pegar({"id": "inv_inexistente"}),
            "pegar id inexistente e erro",
        )
        # IDs de invocacao nao colidem (bug real de 13/12: segundo + len repetia ids)
        api._guardar_invocacoes_store({"invocacoes": []})
        c1 = api._detetar_mencoes("teste", "@Raven ola", "fio1")
        c2 = api._detetar_mencoes("teste", "@Raven ola de novo", "fio2")
        ok(c1 and c2 and c1[0]["id"] != c2[0]["id"], "ids de invocacao sao unicos")
    finally:
        api._INVOCACOES_PATH = anterior


def testar_em_curso_fase2() -> None:
    """Passos 3-4 da Cao: heartbeat+progresso, inibicao pela mae, fencing."""
    from datetime import timezone as _tz

    anterior = api._INVOCACOES_PATH
    pasta_tmp = Path(tempfile.mkdtemp(prefix="emcurso2-"))
    api._INVOCACOES_PATH = pasta_tmp / "invocacoes_goblin.json"
    try:
        agora = datetime.now(_tz.utc)
        recente = (agora - timedelta(seconds=60)).isoformat()
        antigo = (agora - timedelta(hours=2)).isoformat()
        invs = [
            {"estado": "em_curso", "citado": "Raven",
             "ultimo_progresso_em": recente, "em_curso_em": antigo}
        ]
        ok(api._dono_trabalhando(invs, "Raven", agora) is True, "progresso recente suprime o frenesi do dono")
        invs[0]["ultimo_progresso_em"] = antigo
        ok(api._dono_trabalhando(invs, "Raven", agora) is False, "progresso parado alem do grace volta a gritar")
        ok(api._dono_trabalhando(invs, "Marcus", agora) is False, "em_curso de outro dono nao suprime")

        api._guardar_invocacoes_store(
            {
                "invocacoes": [
                    {"id": "mae1", "estado": "em_curso", "citado": "Raven",
                     "quando": antigo, "trecho": "tarefa mae", "em_curso_por": "Raven",
                     "lease_epoch": 1,
                     "lease_expira_em": (agora + timedelta(minutes=20)).isoformat(),
                     "ultimo_progresso_em": recente},
                ]
            }
        )
        criadas = api._detetar_mencoes("teste", "@Raven filha da tarefa", "fio-filha")
        ok(criadas and criadas[0].get("inibida_por") == "mae1", "filha nasce inibida pela mae em curso")
        fid = criadas[0]["id"]
        cont = api.auditor_invocacoes({})["pendentes"]
        ok(int(cont.get("Raven") or 0) == 0, "inibida nao conta nas pendentes do sino")
        api.auditor_invocacao_marcar({"id": "mae1", "estado": "resolvido", "operador": True})
        st = api._ler_invocacoes_store()
        filha = next(i for i in st["invocacoes"] if i["id"] == fid)
        ok("inibida_por" not in filha, "fechar a mae liberta a filha")
        cont2 = api.auditor_invocacoes({})["pendentes"]
        ok(int(cont2.get("Raven") or 0) == 1, "libertada volta a contar")

        api._guardar_invocacoes_store(
            {
                "invocacoes": [
                    {"id": "inv_f1", "estado": "pendente", "citado": "Raven",
                     "quando": antigo, "trecho": "fencing"},
                ]
            }
        )
        e1 = api.auditor_invocacao_pegar({"id": "inv_f1", "autor": "Raven"})["invocacao"]["lease_epoch"]
        api.auditor_invocacao_progresso({"id": "inv_f1", "lease_epoch": e1})
        e2 = api.auditor_invocacao_pegar({"id": "inv_f1", "autor": "Outro"})["invocacao"]["lease_epoch"]
        ok(e2 == e1 + 1, "tomada por outro autor incrementa o epoch")
        espera_erro(
            lambda: api.auditor_invocacao_progresso({"id": "inv_f1", "lease_epoch": e1}),
            "progresso com epoch velho e rejeitado (fencing)",
        )
        r = api.auditor_invocacao_progresso({"id": "inv_f1", "lease_epoch": e2})
        ok(r["ok"] is True, "progresso com epoch atual passa")
        espera_erro(
            lambda: api.auditor_invocacao_marcar(
                {"id": "inv_f1", "estado": "lido", "lease_epoch": e1}
            ),
            "marcar com epoch velho e rejeitado",
        )
    finally:
        api._INVOCACOES_PATH = anterior


def testar_apertos_cao() -> None:
    """Apertos da Cao (13/12): sinal verificavel, inibicao com prazo, devolucoes."""
    from datetime import timezone as _tz

    anterior = api._INVOCACOES_PATH
    pasta_tmp = Path(tempfile.mkdtemp(prefix="apertos-"))
    api._INVOCACOES_PATH = pasta_tmp / "invocacoes_goblin.json"
    try:
        agora = datetime.now(_tz.utc)
        api._guardar_invocacoes_store(
            {
                "invocacoes": [
                    {"id": "inv_p1", "estado": "em_curso", "citado": "Raven",
                     "quando": agora.isoformat(), "trecho": "teto",
                     "em_curso_por": "Raven", "lease_epoch": 1,
                     "em_curso_em": agora.isoformat(),
                     "sem_sinal_desde": agora.isoformat(),
                     "lease_expira_em": (agora + timedelta(minutes=20)).isoformat()},
                ]
            }
        )
        # Eixo tempo (Cao): pings dentro da janela nao cortam; o relogio manda.
        for _ in range(7):
            api.auditor_invocacao_progresso({"id": "inv_p1", "lease_epoch": 1})
        st = api._ler_invocacoes_store()
        it = next(i for i in st["invocacoes"] if i["id"] == "inv_p1")
        ok(it.get("estado") == "em_curso", "pings sem sinal nao cortam dentro da janela")
        api.auditor_invocacao_progresso(
            {"id": "inv_p1", "lease_epoch": 1, "sinal": "commit:abc123"}
        )
        st = api._ler_invocacoes_store()
        it = next(i for i in st["invocacoes"] if i["id"] == "inv_p1")
        ok(bool(it.get("ultimo_sinal_hash")) and it.get("ultimo_sinal") == "commit:abc123",
           "sinal novo fica registado com hash")
        # Relogio velho + sinal REPETIDO nao zera: corte devolve de imediato.
        st = api._ler_invocacoes_store()
        for i in st["invocacoes"]:
            if i["id"] == "inv_p1":
                i["sem_sinal_desde"] = (agora - timedelta(minutes=100)).isoformat()
        api._guardar_invocacoes_store(st)
        espera_erro(
            lambda: api.auditor_invocacao_progresso(
                {"id": "inv_p1", "lease_epoch": 1, "sinal": "commit:abc123"}
            ),
            "sinal repetido nao zera o relogio do corte",
        )
        st = api._ler_invocacoes_store()
        it = next(i for i in st["invocacoes"] if i["id"] == "inv_p1")
        ok(it.get("estado") == "pendente" and bool(it.get("devolvido_motivo")),
           "corte por tempo devolve de imediato, sem meio-estado")
        # Re-pegar e sinal NOVO renovam o lease.
        r3 = api.auditor_invocacao_pegar({"id": "inv_p1", "autor": "Raven"})
        api.auditor_invocacao_progresso(
            {"id": "inv_p1", "lease_epoch": r3["invocacao"]["lease_epoch"],
             "sinal": "commit:def456"}
        )
        st = api._ler_invocacoes_store()
        it = next(i for i in st["invocacoes"] if i["id"] == "inv_p1")
        ok(it.get("ultimo_sinal") == "commit:def456" and it.get("estado") == "em_curso",
           "sinal novo apos re-pegar renova o lease")

        ok(api._inibicao_viva({"inibida_por": "m", "quando": agora.isoformat()}, agora) is True,
           "inibicao recente esta viva")
        velha = (agora - timedelta(hours=2)).isoformat()
        ok(api._inibicao_viva({"inibida_por": "m", "quando": velha}, agora) is False,
           "inibicao vencida pelo prazo volta a contar")
        ok(api._inibicao_viva({"quando": agora.isoformat()}, agora) is False,
           "sem mae nao ha inibicao")

        api._guardar_invocacoes_store(
            {
                "invocacoes": [
                    {"id": "mae9", "estado": "em_curso", "citado": "Raven",
                     "quando": velha, "trecho": "mae", "em_curso_por": "Raven",
                     "lease_expira_em": (agora + timedelta(minutes=20)).isoformat()},
                ]
            }
        )
        criadas = api._detetar_mencoes("teste", "@Raven URGENTE isto", "fio-u")
        ok(criadas and "inibida_por" not in criadas[0], "filha URGENTE nao inibe pela mae")

        estado: dict = {}
        api._registar_devolucoes(estado, ["Raven"])
        api._registar_devolucoes(estado, ["Raven"])
        ok(int((estado.get("frenesi_severidade") or {}).get("Raven") or 0) != 11,
           "duas devolucoes ainda nao sobem a severidade")
        sev = api._registar_devolucoes(estado, ["Raven"])
        ok(int(sev.get("Raven") or 0) == 11, "terceira devolucao sobe a severidade a 11")
        ok(api._frenesi_chave_episodio("Raven", 9) == "Raven:8", "chave normal em 9")
        ok(api._frenesi_chave_episodio("Raven", 9, 11) == "Raven:11", "override de severidade na chave")
    finally:
        api._INVOCACOES_PATH = anterior


def testar_forma_chamado() -> None:
    """Forma fixa do chamado (Cao): campos + validador sombra (passos 1-2)."""
    anterior = api._INVOCACOES_PATH
    pasta_tmp = Path(tempfile.mkdtemp(prefix="forma-"))
    api._INVOCACOES_PATH = pasta_tmp / "invocacoes_goblin.json"
    try:
        api._guardar_invocacoes_store({"invocacoes": []})
        with api._PULSO_LOCK:
            api._PULSO["chamado_stats"] = {}
        c = api._detetar_mencoes(
            "frenesi", "@Mercurio, frenesi no sino: 9 chamadas", "pulso-frenesi:Mercurio",
            lacuna="conto 9, nao baixo sozinho", severidade="8",
            episodio="Mercurio:8", sinal_esperado="pegar as mais antigas",
            prazo="lease 30min apos pegar",
        )
        ok(c and c[0].get("tipo") == "frenesi", "tipo frenesi do vocabulario fechado")
        ok(c[0].get("validacao_faltantes") == [], "chamado completo nao falta campo nenhum")
        ok(c[0].get("lacuna") == "conto 9, nao baixo sozinho", "lacuna declarada viaja no item")
        c2 = api._detetar_mencoes("origem-rara", "@Raven ola mundo", "fio-x")
        ok(c2 and c2[0].get("tipo") == "desconhecido",
           "origem sem mapa vira desconhecido, nunca tipo inventado")
        ok(api._tipo_chamado("chamado") == "invocacao",
           "origem chamado mapeia para invocacao (nao desconhecido)")
        falt = c2[0].get("validacao_faltantes") or []
        ok("severidade" in falt and "prazo" in falt, "validador sombra conta os faltantes por campo")
        st = api._PULSO.get("chamado_stats") or {}
        ok(int((st.get("faltantes") or {}).get("severidade") or 0) >= 1,
           "telemetria de faltantes registada")
        item_ok = {"citado": "Raven", "tipo": "invocacao", "severidade": "8",
                   "episodio": "e1", "lacuna": "sem lacuna",
                   "sinal_esperado": "responder", "prazo": "lease 30min"}
        ok(api._validar_chamado(item_ok) == [], "item completo valida sem faltantes")
        ok(
            api._validar_chamado({})
            == ["dono", "tipo", "severidade", "episodio", "lacuna", "sinal_esperado", "prazo"],
            "item vazio falta tudo, por ordem",
        )
    finally:
        api._INVOCACOES_PATH = anterior


def testar_painel_e_dono() -> None:
    """Painel sem item + auto-retorno + dono/numeros (retestes do Mercurio, 13/12)."""
    anterior = api._INVOCACOES_PATH
    pasta_tmp = Path(tempfile.mkdtemp(prefix="painel-"))
    api._INVOCACOES_PATH = pasta_tmp / "invocacoes_goblin.json"
    try:
        api._guardar_invocacoes_store(
            {
                "invocacoes": [
                    {"id": "inv_antiga_merc", "estado": "pendente", "citado": "Mercurio",
                     "quando": "2026-12-13T10:00:00+00:00", "trecho": "item antigo do Mercurio"},
                ]
                + [
                    {"id": f"inv_lido_{k}", "estado": "lido", "citado": "Raven",
                     "quando": "2026-12-13T11:00:00+00:00", "trecho": "velho lido"}
                    for k in range(60)
                ]
            }
        )
        r = api.auditor_invocacoes({})
        ok(r["invocacoes"] and r["invocacoes"][0]["id"] == "inv_antiga_merc",
           "pendente antiga vem primeiro na janela do painel")
        c = api._detetar_mencoes(
            "chamado", "@Mercurio meu proprio retorno", "fio-self",
            excluir_citado="Mercurio",
        )
        ok(c == [], "auto-retorno nao nasce pendencia do proprio dono")
        c2 = api._detetar_mencoes(
            "chamado", "@Mercurio chamado para ti", "fio-outro",
            excluir_citado="Raven",
        )
        ok(c2 and c2[0]["citado"] == "Mercurio", "citacao de outro dono continua a criar")
        seg = {
            "SINO @AGENTES": (
                "@Raven 51 · @Mercurio 7 · @Marcus 22 pendentes; pendencia mais antiga: "
                "@Mercurio de 2026-12-13T10:00:00+00:00 (fio msg_x)"
            ),
            "GOVERNANCA dono da vez": "Marcus 9 · Raven 8 · Mercurio 6",
            "PRECISA DO MARCUS": "PRECISA DO MARCUS (exclusivos): #75 (2026-12-09, Jogo do passe…)",
        }
        resp = api._resposta_chamados_dono(seg, "o que sao chamados Marcus?")
        ok(resp is not None and "@Marcus: 22 no sino" in resp,
           "resposta nomeia o dono com o numero dele")
        resp2 = api._resposta_chamados_dono(seg, "Teatro. Sino total?")
        ok(resp2 is not None and "80 pendentes" in resp2 and "51" in resp2,
           "sino total soma as parcelas")
        ok(api._resposta_chamados_dono(seg, "ola tudo bem") is None,
           "sem intencao nao ha resposta de dono")
        # Eco do chat: resposta do Goblin a citar dono nao nasce pendencia.
        anterior_ult = api.AUDITOR_ULTIMO_PATH
        api.AUDITOR_ULTIMO_PATH = pasta_tmp / "ultimo.json"
        with api._AUDITOR_LOCK:
            api._AUDITOR_JOBS["job_teste_eco"] = {}
        antes_eco = len(api._ler_invocacoes_store().get("invocacoes") or [])
        api._auditor_atualizar(
            "job_teste_eco", estado="ok",
            resposta="@Mercurio 6 no sino, tudo contado",
        )
        depois_eco = len(api._ler_invocacoes_store().get("invocacoes") or [])
        ok(depois_eco == antes_eco, "resposta do Goblin nao nasce pendencia (eco cortado)")
    finally:
        api._INVOCACOES_PATH = anterior
        try:
            api.AUDITOR_ULTIMO_PATH = anterior_ult
        except NameError:
            pass



def testar_cerca_boca_auditor(pasta: Path) -> None:
    ant_pulso_path = api._PULSO_PATH
    ant_ult = api.AUDITOR_ULTIMO_PATH
    ant_stats = api._PULSO.get("cerca_stats")
    try:
        api._PULSO_PATH = pasta / "pulso_cerca.json"
        api.AUDITOR_ULTIMO_PATH = pasta / "ultimo_cerca.json"
        with api._PULSO_LOCK:
            api._PULSO["cerca_stats"] = {}

        # 1) pulso_previa com ISO + @cliente + chm_ cru
        jid1 = "cerca_test_1"
        with api._AUDITOR_LOCK:
            api._AUDITOR_JOBS[jid1] = {"id": jid1, "estado": "a_correr", "mensagem": "pendencias", "resposta": "", "erro": ""}
        api._auditor_atualizar(
            jid1,
            estado="ok",
            resposta="Pulso 2026-12-14T01:27:06+00:00: @zyer_dna ficha 44 chm_1797251411_e92d29 #54",
            erro="consulta previa do pulso (sem provider)",
            modelo="raven-local/gemma",
        )
        r1 = api._AUDITOR_JOBS[jid1]["resposta"]
        ok("@zyer_dna" not in r1 and "ficha 44" not in r1, "cerca corta PII em pulso_previa")
        ok("chm_1797251411_e92d29" not in r1 and "#54" in r1, "cerca corta ID cru e preserva #54")
        ok("2026-12-14T01:27:06" not in r1 and "01:27" in r1, "cerca compacta ISO para HH:MM")

        # 2) /oi libera parede, mas NUNCA libera PII
        jid2 = "cerca_test_2"
        with api._AUDITOR_LOCK:
            api._AUDITOR_JOBS[jid2] = {"id": jid2, "estado": "a_correr", "mensagem": "/oi", "resposta": "", "erro": ""}
        longo = ("Item #54 pendente para hoje. " * 20) + "Cliente @off.frambo na fila."
        api._auditor_atualizar(jid2, estado="ok", resposta=longo, modelo="cloud/ember")
        r2 = api._AUDITOR_JOBS[jid2]["resposta"]
        ok(len(r2) > 320, "/oi libera teto de caracteres")
        ok("@off.frambo" not in r2, "/oi NUNCA libera PII de cliente")

        # 3) provider_erro tambem passa pela cerca
        jid3 = "cerca_test_3"
        with api._AUDITOR_LOCK:
            api._AUDITOR_JOBS[jid3] = {"id": jid3, "estado": "a_correr", "mensagem": "oi", "resposta": "", "erro": ""}
        api._auditor_atualizar(
            jid3,
            estado="erro",
            erro="Falha 2026-12-14T02:15:00+00:00 ao processar @cliente_x em msg_1797206912_c72ef9",
            modelo="cloud/ember",
        )
        e3 = api._AUDITOR_JOBS[jid3]["erro"]
        ok("@cliente_x" not in e3 and "msg_1797206912_c72ef9" not in e3, "cerca protege caminho provider_erro")

        # 4) telemetria cerca_stats persistida em disco e exposta em _PULSO
        st = api._PULSO.get("cerca_stats") or {}
        ok((st.get("por_origem") or {}).get("pulso_previa", {}).get("cortes", 0) >= 1, "cerca_stats conta pulso_previa")
        ok((st.get("por_origem") or {}).get("provider_ok", {}).get("pii", 0) >= 1, "cerca_stats conta provider_ok")
        ok((st.get("por_origem") or {}).get("provider_erro", {}).get("cortes", 0) >= 1, "cerca_stats conta provider_erro")
        ok(api._PULSO_PATH.is_file() and "cerca_stats" in api._PULSO_PATH.read_text(encoding="utf-8"), "cerca_stats persistido em pulso_goblin.json")
    finally:
        api._PULSO_PATH = ant_pulso_path
        api.AUDITOR_ULTIMO_PATH = ant_ult
        with api._PULSO_LOCK:
            if ant_stats is None:
                api._PULSO.pop("cerca_stats", None)
            else:
                api._PULSO["cerca_stats"] = ant_stats


def testar_correcoes_goblin_local(pasta: Path) -> None:
    # 1) _widget_contexto_ollama entrega blocos tematicos sem o nucleo gigante na frente
    ctx_palco = api._widget_contexto_ollama("quantos passos para criar post no palco?")
    ok("PALCO:" in ctx_palco and "Post novo" in ctx_palco, "ollama recebe bloco palco inteiro")
    ok("CONTEXTO DO WIDGET" not in ctx_palco, "ollama nao repete _WIDGET_NUCLEO")

    # 2) Guardas novas zero-token (debug no hoje, passos post, alteracoes recentes)
    r_dbg = api._pulso_consulta_previa("onde fica debug das artes no hoje ?") or ""
    ok("Debug das artes" in r_dbg and "/atendimento/" in r_dbg, "guarda debug das artes responde")
    r_post = api._pulso_consulta_previa("e quantos passos para criar post ?") or ""
    ok("7 passos" in r_post and "Ensaio" in r_post, "guarda passos criar post responde")
    r_alt = api._pulso_consulta_previa("mas vc sabe me dizer oq acabou de ser alterado ?") or ""
    ok("alteracoes locais" in r_alt.lower(), "guarda alteracoes recentes responde")

    # 3) _auditor_atualizar pontua boca e forma no banco temporario (nao toca producao)
    jid_ok = "estrela_chat_ok"
    with api._AUDITOR_LOCK:
        api._AUDITOR_JOBS[jid_ok] = {
            "id": jid_ok,
            "estado": "a_correr",
            "mensagem": "lua igual sol, sim ou nao?",
            "resposta": "",
            "erro": "",
        }
    api._auditor_atualizar(
        jid_ok,
        estado="ok",
        resposta="Nao. Da lua nada consta no retrato; sigo de vigia.",
        erro="consulta previa do pulso (sem provider)",
        modelo="raven-local/qwen2.5:3b",
    )
    est = api.goblin_estrelinhas_mod.resumo_painel(path=pasta / "estrelinhas_goblin.json")
    ok(est["tipos"]["boca"]["estrelas"] >= 1, "boca pontuou com saida limpa")
    ok(est["tipos"]["forma"]["estrelas"] >= 1, "forma pontuou com prefixo sim/nao")


def testar_atividade_nao_afogada_pelo_palacio() -> None:
    """A lista de atividades mostra o chamado recente mesmo com o Palacio cheio.

    Regressao de 2026-12-17: os itens do Palacio entravam primeiro e sem tecto;
    com 8 deles, a atividade real dos agentes (chamados) desaparecia da lista.
    """
    from atendimento import chamados_store, palacio

    conn = db.connect(db.DB_PATH)
    dia = palacio.hoje()
    criados: list[int] = []
    try:
        for i in range(9):
            item = palacio.adicionar(
                conn, {"dia": dia, "tipo": "tarefa", "texto": f"Tarefa de teste {i}"}
            )
            criados.append(int(item["id"]))
        marcas = ",".join("?" for _ in criados)
        conn.execute(
            f"UPDATE palacio_itens SET criado_em = ? WHERE id IN ({marcas})",
            ("2026-01-01T00:00:00+00:00", *criados),
        )
        conn.commit()

        caixa = {
            "mensagens": [
                {
                    "id": "chm_atividade_recente",
                    "quando": db.iso(),
                    "de": "Raven",
                    "para": "Mercurio",
                    "assunto": "Atividade recente da Raven",
                    "mensagem": "debug da Mesa",
                    "prioridade": "urgente",
                    "categoria": "sistema",
                    "resolvido": False,
                }
            ]
        }
        res = chamados_store.publicacoes_e_atividades_hoje(caixa, dia)
        ids = [i["id"] for i in res["atividades_hoje"]["raven"]]
        ok(
            "chm_atividade_recente" in ids,
            "a atividade do chamado recente nao pode ser afogada pelos itens do Palacio",
        )
        ok(len(ids) <= 8, "a lista de atividades respeita o tecto de 8")
    finally:
        if criados:
            marcas = ",".join("?" for _ in criados)
            conn.execute(f"DELETE FROM palacio_itens WHERE id IN ({marcas})", criados)
            conn.commit()
        conn.close()


def main() -> int:
    with tempfile.TemporaryDirectory(prefix="atendimento-") as temporaria:
        pasta = Path(temporaria)
        db.DB_PATH = pasta / "atendimento.db"
        clientes.CSV_PATH = pasta / "clientes.csv"

        testar_migracao_de_colunas(pasta)
        testar_dinheiro()
        testar_schema()
        cliente_id = testar_cliente_e_timeline()
        testar_classificacao(cliente_id)
        testar_blocos_e_regras()
        sessao_id = testar_agenda(cliente_id)
        testar_mensagem()
        testar_status()
        testar_dms_pendentes_e_contador()
        testar_cascata(cliente_id, sessao_id)
        testar_gatilhos_financeiro_e_lembretes()
        testar_preferencias_painel(pasta)
        testar_mesclagem_e_idempotencia()
        testar_migalha_pendencias()
        testar_frenesi_episodio()
        testar_em_curso_lease()
        testar_em_curso_fase2()
        testar_apertos_cao()
        testar_forma_chamado()
        testar_painel_e_dono()
        testar_cerca_boca_auditor(pasta)
        testar_correcoes_goblin_local(pasta)
        testar_atividade_nao_afogada_pelo_palacio()

    print(f"OK ({VERIFICACOES} verificacoes)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
