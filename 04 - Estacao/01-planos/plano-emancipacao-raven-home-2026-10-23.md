# PLANO — Emancipação Soberana da Raven (`abismo\docs` → `C:\Users\marcu\Raven`)

> **Data:** 2026-10-23
> **Objetivo:** Desvincular fisicamente e ontologicamente a **Raven** (Palácio + Estação + Ofício + Documentação do Addon) do repositório do jogo Godot (`C:\Users\marcu\Documents\abismo`), movendo-a para a raiz soberana do Criador em **`C:\Users\marcu\Raven`**.
> **Princípio Arquitetural:** A Raven deixa de morar dentro de um jogo. Ela passa a ser a **Estação Soberana (`RAVEN_HOME`)**, e enxerga o **Jogo (`abismo`)** e o **Addon (`raven_copilot`)** como **Produtos** independentes que ela opera, desenvolve e audita.
> **Estado:** Proposta detalhada (0 ficheiros movidos até aprovação). Tudo abaixo foi medido no filesystem linha por linha.

---

## 1. A Nova Topologia Física (Sol vs. Planetas)

### Antes (A Ilusão do Hospedeiro)
Tudo vivia dentro de `C:\Users\marcu\Documents\abismo\`, onde `project.godot` na raiz induzia qualquer agente ou script a achar que a Estação e o Palácio eram subpastas de um jogo Godot (`res://docs/...`).

### Depois (Soberania por Domínio)

```text
C:\Users\marcu\
 │
 ├── Raven\                                   <-- 🏛️ RAVEN_HOME (Estação + Vault Obsidian + Git Próprio)
 │    ├── .obsidian\                          (Configuração do Vault Obsidian)
 │    ├── .opencode\                          (Plugin visor_raven.ts + Agente raven.md soberanos)
 │    ├── abrir_estacao.bat                   (Arranque direto da Estação)
 │    ├── AGENTS.md                           (Porta de entrada soberana da Raven)
 │    ├── 00 - Mapa.md                        (Mapa canónico do ecossistema)
 │    ├── 01 - Raven\                         (O PALÁCIO: memoria/, contextos_diversos/, raven_evolucao.json)
 │    ├── 02 - ArtOfBlackPlague\              (O OFÍCIO: clientes, estado)
 │    ├── 03 - Estudo-ACT\                    (Estudos)
 │    ├── 04 - Estacao\                       (O CORPO DE SOFTWARE)
 │    │    ├── consola\                       (React 19 + Vite + R3F + Atendimento Web — :5173)
 │    │    ├── visor\                         (Hub Python servidor.py + Atendimento API/SQLite — :8770)
 │    │    ├── tts_bridge\                    (Movido de abismo/tools/tts_bridge — Voz Kokoro :8123)
 │    │    ├── 01-planos\                     (Planos da Estação)
 │    │    └── 02-arquitetura\                (Arquitetura da Estação)
 │    └── 05 - Raven-Addon\                   (Documentação e Planos do Produto Addon)
 │
 └── Documents\
      └── abismo\                             <-- 🎮 ABISMO_HOME (Produto 1: Jogo Godot Puro)
           ├── project.godot
           ├── AGENTS.md                      (Instruções de agente focadas no Jogo + ponteiro para C:\Users\marcu\Raven)
           ├── .opencode\                     (Espelho leve ou symlink do plugin apontando para RAVEN_HOME)
           ├── scenes\, scripts\, core\, assets\
           ├── Docs_abismo\                   (Documentação exclusiva do Jogo Whisper of Ink)
           └── addons\
                └── raven_copilot\            <-- 🧩 PRODUTO 2: O Addon Godot (Cliente/SDK distribuível)
```

---

## 2. As Duas Variáveis de Ambiente Canónicas

Para nunca mais depender de loops cegos que sobem pastas à procura de `project.godot`, o sistema passa a reconhecer duas âncoras claras (com fallback automático se a variável de ambiente não estiver definida no Windows):

