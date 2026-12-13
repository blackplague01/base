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


if __name__ == "__main__":
    unittest.main()
