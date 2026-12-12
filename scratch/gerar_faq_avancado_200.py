#!/usr/bin/env python3
"""Gera o FAQ avancado (200 perguntas por abas) do Goblin.

Saida: 04 - Estacao/visor/atendimento/goblin/FAQ-AVANCADO-200.md
Metodo: stems por aba x slots reais, deduplicado, cotas exatas por categoria.
Sem padding: se faltar combinacao, falha em voz alta.
"""
import itertools
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

SEMANAS = ["semana atual", "mes atual", "ano"]
SITUACOES = ["combinado", "pago", "agendado", "tatuei", "fechado", "perdido"]
AGENTES = ["Raven", "Mercurio", "Goblin", "Golem", "Macbunto", "Marcus"]
BLocos = ["urgencias", "publicacoes", "atividades", "falar", "lembretes", "sessoes",
          "agendar", "palacio", "atrasados", "mercurio", "financeiro", "retoques"]
FILTROS = ["tudo", "ideia", "publicado", "post", "promocao", "story_reels"]
SINAIS = ["sistema", "voz", "evolucao", "catalogo"]


def variar(modelos, pools):
    vistos_local = set()
    for modelo_txt in modelos:
        chaves = [c.split("}")[0] for c in modelo_txt.split("{")[1:] if "}" in c]
        if not chaves:
            if modelo_txt not in vistos_local:
                vistos_local.add(modelo_txt)
                yield modelo_txt
            continue
        for combo in itertools.product(*[pools[c] for c in chaves]):
            txt = modelo_txt
            for chave, valor in zip(chaves, combo):
                txt = txt.replace("{" + chave + "}", str(valor), 1)
            if txt not in vistos_local:
                vistos_local.add(txt)
                yield txt


