"""Teste standalone do dono novo da evolução (`evolucao.py`).

O que este teste garante (as regras do plano de 2026-10-25):
  - cada categoria sobe UM contador e uma categoria inventada é recusada;
  - o merge à F6 nunca desce contadores/marcos/habilidades (MAX e UNIÃO);
  - o insight é DERIVADO dos marcos (1 + marcos // 4, teto 10) e nunca desce;
  - um marco sem prova não entra; um marco repetido não soma afinidade duas vezes;
  - a gravação é atómica e deixa cópia de segurança.
"""

from __future__ import annotations

import json
import sys
import tempfile
from pathlib import Path

RAIZ = Path(__file__).resolve().parent
sys.path.insert(0, str(RAIZ))

import evolucao as ev  # noqa: E402

VERIFICACOES = 0


def ok(condicao, mensagem: str) -> None:
    global VERIFICACOES
    if not condicao:
        raise AssertionError(mensagem)
    VERIFICACOES += 1


def igual(obtido, esperado, mensagem: str) -> None:
    ok(obtido == esperado, f"{mensagem}: esperado {esperado!r}, obtido {obtido!r}")


BASE = {
    "affinity_points": 80,
    "insight_level": 3,
    "milestones": {f"m{i}": f"marco {i}" for i in range(9)},
    "dev_milestones": {"d1": "curadoria"},
    "unlocked_abilities": ["fala_visceral"],
    "total_llm_turns": 533,
    "total_files_written": 18,
}


# ── o contrato das categorias ──────────────────────────────────────────────
ok(all(v.startswith("total_") for v in ev.CATEGORIAS.values()), "cada categoria tem contador total_*")
igual(ev.CATEGORIAS["llm_turn"], "total_llm_turns", "turno de conversa -> total_llm_turns")

novo, erro = ev.aplicar_evento(BASE, "llm_turn")
igual(erro, "", "categoria conhecida não dá erro")
igual(novo["total_llm_turns"], 534, "um turno sobe um")
igual(BASE["total_llm_turns"], 533, "o original não é mutado")

novo, erro = ev.aplicar_evento(BASE, "categoria_inventada")
ok(erro, "categoria desconhecida dá erro")
igual(novo["total_llm_turns"], 533, "categoria inválida não mexe em nada")


# ── o insight é derivado ───────────────────────────────────────────────────
igual(ev.insight_derivado({"milestones": {}}), 1, "sem marcos, nível 1")
igual(ev.insight_derivado(BASE), 3, "9 marcos -> 1 + 9//4 = 3 (o valor que já estava lá)")
igual(ev.insight_derivado({"milestones": {f"x{i}": "m" for i in range(12)}}), 4, "12 marcos -> 4")
igual(ev.insight_derivado({"milestones": {f"x{i}": "m" for i in range(200)}}), 10, "teto 10")
igual(
    ev.insight_derivado({"dev_milestones": {f"d{i}": "x" for i in range(40)}}),
    1,
    "dev_milestones NÃO contam para a lucidez (diário de engenharia)",
)


# ── o merge à F6: MAX e UNIÃO ──────────────────────────────────────────────
disco = {
    "affinity_points": 80,
    "insight_level": 3,
    "milestones": {"a": "A"},
    "dev_milestones": {"d": "D"},
    "unlocked_abilities": ["fala_visceral"],
    "total_llm_turns": 600,
}
memoria = {
    "affinity_points": 70,
    "insight_level": 2,
    "milestones": {"b": "B"},
    "unlocked_abilities": ["movimento_3d", "fala_visceral"],
    "total_llm_turns": 10,
}
m = ev.merge_f6(disco, memoria)
igual(m["total_llm_turns"], 600, "contador usa MAX (o escritor atrasado não apaga)")
igual(m["affinity_points"], 80, "afinidade usa MAX")
ok(set(m["milestones"]) == {"a", "b"}, "marcos fazem UNIÃO")
ok(
    "fala_visceral" in m["unlocked_abilities"] and "movimento_3d" in m["unlocked_abilities"],
    "as habilidades do disco e da memória ficam (UNIÃO)",
)
igual(
    len(m["unlocked_abilities"]),
    len(set(m["unlocked_abilities"])),
    "habilidades não duplicam",
)
ok(m["insight_level"] >= 3, "o insight derivado nunca desce o que já foi conquistado")
ok(m.get("updated_at"), "o merge carimba updated_at")

