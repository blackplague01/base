# 👁️ GUIA VISUAL E ARQUITETURAL: AS EVOLUÇÕES DO MUNDO NECRO (V2 · 3D & RTS)

> **Documento Técnico e Visual do Arquiteto do Vazio**  
> **Data:** 2026-11-06  
> **Status:** ✅ 100% Sincronizado e Provado em E2E (`fbx-forge` ⇄ `town-builder` 3D)

---

## 📐 1. O Dogma de Medição Unificado e Sincronia em Disco

Ambos os aplicativos agora compartilham o mesmo contrato matemático e o mesmo manifesto físico em disco:

| Parâmetro Canônico | Valor no `fbx-forge` | Valor no `town-builder` (`ThreeMapEngine`) | Regra de Conversão |
| :--- | :---: | :---: | :--- |
| **Unidade de Célula 3D** | `FORGE_GRID_UNIT = 2.0` | `TILE_SIZE = 20` | Razão exata `1 : 10` (`scaleRatioForgeToTown = 10`) |
| **Proporção Isométrica 2D** | `64 x 32` (`2:1`) | `TILE_W = 64`, `TILE_H = 32` (`2:1`) | Identidade `1 : 1` |
| **Ocupação Alvo 3D (`1x1`)** | `1.76m` (`88%`) | `17.6` unidades (`20 * 0.88`) | `townBuilderTargetSpan3D = 17.6` |
| **Ocupação Alvo 3D (`2x2` / `4x4`)** | `3.6m` / `7.2m` (`90%`) | `36.0` / `72.0` unidades (`fp * 20 * 0.90`) | `townBuilderTargetSpan3D = 36.0 / 72.0` |
| **Manifesto Sincronizado** | `apps/fbx-forge/data/manifesto_necro_void.json` | `apps/town-builder/js/data/manifesto_necro_void.json` | **Idênticos byte a byte (82 itens + 15 conquistas)** |

---

## 🏛️ 2. Efeitos Reais Aplicados Diretamente no Mapa 3D (`ThreeMapEngine.js`)

### A. Anéis Rúnicos 3D da Esfera de Influência (`this.influenceRingsGroup`)
- Quando qualquer estrutura emissora (`nexus`, `poi_nucleo_senhorial_era1_nv1`, `worship_totem`, `shrine`, `butcher_table`, `cowking`, `tower`, `torre_vigia_floresta`, `temple`) é clicada ou selecionada:
  - O `ThreeMapEngine` projeta no solo 3D (`y = 0.35`) um **anel rúnico 3D (`THREE.RingGeometry`) + disco translúcido (`THREE.CircleGeometry`)** com raio físico exato `sphere.radius * 20`, pulsando suavemente:
    - **Ouro Rúnico (`#c9a227`):** Comando Soberano e Proteção contra a Sede de Almas.
    - **Carmesim Sangue (`#dc2626`):** Frenesi Visceral do Talho ($+25\%$ a $+50\%$ de velocidade para servos no raio).
    - **Azul Sentinela (`#38bdf8`):** Vigilância Abissal das Torres.

### B. Oclusão Dinâmica 3D de Árvores e Estruturas (`_atualizarOclusao3D`)
- Inspirado em `FXOcclusion.js` do legado `necro/src`:
  - A cada frame do `ThreeMapEngine.render()`, o motor verifica se há um servo (`GameState.criaturas`), Mordecai ou o cursor ativo atrás de árvores ou estruturas altas em `this.edificioMeshes`, levando em conta o **ângulo atual de rotação da câmera (`this.currentYaw`)**.
  - As malhas 3D que bloqueiam a visão **reduzem suavemente sua opacidade para `0.35`** (`transparent = true`), e retornam a `1.0` assim que o servo ou cursor sai de trás delas.

### C. Camada 2D de Foreground Sobreposta ao WebGL (`#foreground-render-layer`)
- Inspirado em `ForegroundRenderLayer.js`:
  - Um canvas dedicado (`pointer-events: none; z-index: 15`) é montado sobre `#embrulhoMapa` para renderizar as silhuetas atmosféricas (`branch`, `vines`, `fog`) acima do WebGL 3D sem bloquear o Raycaster.

