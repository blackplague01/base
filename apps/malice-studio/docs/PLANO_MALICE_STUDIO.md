# 🩸 MALICE STUDIO — Plano Mestre, Contrato de Dados e Arquitetura Sidecar

> **App:** `c:\Users\marcu\Raven\apps\malice-studio` · **Porta dedicada:** `:5177` (`vite --host 0.0.0.0 --port 5177`)  
> **Alvo Godot 4.7:** `C:\Users\marcu\Documents\malice\` (leitura/escrita direta via Bridge local, **zero duplicação de assets**)  
> **Coordenação:** Raven (Arquiteta-Chefe) & Marcus (Criador) · **Data:** `2026-12-02`  
> **Motivo arquitetural:** O arquivo `scenes/enemies/npc_enemy_workshop.gd` dentro do projeto Godot atingiu **2.790 linhas** (acima do teto anti-monólito de 2.500 linhas). Extrair a administração para este sidecar mantém o projeto Godot enxuto e permite evoluir o editor 3D, a narrativa e o **Campaign Director + Campo Paramétrico** de forma independente.

---

## 1. Grafo de Execução (DAG com Portões de Pendências & Correções)

```mermaid
flowchart TD
  N1["Nó 1: Auditoria Forense (malice-auditor)"] --> N2["Nó 2: Plano, Contratos e Docs (Raven)"]
  N2 --> N3["Nó 3: Fundação Vite + Bridge Local + Parser .tres (builder)"]
  N3 --> N4A["Nó 4A: Palco 3D Three.js + Modelos .glb + Animações (builder)"]
  N3 --> N4B["Nó 4B: Calibrador .tres + Editor de Grafos Narrativos .json (builder)"]
  N3 --> N4C["Nó 4C: Campaign Director + Simulador Campo Paramétrico (builder)"]
  N4A --> N5["Nó 5: QA, Testes Roundtrip e Pendências (qa-verifier)"]
  N4B --> N5
  N4C --> N5
  N5 -->|Correções| N3
  N5 -->|Verde| N6["Nó 6: Registro apps/catalogo.json e Entrega (Raven)"]