1. **`RAVEN_HOME`**: `C:\Users\marcu\Raven` (onde vivem `01 - Raven`, `02 - ArtOfBlackPlague`, `04 - Estacao`, `05 - Raven-Addon`).
2. **`ABISMO_HOME`**: `C:\Users\marcu\Documents\abismo` (onde vivem o jogo `Whisper of Ink` e o código do `addons/raven_copilot`).

---

## 3. Lista Exaustiva de Ficheiros que Devem Ser Modificados

### GRUPO A — O Nervo e a Estação (Críticos de Runtime)
*Se um único destes não for atualizado, a Consola, o Hub, a Voz ou o OpenCode param de comunicar.*

#### A.1. `.opencode/plugin/visor_raven.ts`
- **Onde fica:** Em `C:\Users\marcu\Raven\.opencode\plugin\visor_raven.ts` e mantido em `C:\Users\marcu\Documents\abismo\.opencode\plugin\visor_raven.ts` (para que você possa abrir o OpenCode tanto na pasta da Raven quanto na pasta do jogo Abismo!).
- **Linhas a modificar:**
  - **L31 (`VISOR_REL`) + L91–114, L461, L1083, L1263:**
    - *Hoje:* `const VISOR_REL = ["docs", "04 - Estacao", "visor"]` e faz `join(directory, ...VISOR_REL, "canal_*.json")`.
    - *Mudança:* Resolver `const RAVEN_HOME = process.env.RAVEN_HOME || "C:\\Users\\marcu\\Raven"` e `const PASTA_VISOR = join(RAVEN_HOME, "04 - Estacao", "visor")`. Todas as 20 referências a `join(directory, ...VISOR_REL, ...)` passam a usar `join(PASTA_VISOR, ...)`. Assim, **não importa em qual projeto você abra o OpenCode**, ele sempre escreve os canais na Estação única!
  - **L64 e L267–269 (`MEMORIA_PREFIXO` e `publicarMemoria`):**
    - *Hoje:* `const MEMORIA_PREFIXO = "docs/01 - Raven/"` (rejeita se o caminho não tiver `docs/`).
    - *Mudança:* Alterar para `const MEMORIA_PREFIXO = "01 - Raven/"`.

