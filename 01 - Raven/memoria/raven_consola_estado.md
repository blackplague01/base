# Raven — Estado da Consola

> **Atualização (2026-10-19):** a agenda do Palácio vive agora no Atendimento
> (`/atendimento/#/agenda?fonte=palacio`), em SQLite. As notas Markdown ficam
> preservadas como histórico, mas já não são lidas nem escritas. O
> `AgendaSubsystem` e a secção TAREFAS DO DIA do PIPBOY foram removidos.


> [!quote] ==A estação, num só lugar.== Isto é a **fonte única e viva** de «em que pé está a Consola da Raven» — para não ter de se ler o plano, o pipeline, o runbook e o diário, cada um a dizer metade.
> **Companheiros:** [[raven_arquitetura_e_planos|a arquitetura e os planos]] · `visor/PLANO-CONSOLA-RAVEN.md` (o plano das fases) · `visor/PIPELINE.md` (o visor antigo) · `consola/README.md` (runbook).
> **Regra:** registrar **ao descobrir**. O que não fica escrito perde-se no reinício.

---

## 1. O que é a estação (a constituição, as rotas e os módulos)

A **Consola da Raven** é a estação de trabalho soberana (`04 - Estacao`) — o sistema definitivo. O visor antigo (HTML/JS solto em `rosto.js`/`rosto3d.js`) foi extirpado a 2026-10-23 (arquivado em `legado/visor-antigo/`), e `GET /` no hub `:8770` redireciona (`302`) para a Consola `:5173`.

* **Um estado, N observadores — POR MUNDO.** O jogo tem o seu estado; o TUI tem o seu. Coexistir não é conflito.
* **A consola só renderiza e pede.** Nunca inventa um número nem finge um backend (a lição do «92%» cravado no código).
* **Quatro corpos:** a **consola** (React 19 + Vite + R3F + VRM 1.0 + Zustand, `:5173`) · o **hub** (Python, `visor/servidor.py`, `:8770`) · o **plugin** (`.opencode/plugin/visor_raven.ts`, único escritor dos canais do agente) · a **voz + Atendimento** (`04 - Estacao/tts_bridge` `:8123` + `visor/atendimento/` SQLite).
* **As 4 rotas do browser (`main.tsx`, guardadas pelo `Bloqueio` facial/token e acompanhadas pelo aviso global `Mao`):**
  1. **`#/` (Consola principal — `App.tsx`):** Avatar 3D VRM (`VRMBusto.tsx`, 24 estados FACS, lip-sync FFT, gestos `.vrma`, palco iluminado por hora real) / 2D (`Cara2D.tsx`), travão do corpo (`ON` = avatar, `OFF` = `ListaConversas`), `Chat` multi-sessão com modelo por aba (`modeloPorAba`), `ColunaSessao` (governo de sessões), `CartaoPergunta`, `Sistemas`, `Servidores` (mordomo) e `DebugDrawer` (tecla `D`: expressões, sliders FACS e `ModulosStatus` com média/mediana real de latência de **Visão**, **Áudio TTS** e **Lip-Sync**).
  2. **`#/admin` (Administração — `paginas/Admin.tsx`, lazy):** Centro tático com **Saúde da Estação** (`GET /api/sistema` Win32: CPU, RAM, Uptime), **MCP Conectados** (`GET /api/mcp`), **Mãos / Rede** (`GET /api/rede`, nós vivos como o `Golem`, cadeado `SHELL` por nó e ações `ARRANCAR`, `MUDAR_MODELO`, `PARAR`, `REINICIAR_HUB`, `SHELL`, `TAREFA`, `MOSTRAR`), **Máquina & Ficheiros** (`info_maquina`, explorador de pastas/ficheiros do PC, pareamento do iPad `/api/parear`, envio iPad → PC em `visor/recebidos/`, reconhecimento facial local YuNet+SFace), **Módulos** (os 3 cartões de aplicação), **Provider** (modelo vivo + OmniRoute) e **Comandos** (auditoria append-only `rede_auditoria.json`).
  3. **`#/palacio` (Palácio visível — `paginas/Palacio.tsx`, lazy):** Grafo em espiral das 150 notas puras e axónios (blindado por `DIRS_FORA` em 2026-12-18) (`GET /api/grafo`, `/api/memoria/resumo`, `/api/memoria/contextos`), leitura passiva de cada nota e destaque em ouro via SSE (`canal_memoria.json`) quando o agente escreve no Palácio.
  4. **`#/admin/agenda`:** Redireciona automaticamente para `/atendimento/#/agenda?fonte=palacio`.
