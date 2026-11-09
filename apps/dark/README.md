# 🏙️ CÓLERA / MALICE (`dark`) · SURVIVAL HORROR ISOMÉTRICO & CICLO ZOMBONK

> **Status do Núcleo:** Operacional · Orquestrado Soberanamente via BONE Studio  
> **Versão da Arquitetura:** `v3.0.0-SAFEHOUSE-LOOP`  
> **Motor Visual:** Three.js r128 (`PerspectiveCamera` Orbital com Look-Ahead Frontal & Rig FBX SkinnedMesh)  
> **Padrão de Autoria:** Data-Driven via [`sector_00_safehouse.json`](file:///C:/Users/marcu/Raven/apps/dark/data/maps/sector_00_safehouse.json) (Mapa 00: Casa do Protagonista) & [`sector_01_quarantine.json`](file:///C:/Users/marcu/Raven/apps/dark/data/maps/sector_01_quarantine.json) (Mapa 01: Setor de Quarentena)  
> **Hospedagem & Prova:** `http://192.168.15.42:8080/apps/dark/`  

---

## 🌒 1. Visão Geral e Loop Diegético ("Zero-Menu Extraction Loop")

**Cólera / Malice (`dark`)** une o horror visceral do GDD (*Ciclo de Talho, Pulso Cardíaco e Penumbra Noir*) à engenharia tática de **Zombonk**:
- **Zero Main Menu:** O jogo inicia diretamente dentro do **Mapa 00: A Casa do Protagonista (`sector_00_safehouse.json`)**, sem telas de título artificiais.
- **Refúgio Físico Interativo:** Dentro da casa, o sobrevivente caminha sobre o assoalho de madeira e ladrilho frio, interagindo fisicamente (`[E]`) com o **Cofre & Arsenal**, a **Bancada de Talho & Química**, o **Colchão & Rádio** e a **Porta Blindada para a Rua**.
- **Incursão & Extração Sem Reload:** Ao cruzar a porta da frente (`[E]` ou botão rápido no HUD), o motor limpa o grafo 3D e carrega o **Setor 01: Zona de Quarentena (`sector_01_quarantine.json`)** — e retorna à Casa com o saque persistido em `localStorage` após a extração no Portão Norte.

```mermaid
flowchart LR
    subgraph MAP_00 ["🏠 Mapa 00: Casa do Protagonista (sector_00_safehouse.json)"]
        SPAWN["Despertar no Quarto (-3, 0, -2)"] --> STASH["🔫 Cofre & Arsenal [E]"]
        SPAWN --> BENCH["🔪 Bancada de Talho & Química [E]"]
        SPAWN --> BED["📻 Colchão & Rádio [E]"]
        STASH --> DOOR["🚪 Porta da Rua [E] (0, 0, 5)"]
        BENCH --> DOOR
    end

    subgraph MAP_01 ["⛈️ Mapa 01: Setor 01 Quarentena (sector_01_quarantine.json)"]
        DOOR ==>|switchMap Sem Reload| STREET["Incursão Urbana (Horda FBX + Loot)"]
        STREET --> BARREL["🛢️ Tambores Explosivos & Fire-Patch"]
        STREET --> CARDS["⚡ Carta 1-de-3 em Campo (Adaptação Somática)"]
        BARREL --> EXTRACT["🏃 Zona de Extração Norte (0, 0, -10.2)"]
        CARDS --> EXTRACT
    end

    EXTRACT ==>|Relatório da Run + Persistência| SPAWN
```

---

## 🏛️ 2. Solo Híbrido (`terrainGrid` 24x24) — Interior Residencial & Rua Noir

Cada mapa carrega uma matriz `terrainGrid` de $24 \times 24$ células ($2.0 \times 2.0\text{ m}$ por célula, $48 \times 48\text{ m}$ totais), renderizada com **1 Draw Call por material** via `THREE.InstancedMesh`:

| Camada | Tipo de Solo (`DARK_TERRAIN`) | Cor Hex | Roughness / Metalness | Uso Canônico |
| :--- | :--- | :--- | :--- | :--- |
| **Interior (Casa)** | `assoalho_madeira` | `#2b1e16` | `0.78 / 0.05` | Quarto e sala de estar da Casa do Protagonista |
| **Interior (Casa)** | `ladrilho_frio` | `#222a33` | `0.45 / 0.16` | Cozinha improvisada e área de talho visceral |
| **Interior (Casa)** | `tapete_gasto` | `#3b171e` | `0.94 / 0.02` | Área central de descanso e leitura de mapas |
| **Interior (Casa)** | `concreto_interno` | `#1e232b` | `0.85 / 0.10` | Hall blindado e depósito de munições |
| **Exterior (Rua)** | `calcada` | `#262d3b` | `0.90 / 0.05` | Passeio de concreto e varanda frontal |
| **Exterior (Rua)** | `asfalto` | `#181c24` | `0.85 / 0.08` | Via pública do Setor de Quarentena |
| **Exterior (Rua)** | `faixa` | `#786024` | `0.65 / 0.05` | Sinalização viária amarela desbotada |
| **Exterior (Rua)** | `oleo` | `#090b10` | `0.12 / 0.85` | Poças especulares escorregadias |
| **Exterior (Rua)** | `sangue` | `#450a14` | `0.28 / 0.10` | Rastro de carniça e zonas de expurgo |

---

## 🎥 3. Câmera Orbital Tática & Combate em Duas Camadas (Zombonk Engine)

### 3.1 Rig Orbital com Look-Ahead Frontal (`computeOrbitPose`)
* **Perspectiva Tática (`FOV 42°`):** Substitui a câmera estática por um rig orbital parametrizado por `phi` (yaw), `pitch` ($34^\circ\text{ a }68^\circ$) e `dist` ($8.5\text{ m a }28\text{ m}$).
* **Look-Ahead Frontal ($4.0\text{ m}$):** O ponto focal projeta-se à frente do sobrevivente e na direção da mira (`aimLeadDist = 1.3m`), posicionando o personagem no terço inferior da tela e ampliando o campo de visão sobre a rua.
* **Cutaway Automático da Casa:** Enquanto o sobrevivente está no interior da Casa (`sector_00_safehouse`), as paredes sul e leste ficam automaticamente translúcidas (`opacity: 0.28`), garantindo visibilidade total das estações.
* **Texel-Snapped Shadows (`anchorSun`):** A luz direcional do luar acompanha o sobrevivente ancorada em passos de $0.5\text{ m}$, eliminando *shadow swimming*.

### 3.2 Combate Híbrido em Duas Camadas + "A Rua é a Arma"
1. **Camada 1 — Varredura Melee por Aproximação (`triggerMeleeSweep`):**
   - Arco frontal de $125^\circ$ com alcance de $2.65\text{ m}$, onda de choque 3D (`spawnSlashArcFX`) e repulsão física (`bonkContact` de $1.90\text{ m}$) que impede o jogador de ser cercado sem saída.
   - Acionado automaticamente em modo `AUTO` quando infectados entram no raio crítico ou manualmente via `[ESPAÇO]` / botão `🪓 GOLPE`.
2. **Camada 2 — Disparo Balístico com Lock-On (`findPriorityTarget`):**
   - Retículo 3D dinâmico (`targetLockRing`) nos pés do infectado prioritário, rastro balístico 3D (`spawnBulletTracerFX`), flash emissivo na malha FBX (`flashTargetMesh`) e tags flutuantes (`💥 CRIT!`, `🪓 BONK!`, `💀 ABATIDO!`).
3. **Armadilhas Ambientais ("A Rua é a Arma"):**
   - **Tambores de Combustão Explosivos (`triggerBarrelExplosion`):** Disparar contra tambores (`dark_tambor_combustao_1x1`) detona uma onda de choque num raio de $4.8\text{ m}$ e cria uma zona de incêndio persistente (`firePatches`) por $10\text{ s}$ que incinera infectados no gargalo.
4. **Cartas de Adaptação Somática 1-de-3 (`#upgradeCardsModal`):**
   - Ao abater infectados na incursão, o sobrevivente escolhe 1 entre 3 aprimoramentos táticos em campo (*Munição Ponta-Oca*, *Lâmina de Açougueiro* ou *Adrenalina Sintética*).

---

## 🎮 4. Controles & Atalhos Táticos

| Tecla / Input | Ação no Mundo Físico |
| :--- | :--- |
| `W`, `A`, `S`, `D` | Movimentação vetorial alinhada ao ângulo `phi` atual da câmera orbital |
| `Botão Direito + Arrastar` | Orbitar câmera livremente (`phi` horizontal e `pitch` vertical) |
| `Scroll do Mouse` | Zoom exponencial suave ($8.5\text{ m} \leftrightarrow 28.0\text{ m}$) |
| `Q` / `C` | Girar câmera orbital para a esquerda / direita |
| `Botão Esquerdo do Mouse` | Disparo balístico 9mm (mira assistida no alvo travado ou direção do cursor) |
| `ESPAÇO` | Golpe de aproximação melee ($125^\circ$) com knockback |
| `E` | Interagir com Estações da Casa (Cofre, Bancada, Cama, Porta) / Saquear / Talhar Cadáver |
| `TAB` / `I` | Abrir Modal de Inventário Tático & Cofre do Refúgio |
| `V` | Alternar Modo de Combate Automático (`AUTO` $\leftrightarrow$ `MANUAL`) |
| `F` | Ligar / Desligar Lanterna Tática |
| `R` | Recarregar Pistola 9mm |
