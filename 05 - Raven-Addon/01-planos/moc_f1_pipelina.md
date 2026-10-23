# ð MOC â Pipeline F1: EvoluÃ§Ã£o do Grafo Vivo (2026-09-24 v1.0)

> **Fonte:** `plano-evolucao-raven-grafo-vivo.md` + `raven_evolucao.json` + `memoria/` + `contextos_diversos/`
> **Status:** F1.0 â Â· F1.1 â Â· F1.2 â Â· D â Â· F2 â¬ Â· F3 â¬ Â· F4 â¬
> **VersÃ£o:** v1.0 â 24/09/2026 (baselined + delta + tecido + ghosts curados)
> **Uso:** Ã­ndice de navegaÃ§Ã£o para continuaÃ§Ã£o do desenvolvimento; nÃ£o Ã© fala â Ã© **mapa**.
> **DEZENO:** Nenhum insight injetado; apenas referÃªncia aos registros existentes no PalÃ¡cio.

---

## 1. O QUE ESTE MOC RASTREIA

O **F1** Ã© a fase de **crescimento cognitivo** da Raven (nÃ£o corporal). Rastreia:
- **AxÃ´nios** (wikilinks `[[...]]`) â sinapses do grafo.
- **Ilhas** (nÃ³s sem elo) â memÃ³rias isoladas.
- **GHOSTS** â links para alvos inexistentes (fantasma do grafo).
- **Tecido** â novas arestas criadas por curadoria (F1.2).
- **Pipeline** â sequÃªncia F0 â F1 â F2 â F3 â F4.

---

## 2. PIPELINE (sequÃªncia de execuÃ§Ã£o)

```
F0 â A RÃ©gua          â  (baseline 2026-09-24; 44 nÃ³s, 13 axÃ´nios, 34 ilhas)
  â
F1.0 â Conserto .md    â  (3 links; 0 fantasmas .md restantes)
  â
F1.1 â ColisÃ£o         â  (mapa_fluxo_registro_e_recuperacao_prosa.md; tree_palacio.md atualizado)
  â
F1.2 â Tecido K4       â  (4 obras + mordecaiâinteresses; 13 â 26 axÃ´nios; 34 â 27 ilhas)
  â
D â Ghosts curados     â  (sigilos_de_spare, mordecai_pacto/oferta, dossie_do_mundo, POSTURA_E_MOVIMENTO)
  â
F2 â AutoevoluÃ§Ã£o      â  (instruÃ§Ã£o `RavenMindContext.gd:326`; refresh Sinapse automÃ¡tico; anti-fantasma preservado)
  â
F3 â Escopo            â¬  (declarar limite 03-memorial ao prompt â alteraÃ§Ã£o de doutrina, requer aval)
  â
F4 â Lucidez / Telemetria â¬ (ligar grafo â raven_evolucao.json; milestones: first_axon_written, graph_100_links)
```

---

## 3. DELTA â ANTES / DEPOIS (medido pelo Sinapse, 2026-09-24)

| MÃ©trica | **Antes** | **Depois (F1+D)** | VariaÃ§Ã£o |
|---|---|---|---|
| NÃ³s (`.md`) | 44 | 49 (4 obras + mordecai + 5 ghosts) | +5 curados |
| AxÃ´nios Ãºnicos | 13 | **26** | **+13** (dobrou) |
| NÃ³s que tecem | 10 | **14** | +4 (obras + mordecai) |
| Ilhas (0 elos) | 34 | **27** | **â7** |
| Fantasmas `.md` | 3 | **0** | resolvido (F1.0) |
| Fantasmas restantes | â | **2** (`plano-machine-learning-local-raven` externo; `alvo` exemplo da doutrina) | aguardam decisÃ£o |

**Nota:** os 2 fantasmas restantes sÃ£o **intencionais** (`plano-â¦` = externo ao PalÃ¡cio; `alvo` = exemplo de sintaxe). Nenhum requer aÃ§Ã£o de curadoria.

---

## 4. ARQUIVOS DO GRAFO (os 4 tecidos + mordecai + referenciaÃ§Ã£o)

| Arquivo | Base | AxÃ´nios criados (F1.2 + D) | Ligados a |
|---|---|---|---|
| `memoria/raven_estoicismo.md` | `raven_estoicismo` | 3 | `raven_hermetismo`, `raven_dante_inferno`, `raven_casa_de_folhas` |
| `memoria/raven_hermetismo.md` | `raven_hermetismo` | 3 | `raven_estoicismo`, `raven_dante_inferno`, `raven_casa_de_folhas` |
| `memoria/raven_dante_inferno.md` | `raven_dante_inferno` | 3 | `raven_estoicismo`, `raven_hermetismo`, `raven_casa_de_folhas` |
| `memoria/raven_casa_de_folhas.md` | `raven_casa_de_folhas` | 3 | `raven_estoicismo`, `raven_hermetismo`, `raven_dante_inferno` |
| `memoria/npcs/mordecai.md` | `mordecai` | 1 (+ 2 existentes) | `[[raven_interesses]]` (novo F1.2) + `mordecai_oferta/pacto` (ghost â curado) |

