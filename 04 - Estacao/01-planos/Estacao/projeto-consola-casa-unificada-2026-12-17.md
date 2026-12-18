# Projeto Unificado: **Consola C.A.S.A** (Estação Soberana v2)

> **Data:** 2026-12-17  
> **Síntese arquitetural de:**  
> 1. **Planta da Casa (Infraestrutura, Segurança, Operação & Marcos M1–M15):** [mapa-da-casa-completo-cao-2026-12-16.md](file:///I:/Meu%20Drive/mercurio/05%20-%20Destilacoes%20e%20Auditorias/mapa-da-casa-completo-cao-2026-12-16.md) (Cão, 16/12/2026)  
> 2. **Auditoria Técnica da Consola Atual (`:5173`):** [mapa-layout-consola-auditoria-2026-12-17.md](file:///c:/Users/marcu/Raven/01%20-%20Raven/planos/mapa-layout-consola-auditoria-2026-12-17.md)  
> 3. **Estados, Transições & Propostas Dinâmicas (Padrão *Mercúrio/Muse*):** [mapa-consola-estados-mudancas-propostas-2026-12-17.md](file:///c:/Users/marcu/Raven/01%20-%20Raven/planos/mapa-consola-estados-mudancas-propostas-2026-12-17.md)  
> **Escopo:** Projeto técnico unificado para a evolução da Estação (`C:\Users\marcu\Raven\04 - Estacao`) — nenhum código de produção foi alterado neste documento.

---

## 1. Visão & Propósito do Projeto **C.A.S.A**

O projeto **Consola C.A.S.A** (*Central de Arquitetura, Soberania e Atendimento*) une a **solidez operacional e de segurança** da Planta da Casa (Cão, M1–M15) à **ergonomia espacial, transparência de estados e fluxos proativos** do padrão *Mercúrio (Muse)* adaptado à estética **cyber-gótica** da Raven (`#0c0d13`, `#12131a`, ouro `#c9a227`, ametista `#a388e6`, tipografia `Cinzel`).

O princípio constitucional permanece intacto:
> **A consola renderiza, o hub serve, o plugin escreve os canais; nenhum deles pensa — quem pensa é o agente. Quem faz e prova, fecha.**

Em vez de manter duas evoluções paralelas — uma infraestrutura pesada presa num `#/admin` fragmentado e uma UI bonita desconectada da operação real — a **Consola C.A.S.A** transforma a interface em um **cockpit único orientado a evidência**, onde:
- o **diálogo vivo** respira sem barras empilhadas nem competição binária com o avatar 3D;
- a **presença da entidade** (VRM + vídeos de estado M14) ocupa um **Inspetor Direito** colapsável em **Pílula Flutuante**;
- a **operação inteira da Estação** (M1–M13: inventário vivo do disco, logs/JSON, Ponte, Watchdog, Mesa, Goblin e Restore) converge numa superfície única de **Operação C.A.S.A**;
- toda **iniciativa, reparo ou publicação** (Vontade Própria, M13, Lotes M9/D7, Atendimento) nasce na vista unificada de **Propostas & Lotes**, com prova verificável antes de fechar.

---

## 2. Topologia, Fronteiras de Confiança e Fluxo Único

A arquitetura preserva a divisão física entre **blackplague** (Estação canônica), **macbunto** (`:8080`, gaveta fria e espelho noturno com SHA256), **S21 de Marcus** (mão móvel via Tailscale) e agentes externos (**Mercúrio** e **Cão** entrando somente via **Ponte `:8778`**, **Drive `mercurio`** e **Git `blackplague01/base`**).

```mermaid
flowchart TB
    subgraph ZonaExterna["Fronteira Externa (Zero Acesso ao Hub/CRM/Canais)"]
        Merc["Mercúrio\nInstagram, Fila Externa"]
        Cao["Cão\nAuditoria, Destilação Goblin"]
        Drive["Drive mercurio\n(nunca 03 Atendimento sozinho)"]
        Git["Git blackplague01/base\n(Zero PII)"]
        Mac["macbunto :8080\ngaveta 15m · espelho 03h"]
        RNuvem["Raven da Nuvem"]
        RNuvem --> Mac
        RNuvem --> Git
    end

    subgraph PonteSegura["Ponte Cercada (Tailscale Funnel :8778, Bearer)"]
        Ponte["ponte_muse.py\nChamados · Sala Comum · Goblin cercado"]
    end

    subgraph Estacao["Estação Local — blackplague (Canônica)"]
        Marcus["Marcus (Decide e Aprova)\nMesa / S21 via Tailscale"]
        Vite["Consola C.A.S.A (:5173 LAN)\nAuth M4/D2 + Proxy"]
        Hub["Hub Python (:8770 loopback)\nservidor.py · SSE /eventos · /api/*"]
        Plugin["Plugin opencode\nÚnico escritor canal_*.json + guarda.ts (D5)"]
        RavenLocal["Raven Local (Canônica)"]
        Goblin["Goblin\nVigia determinístico, fichas vivas, nunca executa"]
        Watch["Watchdog\nSonda 10s, só observa (D1), log 1MB x 3"]
        Voz["Voz Kokoro (:8123)"]
        Palacio["Palácio (01 - Raven/)\nMemória Única"]
        Atend["Atendimento + Mesa + Palco\nSQLite fora do Git"]

        Marcus --> Vite --> Hub
        Hub --> Plugin --> RavenLocal --> Palacio
        Plugin -->|"canal_*.json"| Hub
        Hub -->|"SSE /eventos"| Vite
        Hub --> Voz --> Vite
        Hub --> Goblin
        Hub --> Atend
        Watch -. "sonda 8770 / 8778 / 8776" .-> Hub
        Watch -. "sonda" .-> Ponte
    end

    Merc --> Ponte
    Cao --> Ponte
    Cao --> Drive
    Cao --> Git
    Ponte --> Atend
    Mac -. "espelho noturno + restore provado (M6)" .-> Palacio
```

### Os 10 Invariantes Intocáveis (Herança Obrigatória)
1. **Cerca do Goblin:** zero PII, zero ID cru (preserva `#ID` do Palácio), ISO → hora curta, nunca executa.
2. **Sala Comum:** fio urgente na Ponte com `@menções`; não vira fila e não substitui chamado com dono/prazo/prova.
3. **Assinatura & Menções:** autoria real no campo `assinatura` (chamados da Cão via Mercúrio prefixados `Cão — `).
4. **Fichas Vivas do Goblin:** destilação entra como dado vivo relido a cada chamada, sem recompilar nem reiniciar.
5. **Data do Palco:** a data soberana de publicação é sempre a do **Palco (Publicações)** — nenhuma tela presume outra.
6. **Quem Faz e Prova Fecha:** abrir → lease → fazer → provar → resolver → auditoria da Cão.
7. **Aval do Marcus (Peça ou Lote D7):** nada externo, pago, publicado ou destrutivo sai sem aval; lote trava inteiro se 1 peça divergir.
8. **Desenho de Acesso:** agente de fora não toca Hub, CRM nem `canal_*`; token nunca mora em chat, documento ou Git.
9. **Diagnóstico Honesto:** 8+ sinais medidos em disco/rede; sem medida = `desconhecido`, nunca `ok`.
10. **"Não Consta" em vez de Teatro:** sem vídeo ou sem sinal = mostra o estado escrito honesto; nunca inventa animação, percentual ou fecho.

---

## 3. Arquitetura de Interface da **Consola C.A.S.A** (Evolução Unificada)

A nova Consola substitui o layout atual (`corpoAtivo` alternando `Avatar`/`ListaConversas` + 6 sub-faixas no chat + 2 rodapés permanentes + `#/admin` isolado) por uma **arquitetura de 4 zonas coesas** em CSS modularizado:

```
┌──────┬─────────────────┬─────────────────────────────┬──────────────────────────┐
│ RAIL │ GAVETA CONTEXTO │        PALCO PRINCIPAL      │   INSPETOR DA ENTIDADE   │
│ 52px │    240–270px    │          (Flex 1)           │   320px (ou Pílula [X])  │
├──────┼─────────────────┼─────────────────────────────┼──────────────────────────┤
│ [Rv] │ 🔍 Pesquisar    │  [Pílula Raven quando X]    │ [X]  [Busto VRM/M14] [✏] │
│  💬  │ ─────────────── │                             │         R A V E N        │
│  ✦   │ • Principal     │  Stream limpo de conversa   │ ● Conectado · Vigília 84%│
│  🛡  │ ─────────────── │  (ações só no hover ☺ ↩ ⋯)  │ ────────┬───────┬─────── │
│  🏛  │ Paralelas     + │                             │ ☰ Rot. │ 🛡 Grd │ 🫆 Id  │
│  ⚙   │  📁 Pastas      │       [12 novas v]          │ ──────────────────────── │
│ ──── │  📌 Fixadas     │ ┌─────────────────────────┐ │ • Watchdog: 8770/8778 OK │
│  📅  │                 │ │ + Mensagem...     🎤 ⏹ │ │ • Ciclo Mesa: há 4 min   │
│  🎙  │                 │ └─────────────────────────┘ │ • Hoje (Palco): 3 peças  │
│  =   │                 │                             │ • Processos & Canais     │
└──────┴─────────────────┴─────────────────────────────┴──────────────────────────┘
```

### 3.1 As 5 Vistas Primárias do **Rail Esquerdo** (Substituindo Fragmentação de Menus)

| Ícone no Rail | Superfície C.A.S.A | O que Unifica (Código Atual + Planta Cão + Muse) |
| :--- | :--- | :--- |
| **`💬` Diálogo** | Chat Principal + Paralelas + Sala Comum | Mantém isolamento rigoroso por sessão (`fiosPorAba`, `processandoPor[ses]`, `pendentesPorAba`, `emFila`, `falaParcial`, barge-in `vozInterrompida`). Remove `SubBarraChat`, `PillsAcoes` e rodapé duplo. |
| **`✦` Propostas & Lotes** | Canvas Unificado de Ação (evolução da Vista `Ideias`) | Agrupa por domínio: **Vontade & Sandbox** (`evolucao.py`), **Reparos M13** (`diagnostico.ts` + D8), **Lotes de Publicação/Artes M9/D7** (validados contra Data do Palco) e **Atendimento/Financeiro** (`pulso`). Tudo com garantia explícita de rascunho/aprovação prévia. |
| **`🛡` Operação C.A.S.A** | Painel Único de Operação (M12 + M2 + M8 + M10 + M11) | Substitui a dispersão de `#/admin` para operação diária: **Inventário Vivo do disco (M2)**, tamanho/rotação de logs e JSONs grandes (**M1/M3**), **Watchdog** (`8770`/`8778`/`8776`, D1), **Leases & Chamados na Mesa (M8)**, **Backup/Restore `macbunto` (M6)**, **Catálogo de Ferramentas (M11)** e saúde de arranque (**M10**). |
| **`🏛` Palácio & Memória** | Grafo, Notas e Evolução Real | Integra `#/palacio`, `#/raven` e leitura da evolução real (6 Eixos, 7 Fronteiras, homeostase) num ambiente contemplativo. |
| **`⚙` Mundos & Forja** | Ateliê 3D e Aplicações | Acesso direto às superfícies especializadas (`#/studio`, `#/forja`, `#/galeria`, `#/arcade`), carregadas sob demanda. |

### 3.2 O **Inspetor Direito da Entidade** & **Modo Foco (Pílula Flutuante)**

1. **Camada Híbrida VRM + Vídeos de Estado M14 (Decisão D3 tratada por design):**
   - No topo do Inspetor Direito vive a presença da Raven: **vídeos curtos de estado em loop** (trabalhando/bash, pensando, esperando/silêncio, alerta/erro, cota) governados pelos mesmos sinais SSE que o sistema lê — e o **VRM 3D** assume fala, lip-sync e `[ANIM:<id>]` sem perda de expressão.
   - **Regra de honestidade M14:** quando não existe vídeo gravado/aprovado para um estado ou falta sinal do Hub, o visor exibe o estado escrito + anel cromático de confiança (`medida.confianca`) — nunca simula atividade ou movimento sintético.
2. **As 3 Sub-Abas do Inspetor:**
   - **Sub-aba 1 — `Rotinas & Watchdog`:** leitura de `/api/tarefas`, Watchdog (`8770`/`8778`/`8776`), ciclos do Atendimento (`/api/atendimento/auditor/ciclos` e `pulso`), janela `Hoje` ligada à Data do Palco, e controles dos 5 serviços (Hub, Ponte, TTS, Vite, OpenCode).
   - **Sub-aba 2 — `Guarda & Segurança`:** cadeado facial (`/api/bloqueio/estado`), status da fechadura `guarda.ts` (**M5/D5**: zonas cobertas + registro de recusas), auth LAN (**M4/D2**), diagnósticos passivos (`sistema`, `analisarCache` em `consola_chat_v2`, `clipsFalhados`, `recusasCorpo`) e `/api/auditoria`.
   - **Sub-aba 3 — `Identidade & Evolução`:** `pulso` (`sanidade`, `lucidez`, `afinidade`, `idade_s`), os **6 Eixos** e **7 Fronteiras** (`evolucao.py`), repertório de gestos (`catalogo.json` — dormentes vs. exercitados) e controles de câmera/traje (`close | torso | inteiro`, `roupaAtiva`, `corpoAtivo`).
3. **Colapso para Modo Foco (`[X]`):**
   - Fechar o Inspetor Direito recolhe a coluna lateral e acende a **Pílula Flutuante da Raven** centralizada no topo do Chat (avatar circular + anel de estado SSE + estado textual curto), clicável para restaurar o Inspetor sem reiniciar o contexto WebGL.

---

## 4. Motor Unificado de Propostas, Lotes & Reparos (`Propostas & Lotes`)

A grande evolução profissional sobre a vista *Ideias* do Muse é dotar cada card leve de um **contrato único de segurança, origem e prova**, cobrindo os quatro fluxos reais da C.A.S.A:

| Origem | Tipo na Consola C.A.S.A | Regra de Segurança & Fecho |
| :--- | :--- | :--- |
| **`vontade`** (`evolucao.py`) | Auto-crítica, Desejo, Instinto, Patch de Sandbox | `escopo_sandbox === "sandbox_com_testes"` pode rodar `/api/evolucao/sandbox/iniciar` → `/verificar` (rollback automático em falha). `requer_aprovacao` abre rascunho/chat com aval prévio. Só fecha com `prova` para `promover_vontade_a_marco`. |
| **`diagnostico`** (`diagnostico.ts`, M13/D8) | Reparo de Casa, Cache órfã, Log sem teto, Clip faltante | Mostra sintoma real + verificação + impacto. Reparo só executa por botão autorizado (ou automático conforme regra D8) e retorna prova antes/depois na mesma tela. |
| **`lote_oficio`** (M9/D7 + Palco) | Lote de Artes, Legendas, Publicações, Recebíveis | Conferência automática prévia (**nome + legenda + imagem + Data do Palco**). Se 100% confere, libera **Aprovar Lote** ou **Peça a Peça**; se qualquer item divergir, **barra o lote automaticamente** e lista só as divergências para decisão manual. |
| **`mesa_chamado`** (M8 + Ponte + Goblin) | Novo chamado, Pendência `PRECISA DO MARCUS`, Fio `@Raven` | Permite abrir chamado direto na Mesa com **dono, assinatura e `@menções`** no formato canônico da Ponte, e visualizar contagens do Goblin sem PII. |

```mermaid
flowchart LR
    subgraph Entradas["Sinais Reais da Estação"]
        E1["evolucao.py\nVontade & Fronteiras"]
        E2["M2 + diagnostico.ts\nDisco, Logs & Cache"]
        E3["Palco + Atendimento\nArtes, Datas & Financeiro"]
        E4["Ponte + Goblin\nChamados & Sinos"]
    end

    E1 & E2 & E3 & E4 --> HubUI["Vista Unificada: Propostas & Lotes\n(Agrupada por Domínio · Modo Rascunho Padrão)"]

    HubUI -->|"Ação Sandbox (código/UI)"| RunSB["Snapshot + Testes"]
    RunSB -->|"100% Verde"| Prova["Prova Registrada\nPronto p/ Consagrar (✓)"]
    RunSB -->|"Falha / Escopo Inválido"| RB["Rollback Automático\nEstado: revertida"]

    HubUI -->|"Lote M9/D7 (Artes/Palco)"| CheckLote{"Conferência:\nNome + Legenda +\nImagem + Data Palco"}
    CheckLote -->|"100% Igual"| Aprovar["Botão: Aprovar Lote\nou Peça a Peça"]
    CheckLote -->|"Qualquer Divergência"| Trava["Lote Barrado Automaticamente\nExige Decisão Peça a Peça"]

    HubUI -->|"Reparo M13 (D8)"| Rep["Executa Reparo Nomeado\nRetorna Antes/Depois"]
```

---

## 5. Governança de Dados, Higiene Técnica e Anti-Monólito

Para sustentar a interface moderna sem apodrecimento nem travamento da Main Thread, a **Consola C.A.S.A** acopla três frentes de engenharia diretamente no projeto:

1. **Higiene de Frontend (Auditoria Consola):**
   - Partir [index.css](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/index.css) (**16.514 linhas / 289.364 bytes / 5.689 linhas em branco**) em módulos por domínio (`tokens-casa.css`, `shell-rail.css`, `chat-palco.css`, `inspetor.css`, `propostas-operacao.css`), eliminando as ~113 classes órfãs herdadas (como `.agenda-admin*`).
   - Modularizar [PoseStudio.tsx](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/paginas/PoseStudio.tsx) (**4.464 linhas**, acima do teto anti-monólito de 2.500 linhas) e manter o bundle inicial abaixo dos `1,55 MB` atuais carregando `#/studio`, `#/forja`, `#/arcade`, `#/galeria` e `Operação C.A.S.A` com code splitting limpo.
   - Garantir limpeza de `EventSource`, listeners e animações WebGL ao recolher gaveta/inspetor (sem vazamento de memória).

2. **Higiene de Disco & Rotação (M1, M3, M11):**
   - Aplicar política explícita de rotação/arquivamento no modelo do `watchdog.py` (`1 MB`, `3 backups`) aos arquivos sem teto medidos no `visor/` (`muse_auditoria.log` `2,21 MB`, `canal_chamados_mercurio.json` `832 KB`, `evolucao_eventos.json` `811 KB`, `rede_auditoria.json` `396 KB`).
   - Arquivar os backups de higiene (`943 KB` e `920 KB`) fora da raiz do `visor/` após conferência de hash e cobertura de `canal_arquivo.json` (`M3`).
   - Gerar catálogo vivo da pasta `ferramentas/` (17 itens reais vs. 8 documentados) e mover scripts mortos para `05-arquivo-morto/` item a item (`M11/D9`).

3. **Inventário Vivo & Arranque Único (`M2` + `M10`):**
   - O painel **Operação C.A.S.A** nunca lê contagens manuais caducas: exibe inventário em tempo real (`/api/casa/inventario`, tamanhos, idades, leases) com carimbo de geração.
   - Comando único de arranque sobe `Hub :8770`, `Ponte :8778`, `Voz :8123`, `Vite :5173` e `opencode`, com senha no bat/arranque (`D2`) e relatório de saúde por serviço.

---

## 6. Matriz de Decisões do Marcus (Estado Atual + Pendências)

Extraído de [mapa-da-casa-completo-cao-2026-12-16.md](file:///I:/Meu%20Drive/mercurio/05%20-%20Destilacoes%20e%20Auditorias/mapa-da-casa-completo-cao-2026-12-16.md#L652-L765), indicando como cada decisão molda diretamente a **Consola C.A.S.A**:

| Decisão | Marco | Estado Registrado (16/12) | Impacto Direto na Consola C.A.S.A |
| :--- | :---: | :--- | :--- |
| **D1 — Watchdog** | M7 | **Decidido (`a`):** segue só observando; não relança serviço. | Sub-aba `Rotinas` e `Operação C.A.S.A` exibem alerta visual + botão manual quando 8770/8778 cair, sem auto-restart oculto. |
| **D2 — Auth na LAN** | M4 | **Decidido (`senha`):** consola já pede senha; pode pedir no `.bat` de arranque. | Preserva `<Bloqueio />` e audita rotas `/api/*` e `/admin/*` atrás do proxy `:5173` na Fase 0/3. |
| **D5 — Fechadura `guarda.ts`** | M5 | **Decidido (`recusa e acusa`):** escrita fora da zona é recusada e registrada. | Sub-aba `Guarda` passa a listar bloqueios reais de zona + provas de destilação com frase exata. |
| **D7 — Lotes** | M9 | **Decidido (`unidade e lote`):** ambos possíveis; divergência barra o lote. | Motor visual em `Propostas & Lotes` implementa trava determinística de divergência antes do aval. |
| **D9 — Arquivo morto** | M11 | **Decidido (`concorda`):** arquivar ferramentas item a item, nada apagado. | `Operação C.A.S.A` exibe lista de curadoria reversível para `05-arquivo-morto/`. |
| **D3 — Vídeos vs. VRM** | M14 | **Pendente** (recomendado: vídeo mostra estado, VRM fala/gesticula). | Define se o topo do Inspetor Direito usa camada híbrida Vídeo-Estado + VRM ou substitui o busto 3D. |
| **D4 — Retenção logs/JSON** | M1, M3 | **Pendente** (definir dias e quantidade de backups no arquivamento). | Parametriza o limite de rotação exibido em `Operação C.A.S.A`. |
| **D6 — Janela de Restore** | M6 | **Pendente** (agendar teste de restauração do `macbunto` fora do vivo). | Desbloqueia selo verde "Restore Provado" no cartão de Backup do painel. |
| **D8 — Reparos M13** | M13 | **Pendente** (quais reparos são automáticos vs. exigem botão do Marcus). | Define o nível de automação dos botões na vista `Propostas & Lotes` e `Operação C.A.S.A`. |

---

## 7. Plano de Execução Integrado (Fases 0 → 5, Sem Quebrar a Casa)

Cada fase só inicia com o aval do Marcus e só encerra mediante **prova registrada**:

| Fase | Nome | Marcos | Entregáveis Principais | Critério de Prova / Fecho |
| :---: | :--- | :---: | :--- | :--- |
| **0** | **Fechar Lacunas (Leitura Pura)** | M4, M10, M1 | Auditar auth `/api/*` e `/admin/*` em `servidor.py`; ler `gerir_visor.ps1`, tarefas agendadas e rotação atual de logs/JSONs. | Lista fechada de rotas abertas e parâmetros de D4/D8 fechados com Marcus. |
| **1** | **Higiene & Rotação sem Risco** | M1, M3, M11, M15.1 | Mover backups de higiene com SHA256; arquivar ferramentas mortas aprovadas; aplicar rotação aos logs grandes; fatiar `index.css` removendo classes mortas. | Hashes conferidos; contagem de disco atualizada; `vite build` e `npm test` verdes. |
| **2** | **Operação C.A.S.A & Inventário** | M2, M8, M12 | Painel único `Operação C.A.S.A` lendo `/api/casa/inventario`, watchdog, leases, último backup/restore; criação de chamado direto na Mesa (M8) com dono/assinatura. | Valores do painel conferem 100% com disco/sonda em amostragem; chamado criado aparece na Ponte e no sino do Goblin. |
| **3** | **Segurança Armada & Restore** | M4, M5, M6 | Fechar rotas expostas no proxy LAN mantendo fluxo do S21; armar `guarda.ts` por zona (D5); executar restore de teste do `macbunto` fora do vivo (D6). | Requisição sem credencial recusada; escrita ilícita bloqueada e registrada; manifesto SHA256 do restore validado. |
| **4** | **Arranque Único, Reparos & Lotes** | M9, M10, M13, M15.4 | Comando único de arranque + saúde por serviço; vista unificada `Propostas & Lotes` ligando `evolucao.py`, reparos M13 (D8) e conferência em lote M9/D7 contra Data do Palco. | Casa reiniciada por 1 comando; lote com divergência travado no teste; reparo executado devolve prova antes/depois. |
| **5** | **Shell Moderno & Presença M14** | M14, M15.2, M15.3 | Novo shell `/` (`Rail` + `Gaveta` + `Palco Limpo` + `Inspetor Direito` com 3 sub-abas + `Pílula Flutuante` em Modo Foco) + vídeos curtos de estado aprovados peça a peça + VRM para fala. | Isolamento por aba (`processandoPor`, `fiosPorAba`) 100% verde; corte de sinal mostra estado honesto sem teatro; bundle controlado. |
