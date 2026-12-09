"""Agenda de sessoes, por DIA.

A unidade e o dia, nao o horario: o cliente ouve "chega as 10h", mas quem
organiza a semana e o dia. Guardar o horario como chave seria agendar por
relogio, que nao e como o estudio funciona -- `hora` existe, mas e um campo
livre e opcional.

Cada dia carrega tres coisas que importam mais que o relogio:

  * `ordem`   -- quem tatua primeiro; e o que se reordena arrastando
  * `duracao_min` -- a soma vira a barra de capacidade contra `horas_por_dia`
  * `status`  -- `sinal_pago` importa no DIA, porque nao se tatua quem nao
                 pagou o deposito

A tabela `sessoes` nasceu depois de `clientes`, entao nao tem FK (SQLite nao
aceita constraint adicionada por ALTER TABLE). A cascata e explicita em
`remover_do_cliente`.
"""

from __future__ import annotations

import logging
import re
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from typing import Any
from urllib.parse import quote

from . import db

LOG = logging.getLogger("atendimento")

STATUS = ("planejada", "sinal_pago", "feita", "cancelada", "retoque")
# Tattoo tem revisao gratuita por volta de um mes. E receita de retorno que
# some da tela se ninguem lembrar dela.
RETOQUE_DIAS = 30

_TABELA = """
CREATE TABLE IF NOT EXISTS sessoes (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    cliente_id   INTEGER NOT NULL,
    dia          TEXT NOT NULL,
    ordem        INTEGER NOT NULL DEFAULT 1,
    hora         TEXT NOT NULL DEFAULT '',
    duracao_min  INTEGER NOT NULL DEFAULT 0,
    valor_total  TEXT NOT NULL DEFAULT '',
    valor_sinal  TEXT NOT NULL DEFAULT '',
    status       TEXT NOT NULL DEFAULT 'planejada',
    descricao    TEXT NOT NULL DEFAULT '',
    criado_em    TEXT NOT NULL DEFAULT ''
);
"""

_INDICES = (
    "CREATE INDEX IF NOT EXISTS idx_sessoes_dia ON sessoes(dia, ordem)",
    "CREATE INDEX IF NOT EXISTS idx_sessoes_cliente ON sessoes(cliente_id, dia)",
)


def _campo(valor: Any, limite: int) -> str:
    return str(valor or "").strip()[:limite]


def _int(valor: Any, padrao: int = 0) -> int:
    try:
        return int(valor)
    except (TypeError, ValueError):
        return padrao


def normalizar_dia(valor: Any) -> str:
    """Aceita 'YYYY-MM-DD' ou ISO completo; devolve sempre 'YYYY-MM-DD'.

    O dia e a chave da agenda -- guardar hora junto faria duas sessoes do
    mesmo dia caírem em baldes diferentes.
    """
    texto = str(valor or "").strip().replace("Z", "+00:00")
    if not texto:
        return ""
    try:
        return datetime.fromisoformat(texto).date().isoformat()
    except ValueError:
        pass
    try:
        return datetime.strptime(texto[:10], "%Y-%m-%d").date().isoformat()
    except ValueError:
        return ""


@dataclass
class Sessao:
    id: int
    cliente_id: int
    dia: str
    ordem: int = 1
    hora: str = ""
    duracao_min: int = 0
    valor_total: str = ""
    valor_sinal: str = ""
    status: str = "planejada"
    descricao: str = ""
    criado_em: str = ""

    @classmethod
    def from_row(cls, row) -> "Sessao":
        return cls(**{campo: row[campo] for campo in cls.__dataclass_fields__})

    @property
    def status_valido(self) -> str:
        return self.status if self.status in STATUS else "planejada"

    @property
    def horas(self) -> float:
        return round(self.duracao_min / 60, 2)

    def to_json(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "cliente_id": self.cliente_id,
            "dia": self.dia,
            "ordem": self.ordem,
            "hora": self.hora,
            "duracao_min": self.duracao_min,
            "horas": self.horas,
            "valor_total": self.valor_total,
            "valor_sinal": self.valor_sinal,
            "status": self.status_valido,
            "descricao": self.descricao,
            "criado_em": self.criado_em,
        }


