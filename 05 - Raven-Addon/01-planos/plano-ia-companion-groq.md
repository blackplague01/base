# 📜 PLANO DE ARQUITETURA: AGENTE DE DESENVOLVIMENTO IN-GAME (COMPANION IA)

> 📦 **ARQUIVADO** em `concluidos/` (Set/2026) — **suplantado** pelo cérebro multi-provedor (DeepSeek + cascata Gemini/Groq/OpenCode) e chat in-game entregues via `plano-evolucao-companion-fases.md` — ver `README.md` em `01-planos/`

**Documento:** `plano-ia-companion-groq.md`  
**Autor:** Arquiteto do Vazio & Marcus  
**Versão:** 1.0  
**Stack:** Godot 4.7.2 (GL Compatibility) / Groq Cloud API (OpenAI Compatible) / `groq/compound` / GDScript  

---

## 🎯 1. VISÃO GERAL E PROPÓSITO

Transformar o companion de debug (`female_01`) em um **Agente de Desenvolvimento In-Game e Assistente Conversacional**. O objetivo é permitir que o desenvolvedor converse diretamente com a companion através de uma interface de chat rápida, com respostas em sub-segundo geradas na nuvem (Groq `groq/compound`), com consciência em tempo real do estado do jogo (`GameState`) e capacidade de executar animações e comandos físicos no mundo 3D.

### Pilares Fundamentais:
1. **Zero Carga no Hardware Local:** Nenhuma inferência roda na máquina local; todo o processamento de linguagem natural ocorre via chamadas assíncronas HTTP na infraestrutura de LPU do Groq (~300ms–600ms de latência).
2. **Isolamento de Input (FPS Safe):** Abertura do chat congela a câmera/mouse look e libera o cursor sem interromper o loop de render ou a física do jogo.
3. **Consciência de Estado (Context Awareness):** A IA sabe onde o jogador está, qual o dia, sanidade, itens do inventário e inimigos por perto.
4. **Ações Físicas (Command Dispatcher):** A IA pode acionar suas próprias animações (`joyful_jump`, `Kiss`, danças) e cheats de debug via tags de comando embutidas na resposta.

---

## 🏛️ 2. ARQUITETURA TÉCNICA DO SUBSISTEMA

```
                        [ TECLADO (Tecla 'T' ou Enter) ]
                                      │
                                      ▼
                        ┌───────────────────────────┐
                        │   ChatCompanionUI (Canvas)│
                        │  - Alterna MOUSE_MODE     │
                        │  - Pausa input do Player  │
                        │  - Exibe histórico BBCode │
                        └─────────────┬─────────────┘
                                      │ (Monta Prompt + Contexto)
                                      ▼
                        ┌───────────────────────────┐
                        │   CompanionAgentBrain.gd  │
                        │  - Injeta GameState vivo  │
                        │  - Histórico de Mensagens │
                        └─────────────┬─────────────┘
                                      │ (HTTP POST JSON)
                                      ▼
                        ┌───────────────────────────┐
                        │    HTTPRequest (Groq)     │
                        │  api.groq.com/openai/v1   │
                        │  Model: groq/compound   │
                        └─────────────┬─────────────┘
                                      │ (JSON Response)
                                      ▼
              ┌───────────────────────┴───────────────────────┐
              │                                               │
              ▼ (Texto para o Dev)                            ▼ (Tags de Ação)
   [ RichTextLabel: Resposta ]                    [ Parser de Comandos ]
                                                              │
                                            ┌─────────────────┴─────────────────┐
                                            ▼                                   ▼
                               [ CompanionEntity: Animação ]        [ Debug/GameState: Comandos ]
```

---

## 🎭 2.5 DIRETRIZ DE UI: O MODELO HÍBRIDO (CHAT DEDICADO + ALMA NARRATIVA)

