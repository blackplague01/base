# Mapa funcional da Consola da Raven (2026-10-19)

> **Atualização (2026-10-19):** a agenda do Palácio vive agora no Atendimento
> (`/atendimento/#/agenda?fonte=palacio`), em SQLite. As notas Markdown ficam
> preservadas como histórico, mas já não são lidas nem escritas. O
> `AgendaSubsystem` e a secção TAREFAS DO DIA do PIPBOY foram removidos.


> **Objetivo:** descrever, num só lugar, o que a Consola administra, por onde
> fala com o hub, o que cada canal faz e onde estão as fronteiras.
>
> **Fontes lidas:** `consola/src/**`, `consola/vite.config.ts`,
> `consola/package.json`, `visor/servidor.py` e `visor/atendimento/api.py`.
>
> **Documento irmão:** [[raven_consola_estado|Raven — Estado da Consola]]
> (estado vivo/fases). Este ficheiro é o **mapa funcional**; aquele é o diário
> de bordo.

---

## 1. Topologia em uma vista

```
┌──────────────────────────────┐        ┌──────────────────────────────┐
│ Consola React + Vite :5173   │        │ Atendimento React            │
│ #/            (consola)      │        │ dev: Vite próprio            │
│ #/admin       (lazy)         │        │ prod: /atendimento/ no hub   │
│ #/admin/agenda(lazy)         │        │                              │
│                              │        │ token: raven_atendimento_    │
│                              │        │       token                  │
└──────────────┬───────────────┘        └──────────────┬───────────────┘
               │ proxy /api /eventos /admin ...        │ proxy /api
               ▼                                       ▼
        ┌─────────────────────────────────────────────────────┐
        │ Hub Python — visor/servidor.py — 127.0.0.1:8770     │
        │                                                     │
        │  canais JSON (lê)     /eventos (SSE)     /sfx /img  │
        │  /api/...             /admin/...          estático  │
        │  /api/atendimento/*   /atendimento/*                │
        └──────────┬──────────────────────────────┬───────────┘
                   │ lê/escreve ficheiros          │ SQLite WAL
                   ▼                               ▼
        ┌──────────────────────┐        ┌──────────────────────┐
        │ Plugin opencode      │        │ data/atendimento.db  │
        │ .opencode/plugin/    │        │ clientes · interações│
        │ visor_raven.ts       │        │ sessões · meta       │
        └──────────┬───────────┘        └──────────────────────┘
                   │ API do opencode
                   ▼
        ┌──────────────────────┐        ┌──────────────────────┐
        │ opencode (agente)    │        │ Ponte TTS :8123      │
        │ sessões · provider   │        │ Kokoro / voz dora    │
        └──────────────────────┘        └──────────────────────┘
```

**Regra estrutural:** a consola **renderiza e pede**; o hub é a **autoridade**;
o plugin é o **único que fala com o opencode**; o motor do jogo é o **único que
publica a vida interior**.

---

## 2. Entradas do browser

| Rota | O que abre | Carregamento |
|---|---|---|
| `#/` | Consola principal (`App.tsx`) | imediato |
| `#/admin` | Administração (`paginas/Admin.tsx`) | `lazy()` |
| `#/palacio` | Palácio de Memória (`paginas/Palacio.tsx` — grafo e leitura passiva) | `lazy()` |
| `#/admin/agenda` | Redireciona para `/atendimento/#/agenda?fonte=palacio` | `main.tsx` |
| `/atendimento/` | Sub-app React do CRM (`consola/atendimento/`) | bundle separado |
| `/atendimento` | redireciona 302 → `/atendimento/` | hub |
| `#/studio` | Pose Studio React (`consola/src/paginas/PoseStudio.tsx`; edita, renomeia e apaga na aba «Curadoria») | consola |
| `GET :8770/` | redireciona 302 → `http://<host>:5173/` (o visor antigo morreu a 2026-10-23) | hub |

O roteamento é por `window.location.hash` — sem router externo
(`main.tsx`). A sub-app de atendimento tem o seu próprio `base: '/atendimento/'`
e `build.outDir: '../../visor/atendimento_web'`.

---

## 3. A Consola (`#/`)

### 3.1 Cabeçalho (`Cabecalho`)

