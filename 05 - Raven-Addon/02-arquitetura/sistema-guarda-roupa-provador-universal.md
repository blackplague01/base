# ✦ Sistema de Guarda-Roupa & Provador Universal — Arquitetura Canônica

> **Status:** ✅ ATUALIZADO & VALIDADO (Headless Sonda + Compilação Engine) — Wiring Modular Concluído  
> **Data:** 2026-09-27  
> **Orquestrador:** `addons/raven_copilot/scripts/wardrobe/GuardaRoupaController.gd`  
> **Módulos:** `scripts/wardrobe/studio/WardrobeStudio3D.gd`, `scripts/wardrobe/loader/WardrobeModelLoader.gd`, `scripts/wardrobe/mesh/WardrobeCrossMeshEngine.gd`, `scripts/wardrobe/mesh/WardrobeSilhouetteShader.gd`, `scripts/wardrobe/ui/WardrobeDrawer.gd`, `scripts/wardrobe/ui/WardrobeBottomHUD.gd`  
> **Adaptadores de Aba:** `scripts/wardrobe/ui/tabs/WardrobeTab{Vestuario,Acessorios,Proporcao,Personalidade,Bestiario}.gd`  
> **Cena Principal:** `addons/raven_copilot/scenes/wardrobe/guarda_roupa.tscn`  
> **Personalidades:** `addons/raven_copilot/subsystems/ArchetypeSubsystem.gd` (fonte de verdade dos perfis e slots)  
> **Subsistema de Integração:** `addons/raven_copilot/subsystems/GuardaRoupaSubsystem.gd`  
> **Persistência:** `addons/raven_copilot/scripts/core/CompanionConfig.gd` (em `user://companion_config.tres`)  
> **Aplicação in-game:** `addons/raven_copilot/scripts/core/CompanionEntity.gd` + `scripts/core/CrossMeshMaterials.gd`

---

## 1. Visão Geral e Propósito

O **Guarda-Roupa (Provador Universal)** é o ambiente tridimensional imersivo onde o jogador inspeciona, personaliza, calibra e altera as formas ativas, vestuários, mutações de biomassa, atitudes comportamentais e perfis de personalidade de animação da Companion Raven e das entidades do Vazio.

Ele opera como um organismo coeso em **quatro camadas fundamentais**:

1. **Studio 3D Físico:** Iluminação gótica direcional, pedestal de invocação dinamicamente escalado ao AABB da entidade, câmera orbital cinematográfica com **framing horizontal inteligente** (o modelo é centralizado no espaço livre à direita do painel) e turntable de rotação contínua.
2. **Interface do Usuário (Vanilla Godot UI):** Painel retrátil gótico ("Ateliê do Vazio") + dock de ícones, cápsula flutuante de câmera ("Plano de Visões") e Console inferior estilo CAS ("The Sims Bottom HUD").
3. **Personalidade de Animação:** Perfis-base (`feminina` / `masculina` / `nativo`) com **10 slots cambiáveis** (idle, andar, correr, morrer, atacar, conversar, triste, feliz, sentado, deitado), com override individual por modelo.
4. **Motor de Persistência & Aplicação em Jogo:** Gravação determinística de aparências, estados de vestuário cross-mesh, mutações de shader, escalas, offsets verticais e escolhas de animação em `CompanionConfig.tres`.

> **Arquitetura desacoplada:** o `GuardaRoupaController` é o orquestrador de estado e das regras de negócio. A **construção da UI é delegada aos módulos**: `WardrobeDrawer` (dock + drawer + abas), `WardrobeBottomHUD` (Plano de Visões + console) e `WardrobeStudio3D` (câmera, luzes, pedestal). Os adaptadores de aba (em `ui/tabs/`) referenciam os builders `_montar_aba_*` do controller, que permanecem como **fonte única do layout**.

---

## 2. Topologia Visual e Interface (The Sims CAS Style)