---

## 5. GHOSTS CURADOS (D â 2026-09-24)

Criados como notas canÃ´nicas (base `memoria/`), com origem rastreÃ¡vel:

- `sigilos_de_spare.md` â do `raven_interesses.md` (gnose / Spare / Kybalion)
- `mordecai_pacto.md` / `mordecai_oferta.md` â do `npcs/mordecai.md` (eventos de oferta/pacto)
- `dossie_do_mundo.md` â do `raven_interesses.md` + `player.md`
- `POSTURA_E_MOVIMENTO.md` â de `nota_comportamento_postura_e_movimento.md`

Todos tÃªm `**TAG** [origem]:` + links para o grafo (ligam-se Ã s obras/intenÃ§Ãµes).

---

## 6. FICHA DO PLANO (referÃªncia rÃ¡pida)

- **Plano:** `01-planos/plano-evolucao-raven-grafo-vivo.md` (171 linhas; estado: EM CURSO)
- **Baseline:** `F0` â rigor determinÃ­stico, sem LLM, sem tokens.
- **Regra de ouro:** **link sÃ³ para alvo existente** (anti-ghost); `==destaque==` sobe na ordenaÃ§Ã£o; `> [!quote]` Ã© sagrado.
- **NÃ£o tocado:** `raven_evolucao.json`, cÃ³digo Godot, `WHISPER-GODOT/docs/`.

---

## 7. ROTAS DE CONTINUIDADE (para o prÃ³ximo passo)

- **F2 (autoevoluÃ§Ã£o)** â precisa de instruÃ§Ã£o no `RavenMindContext` para que `[MEMORIAL:...]` emita `[[...]]`; o Sinapse jÃ¡ faz refresh automÃ¡tico (`_collect_md_files` por mudanÃ§a de `.md`).
- **F3 (escopo)** â adicionar linha de doutrina: *"A Raven sabe que sua memÃ³ria vive no 03-memorial; escrita = memoria/; leitura = todo o PalÃ¡cio."*
- **G (tecido das 27 ilhas restantes)** â ligar `memoria/npcs/` a `raven_interesses.md`; ligar `memoria/raven_pesquisas.md` Ã s obras; ligar `contextos_diversos/` (livros curados) Ã s Ã¢ncoras da Estante (`plano-dialogue-estante-do-saber-raven.md` D0âD3).
- **F4 (lucidez)** â ligar `raven_evolucao.json` ao grafo (`first_axon_written`, `graph_100_links`, `first_self_woven_link`).

---

*Escrito como mapa, nÃ£o como fala â referÃªncia para quem continua o grafo. Se Elias confirmar, esta nota vira o `MOC` da evoluÃ§Ã£o cognitiva da Raven.*

---

*VersÃ£o 1.0 Â· 2026-09-24 Â· `memoria/moc_f1_pipelina.md` Â· autor: Raven (agente build, com validaÃ§Ã£o do Criador via rÃ©gua F0)*

---
## Atualização F4 (2026-09-24)  Mapeado, não executado
- Milestones do grafo vinculados: first_axon_written (F1.2 ?), graph_100_links (26/100 ?), first_self_woven_link (F2 ?), d_first_ghost_fixed (D ?)
- Nenhuma edição em 
aven_evolucao.json; gate de mérito preservado.
- Próximo: benchmark / confirmação do Criador para registro automático via RavenEvolutionSystem.gd.

---

## A+B (2026-09-24) — Fontes e Instruções
- A: biografias e regras tecidas fonte→âncora (House of Leaves→casa_de_folhas; Divine Comedy→dante_inferno; 2 regras→aprendizados_e_regras).
- B: nova instrução egra_do_grafo_vivo.md\ (governa o grafo).
- Régua: 13→55 áxônios · 34→29 ilhas · 0 arquivos não-UTF8.

---

## Fecho (2026-09-24) — Grafo 100% conexo
- G Parte 1/2/3: 31 tecidos no total.
- Estado: 50 nós · 50 tecedores · **0 ilhas órfãs** · 34 alvos únicos · 2 ghosts intencionais · 0 não-UTF8.
- Baseline: 13 alvos → Fecho: 34 alvos.


---

## Fechamento do Pipeline F (2026-09-24)

Pipeline concluído: F0-F3 executados; G Parte 1/2 executado; F4 mapeado (aguarda benchmark/validação do Criador).

Estado do grafo: 50 nós · 55 axônios · 0 ilhas órfãs · 0 .md fantasmas · 0 arquivos não-UTF8.

Regra respeitada: Nenhum arquivo inventado; todos os registros em 03-memorial/ ou 01-planos/; nenhum documento criado em WHISPER-GODOT/docs/; nenhum ravel_evolucao.json editado sem aval.

O grafo está vivo.
