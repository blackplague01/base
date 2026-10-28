"""Teste standalone do contrato de fala do hub (parsear_fala).

O que este teste garante:
  - o `texto` (exibição) mantém o Markdown e perde as tags internas;
  - o `fala` (voz) é liso: sem tags, sem marcação, sem ligações;
  - as `frases` trazem estado/sons/anim próprios e dizem se estão fechadas;
  - a última frase em aberto NÃO é falada enquanto cresce.
"""

from __future__ import annotations

import importlib.util
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent
ALVO = RAIZ / "servidor.py"


def _carregar_servidor():
    spec = importlib.util.spec_from_file_location("visor_servidor_teste", ALVO)
    modulo = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = modulo
    spec.loader.exec_module(modulo)
    return modulo


srv = _carregar_servidor()

VERIFICACOES = 0


def ok(condicao, mensagem: str) -> None:
    global VERIFICACOES
    if not condicao:
        raise AssertionError(mensagem)
    VERIFICACOES += 1


def igual(obtido, esperado, mensagem: str) -> None:
    ok(obtido == esperado, f"{mensagem}: esperado {esperado!r}, obtido {obtido!r}")


# ── o texto de exibição perde as tags, mas guarda o Markdown ────────────────
r = srv.parsear_fala("[INTENCAO:afeto] Ola, Elias. [SOUND:laughter] Tudo bem?")
igual(r["texto"], "Ola, Elias. Tudo bem?", "texto sem as tags internas")
igual(r["estado"], "Afeto", "estado vem da tag de intenção")
igual(r["sons"], ["laughter"], "sons globais")

r = srv.parsear_fala("Texto **com** marcação.")
igual(r["texto"], "Texto **com** marcação.", "o Markdown fica no texto de exibição")
igual(r["fala"], "Texto com marcação.", "o texto de fala é liso")

r = srv.parsear_fala("Olha [[ala|Elias]] aqui.")
igual(r["fala"], "Olha Elias aqui.", "as ligações do Palácio viram fala")

# ── cada frase traz o seu estado, sons e anim ──────────────────────────────
r = srv.parsear_fala(
    "[INTENCAO:afeto] Ola, Elias. [SOUND:laughter] Tudo bem? [ANIM:pose_raven] Eu estou aqui."
)
ok(len(r["frases"]) == 3, f"devem sair 3 frases, sairam {len(r['frases'])}")
igual(r["frases"][0]["estado"], "Afeto", "a 1.ª frase tem o estado da sua tag")
igual(r["frases"][1]["estado"], "Alegria", "a 2.ª frase herda o som como estado")
igual(r["frases"][1]["sons"], ["laughter"], "a 2.ª frase leva o seu som")
igual(r["frases"][2]["anim"], "pose_raven", "a 3.ª frase leva a sua animação")
igual(r["frases"][2]["estado"], "Foco", "o gesto da consola escolhe a cara")
ok(all(f["fechada"] for f in r["frases"]), "frases fechadas estão marcadas como tal")

# ── a última frase em aberto não é falada enquanto cresce ──────────────────
r = srv.parsear_fala("Ola, Elias. E depois")
ok(len(r["frases"]) == 2, "a frase em aberto também entra na lista")
igual(r["frases"][0]["fechada"], True, "a 1.ª frase está fechada")
igual(r["frases"][1]["fechada"], False, "a última frase ainda está a crescer")

# ── o estado é inferido POR FRASE, não herdado do texto todo ───────────────
r = srv.parsear_fala("Ola, Elias. Tudo bem?")
ok(
    r["frases"][0]["estado"] == "Conversa",
    "uma frase neutra vale Conversa",
)
ok(
    r["frases"][1]["estado"] == "Duvida",
    "uma pergunta vale Duvida (o sentimento é da FRASE, não do texto todo)",
)

# ── uma tag forte no início colore as frases seguintes ─────────────────────
r = srv.parsear_fala("[INTENCAO:afeto] Ola, Elias. Eu estou aqui.")
igual(r["frases"][1]["estado"], "Afeto", "a frase seguinte herda a tag de abertura")

# ── o tempo da boca é calculado sobre o texto de fala ──────────────────────
r = srv.parsear_fala("Ola.")
ok(r["duracao_ms"] >= 2500, "a janela mínima da boca é 2,5 s")

# ── a POSTURA viaja por frase (gramática do corpo) ─────────────────────────
r = srv.parsear_fala("[POSTURA: braco_dir=cintura, cabeca=inclinada_dir] Boa noite.")
igual(r["postura"], "braco_dir=cintura, cabeca=inclinada_dir", "a postura sai na raiz")
ok("POSTURA" not in r["texto"], "a tag não aparece no texto")
ok("braco_dir" not in r["fala"], "a tag não é falada")
ok(r["frases"][0]["postura"].startswith("braco_dir=cintura"), "a frase leva a postura")

r = srv.parsear_fala("[POSTURA: braco_dir=peito] Primeira. Segunda.")
ok(r["frases"][0]["postura"] == "braco_dir=peito", "a 1.ª frase leva a postura")
igual(r["frases"][1]["postura"], "", "a 2.ª não herda a postura")