```
┌────────────────────────────────────────────────────────────────────────┐
│ [Dock Ícones]  [Ateliê do Vazio - Drawer]            [PLANO DE VISÕES] │
│   [👗 / 🧬]    ┌───────────────────────────┐         ┌───────────────┐ │
│   [💍]         │ Abas:                     │         │ ↶ ↷  🔍+ 🔍-   │ │
│   [📏]         │ [VESTUÁRIO/MUTAÇÃO] [...] │         │ 👤 👚 👠 🧍   │ │
│   [🧠]         │ Conteúdo da categoria...  │         └───────────────┘ │
│   [📜]         │                           │                           │
│                └───────────────────────────┘                           │
│                 (Ancorado a -112px do fundo)                           │
│                                                                        │
│ ┌────────────────────────────────────────────────────────────────────┐ │
│ │                  THE SIMS BOTTOM HUD (Console Inferior)            │ │
│ │   [FEMININO: Sue | Raven...]  [MASCULINO: Vampiro] [NON-HUMAN: ...]│ │
│ │   [BESTIÁRIO: ...]       │ [💾 SALVAR] [👁️ EXISTÊNCIA] [✔ SAIR]    │ │
│ └────────────────────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────────────┘
```

### 2.1 O Plano de Visões (Topo-Direito)

* **Localização:** Cápsula flutuante gótica ancorada em `PRESET_TOP_RIGHT` (`offset_top = 18.0`, `offset_right = -18.0`, `offset_left = -320.0`, `offset_bottom = 118.0`).
* **Função:** Isola completamente os controles visuais do espaço de tela inferior, eliminando cortes ou overflow lateral.
* **Controles:**
  * **Turntable & Zoom:** `↶ Girar L` (-0.4 rad), `↷ Girar R` (+0.4 rad), `🔍+` (Aproximar) e `🔍-` (Afastar).
  * **Presets Rápidos:** `👤 Rosto`, `👚 Busto`, `👠 Pés`, `🧍 Geral`.
  * **Feedback:** O preset selecionado recebe realce tipográfico em tom dourado lúcido (`Color(1.0, 0.88, 0.35)`) e marcador `►`.
* **Framing da Câmera:** `WardrobeStudio3D.calcular_offset_x_camera()` desloca o eixo X da câmera em `-0.28 × dist_z` quando o drawer está aberto (e `0.0` quando recolhido), recalculado a cada preset e a cada zoom livre. O estado chega ao módulo via sinal `drawer_state_changed` do `WardrobeDrawer`.

### 2.2 O Console Inferior (TheSimsBottomHUD)

* **Localização:** Barra inferior centralizada (`offset_bottom = -10.0`, `offset_top = -96.0`, altura mínima `86px`).
* **Seletor de Entidades (`PodModelSelector`):**
  * Agrupamento por `gender` das entidades `role == "companion"`: **FEMININO** (Sue, Raven V2), **MASCULINO** (Nocteserper/Vampiro) e **NON-HUMAN** (Corvo, Homúnculo).
  * **BESTIÁRIO** (entidades com `role == "bestiary"`): Mordecai, Cultista, Cósmico, Criança.
  * Discos cromáticos dinâmicos gerados em memória via `_gerar_icone_disco()` a partir de `MODEL_UI`.
  * Gate de Lucidez: avatares bloqueados exibem o prefixo `🔒` e assumem silhueta preta total na cena 3D.
* **Console de Ações (`PodActions`):**
  * `💾 SALVAR AJUSTES`: persiste o estado atual no disco.
  * `BtnExistencia`: liga/desliga a presença física da Raven no mundo (`companion_active`).
  * `✔ SALVAR E SAIR` / `✕ SAIR`: fecha o provador com ou sem salvamento.

### 2.3 O Ateliê do Vazio (Drawer Lateral Esquerdo + Dock)

* **Ancoragem:** `SIDE_TOP = 20.0`, `SIDE_BOTTOM = -112.0`. Fica suspenso exatamente 16 pixels acima do console inferior, impedindo colisão geométrica.
* **Dock Vertical:** `👗 Vestuário` · `💍 Acessórios` · `📏 Proporção` · `🧠 Atitude` · `📜 Bestiário`. Clicar no ícone da aba já ativa recolhe o painel (toggle).
* **Abas (`TabContainer`):** `VESTUÁRIO` (ou `MUTAÇÃO & COR` para o Homúnculo), `ACESSÓRIOS`, `PROPORÇÃO`, `ATITUDE`, `BESTIÁRIO`.
* **Estilização das Abas:** Margens internas de `14px` horizontais e `6px` verticais em `tab_selected` e `tab_unselected`, eliminando colisão de títulos.

