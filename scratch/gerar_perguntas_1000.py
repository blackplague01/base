#!/usr/bin/env python3
"""Gera o banco PERGUNTAS-1000 do Goblin (perguntas basicas, rapidas, por sistema).

Saida: 04 - Estacao/visor/atendimento/goblin/PERGUNTAS-1000.md
Metodo: stems curtos x slots reais (IDs, agentes, blocos, portas, estados),
mais perguntas por item a partir da BD local. Sem padding: se uma categoria
nao tiver combinacoes distintas suficientes, o gerador falha em voz alta.
"""
import itertools
import sqlite3
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

IDS = ["31", "54", "128", "61", "65", "74", "59", "36", "69", "137", "155", "999"]
AGENTES = ["Raven", "Mercurio", "Goblin", "Golem", "Macbunto", "Marcus", "Andre", "Voz"]
BLOCOS = ["urgencias", "publicacoes", "atividades", "falar", "lembretes", "sessoes",
          "agendar", "palacio", "atrasados", "mercurio", "financeiro", "retoques"]
PORTAS = ["5173", "8770", "8776", "8123", "8443", "8790", "5174", "8080"]
ESTADOS = ["online", "a pensar", "erro", "silenciado", "sem ligacao ao hub", "provider com erro"]
ROTAS_PONTE = ["/health", "/index", "/status", "/clientes", "/agenda", "/pauta-agenda",
               "/entregas", "/mesa", "/chamados", "/lead", "/palacio/add", "/chamados/responder"]
PROCESSOS = ["consola", "hub", "ponte", "voz", "atendimento dev", "MCP local", "funil Tailscale", "gaveta do Macbunto"]
DISPOSITIVOS = ["PC", "celular", "iPad", "tablet"]


def itens_bd():
    """Itens reais para perguntas por item (publicacoes + tarefas recentes)."""
    db = Path(r"C:\Users\marcu\Raven\04 - Estacao\visor\atendimento\atendimento.db")
    pubs, trab = [], []
    try:
        con = sqlite3.connect(f"file:{db}?mode=ro", uri=True)
        con.row_factory = sqlite3.Row
        pubs = [dict(r) for r in con.execute(
            "SELECT id, dia, texto FROM palacio_itens WHERE tipo='publicacao' ORDER BY dia, id")]
        trab = [dict(r) for r in con.execute(
            "SELECT id, dia, texto FROM palacio_itens WHERE tipo IN ('tarefa','obrigacao') "
            "ORDER BY dia DESC, id DESC LIMIT 60")]
        con.close()
    except Exception:
        pass
    return pubs, trab


PUBS, TRAB = itens_bd()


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


def por_item_pubs():
    out = []
    for p in PUBS:
        i = p["id"]
        out += [
            f"o que e o #{i}?",
            f"qual o dia previsto do #{i}?",
            f"o #{i} esta postado?",
        ]
    return out


def por_item_trab():
    out = []
    for t in TRAB:
        i = t["id"]
        out += [
            f"o que falta no #{i}?",
            f"o #{i} esta aberto ou feito?",
        ]
    return out


