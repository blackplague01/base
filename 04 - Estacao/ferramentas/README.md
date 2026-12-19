# Códice de Ferramentas & Automações da Estação Raven

> **Catálogo gerado do disco (M11 — 2026-12-17, reconferido em 2026-12-18):** Inventário exato dos 11 itens ativos em `04 - Estacao/ferramentas/`. Ferramentas legadas/arquivadas foram movidas com SHA256 verificado para `04 - Estacao/05-arquivo-morto/ferramentas-2026-12-17/`.

---

## 🛠️ Inventário em Disco

| Ficheiro | Runtime / Tipo | Tamanho (bytes) | Última Modificação | Função / Dono |
| :--- | :--- | ---: | :--- | :--- |
| **`criar_senha.mjs`** | Node.js (ESM) | 889 | 2026-12-08 | Cria hash `scrypt` de senha para raiz FTP da Raven. |
| **`e2e_estacao.mjs`** | Node.js (ESM) | 19.080 | 2026-12-10 | Teste E2E unificado da Estação (`/muse`, Funnel, Hub). |
| **`espelho.log`** | Log texto | 12.418 | 2026-12-18 | Log operacional do `espelho_palacio.ps1` (rotação ativa > 1 MB, D4=2). |
| **`espelho_palacio.ps1`** | PowerShell | 4.608 | 2026-12-17 | Tarefa agendada `Raven - Espelho do Palacio` (espelho SSH + SHA256 no macbunto). |
| **`gaveta.log`** | Log texto | 1.873 | 2026-12-18 | Log operacional do `gaveta_puxar.ps1` (rotação ativa > 1 MB, D4=2). |
| **`gaveta_puxar.ps1`** | PowerShell | 7.159 | 2026-12-18 | Tarefa agendada `Raven - Gaveta` (puxa itens do macbunto a cada 15 min). |
| **`limpar_bundles_atendimento.ps1`** | PowerShell | 2.455 | 2026-12-11 | Limpa bundles hashed antigos do Atendimento mantendo gerações recentes. |
| **`ponte_post.py`** | Python 3 | 2.280 | 2026-12-10 | Publica JSON na Ponte local em UTF-8 sem perda de acentuação. |
| **`README.md`** | Markdown | 2.411 | 2026-12-18 | Este catálogo oficial de ferramentas em disco. |
| **`validar_forja.mjs`** | Node.js (ESM) | 10.165 | 2026-12-08 | Probe de validação da Forja (`/apps/api`, `_arquivos` e manifesto). |
| **`verificar_ciclo_mesa.py`** | Python 3 | 2.427 | 2026-12-09 | Leitura de ciclo da Mesa (gamificação + diálogo de chamados). |

---

## 🏛️ Diretrizes de Publicação Canônica

1. **Testes Verdes Obrigatórios:**
   - Consola: `npm test` e `npm run build` em `04 - Estacao/consola` com exit 0.
   - Hub / Ponte / Atendimento: suítes `unittest` / `test_*.py` em `04 - Estacao/visor/` verdes.
2. **Catálogo fiel ao disco (M11):**
   - Toda ferramenta nova ou removida deve manter `04 - Estacao/ferramentas/` sincronizado com este catálogo; itens aposentados vão para `04 - Estacao/05-arquivo-morto/`.
