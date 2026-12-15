"""Lista de clientes por categoria, usada para reabordagem.

Onde os dados moram:
    * a lista viva fica na tabela `clientes` do banco do atendimento
      (`atendimento.db`, ao lado deste arquivo);
    * `clientes.csv` foi a fonte inicial e continua como backup. Ele e
      importado uma unica vez -- o marcador `clientes_importados` no banco
      garante que rodar o painel de novo nunca duplique a lista.

As categorias e os textos de reabordagem vivem aqui, em um lugar so: o painel
le isso pela API em vez de repetir os textos no JavaScript. Editar a mensagem
e editar a categoria e mexer neste arquivo.

Convencao do texto: `{nome}` recebe o primeiro nome do cliente e `{ideia}` o
campo `ideia` da ficha. Sem ideia cadastrada, o marcador fica visivel para
lembrar o que preencher antes de mandar.
"""

from __future__ import annotations

import csv
import logging
import re
from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any

from . import agenda, db, interacoes, publicacoes

LOG = logging.getLogger("atendimento")

CSV_PATH = Path(__file__).resolve().parent / "clientes.csv"

META_IMPORTADO = "clientes_importados"
MARCADOR_IDEIA = "[ideia da tattoo]"

LINK_PROJETOS_EXCLUSIVOS = (
    "https://drive.google.com/file/d/1tsybYMSdPNqK9_eX2Bh6gxLTRZYVn8x_/view?usp=sharing"
)

# Ordem de prioridade na tela, nao ordem alfabetica. Os novosLead vem
# primeiro: e a unica fila que cresce sozinha -- as outras tres so se
# alimentam de quem ja passou por aqui. Os Lead nunca tatuar nao tem
# historico com voce, entao a mensagem NAO pode lembrar de nada (ao
# contrario das outras quatro, que todas abrem com "lembrei de voce").
CATEGORIAS: tuple[dict[str, str], ...] = (
    {
        "id": "novos_leads",
        "rotulo": "Novos contatos",
        "curta": "nunca tatuei — ainda em aberto",
        "mensagem": (
            "Oi, {nome}! Fica à vontade pra me chamar aqui. Se tiver uma ideia "
            "— mesmo solta, sem referência nenhuma — me conta que eu te digo se "
            "dá pra fazer e quanto tempo leva."
        ),
    },
    {
        "id": "tatuaram_recentemente",
        "rotulo": "Tatuaram recentemente",
        "curta": "acabaram de tatuar",
        "mensagem": (
            "Oi, {nome}! Separei alguns projetos autorais exclusivos pra fechar "
            "o ano com uma condição especial pra quem já tatua comigo — lembrei "
            "de você. Posso te mandar pra você dar uma olhada?"
        ),
    },
    {
        "id": "perguntaram_e_nao_agendaram",
        "rotulo": "Perguntaram e não agendaram",
        "curta": "interesse sem data marcada",
        "mensagem": (
            "Oi, {nome}! Você tinha me chamado sobre {ideia}. Separei também uma "
            "seleção de projetos autorais prontos pra ir pra pele agora no fim de "
            "ano, com condição especial. Quer ver ou retomamos aquela ideia?"
        ),
    },
    {
        "id": "sumiram_depois_do_orcamento",
        "rotulo": "Sumiram depois do orçamento",
        "curta": "orçamento enviado, sem resposta",
        "mensagem": (
            "Oi, {nome}! Ficou alguma dúvida sobre o orçamento da {ideia}? Também "
            "abri uma seleção de projetos exclusivos prontos pra fechar o ano com "
            "condição especial — se quiser dar uma olhada, me avisa que eu te mando."
        ),
    },
    {
        "id": "clientes_antigos",
        "rotulo": "Clientes antigos",
        "curta": "podem voltar com condição",
        "mensagem": (
            "Oi, {nome}! Separei alguns projetos autorais exclusivos pra fechar "
            "o ano com uma condição especial só pra alguns clientes meus — lembrei "
            "de você. Posso te mandar pra você dar uma olhada?"
        ),
    },
)

CATEGORIA_PADRAO = CATEGORIAS[0]["id"]

