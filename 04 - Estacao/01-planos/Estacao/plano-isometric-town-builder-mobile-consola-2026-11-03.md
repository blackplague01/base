# Plano: Migração e Evolução do Isometric Town Builder (VOID_OS Mobile & Necro Harvesting Engine)

> **Data:** 2026-11-03  
> **Autor:** O Arquiteto do Vazio  
> **Status:** Consagrado & Ativo no Nó Macbunto (`http://192.168.15.42:8080/apps/town-builder/`)  
> **Stack:** PixiJS / Canvas 2D Isométrico 2:1 puro, Vanilla JS (ES6 Modules), EngineRegistry Singleton, Mobile PWA.

---

## 🎯 1. Visão Geral e Contexto

O projeto legado `isometric-town-builder` foi analisado e reconstruído sob os rigorosos padrões do `VOID_OS` da Estação e do DNA visceral de `necro_game` (`C:\Users\marcu\Documents\localhost\necro_game`).

O objetivo foi transformar uma simulação estática de desktop num jogo móvel tátil completo, com separação estrita entre física de simulação (Canvas) e interface etérea (DOM), integrando o lore das Ordens Canônicas e uma FSM de Coleta em Órbita de Estação com zero consumo excessivo de CPU.

---

## 🏗️ 2. Arquitetura Implementada

### O Véu entre Mundos (DOM vs Canvas)
- **Canvas Físico:** Isometria 2:1 isolada via `isoX(x, y) = (x - y) * (TILE_W / 2)` e `isoY(x, y) = (x + y) * (TILE_H / 2)`.
- **DPR Clamping:** Clamped em $\le 2.0$ para contenção térmica em iPhones/iPads.
- **Frustum Culling:** Descarta renderização de tiles fora da viewport da câmara.
- **Atlas Cache:** Pré-rasterização offscreen de blocos e terrenos em dicionário $O(1)$.
- **Particle Pool:** 256 partículas estáticas pré-alocadas com ciclo de vida contínuo (zero garbage collector spikes).

### Controles Móveis (TouchHandler)
- **Thumbstick Virtual Flutuante:** Detecta toques dinâmicos e desloca a câmara suavemente.
- **Pinch-to-Zoom:** Distâncias euclidianas com clamp entre $0.6\times$ e $2.5\times$.
- **Tap e Long-Press:** Construção com toque rápido e menu radial com pressão contínua.
- **VOID_OS Drawer:** Gaveta inferior retrátil com abas categorizadas (*Ordens/Blocos*, *Mutação*, *Pincel*, *Códice & Vitals*, *Atos do Reino*).

---

## 💀 3. Integração do DNA Necro & Motor de Coleta (v3.3.0)

### Ordens Canônicas (`DB_Categories.js`):
1. **⚙️ INFRA:** Celas, Entrepostos, Serrarias e Torres.
2. **🩸 REFINO:** Talho dos Exumados, Câmara Rúnica e Forjas.
3. **🔮 MAGIA:** Monólitos de Almas, Nexos e Poços de Essência.
4. **💀 LEGIÃO:** Criptas de Ossos, Portais das Fendas e Caravelas.
5. **🏰 FRONTEIRA:** Vilarejo colonial e habitações rurais.

### FSM de Coleta Setorial em Órbita de Estação (`JobSystem.js` & `DB_Servants.js`):
- Os servos nascem da sua estrutura de origem (`homeX, homeY`) e operam em ciclo contínuo:
  `Procurar (Raio <= 4)` $\rightarrow$ `A Caminho` $\rightarrow$ `Coletando` $\rightarrow$ `Retornando` $\rightarrow$ `Descarregar`.
- **Performance:** Sem $A^*$ global custoso; consumo médio de CPU inferior a **0.25ms por frame**.

---

## 🧬 4. O Despertar da Cria (Evolução, Fabricação de Essência e Purificação do HUD - v3.4.0)

