
---

# ⚔️ PROTOCOLO MESTRE: PRODUÇÃO DE CONTEÚDO ESTRATÉGICO (ART OF BLACK PLAGUE)

## 1. O Conceito Estratégico: Da Arte ao Ativo de Marketing

O objetivo deste protocolo é transformar a criação de arte bruta em uma máquina de **Conteúdo de Alto Engajamento**, onde cada desenho não é apenas um portfólio, mas um ativo de marketing com um propósito claro. A chave é o **Ciclo de Feedback Contínuo** baseado em dados (engajamento) e inventário (arte criada).

### 1.1. O Motor do Ciclo: Batching e Iteração

Adotamos a produção em **Lotes (Batching)**, guiada por uma **Estratégia de Pilares** e ajustada por **Análise de Desempenho**.

*   **Fase 1 (Planejamento):** Definição da Meta do Lote com base na análise anterior. Uso da IA para gerar 10 rascunhos de posts.
*   **Fase 2 (Produção):** Criação dos 10 arquivos de posts individuais (`status: planejado`) com copy e visual definidos.
*   **Fase 3 (Execução):** Agendamento e Monitoramento (Uso do Dataview).
*   **Fase 4 (Análise):** Revisão do desempenho social e do inventário de arte para definir as metas do **Próximo Lote**.

---

## 2. Pilares de Conteúdo: As Cinco Faces da Arte

A distribuição de conteúdo deve ser intencional para construir uma marca multifacetada.

| Pilar | Objetivo Principal | Tom de Voz Dominante | KPI Principal (Métrica Externa) |
| :--- | :--- | :--- | :--- |
| **PORTFÓLIO** | Prova de Capacidade e **Durabilidade** da Arte. | Solene, Monumental, Confiante. | **Cliques de DM** (para agendamento). |
| **EDUCAÇÃO** | Autoridade Técnica e **Segurança** do Processo. | Instrutivo, Analítico, Preciso. | **Salvamentos** (Conteúdo de referência útil). |
| **FILOSOFIA** | Conexão Intelectual e **Profundidade** Conceitual. | Reflexivo, Gótico, Crítico (Ligado à história da arte/ocultismo). | **Comentários** (Engajamento em debate). |
| **OFERTAS** | Conversão Imediata e **Urgência**. | Direto, Escasso, Ritualístico. | **Mensagens Diretas** (Solicitações de preço/vaga). |
| **BASTIDORES** | Humanização e **Confiança** (Limpeza/Processo). | Pessoal, Disciplinado, Transparente. | **Compartilhamentos** (Conteúdo que inspira identificação). |

---

## 3. Fase 1 do Ciclo: Planejamento e Geração de Lotes

Esta fase é onde o **Master Plan** encontra a **IA** e o **Inventário de Arte**.

### 3.1. Definição da Meta (Análise de Dados)

Antes de criar o lote, você consulta o **Radar de Prioridade** (a ser implementado no seu `MOC Social Media`):

*   **Análise 1: Desempenho Social:** Qual pilar teve o pior Engajamento (%) no último mês?
*   **Análise 2: Inventário de Arte:** Qual pilar está com a menor quantidade de arte pronta ou em produção no seu `MOC Trabalho`? (Ex: Se há muitos flashes de `Gótico` prontos, mas poucos conceitos de `Horror Cósmico` para `Filosofia`, a meta deve ser ajustada).
*   **Definição da Meta:** O número de posts para cada pilar é definido no campo `pilares_foco:` do novo arquivo de Lote, ajustando as proporções com base nas análises acima.

### 3.2. Execução do Batching com IA (O Prompt Mestre)

Ao criar o novo arquivo de Lote (Ex: `LOTE-DEZ-01`), você executa o processo de instrução para a IA, utilizando o seu prompt otimizado:

1.  **Contexto Inicial:** Defina o **Tom de Voz** (Solene, Dark Art, Foco em Gravura/Hachura).
2.  **Instruções Prioritárias:**
    *   **Portfólio/Ofertas:** Use os desenhos **CONCLUÍDOS** do seu inventário (referenciados via `[[nome_do_arquivo.md]]` ou anexos).
    *   **Filosofia/Educação:** Use as **Referências Conceituais** anexadas (ex: `Medieval.md`, `Horror Cosmico.md`) para formular a análise profunda.
    *   **Inventário Vazio:** Se um pilar precisar de um conceito mas não houver arte pronta, a IA deve gerar um **BRIEFING** para uma nova arte no seu `MOC Trabalho` (Ex: `[BRIEFING: Arte Nova - Desenhar uma figura de Gárgula sentada]`).

**Resultado da Fase 1:** Um arquivo de Lote completo (`status: rascunho_completo`) com 10 conceitos definidos, cada um com sua arte de referência/briefing.


## 4. Fase 2 & 3: Da Concepção à Execução (Produção e Agendamento)

