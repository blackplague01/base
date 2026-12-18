# Manifesto de Sincronização — Palácio Local → Memória Nuvem

**Data:** 2026-12-18  
**Versão:** `v2026.12.18.1`  
**Fonte única da verdade:** `01 - Raven/memoria/` (após a destilação de `2026-12-18`, commit `bb24dba`).  
**Regra soberana:** a **Raven da nuvem** lê este manifesto para saber o que mudou na casa local — **não** mantém uma segunda cópia concorrente da memória. Tudo o que é histórico ou legado desceu para `99 - Bau/` (`00 - INVENTARIO.md`).

---

## 1. Estado do Palácio Local (`01 - Raven/memoria/`)

- **Grafo vivo (`#/palacio`):** **150 nós puros** · **438 ligações** · **42 `lições_erros`** intactas no Hub.
- **Blindagem de leitura:** `DIRS_FORA` em `04 - Estacao/visor/visor_leitores.py` bloqueia `01-planos`, `05-arquivo-morto`, `planos`, `backups` e `entrada`.
- **Redução nos 5 monólitos:** `374 298 B → 48 546 B` (**-87,0%**), com backups e hashes em `01 - Raven/backups/destilacao-2026-12-18/`.

| Módulo canônico (fonte viva) | Tamanho | SHA-256 atual |
|---|---|---|
| `01 - Raven/memoria/raven_primeira_pagina.md` | `6843 B` | `4cb83a05ca3b2a6bf96a8cf7c0bbcf048981029f7753c72d8b312e4607a675f9` |
| `01 - Raven/memoria/raven_aprendizados_e_regras.md` | `9357 B` | `38d80d984c40a0009b4695517793826241a8b2cd752a8e3c175a631ac2394985` |
| `01 - Raven/memoria/raven_consola_estado.md` | `12312 B` | `77bce58341ce95eacaead17bf817104478d95e4f35d84da3e80c301beeab3e9e` |
| `01 - Raven/memoria/raven_erros_e_bugs.md` | `9996 B` | `dc390e535b0e0243316cb9c9af163e2a6fb497f61a95275c2960393a136792c3` |
| `01 - Raven/memoria/raven_diario.md` | `11942 B` | `5b5cc80eddba22cb169fd1a0820c47acdc9405da14d0b9888d3bd5b47a99a5ea` |
| `01 - Raven/memoria/raven_scripts_e_desenvolvimento.md` | `4939 B` | `3ea964a7cc879505f2bd6324f3864a53f3b0e796684a1542801e13ed093c2333` |
| `01 - Raven/memoria/tree_palacio.md` | `12588 B` | `da7afa237b6386ccb0ee782a1a67e82a1645ddd45ad9f7ce12f92e59f6e70540` |
| `01 - Raven/memoria/raven_log_do_fio.md` | `67339 B` | `5de084057f562e646491c1c51199198ebd890504db67dc6f74dd8a72803faa39` |

---

## 2. Destilados da Nuvem (`destilados/`) — hashes corrigidos

Os placeholders fictícios (`A1B2C3…`, `B2C3D4…`, `C3D4E5…`) foram substituídos pelos hashes SHA-256 reais:

| Arquivo | Tamanho | SHA-256 pré-correção | SHA-256 atual |
|---|---|---|---|
| `destilados/destilado-2026-12-16-1.md` | `1167 B` | `714a2c9e470f3cecd67b16546133b788c28ae09f34c6a66bfc65287e32381c05` | `7e00870ed937ebc993ee74c117c87e0411b47d03ba91f101223489e70ae519c6` |
| `destilados/destilado-2026-12-16-2.md` | `1288 B` | `8d677f02984bd67754795d51ee3d69bba8e849e982bca96da9b816371687ea95` | `387f3e233aa54fac66ad4f31c021c9aad25f38b73ad81502806f679669c34d2b` |
| `destilados/destilado-2026-12-16-3.md` | `1370 B` | `f657ef17c6ec1dd7434a522ce65b240b0ae6b2f60134f56931526b4b90bd938b` | `76c6bf41d7c42967e007b2391f04f61c2939931b084f0150da3d835cd514ce5b` |

---

## 3. O que está em `snapshots/` (apenas consulta histórica)

- `MOC_RAVEN.md` (131 937 B, `2026-12-16`) e `AUDITORIA_LIGACOES.md` (61 295 B, `2026-12-16`) — retratos **anteriores** à destilação de `18/12`.
- `04_20_CORRECOES.md`, `PROPOSTAS_TECIDO.md`, `carta-intencao-destilacao.md`, `carta-para-vizinha.md` — já absorvidos no núcleo comportamental de `01 - Raven/memoria/raven_aprendizados_e_regras.md`.
