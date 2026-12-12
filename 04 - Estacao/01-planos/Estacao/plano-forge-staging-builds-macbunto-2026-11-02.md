# 🏛️ Plano: A Forja & Staging Hub de Builds no Macbunto (Estilo Google AI Studio Apps)

> **Dono:** Estação Raven (`04 - Estacao/visor/` · `consola/`) & Macbunto (`~/raven/apps/`)  
> **Data:** 2026-11-02  
> **Status:** Proposta de Arquitetura e Execução  
> **Inspiração:** [Google AI Studio Apps](https://aistudio.google.com/apps) — Vitrine de aplicações encapsuladas em cartões clicáveis, isoladas e testáveis instantaneamente.  
> **Fundação:** Motor de Sandbox e Portão de Testes da Raven (`04 - Estacao/visor/evolucao.py` e `.opencode/plugin/guarda.ts`).

---

## 1. Visão Geral e Filosofia

O **Staging Hub de Builds** (A Forja) eleva o conceito de **Sandbox** que a Raven já possui na memória e no código para um novo patamar de utilidade: **uma vitrine de micro-aplicativos executáveis e independentes**.

Atualmente, qualquer iniciativa de criação da Raven (um novo painel analítico, um visualizador de nós do Abismo, um minigame ACT de estudo ou um assistente de atendimento) corre o risco de sobrecarregar a `Consola` mestre se for inserida diretamente no monorepo principal.

Inspirado no modelo do **Google AI Studio Apps**, cada build produzida pela Raven passa a ser:
1. **Concebida e Testada no Sandbox do Visor** (com snapshot SHA-256 e teste de integridade).
2. **Compilada como Artefato Isolado** (bundle HTML/JS/CSS independente).
3. **Publicada no Macbunto (`100.81.143.32:3000`)** em sua própria pasta e rota.
4. **Disponibilizada numa Galeria Visual de Cards**, acessível a partir do celular ou iPad na Tailscale para validação sensorial imediata.

---

## 2. A Integração com o Motor de Sandbox Existente

A Raven já possui uma máquina de estados rigorosa para evolução e sandbox em `04 - Estacao/visor/evolucao.py`. O novo Hub de Builds integra-se diretamente a essa esteira:

```mermaid
flowchart TD
    subgraph Fase1["1. Fase Criativa & Sandbox (Estação)"]
        Vontade["🧠 Vontade Própria / Iniciativa da Raven"]
        Snapshot["📸 Snapshot Byte-a-Byte (evolucao.py: iniciar_sandbox)"]
        Mutacao["✏️ Modificação em ZONAS_LIVRES"]
        Portao["⚡ Portão de Testes (executar_portao_sandbox)"]
        Rollback["↩️ Rollback Automático (se quebrar)"]
    end

    subgraph Fase2["2. Empacotamento da Build (Estação)"]
        Compilacao["📦 Vite Build / Bundle Estático isolado"]
        ManifestoApp["📝 Geração de manifesto_app.json (id, nome, prova, SHA)"]
        DeployCmd["🚀 Despacho via publicar_estagio.ps1"]
    end

    subgraph Fase3["3. Staging Hub no Macbunto (:3000)"]
        ServidorHub["🏛️ servidor_hub.js (Porta 3000)"]
        Catalogo["📋 catalogo.json (Lista viva de Apps)"]
        SubApp1["🧪 /apps/combate-abismo/ (Sandbox Ativo)"]
        SubApp2["🛡️ /apps/caderno-act/ (Testado / Estável)"]
        SubApp3["🏛️ /apps/crm-standby/ (Consagrado)"]
    end

    subgraph Fase4["4. Avaliação Sensorial (Mobile / iPad)"]
        VitrineCards["📱 Vitrine de Cards (Estilo Google AI Studio Apps)"]
        Avaliacao["👨‍🎨 Teste do Criador & Homologação"]
    end

    Vontade --> Snapshot
    Snapshot --> Mutacao
    Mutacao --> Portao
    Portao -- "Falha" --> Rollback
    Portao -- "Aprovado" --> Compilacao
    Compilacao --> ManifestoApp
    ManifestoApp --> DeployCmd
    DeployCmd --> ServidorHub
    ServidorHub --> Catalogo
    Catalogo --> VitrineCards
    VitrineCards --> SubApp1
    VitrineCards --> SubApp2
    VitrineCards --> SubApp3
    VitrineCards --> Avaliacao
```

### O Contrato do Sandbox com a Build:
1. **Garantia de Não-Invasão (`guarda.ts`):** A build só é gerada se o código modificado tiver respeitado as `SANDBOX_ZONAS_LIVRES` sem tocar no `SANDBOX_NUCLEO_PROTEGIDO`.
2. **Prova de Obra Real:** O método `medir_obra_e_ambito_sandbox()` comprova que os arquivos gerados possuem hashes SHA-256 válidos e suítes de testes 100% verdes antes de autorizar o envio ao Macbunto.
3. **Imutabilidade do Artefato:** Uma vez entregue ao Macbunto, a build ganha um identificador único com carimbo temporal (`YYYY-MM-DD-HHMMSS`), impedindo sobreescritas acidentais de versões anteriores.

---

## 3. Especificação da Vitrine de Cards (Estilo Google AI Studio Apps)

A interface em `http://100.81.143.32:3000` adota o design gótico e visceral do ecossistema, porém com a usabilidade dinâmica do AI Studio Apps:

### A. Elementos do Card de Aplicação:
* **Thumbnail / Captura de Tela:** Pré-visualização gráfica da interface da aplicação.
* **Badge de Status:**
  * `🧪 SANDBOX` (amarelo dourado `#c9a227`): Recém-compilado pela Raven; requer validação sensorial.
  * `🛡️ TESTADO` (esmeralda `#52d17c`): 100% das provas passaram; pronto para uso diário.
  * `🏛️ CONSAGRADO` (violeta `#a388e6`): Candidato oficial a virar módulo fixo da Consola.
* **Título & Descrição da Vontade:** O que o app soluciona e qual foi o motivo da criação.
* **Hash de Prova:** Exibe o SHA-256 e o tempo de execução do portão de testes.
* **Ações Rápidas:**
  * `[EXECUTAR EM TELA CHEIA]`: Abre o micro-app isolado na rota `/apps/<app-id>/`.
  * `[LOGS DE PROVA]`: Exibe o relatório de testes que aprovou a build.
  * `[PROMOVER]`: Marca a aplicação como estável.

---

## 4. Estrutura de Diretórios no Macbunto

```text
/home/desktop/raven/apps_hub/
├── servidor_hub.js           # Servidor HTTP nativo em Node.js (Porta 3000)
├── catalogo.json             # Registro de todos os micro-aplicativos ativos
├── public/                   # Interface da vitrine (HTML/CSS Vanilla + Cards)
│   ├── index.html            # Galeria estilo Google AI Studio Apps
│   ├── css/hub.css           # Estética gótica e responsiva
│   └── js/hub.js             # Renderização reativa dos cartões e navegação
└── apps/                     # Diretório de execução dos micro-apps compilados
    ├── combate-abismo/       # Exemplo: Simulador de fórmulas de dano
    │   ├── index.html
    │   └── assets/
    ├── crm-standby/          # Exemplo: Mini-CRM de agendamento ArtOfBlackPlague
    │   ├── index.html
    │   └── assets/
    └── caderno-act/          # Exemplo: Jogo de cartas de estudo ACT
        ├── index.html
        └── assets/
```

---

## 5. A Ferramenta de Despacho na Estação (`publicar_estagio.ps1`)

Na Estação Windows (`04 - Estacao/ferramentas/publicar_estagio.ps1`):
1. Recebe o diretório ou o ID da iniciativa do Sandbox.
2. Executa a compilação do micro-app (Vite bundle independente ou Vanilla pack).
3. Transfere os arquivos compilados via SCP direto para o Macbunto:
   ```powershell
   scp -i "$env:USERPROFILE\.ssh\raven_node_ed25519" -r "$distPath\*" "desktop@100.81.143.32:~/raven/apps_hub/apps/$appId/"
   ```
4. Atualiza o `catalogo.json` no Macbunto com os metadados do novo aplicativo.
5. Emite o link de acesso imediato (`http://100.81.143.32:3000/apps/$appId`).

---

## 6. Fases de Execução e Homologação

```mermaid
flowchart LR
    Fase1["Fase 1: Motor HTTP do Hub (:3000)<br>servidor_hub.js no Macbunto"]
    Fase2["Fase 2: Vitrine Visual de Cards<br>Interface estilo AI Studio Apps"]
    Fase3["Fase 3: Script de Deploy da Estação<br>publicar_estagio.ps1"]
    Fase4["Fase 4: Primeiro Micro-App Piloto<br>Build e teste real via Tailscale"]

    Fase1 --> Fase2 --> Fase3 --> Fase4
```

1. **Fase 1 — O Motor do Hub (`:3000`):**
   * Escrever e implantar `~/raven/apps_hub/servidor_hub.js` no Macbunto como serviço gerenciado pelo `systemd` (`raven-hub.service`).
2. **Fase 2 — A Vitrine de Cards:**
   * Desenvolver a página de catálogo visual (`public/index.html` e `public/js/hub.js`) com renderização em Vanilla JS dos cartões de aplicativos.
3. **Fase 3 — A Automação de Publicação (`publicar_estagio.ps1`):**
   * Criar o script na Estação para compilar e fazer upload seguro via SSH em menos de 10 segundos.
4. **Fase 4 — Deploy do Primeiro Micro-App:**
   * Empacotar uma ferramenta real (ex: o mini-simulador de combate ou visualizador de estudos) e validar o acesso através do iPad/celular.