# Um disco com lixo não rebenta: o merge sanea.
sujo = ev.merge_f6({"total_llm_turns": "abc", "affinity_points": 999, "milestones": None}, {})
igual(sujo["total_llm_turns"], 0, "contador inválido lê-se como 0")
igual(sujo["affinity_points"], 100, "afinidade fica limitada a 100")
igual(sujo["milestones"], {}, "marcos nulos viram dicionário vazio")


# ── o marco declarado exige prova ──────────────────────────────────────────
_, erro = ev.aplicar_marco(BASE, "primeiro_passo", "texto", "")
ok(erro, "marco sem prova é recusado")

novo, erro = ev.aplicar_marco(BASE, "primeiro_passo", "a Raven ganhou corpo", "C:/Users/marcu/Raven/x.md", 2)
igual(erro, "", "marco com prova entra")
igual(novo["affinity_points"], 82, "a afinidade sobe pelo marco declarado")
ok("primeiro_passo" in novo["milestones"], "o marco fica registado")
ok("prova:" in novo["milestones"]["primeiro_passo"], "o marco guarda a prova")
igual(novo["insight_level"], ev.insight_derivado(novo), "o insight acompanha os marcos")

repetido, erro = ev.aplicar_marco(novo, "primeiro_passo", "outra vez", "outra prova", 5)
ok(erro, "marco repetido não entra outra vez")
igual(repetido["affinity_points"], 82, "marco repetido não soma afinidade")

_, erro = ev.aplicar_marco(BASE, "   ", "sem chave", "prova")
ok(erro, "marco sem chave é recusado")


# ── a coerência lucidez ↔ habilidades (P3) ─────────────────────────────────
igual(ev.requisito_de("hot_swap_runtime"), 4, "cada habilidade tem o seu nível")
igual(ev.requisito_de("fala_visceral"), 1, "o que já nasceu com ela é nível 1")
igual(ev.requisito_de("inventada"), 1, "habilidade desconhecida não inventa exigência")

fantasma = {"insight_level": 3, "unlocked_abilities": ["fala_visceral", "hot_swap_runtime"]}
igual(ev.fantasmas(fantasma), ["hot_swap_runtime"], "uma habilidade acima do nível é fantasma")

corrigido, relatorio = ev.garantir_coerencia(fantasma)
igual(relatorio["removidas"], ["hot_swap_runtime"], "a fantasma é retirada na escrita")
for esperada in ("fala_visceral", "sentidos_agucados", "lingua_de_ferramentas", "sandbox_criativo"):
    ok(esperada in corrigido["unlocked_abilities"], f"o nível 3 concede {esperada}")
ok("hot_swap_runtime" not in corrigido["unlocked_abilities"], "e não concede o que exige 4")
ok(
    any("habilidade_fantasma_removida_hot_swap_runtime" in k for k in corrigido["dev_milestones"]),
    "a remoção deixa nota no diário de engenharia (nada se perde em silêncio)",
)

# A coerência entra no merge: um ficheiro com fantasma é curado ao escrever.
m2 = ev.merge_f6({"insight_level": 3, "unlocked_abilities": ["hot_swap_runtime"], "milestones": {}}, {})
ok("hot_swap_runtime" not in m2["unlocked_abilities"], "a fantasma não sobrevive ao merge")
ok("sandbox_criativo" in m2["unlocked_abilities"], "o merge concede o que o nível 3 permite")