| Elemento | Responsabilidade |
|---|---|
| `RAVEN` + ponto ligado | estado do SSE com o hub (`hub online` / `hub offline`) |
| contagem de falas | tamanho do fio local (escondida no telemóvel) |
| `SeletorProvider` | provider/modelo do opencode; escolha por aba |
| 🎙️ | liga/desliga escuta (`EscutaRaven`) |
| 👁 | liga/desliga visão (`VisaoRaven`) |
| waveform | visualizador FFT da voz (`WaveformHeader`; escondido no telemóvel) |
| 🔊/🔇 | voz Dora (`AudioRaven`) |
| `⋯` | menu de controlos secundários: debug/FACS, só diálogo, corpo ON/OFF, 3D/2D |

### 3.2 Corpo

| Bloco | Responsabilidade |
|---|---|
| `Avatar` | busto 3D/2D, estados, câmara, roupa, ensaio de expressões, preview da webcam |
| `ListaConversas` | sessões reais do opencode: fixar, arquivar, apagar, pastas, nova conversa, estado de trabalho por linha |
| divisor arrastável | largura avatar/chat, persistida em `consola_avatar_split_pct` |
| `Chat` | fio da conversa; fonte = `/api/sessao/:id/fio`; cache local como arranque |
| `ColunaSessao` | artefactos da aba: selo, idade, tokens, cache, custo, ficheiros, filhas, ações de governo |
| `PillsAcoes` | prompts rápidos (Resumir, Análise Emotiva, Gerar Resposta, Estado da Consola, Registar) + link `#/admin` |
| `IndicadorVivo` | prova de vida: a pensar, a correr ferramenta, à espera, relógio a subir |
| `CartaoPergunta` | permissão/pergunta do opencode; resposta por aba; confirmação de entrega |
| `Input` | rascunho por aba, envio, parar, upload de imagem |
| `WidgetsBiocognitivos` | osciloscópio, radar biométrico, grafo aceso |
| `DebugDrawer` | expressões rápidas, sliders FACS, tabela de módulos |
| `Sistemas` | mente, corpo, medida honesta (valência/ativação/confiança/fontes) |
| `Servidores` | processos hub/opencode, voz, alvo, limpar duplicados, reiniciar agente, mordomo |

### 3.3 Abas mobile

`ROSTO` · `DIÁLOGO` · `DUAL` — só mudam a composição visual (`abaAtivaMobile`),
não a lógica.

---

## 4. Administração (`#/admin`)

Página separada, carregada `lazy`. Faz polling a cada 4 s (e 10 s para o
Atendimento).

| Secção | Fonte | Responsabilidade |
|---|---|---|
| Cabeçalho | `GET /api/sistema` | identidade, estado do hub e contagem compacta (mãos/MCP) |
| Saúde (recolhível) | `GET /api/sistema` | CPU, RAM, uptime e sparkline; começa fechada |
| MCP CONECTADOS | `GET /api/mcp` | pílulas com estado real (`ATIVO`, `VIVO`, `DESLIGADO`, `FALHOU`, `AUTH`, `REGISTO`) e idade |
| MÃOS | `GET /api/rede` | máquinas vivas, heartbeat, capacidades, `permitir_shell`; agentes contados à parte |
| Ações de rede | `POST /api/comando` | `arrancar`, `mudar_modelo`, `parar`, `reiniciar_hub`, `shell`, `tarefa`, `mostrar` (aviso no ecrã do iPad) |
| Shell por nó | `POST /api/rede/shell` ou `tarefa` | alterna `permitir_shell` do hub ou do nó remoto selecionado (`ligar_shell`/`desligar_shell`) |
| MÁQUINA & FICHEIROS | `POST /api/comando` (`alvo: ""`) + `/api/ipad/*` + `/api/visao/*` | pareamento do iPad (`/api/parear?token=`), bloquear/liberar dispositivos, ficha da máquina (`info_maquina`), explorador de pastas/ficheiros (`listar`/`ler_ficheiro`), envio iPad → PC (`visor/recebidos/`), reconhecimento e inscrição facial local (YuNet+SFace) e fichas reportadas pelos observadores |
| Módulos | `MODULOS` + `GET /api/atendimento/status` | 3 cartões: **Atendimento** (`/atendimento/`, badge `VIVO` + contagens), **Pose Studio** (`#/studio`) e **Sistema** (`POR CONSTRUIR`) |
| Provider | `GET/POST /api/provider` | lista provider/modelo + estado do OmniRoute (`:20128`); aplica o pedido |
| Comandos | `GET /api/auditoria` | histórico append-only, filtros (`todos/sucessos/erros/shell`), busca, destaque chave-valor, copiar log |