def garantir_schema(conn) -> None:
    conn.executescript(_TABELA)
    for indice in _INDICES:
        conn.execute(indice)
    conn.commit()


def adicionar(
    conn,
    cliente_id: int,
    dia: str,
    *,
    ordem: int | None = None,
    hora: str = "",
    duracao_min: int = 0,
    valor_total: str = "",
    valor_sinal: str = "",
    status: str = "planejada",
    descricao: str = "",
) -> Sessao:
    """Marca uma sessao. `ordem` vazia = proxima posicao livre do dia."""
    if not cliente_id:
        raise ValueError("cliente_id obrigatorio")
    data = normalizar_dia(dia)
    if not data:
        raise ValueError(f"dia invalido: {dia!r} (use YYYY-MM-DD)")
    if status not in STATUS:
        raise ValueError(f"status invalido: {status}")

    if ordem is None:
        row = conn.execute(
            "SELECT COALESCE(MAX(ordem), 0) AS m FROM sessoes WHERE dia = ?", (data,)
        ).fetchone()
        ordem = int(row["m"]) + 1

    cur = conn.execute(
        "INSERT INTO sessoes(cliente_id, dia, ordem, hora, duracao_min, valor_total,"
        " valor_sinal, status, descricao, criado_em) VALUES(?,?,?,?,?,?,?,?,?,?)",
        (
            int(cliente_id),
            data,
            _int(ordem, 1),
            _campo(hora, 20),
            max(0, _int(duracao_min, 0)),
            _campo(valor_total, 40),
            _campo(valor_sinal, 40),
            status,
            _campo(descricao, 500),
            db.iso(),
        ),
    )
    conn.commit()
    criada = pegar(conn, int(cur.lastrowid))
    if criada is None:  # pragma: no cover - acabou de ser inserida
        raise RuntimeError("sessao nao encontrada apos insert")
    return criada


def pegar(conn, sessao_id: int) -> Sessao | None:
    if not sessao_id:
        return None
    row = conn.execute("SELECT * FROM sessoes WHERE id = ?", (int(sessao_id),)).fetchone()
    return Sessao.from_row(row) if row else None


def atualizar(conn, sessao_id: int, campos: dict[str, Any]) -> Sessao | None:
    alvo = pegar(conn, sessao_id)
    if alvo is None:
        return None

    valores: list[Any] = []
    fragments: list[str] = []

    if "dia" in campos:
        data = normalizar_dia(campos["dia"])
        if not data:
            raise ValueError(f"dia invalido: {campos['dia']!r}")
        valores.append(data)
        fragments.append("dia = ?")
    if "ordem" in campos:
        valores.append(_int(campos["ordem"], alvo.ordem))
        fragments.append("ordem = ?")
    if "hora" in campos:
        valores.append(_campo(campos["hora"], 20))
        fragments.append("hora = ?")
    if "duracao_min" in campos:
        valores.append(max(0, _int(campos["duracao_min"], 0)))
        fragments.append("duracao_min = ?")
    if "valor_total" in campos:
        valores.append(_campo(campos["valor_total"], 40))
        fragments.append("valor_total = ?")
    if "valor_sinal" in campos:
        valores.append(_campo(campos["valor_sinal"], 40))
        fragments.append("valor_sinal = ?")
    if "status" in campos:
        status = str(campos["status"] or "")
        if status not in STATUS:
            raise ValueError(f"status invalido: {status}")
        valores.append(status)
        fragments.append("status = ?")
    if "descricao" in campos:
        valores.append(_campo(campos["descricao"], 500))
        fragments.append("descricao = ?")

    if not fragments:
        return alvo

    valores.append(int(sessao_id))
    conn.execute(f"UPDATE sessoes SET {', '.join(fragments)} WHERE id = ?", valores)
    conn.commit()
    return pegar(conn, sessao_id)


def remover(conn, sessao_id: int) -> bool:
    cur = conn.execute("DELETE FROM sessoes WHERE id = ?", (int(sessao_id),))
    conn.commit()
    return cur.rowcount > 0