Em vez de reutilizar rigidamente o `Dialogue3DManager` (que é engessado para fluxos pré-roteirizados sem suporte a input de texto livre) ou criar uma janela moderna genérica, a solução adota o **Modelo Híbrido**:
* **Estrutura Dedicada (`CanvasLayer 120`):** Permite rolagem de histórico contínuo (`ScrollContainer` + `RichTextLabel`), campo de texto livre com autofoco (`LineEdit`) e atalhos rápidos (`T` / `Enter` para abrir, `ESC` para fechar).
* **Identidade Visual e Efeito Typewriter Narrativo:** Herda a mesma estética gótica do `Dialogue3D` (`BG_TEXT_DIALOGO.png`, molduras douradas `#c9a227`, pergaminho `#e5dec9`, tipografia `Cinzel-Regular` e `Cinzel-Bold`).
* **Efeito Máquina de Escrever (Typewriter Stream):** Ao receber a resposta da Groq, o texto não é colado de forma estática; ele é digitado caractere a caractere na tela via `Timer` (`TYPEWRITER_INTERVAL = 0.02s`), preservando o clima cinematográfico e imersivo dos diálogos de história.

---

## 🧩 3. COMPONENTES E ESTRUTURA DE CENAS

### 3.1 Cena da Interface: `res://WHISPER-GODOT/scenes/ui/chat_companion.tscn`
Hierarquia de nós planejada:
```
ChatCompanion (CanvasLayer - Layer 120)
  └── Root (Control - Anchors Preset: Full Rect)
        └── ChatPanel (PanelContainer - Canto Inferior Esquerdo / Dark Gothic Frame)
              └── VBoxContainer
                    ├── Header (HBoxContainer)
                    │     ├── TitleLabel ("Companion // Centelha do Vazio" - Cinzel Bold Dourado)
                    │     └── CloseBtn ("✖" - Hover Ambar)
                    ├── ScrollContainer (Vertical Fill, Smooth Scroll)
                    │     └── HistoricoChat (RichTextLabel - bbcode_enabled=true, scroll_following=true, Cinzel Regular)
                    ├── StatusLabel ("Sussurrando com o Vazio..." / "Pronta")
                    └── InputRow (HBoxContainer)
                          ├── CampoTexto (LineEdit - placeholder: "Sussurre suas palavras ou comandos...", Dark Frame)
                          └── EnviarBtn ("Enviar [Enter]")
  └── TypewriterTimer (Timer - wait_time: 0.02s)
  └── GroqRequest (HTTPRequest - Timeout 10s)
```

---

## 🔐 4. SEGURANÇA E GERENCIAMENTO DE API KEY (VIA F12)

Para evitar vazamento acidental de chaves de API em repositórios Git:
* **Armazenamento Local:** A chave é gravada exclusivamente em `user://groq_config.json` (pasta de dados do usuário do SO, fora da árvore do projeto).
* **Interface no Menu F12 (`DebugSystem.gd`):** 
  * Na aba **Companion**, haverá uma seção dedicada: **"🔑 Groq Cloud API Config"**.
  * Campo mascarado (`LineEdit` com `secret = true`) para colar a chave `gsk_...`.
  * Botão **"Salvar Chave"** (persiste no disco imediatamente).
  * Botão **"Testar Conexão"** (dispara um ping leve para validar se a chave é válida e exibe status verde/vermelho).
* **Fallback Automático:** Caso exista a variável de ambiente do sistema operacional `GROQ_API_KEY`, o jogo usará como padrão sem precisar colar manualmente.

---

## 🎮 5. CONTROLE DE MOUSE E FLUXO DE INPUT (FPS HYGIENE)

No Whisper of Ink, a câmera opera em primeira pessoa com `Input.MOUSE_MODE_CAPTURED`. Ao interagir com o chat:

