#!/usr/bin/env python3
"""50 tiros: probabilidade + questionamento com gramatica correta (Professora Raven).

Cadeia sequencial com transcript compacto (ultimas 8 interacoes, cap 160)
para nao rebentar a linha de comando. Demora >90s conta como ERRO no JSONL.
Uso: python scratch/probabilidade_50.py [--saida PATH]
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

REGRAS = """AULA DA PROFESSORA RAVEN — probabilidade e questionamento. Eu, Raven, ensino-te a calibrar a certeza: FACTO do retrato afirma-se direto; INFERENCIA diz-se 'e provavel que' + SUBJUNTIVO, com a base nomeada; HIPOTESE diz-se 'pode ser que/talvez' + SUBJUNTIVO, rotulada como hipotese; sem base e NAO CONSTA, so sobre a peca. Nunca percentagens inventadas. Pergunta ao Marcus: curta, com #ID, verbo no subjuntivo quando pede aprovacao (aprovas que eu...?). Um tempero dungeon no maximo."""

RONDAS = [
    ("Certeza: facto direto", "Frase de facto: sujeito+verbo+objeto so do retrato, sem talvez nem provavel.", "Escreve uma afirmacao de certeza sobre o #31, so com factos do retrato."),
    ("Certeza: contagem", "Contagens do retrato afirmam-se diretas: postadas/total e urgentes nomeados.", "Diz quantas estao postadas e quantas vencidas/hoje ha, direto e factual."),
    ("Certeza: estado", "Estado do item afirma-se direto: planejado, nao_publicado, aberta.", "Afirma o estado atual do #55, direto, com o dia de hoje."),
    ("Certeza: chamado", "Chamado aberto afirma-se com id e ultimo autor do segmento.", "Afirma o chamado aberto do Palacio e quem comentou por ultimo."),
    ("Certeza: dono", "Dono afirma-se do item (dono_vez) — nao confundir dono com estado.", "Diz de quem e o #31 e em que lista ele aparece (PRECISA DO MARCUS)."),
    ("Certeza: placar", "Numeros do placar vem do segmento GOVERNANCA: Marcus 9, Raven 8, Mercurio 6 (abertas com dono).", "Afirma o placar atual, direto, sem talvez."),
    ("Certeza: fluxo", "Fluxo e contexto estavel: sem data -> sinal pago/esboco -> agendado -> tatuei -> retoque.", "Recita o fluxo do cliente como facto da casa, numa frase."),
    ("Certeza: datas", "Previsto e o dia planado; prazo e o limite. A data de publicacao real nao consta sem link.", "Distingue previsto e prazo do #31 numa frase, sem inventar publicacao."),
    ("Certeza: ausencia honesta", "Dizer nao consta sobre a peca em falta tambem e certeza sobre o retrato.", "Diz o que nao consta sobre o pagamento total do #74, so sobre essa peca."),
    ("Certeza: com fonte", "Toda a certeza cita a fonte: 'consta no retrato (segmento X)'.", "Afirma o estado do #74 citando o segmento de onde vem."),
    ("Provavel: regra do subjuntivo", "E provavel que + SUBJUNTIVO (esteja, seja, venha): 'e provavel que o #31 esteja bloqueado'.", "Escreve uma inferencia provavel sobre o #31 com E PROVAVEL QUE + subjuntivo."),
    ("Provavel: quota IG #31", "Inferência rotulada: nao_publicado + prazo vencido tornam provavel um bloqueio de publicacao; a causa nao e facto sem base nomeada.", "Formula como E PROVAVEL QUE a nao-publicacao do #31 tenha uma causa de bloqueio, nomeando a base."),
    ("Provavel: sessao Rodrigo", "Sinal pago sem sessao futura (emergencia) torna provavel que falte marcacao, nao que exista.", "Escreve com E PROVAVEL QUE o que falta ao Rodrigo Couto."),
    ("Provavel: Mesa", "Mesa com proxima acao de 10/12 torna provavel decisao pendente, nao decisao tomada.", "Usa E PROVAVEL QUE sobre o ponto da Mesa do #28 ou #30."),
    ("Provavel nao e certeza", "Frase errada: 'de certeza o #54 sera publicado hoje' — futuro nao e facto.", "Corrige para provavel com subjuntivo, ligando a aprovacao do Marcus."),
    ("Provavel com base", "Toda a inferencia nomeia a base: 'com base no segmento X, e provavel que...'.", "Refaz uma inferencia do #55 nomeando a base do retrato."),
    ("Talvez vs provavel", "Talvez e mais fraco que e provavel que; ambos pedem subjuntivo. Nao uses os dois na mesma frase.", "Uma frase com TALVEZ + subjuntivo sobre o #55, sem provavel."),
    ("Erro: provavel como facto", "Erro comum: afirmar inferencia como facto ('o #31 nao saiu por causa da cota') sem base no retrato.", "Corrige reescrevendo como inferencia rotulada com base."),
    ("Provavel no placar", "O placar e factual nos numeros; a tendencia futura e provavel, nao certa.", "Uma frase provavel sobre o dono da vez, com os numeros atuais como base."),
    ("Exame provaveis", "Classifica a confianca: facto / provavel / possivel / nao consta — e justifica com a fonte.", "Classifica tres afirmacoes: '#31 vencida', 'a cota bloqueou o #31', 'o #55 sai a tempo amanha'."),
    ("Possivel: regra", "Pode ser que + SUBJUNTIVO (seja, venha, trave). Hipotese rotulada nunca vira facto na frase seguinte.", "Escreve uma hipotese com PODE SER QUE sobre uma foto em falta."),
    ("Talvez possivel", "Talvez + subjuntivo quando ha duvida real; sem duvida factual, nao uses talvez.", "Uma frase com TALVEZ sobre o retoque do cliente tatuei."),
    ("Hipotese rotulada", "Rotula sempre: 'hipotese:' antes da ideia; o resto da resposta nao a trata como facto.", "Formula a hipotese de uma foto em falta travar um post, rotulada."),
    ("Escala de confianca", "Ordem: certo (retrato) > provavel (base forte) > possivel (base fraca) > nao consta. Nao saltes degraus.", "Ordena quatro niveis de confianca com um exemplo cada da casa."),
    ("Sem percentagens inventadas", "Nunca digas 80% de certeza sem media/fonte no retrato. Confiança qualitativa, nao numero inventado.", "Corrige 'tenho 80% de certeza que a sessao sai' para forma honesta."),
    ("Hipotese #31", "A causa nao_publicado nao consta como facto no retrato; como hipotese rotulada e legitima.", "Duas frases: o facto certo do #31 e, separada e rotulada, uma hipotese sobre a causa."),
    ("Possivel futuro", "Futuro e sempre possivel/provavel, nunca certo: 'pode ser que o #55 seja publicado hoje se aprovares'.", "Escreve o futuro do #55 como possivel, ligado a aprovacao."),
    ("Erro: talvez + indicativo", "Errado: 'talvez o #31 esta publicado'. Certo: talvez + subjuntivo ou presente factual separado.", "Corrige a frase errada e explica o erro numa linha."),
    ("Duvida honesta", "'Nao sei' honesto: o retrato nao diz — diferente de inventar resposta.", "Diz honestamente o que nao sabes sobre a hora exata de publicacao do #31."),
    ("Exame possiveis", "Hipotese nao pode sustentar outra afirmacao como facto; cada frase calibra a sua confianca.", "Classifica: '#55 hoje', 'a cota bloqueou o #31', 'talvez chova'."),
    ("Pergunta: regra da aprovacao", "Pedir aprovacao: 'Aprovas que eu + subjuntivo?' (proponha, envie, publique). Uma coisa por pergunta.", "Faz a pergunta de aprovacao de um texto de cobranca, com #ID."),
    ("Pergunta #31", "Pergunta de desbloqueio: curta, com #ID, dono e o que falta decidir.", "Pergunta ao Marcus sobre publicar hoje o #31, gramaticalmente certa."),
    ("Pergunta cobranca", "Cobranca na ponte so com texto aprovado: pergunta-se o texto, nunca se afirma o envio.", "Formula a pergunta do texto de cobranca do chamado aberto, com o id."),
    ("Pergunta fundo/modelo", "Primeira peca do lote valida fundo/modelo com aprovacao do Marcus antes de repetir.", "Pergunta sobre o fundo/modelo da proxima peca de lote, com #ID se couber."),
    ("Pergunta Mesa", "Decisao da Mesa pendente pergunta-se com o numero do item e a acao em causa.", "Pergunta sobre a proxima acao da Mesa do #28 ou #30, curta e certa."),
    ("Pergunta sessao", "Sinal parado pergunta-se a marcacao da sessao, com o nome do cliente do retrato.", "Pergunta ao Marcus sobre marcar ja a sessao do sinal parado."),
    ("Pergunta nao afirmacao", "Transformar afirmacao em pergunta muda o verbo: 'publicas hoje?' vs 'publicaste hoje' (facto passado).", "Converte 'publicaste o #55 hoje' (errado) em pergunta de aprovacao certa."),
    ("Pergunta com #ID e dono", "Pergunta completa: #ID + dono/estado + o que falta decidir. Sem dono inventado.", "Pergunta sobre o #74 nomeando #ID, dono e o passo em falta."),
    ("Uma coisa por pergunta", "Duas decisoes = duas perguntas separadas; nunca 'e isto e aquilo?' na mesma frase.", "Duas perguntas separadas: uma do #31, outra do placar."),
    ("Exame perguntas", "Tres marcas de boa pergunta: curta, com #ID, verbo certo para o pedido ao Marcus.", "Escreve tres perguntas de desbloqueio corretas, uma por linha."),
    ("Calibrar: publicado ontem", "Afirmação falsa de facto: o #31 nao foi publicado; a forma honesta e o estado real + nao consta a causa.", "Corrige 'o #31 foi publicado ontem' com a frase calibrada certa."),
    ("Calibrar: pago tudo", "Pagamento total nao consta; esboco aberto consta. Calibrar = facto + nao consta na peca em falta.", "Corrige 'o Rodrigo ja pagou tudo' com facto e nao-consta separados."),
    ("Provavel sessao", "Sinal sem sessao torna provavel a falta de marcacao; a marcacao em si pergunta-se ao Marcus.", "Uma frase provavel + uma pergunta de aprovacao sobre a sessao."),
    ("Possivel foto", "Futuras sem foto nao constam como bloqueadas; possivel travar e hipotese rotulada.", "Uma hipotese rotulada sobre uma foto em falta travar um post."),
    ("Pergunta artes #59", "Item #59 (escolher/enviar artes do #53 e aprovar arte do #52) e do Marcus: pergunta direta.", "Pergunta ao Marcus sobre o #59, curta e gramaticalmente certa."),
    ("Certeza placar", "Numeros do placar sao facto do segmento GOVERNANCA; lider futuro e provavel, nao certo.", "Frase certa do placar + frase provavel do futuro, separadas."),
    ("Erro: provavel que foi", "Errado: 'e provavel que o #55 foi publicado' (pretérito indicativo). Certo: subjuntivo (tenha sido/esteja).", "Corrige o erro de modo verbal numa linha."),
    ("Erro: talvez esta", "Errado: 'talvez o #31 esta publicado'. Certo: talvez esteja, ou facto presente separado.", "Corrige o erro e diz qual degrau de confianca usaste."),
    ("Sugestao calibrada", "Sugestao honesta: facto checado + provavel/possivel rotulado + pergunta de aprovacao.", "Uma sugestao completa sobre o sinal parado, com os tres degraus."),
    ("Exame final", "Calibracao completa: 1 certeza, 1 provavel, 1 possivel, 1 pergunta — cada uma com a gramatica certa do seu degrau.", "Escreve as quatro frases do exame final, uma por linha, rotuladas Certo/Provavel/Possivel/Pergunta."),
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
    ap = argparse.ArgumentParser(description="50 tiros: probabilidade + questionamento (Professora Raven).")
    ap.add_argument("--saida", default=r"C:\Users\marcu\AppData\Local\Temp\opencode\probabilidade_50.jsonl")
    args = ap.parse_args()
    saida = Path(args.saida)
    dialogo: list[str] = []
    with open(saida, "w", encoding="utf-8") as f:
        for i, (tema, excerto, tarefa) in enumerate(RONDAS, 1):
            transcricao = "\n".join(dialogo[-8:]) if dialogo else "(inicio da aula)"
            pergunta = f"{REGRAS}\n\nTranscricao compacta ate agora:\n{transcricao}\n\nPonto da aula ({tema}): {excerto}\n\nProfessora Raven: {tarefa}"
            r = correr(pergunta)
            erro_tempo = r["estado"] != "ok" or r["duracao"] > 90
            f.write(json.dumps({"ronda": i, "tema": tema, "tarefa": tarefa, "erro_tempo": erro_tempo, **r}, ensure_ascii=False) + "\n")
            f.flush()
            resp = r.get("resposta") or f"(falhou: {r.get('erro')})"
            dialogo.append(f"Professora Raven: {tarefa}\nGoblin: {resp[:160]}")
            print(f"[tiro {i}/50 {tema}] {r['estado']} {r['duracao']}s{' ERRO-TEMPO' if erro_tempo else ''}\n  Goblin: {resp[:280]}\n", flush=True)
    print(f"resultados: {saida}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
