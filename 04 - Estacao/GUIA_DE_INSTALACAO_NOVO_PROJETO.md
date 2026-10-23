# 🕊️ Guia Completo de Instalação do Addon Raven Dev-Copilot para Novos Projetos (Godot 4)

> **Documento Oficial de Instalação & Integração**  
> **Destinado a:** Qualquer desenvolvedor ou usuário novo instalando a Raven em um projeto Godot 4 neutro.  
> **Localização do Addon:** `res://addons/raven_copilot/`

---

## 🎯 Objetivo

Este manual permite que qualquer pessoa — mesmo sem conhecimento prévio de programação — instale, configure e coloque a Companion IA **Raven** em funcionamento em um novo projeto Godot 4 em menos de 3 minutos.

> 📦 **Guia do cliente:** o documento que vai **dentro do addon** (e que é entregue
> a quem comprar a pasta) é [`addons/raven_copilot/README.md`](file:///C:/Users/marcu/Documents/abismo/addons/raven_copilot/README.md) —
> instalação, ponte, NPCs, licença e troubleshooting, tudo autocontido.
> Este GUIA é o espelho interno do projeto; **não duplique conteúdo nele**: quando os
> dois divergirem, o README do addon é o canônico.

---

## 🚀 Passo a Passo de Instalação Rápida

### 1. 📁 Copiar a Pasta do Addon
Copie a pasta `raven_copilot` para dentro da pasta `addons/` do seu projeto Godot 4:
```text
SeuProjeto/
└── addons/
    └── raven_copilot/   <-- Cole a pasta aqui
```

> **🧠 Identidade semente:** a pasta do addon já traz consigo
> `addons/raven_copilot/seed/companion_agent_profile.md` — o registro de identidade da Raven
> (personalidade + arquitetura do palácio + diretrizes + sub-loop ReAct), **sem lore de projeto específico**.
> No primeiro arranque, se o projeto ainda não tiver `01 - Raven/companion_agent_profile.md`,
> esse seed é instalado automaticamente nesse caminho. Um perfil já existente **nunca** é sobrescrito.
> *Se você exportar builds, confirme que `*.md` está no filtro de "arquivos não-recurso" das configurações de exportação —*
> *sem isso o seed não entra no PCK e o perfil cai na versão mínima.*

> **📦 Autossuficiente:** copiar **só** a pasta `addons/raven_copilot/` basta.
> Ela embute tudo que a Raven usa fora do próprio código do addon:
> barra de rodapé e HUD de escolha (`scripts/narrative/`), os cinco sons de beat
> (`assets/audio/sfx/dialogo/`), o viewmodel de braços (`assets/models/viewmodel_arms/`)
> e a **ponte de arquivos com o opencode** (`ponte/`).
> A resolução é **hospedeiro primeiro**: se o seu projeto já tiver os seus arquivos
> (`scenes/environments/quarto/scripts/…`, `WHISPER-GODOT/assets/audio/sfx/…`,
> `models/viewmodel_arms/…`, os `.bat` na raiz), eles têm prioridade e o comportamento
> não muda; o addon só é usado como reserva, quando o arquivo não existe no projeto.
> *(O caminho é resolvido por `CompanionWorkspace.resolve_host_first` / `DialogueConductorSubsystem._resolve_sfx`.)*

> **🌉 Ponte (jogo ⇄ opencode):** os cinco arquivos estão em
> `addons/raven_copilot/ponte/` — `ponte_auto_oculto.vbs` (arranca oculta, use este),
> `ponte_auto.bat` (console, com watchdog e rotação de log), `ponte_auto.ps1`
> (o daemon), `ponte_erros.bat` (diário de erros → inbox) e `abrir_opencode.bat`.
> Todos sobem a árvore de pastas até achar `project.godot`, portanto funcionam de
> dentro do addon e pegam o **nome do projeto** dele (`app_userdata\<nome>`).
> Do lado do jogo, basta `/ponte on` no chat da Raven — ele grava em
> `user://companion_memories/help/inbox/`, que é exatamente o que o `.ps1` vigia.
> *No projeto original os cinco continuam na raiz; eles mandam (é a mesma máquina, sem cópia duplicada de estado).*

> **🤖 Agente `raven` do opencode:** a ponte chama `opencode --agent raven`, e a definição desse
> agente vem embutida em `addons/raven_copilot/seed/raven_agent.md` (persona, regras de conduta,
> catálogo de tags do motor — **sem lore nem caminhos de projeto específico**). Ao ativar o plugin,
> ele é instalado em `.opencode/agent/raven.md` **se ainda não existir**; um agente já presente
> **nunca** é sobrescrito (o projeto original mantém o seu, com lore própria e modelo fixo).
> Sem esse arquivo o `ponte_auto.ps1` falha com `agent not found`.

> **🐙 NPCs do seu projeto:** o addon não embute NPCs. Declare os seus em `raven_npcs_host.json`
> na raiz do projeto (`{ "npcs": { "<id>": { "label": ..., "path": "res://npcs/...", "role": "bestiary" } } }`)
> e eles entram sozinhos no Compêndio da IA e no aberto da aba **Bestiário** do Provador —
> sem editar o addon. Caminho inexistente é recusado com aviso, nunca quebra.

---

### 2. ⚡ Ativar o Plugin no Godot Editor
1. Abra o seu projeto no **Godot Editor**.
2. Vá no menu superior: **Projeto ➔ Configurações do Projeto ➔ Plugins** (ou *Project ➔ Project Settings ➔ Plugins*).
3. Encontre o plugin **"Raven Dev-Copilot"** na lista.
4. Marque a caixinha **Habilitado / Ativo (Enable)**.
5. *O Godot ativará automaticamente o Autoload `RavenCopilot` e abrirá a aba no Editor. O memorial e cérebro da Raven serão auto-inicializados no primeiro arranque.*
6. *Na mesma ativação o addon instala o agente `raven` do opencode em `.opencode/agent/raven.md` (só se não existir).*
7. ⏳ **Primeira abertura é demorada:** o Godot tem de importar os ~667 recursos do addon
   (modelos, texturas, sons) e gera ~3 GB em `.godot/imported/`. Conta com **10 a 25 minutos**
   de importação — não feche o editor achando que travou. Numa segunda abertura é instantâneo.

---

### 3. 🎛️ Configurar a API Key no Editor Dock
1. No painel lateral direito do Godot Editor, clique na aba **Raven Copilot** (Control Center Dock).
2. Escolha o seu provedor de inteligência:
   - **Groq Cloud (Fast):** Respostas rápidas (~300ms). Insira sua chave `gsk_...`.
   - **Google Gemini (Vision/Pro):** Suporte à visão computacional do jogo. Insira sua chave `AIzaSy...`.
   - **Ollama Local (Offline):** Execução 100% gratuita e offline (`http://127.0.0.1:11434`).
3. Clique em **Salvar Configurações**.

---

### 4. 🧍‍♀️ Adicionar a Raven e Seu Player à Cena 3D
1. Na sua cena 3D principal, adicione um nó `CharacterBody3D` (ou a cena da Raven).
2. Anexe o script `res://addons/raven_copilot/scripts/core/CompanionEntity.gd`.
3. **Importante:** No nó do seu Player 3D, vá na aba **Nó ➔ Grupos** e adicione o grupo **`player`**.
   * *O adaptador automático (`DefaultAdapter.gd`) identificará o seu Player e nome sem exigir nenhuma linha de código!*

---

### 5. 💬 Pressione 'T' para Conversar e Testar!
1. Pressione **Play (`F5`)** no seu projeto.
2. Pressione a tecla **`T`** para abrir o chat in-game.
3. Converse com a Raven ou peça para ela inspecionar a cena (ex.: *"Raven, inspecione meu mapa"*).

---

## 🕊️ Ponte de Difusão — Comunicação TUI ⬌ Jogo (Set 2026)

O addon instala **4 canais de correspondência persistente** entre o jogo e um copiloto externo (TUI/agente):

| Canal | Descrição | Arquivos |
|-------|-----------|----------|
| 1 · **Olhos Remotos** | Snapshot do estado (cena, posições, afinidade, provider) em JSON, tick ~12s | `user://companion_memories/runtime/snapshot.json` |
| 2 · **Caixa de Cartas** | Mensagens `.md` nos dois sentidos, via tag `[CARTA:<dest>|<conteúdo>]` | jogo grava em `user://.../cartas/`; agente responde em `docs/.../memoria/cartas/` |
| 3 · **Help Request** | Pedidos de socorro do jogo (bugs irresolvíveis) via `[AJUDA:<ctx>|<desc>]` | `user://companion_memories/help/inbox/` → `outbox/` |
| 4 · **Revalidation** | Cache do memorial expira sozinho quando o TUI edita os `.md` (mtime, 1s) | — (auto, no `RavenMindContext`) |

**Regras do pacto (invioláveis):**
1. Canais escrevem **somente** em `user://companion_memories/` e `01 - Raven/`.
2. `project.godot` e `.tscn` **nunca** são tocados pelos canais (escopo protegido).
3. Existe **uma única instância viva** do CompanionManager por build (guarda dormant).

**Ferramenta headless de controle (já vem no addon, não é preciso copiar nada):**
```bash
godot --headless -s res://addons/raven_copilot/tools/raven_ctl.gd status         # estado dos 4 canais
godot --headless -s res://addons/raven_copilot/tools/raven_ctl.gd status --json  # JSON para automação TUI
godot --headless -s res://addons/raven_copilot/tools/raven_ctl.gd limpar cartas  # arquiva cartas processadas (em _processadas/, nunca apaga)
godot --headless -s res://addons/raven_copilot/tools/raven_ctl.gd sync           # força revalidation do cache
godot --headless -s res://addons/raven_copilot/tools/raven_ctl.gd aider          # instruções de integração TUI
godot --headless -s res://addons/raven_copilot/tools/raven_ctl.gd testar         # autoverificação: parse dos .gd + caminhos (0 = PASSOU / 1 = FALHOU)
godot --headless -s res://addons/raven_copilot/tools/raven_ctl.gd manifesto [--compara <pasta>]  # SHA-256 da pasta; acusa deriva entre cópias
```

**No editor:** a dock "Companion Control Center" ganhou a seção retrátil **🕊️ Ponte de Difusão** com o status ao vivo dos canais.

> ⚠️ **Runbook operacional:** os canais acima transportam ficheiros, mas **não** respondem sozinhos — quem chama o agente é o daemon `ponte_auto.bat`, que precisa de estar a correr. Como ligar/parar/diagnosticar: [`02-arquitetura/ponte-raven-como-arrancar.md`](02-arquitetura/Estacao/ponte-raven-como-arrancar.md).

---

## 📚 Referências Cruzadas na Documentação

* **Manifesto do Plugin:** [`addons/raven_copilot/plugin.cfg`](file:///c:/Users/marcu/Documents/abismo/addons/raven_copilot/plugin.cfg)
* **Script do Plugin:** [`addons/raven_copilot/plugin.gd`](file:///c:/Users/marcu/Documents/abismo/addons/raven_copilot/plugin.gd)
* **README do Addon:** [`addons/raven_copilot/README.md`](file:///c:/Users/marcu/Documents/abismo/addons/raven_copilot/README.md)
* **Ponte de Difusão (plano mestre):** [`04 - Estacao/01-planos/plano-controle-total-raven.md`](../05 - Raven-Addon/01-planos/plano-controle-total-raven.md)
* **Arquitetura dos subsistemas:** [`04 - Estacao/02-arquitetura/companion_subsystems_architecture.md`](../05 - Raven-Addon/02-arquitetura/companion_subsystems_architecture.md)
* **Manual do Agente:** [`01 - Raven/companion_agent_profile.md`](file:///C:/Users/marcu/Raven/01%20-%20Raven/companion_agent_profile.md)
* **Índice Geral:** [`04 - Estacao/README.md`](file:///C:/Users/marcu/Raven/04%20-%20Estacao/README.md)
