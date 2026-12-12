# 🩸 PLANO MASTER: CÓLERA / MALICE (`dark`) · O HORROR URBANO NOIR BRUTALISTA

> **Status:** 🟢 CONSAGRADO (Fases 1, 2, 3, 4, 5 & 6 Operacionais) · ROADMAP v3.0 ATIVO  
> **Data:** 2026-11-08  
> **Autor:** O Arquiteto do Vazio & Raven Engine Team  
> **Alvos Primários:** `apps/dark/`, `apps/fbx-forge/`, `04 - Estacao/` e Compilador Godot 4  
> **Ambiente Ativo:** `http://192.168.15.42:8080/apps/dark/` & `http://192.168.15.42:8080/apps/fbx-forge/`  

---

## 🏛️ 1. Visão Geral e Filosofia Arquitetural

O projeto **Cólera / Malice (`dark`)** representa a expansão do ecossistema Raven para o território do Survival Horror tático dos anos 90, fundindo a opressão visual de Clive Barker com a cadência mecânica de clássicos como *Resident Evil* clássico, *Silent Hill* e *Alien Swarm*, sob perspectiva isométrica dimétrica 2:1.

O motor visual e o pipeline de autoria se sustentam sobre três alicerces soberanos:
1. **O Orquestrador Soberano (BONE FBX Forge v2.5.0):**
   - Autoria visual de setores, quarteirões e interiores urbanos.
   - Desacoplamento dogmático: `node.name` (rótulo mutável da hierarquia) vs `userData.modelId` (identificador imutável do modelo 3D).
2. **O Grafo de Cena Data-Driven (`sector_01_quarantine.json`):**
   - Eliminação de dados embutidos no código (*zero hardcoding*). O mapa é um documento serializado contendo nós, pontos de iluminação PBR e parâmetros de quarentena.
3. **O Motor de Execução Malice (`apps/dark/js/main.js`):**
   - Renderizador Three.js r128 com câmera isométrica ortográfica 2:1 em tempo real.
   - Sistema de iluminação de 5 fontes com sombras suaves de alta fidelidade (`PCFSoftShadowMap`).
   - Monitor cardíaco somático e anel diegético de propagação acústica.

---

## 🧬 2. Diagrama de Fluxo do Ecossistema Unificado

```mermaid
flowchart TD
    subgraph BONE_STUDIO ["1. BONE FBX FORGE (ORQUESTRADOR DE CENAS)"]
        MANIFEST["manifesto_dark.json<br>(16 Peças Canônicas)"] --> CATALOG["AssetCatalog.selectGame('dark')"]
        CATALOG --> PALETTE["Doca de Peças (INFRA, ADERECOS, CONQUISTA, LEGIAO, TERRENOS)"]
        PALETTE --> VIEWPORT["Viewport 3D Euclidiano & Snapping"]
        VIEWPORT --> SCENE_DOCK["Scene Dock & Inspector (node.name editável)"]
        SCENE_DOCK --> SERIALIZER["MapSerializer.js (userData.modelId imutável)"]
        SERIALIZER --> MAP_JSON["apps/dark/data/maps/sector_01_quarantine.json"]
        SERIALIZER --> GODOT_TSCN["Exportação Godot 4.3+ (.tscn)"]
    end

    subgraph ASSETS ["2. FORJA DE ATIVOS (.GLB)"]
        GLTF_FORGE["Gerador Binário GLTFExporter"] --> GLB_FILES["16 Modelos 3D (.glb)<br>em apps/dark/assets/models/"]
    end

    subgraph DARK_RUNTIME ["3. MALICE RUNTIME (SURVIVAL HORROR CLIENT)"]
        MAP_JSON --> MAP_LOADER["loadSceneMap() & buildSceneFromMap()"]
        GLB_FILES --> MAP_LOADER
        MAP_LOADER --> RENDER_SCENE["Grafo de Cena Three.js"]
        RENDER_SCENE --> CAM_SYSTEM["OrthographicCamera 2:1 (Lerp no Avatar)"]
        RENDER_SCENE --> LIGHT_SYSTEM["5 Luzes PBR (Moonlight, Lanterna, Sódio, Fogo, Ambiente)"]
        RENDER_SCENE --> AUDIO_PULSE["WebAudio (Batimentos Cardíacos & Disparos)"]
        RENDER_SCENE --> NOISE_RING["Anel Diegético de Ruído Visual"]
        RENDER_SCENE --> HUD_SOMATIC["Monitor Cardíaco (BPM 60-180) & Evisceração"]
    end
```