CATS = [
    ("Agenda, Sessoes e Retoques", 30, [
        "como vejo a {v} de sessoes?",
        "o que mostra a vista {v} da agenda?",
        "onde vejo as minhas sessoes de hoje?",
        "quantas horas de sessao ja fiz hoje?",
        "quantas horas por dia e a capacidade padrao?",
        "o que e um retoque na agenda?",
        "onde aparecem os retoques pendentes?",
        "o que e um lembrete de sessao?",
        "quem alimenta a agenda de sessoes?",
        "a agenda vem de que modulos do hub?",
        "posso ver sessoes de outro dia como?",
        "o ano e mes da agenda mudam o que?",
        "semana comeca em que dia?",
        "sessao sem cliente conta como?",
        "como sei se uma sessao esta agendada ou feita?",
        "o tray a agendar fica sempre visivel em que vistos?",
        "quem entra na fila a agendar?",
        "a agendar e a mesma fila do bloco agendar da Hoje?",
        "um cliente pago sem data fica onde?",
        "sessoes de amanha veem-se onde?",
        "a vista de mes mostra o que?",
        "posso imprimir ou partilhar a semana?",
        "horas por dia pode mudar onde?",
        "o que e a zona de agenda do estudio?",
        "a agenda do estudio e a do palacio sao a mesma?",
        "como distingo sessao de retoque?",
        "um retoque e uma sessao nova?",
        "lembretes de sessao servem para que?",
        "a agenda sincroniza com o hub como?",
        "sessao tatuei significa o que?",
    ], {"v": SEMANAS}),
    ("Clientes e CRM", 35, [
        "o que e a aba Clientes?",
        "o que e uma ficha de cliente?",
        "que situacoes tem um cliente?",
        "o que significa situacao {s}?",
        "cliente {s}: o que falta fazer?",
        "o que acontece quando um cliente paga sinal?",
        "a rotina de esboco abre quando?",
        "em quantos dias sai a tarefa de esboco?",
        "o que e a proxima acao de um cliente?",
        "o que e o valor_pago de uma ficha?",
        "como sei o saldo de um cliente?",
        "o que e a timeline de um cliente?",
        "que tipos de interacao ficam na timeline?",
        "interacao de direcao chegou significa o que?",
        "como registo uma interacao manualmente?",
        "cliente combinado e o que?",
        "cliente tatuei e o que?",
        "cliente perdido pode voltar?",
        "fichas com valor contam quantas?",
        "fichas quitadas sao quantas?",
        "como sei se um cliente deve?",
        "o que e o saldo vencido de um cliente?",
        "cliente sem data aparece em que blocos?",
        "como dou data a um cliente do agendar?",
        "a ficha do cliente liga a publicacoes como?",
        "posso ligar um cliente a uma publicacao do palacio?",
        "o que e o historico de chamadas de um cliente?",
        "o WhatsApp de um cliente fica onde?",
        "como abro a conversa com um cliente?",
        "o nome do cliente sai para o provider?",
        "a ficha guarda telemovel e email?",
        "quem e o @{a} na ficha de um cliente?",
        "cliente do @{a} tambem e meu cliente?",
        "a aba Clientes sincroniza entre dispositivos?",
        "o token do painel protege os clientes de quem?",
    ], {"s": SITUACOES, "a": AGENTES}),
    ("Mercurio, Mesa e chamados em profundidade", 35, [
        "onde esta a Mesa do Debate?",
        "quem atualiza a Mesa do Debate e quantas vezes por dia?",
        "o que contem a seccao de decisoes pendentes da Mesa?",
        "o que sao as aprovacoes do Marcus na Mesa?",
        "que campanhas estao ativas agora na Mesa?",
        "o que e o pulso do Mercurio?",
        "o que mostra o bloco mercurio da Hoje?",
        "como sei a ultima atividade do Mercurio?",
        "o Mercurio criou algum chamado hoje?",
        "que publicacoes o Mercurio fez hoje?",
        "o Mercurio pode editar codigo local?",
        "o Mercurio pode publicar sem aval?",
        "o que e a Porta A do Muse?",
        "o que e a Porta B do Muse?",
        "a Porta B esta ligada ou em estudo?",
        "qual a diferenca entre a porta A e a porta B?",
        "o Mercurio responde por onde?",
        "quanto tempo demora o Mercurio a responder?",
        "quem cobra quem na Mesa?",
        "uma cobranca minha ao @{a} aparece onde?",
        "o Mercurio sabe das minhas tarefas de hoje?",
        "o historico da Mesa fica onde?",
        "a Mesa tem arquivo mensal como os chamados?",
        "decisao pendente na Mesa e o que?",
        "aprovacao do Marcus na Mesa vale para que?",
        "quem pode escrever na Mesa?",
        "o Goblin le a Mesa inteira ou so o resumo do retrato?",
        "o resumo da Mesa no retrato vem de onde?",
        "a Mesa esta sincronizada no Drive?",
        "que ficheiro espelha a Mesa e onde?",
        "o espelho da Mesa no Drive chama-se como?",
        "o Mercurio bate o cartao quantas vezes?",
        "o que e a verificacao da tarde do Mercurio?",
        "decisoes pendentes da Mesa sao tarefas do Palácio?",
        "uma decisao da Mesa vira tarefa como?",
    ], {"a": AGENTES}),
    ("Sistema e Ajustes do Atendimento", 25, [
        "o que tem a aba Sistema?",
        "o que e a sub-aba Ajustes?",
        "o que e o Debug Mercurio no Sistema?",
        "o que e o Debug Raven no Sistema?",
        "que temas de aparencia existem?",
        "quantos presets de tema ha?",
        "o tema personalizado guarda o que?",
        "o modo sistema claro escuro muda o que?",
        "o contraste forte muda o que?",
        "a aparencia sincroniza entre dispositivos?",
        "onde mudo o layout do Hoje para uma coluna?",
        "onde mudo a sidebar do iPad?",
        "o que e a integracao Gemini dos Ajustes?",
        "a chave Gemini fica onde?",
        "a chave Gemini aparece no browser?",
        "como pareo o iPad no Sistema?",
        "o link de pareamento expira?",
        "quem esta emparelhado em Local agora?",
        "o que e o acesso via celular e iPad?",
        "o Sistema mostra a versao do hub onde?",
        "posso restaurar o Hoje padrao onde?",
        "restaurar o padrao do Hoje apaga o que?",
        "o Sistema e a Administracao da consola sao a mesma coisa?",
        "onde configuro o modelo do Goblin?",
        "onde desligo o som das mensagens do Goblin?",
    ], {}),
    ("Consola Admin (saupe, servidores, maos)", 30, [
        "o que mostra a saude da estacao no Admin?",
        "o que mede o sinal {s} na Administracao?",
        "quantos sinais mede o diagnostico?",
        "o que acontece se um sinal falhar?",
        "como vejo os servidores a correr no Admin?",
        "o que mostra o chip do hub nos servidores?",
        "o que fazem os botoes Reiniciar Agente e Reboot Mordomo?",
        "quantas maos estao vivas agora?",
        "quem sao as maos vivas agora?",
        "o shell esta ligado nas maos?",
        "o que e o token da rede nas maos?",
        "quantos MCP estao conectados?",
        "para que servem os MCP conectados?",
        "o que mostra a Ficha da Maquina?",
        "o reconhecimento facial e local ou nuvem?",
        "como inscrevo um rosto novo?",
        "o observador reporta o que?",
        "sensores de visao o que dao?",
        "o que e o medico da consola no Admin?",
        "a telemetria da evolucao mostra o que?",
        "o Admin e so leitura ou mexe em coisas?",
        "posso reiniciar o hub pela Administracao?",
        "reiniciar agente pela Administracao faz o que?",
        "o sinal de voz no diagnostico e o Kokoro como?",
        "o sinal de catalogo mede o que?",
        "o sinal de evolucao mede o que?",
        "o sinal de sistema mede o que?",
        "bloquear agora no Admin faz o que?",
        "liberar sem rosto desbloqueia como?",
        "o dispositivo emparelhado local precisa de token?",
    ], {"s": SINAIS}),
    ("Palco, acervo e arte", 25, [
        "o que e o Palco da consola?",
        "o que sao pilhas no Palco?",
        "o que e o acervo do Palco?",
        "como folheio o acervo no Palco?",
        "que filtros tem o folheador de arte?",
        "para que serve o filtro {f}?",
        "como ligo uma arte a uma publicacao do Palácio?",
        "o que e o palacio_id de uma arte?",
        "como vejo a foto de um chamado no Palco?",
        "o modal de foto de chamado mostra o que?",
        "posso editar a foto de um item do Palacio?",
        "onde fica a foto de um item do Palacio?",
        "a arte gerada da consola usa que servico?",
        "a chave Gemini serve para gerar o que?",
        "quanto custa uma imagem gerada?",
        "o acervo de imagens do Palacio mora onde no Drive?",
        "quantos PNGs transparentes tem o acervo?",
        "post com foto pendente como se marca?",
        "uma arte sem foto pode publicar?",
        "o Palco e o Atendimento partilham ficheiros como?",
        "pilha e subpilha qual a diferenca?",
        "como sei a que pilha pertence uma arte?",
        "o folheador tem paginacao como?",
        "estado ideia no Palco significa o que?",
        "uma peca arquivada no Palco vai para onde?",
    ], {"f": FILTROS}),
    ("Arcade e Sala de Maquinas", 10, [
        "o que e a Sala de Maquinas do Arcade?",
        "o rele da sala esta ligado agora?",
        "como arranco o rele da sala?",
        "o que acontece sem rele ligado?",
        "o corpo da sala esta aberto ou fechado?",
        "o que e o corpo da sala de maquinas?",
        "que jogos tem o Arcade?",
        "as ROMs do Arcade ficam onde?",
        "o Arcade corre na consola ou no hub?",
        "posso jogar no iPad pelo Arcade?",
    ], {}),
    ("Fluxos cruzados avancados", 10, [
        "o F5 a meio de uma pergunta perde a resposta?",
        "quanto tempo demora uma resposta do Goblin em media?",
        "o que acontece se o hub reiniciar a meio de uma corrida?",
        "um passe entre agentes soma pontos como?",
        "quando um chamado expira sem resposta?",
        "o que e o Auto-Higiene num chamado?",
        "a Gaveta puxa de quanto em quanto tempo?",
        "o cache de modelos dura quanto e o que invalida?",
        "trocar de modelo a meio de uma conversa muda o que?",
        "o que fica registado quando o Goblin falha?",
    ], {}),
]


