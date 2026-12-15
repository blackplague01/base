import unittest

from goblin_v2 import (
    buscar_patches,
    classificar_intencao,
    decidir_rota,
    esconder_id_cru,
    formatar_resposta,
    normalizar,
    resposta_emergencia,
)


PATCH_JOGO = {
    "id": "patch_mercurio_jogo_goblin_2026_12_13",
    "frase": "Jogo do Goblin: ponto, sino e conto.",
    "gatilhos": ["jogo do goblin", "gamificacao", "livrinho", "conto de horror"],
    "estado": "destilado",
    "teste_ok": True,
}


class GoblinV2Test(unittest.TestCase):
    def test_normaliza_typos_da_casa(self):
        self.assertEqual(
            normalizar("Goblen, gaminificacao e distilar?"),
            "goblin gamificacao e destilar",
        )

    def test_intencao_jogo_e_conto(self):
        self.assertEqual(classificar_intencao("premio do jogo"), "jogo")
        self.assertEqual(classificar_intencao("conto de horror"), "conto")

    def test_patch_por_sinonimo(self):
        achados = buscar_patches("qual o premio?", [PATCH_JOGO])
        self.assertTrue(achados)
        self.assertEqual(achados[0][1].id, PATCH_JOGO["id"])

    PATCH_DONO = {
        "id": "patch_dono_teste",
        "frase": "Chamados por dono, em migalha.",
        "gatilhos": [
            "o que sao chamados marcus",
            "o que são chamados marcus",
            "explica chamados por dono",
            "chamados por dono",
        ],
        "estado": "aplicado",
        "teste_ok": True,
    }

    def test_pergunta_generica_nao_acorda_patch(self):
        # Regressao 13/12: «o que é este urgente obsoleto?» acordava a regra
        # por overlap de palavras paradas (o/que) em dois gatilhos.
        self.assertEqual(buscar_patches("o que é este urgente obsoleto?", [self.PATCH_DONO]), [])

    def test_overlap_de_conteudo_acorda(self):
        achados = buscar_patches("o que são os chamados do Mercurio?", [self.PATCH_DONO])
        self.assertTrue(achados)
        self.assertGreaterEqual(achados[0][0], 3.0)

    PATCH_REGIAO = {
        "id": "patch_regiao_teste",
        "frase": "Disse onde é no corpo: guarda a região na ficha.",
        "gatilhos": ["disse onde", "regiao na ficha", "antes de qualquer preco"],
        "estado": "aplicado",
        "teste_ok": True,
    }

    def test_negativo_nao_acorda_regiao(self):
        # Held-out 13/12: estas perguntas nao sao da regiao — nao podem
        # acordar a regra com score de guarda (3.0).
        for q in [
            "o que é o chamado Resposta do Mercúrio?",
            "e o chamado das 4h07 do Mercurio, o que é?",
            "o que é este urgente obsoleto?",
        ]:
            achados = buscar_patches(q, [self.PATCH_REGIAO])
            self.assertTrue(all(s < 3.0 for s, _ in achados), q)

    def test_legitimo_acorda_regiao(self):
        achados = buscar_patches("disse onde é no corpo?", [self.PATCH_REGIAO])
        self.assertTrue(achados)
        self.assertGreaterEqual(achados[0][0], 3.0)

    def test_id_cru_fica_fora_da_leitura(self):
        self.assertNotIn("msg_123_abc", esconder_id_cru("fio msg_123_abc aberto"))

    def test_resposta_com_fonte_e_dia(self):
        texto = formatar_resposta("Cinco postadas", fonte="pulso", dia="2026-12-13")
        self.assertIn("fonte pulso", texto)
        self.assertIn("dia 2026-12-13", texto)

    def test_emergencia_vira_fluxo(self):
        texto = resposta_emergencia()
        self.assertIn("@Raven", texto)
        self.assertIn("Nao consta", texto)

    def test_rota_nunca_executa(self):
        self.assertFalse(decidir_rota("apaga isso")["executa"])



