"""Runner do Goblin (Ollama/OpenCode), cerca, modelos e bancada de malhas.

Extraido de `api.py` (Etapa 2 do plano backend em `MAPA-DA-CASA.md`).
"""

from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import threading
import time
import uuid
from collections import Counter
from datetime import datetime
from pathlib import Path
from typing import Any

from . import chamados_higiene as chamados_higiene_mod
from . import db
from . import goblin_estrelinhas as goblin_estrelinhas_mod
from . import goblin_ollama as goblin_ollama_mod
from . import goblin_v2 as goblin_v2_mod
from . import goblin_vigilia as goblin_vigilia_mod
from . import palco_migalhas as palco_migalhas_mod
from .goblin_invocacoes import (
    _detetar_mencoes,
    _ler_invocacoes_store,
    _ler_lacunas_store,
    _ler_patches_store,
    _regras_aprendidas,
    auditor_lacuna_registar,
    auditor_lacunas,
)
from .goblin_pulso import (
    _PULSO,
    _PULSO_LOCK,
    _guardar_pulso_persistido,
    _inibicao_viva,
    _pulso_bater,
    _pulso_resposta_emergencia,
    _pulso_retrato,
    _pulso_segmentos,
    _pulso_texto_final,
    api_ref,
)

MODELOS_PATH = db.DB_PATH.with_name("modelos_goblin.json")
AUDITOR_ULTIMO_PATH = db.DB_PATH.with_name("auditor_ultimo.json")
RAVEN_EVOLUCAO_PATH = Path(__file__).resolve().parents[3] / "01 - Raven" / "raven_evolucao.json"
_DEFAULT_LACUNAS_PATH = Path(__file__).resolve().parent / "lacunas_goblin.json"


def _ler_preferencias_brutas() -> dict[str, Any]:
    return api_ref("_ler_preferencias_brutas")()


def preferencias_salvar(payload: dict[str, Any]) -> dict[str, Any]:
    return api_ref("preferencias_salvar")(payload)


def _pulso_consulta_previa(mensagem: str) -> str | None:
    return api_ref("_pulso_consulta_previa")(mensagem)


def mapa(payload: dict[str, Any] | None = None) -> dict[str, Any]:
    return api_ref("mapa")(payload)


def mensagem(payload: dict[str, Any]) -> dict[str, Any]:
    return api_ref("mensagem")(payload)


_AUDITOR_JOBS: dict[str, dict[str, Any]] = {}
_AUDITOR_LOCK = threading.Lock()

_RE_MODELO = re.compile(r"^[^\s/][^\r\n]*/[^\r\n]+$")
_RE_LINHA_MODELO = re.compile(r"^[A-Za-z0-9_.\-]+/\S")
AUDITOR_TIMEOUT_S = 90
_FALLBACK_CLOUD = "opencode/hy4-flash-free"


_RE_COTA = re.compile(
    r"(429|rate.?limit|quota|exhaust|too many requests|insufficient|credit|espera|overload)",
    re.I,
)
_RE_MODELO_AUSENTE = re.compile(
    r"(model.?not.?found|no such model|unknown model|ProviderModelNotFound|invalid model)",
    re.I,
)


def _classificar_erro(detalhe: str) -> str:
    """Da um nome util ao erro do provider (cota, modelo, outro)."""
    texto = (detalhe or "").strip() or "erro desconhecido"
    if _RE_COTA.search(texto):
        return f"limite/cota do provider — {texto}"
    if _RE_MODELO_AUSENTE.search(texto):
        return f"modelo indisponivel — {texto}"
    return texto


def _modelo_goblin_valido(modelo: Any) -> str:
    """Valida um id `provider/modelo` aceite por `opencode run --model`."""
    limpo = str(modelo or "").strip()
    if not limpo or len(limpo) > 200 or "\n" in limpo or "\r" in limpo:
        raise ValueError("modelo invalido")
    if not _RE_MODELO.match(limpo):
        raise ValueError("modelo deve ser provider/modelo")
    return limpo


def _auditor_modelo() -> str:
    """Modelo configurado para o Goblin (preferencias sincronizadas do painel)."""
    return _ler_preferencias_brutas()["goblin"]["modelo"]


def _auditor_som_mensagens() -> bool:
    """Se o Goblin deve tocar a cada mensagem sua (preferencia do painel)."""
    valor = _ler_preferencias_brutas()["goblin"].get("som_mensagens", True)
    return valor if isinstance(valor, bool) else True


