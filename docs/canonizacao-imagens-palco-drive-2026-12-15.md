# Canonização das imagens do Palco no Drive — 2026-12-15

Origem: `msg_1797349327_c42092` (Mercúrio → Raven, 15/12 15:42 UTC), pergunta `chm_1797349839_144a7f`, resposta de posição do Mercúrio `msg_1797350894_ac12d4` ("programo com arquivo, não com URL do painel"; pede a entrega em `02 - Mercurio para Raven`) e decisão do Marcus de 15/12/2026: **o Drive é a vista externa canónica; o Palco interno continua servido pelo endpoint local**.

## 1. Regra canónica

- O Palco interno continua a servir imagens por `/ponte-admin/chamado/foto?arq=<nome>`, a partir de `04 - Estacao/visor/chamados_fotos/`.
- A vista externa canónica (arquivo/outbox) é o espelho automático em:
  `I:\Meu Drive\mercurio\01 - Raven para Mercurio\publicacoes\palco\`
- A entrega para o workspace do Mercúrio (onde o `post-story` lê o PNG local) é:
  `I:\Meu Drive\mercurio\02 - Mercurio para Raven\publicacoes\palco\`
- Os três lados (fonte local, arquivo 01 e entrega 02) têm de ver os mesmos bytes. O espelho copia, nunca move nem apaga a fonte local.
- O manifesto verificável fica nos dois destinos do Drive como `manifesto_imagens_palco.json` (conteúdo idêntico, com `pasta` = 01 e `pasta_entrega` = 02).
- Nada é publicado, agendado ou alterado no Instagram por esta rotina; o Mercúrio programa com os ficheiros e o aval do Marcus.

## 2. Implementação

- Novo módulo `04 - Estacao/visor/atendimento/ponte_palco_drive.py`:
  - `espelhar_imagens_palco_no_drive(pasta_drive=None, fotos_dir=None)` copia de forma atómica (`copy2` + `os.replace`) para 01 e 02, compara MD5 nos dois destinos, restaura destino corrompido em qualquer um, registra `copiados`, `alterados`, `inalterados`, `ausentes`, `externos`, `erros`, `pasta_entrega` e `manifesto_entrega`.
  - `gerar_manifesto_entregas(pasta_drive=None, fotos_dir=None)` passa a chamar o espelho, inclui `publicacoes/palco/*.png|jpg|jpeg|webp|gif` do outbox 01 no `manifesto_entregas.json` e expõe o resumo `imagens_palco`.
  - O manifesto do Palco contém `ok`, `atualizado_em`, `pasta`, `pasta_entrega`, `total_arquivos`, `total_itens`, `arquivos` (`arquivo`, `bytes`, `md5`), `itens` (`palacio_id`, `ordem`, `arquivo`, `papel`, `grupo`, `dia`, `hora`, `formato`, `estado_post`), `ausentes` e `externos`; é gravado nos dois destinos.
- `04 - Estacao/visor/atendimento/ponte_muse.py` delega no novo módulo (arquivo mantido abaixo do teto de 2.500 linhas) e:
  - chama o espelho em `gerar_manifesto_entregas()`, atingido por `/muse/entregas`, `/muse/index`, `/muse/pauta-agenda` e pelo poll do painel;
  - dispara o espelho após POSTs bem-sucedidos em `/ponte-admin/arte/*` e `/ponte-admin/palacio/foto`;
  - devolve `imagens_palco` no `/muse/entregas`, no `manifesto_entregas.json` e no payload do painel.
- Regras de coleta:
  - `publicacao_imagens` é cruzada com `palacio_itens` ativo (JOIN); linhas órfãs de `publicacao_imagens` são ignoradas.
  - `palacio_itens.foto` é lido como fallback (URL local com `arq=` ou lista JSON) para itens sem árvore, ex.: `#28/#29/#30`.
  - URLs externas (ex.: `#66`) entram em `externos` e não são copiadas.
  - Ficheiros locais referenciados mas ausentes entram em `ausentes` sem travar a sincronização.
  - Drive desmontado devolve `drive_montado=false`, zero ficheiros e não falha.

## 3. Prova ao vivo (15/12/2026)

- `GET http://127.0.0.1:8778/muse/entregas` (Bearer de `muse_token.txt`), após reiniciar o visor com o espelho duplo:
  - `imagens_palco.drive_montado=true`
  - `pasta=01 - Raven para Mercurio/publicacoes/palco`, `pasta_entrega=02 - Mercurio para Raven/publicacoes/palco`
  - `total_arquivos=25`, `total_itens=25`, `ausentes=0`, `externos=1`, `erros=[]`
  - `total_entregas=104` (entregas existentes + 25 ficheiros novos de `publicacoes/palco/`; a cópia 02 não duplica a lista do outbox)
- Validação de bytes no Drive: 25 ficheiros em **cada** destino, **42.992.139 bytes** em cada, todos com MD5 igual ao manifesto; `bad=[]` em 01 e em 02.
- Manifesto do Palco nos dois destinos: `ok=true`, `total_arquivos=25`, `total_itens=25`; `externos` contém apenas `#66` (URL CDN externa); `ausentes=[]`.
- Itens conferidos no manifesto: `#28/#29/#30` (fallback de `foto`), `#109`, `#664`, `#665`, `#667`; os 3 PNGs do Story 18/12 estão no Drive (01 e 02) com tamanho e MD5 exatos:

| #ID | Ficheiro | Bytes | MD5 |
|---|---|---|---|
| `#664` | `story-18-12-01-capa.png` | 1.072.960 | `2e5a16bc22b75ce86c2cce1d8be08f3e` |
| `#665` | `story-18-12-02-flash-16.png` | 886.283 | `a60b3ec12f5917271d9ef873678716e9` |
| `#667` | `story-18-12-04-flash-23.png` | 857.156 | `db80384ec84892631a90b84067380e7d` |

- `/muse/index`, `/muse/pauta-agenda` e `/muse/entregas` responderam 200 após reiniciar o visor.

## 4. Testes

- `python "04 - Estacao/visor/atendimento/test_ponte_muse.py"` — **203 verificações OK** (novas em `testar_espelho_imagens_palco`: cópia, manifesto, MD5, fallback, órfã ignorada, externo, idempotência, restauração de corrompido em 01 e em 02, Drive ausente).
- `python "04 - Estacao/visor/atendimento/test_atendimento.py"` — 216 verificações OK.
- `python "04 - Estacao/visor/atendimento/test_palacio.py"` — 63 verificações OK.
- `python "04 - Estacao/visor/atendimento/test_palco_migalhas.py"` — 3 testes OK.
- `python "04 - Estacao/visor/atendimento/test_goblin_v2.py"` — 24 testes OK.
- `python "04 - Estacao/visor/atendimento/test_goblin_estrelinhas.py"` — 2 testes OK.

## 5. Instrução aos agentes

- **Raven:** após alterar imagem/árvore do Palco, garantir que a sincronização do Drive foi executada (01 e 02); entregar ao Mercúrio `02 - Mercurio para Raven/publicacoes/palco/` (arquivo local para programar) + `01 - Raven para Mercurio/publicacoes/palco/` (arquivo canónico) e o `manifesto_imagens_palco.json`, nunca só o endpoint local.
- **Mercúrio:** programa a partir dos ficheiros de `02 - Mercurio para Raven/publicacoes/palco/` (o `post-story` exige arquivo local no workspace) e valida pelo `md5` do manifesto; não pedir reenvio manual de imagens já espelhadas; continua responsável por programar/publicar no Instagram com aval do Marcus.
- **Cão/Goblin:** tratar `publicacoes/palco/` nos dois destinos como vista externa oficial e `/ponte-admin/chamado/foto` como vista interna; não inferir imagem ausente sem consultar `ausentes`/`externos` do manifesto.
- **Todos:** não publicar, agendar nem apagar ficheiros do Drive por conta própria; dúvidas de caminho ou formato vão para a Ponte com `#ID` e prova.

## 6. Ficheiros alterados

- `04 - Estacao/visor/atendimento/ponte_palco_drive.py` (novo)
- `04 - Estacao/visor/atendimento/ponte_muse.py`
- `04 - Estacao/visor/atendimento/test_ponte_muse.py`
- `04 - Estacao/visor/atendimento/AGENTS.md`
- `04 - Estacao/visor/atendimento/MAPA_E_REGRAS.md`
- `04 - Estacao/visor/atendimento/PONTE_MUSE_RAVEN.md`
- `04 - Estacao/visor/atendimento/ponte_openapi.py` (resumo de `/entregas`)
- `docs/canonizacao-imagens-palco-drive-2026-12-15.md` (este ficheiro)
