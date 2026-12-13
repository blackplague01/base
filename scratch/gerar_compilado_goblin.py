#!/usr/bin/env python3
"""Gera goblin/compilado.json: a fonte unica compilada do Goblin.

Le (sem executar o hub):
- api.py: _WIDGET_NUCLEO, _WIDGET_BLOCOS, instrucoes do `pedido` em
  _auditor_correr, _PULSO_SEGMENTOS;
- PalacioHojeCard.tsx: padroes das intencoes do banco local (responderLocal);
- goblin/ciclos.json: resumo dos ciclos;
- goblin/*.md: indice da biblioteca do professor (nome/sha256/bytes).

Saida deterministica (chaves ordenadas; gerado_em = mtime mais recente das
fontes): correr duas vezes sem mudancas nas fontes produz o mesmo ficheiro.
So biblioteca-padrao.
"""
import ast
import hashlib
import io
import json
import re
import sys
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

RAIZ = Path(r"C:\Users\marcu\Raven")
API = RAIZ / "04 - Estacao" / "visor" / "atendimento" / "api.py"
CARD = RAIZ / "04 - Estacao" / "consola" / "atendimento" / "src" / "features" / "hoje" / "PalacioHojeCard.tsx"
PASTA = RAIZ / "04 - Estacao" / "visor" / "atendimento"
SAIDA = PASTA / "goblin" / "ciclos.json"  # placeholder substituido abaixo
SAIDA = PASTA / "goblin" / "compilado.json"

ZPD = [
    {"tema": "Quem e quem", "zona": "Sozinho", "prova": "identidade/funcao locais verificadas (ciclo de 100)"},
    {"tema": "Widget", "zona": "Sozinho", "prova": "saudacao/conversa/estado/som locais ao vivo"},
    {"tema": "Fluxo e placar", "zona": "Sozinho", "prova": "fluxo e placar locais com numeros certos"},
    {"tema": "Arranque e portas", "zona": "Com andaime", "prova": "acerta com excerto; sem intencao local propria"},
    {"tema": "Ponte e chamados", "zona": "Com andaime", "prova": "acerta com excerto; local so lista abertos"},
    {"tema": "Consola e Admin", "zona": "Com andaime", "prova": "acerta com excerto; sem intencao local"},
    {"tema": "Palco e matrizes", "zona": "Com andaime", "prova": "post/campanha/story locais + camadas com excerto"},
    {"tema": "Agenda e sessoes", "zona": "Com andaime", "prova": "contagens locais; detalhe de sessao via retrato"},
    {"tema": "Clientes e financeiro", "zona": "Com andaime", "prova": "fluxo local generico; saldos via retrato"},
    {"tema": "Seguranca e verdade", "zona": "Com andaime", "prova": "boas praticas via provider; local so a regra do nao-consta"},
]

ARMAZENAMENTO = {
    "retrato_quente_pulso": "visor/atendimento/pulso_goblin.json (segmentos+diff+historico; estado vivo, ignorado pelo git)",
    "lacunas_e_correcoes": "visor/atendimento/lacunas_goblin.json (hub; cap 50, sem PII) + localStorage do widget (cache)",
    "ciclos": "visor/atendimento/goblin/ciclos.json (resumo persistido dos ciclos)",
    "estado_atendimento": "visor/atendimento/atendimento.db + preferencias_painel.json (SQLite/JSON do hub)",
    "canal_chamados": "visor/canal_chamados_mercurio.json (canal local mediado pela ponte 8776)",
    "mesa_debate": "visor/mesa_debate.md (indice vivo da Mesa; o pulso le-o a cada batida)",
    "biblioteca_professor": "visor/atendimento/goblin/*.md (biblioteca do professor; o Goblin nao os le em corrida)",
    "resultados_brutos_ciclos": r"C:\Users\marcu\AppData\Local\Temp\opencode\*.jsonl (efemeros; o resumo vai para ciclos.json)",
}


def _texto_de_no(no) -> str:
    if isinstance(no, ast.Constant) and isinstance(no.value, str):
        return no.value
    if isinstance(no, ast.JoinedStr):
        partes = []
        for v in no.values:
            if isinstance(v, ast.Constant):
                partes.append(str(v.value))
            elif isinstance(v, ast.FormattedValue):
                partes.append("{expr}")
        return "".join(partes)
    if isinstance(no, ast.BinOp) and isinstance(no.op, ast.Add):
        return _texto_de_no(no.left) + _texto_de_no(no.right)
    if isinstance(no, ast.Tuple):
        return "".join(_texto_de_no(e) for e in no.elts)
    return ""


def _ler_malha() -> list[dict[str, object]]:
    """Fichas Markdown da Teia Viva (mesmo formato lido por api.auditor_malhas)."""
    caminho = PASTA / "goblin" / "MALHA-DE-CONTEUDOS.md"
    try:
        texto = caminho.read_text(encoding="utf-8")
    except OSError:
        return []
    mapa = {
        "titulo": "titulo",
        "icone": "icone",
        "gatilhos": "gatilhos",
        "quando usar": "quando_usar",
        "fontes": "fontes",
        "rotina": "rotina",
        "passo": "passo",
        "aprovacao": "aprovacao",
        "sugestao": "sugestao",
        "nao inventar": "nao_inventar",
        "exemplo": "exemplo",
    }
    malhas: list[dict[str, object]] = []
    atual: dict[str, object] | None = None
    for linha in texto.splitlines():
        m = re.match(r"^## malha:([a-z0-9-]+)\s*$", linha.strip())
        if m:
            if atual is not None:
                malhas.append(atual)
            atual = {"id": m.group(1), "segmentos": [], "slots_vivos": []}
            continue
        if atual is None:
            continue
        m2 = re.match(r"^-\s+([^:]+):\s*(.*)$", linha.strip())
        if not m2:
            continue
        chave = m2.group(1).strip().lower()
        valor = m2.group(2).strip()
        if chave == "segmentos":
            atual["segmentos"] = [s.strip() for s in valor.split(";") if s.strip()]
        elif chave in mapa:
            atual[mapa[chave]] = valor
    if atual is not None:
        malhas.append(atual)
    for malha in malhas:
        for campo in ("titulo", "icone", "gatilhos", "quando_usar", "fontes", "rotina", "passo", "aprovacao", "sugestao", "nao_inventar", "exemplo"):
            malha.setdefault(campo, "")
        malha["titulo"] = malha["titulo"] or str(malha["id"])
    return malhas