# Situacao do contato: onde a conversa parou. Complementa a categoria -- a
# categoria diz COMO foi o cliente (tatua recentemente, sumiu do orcamento),
# a situacao diz ONDE a conversa esta agora. As duas sao independentes: um
# cliente de "tatuaram recentemente" pode estar em qualquer situacao.
#
# A ordem importa: e a ordem em que uma conversa normalmente anda, do
# primeiro toque ate o fim. O painel agrupa por essa ordem.
SITUACOES: tuple[dict[str, str], ...] = (
    # --- antes da conversa ---------------------------------------------
    {
        "id": "nao_contatado",
        "rotulo": "Nao contatei",
        "curta": "a mensagem nem foi enviada",
        "fechado": "0",
        "etapa": "conversa",
    },
    {
        "id": "aguardando",
        "rotulo": "Aguardando resposta",
        "curta": "mandei, ele nao respondeu",
        "fechado": "0",
        "etapa": "conversa",
    },
    # --- a conversa aconteceu -----------------------------------------
    {
        "id": "respondeu",
        "rotulo": "Respondeu com interesse",
        "curta": "topou ver, aguardando o esboco",
        "fechado": "0",
        "etapa": "conversa",
    },
    {
        "id": "sem_interesse",
        "rotulo": "Respondeu sem interesse",
        "curta": "respondeu, mas nao mordeu -- nao insistir",
        "fechado": "0",
        "etapa": "conversa",
    },
    {
        "id": "mostrei",
        "rotulo": "Mostrei o desenho",
        "curta": "recebeu a arte, decidindo",
        "fechado": "0",
        "etapa": "conversa",
    },
    {
        "id": "sem_grana",
        "rotulo": "Quer mas nao pode agora",
        "curta": "sem condicao neste mes -- nao pressionar",
        "fechado": "0",
        "etapa": "conversa",
    },
    # --- negocio fechado, obra em andamento ---------------------------
    # A partir daqui o dinheiro ja ta em jogo: o valor total existe e o
    # saldo pendente e o que dói. Sao os estados que montam a agenda.
    {
        "id": "combinado",
        "rotulo": "Combinado",
        "curta": "fechado, aguardando o sinal",
        "fechado": "0",
        "etapa": "agenda",
    },
    {
        "id": "pago",
        "rotulo": "Pagou, falta tatuar",
        "curta": "sinal na mao -- MARCAR A DATA",
        "fechado": "0",
        "etapa": "agenda",
    },
    {
        "id": "agendado",
        "rotulo": "Agendado",
        "curta": "data marcada, esperando o dia",
        "fechado": "0",
        "etapa": "agenda",
    },
    # --- obra entregue --------------------------------------------------
    {
        "id": "tatuei",
        "rotulo": "Tatuei",
        "curta": "feito -- cobrar o restante e cuidar da cicatriz",
        "fechado": "0",
        "etapa": "pos",
    },
    {
        "id": "fechado",
        "rotulo": "Quitado",
        "curta": "pago inteiro e entregue -- cliente da casa",
        "fechado": "1",
        "etapa": "pos",
    },
    # --- fim de conversa sem obra --------------------------------------
    {
        "id": "perdido",
        "rotulo": "Nao deu certo",
        "curta": "recusou ou sumiu -- deixar quieto",
        "fechado": "1",
        "etapa": "pos",
    },
    {
        "id": "bloqueado",
        "rotulo": "Bloqueado",
        "curta": "bloqueado -- historico preservado, nao reimportar nem disparar",
        "fechado": "1",
        "etapa": "pos",
    },
)

# Ordem das etapas, do começo ao fim do relacionamento. O painel usa para
# agrupar as situacoes em tres faixas legiveis em vez de despejar 11
# botoes soltos na tela.
ETAPAS: tuple[dict[str, str], ...] = (
    {"id": "conversa", "rotulo": "Antes de fechar"},
    {"id": "agenda", "rotulo": "Na agenda"},
    {"id": "pos", "rotulo": "Depois"},
)

SITUACAO_PADRAO = SITUACOES[0]["id"]

_TABELA = """
CREATE TABLE IF NOT EXISTS clientes (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    nome            TEXT NOT NULL,
    categoria       TEXT NOT NULL,
    situacao        TEXT NOT NULL DEFAULT '',
    instagram       TEXT NOT NULL DEFAULT '',
    whats           TEXT NOT NULL DEFAULT '',
    ultima_tatuagem TEXT NOT NULL DEFAULT '',
    ideia           TEXT NOT NULL DEFAULT '',
    observacao      TEXT NOT NULL DEFAULT '',
    valor_total     TEXT NOT NULL DEFAULT '',
    valor_pago      TEXT NOT NULL DEFAULT '',
    criado_em       TEXT NOT NULL DEFAULT ''
);
"""

# Os indices ficam fora do script da tabela de proposito. Um banco antigo nao
# tem a coluna `situacao` ainda, e `CREATE INDEX ... ON clientes(situacao)`
# falha antes da migration ter chance de adicionar a coluna. Rodando a
# migration primeiro, os dois cabem no mesmo caminho.
_INDICES = (
    "CREATE INDEX IF NOT EXISTS idx_clientes_categoria ON clientes(categoria, nome)",
    "CREATE INDEX IF NOT EXISTS idx_clientes_situacao ON clientes(situacao)",
)

# Colunas adicionadas depois da primeira versao. SQLite nao tem
# "ADD COLUMN IF NOT EXISTS", entao a migration le `PRAGMA table_info` e so
# cria o que falta. Rodar quantas vezes quiser e seguro.
_COLUNAS_NOVAS = {
    "situacao": "TEXT NOT NULL DEFAULT ''",
    "valor_total": "TEXT NOT NULL DEFAULT ''",
    "valor_pago": "TEXT NOT NULL DEFAULT ''",
    # A espinha do trabalho: sem data de proxima acao a lista e alfabetica, e
    # "aguardando resposta" nunca vence -- vira caixa cega.
    "proxima_acao": "TEXT NOT NULL DEFAULT ''",
    "proxima_acao_em": "TEXT NOT NULL DEFAULT ''",
    # Autorizacao de uso de imagem: fica registada para saber de quem se
    # pode mostrar o trabalho.
    "consentimento": "INTEGER NOT NULL DEFAULT 0",
    "consentimento_em": "TEXT NOT NULL DEFAULT ''",
    "atualizado_em": "TEXT NOT NULL DEFAULT ''",
}

# Texto de dinheiro e guardado como string de proposito. "700", "R$ 700",
# "2x350" e "a combinar" sao todos anotacoes legitimas de quem trabalha
# com sinal de 50%, e nenhum deles precisa virar float -- o campo serve
# para lembrar, nao para fazer contabilidade. Quem quiser somar preenche
# so com numero.
_NUMERO = r"\d+(?:[.,]\d+)*"


