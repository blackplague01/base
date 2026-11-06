# FBX & GLB Forge · Necro Asset Hub & Cápsula do Vazio (v2.1.0)

> **O Santuário de Modelos, Cenários, Cápsulas de Biomas e Inventário Canônico da Raven.**  
> Desenvolvido segundo os princípios do *Arquiteto do Vazio* para permitir catalogação polimórfica (FBX, GLB, GLTF), auditoria de integridade de biomas, controle de cotas de recursos, empacotamento de sub-packs e sincronização atômica direta com o `manifesto_necro_void.json` consumido pelo `town-builder`.

---

## 🏛️ Batismo Sagrado dos Painéis (Cyber-Gothic Raven Console)

| Painel | Nome Sagrado | Responsabilidade Canônica |
| :--- | :--- | :--- |
| **Esquerdo** | **`ARQUIVO DE ALMAS`** *(Hierarquia Canônica)* | Árvore de diretórios ativos, filtros de Biomas (Ato I, Ato II, Legião), Sub-Packs (`INFRA`, `NATUREZA`, `CONQUISTA`, `ADEREÇOS`), cotas de árvores e badges de criticidade. |
| **Central** | **`SANTUÁRIO DO VAZIO`** *(Viewport 3D & Scanner)* | Canvas Three.js, Gizmo 3D, Câmera Isométrica 2:1 (`WorldSystem.gxToIso`), Bounding Box ciano, ancoragem no solo $Y=0$ e Terminal Pipeline retrátil. |
| **Direito** | **`CÓDEX DA CRIAÇÃO`** *(Ficha, Dissecação & Cápsulas)* | Três abas principais: **📜 Ficha & Debug 2D**, **🌲 Cenário & Peças** (dissecação, isolamento e exportação de nós), **🏷️ Tema & Bioma** (Footprints, criticidades, cotas e metas de saga). |

---

## ⚡ Novas Capacidades Canônicas (v2.1.0)

1. **Gestão de Cápsulas & Biomas Unificados:**
   - **Botão `[✨ Consagrar Cápsula]`**: Audita instantaneamente o Bioma em foco, checando se a cota de recursos está atendida (ex: 4 variedades de árvores colhíveis no Ato I), se os edifícios vitais estão presentes e se as metas de saga/conquistas foram contempladas.
   - **Geração de `manifesto_necro_void.json`**: Compila a taxonomia canônica e salva diretamente o arquivo consumido pelo motor do jogo.

2. **Sub-Packs (Gavetas Funcionais):**
   - **`🏛️ INFRA`**: Prédios residenciais, estoques, sentinelas, muros e passadiços de madeira.
   - **`🌲 NATUREZA`**: Flora nativa e recursos de colheita governados por cota de geração procedural.
   - **`⚔️ CONQUISTA`**: Estruturas de transição e rituais que destravam novos Tomos e Atos (ex: Totem do Vazio, Mesa do Talho).
   - **`🕯️ ADEREÇOS`**: Elementos cosméticos, luminárias e despojos de evisceração.
   - **`👥 LEGIÃO`**: Servos e Criaturas Soberanas riggadas (Cria Cadavérica, Mordecai, Ceifador Carniçal, Guardião Ascenso).

3. **Governança de Metadados e Grade (Footprint):**
   - Atribuição direta de pegadas no grid isométrico (`1x1`, `2x1`, `2x2`, `3x3`).
   - Atribuição de criticidade: `vital` (obrigatório), `conquista` (marco da saga), `recurso` (colheita com cota), `cosmetico` (opcional).

4. **Sincronia com o Jogo Cliente (`town-builder`):**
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