def main() -> int:
    fonte = API.read_text(encoding="utf-8")
    tree = ast.parse(fonte)
    nucleo = ""
    blocos: dict[str, str] = {}
    segmentos_pulso: list[str] = []
    pedido = ""
    atribuicoes = []
    for node0 in tree.body:
        if isinstance(node0, ast.Assign):
            atribuicoes.append((node0.targets, node0.value))
        elif isinstance(node0, ast.AnnAssign) and node0.value is not None:
            atribuicoes.append(([node0.target], node0.value))
    for alvos, valor_no in atribuicoes:
        for alvo in alvos:
            if not isinstance(alvo, ast.Name):
                continue
            if alvo.id == "_WIDGET_NUCLEO":
                nucleo = _texto_de_no(valor_no)
            elif alvo.id == "_WIDGET_BLOCOS" and isinstance(valor_no, ast.Dict):
                for k, v in zip(valor_no.keys, valor_no.values):
                    if isinstance(k, ast.Constant):
                        blocos[str(k.value)] = _texto_de_no(v)
            elif alvo.id == "_PULSO_SEGMENTOS":
                try:
                    segmentos_pulso = [str(x) for x in ast.literal_eval(valor_no)]
                except Exception:
                    segmentos_pulso = []
    for node in ast.walk(tree):
        if isinstance(node, ast.FunctionDef) and node.name == "_auditor_correr":
            for sub in ast.walk(node):
                if isinstance(sub, ast.Assign) and any(
                    isinstance(t, ast.Name) and t.id == "pedido" for t in sub.targets
                ):
                    pedido = _texto_de_no(sub.value)
                    break

    # Intencoes locais (padroes regex) do banco zero-token
    card = CARD.read_text(encoding="utf-8")
    ini = card.find("responderLocal")
    trecho = card[ini:] if ini >= 0 else card
    padroes = re.findall(r"if\s*\(\/(.+?)\/\.test\(t\)\)", trecho)

    # Indice da biblioteca do professor
    docs = []
    for f in sorted((PASTA / "goblin").glob("*.md")):
        dados = f.read_bytes()
        docs.append({
            "ficheiro": f.name,
            "bytes": len(dados),
            "sha256": hashlib.sha256(dados).hexdigest()[:16],
        })

    try:
        ciclos = json.loads((PASTA / "goblin" / "ciclos.json").read_text(encoding="utf-8")).get("ciclos", [])
    except (OSError, ValueError):
        ciclos = []

    malha = _ler_malha()

    secoes = {
        "nucleo": nucleo,
        "blocos": blocos,
        "instrucoes_corrida": pedido,
        "segmentos_pulso": segmentos_pulso,
        "intencoes_locais": padroes,
        "zpd": ZPD,
        "armazenamento": ARMAZENAMENTO,
        "ciclos": ciclos,
        "teia_viva": {
            "nome": "Teia Viva do Goblin",
            "versao": "0.1.0",
            "fonte": "visor/atendimento/goblin/MALHA-DE-CONTEUDOS.md",
            "malhas": malha,
        },
        "biblioteca": docs,
    }
    hashes = {
        nome: hashlib.sha256(json.dumps(valor, ensure_ascii=False, sort_keys=True).encode("utf-8")).hexdigest()[:16]
        for nome, valor in secoes.items()
    }
    mtimes = [API.stat().st_mtime, CARD.stat().st_mtime]
    mtimes += [d.stat().st_mtime for d in (PASTA / "goblin").glob("*.md")]
    import datetime as _dt
    gerado_em = _dt.datetime.fromtimestamp(max(mtimes), tz=_dt.timezone.utc).isoformat()

    compilado = {
        "meta": {
            "nome": "Goblin compilado (fonte para destilacao GoblinXX)",
            "versao": "0.2.0",
            "gerado_em": gerado_em,
            "fontes": ["visor/atendimento/api.py", "consola/atendimento/src/features/hoje/PalacioHojeCard.tsx",
                       "visor/atendimento/goblin/ciclos.json", "visor/atendimento/goblin/MALHA-DE-CONTEUDOS.md",
                       "visor/atendimento/goblin/*.md"],
            "hashes": hashes,
            "totais_chars": {
                "nucleo": len(nucleo),
                "blocos": sum(len(v) for v in blocos.values()),
                "instrucoes_corrida": len(pedido),
            },
        },
        **secoes,
    }
    texto = json.dumps(compilado, ensure_ascii=False, indent=1, sort_keys=True) + "\n"
    SAIDA.write_text(texto, encoding="utf-8")
    print(f"compilado: {SAIDA}")
    print(f"nucleo={len(nucleo)} blocos={len(blocos)} ({sum(len(v) for v in blocos.values())} chars) "
          f"pedido={len(pedido)} chars intencoes_locais={len(padroes)} docs={len(docs)} ciclos={len(ciclos)} malhas={len(malha)}")
    print("hashes:", hashes)
    return 0


if __name__ == "__main__":
    sys.exit(main())
