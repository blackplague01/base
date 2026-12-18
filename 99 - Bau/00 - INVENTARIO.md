# 99 — O BAÚ

> **Para que serve:** a terceira camada da destilação — o **arquivo frio que só aponta**
> (`00 - Memoria Nuvem/03_DESTILAGEM_NUCLEO.md`). Aqui desce o que **não tem uso comprovado**
> ou cuja **importância não sabemos**. ==Nada aqui é apagado; nada aqui é evocado.==
>
> **Regras:**
> 1. Cada lote numa pasta própria: `<origem>-AAAA-MM-DD/`.
> 2. Cada item regista **de onde veio**, **porquê desceu** e **a prova** (referências, último toque).
> 3. Para ressuscitar um item: devolvê-lo à origem e riscar a linha aqui.
> 4. Apagar de vez só com o aval de Marcus.

---

## Lote 1 — `raiz-2026-12-18/` (a raiz do vault)

Critério medido: `git grep` sobre os ficheiros versionados (0 referências = órfão) + último commit.

| Item | Origem | Porquê desceu | Prova |
|---|---|---|---|
| `status_server_macbunto.js` (32 KB) | `/` | servidor «raven-mao» do Macbunto (:8080, gaveta, forja de apps) — cópia solta na raiz | 0 referências · último commit `0378863` (2026-11-06) · versões já arquivadas em `04 - Estacao/05-arquivo-morto/ferramentas-2026-12-17/` (`status_server.js` e `macbunto/status_server.js`) |
| `instalar_servicos_vrc.sh` | `/` | instalador único de VNC/noVNC/Samba no Macbunto — já executado ou nunca usado; não se sabe | 0 referências · entrou só no commit-espelho `3929813` (2026-12-12) |
| `verify_player_collider.mjs` | `/` | sonda Puppeteer descartável do FBX Forge (`192.168.15.42:8080`) | 0 referências · commit-espelho `3929813` |
| `vite.config.ts` | `/` | **ficheiro vazio (0 bytes)**; os Vite reais vivem em `04 - Estacao/consola/` | as referências encontradas são aos configs da consola, não a este |
| `.playwright-mcp/` (534 logs) | `/` | logs de consola das sondas Playwright de 26–27/10 | já ignorado no `.gitignore` (regenerável) · 0 uso desde outubro |

**Realocado (não desceu ao baú):** `PLANO_INTEGRADOR.md` (relatório da Ronda Timer, 17/12) → `docs/`,
onde vivem os relatórios e chamados da estação.

**Ficou na raiz (uso provado):** `00 - Mapa.md` · `00 - PEDIDOS.md` · `00 - Plano Master (QDSAA).md`
(referenciados pelo agente e pelo mapa) · `abrir_estacao.bat` (porta da estação; alvo
`04 - Estacao/visor/acender_raven.bat` existe) · `opencode.json` (MCP `sala` → `04 - Estacao/arcade/mcp.mjs`
existe) · `.gitignore` · `.gdignore`.

> [!NOTE]
> O repositório tinha um `.git/index.lock` órfão (17/12 19:12, sem processo git vivo) — removido
> com o aval de Marcus (2026-12-18). Os quatro ficheiros versionados estão no index como
> **renomeações** (`R`), preservando o histórico.

---

## Lote 2 — `pastas-raiz-2026-12-18/` (triagem das pastas da raiz)

Critério medido: cruzamento por `git grep` em todo o vault (excluindo `99 - Bau/` e `scratch/`) + data de último toque + contratos vivos de código/arquitetura.