def remover_do_cliente(conn, cliente_id: int) -> int:
    cur = conn.execute("DELETE FROM sessoes WHERE cliente_id = ?", (int(cliente_id),))
    conn.commit()
    return cur.rowcount


def listar(conn, *, de: str = "", ate: str = "") -> list[Sessao]:
    """Sessoes num intervalo de dias, na ordem em que vao acontecer."""
    filtros: list[str] = []
    valores: list[Any] = []
    inicio = normalizar_dia(de)
    fim = normalizar_dia(ate)
    if inicio:
        filtros.append("dia >= ?")
        valores.append(inicio)
    if fim:
        filtros.append("dia <= ?")
        valores.append(fim)
    where = f" WHERE {' AND '.join(filtros)}" if filtros else ""
    rows = conn.execute(
        f"SELECT * FROM sessoes{where} ORDER BY dia ASC, ordem ASC, id ASC", valores
    ).fetchall()
    return [Sessao.from_row(r) for r in rows]


def do_dia(conn, dia: str) -> list[Sessao]:
    data = normalizar_dia(dia)
    if not data:
        return []
    rows = conn.execute(
        "SELECT * FROM sessoes WHERE dia = ? ORDER BY ordem ASC, id ASC", (data,)
    ).fetchall()
    return [Sessao.from_row(r) for r in rows]


def resumo_dia(conn, dia: str, horas_por_dia: int = 8) -> dict[str, Any]:
    """O que o cabecalho da coluna-dia mostra: carga, capacidade e sessoes."""
    sessoes = do_dia(conn, dia)
    ativas = [s for s in sessoes if s.status != "cancelada"]
    minutos = sum(s.duracao_min for s in ativas)
    capacidade = max(1, int(horas_por_dia)) * 60
    return {
        "dia": normalizar_dia(dia),
        "sessoes": [s.to_json() for s in sessoes],
        "total": len(sessoes),
        "minutos": minutos,
        "horas": round(minutos / 60, 2),
        "capacidade_min": capacidade,
        "ocupacao": round(minutos / capacidade, 3),
        "lotado": minutos > capacidade,
        "cheio": minutos >= capacidade * 0.85,
    }


def semana(conn, inicio: str, horas_por_dia: int = 8) -> dict[str, Any]:
    """Sete colunas de dia, a partir de `inicio` (inclusive)."""
    primeiro = normalizar_dia(inicio)
    if not primeiro:
        raise ValueError(f"inicio invalido: {inicio!r}")
    base = date.fromisoformat(primeiro)
    dias = [resumo_dia(conn, (base + timedelta(days=i)).isoformat(), horas_por_dia)
            for i in range(7)]
    return {
        "inicio": base.isoformat(),
        "fim": (base + timedelta(days=6)).isoformat(),
        "dias": dias,
        "horas_por_dia": horas_por_dia,
    }


