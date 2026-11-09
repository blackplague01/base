# FBX & GLB Forge · BONE (Orquestrador de Atos, Cenas & Gatekeeper v2.5.0)

> **O Orquestrador Ontológico, Gêmeo Digital do Jogo e Santuário de Cenas do Vazio.**  
> Desenvolvido segundo os princípios do *Arquiteto do Vazio* para operar como o **Sidecar de Orquestração** e estúdio de autoria 3D acoplado ao ecossistema da Raven (`town-builder`, `dungeon`, `dark`). Governa a Matriz Canônica de Atos, compila cenas persistentes em JSON e Godot 4.3+ (`.tscn`), gerencia a árvore hierárquica de nós, dissecação de malhas, iluminação dinâmica e o Gatekeeper de Pré-Voo.

---

## 🏛️ Batismo dos Painéis (Cyber-Gothic Raven Console)

| Painel | Nome Sagrado | Responsabilidade Canônica |
| :--- | :--- | :--- |
| **Header Superior** | **`COROA SOBERANA`** *(Governança Unificada)* | Menus de topo (`Arquivo`, `Projeto`, `Orquestração`, `Ver`), Seletor Nobre de Projeto Ativo (`necro`, `dungeon`, `dark`), Seletor de Ato/Estrato, Modo Dual (`🔬 Solo` vs `🏛️ Cena`), Preferências de Engine e Botão de Consagração de Cápsula. |
| **Esquerdo** | **`ARQUIVO DE ALMAS`** *(Scene · FileSystem · Catálogo)* | **Abas Canônicas Estilo Godot 4:**<br>• 🌲 **Scene:** Árvore de nós hierárquica da cena ativa, contadores de instâncias, visibilidade e atalho de foco `[F]`.<br>• 📁 **FileSystem:** Árvore de arquivos em disco no Macbunto, upload e arrastar/soltar.<br>• 🏛️ **Catálogo:** Códice canônico com filtros de bioma, busca e visualização de fichas PBR. |
| **Central** | **`SANTUÁRIO DO VAZIO`** *(Viewport 3D & Câmera)* | Canvas Three.js PBR, Gizmo de Transformação (Translação, Rotação, Escala), Câmera Isométrica 2:1 (`WorldSystem.gxToIso`), Câmera Orbital, Bounding Box ciano, Grade Rúnica em solo $Y=0$ e Scanner Terminal retrátil. |
| **Direito** | **`CÓDEX DA CRIAÇÃO`** *(Inspetor Godot 4 & Fichas)* | **Acordeões de Inspeção em Tempo Real:**<br>• 🔍 **Inspetor de Nó (Godot 4):** Nome semântico da instância, âncora de asset físico, transform (X, Y, Z), botões de ação.<br>• 📐 **Transform & Pivot:** Calibração precisa e translação local.<br>• 💡 **Luzes & Tochas:** Cor hexadecimal, intensidade, raio e sombras para OmniLight3D e SpotLight3D.<br>• 🛡️ **Colisão & Física:** Formas rúnicas (cápsula, caixa) e pegada no grid (`1x1` a `4x4`).<br>• 📜 **Ficha & PBR:** Metadados ontológicos, tags, autor e slot de bioma. |

---

## 🗝️ Governança de Projetos & Clientes (Multi-Game Core)

O BONE atua como hub universal para múltiplos projetos soberanos. A troca de projeto pela **Header Superior** reconfigura instantaneamente as regras de bioma, pastas de assets e manifestos:

1. **🏛️ `necro` (Necro Void · Colônia & Survival):**
   - **Foco:** Visão aérea isométrica 2:1, colonização procedural, corte de árvores, gestão de despojos e rituais no vazio exterior.
   - **Estruturas de Atos:** Ato I (Floresta Negra), Ato II (Distrito do Talho), Ato III (Terras Mortas).
   - **Manifesto:** `manifesto_necro_void.json`.

2. **🗝️ `dungeon` (Gothic Dungeon Builder & Crawler):**
   - **Foco:** Exploração de masmorras góticas em ambientes fechados (interiores), salas de tortura, corredores com armadilhas e avatares heroicos em terceira pessoa isométrica.
   - **Estruturas de Cenas:** Estrato I (Cripta dos Ossos), Estrato II (Catacumbas do Vazio).
   - **Manifesto:** `data/project.json` e `mapas_persistentes/`.