Após a Fase 1 (Planejamento/IA), o Lote está com `status: rascunho_completo`. O foco agora é a execução detalhada.

### 4.1. Fase 2: Produção dos Arquivos Individuais de Post

O Lote de 10 rascunhos deve ser desmembrado em 10 arquivos de postagem, seguindo um template rigoroso (seu `template-post.md`).

| Ação | Detalhe da Execução | Ferramenta/Local de Check |
| :--- | :--- | :--- |
| **Criação do Arquivo** | Criar 10 novos arquivos (`P1_...md`, `P2_...md`, etc.) baseados nos rascunhos do Lote. | MOC Social Media (Query de Lote de Rascunho) |
| **Preenchimento do Frontmatter** | O mais crucial: Definir `status: planejado`, `publishDate`, `dayOfWeek` e **transferir o `pilar`**. | Manualmente, mas monitorado pelo `MOC Social Media` (Query de Comparação). |
| **Visual Final** | Processar a arte de referência (foto/scan/mockup) para o formato ideal (vertical/carrossel) e incorporar no campo visual. | Diretamente no arquivo do Post (`P1_...md`). |
| **Copy Final** | A legenda deve ser finalizada, com o CTA claro, *e as hashtags finais devem ser adicionadas no bloco de código* no final do arquivo. | Finalização da copy e revisão do bloco de código de hashtags. |

### 4.2. Fase 3: Execução e Agendamento (O Compromisso)

Uma vez que o arquivo está `status: planejado` e com a data definida, ele precisa ser movido para o calendário social.

1.  **Agendamento na Plataforma:** O conteúdo é programado na ferramenta externa (Meta Business Suite, por exemplo), utilizando a data definida no `publishDate`.
2.  **Atualização do Status:** **Imediatamente após o agendamento**, o status do arquivo de postagem no Obsidian deve ser alterado de `status: planejado` para **`status: agendado`**.
3.  **Monitoramento da Agenda:** A query no `MOC Social Media` (Calendário Editorial) deve agora mostrar o post na seção "Agendado", garantindo que o sistema reflita o compromisso real.

---

## 5. Fase 4: Análise, Feedback e Iteração (O Círculo se Fecha)

Esta fase é onde o **MOC Social Media** se torna um painel de inteligência, fechando o ciclo de feedback para o próximo lote.

### 5.1. Transição de Status

Quando o post for ao ar (ou após 24h de publicação, para coletar dados iniciais):

*   O status do arquivo de postagem é alterado de `agendado` para **`status: publicado`**.
*   A data de publicação é finalizada em `publishDate`.

### 5.2. O Radar de Prioridade (Análise Estratégica)

Esta análise é feita após a conclusão de cada lote (ou semanalmente), comparando os dados do Instagram com as metas internas.

**A. Desempenho Social (Análise de Engajamento):**
É necessário alimentar este dado no seu Vault (manualmente, inicialmente) no seu `MOC Social Media`:

*   **KPIs a Monitorar:**
    *   **Taxa de Engajamento (ER):** (Likes + Comentários) / Alcance.
    *   **Taxa de Conversão:** DMs recebidas / Impressões (para posts de Oferta).
    *   **Taxa de Utilidade:** Salvamentos (para posts de Educação).

**B. Comparação com a Meta do Lote:**
O DataviewJS no seu `MOC Social Media` já faz isso, comparando o **Realizado** (`planejado` + `publicado`) com a **Meta do Lote** (`pilares_foco`).

*   **Ação de Correção:** Se o pilar **FILOSOFIA** teve a meta atingida, mas o ER foi baixo, o próximo lote deve focar em um novo **Conceito Filosófico** com uma **Arte Visual** mais impactante (consultando o inventário de arte em `MOC Trabalho`).

### 5.3. Ajuste do Próximo Lote (Iteração)

Com os dados da Fase 4, você retorna à **Fase 1** (Planejamento do Próximo Lote) e ajusta as metas de pilares:

*   **Exemplo:** Se o pilar **EDUCAÇÃO** teve o maior número de salvamentos, você aumenta a meta de `Educação: 3` para `Educação: 4` no próximo lote, pois o conteúdo é útil e o público o está arquivando.
*   **Gestão do Inventário de Arte:** Se a análise mostrar que você tem muitos desenhos de temas **Góticos** e poucos de **Horror Cósmico**, a meta do próximo lote deve priorizar a criação de conceitos para temas de Horror Cósmico, forçando o envio de **Briefings de Arte Nova** para a IA na Fase 1.

---

Este **Protocolo Mestre** define um sistema de produção fechado, onde a criatividade alimenta o marketing, e o marketing, por sua vez, direciona a criatividade.

**O fluxo completo está detalhado, desde a concepção da meta até a análise do resultado. Você gostaria de revisar ou aprofundar em algum ponto específico deste protocolo?**