def mes(conn, ano: int, numero_mes: int, horas_por_dia: int = 8) -> dict[str, Any]:
    """Grade do mes: cada celula traz so a densidade, nao as sessoes.

    O mes e para ENXERGAR, nao para operar -- por isso nao carrega cliente.
    """
    primeiro = date(int(ano), int(numero_mes), 1)
    proximo = date(int(ano) + (int(numero_mes) // 12), (int(numero_mes) % 12) + 1, 1)
    celulas = []
    cursor = primeiro
    while cursor < proximo:
        resumo = resumo_dia(conn, cursor.isoformat(), horas_por_dia)
        celulas.append(
            {
                "dia": cursor.isoformat(),
                "total": resumo["total"],
                "horas": resumo["horas"],
                "ocupacao": resumo["ocupacao"],
                "lotado": resumo["lotado"],
            }
        )
        cursor += timedelta(days=1)
    return {"ano": int(ano), "mes": int(numero_mes), "dias": celulas}


def a_agendar(conn) -> list[dict[str, Any]]:
    """O tray da Agenda: dinheiro que ja entrou e ainda nao tem data.

    Cliente em `combinado` ou `pago` sem sessao futura marcada. Arrastar um
    destes para um dia e o ato de agendar -- e resolve os dois problemas de
    uma vez (o dinheiro parado e a data vazia).
    """
    hoje = date.today().isoformat()
    rows = conn.execute(
        "SELECT c.id, c.nome, c.situacao, c.valor_total, c.valor_pago,"
        " c.instagram, c.ideia FROM clientes c"
        " WHERE c.situacao IN ('combinado', 'pago')"
        "   AND NOT EXISTS ("
        "     SELECT 1 FROM sessoes s WHERE s.cliente_id = c.id"
        "       AND s.dia >= ? AND s.status != 'cancelada'"
        "   )"
        " ORDER BY c.nome COLLATE NOCASE",
        (hoje,),
    ).fetchall()
    return [
        {
            "cliente_id": int(r["id"]),
            "nome": r["nome"],
            "situacao": r["situacao"],
            "valor_total": r["valor_total"],
            "valor_pago": r["valor_pago"],
            "instagram": r["instagram"],
            "ideia": r["ideia"],
        }
        for r in rows
    ]


def _texto_lembrete(nome: str, janela: str, dia: str, hora: str, descricao: str) -> str:
    primeiro = (nome or "").strip().split(" ", 1)[0] or "tudo bem"
    quando_txt = "hoje" if janela == "hoje" else ("amanhã" if janela == "24h" else f"dia {dia[8:10]}/{dia[5:7]}")
    hora_txt = f" às {hora}" if hora else ""
    arte_txt = f" ({descricao})" if descricao else ""
    return (
        f"Oi, {primeiro}! Passando só pra confirmar nossa sessão{arte_txt} {quando_txt}{hora_txt} "
        f"aqui no estúdio em Curitiba. Lembra de vir alimentado(a), hidratado(a) e com roupa confortável!"
    )


def lembretes_sessao(
    conn,
    dias_horizonte: int = 2,
    agora: date | None = None,
) -> list[dict[str, Any]]:
    """Sessões nos próximos `dias_horizonte` dias (48h / 24h / hoje) com rascunho pronto."""
    base = agora or date.today()
    inicio = base.isoformat()
    fim = (base + timedelta(days=max(0, int(dias_horizonte)))).isoformat()
    rows = conn.execute(
        "SELECT s.id, s.cliente_id, s.dia, s.hora, s.duracao_min, s.status, s.descricao,"
        " c.nome, c.whats, c.instagram"
        " FROM sessoes s JOIN clientes c ON c.id = s.cliente_id"
        " WHERE s.status IN ('planejada', 'sinal_pago', 'retoque')"
        "   AND s.dia >= ? AND s.dia <= ?"
        " ORDER BY s.dia ASC, s.ordem ASC, s.id ASC",
        (inicio, fim),
    ).fetchall()
    resultado: list[dict[str, Any]] = []
    for r in rows:
        dias_faltando = (date.fromisoformat(r["dia"]) - base).days
        janela = "hoje" if dias_faltando == 0 else ("24h" if dias_faltando == 1 else "48h")
        texto = _texto_lembrete(r["nome"], janela, r["dia"], r["hora"], r["descricao"])
        digitos = re.sub(r"\D", "", r["whats"] or "")
        url_whats = f"https://wa.me/{digitos}?text={quote(texto, safe='')}" if digitos else ""
        ig = (r["instagram"] or "").strip().lstrip("@")
        url_ig = f"https://instagram.com/{ig}" if ig else ""
        resultado.append(
            {
                "sessao_id": int(r["id"]),
                "cliente_id": int(r["cliente_id"]),
                "nome": r["nome"],
                "dia": r["dia"],
                "hora": r["hora"],
                "duracao_min": int(r["duracao_min"]),
                "status": r["status"],
                "descricao": r["descricao"],
                "janela": janela,
                "dias_faltando": dias_faltando,
                "texto_rascunho": texto,
                "url_whats": url_whats,
                "url_instagram": url_ig,
            }
        )
    return resultado


def retoques(conn, dias: int = RETOQUE_DIAS) -> list[dict[str, Any]]:
    """Sessoes feitas ha `dias` dias que ainda nao tem retoque marcado.

    Tattoo tem revisao gratuita por volta de um mes. Sem isso o retoque some
    da tela -- e retoque e receita de retorno que ninguem cobra.
    """
    limite = (date.today() - timedelta(days=int(dias))).isoformat()
    rows = conn.execute(
        "SELECT s.id, s.cliente_id, s.dia, s.duracao_min, s.descricao,"
        " c.nome, c.whats, c.instagram"
        " FROM sessoes s JOIN clientes c ON c.id = s.cliente_id"
        " WHERE s.status = 'feita' AND s.dia <= ?"
        "   AND NOT EXISTS ("
        "     SELECT 1 FROM sessoes r WHERE r.cliente_id = s.cliente_id"
        "       AND r.status = 'retoque'"
        "   )"
        " ORDER BY s.dia ASC",
        (limite,),
    ).fetchall()
    return [
        {
            "sessao_id": int(r["id"]),
            "cliente_id": int(r["cliente_id"]),
            "nome": r["nome"],
            "dia": r["dia"],
            "duracao_min": int(r["duracao_min"]),
            "descricao": r["descricao"],
            "whats": r["whats"],
            "instagram": r["instagram"],
        }
        for r in rows
    ]


def _texto_lembrete(nome: str, janela: str, dia: str, hora: str, descricao: str) -> str:
    primeiro = (nome or "").strip().split(" ", 1)[0] or "tudo bem"
    quando_txt = "hoje" if janela == "hoje" else ("amanhã" if janela == "24h" else f"dia {dia[8:10]}/{dia[5:7]}")
    hora_txt = f" às {hora}" if hora else ""
    arte_txt = f" ({descricao})" if descricao else ""
    return (
        f"Oi, {primeiro}! Passando só pra confirmar nossa sessão{arte_txt} {quando_txt}{hora_txt} "
        f"aqui no estúdio em Curitiba. Lembra de vir alimentado(a), hidratado(a) e com roupa confortável!"
    )


def lembretes_sessao(
    conn,
    dias_horizonte: int = 2,
    agora: date | None = None,
) -> list[dict[str, Any]]:
    """Sessões nos próximos `dias_horizonte` dias (48h / 24h / hoje) com rascunho pronto."""
    base = agora or date.today()
    inicio = base.isoformat()
    fim = (base + timedelta(days=max(0, int(dias_horizonte)))).isoformat()
    rows = conn.execute(
        "SELECT s.id, s.cliente_id, s.dia, s.hora, s.duracao_min, s.status, s.descricao,"
        " c.nome, c.whats, c.instagram"
        " FROM sessoes s JOIN clientes c ON c.id = s.cliente_id"
        " WHERE s.status IN ('planejada', 'sinal_pago', 'retoque')"
        "   AND s.dia >= ? AND s.dia <= ?"
        " ORDER BY s.dia ASC, s.ordem ASC, s.id ASC",
        (inicio, fim),
    ).fetchall()
    resultado: list[dict[str, Any]] = []
    for r in rows:
        dias_faltando = (date.fromisoformat(r["dia"]) - base).days
        janela = "hoje" if dias_faltando == 0 else ("24h" if dias_faltando == 1 else "48h")
        texto = _texto_lembrete(r["nome"], janela, r["dia"], r["hora"], r["descricao"])
        digitos = re.sub(r"\D", "", r["whats"] or "")
        url_whats = f"https://wa.me/{digitos}?text={quote(texto, safe='')}" if digitos else ""
        ig = (r["instagram"] or "").strip().lstrip("@")
        url_ig = f"https://instagram.com/{ig}" if ig else ""
        resultado.append(
            {
                "sessao_id": int(r["id"]),
                "cliente_id": int(r["cliente_id"]),
                "nome": r["nome"],
                "dia": r["dia"],
                "hora": r["hora"],
                "duracao_min": int(r["duracao_min"]),
                "status": r["status"],
                "descricao": r["descricao"],
                "janela": janela,
                "dias_faltando": dias_faltando,
                "texto_rascunho": texto,
                "url_whats": url_whats,
                "url_instagram": url_ig,
            }
        )
    return resultado