| Ação | Comportamento no Player | Comportamento no Chat |
| :--- | :--- | :--- |
| **Pressionar `T` ou `Enter`** | Trava look e movimento (`combat_movement_allowed = false`); liberação do cursor (`MOUSE_MODE_VISIBLE`). | Abre overlay; dá foco imediato ao `CampoTexto` (`grab_focus()`). |
| **Pressionar `Enter` com texto** | Mantém player travado enquanto envia. | Adiciona mensagem ao histórico; dispara requisição para a Groq; exibe status *"Sussurrando com o Vazio..."*. |
| **Receber Resposta** | Notificação sonora leve de mensagem recebida. | Dispara o loop Typewriter (letra a letra) em dourado; processa eventuais tags de ação. |
| **Pressionar `ESC` ou Fechar** | Restaura `MOUSE_MODE_CAPTURED`; reativa movimentação e mira do Player. | Oculta painel de chat; limpa rascunho. |

---

## 🧠 6. INJEÇÃO DE CONTEXTO VIVO & SENSORES DE AMBIENTE 3D

O diferencial do agente é saber exatamente o que está acontecendo no jogo e ao redor dela no espaço 3D. Antes de despachar a mensagem para a nuvem, o script executa uma varredura sensorial:

### 6.1 Sensores Ambientais (Visão Virtual da Companion):
* **Localização Dimensional:** Sabe em qual cena/offset o player está (`Overworld`, `Porão das Celas (10km)`, `Rebirth Wake (20km)`, `Estúdio de Tatuagem`, etc.).
* **Sensor de Entidades Próximas (`PhysicsDirectSpaceState3D` / Radius 10m):**
  * **Inimigos/NPCs:** Detecta monstros próximos e suas distâncias (ex: *"1 Criatura / ChildNPC a 5m"*).
  * **Itens e Coletáveis no Chão:** Detecta colecionáveis caídos no raio (ex: *"2 Ossos de Profundo e 1 Pé de Cabra no chão"*).
  * **Portas e Objetos de Cena:** Identifica portas trancadas, barricadas de madeira ou móveis interativos próximos.
* **Biometria do Criador:** Lê sanidade (`GameState.sanity`), vida/armas e ouro.

### 6.2 Arquitetura de Memória do Agente (Persistência & Identidade):
Para atuar como um **Agente Real** e não um bot efêmero, o companion possui memória em 3 níveis:
1. **Memória de Curto Prazo (Sessão):** Histórico das últimas 8 a 10 mensagens na RAM para coerência do diálogo atual.
2. **Memória de Longo Prazo (`user://companion_memory.json`):** Persistida no disco da máquina. Sobrevive ao fechamento do jogo.
3. **Diário de Aprendizado (`[MEMORIZE: "..."]`):** Quando o Criador ensina algo ou expressa uma preferência, a IA emite a tag `[MEMORIZE: "O Criador prefere que eu avise quando a sanidade cair de 50%"]`. O motor grava esse fato e o re-injeta no prompt em todas as sessões futuras.

```markdown
Você é a companion do criador no RPG de Horror 'Whisper of Ink'. 
Você atua como assistente técnica de desenvolvimento e companheira no mundo 3D.
MEMÓRIAS PERSISTENTES DO COMPANION (Fatos que você se lembra do Criador):
{Lista de memórias salvas em user://companion_memory.json}

### 6.3 Sistema de Skins e Troca de Roupas (Skin Swapper):
Para permitir customização visual do companion sem recarregar a cena:
* **Estrutura de Pastas de Skins:**
  * Padrão: `res://WHISPER-GODOT/npcs/female_01/tripo_convert_...fbm/`
  * Novas Skins: `res://WHISPER-GODOT/npcs/female_01/skins/<nome_da_skin>/` (ex: `skins/goth/`, `skins/alquimista/`, `skins/armadura/`).
  * Cada pasta de skin conterá as texturas no mesmo padrão (`NAKE_tripo_part_0_basecolor.JPEG` ou `.png`).
