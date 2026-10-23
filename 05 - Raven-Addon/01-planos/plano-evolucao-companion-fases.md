# 📜 PLANO DE EVOLUÇÃO — COMPANION IA & ENTIDADE 3D

> **Status:** 🟢 ATIVO & OPERACIONAL  
> **Documento Vinculado:** `sistema-companion-ia.md`  
> **Data:** Setembro de 2026  
> **Motor:** Godot Engine 4.7.2 + Multi-Provedor (Groq Cloud / Google Gemini / Ollama Local)

---

## 🎯 Visão Geral

Este plano estabelece a evolução multidimensional da **Companion IA**, transformando-a de uma assistente de diálogo e coleta passiva em um ser vivo ancorado ao espaço físico, com percepção sensorial do mundo 3D, utilidade tática no combate visceral de Port Blackwood, capacidade de interação física com móveis (Smart Markers), sonorização orgânica por banco de áudios, navegação com desvio físico e manipulação de objetos do cenário.

---

## 📊 Matriz de Prioridade e Complexidade

| Módulo | Funcionalidade | Complexidade / Nível | Status |
| :--- | :--- | :---: | :---: |
| **Módulo 1** | **Smart Markers (Cadeira, Cama, Móveis & Animações FBX)** | 🔴 **NÍVEL ALTO** | ✅ **CONCLUÍDO (FSM, Tweens & Brain)** |
| **Módulo 2** | **Percepção Sensorial Espacial (RayCast, Sentinela & Coleta Adaptativa)** | 🔴 **NÍVEL ALTO** | ✅ **CONCLUÍDO (Viewer, Sentinela, Crouch/Jump)** |
| **Módulo 3** | **Suporte Tático em Combate (Stun de Luz, Círculo de Sanidade & Vácuo)** | 🟡 **NÍVEL MÉDIO** | 🟡 Disponível para Início |
| **Módulo 4** | **Síntese de Voz Orgânica (Banco de Sons & Vocalizações)** | 🟢 **NÍVEL BAIXO** | 🔵 Absorvido → `Docs_woi/04 - Planos/plano-evolucao-audio-raven-banco-sons.md` |
| **Módulo 5** | **Afinidade, Perfil Markdown & Batismo In-Game** | 🟢 **NÍVEL BAIXO** | ✅ **CONCLUÍDO (Profile .md, Naming & Trust)** |
| **Módulo 6** | **Navegação 3D, Desvio Físico & Portas Dinâmicas** | 🔴 **NÍVEL ALTO** | ✅ **CONCLUÍDO (OverworldNavManager & DoorInteractor)** |
| **Módulo 7** | **Manipulação e Transporte Físico de Cenário (Carry & Relocate)** | 🔴 **NÍVEL ALTO** | ✅ **CONCLUÍDO (FSM de Transporte, Socket & Aliases)** |

---

## 🔴 MÓDULO 1: Smart Markers & Interação com Móveis [NÍVEL ALTO]

### 1.1 Objetivo
Permitir que a companheira execute ordens de locomoção e permanência em pontos específicos do cenário (sentar na cadeira do estúdio, deitar na cama de Elias, ajoelhar diante de altares), alinhando suavemente seu corpo à orientação do móvel e alternando para poses estáticas/cíclicas.

### 1.2 Entregáveis & Arquitetura
1. **Âncoras de Cenário (`Marker3D`):**
   - `Marker_Cadeira`: Posição no assento da cadeira; orientação (-Z) para a frente do assento.
   - `Marker_Cama`: Posição no colchão; orientação (-Z) para os pés da cama.
   - Grupo comum: `smart_markers`.
   - Metadados nos Markers: `smart_id` (`"cadeira"`, `"cama"`), `target_anim` (`"sit_idle"`, `"lie_idle"`).
2. **Assets de Animação FBX (Mixamo / Esqueleto `female_01`):**
   - `Sitting Idle` (Cadeira - descanso sentada)
   - `Stand To Sit` / `Sit To Stand` (Transições)
   - `Lying Down Idle` / `Sleeping Idle` (Cama - repouso)
   - `Stand To Lie` / `Lie To Stand` (Transições)
   - Pasta de destino: `WHISPER-GODOT/npcs/female_01/animations/`
3. **Máquina de Estados de Interação (`CompanionEntity.gd`):**
   - Estados: `FOLLOW_PLAYER`, `NAVIGATING_TO_MARKER`, `ALIGNING_TWEEN`, `SEATED`, `RESTING`.
   - Interpolação via `create_tween()` para fazer o snap milimétrico de `global_position` e `global_rotation.y` ao chegar a menos de 0.5m do Marker.
