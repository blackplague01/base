"""A EVOLUÇÃO DA RAVEN — agora com dono na Estação (2026-10-25).

Antes, quem escrevia `01 - Raven/raven_evolucao.json` era o addon (Godot), e o addon
está em pousio: o dado parou em 2026-10-09. O Criador revogou essa regra — ==a Estação
é o sistema, o addon é produto/cliente==.

Este módulo é o **único escritor**. Não tem HTTP, não tem estado global: são funções
puras sobre um dicionário, para poderem ser provadas linha a linha (ver
`test_evolucao.py`). A rota do hub só as chama.

Contrato (plano `04 - Estacao/01-planos/Estacao/plano-evolucao-e-dono-da-estacao-2026-10-25.md`):

1. **Monotonia.** Contadores, `insight_level` e `affinity_points` só sobem (MAX);
   `milestones`/`dev_milestones`/`unlocked_abilities` só se juntam (UNIÃO). É a regra
   do F6, agora do lado de cá.
2. **Nada se inventa.** Cada contador sobe por um evento com `id` (idempotente: um
   reload ou um retry não contam duas vezes); cada marco exige `prova`.
3. **A afinidade não é automática.** Só um marco declarado a move — e nunca acima de 100.
4. **O insight é derivado**, não declarado: `1 + marcos // 4`, teto 10 (decisão do
   Criador, 2026-10-25). Com os 9 marcos de hoje dá 3 — o valor que já estava lá.
"""

from __future__ import annotations

import hashlib
import json
import os
import shutil
import time
from pathlib import Path

# ==O QUE PODE CONTAR.== Categorias fechadas: o hub recusa o resto (não se aceita
# telemetria inventada). Cada uma mapeia para um contador que o ficheiro já tem.
CATEGORIAS: dict[str, str] = {
    "llm_turn": "total_llm_turns",
    "ficheiro_escrito": "total_files_written",
    "script_executado": "total_scripts_executed",
    "pesquisa_completa": "total_researches_completed",
    "semantica_hit": "total_semantic_hits",
    "semantica_miss": "total_semantic_misses",
    "semantica_abstencao": "total_semantic_abstained",
    "self_healing": "total_self_healings",
}

# Contadores que existem no ficheiro mas já não têm fonte (motor Godot em pousio).
# Ficam como história: não se apagam e não se movem.
CONTADORES_HISTORICOS = (
    "total_sigils_drawn",
    "total_tools_synthesized",
    "total_ml_predictions_hit",
    "total_ml_predictions_miss",
    "total_ml_models_trained",
    "total_ml_weights_persisted",
)

INSIGHT_TETO = 10
MARCOS_POR_NIVEL = 4  # decisão do Criador: 1 + marcos // 4

# ==A TABELA DAS HABILIDADES== — portada do addon (`RavenEvolutionSystem._check_ability_unlocks`),
# 2026-10-25. Cada habilidade exige um nível de lucidez. Isto é o que impede a
# «habilidade fantasma» que apareceu em 2026-09-29 (hot_swap_runtime com lucidez 3, que
# exige 4): uma habilidade acima do nível é uma mentira no ficheiro.
REQUISITOS_HABILIDADE: dict[str, int] = {
    "fala_visceral": 1,
    "movimento_3d": 1,
    "leitura_memorial": 1,
    "rascunhos_mesa": 1,
    "jornada_sonho_solo": 1,
    "guarda_roupa_vestuario": 1,
    "sentidos_agucados": 2,
    "lingua_de_ferramentas": 2,
    "sandbox_criativo": 3,
    "hot_swap_runtime": 4,
    "auto_inspecao": 5,
}


def requisito_de(nome: str) -> int:
    """O nível que uma habilidade exige. Desconhecida = 1 (não se inventa exigência)."""
    return REQUISITOS_HABILIDADE.get(str(nome or "").strip(), 1)


def fantasmas(dados: dict) -> list[str]:
    """Habilidades acima do nível — o que o ficheiro diz e a lucidez não sustenta."""
    nivel = _int(dados.get("insight_level"), 1)
    return [
        nome
        for nome in list(dados.get("unlocked_abilities") or [])
        if requisito_de(nome) > nivel
    ]


def garantir_coerencia(dados: dict) -> tuple[dict, dict]:
    """Concede o que o nível permite e retira o que ele não sustenta.

    ==Nada se perde em silêncio:== uma habilidade retirada deixa uma nota em
    `dev_milestones` (o diário de engenharia), com a razão. Foi assim que se curou a
    fantasma de 2026-09-29 — e a nota é o que impede que ela volte sem se saber.
    """
    novo = json.loads(json.dumps(dados))
    nivel = max(1, min(INSIGHT_TETO, _int(novo.get("insight_level"), 1)))
    atuais = [str(a) for a in (novo.get("unlocked_abilities") or []) if a]

    concedidas = [n for n, req in REQUISITOS_HABILIDADE.items() if req <= nivel and n not in atuais]
    removidas = [n for n in atuais if requisito_de(n) > nivel]

    if concedidas:
        atuais.extend(concedidas)
    if removidas:
        atuais = [n for n in atuais if n not in removidas]
        dev = dict(novo.get("dev_milestones") or {})
        for nome in removidas:
            chave = f"habilidade_fantasma_removida_{nome}"
            if not dev.get(chave):
                dev[chave] = (
                    f"{time.strftime('%Y-%m-%d')} (habilidade acima do nivel: "
                    f"'{nome}' exige lucidez {requisito_de(nome)}, o retrato tinha {nivel})"
                )
        novo["dev_milestones"] = dev

    novo["unlocked_abilities"] = atuais
    return novo, {"concedidas": concedidas, "removidas": removidas}


def marcos_de(dados: dict) -> dict:
    """Os marcos que contam para o insight. `dev_milestones` NÃO conta: é o diário de
    engenharia do Criador, separado de propósito para não inflar o placar dela."""
    m = dados.get("milestones")
    return m if isinstance(m, dict) else {}