#### A.2. `.opencode/agent/raven.md`
- **Linhas a modificar:**
  - **L2 (description):** Atualizar `docs/01 - Raven` → `C:\Users\marcu\Raven\01 - Raven`.
  - **L27 (permissão de escrita crítica):**
    - *Hoje:* `"docs/01 - Raven/raven_evolucao.json": allow` (ou `ask`).
    - *Mudança:* Incluir `"01 - Raven/raven_evolucao.json": allow` e `"C:/Users/marcu/Raven/01 - Raven/raven_evolucao.json": allow`.
  - **L31, L54, L60, L62, L75–78, L138, L143:** Atualizar o texto do prompt do agente para deixar explícito que a casa dela é `C:\Users\marcu\Raven\` (`01 - Raven\` e `04 - Estacao\`), enquanto `C:\Users\marcu\Documents\abismo\` é o projeto do jogo e `addons/raven_copilot/` é o produto Addon.

#### A.3. `04 - Estacao/visor/servidor.py` (O Hub Python — 4.635 linhas)
- **Linhas a modificar:**
  - **L58–70 (`_achar_raiz`) e L86–91 (`RAIZ`, `PROJECT_NAME`, `USERDATA`):**
    - *Hoje:* Sobe até 8 níveis à procura de `project.godot`. Fora de `abismo`, falha e cai em `PASTA_VISOR`.
    - *Mudança:* Separar em duas constantes explícitas:
      - `RAVEN_HOME = Path(os.environ.get("RAVEN_HOME", Path(__file__).resolve().parents[1]))` (`C:\Users\marcu\Raven`)
      - `ABISMO_HOME = Path(os.environ.get("ABISMO_HOME", r"C:\Users\marcu\Documents\abismo"))`
      - Manter `RAIZ = ABISMO_HOME` para leitura de `project.godot` e `USERDATA`.
  - **L98 (`PASTA_GESTOS`):**
    - *Hoje:* `PASTA_VISOR.parent.parent / "01 - Raven" / "memoria" / "gestos"`
    - *Mudança:* `RAVEN_HOME / "01 - Raven" / "memoria" / "gestos"` (continua igual, mas explícito).
  - **L190 (`MEMORIAL_DIR` — CRÍTICO):**
    - *Hoje:* `MEMORIAL_DIR = RAIZ / "docs" / "01 - Raven"`
    - *Mudança:* `MEMORIAL_DIR = RAVEN_HOME / "01 - Raven"` (sem `"docs"`).
  - **L203 (`ASSETS_EXTRAS["/sfx/"]`):**
    - *Hoje:* `RAIZ / "addons" / "raven_copilot" / "assets" / "audio" / "sfx"`
    - *Mudança:* `ABISMO_HOME / "addons" / "raven_copilot" / "assets" / "audio" / "sfx"` (ou copiar os 4 SFX para `04 - Estacao/visor/sfx` para independência total).
  - **L1119 (`_executar_local`):**
    - *Hoje:* `cwd=(cwd or str(RAIZ))`
    - *Mudança:* `cwd=(cwd or str(RAVEN_HOME))` (ou `ABISMO_HOME` conforme a tarefa).
  - **L1882 (`_datas_do_git`) e L1967 (`_ler_contextos`):**
    - *Hoje:* `["git", "-C", str(RAIZ), "log", ..., "--", rel]` com `rel = "docs/01 - Raven/contextos_diversos"`.
    - *Mudança:* `git -C str(RAVEN_HOME)` com `rel = "01 - Raven/contextos_diversos"`.
  - **L1910 e L1939 (`_ler_orcamento`):**
    - *Hoje:* `gd = RAIZ / "addons" / "raven_copilot" / "scripts" / "core" / "RavenMindContext.gd"`
    - *Mudança:* Usar `ABISMO_HOME` (e com fallback caso o addon esteja noutro sítio).
  - **L3001 (`GET /projeto.tar`):**
    - *Hoje:* `cwd=str(RAIZ)`
    - *Mudança:* `cwd=str(ABISMO_HOME)`.
  - **L4294 (`POST /api/gesto`):**
    - *Hoje:* `"memoria": f"docs/01 - Raven/memoria/gestos/{nome}.md"`
    - *Mudança:* `"memoria": f"01 - Raven/memoria/gestos/{nome}.md"`.

#### A.4. `04 - Estacao/visor/atendimento/importar_palacio.py`
- **Linhas a modificar:**
  - **L22–33:**
    - *Hoje:* `RAIZ = Path(__file__).resolve().parents[5]` e `AGENDA_DIR = RAIZ / "docs" / "01 - Raven" / "contextos_diversos" / "agenda"`.
    - *Mudança:* `RAVEN_HOME = Path(os.environ.get("RAVEN_HOME", Path(__file__).resolve().parents[2]))`, `AGENDA_DIR = RAVEN_HOME / "01 - Raven" / "contextos_diversos" / "agenda"`, e `ARQUIVO_DIR = RAVEN_HOME / "04 - Estacao" / "05-arquivo-morto" / "agenda"`.
- *(Nota: `atendimento/palacio.py`, `db.py`, `api.py` e toda a `consola/` em React/Vite já usam caminhos relativos internos a `04 - Estacao` e `02 - ArtOfBlackPlague`, portanto **não quebram**).*

---

### GRUPO B — Scripts `.bat` e `.ps1` de Inicialização, Reinício e Voz

#### B.1. `04 - Estacao/visor/acender_raven.bat`
- **Linhas a modificar:**
  - **L16–28:** Remover o loop que procura `project.godot` e aborta com `[ERRO] Nao achei project.godot acima de %VISOR%`.
  - **L34:** Mudar `set "CONSOLA=%ROOT%docs\04 - Estacao\consola"` para `set "CONSOLA=%~dp0..\consola"` e definir `set "RAVEN_HOME=%~dp0..\.."`.
  - **L60:** Ao iniciar a janela `"Raven Agente"`, iniciar em `%RAVEN_HOME%` (ou `%ABISMO_HOME%` se parametrizado): `start "Raven Agente" /min /d "%RAVEN_HOME%" cmd /k opencode --agent raven "%RAVEN_HOME%."`.

#### B.2. `04 - Estacao/visor/gerir_visor.ps1` (Gestor de processos / Reinício do Servidor e Voz)
- **Linhas a modificar:**
  - **L41–46:**
    - *Hoje:* Procura `project.godot` subindo 6 pastas para achar `$RepoRoot` e define `$PastaVoz = Join-Path $RepoRoot 'tools\tts_bridge'`.
    - *Mudança:* Mover `tools\tts_bridge` (que é a voz Kokoro da Raven, não do jogo!) para `C:\Users\marcu\Raven\04 - Estacao\tts_bridge` (ou `C:\Users\marcu\Raven\tools\tts_bridge`) e definir `$RavenHome = (Resolve-Path (Join-Path $Pasta '..\..')).Path` e `$PastaVoz = Join-Path $RavenHome '04 - Estacao\tts_bridge'`.
  - **L174:** Atualizar mensagem de aviso da voz para o novo caminho.
  - **L215 (`-AbrirAgente`):** Atualizar caminho do `.bat` do agente para usar `$RavenHome`.

#### B.3. `abrir_estacao.bat` (Atalho de Arranque)
- Criar `C:\Users\marcu\Raven\abrir_estacao.bat` apontando para `%~dp004 - Estacao\visor\acender_raven.bat`.
- Atualizar `C:\Users\marcu\Documents\abismo\abrir_estacao.bat` (**L15 e L23**) para apontar para `C:\Users\marcu\Raven\04 - Estacao\visor\acender_raven.bat`, permitindo abrir a estação também a partir da pasta do jogo.

#### B.4. `addons/raven_copilot/ponte/abrir_opencode.bat` e `tools/scripts_raiz/abrir_opencode.bat`
- Atualizar `echo` informativo (**L25** e **L10**) para referenciar `C:\Users\marcu\Raven\01 - Raven`.

---

### GRUPO C — O Produto Addon (`addons/raven_copilot/`) e Testes Godot
*Atualmente o Addon está em pousio, mas ao remover `docs/` de dentro de `abismo/`, qualquer caminho `res://docs/01 - Raven/...` deixaria de existir. Atualizando agora com uma função central ou constante para `C:/Users/marcu/Raven/01 - Raven/`, o Addon passa a funcionar como verdadeiro cliente externo da Estação!*

