# ⚔️ FORJA DE ASSETS E FATIADOR DE BIOMAS (VOID_OS)

> **Localização da Ferramenta:** `tools/fatiador_biomas.mjs`  
> **Arquitetura:** Node.js ES6 Modules (Processamento Binário GLTF 2.0 / GLB)  
> **Padrão Dimensional de Ancoragem:** Torre Medieval (`torre_vigia_floresta`) em Grade Isométrica 20x20.

---

## 📌 1. Visão Geral e Propósito

O **Fatiador de Biomas** é uma ferramenta CLI automatizada desenvolvida para resolver a fragmentação e separação de megacoleções 3D (arquivos `.glb` compostos por dezenas ou centenas de meshes modulares) em **Packs de Biomas Independentes**, prontos para consumo direto no motor **Town Builder (ThreeMapEngine)**.

Ela executa, de forma 100% autônoma e em frações de segundo:
1. **Inspeção e Decomposição Binária:** Analisa o cabeçalho GLB e o JSON interno, identificando nós de malha e agrupamentos hierárquicos.
2. **Clusterização Semântica:** Identifica automaticamente os clusters de malhas que compõem cada estrutura (Torre, Celeiro, Casa Enxaimel, Cabana, Tabuados e variantes de Árvores).
3. **Normalização e Recálculo de Pivô:**
   - Translada o centro do objeto para a origem horizontal $(X = 0, Z = 0)$.
   - Ancla a base do objeto exatamente no nível do solo $(Y = 0)$.
4. **Calibração Dimensional pela Torre Âncora:**
   - **Tamanho Original da Torre:** $W = 12.0 \times H = 23.2 \times D = 18.0$ unidades.
   - **Pegada Alvo no Grid ($TILE\_SIZE = 20$):** $17.0$ unidades ($85\%$ do tile).
   - **Fator de Escala Derivado:** $0.9444\times$.
5. **Poda e Reempacotamento GLB Puro:**
   - Cria novos arquivos `.glb` standalone mínimos, copiando apenas os buffers de vértices, normais, UVs e texturas dos nós daquele asset específico.
6. **Emissão Automatizada de Catálogo:**
   - Gera simultaneamente `catalogo_<bioma>.js` (ES Module pronto para `DB_Catalogo.js`) e `catalogo_<bioma>.json` com colisores 3D, alturas, tomos, castas e luzes de infraestrutura.

---

## 🚀 2. Como Executar a Ferramenta

A ferramenta é executada via terminal Node.js a partir da raiz do repositório (`C:\Users\marcu\Raven`):

```bash
node tools/fatiador_biomas.mjs --input "C:\Users\marcu\Downloads\medieval_modular_assets.glb" --bioma ato1_floresta
```

### Parâmetros Disponíveis:

| Flag | Tipo | Padrão | Descrição |
| :--- | :--- | :--- | :--- |
| `--input`, `-i` | String | *(obrigatório)* | Caminho absoluto ou relativo para o arquivo `.glb` fonte. |
| `--bioma`, `-b` | String | `ato1_floresta` | Identificador do bioma de destino (ex: `ato1_floresta`, `ato2_talho`, `ato3_terras_mortas`). |
| `--out`, `-o` | String | `apps/town-builder/assets/packs/` | Diretório raiz onde os subdiretórios de packs serão criados. |
| `--tileSize` | Number | `20` | Dimensão da célula do grid 3D no ThreeMapEngine para calibração. |

---

## 📂 3. Estrutura de Arquivos Gerados

Para o comando acima com o bioma `ato1_floresta`, a ferramenta estrutura os seguintes arquivos:

```
apps/town-builder/
├── assets/
│   └── packs/
│       └── ato1_floresta/
│           ├── infra/
│           │   ├── torre_vigia_floresta.glb      (11.3 x 21.9 x 17.0 | 93 meshes) [Âncora]
│           │   ├── celeiro_graos_floresta.glb    (12.1 x 14.2 x 17.5 | 54 meshes)
│           │   ├── casa_enxaimel_floresta.glb    (12.1 x 14.2 x 17.0 | 45 meshes)
│           │   └── cabana_pioneira_floresta.glb  (12.1 x 14.0 x 11.8 | 22 meshes)
│           ├── vias/
│           │   └── piso_tabuas_floresta.glb      (5.7 x 0.3 x 5.7 | 1 mesh)
│           └── natureza/
│               ├── arvore_floresta_01.glb        (Altura: 11.7 | com casca e folhagem)
│               ├── arvore_floresta_02.glb ...
│               └── arvore_floresta_10.glb
└── js/
    └── data/
        ├── catalogo_ato1_floresta.js   (Export ES6 pronto para DB_Catalogo.js)
        └── catalogo_ato1_floresta.json (Manifesto puro)
```

---

## 🔗 4. Integração no Jogo (ThreeMapEngine & FBXModelManager)

A integração ocorre de forma não intrusiva e modular:

1. **Vendor Loader:**
   `apps/town-builder/vendor/GLTFLoader.js` é carregado no `index.html` logo após o `FBXLoader.js`.
2. **FBXModelManager Híbrido:**
   O método `loadModel(id)` detecta se o asset possui terminação `.glb` ou diretório `packs/` e despacha para o `THREE.GLTFLoader`.
3. **Mesclagem Dinâmica no DB_Catalogo:**
   No arquivo `DB_Catalogo.js`:
   ```javascript
   import { CATALOGO_ATO1_FLORESTA } from './catalogo_ato1_floresta.js';
   Object.assign(CATALOGO, CATALOGO_ATO1_FLORESTA);
   ```
4. **Renderização & Colisores Físicos:**
   O `ThreeMapEngine` lê as dimensões normalizadas e o bounding box gerado, criando os prismas de colisão física para clique e raycasting com 100% de acurácia.

---

## 🔮 5. Criação de Novos Packs de Biomas

Para criar novos packs (ex: Ato II ou Ato III), basta executar a ferramenta apontando para uma nova fonte ou especificando os filtros de nós no script `tools/fatiador_biomas.mjs`, garantindo que o universo procedural do Necro cresça de forma coesa e padronizada.
