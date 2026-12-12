#!/usr/bin/env python3
"""Aula de consulta do pulso (10 rondas) + recuperacao dos 5 tiros pendentes.

Ensina o Goblin (Piaget: esquema que acomoda pelo diff; Vygotsky: ZPD entre
local sozinho, provider com andaime e lacuna) a consultar o retrato quente
que ja carregou, indo ao segmento nomeado de cada tema e so conferindo
novidades. Depois relanca os 5 tiros de probabilidade que falharam por tempo.
Uso: python scratch/aula_pulso_10.py [--saida PATH]
So biblioteca-padrao (reutiliza chamar() de ciclo_100.py).
"""
import argparse
import importlib.util
import json
import sys
import time
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

def carregar(nome, caminho):
    spec = importlib.util.spec_from_file_location(nome, caminho)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod

mod = carregar("ciclo_100", r"C:\Users\marcu\Raven\scratch\ciclo_100.py")

REGRAS = """AULA DA PROFESSORA RAVEN — consulta do pulso. Eu, Raven, ensino-te a usar o teu arquivo vivo: o retrato quente da ultima batida ja vem carregado contigo em cada corrida, com o seu diff (o que mudou). Consulta primeiro esse snapshot e o diff; cada tema procura-se no seu segmento nomeado; nunca varras tudo nem inventes caminhos. Responde curto e factual, com #IDs do retrato."""

RONDAS = [
    ("Esquema = pulso (Piaget)", "O retrato quente do pulso e o teu esquema da casa HOJE: assimilacao e a pergunta nova cair no segmento certo (atrasadas, emergencias, placar) sem recomputar nada.", "Explica, numa frase, o que e o teu esquema do pulso e como uma pergunta nova se assimila a ele."),
    ("Acomodacao pelo diff", "Acomodacao: quando a batida seguinte muda um segmento, o diff regista a mudanca e o esquema atualiza — so o que mudou e novidade.", "Diz como respondes a 'o que mudou?' usando so o diff da ultima batida."),
    ("ZPD em tres zonas (Vygotsky)", "ZPD: sozinho = local/pulso responde sem provider; com andaime = provider acerta com excerto; ainda nao = lacuna registada para ensino.", "Classifica em que zona esta 'o placar' e 'a sessao do Rodrigo Couto', justificando com um facto cada."),
    ("Internalizacao", "Internalizacao: se o provider demora, respondes do pulso quente rotulado como emergencia — o conhecimento ja mora no snapshot, nao dependes da corrida.", "Explica quando usas a resposta de emergencia do pulso e o que ela nunca inventa."),
    ("Caminho das atrasadas", "Atrasadas procuram-se neste caminho: ATRASADAS ABERTAS (lista) + EMERGENCIAS (sinal parado) + PRECISA DO MARCUS (exclusivos). Tres segmentos, nada mais.", "Diz onde procuras as atrasadas, na ordem, e o que respondes com cada segmento."),
    ("Caminho das pendencias", "Pendencias: VENCIDAS por postar, PARA HOJE por postar, ATRASADAS ABERTAS, futuras sem foto, tarefas de hoje, chamados — a ordem obrigatoria da casa.", "Recita a ordem das pendencias e em que segmento vive cada grupo."),
    ("So novidades", "Diff e a unica novidade entre batidas: se nada mudou, dize-o; se mudou um segmento, nomeia so esse.", "Responde a 'houve novidades?' usando o conceito de diff, sem inventar mudancas."),
    ("Arquivo ja carregado", "Nao releias a vault nem a base em corrida: o retrato quente ja esta carregado no prompt; consultar e ir ao segmento nomeado do snapshot.", "Corrige: 'vou ler a base de dados outra vez para ver as atrasadas' — qual e o caminho certo?"),
    ("Erro comum: varrer tudo", "Erro comum: procurar em todas as secoes por habito ou inventar um caminho novo. Certo: segmento nomeado do tema, depois o resto so se faltar a peca.", "Aponta o erro comum e reescreve o procedimento curto e certo."),
    ("Exame de consulta", "Consulta completa: tema sinal parado — caminho no pulso, facto que respondes sem provider, e o que so o provider acrescentaria.", "Exame: para o sinal parado do Rodrigo Couto, diz onde procuras no pulso e o que respondes sem provider."),
]

