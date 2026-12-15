"""Testes unitários para hierarquia de campanhas do Palco e migalhas do Goblin."""

from __future__ import annotations

import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from atendimento import chamados_store, palco_migalhas


class TestPalcoMigalhas(unittest.TestCase):
    def test_derivar_estado_campanha(self) -> None:
        base = {
            "total_ativas": 4,
            "publicadas": 0,
            "agendadas": 0,
            "finalizadas": 0,
            "planejadas": 4,
            "ideias": 0,
            "nao_validadas": 0,
            "divergentes": 0,
            "arquivadas": 0,
        }
        # Janela futura sem publicadas -> planejada
        self.assertEqual(
            chamados_store._derivar_estado_campanha(
                {"dia": "2026-12-20", "prazo": "2026-12-31", "estado_post": ""},
                base,
                "2026-12-14",
            ),
            "planejada",
        )
        # Com pelo menos 1 publicada e resto pendente -> em_andamento
        self.assertEqual(
            chamados_store._derivar_estado_campanha(
                {"dia": "2026-12-11", "prazo": "2026-12-31", "estado_post": ""},
                {**base, "publicadas": 1, "planejadas": 3},
                "2026-12-14",
            ),
            "em_andamento",
        )
        # 100% publicadas -> concluida
        self.assertEqual(
            chamados_store._derivar_estado_campanha(
                {"dia": "2026-12-11", "prazo": "2026-12-31", "estado_post": ""},
                {**base, "publicadas": 4, "planejadas": 0},
                "2026-12-14",
            ),
            "concluida",
        )
        # Todas arquivadas -> arquivada
        self.assertEqual(
            chamados_store._derivar_estado_campanha(
                {"dia": "2026-12-11", "prazo": "2026-12-31", "estado_post": ""},
                {**base, "total_ativas": 0, "planejadas": 0, "arquivadas": 4},
                "2026-12-14",
            ),
            "arquivada",
        )

    def test_consultar_arte_no_acervo_em_pasta_temporaria(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            pasta = Path(tmp)
            (pasta / "27_goblin_saltando.png").write_bytes(b"PNG")
            (pasta / "14_bode_cranios.png").write_bytes(b"PNG")
            achados = palco_migalhas.consultar_arte_no_acervo("goblin", pasta_acervo=pasta)
            self.assertTrue(any(a.get("numero") == 27 for a in achados))

    def test_resumo_retrato_contem_segmentos(self) -> None:
        txt = palco_migalhas.resumo_retrato()
        self.assertIn("PALCO CAMPANHAS:", txt)
        self.assertIn("ACERVO ARTES:", txt)


if __name__ == "__main__":
    unittest.main()