4. **Acionamento via IA (`CompanionAgentBrain.gd`):**
   - Reconhecimento de comandos de linguagem natural (*"sente-se"*, *"descanse na cama"*, *"venha aqui"*).
   - Emissão de tags: `[ACTION:sit, target="cadeira"]`, `[ACTION:rest, target="cama"]`, `[ACTION:stand]`, `[ACTION:follow]`.

---

## 🔴 MÓDULO 2: Percepção Sensorial Espacial [NÍVEL ALTO]

### 2.1 Objetivo
Conferir à IA consciência visual e espacial do que Elias está fazendo e do ambiente ao seu redor, quebrando a barreira de assistente cega.

### 2.2 Entregáveis & Arquitetura
1. **Integração com o `ObjectViewerManager` (Visão de Itens):**
   - Quando Elias examina um item em 3D (documento, frasco de alquimia, nota ou crânio), o evento `viewer_opened(item_id, metadata)` notifica o `CompanionAgentBrain`.
   - Na próxima interação ou de forma espontânea, a IA comenta sobre a história secreta daquele objeto (*"Esse símbolo... Abner costumava gravá-lo quando temia os sussurros do esgoto."*).
2. **Sentinela Traseira & Alerta de Emboscada (Back-Awareness):**
   - Lançamento de checagem espacial de perigo no porão (`porao.tscn`):
     - Um cone de detecção traseiro monitora se monstros do grupo `monsters`/`enemies` estão a menos de 4.0 metros e fora do campo de visão da câmera de Elias (`PlayerCamera`).
   - Disparo de aviso urgente no chat e áudio de alerta:
     - *"Elias, atrás de você! Algo rasteja nas sombras!"*

---

## 🟡 MÓDULO 3: Suporte Tático em Combate [NÍVEL MÉDIO]

### 3.1 Objetivo
Tornar a companheira um recurso tático ativo nas arenas de combate e incursões no porão, sem torná-la overpower ou quebrar o clima de horror de sobrevivência.

### 3.2 Entregáveis & Arquitetura
1. **Luz Eclíptica (Stun do Vazio):**
   - Habilidade com cooldown (ex: 45 segundos) acionada por comando de voz/chat ou automaticamente quando a saúde/sanidade de Elias cai para nível crítico.
   - Emite um pulso de luz volumétrica com partículas negras/douradas (`GPUParticles3D`).
   - Aplica estado de atordoamento (`hit_stun`) nos ghouls e corrompidos em um raio de 5 metros por 3.5 segundos.
2. **Círculo Ritual de Sanidade (Sanctuary):**
   - A companheira desenha um sigilo efêmero no chão.
   - Se Elias permanecer dentro do raio de 2.5 metros durante o canalizador, recupera gradualmente até 15 pontos de Sanidade.
3. **Super-Vácuo de Munição e Essências:**
   - Durante combate ativo (`CombatController.is_combat_active()`), o raio de vácuo magnético de drops expande para 12 metros, puxando cartuchos e sangue coagulado diretamente para reabastecer o arsenal do jogador.

---

## 🟢 MÓDULO 4: Síntese de Voz Orgânica (Banco de Sons) [NÍVEL BAIXO]

> **⚠️ ABSORVIDO (Set/2026):** este módulo foi consolidado em `Docs_woi/04 - Planos/plano-evolucao-audio-raven-banco-sons.md` ("Voz Viva da Raven"), que corrige os problemas da auditoria do Companion — paths mortos do fallback estático, ausência de bus de voz dedicado (auto-reflexo de sobressalto), falta de cadência anti-repetição, origem do som nos pés e sinapse reutilizada de `[INTENCAO]` + digest sensorial (em vez de canal novo). **Manter este texto apenas como registro histórico.**

### 4.1 Objetivo
Dar voz à companheira de forma imediata, sem a latência e os custos de APIs externas de Text-To-Speech contínuo, utilizando um banco de sons cuidadosamente desenhado para a atmosfera gótica.

### 4.2 Entregáveis & Arquitetura
1. **Estrutura do Banco de Áudio (`res://WHISPER-GODOT/assets/audio/voice/companion/`):**
   - **Afirmações / Concordância:** `yes_01.ogg` a `yes_04.ogg` (murmúrios suaves, *"Sim"*, *"Como desejar"*).
   - **Sussurros Místicos:** `whisper_01.ogg` a `whisper_03.ogg` (sussurros etéreos para abertura de mensagens).
   - **Alertas / Sobressalto:** `gasp_01.ogg`, `alert_01.ogg` (respiração presa ao detectar monstros).
   - **Afeto / Alívio:** `sigh_01.ogg`, `gasp_soft_01.ogg` (ao receber ordens carinhosas ou sentar).