```

---

## 2. Governança de Subagentes (Reutilizável entre Sessões)

| Subagente | Papel | Permissões | Responsabilidade Estrita |
| :--- | :--- | :--- | :--- |
| **`Raven` (Coordenadora)** | Arquiteta-Chefe | Orquestração & Docs | Mantém visão de sistema, aprova contratos, dispara nós do grafo, audita entregas e atualiza pendências. |
| **`malice-auditor`** | Raio-X Forense | Somente leitura | Mapeia `C:\Users\marcu\Documents\malice\` (`.tres`, `.json`, `.glb`, `.gd`) e sidecars de referência sem poluir o contexto da coordenação. |
| **`malice-studio-builder`** | Engenharia / Forja | Escrita em `apps/malice-studio/` | Constrói módulos Vanilla JS ES6 + Three.js + Vite Bridge. Respeita o **Véu entre Mundos** (Canvas = 3D, DOM = UI), zero omissões, zero memory leaks, arquivos < 600 linhas. |
| **`malice-qa-verifier`** | Portão de Qualidade | Testes & Auditoria | Executa testes automatizados de roundtrip `.tres` (em cópia), validação de rotas/segurança da bridge, build Vite e devolve matriz objetiva de **Pendências & Correções**. |

---

## 3. Contratos de Dados (Fonte de Verdade: `C:\Users\marcu\Documents\malice\`)

### 3.1 Segurança da Bridge Local (`vite.config.js` + `bridge/maliceBridge.js`)
- **Raiz autorizada:** `MALICE_ROOT = C:\Users\marcu\Documents\malice` (configurável por variável de ambiente `MALICE_PROJECT_DIR`).
- **Bloqueio de path traversal:** todo caminho relativo é resolvido via `path.resolve(MALICE_ROOT, rel)` e rejeitado (`403`) se não começar com `MALICE_ROOT`.
- **Escrita restrita à pasta `data/`:** `PUT` / `POST` só são permitidos dentro de `data/enemies/`, `data/npcs/`, `data/narrative/` e `data/campaign/`. O sidecar **nunca** escreve em `scripts/` ou `scenes/`.
- **Backup automático antes de sobrescrever:** gravação atômica (`.tmp` → rename) mantendo o cabeçalho exato do Godot.

### 3.2 Endpoints REST da Bridge Local
| Método | Rota | Função |
| :--- | :--- | :--- |
| `GET` | `/api/malice/status` | Verifica se `C:\Users\marcu\Documents\malice` está acessível e devolve contadores (`enemies`, `npcs`, `narratives`, `items`, `campaigns`). |
| `GET` | `/api/malice/actors` | Lista todos os `.tres` de `data/enemies/` e `data/npcs/` já parseados + caminho do `.glb` associado. |
| `GET` | `/api/malice/resource?path=data/...` | Lê e parseia um `.tres` específico devolvendo `{ raw, header, extResources, fields, scriptClass }`. |
| `PUT` | `/api/malice/resource` | Atualiza campos de um `.tres` preservando `[gd_resource]`, `uid`, `[ext_resource]` e propriedades intocadas (patch cirúrgico). |
| `POST` | `/api/malice/resource/create` | Cria novo `.tres` de inimigo ou NPC a partir de arquétipo base em `data/enemies/` ou `data/npcs/`. |
| `GET` | `/api/malice/items` | Lista os 13 `.tres` de `data/items/` para seleção de `trade_offered_item` / `trade_requested_item`. |
| `GET` | `/api/malice/narratives` | Lista todos os `.json` de `data/narrative/`. |
| `GET` / `PUT` | `/api/malice/narrative` | Lê ou salva um grafo narrativo `.json` (`MaliceNarrativeEngine` schema). |
| `GET` / `PUT` | `/api/malice/campaign` | Lê ou salva `data/campaign/campaign_director.json` (cria `data/campaign/` se ainda não existir). |
| `GET` | `/malice-assets/*` | Stream de leitura direta de `C:\Users\marcu\Documents\malice\assets\*` (`.glb`, `.fbx`, `.png`, `.json`) com MIME correto e `CORS *`. |

### 3.3 Contrato `.tres` (`EnemyData` & `DesgarradoData`)
- **Preservação absoluta de cabeçalho:** `[gd_resource type="Resource" script_class="..." ... format=3]` e todas as linhas `[ext_resource ...]` (incluindo `uid://` se presentes) permanecem intactas.
- **Tipos Godot suportados pelo serializador:**
  - `StringName`: `&"valor"` (`enemy_id`, `npc_id`)
  - `String`: `"valor"` (`enemy_name`, `display_name`, `speaker_name`, `narrative_flow_path`)
  - `int`: inteiro (`archetype`, `variant`, `visual_archetype`)
  - `float`: decimal com `.0` quando inteiro (`max_hp = 60.0`, `speed = 3.2`)
  - `bool`: `true` / `false` (`is_invulnerable`, `is_talkable`, `is_merchant`)
  - `Array[String]`: `["idle", "walk", "death"]` (`allowed_animations`, `dialogue_lines`)
  - `ExtResource`: `ExtResource("id")` (para `trade_offered_item` / `trade_requested_item`)

### 3.4 Mapeamento Oficial de Modelos 3D (`.glb`)
| Arquétipo / Ator | Caminho em `Documents\malice\` |
| :--- | :--- |
| `enemy_sombrio` | `assets/characters/sombrio.glb` |
| `enemy_emboscador` | `assets/characters/emboscador.glb` |
| `visual_archetype = 1` (Errante) | `assets/characters/desgarrado_errante.glb` |
| `visual_archetype = 2` (Coletor) | `assets/characters/desgarrado_coletor.glb` |
| `visual_archetype = 3` (Acuado) | `assets/characters/desgarrado_acuado.glb` |
| `visual_archetype = 4` (Story NPC — Homem / Torre) | `assets/characters/desgarrado_coletor.glb` |

### 3.5 Contrato do Grafo Narrativo (`data/narrative/*.json`)
Compatível 100% com `MaliceNarrativeEngine` (`scripts/systems/narrative_engine.gd`):
- `id`, `speakerName`, `narrativeFlow: { startNode, entryPoints[], nodes{} }`
- `entryPoints[]`: `{ node, requiresFlags[], forbidsFlags[] }` (avaliados de cima para baixo)
- `nodes[id]`: `{ type: "dialogue"|"choice"|"outcome"|"action", speakerName?, title?, text, nextNode?, actions?, options? }`
- Validador embutido: detecta `startNode` quebrado, `entryPoints` inválidos, `choice` sem opções, `nextNode` inexistente e nós órfãos inalcançáveis.

### 3.6 Contrato do Campaign Director & Campo Paramétrico (`data/campaign/campaign_director.json`)
Novo contrato JSON unificado para administração de campanha emergente no **Malice** (consumível diretamente por GDScript no Godot 4.7):
```json
{
  "schemaVersion": "1.0.0",
  "project": "malice",
  "storyFlagsCatalog": [
    "mote_ativo",
    "falou_homem_torre",
    "investigando_torre",
    "trocou_pessoa_torre_agua",
    "encontrou_pessoa_torre",
    "confianca_homem_torre",
    "homem_migrou_setor_2"
  ],
  "parametricField": {
    "paranoia": 0.35,
    "escassez": 0.5,
    "estranheza": 0.25,
    "pressao_acustica": 0.4,
    "profundidade_poco": 1
  },
  "sectors": [
    { "id": "local_00_refugio", "nome": "Local 00 — Refúgio", "scene": "res://scenes/interiores/casa_refugio_interior.tscn" },
    { "id": "setor_01_cidade", "nome": "Setor 01 — Cidade Urbana", "scene": "res://scenes/setores/setor_01_cidade.tscn" },
    { "id": "setor_02_distrito", "nome": "Setor 02 — Distrito", "scene": "res://scenes/setores/setor_02_distrito.tscn" }
  ],
  "events": [
    {
      "id": "evt_vigilia_torre",
      "titulo": "Vigília na Torre d'Água",
      "sector": "setor_01_cidade",
      "weight": 1.0,
      "ephemeral": true,
      "conditions": {
        "requiresFlags": ["mote_ativo"],
        "forbidsFlags": ["homem_migrou_setor_2"],
        "minParanoia": 0.0,
        "maxParanoia": 1.0,
        "minEstranheza": 0.0,
        "minProfundidade": 0
      },
      "actors": ["homem_que_nao_dorme", "pessoa_torre_agua"],
      "effects": {
        "herdBehavior": "WATCH_DOOR",
        "atmospherePreset": "sodio_denso",
        "grantFlagOnComplete": "encontrou_pessoa_torre"
      }
    }
  ]
}
```

---

## 4. Estrutura Modular de Arquivos (`apps/malice-studio/`)

```text
apps/malice-studio/
├── index.html                  # Shell DOM gótico (VOID_OS Carmesim/Ouro)
├── package.json                # Vite 5, scripts dev (:5177), build, test
├── vite.config.js              # Porta 5177 + copyVendorPlugin + Malice Bridge
├── README.md                   # Guia operacional rápido
├── docs/
│   └── PLANO_MALICE_STUDIO.md  # Este documento mestre
├── bridge/
│   ├── tresParser.js           # Parser/Patcher cirúrgico de .tres (Node + ESM)
│   └── maliceBridge.js         # Middleware REST seguro + stream de /malice-assets
├── vendor/                     # Three.js r128 + GLTFLoader + FBXLoader + OrbitControls + SkeletonUtils
├── css/
│   └── studio.css              # Paleta #0c0d13 / #c9a227 / #d93842 (Cinzel + JetBrains Mono)
├── js/
│   ├── main.js                 # Orquestrador enxuto + abas + teardown limpo
│   ├── core/
│   │   ├── EngineRegistry.js   # Singleton + EventBus (Véu entre Mundos)
│   │   └── MaliceApi.js        # Cliente HTTP para /api/malice/*
│   ├── stage/
│   │   └── StageViewport3D.js  # Palco 3D Three.js orbital + .glb + animações + dispose rigoroso
│   └── ui/
│       ├── ActorInspectorUI.js # Calibrador .tres + matriz animações + criar novo ator
│       ├── NarrativeEditorUI.js# Editor visual de grafos .json + validador + simulador
│       └── CampaignDirectorUI.js # Gestor de campanha, flags e Simulador de Campo Paramétrico
└── tests/
    └── qa_verify.mjs           # Suíte automatizada de roundtrip .tres, bridge e campanha
```

---

## 5. Registro Vivo de Pendências & Correções (Atualizado por Portão)

| Nó | Estado | Pendências / Correções |
| :--- | :--- | :--- |
| **Nó 1 — Auditoria** | **CONCLUÍDO** | Contratos `.tres`, `.json`, `.glb` e porta `:5177` validados em disco (`malice-auditor`). |
| **Nó 2 — Plano & Docs** | **CONCLUÍDO** | `PLANO_MALICE_STUDIO.md` e `README.md` gravados (`Raven`). |
| **Nó 3 — Fundação & Bridge** | **CONCLUÍDO** | `tresParser.js`, `tresSchemas.js`, `bridgeFs.js`, `maliceBridge.js`, `vite.config.js`, `vendor/`, `EngineRegistry.js` e `MaliceApi.js` validados em leitura real. |
| **Nó 4 — Palco 3D + Editores** | **CONCLUÍDO** | `StageViewport3D.js`, `ActorInspectorUI.js`, `ActorCreateModal.js`, `NarrativeEditorUI.js`, `NarrativeNodeInspector.js`, `NarrativeValidator.js`, `CampaignSimulator.js` e `CampaignDirectorUI.js` (todos < 550 linhas). |
| **Nó 5 — QA & Correções** | **CONCLUÍDO (27/27 PASS)** | 1ª passagem (25/27) detectou 3 bloqueios reais (classes `.studio-*` em `studio.css`, emissão `actors:changed`/`actors:updated` e listener duplicado em `narrative:openPath`). Todos corrigidos + polimento (`profundidade_poco` 0..12, scrubber não-loop, `npm test`, `import.meta.url`). Revalidação: **27/27 PASS** + `vite build` 0 erros + imutabilidade total de `Documents\malice`. |
| **Nó 6 — Catálogo & Entrega** | **CONCLUÍDO** | `malice-studio` registrado em `apps/catalogo.json` e pronto em `http://localhost:5177/`. |