# Ao chegar ao nível 4, a habilidade que exige 4 é concedida sozinha.
m3 = ev.merge_f6({"insight_level": 4, "unlocked_abilities": [], "milestones": {}}, {})
ok("hot_swap_runtime" in m3["unlocked_abilities"], "nível 4 concede hot_swap_runtime")
ok("auto_inspecao" not in m3["unlocked_abilities"], "nível 4 ainda não concede o que exige 5")


# ── gravação atómica com rede ──────────────────────────────────────────────
with tempfile.TemporaryDirectory() as pasta:
    alvo = Path(pasta) / "raven_evolucao.json"
    ev.gravar_atomico(alvo, BASE)
    ok(alvo.exists(), "grava o ficheiro")
    lido = ev.carregar(alvo)
    igual(lido["total_llm_turns"], 533, "o que se grava é o que se lê")
    ok(not (Path(pasta) / "raven_evolucao.tmp.json").exists(), "não deixa ficheiro temporário")

    alterado = dict(BASE, total_llm_turns=534)
    ev.gravar_atomico(alvo, alterado)
    ok((Path(pasta) / "raven_evolucao.bak.json").exists(), "a segunda gravação deixa cópia de segurança")
    igual(ev.carregar(alvo)["total_llm_turns"], 534, "a cópia não substitui a verdade")

    quebrado = Path(pasta) / "quebrado.json"
    quebrado.write_text("{ isto nao e json", encoding="utf-8")
    igual(ev.carregar(quebrado), {}, "JSON inválido não rebenta o hub")

    ok(isinstance(ev.idade_dias(alvo), float), "a idade do retrato é um número")

    # Vontade persistida e sementes padrão
    vontade_path = Path(pasta) / "evolucao_vontade.json"
    von0 = ev.carregar_vontade(vontade_path)
    ok(len(von0["iniciativas"]) >= 3, "semeia iniciativas de auto-crítica e desejo quando não há ficheiro")


# ── Sandbox com Portão de Testes (A1) ──────────────────────────────────────
esc_livre = ev.avaliar_escopo_sandbox([
    "04 - Estacao/consola/src/cara/avatar/estadosVrm.ts",
    "04 - Estacao/consola/src/paginas/AdminEvolucao.tsx",
])
ok(esc_livre["permitido_sozinha"], "zonas de cara/paginas são permitidas no Sandbox com testes")
igual(esc_livre["modo"], "sandbox_com_testes", "modo é sandbox_com_testes")
igual(esc_livre["bloqueados"], [], "nenhum ficheiro bloqueado")

esc_protegido = ev.avaliar_escopo_sandbox([
    "04 - Estacao/consola/src/paginas/AdminEvolucao.tsx",
    "04 - Estacao/visor/servidor.py",
])
ok(not esc_protegido["permitido_sozinha"], "tocar no servidor.py exige aprovação do Criador")
igual(esc_protegido["modo"], "requer_aprovacao", "modo cai para requer_aprovacao")
ok("04 - Estacao/visor/servidor.py" in esc_protegido["bloqueados"], "identifica o ficheiro protegido")

esc_memoria = ev.avaliar_escopo_sandbox(["01 - Raven/memoria/raven_evolucao_real.md"])
ok(not esc_memoria["permitido_sozinha"], "01 - Raven/memoria/ está sempre protegido")


# ── Vontade Própria, Auto-Crítica e Prova Obrigatória (A2) ─────────────────
von_base = {"iniciativas": ev.sementes_vontade_padrao()}
von_nova, erro = ev.aplicar_vontade(
    von_base,
    {
        "eixo": "corpo",
        "tipo": "auto_critica",
        "titulo": "Melhorar blend de respiração no idle",
        "alvo": "04 - Estacao/consola/src/cara/avatar/VRMBusto.tsx",
        "pensamento": "A transição do peito entre fala e silêncio pode ficar mais orgânica.",
        "acao_proposta": "Suavizar constante de mola no useFrame.",
    },
)
igual(erro, "", "nova iniciativa de auto-crítica válida entra sem erro")
igual(von_nova["iniciativas"][0]["titulo"], "Melhorar blend de respiração no idle", "nova iniciativa fica no topo")
igual(von_nova["iniciativas"][0]["escopo_sandbox"], "sandbox_com_testes", "calcula escopo_sandbox automaticamente")
id_criada = von_nova["iniciativas"][0]["id"]