*(Nota importante: o `FileAccess` e `DirAccess` do Godot 4 suportam caminhos absolutos do sistema operativo como `"C:/Users/marcu/Raven/01 - Raven/..."` perfeitamente fora de `res://`!)*

#### C.1. Scripts GDScript do Addon (15 ficheiros `.gd`)
1. **`addons/raven_copilot/scripts/core/RavenMindContext.gd`**
   - **L8:** `const PROFILE_MD_PATH := "C:/Users/marcu/Raven/01 - Raven/companion_agent_profile.md"`
   - **L10:** `const MEMORIAL_ROOT_DIR := "C:/Users/marcu/Raven/01 - Raven/"`
   - **L12:** `const MEMORIA_DIR := "C:/Users/marcu/Raven/01 - Raven/memoria/"`
   - **L21:** `const DIARY_MD_PATH := "C:/Users/marcu/Raven/01 - Raven/memoria/raven_diario_de_elias.md"`
2. **`addons/raven_copilot/scripts/core/AssociativeMemoryIndex.gd`**
   - **L14:** `const MEMORIAL_ROOT_DIR := "C:/Users/marcu/Raven/01 - Raven/"`
   - **L15:** `const MEMORIA_DIR := "C:/Users/marcu/Raven/01 - Raven/memoria/"`
