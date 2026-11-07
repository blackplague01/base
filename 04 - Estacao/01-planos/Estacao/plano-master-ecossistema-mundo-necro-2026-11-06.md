# 🌑 PLANO MASTER: A EVOLUÇÃO DO ECOSSISTEMA MUNDO NECRO (CONSAGRADO)

> **Status:** ✅ CONSAGRADO · 100% Implementado & Validado (12/12 Suítes E2E Verdes)  
> **Data:** 2026-11-06  
> **Autor:** O Arquiteto do Vazio  
> **Alvos Primários:** `apps/town-builder/`, `apps/fbx-forge/`, `necro/build_dungeons/` e Consola da Raven  

---

## 🏛️ 1. Visão Geral e Filosofia Arquitetural

O **Mundo Necro** opera agora como um organismo vivo interligado por quatro pilares soberanos:
1. **A Mente & O Códex:** O Arquiteto e suas Leis de Conquistas (`VERTICAIS_CONQUISTAS`), Tomos e Cotas de Recursos.
2. **A Forja de Carne e Osso (`apps/fbx-forge`):** O santuário de dissecação 3D, validação automática de Footprint 2:1, montagem de Dioramas multi-peças e auditoria das 4 Verticais de Conquistas.
3. **O Domínio Físico (`apps/town-builder`):** O simulador de colônia em grade isométrica 2:1, governado por ciclos econômicos (*Madeira $\rightarrow$ Carne/Ossos $\rightarrow$ Essência Pura*), esferas de influência radiais contínuas, oclusão dinâmica de primeiro plano e geração procedural orgânica.
4. **As Masmorras e Interiores (`necro/build_dungeons`):** As cicatrizes feitas à mão e o algoritmo orgânico de veias abissais que agora habitam diretamente o núcleo do `town-builder` via *Portal Autolinks*.

---

## 🧬 2. Diagrama de Fluxo do Ecossistema Unificado

```mermaid
flowchart TD
    subgraph FORGE ["1. FBX & GLB FORGE (BONE STUDIO)"]
        MODEL["Modelos 3D Brutos (FBX / GLB)"] --> DISS["Dissecador de Nós & Tintura PBR"]
        DISS --> DIORAMA["DioramaComposer.js<br>(Prefabs Multi-Props Ancorados Y=0)"]
        DIORAMA --> FOOT["FootprintValidator.js<br>(Bounding Box ➔ Footprint 2:1)"]
        FOOT --> MANIF["AssetCatalog.js & manifesto_necro_void.json<br>(4 Verticais de Conquistas & Autolinks)"]
    end

    subgraph DUNGEONS ["2. HERANÇA DO LEGADO (BUILD_DUNGEONS)"]
        VEINS["AbyssalVeinsGenerator.js<br>(Clareiras Orgânicas & Expansão Atos I-III)"]
        GLOBE["InfluenceSphereSystem.js<br>(Globo Auxiliar de Raio Contínuo)"]
        FORE["ForegroundLayerSystem.js<br>(Oclusão Dinâmica 0.35 & Camera Tween)"]
        BLUEP["InteriorSubmapSystem.js<br>(Portal Autolink Exterior ➔ Sub-Masmorras)"]
    end

    subgraph ENGINE ["3. TOWN-BUILDER (VOID_OS CLIENTE)"]
        MANIF --> PRELOAD["VoidManifestService & EngineRegistry"]
        VEINS --> MAPGEN["WorldSystem.js (Biomas Orgânicos)"]
        GLOBE --> AURAS["AgentSystem.js (+25% a +50% Frenesi & Proteção)"]
        FORE --> RENDER["RenderSystem.js (Transparência & Foco Suave)"]
        BLUEP --> INTERIORS["InspecaoModal.js (Adentrar / Retornar)"]
    end

    PRELOAD --> SIM["Simulação Tycoon & 16 Criaturas Soberanas"]
    AURAS --> SIM
    RENDER --> SIM
    INTERIORS --> SIM
```

---

## 🎯 3. As 4 Fases Consagradas no Código

### 🩸 FASE I: A Unificação Canônica do Códice & Auditoria (`apps/fbx-forge`)
1. **Validador de Footprint Automático (`js/core/FootprintValidator.js`):**
   - Medição euclidiana polimórfica do Bounding Box 3D no plano $XZ$ (`GRID_UNIT = 2.0`), inferindo o footprint isométrico 2:1 ideal (`1x1`, `2x1`, `2x2`, `3x3`, `4x4`).
   - Diagnóstico de ancoragem vertical (`isGrounded` para $|minY| \le 0.05$), desvio de centro (`centerOffsetX`, `centerOffsetZ`), proporção de altura e fator de escala recomendado (`recommendedScale`).
   - Integrado em `Viewer3D.js` e `AssetCatalog.js`.
2. **Injeção do Dicionário Legado & Matriz das 4 Verticais (`js/core/AssetCatalog.js`):**
   - Incorporados itens de `CodiceCatalog.js`: `nexus`, `sawmill`, `tower`, `sanctuary`, `talho`, `crypt`, `sarcophagus`, `bone_altar`, `blood_fountain`, `iron_gate`, `runic_pillar`, `torch_wall`, `soul_brazier`, `void_portal` com seus `autolinkBlueprint`.
   - Matriz `VERTICAIS_CONQUISTAS` e auditoria `auditAchievementsAndBiomes()` integradas ao modal `[✨ Consagrar Cápsula]` em `main.js`.

---