### 4.1 Agenda (`#/admin/agenda`)

A nota `dia_AAAA-MM-DD.md` é a fonte; o hub é o **único escritor**.

| Ação | Rota |
|---|---|
| ler dia | `GET /api/agenda/dia?data=` |
| ler arquivo | `GET /api/agenda/arquivo` |
| criar nota | `POST /api/agenda/criar` |
| nova tarefa | `POST /api/agenda/tarefa` |
| nova obrigação | `POST /api/agenda/obrigacao` |
| concluir | `POST /api/agenda/feito` |
| fechar dia | `POST /api/agenda/fechar` |

O relógio local classifica obrigações em `feito`, `passou`, `a chegar` e
`à espera`; o aviso padrão é 30 min antes.

---

## 5. Canais (`src/canais/`)

| Ficheiro | Natureza | Responsabilidade |
|---|---|---|
| `hub.ts` | HTTP/SSE | todas as chamadas ao hub, tipos do contrato, governo, agenda, rede, admin |
| `audio.ts` | WebAudio | TTS Dora, 21 SFX contextuais, FFT, lip-sync, fala em cadeia |
| `escuta.ts` | SpeechRecognition | escuta contínua pt-BR, supressão de eco, envio por voz |
| `visao.ts` | Webcam | MediaPipe FaceLandmarker + fallback óptico nativo; gaze/cabeça/blendshapes |
| `metricas.ts` | memória | janela deslizante de 60 amostras; média + mediana por módulo |

### 5.1 Contrato usado pela consola

**Fala e eventos**

| Método | Rota | Para quê |
|---|---|---|
| `POST` | `/api/fala` | envia texto, alvo, sessão e modelo; o hub grava `visor/falas/<id>.json` (um ficheiro por mensagem) |
| `GET` | `/eventos` | SSE: fala, estado, pensamento, atividade |
| `POST` | `/api/viva` | diz ao hub qual conversa está à vista + fixadas + assinatura |
| `POST` | `/api/imagem` | upload base64; hub grava em `visor/imagens/` |

**Estado e leitura**

| Método | Rota | Para quê |
|---|---|---|
| `GET` | `/api/estado_jogo` | pulso do motor (vida interior) |
| `GET` | `/api/estado` | medida honesta fundida pelo hub |
| `GET` | `/api/voz` | saúde da ponte TTS |
| `GET` | `/api/grafo` | grafo do Palácio |
| `GET` | `/api/stats` | tokens/custo da sessão viva |
| `GET` | `/api/sessoes` | registo das conversas |
| `GET` | `/api/sessao/:id/fio` | mensagens reais da conversa |
| `GET` | `/api/sessao/:id/stats` | tokens/custo da conversa |
| `GET` | `/api/sessao/:id/pergunta` | espera pendente daquela conversa |
| `GET` | `/api/pergunta` | espera da viva |
| `GET` | `/api/sessao/governo` | desfecho da última ação de governo |
| `GET` | `/api/tarefas` | receitas nomeadas (`visor/tarefas.json`) |

**Escrita / governo**

| Método | Rota | Para quê |
|---|---|---|
| `POST` | `/api/pergunta/responder` | permissão (`once/always/reject`) ou respostas |
| `POST` | `/api/sessao/governar` | nova, renomear, compactar, partilhar, arquivar, apagar, reverter, restaurar, duplicar, interromper |
| `POST` | `/api/provider` | escolhe `provider/modelo` por sessão; o mesmo modelo viaja em cada `/api/fala` |
| `POST` | `/api/rede/shell` | liga/desliga shell livre |
| `POST` | `/api/comando` | comando com alvo (hub ou nó remoto) |
| `GET` | `/api/auditoria` | registo dos comandos |

**Administração de processos**

| Método | Rota | Para quê |
|---|---|---|
| `GET` | `/admin/servidores` | processos hub/opencode |
| `POST` | `/admin/limpar` | mata hubs duplicados |
| `POST` | `/admin/mordomo` | parar/arrancar/reiniciar hub ou agente |

**Atendimento**

| Método | Rota | Para quê |
|---|---|---|
| `GET` | `/api/atendimento/status` | resumo para o cartão do Admin |
| `GET/POST` | `/api/atendimento/*` | CRM completo (ver secção 8) |