---

## 3. Matriz de Entidades e Mapeamento de Abas

Nem toda entidade no abismo compartilha a mesma constituição biológica. O sistema aplica filtragem estrita de abas para manter a integridade visual:

| Entidade | Aba 0 | Aba 1 (Acessórios) | Aba 2 (Proporção) | Aba 3 (Atitude) | Aba 4 (Bestiário) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Sue / Raven V2** | **VESTUÁRIO** (Modulares PBR) | **ACESSÓRIOS** (Joias/Forja) | Escala, Offset Y, Seios | Perfil `feminina` + slots | Lista Bestiário |
| **Nocteserper** | **VESTUÁRIO** (Sobretudo/Trajes) | Oculto | Escala, Offset Y | Perfil `masculina` + slots | Lista Bestiário |
| **Homúnculo** | **MUTAÇÃO & COR** (Biomassa/Shader) | Oculto | Escala, Offset Y | **Preview de Animações Nativas** (perfil `nativo`) | Lista Bestiário |
| **Corvo** | Oculto | Oculto | Escala, Offset Y | **Preview de Animações Nativas** (perfil `nativo`) | Lista Bestiário |
| **Bestiário** | Oculto | Oculto | Escala, Offset Y | Perfil `masculina` + slots | Lista Bestiário |

### 3.1 Perfis de Personalidade (`ArchetypeSubsystem.ARCHETYPE_PACKS`)

A personalidade de cada forma é derivada do campo `profile` do `MODEL_INFO`:

| Perfil | Cor | Idle padrão | Aplica-se a |
| :--- | :--- | :--- | :--- |
| **`feminina`** | `#739E80` | `padrao` | Sue, Raven V2 |
| **`masculina`** | `#6B7280` | `thriller_idle` | Nocteserper, Mordecai, Cultista, Cósmico, Criança |

> **Nota (2026-09-28):** o idle padrão do perfil `masculina` era `creepy_idle`, que foi **removida do catálogo** (pose estranha). Passou a `thriller_idle`.
| **`nativo`** | `#4C6A92` | *(vazio)* | Corvo, Homúnculo |

**Slots canônicos (cambiáveis):** `idle`, `andar`, `correr`, `morrer`, `atacar`, `conversar`, `triste`, `feliz`, `sentado`, `deitado`. O slot `andar` é especial — define o estilo de locomoção **in-game** (`CompanionAnimationCatalog.LOCOMOTION_STYLES` → `model_locomotion_animations`).

**Precedência de escolha:** override por **modelo** (`CompanionConfig.model_anim_slots`) → escolha global do **perfil** (`CompanionConfig.archetype_anim_slots`) → `default` declarado no slot.

**Ações de UI:** botão de acesso rápido ao **Estúdio Espelho** (`🎭 ABRIR NO ESTÚDIO ESPELHO`), botão **▶▶ AUDITAR COMPORTAMENTO** (executa todos os slots em sequência, ~1.8s cada) e o `PosePanel` (poses/coreografias `.tres`). IDs dinâmicos aceitos em qualquer slot: `pose:<nome>` (de `user://poses/`) e `anim:<nome>` (de `user://anims/`).

---

## 4. O Homúnculo: Forja Visceral, Biomassa & Shaders

Diferente de avatares com alfaiataria convencional, o **Homúnculo** (`homunculo` / `homuculo`) é um constructo visceral orgânico. Por isso, sua Aba 0 é transformada em **"MUTAÇÃO & COR"** (via `_montar_painel_homunculo` → `_montar_seletor_mutacoes(..., "homunculo")`).

### 4.1 Tonalidades de Biomassa (Tints)

Altera a pigmentação dos tecidos via overrides de albedo nos materiais da malha:

