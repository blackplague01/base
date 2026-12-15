"""Provas unitárias anti-teatro do benchmark de estrelinhas do Goblin."""

from __future__ import annotations

import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from atendimento import goblin_estrelinhas as ge


class TestGoblinEstrelinhas(unittest.TestCase):
    def test_estrela_so_nasce_com_prova_e_sem_repeticao(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            arq = Path(tmp) / "estrelinhas.json"
            # Sem prova -> 0 estrela (anti-teatro)
            r0 = ge.registrar_retorno("fecho", provado=False, prova="", chave_evento="ev0", path=arq)
            self.assertFalse(r0["concedida"])
            self.assertEqual(r0["motivo"], "sem_prova")
            self.assertEqual(r0["estrelas"], 0)

            r0b = ge.registrar_retorno("fecho", provado=True, prova="   ", chave_evento="ev0b", path=arq)
            self.assertFalse(r0b["concedida"])
            self.assertEqual(r0b["estrelas"], 0)

            # Com prova -> +1 estrela em cada um dos 4 tipos
            for tipo, prova, ev in (
                ("fecho", "Commit 36bce1c fechou Palco na mesma batida", "fecho_palco"),
                ("boca", "Frase exata com cerca zero (0 PII, 0 ID cru)", "boca_tiro1"),
                ("vigia", "Detectou reaberto no sino e reagiu 1x", "vigia_reaberto_1"),
                ("forma", "Sim/nao fiel sem inverter mando da Cao", "forma_tiro1"),
            ):
                res = ge.registrar_retorno(tipo, provado=True, prova=prova, chave_evento=ev, path=arq)
                self.assertTrue(res["concedida"])
                self.assertEqual(res["estrelas"], 1)

            # Alerta/evento repetido -> 0 estrela (anti-spam)
            rep = ge.registrar_retorno(
                "vigia",
                provado=True,
                prova="Detectou reaberto no sino e reagiu 1x",
                chave_evento="vigia_reaberto_1",
                path=arq,
            )
            self.assertFalse(rep["concedida"])
            self.assertEqual(rep["motivo"], "evento_repetido")
            self.assertEqual(rep["estrelas"], 1)

            painel = ge.resumo_painel(path=arq)
            self.assertEqual(painel["total"], 4)
            self.assertEqual(painel["benchmark_ciclos"], 4)

    def test_erro_repetido_decai_estrela_e_vira_lacuna_nomeada(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            arq = Path(tmp) / "estrelinhas.json"
            ge.registrar_retorno("forma", provado=True, prova="Forma OK tiro 1", chave_evento="f1", path=arq)
            ge.registrar_retorno("forma", provado=True, prova="Forma OK tiro 2", chave_evento="f2", path=arq)

            # 1o erro registra sem decair
            e1 = ge.registrar_retorno("forma", provado=False, chave_erro="inverteu_sim_nao", path=arq)
            self.assertFalse(e1["decaiu"])
            self.assertEqual(e1["estrelas"], 2)

            # 2o erro igual -> decai 1 estrela e vira lacuna nomeada + impulso aponta recuperacao
            e2 = ge.registrar_retorno("forma", provado=False, chave_erro="inverteu_sim_nao", path=arq)
            self.assertTrue(e2["decaiu"])
            self.assertEqual(e2["estrelas"], 1)
            self.assertEqual(e2["motivo"], "erro_repetido_lacuna")

            painel = ge.resumo_painel(path=arq)
            self.assertEqual(painel["tipos"]["forma"]["lacuna"], "inverteu_sim_nao")
            self.assertIn("Recuperar Forma", painel["impulso"])

            # Nova prova limpa a lacuna
            ge.registrar_retorno("forma", provado=True, prova="Forma corrigida tiro 3", chave_evento="f3", path=arq)
            painel2 = ge.resumo_painel(path=arq)
            self.assertEqual(painel2["tipos"]["forma"]["lacuna"], "")
            self.assertEqual(painel2["tipos"]["forma"]["estrelas"], 2)


if __name__ == "__main__":
    unittest.main()
