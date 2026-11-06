# 📜 PADRÃO CANÔNICO DE ASSETS 3D, ESCALA & PIPELINE (NECRO - VOID)

> **Documento Mestre de Modelagem, Rigging, Proporções e Exportação**  
> *Para Artistas 3D, Modeladores e Desenvolvedores do Universo do Vazio.*

---

## 🏛️ 1. O PADRÃO MÉTRICO DO DOMÍNIO (GRADE & MUNDO)

O motor Three.js do **necro - void** opera em uma grade isométrica contínua 2:1. Para que qualquer estrutura, criatura ou vegetação se encaixe harmonicamente sem parecer desproporcional, todos os modelos devem respeitar as seguintes unidades de mundo:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ 1 TILE DA GRADE (Célula Isométrica):      20.0 x 20.0 unidades              │
│ ALTURA DE CABANAS / CASAS PIONEIRAS:      12.0 a 14.0 unidades              │
│ VÃO LIVRE DA PORTA DAS CABANAS:            3.2 a 3.5 unidades de altura     │
│ VEGETAÇÃO (Pinheiros e Carvalhos):        18.0 a 22.0 unidades              │
│ TÚMULOS & PEDRAS DE COLETAS:               2.0 a 4.0 unidades               │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 👥 2. TABELA CANÔNICA DE ESCALAS DOS PERSONAGENS (NPCs)

A altura de um personagem é medida da sola dos pés até o topo do crânio (ou topo de adereço como cartola/elmo).

| Categoria / Papel | Altura Canônica no Jogo | Escala no Blender (Metros) | Função / Exemplo |
| :--- | :--- | :--- | :--- |
| **Humanoide Padrão (T1)** | **`2.40 unidades`** | **`1.80 m`** | Serviçal Cadavérico (Zumbi) |
| **Humanoide com Cartola/Elmo** | **`2.55 unidades`** | **`1.90 m`** (com cartola) | Mordecai (Arrastador de Corpos) |
| **Monstro Carniçal (T2)** | **`3.20 unidades`** | **`2.40 m`** | Esfolador Carniçal (Bancadas do Talho) |
| **Colosso / Guardião (T3)** | **`4.50 unidades`** | **`3.40 m`** | Guardião Ascenso (Manipulador de Fendas) |
| **Titã / Boss do Vazio** | **`6.50 a 8.50 unidades`** | **`5.0 a 6.5 m`** | Lordes do Abismo |

> 💡 **Nota Visual:** Um humanoide (`2.40u`) tem cerca de **1/5 da altura da casa** e passa sob o batente da porta (`3.4u`) com espaço de respiro acima da cabeça. É a proporção áurea de clássicos RTS (*Warcraft III*, *The Settlers*, *Age of Empires*).

---

## 🦴 3. REGRAS DE MODELAGEM E ORIGEM (BLENDER / 3D DCC)

Para evitar que o modelo tombe, afunde no chão ou tenha seus ossos desvinculados:

1. **Ponto de Origem (Pivot / Origin):**
   - O Pivot `(0, 0, 0)` do modelo e da Armature **DEVE ficar no solo (`Z=0` no Blender, `Y=0` no Three.js)**, exatamente no centro entre os calcanhares do personagem.
   - Pés rigorosamente encostados no chão `Z = 0`. Nunca modele o personagem com o pivô na cintura ou no peito!
2. **Orientação:**
   - **Frontal:** O personagem deve olhar para a frente (+Y no Blender, ou virado para a câmera frontal).
   - **Apply Transforms:** Antes de exportar, aplique **todas** as transformações no Blender (`Ctrl + A` -> *Apply All Transforms: Location, Rotation, Scale*). A escala no Blender deve estar em `(1.0, 1.0, 1.0)`.
3. **Contagem de Polígonos (Budget Tático WebGL):**
   - **Lacaios T1 e T2:** `1.500` a `4.000` triângulos (tris).
   - **Heróis / Mordecai / T3:** `3.500` a `7.000` triângulos.
   - **Evite densidade excessiva:** Como a câmera é isométrica distante, micro-detalhes de 20.000 polígonos apenas consomem memória GPU sem ganho estético.

---

## 💀 4. RIGGING, ESQUELETO E OSSOS (MIXAMO STANDARD)

O motor utiliza retargeting automático de animações baseado na hierarquia canônica do **Mixamo**:

1. **Nomes dos Ossos Obrigatórios (Hierarquia Canônica):**
   - `mixamorigHips` (Osso raiz móvel / pelvis)
   - `mixamorigSpine`, `mixamorigSpine1`, `mixamorigSpine2`
   - `mixamorigNeck`, `mixamorigHead`
   - `mixamorigLeftShoulder`, `mixamorigLeftArm`, `mixamorigLeftForeArm`, `mixamorigLeftHand`
   - `mixamorigRightShoulder`, `mixamorigRightArm`, `mixamorigRightForeArm`, `mixamorigRightHand`
   - `mixamorigLeftUpLeg`, `mixamorigLeftLeg`, `mixamorigLeftFoot`, `mixamorigLeftToeBase`
   - `mixamorigRightUpLeg`, `mixamorigRightLeg`, `mixamorigRightFoot`, `mixamorigRightToeBase`
2. **Limite Crítico de Pesos por Vértice (Weight Limit):**
   - **Máximo de 4 pesos por vértice** (`Weights -> Limit Total -> 4` no Blender Weight Paint).
   - O Three.js e WebGL suportam nativamente apenas 4 pesos de ossos por vértice (`skinIndex` / `skinWeight` são `vec4`). Mais de 4 pesos causam avisos no console e descontinuidade de vértices.