### 🌲 FASE II: Profundidade Visceral & Auras Contínuas (`apps/town-builder`)
1. **Globo Auxiliar de Influência Contínua (`js/engine/InfluenceSphereSystem.js`):**
   - Registrado no `EngineRegistry` como `'InfluenceSphere'` / `'influenceSphere'`.
   - Esferas radiais com expansão de $+15\%$ por nível de upgrade e interpolação `smoothstep` ($t^2(3 - 2t)$):
     - `worship_totem` / `shrine` ($R = 3.5$): Proteção espiritual contra a Sede de Almas.
     - `tower` / `torre_vigia_floresta` ($R = 6.0$): Vigilância e visão ampliada.
     - `butcher_table` / `cowking` ($R = 4.0$): Frenesi visceral ($+25\%$ a $+50\%$ na velocidade de trabalho/locomoção dos servos em `AgentSystem.js`).
     - `nexus` / `temple` ($R = 5.0$): Comando soberano.
   - Renderização de elipses rúnicas pulsantes em `RenderSystem.js`.
2. **Foreground Occlusion & Camera Cinematic Tweening (`js/engine/ForegroundLayerSystem.js`):**
   - Registrado no `EngineRegistry` como `'ForegroundLayer'` / `'foregroundLayer'`.
   - Copas de árvores densas e estruturas altas no quadrante frontal reduzem suavemente sua opacidade para `0.35` quando ocultam servos, Mordecai ou o cursor, retornando a `1.0` quando livres.
   - Gatilhos atmosféricos (`branch`, `vines`, `fog`, `dust`, `shadow`) com animações de `slide`, `fade`, `swing` e `float`.
   - `tweenCameraTo(targetGx, targetGy, targetZoom, durationMs)` com curva `easeInOutCubic`.

---

### 🌀 FASE III: As Veias Abissais & A Expansão dos Biomas (`apps/town-builder`)
1. **Gerador Procedural Orgânico (`js/engine/AbyssalVeinsGenerator.js`):**
   - Registrado no `EngineRegistry` como `'AbyssalVeins'` / `'abyssalVeins'`.
   - Transposição soberana do algoritmo `Abyssal Veins`: clareiras orgânicas (`_drawOrganicClearing`), caminhos sinuosos (`_connectSequence`), clareiras secundárias (`_placeBranchClearings`), veias abissais (`_growVeins`) e autômato celular (`_smoothEdges`).
   - `carveBiomeExpansion(actId, worldSystem)` integrado à consagração de Tomos em `DrawerUI.js` e `main.js` para esculpir o Ato I (Floresta Negra), Ato II (Distrito do Talho) e Ato III (Fendas do Vazio).

---

### ⚔️ FASE IV: O Círculo Completo — Prefabs 3D & Sub-Masmorras
1. **Compositor de Dioramas / Prefabs (`js/engine/DioramaComposer.js`):**
   - Permite combinar múltiplas peças 3D com transformações locais, clonar com materiais isolados, ancorar o conjunto inteiro em $Y = 0$, centralizar no plano $XZ$ e emitir blueprint JSON compatível com o `DataExporter` + `FootprintValidator`.
   - Integrado ao `SceneTreeUI.js` (botão `🏛️ Diorama`).
2. **Sistema de Sub-Masmorras e Interiores (`js/engine/InteriorSubmapSystem.js`):**
   - Registrado no `EngineRegistry` como `'InteriorSubmap'` / `'interiorSubmap'`.
   - Autolink de estruturas Core (`nexus` $\rightarrow$ `nexus_blueprint`, `butcher_table`/`cowking` $\rightarrow$ `talho_blueprint`, `crypt`/`coffin` $\rightarrow$ `cripta_blueprint`, `sawmill` $\rightarrow$ `sawmill_blueprint`, `temple`/`sanctuary` $\rightarrow$ `BP_Sanctuary`).
   - Preserva `outerWorldSnapshot` atômico (grade e agentes), carrega a sub-masmorra com altar central e portal de saída, e restaura 100% da colônia em `exitToOverworld()`.
   - Integrado ao `InspecaoModal.js` com botões `[🗝️ Adentrar Interior]` e `[🚪 Retornar ao Exterior]`.

---

## 📊 4. Matriz de Entregáveis e Provas E2E

| Módulo Alvo | App Responsável | Arquivo Forjado | Suíte E2E Validada | Status |
| :--- | :--- | :--- | :--- | :---: |
| `FootprintValidator` | `fbx-forge` | `js/core/FootprintValidator.js` | `tests/e2e_master_plan_forge.test.mjs` | ✅ PASS |
| `DicionarioCanonicoExp` | `fbx-forge` | `js/core/AssetCatalog.js` | `tests/e2e_master_plan_forge.test.mjs` | ✅ PASS |
| `DioramaComposer` | `fbx-forge` | `js/engine/DioramaComposer.js` | `tests/e2e_master_plan_forge.test.mjs` | ✅ PASS |
| `InfluenceSphereSystem` | `town-builder` | `js/engine/InfluenceSphereSystem.js` | `tests/e2e_master_plan_necro.test.mjs` | ✅ PASS |
| `ForegroundLayerSystem` | `town-builder` | `js/engine/ForegroundLayerSystem.js` | `tests/e2e_master_plan_necro.test.mjs` | ✅ PASS |
| `AbyssalVeinsGenerator` | `town-builder` | `js/engine/AbyssalVeinsGenerator.js` | `tests/e2e_master_plan_necro.test.mjs` | ✅ PASS |
| `InteriorSubmapSystem` | `town-builder` | `js/engine/InteriorSubmapSystem.js` | `tests/e2e_master_plan_necro.test.mjs` | ✅ PASS |