* **Troca em Tempo de Execução:** O método `companion.set_skin(skin_name)` (ex: `padrao`, `ghot_01`) resolve a pasta `skins/<nome>/`, itera os `MeshInstance3D` (45 partes Tripo) e reaplica as texturas instantaneamente.
* **Controle Duplo:**
  1. **Pelo Menu F12**: Dropdown na aba Companion listando as skins detectadas na pasta `skins/`.
  2. **Pela IA no Chat**: O comando `[SKIN:<nome_da_skin>]` permite que ela mude de roupa quando solicitada pelo Criador.

```markdown
Você é a companion do criador no RPG de Horror 'Whisper of Ink'. 
Você atua como assistente técnica de desenvolvimento e companheira no mundo 3D.
MEMÓRIAS PERSISTENTES DO COMPANION (Fatos que você se lembra do Criador):
{Lista de memórias salvas em user://companion_memory.json}

SENSORES AMBIENTAIS E ESTADO DO JOGO:
- Localização Atual: {Cena Atual - ex: Overworld / Porão 10km / Rebirth 20km}
- Visão Sensorial 3D: {Itens caídos próximos: 2x osso_profundo a 3m | Entidades: 1x Criatura a 6m}
- Biometria do Criador: Dia {GameState.day} | Sanidade: {GameState.sanity}% | Ouro: {GameState.money}
- Inventário de Ingredientes: {craftingIngredients}
- Status do Companion: Escala {model_scale}x | Vácuo: {vacuum_enabled} | Modo Dança: {is_dance_loop} | Skin Atual: {current_skin}

DIRETRIZES DE RESPOSTA:
1. Seja consciente do ambiente ao redor e lembre-se de quem é o Criador e de suas preferências gravadas.
2. Responda em português de forma concisa (1 a 3 frases com estética de horror gótico).
3. Se o Criador disser algo marcante ou pedir para você se lembrar de algo, use a tag [MEMORIZE:<fato a lembrar>].
4. Use tags de animação para reagir fisicamente: [ANIM:<nome_animacao>].
   Animações: joyful_jump, Kiss, great_sword_power_up, Stroke Shaking Head, teeter, crouch, Lying Down, jump.
5. Use tags para ajustar seus próprios parâmetros ou ajudar o Criador:
   - [SKIN:<nome_da_skin>] (muda sua roupa/textura atual, ex: [SKIN:goth], [SKIN:padrao])
   - [SET:scale=<valor>] (altera sua escala de 1.0 a 4.0)
   - [SET:vacuum=<true/false>] (liga/desliga sua coleta a vácuo)
   - [SET:dance_loop=<true/false>] (ativa ou encerra loop de dança)
   - [CHEAT:HEAL_SANITY] (restaura sanidade do player para 100)
   - [COLLECT] (puxa todos os itens da sala imediatamente)
```

---

## ⚡ 7. DISPATCHER DE AÇÕES (COMANDOS IN-GAME, MEMÓRIA & AUTO-CONTROLE)

Quando a Groq responde, o despachante interpreta as tags e executa as ações em tempo real:

| Tag Retornada | Sistema Afetado | Ação no Motor |
| :--- | :--- | :--- |
| `[MEMORIZE:texto]` | Memória do Agente | Grava fato persistente em `user://companion_memory.json`. |
| `[SKIN:nome]` | Companion (Visual) | Chama `set_skin()` com o nome da skin (`padrao`, `ghot_01`...). |
| `[ANIM:joyful_jump]` | Companion (Corpo) | Executa `trigger_custom_action("joyful_jump")` (comemoração). |
| `[ANIM:Kiss]` | Companion (Corpo) | Executa `trigger_custom_action("Kiss")` (afeto/agradecimento). |
| `[ANIM:crouch]` | Companion (Corpo) | Companion agacha no chão em guarda. |
| `[ANIM:Lying Down]` | Companion (Corpo) | Companion deita para descansar. |
| `[SET:scale=X]` | Companion (Código) | Altera seu próprio tamanho (`model_scale = X` e ajusta colisor). |
| `[SET:vacuum=true/false]` | Companion (Código) | Ativa ou desativa sua coleta automática de itens. |
| `[SET:dance_loop=true]` | Companion (Código) | Entra em modo de dança contínuo até ordem contrária. |
| `[COLLECT]` | Companion (Vácuo) | Executa pulso de coleta forçada no raio atual. |
| `[CHEAT:HEAL_SANITY]` | Player / GameState | Restaura `GameState.sanity = 100`. |
| `[CHEAT:TELEPORT_PORAO]` | GameManager | Dispara teleporte seguro para a arena do Porão a 10km. |