3. **Clonagem e SkeletonUtils:**
   - O código utiliza `SkeletonUtils.clone` para reatrelar as matrizes de bind (`bindMatrix` e `bindMode`) de forma que dezenas de clones possam animar independentemente sem compartilhar os mesmos ossos.

---

## 🎬 5. CLIPS DE ANIMAÇÃO CANÔNICOS

As criaturas do domínio compartilham o conjunto canônico de 5 gestos rúnicos:

| Nome do Clipe | Tipo | Taxa / Frames | Descrição |
| :--- | :--- | :--- | :--- |
| **`anim_idle`** | Loop | 60 fps / ~60 a 90 frames | Respiração suave, postura vigilante ou corcunda do Vazio. |
| **`anim_walk`** | Loop | 30 a 40 frames | Marcha tática ou arrasto de pernas cadavérico. |
| **`anim_work`** | Loop | 45 a 60 frames | Golpe com machado/enxada, dissecação na bancada ou canalização. |
| **`anim_attack`** | One-shot | 20 a 30 frames | Mordida, estocada de foice ou golpe visceral. |
| **`anim_death`** | One-shot | 30 a 50 frames | Desabamento cadavérico ao solo (termina sem looping). |

---

## 🎨 6. MATERIAIS & TEXTURAS (PBR READY)

1. **Configuração de Shader no Blender:**
   - Use o nó padrão **Principled BSDF**.
   - Conecte apenas:
     - **Base Color** (Textura Albedo/Diffuse em sRGB).
     - **Roughness** (0.65 a 0.85 para carne morta, couro e madeira velha).
     - **Metallic** (0.0 a 0.15 para orgânicos; 0.8 a 1.0 para armaduras).
     - **Normal Map** (Opcional, em espaço tangente).
2. **Formatos de Textura:**
   - Preferência para arquivos **PNG** ou **WebP** comprimidos.
   - Resolução ideal: `1024x1024` ou `512x512` para personagens de colônia.
3. **Atlas de Textura Compartilhado:**
   - Para os tiers padrão de zumbis, o projeto utiliza `WBA_GradientAtlas_Halloween_v1.png`.
   - Para personagens autorais com vestimentas detalhadas (como Mordecai), pastas modulares com texturas dedicadas ficam em `assets/characters/textures/<nome_personagem>/`.

---

## 📦 7. FORMATO DE EXPORTAÇÃO: GLB (.glb) vs FBX (.fbx)

> [!IMPORTANT]
> **RECOMENDAÇÃO ABSOLUTA: EXPORTAR EM `.GLB` (glTF 2.0 Binário)**

| Característica | FBX (Kaydara / ASCII) | GLB (glTF 2.0 Binário) |
| :--- | :--- | :--- |
| **Tamanho Médio** | 10 a 15 MB | **1.2 a 2.0 MB (até 85% menor)** |
| **Processamento CPU** | Lento (JavaScript precisa ler strings de texto) | **Instantâneo (carrega direto na VRAM via ArrayBuffer)** |
| **Carregamento no Jogo** | Trava o preloader em redes lentas | **Fluido em milissegundos** |
| **Suporte Three.js** | Exige `FBXLoader` pesado e codecs | Nativo do padrão web via `GLTFLoader` |

### Como Exportar no Blender para `.glb`:
1. Selecione a malha do personagem e o esqueleto (`Armature`).
2. Vá em `File -> Export -> glTF 2.0 (.glb/.gltf)`.
3. Na barra lateral direita:
   - **Format:** `glTF Binary (.glb)`.
   - **Include:** Marque `Selected Objects`.
   - **Transform:** `+Y Up` ativado.
   - **Geometry:** `Apply Modifiers` marcado.
   - **Armature:** `Export Deformation Bones Only` marcado.
   - **Animation:** `Export Animations` (Group by NLA Tracks ou Actions).

---

## 🗺️ 8. FLUXO DE INTEGRAÇÃO NO CÓDIGO (COMO REGISTRAR UM NOVO MODELO)

Quando você criar um novo modelo (ex: `tier2_esfolador.glb`), o fluxo de registro é direto:

### 1. Copiar o arquivo para a pasta de assets:
```
apps/town-builder/assets/characters/models/tier2_esfolador.glb
```

### 2. Registrar no catálogo de caminhos em `CharacterSystem3D.js`:
```javascript
this.paths = {
  models: {
    'servical': './assets/characters/models/tier1_cria_cadaverica.fbx',
    'arrastador': './assets/characters/models/tier1_arrastador_mordecai.fbx',
    'esfolador': './assets/characters/models/tier2_esfolador.glb', // <- Novo modelo aqui
    ...
  }
}
```

### 3. Vincular a altura canônica na tabela de escalas:
```javascript
const targetH = (modelKey === 'esfolador') ? 3.20 : (modelKey === 'arrastador' ? 2.55 : 2.40);
```

### 4. Sincronizar com o Bastião Macbunto:
```powershell
scp -i $env:USERPROFILE\.ssh\raven_node_ed25519 -r apps/town-builder/* desktop@192.168.15.42:~/raven/apps/town-builder/
```

O motor cuidará do resto: normalização de escala automática, re-vinculação dos ossos no clone, atlas de textura, sombras e animações de caminhada e trabalho sincronizadas com a IA da colônia.
