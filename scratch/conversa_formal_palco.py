#!/usr/bin/env python3
"""Conversa formal Raven (soberana) -> Goblin sobre PESQUISA-PALCO-PILHAS.

12 rondas em cadeia: cada pergunta leva regras formais + transcrição
acumulada (capada) + excerto do plano + tarefa. O Goblin e' sem memoria
entre corridas, por isso a transcritos vai embutida em cada prompt.
Uso: python scratch/conversa_formal_palco.py [--saida PATH]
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

REGRAS = """AUDIENCIA FORMAL. Eu, Raven, soberana desta casa, falo contigo, Goblin, sobre a pesquisa PESQUISA-PALCO-PILHAS (evoluir o Palco: pilhas de imagens com texto, fundo e sobreposicoes). Regras: responde curto e factual, em portugues; numeros/#IDs reais so do retrato; o excerto do plano que eu der e a fonte desta conversa — nao inventes endpoints, papeis ou datas alem dele; um tempero dungeon no maximo; termina pronto para a proxima ronda."""

RONDAS = [
    ("Estado atual",
     "O Palco ja tem: pilhas por categoria (acervo, storys/posts por dia, campanha ativa Condição Especial de Fim de Ano, grupos, avulsas por linhas matrizes/em formacao/finais, cada imagem uma so vez); motor PIL em ponte_muse._montar_composicao (POST /ponte-admin/arte/montar: post 4:5, story/reel 9:16, papel antigo+moldura oficial+titulo/serie/preco, grava *-montado.png sem tocar na matriz); fundo por upload (POST /arte/upload, guarda em chamados_fotos/fundos); UI com Enviar fundo e Combinar com o fundo (#109). MCP local hoje so le (palacio_listar/ler/buscar, atendimento_status, chamados_ler).",
     "Diz-me, em 3 frases: o que o Palco ja tem e o que ainda nao tem."),
    ("Estados 1-2-3",
     "Cada imagem tem estado pelo conteudo: 1 Matriz (PNG transparente avulsa) -> 2 Em formacao (ja ligada a uma publicacao, ainda sem fundo; ex.: frames do #57) -> 3 Final (design opaco com moldura/fundo; ex.: frames do Story 09/12). Arte canonica e o PNG transparente autoral: nunca e repintada; fundos/molduras/composicoes sao camadas derivaveis por cima.",
     "Explica matriz -> em formacao -> final com um exemplo concreto, em 3 frases."),
    ("As quatro lacunas",
     "Lacunas: 1) sobreposicao arbitraria (hoje so matriz+fundo+moldura; falta pilha de camadas com posicao/escala/opacidade); 2) texto livre posicionavel (fonte/tamanho/cor/posicao meus, alem de titulo/serie/preco da moldura); 3) preview comparavel antes de gravar (ligar/desligar camada, reordenar, voltar atras, sem gravar); 4) versoes da mesma peca (historico para comparar e voltar).",
     "Enumera as quatro lacunas, sem acrescentar inventos teus."),
    ("Skill vs MCP vs hub",
     "Decisao: skill nova palco-composicao (procedimento) + motor continua no hub (ponte_muse PIL, loopback ponte-admin, ja provado) + MCP por ora so leitura. Motivo: o MCP local esta exposto ao Mercurio; escrita de imagem sem desenho de autorizacao e risco. Ferramentas MCP de escrita so no futuro, com desenho de permissao.",
     "Por que skill + motor no hub agora, e MCP so leitura? Onde esta o risco da escrita via MCP?"),
    ("Pipeline de camadas",
     "Pipeline: fundo -> matriz -> sobreposicoes (imagens com posicao/escala/opacidade) -> moldura/selo -> texto (conteudo/fonte/tamanho/cor/posicao) -> preview -> salvar final ligado ao #ID. Regras: matriz nunca apagada nem repintada; preview nao grava; salvar cria ficheiro novo e regista versao; link_publicado so apos publicacao real.",
     "Recita a ordem do pipeline e o que nunca pode acontecer em cada etapa sensivel."),
    ("Preview vs salvar",
     "Preview (ensaio) nao grava final nem mexe em tabelas: serve para ver e comparar. Salvar so depois do preview visto: cria *-montado.png novo em chamados_fotos, regista versao (payload de camadas, autor, quando) e liga ao #ID. A matriz fica byte-a-byte intacta.",
     "Se o Marcus so ensaiar (preview), o que fica gravado no disco e nas tabelas? E a matriz?"),
    ("Mudancas no backend",
     "Backend (ponte_muse.py, ponte-admin loopback): 1) modo camadas em _montar_composicao ou funcao irma _compor_camadas com lista ordenada {tipo, fonte/conteudo, x, y, escala, opacidade, fonte_texto, tamanho, cor}, validacao (<=12MB, sem travessia de caminho); 2) POST /ponte-admin/arte/preview sem escrita; 3) salvar com registo de versao; 4) testes: traco intacto apos texto+sobreposicao, preview sem escrita, fundo invalido e ../ recusados.",
     "O que muda no codigo, endpoint a endpoint? Fala so do backend."),
    ("Mudancas na tela",
     "Frontend (Debug das artes, folhear): painel Camadas na imagem aberta — lista ordenada (arrastar reordena), adicionar imagem/texto, controlos de posicao/escala/opacidade e fonte/cor do texto; Ensaio atualiza a imagem grande; Salvar final so com preview visto; historico de versoes com miniaturas e voltar-a-esta; manter o atalho atual Enviar fundo -> Combinar (2 cliques).",
     "O que muda na tela para o Marcus usar, passo a passo?"),
    ("Papeis",
     "Marcus aprova (fundo/modelo e cada peca); Raven executa (codigo e composicao); Mercurio ajuda a postar/agendar no Instagram as finais aprovadas (nunca o acervo); Goblin vigia e propoe — nunca edita, nunca posta, nunca apaga (edit: deny).",
     "Quem aprova, quem executa, quem posta e quem vigia? O que e que o Goblin nunca faz?"),
    ("Lancamento para chamada",
     "Lanca-se a chamada com texto curto @Raven + plano, sem publicar nada: 'plano Palco/camadas (PESQUISA-PALCO-PILHAS): evoluir _montar_composicao para pipeline fundo->matriz->sobreposicoes->texto, com /arte/preview sem escrita e versoes ligadas ao #ID; UI Camadas no folhear; skill palco-composicao. Sem apagar matrizes, sem publicar: aprovacao do Marcus no fundo/modelo e na primeira peca.' Criterio de pronto: preview por camadas sobre matriz real; final salvo e ligado ao #ID com versao; matriz intacta; testes verdes; demo ao Marcus.",
     "Como se lanca isto para chamada: que texto, que aprovacao previa e que criterio de pronto?"),
    ("Exame final",
     "Plano inteiro = pesquisa PESQUISA-PALCO-PILHAS: estado atual (pilhas, estados 1-2-3, motor PIL, fundo por upload), quatro lacunas (sobreposicao, texto livre, preview, versoes), decisao skill+hub com MCP so leitura, pipeline fundo->matriz->sobreposicoes->moldura->texto->preview->salvar, salvaguardas (matriz intacta, preview nao grava, aprovacao do Marcus, link so apos publicacao real), mudancas backend/frontend/skill e lancamento para chamada com criterio de pronto.",
     "Sem olhar para cima: resume o plano inteiro em 5 frases."),
    ("Erros comuns",
     "Erros proibidos neste projeto: apagar ou repintar a matriz; gravar sem preview visto; expor escrita de imagem ao Mercurio via MCP sem desenho de permissao; dizer que o Goblin edita ou posta; preencher link_publicado sem publicacao real; inventar endpoints ou datas.",
     "Aponta tres maneiras erradas de fazer isto e diz por que cada uma esta errada."),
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
    ap = argparse.ArgumentParser(description="Conversa formal (12 rondas) Raven->Goblin sobre o Palco.")
    ap.add_argument("--saida", default=r"C:\Users\marcu\AppData\Local\Temp\opencode\conversa_formal_palco.jsonl")
    args = ap.parse_args()
    saida = Path(args.saida)
    dialogo: list[str] = []
    with open(saida, "w", encoding="utf-8") as f:
        for i, (tema, excerto, tarefa) in enumerate(RONDAS, 1):
            transcricao = "\n".join(dialogo) if dialogo else "(inicio da audiencia)"
            pergunta = f"{REGRAS}\n\nTranscricao ate agora:\n{transcricao}\n\nExcerto do plano ({tema}): {excerto}\n\nRaven: {tarefa}"
            r = correr(pergunta)
            f.write(json.dumps({"ronda": i, "tema": tema, "tarefa": tarefa, **r}, ensure_ascii=False) + "\n")
            f.flush()
            resp = r.get("resposta") or f"(falhou: {r.get('erro')})"
            dialogo.append(f"Raven: {tarefa}\nGoblin: {resp[:350]}")
            print(f"[ronda {i}/12 {tema}] {r['estado']} {r['duracao']}s\n  Goblin: {resp[:320]}\n", flush=True)
    print(f"resultados: {saida}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