def _numero(bruto: str) -> float | None:
    """Converte um numero escrito para float, respeitando milhar e decimal.

    "1.200" e' milhar; "700.50" e' decimal; "1.200,50" tem os dois. Quando
    so' ha' um separador, o formato decide: ponto com grupos de tres e'
    milhar, qualquer outro caso e' decimal.
    """
    texto = bruto.strip()
    if not texto:
        return None
    if "," in texto and "." in texto:
        if texto.rfind(",") > texto.rfind("."):
            texto = texto.replace(".", "").replace(",", ".")
        else:
            texto = texto.replace(",", "")
    elif "," in texto:
        texto = texto.replace(",", ".")
    elif re.fullmatch(r"\d{1,3}(?:\.\d{3})+", texto):
        texto = texto.replace(".", "")
    try:
        return float(texto)
    except ValueError:
        return None


def valor_numerico(texto: str) -> float | None:
    """Extrai o valor de um texto de dinheiro.

    Aceita "700", "R$ 700", "700,50", "1.200", "1.200,50" e parcelas como
    "2x350" (2 vezes 350 = 700). Devolve None quando nao ha numero nenhum
    ("a combinar", "", "depois falamos").
    """
    limpo = str(texto or "")
    parcelado = re.search(rf"({_NUMERO})\s*[xX×]\s*({_NUMERO})", limpo)
    if parcelado:
        vezes = _numero(parcelado.group(1))
        valor = _numero(parcelado.group(2))
        if vezes is not None and valor is not None:
            return round(vezes * valor, 2)
    achado = re.search(_NUMERO, limpo)
    return _numero(achado.group(0)) if achado else None


def migrar_schema(conn) -> list[str]:
    """Cria a tabela se preciso e adiciona colunas novas a bancos antigos.

    Devolve a lista de colunas criadas nesta chamada (vazia se ja estava tudo).
    """
    conn.executescript(_TABELA)
    existentes = {
        linha["name"] for linha in conn.execute("PRAGMA table_info(clientes)")
    }
    criadas = []
    for coluna, tipo in _COLUNAS_NOVAS.items():
        if coluna in existentes:
            continue
        conn.execute(f"ALTER TABLE clientes ADD COLUMN {coluna} {tipo}")
        criadas.append(coluna)
    conn.commit()
    for indice in _INDICES:
        conn.execute(indice)
    conn.commit()
    return criadas

_CAMPOS_TEXTO = (
    ("instagram", 60),
    ("whats", 40),
    ("ultima_tatuagem", 20),
    ("ideia", 300),
    ("observacao", 500),
    ("valor_total", 40),
    ("valor_pago", 40),
    # Plano 0 (inicio): captura do Ato 1 / ficha
    ("tema", 120),
    ("regiao_corpo", 120),
    ("tamanho_aproximado", 60),
    ("foto_regiao", 300),
    ("referencias", 400),
    ("serie", 60),
    ("origem", 60),
    ("data_origem", 20),
    ("email", 120),
    ("telefone", 40),
    ("endereco", 200),
    ("grupo_campanha", 60),
)

# nomes aceitos na planilha para os dois contatos
_ALIAS_CONTATO = {
    "instagram": ("instagram", "ig", "user", "usuario"),
    "whats": ("whats", "whatsapp", "telefone", "tel", "celular", "fone"),
}