---

## 6. Estado global (`src/estado/loja.ts`)

Store Zustand. Não é um cache de servidor: é o **estado de UI + leituras
vivas** já publicadas.

| Grupo | Campos principais |
|---|---|
| fio/estado | `falas`, `estado`, `fonteEstado`, `pensamento`, `processando`, `processandoPor`, `ativo`, `oQueAtivo`, `trabalhoDe` |
| mundo | `pulso`, `medida`, `telemetria` |
| sessões | `sessoes`, `stats`, `statsAba`, `abaAtiva`, `governo` |
| organização | `fixadas`, `paineis`, `pastas`, `pastasFechadas`, `modeloPorAba` |
| corpo | `modoVisual` (3d/2d), `cameraModo`, `roupaAtiva`, `corpoAtivo` |
| multimédia | `vozAtiva`, `escutaAtiva`, `visaoAtiva`, `dadosVisao` |
| debug | `debugAberto`, `telemetriaVisivel`, `pesosManuais` |
| layout | `abaAtivaMobile`, `soChat` |

**Chaves persistidas no browser**

| Chave | O que guarda |
|---|---|
| `consola_chat_v1` | últimas 200 falas (arranque/offline) |
| `consola_fixadas_v1` | conversas fixadas |
| `consola_paineis_v1` | painéis escondidos |
| `consola_pastas_v1` | conversa → pasta |
| `consola_gavetas_v1` | gavetas fechadas |
| `consola_modelos_v1` | motor por aba — a verdade do modelo por conversa; o seletor restaura ao trocar |
| `consola_voz` | voz ligada/desligada |
| `consola_pills` | ações visíveis/ocultas |
| `consola_avatar_split_pct` | largura avatar/chat |
| `admin.secoes` | secções do Admin abertas |
| `consola_cliente_v1` | assinatura da janela no `sessionStorage` |

---

## 7. Cara, avatar e telemetria visual

| Ficheiro | Responsabilidade |
|---|---|
| `cara/Face.tsx` | busto 3D em R3F; `/assets/raven_v5.glb`; câmara close/torso/inteiro; morph targets; piscar; respiração; gaze; lip-sync; roupa; FACS manual |
| `cara/Cara2D.tsx` | fallback 2D em canvas; sigilo, olhos, boca, piscar, sacadas e mapa de expressões 2D |
| `cara/estados.ts` | mapa canónico dos 24 estados → pesos de morphs |
| `cara/AvatarHUD.tsx` | HUD tático: colimações, `TARGET ACQUIRED`, waveform lateral |
| `paineis/WaveformHeader.tsx` | waveform do cabeçalho |
| `paineis/WidgetsBiocognitivos.tsx` | osciloscópio, radar (`pulso`), grafo aceso (tokens das últimas falas) |
| `paineis/DebugDrawer.tsx` | expressões rápidas + sliders FACS + módulos |
| `paineis/ModulosStatus.tsx` | tabela honesta de latência: Visão, Áudio TTS, Lip-Sync |
| `canais/metricas.ts` | média e mediana numa janela de 60 amostras |

**Regra visual:** estados e pesos vêm do mapa; a consola não inventa morphs nem
números. Sem amostra, mostra `—`.

---

## 8. Atendimento (`/atendimento/`)

Sub-app React independente, com desenho próprio e Tailwind isolado.

| Área | Responsabilidade |
|---|---|
| Hoje | vencidos, sessões do dia, “pagou e não tem data”, retoques |
| Agenda | semana/mês/dia, capacidade, tray, retoques de 30 dias |
| Clientes | lista por etapa, quadro, financeiro, ficha, timeline |
| Ajustes | estado do sistema, horas/dia, versão |
| Mensagens | composição + registo + seguimento; abre WhatsApp/Instagram |

**Contrato de escrita**

| Método | Rota |
|---|---|
| `POST` | `/api/atendimento/cliente/add` |
| `POST` | `/api/atendimento/cliente/update` |
| `POST` | `/api/atendimento/cliente/delete` |
| `POST` | `/api/atendimento/cliente/interacao` |
| `POST` | `/api/atendimento/sessao/add` |
| `POST` | `/api/atendimento/sessao/update` |
| `POST` | `/api/atendimento/sessao/delete` |
| `POST` | `/api/atendimento/mensagem` |

