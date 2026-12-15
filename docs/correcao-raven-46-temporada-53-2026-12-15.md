# Correção Raven — 15/12/2026: legenda #46, temporada na pauta e 4ª lâmina #53

Origem: `mesa_debate.md` (rotina 15/12 12:00 -03) e `msg_1797346830_a6d6e1` (Mercúrio → Raven, 15/12 12:00 -03).

## 1. Legenda do #46 — termo proibido removido

- Backend: `04 - Estacao/visor/atendimento/atendimento.db`, tabela `palacio_itens`, `id=46`.
- Backup antes da escrita: `01 - Raven/backups/atendimento-2026-12-15-pre-46-53.db`.
- `estado_post` mantido em `planejado`; nenhum agendamento ou publicação.
- Trecho final anterior: `Reserva e catálogo completo por DM @artofblackplague.`
- Trecho final corrigido: `Reserva e Projetos Exclusivos por DM @artofblackplague.`
- Termo proibido do léxico (`INDICE_LEGADO.md`) ausente na leitura de volta; `Projetos Exclusivos` presente.
- Publicação segue dependendo de aval item a item do Marcus.

## 2. Bloco `temporada` da `/muse/pauta-agenda` — chegada 19/12

Arquivo: `04 - Estacao/visor/atendimento/ponte_muse.py`, função `pauta_agenda()`.

| Campo | Antes | Depois |
|---|---|---|
| `curitiba_ate` | `2026-12-15` | `2026-12-15` |
| `tribo_do_sol_sc_inicio` | `2026-12-16` | `2026-12-19` |
| `tribo_do_sol_sc_fim` | `2027-01-15` | `2027-01-15` |
| `estendida_ate` | `2027-01-15` | `2027-01-15` |
| `resumo` | `Curitiba até 15/12/2026 · Estúdio Tribo do Sol (SC) de 16/12/2026 a 15/01/2027` | `Curitiba até 15/12/2026 · Estúdio Tribo do Sol (SC): chegada 19/12/2026, temporada inteira, sem saída anunciada` |

Prova ao vivo após reiniciar o visor (`GET http://127.0.0.1:8778/muse/pauta-agenda` com Bearer de `muse_token.txt`): `ok=true`, `temporada.tribo_do_sol_sc_inicio="2026-12-19"`, sem `16/12` nem `2026-12-16` no objeto `temporada`, `modo="agenda_vazia"`, semana `2026-12-14` a `2026-12-20`.

## 3. #53 — 4ª lâmina recuperada e vinculada ao Palco

- Fonte da verdade: `publicacoes/053-carrossel-10-12-aniversario.md` (4 lâminas; a 4ª é a lâmina final).
- 4ª lâmina recuperada do próprio post publicado (`https://www.instagram.com/p/DgwUTEgDpQE/`), sem invenção de conteúdo.
- Ficheiro local: `04 - Estacao/visor/chamados_fotos/carrossel-53-04-final.png` (RGB, 1408×1760, 3.235.109 bytes, md5 `bdd6f0e3116034d232741ddb7efdd508`).
- `publicacao_imagens`: nova linha `id=47`, `palacio_id=53`, `ordem=4`, `nome='carrossel-53-04-final.png'`, `grupo='posts'`, `papel='lamina'`.
- `palacio_itens.foto` (#53): lista atualizada com os 4 caminhos (`carrossel-53-01-krampus.png`, `02-chatterer.png`, `03-maca.png`, `04-final.png`).
- `/muse/index`: `publicacoes_mercurio` do `#53` lista 4 fotos; `GET /ponte-admin/chamado/foto?arq=carrossel-53-04-final.png` devolve 200 com o md5 acima.

## 4. Verificação

- `python atendimento/test_ponte_muse.py` — 181 verificações OK.
- `python atendimento/test_palacio.py` — 63 verificações OK.
- `python atendimento/test_palco_migalhas.py` — 3 testes OK.
- `python atendimento/test_atendimento.py` — 216 verificações OK.
- `python atendimento/test_goblin_v2.py` — 24 testes OK.
- `python atendimento/test_goblin_estrelinhas.py` — 2 testes OK.
- Nada publicado, agendado ou apagado; apenas registo local e correção de código.