@dataclass
class Cliente:
    id: int
    nome: str
    categoria: str
    situacao: str = ""
    instagram: str = ""
    whats: str = ""
    ultima_tatuagem: str = ""
    ideia: str = ""
    observacao: str = ""
    valor_total: str = ""
    valor_pago: str = ""
    criado_em: str = ""
    proxima_acao: str = ""
    proxima_acao_em: str = ""
    consentimento: int = 0
    consentimento_em: str = ""
    atualizado_em: str = ""
    # Plano 0 (inicio)
    tema: str = ""
    regiao_corpo: str = ""
    tamanho_aproximado: str = ""
    foto_regiao: str = ""
    referencias: str = ""
    serie: str = ""
    origem: str = ""
    data_origem: str = ""
    email: str = ""
    telefone: str = ""
    endereco: str = ""
    grupo_campanha: str = ""

    @property
    def situacao_valida(self) -> str:
        """A situacao gravada, ou a padrao quando vazia ou desconhecida."""
        return self.situacao if self.situacao in ids_situacoes() else SITUACAO_PADRAO

    @property
    def situacao_fechada(self) -> bool:
        """True quando a conversa chegou num fim (fechado ou nao deu certo).

        Sao os estados em que o cliente sai da fila de trabalho: nao ha nada
        a fazer a nao ser lembrar que ele existe.
        """
        return any(
            s["id"] == self.situacao_valida and s["fechado"] == "1"
            for s in SITUACOES
        )

    @property
    def proxima_vencida(self) -> bool:
        """True quando a proxima acao ja venceu.

        Vazio nao vence -- so nao foi marcado. A comparacao e feita por
        instante, nao por string: datas gravadas em formatos diferentes nao
        podem dar falso negativo.
        """
        if not self.proxima_acao_em:
            return False
        try:
            quando = datetime.fromisoformat(str(self.proxima_acao_em).replace("Z", "+00:00"))
        except ValueError:
            return False
        if quando.tzinfo is None:
            quando = quando.replace(tzinfo=timezone.utc)
        return quando <= db.utcnow()

    @property
    def consentimento_ok(self) -> bool:
        """Autorizado a usar imagem deste cliente."""
        return bool(self.consentimento)

    # -- dinheiro --------------------------------------------------------
    # Tattou com sinal de 50%: no dia da tatuagem sobra metade a receber.
    # Sao tres numeros, nao um -- e o do meio e o que dói, porque a venda
    # ja aconteceu e o dinheiro ainda nao.

    @property
    def total_num(self) -> float | None:
        return valor_numerico(self.valor_total)

    @property
    def pago_num(self) -> float | None:
        return valor_numerico(self.valor_pago)

    @property
    def saldo_num(self) -> float | None:
        """Quanto ainda tem a receber. None se algum dos lados nao tem numero.

        Sem isso nao da pra saber se a venda esta quitada. E o saldo que
        some -- nunca o total -- e o valor que voce precisa enxergar.
        """
        total, pago = self.total_num, self.pago_num
        if total is None:
            return None
        return total - (pago or 0.0)

    @property
    def quitar(self) -> bool:
        """True quando nao ha mais nada a receber."""
        saldo = self.saldo_num
        return saldo is not None and saldo <= 0

    @classmethod
    def from_row(cls, row) -> "Cliente":
        return cls(**{campo: row[campo] for campo in cls.__dataclass_fields__})

    @property
    def primeiro_nome(self) -> str:
        """Como chamar o cliente na mensagem.

        Nome proprio completo vira primeiro nome (`Murilo Aleixo` -> `Murilo`).
        Apelido curto de uma ou duas letras (`j verons`, `ia`) fica inteiro,
        porque `Oi, j!` parece erro de sistema, nao recado.
        """
        partes = self.nome.strip().split()
        if not partes:
            return ""
        return partes[0] if len(partes[0]) >= 3 else " ".join(partes)

    def to_json(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "nome": self.nome,
            "categoria": self.categoria,
            "situacao": self.situacao_valida,
            "situacao_fechada": self.situacao_fechada,
            "proxima_acao": self.proxima_acao,
            "proxima_acao_em": self.proxima_acao_em,
            "proxima_vencida": self.proxima_vencida,
            "consentimento": self.consentimento_ok,
            "consentimento_em": self.consentimento_em,
            "atualizado_em": self.atualizado_em,
            "instagram": self.instagram,
            "whats": self.whats,
            "ultima_tatuagem": self.ultima_tatuagem,
            "ideia": self.ideia,
            "tema": self.tema,
            "regiao_corpo": self.regiao_corpo,
            "tamanho_aproximado": self.tamanho_aproximado,
            "foto_regiao": self.foto_regiao,
            "referencias": self.referencias,
            "serie": self.serie,
            "origem": self.origem,
            "data_origem": self.data_origem,
            "email": self.email,
            "telefone": self.telefone,
            "endereco": self.endereco,
            "grupo_campanha": self.grupo_campanha,
            "observacao": self.observacao,
            "valor_total": self.valor_total,
            "valor_pago": self.valor_pago,
            "total_num": self.total_num,
            "pago_num": self.pago_num,
            "saldo_num": self.saldo_num,
            "quitar": self.quitar,
            "etapa": situacao_info(self.situacao_valida)["etapa"],
            "aviso_valor": aviso_valor(self),
            "criado_em": self.criado_em,
            "primeiro_nome": self.primeiro_nome,
            "perfil": self.perfil,
            "link": self.link,
            "mensagem": montar_mensagem(self.categoria, self.primeiro_nome, self.ideia),
            "mensagem_projetos": montar_mensagem_projetos(self.primeiro_nome),
        }

    @property
    def perfil(self) -> str:
        """@usuario limpo, sem o @ inicial. Vazio quando nao informado."""
        return self.instagram.strip().lstrip("@").strip()

    @property
    def link(self) -> str:
        """Link do perfil, para abrir em outra aba. Vazio sem @ cadastrado."""
        perfil = self.perfil
        return f"https://instagram.com/{perfil}" if perfil else ""


# ------------------------------------------------------------------ categorias


def categorias() -> list[dict[str, str]]:
    return [dict(c) for c in CATEGORIAS]


def ids_categorias() -> list[str]:
    return [c["id"] for c in CATEGORIAS]


def categoria_valida(categoria: str) -> bool:
    return categoria in ids_categorias()


def rotulo(categoria: str) -> str:
    for c in CATEGORIAS:
        if c["id"] == categoria:
            return c["rotulo"]
    return categoria


# ------------------------------------------------------------------ situacoes


def situacoes() -> list[dict[str, str]]:
    return [dict(s) for s in SITUACOES]


def ids_situacoes() -> list[str]:
    return [s["id"] for s in SITUACOES]


def situacao_valida(situacao: str) -> bool:
    return situacao in ids_situacoes()


def situacao_info(situacao: str) -> dict[str, str]:
    """Dados de uma situacao. Situacao vazia ou desconhecida cai na padrao."""
    for s in SITUACOES:
        if s["id"] == situacao:
            return dict(s)
    return dict(SITUACOES[0])


def situacoes_por_etapa() -> list[dict[str, Any]]:
    """Situacoes agrupadas nas tres etapas do relacionamento.

    Onze botoes soltos nao sao leitura, sao ruido. Agrupado em tres faixas
    ("antes de fechar", "na agenda", "depois") da para ver de relance que
    o que importa agora e o meio -- e e ele que tem dinheiro em jogo.
    """
    grupos = []
    for etapa in ETAPAS:
        itens = [dict(s) for s in SITUACOES if s["etapa"] == etapa["id"]]
        grupos.append({**etapa, "situacoes": itens})
    return grupos