def main() -> int:
    destino = Path(r"C:\Users\marcu\Raven\04 - Estacao\visor\atendimento\goblin\FAQ-AVANCADO-200.md")
    linhas = [
        "# FAQ-AVANCADO-200 — perguntas avancadas por abas (alvo: orientacao do Marcus)",
        "",
        "> [!quote] ==Duzentas perguntas curtas e diretas sobre como cada aba funciona, organisadas por sistema.== "
        "Gerado a 2026-12-11 por `scratch/gerar_faq_avancado_200.py` (stems x slots reais, deduplicado).",
        "",
        "Uso: ensino por amostragem e auditoria do Goblin — corre com `scratch/bateria50.py` "
        "adaptado ou pergunta diretamente no widget. **A1** = um facto; **A2** = cruza dois factos/sistemas.",
        "As respostas vivem no retrato (dados), no contexto CASA (casa/painel/consola), "
        "na skill `auditor-palacio`, na ficha de cada agente ou nas fontes indicadas. "
        "O que não estiver em lado nenhum deve devolver fronteira honesta (“não consta do retrato”), nunca invenção.",
        "",
    ]
    total = 0
    vistos: set[str] = set()
    for titulo, quota, modelos, pools in CATS:
        linhas.append(f"## {titulo} ({quota})")
        linhas.append("")
        feitas = 0
        for txt in variar(modelos, pools):
            if txt in vistos:
                continue
            vistos.add(txt)
            feitas += 1
            total += 1
            nivel = "A2" if ("{" in txt or len(txt) > 64) else "A1"
            linhas.append(f"{total}. [{nivel}] {txt}")
            if feitas >= quota:
                break
        if feitas < quota:
            print(f"ERRO: categoria '{titulo}' so gerou {feitas}/{quota} distintas", file=sys.stderr)
            return 1
        linhas.append("")
    assert total == 200, total
    destino.write_text("\n".join(linhas) + "\n", encoding="utf-8")
    print(f"escrito: {destino} ({total} perguntas, {len(vistos)} distintas)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
