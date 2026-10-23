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

print(f"OK — {VERIFICACOES} verificacoes")