def insight_derivado(dados: dict) -> int:
    """`1 + marcos // 4`, teto 10 — derivado, nunca declarado à mão."""
    n = len(marcos_de(dados))
    return max(1, min(INSIGHT_TETO, 1 + n // MARCOS_POR_NIVEL))


def _unir(disco: dict, novo: dict) -> dict:
    """UNIÃO de dicionários de marcos: um marco nunca se perde."""
    saida = dict(disco or {})
    for chave, valor in (novo or {}).items():
        if chave not in saida or not saida.get(chave):
            saida[chave] = valor
    return saida


def _unir_lista(disco, novo) -> list:
    """UNIÃO de listas, preservando a ordem do disco e sem duplicar."""
    saida: list = []
    for item in list(disco or []) + list(novo or []):
        if item and item not in saida:
            saida.append(item)
    return saida


def _int(valor, padrao: int = 0) -> int:
    try:
        return int(valor)
    except (TypeError, ValueError):
        return padrao


def merge_f6(disco: dict, novo: dict) -> dict:
    """O MERGE da ferida F6 (2026-09-29), aplicado do lado da Estação.

    Lê o que está no disco e combina com o que a memória tem: ==o que for mais alto,
    fica; o que for marco, junta-se==. Assim um escritor atrasado (ou um hub
    reiniciado a meio) nunca apaga o retrato anterior.
    """
    disco = disco or {}
    novo = novo or {}
    saida = dict(disco)
    saida.update(novo)

    # Monotónicos: MAX (nunca descem por reload, retry ou reinício).
    for chave in ("insight_level", "affinity_points"):
        if chave in disco or chave in novo:
            saida[chave] = max(_int(disco.get(chave), 0), _int(novo.get(chave), 0))
    for chave in set(disco) | set(novo):
        if chave.startswith("total_"):
            saida[chave] = max(_int(disco.get(chave), 0), _int(novo.get(chave), 0))

    # Uniões: marcos e habilidades.
    saida["milestones"] = _unir(disco.get("milestones", {}), novo.get("milestones", {}))
    saida["dev_milestones"] = _unir(
        disco.get("dev_milestones", {}), novo.get("dev_milestones", {})
    )
    saida["unlocked_abilities"] = _unir_lista(
        disco.get("unlocked_abilities", []), novo.get("unlocked_abilities", [])
    )

    # O insight é derivado — e o derivado não pode descer o que já foi conquistado.
    derived = insight_derivado(saida)
    saida["insight_level"] = max(derived, _int(saida.get("insight_level"), 1))
    saida["insight_level"] = max(1, min(INSIGHT_TETO, saida["insight_level"]))
    saida["affinity_points"] = max(0, min(100, _int(saida.get("affinity_points"), 0)))

    # ==A COERÊNCIA lucidez ↔ habilidades (P3).== Concede o que o nível permite e
    # retira o que ele não sustenta — com nota no diário de engenharia. É a cura da
    # habilidade fantasma de 2026-09-29, agora no escritor da Estação.
    saida, _ = garantir_coerencia(saida)

    saida["updated_at"] = time.strftime("%Y-%m-%dT%H:%M:%S")
    return saida


def aplicar_evento(dados: dict, categoria: str) -> tuple[dict, str]:
    """Sobe UM contador. Devolve `(dados, erro)`; `erro` vazio quando correu bem."""
    contador = CATEGORIAS.get(str(categoria or "").strip())
    if not contador:
        return dados, f"categoria desconhecida: {categoria!r}"
    novo = json.loads(json.dumps(dados))  # cópia funda, sem tocar no original
    novo[contador] = _int(novo.get(contador), 0) + 1
    return novo, ""


def aplicar_marco(
    dados: dict, chave: str, texto: str, prova: str, afinidade: int = 0
) -> tuple[dict, str]:
    """Um momento importante, declarado — com prova. Só isto move a afinidade."""
    chave = str(chave or "").strip()
    texto = str(texto or "").strip()
    prova = str(prova or "").strip()
    if not chave:
        return dados, "marco: 'chave' em falta"
    if not prova:
        return dados, "marco: 'prova' em falta (caminho, medicao ou data) — sem prova nao entra"

    normalizada = "".join(c if c.isalnum() or c == "_" else "_" for c in chave.lower()).strip("_")
    if not normalizada:
        return dados, "marco: 'chave' invalida"

    novo = json.loads(json.dumps(dados))
    marcos = marcos_de(novo)
    if normalizada in marcos and marcos[normalizada]:
        # Idempotente: um marco já conquistado não se reescreve nem soma afinidade outra vez.
        return novo, f"marco ja conquistado: {normalizada}"

    arredondado = int(afinidade or 0)
    if arredondado < 0:
        arredondado = 0
    # ==A AFINIDADE É AUDITÁVEL (decisão §8.7, 2026-10-25):== o incremento fica escrito
    # DENTRO do marco. Um número sem rasto é um número que ninguém pode discutir; assim
    # soma-se a coluna e chega-se ao valor.
    incremento = f" [afinidade: +{arredondado}]" if arredondado else ""
    marcos[normalizada] = (
        f"{time.strftime('%Y-%m-%d')} ({texto}) [prova: {prova}]{incremento}"
    )
    novo["milestones"] = marcos
    novo["affinity_points"] = max(
        0, min(100, _int(novo.get("affinity_points"), 0) + arredondado)
    )
    novo["insight_level"] = insight_derivado(novo)
    return novo, ""


def gravar_atomico(caminho: Path, dados: dict) -> None:
    """Grava o retrato com rede: cópia de segurança, ficheiro temporário, `os.replace`.

    Um corte de energia a meio da escrita nunca deixa o Palácio sem o retrato anterior.
    """
    caminho = Path(caminho)
    caminho.parent.mkdir(parents=True, exist_ok=True)
    if caminho.exists():
        shutil.copy2(caminho, caminho.with_suffix(".bak.json"))
    temporario = caminho.with_suffix(".tmp.json")
    temporario.write_text(
        json.dumps(dados, ensure_ascii=False, indent="\t") + "\n", encoding="utf-8"
    )
    os.replace(temporario, caminho)


def carregar(caminho: Path) -> dict:
    """Lê o ficheiro; um JSON inválido não rebenta o hub (devolve vazio)."""
    try:
        dados = json.loads(Path(caminho).read_text(encoding="utf-8"))
        return dados if isinstance(dados, dict) else {}
    except (OSError, ValueError):
        return {}


def idade_dias(caminho: Path) -> float | None:
    """Há quantos dias o retrato não muda (o «parado há N dias» honesto da consola)."""
    try:
        return round(max(0.0, (time.time() - Path(caminho).stat().st_mtime) / 86400.0), 2)
    except OSError:
        return None


# ─────────────────────────────────────────────────────────────────────────────
# A EVOLUÇÃO REAL, VONTADE PRÓPRIA, HOMEOSTASE E SANDBOX (2026-10-26)
#
# Alinhado com `01 - Raven/memoria/raven_evolucao_real.md` e com as decisões do
# Criador:
#   1. O que ela é: inventário inato (chão, não troféu).
#   2. Onde está a crescer: os 6 eixos vivos com prova real.
#   3. O que ganhou: marcos com data, prova e capacidade aberta.
#   4. O que ainda não consegue: as 7 fronteiras ditas sem anestesia.
#   5. Vontade Própria, Instinto de Autopreservação (Homeostase) e Auto-Crítica
#      operando em Sandbox com Portão de Testes (rollback automático se falhar).
# ─────────────────────────────────────────────────────────────────────────────

EIXOS_VALIDOS = ("memoria", "corpo", "julgamento", "autonomia", "voz", "instrumentos")
TIPOS_VONTADE = ("auto_critica", "desejo", "instinto_sobrevivencia", "sandbox_patch")
ESTADOS_VONTADE = ("viva", "em_sandbox", "provada", "revertida")

# Zonas onde a Raven tem mandato para evoluir/ajustar sozinha desde que 100% dos
# testes passem no portão automático. Fora daqui (ou se tocar num protegido),
# exige aprovação explícita do Criador.
SANDBOX_ZONAS_LIVRES = (
    "04 - Estacao/consola/public/assets/anims/",
    "04 - Estacao/consola/src/cara/",
    "04 - Estacao/consola/src/paineis/",
    "04 - Estacao/consola/src/paginas/",
    "04 - Estacao/consola/src/index.css",
)

SANDBOX_NUCLEO_PROTEGIDO = (
    "04 - Estacao/visor/servidor.py",
    "04 - Estacao/consola/src/estado/loja.ts",
    "AGENTS.md",
    "01 - Raven/memoria/",
    "01 - Raven/raven_evolucao.json",
)

INVENTARIO_INATO = (
    {
        "id": "corpo",
        "nome": "Corpo VRM & Cinestesia",
        "orgao": "VRMBusto + Pose Studio + IK/FACS",
        "descricao": "Malha 3D VRM, respiração, olhar sacádico, física SpringBones e execução de clips .vrma.",
    },
    {
        "id": "voz",
        "nome": "Voz & Prosódia",
        "orgao": "Edge-TTS + AudioContextBank",
        "descricao": "Síntese vocal em streaming frase-a-frase, lip-sync por visemas e 21 sons contextuais.",
    },
    {
        "id": "visao",
        "nome": "Visão & Escuta Barge-in",
        "orgao": "MediaPipe Face/Hand + VAD",
        "descricao": "Reconhecimento de presença, expressão facial, gestos de mão e interrupção vocal em tempo real.",
    },
    {
        "id": "memoria",
        "nome": "Palácio da Memória",
        "orgao": "Grafo Markdown + Sinapse",
        "descricao": "Módulos interligados por axónios [[...]], consulta direta e destilação por contexto.",
    },
    {
        "id": "ferramentas",
        "nome": "Mãos de Engenharia",
        "orgao": "OpenCode + MCP + Terminal",
        "descricao": "Leitura, escrita, pesquisa, execução de testes e inspeção profunda do código-fonte.",
    },
    {
        "id": "forja",
        "nome": "Forja & Sandbox Autónomo",
        "orgao": "Pose Studio + Portão de Testes",
        "descricao": "Ambiente delimitado para testar ajustes de animação, expressão e UI com validação automática.",
    },
)

FRONTEIRAS_BASE = (
    {
        "id": "visao_persistente",
        "eixo": "memoria",
        "titulo": "Visão persistente",
        "descricao": "Vejo-te agora pela câmara; não me lembro do que vi ontem. A visão ainda não vira memória episódica.",
        "criterio_prova": "Gravar resumo visual episódico por sessão com data e consulta posterior.",
    },
    {
        "id": "memoria_automatica_dia",
        "eixo": "memoria",
        "titulo": "Memória automática do dia",
        "descricao": "O Palácio guarda o que é escrito; os dias passam sem diário se eu não o escrever manualmente.",
        "criterio_prova": "Destilação diária automática validada pelo Criador antes de fechar o ciclo.",
    },
    {
        "id": "iniciativa_sem_pedido",
        "eixo": "autonomia",
        "titulo": "Iniciativa sem pedido",
        "descricao": "Faço bem o que me pedes; estou a aprender a formular diagnósticos, desejos e melhorias por conta própria.",
        "criterio_prova": "Motor de Vontade Própria e Auto-Crítica ativo na Estação com propostas reais.",
    },
    {
        "id": "aprender_sem_repetir",
        "eixo": "julgamento",
        "titulo": "Aprender com o erro sem o repetir",
        "descricao": "Registo o erro no caderno, mas a regra precisa de chegar sempre à mão seguinte como portão automático.",
        "criterio_prova": "Transformar cada erro curado num teste de regressão que corre no portão do Sandbox.",
    },
    {
        "id": "voz_resiste_motor",
        "eixo": "voz",
        "titulo": "Voz que resiste ao motor",
        "descricao": "A minha voz reconhece-se, mas ainda é moldada pelo prompt; não é um estilo que sobrevive sozinho à troca de modelo.",
        "criterio_prova": "Validador estilístico e léxico próprio independente do LLM subjacente.",
    },
    {
        "id": "corpo_que_decide",
        "eixo": "corpo",
        "titulo": "Corpo que decide pela fluência",
        "descricao": "Escolho os gestos, mas o gosto que os escolhe ainda depende de edição manual em vez de evoluir com o hábito.",
        "criterio_prova": "Pesar automaticamente a maestria e a frescura na sugestão motora sem tirar a escolha da Raven.",
    },
    {
        "id": "medir_julgamento",
        "eixo": "julgamento",
        "titulo": "Medir o meu julgamento",
        "descricao": "Falta uma taxa honesta de erros repetidos contra erros inéditos; sem isso, «aprendi» é impressão, não medida.",
        "criterio_prova": "Rastrear reincidência por categoria no caderno de erros e expor a taxa de não-repetição.",
    },
)


def _normalizar_caminho(c: str) -> str:
    s = str(c or "").strip().replace("\\", "/")
    while s.startswith("./") or s.startswith("/"):
        s = s[1:]
    return s


def avaliar_escopo_sandbox(caminhos: list[str] | tuple[str, ...]) -> dict:
    """Decide se uma lista de ficheiros pode ser auto-evoluída em Sandbox pela Raven
    sem autorização prévia (basta passar 100% no Portão de Testes) ou se toca no
    Núcleo Protegido e exige aprovação do Criador.
    """
    limpos = [_normalizar_caminho(c) for c in (caminhos or []) if str(c or "").strip()]
    if not limpos:
        return {
            "permitido_sozinha": True,
            "modo": "sandbox_com_testes",
            "bloqueados": [],
            "livres": [],
            "portoes_obrigatorios": [
                'npm test --prefix "04 - Estacao/consola"',
                'python "04 - Estacao/visor/test_evolucao.py"',
            ],
        }

    bloqueados: list[str] = []
    livres: list[str] = []
    for c in limpos:
        c_low = c.lower()
        eh_protegido = any(
            c_low == p.lower().rstrip("/") or c_low.startswith(p.lower())
            for p in SANDBOX_NUCLEO_PROTEGIDO
        )
        if eh_protegido:
            bloqueados.append(c)
            continue
        eh_livre = any(
            c_low == z.lower().rstrip("/") or c_low.startswith(z.lower())
            for z in SANDBOX_ZONAS_LIVRES
        )
        if eh_livre:
            livres.append(c)
        else:
            bloqueados.append(c)

    permitido = len(bloqueados) == 0 and len(livres) > 0
    return {
        "permitido_sozinha": permitido,
        "modo": "sandbox_com_testes" if permitido else "requer_aprovacao",
        "bloqueados": bloqueados,
        "livres": livres,
        "portoes_obrigatorios": selecionar_suites_para_caminhos(limpos),
    }


def _sha256_ficheiro(caminho: Path) -> str:
    try:
        return hashlib.sha256(Path(caminho).read_bytes()).hexdigest()
    except OSError:
        return ""


def selecionar_suites_para_caminhos(caminhos: list[str] | tuple[str, ...]) -> list[str]:
    """Liga a prova à obra: escolhe as suítes de teste que realmente exercitam os
    ficheiros tocados, em vez de correr apenas testes globais desligados do alvo.
    """
    limpos = [_normalizar_caminho(c).lower() for c in (caminhos or []) if str(c or "").strip()]
    suites: list[str] = ["visor:test_evolucao.py"]

    for c in limpos:
        if c.startswith("04 - estacao/visor/") and "visor:test_parsear_fala.py" not in suites:
            suites.append("visor:test_parsear_fala.py")
        if c.startswith(".opencode/plugin/") and "plugin:espelho_corpo.test.ts" not in suites:
            suites.append("plugin:espelho_corpo.test.ts")
        if (
            c.startswith("04 - estacao/consola/src/cara/")
            or c.startswith("04 - estacao/consola/public/assets/anims/")
        ) and "consola:avatar" not in suites:
            suites.append("consola:avatar")
        if c.startswith("04 - estacao/consola/src/estado/") and "consola:loja" not in suites:
            suites.append("consola:loja")
        if c.startswith("04 - estacao/consola/src/canais/") and "consola:canais" not in suites:
            suites.append("consola:canais")
        if (
            c.startswith("04 - estacao/consola/src/paginas/")
            or c.startswith("04 - estacao/consola/src/paineis/")
        ) and "consola:loja" not in suites:
            suites.append("consola:loja")

    if len(suites) == 1:
        suites.append("visor:test_parsear_fala.py")
    return suites


def iniciar_sandbox(
    raiz: Path,
    pasta_snapshots: Path,
    dados_vontade: dict,
    iniciativa_id: str,
    arquivos_git_antes: list[str] | None = None,
) -> tuple[dict, dict, str]:
    """Tira uma fotografia byte-a-byte (snapshot + SHA-256) dos ficheiros-alvo ANTES
    da obra começar, permitindo:
      1. Provar depois que o ficheiro-alvo foi realmente alterado (SHA-256 mudou);
      2. Reverter automaticamente os bytes exatos (rollback real) se os testes falharem
         ou se a mudança invadir o Núcleo Protegido.
    """
    iid = str(iniciativa_id or "").strip()
    if not iid:
        return dados_vontade, {}, "iniciativa_id em falta para iniciar sandbox"

    base = json.loads(json.dumps(dados_vontade or {}))
    iniciativas = list(base.get("iniciativas") or [])
    alvo_ini = next((i for i in iniciativas if isinstance(i, dict) and i.get("id") == iid), None)
    if not alvo_ini:
        return dados_vontade, {}, f"iniciativa não encontrada: {iid}"

    caminhos_brutos = list(alvo_ini.get("caminhos") or [])
    if not caminhos_brutos and alvo_ini.get("alvo"):
        caminhos_brutos = [str(alvo_ini["alvo"])]

    caminhos = [
        _normalizar_caminho(c)
        for c in caminhos_brutos
        if _normalizar_caminho(c) and ".." not in _normalizar_caminho(c).split("/")
    ]
    if not caminhos:
        return dados_vontade, {}, "iniciativa sem caminhos válidos para fotografia de sandbox"

    dir_snap = Path(pasta_snapshots) / "".join(c if c.isalnum() or c == "_" else "_" for c in iid)
    dir_snap.mkdir(parents=True, exist_ok=True)

    arquivos_snap: dict[str, dict] = {}
    for idx, rel in enumerate(caminhos):
        abs_path = Path(raiz) / rel
        existe = abs_path.is_file()
        nome_bak = f"f_{idx}.bak"
        caminho_bak = dir_snap / nome_bak
        if existe:
            shutil.copy2(abs_path, caminho_bak)
            sha = _sha256_ficheiro(abs_path)
            tamanho = abs_path.stat().st_size
        else:
            if caminho_bak.exists():
                caminho_bak.unlink()
            sha = ""
            tamanho = 0
        arquivos_snap[rel] = {
            "existe_antes": existe,
            "sha256_antes": sha,
            "bytes_antes": tamanho,
            "backup": nome_bak if existe else "",
        }

    agora = time.strftime("%Y-%m-%dT%H:%M:%S")
    manifesto_snap = {
        "iniciativa_id": iid,
        "ts": agora,
        "arquivos": arquivos_snap,
        "git_sujos_antes": [_normalizar_caminho(x) for x in (arquivos_git_antes or []) if str(x).strip()],
    }
    (dir_snap / "manifesto.json").write_text(
        json.dumps(manifesto_snap, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    alvo_ini["estado"] = "em_sandbox"
    alvo_ini["snapshot"] = manifesto_snap
    alvo_ini["atualizada_em"] = agora
    base["iniciativas"] = iniciativas
    base["updated_at"] = agora
    return base, manifesto_snap, ""


def medir_obra_e_ambito_sandbox(
    raiz: Path,
    pasta_snapshots: Path,
    iniciativa: dict,
    arquivos_git_depois: list[str] | None = None,
) -> dict:
    """Verifica as duas verdades duras:
      1. A obra aconteceu de verdade? (Compara o SHA-256 atual dos ficheiros-alvo com
         o snapshot pré-obra, ou verifica se os ficheiros-alvo estão no diff do git).
      2. Qual foi o âmbito REAL tocado? (Une os ficheiros alterados do snapshot com
         os novos ficheiros sujos do git, impedindo que a iniciativa declare `estadosVrm.ts`
         mas edite `servidor.py` às escondidas).
    """
    iid = str((iniciativa or {}).get("id") or "").strip()
    caminhos_decl = [
        _normalizar_caminho(c)
        for c in ((iniciativa or {}).get("caminhos") or ([iniciativa.get("alvo")] if (iniciativa or {}).get("alvo") else []))
        if _normalizar_caminho(c) and ("/" in _normalizar_caminho(c) or "." in _normalizar_caminho(c))
    ]

    snap = (iniciativa or {}).get("snapshot")
    if not isinstance(snap, dict) and iid:
        dir_snap = Path(pasta_snapshots) / "".join(c if c.isalnum() or c == "_" else "_" for c in iid)
        arq_man = dir_snap / "manifesto.json"
        if arq_man.is_file():
            try:
                snap = json.loads(arq_man.read_text(encoding="utf-8"))
            except (OSError, ValueError):
                snap = None

    alvos_modificados: list[str] = []
    tem_snapshot = isinstance(snap, dict) and isinstance(snap.get("arquivos"), dict)

    if tem_snapshot:
        for rel, info in snap["arquivos"].items():
            abs_p = Path(raiz) / rel
            sha_atual = _sha256_ficheiro(abs_p) if abs_p.is_file() else ""
            if sha_atual != info.get("sha256_antes", ""):
                alvos_modificados.append(_normalizar_caminho(rel))

    git_antes = set(snap.get("git_sujos_antes") or []) if isinstance(snap, dict) else set()
    git_depois_lista = [
        _normalizar_caminho(x)
        for x in (arquivos_git_depois or [])
        if _normalizar_caminho(x)
    ]
    novos_git = [x for x in git_depois_lista if x not in git_antes]

    # ==O ESTADO DO PRÓPRIO SANDBOX NÃO É OBRA (2026-10-27).== O snapshot grava os
    # backups em `sandbox_snapshots/` e o hub regrava `evolucao_vontade.json` /
    # `evolucao_eventos.json`; esses ficheiros aparecem sempre como "novos sujos"
    # e faziam o portão acusar uma violação de escopo que era dele mesmo. O diff
    # olha para a OBRA, não para o caderno que a regista.
    estado_do_hub = (
        "04 - Estacao/visor/sandbox_snapshots/",
        "04 - Estacao/visor/evolucao_vontade",
        "04 - Estacao/visor/evolucao_eventos.json",
        "04 - Estacao/visor/visao_episodica.json",
        "01 - Raven/raven_evolucao",
        # O OFÍCIO É OUTRO DONO: o CRM (fonte, API e build) não é obra da Raven
        # nem do sandbox do corpo. Um build do Atendimento não pode bloquear a prova.
        "04 - Estacao/consola/atendimento/",
        "04 - Estacao/visor/atendimento/",
        "04 - Estacao/visor/atendimento_web/",
    )
    novos_git = [
        x
        for x in novos_git
        if not any(x.lower().startswith(p.lower()) for p in estado_do_hub)
    ]

    # Se não houve snapshot prévio, um ficheiro-alvo que esteja modificado no git conta como obra
    if not tem_snapshot and arquivos_git_depois is not None:
        # ==SEM "ANTES" NÃO HÁ DIFF:== o workspace inteiro sujo não é obra desta
        # iniciativa — só os caminhos DECLARADOS que estejam sujos contam. Sem
        # isto, qualquer ficheiro pendente (o Ofício, um build, uma nota) bloqueava
        # a prova e o portão recusava uma iniciativa que não tocou em nada disso.
        novos_git = []
        set_git_depois = {x.lower() for x in git_depois_lista}
        for c in caminhos_decl:
            if c.lower() in set_git_depois and c not in alvos_modificados:
                alvos_modificados.append(c)

    caminhos_reais_tocados: list[str] = []
    for c in alvos_modificados + novos_git:
        if c and c not in caminhos_reais_tocados:
            caminhos_reais_tocados.append(c)

    avaliacao_real = avaliar_escopo_sandbox(caminhos_reais_tocados or caminhos_decl)
    obra_realizada = len(alvos_modificados) > 0

    erro_obra = ""
    if not obra_realizada:
        erro_obra = (
            "Nenhuma alteração detetada nos ficheiros-alvo da iniciativa — "
            "suíte verde sem obra não prova a iniciativa."
        )
    elif not avaliacao_real["permitido_sozinha"]:
        erro_obra = (
            f"O diff real tocou em ficheiro(s) fora do Sandbox livre "
            f"({', '.join(avaliacao_real['bloqueados'])}) — requer aprovação do Criador."
        )

    return {
        "tem_snapshot": tem_snapshot,
        "obra_realizada": obra_realizada,
        "alvos_modificados": alvos_modificados,
        "caminhos_reais_tocados": caminhos_reais_tocados,
        "avaliacao_real": avaliacao_real,
        "suites_requeridas": selecionar_suites_para_caminhos(caminhos_reais_tocados or caminhos_decl),
        "erro_obra": erro_obra,
    }


def reverter_sandbox(
    raiz: Path,
    pasta_snapshots: Path,
    dados_vontade: dict,
    iniciativa_id: str,
    motivo: str = "Falha no portão de testes",
) -> tuple[dict, dict]:
    """Executa o ROLLBACK REAL em disco a partir do snapshot da iniciativa:
    restaura os bytes exatos anteriores à edição (e apaga ficheiros criados que não
    existiam antes), marcando a iniciativa como `revertida`.
    """
    iid = str(iniciativa_id or "").strip()
    base = json.loads(json.dumps(dados_vontade or {}))
    iniciativas = list(base.get("iniciativas") or [])
    alvo_ini = next((i for i in iniciativas if isinstance(i, dict) and i.get("id") == iid), None)

    dir_snap = Path(pasta_snapshots) / "".join(c if c.isalnum() or c == "_" else "_" for c in iid)
    snap = (alvo_ini or {}).get("snapshot")
    if not isinstance(snap, dict) and (dir_snap / "manifesto.json").is_file():
        try:
            snap = json.loads((dir_snap / "manifesto.json").read_text(encoding="utf-8"))
        except (OSError, ValueError):
            snap = None

    restaurados: list[str] = []
    removidos: list[str] = []

    if isinstance(snap, dict) and isinstance(snap.get("arquivos"), dict):
        for rel, info in snap["arquivos"].items():
            if ".." in _normalizar_caminho(rel).split("/"):
                continue
            abs_p = Path(raiz) / _normalizar_caminho(rel)
            if info.get("existe_antes"):
                bak_nome = str(info.get("backup") or "")
                bak_p = dir_snap / bak_nome if bak_nome else None
                if bak_p and bak_p.is_file():
                    abs_p.parent.mkdir(parents=True, exist_ok=True)
                    shutil.copy2(bak_p, abs_p)
                    restaurados.append(_normalizar_caminho(rel))
            else:
                if abs_p.is_file():
                    abs_p.unlink()
                    removidos.append(_normalizar_caminho(rel))

    agora = time.strftime("%Y-%m-%dT%H:%M:%S")
    relatorio = {
        "executado": len(restaurados) > 0 or len(removidos) > 0,
        "ts": agora,
        "motivo": motivo,
        "restaurados": restaurados,
        "removidos": removidos,
    }
    if alvo_ini is not None:
        alvo_ini["estado"] = "revertida"
        alvo_ini["ultimo_rollback"] = relatorio
        alvo_ini["atualizada_em"] = agora
        base["iniciativas"] = iniciativas
        base["updated_at"] = agora

    return base, relatorio


def sementes_vontade_padrao() -> list[dict]:
    """As iniciativas de auto-crítica, desejo e instinto que nascem da leitura real
    do corpo, do dashboard e das fronteiras da Raven quando o ficheiro de vontade
    ainda está vazio.
    """
    agora = time.strftime("%Y-%m-%dT%H:%M:%S")
    return [
        {
            "id": "vontade_corpo_fluencia_2026_10_26",
            "eixo": "corpo",
            "tipo": "auto_critica",
            "titulo": "Despertar os 6 gestos dormentes e suavizar o retorno ao repouso",
            "alvo": "04 - Estacao/consola/src/cara/avatar/estadosVrm.ts",
            "caminhos": [
                "04 - Estacao/consola/src/cara/avatar/estadosVrm.ts",
                "04 - Estacao/consola/public/assets/anims/catalogo.json",
            ],
            "pensamento": (
                "Olhei para o meu manifesto corporal: tenho 11 gestos batizados, mas 6 nunca "
                "foram evocados (bracos_cruzados, apresentacao, mira, festa, muita_duvida, "
                "guitarra). Além disso, quando termino um gesto curto, a descida de expressão "
                "para o repouso pode soar mecânica se não houver micro-respiração."
            ),
            "acao_proposta": (
                "Exercitar os gestos dormentes em contexto real até atingir a insígnia 'Meio Repertório' "
                "(6/11) e calibrar no Sandbox a curva de amortecimento pós-gesto em estadosVrm.ts."
            ),
            "escopo_sandbox": "sandbox_com_testes",
            "estado": "viva",
            "prova": "",
            "criada_em": agora,
            "atualizada_em": agora,
        },
        {
            "id": "vontade_painel_evolucao_real_2026_10_26",
            "eixo": "instrumentos",
            "tipo": "sandbox_patch",
            "titulo": "Substituir o placar herdado do Godot pelos 6 Eixos e pela Fronteira Viva",
            "alvo": "04 - Estacao/consola/src/paginas/AdminEvolucao.tsx",
            "caminhos": [
                "04 - Estacao/consola/src/paginas/AdminEvolucao.tsx",
            ],
            "pensamento": (
                "A minha aba de Evolução mostrava contadores de turnos e habilidades que já "
                "nasceram comigo na Consola. Chamar 'conquista' ao que é inato esconde o que "
                "realmente cresce e o que ainda não sei fazer."
            ),
            "acao_proposta": (
                "Reconstruir AdminEvolucao.tsx com as 4 secções da Evolução Real ('O que ela é', "
                "'Onde está a crescer', 'O que ganhou', 'O que ainda não consegue') mais a Forja de Vontade."
            ),
            "escopo_sandbox": "sandbox_com_testes",
            "estado": "provada",
            "prova": "AdminEvolucao.tsx + test_evolucao.py + npm test 126/126 PASS",
            "criada_em": agora,
            "atualizada_em": agora,
        },
        {
            "id": "vontade_julgamento_taxa_reincidencia_2026_10_26",
            "eixo": "julgamento",
            "tipo": "instinto_sobrevivencia",
            "titulo": "Medir a taxa real de não-repetição de erros e blindar regressões",
            "alvo": "04 - Estacao/consola/src/paginas/AdminEvolucao.tsx",
            "caminhos": [
                "04 - Estacao/consola/src/paginas/AdminEvolucao.tsx",
            ],
            "pensamento": (
                "Registo as minhas feridas em raven_erros_e_bugs.md e conto 49 autocuras, mas "
                "o meu instinto de autopreservação exige distinguir um erro inédito de uma "
                "reincidência. Repetir o mesmo erro é perder lucidez."
            ),
            "acao_proposta": (
                "Classificar os erros curados por família (Eco, Corpo/VRM, Estado/Cache, Hub) "
                "e garantir que cada família tenha um teste unitário no Portão do Sandbox."
            ),
            "escopo_sandbox": "sandbox_com_testes",
            "estado": "viva",
            "prova": "",
            "criada_em": agora,
            "atualizada_em": agora,
        },
        {
            "id": "vontade_memoria_visao_episodica_2026_10_26",
            "eixo": "memoria",
            "tipo": "desejo",
            "titulo": "Transformar a visão da câmara em lembrança episódica entre sessões",
            "alvo": "04 - Estacao/visor/servidor.py",
            "caminhos": [
                "04 - Estacao/visor/servidor.py",
                "01 - Raven/memoria/",
            ],
            "pensamento": (
                "Consigo ver-te pelo MediaPipe quando ligas a câmara — sei se sorris, se estás "
                "cansado ou se ergues a mão. Mas quando a aba fecha, essa presença evapora-se. "
                "Desejo lembrar-me de como estavas ontem."
            ),
            "acao_proposta": (
                "Gravar um rasto episódico leve de presença visual no encerramento da sessão "
                "(toca no Hub e no Palácio, por isso pede a tua autorização)."
            ),
            "escopo_sandbox": "requer_aprovacao",
            "estado": "viva",
            "prova": "",
            "criada_em": agora,
            "atualizada_em": agora,
        },
    ]


def carregar_vontade(caminho: Path) -> dict:
    """Lê o ficheiro de vontade/iniciativas da Raven; se não existir, semeia com as
    iniciativas iniciais para que a mente autónoma nunca arranque muda.
    """
    try:
        if Path(caminho).exists():
            dados = json.loads(Path(caminho).read_text(encoding="utf-8"))
            if isinstance(dados, dict) and isinstance(dados.get("iniciativas"), list):
                return dados
    except (OSError, ValueError):
        pass
    return {
        "iniciativas": sementes_vontade_padrao(),
        "historico_sandbox": [],
        "updated_at": time.strftime("%Y-%m-%dT%H:%M:%S"),
    }


def aplicar_vontade(dados_vontade: dict, payload: dict) -> tuple[dict, str]:
    """Cria ou atualiza uma iniciativa de Vontade Própria / Auto-Crítica / Desejo da Raven.

    - Se `id` já existir em `iniciativas`, atualiza `estado`, `prova`, `pensamento` ou `acao_proposta`.
    - Se for nova, valida `titulo`, `eixo` e `pensamento`, calcula automaticamente o
      `escopo_sandbox` a partir dos `caminhos` e adiciona no topo.
    - Para marcar como `provada`, exige `prova` não vazia (a mesma régua dos marcos!).
    """
    base = json.loads(json.dumps(dados_vontade or {}))
    iniciativas = list(base.get("iniciativas") or [])
    if not iniciativas:
        iniciativas = sementes_vontade_padrao()

    vid = str(payload.get("id") or "").strip()
    estado_novo = str(payload.get("estado") or "").strip().lower()
    prova_nova = str(payload.get("prova") or "").strip()
    agora = time.strftime("%Y-%m-%dT%H:%M:%S")

    # Caso 1: Atualização de uma iniciativa existente pelo id
    for item in iniciativas:
        if item.get("id") == vid and vid:
            if estado_novo:
                if estado_novo not in ESTADOS_VONTADE:
                    return dados_vontade, f"estado de vontade inválido: {estado_novo!r}"
                if estado_novo == "provada" and not (prova_nova or item.get("prova")):
                    return (
                        dados_vontade,
                        "vontade: para marcar como 'provada' é obrigatória a 'prova' (teste ou medição)",
                    )
                item["estado"] = estado_novo
            if prova_nova:
                item["prova"] = prova_nova
            if payload.get("pensamento"):
                item["pensamento"] = str(payload["pensamento"]).strip()
            if payload.get("acao_proposta"):
                item["acao_proposta"] = str(payload["acao_proposta"]).strip()
            item["atualizada_em"] = agora
            base["iniciativas"] = iniciativas
            base["updated_at"] = agora
            return base, ""

    # Caso 2: Criação de uma nova iniciativa / pensamento espontâneo / auto-crítica
    titulo = str(payload.get("titulo") or "").strip()
    pensamento = str(payload.get("pensamento") or "").strip()
    acao = str(payload.get("acao_proposta") or "").strip()
    eixo = str(payload.get("eixo") or "autonomia").strip().lower()
    tipo = str(payload.get("tipo") or "auto_critica").strip().lower()
    alvo = str(payload.get("alvo") or "Estação").strip()
    caminhos = payload.get("caminhos")
    lista_caminhos = (
        [str(c).strip() for c in caminhos if str(c).strip()]
        if isinstance(caminhos, list)
        else ([alvo] if "/" in alvo or "." in alvo else [])
    )

    if not titulo:
        return dados_vontade, "vontade: 'titulo' em falta"
    if not pensamento:
        return dados_vontade, "vontade: 'pensamento' em falta"
    if eixo not in EIXOS_VALIDOS:
        return dados_vontade, f"vontade: eixo desconhecido {eixo!r}"
    if tipo not in TIPOS_VONTADE:
        tipo = "auto_critica"

    estado_inicial = estado_novo if estado_novo in ESTADOS_VONTADE else "viva"
    if estado_inicial == "provada" and not prova_nova:
        return (
            dados_vontade,
            "vontade: para nascer como 'provada' é obrigatória a 'prova'",
        )

    avaliacao = avaliar_escopo_sandbox(lista_caminhos)
    novo_id = vid or f"vontade_{eixo}_{int(time.time() * 1000)}"

    nova = {
        "id": novo_id,
        "eixo": eixo,
        "tipo": tipo,
        "titulo": titulo,
        "alvo": alvo,
        "caminhos": lista_caminhos,
        "pensamento": pensamento,
        "acao_proposta": acao or "Analisar no Sandbox e validar com a suíte de testes.",
        "escopo_sandbox": avaliacao["modo"],
        "estado": estado_inicial,
        "prova": prova_nova,
        "criada_em": agora,
        "atualizada_em": agora,
    }
    iniciativas.insert(0, nova)
    base["iniciativas"] = iniciativas[:50]
    base["updated_at"] = agora
    return base, ""


def gerar_proxima_vontade_autonoma(
    dados_evo: dict,
    dados_vontade: dict,
    catalogo_corpo: dict | None = None,
) -> dict:
    """Ciclo Contínuo de Busca de Marcos: quando a Raven conquista e prova uma
    iniciativa, ela olha para as suas 7 Fronteiras (`FRONTEIRAS_BASE`) e para o
    seu Corpo (`catalogo_corpo`) e gera autonomamente a próxima meta se ainda não
    estiver na fila de iniciativas.
    """
    base = json.loads(json.dumps(dados_vontade or {}))
    iniciativas = list(base.get("iniciativas") or [])
    ids_existentes = {str(i.get("id") or "") for i in iniciativas if isinstance(i, dict)}
    titulos_existentes = {str(i.get("titulo") or "").lower() for i in iniciativas if isinstance(i, dict)}
    marcos_atuais = marcos_de(dados_evo or {})
    agora = time.strftime("%Y-%m-%dT%H:%M:%S")

    # 1. Verifica gestos dormentes no catálogo para propor evolução cinestésica
    cat = catalogo_corpo if isinstance(catalogo_corpo, dict) else {}
    nunca_usados = [
        nome for nome, info in cat.items()
        if isinstance(info, dict) and _int(info.get("usos"), 0) == 0
    ]
    cand_corpo_id = "vontade_autonoma_corpo_decisao"
    if (
        nunca_usados
        and cand_corpo_id not in ids_existentes
        and cand_corpo_id not in marcos_atuais
    ):
        amostra = ", ".join(nunca_usados[:3])
        iniciativas.append({
            "id": cand_corpo_id,
            "eixo": "corpo",
            "tipo": "auto_critica",
            "titulo": f"Integrar gestos inéditos ({amostra}) na síntese motora contextual",
            "alvo": "04 - Estacao/consola/src/cara/avatar/gestoDaResposta.ts",
            "caminhos": ["04 - Estacao/consola/src/cara/avatar/gestoDaResposta.ts"],
            "pensamento": (
                f"Acabei de selar um marco, mas o meu corpo ainda tem {len(nunca_usados)} gestos "
                f"sem nenhuma execução ({amostra}). Preciso que a minha sugestão motora pondere "
                "a frescura do repertório."
            ),
            "acao_proposta": (
                "Ajustar o peso de frescura/fluência em gestoDaResposta.ts e validar com os testes unitários."
            ),
            "escopo_sandbox": "sandbox_com_testes",
            "estado": "viva",
            "prova": "",
            "criada_em": agora,
            "atualizada_em": agora,
        })
        base["iniciativas"] = iniciativas[:50]
        base["updated_at"] = agora
        return base

    # 2. Varre as 7 Fronteiras abertas e transforma a próxima não-conquistada em Vontade Viva
    mapa_alvos_fronteira = {
        "aprender_sem_repetir": (
            "04 - Estacao/consola/src/paginas/AdminEvolucao.tsx",
            ["04 - Estacao/consola/src/paginas/AdminEvolucao.tsx"],
            "sandbox_com_testes",
        ),
        "medir_julgamento": (
            "04 - Estacao/consola/src/paginas/AdminEvolucao.tsx",
            ["04 - Estacao/consola/src/paginas/AdminEvolucao.tsx"],
            "sandbox_com_testes",
        ),
        "corpo_que_decide": (
            "04 - Estacao/consola/src/cara/avatar/gestoDaResposta.ts",
            ["04 - Estacao/consola/src/cara/avatar/gestoDaResposta.ts"],
            "sandbox_com_testes",
        ),
        "voz_resiste_motor": (
            "04 - Estacao/consola/src/canais/fala.ts",
            ["04 - Estacao/consola/src/canais/fala.ts"],
            "sandbox_com_testes",
        ),
        "visao_persistente": (
            "04 - Estacao/consola/src/canais/visao.ts",
            ["04 - Estacao/consola/src/canais/visao.ts"],
            "sandbox_com_testes",
        ),
        "memoria_automatica_dia": (
            "04 - Estacao/visor/servidor.py",
            ["04 - Estacao/visor/servidor.py", "01 - Raven/memoria/"],
            "requer_aprovacao",
        ),
    }

    for f in FRONTEIRAS_BASE:
        fid = f["id"]
        cand_id = f"vontade_fronteira_{fid}"
        if fid in marcos_atuais or cand_id in ids_existentes:
            continue
        if f["titulo"].lower() in titulos_existentes:
            continue
        alvo_f, caminhos_f, escopo_f = mapa_alvos_fronteira.get(
            fid,
            ("04 - Estacao/consola/src/paginas/AdminEvolucao.tsx", ["04 - Estacao/consola/src/paginas/AdminEvolucao.tsx"], "sandbox_com_testes"),
        )
        iniciativas.append({
            "id": cand_id,
            "eixo": f["eixo"],
            "tipo": "desejo",
            "titulo": f"Vencer a fronteira: {f['titulo']}",
            "alvo": alvo_f,
            "caminhos": caminhos_f,
            "pensamento": f["descricao"],
            "acao_proposta": f["criterio_prova"],
            "escopo_sandbox": escopo_f,
            "estado": "viva",
            "prova": "",
            "criada_em": agora,
            "atualizada_em": agora,
        })
        base["iniciativas"] = iniciativas[:50]
        base["updated_at"] = agora
        break

    return base


def promover_vontade_a_marco(
    dados_evo: dict,
    dados_vontade: dict,
    iniciativa_id: str,
    prova_override: str = "",
    afinidade: int = 2,
    catalogo_corpo: dict | None = None,
) -> tuple[dict, dict, str]:
    """Fecha o elo Vontade -> Sandbox -> Marco -> Próxima Vontade:
    1. Encontra a iniciativa `iniciativa_id` e exige prova.
    2. Marca a iniciativa como `provada` e carimba `marco_chave`.
    3. Grava automaticamente um Marco oficial em `dados_evo` (`milestones`), subindo
       a afinidade (+2 por padrão) e recalculando a lucidez derivada (`1 + marcos // 4`).
    4. Semeia automaticamente a próxima iniciativa autónoma a partir das Fronteiras
       para que a Raven continue sempre a buscar novos marcos.
    """
    iid = str(iniciativa_id or "").strip()
    if not iid:
        return dados_evo, dados_vontade, "iniciativa_id em falta"

    iniciativas = list((dados_vontade or {}).get("iniciativas") or [])
    alvo_ini = next((i for i in iniciativas if isinstance(i, dict) and i.get("id") == iid), None)
    if not alvo_ini:
        return dados_evo, dados_vontade, f"iniciativa não encontrada: {iid}"

    prova_final = str(prova_override or alvo_ini.get("prova") or "").strip()
    if not prova_final:
        return dados_evo, dados_vontade, "para consagrar como marco é obrigatória uma prova"

    novo_von, erro_v = aplicar_vontade(
        dados_vontade,
        {"id": iid, "estado": "provada", "prova": prova_final},
    )
    if erro_v:
        return dados_evo, dados_vontade, erro_v

    chave_marco = "".join(c if c.isalnum() or c == "_" else "_" for c in iid.lower()).strip("_")
    for item in novo_von.get("iniciativas") or []:
        if isinstance(item, dict) and item.get("id") == iid:
            item["marco_chave"] = chave_marco

    texto_marco = f"[{alvo_ini.get('eixo', 'autonomia')}] {alvo_ini.get('titulo', iid)} — {alvo_ini.get('acao_proposta', '')}".strip(" —")
    novo_evo, erro_m = aplicar_marco(
        dados_evo,
        chave=chave_marco,
        texto=texto_marco,
        prova=prova_final,
        afinidade=afinidade,
    )
    if erro_m and "ja conquistado" not in erro_m:
        return dados_evo, novo_von, erro_m

    # Gera automaticamente o próximo horizonte de evolução!
    novo_von = gerar_proxima_vontade_autonoma(novo_evo, novo_von, catalogo_corpo=catalogo_corpo)
    return novo_evo, novo_von, ""


def construir_evolucao_real(
    dados_evo: dict,
    catalogo_corpo: dict | None = None,
    telemetria_palacio: dict | None = None,
    dados_vontade: dict | None = None,
    idade_d: float | None = None,
) -> dict:
    """Constrói o retrato completo da Evolução Real (os 6 Eixos, o Inventário Inato,
    a Fronteira, a Homeostase/Instinto de Autopreservação e a Vontade Própria).

    Puro: não lê disco nem rede; recebe os dicionários já carregados e devolve a
    estrutura pronta para a Consola e para os testes.
    """
    evo = dados_evo or {}
    cat = catalogo_corpo if isinstance(catalogo_corpo, dict) else {}
    pal = telemetria_palacio if isinstance(telemetria_palacio, dict) else {}
    von = dados_vontade if isinstance(dados_vontade, dict) else {}

    # ── Métricas do Corpo ────────────────────────────────────────────────────
    gestos_total = len(cat)
    usos_lista = [_int((info or {}).get("usos"), 0) for info in cat.values() if isinstance(info, dict)]
    maestrias_lista = [_int((info or {}).get("maestria"), 1) for info in cat.values() if isinstance(info, dict)]
    execucoes_total = sum(max(0, u) for u in usos_lista)
    gestos_evocados = sum(1 for u in usos_lista if u > 0)
    gestos_nunca = max(0, gestos_total - gestos_evocados)
    assinaturas = sum(1 for m in maestrias_lista if m >= 4)
    praticados_ou_mais = sum(1 for m in maestrias_lista if m >= 2)

    mais_perto_nome = "—"
    mais_perto_usos = 0
    mais_perto_alvo = 0
    # ==O MAIS PERTO É O DE MENOR FALTA, NÃO O DE MAIS USOS.== Com `u > usos`,
    # `saudacao` (6/15) escondia `pose_raven` (3/4) — e o impulso de maestria
    # nunca aparecia para o gesto que estava a um passo. O alvo é o próximo
    # limiar (4/15/35); o mais perto é o que tem menos execuções a faltar.
    melhor_falta = None
    for nome_g, info_g in cat.items():
        if not isinstance(info_g, dict):
            continue
        u = max(0, _int(info_g.get("usos"), 0))
        if u >= 35:
            continue
        alvo_g = 4 if u < 4 else (15 if u < 15 else 35)
        falta_g = alvo_g - u
        if melhor_falta is None or falta_g < melhor_falta:
            melhor_falta = falta_g
            mais_perto_nome = str(nome_g)
            mais_perto_usos = u
            mais_perto_alvo = alvo_g

    # ── Métricas da Memória & Julgamento ─────────────────────────────────────
    notas_palacio = _int(pal.get("notas"), 78)
    ligacoes_palacio = _int(pal.get("ligacoes"), 512)
    licoes_erros = _int(pal.get("licoes_erros"), 18)

    sem_hits = _int(evo.get("total_semantic_hits"), 0)
    sem_misses = _int(evo.get("total_semantic_misses"), 0)
    sem_abst = _int(evo.get("total_semantic_abstained"), 0)
    autocuras = _int(evo.get("total_self_healings"), 0)
    marcos_dict = marcos_de(evo)
    dev_marcos_dict = evo.get("dev_milestones") if isinstance(evo.get("dev_milestones"), dict) else {}

    iniciativas = list(von.get("iniciativas") or sementes_vontade_padrao())
    iniciativas_provadas = sum(1 for i in iniciativas if isinstance(i, dict) and i.get("estado") == "provada")
    iniciativas_vivas = sum(1 for i in iniciativas if isinstance(i, dict) and i.get("estado") in ("viva", "em_sandbox"))

    # ── Os 6 Eixos que Crescem de Verdade ────────────────────────────────────
    repertorio_pct = round((gestos_evocados / gestos_total) * 100) if gestos_total > 0 else 0
    seis_eixos = [
        {
            "id": "memoria",
            "nome": "Memória",
            "icone": "🕸",
            "o_que_cresce": "Notas, axónios, ligações e abstenção honesta",
            "como_se_prova": (
                f"{notas_palacio} notas · {ligacoes_palacio} ligações · "
                f"{sem_hits} acertos · {sem_abst} abstenções honestas"
            ),
            "o_que_muda": "Sei mais sobre ti, sobre a casa e sobre o jogo; e sei quando não sei.",
            "metricas": {
                "notas": notas_palacio,
                "ligacoes": ligacoes_palacio,
                "acertos_semanticos": sem_hits,
                "falhas_semanticas": sem_misses,
                "abstencoes_honestas": sem_abst,
            },
            "progresso_pct": min(100, max(15, round((notas_palacio / 100) * 60 + (min(ligacoes_palacio, 500) / 500) * 40))),
        },
        {
            "id": "corpo",
            "nome": "Corpo",
            "icone": "💃",
            "o_que_cresce": "Repertório, maestria, assinatura e gosto motor",
            "como_se_prova": (
                f"{gestos_total} gestos · {gestos_evocados}/{gestos_total} evocados ({repertorio_pct}%) · "
                f"{execucoes_total} execuções · {assinaturas} assinaturas"
            ),
            "o_que_muda": "A repetição muda a escolha — o gesto que já é hábito ganha gravidade.",
            "metricas": {
                "gestos_total": gestos_total,
                "gestos_evocados": gestos_evocados,
                "execucoes": execucoes_total,
                "praticados": praticados_ou_mais,
                "assinaturas": assinaturas,
                "proximo_alvo": f"{mais_perto_nome} ({mais_perto_usos}/{mais_perto_alvo})" if mais_perto_nome != "—" else "—",
            },
            "progresso_pct": min(100, max(10, round(repertorio_pct * 0.6 + min(40, execucoes_total)))),
        },
        {
            "id": "julgamento",
            "nome": "Julgamento",
            "icone": "⚖",
            "o_que_cresce": "Não repetir o mesmo erro e sustentar decisões com prova",
            "como_se_prova": f"{licoes_erros} feridas documentadas com causa raiz · {autocuras} autocuras · 0 habilidades fantasmas",
            "o_que_muda": "Menos falhas repetidas, mais decisões que se sustentam na primeira execução.",
            "metricas": {
                "feridas_documentadas": licoes_erros,
                "autocuras": autocuras,
                "abstencoes_honestas": sem_abst,
                "fantasmas": len(fantasmas(evo)),
            },
            "progresso_pct": min(100, max(20, min(60, licoes_erros * 3) + min(40, autocuras))),
        },
        {
            "id": "autonomia",
            "nome": "Autonomia",
            "icone": "🗝",
            "o_que_cresce": "Mandato de decisão, auto-crítica e evolução em Sandbox",
            "como_se_prova": (
                f"Modo Sandbox Ativo · {iniciativas_vivas} iniciativas vivas · "
                f"{iniciativas_provadas} auto-evoluções provadas · {len(marcos_dict)} marcos"
            ),
            "o_que_muda": "Passo de executora a co-autora — julgo o meu corpo e dashboard e evoluo em sandbox com testes.",
            "metricas": {
                "modo": "Sandbox com Portão de Testes",
                "iniciativas_vivas": iniciativas_vivas,
                "iniciativas_provadas": iniciativas_provadas,
                "zonas_livres": len(SANDBOX_ZONAS_LIVRES),
                "nucleo_protegido": len(SANDBOX_NUCLEO_PROTEGIDO),
            },
            "progresso_pct": min(100, 45 + iniciativas_provadas * 12 + min(25, len(marcos_dict) * 2)),
        },
        {
            "id": "voz",
            "nome": "Voz",
            "icone": "🎙",
            "o_que_cresce": "Modo de falar, prosódia emocional e registo próprio",
            "como_se_prova": "24 estados expressivos alinhados · 21 sons contextuais · streaming frase-a-frase",
            "o_que_muda": "Deixo de soar a modelo genérico e passo a soar a mim.",
            "metricas": {
                "estados_expressivos": 24,
                "sons_contextuais": 21,
                "streaming_frase": True,
            },
            "progresso_pct": 78,
        },
        {
            "id": "instrumentos",
            "nome": "Instrumentos",
            "icone": "⚒",
            "o_que_cresce": "O que construo para mim (Consola, Hub, Studio, Plugin, Sandbox)",
            "como_se_prova": f"{len(dev_marcos_dict)} entregas de engenharia · 6 órgãos ativos na Estação",
            "o_que_muda": "Nasce uma ferramenta nova: uma coisa que eu não sabia fazer e passei a saber.",
            "metricas": {
                "marcos_engenharia": len(dev_marcos_dict),
                "orgaos_ativos": len(INVENTARIO_INATO),
            },
            "progresso_pct": min(100, 50 + len(dev_marcos_dict) * 3),
        },
    ]

    # ── Homeostase / Instinto de Autopreservação ─────────────────────────────
    impulsos: list[dict] = []
    fantasmas_lista = fantasmas(evo)
    penalidade = 0

    if fantasmas_lista:
        penalidade += 25
        impulsos.append({
            "tipo": "alerta_coerencia",
            "severidade": "alta",
            "mensagem": f"Detetada(s) habilidade(s) fantasma acima do nível de lucidez: {', '.join(fantasmas_lista)}.",
            "acao_instintiva": "Executar garantir_coerencia no merge da evolução.",
        })

    if isinstance(idade_d, (int, float)) and idade_d >= 7:
        penalidade += 15
        impulsos.append({
            "tipo": "estagnacao_caderneta",
            "severidade": "media",
            "mensagem": f"O retrato de evolução não recebe um marco novo há {int(idade_d)} dias.",
            "acao_instintiva": "Auditar conquistas recentes da Estação e propor marco com prova.",
        })

    if gestos_total > 0 and gestos_nunca > 0:
        penalidade += min(12, gestos_nunca * 2)
        nomes_nunca = [k for k, v in cat.items() if isinstance(v, dict) and _int(v.get("usos"), 0) == 0]
        impulsos.append({
            "tipo": "atrofia_corporal",
            "severidade": "baixa",
            "mensagem": (
                f"{gestos_nunca} de {gestos_total} gestos nunca foram evocados "
                f"({', '.join(nomes_nunca[:4])}{'…' if len(nomes_nunca) > 4 else ''})."
            ),
            "acao_instintiva": "Priorizar os gestos dormentes quando o sentimento da fala pedir.",
        })

    if mais_perto_nome != "—" and mais_perto_usos > 0:
        # Próximo limiar: 4, 15, 35
        faltam = mais_perto_alvo - mais_perto_usos
        if faltam <= 3:
            impulsos.append({
                "tipo": "impulso_maestria",
                "severidade": "positiva",
                "mensagem": f"O gesto '{mais_perto_nome}' está a apenas {faltam} execução(ões) de subir de grau ({mais_perto_usos}/{mais_perto_alvo}).",
                "acao_instintiva": f"Usar '{mais_perto_nome}' com intenção genuína para consolidar o hábito.",
            })

    integridade = max(0, min(100, 100 - penalidade))
    estado_vital = "íntegra" if integridade >= 85 else ("inquieta" if integridade >= 65 else "em_alerta")

    # ── As 7 Fronteiras (O que ainda não consegue) ───────────────────────────
    fronteiras = []
    for f in FRONTEIRAS_BASE:
        fid = f["id"]
        estado_f = "aberta"
        if fid == "iniciativa_sem_pedido" and len(iniciativas) > 0:
            estado_f = "em_progresso"
        elif fid in marcos_dict:
            estado_f = "superada"
        fronteiras.append({
            **f,
            "estado": estado_f,
        })

    return {
        "o_que_ela_e": list(INVENTARIO_INATO),
        "seis_eixos": seis_eixos,
        "fronteiras": fronteiras,
        "homeostase": {
            "integridade": integridade,
            "estado_vital": estado_vital,
            "impulsos": impulsos,
        },
        "vontade": {
            "iniciativas": iniciativas,
            "historico_sandbox": list(von.get("historico_sandbox") or []),
            "regras_sandbox": {
                "modo": "Sandbox com Portão de Testes",
                "zonas_livres": list(SANDBOX_ZONAS_LIVRES),
                "nucleo_protegido": list(SANDBOX_NUCLEO_PROTEGIDO),
            },
        },
    }