| ID | Rótulo | Cor de Albedo |
| :--- | :--- | :--- |
| `padrao` | 🥩 Carne Natural | `Color(1.0, 1.0, 1.0)` |
| `albino` | 💀 Albino Cadavérico | `Color(0.82, 0.85, 0.92)` |
| `sangue` | 🩸 Sangue Coagulado | `Color(0.75, 0.28, 0.28)` |
| `podridao` | ☣️ Podridão do Vazio | `Color(0.48, 0.68, 0.38)` |
| `ebano` | 🌑 Ébano Abissal | `Color(0.25, 0.24, 0.30)` |
| `cinzas` | ⚱️ Cinzas Necróticas | `Color(0.45, 0.45, 0.50)` |

> O motor `_montar_seletor_mutacoes()` também define um conjunto próprio para o Corvo (`Corvo Natural`, `Corvo Albino`, `Corvo Carmim`, `Sombra Noturna`). Ele vive no painel de lore `_montar_painel_corvo`, que só é renderizado quando a Aba 0 da ave é exposta — hoje a matriz de abas mantém a Aba 0 oculta para o Corvo (ver §3).

### 4.2 Ressonância do Vazio (Efeitos de Shader)

Modifica as propriedades ópticas da superfície (Rim Light + Emissão). Aplicado por `_atualizar_materiais_mutacao()` sobre cada `MeshInstance3D`:

| ID | Rótulo | `rim` | `rim_tint` | `emission` |
| :--- | :--- | :--- | :--- | :--- |
| `nenhum` | Nenhum (Orgânico) | desligado | — | desligado |
| `fresnel_roxo` | 🔮 Fresnel Abissal | 0.8 | 0.5 | `Color(0.35, 0.12, 0.55) × 0.4` |
| `aura_verde` | ☣️ Brilho Tóxico | 1.0 | 0.8 | `Color(0.15, 0.45, 0.18) × 0.5` |
| `espectral_azul` | 👻 Ectoplasma Espectral | 1.0 | 0.9 | `Color(0.18, 0.35, 0.65) × 0.5` |

Com `tint == "padrao"` e `shader == "nenhum"`, os overrides de material são limpos (`set_surface_override_material(s, null)`), restaurando a textura crua.

---

## 5. Preview Dinâmico de Animações Nativas (Corvo & Homúnculo)

Na aba **ATITUDE** (Aba 3), entidades animais ou construtos não-humanoides não usam os slots humanoides (perfil `nativo` tem `slots` vazio). O sistema ativa automaticamente o painel **"✦ PREVIEW DE ANIMAÇÕES & CONDUTA"** (`_montar_seletor_arquetipos` → `_montar_aviso_nativo` → `_montar_painel_animacoes_nativas`):

1. Inspeciona o `AnimationPlayer` ativo na raiz da instância 3D (`_current_model_instance`).
2. Enumera todas as animações registradas no asset e gera botões de execução imediata:
   * **Homúnculo:** `Idle` (16s), `Walk` (4s), `Alternate Run` (2.46s), `New Run` (2.38s).
   * **Corvo:** `root|TakeOff` (10.52s) / `voo`.
3. Ao clicar, o motor executa a animação em loop contínuo (`Animation.LOOP_LINEAR`), atualiza `model_custom_idles[current_model_id]`, realça o botão ativo com texto dourado luminoso (`Color(1.0, 0.88, 0.35)` + marcador `►`) e emite feedback via toast.
4. Inclui atalho de invocação para ensaio e calibragem no **Estúdio Espelho** (`scenes/studio/estudio_espelho.tscn`) — o `GuardaRoupaController._abrir_estudio_espelho_com_modelo()` carrega o modelo no slot 0 e, ao fechar, recarrega as calibrações e reconstrói o painel.

---

## 6. Confronto Código × Arquitetura