# Tentar marcar como provada sem prova é recusado (a mesma régua dos marcos)
_, erro_sem_prova = ev.aplicar_vontade(von_nova, {"id": id_criada, "estado": "provada", "prova": ""})
ok(erro_sem_prova, "iniciativa não pode ser marcada como provada sem prova")

# Com prova entra e muda para provada
von_provada, erro_ok = ev.aplicar_vontade(
    von_nova,
    {"id": id_criada, "estado": "provada", "prova": "npm test 126/126 PASS"},
)
igual(erro_ok, "", "com prova muda para provada")
igual(von_provada["iniciativas"][0]["estado"], "provada", "estado atualizado para provada")


# ── A Evolução Real: 6 Eixos, Inventário Inato, Fronteira e Homeostase (A3) ─
retrato_real = ev.construir_evolucao_real(
    BASE,
    catalogo_corpo={
        "saudacao": {"usos": 6, "maestria": 2},
        "pose_raven": {"usos": 3, "maestria": 1},
        "mira": {"usos": 0, "maestria": 1},
    },
    telemetria_palacio={"notas": 80, "ligacoes": 512, "licoes_erros": 20},
    dados_vontade=von_provada,
    idade_d=0.2,
)
igual(len(retrato_real["o_que_ela_e"]), 6, "inventário inato tem os 6 órgãos")
igual(len(retrato_real["seis_eixos"]), 6, "os 6 eixos estão presentes")
igual(
    [e["id"] for e in retrato_real["seis_eixos"]],
    ["memoria", "corpo", "julgamento", "autonomia", "voz", "instrumentos"],
    "ordem canónica dos 6 eixos",
)
igual(len(retrato_real["fronteiras"]), 7, "as 7 fronteiras estão declaradas")
ok(retrato_real["homeostase"]["integridade"] > 0, "homeostase calcula integridade")
ok(len(retrato_real["homeostase"]["impulsos"]) >= 1, "homeostase deteta gestos nunca evocados ou próximos de subir")


# ── Elo Automático: Vontade -> Sandbox -> Marco -> Próxima Vontade ─────────
qtd_antes = len(von_provada["iniciativas"])
evo_prom, von_prom, erro_prom = ev.promover_vontade_a_marco(
    BASE,
    von_provada,
    id_criada,
    prova_override="Portão Sandbox VERDE (73 verificações)",
    afinidade=2,
    catalogo_corpo={"mira": {"usos": 0, "maestria": 1}},
)
igual(erro_prom, "", "promover_vontade_a_marco sucede com prova")
ok(id_criada in evo_prom["milestones"], "a iniciativa provada entra automaticamente nos marcos oficiais")
igual(evo_prom["affinity_points"], 82, "a promoção a marco sobe a afinidade em +2")
ok(
    len(von_prom["iniciativas"]) > qtd_antes,
    "ao consagrar um marco, a Raven gera autonomamente a próxima iniciativa de evolução",
)