CATS = [
    ("Identidade e widget do Goblin", 90, [
        "quem es tu?",
        "onde vives no painel?",
        "qual e o teu estado agora?",
        "o que significa o estado {e}?",
        "qual a cor do estado {e}?",
        "o som toca no estado {e}?",
        "o ponto fica como no estado {e}?",
        "como se muda o teu estado para {e}?",
        "no estado {e}, o comando {c} funciona?",
        "comandos que aceitas no chat: {c} serve para que?",
        "o que faz o /oi?",
        "o que faz o /clear?",
        "o que e o botao de som no cabecalho?",
        "qual e o teu provider e modelo atuais?",
        "o modelo muda onde, no painel?",
        "quem te alimenta com dados?",
        "que frase sai quando estas sem ligacao?",
        "que frase sai quando a resposta falha?",
        "porque falas curto e com #IDs primeiro?",
        "o que e a bolha Goblin a escrever?",
        "porque a bolha muda de frase durante a espera?",
        "o que acontece se eu der F5 enquanto respondes?",
        "a conversa fica guardada onde?",
        "o /oi gasta tokens do provider?",
        "o /clear apaga a conversa no servidor?",
        "o /oi na aba Dia funciona igual?",
        "o /clear no banner da Dia funciona?",
        "qual o tamanho do teu avatar no chat?",
        "qual o tamanho do teu avatar no banner?",
        "o que acontece se a tua arte nao carregar?",
        "a tua placa e de que cor e porque?",
        "o som persiste depois de recarregar a pagina?",
        "quem pode desligar o som das tuas mensagens?",
        "onde desligo o som em cada mensagem tua?",
        "o titulo da aba muda contigo como?",
        "o que significa o prefixo de atencao no titulo?",
        "estas sempre a vigiar mesmo sem eu digitar?",
        "a que horas acordas no widget?",
        "sabes que dia e hoje no painel?",
        "qual e a tua unica rotina?",
        "es agente ou so respondes consultas?",
        "o que e ser agente para ti?",
        "quem aprova as tuas acoes?",
        "podes publicar por mim?",
        "podes marcar feito o #{i}?",
        "podes apagar o #{i}?",
        "o que nao fazes dentro do widget?",
        "qual e o teu limite de resposta em frases?",
        "quando podes usar lista em vez de frases?",
        "as tarefas com o que sao descritas?",
    ], {"e": ESTADOS, "c": ["/oi", "/clear"], "i": IDS}),
    ("Painel Hoje e Dia", 110, [
        "que blocos tem a aba Hoje alem de ti?",
        "o que faz o bloco {b} na Hoje?",
        "onde fica o bloco {b} na Hoje?",
        "o bloco {b} aparece na aba {aba}?",
        "o {b} mostra o que?",
        "quem usa o bloco {b}?",
        "o que mostra a aba Dia?",
        "onde esta o teu banner na Dia?",
        "o que e o bloco atrasados da Hoje?",
        "o que e o bloco agendar?",
        "clientes sem data aparecem onde?",
        "o que e o bloco falar?",
        "o que e o bloco financeiro?",
        "o que e o bloco mercurio na Hoje?",
        "quantos blocos tem a Hoje por omissao?",
        "como alterno entre colunas e uma coluna na Hoje?",
        "o layout da Hoje sincroniza entre dispositivos?",
        "o que e a barra de urgencias no topo da Hoje?",
        "para que serve o botao Abrir casa Dia?",
        "o que esta sempre visivel na Hoje?",
        "a Dia tambem tem o teu chat completo?",
        "qual a diferenca entre a Hoje e a Dia para ti?",
        "o que e o bloco retoques?",
        "o que e o bloco sessoes?",
        "o que e o bloco lembretes?",
        "o que e o bloco atividades?",
        "onde vejo as minhas sessoes de hoje?",
        "onde vejo os clientes por agendar?",
        "o bloco {b} esta visivel por omissao?",
        "posso ocultar o bloco {b}?",
        "a ordem dos blocos muda onde?",
        "o bloco {b} entra na coluna da direita ou da esquerda?",
    ], {"b": BLOCOS, "aba": ["Hoje", "Dia"]}),
    ("Publicacoes e auditoria do Palacio", 150, [
        "quantas publicacoes estao postadas?",
        "quantas faltam postar?",
        "o que e uma publicacao vencida?",
        "o que e uma publicacao para hoje?",
        "qual a diferenca entre vencida e para hoje?",
        "o que significa estado nao_publicado?",
        "o que significa estado planejado?",
        "o que significa estado agendado?",
        "postado exige o que?",
        "o que e uma inconsistencia na auditoria?",
        "quantas inconsitencias ha?",
        "o que e fora da campanha?",
        "quais sao os itens fora da campanha?",
        "qual e o total de publicacoes?",
        "o que e a auditoria do hub?",
        "quem calcula a auditoria das publicacoes?",
        "a auditoria e calculada onde?",
        "com que frequencia o widget re-verifica a auditoria?",
        "o que e o retrato AUDITORIA DO HUB?",
        "publicado no futuro e possivel?",
        "feito sem publicado e uma inconsistencia?",
        "publicado sem link e uma inconsistencia?",
        "agendado exige prova de que?",
        "quantas futuras estao sem foto?",
        "quais sao as futuras sem foto?",
    ] + por_item_pubs() + [
        "qual e o #{i} por data?",
        "qual o formato do #{i}?",
        "o #{i} tem foto?",
        "qual o prazo do #{i}?",
        "qual a materia do #{i}?",
        "o #{i} esta atrasado?",
        "ha quantos dias o #{i} esta atrasado?",
    ], {"i": IDS}),
    ("Tarefas e atrasadas", 130, [
        "quais sao as ultimas tarefas?",
        "quantas tarefas estao abertas hoje?",
        "quantas tarefas ja foram feitas hoje?",
        "qual e a tarefa atrasada mais antiga?",
        "qual a mais antiga tarefa aberta?",
        "quantas tarefas abertas ha no total?",
        "quantas atrasadas abertas ha?",
        "as atrasadas ganham prioridade porquê?",
        "quando uma tarefa de ontem conta como atrasada?",
        "o que e uma obrigacao no Palacio?",
        "qual a diferenca entre tarefa e obrigacao?",
        "ultimas tarefas de hoje, lista curta?",
        "tarefas de ontem continuam visiveis onde?",
        "o que significa estado_prazo atrasado?",
        "o que significa estado_prazo sem_prazo?",
        "tarefa sem prazo pode ficar atrasada?",
        "porque as tarefas de hoje incluem as minhas perguntas?",
        "perguntas no chat viram tarefas?",
        "onde ficam guardadas as tarefas do dia?",
        "quem cria tarefas no Palacio?",
        "o que falta no #{i}?",
        "o #{i} e tarefa ou obrigacao?",
        "o #{i} esta vencendo hoje?",
        "quantas tarefas vencem hoje?",
    ] + por_item_trab(), {"i": IDS}),
    ("Chamados, Ponte e Mesa", 100, [
        "quantos chamados abertos do Palacio ha?",
        "qual e o chamado aberto do Palacio?",
        "quem comentou por ultimo no chamado do Palacio?",
        "como cito o ultimo a comentar?",
        "podes cobrar o @{a} pelo chamado?",
        "o que e a ponte Mercurio?",
        "em que porta corre a ponte?",
        "o que e o /ponte-admin/painel?",
        "quem pode ler o painel administrativo da ponte?",
        "o que e o canal de chamados local?",
        "quantas mensagens tem o canal de chamados?",
        "o que significa resolvido num chamado?",
        "quem resolve um chamado?",
        "o que e a Mesa do Debate?",
        "a Mesa esta neste retrato?",
        "o que acontece se eu te pedir para postar a cobranca?",
        "podes enviar mensagem ao @{a} pela ponte?",
        "a cobranca ao @{a} precisa de aprovacao porquê?",
        "qual o ultimo a comentar no chamado do Palacio?",
        "quando foi o ultimo comentario no chamado?",
        "o chamado do Palacio e sobre que?",
        "quem abriu o chamado do Palacio?",
        "quantas mensagens tem a thread do chamado?",
        "o que e em_resposta_a?",
        "como se sabe quem comentou por ultimo numa thread?",
        "o que e o fallback de chamados?",
        "posso ler chamados sem a ponte estar no ar?",
        "a ponte e o hub sao a mesma coisa?",
        "o {r} da ponte serve para que?",
        "o {r} e leitura ou escrita?",
        "quem usa o {r} da ponte?",
        "o @{a} comentou por ultimo em algum chamado?",
        "o @{a} respondeu a algum chamado aberto?",
    ], {"a": AGENTES, "r": ROTAS_PONTE}),
    ("Consola Raven e rosto VRM", 110, [
        "como funciona a consola da Raven?",
        "onde aparece o rosto VRM?",
        "como ligo o corpo na consola?",
        "o que faz o botao Mostrar corpo?",
        "o que e o ?corpo=1?",
        "o que e o ?vrm=1?",
        "qual o modo visual padrao?",
        "o que muda entre 3d e 2d?",
        "quais sao as cameras do rosto?",
        "o que faz a camera close?",
        "o que faz a camera torso?",
        "o que faz a camera inteiro?",
        "como a Raven fala pela consola?",
        "o que e o POST /api/fala?",
        "o que e o SSE /eventos?",
        "a consola abre com o corpo ligado ou desligado?",
        "porque a consola nasce com a lista?",
        "o GLB/VRM carrega quando?",
        "o que e o busto VRM?",
        "quantas expressoes tem o VRM?",
        "o que sao gestos .vrma?",
        "como solto uma pose sobre a Raven?",
        "o que e a moldura do corpo?",
        "a consola corre em que porta?",
        "a consola e o atendimento sao a mesma app?",
        "onde falo com a Raven na consola?",
        "o que e o avatar em pausa?",
        "o que significa corpo em pausa?",
        "posso trocar de corpo na consola?",
        "qual e o modelo oficial do corpo?",
        "o que e o toggle de corpo no cabecalho?",
        "a consola tem modo captura?",
        "o que faz o ?captura?",
        "o rosto pisca sozinho?",
        "o que e o preset de camera atual?",
        "como mudo a camera do rosto?",
        "o que e o selo de estado do avatar?",
        "o que e arrastar pose por cima do avatar?",
        "a visao usa a camera para imitar poses?",
        "o que e o menu de poses do avatar?",
        "o rosto reage ao audio da voz?",
        "o que e o lip-sync da Raven?",
        "a consola mostra telemetria de que?",
        "o que e o painel de conversa da consola?",
        "o @{a} aparece na consola?",
        "como falo com @{a} pela consola?",
        "o @{a} tem rosto na consola?",
        "a camera {cam} mostra o que?",
        "quando uso a camera {cam}?",
        "o que muda na camera {cam}?",
        "o modo {m} e para que?",
        "como mudo para o modo {m}?",
        "o que e o painel {x} da consola?",
        "para que serve {x} na consola?",
        "o rosto reage a voz no modo {m}?",
        "a camera {cam} serve para que cena?",
        "o {x} da consola esta sempre visivel?",
        "como abro o {x} na consola?",
        "o @{a} fala pela consola?",
        "o comportamento do rosto muda com o estado do @{a}?",
    ], {"a": AGENTES, "cam": ["close", "torso", "inteiro"], "m": ["3d", "2d"],
        "x": ["Conversas", "Admin", "Palco", "Arcade", "DebugDrawer", "CabecalhoConsola", "RodapeEstacao", "telemetria biocognitiva"]}),
    ("Processos, arranque e portas", 110, [
        "quem arranca a ponte Mercurio?",
        "por qual bat arranca tudo?",
        "o que e o acender_raven.bat?",
        "qual a ordem de arranque da casa?",
        "o que e o mordomo dos servidores?",
        "o que faz o gerir_visor.ps1?",
        "quantos hubs podem correr na 8770?",
        "porque dois hubs na mesma porta e mau?",
        "como se confirma se um servidor esta vivo?",
        "o que e o /health do hub?",
        "quem arranca a voz Kokoro?",
        "a voz demora a arrancar porquê?",
        "o que e o processo do agente opencode?",
        "porque reiniciar o agente ao mudar o plugin?",
        "o plugin carrega quando?",
        "o que e o SO_REUSEADDR no Windows?",
        "como se para um hub duplicado?",
        "a consola consegue matar-se a si propria?",
        "qual o comando de reinicio completo?",
        "o mordomo distingue processo de saude como?",
        "quantos processos python corre a casa?",
        "o Tailscale entra onde nesta historia?",
        "o que e a porta 8443?",
        "o MCP local esta no ar?",
        "a ponte sobe sozinha com o hub?",
        "quem sobe a consola primeiro e porquê?",
        "em que porta corre {x}?",
        "o que corre na porta {p}?",
        "quem arranca o servico da porta {p}?",
        "o {x} esta no ar como se sabe?",
        "o que faz a acao listar do mordomo?",
        "o que faz a acao parar do mordomo?",
        "o que faz a acao arrancar do mordomo?",
        "o que faz a acao reiniciar do mordomo?",
        "onde fica o diario do mordomo?",
        "o arranque deixa rasto onde?",
        "posso subir o hub a mao sem o mordomo?",
        "o que acontece se subir dois hubs?",
        "a voz conta-se pela saude ou pelo processo?",
        "o agente opencode reinicia para que?",
        "como sei se {x} esta vivo?",
        "quem arranca {x}?",
        "o {x} usa que porta?",
        "o servico da porta {p} e qual?",
        "a porta {p} e para que?",
        "que acao do mordomo mexe em {x}?",
        "o que faz a acao {ac} do mordomo?",
        "quando uso a acao {ac} do mordomo?",
        "o {x} tem endpoint de saude qual?",
        "o arranque de {x} deixa rasto onde?",
    ], {"p": PORTAS, "x": PROCESSOS, "ac": ["listar", "parar", "arrancar", "reiniciar", "muse", "voz"]}),
    ("Dados, sincronizacao e acesso", 70, [
        "onde moram os dados do atendimento?",
        "que ficheiro guarda as preferencias do painel?",
        "onde moram as preferencias do painel?",
        "como sincroniza PC, celular e iPad?",
        "o que e o pareamento do iPad?",
        "preciso de token para abrir o atendimento?",
        "onde se guarda o token no browser?",
        "o que expira no pareamento?",
        "a conversa do Goblin sincroniza entre dispositivos?",
        "onde fica guardada a conversa do widget?",
        "o ultimo resultado do Goblin fica onde?",
        "as preferencias do Hoje sincronizam como?",
        "o tema do atendimento sincroniza como?",
        "o que e o hub 8770 na cadeia de dados?",
        "a base de dados e SQLite de verdade?",
        "quem e o dono do atendimento.db?",
        "os dados saem para o provider?",
        "o retrato sai para o provider?",
        "o que vai no prompt para o provider?",
        "segredos podem ir no chat?",
        "o token da ponte entra no git?",
        "onde ficam as chaves locais?",
        "a conversa com o Goblin gasta tokens?",
        "o polling de 30s gasta tokens do provider?",
        "o /oi gasta tokens do provider?",
        "o /clear apaga a conversa no servidor?",
        "o cache de modelos dura quanto?",
        "o catalogo de modelos vem de onde?",
        "quantos modelos tem o catalogo?",
        "posso trocar o modelo sem reiniciar o hub?",
        "a sincronizacao vai para que dispositivo?",
        "o {d} recebe as preferencias como?",
        "o token expira no {d}?",
        "a conversa do widget existe no {d}?",
        "o painel sincronizado inclui a aparencia?",
        "o painel sincronizado inclui o layout do Hoje?",
        "quem guarda o token do painel?",
        "o pareamento usa link com token como?",
        "posso abrir o atendimento no {d}?",
        "os dados do {d} sao os mesmos do PC?",
        "os dados do {d} sao lidos de onde?",
        "o {d} precisa de token para que?",
        "as preferencias aparecem no {d} como?",
        "a conversa do Goblin existe no {d}?",
        "que ficheiro guarda {f}?",
        "onde fica guardado {f}?",
    ], {"d": DISPOSITIVOS, "f": ["as preferencias do painel", "a conversa do widget", "o ultimo resultado do Goblin", "o catalogo de modelos", "a chave Gemini", "o token da ponte"]}),
    ("Casa, agentes e maos", 80, [
        "quem e o @{a}?",
        "onde vive o @{a}?",
        "qual e o papel de @{a}?",
        "o @{a} e agente ou mao?",
        "quem aprova acoes externas?",
        "o que e um servo nomeado?",
        "quais sao os servos nomeados?",
        "quem e o master da casa?",
        "o @{a} toca no disco local?",
        "o @{a} responde por onde?",
        "quem e o arauto das redes?",
        "quem e o zelador das publicacoes?",
        "quando chamo o Golem?",
        "o Golem esta ativo agora?",
        "o que faz o Golem quando e chamado?",
        "quem e a mao ativa agora?",
        "o que e o Macbunto?",
        "onde fica o Macbunto?",
        "ser agente e so administrar consultas?",
        "qual a diferenca entre agente e mao?",
        "quem e o humano desta casa?",
        "o que o @{a} nao pode fazer?",
        "o @{a} precisa de aprovacao para que?",
        "quem forja e quem leva a rua?",
        "o @{a} tem ficha no Palacio?",
        "onde estao as fichas dos agentes?",
        "quem e o dono do Palacio de memorias?",
        "o @{a} e online ou local?",
        "o que agrega o Muse as conexoes?",
        "o Goblin e uma ponte?",
        "quantos agentes nomeados existem?",
        "quais sao as maos vivas agora?",
        "o que e um no executor?",
        "o @{a} pensa ou so cumpre?",
        "quem manda no @{a}?",
    ], {"a": AGENTES}),
    ("Vault Obsidian e licoes da Raven", 50, [
        "o que e o Palacio de memorias?",
        "onde fica a vault Obsidian?",
        "quem escreve na memoria?",
        "onde posso escrever na vault?",
        "o que sao os MOCs?",
        "quem vence, mapa ou codigo?",
        "diarios contam como estado atual?",
        "o que sao logs no Palacio?",
        "as notas tem frontmatter?",
        "como navego a vault por MOCs?",
        "o que e o mente_mapa?",
        "o que e a tree do Palacio?",
        "o que e a Gaveta Fria?",
        "onde a Estacao puxa a Gaveta?",
        "quem curadoria os contextos_diversos?",
        "o que nunca se edita a mao na memoria?",
        "precedencia codigo mapa prosa, como fica?",
        "medicao ou memoria, o que vale?",
        "saude ou presenca, como se confirma?",
        "o que e o axonio de um link?",
        "para que serve o Dataview aqui?",
        "as vistas geradas sao fonte?",
        "o que e o grafo vivo?",
        "quem pode escrever em contextos_diversos?",
        "o plugin carrega no arranque do opencode porquê importa?",
        "truncar texto escondido e aceitavel?",
        "o que significa recusar lixo com prova?",
        "deixar rasto e obrigatorio para que?",
        "automatizar a escrita no Palacio pode?",
        "saude do hub prova provider vivo?",
        "o que e o SEARCH_MEMORY?",
        "o que e o Digest da memoria?",
        "o que e a Sinapse nativa?",
        "onde fica a escrita canonica?",
        "o que e um axonio do Palacio?",
        "o Dataview conta como fonte?",
        "o grafo do Obsidian e o runtime?",
        "a vault precisa do Obsidian aberto para a Raven ler?",
        "quem responde, o Obsidian ou a Raven?",
        "onde moram as fichas dos agentes na vault?",
        "o que e um ramo do Palacio?",
        "quantas entradas tem o indice do Palacio?",
        "logs sao conhecimento vivo?",
        "o que e o Tecido de axonios?",
        "quem e o @{a} na vault?",
        "o @{a} tem ficha na vault?",
        "onde esta a ficha de @{a}?",
    ], {"a": AGENTES}),
]