# ── um gesto novo (só no manifesto) herda a cara da intenção ───────────────
# É o contrato do batismo: o gesto entra em catalogo.json com intenção e
# gatilhos; a cara é inferida do mesmo léxico de `inferir_sentimento`.
r = srv.parsear_fala("Ola, Elias. Estou aqui.\n\n[ANIM:saudacao]")
igual(r["frases"][-1]["anim"], "saudacao", "a cauda com ANIM cola-se a ultima frase")
ok(len(r["frases"]) == 2, "a cauda nao inventa uma frase vazia")
igual(r["anim"], "saudacao", "o gesto continua na raiz do evento")

r = srv.parsear_fala("Bom dia. [SOUND:laughter]\n\n[POSTURA: braco_dir=cintura]")
igual(r["frases"][-1]["sons"], ["laughter"], "a cauda com SOUND chega a ultima frase")
igual(
    r["frases"][-1]["postura"],
    "braco_dir=cintura",
    "a cauda com POSTURA chega a ultima frase",
)

r = srv.parsear_fala("[ANIM:saudacao]")
igual(r["anim"], "saudacao", "so uma tag nao rebenta o parser")
ok(r["frases"] == [], "so uma tag nao cria frase nenhuma")

_cat = srv.PASTA_ANIMS / "catalogo.json"
srv._MANIFESTO_CACHE["dados"] = {
    "gesto_novo": {"intencao": "festa e alegria", "gatilhos": "danca, festa, ritmo"},
}
srv._MANIFESTO_CACHE["mtime"] = _cat.stat().st_mtime if _cat.exists() else None
igual(srv.estado_do_gesto("gesto_novo"), "Alegria", "o gesto novo herda a cara da intenção")
igual(srv.estado_do_gesto("pose_raven"), "Foco", "o mapa explícito vence o manifesto")
r = srv.parsear_fala("[ANIM:gesto_novo] Primeira.")
igual(r["estado"], "Alegria", "a tag de um gesto novo já acende a cara")
srv._MANIFESTO_CACHE["mtime"] = None  # volta a ler o disco

# ── ocultar e restaurar mensagens no fio da sessão ─────────────────────────
import json as _json
import tempfile as _tempfile

_pasta_orig = srv.PASTA_SESSOES
try:
    with _tempfile.TemporaryDirectory() as _tmp:
        srv.PASTA_SESSOES = Path(_tmp)
        _ses = "ses_teste_ocultas"
        _pasta_ses = srv.PASTA_SESSOES / _ses
        _pasta_ses.mkdir(parents=True, exist_ok=True)
        (_pasta_ses / "fio.json").write_text(
            _json.dumps(
                {
                    "sessao": _ses,
                    "mensagens": [
                        {"id": "msg_1", "papel": "user", "texto": "Um"},
                        {"id": "msg_2", "papel": "assistant", "texto": "Dois"},
                        {"id": "msg_3", "papel": "user", "texto": "Tres"},
                    ],
                }
            ),
            encoding="utf-8",
        )
        igual(srv._ler_ocultas_sessao(_ses), [], "sem ocultas no arranque")
        fio0 = srv._ler_canal_sessao(_ses, "fio")
        igual(len(fio0["mensagens"]), 3, "fio inicial traz as 3 mensagens")
        igual(fio0["ocultas_total"], 0, "ocultas_total começa em 0")

        oc1 = srv._alterar_oculta_sessao(_ses, "msg_2", ocultar=True)
        igual(oc1, ["msg_2"], "oculta msg_2")
        oc1_dup = srv._alterar_oculta_sessao(_ses, "msg_2", ocultar=True)
        igual(oc1_dup, ["msg_2"], "ocultar repetido é idempotente")

        fio1 = srv._ler_canal_sessao(_ses, "fio")
        igual([m["id"] for m in fio1["mensagens"]], ["msg_1", "msg_3"], "fio filtra msg_2 ocultada")
        igual(fio1["ocultas_total"], 1, "ocultas_total reflete 1 mensagem oculta")

        oc2 = srv._alterar_oculta_sessao(_ses, "msg_3", ocultar=True)
        igual(oc2, ["msg_2", "msg_3"], "oculta msg_3 também")

        oc3 = srv._alterar_oculta_sessao(_ses, "msg_2", ocultar=False)
        igual(oc3, ["msg_3"], "restaura apenas msg_2")

        oc4 = srv._alterar_oculta_sessao(_ses, "*", ocultar=False)
        igual(oc4, [], "restaurar '*' limpa todas as ocultas da sessão")
        fio2 = srv._ler_canal_sessao(_ses, "fio")
        igual(len(fio2["mensagens"]), 3, "todas as mensagens voltam ao fio")
        igual(fio2["ocultas_total"], 0, "ocultas_total volta a 0")
finally:
    srv.PASTA_SESSOES = _pasta_orig

print(f"OK — {VERIFICACOES} verificacoes")