Em alinhamento direto com o *Body Horror* do Necro e a consolidação mecânica:
- **Eliminação da Sede do Vazio:** A métrica punitiva de corrupção/sede do vazio foi extirpada do jogo e do HUD, despoluindo a telemetria.
- **Redução Populacional:** Transição de dezenas de servos genéricos para **16 Criaturas Soberanas** de alto impacto visual.
- **A Tríade de Produção & O Ápice da Essência:**
  - **Tier 1 (Cria Cadavérica):** Forma base $\rightarrow$ Coleta de Madeira & Matéria Básica (`🪵`).
  - **Tier 2 (Ceifador Carniçal):** Mutação visceral $\rightarrow$ Extração e Refino de Carne & Ossos (`🦴`).
  - **Tier 3 (Guardião Ascenso · O Ápice):** Estágio supremo de evolução $\rightarrow$ **Fabricação de Essência Pura (`✨`)**.
- **Módulo `GameState`:** Administra o ciclo de vida, XP acumulado por viagens de coleta e consagração de mutação via consumo de matérias acumuladas.
- **Painel de Mutação no Drawer:** Aba dedicada na interface para administrar o progresso e transmutação das criaturas.
- **Modo Cursor & Inspeção Cultural:** Ferramenta dedicada no grid que projeta retícula rúnica sobre qualquer bloco, terreno ou criatura, revelando sua função mecânica, impacto na economia e o lore profundo/cultura temática do Necro.

---

## 🏛️ 5. A Metamorfose do Domínio (Tomos, Ceifador & Upgrades de Infraestrutura - v3.5.0)

- **Sistema de Tomos e Cadeados Rúnicos:** Trava o conteúdo avançado no catálogo. O jogador inicia com o *Tomo do Despertar* (Ato I: Floresta Negra). Os blocos avançados exibem cadeados (`🔒`) e são destravados conforme o jogador consagra o *Tomo da Podridão & Talho* (Tomo II) e o *Tomo da Ascensão do Vazio* (Tomo III) no Altar de Tomos.
- **O Despertar do Ceifador:** A construção do Talho dos Exumados (Tomo II) confere bônus ativo ao **Ceifador (Tier 2)**: colheita 50% mais rápida e carga aumentada (+1 🦴 por ciclo).
- **Unificação dos Guardiões Ascensos:** Fusão definitiva de sacerdotes e sentinelas em **Guardiões Ascensos (Tier 3)**, responsáveis pela vigília mística e Fabricação de Essência Pura com bônus de santuário.
- **Upgrades Visuais de Infraestrutura:** Possibilidade de aprimorar edifícios no mapa via Cursor de Inspeção (Níveis 1, 2 e 3):
  - **Nível 2:** Brasas incandescentes e runas carmesins/âmbar.
  - **Nível 3:** Carapaça saliente de ossos ancestrais e orbe etéreo flutuante de Essência Pura. Expande slots populacionais e acelera a colheita.
- **Persistência de Estado:** O estoque de recursos, nível dos edifícios e o Tomo ativo persistem via `localStorage`.

---

## 🗺️ 6. Presets Baseados em Atos (`BiomeManifest.js`)

- **Ato I · Floresta Negra:** Domínio vegetal escuro e centrado no Nexus.
- **Distrito do Talho:** Polo de refino carmesim e exumação de corpos.
- **Ato II · Pântano da Peste:** Águas turvas, lodo e poços de almas.
- **Ato III · Cidadela das Terras Mortas:** Altar de ossos e templos necromânticos.
- **Aldeia Fronteiriça:** Comunidade humana clássica à beira do rio.

---

## 🚀 7. Registro de Publicação e Prova

| Data | Ação | Destino | Status |
| :--- | :--- | :--- | :--- |
| 2026-11-03 | Build v3.5.0 (`index.html`, 174.5 KB) | `desktop@192.168.15.42:~/raven/apps/town-builder/` | Consagrado (`HTTP 200 OK`) |
| 2026-11-03 | Catálogo da Forja (`catalogo.json`) | Hub Mobile Gaveta (`/gaveta`) | Registrado |
| 2026-11-03 | PWA Manifest & Service Worker | Cache offline ativado | Ativo |
