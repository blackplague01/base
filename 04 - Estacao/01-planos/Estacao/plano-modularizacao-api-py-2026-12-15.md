# Plano — Modularização de `api.py` (Quebra do Monólito de 5.276 Linhas)

> **Quando:** 2026-12-15 · **Solicitado por:** Marcus · **Autora:** Raven  
> **Alvo principal:** [04 - Estacao/visor/atendimento/api.py](file:///C:/Users/marcu/Raven/04%20-%20Estacao/visor/atendimento/api.py) (`5.276` linhas — **2,1×** o teto anti-monólito de `2.500` linhas)  
> **Documentos relacionados:** [arquitetura-pulso-migalha-goblin-2026-12-15.md](file:///C:/Users/marcu/Raven/docs/arquitetura-pulso-migalha-goblin-2026-12-15.md) · [04 - Estacao/00 - ESTADO.md](file:///C:/Users/marcu/Raven/04%20-%20Estacao/00%20-%20ESTADO.md)

---

## 1. Diagnóstico Medido (Estado em 2026-12-15)

A fachada `api.py` cresceu acumulando dois domínios distintos no mesmo arquivo:

1. **Núcleo Atendimento / Studio (`~1.300` linhas):** `L1–L1249` e `L5201–L5276` (`mapa`, `hub_health`, `status`, `clientes*`, `agenda*`, `sessao_*`, `mensagem`, `palacio_*`, `publicacoes*`, `preferencias*`).
2. **Subsistema Goblin / Auditor (`~3.980` linhas):** `L1250–L5200` (pulso 30s, retrato em 14 segmentos, frenesi, leases, consulta prévia determinística, sino `@Agentes`, lacunas, malha, bancada, patches e execução Ollama/cloud).

### Mapa exato de quem importa `api.py`

Sondagem direta em `04 - Estacao/visor/` confirmou **apenas 3 importadores**:

| Importador | Forma de importação | O que consome |
|---|---|---|
| [servidor.py](file:///C:/Users/marcu/Raven/04%20-%20Estacao/visor/servidor.py#L59) | `from atendimento import api as atendimento_api` | `49` funções públicas + `__version__` (nenhum símbolo privado `_`) |
| [ponte_crm.py](file:///C:/Users/marcu/Raven/04%20-%20Estacao/visor/atendimento/ponte_crm.py#L12) | `from . import api` | `6` funções públicas (`cliente_add`, `cliente_interacao`, `cliente_update`, `clientes`, `palacio_add`, `palacio_update`) |
| [test_atendimento.py](file:///C:/Users/marcu/Raven/04%20-%20Estacao/visor/atendimento/test_atendimento.py#L21-L23) | `from atendimento import api` / `from . import api` | `20` símbolos públicos **+ `21` privados/constantes/locks** usados diretamente ou via monkeypatch |

### Armadilha crítica de compatibilidade (descoberta na auditoria)

`test_atendimento.py` acessa e/ou sobrescreve em tempo de teste os seguintes símbolos internos em `api`:

- **Caminhos:** `_INVOCACOES_PATH`, `_PULSO_PATH`, `AUDITOR_ULTIMO_PATH`, `PREFERENCIAS_PATH`
- **Estado/Locks em memória:** `_PULSO`, `_PULSO_LOCK`, `_AUDITOR_JOBS`, `_AUDITOR_LOCK`
- **Helpers internos:** `_auditor_atualizar`, `_detetar_mencoes`, `_devolver_leases_expirados`, `_dono_trabalhando`, `_frenesi_chave_episodio`, `_frenesi_limiar`, `_guardar_invocacoes_store`, `_inibicao_viva`, `_ler_invocacoes_store`, `_migalha_pendencias`, `_pendencias_dono`, `_registar_devolucoes`, `_resposta_chamados_dono`, `_tipo_chamado`, `_validar_chamado`

> [!WARNING]
> **Risco de mutação silenciosa nos testes:** se um módulo extraído (`goblin_sino.py` ou `goblin_pulso.py`) usar sua própria cópia de `_INVOCACOES_PATH` / `_PULSO_PATH` sem receber o caminho/estado injetado (ou sem atualizar os monkeypatches do teste), `test_atendimento.py` sobrescreverá `api._PULSO_PATH` enquanto o código novo gravará no arquivo real em disco!

---

## 2. Arquitetura Alvo (6 Módulos Coesos, Todos < 1.350 Linhas)

```mermaid
flowchart TD
    SERV["servidor.py (rotas HTTP)"] --> API["api.py (fachada ~1.300 L)"]
    PCRM["ponte_crm.py"] --> API
    TESTS["test_atendimento.py"] --> API

    API --> PULSO["goblin_pulso.py (~1.250 L)"]
    API --> CONS["goblin_consulta.py (~1.050 L)"]
    API --> EXEC["goblin_execucao.py (~600 L)"]
    API --> SINO["goblin_sino.py (~550 L)"]
    API --> OFIC["goblin_oficina.py (~650 L)"]

    EXEC --> CONS
    EXEC --> PULSO
    EXEC --> SINO
    EXEC --> OFIC
    PULSO --> SINO

    PULSO --> BASE["Base existente: db, palacio, publicacoes, clientes, chamados_store, goblin_v2, goblin_vigilia, palco_migalhas"]
    CONS --> BASE
    SINO --> BASE
    OFIC --> BASE
    EXEC --> OLL["goblin_ollama.py + goblin/WIDGET_NUCLEO.md"]
```

**Regra anti-ciclo inviolável:** nenhum `goblin_*.py` pode importar `api`. O grafo flui estritamente de cima para baixo (`servidor.py -> api.py -> goblin_* -> módulos base`).

### Tabela de fatiamento exato (por faixas atuais de `api.py`)

| Arquivo alvo | Faixas atuais de `api.py` | Símbolos principais | Tam. alvo |
|---|---|---|---:|
| **`api.py`** *(fachada mantida)* | `L1–L1249`, `L5201–L5276` + re-exports | `mapa`, `hub_health`, `status`, `clientes*`, `agenda*`, `_calcular_emergencias`, `sessao_*`, `mensagem`, `palacio_*`, `publicacoes*`, `preferencias*` + re-export de todos os `auditor_*` e aliases de teste | ~1.300 |
| **`goblin_sino.py`** *(novo)* | `L3649–L3876`, `L3927–L3941`, `L4806–L5077` | `_INVOCACOES_PATH`, `_RE_MENCAO`, `_ler/_guardar_invocacoes_store`, `_tipo_chamado`, `_validar_chamado`, `_registar_validacao`, `_detetar_mencoes`, `_sino_varrer_origens`, `auditor_invocacoes`, `auditor_mencao_registar`, `auditor_invocacao_marcar`, `auditor_invocacao_pegar`, `auditor_invocacao_progresso`, `auditor_aprovacao_registar` | ~550 |
| **`goblin_oficina.py`** *(novo)* | `L3877–L3926`, `L4328–L4364`, `L4493–L4805`, `L5078–L5200` | `_PATCHES_PATH`, `_LACUNAS_PATH`, `_MALHA_PATH`, `_ler/_guardar_patches_store`, `_regras_aprendidas`, `_acrescentar_lacuna`, `_registar_correcao_estruturada`, `auditor_lacunas*`, `auditor_ciclos`, `auditor_malhas`, `auditor_bancada`, `auditor_patches`, `auditor_patch_*` | ~650 |
| **`goblin_consulta.py`** *(novo)* | `L1877–L2924` | `_pendencias_dono`, `_resposta_chamados_dono`, `_migalha_pendencias`, `_pulso_resposta_emergencia`, `_ultima_pergunta_texto`, `_foto_resposta`, `_pulso_consulta_previa` *(refatorada em handlers por intenção)* | ~900 |
| **`goblin_pulso.py`** *(novo)* | `L1265–L1876`, `L3095–L3648`, `L4409–L4492` | `_PULSO_LOCK`, `_PULSO`, `_PULSO_PATH`, `_PULSO_SEGMENTOS`, `_devolver_leases_expirados`, `_dono_trabalhando`, `_libertar_inibidas`, `_frenesi_*`, `_pulso_bater`, `_pulso_segmentos`, `_pulso_retrato`, `_auditor_retrato` *(345 L)*, `auditor_pulso`, `auditor_tarefa_tocaia` | ~1.250 |
| **`goblin_execucao.py`** *(novo)* + **`goblin/WIDGET_NUCLEO.md`** | `L1250–L1264`, `L2925–L3094`, `L3942–L4408` | `_AUDITOR_JOBS`, `_AUDITOR_LOCK`, `AUDITOR_TIMEOUT_S`, `_FALLBACK_CLOUD`, `_WIDGET_BLOCOS`, `_widget_contexto`, `_auditor_atualizar`, `_auditor_correr`, `_cercar_boca`, `_classificar_erro`, `auditor_perguntar`, `auditor_estado`, `auditor_modelos`, `auditor_modelo_salvar` | ~580 |

---

## 3. Estratégia de Estado & Testes (Zero Quebra Silenciosa)

Para resolver a armadilha dos monkeypatches em `test_atendimento.py` sem gambiarra:

1. **Caminhos configuráveis no módulo dono + função de contexto ou parâmetro opcional:**
   - Ex.: `goblin_sino.py` define `INVOCACOES_PATH` (default para `invocacoes_goblin.json`), e funções públicas/internas aceitam `store_path: Path | None = None`.
   - Onde `test_atendimento.py` faz `api._INVOCACOES_PATH = ...` ou `api._PULSO_PATH = ...`: atualizar o teste no mesmo passe para apontar diretamente para `goblin_sino.INVOCACOES_PATH` / `goblin_pulso.PULSO_PATH` (ou centralizar num objeto `EstadoRuntime` compartilhado), **removendo o risco de dois ponteiros divergentes**.
2. **Singletons de lock e dicts mutáveis (`_PULSO`, `_PULSO_LOCK`, `_AUDITOR_JOBS`, `_AUDITOR_LOCK`):**
   - Vivem no módulo dono (`goblin_pulso.py` e `goblin_execucao.py`) e são **re-exportados por referência** em `api.py`. Como `dict` e `threading.Lock` são objetos mutáveis, `api._PULSO is goblin_pulso._PULSO` continua verdadeiro enquanto o teste não reatribuir o nome — e se reatribuir, atualizamos o import do teste no mesmo passe.
3. **Refatoração interna de `_pulso_consulta_previa` (`L2280–L2924`, 645 linhas):**
   - Quebrar a função monolítica em despachantes coesos dentro de `goblin_consulta.py` (ex.: `_responder_saudacao_ou_forma`, `_responder_aula_e_regras`, `_responder_palco_e_artes`, `_responder_pendencias_e_donos`), mantendo exatamente a ordem de precedência documentada em [arquitetura-pulso-migalha-goblin-2026-12-15.md](file:///C:/Users/marcu/Raven/docs/arquitetura-pulso-migalha-goblin-2026-12-15.md) (§3).
4. **Extração de `_auditor_retrato` (`L3303–L3648`, 345 linhas):**
   - Quebrar em montadores de blocos dentro de `goblin_pulso.py` (`_bloco_publicacoes`, `_bloco_agenda_e_tarefas`, `_bloco_financeiro_e_atividades`), mantendo a saída textual bit-a-bit compatível com `_PULSO_SEGMENTOS`.

---

## 4. Plano de Execução em 4 Passes Incrementais

> **Protocolo por passe:** 1) extrair o bloco, 2) re-exportar em `api.py`, 3) alinhar eventuais monkeypatches em `test_atendimento.py`, 4) rodar o **Portão de Saída** antes de abrir o próximo passe. Nunca acumular dois passes sem bateria verde.

### Passe 1 — `goblin_sino.py` + `goblin_oficina.py` *(menor acoplamento)*
- **Escopo:** mover gestão de `invocacoes_goblin.json`, menções `@Agentes` e aprovações para `goblin_sino.py`; mover `patches_goblin.json`, `lacunas_goblin.json`, `MALHA-DE-CONTEUDOS.md`, `auditor_bancada` e `auditor_ciclos` para `goblin_oficina.py`.
- **Atenção:** garantir que `_registar_validacao` / `_sino_varrer_origens` continuem disponíveis para `goblin_pulso.py` sem voltar a importar `api`.
- **Redução esperada em `api.py`:** `~1.200` linhas (`5.276 → ~4.070`).

### Passe 2 — `goblin_consulta.py` *(corte da consulta prévia determinística)*
- **Escopo:** mover `L1877–L2924` para `goblin_consulta.py`, recebendo `(mensagem, retrato, seg, regras)` explicitamente do chamador (eliminando leituras implícitas de estado global onde possível).
- **Refatoração:** fatiar `_pulso_consulta_previa` em subfunções temáticas mantendo estritamente a precedência atual (`texto_final → saudação/atendimento → sim/não → Aula 1/método → Palco/Dia → pendências`).
- **Redução esperada em `api.py`:** `~1.050` linhas (`~4.070 → ~3.020`).

### Passe 3 — `goblin_pulso.py` *(retrato, 14 segmentos, frenesi e leases)*
- **Escopo:** mover `_PULSO`, `_PULSO_SEGMENTOS`, leases/inibições, `_frenesi_varrer`, `_pulso_bater`, `_auditor_retrato`, `auditor_pulso` e `auditor_tarefa_tocaia`.
- **Atenção:** conectar `_sino_varrer_origens` vindo de `goblin_sino.py`; alinhar monkeypatches de `_PULSO_PATH` em `test_atendimento.py`.
- **Redução esperada em `api.py`:** `~1.150` linhas (`~3.020 → ~1.870` — já abaixo do teto de `2.500`).

### Passe 4 — `goblin_execucao.py` + `goblin/WIDGET_NUCLEO.md` *(motor LLM & fechamento)*
- **Escopo:** extrair a string gigante `_WIDGET_NUCLEO` (`L4017`) para `04 - Estacao/visor/atendimento/goblin/WIDGET_NUCLEO.md` (carregada em runtime com fallback seguro) e mover `_auditor_correr`, `auditor_perguntar`, `auditor_estado`, `auditor_modelos*` e `_cercar_boca` para `goblin_execucao.py`.
- **Resultado final em `api.py`:** **~`1.250–1.300` linhas** (fachada limpa apenas com Atendimento CRUD + re-exports).

---

## 5. Portão de Saída (Critério de Aceite por Passe e Final)

Ao final de **cada passe**, todos os comandos abaixo devem terminar com código `0` e **zero falhas/skips**:

```powershell
# 1. Sintaxe e compilação limpa de todos os módulos do Atendimento
C:\Python314\python.exe -m py_compile "04 - Estacao\visor\servidor.py" (Get-ChildItem "04 - Estacao\visor\atendimento\*.py").FullName

# 2. Todas as 7 suítes Python do Atendimento / Goblin (usando cwd correto)
Push-Location "C:\Users\marcu\Raven\04 - Estacao\visor\atendimento"
C:\Python314\python.exe -m unittest discover -s . -p "test_*.py" -v
Pop-Location
```

**Critérios adicionais de conclusão do Passe 4:**
- Nenhuma função ou variável pública consumida por `servidor.py` (`49` símbolos) ou `ponte_crm.py` (`6` símbolos) pode desaparecer de `api.py`.
- `api.py` e todos os novos `goblin_*.py` abaixo de **`1.500` linhas** (margem folgada sobre o teto de `2.500`).
- Smoke HTTP ao vivo após reinício controlado do Hub via `gerir_visor.ps1`:
  - `GET http://127.0.0.1:8770/health` → `200 ok`
  - `GET http://127.0.0.1:8770/api/atendimento/auditor/pulso` → `200`, `ok: true`, 14 segmentos intactos
  - `GET http://127.0.0.1:8770/api/atendimento/agenda?fonte=palacio` → `200`

---

## 6. Fila Posterior de Desmonolitização (Já Medida Hoje)

Após fechar `api.py`, os próximos arquivos fora do teto (`2.500`) ou no limite (`> 2.000`) registrados em `2026-12-15` são:

1. [04 - Estacao/consola/src/index.css](file:///C:/Users/marcu/Raven/04%20-%20Estacao/consola/src/index.css) — **`16.514` linhas** (CSS modularizado por página/feature)
2. [04 - Estacao/visor/servidor.py](file:///C:/Users/marcu/Raven/04%20-%20Estacao/visor/servidor.py) — **`6.003` linhas** (extrair handlers HTTP do Atendimento/Goblin/Admin)
3. [04 - Estacao/consola/src/paginas/PoseStudio.tsx](file:///C:/Users/marcu/Raven/04%20-%20Estacao/consola/src/paginas/PoseStudio.tsx) — **`4.464` linhas**
4. [04 - Estacao/consola/atendimento/src/features/hoje/PalacioHojeCard.tsx](file:///C:/Users/marcu/Raven/04%20-%20Estacao/consola/atendimento/src/features/hoje/PalacioHojeCard.tsx) — **`3.098` linhas**
5. **Alerta preventivo (`< 2.500`, congelar crescimento):** [ponte_muse.py](file:///C:/Users/marcu/Raven/04%20-%20Estacao/visor/atendimento/ponte_muse.py) (**`2.498`** — a `2` linhas do teto), [visor_raven.ts](file:///C:/Users/marcu/Raven/.opencode/plugin/visor_raven.ts) (**`2.199`**), [CentralForja.tsx](file:///C:/Users/marcu/Raven/04%20-%20Estacao/consola/src/paginas/CentralForja.tsx) (**`2.196`**), [Admin.tsx](file:///C:/Users/marcu/Raven/04%20-%20Estacao/consola/src/paginas/Admin.tsx) (**`2.190`**), [ponte_artes.py](file:///C:/Users/marcu/Raven/04%20-%20Estacao/visor/atendimento/ponte_artes.py) (**`2.007`**).