3. **🩸 `dark` (Cólera / Malice · Survival Horror Isométrico):**
   - **Foco:** Survival horror urbano brutalista dos anos 90, twin-stick mobile/desktop, anel de ruído diegético e mecânica cardíaca de BPM e pânico.
   - **Estruturas de Cenas:** Setor 01 (Zona de Quarentena / Asfalto Noturno).

---

## 🌲 Arquitetura de Cenas, Nós e Componentes (Padrão Godot 4)

Toda cena no BONE é estruturada sob uma árvore formal de nós inspirada na arquitetura de nós do **Godot 4.3+**:

```text
▼ 🏛️ MASTER_SCENE (Bioma / Estrato)          [Node3D]
    ├── 🗺️ Camada_Terrenos_Bioma            [Node3D / TileMap]
    │    ├── terreno_dark_grass_0_0          [MeshInstance3D]
    │    └── talho_int_piso_pedra_1x1_4_5    [MeshInstance3D]
    ├── ⚔️ PlayerHero (Avatar Regente)       [CharacterBody3D]
    │    ├── 🔹 VisualModel (tier2_ceifador) [SkinnedMesh / FBX]
    │    ├── 🛡️ AnimationPlayer (Mixamo)    [AnimationPlayer]
    │    ├── 🕯️ TorchLight (Luz Âmbar 2.4x)  [OmniLight3D]
    │    ├── 🎥 Camera3D (CameraRig 2:1)     [Camera3D]
    │    └── 🛡️ CollisionShape3D (Cápsula)   [CollisionShape3D]
    └── 📦 Entidades & Adereços do Mundo    [Node3D / StaticBody3D]
         ├── 🏷️ Gaiola_Tortura_Entrada       [Node3D] ← (Instância Renomeada)
         │    ├── 🔹 MeshInstance3D (Gaiola) [SkinnedMesh] ← (Asset talho_disp_gaiola...glb)
         │    ├── 💡 Light3D_1 (Vela interna)[OmniLight3D]
         │    └── 🛡️ CollisionShape3D (2x2)  [CollisionShape3D]
         └── 🏷️ Trono_Ossadas_Chefe          [Node3D]
```

---

## 🛡️ O Dogma do Desacoplamento Sagrado: Instância vs. Recurso

Para evitar quebras catastróficas em tempo de execução (`404 Not Found` no Three.js ou dependências corrompidas no Godot), a arquitetura do BONE impõe a **separação estrita entre Nome da Instância e Identidade do Recurso**:

| Propriedade | Campo em Código | Mutabilidade | Finalidade |
| :--- | :--- | :--- | :--- |
| **Nome da Instância** | `node.name` / `child.name` | **Livremente Editável** no Inspetor | O rótulo semântico e descritivo daquele objeto na cena (`Gaiola_Tortura_Entrada`, `Tocha_Norte`, `PlayerHero`). |
| **ID do Modelo Físico** | `node.modelId` / `userData.modelId` | **Imutável & Protegido** | O identificador canônico do arquivo em disco (`talho_disp_gaiola_suspensa_2x2`). |
| **Caminho Físico** | `node.path` | **Resolvido via Catálogo/Manifesto** | O path absoluto ou relativo para carregar o buffer (`assets/packs/ato2_talho/interiores/talho_disp_gaiola_suspensa_2x2.glb`). |

