"""Atendimento: CRM de clientes, timeline e agenda do estudio.

O pacote nao conhece HTTP nem o hub: quem serve as rotas e o `servidor.py`,
que chama a fachada JSON em `api.py`. O banco fica ao lado deste arquivo
(`atendimento.db`) e a unica dependencia e a biblioteca padrao.
"""

from __future__ import annotations

__version__ = "1.0.0"

__all__ = ["__version__"]
