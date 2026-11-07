# 📜 PLANO MESTRE: ARQUITETURA DE SLOTS FUNCIONAIS DATA-DRIVEN
> **Unificação entre Bone Forge e Town-Builder: Desacoplamento Absoluto entre Cascas 3D e Lógica Ontológica**  
> *Versão 1.0 — Universo Necro Void*

---

## 🎯 1. VISÃO GERAL & DIAGNÓSTICO DO PROBLEMA

### O Diagnóstico Atual (A Fragilidade da Amarração Rígida)
Atualmente, o motor do `town-builder` e o catálogo do `fbx-forge` possuem trechos no código onde a mecânica do jogo busca por **nomes de arquivos ou IDs de strings literais**, tais como:
* `AgentSystem.js`: Verifica se `obj === "stockpile" || obj === "infra_camara_despojos_era1_nv1"` para identificar depósitos.
* `AgentSystem.js`: Verifica se `predioRequerido === "butcher_table"` para liberar esfoladores.
* `JobBoard.js`: Busca hardcoded por `arvore_floresta_01`, `oak`, `pine`, etc.
* `AgentSystem.js`: Procura moradias por `c.objeto === "shack" || c.objeto === "cabana_pioneira_floresta"`.

**Consequência:** Se o modelador no Bone Forge alterar o nome de um `.glb`, duplicar um asset ou trocar a malha do depósito, o jogo quebra silenciosamente: o Arrastador para de recolher corpos, os colonos ficam desabrigados e as conquistas não disparam.

---

## 💡 2. O NOVO PARADIGMA: "PARA QUE SERVE" E "ONDE FICA"

Adotamos a **Arquitetura de Slots Funcionais**:
* O motor do jogo não pergunta *"Como você se chama?"*.
* O motor pergunta: *"Qual entidade no Ato atual ocupa o Slot de `deposito_despojos`?"*
* O **Bone Forge** gerencia a **Casca 3D** (arquivo GLB/FBX, escala, rotação, sockets).
* O **Manifesto Central** declara a **Função Ontológica** (capacidades, papel, ordem, cota).

```
   ┌────────────────────────────────────────────────────────┐
   │             BONE FORGE (Ateliê Visual)                 │
   │  Gerencia arquivos 3D, malhas, colisores e sockets.    │
   └───────────────────────────┬────────────────────────────┘
                               │ Pluga o GLB no Slot
                               ▼
   ┌────────────────────────────────────────────────────────┐
   │             MANIFESTO CENTRAL (O Contrato)              │
   │  Define: Slot ID, Ordem, Papel, Capacidades e Conquista │
   └───────────────────────────┬────────────────────────────┘
                               │ Consulta papéis ontológicos
                               ▼
   ┌────────────────────────────────────────────────────────┐
   │           TOWN-BUILDER (Motor de Simulação)            │
   │  Executa: Movimento, Talho, Moradia, Despojos, Sagas.  │
   └────────────────────────────────────────────────────────┘
```

---

## 📋 3. MATRIZ CANÔNICA DOS 23 SLOTS DO ATO 1

O Ato 1 possui exatamente **23 Slots Funcionais**:

| Slot ID | Ordem | Papel Ontológico (`role`) | Footprint | Parâmetros / Capacidades | Casca Padrão (GLB/FBX) | Conquista Vinculada |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- |
| `ATO1_NAT_01` | `NATUREZA` | `recurso_madeira` | 1×1 | Cargas: 5, Rendimento: Alto (3 🪵) | `arvore_floresta_01` | — |
| `ATO1_NAT_02` | `NATUREZA` | `recurso_madeira` | 1×1 | Cargas: 4, Rendimento: Alto (3 🪵) | `arvore_floresta_02` | — |
| `ATO1_NAT_03` | `NATUREZA` | `recurso_madeira` | 1×1 | Cargas: 3, Rendimento: Médio (2 🪵) | `arvore_floresta_04` | — |
| `ATO1_NAT_04` | `NATUREZA` | `recurso_madeira` | 1×1 | Cargas: 2, Rendimento: Rápido (2 🪵) | `arvore_floresta_06` | — |
| `ATO1_NAT_05` | `NATUREZA` | `recurso_madeira` | 1×1 | Cargas: 2, Rendimento: Baixo (1 🪵) | `arvore_floresta_08` | — |
| `ATO1_NAT_06` | `NATUREZA` | `recurso_madeira` | 1×1 | Cargas: 1, Rendimento: Toco/Seca (1 🪵) | `arvore_floresta_10` | — |
| `ATO1_INF_01` | `INFRA` | `moradia_basica` | 1×1 | Vagas: 3 colonos | `cabana_pioneira_floresta` | `arch_first_shelter` |
| `ATO1_INF_02` | `INFRA` | `moradia_expandida`| 2×2 | Vagas: 6 colonos | `casa_enxaimel_floresta` | `legion_expansion` |
| `ATO1_INF_03` | `INFRA` | `deposito_despojos`| 2×2 | Cap: 350 🪵, 200 🦴, 10 Corpos | `celeiro_graos_floresta` | `arch_stockpile_order` |
| `ATO1_INF_04` | `INFRA` | `refino_madeira` | 2×2 | Converte Toras em Tábuas (+15%) | `sawmill` | `reap_dark_steel` |
| `ATO1_INF_05` | `INFRA` | `sentinela_vigia` | 1×1 | Revela névoa raio 4, dissipa medo | `torre_vigia_floresta` | `void_first_bell` |
| `ATO1_INF_06` | `INFRA` | `perimetro_muralha`| 1×1 | Bloqueio de passagem, defesa +10 | `fence_gate` | `arch_fortress_rise` |
| `ATO1_ADR_01` | `ADERECOS` | `ponto_iluminacao` | 1×1 | Raio de Luz: 2 tiles, dissipa pavor | `post_lantern` | — |
| `ATO1_ADR_02` | `ADERECOS` | `ponto_descanso` | 1×1 | Recuperação de estamina de servos | `bench` | — |
| `ATO1_ADR_03` | `ADERECOS` | `marcador_ritual` | 1×1 | Buff passivo de moral (+5%) | `pumpkin_orange_jackolantern`| — |
| `ATO1_ADR_04` | `ADERECOS` | `obstrucao_mineral`| 1×1 | Obstáculo intransponível, deco | `rocks_deco` | — |
| `ATO1_ADR_05` | `ADERECOS` | `residuo_toco` | 1×1 | Carga residual: 1 madeira | `stump` | — |
| `ATO1_ADR_06` | `ADERECOS` | `flora_alivio` | 1×1 | Reduz Sede de Almas (-2%) | `flowers` | — |
| `ATO1_MAG_01` | `CONQUISTA` | `santuario_almas` | 2×2 | Marco de consagração e passagem | `sanctuary` | `arch_necropolis` |
| `ATO1_VIA_01` | `TERRENOS` | `piso_tabuas` | 1×1 | Bônus velocidade: +30% | `piso_tabuas_floresta` | — |
| `ATO1_VIA_02` | `TERRENOS` | `trilha_batida` | 1×1 | Bônus velocidade: +15% | `path_a` | — |
| `ATO1_LEG_01` | `LEGIAO` | `coletor_lenhador` | NPC | Coleta madeira, constrói abrigos | `tier1_cria_cadaverica` | `legion_initiate` |
| `ATO1_LEG_02` | `LEGIAO` | `arrastador_corpos`| NPC | Busca cadáveres caídos e estoca | `tier1_arrastador_mordecai` | `reap_first_corpse` |

---

## 🗂️ 4. ONDE DEVEMOS MEXER (ARQUIVOS & RESPONSABILIDADES)

### A. Manifesto & Catálogo (A Fonte da Verdade)
1. **`apps/fbx-forge/data/manifesto_necro_void.json`** e **`apps/town-builder/js/data/manifesto_necro_void.json`**:
   * Adicionar aos 23 itens do `ato_1` os campos padronizados:
     ```json
     "slot_id": "ATO1_INF_03",
     "papel": "deposito_despojos",
     "tags": ["armazenamento", "despojos", "materia"],
     "capacidade": { "madeira": 350, "carneOssos": 200, "cadaveres": 10 },
     "conquista_vinculada": "arch_stockpile_order"
     ```

2. **`apps/town-builder/js/core/VoidManifestService.js`**:
   * Implementar métodos de resolução ontológica:
     * `hasRole(objetoId, papel)` $\rightarrow$ booleano.
     * `isStorageFor(objetoId, tipoRecurso)` $\rightarrow$ booleano.
     * `isHousing(objetoId)` $\rightarrow$ retorna capacidade ou 0.
     * `getSlotsByAct(ato)` $\rightarrow$ lista de slots.

