# Árvore de Processos, Conexões e Agentes

> [!quote] ==Quem acende quem, quem fala com quem, e quem é quem.== Registado e verificado em 2026-12-11, lendo os `.bat`, o mordomo `gerir_visor.ps1` e sondando as portas vivas. Este é o mapa de **arranque e de vizinhança** da casa — o resto da memória assume-o.

---

## 1. O arranque (a árvore)

A porta única é o launcher completo. Os outros `.bat` só encaminham para ele:

```
abrir_estacao.bat (raiz Raven) ──────────────┐
iniciar_visor_e_opencode.bat (atalho antigo) ─┤ call
                                               ▼
              04 - Estacao\visor\acender_raven.bat
                                               │
        ┌──────────────────────────────────────┼──────────────────────────────────────┐
        ▼ [1/3]                                ▼ [2/3]                                ▼ [3/3]
  CONSOLA (5173)                    gerir_visor.ps1 -Acao reiniciar          AGENTE (opencode)
  npm run dev em                    ├─ hub        servidor.py        :8770   reiniciar_agente
  04 - Estacao\consola              ├─ voz        tts_server.py      :8123   (o plugin só carrega
  (primeiro, para o ecrã            └─ PONTE      ponte_muse.py      :8776    no arranque — por
   não esperar a voz Kokoro)                                          isso REINICIA, não acende)
```

- O passo [2/3] é o **mordomo** (`visor/gerir_visor.ps1`): mata os antigos pelos command lines e arranca **um** de cada, decidindo pela **saúde** (`/health`), não pela existência do processo.
- O passo [3/3] reinicia a TUI do opencode para recarregar o plugin `.opencode\plugin\visor_raven.ts`.

## 2. Os processos (quem)