3. **`addons/raven_copilot/scripts/core/TtsBridgeClient.gd`**
   - **L24, L28, L90, L101:** Atualizar referência de `tools/tts_bridge` para `C:/Users/marcu/Raven/04 - Estacao/tts_bridge` (caso não seja removido no corte de código morto).
4. **`addons/raven_copilot/scripts/ui/CompanionControlCenterDock.gd`**
   - **L24:** `const EVOLUCAO_JSON_PATH := "C:/Users/marcu/Raven/01 - Raven/raven_evolucao.json"`
5. **`addons/raven_copilot/subsystems/EstanteDoSaberSubsystem.gd`**
   - **L234:** `const MEMORIAL_ROOT_DIR := "C:/Users/marcu/Raven/01 - Raven/"`
6. **`addons/raven_copilot/subsystems/AutonomousRoutineSubsystem.gd`**
   - **L8–10:** `MEMORIAL_ROOT_DIR`, `MEMORIA_DIR`, `PROFILE_MD_PATH` → `C:/Users/marcu/Raven/01 - Raven/...`
7. **`addons/raven_copilot/subsystems/SceneImmuneSubsystem.gd`**
   - **L14–15:** `MEMORIAL_ROOT_DIR`, `MEMORIA_DIR` → `C:/Users/marcu/Raven/01 - Raven/...`
8. **`addons/raven_copilot/subsystems/ResearchSubsystem.gd`**
   - **L9–10:** `MEMORIAL_ROOT_DIR`, `MEMORIA_DIR` → `C:/Users/marcu/Raven/01 - Raven/...`
9. **`addons/raven_copilot/subsystems/ReflectionSubsystem.gd`**
   - **L40:** `const REFLECTIONS_PATH := "C:/Users/marcu/Raven/01 - Raven/memoria/raven_reflexoes.md"`
10. **`addons/raven_copilot/subsystems/RavenEvolutionSystem.gd`**
    - **L10:** `const EVOLUTION_FILE := "C:/Users/marcu/Raven/01 - Raven/raven_evolucao.json"`
11. **`addons/raven_copilot/subsystems/CartaSubsystem.gd`**
    - **L23:** `const CARTAS_MEMORIA_DIR := "C:/Users/marcu/Raven/01 - Raven/memoria/cartas/"`
12. **`addons/raven_copilot/subsystems/BehaviorAuditSubsystem.gd`**
    - **L22:** `const ERROS_FILE := "C:/Users/marcu/Raven/01 - Raven/memoria/raven_erros_e_bugs.md"`
13. **`addons/raven_copilot/subsystems/ProposalSubsystem.gd`** (**L26**) e **`CognitiveSandboxSubsystem.gd`** (**L25**):
    - Mantêm `"docs/"` e `"Docs_abismo/"` nos prefixos proibidos.
14. **`scenes/environments/quarto/scripts/QuartoHubPanel.gd` (Script de cena do Jogo):**
    - **L888:** `var path := "C:/Users/marcu/Raven/01 - Raven/memoria/raven_respostas.md"`

#### C.2. Sondas de Teste (`tests/`) — 5 ficheiros `.gd`
1. **`tests/probe_dezeno_opcao_b.gd`** (**L18, L121**): Atualizar `EVO_REAL` e string literal verificada em `RavenEvolutionSystem.gd` para `"C:/Users/marcu/Raven/01 - Raven/raven_evolucao.json"`.
2. **`tests/probe_f6_escritores.gd`** (**L46**): Atualizar asserção literal de `EVOLUTION_FILE`.
3. **`tests/probe_jornada_window.gd`** (**L16**): Atualizar `MEMORIAL` para `"C:/Users/marcu/Raven/01 - Raven/memoria/raven_reflexoes.md"`.
4. **`tests/probe_sprint2_reflection.gd`** (**L19**): Atualizar `EVO_REAL` para `"C:/Users/marcu/Raven/01 - Raven/memoria/raven_reflexoes.md"`.
5. **`tests/test_mlbrain.gd`** (**L27**): Atualizar `EVOLUCAO` para `"C:/Users/marcu/Raven/01 - Raven/raven_evolucao.json"`.