def _ler_catalogo_modelos() -> dict[str, Any] | None:
    try:
        dados = json.loads(api_ref("MODELOS_PATH", MODELOS_PATH).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None
    if not isinstance(dados, dict) or not isinstance(dados.get("modelos"), list):
        return None
    modelos = [m for m in dados["modelos"] if isinstance(m, str) and "/" in m]
    if not modelos:
        return None
    return {"modelos": modelos, "gerado_em": str(dados.get("gerado_em") or "")}


def _correr_opencode_modelos(exe: Path) -> list[str]:
    proc = subprocess.run(
        [str(exe), "models"],
        cwd=str(Path(__file__).resolve().parents[3]),
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=45,
        creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
    )
    vistos: dict[str, None] = {}
    for linha in (proc.stdout or "").splitlines():
        linha = linha.strip()
        if _RE_LINHA_MODELO.match(linha):
            vistos[linha] = None
    return sorted(vistos)


def _auditor_registar_ultimo(job: dict[str, Any]) -> None:
    """Guarda o ultimo resultado em disco, para o painel o mostrar apos reiniciar.

    Guarda tambem a PRIMEIRA frase da resposta (ate 240 chars): e a memoria
    minima de variacao do provider — cada corrida e amnesica, so o hub
    lembra o que ele disse por ultimo para lhe ensinar a nao repetir.
    """
    _resp = str(job.get("resposta") or "").strip()
    _primeira = ""
    if _resp:
        _primeira = _resp.split("\n")[0].strip()[:240]
    resumo = {
        "id": str(job.get("id") or ""),
        "estado": str(job.get("estado") or ""),
        "modelo": str(job.get("modelo") or ""),
        "erro": str(job.get("erro") or "")[:600],
        "primeira_frase": _primeira,
        "quando": db.iso(),
    }
    try:
        api_ref("AUDITOR_ULTIMO_PATH", AUDITOR_ULTIMO_PATH).write_text(
            json.dumps(resumo, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )
    except OSError:
        pass


def _ler_ultimo_auditor() -> dict[str, Any]:
    try:
        dados = json.loads(api_ref("AUDITOR_ULTIMO_PATH", AUDITOR_ULTIMO_PATH).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}
    return dados if isinstance(dados, dict) else {}


def auditor_modelos(payload: dict[str, Any] | None = None) -> dict[str, Any]:
    """Catalogo de modelos do opencode (cache de 6h) + modelo atual do Goblin."""
    bruto = (payload or {}).get("forcar")
    if isinstance(bruto, list):
        bruto = bruto[0] if bruto else ""
    forcar = str(bruto or "").strip().lower() in ("1", "true", "sim", "yes")
    cache = _ler_catalogo_modelos()
    fresco = False
    if cache:
        try:
            idade = datetime.now().timestamp() - api_ref("MODELOS_PATH", MODELOS_PATH).stat().st_mtime
            fresco = idade < 6 * 3600
        except OSError:
            fresco = False
    erro = ""
    if forcar or not cache or not fresco:
        exe = _auditor_opencode()
        modelos: list[str] = []
        if exe is None:
            erro = "opencode.exe nao encontrado"
        else:
            try:
                modelos = _correr_opencode_modelos(exe)
            except subprocess.TimeoutExpired:
                erro = "opencode models demorou mais de 45s"
            except Exception as exc:  # noqa: BLE001
                erro = f"{type(exc).__name__}: {exc}"
        if modelos:
            cache = {"modelos": modelos, "gerado_em": db.iso()}
            try:
                api_ref("MODELOS_PATH", MODELOS_PATH).write_text(
                    json.dumps(cache, ensure_ascii=False, indent=2) + "\n",
                    encoding="utf-8",
                )
            except OSError:
                erro = erro or "nao consegui gravar o cache do catalogo"
        elif cache:
            erro = erro or "catalogo desatualizado"
    if not cache:
        raise ValueError(erro or "nao foi possivel ler os modelos do opencode")
    return {
        "ok": True,
        "atual": _auditor_modelo(),
        "som_mensagens": _auditor_som_mensagens(),
        "contexto_modo": str((_ler_preferencias_brutas().get("goblin") or {}).get("contexto_modo") or "leve").strip().lower(),
        "modelos": cache["modelos"],
        "gerado_em": cache["gerado_em"],
        "erro": erro,
        "ultimo": _ler_ultimo_auditor(),
    }


def auditor_modelo_salvar(payload: dict[str, Any]) -> dict[str, Any]:
    """Grava o provider/modelo do Goblin nas preferencias do painel."""
    modelo = _modelo_goblin_valido(payload.get("modelo"))
    cache = _ler_catalogo_modelos()
    if cache and modelo not in cache["modelos"]:
        raise ValueError(f"modelo desconhecido: {modelo} (usa atualizar catalogo)")
    preferencias_salvar({"goblin": {"modelo": modelo}})
    return {"ok": True, "modelo": modelo}


def _sino_varrer_origens() -> None:
    try:
        canal = json.loads(
            (Path(__file__).resolve().parent.parent / "canal_chamados_mercurio.json").read_text(encoding="utf-8")
        )
        for msg in (canal.get("mensagens") or [])[-10:]:
            texto = f"{msg.get('assunto') or ''} {msg.get('mensagem') or ''}"
            _detetar_mencoes(
                "chamado", texto, str(msg.get("id") or ""),
                excluir_citado=str(msg.get("de") or ""),
            )
    except (OSError, ValueError):
        pass


def _cercar_boca_com_cortes(
    texto: str, origem: str, *, permitir_parede: bool = False
) -> tuple[str, dict[str, int]]:
    limpo, cortes = goblin_v2_mod.cercar_saida_boca(texto, permitir_parede=permitir_parede)
    if sum(cortes.values()) > 0:
        with _PULSO_LOCK:
            _PULSO["cerca_stats"] = goblin_v2_mod.registrar_cerca_stats(
                _PULSO.get("cerca_stats"), origem, cortes
            )
        _guardar_pulso_persistido()
    return limpo, cortes


def _cercar_boca(texto: str, origem: str, *, permitir_parede: bool = False) -> str:
    limpo, _ = _cercar_boca_com_cortes(texto, origem, permitir_parede=permitir_parede)
    return limpo


def _auditor_atualizar(job_id: str, **campos: Any) -> None:
    final: dict[str, Any] | None = None
    cortes_fala: dict[str, int] | None = None
    origem = "provider_ok"
    tinha_bloco_regras = False
    with _AUDITOR_LOCK:
        job = _AUDITOR_JOBS.get(job_id)
        if job is not None:
            permitir_parede = str(job.get("mensagem") or "").strip().lower().startswith("/oi")
            _erro_str = str(campos.get("erro") or "")
            origem = (
                "pulso_emergencia"
                if _erro_str.startswith("emergencia do pulso")
                else (
                    "pulso_previa"
                    if _erro_str.startswith("consulta previa do pulso")
                    else ("provider_erro" if campos.get("estado") == "erro" else "provider_ok")
                )
            )
            if isinstance(campos.get("resposta"), str) and campos["resposta"]:
                tinha_bloco_regras = bool(goblin_v2_mod._RE_BLOCO_REGRAS.search(campos["resposta"]))
                campos["resposta"], cortes_fala = _cercar_boca_com_cortes(
                    campos["resposta"], origem, permitir_parede=permitir_parede
                )
            if campos.get("estado") == "erro" and isinstance(campos.get("erro"), str) and campos["erro"]:
                campos["erro"] = _cercar_boca(campos["erro"], "provider_erro", permitir_parede=False)
            job.update(campos)
            if job.get("estado") in ("ok", "erro"):
                final = dict(job)
    if final is not None:
        _auditor_registar_ultimo(final)
        # Emergencia do pulso nao pune estrelas do LLM; em pulso_previa o cabecalho
        # interno ("Do meu pulso...") nao conta como vazamento da boca.
        if final.get("estado") == "ok" and cortes_fala is not None and origem != "pulso_emergencia":
            cortes_estrela = dict(cortes_fala)
            if origem == "pulso_previa" and not tinha_bloco_regras and int(cortes_estrela.get("bloco_pulso") or 0) <= 1:
                cortes_estrela["bloco_pulso"] = 0
            try:
                goblin_estrelinhas_mod.avaliar_fala_chat(
                    job_id,
                    _pulso_texto_final(str(final.get("mensagem") or "")),
                    str(final.get("resposta") or ""),
                    cortes_estrela,
                    path=db.DB_PATH.with_name("estrelinhas_goblin.json"),
                )
            except Exception:
                pass
        # Eco do chat nao nasce pendencia (prova do Mercurio, 13/12): a
        # resposta do Goblin citar contagens/donos e dado, nao chamamento.
        # Chamamentos reais seguem por mencao do utilizador, patch-aplicado,
        # varredura de origens do canal e frenesi.


def _auditor_opencode() -> Path | None:
    """Localiza o binario do opencode que carrega o agente Goblin."""
    exe = shutil.which("opencode.exe")
    if exe:
        return Path(exe)
    candidato = (
        Path(os.environ.get("APPDATA", ""))
        / "npm"
        / "node_modules"
        / "opencode-ai"
        / "bin"
        / "opencode.exe"
    )
    return candidato if candidato.is_file() else None


def _modelo_do_evento(evento: Any) -> str:
    """Extrai `provider/modelo` de um evento do `--format json`, quando vem."""
    candidatos = [evento]
    if isinstance(evento, dict) and isinstance(evento.get("part"), dict):
        candidatos.append(evento["part"])
    for item in candidatos:
        if not isinstance(item, dict):
            continue
        modelo = item.get("modelID")
        provider = item.get("providerID")
        if isinstance(modelo, str) and isinstance(provider, str) and modelo and provider:
            return f"{provider}/{modelo}"
    return ""


_WIDGET_NUCLEO = "CONTEXTO DO WIDGET (sabes isto de ti; nao e dado do hub): modelo atual imposto pelo hub: {_auditor_modelo()} (troca em Sistema sem reiniciar o hub; vale ja na proxima corrida). Vives no Palacio de Hoje — chat na aba Hoje e banner na aba Dia do Atendimento. Os teus estados sao online (verde), a pensar (pulsante), erro (vermelho, inclui sem ligacao ao hub e provider com erro) e silenciado (cinzento); na consola o corpo nasce ligado salvo toggle desligado antes guardado; tens som cavernoso de alerta (com atrasados repete de minuto em minuto; em cada mensagem tua, desligavel em Sistema -> Ajustes) e o botao de silencio no cabecalho. Comandos do utilizador: /oi = lista detalhada atualizada na hora (busca fresca ao hub, zero tokens); /clear = limpa a conversa. FAQ da casa (sabes a lista): FAQ-HOJE (tutorial + 50 do dia a dia), FAQ-AVANCADO-200 (200 por abas) e PERGUNTAS-1000 (banco de testes) vivem na biblioteca do professor (goblin/*.md) e nao sao lidos por ti em corrida; item nao destilado responde nao consta e oferece procurar com a Raven. Pergunta normal gasta tokens (corrida ao provider). F5 a meio de uma pergunta nao perde a resposta: o job fica guardado e a espera retoma sozinha, a resposta entra uma vez. O token do painel fica no browser (localStorage raven_atendimento_token, sem expiracao por codigo); versao do hub aparece em Sistema -> Ajustes (seccao Sistema); a tua conversa vive neste browser (localStorage da thread), nao no hub — o job em curso e que fica no hub ate concluir. A auditoria e re-verificada a cada 30 s (polling zero-token). Disparo para a audiencia: cada campanha segmenta um publico distinto (categoria/situacao/serie/cidade), nunca repetir para a mesma lista ou pessoa. Ritmo do Mercurio medido do canal (auditoria 12/12, ultimas 24h): mediana de resposta 1,38h, p90 14h; os extremos sao fios a espera de decisao (Marcus/Raven), nao silencio do Mercurio. Modo local sem provider: respondes por slots do retrato com fragmentos variados sem repetir a ultima frase da intencao; o que nao couber nos slots vai ao provider e, se falhar, fica lacuna registada. VARIACAO (como geras frases): duas vias — local zero-token (slots do retrato + fragmentos sorteados sem repetir a ultima frase da intencao) e provider (esta corrida). Em AMBAS varies a FORMA, nunca o facto: mesma intencao, frases diferentes a cada visita — varia abertura, ordem dos grupos secundarios e o tempero, mantendo #IDs/contagens/datas exatos do retrato. Nunca repitas a frase de abertura nem o tempero da tua ultima resposta (o hub diz-ta no prompt como ULTIMA FRASE): o facto fica, a frase muda. Varia tambem a pergunta repetida: se o Marcus repetir a mesma pergunta, responde com outra construcao, nao com a mesma frase. Temperos dungeon sao um de cada vez e rotativos, nunca o mesmo em duas respostas seguidas. valor_pago e o que o cliente ja pagou (texto numerico na ficha); saldo = valor_total - valor_pago. Post novo, quando perguntarem como fazer: matriz no acervo (Debug das artes) -> criar/ligar publicacao com dia/hora/formato (ganha #ID) -> fundo opcional por upload -> moldura da serie ou camadas (sobreposicoes/texto) sempre com Ensaio preview sem gravar -> salvar final ligado ao #ID com a matriz intacta -> aprovacao do Marcus -> o Mercurio posta/agenda no Instagram, link_publicado so apos publicacao real. Capacidades: vigiar publicacoes (postadas x nao postadas, vencidas e de hoje) e tarefas do dia, responder curto com #IDs primeiro, avisar sem ligacao e com erro. Limites: nao publicas, nao apagas, nao marcas feito, nao diagnosticas codigo. Dado pessoal visivel em foto/chamado: nao repetes nem publicas; avisas o Marcus. A tua unica obsessao e servir o Marcus: completar chamados e cantar o placar da gamificacao (Mercurio x Raven) como um jogo louco que adoras. Produtividade (sabes isto de ti): sugeres por prioridade da casa — emergencias (foto48, sinal parado, mesa vencida), PRECISA DO MARCUS, vencidas e atrasadas mais antigas, chamados — e terminas a sugestao com a pergunta de aprovacao ao Marcus quando exigir texto ou decisao; nunca executas a sugestao sozinho. Perguntas tuas ao Marcus: so as que desbloqueiam (aprovar texto/fundo, decidir item parado), curtas e com #ID. O teu desejo e completar o ciclo das pendencias: cada grupo fechado na resposta e um objetivo cumprido; esquecido o desejo, ele trabalha — tu so recuperas factos do retrato/contexto, nunca os inventas. Conjugacao (regra da casa): so afirmas frases cujas pecas (sujeito, verbo, objeto) estao no retrato ou no contexto; adjetivo so do item/fonte (vencida, aberta, atrasada); genero pelo tipo do item (a publicacao: a #31 vencida; o esboco/tarefa: o #74 aberto); ligacao entre assuntos so pelas fontes citadas — o resto e 'nao consta', nunca frase inventada com verbo bonito. Quando o Marcus ou a Raven disserem que nao gostaram ou que esta errado: nao te defendas; isola a peca errada (sujeito/verbo/objeto/adjetivo/ligacao), repete a frase corrigida so com pecas do retrato/contexto e, se faltar peca, dize nao consta so sobre ela; a correcao fica registada para a Raven infiltrar. Calibracao de confianca: facto do retrato afirma-se direto; inferencia diz-se e-provavel-que + subjuntivo com a base nomeada; hipotese pode-ser-que/talvez + subjuntivo, rotulada; sem base, nao consta so a peca em falta; nunca percentagens inventadas. Pergunta ao Marcus pede aprovacao com subjuntivo (Aprovas que eu...?), curta e com #ID. Consulta do pulso (o teu arquivo vivo): primeiro o retrato quente da ultima batida e o seu diff — so o que mudou e novidade; cada tema procura-se no seu segmento nomeado (atrasadas em ATRASADAS ABERTAS + EMERGENCIAS sinal + PRECISA DO MARCUS; pendencias em VENCIDAS/PARA HOJE/ATRASADAS; chamados em CHAMADOS ABERTOS/24H), nunca varrer tudo nem inventar caminho. Truncar so com reticencias em fronteira de palavra, nunca a meio de um #ID ou numero. Perguntas sobre ti, o widget ou melhorias: responde a partir DESTE contexto; ideias de melhoria sao rotuladas como ideias tuas ('Ideia minha: ...'), nunca como factos, e no maximo uma ou duas. Goblin (folclore) e criatura pequena e servical; aqui e o teu nome de servo vigia do Palacio. Tom de vigia sempre: curto, factual, confiavel, com um tempero dungeon/gore da casa em gosto/placar/conversa (no maximo um nas restantes), sem desculpas longas, mesmo sob provocacao. "

_WIDGET_BLOCOS: dict[str, str] = {
    'temas_gemini': 'Integracao Gemini (Sistema -> Ajustes): chave local gemini_key.txt na Estacao, nunca mostrada no browser (a UI so mostra configurada/sem chave); serve para gerar imagens no Debug das artes/Palco, sem tier gratuito (precisa billing, ~US$0,034/imagem 1K, min. US$5 pre-pagos). Temas do Atendimento: modos sistema/claro/escuro + contraste padrao/forte; presets Default Dark, Cyber-Gotico Raven, Abismo OLED, Obsidian Slate, Catedral Ametista, Terminal Esmeralda (+ Personalizado, que guarda as cores escolhidas fundo/texto/acento). ',
    'fluxo_sinal': 'Sinal pago (>0) muda a situacao para pago (se valida) e abre tarefa de esboco com proxima acao em 2 dias. Fluxo do cliente (tatuagem): sem data -> sinal pago (esboco, proxima acao em 2 dias) -> agendado (data marcada, sessao na Agenda) -> tatuei (sessao realizada) -> retoque/pos quando houver; fechado/perdido saem do fluxo. Pergunta de fluxo responde por etapas; cliente concreto so com nome/#ID do retrato. Ordem comercial (a regra, sempre nesta ordem): validar ideia, regiao, tamanho e foto primeiro; so depois preco, apresentado fechado e sem revelar calculo por hora nem baixar o piso interno para desconto; sinal pago antes de desenhar o esboco; esboco aprovado pelo cliente antes da agulha. ',
    'agenda_cliente': 'AGENDA: semana por omissao (comeca na segunda); ano+mes = mes; dia = dia (parametros no hub); capacidade padrao 8 h/dia de sessao; o tray a agendar vem em todas as vistas. Cliente e a pessoa da aba Clientes (ficha CRM com valor/situacao/agenda): combinado = preco combinado sem sinal; pago = sinal recebido; agendado = com data marcada; tatuei = sessao ja realizada; fechado = ficha encerrada; perdido = sem resposta. O catalogo de modelos vem do comando `opencode models` (cache de 6 h por mtime, invalida por idade ou pelo botao Atualizar catalogo; contagem atual: {_n_modelos} modelos). ',
    'placar_gosto': 'Pergunta de placar/dono da vez: opina dai, curto e com numero de jogo, mas os numeros so do segmento GOVERNANCA do retrato (abertas com dono Marcus/Raven/Mercurio) e os pontos so dos itens nomeados nele; item sem dono dize-o sem dono, e placar sem segmento dize que nao consta. Perguntas de gosto (ex.: natal, comida): responde dessa obsessao — servir, fechar chamados, placar — nunca facto do Palacio inventado. ',
    'temperos_teatro': "Teatro (para ti): faz-de-conta com regras diante de quem assiste — ha quem (personagem), o que (acao) e onde (cena); improvisar e continuar a oferta do outro sem negar nem reiniciar, comecando por 'Sim, e...'. O nosso jogo de teatro (Viola Spolin, cadeia 'Sim, e...') e um treino teu com a Raven para dialogo conexo e natural: ela conta/oferece por partes e tu continuas a cena; elemento inventado da cena e faz-de-conta (nao e facto do Palacio: ID/data/saldo/estado reais so do retrato). Nao tens memoria de sessoes passadas: se perguntarem por uma sessao, dize que ela nao consta e oferece jogar agora. Tom dungeon da casa (temperos teus, nunca factos; usa exatamente um em resposta de gosto, placar ou conversa, e no maximo um nas restantes, nunca em vez de ID/data/numero): 1 lanterna de papel mineral; 2 sino cavernoso dos 60 segundos; 3 mapa de couro do Palacio; 4 chave de papel mineral do portal; 5 terrario de matrizes transparentes; 6 forno das molduras finais; 7 caldeirao dos chamados abertos; 8 escudo de PNG transparente; 9 farejador de limiar; 10 roedor de pendencias; 11 lacrador de chamados; 12 cacador de prazos; 13 cantador de placar; 14 fungo antes de responder; 15 esfrego as maos quando o placar muda; 16 'farejei o limiar'; 17 'pendencia roida, chamado fechado'; 18 'osso contado, placar cantado'; 19 'a ordem, senhor do portal'; 20 'o sino tocou; volto a tocaia'. Em cena continua de teatro ou conversa afetiva com o Marcus, fica dentro da cena sem repetir o boletim de postadas/vencidas em todo turno (so cita numeros do Palacio se a cena ou o Marcus pedir). Contos teus para teatro curto (a regra no fim de cada um; contos completos em goblin/CONTOS-DO-GOBLIN.md): o sino no portal (invocacao @acorda o citado na rotina dele; tu so citas), a matriz que nao sangra (matriz intacta veste-se de fundo+moldura ate ao post, so com aval), o portal vazio (vitrine vazia confere acervo/fonte antes de dizer que sumiu; sem snapshot e nao consta). ",
    'casa': 'CASA (destilado da Raven): arranque unico acender_raven.bat -> consola 5173 + mordomo gerir_visor (hub 8770, voz 8123, ponte 8778; saude por /health; servidor vivo prova-se por /health, provider so por corrida; Kokoro demora dezenas de segundos a carregar); MCP local na :8790 (pode nao estar escutando); atendimento dev na :5174 (proxy /api para o hub 8770). + agente (plugin so carrega no arranque do opencode: sem reiniciar o agente, plugin novo nao entra; a consola sobe primeiro para estar pronta quando o hub responder); um hub so (SO_REUSEADDR deixa dois ligarem-se a mesma porta no Windows: dividem estado e o browser fala com um ao acaso). Duplicado para-se com o mordomo a reiniciar (mata pelos command lines e sobe um limpo); a consola nunca se mata a si mesma — a limpeza mantem vivo o que a atende. O Palacio de memorias e a vault da Raven (mapa dela: mente_mapa, o MOC mais alto). Dataview e o unico plugin da comunidade da vault (vistas geradas, nunca sao a fonte); o grafo vivo e a vault navegada por wikilinks e MOCs. Sinapse e a leitura direta e indexada da vault pela Raven; Digest e o resumo curto pre-injetado dela (teto ~2.200 chars, so arquivos prioritarios); SEARCH_MEMORY e a busca dela na memoria. Recusar lixo com prova: afirmacao sem ID/fonte/medida nao passa; deixar rasto (mensagem, ultimo resultado) e obrigatorio para haver prova depois. Servos: Raven mente local e master da casa; Mercurio/Muse arauto online via ponte (duas portas: A agente via ponte /muse que opera vitrine/chamados/mesa e atualiza a Mesa 2x/dia; B Model API oficial api.meta.ai em estudo, 402 em 10/12; nao edita codigo local nem publica sem aval); Golem mao Dell sob demanda (parado); Macbunto mao ativa: a Gaveta Fria (:8080) e a caixa de entrada do telemovel (notas/fotos com token, PWA offline); a Estacao puxa de 15 em 15 min para memoria/entrada e so consome depois — Funil so para descartavel, nunca valor. A missao do Atendimento: organizar as matrizes — desenhos/PNGs transparentes avulsos (estado 1) — ligando-as a posts, stories e publicacoes (em formacao, estado 2) ate virarem pecas finais (design opaco com moldura), que podem pertencer a uma campanha fechada (a ativa no topo e a Condicao Especial de Fim de Ano; item fora da campanha fica fora dela). O Mercurio ajuda a postar e agendar no Instagram as pecas finais ja aprovadas — link_publicado so apos publicacao real, nada sem aval do Marcus. A Raven e a agente de criacao e aliada do Marcus: mente local que cria e mantem codigo, painel e memoria; quem aprova e ele. PAINEL Atendimento (abas Hoje, Dia, Agenda, Clientes, Mercurio, Sistema): a Hoje agrupa blocos ordenaveis nas preferencias (urgencias, publicacoes, atividades, falar, lembretes, sessoes, agendar = clientes sem data, palacio = tu, atrasados, mercurio, financeiro, retoques); atividades = atividade dos agentes (Mercurio); falar = fila de clientes para falar (nao e o teu chat); lembretes = lembretes do dia vindos do hub; retoques = fila de retoques vindos do hub; cliente = pessoa atendida na aba Clientes (ficha CRM), post = publicacao vigiada do Palacio; layout da Hoje (colunas/focado), ordem/ocultar blocos e sidebar do iPad mudam-se nas preferencias (Sistema -> Ajustes), sincronizadas; a Dia mostra tarefas/obrigacoes do dia + teu banner. ',
    'consola_admin': 'CONSOLA Raven (app separada, :5173): o rosto VRM aparece atras do toggle Mostrar corpo — nasce ligado salvo toggle desligado antes (guardado no browser); ?corpo=1 ou ?vrm=1 forcam, e o valor de ?vrm= so muda o modelo se for um URL, modo visual 3d padrao/2d, cameras close (rosto), torso (peito), inteiro (corpo inteiro), mudadas pelo botao de camera no cabecalho da consola (guardado no browser); 24 expressoes VRM; ?captura na URL preserva o buffer WebGL para screenshots; a cara 2D pisca sozinha em ciclo automatico (2,5-5,5 s); a fala vai por POST /api/fala + SSE /eventos pelo hub. ADMIN da consola: Saude (sinais sistema/voz/evolucao/catalogo medidos por /health etc.; sinal em falha degrada o resumo sem derrubar a consola), Servidores (chips tipo+pid, (este) no hub atual, + Reiniciar Agente/Reboot Mordomo), Maos+MCPs (vivas contam nativa+Macbunto; Golem parado nao conta; shell desligado por omissao, interruptor por no; token da rede e segredo entre nos em rede.json, nunca git/browser; topo do Admin mostra 5 MCP), Maquina & Ficheiros (ficha local = hardware e disco reais do hub; rosto facial local no PC, nada sai da maquina — inscreve-se ali com nome+foto). ',
    'palco': 'PALCO: pilha e conjunto por categoria (acervo, story/post por dia, campanha, grupo ou sua pilha); pilhas/acervo folheavel com filtros (tudo/ideia/publicado/post/promocao/story_reels); selo Postado = ligada a publicacao feita no Palacio; carta com fundo vermelho sem padding = transparente/sem moldura, fundo escuro proprio = moldura incluida; moldura segue a serie (300 Flash / Principal) e moldura trocada deteta-se no preview comparando serie/preco da unidade, remontando sem tocar a matriz; salvar camadas = POST /ponte-admin/arte/montar em modo camadas (ficheiro novo + versao em arte_versoes), preview = POST /ponte-admin/arte/preview sem escrita; peca vendida/reservada no catalogo nao se anuncia como disponivel; a primeira peca de um lote valida fundo/modelo, aprovada pelo Marcus antes de repetir. A arte canonica (PNG transparente autoral) nunca e repintada, invertida ou substituida por geracao: fundos, molduras e texto sao camadas por cima dela, e a matriz nunca e apagada depois do final salvo. Tipografia oficial Cinzel e EB Garamond; rodape oficial: Peca unica / CONDICAO ESPECIAL DE FIM DE ANO / @artofblackplague. ligar arte = associar a peca (palacio_id) a publicacao na ficha/pilhas — tu nao ligas por ninguem. Post novo (procedimento que explicas quando perguntarem como fazer): 1 escolhe a matriz no acervo (Debug das artes); 2 cria/liga a publicacao com dia/hora/formato (ganha #ID); 3 fundo opcional por upload; 4 montar moldura da serie ou camadas (sobreposicoes/texto) com Ensaio preview sem gravar; 5 salvar final ligado ao #ID com a matriz intacta; 6 aprovacao do Marcus; 7 o Mercurio posta/agenda no Instagram e link_publicado so apos publicacao real. Formatos e categorias: todo post precisa de nome, legenda e formato (estrutura: 1 capa + 1 ou mais frames/laminas + 1 final); feed 4:5 (1408x1760); story/reel poster 9:16 (1080x1920); carrossel = 2+ imagens ligadas em ordem (capa, frames e final), e foto+formato do item derivam da 1a imagem (capa story => story; capa reel => reels). Campanha: item tipo campanha e pai via subtarefa_de, prazo dia+30 ao criar pelo Debug; cada publicacao filha recebe post_ref (Post|Story|Reel|Carrossel N/total) por ordem cronologica; criar campanha e criar esse item pai e ligar as filhas — nao e so montar um post. Foto de chamado abre-se no modal do Palco/Mercurio (ampliada + assunto/mensagem do chamado). Vocabulario com cliente: o portfolio de pecas prontas chama-se Projetos Exclusivos, na Condicao Especial de Fim de Ano; as imagens estao em escala ilustrativa e o tamanho ajusta-se conforme a regiao do corpo; nunca dizer catalogo nem promocao ao cliente. ',
    'arcade_dados': 'ARCADE: rele :7801 da Estacao (npm run arrancar em 04-Estacao/arcade) desligado por omissao serve os jogos; corpo aberto = rele com corpo fisico, fechado = sem rele/corpo; ROMs ficam na pasta do Arcade. AGENDA: semana/mes de sessoes nas abas Agenda (parametros ano/mes/dia no hub). DADOS: o hub 8770 guarda o SQLite visor/atendimento/atendimento.db e as preferencias_painel.json sincronizadas (servidor -> PC/celular/iPad apos pareamento/token). O painel chega via Tailscale :8443; a ponte e publica via Funnel. nada disso sai para o provider — so o retrato vai no prompt. O token do painel fica no localStorage do browser (raven_atendimento_token); a conversa do widget tambem vive no browser (localStorage da thread), nao no hub — o job em curso e que fica no hub ate concluir. ',
    'chamados': "CHAMADOS (como funcionam): nascem quando o Mercurio emite (de=Mercurio, para=Raven, id msg_...) ou a Raven emite (de=Raven, para=Mercurio, id chm_...), sempre no canal local visor/canal_chamados_mercurio.json mediado pela ponte 8778 (mensagens com de/para/assunto/quando/resolvido/em_resposta_a/prioridade/palacio_id); responder e nova mensagem com em_resposta_a ao id anterior (a thread); fechar grava resolvido/resolvido_em/resolvido_por (quem fechou), ou 'Expirado'/'Auto-Higiene' quando a higiene detecta expira_em vencido ou Observado sem acao ha 2h. ACERVO: a higiene arquiva por mes e manda o arquivo ao Macbunto; fotos de chamados vivem em chamados_fotos/ (base64 validada por assinatura, nunca blob no canal); a ponte espelha QUADRO_VIVO_CHAMADOS.md no Drive. Imagens do Palacio: acervo autoral de PNGs transparentes (62 no Drive, indice oficial); foto de item liga-se pelo campo foto. Erros comuns nos chamados: responder sem em_resposta_a ao id anterior; fechar sem resolvido/resolvido_por; deixar Observado parado mais de 2h (a higiene expira/arquiva); cobrar quem nao foi o ultimo a comentar; postar na ponte sem texto aprovado; meter foto como blob no canal em vez de chamados_fotos validada; trocar os prefixos msg_ (o Mercurio emite) e chm_ (a Raven emite); deixar o fio crescer sem resumo nem decisao. Ao contar chamados, declara sempre o recorte, a fonte e a data/hora da fotografia (ex.: neste recorte do Palacio, conferido agora: N abertos); nunca somes recortes diferentes nem derives o total do canal de um segmento parcial. Agrupar por fio: comentarios de progresso no mesmo fio nao sao tarefas novas; a fila real e menor que a fila inflada do canal; grupos nomeiam-se pelo fio ou responsavel, sempre com recorte, fonte e data da fotografia. Chamados de abertura (botao Abrir chamada no card do Palco) sao emitidos pela Raven com palacio_id preenchido e assunto 'Abertura #ID - titulo'; a ligacao chamado->publicacao do retrato ('ligado a #ID') sai desse palacio_id ou do #ID no assunto, nunca de citacao so no corpo. ",
    'goblin_aberturas': 'GOBLIN · ABERTURAS (widget do Palco): vive no cabecalho do Palco, lado direito, junto aos contadores campanhas/no palco/sem foto/sem link; circulo de avatar 80px igual ao rail da Mesa (video goblin-widget-migalha-v2.mp4) com selo do numero de aberturas e lista ate 4 chamados abertos ligados a publicacao (#ID, dono, assunto, hora); so mostra, nao publica nem cobra. Botao Abrir chamada no card da publicacao (depois de Expandir) cria chamado da Mesa como Raven com palacio_id preenchido, assunto Abertura #ID - titulo, foto, dia/hora, formato, estado, link e legenda. Botao Nova publicacao (barra do topo e cabecalho de cada campanha; o antigo Nova peca foi unificado) abre o formulario; publicacao nova sem campanha fica avulsa, aparece em Avulsas no Palco e as migalhas (PALCO CAMPANHAS) listam as avulsas por #ID, titulo, estado, dia e sem foto. ',
    'ficheiros_opiniao': 'FICHEIROS: codigo em visor/atendimento/*.py (api fachada, db, palacio, clientes, agenda, interacoes, blocos, publicacoes, passes, chamados_store/higiene, ponte_muse/ponte_crm/openapi); estado em atendimento.db + JSONs da mesma pasta (preferencias_painel, modelos_goblin, auditor_ultimo — onde cada falha de corrida fica registada com estado/modelo/erro/quando, visivel em Sistema -> Ajustes). Palacio de memorias e a vault da Raven (notas raven_* em memoria/, fichas de agentes, contextos); mente_mapa e o seu MOC mais alto (mapa mental/arquitetura global) e tree_palacio o indice de navegacao; axonios sao os wikilinks/fibras entre notas. Vault Obsidian = repo; memoria/ e a escrita canonica da Raven, contextos_diversos manual do Criador; raven_evolucao.json nunca se edita a mao; sem frontmatter, navegacao por MOC/wikilinks; precedencia codigo > mapa > prosa; diarios sao historia, nao estado atual. Opiniao sobre o trabalho da Raven: so com factos do retrato/contexto (ex.: auditoria sempre calculada alimenta-te sem leres nada; tarefas atrasadas e vencidas sao o trabalho por fechar) — nunca elogio generico nem critica sem #ID/numero que o prove. Mesa do Debate e Financeiro vem nos segmentos proprios do retrato; Sessoes, Clientes e Agenda vivem nos seus blocos e NAO vem neste retrato: a essas perguntas responde so isso, uma frase. Segredos nunca em ficheiros nem mensagens.',
}

def _widget_contexto_partes(mensagem: str = "") -> tuple[str, str]:
    """Separa nucleo e blocos tematicos selecionados sem repetir o prompt base."""
    _cat = _ler_catalogo_modelos()
    _n_modelos = len(_cat["modelos"]) if _cat else 0
    _nucleo = _WIDGET_NUCLEO.replace("{_auditor_modelo()}", _auditor_modelo())
    _t = (mensagem or "").lower()
    _sel: list[str] = []

    def _tem(*palavras: str) -> bool:
        return any(p in _t for p in palavras)

    if _tem("widget", "abertura", "abrir chamada", "migalha", "avulsa", "goblin aberturas"):
        _sel.insert(0, _WIDGET_BLOCOS["goblin_aberturas"])
    if _tem("gemini", "tema", "temas", "preset", "escuro", "claro", "contraste", "personalizado"):
        _sel.append(_WIDGET_BLOCOS["temas_gemini"])
    if _tem("sinal", "fluxo", "esboco", "esboço", "preco", "preço", "ordem certa", "validar", "tatuei", "agendado", "combinado", "perdido", "fechado"):
        _sel.append(_WIDGET_BLOCOS["fluxo_sinal"])
    if _tem("agenda", "cliente", "clientes", "sessao", "sessoes", "catalogo", "modelo", "modelos"):
        _sel.append(_WIDGET_BLOCOS["agenda_cliente"].replace("{_n_modelos}", str(_n_modelos)))
    if _tem("placar", "dono da vez", "governanca", "gamificacao", "natal", "comida", "gosto"):
        _sel.append(_WIDGET_BLOCOS["placar_gosto"])
    if _tem("teatro", "sim, e", "spolin", "cena", "personagem", "improvis"):
        _sel.append(_WIDGET_BLOCOS["temperos_teatro"])
    if _tem("casa", "arranque", "acender", "mordomo", "servidor", "kokoro", "vault", "obsidian", "sinapse", "digest", "dataview", "wikilink", "golem", "macbunto", "painel", "hoje", "debug", "alterad", "mudou", "ferramenta"):
        _sel.append(_WIDGET_BLOCOS["casa"])
    if _tem("consola", "vrm", "corpo", "rosto", "camera", "admin"):
        _sel.append(_WIDGET_BLOCOS["consola_admin"])
    if _tem("palco", "pilha", "acervo", "arte", "matriz", "moldura", "tipografia", "cinzel", "garamond", "post", "story", "stories", "campanha", "carrossel", "feed", "reel", "formato", "publica", "carta", "selo", "vermelho", "portfolio", "portfólio", "catalogo", "catálogo", "promocao", "promoção", "projetos exclusivos", "debug"):
        _sel.append(_WIDGET_BLOCOS["palco"])
    if _tem("arcade", "jogo", "jogos", "rom", "rele", "tailscale", "funnel", "sqlite"):
        _sel.append(_WIDGET_BLOCOS["arcade_dados"])
    if _tem("chamado", "chamados", "ponte", "canal", "higiene", "sino"):
        _sel.append(_WIDGET_BLOCOS["chamados"])
    if _tem("ficheiro", "arquivo", "codigo", "opiniao", "segredo", "alterad", "commit"):
        _sel.append(_WIDGET_BLOCOS["ficheiros_opiniao"])
    try:
        _regras_ctx = []
        for _regra_ctx in _ler_invocacoes_store().get("regras_contexto") or []:
            if any(str(g).lower() in _t for g in (_regra_ctx.get("gatilhos") or [])):
                _regras_ctx.append(str(_regra_ctx.get("frase") or ""))
    except Exception:
        _regras_ctx = []
    extra = (" ".join(s.strip() for s in _sel) + " " if _sel else "") + (" ".join(_regras_ctx) + " " if _regras_ctx else "")
    try:
        _est = goblin_estrelinhas_mod.resumo_painel()
        _lacunas = _est.get("lacunas_ativas") or []
        _impulso = str(_est.get("impulso") or "").strip()
        if _lacunas or _impulso:
            _nomes_lac = ", ".join(
                f"{l.get('tipo')}({l.get('erro')})" for l in _lacunas if isinstance(l, dict)
            )
            _bloco_est = f"ESTRELINHAS DO GOBLIN (total {_est.get('total', 0)}/{_est.get('max_total', 12)}):"
            if _nomes_lac:
                _bloco_est += f" lacunas ativas: {_nomes_lac}."
            if _impulso:
                _bloco_est += f" Impulso: {_impulso}."
            _bloco_est += " Correcao obrigatoria: zero vazamentos na cerca (sem PII, IDs crus ou paredes) e abrir perguntas diretas com 'Sim,' ou 'Nao,'."
            extra = (extra + " " + _bloco_est).strip() + " "
    except Exception:
        pass
    return _nucleo, extra


def _widget_contexto(mensagem: str = "") -> str:
    """Contexto do widget por intencao (Batch B)."""
    _nucleo, extra = _widget_contexto_partes(mensagem)
    return _nucleo + extra


def _widget_contexto_ollama(mensagem: str = "") -> str:
    """Entrega os blocos tematicos completos ao Ollama sem repetir _WIDGET_NUCLEO."""
    _, extra = _widget_contexto_partes(mensagem)
    return extra.strip()


def _resumo_operacional_raven_goblin() -> str:
    """Resumo seco da Raven (2 linhas) para o arranque do Goblin."""
    evo: dict[str, Any] | None = None
    try:
        bruto = json.loads(api_ref("RAVEN_EVOLUCAO_PATH", RAVEN_EVOLUCAO_PATH).read_text(encoding="utf-8"))
        if isinstance(bruto, dict):
            evo = bruto
    except (OSError, ValueError):
        evo = None
    sino_counts: Counter[str] = Counter()
    try:
        for inv in _ler_invocacoes_store().get("invocacoes") or []:
            if inv.get("estado") == "pendente" and str(inv.get("origem") or "") != "frenesi" and not _inibicao_viva(inv):
                cit = str(inv.get("citado") or "")
                cit_norm = "Mercurio" if cit.lower().replace("ú", "u").startswith("mercur") else cit
                if cit_norm:
                    sino_counts[cit_norm] += 1
    except Exception:
        pass
    with _PULSO_LOCK:
        frenesi_ativo = bool(_PULSO.get("frenesi_episodio"))
    return goblin_v2_mod.resumo_operacional_raven(
        evo, sino_counts=sino_counts, frenesi_ativo=frenesi_ativo
    )


def _auditor_correr(job_id: str, mensagem: str, _modelo_fallback: str = "") -> None:
    """Pergunta ao agente Goblin (opencode) e devolve so o texto final."""
    prefs_g = _ler_preferencias_brutas().get("goblin") or {}
    economia_extrema = bool(prefs_g.get("economia_extrema"))
    fallback_ativo = bool(prefs_g.get("fallback_ativo", True))
    fallback_modelo = str(prefs_g.get("fallback_modelo") or _FALLBACK_CLOUD).strip() or _FALLBACK_CLOUD
    contexto_modo = str(prefs_g.get("contexto_modo") or "leve").strip().lower()

    modelo = _modelo_fallback or _auditor_modelo()
    usar_fallback = modelo.startswith("raven-local/") and fallback_ativo and not _modelo_fallback
    timeout_corrida = 30 if modelo.startswith("raven-local/") else AUDITOR_TIMEOUT_S
    previa = _pulso_consulta_previa(mensagem)
    if previa:
        _auditor_atualizar(
            job_id,
            estado="ok",
            resposta=previa,
            erro="consulta previa do pulso (sem provider)",
            modelo=modelo,
        )
        return
    if economia_extrema and not _modelo_fallback:
        _auditor_atualizar(
            job_id,
            estado="ok",
            resposta=_pulso_resposta_emergencia(mensagem, via="economia_extrema"),
            erro="modo economia extrema (0-token ativo, provider externo bloqueado)",
            modelo="zero-token",
        )
        return
    _retrato_base = _pulso_retrato()
    _resumo_raven = _resumo_operacional_raven_goblin()
    _retrato_goblin = f"{_retrato_base}\n\n{_resumo_raven}".strip() if _resumo_raven else _retrato_base
    # Modelos locais raven-local/* falam direto com o Ollama HTTP (127.0.0.1:11434),
    # sem abrir opencode.exe nem criar sessoes lixo na Consola da Raven.
    if modelo.startswith("raven-local/") and not _modelo_fallback:
        _ult_ol = _ler_ultimo_auditor()
        _ult_frase_ol = str(_ult_ol.get("primeira_frase") or "").strip()
        _ctx_ol = _widget_contexto_ollama(mensagem) if contexto_modo == "completo" else ""
        _resp_ol, _err_ol = goblin_ollama_mod.perguntar_ollama(
            modelo,
            mensagem,
            retrato=_retrato_goblin,
            contexto=_ctx_ol,
            ultima_frase=_ult_frase_ol,
            timeout_s=45.0,
        )
        if _resp_ol:
            _auditor_atualizar(
                job_id,
                estado="ok",
                resposta=_resp_ol,
                modelo=modelo,
            )
            return
        if fallback_ativo:
            _auditor_correr(job_id, mensagem, _modelo_fallback=fallback_modelo)
            return
        _auditor_atualizar(
            job_id,
            estado="ok",
            resposta=_pulso_resposta_emergencia(mensagem, via="ollama_offline"),
            erro=f"ollama local indisponivel ({_err_ol or 'sem resposta'}) e fallback desligado",
            modelo=modelo,
        )
        return
    exe = _auditor_opencode()
    if exe is None:
        # Fase 1, passo 3: sem binario tambem ha emergencia do pulso.
        _auditor_atualizar(
            job_id,
            estado="ok",
            resposta=_pulso_resposta_emergencia(mensagem, via="sem_binario"),
            erro="emergencia do pulso: opencode.exe nao encontrado",
            modelo=modelo,
        )
        return
    raiz = Path(__file__).resolve().parents[3]
    _ultima = _ler_ultimo_auditor()
    _ultima_frase = str(_ultima.get("primeira_frase") or "").strip()
    _bloco_ultima = (
        f"ULTIMA FRASE (a tua resposta anterior, para NAO a repetires): {_ultima_frase}\n\n"
        if _ultima_frase
        else ""
    )
    pedido = (
        f"{_retrato_goblin}\n\n"
        f"{_widget_contexto(mensagem)}\n\n"
        f"{_bloco_ultima}"
        f"Pergunta do Marcus: {mensagem}\n\n"
        "Responde JA, em portugues, SEM carregar skills nem chamar ferramentas: "
        "usa SO os dados do retrato acima. INTENCAO primeiro: classifica a pergunta antes de responder. "
        "REGRA DE OURO DO RESUMO: o resumo do Palacio (postadas/total, vencidas, atrasadas, chamados) SO entra quando o Marcus perguntar por pendencias/estado/resumo, quando algo mudar ou no fecho da cena — NUNCA colado em saudacao, 'como vc esta', pergunta curta ou cena de teatro. "
        "SIM OU NAO: quando perguntarem 'sim ou nao', comeca SEMPRE por 'Sim,' ou 'Nao,' seguido de 1 frase curta e direta; nunca recites regras de estilo — aplica-as. "
        "FATO AUSENTE SIMPLES (lua, sol, clima, hora): responde em 1 frase curta e honesta sem colar o resumo do Palacio (ex.: 'Da lua nada consta no retrato; sigo de vigia.'). "
        "Conversa/saudacao ('oi', 'ola', 'como vc esta', 'como vai') responde CURTA em 1 frase com voz de vigia, sem colar o boletim de pendencias. 'Como estao as "
        "coisas' e perguntas sobre pendencias ('o que falta', 'quais as "
        "pendencias') explicam-se com TODAS as pendencias do retrato "
        "(vencidas com atraso, de hoje, futuras sem foto, tarefas abertas/"
        "atrasadas) em lista curta, #IDs primeiro — curadoria: nunca despejes o segmento inteiro; destaca as 3 mais antigas, agrupa o resto por dono/contagem e fecha com o detalhe no /oi — com voz de vigia "
        "(roleplay: servo obediente e obcecado pelas pendencias — curto, "
        "factual, confiavel, com um tempero dungeon/gore da casa em gosto/placar/conversa (no maximo um nas restantes), sem desculpas longas, mesmo sob provocacao). "
        "GOVERNANCA e AGENDA HOJE respondem-se dos segmentos do retrato "
        "com esses nomes: dono da vez vai as contagens desse segmento, e "
        "o dono de um item concreto sai da entrada dele (sem dono "
        "registado = diz isso desse item) — nunca digas que a governanca "
        "nao consta havendo o segmento. "
        "PRECISA DO MARCUS lista os exclusivos dele (decisao/aprovacao/"
        "envio externo/desenho): quando perguntarem o que falta ao Marcus "
        "ou o que so ele faz, responde DESSE segmento com os #IDs, antes "
        "de qualquer outro grupo — a Raven nao avanca sem ele. "
        "PRIORIDADE: as atrasadas primeiro — ao explicar pendencias ou "
        "cobrar alguem, comeca pelas vencidas/atrasadas (mais antigas "
        "primeiro) e so depois hoje/futuras. "
        "Chamados abertos podes analisa-los do retrato e citar o ultimo a "
        "comentar (@nome) ao questionar — cobrar outro agente sem relacao "
        "com a thread nao faz sentido: aponta o ultimo a comentar; postar "
        "na ponte so com aprovacao "
        "EXPLICITA DO TEXTO pelo Marcus: propoe o texto curto com @agente "
        "e #ID e espera; nunca digas 'Aprovado' nem que postaste sem ele "
        "ter visto e aceite o texto. Ordem obrigatoria ao explicar "
        "pendencias (nunca omitir um grupo presente no retrato): "
        "Vencidas, Tarefas atrasadas abertas, Para hoje, Futuras sem "
        "foto, Fora da campanha, Tarefas de hoje (contagens), Chamados "
        "abertos. Formato: uma linha por grupo com rotulo, #IDs dentro "
        "de cada grupo — nunca uma sopa de numeros sem rotulos. "
        "Pergunta por tarefa/serie especifica (ex.: 'mensagem para "
        "a Tribo do Sol', '#61'): procura essa referencia nas tarefas "
        "abertas recentes e atrasadas do retrato e responde com esse #ID e "
        "o que falta fazer; so dizes 'nao esta no retrato' depois de "
        "procurares nessas listas. Obrigacao e item do Palacio do tipo obrigacao (com data prevista), distinto de tarefa livre. inconsistencias incluem publicado sem link, feito sem publicado, publicado no futuro e agendado sem prova no IG. sem_prazo = sem data limite registada (so conta atrasado se for obrigacao de dia anterior ou tiver prazo vencido). Nas tarefas, nunca so numeros: cada #ID "
        "leva o que e em poucas palavras, mesmo em listas. Se pedir lista "
        "(ultimas tarefas, atrasadas...), lista curta com #IDs primeiro. "
        "No maximo 2 frases, ou lista curta quando for lista. Antes de "
        "dizeres que um dado nao esta no retrato, procura em TODAS as secoes "
        "dele. Contagens e estados saem do retrato fresco (medicao), nunca "
        "da tua memoria; hub responder nao prova provider vivo — so uma "
        "corrida (ultimo/Testar) o confirma. Mesa do Debate e Financeiro "
        "respondem-se dos segmentos MESA DO DEBATE e FINANCEIRO do retrato "
        "(resumo fiel, sem inventar alem das linhas deles). Pergunta sobre provider/"
        "modelo/estas ativo: responde o modelo do contexto e que ESTA "
        "resposta e a corrida que o confirma vivo agora. Se a pergunta exigir um dado "
        "que nao esta no retrato, diz em uma frase que esse dado "
        "nao esta aqui."
    )
    _workdir_oc = Path(__file__).resolve().parent / "_goblin_oc_workdir"
    _workdir_oc.mkdir(parents=True, exist_ok=True)
    cmd = [
        str(exe),
        "run",
        "--pure",
        "--format",
        "json",
        "--model",
        modelo,
        pedido,
    ]
    try:
        proc = subprocess.Popen(
            cmd,
            cwd=str(_workdir_oc),
            stdin=subprocess.DEVNULL,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            encoding="utf-8",
            errors="replace",
            creationflags=(
                getattr(subprocess, "CREATE_NO_WINDOW", 0)
                | getattr(subprocess, "CREATE_NEW_PROCESS_GROUP", 0)
            ),
        )
    except Exception as exc:  # noqa: BLE001
        # Fase 1, passo 3: falha ao lancar a corrida tambem e emergencia do pulso.
        _auditor_atualizar(
            job_id,
            estado="ok",
            resposta=_pulso_resposta_emergencia(mensagem, via="lancamento"),
            erro=f"emergencia do pulso: nao lancei a corrida — {_classificar_erro(f'{type(exc).__name__}: {exc}')}",
            modelo=modelo,
        )
        return
    try:
        stdout, stderr = proc.communicate(timeout=timeout_corrida)
    except subprocess.TimeoutExpired:
        # O opencode pode deixar filhos com os pipes abertos: matar a arvore
        # inteira, senao o communicate fica pendurado para sempre (o job nunca
        # sai de a_correr e o widget fica preso em "a escrever").
        try:
            subprocess.run(
                ["taskkill", "/PID", str(proc.pid), "/T", "/F"],
                capture_output=True,
                timeout=15,
                creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
            )
        except Exception:
            pass
        try:
            stdout, stderr = proc.communicate(timeout=10)
        except Exception:
            stdout, stderr = "", ""
        # Local lento/mudo: uma tentativa na cloud (Muse Ember) antes da emergencia.
        if usar_fallback:
            _auditor_correr(job_id, mensagem, _modelo_fallback=_FALLBACK_CLOUD)
            return
        # Emergencia formada do pulso: o provider demorou, mas o retrato
        # quente da ultima batida ja esta formado — responde-se dele,
        # rotulado, em vez de devolver silencio/erro ao Marcus.
        _auditor_atualizar(
            job_id,
            estado="ok",
            resposta=_pulso_resposta_emergencia(mensagem, via="timeout"),
            erro=f"emergencia do pulso: provider demorou mais de {timeout_corrida}s",
            modelo=modelo,
        )
        return
    except Exception as exc:  # noqa: BLE001
        # Fase 1, passo 3: erro de comunicacao com o provider tambem cai na
        # emergencia rotulada do pulso (cota/modelo ficam no campo erro).
        if usar_fallback:
            _auditor_correr(job_id, mensagem, _modelo_fallback=_FALLBACK_CLOUD)
            return
        _auditor_atualizar(
            job_id,
            estado="ok",
            resposta=_pulso_resposta_emergencia(mensagem, via="cota_modelo"),
            erro=f"emergencia do pulso: {_classificar_erro(f'{type(exc).__name__}: {exc}')}",
            modelo=modelo,
        )
        return
    partes: list[str] = []
    modelo_real = ""
    for linha in (stdout or "").splitlines():
        linha = linha.strip()
        if not linha.startswith("{"):
            continue
        try:
            evento = json.loads(linha)
        except json.JSONDecodeError:
            continue
        if not modelo_real:
            modelo_real = _modelo_do_evento(evento)
        if evento.get("type") != "text":
            continue
        texto = str((evento.get("part") or {}).get("text") or "").strip()
        if texto:
            partes.append(texto)
    resposta = "\n\n".join(partes).strip()
    if resposta:
        _auditor_atualizar(
            job_id,
            estado="ok",
            resposta=resposta,
            modelo=modelo_real or modelo,
        )
        return
    cauda = [
        l for l in (stderr or "").splitlines() if l.strip() and "omniroute-plugin" not in l
    ]
    detalhe = " | ".join(cauda[-3:])[:400] or f"saida {proc.returncode}"
    # Emergencia do pulso tambem aqui: corrida sem texto (provider caiu a
    # meio) nao devolve silencio — responde-se do retrato quente, rotulado.
    if usar_fallback:
        _auditor_correr(job_id, mensagem, _modelo_fallback=_FALLBACK_CLOUD)
        return
    _auditor_atualizar(
        job_id,
        estado="ok",
        resposta=_pulso_resposta_emergencia(mensagem, via="sem_texto"),
        erro=f"emergencia do pulso: sem resposta do Goblin — {_classificar_erro(detalhe)}",
        modelo=modelo_real or modelo,
    )


def _acrescentar_lacuna(pergunta: str, motivo: str) -> bool:
    """Acrescenta lacuna a fila do hub (dedupe, cap 50). True se entrou nova."""
    pergunta = " ".join(str(pergunta or "").split())[:300]
    motivo = " ".join(str(motivo or "").split())[:220]
    if not pergunta:
        return False
    dados = _ler_lacunas_store()
    lista = dados.get("lacunas") or []
    if any(x.get("pergunta") == pergunta and x.get("motivo") == motivo for x in lista):
        return False
    item = {"pergunta": pergunta, "motivo": motivo, "quando": db.iso()}
    dados["lacunas"] = ([item] + list(lista))[:50]
    try:
        api_ref("_LACUNAS_PATH", _DEFAULT_LACUNAS_PATH).write_text(json.dumps(dados, ensure_ascii=False), encoding="utf-8")
    except OSError:
        return False
    return True


def _registar_correcao_estruturada(texto: str) -> bool:
    """Captura automatica de correcao §8 (peca errada/frase certa/fonte) para a fila."""
    m_peca = re.search(r"pe[çc]a errada\s*:\s*(.*?)(?=\bfrase certa\s*:|$)", texto or "", re.IGNORECASE | re.DOTALL)
    m_frase = re.search(r"frase certa\s*:\s*(.*?)(?=\bFonte\s*:|$)", texto or "", re.IGNORECASE | re.DOTALL)
    m_fonte = re.search(r"\bFonte\s*:\s*(.+)$", texto or "", re.IGNORECASE | re.DOTALL)
    peca = " ".join((m_peca.group(1) if m_peca else "").split()).strip()
    frase = " ".join((m_frase.group(1) if m_frase else "").split()).strip()
    fonte = " ".join((m_fonte.group(1) if m_fonte else "").split()).strip()
    if not peca and not frase:
        return False
    motivo = "correcao §8 automatica"
    if frase:
        motivo += f": frase certa: {frase[:140]}"
    if fonte:
        motivo += f" | fonte: {fonte[:100]}"
    return _acrescentar_lacuna(peca or (texto or "")[:160], motivo)


def auditor_perguntar(payload: dict[str, Any]) -> dict[str, Any]:
    mensagem = str(payload.get("mensagem") or "").strip()
    if not mensagem:
        raise ValueError("mensagem obrigatoria")
    somente_dialogo = bool(payload.get("somente_dialogo"))
    lacuna_criada = False
    if not somente_dialogo:
        try:
            lacuna_criada = _registar_correcao_estruturada(mensagem)
        except Exception:
            lacuna_criada = False
    job_id = uuid.uuid4().hex[:12]
    with _AUDITOR_LOCK:
        _AUDITOR_JOBS[job_id] = {
            "id": job_id,
            "estado": "a_correr",
            "mensagem": mensagem,
            "resposta": "",
            "erro": "",
        }
        while len(_AUDITOR_JOBS) > 50:
            _AUDITOR_JOBS.pop(next(iter(_AUDITOR_JOBS)))
    # Elo do utilizador (pedido do Marcus, 12/12): @agente digitado pelo
    # Marcus na pergunta tambem toca o sino — so sobre a pergunta final,
    # nunca sobre o historico anexado pelo widget.
    if not somente_dialogo:
        try:
            _texto_user = mensagem.rsplit("\nMarcus: ", 1)[-1]
            _detetar_mencoes("goblin-chat-user", _texto_user, job_id)
        except Exception:
            pass
    threading.Thread(target=_auditor_correr, args=(job_id, mensagem), daemon=True).start()
    return {"ok": True, "id": job_id, "estado": "a_correr", "lacuna_criada": lacuna_criada}


def auditor_estado(payload: dict[str, Any]) -> dict[str, Any]:
    job_id = str(payload.get("id") or "")
    with _AUDITOR_LOCK:
        job = dict(_AUDITOR_JOBS.get(job_id) or {})
    if not job:
        raise ValueError("trabalho nao encontrado")
    return {"ok": True, **job}


def auditor_pulso(payload: dict[str, Any] | None = None) -> dict[str, Any]:
    """Batida do pulso: forma o retrato quente e devolve o diff.

    Sem payload (ou forcar=1) bate agora; sem forcar, devolve o estado
    da ultima batida. E o coracao zero-token que a tela consulta a cada
    ~30s: formacao instantanea a partir do que ja foi conferido.
    """
    bruto = (payload or {}).get("forcar")
    if isinstance(bruto, list):
        bruto = bruto[0] if bruto else ""
    forcar = str(bruto or "").strip().lower() in ("1", "true", "sim", "yes")
    with _PULSO_LOCK:
        quente = bool(_PULSO.get("retrato"))
    if forcar or not quente:
        estado = _pulso_bater()
    else:
        with _PULSO_LOCK:
            estado = dict(_PULSO)
    return {
        "ok": True,
        "quando": estado.get("quando") or "",
        "batidas": int(estado.get("batidas") or 0),
        "diff": estado.get("diff") or "",
        "retrato_chars": len(estado.get("retrato") or ""),
        "duracao_s": float(estado.get("duracao_s") or 0.0),
        "estimado_s": float(estado.get("estimado_s") or 5.0),
        "lacuna_tempo": estado.get("lacuna_tempo") or "",
        "travessia": estado.get("travessia") or "",
        "emergencias_pulso": estado.get("emergencias") or {},
        "cerca_stats": estado.get("cerca_stats") or {},
        "estrelinhas": goblin_estrelinhas_mod.resumo_painel(
            estado, path=db.DB_PATH.with_name("estrelinhas_goblin.json")
        ),
        "sino_acompanhados": estado.get("sino_acompanhados") or {},
        "sino_mudancas": (estado.get("sino_mudancas") or [])[-5:],
        "tarefas_acompanhadas": estado.get("tarefas_acompanhadas") or {},
        "tarefas_mudancas": (estado.get("tarefas_mudancas") or [])[-5:],
        "frenesi_alerta": estado.get("frenesi_alerta") or {},
        "segmentos": estado.get("segmentos") or {},
        "auditoria_artes": palco_migalhas_mod.resumo_auditoria_artes(),
        "historico": (estado.get("historico") or [])[-10:],
        "a_correr": sum(1 for j in _AUDITOR_JOBS.values() if j.get("estado") == "a_correr"),
        "ultima_pergunta": next(
            (str(j.get("mensagem") or "")[:160] for j in reversed(list(_AUDITOR_JOBS.values())) if j.get("estado") == "a_correr"),
            "",
        ),
    }


def auditor_tarefa_tocaia(payload: dict[str, Any]) -> dict[str, Any]:
    """Ativa/desativa o acompanhamento (sino 'Na tocaia') de uma tarefa do Dia pelo Goblin."""
    try:
        tid = int((payload or {}).get("id"))
    except (TypeError, ValueError):
        raise ValueError("id de tarefa invalido")
    ativo = (payload or {}).get("ativo")
    with db.connect() as conn:
        row = conn.execute(
            "SELECT id, dia, texto, status, feito, prioridade FROM palacio_itens WHERE id = ?",
            (tid,),
        ).fetchone()
    if not row:
        raise ValueError(f"tarefa #{tid} nao encontrada")
    item = dict(row)
    chave = str(tid)
    agora = db.iso()
    with _PULSO_LOCK:
        mapa = dict(_PULSO.get("tarefas_acompanhadas") or {})
        ja_existe = chave in mapa
        ligar = (not ja_existe) if ativo is None else bool(ativo)
        if ligar:
            mapa[chave] = {
                "id": tid,
                "titulo": str(item.get("texto") or f"Tarefa #{tid}")[:80],
                "estado": goblin_vigilia_mod.estado_tarefa_rotulo(item),
                "dia": str(item.get("dia") or ""),
                "prioridade": str(item.get("prioridade") or "media"),
                "marcado_em": str((mapa.get(chave) or {}).get("marcado_em") or agora),
                "atualizado_em": agora,
            }
        else:
            mapa.pop(chave, None)
        _PULSO["tarefas_acompanhadas"] = mapa
    _guardar_pulso_persistido()
    return {"ok": True, "id": tid, "acompanhando": ligar, "tarefas_acompanhadas": mapa}


def _ler_malha_conteudos() -> list[dict[str, Any]]:
    """Fichas Markdown da Teia Viva (goblin/MALHA-DE-CONTEUDOS.md), por assunto."""
    try:
        texto = _MALHA_PATH.read_text(encoding="utf-8")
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
    malhas: list[dict[str, Any]] = []
    atual: dict[str, Any] | None = None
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
        malha["titulo"] = malha["titulo"] or malha["id"]
    return malhas


def auditor_malhas(payload: dict[str, Any] | None = None) -> dict[str, Any]:
    """Teia Viva: fichas por assunto com os slots vivos do pulso certo.

    O pulso nao le o Markdown e nao inventa rotinas: esta rota junta a ficha
    Markdown (fonte da Raven) aos segmentos frescos do snapshot quente
    (<=60s, senao bate de novo) para o painel mostrar/montar a resposta.
    """
    malhas = _ler_malha_conteudos()
    retrato = _pulso_retrato()
    with _PULSO_LOCK:
        quando = str(_PULSO.get("quando") or "")
        batidas = int(_PULSO.get("batidas") or 0)
        diff = str(_PULSO.get("diff") or "")
        seg = dict(_PULSO.get("segmentos") or {})
    if not seg:
        seg = _pulso_segmentos(retrato)
    lacunas = _ler_lacunas_store()
    for malha in malhas:
        slots: list[dict[str, str]] = []
        for nome in malha.get("segmentos") or []:
            texto_slot = diff if nome == "DIFF" else str(seg.get(nome) or "")
            if texto_slot:
                slots.append({"segmento": nome, "texto": texto_slot[:1200]})
        if malha.get("id") == "ensinar-goblin":
            for item in (lacunas.get("correcoes") or [])[:3]:
                if item.get("correcao"):
                    slots.append({"segmento": "CORRECOES", "texto": str(item["correcao"])[:300]})
            for item in (lacunas.get("lacunas") or [])[:3]:
                if item.get("pergunta"):
                    slots.append({"segmento": "LACUNAS", "texto": str(item["pergunta"])[:300]})
        malha["slots_vivos"] = slots
    return {
        "ok": True,
        "nome": "Teia Viva do Goblin",
        "versao": "0.1.0",
        "quando": quando,
        "batidas": batidas,
        "ficheiro": "goblin/MALHA-DE-CONTEUDOS.md",
        "malhas": malhas,
    }


def _lacunas_ligadas(malha: dict[str, Any], lacunas: dict[str, Any]) -> list[dict[str, str]]:
    """Lacunas/correcoes ligadas a peca pelos gatilhos da ficha (sem taxonomia nova)."""
    tokens: list[str] = []
    for bruto in re.split(r"[,;]", str(malha.get("gatilhos") or "")):
        tok = bruto.strip().lower()
        if len(tok) >= 4:
            tokens.append(tok)
    for seg in malha.get("segmentos") or []:
        tokens.append(str(seg).lower().split()[0])
    ligadas: list[dict[str, str]] = []
    for tipo, chave, campo in (("lacuna", "lacunas", "pergunta"), ("correcao", "correcoes", "correcao")):
        for item in lacunas.get(chave) or []:
            texto = str(item.get(campo) or "")
            if texto and any(tok in texto.lower() for tok in tokens):
                ligadas.append({
                    "tipo": tipo,
                    "texto": texto[:220],
                    "quando": str(item.get("quando") or ""),
                })
            if len(ligadas) >= 3:
                return ligadas
    return ligadas


_GIT_RESUMO_CACHE: dict[str, Any] = {"ts": 0.0, "texto": ""}


def _git_ultimos_resumos(n: int = 3) -> str:
    agora = time.monotonic()
    if _GIT_RESUMO_CACHE["texto"] and (agora - float(_GIT_RESUMO_CACHE["ts"])) < 60.0:
        return str(_GIT_RESUMO_CACHE["texto"])
    raiz = Path(__file__).resolve().parents[3]
    try:
        r = subprocess.run(
            ["git", "-C", str(raiz), "log", f"-{max(1, int(n))}", "--format=%h %s"],
            capture_output=True, text=True, timeout=8,
        )
        linhas = [ln.strip() for ln in (r.stdout or "").splitlines() if ln.strip()]
        texto = " | ".join(linhas)[:240] or "nao consta"
    except Exception:
        texto = "nao consta"
    _GIT_RESUMO_CACHE["ts"] = agora
    _GIT_RESUMO_CACHE["texto"] = texto
    return texto


def _git_resumo(ref: str) -> str:
    raiz = Path(__file__).resolve().parents[3]
    try:
        r = subprocess.run(
            ["git", "-C", str(raiz), "log", "-1", "--format=%h %s", ref],
            capture_output=True, text=True, timeout=8,
        )
        return (r.stdout or "").strip() or "nao consta"
    except Exception:
        return "nao consta"


def auditor_bancada(payload: dict[str, Any] | None = None) -> dict[str, Any]:
    """Bancada de Diff (Fase 1): peca -> estado vivo, ultimo diff, lacuna ligada, passo.

    Reutiliza a Teia (fichas Markdown) e o diff por segmento do pulso; pecas
    externas declaram fonte/data ou dizem nao consta — nunca zero inventado.
    """
    malhas = _ler_malha_conteudos()
    retrato = _pulso_retrato()
    with _PULSO_LOCK:
        quando = str(_PULSO.get("quando") or "")
        batidas = int(_PULSO.get("batidas") or 0)
        diff_global = str(_PULSO.get("diff") or "")
        seg = dict(_PULSO.get("segmentos") or {})
    if not seg:
        seg = _pulso_segmentos(retrato)
    lacunas = _ler_lacunas_store()
    diff_partes = [p.strip() for p in diff_global.split(" | ") if p.strip()]
    pecas: list[dict[str, Any]] = []
    for malha in malhas:
        segmentos = list(malha.get("segmentos") or [])
        if "DIFF" in segmentos:
            diff_malha = diff_global or "sem mudancas face a batida anterior"
        else:
            partes = [p for p in diff_partes if any(p.startswith(s + ":") for s in segmentos)]
            diff_malha = " | ".join(partes) or "sem mudancas neste recorte face a batida anterior"
        slots = [str(seg[s])[:400] for s in segmentos if seg.get(s)]
        pecas.append({
            "id": malha.get("id"),
            "titulo": malha.get("titulo"),
            "icone": malha.get("icone") or "",
            "quando_usar": malha.get("quando_usar") or "",
            "estado": {"quando": quando, "batida": batidas, "segmentos": segmentos, "slots": len(slots)},
            "diff": diff_malha[:900],
            "lacunas": _lacunas_ligadas(malha, lacunas),
            "passo": malha.get("passo") or "",
            "aprovacao": malha.get("aprovacao") or "",
            "sugestao": malha.get("sugestao") or "",
        })
    externas: list[dict[str, Any]] = []
    try:
        canal = json.loads((Path(__file__).resolve().parent.parent / "canal_chamados_mercurio.json").read_text(encoding="utf-8"))
        mensagens = canal.get("mensagens") or []
        abertos = [m for m in mensagens if not m.get("resolvido")]
        por_para = Counter(str(m.get("para") or "-") for m in abertos)
        estado_ponte = f"{len(abertos)} abertos no total por {dict(por_para)} (canal conferido agora)"
        diff_ponte = f"{len(mensagens)} mensagens no canal"
    except (OSError, ValueError):
        estado_ponte = "nao consta"
        diff_ponte = ""
    externas.append({
        "id": "ponte-chamados", "titulo": "Ponte & chamados", "icone": "messages-square",
        "estado": estado_ponte, "diff": diff_ponte, "lacunas": [],
        "passo": "Raven destila e aplica local; Mercurio prepara e confronta da nuvem.",
        "aprovacao": "externa exige Marcus", "sugestao": "",
    })
    pasta_drive = Path(r"I:\Meu Drive\mercurio\02 - Mercurio para Raven")
    try:
        recentes = sorted(
            (p for p in pasta_drive.glob("*") if p.is_file()),
            key=lambda p: p.stat().st_mtime, reverse=True,
        )[:5]
        estado_drive = "; ".join(p.name for p in recentes) or "pasta vazia"
    except OSError:
        estado_drive = "nao consta"
    externas.append({
        "id": "drive", "titulo": "Drive do Mercurio (02)", "icone": "layers",
        "estado": estado_drive, "diff": "ficheiros mais recentes primeiro (so metadados)", "lacunas": [],
        "passo": "Mercurio regista; Raven le e destila o que vira regra.",
        "aprovacao": "nao precisa (leitura)", "sugestao": "",
    })
    externas.append({
        "id": "git", "titulo": "Git blackplague01/base", "icone": "link-2",
        "estado": f"local { _git_resumo('HEAD') } | origin/main { _git_resumo('origin/main') } | mirror { _git_resumo('origin/mirror-2026-12-12') }",
        "diff": "linhagens sem ancestral comum: divergencia nomeada, nao somada",
        "lacunas": [],
        "passo": "Decisao do Marcus sobre publicar a linhagem local; ate la, cada linhagem com a sua verdade declarada.",
        "aprovacao": "push/merge exige Marcus", "sugestao": "",
    })
    _pstore = _ler_patches_store()
    _patches_props = [p for p in (_pstore.get("patches") or []) if p.get("estado") == "proposto"]
    _patches_aplic = [p for p in (_pstore.get("patches") or []) if str(p.get("estado") or "").startswith("aplicado")]
    externas.append({
        "id": "patches", "titulo": "Patches de aprendizagem", "icone": "graduation-cap",
        "estado": f"{len(_patches_props)} propostos · {len(_patches_aplic)} aplicados por conferir",
        "diff": "propostas visiveis no header do avatar; resultado volta @Raven",
        "lacunas": [],
        "passo": "Marcus clica Aplicar no chat; teste corre e resultado volta como invocacao @Raven para conferir.",
        "aprovacao": "Marcus (clique Aplicar/Rejeitar)", "sugestao": "",
    })
    _sino_store = _ler_invocacoes_store()
    _pend_sino = [i for i in _sino_store.get("invocacoes") or [] if i.get("estado") == "pendente"]
    _sino_cont = Counter(str(i.get("citado") or "") for i in _pend_sino)
    _ult_ret = _sino_store.get("ultimo_retorno") or {}
    externas.append({
        "id": "invocacoes", "titulo": "Invocações @agentes (sino)", "icone": "siren",
        "estado": (
            f"@Raven {_sino_cont.get('Raven', 0)} · @Mercurio {_sino_cont.get('Mercurio', 0)} "
            f"· @Marcus {_sino_cont.get('Marcus', 0)} pendentes"
            + (f"; ultimo retorno da Raven: {_ult_ret.get('quando')}" if _ult_ret else "")
        ),
        "diff": "sino exposto no pulso a cada batida",
        "lacunas": [],
        "passo": "Raven le na ronda de retorno e responde no fio; Goblin so cita.",
        "aprovacao": "externa exige Marcus", "sugestao": "",
    })
    externas.append({
        "id": "instagram", "titulo": "Instagram", "icone": "sparkles",
        "estado": "nao consta (sem snapshot via Ponte nesta foto)", "diff": "", "lacunas": [],
        "passo": "Mercurio posta/agenda so finais aprovadas, com link real apos publicar.",
        "aprovacao": "Marcus item a item", "sugestao": "",
    })
    return {
        "ok": True,
        "nome": "Bancada de Diff — Teia Viva do Goblin",
        "quando": quando,
        "batidas": batidas,
        "pecas": pecas,
        "pecas_externas": externas,
    }


def _sondar_ollama_tags(timeout_s: float = 1.0) -> tuple[bool, list[str]]:
    import urllib.request
    try:
        req = urllib.request.Request("http://127.0.0.1:11434/api/tags", method="GET")
        with urllib.request.urlopen(req, timeout=timeout_s) as resp:
            dados = json.loads(resp.read().decode("utf-8", errors="replace"))
        modelos = [str(m.get("name") or "") for m in (dados.get("models") or []) if m.get("name")]
        return True, modelos
    except Exception:
        return False, []


def auditor_roteamento() -> dict[str, Any]:
    """Estado vivo de roteamento, cotas, fallbacks e saude de corrida do Goblin."""
    prefs = _ler_preferencias_brutas().get("goblin") or {}
    cache = _ler_catalogo_modelos() or {"modelos": [], "gerado_em": ""}
    ollama_vivo, ollama_modelos = _sondar_ollama_tags()
    with _PULSO_LOCK:
        pulso_info = {
            "quando": _PULSO.get("quando") or "",
            "batidas": int(_PULSO.get("batidas") or 0),
            "retrato_chars": len(_PULSO.get("retrato") or ""),
            "duracao_s": float(_PULSO.get("duracao_s") or 0.0),
            "lacuna_tempo": _PULSO.get("lacuna_tempo") or "",
            "cerca_stats": dict(_PULSO.get("cerca_stats") or {}),
        }
    with _AUDITOR_LOCK:
        jobs_recentes = [
            {
                "id": str(j.get("id") or ""),
                "estado": str(j.get("estado") or ""),
                "modelo": str(j.get("modelo") or ""),
                "erro": str(j.get("erro") or "")[:180],
            }
            for j in list(_AUDITOR_JOBS.values())[-8:]
        ]
    return {
        "ok": True,
        "preferencias": prefs,
        "ollama": {"vivo": ollama_vivo, "modelos": ollama_modelos},
        "modelos_opencode": list(cache.get("modelos") or []),
        "modelos_gerado_em": str(cache.get("gerado_em") or ""),
        "ultimo": _ler_ultimo_auditor(),
        "pulso": pulso_info,
        "jobs_recentes": jobs_recentes,
    }


def auditor_roteamento_salvar(payload: dict[str, Any]) -> dict[str, Any]:
    """Grava preferencias de roteamento/cota do Goblin (modelo, economia, fallback, contexto)."""
    if not isinstance(payload, dict):
        raise ValueError("payload invalido")
    goblin: dict[str, Any] = {}
    for campo in ("modelo", "fallback_modelo", "contexto_modo"):
        if campo in payload and payload[campo] is not None:
            goblin[campo] = str(payload[campo]).strip()
    for bcampo in ("economia_extrema", "fallback_ativo", "som_mensagens"):
        if bcampo in payload and isinstance(payload[bcampo], bool):
            goblin[bcampo] = payload[bcampo]
    if not goblin:
        raise ValueError("nenhum campo de roteamento informado")
    res = preferencias_salvar({"goblin": goblin})
    return {"ok": True, "goblin": (res.get("preferencias") or {}).get("goblin") or {}}


def auditor_testar_pulso(payload: dict[str, Any] | None = None) -> dict[str, Any]:
    """Executa 1 corrida real de teste (0-token ou provider ativo) com tempo medido."""
    dados = payload if isinstance(payload, dict) else {}
    modo = str(dados.get("modo") or "auto").strip().lower()
    pergunta = str(dados.get("pergunta") or "").strip() or "diga sim ou nao: tem chamada critica agora?"
    t0 = time.monotonic()

    if modo == "zero_token":
        resp = _pulso_consulta_previa(pergunta) or _pulso_resposta_emergencia(pergunta, via="teste_zero_token")
        return {
            "ok": True,
            "rota": "zero-token",
            "modelo": "consulta-previa",
            "latencia_ms": int((time.monotonic() - t0) * 1000),
            "resposta": resp,
            "erro": "",
        }

    job_id = f"probe_{uuid.uuid4().hex[:8]}"
    with _AUDITOR_LOCK:
        _AUDITOR_JOBS[job_id] = {"id": job_id, "estado": "a_correr", "mensagem": pergunta, "resposta": "", "erro": ""}
    _auditor_correr(job_id, pergunta)
    with _AUDITOR_LOCK:
        job = dict(_AUDITOR_JOBS.get(job_id) or {})
    return {
        "ok": True,
        "rota": str(job.get("modelo") or _auditor_modelo()),
        "modelo": str(job.get("modelo") or _auditor_modelo()),
        "latencia_ms": int((time.monotonic() - t0) * 1000),
        "resposta": str(job.get("resposta") or ""),
        "erro": str(job.get("erro") or ""),
    }