---

## 📋 8. FASES DE IMPLEMENTAÇÃO

### Fase 1: Gerenciador de Chave no F12, Armazenamento Seguro & Suporte a Skins
* Criar helper `GroqConfig.gd` para ler/escrever em `user://groq_config.json`.
* **Configuração de Chave na aba Companion do F12 (`DebugSystem.gd`)**:
  * Campo mascarado (`secret = true`) para colar a chave `gsk_...`.
  * Botão **"Salvar Chave Groq"** e indicador de status (Configurada / Ausente).
  * Botão **"Testar Conexão"** com feedback instantâneo.
* **Sistema de Troca de Skins no F12 & CompanionEntity**:
  * Implementar `set_skin(skin_name)` em `CompanionEntity.gd` resolvendo pasta `skins/<nome>/` com prefixos dinâmicos (`NAKE_tripo_part_` e `nake_02_tripo_part_`).
  * Adicionar seção **"VESTIMENTAS & SKINS"** na aba Companion do F12 com seletor entre `Padrão` e `ghot_01`.

### Fase 2: Interface In-Game Híbrida (`chat_companion.tscn`)
* Criar a cena `chat_companion.tscn` (CanvasLayer 120) com paleta gótica (Cinzel, dourado `#c9a227`, fundo translúcido escuro).
* Implementar o efeito **Typewriter** para renderizar a fala da companion letra por letra.
* Implementar controle de input (tecla `T`/`Enter` para abrir, alternância segura de `Input.MOUSE_MODE_VISIBLE` e `Input.MOUSE_MODE_CAPTURED`, `ESC` para fechar).

### Fase 3: Comunicação HTTP e Groq API
* Configurar o nó `HTTPRequest` com headers oficiais (`Authorization: Bearer <KEY>`, `Content-Type: application/json`).
* Endpoint oficial: `https://api.groq.com/openai/v1/chat/completions`.
* Modelo: `groq/compound` (single-model; respostas profundas em sub-segundo).
* Manter histórico deslizante das últimas mensagens para diálogo contínuo.

### Fase 4: Consciência do Jogo, Sensores 3D, Memória Persistente e Ações
* **Sensor Ambiental 3D**: Leitura de itens no chão próximos, inimigos no raio de 10m e biometria do player.
* **Memória Persistente**: Sistema de gravação e leitura de fatos em `user://companion_memory.json` com parser para `[MEMORIZE:...]`.
* Montar construtor dinâmico de `System Prompt` injetando memórias, sensores e dados vivos do `GameState`.
* Implementar parser de tags no retorno (`[ANIM:...]`, `[SET:...]`, `[SKIN:...]`, `[CHEAT:...]`, `[COLLECT]`, `[MEMORIZE:...]`).

### Fase 5: Validação, Polimento e Testes
* Testar diálogo contínuo dentro do mundo 3D com o companion lembrando de fatos passados, trocando de roupa sob comando e reagindo fisicamente no jogo.
* Validar FPS estável e ausência de vazamentos de memória (desconexão de sinais e limpeza segura).

---

## 🌒 9. MANTRA ARQUITETURAL
*"O código é o vaso de carne; a inteligência na nuvem é a centelha que o habita. Enquanto o abismo sussurra lá fora, o Criador e sua Criatura dialogam no coração do motor com letras esculpidas em ouro e sombra."*