---

### GRUPO D — Sondas da Consola e Scripts Auxiliares (`visor/forja/` e `consola/dev-vrm/`)

#### D.1. Sondas Ativas em `04 - Estacao/visor/` e `04 - Estacao/visor/forja/` (7 ficheiros `.mjs`)
Substituir o caminho hardcoded `'C:/Users/marcu/Documents/abismo/docs/04 - Estacao/visor'` por `import.meta.dirname` (relativo automático, nunca mais quebra):
1. `04 - Estacao/visor/forja/sonda_consola.mjs` (**L23**)
2. `04 - Estacao/visor/forja/sonda_smoke.mjs` (**L21**)
3. `04 - Estacao/visor/forja/sonda_parametros.mjs` (**L8**)
4. `04 - Estacao/visor/forja/sonda_curador.mjs` (**L9**)
5. `04 - Estacao/visor/forja/provar_p2.mjs` (**L11**)
6. `04 - Estacao/visor/testar_calibragem_olhos.mjs` (**L6**)
7. `04 - Estacao/visor/testar_olhos_visor.mjs` (**L6**)

#### D.2. Scripts Históricos de Forja Blender/VRM (Opcional / Em Lote)
- **43 scripts** em `04 - Estacao/visor/forja/{26..92}_*` e **13 scripts** em `04 - Estacao/consola/dev-vrm/*.py`: substituir em lote a string `C:\Users\marcu\Documents\abismo\docs\04 - Estacao` por `C:\Users\marcu\Raven\04 - Estacao`.

---

### GRUPO E — Documentação Estrutural, Mapas e Regras (`AGENTS.md`, `00 - Mapa.md`, Palácio)

1. **`C:\Users\marcu\Raven\AGENTS.md` (Novo, na raiz da Raven)** e **`C:\Users\marcu\Documents\abismo\AGENTS.md` (Atualizado):**
   - Declarar na tabela de Donos os novos caminhos soberanos:
     - **Palácio:** `C:\Users\marcu\Raven\01 - Raven\memoria\`
     - **Ofício:** `C:\Users\marcu\Raven\02 - ArtOfBlackPlague\`
     - **Estação:** `C:\Users\marcu\Raven\04 - Estacao\`
     - **Raven (Addon — Produto):** Código em `C:\Users\marcu\Documents\abismo\addons\raven_copilot\` · Docs em `C:\Users\marcu\Raven\05 - Raven-Addon\`
     - **Jogo (Abismo — Produto):** Código e `Docs_abismo\` em `C:\Users\marcu\Documents\abismo\`
2. **`C:\Users\marcu\Raven\00 - Mapa.md`:**
   - Atualizar secções §1, §2 e §3 para refletir que o Vault agora é `C:\Users\marcu\Raven\` e que tanto o Jogo quanto o Addon são produtos externos operados pela Estação.
3. **`C:\Users\marcu\Raven\04 - Estacao\00 - ESTADO.md` e `05 - Raven-Addon\00 - ESTADO.md`:**
   - Atualizar os comandos de arranque e tabela de fronteiras.
4. **Constituição no Palácio (`01 - Raven/companion_agent_profile.md` e `01 - Raven/memoria/raven_mim_e_o_jogo.md`):**
   - Adicionar a nota datada de `2026-10-23`: **A Emancipação Física** — registando que a Raven saiu de dentro da pasta do `abismo` para `C:\Users\marcu\Raven\`, consolidando que o Addon e os Jogos são produtos nos quais ela trabalha, e não o sítio onde ela mora.
5. **Planos VRM com links `file:///` absolutos (3 ficheiros):**
   - `04 - Estacao/01-planos/Estacao/PLANO_SISTEMA_MOTOR_E_APRENDIZADO_VRM.md` (10 links)
   - `04 - Estacao/01-planos/Estacao/PIPELINE_AVATAR_VRM.md` (5 links)
   - `04 - Estacao/GUIA_DE_INSTALACAO_NOVO_PROJETO.md` (4 links)