# Situacao -> quanto do valor total deveria estar pago quando ela comeca.
# Um sinal de 50% significa que a metade do dinheiro entra ANTES da sessao.
# Serve para o painel avisar quando os numeros nao batem com o estado --
# por exemplo "pago, falta tatuar" com o sinal inteiro bloqueado.
PAGAMENTO_ESPERADO: dict[str, str] = {
    "combinado": "0",
    "pago": "parcial",
    "agendado": "parcial",
    "tatuei": "total",
    "fechado": "total",
}


def aviso_valor(cliente: "Cliente") -> str | None:
    """Texto curto quando valor e situacao nao combinam. None se tudo certo.

    Erro comum de quem trabalha com sinal: marcar "pagou" e esquecer de
    clicar no campo do valor. A venda ta andando mas o painel mostra o
    dinheiro como se ainda nao tivesse entrado.
    """
    if cliente.situacao_valida not in PAGAMENTO_ESPERADO:
        return None
    esperado = PAGAMENTO_ESPERADO[cliente.situacao_valida]
    if cliente.total_num is None:
        return "sem valor anotado"

    pago = cliente.pago_num
    if esperado == "0" and (pago or 0) > 0:
        return "pagou, mas a situacao ainda nao chegou na agenda"
    if esperado in ("parcial", "total"):
        if pago is None:
            return "situacao de agenda, mas o sinal nao foi anotado"
        if esperado == "total" and not cliente.quitar:
            saldo = cliente.saldo_num or 0
            return f"falta R$ {saldo:.0f} para quitar"
    return None


def montar_mensagem(categoria: str, nome: str, ideia: str = "") -> str:
    """Texto de reabordagem com `{nome}` e `{ideia}` preenchidos."""
    texto = next(
        (c["mensagem"] for c in CATEGORIAS if c["id"] == categoria),
        "",
    )
    if not texto:
        return ""
    return texto.format(
        nome=(nome or "").strip() or "tudo bem",
        ideia=(ideia or "").strip() or MARCADOR_IDEIA,
    )


def montar_mensagem_projetos(nome: str) -> str:
    """Texto de Ato 2: entrega do link do PDF de Projetos Exclusivos (Drive)."""
    primeiro = (nome or "").strip()
    if primeiro:
        primeiro = primeiro[0].upper() + primeiro[1:]
    saudacao = f"Massa, {primeiro}!" if primeiro else "Massa!"
    return (
        f"{saudacao} Separei uma seleção de projetos exclusivos que quero muito levar "
        f"pra pele agora nesse fim de ano, com uma condição especial.\n\n"
        f"Tá aqui o arquivo com os desenhos disponíveis:\n"
        f"{LINK_PROJETOS_EXCLUSIVOS}\n\n"
        f"Dá uma olhada sem pressa — se algum bater forte aí, me fala qual te chamou "
        f"atenção e onde você imagina no corpo que a gente já ajusta tamanho e data."
    )


# ---------------------------------------------------------------------- banco


def garantir_schema(conn) -> None:
    migrar_schema(conn)
    interacoes.garantir_schema(conn)
    agenda.garantir_schema(conn)


def listar(conn) -> list[Cliente]:
    """Todos os clientes, na ordem de trabalho.

    A categoria manda (a ordem de CATEGORIAS, nao a alfabetica -- "Novos
    contatos" fica em cima porque e a unica fila que cresce sozinha). Dentro
    dela, a situacao; e dentro da situacao, quem tem a proxima acao mais
    atrasada. Quem nao tem data marcada vai para o fim do grupo.
    """
    rows = conn.execute("SELECT * FROM clientes").fetchall()
    ordem_situacao = {s["id"]: i for i, s in enumerate(SITUACOES)}
    ordem_categoria = {c["id"]: i for i, c in enumerate(CATEGORIAS)}
    clientes = [Cliente.from_row(r) for r in rows]
    return sorted(
        clientes,
        key=lambda c: (
            ordem_categoria.get(c.categoria, 99),
            ordem_situacao.get(c.situacao_valida, 0),
            (1, "") if not c.proxima_acao_em else (0, c.proxima_acao_em),
            c.nome.casefold(),
        ),
    )


def vencidos(conn, agora=None) -> list[Cliente]:
    """Clientes com a proxima acao ja vencida -- a fila do "Hoje".

    A mais atrasada primeiro: quem espera ha mais tempo aparece no topo. So
    entram os que tem data marcada; ficha sem proxima acao nao "venceu", so
    nunca foi marcada.
    """
    momento = db.iso(agora) if agora else db.iso()
    rows = conn.execute(
        "SELECT * FROM clientes WHERE proxima_acao_em != '' AND proxima_acao_em <= ?"
        " ORDER BY proxima_acao_em ASC",
        (momento,),
    ).fetchall()
    return [Cliente.from_row(r) for r in rows]


def contar(conn) -> dict[str, int]:
    total: dict[str, int] = {c["id"]: 0 for c in CATEGORIAS}
    for linha in conn.execute(
        "SELECT categoria, COUNT(*) AS n FROM clientes GROUP BY categoria"
    ):
        total[linha["categoria"]] = int(linha["n"])
    return total