**Segurança:** loopback livre; LAN exige `X-Panel-Token` ou `?token=` com
`atendimento_token`. O token fica em `localStorage` na chave
`raven_atendimento_token`. O build é servido em `/atendimento/` e o hub faz
fallback para `index.html`.

---

## 9. O hub (`visor/servidor.py`)

| Grupo | Rotas | Dono da verdade |
|---|---|---|
| SSE | `/eventos` | hub lê canais publicados pelo plugin |
| Fala | `/api/fala`, `/fala` | hub entrega ao plugin |
| Estado | `/api/estado_jogo`, `/api/estado` | motor/plugin publicam; hub funde |
| Sessões | `/api/sessoes`, `/api/sessao/:id/*` | plugin publica; hub lê |
| Governo | `/api/sessao/governo`, `/api/sessao/governar` | hub valida; plugin executa |
| Perguntas | `/api/pergunta*` | plugin publica; hub lê; consola responde |
| Provider | `/api/provider` | plugin publica; hub grava pedido |
| MCP | `/api/mcp` | plugin publica |
| Rede | `/api/rede*`, `/api/comando` | hub é a autoridade; nós remotos executam |
| Auditoria | `/api/auditoria` | hub grava append-only |
| Sistema | `/api/sistema` | hub mede via Win32 |
| Agenda | `/api/agenda/*` | hub é o único escritor da nota |
| Atendimento | `/api/atendimento/*`, `/atendimento/*` | pacote `visor/atendimento/` |
| Ficheiros | `/sfx/`, `/img/`, assets | hub serve |
| Admin | `/admin/servidores`, `/admin/limpar`, `/admin/mordomo` | hub gere processos |

### 9.1 Segurança

- **Leitura** no hub é, em geral, aberta na LAN.
- **Escrita** fora do loopback exige `token` do `rede.json`; a consola local
  assina com `origem: "consola"`.
- **Atendimento** é a exceção: leitura e escrita exigem token fora do loopback.
- O proxy do Vite usa `xfwd: true` para o hub ver o IP real (iPad/LAN), não o
  loopback do proxy.
- `permitir_shell` é um cadeado separado para o shell livre.
- O hub nunca serve `atendimento.db`, `rede.json` nem tokens.

---

## 10. Fluxos ponta-a-ponta

### 10.1 O Criador fala

1. `Input` ou `EscutaRaven` chama `falar(texto, alvo, sessao, modelo)`.
2. `POST /api/fala` → hub grava `visor/falas/<id>.json` (atómico) → plugin drena a fila por sessão → opencode.
   - Cada conversa tem a sua corrente; sessões diferentes processam em paralelo.
   - `fala_usuario.json` fica como espelho de compatibilidade até o opencode reiniciar com o plugin novo.
3. A consola marca `processando` e `marcarViva(sessao)`.
4. O plugin publica `canal_tui.json` / canais de atividade.
5. O hub emite `/eventos`.
6. A consola atualiza estado, falas, pensamento e atividade.
7. O fio real é relido por `/api/sessao/:id/fio`.

### 10.2 Pergunta/permissão

1. `CartaoPergunta` lê `/api/sessao/:id/pergunta` (ou `/api/pergunta`).
2. Mostra opções e a que conversa pertence.
3. `POST /api/pergunta/responder`.
4. O cartão mostra “a entregar”; se falhar, as opções voltam.

### 10.3 Governo de sessões

1. `AcoesSessao`/`ListaConversas` chama `governarEAguardar`.
2. `POST /api/sessao/governar` → hub valida contra lista branca.
3. O plugin executa no opencode.
4. O hub publica o desfecho em `/api/sessao/governo`.
5. A consola só diz “feito” quando o desfecho chega; sem desfecho, “a caminho”.

### 10.4 Voz

1. Evento de fala abre a janela de articulação (`abrirFala`).
2. `AudioRaven.reproduzirVozDora` limpa a prosa, pica em frases.
3. `POST /api/tts` (voz `dora`) devolve áudio.
4. WebAudio toca em cadeia; FFT alimenta o lip-sync.
5. Se a ponte falhar, a boca continua pela janela do evento.

### 10.5 Visão/escuta

- Visão: `getUserMedia` → MediaPipe (CDN, timeout 4 s) ou fallback óptico →
  `gaze`/`head`/`blendshapes` para o avatar.