def main() -> int:
    destino = Path(r"C:\Users\marcu\Raven\04 - Estacao\visor\atendimento\goblin\PERGUNTAS-1000.md")
    linhas = [
        "# PERGUNTAS-1000 — banco de perguntas basicas (rapidas) sobre os sistemas",
        "",
        "> [!quote] ==Mil perguntas curtas, classificadas por sistema, da mais direta a mais combinada.== "
        "Gerado a 2026-12-11 por `scratch/gerar_perguntas_1000.py` (stems x slots reais + perguntas por item da BD, deduplicado).",
        "",
        "Uso: ensino/teste do Goblin por amostragem — uma pergunta de cada vez, "
        "resposta curta e factual esperada. **B1** = um facto; **B2** = cruza dois factos.",
        "As respostas vivem no retrato (dados), no contexto CASA (casa/painel/consola), "
        "na skill `auditor-palacio` ou nas fontes indicadas. O que não estiver em lado nenhum "
        "deve devolver fronteira honesta (“não consta do retrato”), nunca invenção.",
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
            nivel = "B2" if ("{" in txt or len(txt) > 64) else "B1"
            linhas.append(f"{total}. [{nivel}] {txt}")
            if feitas >= quota:
                break
        if feitas < quota:
            print(f"ERRO: categoria '{titulo}' so gerou {feitas}/{quota} distintas", file=sys.stderr)
            return 1
        linhas.append("")
    assert total == 1000, total
    destino.write_text("\n".join(linhas) + "\n", encoding="utf-8")
    print(f"escrito: {destino} ({total} perguntas, {len(vistos)} distintas)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