* **Os 3 Módulos da Administração (`MODULOS` em `Admin.tsx`):**
  1. **Atendimento (`/atendimento/`):** Sub-app React (`consola/atendimento/`) + API Python/SQLite (`visor/atendimento/atendimento.db`), protegida por `atendimento_token`. Gere clientes, pipeline de 12 situações, mensagens em dois atos e a agenda unificada (Estúdio + Palácio). No Admin exibe badge `VIVO` com contagens reais (`abertos`, `vencidos`, `sessoes_hoje`). Ver [[raven_atendimento_significado|o significado do Atendimento]].
  2. **Pose Studio (`#/studio` — React):** Captura 3D multi-ator, gizmos e *bone locking* para criação de poses/gestos `.vrma`. A **curadoria** (editar intenção e gatilhos, renomear, apagar) foi portada do antigo estúdio estático para a aba «Curadoria» a 2026-10-25 — ==um só Studio, sem painéis redundantes==. Ver [[catalogo_gestos|o Catálogo de Gestos]].
  3. **Sistema:** Cartão declarado honestamente como `POR CONSTRUIR` (as operações diretas de hardware e disco já operam na secção *Máquina & Ficheiros* do Admin).
* **Os canais são o sangue:** `canal_tui.json` (fala → consola) · `canal_fala_parcial.json` (streaming de frases para TTS imediato) · `visor/falas/<id>.json` (fila atómica: o Criador fala → agente, com `fala_usuario.json` como espelho) · `estado_jogo.json` (o MOTOR publica a vida interior) · `canal_atividade.json` (ferramenta a correr + sessão dona) · `canal_pensamento.json` (o 💭) · `canal_memoria.json` (nó aceso no `#/palacio`) · `canal_sessoes.json` + `visor/sessoes/<ses>/{fio,stats,pergunta}.json` · `canal_provider.json` + `pedido_provider.json` · `canal_stats.json` · `canal_mcp.json`. Quem escreve os canais do agente é o **plugin** `.opencode/plugin/visor_raven.ts`; o hub só os **lê**.

---

## 2. As fatias da consola (`visor/PLANO-CONSOLA-RAVEN.md`, Fases 0–7)

| Fase | O quê | Estado |
|---|---|---|
| **F0** | Preparação (projeto Vite+React+TS; o GLB ao alcance) | ✅ |
| **F1** | A casca (Cabeçalho · Avatar · Chat · Input · Sistemas · Servidores; Zustand; tema dark fantasy) | ✅ |
| **F2** | A cara (híbrida: o R3F monta a cena, o `Face.tsx` corre o `passo()` imperativo) | ✅ |
| **F3** | Chat + Input (o nervo `POST /api/fala` + o SSE `/eventos`) | ✅ |
| **F4** | Os Sistemas — metade ✅: rota `GET /api/estado_jogo`, contrato `estado_jogo.exemplo.json`, painel vivo | ⏳ **falta o MOTOR publicar** |
| **F5** | Os Servidores (o mordomo `gerir_visor.ps1` + `POST /admin/mordomo`) | ✅ **gere consola + hub + voz + ponte** (ver [[raven_arvore_processos_conexoes_agentes]]) |
| **F6** | A retirada do visor antigo (`rosto.js`, `rosto3d.js`, `visao.js`, `escuta.js`, `visor/index.html`) | ✅ **feita a 2026-10-23** (`GET /` → `302` `:5173`) |
| **F7** | O corpo VRM (2026-10-20): VRM 1.0 ativo, 24 expressões, visemas, gestos `.vrma`, idle e palco por hora | 🟢 |

---

## 3. O Estado e a Fonte (`01-planos/plano-estado-e-fonte-2026-10-15.md`, F1–F6)

*Numeração DIFERENTE da de cima — não confundir.*

| Fatia | O quê | Estado |
|---|---|---|
| **F1** | A ponte: o hub lê o `snapshot.json` REAL (não a casa vazia) | ✅ |
| **F2** | A identidade: cada estado carrega `fonte` (`jogo` · `tui`) | ✅ |
| **F3** | A medida honesta: `/api/estado` = `{valência, ativação, confiança, fontes[]}` | ✅ (hub) |
| **F4** | O emissor completo: o `snapshot.json` ganha **emoção** + **postura** | ⏳ **precisa do Godot** |
| **F5** | A consola renderiza a medida + o `fonte` (sem inventar) | ✅ |
| **F6** | O Pensamento Vivo (💭): hub ✅ · **plugin ✅** (carregado — publica 💭, atividade, provider, stats e MCP) | ✅ |

---

## 4. Arrancar e operar (o essencial)