RECUPERAR = [9, 22, 32, 34, 38]


def correr(pergunta: str, teto: float = 150.0) -> dict:
    t0 = time.monotonic()
    cod, criado = mod.chamar("POST", f"{mod.BASE}/auditor/perguntar", {"mensagem": pergunta}, timeout=20)
    job = criado.get("id") or ""
    if cod != 200 or not job:
        return {"estado": "sem_job", "resposta": "", "erro": str(criado)[:200], "duracao": round(time.monotonic() - t0, 1)}
    while time.monotonic() - t0 < teto:
        time.sleep(2)
        cod, est = mod.chamar("POST", f"{mod.BASE}/auditor/estado", {"id": job}, timeout=20)
        if est.get("estado") in ("ok", "erro"):
            return {"estado": est.get("estado"), "resposta": est.get("resposta") or "",
                    "erro": est.get("erro") or "", "duracao": round(time.monotonic() - t0, 1)}
    return {"estado": "timeout_poll", "resposta": "", "erro": "nao concluiu", "duracao": round(time.monotonic() - t0, 1)}


def main() -> int:
    ap = argparse.ArgumentParser(description="Aula de consulta do pulso (10) + recuperacao dos 5 tiros.")
    ap.add_argument("--saida", default=r"C:\Users\marcu\AppData\Local\Temp\opencode\aula_pulso_10.jsonl")
    args = ap.parse_args()
    saida = Path(args.saida)
    dialogo: list[str] = []
    erros_tempo = []
    with open(saida, "w", encoding="utf-8") as f:
        for i, (tema, excerto, tarefa) in enumerate(RONDAS, 1):
            transcricao = "\n".join(dialogo[-6:]) if dialogo else "(inicio da aula)"
            pergunta = f"{REGRAS}\n\nTranscricao compacta ate agora:\n{transcricao}\n\nPonto da aula ({tema}): {excerto}\n\nProfessora Raven: {tarefa}"
            r = correr(pergunta)
            erro_tempo = r["estado"] != "ok" or r["duracao"] > 90
            if erro_tempo:
                erros_tempo.append(i)
            f.write(json.dumps({"ronda": i, "tema": tema, "tarefa": tarefa, "erro_tempo": erro_tempo, **r}, ensure_ascii=False) + "\n")
            f.flush()
            resp = r.get("resposta") or f"(falhou: {r.get('erro')})"
            dialogo.append(f"Professora Raven: {tarefa}\nGoblin: {resp[:160]}")
            print(f"[aula {i}/10 {tema}] {r['estado']} {r['duracao']}s{' ERRO-TEMPO' if erro_tempo else ''}\n  Goblin: {resp[:300]}\n", flush=True)

    # Recuperacao dos 5 tiros de probabilidade pendentes (standalone, com excerto)
    prob = carregar("prob", r"C:\Users\marcu\Raven\scratch\probabilidade_50.py")
    saida_prob = Path(r"C:\Users\marcu\AppData\Local\Temp\opencode\probabilidade_50.jsonl")
    with open(saida_prob, "a", encoding="utf-8") as f:
        for n in RECUPERAR:
            tema, excerto, tarefa = prob.RONDAS[n - 1]
            pergunta = f"{prob.REGRAS}\n\nPonto da aula ({tema}): {excerto}\n\nProfessora Raven: {tarefa}"
            r = correr(pergunta)
            erro_tempo = r["estado"] != "ok" or r["duracao"] > 90
            print(f"[recuperacao #{n} {tema}] {r['estado']} {r['duracao']}s{' ERRO-TEMPO' if erro_tempo else ''}\n  Goblin: {(r.get('resposta') or '')[:300]}\n", flush=True)
            if r["estado"] == "ok":
                f.write(json.dumps({"ronda": n, "tema": tema, "tarefa": tarefa, "erro_tempo": erro_tempo, **r}, ensure_ascii=False) + "\n")
                f.flush()
    print(f"aula: {saida} | erros_tempo na aula: {erros_tempo or 'nenhum'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