---

## 🎥 3. Tween de Câmera 3D e Movimento nos Ícones de Rotação (`#btnGirarEsq`, `#btnGirarDir`, `Q`, `E`)

- **Motor `tweenCamera3D` & `tweenToGrid` (`ThreeMapEngine.js`):**
  - Interpola `targetCenter.x`, `targetCenter.z`, `zoom` e `targetYaw` com curva `easeInOutCubic` a 60 FPS.
- **Ícones de Rotação (`#btnGirarEsq` e `#btnGirarDir` no HUD / teclas `Q` e `E`):**
  - Ao clicar nos botões de girar câmera à esquerda ou à direita, `ThreeMapEngine.rotateLeft()` e `rotateRight()` disparam `tweenCamera3D({ targetYaw: this.targetYaw ± Math.PI / 4, durationMs: 420 })` com feedback sonoro (`SoundSystem.playClick()`) e flag `isTweeningRotation = true`, atualizando simultaneamente a direção da oclusão 3D das árvores!

---

## 🖱️ 4. Padrão RTS de Clique em Estruturas e Visor de Essência em 3 Abas (Legado `necro/src`)

Inspirado diretamente em `MouseHandler.js`, `InteractionModule.js` e `InspectorPanel.js`:

1. **Resolução Automática de Raiz Multi-Tile (`resolveRootCell`):**
   - Clicar em **qualquer célula periférica** de uma estrutura `2x2` ou `4x4` resolve automaticamente para a célula âncora `(ancora.x, ancora.y)`.
2. **Clique Direto em Estrutura em Qualquer Modo (`cursor`, `zoom`/Mão ou `pintar`):**
   - Clicar sobre uma estrutura já erguida no mapa (mesmo quando a ferramenta ativa é `pintar` ou `zoom`/Mão) seleciona imediatamente o edifício em vez de dar erro de colisão, executando a tétrade visceral:
     1. **Pulso Elástico 3D (`triggerBuildingPulse`):** A malha 3D do edifício pulsa sua escala (`1.0 -> 1.15 -> 1.0` em `320ms`).
     2. **Anel 3D de Aura (`setSelectedCell`):** Acende no chão 3D o raio de influência da estrutura.
     3. **Tween de Câmera 3D (`tweenToGrid`):** Centraliza suavemente a câmera 3D na estrutura.
     4. **Abertura do Visor de Essência (`#cardInspecaoCultural`) com 3 Abas:**
        - **`[📡 SINAIS]`:** Estatísticas vitais, malha 3D, função no ciclo e **Aura Ativa** (ex: `Aura: Frenesi Visceral +25% (Raio 4.0m)`).
        - **`[📜 REGISTRO]`:** Lore ancestral e registro de consagração.
        - **`[⚔️ ORDENS]`:** Ações contextuais: **`[🗝️ Adentrar Interior]`** (para mergulhar na sub-masmorra de `nexus`, `butcher_table`, `crypt`, `sawmill`, `temple`), **`[⬆️ Aprimorar Nv 1-3]`** e **`[🗑️ Remover Estrutura]`**.
   - Clicar em solo vazio nos modos `cursor` ou `zoom` fecha o Visor de Essência e apaga o anel 3D de seleção.

---

## 🌿 5. Evolução Procedural Orgânica no Mapa Inicial (`PresetSystem.js` + `AbyssalVeinsGenerator.js`)

- O gerador `AbyssalVeinsGenerator.carvePresetVeins(grid, nome)` agora atua diretamente dentro de `aplicarPreset("dark_forest")`, `"butcher_district"` e `"living_village"`:
  - Desde o primeiro carregamento do mapa, ele esculpe **veias orgânicas sinuosas de terra batida e paralelepípedo** conectando o Núcleo Central (`[11,11]`) à Cabana Pioneira (`[9,11]`), ao Totem de Almas (`[13,11]`) e ao Esquife de Transição (`[3,3]`), preservando 100% dos edifícios obrigatórios e as cotas ecológicas de árvores do Ato I.
