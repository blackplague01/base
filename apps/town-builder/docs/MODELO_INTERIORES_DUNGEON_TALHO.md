# 🏛️ MODELO ARQUITETURAL DE INTERIORES · CÂMARAS DO TALHO & DUNGEONS

> **Status:** Experimental (Path Isolado de Testes do Talho)  
> **Arquiteto:** O Arquiteto do Vazio  
> **Manifesto Vinculado:** `manifesto_talho_interiores_teste.json`  
> **Asset Fonte Homologado:** `dungeon_essential_kit.glb` (Processado e Dissecado no Bone Forge)  

---

## 1. O Dogma da Grade Modular de Interiores (200x200)

Diferente do ambiente aberto da Floresta (Ato I), os ambientes fechados do **Talho (Ato II)** e das **Masmorras Artesanais do Vazio** obedecem a uma métrica cúbica rigorosa:

$$\mathbf{1\text{ Tile Interno}} = 200\text{ unidades do Kit} = 20\text{ unidades do Motor} \ (2.0\text{ m})$$

* **Pé-Direito Canônico:** $300$ a $318\text{ unidades}$ (altura unificada de paredes, pilares e arcos).
* **Ancoragem Inferior:** $Y_{\min} = 0.000\text{ m}$ (ancoragem no solo absoluto sem vãos flutuantes).
* **Espessura de Alvenaria:** $95\text{ unidades}$ (permite encaixe perimetral sem vazar iluminação externa).

---

## 2. As Peças Mestras Extraídas & Aprendidas

Através da dissecação no **Bone Forge (`fbx-forge`)**, 14 peças mestras foram ontologicamente mapeadas para a construção de câmaras internas:

```mermaid
flowchart TD
    subgraph ESTRUTURA["🧱 1. Estrutura Modular"]
        Piso["Floor (200x10x200)"]
        Parede["Wall_1 (95x318x200)"]
        Canto["Wall_Corner (247x318x247)"]
        Ruina["Broken_End (Brecha do Vazio)"]
        Pilar["Pillar (125x295x125)"]
    end

    subgraph ACESSOS["🚪 2. Portais & Passagens"]
        Arco["Arch_Door_L (169x318x216)"]
        Portas["DoorL + DoorR (Portas Duplas)"]
    end

    subgraph TALHO["🩸 3. Dispositivos do Talho"]
        GaiolaSup["Cage + Chain (Gaiola Suspensa 2x2)"]
        GaiolaVert["Cage001 (Cárcere Humano 1x1)"]
        Altar["Pedestal (Mesa de Evisceração 1x1)"]
    end

    subgraph ADERECOS["🕯️ 4. Iluminação & Estoque"]
        Lustre["Chandelier (Lustre Gótico Teto)"]
        Grimorio["BookCase (Estante de Códices)"]
        Barris["Barrel + Lid (Depósito de Sangue)"]
        Caixas["Crate + Plank (Depósito de Ossos)"]
        Estatua["Cube.094_Dwarf (Monólito Protetor)"]
    end

    ESTRUTURA --> ACESSOS --> TALHO --> ADERECOS
```

---

## 3. Matriz de Composição de uma Câmara do Talho (Blueprint 4x4)

Uma câmara típica de processamento do Talho mede **4x4 tiles** ($8.0 \times 8.0\text{ m}$ no mundo):

```
       [Parede]  [Parede]  [Portal Arqueado] [Parede]
[Canto]   .         .             🚪            .    [Canto]
[Parede]  📚       ⛓️(Gaiola)      ⛓️(Gaiola)    📦   [Parede]
[Parede]  🩸            [Altar de Talho]         🩸   [Parede]
[Parede]  .         .             🕯️(Lustre)    .    [Parede]
[Canto]  [Ruína]  [Parede]     [Parede]      [Parede][Canto]
```

### Regras de Montagem e Lógica Mecânica:
1. **Perímetro de Alvenaria:** Fechado com `Wall_1` nas retas e `Wall_Corner` nas 4 extremidades. Uma brecha `Broken_End` pode ser inserida para denotar corrosão pela entropia do Vazio.
2. **Entrada Monumental:** O `Arch_Door_L` substitui um módulo reto de parede. As portas duplas (`DoorL`/`DoorR`) utilizam rotação em $Y$ ancorada nos batentes.
3. **Eixo Central de Tortura e Talho:**
   * No centro da sala, sobre o piso rúnico (`Torus007`), ergue-se o `Pedestal` (Altar de dissecação rápida).
   * Acima do altar, fixadas no teto abobadado, descem as `Chains` sustentando a `Cage` com as carcaças prontas para o sangramento.
4. **Iluminação e Clima (Body Horror):**
   * O `Chandelier` suspenso central emite luz de baixa intensidade (`#c9a227`, raio 35.0, efeito flicker de chama trêmula).
   * A estante `BookCase` abriga os tomos de anatomia e rituais do Vazio.
   * Cantos equipados com `Barrel` (armazenamento de sangue/vísceras) e `Crate` (armazenamento de ossos).

---

## 4. O Isolamento do Path de Teste (`manifesto_talho_interiores_teste.json`)

Para preservar a integridade absoluta da linha de produção:
* **Zero impacto no Ato I:** O arquivo canônico `manifesto_necro_void.json` governa a Floresta e permanece imutável e seguro.
* **Sandbox Independente:** O arquivo `manifesto_talho_interiores_teste.json` é carregado no `fbx-forge` e no `town-builder` como um pacote isolado sob o identificador `ato_2_talho_interiores`.
* **Dissecação Atômica:** Cada modelo extraído do kit gigante de 48 MB é exportado individualmente para `assets/packs/ato2_talho/interiores/`, garantindo tempos de carregamento instantâneos e respeito à VRAM.

