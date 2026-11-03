# Isometric Town Builder · VOID_OS v3.5 (Edição Canônica do Necro)

> **Aplicação Soberana:** Construção e simulação isométrica 2:1 em Vanilla JS puro (ES6 Modules), otimizada para dispositivos móveis com integração canônica ao lore, economia visceral, FSM de coleta, Sistema de Tomos Rúnicos e Upgrades Visuais de Infraestrutura do `necro_game`.

---

## 🏛️ 1. Arquitetura do Sistema (O Véu entre Mundos)

O projeto segue a separação estrita ditada pelo Arquiteto do Vazio:
- **Camada Física (Canvas 2D Isométrico):** Renderização matemática pura com clamp de DPI ($\le 2.0$), Frustum Culling em grade $24 \times 24$, Atlas Cache offscreen $O(1)$ e `particlePool` com zero alocação de memória no loop principal.
- **Camada Etérea (DOM / VOID_OS Drawer HUD):** Interface retrátil inspirada na Consola da Raven com áreas seguras (`safe-area-inset-*`), abas categorizadas (*Ordens*, *Mutação*, *Pincel*, *Códice & Vitals*, *Atos do Reino*).
- **EngineRegistry (Singleton):** Orquestra a comunicação entre `Canvas`, `Camera`, `TouchHandler`, `WorldSystem`, `GameState` e `AgentSystem`.

---

## 📖 2. A Metamorfose do Domínio (Sistema de Tomos Canônicos v3.5)

A progressão sandbox do jogo é estruturada pelos Três Tomos Sagrados:
- **📜 Tomo I · O Despertar (Ato I: Floresta Negra - Inicial):**
  - Libera as estruturas fundamentais: Celas Santuário (`shack`), Celeiros (`granary`), Cottages (`cottage`), caminhos de pedra, pontes de carvalho, árvores e solos naturais.
- **🩸 Tomo II · A Podridão & O Talho (Ato II: Refino Visceral & Defesa):**
  - **Custo de Consagração:** 30 Madeira (`🪵`) e 20 Carne & Ossos (`🦴`).
  - **Desbloqueia:** Talho dos Exumados (`butcher_table`), Câmara Rúnica (`sawmill`), Forja Vulcânica (`blacksmith`), Moinho (`windmill`), Torre de Obsidiana (`tower`), Muralhas de Ossos (`bone_wall`), Postes de Fogo e Criptas Ancestrais.
  - **Cadeados Rúnicos (`🔒 Tomo 2`):** Blocos selados no catálogo até a consagração do tomo.
- **✨ Tomo III · A Ascensão do Vazio & O Ápice (Ato III: Arcanismo & Fendas):**
  - **Custo de Consagração:** 50 Carne & Ossos (`🦴`) e 20 Essência Pura (`✨`).
  - **Desbloqueia:** Fonte Primordial (`nexus`), Templo da Devoção (`temple`), Monólitos do Vazio (`void_obelisk`), Poços de Almas (`soul_well`), Altares Sacrificiais (`blood_altar`), Portais das Fendas (`void_gate`) e Solo Abissal.

---

## ⛏️ 3. Motor de Coleta Visceral & As Criaturas Soberanas

A economia opera com zero consumo excessivo de CPU (< 0.25ms por frame) em 16 Criaturas Soberanas:

```
[Procurar Recurso (Raio <= 4)] ──(Alvo achado)──> [A Caminho]
       │                                              │
(Sem recursos)                                  (dist < 0.08)
       ▼                                              ▼
[Vagando por Vias]                             [Coletando (Partículas)]
       ▲                                              │
       │                                         (Carga anexada)
       │                                              ▼
[Descarregar na Home] <──(dist < 0.08)────── [Retornando à Base]
```

### A Tríade Canônica de Evolução:
| Tier | Título | Recurso Coletado | Especialidade & Bônus |
| :--- | :--- | :--- | :--- |
| **Tier 1** | **Cria Cadavérica** (`🌱`) | 🪵 Madeira & Matéria Básica | Coleta básica em carvalhos, pinheiros e provisões (2 por ciclo). |
| **Tier 2** | **Ceifador Carniçal** (`🩸`) | 🦴 Carne & Ossos | **Bônus do Talho:** Ao erguer o *Talho dos Exumados*, colhe 50% mais rápido e transporta 4 cargas por viagem. |
| **Tier 3** | **Guardião Ascenso** (`✨`) | ✨ Fabricação de Essência Pura | **Ápice Supremo:** Une sacerdócio e vigília mística, sintetizando Essência Pura (4 a 5 por ciclo ao meditar no Nexus/Templo). |

---

## 🏛️ 4. Upgrades Visuais de Infraestrutura (Níveis 1, 2 e 3)

Qualquer edifício erguido no reino pode ser aprimorado diretamente através do **Modo Cursor & Inspeção Cultural**:
- **Nível 1 (Estrutura Bruta):** Forma básica funcional.
- **Nível 2 (Aprimoramento Rúnico):**
  - **Custo:** 25 Madeira (`🪵`) e 15 Carne & Ossos (`🦴`).
  - **Visual:** Brasas incandescentes pulsantes na base e cantoneiras de runas carmesim/âmbar.
  - **Mecânica:** Expande slots populacionais e acelera a absorção de recursos.
- **Nível 3 (Consagração do Ápice):**
  - **Custo:** 50 Madeira (`🪵`), 30 Carne & Ossos (`🦴`) e 10 Essência Pura (`✨`).
  - **Visual:** Carapaça saliente de ossos pontiagudos ancestrais e orbe flutuante de Essência Pura no zênite da estrutura.
  - **Mecânica:** Capacidade máxima da colônia e catalisador de essência cósmica.

---

## 🔍 5. Modo Cursor & Códice de Lore Cultural

- **Ferramenta `Cursor`:** Projeta uma retícula rúnica dourada pulsante sobre o tile selecionado no Canvas 2D.
- **Ficha Imersiva:** Revela simultaneamente a funcionalidade mecânica no ciclo econômico e o lore cultural sombrio de cada um dos 40 elementos catalogados.
- **Ações Contextuais:** Permite aprimorar o nível do edifício inspecionado ou transmutar a criatura presente no local.

---

## 📱 6. Controles Móveis & Performance (TouchHandler)

- **Thumbstick Virtual Flutuante:** Surge no quadrante tátil e desloca a câmara isometricamente.
- **Pinch-to-Zoom:** Distâncias euclidianas suaves ($0.6\times$ a $2.5\times$).
- **Tap e Long-Press:** Construção rápida ou amostragem/remoção com toque prolongado.
- **Pincel Multi-Escala:** Aplicação de blocos e terrenos em áreas `1×1`, `2×2` e `3×3`.

---

## 🚀 7. Deploy e Prova no Nó Macbunto

- **URL Direta (Build Live):** `http://192.168.15.42:8080/apps/town-builder/`
- **Catálogo Gaveta Hub:** `http://192.168.15.42:8080/gaveta`
- **Script de Publicação:** `C:\Users\marcu\Raven\04 - Estacao\ferramentas\publicar_estagio.ps1`