### Como o `MapSerializer` Garante a Integridade:
Ao salvar o mapa persistente (JSON) ou exportar para Godot (`.tscn`), o [MapSerializer.js](file:///c:/Users/marcu/Raven/apps/fbx-forge/js/core/MapSerializer.js):
1. Lê o `userData.modelId` ancorado no objeto Three.js. Se não existir, inicializa a partir do nome original e nunca o perde.
2. Armazena no JSON o `name` semântico escolhido pelo usuário e o `modelId` original da malha física.
3. No compilador Godot 4, emite:
   ```gdscript
   [ext_resource type="PackedScene" path="res://assets/packs/ato2_talho/interiores/talho_disp_gaiola_suspensa_2x2.glb" id="1_model"]

   [node name="Gaiola_Tortura_Entrada" parent="." instance=ExtResource("1_model")]
   transform = Transform3D(...)
   metadata/model_id = "talho_disp_gaiola_suspensa_2x2"
   ```
4. No motor cliente (`dungeon` ou `town-builder`), o runtime localiza o arquivo através de `node.modelId`, mas nomeia a entidade em memória com `node.name`. **O objeto carrega 100% íntegro sem qualquer erro de arquivo não encontrado.**

---

## ⚡ Operação & Navegação no Santuário 3D

1. **Foco e Seleção com Tecla `[ F ]`:**
   - Selecionar qualquer nó na árvore esquerda e pressionar `F` (ou clicar em `🎯 Focar (F)`) enquadra suavemente a câmera sobre o objeto.
   - Pressionar `F` com a raiz da cena selecionada enquadra o bioma inteiro.
2. **Duplo Clique Cirúrgico:**
   - Um duplo clique em qualquer nó da árvore comuta instantaneamente para a aba **Catálogo** e seleciona a ficha técnica oficial do asset de origem, revelando bioma, materiais e autor.
3. **Inspetor de Propriedades Vivas (Painel Direito):**
   - **Nome:** Edição em tempo real refletida na árvore da cena.
   - **Posição (Transform):** Campos numéricos para eixos X (vermelho), Y (verde) e Z (azul) sincronizados diretamente com a malha 3D.
   - **Exclusão Segura:** Botão `🗑️ Excluir Nó` limpa a entidade da cena sem afetar o arquivo em disco.

---

## 🛠️ Modos de Edição & O Oráculo Three.js MCP (threejsresources.com)

O BONE incorpora o servidor **Three.js Resources MCP** (`https://threejsresources.com/api/mcp`) como oráculo de engenharia para evolução contínua dos modos de trabalho e compatibilidade WebGL / WebGPU:

### Matriz Canônica de Modos de Edição

| Modo de Trabalho | Ícone | Responsabilidade no Santuário 3D | Integração com o MCP Three.js |
| :--- | :---: | :--- | :--- |
| **Object** | 📦 | Seleção hierárquica, dissecação e visibilidade de nós na árvore Godot 4. | Inspeção de topologia e contagem de polígonos. |
| **Transform (Edit)**| 🛠️ | Gizmo 3D (Translação, Rotação e Escala) no espaço local ou global. | Sincronia de matrizes mundiais e preservação de pivots. |
| **Collider (Física)**| 🛡️ | Criação, ajuste e visualização de volumes físicos (`CollisionShape3D` em verde `#a3e635`). | Algoritmos de *Convex Hull*, primitivas perfeitas e integração com Rapier WASM. |
| **Shaders & FX** | 🔮 | Autoria e preview de materiais vivos de horror (dissolvência, névoa espectral, sangue). | Transpilação oficial de fragment shaders GLSL para **TSL (Three Shading Language)**. |
| **Ambiência / FX** | 🕯️ | Calibração de atmosfera: Tochas dinâmicas, luzes de cripta e pós-processamento. | Passes certificados de **Bloom de Almas**, SSAO e granulação Lo-Fi sem quebra de API. |
| **Otimizador Web** | ⚡ | Auditoria pré-voo para mobile (redução de draw calls, LODs e instancing). | Ferramentas oficiais de simplificação de malha e compressão Draco/Meshopt. |

---

## 🚀 Execução e Comandos da Forja

```powershell
# 1. Navegar até o diretório da Forja
cd "C:\Users\marcu\Raven\apps\fbx-forge"

# 2. Servidor de desenvolvimento local (Vite)
npm run dev

# 3. Compilação de Produção para o Macbunto
npm run build

# 4. Sincronização direta com a Estação Macbunto (:8080)
scp -i "$env:USERPROFILE\.ssh\raven_node_ed25519" -r dist/* index.html js desktop@192.168.15.42:/home/desktop/raven/apps/fbx-forge/
```

---

## ⌨️ Tabela Sagrada de Atalhos

| Tecla | Comando | Descrição |
| :--- | :--- | :--- |
| **F** | Focar Nó Selecionado | Enquadra o objeto ativo no centro da câmera orbital/isométrica. |
| **Barra de Espaço** | Play / Pause Animação | Executa ou congela a reprodução do rig Mixamo ativo. |
| **I** | Câmera Isométrica 2:1 | Alterna a projeção e os ângulos canônicos da câmera para 2:1. |
| **C** | Modo Escultura Clay | Aplica gesso neutro monocromático para validação de silhueta. |
| **W** | Alternar Wireframe | Exibe a topologia da malha em arame sobreposta. |
| **B** | Esqueleto & Bones | Liga/desliga o visualizador de ossos e articulações. |
| **G** | Grade Espacial | Liga/desliga a grade rúnica de células métricas em $Y=0$. |
| **Delete** | Excluir Nó | Remove a peça selecionada da cena ativa. |
| **F2** | Launcher Splash | Abre o modal sagrado de boas-vindas e troca rápida de projeto. |