- Escuta: `SpeechRecognition` pt-BR contínuo; ignora áudio enquanto a Raven
  fala; envia a transcrição final para a aba à vista.

---

## 11. Fronteiras (quem manda em quê)

| Ator | Manda em | Não faz |
|---|---|---|
| **Consola** | render, UI, pedidos, cache local | não escreve canais, não chama opencode diretamente |
| **Hub** | canais, ficheiros, SQLite, rede, auditoria, estático | não governa sessões nem fala com a API do opencode |
| **Plugin** | canais do opencode, sessões, provider, MCP, perguntas | não é servido ao browser |
| **Atendimento** | clientes, agenda, interações, mensagens | não publica/Instagram/Meta |
| **Ponte TTS** | síntese Kokoro | não decide falas |
| **Motor do jogo** | `estado_jogo.json` | não desenha a consola |

---

## 12. Lacunas e riscos conhecidos

1. **Plugin só carrega no arranque do opencode.** Atividade, 💭, provider,
   stats, MCP e perguntas dependem disso; mudar o plugin exige reiniciar o
   agente.
2. **TTS em CPU.** Uma frase pode levar dezenas de segundos; a fala em cadeia
   esconde parte da latência, mas não a elimina.
3. **Visão depende de CDN.** O MediaPipe vem de `cdn.jsdelivr.net`; sem rede cai
   para o processador óptico nativo.
4. **Escuta depende do browser.** `SpeechRecognition` não existe em todos os
   browsers; a consola avisa e continua sem voz.
5. **Cartão de Atendimento no Admin não envia token.** `lerAtendimentoStatus()`
   faz `GET /api/atendimento/status` sem `X-Panel-Token`; aberto via LAN, o
   cartão fica sem contagens (a app `/atendimento/` continua a pedir token).
6. **Cache local ≠ fonte.** O `localStorage` do chat é só arranque; a fonte real
   é `/api/sessao/:id/fio`. Sem plugin, o fio fica frio.
7. **Admin é uma rota do mesmo bundle.** Não há login próprio; as ações
   destrutivas passam pelos guardas do hub (loopback/token/`permitir_shell`).
8. **Build de atendimento** é gerado em `Companion/visor/atendimento_web`;
   o hub serve esse diretório. Sem rebuild, a UI fica na versão anterior.

---

## 13. Ficheiros-chave

| Caminho | Papel |
|---|---|
| `consola/src/main.tsx` | entradas `#/`, `#/admin`, `#/palacio` e redirect `#/admin/agenda` + `Bloqueio` + `Mao` |
| `consola/src/App.tsx` | casca, chat, avatar, sessões, servidores |
| `consola/src/paginas/Admin.tsx` | administração (saúde, MCP, mãos/rede, máquina & ficheiros, módulos, provider, comandos) |
| `consola/src/paginas/Palacio.tsx` | grafo em espiral das 126 notas, curador e leitura passiva do Palácio |
| `consola/src/canais/hub.ts` | contrato HTTP/SSE com o hub |
| `consola/src/canais/audio.ts` | TTS, SFX, FFT, lip-sync |
| `consola/src/canais/escuta.ts` | voz → texto |
| `consola/src/canais/visao.ts` | webcam → gaze/cabeça |
| `consola/src/estado/loja.ts` | Zustand + persistência |
| `consola/src/cara/Face.tsx` | busto 3D |
| `consola/src/cara/Cara2D.tsx` | rosto 2D |
| `consola/src/cara/estados.ts` | 24 estados → morphs |
| `consola/vite.config.ts` | proxy para `127.0.0.1:8770` |
| `visor/servidor.py` | hub/autoridade |
| `visor/atendimento/api.py` | fachada do CRM |
| `consola/atendimento/` | sub-app do CRM |
| `visor/atendimento_web/` | build servido em `/atendimento/` |

---

## 14. Regras de ouro (resumo)

1. **Um estado, N observadores.** A consola lê; não duplica a autoridade.
2. **Nunca um número sem fonte.** Sem medida, `—`; sem jogo, “sem sinal”.
3. **Enviar não é entregar.** Governo e perguntas só fecham com desfecho.
4. **O hub decide, o plugin executa.** A consola apenas pede.
5. **O browser não toca no disco.** Tudo passa pelo hub.
6. **Atendimento é dados pessoais.** Fora do loopback, token sempre.