def resumo_financeiro(conn) -> dict[str, Any]:
    """Somatorio do dinheiro em jogo nas fichas e resumo da semana corrente."""
    total = pago = 0.0
    a_receber: list[dict[str, Any]] = []
    fichas_com_valor = 0
    quitadas = 0
    vencido_total = 0.0
    vencido_count = 0
    agora_iso = db.iso()
    por_cliente: dict[int, tuple[float, float]] = {}

    for linha in conn.execute(
        "SELECT id, nome, situacao, valor_total, valor_pago, proxima_acao_em FROM clientes"
    ):
        total_num = valor_numerico(linha["valor_total"])
        if total_num is None:
            continue
        fichas_com_valor += 1
        total += total_num
        pago_num = valor_numerico(linha["valor_pago"]) or 0.0
        pago += pago_num
        por_cliente[int(linha["id"])] = (total_num, pago_num)
        saldo = total_num - pago_num
        if saldo > 0:
            prox_em = str(linha["proxima_acao_em"] or "")
            vencida = bool(prox_em and prox_em <= agora_iso)
            if vencida:
                vencido_total += saldo
                vencido_count += 1
            a_receber.append(
                {
                    "id": linha["id"],
                    "nome": linha["nome"],
                    "situacao": linha["situacao"] or SITUACAO_PADRAO,
                    "saldo": round(saldo, 2),
                    "total": total_num,
                    "pago": pago_num,
                    "proxima_acao_em": prox_em,
                    "vencida": vencida,
                }
            )
        else:
            quitadas += 1

    # Resumo da semana corrente (segunda a domingo)
    hoje_d = date.today()
    inicio_sem = (hoje_d - timedelta(days=hoje_d.weekday())).isoformat()
    fim_sem = (hoje_d - timedelta(days=hoje_d.weekday()) + timedelta(days=6)).isoformat()
    sessoes_sem = agenda.listar(conn, de=inicio_sem, ate=fim_sem)
    ativas_sem = [s for s in sessoes_sem if s.status != "cancelada"]
    contratado_sem = 0.0
    entrou_sem = 0.0
    clientes_sem_vistos: set[int] = set()
    for s in ativas_sem:
        s_total = valor_numerico(s.valor_total)
        s_sinal = valor_numerico(s.valor_sinal)
        cli_tot, cli_pag = por_cliente.get(s.cliente_id, (0.0, 0.0))
        if s_total is not None:
            contratado_sem += s_total
        elif s.cliente_id not in clientes_sem_vistos:
            contratado_sem += cli_tot
        if s_sinal is not None:
            entrou_sem += s_sinal
        elif s.status in ("sinal_pago", "feita") and s.cliente_id not in clientes_sem_vistos:
            entrou_sem += cli_pag
        clientes_sem_vistos.add(s.cliente_id)

    a_receber.sort(key=lambda x: (0 if x["vencida"] else 1, -x["saldo"]))
    return {
        "total": round(total, 2),
        "pago": round(pago, 2),
        "a_receber": round(total - pago, 2),
        "a_receber_count": len(a_receber),
        "pendentes": a_receber[:15],
        "fichas_com_valor": fichas_com_valor,
        "quitadas": quitadas,
        "agenda": resumo_agenda(conn),
        "semana": {
            "inicio": inicio_sem,
            "fim": fim_sem,
            "sessoes": len(ativas_sem),
            "contratado": round(contratado_sem, 2),
            "entrou": round(entrou_sem, 2),
            "a_receber": round(max(0.0, contratado_sem - entrou_sem), 2),
            "vencido": round(vencido_total, 2),
            "vencido_count": vencido_count,
        },
    }


def resumo_agenda(conn) -> dict[str, Any]:
    """A agenda das proximas semanas: quem ja pagou e ainda nao foi tatuado.

    E o resumo que responde a pergunta que o "total ganho" nao responde:
    o que eu tenho pra fazer, e quando. Quem pagou e continua em "falta
    tatuar" tem dinheiro nao guardado -- se nao for marcado, o dinheiro
    fica parado e a agenda some.
    """
    por_situacao: dict[str, int] = {}
    somas: dict[str, float] = {}
    fichas: list[dict[str, Any]] = []

    for linha in conn.execute(
        "SELECT id, nome, situacao, valor_total, valor_pago, ultima_tatuagem"
        " FROM clientes"
    ):
        sid = linha["situacao"] or SITUACAO_PADRAO
        if sid not in ids_situacoes():
            sid = SITUACAO_PADRAO
        if sid not in PAGAMENTO_ESPERADO:
            continue
        por_situacao[sid] = por_situacao.get(sid, 0) + 1
        total_num = valor_numerico(linha["valor_total"]) or 0.0
        pago_num = valor_numerico(linha["valor_pago"]) or 0.0
        somas[sid] = somas.get(sid, 0.0) + (total_num - pago_num)
        fichas.append(
            {
                "id": linha["id"],
                "nome": linha["nome"],
                "situacao": sid,
                "data": linha["ultima_tatuagem"],
                "saldo": total_num - pago_num,
            }
        )

    return {
        "por_situacao": por_situacao,
        "saldos": {k: round(v, 2) for k, v in somas.items()},
        # Quem pagou e ainda nao tem data marcada: a fila que dói.
        "sem_data": [
            f for f in fichas
            if f["situacao"] == "pago" and not f["data"]
        ],
        "total_agendado": len(fichas),
    }


