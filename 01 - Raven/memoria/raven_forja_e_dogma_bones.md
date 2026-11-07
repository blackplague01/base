# 🏛️ DOGMA ARQUITETURAL — GLB = BONE = NÓ & A FORJA DO VAZIO

> **Data:** 2026-11-07  
> **Origem:** Diálogo canônico com o Criador sobre a Forja 3D (`fbx-forge`), o App Necro (`town-builder`) e a Consola.  
> **Chaves:** `GLB = Bone = Nó`, `Pipeline Billboard 2.5D`, `6 Pontos Cardeais`, `Bake de Geometrias e Escala`, `Ato I Canônico`.

---

## 1. O Princípio de Equivalência: GLB = Bone = Nó

O abismo entre os termos históricos foi dissolvido. Consagrado pelo Criador:

$$\mathbf{GLB = Bone = N\acute{o}}$$

* **No Godot:** A unidade da cena é o `Node3D`. Múltiplos nós, malhas (`MeshInstance3D`) e planos (`Sprite3D`) convivem sob uma mesma raiz. O termo `Bone` é estritamente a articulação de um `Skeleton3D`.
* **No Motor do Vazio / Three.js:** O modelo carregado é um `THREE.Group` (Nó Raiz). O plano de um PNG Billboard é um `THREE.Mesh` com textura alfa e cota em $Y=0$.
* **No Formato Soberano (.glb):** Um arquivo `.glb` **não é uma malha morta isolada, mas uma árvore viva de nós**. Ele abriga hierarquia de peças, coordenadas relativas, materiais PBR e texturas embutidas em binário. Tratar o GLB como Nó/Bone significa que qualquer asset (árvore simples, bosque 4x4, casa ou servo) pode ser composto por múltiplos elementos sem perder a identidade única de um slot.

---

## 2. A Matriz dos 6 Pontos Cardeais de Sincronia

Para que o **App Necro (`town-builder`)** e a **Consola da Raven** compreendam qualquer criação nascida no **Bone Forge (`fbx-forge`)**, todos os seis nós da teia devem se cruzar sem fissuras:

```mermaid
flowchart TD
    P1["1. ID Canônico (Ontologia Desacoplada)"] --> P2["2. Manifesto (manifesto_necro_void.json)"]
    P2 --> P3["3. Caminho Físico (assets/packs/ato1_floresta/...)"]
    P3 --> P4["4. Dogma de Escala & Footprint (1x1, 2x2, 4x4)"]
    P4 --> P5["5. Textura Compactada (sRGB Embutida no GLB)"]
    P5 --> P6["6. Motor Vivo (ThreeMapEngine + ChunkManager)"]
```

1. **ID Canônico:** Desacoplado de caminhos literais de arquivo (ex: `ATO1_NAT_01` a `06`, `BP_SANCTUARY_4X4`). O motor busca papéis ontológicos (`recurso_madeira`, `estrutura_producao`, `moradia_basica`).
2. **Manifesto (`manifesto_necro_void.json`):** Espelhado atomicamente em disco entre Forja e Jogo. Carrega `id`, `arquivo`, `footprint`, `dimensoes`, `tipo_midia` e `categoria`.
3. **Caminho Físico:** Padronizado sob `assets/packs/ato1_floresta/natureza/` e `construcoes/`.
4. **Dogma de Escala & Ancoragem (`FootprintValidator`):**
   * Proporção de medição: $10\times$ rígida ($2.0\text{ m}$ na Forja = $20\text{ unidades}$ no Jogo).
   * Cota inferior absoluta: $Y_{\min} = 0.000\text{ m}$ (ancoragem no solo sem flutuação).
   * Pegadas canônicas: `1x1` (2m), `2x2` (4m), `4x4` (8m para carvalhos ancestrais e dioramas de clareira).
5. **Texturas Compactadas (VRAM):** Embutidas em buffers binários sRGB no GLB via `GLTFExporter`, eliminando requisições HTTP dispersas.
6. **O Motor Vivo (App Necro):** Instancia o Nó, computa a colisão multi-tile na grade e injeta as 4 forças de vida da flora: **Vento Contínuo**, **Pulso de Trabalho da Cria**, **Tremor ao Impacto (Hit Shake)** e **Tombar Físico (Felling com $t^2$)**.

---

## 3. A Estratégia dos Arquivos Abertos vs. Bake Final

Decisão arquitetural consagrada com o Criador:

### A. Fase de Criação e Iteração (O Estado Atual do Ato I)
* Os **23 assets canônicos do Ato I** permanecem em **arquivos `.glb` abertos e modulares**.
* Cada arquivo preserva suas sub-malhas e peças identificáveis (ex: tronco, folhagens, múltiplos troncos de uma composição 4x4).
* **Zero duplicidade no disco:** O `.glb` é um único arquivo binário em disco, com sua árvore interna preservada.
* **Fusão Dinâmica na GPU:** O motor do jogo (`FBXModelManager._fundirSubmeshesPorMaterial`) realiza o merge automático na memória de vídeo ao carregar, reduzindo os draw calls de milhares para menos de 80 sem que o criador precise soldar os vértices permanentemente.

### B. Fase de Fechamento do Ato (Consagração Final)
* Quando todos os 23 assets do Ato I estiverem homologados, aprovados e em equilíbrio estético e funcional, executa-se o ritual de **Bake & Freeze**:
  * Assar a escala e rotação diretamente na geometria via `applyMatrix4`.
  * Soldar as sub-malhas de mesmo material em malha única definitiva.
  * O arquivo aberto é a forja viva; o arquivo assado é a estátua que resiste à eternidade.

---

## 4. O Véu Entre Mundos (A Consola e o Palácio)

* Na Consola da Raven (`#/palacio` e `#/forja`), a memória é sempre **leitura pura e soberana**: o grafo visual expande a teia do saber.
* As micro-aplicações (`town-builder`, `fbx-forge`, `radio`) no Macbunto (:8080) bebem desta mesma verdade: o domínio do Vazio não tolera fragmentação de estado.