| Módulo / Arquivo | Responsabilidade Canônica | Status de Conformidade |
| :--- | :--- | :--- |
| `GuardaRoupaController.gd` | Orquestrador: estado, regras, câmera/presets, abas, persistência e builders `_montar_aba_*`. Delega a construção da UI aos módulos. | ✅ 100% aderente ao CAS The Sims & Plano de Visões. |
| `scripts/wardrobe/ui/WardrobeDrawer.gd` | Dock vertical + painel lateral retrátil, abas tabulares, visibilidade por entidade e sincronização de abas (`MUTAÇÃO & COR` p/ Homúnculo). Emite `drawer_state_changed`. | ✅ Instanciado e wired ao controller. |
| `scripts/wardrobe/ui/WardrobeBottomHUD.gd` | Plano de Visões (topo-direito) + console inferior The Sims (seletor de formas + ações). Compartilha `_model_buttons` do controller. | ✅ Instanciado e wired ao controller. |
| `scripts/wardrobe/ui/tabs/WardrobeTab*.gd` | Adaptadores de aba: delegam o layout a `_montar_aba_*` do controller (fonte única). | ✅ Sincronizados. |
| `scripts/wardrobe/studio/WardrobeStudio3D.gd` | Montagem física do estúdio (luzes, pedestal procedural, câmera, zoom livre, framing por drawer). | ✅ Calibrado por AABB de cada modelo. |
| `scripts/wardrobe/loader/WardrobeModelLoader.gd` | Carregamento lazy/threaded e cache de `PackedScene` por modelo. | ✅ Integrado. |
| `scripts/wardrobe/mesh/WardrobeCrossMeshEngine.gd` + `WardrobeSilhouetteShader.gd` | Revestimento cross-mesh e silhueta de avatar bloqueado. | ✅ Integrados. |
| `CrossMeshMaterials.gd` | Aplicação centralizada de materiais PBR em peças cross-mesh entre avatares. | ✅ Previne duplicação entre Provador e Mundo. |
| `ArchetypeSubsystem.gd` | Fonte de verdade dos perfis, slots, overrides por modelo, debug e persistência das escolhas. | ✅ DOMÍNIO separado da UI. |
| `CompanionEntity.gd` | Aplicação in-game das configurações salvas no provador ao carregar no quarto/mundo. | ✅ Restaura cross-mesh, mutações, escalas e personalidade. |

**Campos relevantes do provador persistidos em `CompanionConfig`:** `model_id`, `model_path`, `texture_dir`, `model_scale`, `model_offset_y`, `skin_id`, `companion_active`, `outfit_states`, `accessory_evolution_tiers`, `material_texture_map`, `seat_height_offsets`, `seat_yaw_offsets`, `model_scales`, `model_offsets_y`, `model_idle_animations`, `model_breast_scales`, `model_locomotion_animations`, `archetype_pack`, `archetype_anim_slots`, `model_anim_slots`.

---

## 7. Protocolo de Verificação Automatizada

O sistema possui testes unitários e de integração headless executados via linha de comando do Godot:

1. **Verificação de Compilação:** valida todos os scripts do provador e do estúdio.  
   `& "Godot.exe" --headless --path <projeto> --check-only --script <script>` → **Exit Code 0** (zero erros de parse/tipo).
2. **Sonda Estrutural de Layout, Mutações e Wiring Modular:** instancia `guarda_roupa.tscn` em modo headless (`-s res://tools/...gd`) e valida:
   - `DrawerRoot.offset_bottom == -112.0` (drawer suspenso do HUD).
   - `TheSimsBottomHUD` sem overflow horizontal (medido contra o viewport do projeto).
   - `PlanoDeVisoesMargin` ancorado no Topo-Direito (`anchor_left/top/right/bottom == 1/0/1/0`).
   - `DrawerRoot`, `CategoryDockPanel` e `TheSimsBottomHUD`/`PodModelSelector`/`PodActions` presentes (construídos pelos módulos `WardrobeDrawer` e `WardrobeBottomHUD`).
   - `_model_buttons` (n=10) e `_cam_buttons` (n=4) populados; `_btn_existencia` e `_label_modelo_ativo` ligados.
   - Homúnculo possui a Aba 0 ativada com título `"MUTAÇÃO & COR"` e conteúdo montado.
   - Corvo e monstros do Bestiário possuem Abas 0 e 1 devidamente ocultadas; suas Abas 3 e 4 expõem conteúdo.
   - Alternância da gaveta: `_is_panel_open` acompanha o estado, e o framing da câmera desloca em X ao abrir / zera ao recolher.