def contar_situacoes(conn) -> dict[str, int]:
    """Quantos clientes em cada situacao. Situacao vazia conta como padrao."""
    total: dict[str, int] = {s["id"]: 0 for s in SITUACOES}
    for linha in conn.execute("SELECT situacao, COUNT(*) AS n FROM clientes GROUP BY situacao"):
        chave = linha["situacao"] or SITUACAO_PADRAO
        if chave not in total:
            chave = SITUACAO_PADRAO
        total[chave] += int(linha["n"])
    return total


def pegar(conn, cliente_id: int) -> Cliente | None:
    if not cliente_id:
        return None
    row = conn.execute("SELECT * FROM clientes WHERE id = ?", (cliente_id,)).fetchone()
    return Cliente.from_row(row) if row else None


def _campo(valor: Any, limite: int = 200) -> str:
    return str(valor or "").strip()[:limite]


def _verdade(valor: Any) -> bool:
    """Aceita True, 1, '1', 'sim', 'true' -- o que vier do formulario."""
    if isinstance(valor, bool):
        return valor
    return str(valor or "").strip().lower() in ("1", "true", "sim", "yes", "on")


def _iso_ou_vazio(valor: Any) -> str:
    """Normaliza uma data ISO para UTC. Vazio ou invalido viram ''."""
    texto = str(valor or "").strip()
    if not texto:
        return ""
    try:
        parsed = datetime.fromisoformat(texto.replace("Z", "+00:00"))
    except ValueError:
        return ""
    if parsed.tzinfo is None:
        parsed = parsed.astimezone()
    return db.iso(parsed)


def adicionar(conn, nome: str, categoria: str = CATEGORIA_PADRAO) -> Cliente:
    alvo = _campo(nome, 120)
    if not alvo:
        raise ValueError("nome obrigatorio")
    if not categoria_valida(categoria):
        categoria = CATEGORIA_PADRAO
    cur = conn.execute(
        "INSERT INTO clientes(nome, categoria, situacao, criado_em, atualizado_em)"
        " VALUES(?,?,?,?,?)",
        (alvo, categoria, SITUACAO_PADRAO, db.iso(), db.iso()),
    )
    conn.commit()
    criado = pegar(conn, int(cur.lastrowid))
    if criado is None:  # pragma: no cover - a linha acabou de ser inserida
        raise RuntimeError("cliente nao encontrado apos insert")
    return criado


def atualizar(conn, cliente_id: int, campos: dict[str, Any]) -> Cliente | None:
    """Atualiza apenas os campos enviados; `categoria` invalida vira padrao.

    Mudar a situacao grava uma linha em `interacoes` automaticamente: o
    historico nao pode depender de alguem lembrar de registra-lo.
    """
    alvo = pegar(conn, cliente_id)
    if alvo is None:
        return None

    valores: list[Any] = []
    fragments: list[str] = []

    if "nome" in campos:
        valores.append(_campo(campos["nome"], 120))
        fragments.append("nome = ?")
    if "categoria" in campos:
        categoria = _campo(campos["categoria"], 60)
        valores.append(categoria if categoria_valida(categoria) else alvo.categoria)
        fragments.append("categoria = ?")

    situacao_antes = alvo.situacao_valida
    situacao_depois = ""
    if "situacao" in campos:
        situacao = _campo(campos["situacao"], 40)
        # Situacao vazia e valida de proposito: volta o cliente para a fila
        # de trabalho sem precisar saber qual era a anterior.
        situacao_depois = situacao if (situacao == "" or situacao_valida(situacao)) else ""
        valores.append(situacao_depois)
        fragments.append("situacao = ?")

    if "instagram" in campos:
        valores.append(_perfil(campos["instagram"]))
        fragments.append("instagram = ?")

    for campo, limite in _CAMPOS_TEXTO:
        if campo == "instagram":
            continue
        if campo in campos:
            valores.append(_campo(campos[campo], limite))
            fragments.append(f"{campo} = ?")

    if "proxima_acao" in campos:
        valores.append(_campo(campos["proxima_acao"], 20))
        fragments.append("proxima_acao = ?")
    if "proxima_acao_em" in campos:
        valores.append(_iso_ou_vazio(campos["proxima_acao_em"]))
        fragments.append("proxima_acao_em = ?")
    if "consentimento" in campos:
        autoriza = _verdade(campos["consentimento"])
        valores.append(1 if autoriza else 0)
        fragments.append("consentimento = ?")
        valores.append(db.iso() if autoriza else "")
        fragments.append("consentimento_em = ?")

    if not fragments:
        return alvo

    # Toda escrita carimba quando aconteceu.
    valores.append(db.iso())
    fragments.append("atualizado_em = ?")

    valores.append(cliente_id)
    conn.execute(f"UPDATE clientes SET {', '.join(fragments)} WHERE id = ?", valores)
    conn.commit()

    if situacao_depois and situacao_depois != situacao_antes:
        interacoes.registrar(
            conn,
            cliente_id,
            "mudanca",
            situacao_antes=situacao_antes,
            situacao_depois=situacao_depois,
        )

    if _verdade(campos.get("dm_enviada")):
        interacoes.registrar(
            conn,
            cliente_id,
            "mensagem",
            canal="instagram",
            direcao="saiu",
            texto=_campo(campos.get("dm_texto"), 500)
            or "DM enviada (conector externo)",
            situacao_antes=situacao_antes,
            situacao_depois=situacao_depois,
        )

    return pegar(conn, cliente_id)