---

## 5. Dogmas Matemáticos de Alinhamento e Calibração de Quinas

Através do teste real no Three.js do Town-Builder, descobrimos e ancoramos três leis geométricas invioláveis:

### A. O Fator de Escala Modular Unificado (0.10)
Ao contrário de adereços de superfície que usam escala variável pelo Bounding Box, peças de masmorra obedecem à grade cúbica:
$$\text{Escala} = \frac{\text{TILE\_SIZE}}{200.0} = 0.10$$
Paredes, pilares, arcos e cantos mantêm **exatamente a mesma altura** (31.8 unidades) e espessura (9.5 unidades).

### B. O Alinhamento Coplanar das Quinas (Offset $\pm 7.625$)
A peça `Wall_Corner` possui contraforte externo assimétrico de 247.5 unidades, enquanto a parede reta tem 200 unidades. Quando o Three.js centraliza o corner pelo Bounding Box, os braços recuavam 76.25 unidades no kit (quase meio tile).
Para travar os braços na **mesmíssima linha contínua das paredes retas**, o motor aplica o offset determinístico conforme a rotação:
* **NW ($90^\circ$):** $+7.625$ em X, $+7.625$ em Z.
* **NE ($0^\circ$):** $-7.625$ em X, $+7.625$ em Z.
* **SE ($270^\circ$):** $-7.625$ em X, $-7.625$ em Z.
* **SW ($180^\circ$):** $+7.625$ em X, $-7.625$ em Z.

### C. Orientação Côncava para o Interior
As quinas devem curvar-se para dentro da sala ($90^\circ, 0^\circ, 270^\circ, 180^\circ$), selando o perímetro perfeitamente.

---

## 6. Como as Peças Aparecem no Bone Forge vs Blueprint

```mermaid
flowchart LR
    subgraph ARQUIVO["📦 KIT BRUTO"]
        Kit["dungeon_essential_kit.glb<br/>(48MB, 115 nós, Atlas Único)"]
    end

    subgraph FORJA["🔨 BONE FORGE (apps/fbx-forge)"]
        Manif["manifesto_talho_interiores_teste.json"]
        Inspecao["Inspeção Atômica por Peça<br/>- Vê malha isolada<br/>- Pivô no solo (Ymin=0)<br/>- Colisores e Materiais<br/>- Exporta .GLB unitário"]
    end

    subgraph BLUEPRINT["📜 BLUEPRINT (mapa_camara_talho_blueprint.json)"]
        Receita["Receita Espacial da Câmara<br/>- Matriz [X, Y]<br/>- ID da Peça<br/>- Ângulo de Rotação Y<br/>(Não contém vértices, só instruções)"]
    end

    subgraph ENGINE["🎮 TOWN-BUILDER (ThreeMapEngine)"]
        FBXMgr["FBXModelManager<br/>Carrega GLBs individuais"]
        Grid3D["Instanciação na Grade 3D<br/>Aplica Escala 0.10 + Offsets"]
    end

    Kit -->|Dissecação| Manif
    Manif --> Inspecao
    Inspecao -->|Gera GLBs| FBXMgr
    Receita -->|Lê Instruções| Grid3D
    FBXMgr -->|Fornece Geometria| Grid3D
```

1. **No Bone Forge:** As peças aparecem **isoladas, uma a uma**, permitindo orbitar, verificar pivôs e texturas PBR individuais.
2. **No Blueprint:** Não há polígonos. É uma lista estruturada de quem senta em cada coordenada $[x, y]$ e com qual rotação.
3. **No Motor:** O `ThreeMapEngine` lê a receita do Blueprint e solicita ao `FBXModelManager` as peças unitárias forjadas pelo Bone Forge, montando o recinto 3D completo.


---

## 7. O Estúdio do Arquiteto (Dungeon Studio Module & Joaninha)

Para permitir a montagem visual e interativa de masmorras diretamente no jogo sem duplicar o motor WebGL, foi desenvolvido o módulo soberano `DungeonStudioModule.js`:

### 7.1. Arquitetura Modular (Vite & ES6 Puro)
- **Localização:** `apps/town-builder/js/engine/DungeonStudioModule.js`.
- **Desacoplamento:** Módulo singleton independente de frameworks reativos, comunicando com o `ThreeMapEngine` e a grade lógica `grid[x][y]`.
- **Holograma 3D (Ghost Preview):** Um grupo de pré-visualização no Three.js que projeta em tempo real a malha âmbar translúcida da peça sob o cursor, respeitando a rotação euclidiana e o offset dos cantos ($\pm 7.625$).

### 7.2. Pontos de Invocação & Atalhos
1. **No Menu de Pausa (ESC):** Botão `[🏰 ESTÚDIO DO ARQUITETO]`.
2. **Na Joaninha (Debug Nexus - F3 / D):** 4ª aba soberana `[🏰 Estúdio Masmorra]`.
3. **Atalhos Globais:**
   - `F4` ou `B`: Alterna (abre/fecha) o modo arquiteto.
   - `R`: Rotaciona a peça em 90° em tempo real.
   - `Del` ou `X`: Ativa a ferramenta de borracha/evisceração.
   - `1`, `2`, `3`, `4`: Alterna modos de pincel (Unitário, Sala Retangular, Corredor, Inspetor).

### 7.3. I/O de Blueprints & Exportação
- **Exportação JSON 1-Click:** Serializa a masmorra completa para arquivo `.json` compatível com o Godot (`res://scenes/acts/`).
- **Importação JSON:** Permite carregar plantas customizadas instantaneamente no canvas Three.js.
- **Roundtrip Validado:** Testado com 100% de sucesso em `tests/dungeon_studio_module.test.mjs`.
