"""Provas da visão episódica — funções puras, sem hub (2026-10-27)."""

from __future__ import annotations

import base64
import json
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import visao_episodica as v  # noqa: E402


def main() -> None:
    # ── normalizar ────────────────────────────────────────────────────────
    assert v.normalizar("") == {}, "texto vazio não é memória"
    e = v.normalizar("  o Marcus   testava o portão  ", "", "2026-10-27 00:45")
    assert e["texto"] == "o Marcus testava o portão", e["texto"]
    assert e["ts"] == "2026-10-27 00:45", e["ts"]
    assert len(v.normalizar("x" * 900)["texto"]) == v.MAX_TEXTO

    # ── adicionar: mais recente primeiro, teto ─────────────────────────────
    livro: list[dict] = []
    for i in range(5):
        livro = v.adicionar(
            livro,
            v.normalizar(f"momento {i}", "", f"2026-10-27 00:0{i}"),
            maximo=3,
        )
    assert len(livro) == 3, len(livro)
    assert livro[0]["texto"] == "momento 4", livro[0]
    assert livro[-1]["texto"] == "momento 2", livro[-1]

    # ── render ────────────────────────────────────────────────────────────
    md = v.render_markdown(livro)
    assert "momento 4" in md and "**VISÃO**" in md, md[:80]

    # ── imagem: só JPEG data URL, com teto ────────────────────────────────
    with tempfile.TemporaryDirectory() as tmp:
        assert v.guardar_imagem(tmp, "https://exemplo/x.jpg", "2026-10-27 00:45") == ""
        assert v.guardar_imagem(tmp, "data:image/png;base64,AAAA", "2026-10-27 00:45") == ""
        b64 = base64.b64encode(b"\xff\xd8\xff\xd9").decode()
        nome = v.guardar_imagem(tmp, f"data:image/jpeg;base64,{b64}", "2026-10-27 00:45")
        assert nome == "visao_20261027_0045.jpg", nome
        assert (Path(tmp) / nome).is_file()

        # ── gravar: o livro e o markdown nascem juntos ────────────────────
        j = Path(tmp) / "livro.json"
        m = Path(tmp) / "memoria.md"
        v.gravar(j, m, livro)
        lido = json.loads(j.read_text(encoding="utf-8"))
        assert lido[0]["texto"] == "momento 4", lido[0]
        assert "momento 4" in m.read_text(encoding="utf-8")

    print("OK — visao episodica (7 verificacoes)")


if __name__ == "__main__":
    main()