---

## 🎯 3. As Conquistas Consagradas (Fases 1 e 2 Concluídas)

### 🩸 FASE 1: O Desacoplamento Dogmático & Governança no BONE
1. **Desacoplamento de Instância vs Recurso (`apps/fbx-forge/js/core/MapSerializer.js`):**
   - Corrigido o erro arcaico onde `child.name` determinava o caminho do `.glb`. Agora, `child.userData.modelId` ou `child.userData.path` é o fiel condutor da carga do ativo.
   - Qualquer nó (ex: `talho_disp_gaiola_suspensa_2x2` ou `Muro_Norte_01`) pode ser renomeado para fins de roteiro ou hierarquia sem romper a malha nem o Godot.
2. **Registro de Cólera / Malice na Governança (`apps/fbx-forge/js/core/ProjectGovernance.js`):**
   - Projeto `dark` registrado como cidadão de primeira classe com cena ativa `setor_01_quarentena` apontando para `/apps/dark/data/maps/sector_01_quarantine.json`.
3. **Seletor de Projeto e Splash Launcher Atualizados:**
   - Adicionado Card "Cólera / Malice · Noir Brutalista 90s" no Splash Screen e seletor ativo nos cabeçalhos soberanos.
   - Corrigida a condição de corrida assíncrona com `await this.catalog.selectGame(newGame)` em `apps/fbx-forge/js/main.js`.

---

### 🧱 FASE 2: Forja do Códice de Peças & Inicialização Data-Driven
1. **Manifesto Canônico do Malice (`apps/dark/data/manifesto_dark.json`):**
   - 16 peças estruturadas com IDs formais, footprints, dimensões métricas e categorias góticas:
     - `INFRA`: `dark_muro_concreto_2x1`, `dark_muro_concreto_canto_1x1`, `dark_grade_arame_2x1`, `dark_portao_garagem_ferro_2x1`, `dark_calcada_meiofio_1x1`.
     - `ADERECOS`: `dark_poste_vapor_sodio_1x1`, `dark_tambor_combustao_1x1`, `dark_barricada_sacos_areia_2x1`, `dark_carro_abandonado_2x2`, `dark_lixeira_conteiner_2x1`.
     - `CONQUISTA`: `dark_caixa_municao_militar_1x1`, `dark_armario_medico_parede_1x1`, `dark_cadaver_soldado_1x1`.
     - `LEGIAO`: `dark_infectado_cambaleante_1x1`, `dark_infectado_corredor_1x1`.
     - `TERRENOS`: `dark_asfalto_rachado_1x1`.
2. **Forja Real de 16 Arquivos Binários `.glb` (`apps/dark/assets/models/`):**
   - Forjadas malhas 3D procedurais e exportadas via `GLTFExporter` diretamente em formato binário `.glb` no disco local e sincronizadas com o bastião Macbunto.
3. **Cena Persistente do Setor 01 (`apps/dark/data/maps/sector_01_quarantine.json`):**
   - 14 nós físicos posicionados no espaço euclidiano, 5 luzes calibradas e configuração de spawn do sobrevivente.
4. **Refatoração do Malice Runtime (`apps/dark/js/main.js`):**
   - Substituída a rotina legada `initCityBlock()` por `loadSceneMap()` com suporte assíncrono a `GLTFLoader`.
   - Fallback resiliente garantindo que o jogo inicie mesmo em caso de falha de rede.

---

## 🚀 4. Roadmap v3.0: As 5 Próximas Frentes de Evolução

```mermaid
timeline
    title Roteiro Estratégico de Evolução · Cólera / Malice
    Evolução 1 : Terreno Celular 24x24 : terrainGrid de Asfalto e Meio-Fio : Integração no BONE
    Evolução 2 : Oclusão Real & Fog of War : Cone da Lanterna 60 graus : Raycast de Muros e Inimigos Oclusos
    Evolução 3 : FSM de Horda Reativa : Reação ao Anel Diegético de Ruído : Estados Idle, Investigar e Caçar
    Evolução 4 : Gaveta de Saque Contextual : Interação [E] com Corpos e Armários : Inventário e Evisceração
    Evolução 5 : Compilador Godot 4.3+ : Exportação TSCN Completa : Shaders PBR e Colisores Nativos
```