| Subpasta no Baú | Origem | O que desceu | Prova |
|---|---|---|---|
| `scripts/` (pasta inteira) | `/scripts/` | `test_menus_soberanos.mjs` (07/11) + `vrma_mixamo/` (6 ficheiros `.anim`/`.py`/`.vrma` de 27/10) | **0 referências** em todo o vault; a pasta `/scripts/` deixou de existir na raiz |
| `tools/converter_gltfloader.mjs` | `/tools/` | script auxiliar isolado de 03/11 (2,8 KB) | **0 referências** · ficaram em `/tools/` apenas `fatiador_biomas.mjs` e `README.md` (documentado e ativo para `apps/town-builder/`) |
| `img/capturas/` | `/img/capturas/` | 4 capturas sem extensão (`9225`, `9229`, `9230`, `9260` de 14/10; três idênticas de 7,5 KB) | **0 referências** (`plano-limites-e-organizacao-2026-10-23.md` já as apontava como artefactos descartáveis); as 8 `Pasted image 2026092723*.png` **ficaram** em `/img/` porque são citadas em `auditoria-unificacao-estudio-espelho-nova 2.md` |
| `auditorias/` (6 notas) | `/auditorias/` | `audit-2026-09-07-companion-correcoes.md`, `audit-2026-09-08-chat-companion-ui-isolamento.md`, `audit-2026-09-20-quarto-markers-reconhecimento-raven.md`, `audit-2026-09-28-bake-rig-movimento-e-animacoes.md`, `audit-master-2026-09-07.md`, `levantamento_completo_assets_e_cenas.md` | **0 referências** · ficaram em `/auditorias/` apenas `audit-2026-09-23-ponte.md` (link ativo em `ponte-raven-como-arrancar.md` e planos) e `prints-2026-12/` (17 prints recentes de 09–11/12 do Atendimento) |
| `scratch-antigos/` (53 itens, ~87 MB) | `/scratch/` | todos os scripts, screenshots, JSONs, `textures/` e o tarball `bundle_fbx-forge.tar.gz` (**83,4 MB**) anteriores a **2026-11-18** (`__pycache__` apagado) | **0 referências** fora de `scratch/`; ficaram em `/scratch/` os **73 itens recentes** (21/11 a 16/12), incluindo `gerar_compilado_goblin.py` e `test_resposta_local.mjs` (referenciados por `PONTE_MUSE_RAVEN.md` e `respostaLocal.ts`) |

**Pastas da raiz preservadas intactas (uso vivo comprovado):**
- `publicacoes/` — lida diretamente por `04 - Estacao/visor/atendimento/ponte_openapi.py`, `MAPA_E_REGRAS.md` e `PONTE_MUSE_RAVEN.md`.
- `apps/` — catálogo ativo de micro-aplicações (`catalogo.json` + 7 apps).
- `docs/` — mesa de chamados e relatórios operacionais de dezembro (29 notas + `PLANO_INTEGRADOR.md`).
- `material a ser curado/` — fila de entrada regida por `INDEX.md` (43 itens brutos aguardando triagem explícita com Marcus: `Goblin LoRA/`, `edital-garuva/`, GDDs, flyers, artes de dezembro e 2 `.vrm` antigos de outubro).

---

## Lote 3 — `legados/` e `palacio-2026-12-18/` (Higiene estrutural do Palácio `01 - Raven/`)

Critério medido: grafo vivo `_ler_grafo_fresco()` (`visor_leitores.py`) + cruzamento determinístico sobre `git ls-files` + ordem direta de Marcus para `legado_blackplague`.

| Destino no Baú | Origem | O que desceu | Prova |
|---|---|---|---|
| `legados/legado_blackplague/` (120 `.md`, ~493 KB) | `01 - Raven/memoria/legado_blackplague/` | `INDICE_LEGADO.md`, `instagram/` (113 `.md`: posts, lotes, MOCs de abril/2026) e `producao_visual/` (6 MOCs) | Ordem de Marcus («é legado, vai para o baú pasta legados»); ocupava **120 dos 284 nós (42%)** do grafo vivo `#/palacio`. A nota-guia `legado_vault_blackplague_roteiro.md` ficou em `memoria/` porque é citada por `memoria/agentes/mercurio.md` |
| `palacio-2026-12-18/memorial-tecnico-encontro-a-dois-estudio-2026-10-02.md` | `01 - Raven/` | memorial técnico avulso de 02/10 (20 KB) no topo do Palácio | **0 referências** em todo o vault (`in=0, out=0`) |
| `palacio-2026-12-18/memoria/` (5 notas) | `01 - Raven/memoria/` | `roteiro_teste_modelos_omniroute.md`, `raven_estudio_reforma_sessao.md`, `raven_registro_eco_voz.md`, `malice_desgarrados_analise.md`, `raven_fase_b_correcao_persona.md` | **0 referências** de código ou wikilink (apareciam apenas na listagem passiva de `tree_palacio.md`). *Preservadas em `memoria/` após verificação:* `raven_visao_episodica.md` (lida por `visao_episodica.py`) e `raven_fase0_pendencias_em_fases.md` (lida pela skill `auditor-palacio`) |

**Realocações e blindagem executadas junto com o Lote 3:**
- **4 planos retirados do Palácio:** `01 - Raven/planos/*` (`mapa-consola-estados-mudancas-propostas-2026-12-17.md`, `mapa-layout-consola-auditoria-2026-12-17.md`, `plano-modularizacao-api-py-2026-12-15.md`, `projeto-consola-casa-unificada-2026-12-17.md`) → `04 - Estacao/01-planos/Estacao/` (pasta `01 - Raven/planos/` removida).
- **Backup de evolução arrumado:** `01 - Raven/raven_evolucao.bak.json` → `01 - Raven/backups/raven_evolucao-2026-12-17.bak.json`.
- **Leitor do grafo blindado (`04 - Estacao/visor/visor_leitores.py`):** `DIRS_FORA` passou a incluir `"planos"`, `"backups"` e `"entrada"`.
- **Prova medida:** o grafo vivo de `#/palacio` caiu de **284 para 150 nós puros** (431 arestas) e `test_evolucao.py` passou **90/90 verificações**.