def aplicar_classificacao(conn, cliente_id: int, classificacao: str) -> str | None:
    """Regras de mudanca de estado (§6) a partir de uma resposta classificada.

    A classificacao tem de ser confirmada (nao inventada) — quem chama ja'
    a validou. Devolve a situacao nova, ou None quando nada muda.

    Travas (nao negociar):
    - `reacao` (curtida sozinha) e '' (sem classificacao) NAO mudam o estado.
    - `perdido` e `bloqueado` NUNCA sao automaticos (so' com a palavra do Marcus).
    - `valor_total` e `valor_pago` NUNCA mudam por resposta (esta funcao so'
      toca na `situacao`, via `atualizar`, que grava a `mudanca` na timeline).
    - A mudanca para `respondeu` so' vale de `aguardando`/`mostrei` (nao ha'
      regressao de `combinado`/`pago`/`agendado` para tras).
    """
    valor = str(classificacao or "").strip().lower()
    if valor in ("", "reacao"):
        return None
    alvo = pegar(conn, cliente_id)
    if alvo is None:
        return None
    atual = alvo.situacao_valida

    nova: str | None = None
    if valor in ("interessado", "respondeu", "duvida"):
        if atual in ("aguardando", "mostrei"):
            nova = "respondeu"
    elif valor == "sem_interesse":
        if atual != "sem_interesse":
            nova = "sem_interesse"
    elif valor == "sem_grana":
        if atual != "sem_grana":
            nova = "sem_grana"
    else:
        return None

    if nova is None or nova == atual:
        return None
    atualizado = atualizar(conn, cliente_id, {"situacao": nova})
    return atualizado.situacao_valida if atualizado else None


def remover(conn, cliente_id: int) -> bool:
    """Remove a ficha e o que pende dela.

    Cascata explicita: o SQLite nao aceita FOREIGN KEY adicionada por ALTER
    TABLE, entao as tabelas que nasceram depois da `clientes` nao tem
    constraint -- a integridade fica aqui.
    """
    interacoes.remover_do_cliente(conn, cliente_id)
    agenda.remover_do_cliente(conn, cliente_id)
    publicacoes.remover_do_cliente(conn, cliente_id)
    cur = conn.execute("DELETE FROM clientes WHERE id = ?", (cliente_id,))
    conn.commit()
    return cur.rowcount > 0


# --------------------------------------------------------------------- import


def _coluna(linha: dict[str, Any], campo: str) -> str:
    """Le a coluna do CSV aceitando os apelidos conhecidos.

    Assim uma planilha escrita a mao com `ig`, `telefone` ou `whatsapp` entra
    igual, sem o usuario precisar acertar o cabecalho.
    """
    for chave in _ALIAS_CONTATO.get(campo, (campo,)):
        if chave in linha and linha[chave]:
            return str(linha[chave])
    return ""


def _perfil(valor: Any) -> str:
    """Instagram sem o '@' e sem barra: ' @artofblackplague ' -> 'artofblackplague'."""
    limpo = str(valor or "").strip().lstrip("@").strip().strip("/")
    return limpo[:60]


def importar_csv(conn, caminho: Path | None = None) -> int:
    """Le `clientes.csv` e grava as linhas que ainda nao existem.

    Idempotente por par (nome normalizado, categoria): rodar duas vezes nao
    duplica ninguem. Nomes em branco sao ignorados.
    """
    caminho = Path(caminho) if caminho else CSV_PATH
    if not caminho.exists():
        return 0

    garantir_schema(conn)

    existentes = {
        (r["nome"].strip().casefold(), r["categoria"])
        for r in conn.execute("SELECT nome, categoria FROM clientes")
    }

    novos = 0
    with caminho.open("r", encoding="utf-8-sig", newline="") as arquivo:
        for linha in csv.DictReader(arquivo):
            nome = _campo(linha.get("nome"), 120)
            if not nome:
                continue
            categoria = _campo(linha.get("categoria"), 60) or CATEGORIA_PADRAO
            if not categoria_valida(categoria):
                categoria = CATEGORIA_PADRAO
            chave = (nome.casefold(), categoria)
            if chave in existentes:
                continue
            existentes.add(chave)
            conn.execute(
                "INSERT INTO clientes(nome, categoria, instagram, whats,"
                " ultima_tatuagem, observacao, criado_em) VALUES(?,?,?,?,?,?,?)",
                (
                    nome,
                    categoria,
                    _perfil(_coluna(linha, "instagram")),
                    _campo(_coluna(linha, "whats"), 40),
                    _campo(linha.get("ultima_tatuagem"), 20),
                    _campo(linha.get("observacao"), 500),
                    db.iso(),
                ),
            )
            novos += 1

    conn.commit()
    return novos


def importacao_feita(conn) -> bool:
    return db.get_meta(conn, META_IMPORTADO) == "1"


def marcar_importacao(conn) -> None:
    db.set_meta(conn, META_IMPORTADO, "1")


def garantir_lista(conn, caminho: Path | None = None) -> int:
    """Importa o CSV uma unica vez. Devolve quantos nomes entraram."""
    caminho = Path(caminho) if caminho else CSV_PATH
    if importacao_feita(conn):
        return 0
    novos = importar_csv(conn, caminho)
    marcar_importacao(conn)
    if novos:
        LOG.info("clientes: %d nome(s) importados de %s", novos, caminho.name)
    return novos
