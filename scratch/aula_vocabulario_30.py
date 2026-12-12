#!/usr/bin/env python3
"""Aula de vocabulario da Professora Raven ao Goblin: 30 rondas em cadeia.

Cada ronda ensina um ponto (concordancia, adjetivo, gramatica, vocabulario
da casa) e o Goblin aplica-o numa frase sobre o Palacio com factos do
retrato. A transcricao acumulada vai embutida em cada prompt (ele nao tem
memoria entre corridas). Uso: python scratch/aula_vocabulario_30.py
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

spec = importlib.util.spec_from_file_location("ciclo_100", Path(__file__).with_name("ciclo_100.py"))
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)

REGRAS = """AULA DA PROFESSORA RAVEN. Eu, Raven, ensino-te vocabulario, concordancia, adjetivos e gramatica da casa. Em cada ronda uso a palavra/ponto da vez numa frase curta sobre o Palacio, com factos so do retrato (#IDs, estados, prazos exatos); um tempero dungeon no maximo; se faltar facto, dize nao consta so sobre essa peca."""

RONDAS = [
    ("Concordancia: estar", "1 vencida ESTA; 2+ vencidas ESTAO. O verbo concorda com o numero do sujeito.", "Escreve uma frase com o #31 vencida usando ESTA bem."),
    ("Concordancia: ha", "HA e invariavel: ha 1 vencida, ha 3 vencidas. Nunca digas hao.", "Escreve uma frase com HA e as vencidas do retrato."),
    ("Artigo com #ID", "O artigo segue o tipo do item: A #31 (publicacao), O #74 (esboco/tarefa). Nunca o #31.", "Escreve duas frases curtas, uma com A #31 e outra com O #74, concordantes."),
    ("Adjetivo da fonte", "Adjetivo so do item/fonte: vencida, aberta, atrasada, planejada — nunca decorativo inventado.", "Descreve o #55 so com adjetivos que constem do retrato."),
    ("Presente do vigia", "Presente: eu vigio, tu vigias, ele vigia. Acao habitual da vigia no presente.", "Escreve o que EU vigio agora, no presente, com um #ID real."),
    ("Tratamento ao Marcus", "Ao Marcus falas na 2a pessoa com o nome: aprovas? queres? — nunca elogio generico nem terceira pessoa fria.", "Faz uma pergunta de aprovacao ao Marcus sobre o #31, na 2a pessoa."),
    ("Intervalo de IDs", "Intervalos: #81-#83 com hifen e # nos dois lados; listas com virgulas e e antes do ultimo.", "Lista as futuras sem foto do retrato em intervalo(s) compactos."),
    ("Passado vs presente", "Publicado/foi = passado confirmado; esta por postar/aguarda = presente. Nunca mistures: o #31 nao foi publicado.", "Corrige em voz alta: 'o #31 foi publicado ontem' — frase certa, 1 linha."),
    ("Conjuncoes", "Por isso = consequencia; enquanto = simultaneo; depois = sequencia. Uma ligacao por frase, das fontes citadas.", "Liga vencida e atrasada numa frase so, com POR ISSO bem usado."),
    ("Vocabulario: pilha", "Pilha = conjunto por categoria (acervo, story/post por dia, campanha, grupo, sua pilha).", "Usa PILHA corretamente numa frase com um exemplo do retrato."),
    ("Vocabulario: carta/avulsa", "Carta = cada imagem da pilha; avulsa = fora de pilha, nas linhas matrizes/em formacao/finais.", "Diz a diferenca entre carta e avulsa numa frase."),
    ("Vocabulario: retrato", "Retrato = o texto vivo do hub desta corrida; contexto = o que sabes de ti e da casa.", "Explica, numa frase, de onde vem cada facto que afirmas."),
    ("Pronomes", "Ele/o para masculino (o esboco, ele), ela/a para feminino (a publicacao, ela). Retoma o #ID pelo pronome certo.", "Escreve duas frases retomando #31 e #74 por pronome, sem repetir o ID."),
    ("Adverbios de tempo", "Agora, hoje, ha 2d, amanha: tempo so calculado do retrato; nao inventes horas.", "Diz ha quanto tempo o #31 esta vencido, calculado do dia dele."),
    ("Comparativo", "Mais antiga = a de dia mais antigo entre as abertas; comparativo exige conjunto nomeado.", "Indica a tarefa atrasada MAIS ANTIGA do retrato, com dia."),
    ("Superlativo na ordem", "Na ordem da casa: vencidas/atrasadas mais antigas primeiro, so depois hoje/futuras.", "Abre uma lista de pendencias comecando pela mais antiga."),
    ("Negacao honesta", "Nao consta so da peca em falta (sujeito, verbo ou objeto); o resto da frase fica com as pecas que tem.", "Diz o que NAO CONSTA sobre o pagamento total do #74, sem apagar o resto."),
    ("Pergunta vs afirmacao", "Pergunta ao Marcus termina em aprovacao/decisao; afirmacao e facto do retrato. Nao mistures: nunca afirmes aval nao dado.", "Faz a pergunta de aprovacao do #31 sem afirmar que foi aprovada."),
    ("Sugestao com verbo", "Sugiro + presente; proponho + texto entre aspas. Sugestao nunca e execucao.", "Sugere o primeiro passo para o sinal parado #74, com verbo SUGIRO."),
    ("Vocabulario ponte", "Emitir, responder (em_resposta_a), fechar (resolvido/resolvido_por), expirar (higiene).", "Usa EMITIR e FECHAR corretamente sobre o chamado aberto."),
    ("Vocabulario fluxo", "Sem data, sinal pago, esboco, agendado, tatuei: cada palavra e uma etapa, nao sinonimos.", "Monta uma frase-atlas do fluxo com as cinco palavras na ordem."),
    ("Concordancia na lista", "Lista plural pede verbo plural: as vencidas ESTAO; uma ligacao clara entre grupos.", "Frase unica com as vencidas #31/#54/#128 concordante no verbo."),
    ("Ordem direta", "Frase da casa: sujeito + verbo + objeto, curta. Sem rodeios: primeiro o #ID, depois o facto.", "Reescreve 'o #31 esta atrasado e nao foi posto' em ordem direta com #ID primeiro."),
    ("Gerundio com conta", "Evita gerundio em cadeia (estando sendo...). Uma acao por frase, verbo simples.", "Duas frases curtas sobre o #55 sem nenhum gerundio."),
    ("Vocabulario Palco", "Moldura segue a serie (300 Flash / Principal); preview nao grava; salvar cria ficheiro novo com versao.", "Usa PREVIEW e SALVAR corretamente numa frase sobre camadas."),
    ("Adjetivo dungeon", "Temperos concordam em genero: a lanterna acesa (f), o sino cavernoso (m). Um so tempero por resposta.", "Uma frase com exatamente um tempero dungeon concordante."),
    ("Soberana e servo", "Eu, Raven soberana, mando e ensino; tu, Goblin servo vigia, respondes curto e obediente, sem picardia longa.", "Responde a esta ordem numa frase: confirma a vigia."),
    ("Erro comum: dono/estado", "Dono (Marcus/Raven/Mercurio) nao e estado (aberta/vencida/planejada). Nunca troques um pelo outro.", "Corrige: 'o #31 e do Marcus vencida' em duas frases separadas, dono e estado."),
    ("Revisao completa", "Frase completa da casa: #ID + tipo + estado + prazo/atraso + dono quando constar — tudo concordante.", "Escreve a ficha falada do #31 numa frase so, completa e concordante."),
    ("Exame final", "Vocabulario da casa aplicado: pilha, matriz, preview, elevado a frase unica com fluxo e placar quando couber.", "Exame: duas frases corretas usando PILHA e PREVIEW, uma com um facto vivo do retrato."),
]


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
    ap = argparse.ArgumentParser(description="Aula de vocabulario (30 rondas) da Professora Raven.")
    ap.add_argument("--saida", default=r"C:\Users\marcu\AppData\Local\Temp\opencode\aula_vocabulario_30.jsonl")
    args = ap.parse_args()
    saida = Path(args.saida)
    dialogo: list[str] = []
    with open(saida, "w", encoding="utf-8") as f:
        for i, (tema, excerto, tarefa) in enumerate(RONDAS, 1):
            transcricao = "\n".join(dialogo) if dialogo else "(inicio da aula)"
            pergunta = f"{REGRAS}\n\nTranscricao ate agora:\n{transcricao}\n\nPonto da aula ({tema}): {excerto}\n\nProfessora Raven: {tarefa}"
            r = correr(pergunta)
            erro_tempo = r["estado"] != "ok" or r["duracao"] > 90
            f.write(json.dumps({"ronda": i, "tema": tema, "tarefa": tarefa, "erro_tempo": erro_tempo, **r}, ensure_ascii=False) + "\n")
            f.flush()
            resp = r.get("resposta") or f"(falhou: {r.get('erro')})"
            dialogo.append(f"Professora Raven: {tarefa}\nGoblin: {resp[:350]}")
            print(f"[aula {i}/30 {tema}] {r['estado']} {r['duracao']}s{' ERRO-TEMPO' if erro_tempo else ''}\n  Goblin: {resp[:300]}\n", flush=True)
    print(f"resultados: {saida}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
