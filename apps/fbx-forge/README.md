# FBX & GLB Forge · Orquestrador de Atos & Gatekeeper de Pré-Voo (v2.3.0-talho-orchestrator)

> **O Orquestrador Ontológico, Gêmeo Digital do Jogo e Santuário de Cápsulas do Vazio.**  
> Desenvolvido segundo os princípios do *Arquiteto do Vazio* para operar como o **Sidecar de Orquestração** acoplado ao `town-builder`. Governa a Matriz Canônica dos 23 Slots do Ato I e os 16 Slots Oficiais do Ato II (Cripta e Distrito do Talho), executa o **Gatekeeper de Pré-Voo** na Consagração de Cápsulas, gerencia a dissecação de nós 3D, isolamento de peças e sincronização atômica direta com o `manifesto_necro_void.json`.

---

## 🏛️ Batismo Sagrado dos Painéis (Cyber-Gothic Raven Console)

| Painel | Nome Sagrado | Responsabilidade Canônica |
| :--- | :--- | :--- |
| **Esquerdo** | **`ARQUIVO DE ALMAS`** *(Hierarquia Canônica)* | Árvore de diretórios ativos, filtros de Biomas (Ato I, Ato II, Legião), Sub-Packs (`INFRA`, `NATUREZA`, `CONQUISTA`, `ADEREÇOS`), cotas de árvores e badges de criticidade. |
| **Central** | **`SANTUÁRIO DO VAZIO`** *(Viewport 3D & Scanner)* | Canvas Three.js, Gizmo 3D, Câmera Isométrica 2:1 (`WorldSystem.gxToIso`), Bounding Box ciano, ancoragem no solo $Y=0$ e Terminal Pipeline retrátil. |
| **Direito** | **`CÓDEX DA CRIAÇÃO`** *(Ficha, Dissecação & Cápsulas)* | Três abas principais: **📜 Ficha & Debug 2D**, **🌲 Cenário & Peças** (dissecação, isolamento e exportação de nós), **🏷️ Tema & Bioma** (Footprints, criticidades, cotas e metas de saga). |

---

## ⚡ Capacidades Canônicas do Orquestrador (v2.2.0)

1. **Gatekeeper de Pré-Voo & Consagração dos 23 Slots:**
   - **Botão `[✨ Consagrar Cápsula]`**: Executa a auditoria ontológica dos **23 Slots Canônicos do Ato I**:
     - `NATUREZA` (6 slots): Fontes de madeira colhíveis de Tier 1 a Tier 3.
     - `INFRA` (6 slots): Habitações pioneiras/expandidas, câmara de despojos, refino, sentinela e muralha.
     - `ADEREÇOS` (6 slots): Lampião, banco, ritual, rochas, toco e flora de alívio.
     - `CONQUISTA` (1 slot): Santuário de consagração e passagem.
     - `TERRENOS` (2 slots): Passadiço de tábuas e trilha batida.
     - `LEGIÃO` (2 slots): Cria Cadavérica e Arrastador Mordecai.
   - Exibe o selo visual de homologação (`⚜️ GATEKEEPER DE PRÉ-VOO: 23/23 SLOTS HOMOLOGADO PARA O ABISMO`).

2. **O Sidecar de Orquestração (Gêmeo Digital do Jogo):**
   - O Bone Studio atua acoplado ao motor do jogo: em vez de scripts adivinharem nomes de malhas, o Studio compila os contratos de capacidade, colisão e papéis ontológicos que o jogo executa na simulação.

3. **Sub-Packs (Gavetas Funcionais):**
   - **`🏛️ INFRA`**: Prédios residenciais, estoques, sentinelas, muros e passadiços de madeira.
   - **`🌲 NATUREZA`**: Flora nativa e recursos de colheita governados por cota de geração procedural.
   - **`⚔️ CONQUISTA`**: Estruturas de transição e rituais que destravam novos Tomos e Atos (ex: Totem do Vazio, Mesa do Talho).
   - **`🕯️ ADEREÇOS`**: Elementos cosméticos, luminárias e despojos de evisceração.
   - **`👥 LEGIÃO`**: Servos e Criaturas Soberanas riggadas (Cria Cadavérica, Mordecai, Ceifador Carniçal, Guardião Ascenso).

4. **Governança de Metadados e Grade (Footprint):**
   - Atribuição direta de pegadas no grid isométrico (`1x1`, `2x1`, `2x2`, `3x3`).
   - Atribuição de criticidade: `vital` (obrigatório), `conquista` (marco da saga), `recurso` (colheita com cota), `cosmetico` (opcional).

5. **Sincronia com o Jogo Cliente (`town-builder`):**
   - O `town-builder` consome `manifesto_necro_void.json` através do `VoidManifestService`, garantindo integridade visual, reserva correta de células na colisão e preloader imune a travamentos.

---

## 🚀 Execução e Comandos da Forja

```bash
# Entrar na Forja
cd apps/fbx-forge

# Iniciar servidor de desenvolvimento Vite (acessível na rede local para iPad e Mobile)
npm run dev

# Gerar bundle estático otimizado para o Macbunto
npm run build
```

---

## ⌨️ Atalhos de Teclado no Santuário

| Tecla | Comando |
| :--- | :--- |
| **Barra de Espaço** | Reproduzir / Pausar Animação |
| **Clique na Peça 3D** | Selecionar Sub-Malha / Elemento do Cenário |
| **Delete** | Excluir Peça Selecionada da Cena (ou arquivo se nada selecionado) |
| **C** | Alternar Modo Escultura Clay (Gesso Neutro) |
| **I** | Alinhar à Isometria 2:1 do Necro |
| **W** | Alternar Malha em Arame (Wireframe) |
| **B** | Exibir / Ocultar Esqueleto (Bones Helper) |
| **G** | Alternar Grade Rúnica do Solo |
| **Seta Abaixo / Acima** | Próximo / Anterior Modelo da Lista |