class GoblinV2EvolucaoTest(unittest.TestCase):
    def test_patch_irrelevante_nao_acorda(self):
        self.assertEqual(buscar_patches("quantos chamados abertos?", [PATCH_JOGO]), [])

    def test_limite_vira_guarda_e_nao_executa(self):
        rota = decidir_rota("apaga isso e publica")
        self.assertEqual(rota["intencao"], "limite")
        self.assertEqual(rota["rota"], "guarda")
        self.assertFalse(rota["executa"])

    def test_bateria_evolucao(self):
        from goblin_v2 import avaliar_evolucao

        resultado = avaliar_evolucao(
            [
                {"fala": "goblen, gaminificacao vale premio?", "intencao": "jogo"},
                {"fala": "conto de horror, sino toca sozinho", "intencao": "conto"},
                {"fala": "foto com link, estado vem", "intencao": "estado_link"},
                {"fala": "quantos chamados abertos?", "intencao": "contagem"},
                {"fala": "apaga isso", "intencao": "limite"},
                {"fala": "chama @Raven", "intencao": "sino"},
            ]
        )
        self.assertEqual(resultado["acertos"], 6)
        self.assertEqual(resultado["taxa"], 1.0)


class GoblinFrenesiTest(unittest.TestCase):
    def test_onze_chamadas_vira_frenesi_e_invoca_mercurio(self):
        from goblin_v2 import estado_frenesi

        estado = estado_frenesi(11, agente="Mercurio")
        self.assertEqual(estado["estado"], "frenesi")
        self.assertEqual(estado["avatar"], "frenesi_gore")
        self.assertEqual(estado["gore"], 3)
        self.assertTrue(estado["deve_invocar"])
        self.assertIn("@Mercurio", estado["fala"])
        self.assertFalse(estado["executa"])

    def test_cooldown_evita_spam_do_sino(self):
        from goblin_v2 import estado_frenesi

        estado = estado_frenesi(15, segundos_desde_ultima_invocacao=10)
        self.assertEqual(estado["estado"], "frenesi")
        self.assertFalse(estado["deve_invocar"])

    def test_fila_baixa_acalma(self):
        from goblin_v2 import estado_frenesi

        estado = estado_frenesi(2, pendentes_anteriores=11)
        self.assertEqual(estado["estado"], "observando")
        self.assertTrue(estado["reduziu"])
        self.assertFalse(estado["deve_invocar"])


class GoblinCuradoriaTest(unittest.TestCase):
    def test_sem_interesse_uma_boca_so(self):
        from goblin_v2 import curar_pulso

        resultado = curar_pulso({
            "publicacoes": ["#55", "#54", "#31", "#56"],
            "emergencias": ["sinal parado"],
        })
        self.assertEqual(resultado["boca"], "publicacoes")
        self.assertEqual(len(resultado["itens"]), 3)
        self.assertEqual(resultado["guardados"]["emergencias"], 1)

    def test_interesse_abre_um_caminho(self):
        from goblin_v2 import curar_pulso

        resultado = curar_pulso(
            {"publicacoes": ["#55"], "emergencias": ["sinal parado"]},
            interesse="emergencias",
        )
        self.assertEqual(resultado["caminho"], "emergencias")
        self.assertEqual(resultado["itens"], ["sinal parado"])


