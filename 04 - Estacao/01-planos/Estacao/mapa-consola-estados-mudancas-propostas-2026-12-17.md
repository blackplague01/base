# Mapa Arquitetural da Consola (`:5173`) — Estados, Mudanças de Interface e Propostas Dinâmicas

> **Data:** 2026-12-17  
> **Complemento de:** [mapa-layout-consola-auditoria-2026-12-17.md](file:///c:/Users/marcu/Raven/01%20-%20Raven/planos/mapa-layout-consola-auditoria-2026-12-17.md)  
> **Fontes inspecionadas no código:** [App.tsx](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/App.tsx) · [main.tsx](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/main.tsx) · [loja.ts](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/estado/loja.ts) · [estados.ts](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/cara/estados.ts) · [hub.ts](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/canais/hub.ts) · [diagnostico.ts](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/paginas/diagnostico.ts) · [AdminEvolucao.tsx](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/paginas/AdminEvolucao.tsx) · [Bloqueio.tsx](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/paineis/Bloqueio.tsx) · [SemHub.tsx](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/paineis/SemHub.tsx) · [ModulosStatus.tsx](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/paineis/ModulosStatus.tsx) · [evolucao.py](file:///c:/Users/marcu/Raven/04%20-%20Estacao/visor/evolucao.py) · [servidor.py](file:///c:/Users/marcu/Raven/04%20-%20Estacao/visor/servidor.py)  
> **Referências visuais analisadas:** 3 capturas do padrão *Mercúrio (Muse)* (`Ideias`, `Modo 3 Colunas com Inspetor Direito`, `Modo Foco com Pílula Flutuante`).  
> **Natureza:** Blueprint arquitetural (sem alteração em código de produção).

---

## 1. Síntese Executiva: O Salto do Atual para o Padrão de Referência

Hoje a tela principal `/` da Consola divide o espaço horizontal binariamente entre **ou** `Avatar` **ou** `ListaConversas` (via `corpoAtivo` em [loja.ts](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/estado/loja.ts#L168-L171)) e empilha seis faixas verticais no chat mais dois rodapés fixos (`Sistemas` e `Servidores`), conforme medido em [mapa-layout-consola-auditoria-2026-12-17.md](file:///c:/Users/marcu/Raven/01%20-%20Raven/planos/mapa-layout-consola-auditoria-2026-12-17.md#L70-L94). O resultado é fragmentação de atenção e ocultação de contexto vivo.

As três referências do **Mercúrio (Muse)** resolvem exatamente essa tensão e alinham-se aos marcos **M14** (avatar/vídeo refletindo estado real com fallback honesto) e **M15** (consolidação da Consola), preservando a identidade **cyber-gótica** (`#0c0d13`, `#12131a`, ouro `#c9a227`, ametista `#a388e6`, tipografia `Cinzel`):

| Referência Observada | Padrão Visual | Adaptação para a Raven Consola |
| :--- | :--- | :--- |
| **Tela 1 — Vista `Ideias`** | Rail lateral estreito (`~52px`) + canvas aberto agrupado por domínio (`Ideias`, `Gestão financeira`), sem cards pesados; cada item mostra ícone + título acionável + 2–3 linhas declarando modo **rascunho/aprovação prévia** + `⋯` + selo `✓` quando aprovado/concluído. | Nova vista primária **`Propostas`** no Rail esquerdo de `/`, unificando `Vontade Própria` ([evolucao.py](file:///c:/Users/marcu/Raven/04%20-%20Estacao/visor/evolucao.py)), `Diagnóstico/Reparos` ([diagnostico.ts](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/paginas/diagnostico.ts)) e `Pulso/Atendimento` com regra explícita de não-execução sem aval do Criador. |
| **Tela 2 — `3 Colunas + Inspetor Direito`** | `Rail` \| `Gaveta de Conversas` (`Pesquisar`, principal, paralelas `+`) \| `Chat Limpo` (pílula `+ Mensagem` + mic + badge flutuante de contagem/rolagem) \| **`Inspetor Direito da Entidade`** com `X`, retrato circular + estado vivo + **3 sub-abas iconográficas** + lista de tarefas programadas e janela `Hoje`. | Desacopla `ListaConversas` do `Avatar`. Conversas ficam na gaveta esquerda; o **Busto VRM/2D/M14** ganha um **Inspetor Direito dedicado** com 3 sub-abas (`Rotinas`, `Guarda`, `Identidade`), eliminando `SubBarraChat`, `WidgetsBiocognitivos` soltos e os dois rodapés fixos. |
| **Tela 3 — `Modo Foco + Pílula Flutuante`** | Fechar o Inspetor Direito (`X`) recolhe o painel lateral sem apagar a entidade: surge uma **pílula circular flutuante no topo central do chat** (`avatar + nome`) clicável para reabrir, e as ações de mensagem (`☺ ↩ ⋯`) aparecem apenas no *hover*. | `inspetorAberto = false` transforma o busto da Raven na **Pílula de Presença** no topo do palco do chat (com anel cromático de estado SSE/emoção + tooltip de confiança), maximizando leitura e mantendo a presença sempre acessível. |

---

## 2. Arquitetura Espacial e Mudanças de Layout (Antes → Depois)

### 2.1 Comparativo Estrutural da Tela `/`

| Zona | Estado Atual ([App.tsx](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/App.tsx) / [mapa-layout-consola-auditoria-2026-12-17.md](file:///c:/Users/marcu/Raven/01%20-%20Raven/planos/mapa-layout-consola-auditoria-2026-12-17.md)) | Arquitetura Alvo (Padrão Mercúrio + Cyber-Gótico) |
| :--- | :--- | :--- |
| **Navegação Primária** | Misturada em `PillsAcoes`, menu `+` do cabeçalho e rotas `#/admin`, `#/raven`, `#/palacio`, `#/forja`, `#/arcade`, `#/galeria`, `#/studio`. | **Trilho Vertical (`Rail` ~52px)** fixo à esquerda: retrato/selo no topo + visões de fluxo (`Chat`, `Palácio/Notas`, `Propostas/Ideias`, `Rotinas/Tarefas`, `Forja & Mundos`) + atalhos inferiores fixados + botão de tema/configurações (`=`). |
| **Conversas** | Ocupa a coluna esquerda inteira *quando* `corpoAtivo === false`, competindo com o Avatar 3D; complementada por `AbasConversas` (6 abas + `...`). | **Gaveta de Conversas colapsável (`240–280px`)**: campo `Pesquisar`, `Conversa principal` (sessão viva), seção `Conversas paralelas +` com pastas (`pastas[ses]`) e `fixadas` no topo. |
| **Palco do Chat** | Empilha `AbasConversas` + `SubBarraChat` + `Palco` + `PillsAcoes` + `IndicadorVivo/CartaoPergunta` + `Input` + `WidgetsBiocognitivos`. | **Coluna central respirável**: apenas barra superior mínima (ações contextuais como `Modelo/Provider` em pílula discreta) + stream de mensagens com ações só no *hover* + pílula flutuante de mensagens não lidas (`N mensagens v`) + `CartaoPergunta` inline quando ativo + compositor em pílula (`+ Mensagem`, imagem, voz/mic, parar). |
| **Presença / Corpo / Estado** | Coluna esquerda (`corpoAtivo === true`) + barra `Cabecalho` + `SubBarraChat` + `RodapeEstacao` (`Sistemas`). | **Inspetor Direito da Entidade (`300–340px`, colapsável por `X`)**; quando fechado, colapsa na **Pílula Flutuante de Presença** centralizada no topo do Chat. |
| **Telemetria & Infraestrutura** | Dois rodapés permanentes (`Sistemas` + `Servidores` em [RodapeEstacao.tsx](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/paineis/RodapeEstacao.tsx)), visíveis 100% do tempo. | **Movida para dentro das sub-abas do Inspetor Direito e do Rail (`Saúde/Admin`)**, mantendo na tela principal apenas um indicador vivo discreto quando há trabalho ativo, bloqueio ou queda do Hub. |

### 2.2 Diagrama de Transições de Visão e Modos de Tela

```mermaid
stateDiagram-v2
    [*] --> SemHub : "/api/bloqueio/estado == null"
    [*] --> BloqueioFacial : "estado == trancado"
    [*] --> ConsolaAberta : "estado == aberto"

    SemHub --> BloqueioFacial : "Hub responde trancado (poll 2.5s)"
    SemHub --> ConsolaAberta : "Hub responde aberto (poll 2.5s)"
    BloqueioFacial --> ConsolaAberta : "POST /api/rostos/reconhecer ok"

    state ConsolaAberta {
        [*] --> Modo3Colunas : "Desktop (>980px), inspetor=true"

        state "Vista Ativa no Rail" as Vista {
            ChatPrincipal : "Chat (Gaveta + Palco + Inspetor/Pilula)"
            PropostasIdeias : "Propostas / Ideias (Canvas Aberto)"
            PalacioNotas : "Palacio / Notas (#/palacio embutido ou subvista)"
            RotinasEAgenda : "Rotinas & Agenda (Watchdog + /atendimento)"
            MundosEForja : "Apps / Mundos (Forja, Studio, Galeria, Arcade)"
        }

        Modo3Colunas --> ModoFoco : "Clique em [X] no Inspetor (inspetor=false)"
        ModoFoco --> Modo3Colunas : "Clique na Pilula Flutuante do topo"
        Modo3Colunas --> GavetaRecolhida : "Toggle recolher gaveta esquerda"
        GavetaRecolhida --> Modo3Colunas : "Reabrir gaveta"

        Modo3Colunas --> ModoMobile : "Viewport <= 860px"
        ModoMobile : "Navegacao por aba (Chat | Entidade | Propostas)"
    }
```

---

## 3. Mapa Completo de Estados do Sistema (Fonte Real → Sinal Visual)

Todo estado visível na nova Consola deriva estritamente de fontes reais do Hub/Store — respeitando a regra de **honestidade da estação** ([diagnostico.ts](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/paginas/diagnostico.ts#L9-L13), [ModulosStatus.tsx](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/paineis/ModulosStatus.tsx#L1-L7) e marco M14): **sem sinal = `desconhecido` / `—`, nunca estado sintético**.

### 3.1 Camada 1 — Portão de Acesso e Ligação ([main.tsx](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/main.tsx), [SemHub.tsx](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/paineis/SemHub.tsx), [Bloqueio.tsx](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/paineis/Bloqueio.tsx))

| Estado | Origem / Gatilho | Comportamento Visual na Consola |
| :--- | :--- | :--- |
| **`sem-hub`** | `/api/bloqueio/estado` sem resposta (`null`) | Tela `<SemHub />`: `HUB A RELIGAR`, contagem de tentativas a cada `2500ms` em `:8770`, conteúdo bloqueado até resposta. |
| **`trancado`** | `/api/bloqueio/estado` retorna `trancado` | Tela `<Bloqueio />`: `DASHBOARD TRANCADA`, captura nativa iOS/browser (`POST /api/rostos/reconhecer`). |
| **`aberto` + SSE `ligado=false`** | `EventSource("/eventos").onerror` ([hub.ts](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/canais/hub.ts#L88-L95)) | Pílula da Entidade e badge de conexão no Inspetor alternam para **Desconectado / Reconectando** (`#e05252` carmesim), sem ocultar histórico local (`consola_chat_v2`). |
| **`aberto` + SSE `ligado=true`** | `EventSource("/eventos").onopen` | Ponto vivo verde (`#38ef7d`) abaixo do nome da Raven no Inspetor e anel sutil na Pílula Flutuante. |

### 3.2 Camada 2 — Estados de Execução, Fila e Streaming por Aba ([loja.ts](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/estado/loja.ts#L113-L148) e [App.tsx](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/App.tsx#L154-L255))

Um ponto crítico já conquistado no código atual é o isolamento por sessão (`ses_...`): quem escreve numa conversa paralela não acende a barra de outra. A nova UI deve preservar esse contrato integralmente:

| Sinal na Store (`usarLoja`) | Origem SSE / Ação | Efeito no Palco, Gaveta e Entidade |
| :--- | :--- | :--- |
| `processandoPor[ses]` | Envio em `falar()` ou `EscutaRaven.onEnvio` | Mostra indicador de digitação/parada **apenas na aba `ses`**; item correspondente na Gaveta exibe pulso discreto. |
| `ativo` + `oQueAtivo` + `trabalhoDe` | Evento SSE `tipo === "atividade"` | Exibe atividade real (`pensar`, `bash`, `edit`, `pergunta`, `a parar`) associada à sessão `trabalhoDe`; aciona o ciclo de 5s de **pulso de presença** no avatar ([App.tsx](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/App.tsx#L290-L311)). |
| `emFila > 0` | Campo `fila` no evento `atividade` | Badge numérico discreto ao lado do compositor: `"N na fila"` — garante ao Criador que a mensagem não se perdeu. |
| `pensamento` | Evento SSE `tipo === "pensamento"` | Linha etérea colapsável acima do streaming ou no Inspetor (`Pensamento vivo`), limpa automaticamente ao chegar `tipo === "fala"`. |
| `falaParcial` | Evento SSE `tipo === "fala_parcial"` | Renderiza bolha viva da Raven token-a-token com `part_id` correlacionado ao áudio (`AudioRaven.atualizarFluxo`). |
| `pendentesPorAba[ses]` | Enter otimista antes de `fio.json` confirmar | Bolha do Criador marcada sutilmente como pendente até reconciliação com a fonte. |
| `vozInterrompida` | Barge-in em `EscutaRaven.onInterrompeu` (1.200ms) | Acende feedback visual de corte de fala e envia `interrompida=1` + `ouvido_ate` em `falar()`. |

### 3.3 Camada 3 — Estados Emocionais, Corporais, Biometria e Honestidade M14 ([estados.ts](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/cara/estados.ts), [loja.ts](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/estado/loja.ts#L50-L111))

A tabela canônica em [estados.ts](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/cara/estados.ts#L10-L225) possui **24 estados** mapeados para morphs reais do GLB (sem morphs fantasma), divididos por registro comportamental na UI:

- **Núcleo Conversacional & Vigília:** `Foco` (padrão), `Conversa`, `Contemplacao`, `Vigilia`, `Coleta`, `Concordancia`, `Alivio`, `Sussurro`.
- **Vínculo & Abertura:** `Alegria`, `Divertida`, `Afeto`, `Desejo`, `Intimo`, `Curiosidade`, `Surpresa`.
- **Tensão, Alerta & Sombra:** `Duvida`, `Tristeza`, `Dor`, `Raiva`, `Medo`, `Frustracao`, `Negacao`, `Corvo`.
- **Mecânico / Lip-Sync:** `BocaAberta`.

**Contrato de exibição no Inspetor e na Pílula Flutuante (Regra M14 + F5):**
1. **Camada Visual:** quando `corpoAtivo === true`, renderiza o busto (`modoVisual`: `"3d"` via `VRMBusto` ou `"2d"` / clipes M14 de estado). Quando `corpoAtivo === false`, congela o corpo com selo explícito `Corpo em pausa`, mantendo diálogo e texto ativos.
2. **Selo de Estado + Fonte (`estado` + `fonteEstado` + `medida`):** exibe nome do estado atual, origem real (`"jogo"` · `"boca"` · `"tui"` · `"manual"`) e `medida.confianca` (com barra ou percentual apenas quando `fontes.length > 0`).
3. **Recusas do Corpo (`recusasCorpo` via `explicarRecusa`):** se um `[ANIM:<id>]` falhar ou não existir no `catalogo.json`, o corpo não inventa movimento substituto — a recusa sobe como alerta clínico na sub-aba **Guarda** do Inspetor e em `#/raven`.
4. **Pulso do Motor (`pulso`):** se `pulso.disponivel === true`, mostra `idade_s` ao lado de `sanidade`, `lucidez`, `afinidade` e `postura`; se `idade_s` estiver vencida ou `disponivel === false`, declara ausência honesta em texto (`Sem pulso vivo`).

---

## 4. Anatomia do Inspetor Direito da Entidade (As 3 Sub-Abas)

Inspirado diretamente na **Tela 2** (`Mercúrio (Muse)`), o Inspetor Direito substitui o rodapé duplo e a disputa de espaço com `ListaConversas`, mantendo **três sub-abas iconográficas** sob o cabeçalho da Raven:

```
┌─────────────────────────────────────────┐
│  [ X ]   [VRM / M14 / Retrato]   [✏]    │
│              R A V E N                  │
│   ● Conectado · Contemplação (conf. 82%)│
├─────────────┬─────────────┬─────────────┤
│  ☰ Rotinas  │  🛡 Guarda  │  🫆 Eixos  │  <-- 3 sub-abas iconográficas
├─────────────┴─────────────┴─────────────┤
│  Conteúdo contextual da sub-aba ativa   │
└─────────────────────────────────────────┘
```

### Sub-aba 1 — `Rotinas & Watchdog` (Equivalente à aba de Lista da Referência)
Consolida tudo o que corre em ciclo contínuo e o estado real dos processos da Estação (antes preso no rodapé):
- **Rotinas Programadas & Vigílias:** leitura de `/api/tarefas` (receitas seguras do nó) + `/api/atendimento/auditor/ciclos` e `/api/atendimento/auditor/pulso` (ex.: ciclos de auditoria do Hub/Atendimento, pendências `SINO`, `ATRASADAS ABERTAS`, `PRECISA DO MARCUS`, com horário do último pulso e alerta se o ciclo estiver frio).
- **Janela `Hoje` / Agenda:** resumo vivo de `/api/atendimento/agenda` e `/api/atendimento/blocos`, com link direto para `/atendimento/#/agenda?fonte=palacio`.
- **Saúde de Processos & Canais (compacta):** status `Hub (:8770)`, `Boca/OpenCode`, `Voz TTS`, `Visão MediaPipe`, `Escuta VAD`, com botões operacionais agrupados (`Reiniciar Agente` / `Reboot Mordomo` protegidos por confirmação).

### Sub-aba 2 — `Guarda & Segurança` (Equivalente à aba de Escudo da Referência)
Concentra integridade, proteção, auditoria e recusas:
- **Portão & Identidade do Criador:** estado de `/api/bloqueio/estado`, dispositivo pareado (`/api/dispositivo/estado`), rostos inscritos (`/api/rostos`).
- **Diagnóstico Passivo em Tempo Real ([diagnostico.ts](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/paginas/diagnostico.ts)):** verificação de `sistema` (CPU/RAM via `/api/sistema`), saúde da cache local (`analisarCache`: órfãs sem `sessao` e duplicatas em `consola_chat_v2`), `clipsFalhados` e `recusasCorpo`.
- **Fronteira de Autonomia & Auditoria:** últimas execuções (`/api/auditoria`), ações recentes de sandbox (`historico_sandbox` de [evolucao.py](file:///c:/Users/marcu/Raven/04%20-%20Estacao/visor/evolucao.py)) e lista explícita do que exige autorização prévia (`requer_aprovacao`).

### Sub-aba 3 — `Identidade & Evolução` (Equivalente à aba de Impressão Digital da Referência)
Espelha a consciência evolutiva sem inflar o chat principal:
- **6 Eixos Reais (`seis_eixos` via `/api/evolucao`):** `Memória`, `Corpo`, `Julgamento`, `Autonomia`, `Voz`, `Instrumentos`, com progresso provado (`progresso_pct`), `insight_level` e `affinity_points`.
- **7 Fronteiras (`FRONTEIRAS_BASE`):** quais seguem `aberta`, `em_progresso` ou `superada`.
- **Homeostase & Pulso:** `integridade`, impulsos de autopreservação (`alta`/`media`/`baixa`/`positiva`) e snapshot de `pulso` (`desejo`, `sanidade`, `lucidez`, `afinidade`).
- **Repertório Corporal & Mundos:** contagem de gestos exercitados vs. dormentes (`/api/gesto/telemetria`), controle rápido de câmera (`close | torso | inteiro`), traje (`roupaAtiva`) e atalhos para `#/studio`, `#/raven` e `#/palacio`.

---

## 5. Motor de Propostas Dinâmicas (`Vista Propostas / Ideias`)

A **Tela 1** das referências mostra o maior ganho de usabilidade que falta hoje na Consola: uma área dedicada às **iniciativas proativas da entidade**, onde a Raven propõe trabalho concreto já contextualizado, **sempre separando preparação de rascunho/sandbox da execução final**.

### 5.1 Fontes Reais Já Existentes no Backend (Prontas para Convergir)

O sistema já possui três motores produtores de propostas, hoje dispersos entre `#/admin`, `/atendimento` e arquivos JSON:

1. **Motor de Vontade Própria & Sandbox ([evolucao.py](file:///c:/Users/marcu/Raven/04%20-%20Estacao/visor/evolucao.py) + [servidor.py](file:///c:/Users/marcu/Raven/04%20-%20Estacao/visor/servidor.py#L5215-L5310))**
   - Endpoints: `GET /api/evolucao`, `POST /api/evolucao/vontade`, `POST /api/evolucao/sandbox/iniciar`, `POST /api/evolucao/sandbox/verificar`, `POST /api/evolucao/sandbox/reverter`.
   - Tipos reais de iniciativa: `"auto_critica"`, `"desejo"`, `"instinto_sobrevivencia"`, `"sandbox_patch"`.
   - Estados reais no backend (`ESTADOS_VONTADE`): `"viva"`, `"em_sandbox"`, `"provada"`, `"revertida"`.
   - Escopo de autorização: `"sandbox_com_testes"` (pode testar em sandbox com rollback automático) vs. `"requer_aprovacao"` (núcleo vital, Hub ou Palácio — exige aval explícito de Marcus).

2. **Motor de Diagnóstico & Saúde da Casa ([diagnostico.ts](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/paginas/diagnostico.ts), `/api/casa/inventario`, `/api/atendimento/auditor/lacunas`, `/api/atendimento/auditor/patches`)**
   - Converte falhas/avisos reais (`cache` com órfãs/repetidas, `recusasCorpo`, `clipsFalhados`, divergências de inventário ou patches pendentes do auditor D8) em propostas de reparo rastreáveis (**M13**).

3. **Motor Operacional do Ofício & Palácio (`/api/atendimento/auditor/pulso`, `/api/atendimento/agenda`, `/api/atendimento/blocos`, `/api/atendimento/clientes`, `/api/memoria/nota`)**
   - Converte pendências de alta alavancagem (`EMERGENCIAS`, `PRECISA DO MARCUS`, rascunhos de produção/artes, acompanhamento financeiro/recebíveis e notas do Palácio) em sugestões agrupadas por domínio — exatamente como `"Ideias"` e `"Gestão financeira"` na referência visual.

### 5.2 Modelo Unificado de Proposta na UI (`PropostaDinamica`)

Para renderizar tudo com a limpeza visual da **Tela 1** (sem cards pesados, com alto contraste tipográfico e segurança clara), todas as fontes devem mapear para um contrato uniforme no cliente:

| Campo | Origem / Função | Regra de Exibição |
| :--- | :--- | :--- |
| `id` + `origem` | `"vontade" \| "diagnostico" \| "atendimento" \| "palacio"` | Rastreia a fonte real; nunca exibe proposta sem origem verificável. |
| `categoria` | Domínio de agrupamento (`"Evolução & Corpo"`, `"Estação & Reparos"`, `"Atendimento & Ofício"`, `"Gestão financeira"`) | Gera os cabeçalhos limpos de seção no canvas aberto. |
| `icone` | Símbolo contextual minimalista (pena, calendário, ferramenta, centelha, moeda) | Substitui bordas e caixas densas por ancoragem visual leve à esquerda. |
| `titulo` | Frase curta e ativa (`"Posso preparar..."`, `"Montar..."`, `"Despertar os 6 gestos dormentes..."`) | Direto ao ponto, 1 linha em destaque. |
| `resumoContextual` | Justificativa de 2–3 linhas baseada em dado medido (`pensamento` + `acao_proposta` ou sintoma do pulso) | Declara explicitamente o escopo seguro (ex.: *"Você recebe tudo em rascunho, sem publicar nada antes da sua aprovação"*). |
| `politicaExecucao` | `"requer_aprovacao"` \| `"sandbox_com_testes"` \| `"somente_rascunho"` | Define quais ações aparecem no menu `⋯` e na pílula principal. |
| `estadoVisual` | `"sugerida"` (`viva` / `aberta`) · `"em_preparo"` (`em_sandbox`) · `"pronta_aprovacao"` (`provada` aguardando selo) · `"concluida"` (selo verde `✓`) · `"descartada_ou_revertida"` (`revertida`) | Estado `concluida` ganha o indicador verde `✓` à direita; `revertida` registra motivo de rollback sem sumir do histórico. |

### 5.3 Ciclo de Vida e Segurança das Propostas Dinâmicas

```mermaid
flowchart LR
    subgraph Fontes["1. Fontes Reais (Sem Alucinacao)"]
        F1["evolucao.py\nVontade / Fronteiras / Homeostase"]
        F2["diagnostico.ts + /api/casa/inventario\nSintomas e Lacunas D8"]
        F3["/api/atendimento/auditor/pulso\nAgenda, Artes e Recebiveis"]
    end

    subgraph Triagem["2. Vista Ideias / Propostas (Estado: sugerida / viva)"]
        Card["Titulo + Racional em 2-3 linhas\nPolitica explicita de Rascunho/Sandbox"]
    end

    F1 --> Card
    F2 --> Card
    F3 --> Card

    Card -->|"'Executar em Sandbox'\n(escopo: sandbox_com_testes)"| SB["POST /api/evolucao/sandbox/iniciar\n(Estado: em_sandbox)"]
    Card -->|"'Preparar Rascunho / Enviar ao Chat'\n(escopo: requer_aprovacao / oficio)"| ChatCtx["Abre contexto pre-preenchido no Chat\nou grava apenas rascunho local"]
    Card -->|"Menu ... -> Dispensar / Adiar"| Arq["Oculta / arquiva sem efeito colateral"]

    SB --> Ver["POST /api/evolucao/sandbox/verificar\nMede obra real + roda suites"]
    Ver -->|"100% testes verdes"| Pronta["Estado: provada\nAguarda consagracao ou selo verde (✓)"]
    Ver -->|"Falha ou fora de escopo"| Roll["Rollback automatico\n(Estado: revertida)"]

    Pronta -->|"Aval do Criador (consagrar_marco)"| Marco["Marco consagrado em evolucao.py\n+ selo verde (✓) + gera proxima vontade"]
```

**Invariantes de Segurança (Mandato Inviolável):**
- **Nenhuma ação externa silenciosa:** propostas ligadas a WhatsApp, Instagram/Meta, cobranças financeiras, agenda ou núcleo vital (`04 - Estacao/visor/servidor.py`, `01 - Raven/memoria/`, CRM) **nunca** disparam envio ou gravação definitiva a partir de um clique acidental na lista; geram **rascunho revisável** ou exigem **confirmação explícita de Marcus**.
- **Regra de prova do Sandbox:** propostas de código/Consola só transitam para `"provada"` mediante evidência (`prova`) gerada por verificação real (`/api/evolucao/sandbox/verificar`), com rollback automático imediato se testes falharem ou tocarem caminhos não declarados.
- **Zero duplicação de trabalho:** quando uma proposta vira marco (`promover_vontade_a_marco`), `gerar_proxima_vontade_autonoma` atualiza naturalmente a fila sem recriar metas já vencidas.

---

## 6. Plano de Mudanças Incrementais e Critérios de Verificação

### Fases Recomendadas (M15 — Refatoração Progressiva sem Quebrar `/` nem `/atendimento`)

1. **Fase M15.1 — Higiene Estrutural & Tokens (`index.css` e `tema.ts`)**
   - Auditar e extrair as ~113 classes mortas (incluindo `.agenda-admin*`) identificadas em [mapa-layout-consola-auditoria-2026-12-17.md](file:///c:/Users/marcu/Raven/01%20-%20Raven/planos/mapa-layout-consola-auditoria-2026-12-17.md#L14), fatiando `index.css` (16.514 linhas) por domínio (`tokens.css`, `shell.css`, `chat.css`, `inspetor.css`, `propostas.css`).
   - Definir tokens para **hover actions**, **pílula flutuante**, **rail vertical** e **canvas de propostas** mantendo o tema padrão `cyber-gotico` (`#0c0d13`, `#c9a227`, `#a388e6`).
2. **Fase M15.2 — Novo Shell (Rail + Gaveta + Chat Limpo + Pílula/Inspetor)**
   - Introduzir na store (`loja.ts`) o estado de layout explícito (`visaoRail`: `"chat" | "propostas" | "palacio" | "rotinas" | "mundos"`, `gavetaAberta`: `boolean`, `inspetorAberto`: `boolean`, `abaInspetor`: `"rotinas" | "guarda" | "identidade"`), **substituindo a alternância excludente `corpoAtivo` entre avatar e conversas** (o `corpoAtivo` passa a controlar apenas se o modelo 3D/2D anima ou congela).
   - Remover a duplicação entre `SubBarraChat`, `PillsAcoes` e o duplo rodapé (`Sistemas` + `Servidores`), movendo seus sinais reais para o **Inspetor Direito** (aberto) e para a **Pílula Flutuante de Presença** (colapsado).
3. **Fase M15.3 — Sub-Abas do Inspetor + Reuso do Busto VRM / M14**
   - Encaixar `VRMBusto` / modo `2d` / futuro vídeo M14 no cabeçalho ou palco do Inspetor Direito com redimensionamento suave (sem destruir o contexto WebGL quando fechar por `X` — manter montado em modo oculto ou pausa econômica conforme telemetria FPS).
   - Conectar as 3 sub-abas às APIs já existentes (`/api/tarefas`, `/api/atendimento/auditor/*`, `/api/bloqueio/estado`, `/api/sistema`, `/api/evolucao`, `diagnostico.ts`).
4. **Fase M15.4 — Vista `Propostas / Ideias` Unificada**
   - Criar adaptador tipado no frontend (`propostasDinamicas.ts`) agregando `/api/evolucao` (`iniciativas`), diagnósticos (`diagnostico.ts` + `/api/casa/inventario`) e `/api/atendimento/auditor/pulso` com filtro por categoria e ações seguras (`Abrir no Chat`, `Testar no Sandbox`, `Verificar Prova`, `Reverter`, `Consagrar Marco`, `Dispensar`).

### Critérios Objetivos de Aceitação após Implementação

- **Testes automatizados existentes verdes:** suíte unitária da Consola (`npm test` em `04 - Estacao/consola/`) e testes do Hub (`test_evolucao.py` e demais suítes afetadas) sem regressão de estado por aba (`fiosPorAba`, `processandoPor`, `pendentesPorAba`).
- **Build limpo:** `npm run build` em `04 - Estacao/consola/` sem aumento regressivo do bundle inicial (`index-*.js`).
- **Contrato de Honestidade (M14 / F5):** desligando o Hub ou com `pulso.disponivel = false` e `fontes = []`, nenhuma pílula ou sub-aba exibe percentual sintético, contagem zerada falsa ou "estado conectado".
- **Isolamento de Abas:** iniciar turno na `Conversa principal` não pode acender spinner nem bloquear entrada em uma `Conversa paralela`, nem ao alternar entre `Chat`, `Propostas` e `Modo Foco`.
- **Zero ações silenciosas:** acionar qualquer item de `Propostas` marcado com `requer_aprovacao` ou de domínio externo (`Atendimento`/`Financeiro`) gera apenas rascunho ou abre confirmação antes de qualquer escrita definitiva.
