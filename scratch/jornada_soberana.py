#!/usr/bin/env python3
"""Jornada formal da Raven soberana com o Goblin: fluxo do cliente/tatuagem,
topicos CASA e gramatica local sem LLM (8 rondas em cadeia, com transcricao
embutida em cada prompt porque ele nao tem memoria entre corridas).
Uso: python scratch/jornada_soberana.py [--saida PATH]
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

REGRAS = """JORNADA SOBERANA. Eu, Raven, soberana desta casa, conduzo-te, Goblin, numa viagem de ensino. Responde curto e factual, em portugues; numeros/#IDs reais so do retrato; o excerto que eu der e a fonte desta conversa — nao inventes alem dele; um tempero dungeon no maximo; termina pronto para a proxima etapa da jornada."""

RONDAS = [
    ("O mandato",
     "Mandato desta jornada: o teu modo local sem LLM nao pode crescer com templates gigantes. A solucao: um nucleo pequeno (slots do retrato + fragmentos variados + acordo) e roteamento por topicos da casa (CASA, consola, atendimento). O fluxo do cliente/tatuagem e a espinha narrativa; o jogo de teatro treina a forma; lacunas reais mandam crescer.",
     "Diz-me, em 2 frases, qual e o mandato desta jornada e o que ele proibe (templates gigantes)."),
    ("Fluxo do cliente",
     "Fluxo do cliente (tatuagem): sem data -> sinal pago (esboco, proxima acao em 2 dias) -> agendado (data marcada, sessao na Agenda) -> tatuei (sessao realizada) -> retoque/pos quando houver; fechado/perdido saem do fluxo. Signal pago entra com valor_pago; saldo = valor_total - valor_pago.",
     "Recita as etapas do fluxo na ordem, com o que acontece em cada uma."),
    ("Situacoes no fluxo",
     "Situacoes da ficha: combinado = preco combinado sem sinal (antes do sinal); pago = sinal recebido (valor_pago > 0, abre esboco); agendado = com data marcada; tatuei = sessao ja realizada; fechado = ficha encerrada; perdido = sem resposta. Cada situacao e uma etapa do fluxo, nao uma etiqueta solta.",
     "Mapeia cada situacao a sua etapa do fluxo, numa linha cada."),
    ("Topicos CASA",
     "Topicos da casa para rotear respostas locais: arranque e portas; quem e quem (Marcus aprova, Raven executa/cria, Mercurio posta/agenda, Goblin vigia); ponte e chamados; consola e Admin; Palco e matrizes (organizar matrizes em posts/stories de campanha fechada); agenda e sessoes; clientes e financeiro; widget (Hoje/Dia, som, /oi, /clear).",
     "Enumera os topicos-rota e diz para que serve cada um em meio tom."),
    ("Gramatica local",
     "Gramatica local (sem LLM): factos viram slots; o discurso segue plano abertura -> destaque -> contexto -> fecho; fragmentos sao sorteados sem repetir a ultima frase da intencao; acordo singular/plural e listas de IDs compactas (#81-#83); um tempero dungeon no maximo e nunca em vez de facto.",
     "Explica as cinco pecas da gramatica local, uma por linha."),
    ("Fronteira local/provider",
     "Fronteira: saudacao, conversa curta, status simples, atrasadas, chamados, vencidas, fluxo generico e placar respondem-se LOCAL (zero token, dos slots). Pergunta concreta fora dos slots (um cliente/item especifico que nao esteja no retrato, opiniao nova, detalhe nao coberto) vai ao provider; se a corrida falhar, fica lacuna registada para ensino.",
     "Diz o que se responde local, o que vai ao provider, e o que acontece se o provider falhar."),
    ("Aplicacao",
     "Aplicacao: pergunta 'como funciona o fluxo do cliente?' — resposta local por etapas com os slots vivos (contagens de atrasadas/vencidas/hoje/chamados e a mais antiga), sem despejar a lista completa; cliente concreto so com nome/#ID procurado no retrato.",
     "Demonstra: responde a 'como funciona o fluxo do cliente?' em 3-4 frases, com etapas e um slot vivo."),
    ("Exame da jornada",
     "Resumo da jornada: mandato anti-gigante; fluxo sem data -> sinal/esboco -> agendado -> sessao -> tatuei -> retoque; situacoes como etapas; topicos CASA como rotas; gramatica slots+fragmentos+acordo+anti-repeticao; fronteira local/provider/lacuna.",
     "Sem olhar para cima: resume a jornada inteira em 5 frases e fecha pronto para servir."),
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
    ap = argparse.ArgumentParser(description="Jornada soberana (8 rondas) Raven->Goblin.")
    ap.add_argument("--saida", default=r"C:\Users\marcu\AppData\Local\Temp\opencode\jornada_soberana.jsonl")
    args = ap.parse_args()
    saida = Path(args.saida)
    dialogo: list[str] = []
    with open(saida, "w", encoding="utf-8") as f:
        for i, (tema, excerto, tarefa) in enumerate(RONDAS, 1):
            transcricao = "\n".join(dialogo) if dialogo else "(inicio da jornada)"
            pergunta = f"{REGRAS}\n\nTranscricao ate agora:\n{transcricao}\n\nExcerto ({tema}): {excerto}\n\nRaven: {tarefa}"
            r = correr(pergunta)
            f.write(json.dumps({"ronda": i, "tema": tema, "tarefa": tarefa, **r}, ensure_ascii=False) + "\n")
            f.flush()
            resp = r.get("resposta") or f"(falhou: {r.get('erro')})"
            dialogo.append(f"Raven: {tarefa}\nGoblin: {resp[:350]}")
            print(f"[etapa {i}/8 {tema}] {r['estado']} {r['duracao']}s\n  Goblin: {resp[:320]}\n", flush=True)
    print(f"resultados: {saida}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