2. **Emissor 3D Posicional (`AudioStreamPlayer3D`):**
   - Anexado ao osso da cabeça (`mixamorig_Head`) da `CompanionEntity`.
   - Modulação dinâmica de `pitch_scale` (entre 0.95 e 1.05) para garantir que nenhum som soe repetitivo.
3. **Sincronia com a Interface de Chat:**
   - Ao iniciar o efeito *typewriter* de uma resposta da IA, toca aleatoriamente um som correspondente à intenção da frase.

---

## 🟢 MÓDULO 5: Afinidade & Corrupção Dinâmica [NÍVEL BAIXO]

### 5.1 Objetivo
Construir uma sensação de vínculo e evolução psicológica entre Elias e a companheira ao longo dos dias em Port Blackwood.

### 5.2 Entregáveis & Arquitetura
1. **Métrica de Afinidade (`affinity_level: int` de 0 a 100):**
   - Armazenada em `GameState.flags["companion_affinity"]`.
   - Aumenta ao conversar, pedir assistência, completar rituais de tatuagem com sucesso ou passar tempo junto no estúdio.
2. **Camadas de Diálogo e Lore:**
   - **Nível 0-30 (Distante/Cautelosa):** Trata Elias formalmente como tatuador; respostas breves e enigmáticas.
   - **Nível 31-70 (Aliada Leal):** Expressa preocupação com a sanidade dele, dá dicas sobre clientes suspeitos.
   - **Nível 71-100 (Pacto Íntimo):** Revela segredos íntimos sobre quem ela foi antes de ser consumida pelo Vazio e a verdadeira natureza de Abner.
3. **Reflexo Visual da Corrupção de Elias:**
   - Quando a Sanidade de Elias estiver abaixo de 20%, a companheira absorve parte da loucura: seus olhos ganham brilho violáceo escuro e veias de tinta negra pulsam em suas têmporas via parâmetro de shader.

---

## 🔴 MÓDULO 6: Navegação 3D, Desvio Físico & Portas Dinâmicas [NÍVEL ALTO]

### 6.1 Objetivo
Permitir que a entidade transite por todo o overworld de forma inteligente, contornando móveis altos e baixos e abrindo portas físicas do cenário sem intervenção do jogador.

### 6.2 Entregáveis & Arquitetura
1. **Gerenciador de NavMesh em Runtime (`OverworldNavManager.gd`):**
   - Varredura de colisão estática na raiz da cena (`current_scene`), considerando paredes e móveis.
   - Cache persistente acelerado (`user://overworld_navmesh_v4.res`).
   - `agent_radius = 0.55m`, `cell_size = 0.2m`.
2. **Componente Modular de Portas (`DoorInteractor.gd`):**
   - Detecção omnidirecional em raio de 2.4m para portas do grupo `"door_dynamic"`.
   - Invocação de `request_npc_open()` e desativação instantânea de colisão no frame zero em `Door.gd`.
3. **Sensores de Ombro e Altura Tripla (`CompanionEntity.gd`):**
   - Varredura em `y = 0.35m`, `0.9m` e `1.4m` para evitar colisões com quinas de mesas e bancadas.
   - Fallback de segurança com stuck teleport após 0.5s bloqueada.

---

## 🔴 MÓDULO 7: Manipulação e Transporte Físico de Cenário [NÍVEL ALTO]

### 7.1 Objetivo
Permitir que a companheira pegue objetos do estúdio (ex.: `vassoura_coletavel`) e os transporte fisicamente até marcadores de destino (ex.: `deposito`), liberando-os no chão ao término.

### 7.2 Entregáveis & Arquitetura
1. **FSM de Transporte (`CompanionEntity.gd`):**
   - `APPROACH_PROP_TRANSPORT` -> `CARRYING_PROP_TO_DESTINATION` -> `PLACING_PROP_AT_DESTINATION`.
2. **Socketing de Mão e Blindagem de Vácuo:**
   - Fixação no osso `mixamorig_RightHand` e desativação temporária dos colisores físicos do prop.
   - Proteção do loop magnético `_execute_vacuum_pulse()` para ignorar o objeto sob transporte ativo.
3. **Orquestração e Resolução Semântica:**
   - Tag `[TRANSPORT:item=vassoura_coletavel|to=deposito]`.
   - Resolução de marcadores tolerante a acentos e sinônimos (`deposito`, `depósito`, `armazem`, `armazém`, `estoque`).