### B. Motor de Simulação (`town-builder`)
3. **`apps/town-builder/js/engine/AgentSystem.js`**:
   * **Substituir:** Comparações literais `obj === "stockpile" || obj === "infra_camara_despojos_era1_nv1"` por chamada unificada: `VoidManifestService.hasRole(obj, "deposito_despojos") || CATALOGO[obj]?.papel === "deposito_despojos"`.
   * **Substituir:** Cálculo de habitação hardcoded (`obj === "shack" || ...`) por `VoidManifestService.getHousingSlots(obj)`.
   * **Rotina do Arrastador:** Quando Mordecai entrega o corpo, entrega no local que possuir a tag `deposito_despojos`.
   * **Destravar Criaturas:** A verificação de `predioRequerido` agora checa se o mapa possui qualquer edifício com o papel requerido (ex: `papel === "talho"` para esfoladores).

4. **`apps/town-builder/js/engine/JobBoard.js`**:
   * Coleta de madeira agora verifica se o objeto tem o papel `recurso_madeira` no manifesto, em vez de validar uma lista fixa de 6 ou 10 strings.

5. **`apps/town-builder/js/engine/FBXModelManager.js`**:
   * O carregador de modelos instancia os assets mapeados pelos slots funcionais do manifesto do ato ativo.

### C. Bone Forge (`fbx-forge`)
6. **`apps/fbx-forge/js/ui/InspectorUI.js`**:
   * Exibir o campo editável **"Papel Ontológico"** (`role`), permitindo associar uma nova malha ao Slot Funcional sem tocar no código do jogo.
7. **`apps/fbx-forge/js/core/AssetCatalog.js`**:
   * Garantir que a integridade dos 23 slots seja respeitada na filtragem e na exportação do manifesto compilado.

---

## 🛠️ 5. ROTEIRO DE EXECUÇÃO EM 4 ETAPAS

```mermaid
flowchart TD
    E1["Etapa 1: Enriquecer o Manifesto com Slots & Papéis<br>(JSON nos dois repositórios)"] --> E2["Etapa 2: Expandir o VoidManifestService<br>(Criar métodos de consulta hasRole, isStorageFor)"]
    E2 --> E3["Etapa 3: Refatorar o AgentSystem & JobBoard<br>(Eliminar strings literais e validar via Papéis)"]
    E3 --> E4["Etapa 4: Testes Unitários & Sincronização<br>(10/10 PASS em town-builder e deploy Macbunto)"]
```

1. **Etapa 1:** Adicionar `slot_id`, `papel` e `capacidade` aos 23 assets do Ato 1 no `manifesto_necro_void.json`.
2. **Etapa 2:** Criar os métodos utilitários no `VoidManifestService.js` com fallbacks seguros para o catálogo legado.
3. **Etapa 3:** Refatorar `AgentSystem.js` (`calcularCapacidadeArmazenamento`, `calcularCapacidadeHabitacional`, rotina de despojos de Mordecai e liberação de criaturas).
4. **Etapa 4:** Rodar suíte de testes (`npm test` e `node --test tests/*.test.mjs`), compilar Vite e sincronizar com o Macbunto via SCP.

---

## 📋 6. PROMPT PARA ABERTURA DA PRÓXIMA CONVERSA

Copie e cole o texto abaixo ao iniciar a próxima sessão:

```text
Olá, Arquiteto do Vazio. Vamos executar o plano de migração para a Arquitetura de Slots Funcionais Data-Driven (desacoplamento entre cascas 3D e papéis ontológicos), conforme documentado em apps/town-builder/docs/PLANO_MIGRACAO_SLOTS_FUNCIONAIS_DATA_DRIVEN.md.

Nosso objetivo nesta sessão é executar as 4 Etapas:
1. Atualizar o manifesto_necro_void.json com os 23 Slots Funcionais e seus papéis (moradia, deposito_despojos, recurso_madeira, etc.).
2. Implementar as funções de consulta no VoidManifestService.js.
3. Eliminar as strings hardcoded do AgentSystem.js e JobBoard.js, tornando o fluxo de despojos, habitação e conquistas 100% data-driven.
4. Validar os testes unitários (10/10 PASS), compilar o fbx-forge e sincronizar com o Macbunto (porta 8080).

Por favor, confirme a leitura do plano e comece pela Etapa 1.
```
