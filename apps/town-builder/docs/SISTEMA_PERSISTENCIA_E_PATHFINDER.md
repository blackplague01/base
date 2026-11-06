# 📜 ARQUITETURA DE PERSISTÊNCIA & NAVEGAÇÃO INTELIGENTE (VOID_OS v5.0)

> **Módulo:** `js/core/VoidStorage.js` & `js/engine/PathfinderSystem.js`  
> **Status:** Consagrado e Homologado  
> **Dependências Externas:** Dexie.js (v3.2.4 minificado em `vendor/dexie.min.js`)  
> **Padrão de Execução:** Vanilla JS puro (ES6 Modules)

---

## 🏛️ 1. O Motor Assíncrono de Persistência (VoidStorage)

O `VoidStorage` é a autoridade máxima e central de I/O da aplicação, operando com **Triplo Nível de Fallback**:

```mermaid
flowchart LR
    A[Chamada de Save / Load] --> B{Dexie / IndexedDB Disponível?}
    B -- Sim --> C[Grava no IndexedDB 'void_os_town_builder_db']
    C --> D[Espelha no localStorage síncrono]
    C --> E[Atualiza In-Memory Map]
    B -- Não --> D
    D --> E
```

### Stores Canônicos no IndexedDB:
1. **`meta (&id)`:** Registro atômico `slot_0` contendo:
   - `tomoAtual`: Progresso dos Tomos Sagrados.
   - `estoque`: Recursos líquidos disponíveis.
   - `acumulado`: Produção bruta vitalícia (avaliação de Bits).
   - `gasto`: Recursos consumidos na forja e rituais.
   - `bitsAtivos`: Array de IDs de marcos desbloqueados.
   - `telemetria`: Ledger com últimas 25 transações, tensões e entregas.
   - `criaturas`: Lista de servos vivos com suas coordenadas `(x, y)`, `homeX`, `homeY`, `carga` e `estado`.
2. **`grid (&id)`:** Matriz $24 \times 24$ sob a chave `grid_active`.
3. **`conquistas (&id)`:** Registro `global_conquistas` (mantido vivo mesmo ao reiniciar uma partida).
4. **`settings (&key)`:** Preferências do usuário e flags de áudio.

---

## ⏱️ 2. Extinção do Save Storm (Debounce de 800ms)

* **O Problema Antigo:** Cada uma das 16 criaturas gerava serializações síncronas contínuas em disco a cada entrega de madeira ou carne.
* **A Solução:** `salvarEstadoJogo(estado, imediato)` acumula mutações em memória RAM. Apenas despacha para disco após **800ms de calmaria**.
* **Gravação de Emergência:** Ao fechar a aba (`beforeunload`), `forcarSalvarEstadoImediato()` cancela o debounce e força uma gravação atômica antes do descarte do processo.

---

## 🧬 3. Continuidade Mental & Anti-Stuck

* **Retenção de Carga:** Servos que são salvos transportando matéria mantêm o campo `carga`. Na reidratação, o estado é setado como `"retornando"`, direcionando para a Home/Depósito em vez de perder o recurso.
* **Anti-Stuck:** Se coordenadas forem nulas `(0, 0)`, valores `NaN` ou colidirem com o exterior do mapa, a entidade é teleportada para o raio seguro ao redor do Santuário.

---

## 🧭 4. O Sistema de Navegação A* (PathfinderSystem)

Substitui a interpolação vetorial cega em linha reta por um sistema heurístico inteligente em grade isométrica 2:1.

### Pesos de Custo e Soberania das Estradas:
| Tipo de Célula | Custo de Travessia | Comportamento da Legião |
| :--- | :--- | :--- |
| **Estradas / Pontes** (`cobblestone`, `dirt`, `wood_bridge`, `gate`) | **`1.0`** | **O Caminho Sagrado:** Atraem o fluxo de movimentação das criaturas. |
| **Terreno Selvagem** (`dark_grass`, clareiras) | **`4.0`** | Caminhável, porém evitado sempre que houver uma estrada pavimentada próxima. |
| **Desnível de Terreno** | **`+2.5`** por nível | Penalidade proporcional à elevação sem escada/rampa. |
| **Obstáculos Sólidos** (Paliçadas, muralhas, árvores intactas, casas) | **`Infinito`** | Bloqueado: A* calcula rota contornando a estrutura. |

### Aproximação de Perímetro:
Quando o alvo é um recurso sólido (ex: um carvalho centenário ou celeiro), o método `encontrarVizinhoMaisAcessivel()` calcula automaticamente a célula adjacente caminhável mais próxima para servir de destino.

### Higienização de Memória (Anti-Leak):
- Teto rígido de **150 rotas em cache**.
- Expiração por TTL de 4 segundos.
- Purga automática descartando entradas expiradas e 30% das mais antigas (política LRU).
- Invalidação global instantânea (`invalidarCache()`) sempre que uma nova estrutura é erguida ou demolida.