| Processo | Comando | Porta | Quem o arranca | Saúde |
|---|---|---|---|---|
| **Consola Raven** | `npm run dev` em `04 - Estacao\consola` | **5173** | `acender_raven.bat` passo 1 / `Start-Consola` | abre `http://localhost:5173` |
| **Hub (corpo/rosto)** | `python servidor.py --porta 8770` em `visor\` | **8770** | mordomo `Start-Hub` | `GET /health` |
| **Ponte Mercúrio** | `python -m atendimento.ponte_muse --porta 8776` | **8776** | mordomo `Start-PonteMuse` | health da sonda do mordomo |
| **Voz (TTS)** | `tts_bridge\.venv\...\python.exe tts_server.py --port 8123` | **8123** | mordomo `Start-Voz` | `GET /health` — Kokoro demora dezenas de segundos; **não matar o que ainda cresce** |
| **Agente Raven** | TUI `opencode` (plugin `visor_raven.ts`) | — (canais em ficheiro) | `acender_raven.bat` passo 3 (`reiniciar_agente`) | atividade/ca­deado no plugin |
| **Atendimento (sub-app, só dev)** | Vite em `consola\atendimento` | **5174** | manual em dev | proxy `/api` → hub 8770 |
| **Nó Golem** | `visor/no_agente.py` na Dell (`no:DESKTOP-SKS8FD7`) | — (anuncia-se ao hub) | `no_agente.bat` **na outra máquina** | recenseamento `rede.json` |
| **Macbunto (remoto)** | Mac mini 2010 Xubuntu, tailnet `macbunto` (`100.81.143.32`); serviço `raven-mao` | **8080** (Gaveta) | já vivo (SSH por chave); tarefa agendada **Raven - Gaveta** a cada 15 min na Estação | `Admin` → MÃOS (vivo, SSH active, 15 espelhos) |
| **MCP Raven local** | `visor/mcp_raven/servidor_mcp.mjs` (Node) | **8790** (`100.78.167.99:8790/mcp`, tailnet) | manual/sob demanda | **não estava a escutar** na sondagem de 11/12 — ver §6 |
| **Tailscale** (fora do repo) | processo do Tailscale | **8443** (observado: IPs tailnet) | sistema | expõe hub/ponte na tailnet/Funnel |

## 3. As conexões (quem fala com quem)

- **Consola → Hub** (`:8770`): API do Atendimento (`/api/atendimento/*`), administração (`/admin/*`) e o nervo da fala (`POST /api/fala` → `fala_usuario.json` → plugin → agente → `canal_tui.json` → SSE → consola).
- **Consola → Ponte** (`:8776`): direta quando a consola é servida pelo hub (`urlPonte()`); `/ponte-admin/*` é **só local/tailnet** (rejeita Tailscale Funnel com 403).
- **Hub ↔ Ponte**: partilham o banco vivo `atendimento.db` e o canal `visor/canal_chamados_mercurio.json`; a auditoria de rede vive em `rede_auditoria.json` (append-only).
- **Ponte ↔ Mercúrio** (nuvem Meta Muse): `Authorization: Bearer <MUSE_TOKEN>`; `/muse/*` é a fachada pública (Tailscale Funnel), `/ponte-admin/*` nunca sai da casa. Contrato: `PONTE_MUSE_RAVEN.md` + OpenAPI em `ponte_openapi.py`.
- **Hub → Goblin**: subprocesso `opencode run --agent goblin --format json --model <escolhido>` (`cwd` = raiz Raven, timeout 240 s). O widget pergunta por `POST /auditor/perguntar` e faz polling a `/auditor/estado`. O modelo **não** vem do frontmatter: é a preferência do painel (Sistema → Ajustes → Agente Goblin).
- **Hub → Nós (Golem)**: registo em `rede.json`; ordens = receitas de `tarefas.json` ou `shell` **só** com `permitir_shell` ligado no nó. Alvo que não é nó vivo nem pid → **404**.
- **Estação ↔ Macbunto**: SSH só por chave ed25519 (password fechada) pela tailnet. A **Gaveta Fria** (`raven-mao :8080/gaveta`, também por Funil Tailscale só para texto/notas/fotos descartáveis) recebe notas/links/fotos do telemóvel; a tarefa agendada **Raven - Gaveta** (15 min, `ferramentas/gaveta_puxar.ps1`) descarrega para `01 - Raven/memoria/entrada/AAAA-MM-DD/<id>/` + `INDICE.md` e só então consome no nó. Painel vivo no Admin.
- **Goblin → Hub/Ponte** (quando interativo): lê auditoria no hub (8770) e chamados na ponte (8776, `GET /ponte-admin/painel`); fallback só leitura `canal_chamados_mercurio.json`. No modo widget (`AUDITORIA DO HUB`) **não chama ferramentas** — o retrato já vem na mensagem.

## 4. Os agentes (quem é quem)

| Agente | Onde vive | Papel | Soberania / trava |
|---|---|---|---|
| **Marcus** | humano | decide e aprova | nada sai sem ele; aprovações, agenda, Git |
| **Raven** (master) | TUI opencode neste PC, via consola | mente do Palácio; código, painel, Ponte, memória | dona do repo e do `atendimento.db` |
| **Mercúrio** | nuvem Meta Muse (fora do PC) | arauto das redes `@artofblackplague` | não toca no disco local; age com aprovação |
| **Goblin** | local, **dentro do hub** (subprocesso opencode) | auditor do Palácio: postadas × não postadas, urgências, chamados | **só lê e avisa**; escrita só com cota/aprovação. Ficha: `agentes/goblin.md`; biblioteca operacional em `visor/atendimento/goblin/` |
| **Golem** | Dell `no:DESKTOP-SKS8FD7` | mãos da outra máquina (instala, organiza, abre) | não é LLM; obedece ao hub; shell só com interruptor. **Só sob demanda** (quando é preciso aceder ao celular, ao iPad ou ao servidor) e **desativado no Dell por ora** (Admin: mãos vivas = nativa + macbunto, 11/12) — a função mantém-se para quando for reativado com `no_agente.bat` |
| **Macbunto** | Mac mini 2010 na tailnet (`macbunto`, `100.81.143.32`) | **mão ativa** enquanto o Golem está parado: guarda a **Gaveta Fria**, hospeda e compila Vite, mantém espelhos | não pensa — guarda, vela e obedece; SSH só por chave; Funil só para barato/descartável (nunca ROM/filme). Ficha: `memoria/raven_mao_macbunto.md` |
| **Voz** | `tts_server.py` :8123 | fala Kokoro | processo, não agente; decidido por `/health` |

> **Terminologia:** na Administração, **MÃOS** são os **nós executores** (mão nativa do hub, macbunto, Golem/Dell quando vivo) — máquinas que recebem e executam ordens. Mercúrio e Goblin **não são mãos** nesse sentido: são **servos nomeados** da Raven (fichas em `agentes/`), com papéis distintos — o arauto externo e o zelador local. Não confundir os dois registos. E **ser agente é mais do que administrar consultas**: agente tem identidade, domínio, memória e fronteiras — a rotina estreita do Goblin (auditar/consultar) é a função dele hoje, não o teto da categoria. O **Muse/Mercúrio é agente online** e agrega muitas conexões à casa (Meta/Instagram/WhatsApp/Drive/Mesa via ponte); o **Golem só é chamado sob demanda** — quando é preciso aceder ao celular, ao iPad ou ao servidor — e está desativado por ora. E **Goblin não é a ponte**: a ponte é o processo `ponte_muse.py` (8776); o Goblin é o agente local que a lê e que corre com um **provedor/modelo configurável** via opencode/OmniRoute (imposto com `--model`, hoje `opencode/deepseek-v4.1-flash-free`).

## 5. Regras de operação (as armadilhas já pagas)

1. **Um hub só.** O `SO_REUSEADDR` do Windows deixa **dois** `servidor.py` na 8770 e o browser fala com um ao acaso (código velho = respostas erradas). Quem mata duplicados é o mordomo; a consola **nunca se mata a si mesma** (`GET /admin/servidores`, `POST /admin/limpar`).
2. **Saúde, não processo.** Um `tts_server` vivo-mas-preso não serve a 8123; e a voz demora a carregar. O mordomo decide por `/health` com paciência.
3. **Plugin só no arranque.** Mudou o plugin → reiniciar o opencode (`reiniciar_agente`). Sessão nascida antes do plugin = agente às cegas, e o desenho fail-silent esconde-o.
4. **Arranque canónico = `acender_raven.bat`.** Não subir `servidor.py` à mão solto (duplica, salta o health-check e a limpeza). Processo de vida longa lançado de dentro de uma ferramenta pode deixar essa ferramenta “a correr” para sempre — usar o mordomo destacado.
5. **Tripas não se versionam.** `rede.json` (tem token), canais `fala_*.json`/`canal_*.json`, `preferencias_painel.json`, `modelos_goblin.json`, `auditor_ultimo.json`, `muse_token.txt`, `gemini_key.txt` vivem no disco e estão no `.gitignore` do visor (`visor/.gitignore`).

## 6. Consolidação — esta árvore vs a documentação anterior (comparação 2026-12-11)

| Tema | Os docs antigos diziam | Verificado em 11/12 | Onde ficou consolidado |
|---|---|---|---|
| Arranque e ordem | `raven_consola_estado` §4: arranques manuais (voz → hub → consola → opencode), sem `.bat` e sem ponte | Porta única `acender_raven.bat`: consola → mordomo (hub+voz+ponte) → agente | §1–§2 deste doc; §4 do estado corrigido |
| Âmbito do mordomo | F5: «gere hub + voz» | `reiniciar` também sobe consola e ponte (`Start-PonteMuse`) | F5 corrigido no estado |
| Ponte 8776 | Só na arquitetura Raven↔Mercúrio e no contrato; ausente do arranque/estado | Sobe pelo mordomo, junto do hub | §2–§3; bullet novo no §4 do estado |
| Goblin | **Ausente** da memória (sem ficha); modelo lido do frontmatter (minimax fixo) | Configurável no painel e imposto com `--model` (hoje deepseek); última execução visível em Sistema → Ajustes | Ficha `agentes/goblin.md`; ERROS 3/5 da biblioteca do Goblin; §3–§4 |
| Mãos vs servos | «Mão» para Golem/Macbunto sem distinção; taxonomia do mapa sem pasta `agentes/` | Mãos = nós executores; Mercúrio/Goblin são servos nomeados, não mãos | Nota de terminologia (§4); mapa mental §2 corrigido |
| Golem | Ficha descreve a função como ativa | **Desativado no Dell por ora**; mãos vivas = nativa + macbunto | `golem.md` (Estado); §4 |
| Macbunto / Gaveta Fria | Ficha completa (`raven_mao_macbunto.md`) mas isolada — fora do mapa e da árvore | Mão ativa: `raven-mao :8080/gaveta` + tarefa de 15 min para `memoria/entrada/` | §2–§4 deste doc |
| MCP local :8790 | Arquitetura apresenta-o como P0 vivo na tailnet | **Porta livre** na sondagem; os “5 MCP” da Administração são as ligações do opencode, não este servidor | Linha honesta em §2; este registo |
| Administração UI | `/admin/servidores` lista hub + opencode | Ponte, voz e consola **fora** da lista; Goblin aparece como «opencode» sem nome | Gap registado — alargar o endpoint fica pendente (exige restart do hub) |

Os diários e registos datados (`raven_diario.md`, `raven_erros_e_bugs.md`, `raven_log_do_fio.md`) **não foram reescritos**: são história. Onde um registo antigo descreve um arranque manual ou um hub duplicado, lê-se como episódio — a doutrina vigente é a deste documento.

---

**Ver também:** `raven_consola_estado.md` (F5 — os Servidores/mordomo e os hubs fantasmas), `raven_mente_mapa.md` §4k (índice), `raven_scripts_e_desenvolvimento.md` (secção Administração), `arquitetura_comunhao_raven_mercurio.md` (Raven ↔ Mercúrio) e a biblioteca operacional do Goblin em `04 - Estacao\visor\atendimento\goblin\`.