### 1. Grelha Celular 24x24 (`terrainGrid`) Urbana
- **Objetivo:** Substituir o plano de asfalto contínuo por uma grade $24 \times 24$ células ($2.0 \times 2.0\text{ m}$) semelhante à de `apps/town-builder`.
- **Tiles Canônicos:** Asfalto rachado, meio-fio de calçada, bueiros com vapor subindo, faixas de pedestre desgastadas e poças de óleo com reflexo metálico.
- **Edição no BONE:** Ferramenta de pintura de terreno integrada ao BONE para desenhar quarteirões e ruas com facilidade.

### 2. Oclusão Real & Névoa de Guerra (Fog of War Real)
- **Objetivo:** O survival horror exige que o desconhecido permaneça oculto até que a luz o revele.
- **Lógica de Visibilidade:**
  - Inimigos fora do cone frontal da lanterna ($\ge 60^\circ$) e a mais de $2.0\text{ m}$ do sobrevivente têm sua malha escondida (`mesh.visible = false`).
  - Oclusão por muros: Traçado de raio (`Raycaster`) entre o avatar e o alvo hostil; caso haja colisão intermediária com um muro de concreto, o infectado não é renderizado.
  - O jogador continua ouvindo seus passos no áudio espacial e vendo o pulso vermelho no anel diegético de som, gerando tensão genuína.

### 3. FSM de Horda Reativa à Propagação Sonora
- **Objetivo:** Os infectados não devem agir de forma pré-programada, mas responder dinamicamente ao ruído ambiente.
- **Estados da FSM:**
  - `IDLE / PENUMBRA`: Vagando lentamente ou imóveis na escuridão.
  - `INVESTIGATING`: Atraídos pelo ponto de origem de um ruído (passos correndo, recarga de munição ou tiro).
  - `PURSUIT`: Perseguição direta ao avistarem o sobrevivente dentro do cone de luz.
  - `FRENZY / LUNGE`: Salto agressivo de curto alcance causando dano somático e elevando o BPM para $> 140$.

### 4. Gaveta de Saque Contextual & Ciclo de Coleta
- **Objetivo:** Conectar os nós `dark_cadaver_soldado_1x1` e `dark_armario_medico_parede_1x1` ao sistema de sobrevivência.
- **Mecânica:**
  - Ao aproximar-se ($\le 1.8\text{ m}$), o HUD exibe prompt `[E] REVISTAR CORPO` ou `[E] ABRIR ARMÁRIO`.
  - Disparo de um mini-painel retrátil DOM com tempo de abertura (2 segundos de vulnerabilidade).
  - Adição de munição 9mm/12GA e kits de hemostasia ao inventário do sobrevivente.

### 5. Compilação para Godot 4.3+ (`.tscn`)
- **Objetivo:** Permitir que o mapa concebido e orquestrado no BONE seja exportado diretamente como uma cena de alta fidelidade para o motor Godot 4.
- **Mapeamento:**
  - Muros e barricadas exportados com nós `StaticBody3D` e `CollisionShape3D` (BoxShape3D).
  - Luzes do mapa convertidas para nós nativos `DirectionalLight3D`, `OmniLight3D` e `SpotLight3D`.
  - Player spawn gerando um nó `CharacterBody3D` pronto para vinculação com os scripts GDScript do projeto `abismo`.

---

## 🔬 5. Critérios de Prova e Validação

| Subsistema | Comando de Prova | Critério de Sucesso |
| :--- | :--- | :--- |
| **BONE Studio** | Navegação em `http://192.168.15.42:8080/apps/fbx-forge/` | Carrega 16 peças do Malice, cena `MasterScene_DARK_SETOR_01_QUARENTENA` com 14 nós na doca. |
| **Malice Runtime** | Navegação em `http://192.168.15.42:8080/apps/dark/` | Execução fluida a 60 FPS, 14 nós carregados via `loadSceneMap()`, 5 luzes ativas, lerp na câmera e som WebAudio. |
| **Testes de Mão** | `ssh -i "$env:USERPROFILE\.ssh\raven_node_ed25519" desktop@192.168.15.42 "systemctl is-active raven-mao ssh"` | Ambos retornam `active`. |
| **Código Limpo** | `npm run build` em `apps/dark/` e `apps/fbx-forge/` | Build Vite com zero erros e zero dependências circulares. |