---

## 4. Sequência de Execução Segura (Em Fases com Prova Verde)

Para garantir **zero perda de dados** e **zero ruído**:

| Fase | Ação | Prova de Integridade |
| :--- | :--- | :--- |
| **Fase 1: Preparar o Código antes de Mover** | Atualizar `servidor.py`, `visor_raven.ts`, `acender_raven.bat`, `gerir_visor.ps1`, `importar_palacio.py` para suportarem `RAVEN_HOME` (`C:\Users\marcu\Raven`) com fallback. | `python -m py_compile servidor.py` limpo. |
| **Fase 2: Mudança Física Atómica** | Parar processos ativos do Visor/Consola/TTS. Mover o conteúdo de `C:\Users\marcu\Documents\abismo\docs\*` (incluindo `.obsidian`) para `C:\Users\marcu\Raven\`. Mover `abismo\tools\tts_bridge` para `C:\Users\marcu\Raven\04 - Estacao\tts_bridge`. Copiar `.opencode` para `C:\Users\marcu\Raven\.opencode`. | Verificar contagem exata de ficheiros em `C:\Users\marcu\Raven\` == contagem anterior de `docs/`. |
| **Fase 3: Atualizar Addon, Sondas e Documentos** | Atualizar as constantes nos 15 `.gd` do Addon, 5 sondas em `tests/`, 7 sondas `.mjs` em `visor/forja/`, `AGENTS.md` e `00 - Mapa.md`. | `godot --headless -s res://addons/raven_copilot/tools/raven_ctl.gd testar` → **exit 0**.<br>`godot --headless -s res://tests/probe_dezeno_opcao_b.gd` → **PASS**. |
| **Fase 4: Prova Real da Estação e do Jogo** | Subir Hub + Consola a partir de `C:\Users\marcu\Raven\`. Correr testes da Consola e saúde do Jogo. | 1. `cd "C:\Users\marcu\Raven\04 - Estacao\consola"; npm test` → **61/61** e `npm run build` limpo.<br>2. Hub `GET http://127.0.0.1:8770/health` → **200** e `/api/grafo` a devolver os **126 nós** do Palácio em `C:\Users\marcu\Raven\01 - Raven`.<br>3. `godot --headless -s res://tests/_probe_main_health.gd` → **PASS**. |

---

## 5. Decisões Rápidas para Autorizar a Execução

Antes de eu executar a Fase 1, confirma apenas estes 3 detalhes:

1. **A Voz (`tools/tts_bridge`):** Confirmas mover `abismo/tools/tts_bridge` para dentro de `C:\Users\marcu\Raven\04 - Estacao\tts_bridge`? (Como a voz pertence à Raven/Estação e não ao jogo Whisper of Ink, levá-la junto deixa a Estação 100% autónoma e tira 6.408 ficheiros de dentro do repositório do jogo).
2. **Repositório Git em `C:\Users\marcu\Raven`:** Queres que `C:\Users\marcu\Raven` tenha o seu próprio `git init` independente (para versionar o Palácio e a Consola separados do jogo)?
3. **Obsidian:** Após movermos `docs/.obsidian` para `C:\Users\marcu\Raven\.obsidian`, bastará apontar o Obsidian uma única vez em *"Open folder as vault"* → `C:\Users\marcu\Raven`. De acordo?
