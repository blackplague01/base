# 00 — Índice de Backups (`01 - Raven/backups/`)

> **Para que serve:** rede de segurança local antes de migrações de banco, alterações estruturais ou destilações do Palácio.
> **Grafo vivo:** esta pasta está em `DIRS_FORA` no `visor_leitores.py` — **não é evocada** pela Raven nem aparece em `#/palacio`.

## Conteúdo atual

| Item | Data | O que protege |
|---|---|---|
| `destilacao-2026-12-18/` (12 arq) | 2026-12-18 | Cópias originais `.bak` e hashes SHA-256 pré/pós da destilação da Primeira Página, `raven_log_do_fio.md`, `tree_palacio.md` e dos 5 monólitos (`-87%`). |
| `raven_evolucao-2026-12-17.bak.json` | 2026-12-17 | Cópia de segurança de `01 - Raven/raven_evolucao.json` movida do topo do Palácio. |
| `00-ESTADO-2026-12-16-pre-nuvem.md` · `raven_arvore_...pre-bastiao.md` · `raven_mao_...pre-bastiao.md` | 2026-12-16 | Estado anterior à integração da Memória Nuvem e do Bastião. |
| `destilado-2026-12-16-1..3.md.bak` | 2026-12-16 | Cópias originais dos 3 destilados da Nuvem antes da correção dos hashes. |
| `atendimento-2026-12-*.db` (11 bancos) | 2026-12-09 a 15 | Snapshots SQLite do Atendimento antes de cada migração/enriquecimento (`f4`, `bode14`, `regra53`, `46-53`, `dmbackfill`, `fusao29`, etc.). |
| `atendimento-2026-10-19/` · `chamados_fotos_20261215/` | Out / Dez | Backups pontuais de migração e fotos de chamados. |

## Como restaurar
1. **Memória (`.md`):** copiar o `.bak` correspondente de volta para `01 - Raven/memoria/` e conferir o hash em `SHA256SUMS-*.txt`.
2. **Banco (`atendimento.db`):** parar o Hub/Atendimento antes de substituir o `.db` para evitar escrita dupla.