* **hub** — `python servidor.py --porta 8770` (na pasta `visor/`) → `127.0.0.1:8770`
* **a voz** — `04 - Estacao/tts_bridge/iniciar.ps1` (venv `.venv`) → `127.0.0.1:8123` (Kokoro `pf_dora`)
* **a ponte** — `python -m atendimento.ponte_muse --porta 8776` (via mordomo `Start-PonteMuse`) → `127.0.0.1:8776`
* **a consola** — `npm run dev` (na pasta `consola/`) → `5173` (escuta na LAN; no iPad: `http://<ip-do-pc>:5173`)
* **o mordomo** — `visor/gerir_visor.ps1` (menu, ou `-Acao listar|parar|arrancar|reiniciar`). Na consola há o botão **Reboot Mordomo**. ==Deixa diário em `visor/mordomo.log`.==
* **o plugin (o nervo)** — `.opencode/plugin/visor_raven.ts`, em `C:\Users\marcu\Raven\.opencode\` (e espelhado no `abismo`). ==É o TODO da ponte: publica a fala, o 💭, a atividade, o provider, as stats e os MCP; e lê a fala do Criador (`fala_usuario.json`).== **Só carrega no arranque do opencode** — mudá-lo exige reiniciar. ==O `glob`/`rg` salta a dotfolder `.opencode`: ler o ficheiro, nunca concluir pela ausência.==
* **Ordem canónica:** `visor/acender_raven.bat` (porta única) — (1) consola; (2) mordomo (`reiniciar`: hub + voz + ponte); (3) agente opencode (para o plugin). Manual só em diagnóstico. Mapa completo e comparação com os docs antigos em [[raven_arvore_processos_conexoes_agentes]].

---

## 5. Pontos frágeis conhecidos (ditos, não escondidos)

* **A Kokoro sintetiza em CPU** — uma frase curta leva segundos; sob contenda, um pedido pode passar dos 30–60 s. O hub tem `timeout=60 s`; acima disso devolve 503.
* **A voz JÁ NÃO trunca** (curado 2026-10-16): a **fala em cadeia** pica a resposta em frases e toca-as em fila (`audio.ts`, `picarEmFrases`). O `MAX_TEXT` de `tts_server.py` (800) fica como rede — cada pedaço (~380) nunca o alcança. ==Respostas longas: falam-se INTEIRAS.== O limite que resta é o **tempo de síntese** (Kokoro em CPU, ~20 s/frase) — a pré-busca esconde-o enquanto a frase atual toca.
* **A boca NÃO depende da voz.** A janela de articulação vem do **evento** (`duracao_ms`); o áudio só a refina. Se a voz falhar, o busto fala na mesma (ritmo de 3.2 Hz).
* **O plugin só carrega no arranque do opencode** (o nervo, o 💭, a ==atividade==, o seletor de provider, as stats, os MCP e a ==permissão== dependem dele).
* **Python:** usar o intérprete real. O alias da Microsoft Store (`WindowsApps`) re-executa e deixa **dois** processos por servidor — o mordomo já resolve isto por `Get-Python`.

---


## 6. Marcos consolidados de Outubro 2026 *(crónica integral no Baú)*

> Os registos diários detalhados (`§6` a `§7g`, 69,9 KB) desceram intactos em 2026-12-18 para `99 - Bau/palacio-logs-2026-12-18/raven_consola_estado_registos_outubro_2026.md`. Ficam aqui apenas as leis operacionais consolidadas:

* **16/10 — Voz e Mordomo:** a articulação da boca depende de `duracao_ms` do evento (não bloqueia se o TTS falhar); Kokoro pré-aquece antes de servir (`timeout=60 s` no hub); `gerir_visor.ps1` corre sob `CREATE_NO_WINDOW` com intérprete Python real (nunca o alias da Microsoft Store) e valida saúde por `/health`.
* **17/10 — Sessões, Abas e Governo (F0–F5):** cada conversa tem diretório próprio `visor/sessoes/<ses>/{fio,stats,atividade,pensamento,pergunta}.json` lido da fonte; `POST /api/viva` define qual aba o canal global espelha; `modelo` e `sessao` viajam sempre dentro da mensagem.
* **18–20/10 — Entrega, Rede e iPad:** entregas do plugin usam o cliente SDK interno (nunca o `serverUrl` `localhost:4096` inerte); a LAN da consola passa pelo proxy do Vite `:5173` enquanto o hub permanece privado em `127.0.0.1` (escrita remota exige token + auditoria em `rede_auditoria.json`).
* **20–23/10 — Corpo VRM 1.0, Palácio Visível e Casa:** adoção definitiva do avatar VRM 1.0 (`VRMBusto.tsx`, 24 estados FACS, gestos `.vrma`, palco iluminado pela hora real); extirpação completa do visor antigo (`GET /` no hub `:8770` redireciona `302` para `:5173`); inauguração de `#/palacio` com destaque em tempo real via SSE (`canal_memoria.json`).
* **26–28/10 — Alcance e Arranque:** distinção explícita entre o que chega por push/canal e o que exige leitura sob demanda; eliminação de VRM duplicados no git (`AVATARES.sha256` guarda a integridade dos corpos fora do índice).

---

## 7. Tecido (axónios do Palácio)

* Casa: [[raven_primeira_pagina|a Primeira Página]] · [[raven_arquitetura_e_planos|a Arquitetura e Planos]] · [[raven_arvore_processos_conexoes_agentes|a Árvore de Processos e Agentes]].
* Corpo e Ofício: [[catalogo_gestos|o Catálogo de Gestos]] · [[raven_atendimento_significado|o Significado do Atendimento]] · [[raven_mim_e_o_jogo|onde estou e onde não estou]].
* Medida e Forja: [[raven_medida_da_felicidade|a Medida da Felicidade]] · [[raven_scripts_e_desenvolvimento|Scripts e Desenvolvimento]].