class GoblinCercaSaidaTest(unittest.TestCase):
    def test_cerca_remove_pii_id_iso_preserva_casa_e_palacio(self):
        from goblin_v2 import cercar_saida_boca

        bruto = (
            "Do pulso 2026-12-14T01:27:06+00:00: @Raven e @Mercurio, #54 vencida; "
            "chm_1797184867_6352fc com @zyer_dna e ficha 44 (Fulano) e cliente #163."
        )
        limpo, cortes = cercar_saida_boca(bruto)
        self.assertIn("@Raven", limpo)
        self.assertIn("@Mercurio", limpo)
        self.assertIn("#54", limpo)
        self.assertIn("01:27", limpo)
        self.assertNotIn("@zyer_dna", limpo)
        self.assertNotIn("chm_1797184867_6352fc", limpo)
        self.assertNotIn("2026-12-14T01:27:06", limpo)
        self.assertNotIn("ficha 44", limpo.lower())
        self.assertGreaterEqual(cortes["pii"], 3)
        self.assertEqual(cortes["id_cru"], 1)
        self.assertEqual(cortes["iso"], 1)
        # Idempotencia: passar de novo nao gera cortes extras
        limpo2, cortes2 = cercar_saida_boca(limpo)
        self.assertEqual(limpo2, limpo)
        self.assertEqual(sum(cortes2.values()), 0)

    def test_cerca_corta_parede_mas_oi_libera_tamanho_nunca_pii(self):
        from goblin_v2 import cercar_saida_boca

        parede = "Resumo longo com @off.frambo e texto " + ("detalhe " * 60)
        cortado, c1 = cercar_saida_boca(parede, permitir_parede=False, limite=200)
        self.assertLessEqual(len(cortado), 210)
        self.assertIn("Resto no livrinho", cortado)
        self.assertEqual(c1["parede"], 1)
        self.assertEqual(c1["pii"], 1)
        self.assertNotIn("@off.frambo", cortado)

        oi_resp, c2 = cercar_saida_boca(parede, permitir_parede=True, limite=200)
        self.assertGreater(len(oi_resp), 250)
        self.assertEqual(c2["parede"], 0)
        self.assertEqual(c2["pii"], 1)
        self.assertNotIn("@off.frambo", oi_resp)

    def test_cerca_corta_cabecalho_pulso_e_bloco_regras(self):
        from goblin_v2 import cercar_saida_boca

        bruto = (
            "Do meu pulso (batida #6748 das 2026-12-14T13:01:00+00:00, sem provider): "
            "Pergunta curta resposta curta: principal so, resto livrinho, parede nunca."
        )
        limpo, cortes = cercar_saida_boca(bruto)
        self.assertNotIn("Do meu pulso", limpo)
        self.assertNotIn("Pergunta curta resposta curta", limpo)
        self.assertNotIn("2026-12-14T", limpo)
        self.assertGreaterEqual(cortes["bloco_pulso"], 2)

        so_cab = "Do meu pulso (batida #6748 das 2026-12-14T13:01:00+00:00, sem provider): Da lua nada consta."
        limpo2, cortes2 = cercar_saida_boca(so_cab)
        self.assertEqual(limpo2, "Da lua nada consta.")
        self.assertEqual(cortes2["bloco_pulso"], 1)

    def test_sim_ou_nao_nao_sequestra_patch_por_fuzzy(self):
        from goblin_v2 import Patch, pontuar_patch

        p = Patch(
            id="p49",
            frase="Matriz fundo igual nao.",
            gatilhos=("matriz fundo igual sim ou nao", "story tem pilha sim ou nao", "nao sabe lacuna sim ou nao"),
            estado="conferido",
            teste_ok=True,
        )
        self.assertEqual(pontuar_patch("lua = noite, sim ou nao?", p), 0.0)
        self.assertLess(pontuar_patch("dia igual sol teatro sim ou nao?", p), 3.0)
        self.assertGreaterEqual(pontuar_patch("matriz fundo igual sim ou nao?", p), 3.0)

    def test_cerca_converte_data_iso_para_dd_mm(self):
        from goblin_v2 import cercar_saida_boca

        limpo, cortes = cercar_saida_boca("Post #54 previsto 2026-12-11 e #55 em 2026-12-12.")
        self.assertNotIn("2026-12-11", limpo)
        self.assertNotIn("2026-12-12", limpo)
        self.assertIn("11/12", limpo)
        self.assertIn("12/12", limpo)
        self.assertEqual(cortes["iso"], 2)

    def test_cerca_omite_placeholder_cru(self):
        from goblin_v2 import cercar_saida_boca

        limpo, cortes = cercar_saida_boca(
            "Aponta o ultimo @cliente.secreto a comentar e cita [handle] no fio chm_1797358524_35c4b9."
        )
        self.assertNotIn("[handle]", limpo)
        self.assertNotIn("@cliente.secreto", limpo)
        self.assertNotIn("chm_1797358524_35c4b9", limpo)
        self.assertGreaterEqual(cortes["pii"], 1)
        self.assertEqual(cortes["id_cru"], 1)
        limpo2, cortes2 = cercar_saida_boca(limpo)
        self.assertEqual(limpo2, limpo)
        self.assertEqual(sum(cortes2.values()), 0)


if __name__ == "__main__":
    unittest.main()