---

## Lote 4 — `palacio-logs-2026-12-18/` (Crónicas frias extraídas na destilação dos 5 monólitos)

Critério medido: separação em 3 camadas conforme `00 - Memoria Nuvem/03_DESTILAGEM_NUCLEO.md` e `tree_palacio.md` §5.1 (*"logs não são conhecimento — arquivam-se quando a história já não ensina"*). Backups integrais + hashes SHA-256 pré e pós-destilação gravados em `01 - Raven/backups/destilacao-2026-12-18/`.

| Ficheiro no Baú | Origem em `01 - Raven/memoria/` | Redução no Módulo Vivo | O que ficou vivo vs. o que desceu |
|---|---|---|---|
| `raven_aprendizados_historico_completo.md` | `raven_aprendizados_e_regras.md` | **88 600 B → 9 357 B (-89,4%)** | **Vivo:** Núcleo Comportamental (8 leis), Doutrinas Técnicas e Índice das Lições 1–34 no topo. **Baú:** logs brutos de setembro do transplante do addon. |
| `raven_consola_estado_registos_outubro_2026.md` | `raven_consola_estado.md` | **80 265 B → 12 312 B (-84,7%)** | **Vivo:** constituição da Estação, 4 rotas, 3 módulos, canais, arranque e pontos frágeis (`§1–§5`) + síntese de marcos. **Baú:** diário de build de outubro (`§6–§7g`, 69,9 KB). |
| `raven_erros_e_bugs_forense_completo.md` | `raven_erros_e_bugs.md` | **77 355 B → 9 996 B (-87,1%)** | **Vivo:** todas as **42 cicatrizes `* **erros_e_bugs**`** destiladas em 1 linha cada (`licoes_erros = 42` intacto no Hub). **Baú:** laudos forenses extensos de 77,4 KB. |
| `raven_diario_setembro_outubro_2026.md` | `raven_diario.md` | **70 294 B → 11 942 B (-83,0%)** | **Vivo:** pulso recente de Novembro e Dezembro de 2026 + todos os 14 axónios. **Baú:** crónicas de Setembro e Outubro (`26/09` a `15/10`). |
| `raven_scripts_e_desenvolvimento_historico_2026_09_10.md` | `raven_scripts_e_desenvolvimento.md` | **57 784 B → 4 939 B (-91,5%)** | **Vivo:** doutrinas permanentes de engenharia, UTF-8, medição 3D e canais. **Baú:** saga pré-VRM de `14–15/10` (`raven_face.glb`, `FacePractice`, `V3 Titanium`) e pendências superadas. |

**Total medido nos 5 monólitos:** **374 298 B → 48 546 B (-87,0%)** · Telemetria Hub: `150 nós · 438 ligações · 42 lições_erros` · `test_evolucao.py`: **90/90 OK**.

---

## Lote 5 — `curado-2026-12-18/` (Triagem de `material a ser curado/`)

Decisão direta de Marcus (2026-12-18):
- **Para o Baú (`99 - Bau/curado-2026-12-18/`):**
  - `garuva/` — `edital-garuva/` (5 arq), `horario_e_localdaprova_garuva.pdf`, `lista_homologado_garuva.pdf`.
  - `raven_02.vrm` (20 MB), `raven_v01.vrm` (15 MB) — corpos VRM antigos de outubro.
  - `raven_pesquisas.md` — backup de emergência de `29/09` (restauração já concluída).
  - 3 GDDs soltos: `game_design_document_v2_0_a_caixa_de_f_sforos_de_zos.md`, `game_design_document_v2_0_simetria_do_insight.md`, `gdd_survival_horror_isom_trico_mobile_three_js_vite.md`.
- **Realocados para o dono certo:**
  - `03 - Estudo-ACT/editais-itapoa/` — 9 arquivos do edital de Itapoá / ACT (`edital-n-039`, gabaritos, provas e resultado parcial).
  - `02 - ArtOfBlackPlague/criacoes/material-curado-2026-12/` — 20 arquivos (artes, lâminas de dezembro, `conta-artofblackplague.json` e flyers de outubro).
  - `06 - GameLab-Itapoa/guia_estrategico_de_projeto_cultural.md`.
- **Permaneceram em `material a ser curado/`:** `Goblin LoRA/` (29 arq), `INDEX.md`, `Comprovante de Abertura.pdf` (privado) e `HEMARCUS.pdf` (privado).