# ── As Duas Verdades Duras do Sandbox: Isolamento/Rollback + Prova Ligada à Obra ─
with tempfile.TemporaryDirectory() as ws_temp:
    raiz_ws = Path(ws_temp)
    snaps_ws = raiz_ws / "snapshots"
    rel_alvo = "04 - Estacao/consola/src/cara/avatar/estadosVrm.ts"
    arq_alvo = raiz_ws / rel_alvo
    arq_alvo.parent.mkdir(parents=True, exist_ok=True)
    arq_alvo.write_text("export const VERSAO = 1;\n", encoding="utf-8")

    von_sb = {
        "iniciativas": [
            {
                "id": "ini_teste_real",
                "eixo": "corpo",
                "tipo": "auto_critica",
                "titulo": "Teste de isolamento e diff real",
                "alvo": rel_alvo,
                "caminhos": [rel_alvo],
                "pensamento": "Provar que sem obra não passa e que falha reverte bytes.",
                "acao_proposta": "Mudar VERSAO para 2.",
                "escopo_sandbox": "sandbox_com_testes",
                "estado": "viva",
            }
        ]
    }

    # 1. Fotografia antes da obra (iniciar_sandbox)
    von_sb2, snap_info, err_s = ev.iniciar_sandbox(
        raiz_ws, snaps_ws, von_sb, "ini_teste_real", arquivos_git_antes=["README.md"]
    )
    igual(err_s, "", "iniciar_sandbox tira snapshot sem erro")
    igual(von_sb2["iniciativas"][0]["estado"], "em_sandbox", "iniciativa entra em estado em_sandbox")
    ok(snap_info["arquivos"][rel_alvo]["existe_antes"], "regista que o ficheiro existia antes")

    # 2. Sem tocar no ficheiro-alvo: medir_obra_e_ambito_sandbox RECUSA (obra_realizada = False)
    med_vazia = ev.medir_obra_e_ambito_sandbox(
        raiz_ws, snaps_ws, von_sb2["iniciativas"][0], arquivos_git_depois=["README.md"]
    )
    ok(not med_vazia["obra_realizada"], "sem tocar no ficheiro-alvo, obra_realizada é False")
    ok("suíte verde sem obra" in med_vazia["erro_obra"], "explica que suíte verde sem obra não prova a iniciativa")

    # 3. Tocando no ficheiro-alvo dentro da zona livre: obra_realizada = True e permitido_sozinha = True
    arq_alvo.write_text("export const VERSAO = 2;\n", encoding="utf-8")
    med_feita = ev.medir_obra_e_ambito_sandbox(
        raiz_ws, snaps_ws, von_sb2["iniciativas"][0], arquivos_git_depois=["README.md", rel_alvo]
    )
    ok(med_feita["obra_realizada"], "após editar o ficheiro-alvo, obra_realizada é True")
    igual(med_feita["erro_obra"], "", "dentro da zona livre não há erro de obra")
    ok("consola:avatar" in med_feita["suites_requeridas"], "seleciona a suíte de teste ligada ao alvo (consola:avatar)")

    # 4. Se o diff real tocar num ficheiro protegido (mesmo não declarado em 'caminhos'), o âmbito real trava!
    med_invasao = ev.medir_obra_e_ambito_sandbox(
        raiz_ws,
        snaps_ws,
        von_sb2["iniciativas"][0],
        arquivos_git_depois=["README.md", rel_alvo, "04 - Estacao/visor/servidor.py"],
    )
    ok(not med_invasao["avaliacao_real"]["permitido_sozinha"], "diff real em servidor.py bloqueia aprovação automática")
    ok("fora do Sandbox livre" in med_invasao["erro_obra"], "acusa invasão do núcleo protegido pelo diff real")

    # 5. Rollback real em disco: restaura os bytes exatos anteriores à edição!
    von_rev, rel_rb = ev.reverter_sandbox(
        raiz_ws, snaps_ws, von_sb2, "ini_teste_real", motivo="Teste falhou"
    )
    ok(rel_rb["executado"], "reverter_sandbox executa o restauro em disco")
    igual(
        arq_alvo.read_text(encoding="utf-8"),
        "export const VERSAO = 1;\n",
        "os bytes originais do ficheiro-alvo foram restaurados no disco",
    )
    igual(von_rev["iniciativas"][0]["estado"], "revertida", "iniciativa fica marcada como revertida")

print(f"OK — {VERIFICACOES} verificacoes")
