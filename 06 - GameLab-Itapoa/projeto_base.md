# GameLab Itapoá — Projeto Base (v0.2)

> **O que é este ficheiro:** o corpo do projeto que vai ao edital. Escreve-se na **ordem do edital**,
> não na ordem narrativa. O guia estratégico (`material a ser curado/guia_estrategico_de_projeto_cultural.md`)
> é **anexo**, não corpo.
>
> **Estado:** rascunho v0.2, revisto a 2026-10-26. Tudo o que está marcado «A CONFIRMAR» depende de uma
> decisão do Criador — não se inventa.
>
> **Língua do documento:** português do Brasil (a banca é de Santa Catarina).

---

## 1. Identificação

| Campo                   | Valor                                                                                    |
| :---------------------- | :--------------------------------------------------------------------------------------- |
| **Título**              | GameLab Itapoá — Criação de Jogos Digitais e Aplicações com Agentes de IA e Godot        |
| **Proponente**          | «A CONFIRMAR» — Marcus «A CONFIRMAR nome completo», pessoa física (CPF)                  |
| **Natureza jurídica**   | «A CONFIRMAR» — pessoa física, MEI ou OSC parceira (ver §14, D1)                         |
| **Município**           | Itapoá / SC                                                                              |
| **Segmento**            | Cultura Digital · Formação Cultural · Jogos Digitais e Aplicações Interativas            |
| **Duração da execução** | 12 meses                                                                                 |
| **Valor solicitado**    | R$ 79.240,00 (cenário A — laboratório cedido). Cenário B em §8.3                         |
| **Mecanismo-alvo**      | Porto Itapoá (incentivado) · PNAB Itapoá · Salic/Rouanet Art. 18 como folha de currículo |

---

## 2. Justificativa

Itapoá tem uma economia girando em torno do porto e do turismo de temporada, e uma juventude que
consome tecnologia diariamente sem nunca ter produzido nenhuma. O projeto responde a isso unindo a
ferramenta mais acessível que existe (**software livre e motores abertos**) com a competência mais
decisiva do presente (**Engenharia de Contexto e Agentes de Inteligência Artificial**).

Três argumentos sustentam a proposta, e nenhum deles é retórico:

1. **Soberania tecnológica com Godot Engine e Web HTML5.** O curso adota o motor aberto **Godot 4**
   combinado ao ecossistema nativo **HTML5/Web**. Nenhuma licença proprietária, nenhum *royalty*,
   nenhum aluno impedido de continuar depois do curso por não poder pagar uma assinatura. Além disso,
   todos os jogos e aplicações criados rodam diretamente no navegador de qualquer computador ou
   celular da comunidade.
2. **Engenharia de Contexto e Agentes de IA na criação de jogos e aplicações.** O projeto vai além
   do uso superficial de *prompts* soltos: ensina o aluno a estruturar contexto, memória de projeto e
   regras de arquitetura para comandar **Agentes de IA** como copilotos de roteiro, direção de arte,
   programação e depuração. No mesmo percurso, ensina o que a máquina não faz: decidir, ter vivência
   territorial e assumir autoria. A regra central que os alunos levam para a vida é escrita:
   ==o agente propõe e executa tarefas; o aluno arquiteta e decide==.
3. **A prova técnica já existe e está em operação.** O proponente construiu, em Itapoá, três sistemas
   reais que servem de lastro ao curso:
   - **A Consola da Raven (Estação Soberana de Agentes):** uma arquitetura web/3D completa (React,
     Three.js, servidor Python e voz neural local) que orquestra agentes autônomos sobre um Palácio de
     Memória com 58 módulos documentados.
   - **O Jogo Autoral (`Whisper of Ink`):** um jogo complexo em Godot 4 com sistema de ciclos, NPCs,
     narrativa e 272 sondas automatizadas de teste.
   - **O Copiloto de Motor (`raven_copilot`):** um sistema de 140 scripts que integra agentes de IA
     diretamente ao desenvolvimento em Godot.
   O curso não nasce de uma apostila teórica — nasce de uma estação de trabalho viva e de 3 modelos
   em HTML5 que os próprios alunos vão desmontar em sala.

E o resgate identitário fecha o argumento: os jogos e aplicações interativas produzidos partem de
temas reais de Itapoá — Baía da Babitonga, toninhas, guarás, causos de pescador e tradição caiçara.
Não é folclore decorativo: é pesquisa de campo transformada em sistemas jogáveis.

---

## 3. Objetivos

**Geral:** formar 30 jovens da rede pública de Itapoá na criação de jogos digitais e aplicações
interativas web, do roteiro e engenharia de contexto à publicação em HTML5, utilizando motores
abertos (Godot Engine e tecnologias Web) e Agentes de Inteligência Artificial ética.

**Específicos:**

1. Ensinar os fundamentos de *game design*, arquitetura de aplicações interativas e **Engenharia de
   Contexto** aplicados ao território de Itapoá.
2. Formar em direção de arte 2D e no uso ético de IA generativa e fluxos assistidos por agentes para
   prototipagem visual e sonora.
3. Formar em lógica de programação, estados, física 2D e sistemas interativos utilizando **Godot 4**
   e **HTML5/Web**, com apoio de agentes copilotos de código.
4. Publicar, no mínimo, 10 jogos ou aplicações interativas jogáveis diretamente no navegador (HTML5),
   em acesso livre e gratuito.
5. Produzir um guia didático aberto (CC BY-SA) sobre criação de jogos com Godot, HTML5 e Agentes de
   IA que qualquer escola pública de SC possa reaplicar sem custo.
6. Realizar uma mostra pública de encerramento, aberta às famílias e à comunidade.

---

## 4. Público e recorte

| Item | Definição |
| :--- | :--- |
| **Público-alvo** | Estudantes de 13 a 18 anos, matriculados na rede pública de Itapoá |
| **Vagas** | 30 (2 turmas de 15) |
| **Turno** | Contraturno escolar |
| **Critérios de seleção** | Ordem de inscrição + busca ativa em escolas públicas; **desempate** por renda familiar e por ausência de acesso a computador em casa |
| **Meta de equidade** | ≥50% de meninas e ≥30% de pessoas negras e indígenas entre os selecionados, por busca ativa e desempate — sem reserva de vaga que a lei do edital não preveja («A CONFIRMAR» com a assessoria jurídica do edital) |
| **Local** | «A CONFIRMAR» — laboratório cedido (§14, D3) ou sala multimídia municipal |

**Nota de honestidade:** o projeto não atende quem não tem computador em casa *durante* as aulas —
por isso o critério de desempate favorece exatamente esses jovens, por isso os 3 modelos base rodam
direto no navegador (permitindo testar até pelo celular da família), e por isso o cenário itinerante
(§8.3) existe.

---

## 5. Metodologia — 60 horas, 4 módulos e 3 Modelos HTML5

Carga: **60 h** por turma, em 15 encontros de 4 h (uma tarde por semana, 15 semanas).
Formato: oficina prática de laboratório, 70% de mão na massa, 30% de exposição e análise.

### Módulo 1 — Narrativa Caiçara, Design e Engenharia de Contexto (10 h)
*Resultado: cada aluno sai com o Documento Vivo de Contexto do seu jogo ou aplicação — tema, regras,
personagens, fluxo e instruções claras para agentes.*

- Princípios de *game design* e aplicações interativas: mecânica central, laço de jogabilidade e
  experiência do usuário.
- Pesquisa de campo: Baía da Babitonga, fauna local (toninha, guará), causos de pescador e memória
  caiçara.
- **Engenharia de Contexto e Agentes:** como estruturar ideias e documentos de especificação para que
  agentes de IA auxiliem no *brainstorming*, diálogos ramificados e verificação de consistência sem
  roubar a autoria do criador.

### Módulo 2 — Direção de Arte 2D e Fluxos Assistidos por IA (15 h)
*Resultado: um conjunto coeso de sprites, interface e cenário jogável, com identidade visual própria.*

- Pixel art, *concept art* e interfaces: paleta, silhueta, contraste e leitura em tela.
- Geração assistida de referências, texturas e *assets* de apoio com ferramentas abertas.
- Limpeza, recorte, autoria manual e animação em **Krita**, **LibreSprite** e **Piskel**.
- Ética, direito de imagem e licença de *assets*: o que entra no projeto e como documentar a autoria.

### Módulo 3 — Lógica, Godot 4 e Arquitetura com Agentes de Código (25 h)
*Resultado: um jogo ou aplicação interativa funcional de ponta a ponta — responde a comandos, processa
regras, colide, pontua e conclui seu ciclo.*

- Arquitetura no **Godot 4** (Nós, Cenas, Sinais, GDScript, física 2D e colisões) e integração com
  **HTML5/Web**.
- Decomposição de problemas: como transformar uma mecânica pensada no Módulo 1 em código modular.
- **Programação assistida por Agentes:** como pedir a um agente copiloto para explicar um erro, propor
  uma função ou refatorar um sistema — e como auditar linha a linha o que o agente devolve.
- Construção sobre um dos **3 Modelos Base** do curso: exploração 2D, narrativa interativa ou
  aplicação/simulador cultural.

### Módulo 4 — Áudio, Polimento e Publicação HTML5 na Web (10 h)
*Resultado: o jogo ou aplicação do aluno publicado na Web, acessível por link em qualquer navegador.*

- Efeitos sonoros sintéticos e ambientação em **Bfxr** e **Chiptone**.
- Polimento (*game feel*): feedback visual, telas de início/fim e acessibilidade básica.
- Exportação otimizada para **HTML5 (WebAssembly / Canvas)** e publicação aberta no **Itch.io**.

**Encerramento:** Mostra Pública GameLab Itapoá — os 30 alunos apresentam seus projetos e a comunidade
joga ao vivo nos computadores e celulares.

### Os 3 Modelos em HTML5 (Material Didático Central e Vitrine da Banca)
Antes do início das aulas, o proponente disponibiliza **3 modelos completos em HTML5**, rodando
diretamente no navegador com temática de Itapoá. Eles cumprem três funções: são a **prova prática para
a banca do edital**, o **código aberto que os alunos desmontam** na oficina, e os **moldes iniciais**
para que nenhum iniciante trave diante de uma tela em branco:

1. **Modelo 1 — Exploração e Física 2D (Godot 4 → HTML5):** jogo de plataforma/exploração na Baía da
   Babitonga (movimentação, física, coleta, obstáculos e estados).
2. **Modelo 2 — Narrativa Interativa e Investigação Caiçara (Godot / HTML5):** experiência focada em
   roteiro ramificado, causos locais, inventário de pistas e diálogos estruturados com Engenharia de
   Contexto.
3. **Modelo 3 — Aplicação Interativa / Grimório Vivo com Agentes (Web HTML5):** uma aplicação
   cultural e educativa interativa (catálogo gamificado da fauna/história local estruturado por
   contexto e agentes), provando que as mesmas técnicas criam tanto jogos quanto aplicações úteis para
   a cidade.

---

## 6. Metas e indicadores (aferíveis)

| # | Meta | Indicador | Meio de verificação |
| :--- | :--- | :--- | :--- |
| 1 | 30 alunos matriculados | Lista de presença assinada | Fichas + relatório |
| 2 | ≥75% de conclusão (23 alunos) | Presença ≥75% + projeto entregue | Diário de classe |
| 3 | 60 h por turma | 15 encontros × 4 h | Diário + registos |
| 4 | ≥10 jogos/aplicações publicados em HTML5 | Páginas ativas e jogáveis no navegador (Itch.io) | Links públicos no relatório |
| 5 | 3 modelos-base em HTML5 + 1 guia aberto | Repositório/links + PDF público em CC BY-SA | URLs no relatório |
| 6 | 1 mostra pública | ≥150 visitantes | Lista de presença + registo fotográfico |
| 7 | ≥80% de satisfação | Questionário final anônimo | Tabulação no relatório |
| 8 | ≥50% meninas | Lista de matriculados | Fichas de inscrição |

> Meta sem meio de verificação não é meta — é intenção. Toda a linha desta tabela tem prova.

---

## 7. Cronograma de Execução (12 meses) e Janela Pré-Edital

### 7.0 Cronograma de Preparação Pré-Edital (Outubro/2026 a Fevereiro/2027)

Antes de o relógio de 12 meses do edital começar a correr, este é o calendário de construção do dossiê
e das provas técnicas:

| Etapa Pré-Edital | Período | Entrega |
| :--- | :--- | :--- |
| **Fecho Documental e Institucional** | Out–Nov 2026 (3 a 4 semanas) | Texto final, orçamento validado e **Carta de Anuência** da escola assinada |
| **Construção dos 3 Modelos HTML5 + Portfólio** | Nov 2026 – Jan 2027 (8 a 10 semanas) | Os 3 jogos/apps HTML5 rodando no navegador + vitrine da **Consola da Raven** no ar |
| **Protocolo SALIC (Lei Rouanet Art. 18)** | Nov/2026 (1ª janela) ou Fev/2027 (limite) | Submissão com 60–90 dias de antecedência para ter PRONAC aprovado antes de julho/2027 |
| **Submissão Editais Diretos (PNAB / FCC)** | Conforme abertura (1º sem. 2027) | Inscrição direta com os links dos 3 modelos HTML5 e da Consola |

### 7.1 Cronograma de Execução do Projeto (12 meses após aprovação/captação)

| Fase | Meses | Entrega |
| :--- | :--- | :--- |
| Preparação | M1–M2 | Confirmação do espaço, preparação dos kits, busca ativa nas escolas e seleção dos 30 alunos |
| Turma 1 | M3–M6 | 15 encontros (60 h) · 15 projetos em produção sobre os 3 modelos HTML5/Godot |
| Turma 2 | M7–M10 | 15 encontros (60 h) · 15 projetos em produção sobre os 3 modelos HTML5/Godot |
| Publicação | M10–M11 | ≥10 jogos e aplicações interativas publicados em HTML5 + guia didático aberto revisto |
| Mostra e encerramento | M11 | Evento público GameLab Itapoá |
| Prestação de contas | M12 | Relatório final de execução + notas fiscais |

### 7.2 O que é a «janela de submissão» do Porto Itapoá

É o **período em que o edital fica aberto** na plataforma Prosas. Fora dele não há como submeter — a
página fecha e o projeto espera um ano.

**Datas verificadas na fonte oficial (portoitapoa.com, consultado a 2026-10-26):**

| Edição | Inscrições | Estado |
| :--- | :--- | :--- |
| 1º Edital de Projetos Incentivados | 31/07/2025 a 20/09/2025 | encerrado |
| 2º Edital de Projetos Incentivados 2026 | **30/07/2026 a 16/09/2026** | encerrado |
| 3ª edição (previsão) | ~julho a setembro de 2027 | **a confirmar** — o padrão é anual |

### 7.3 A condição que muda tudo no Porto Itapoá

O edital **não aceita projeto novo sem incentivo aprovado**. Só participam ==organizações com projeto
**já aprovado** em FIA, Fundo do Idoso, Lei Rouanet, Lei de Incentivo ao Esporte, PRONAS, PRONON ou
Incentivo à Reciclagem==.

O caminho real para o Porto Itapoá é:

```
Salic / PRONAC (ou FIA) aprovado  ──▶  janela do Porto (jul–set 2027)  ──▶  patrocínio
         (60–90 dias de análise)
```

**Consequência prática 1 (Prazo):** para concorrer na edição de 2027 do Porto, a proposta tem de
**entrar no Salic até fevereiro/março de 2027**, no máximo. Como hoje é 26 de outubro de 2026, há
uma janela confortável de **3,5 a 4 meses** para finalizar os 3 modelos HTML5 e o protocolo.

**Consequência prática 2 (Natureza Jurídica):** o edital do Porto fala em **organizações**. Se o
regulamento exigir pessoa jurídica sem fins lucrativos (ou CNPJ específico), o projeto deve entrar via
**OSC parceira** (associação cultural ou APM de Itapoá) como proponente institucional, tendo Marcus
como Diretor Técnico, Autor da Metodologia e Instrutor Principal. Ver D1.

**Rotas paralelas diretas (não dependem do PRONAC):** **PNAB Itapoá** e **Prêmio Elisabete Anderle
(FCC)** são editais de **fomento direto** — aceitam projetos sem aprovação prévia em lei de incentivo
e permitem participação direta de Pessoa Física ou MEI.

---

## 8. Orçamento

### 8.1 Cenário A — laboratório cedido (recomendado, tecto 80k)

| Rubrica | Qtd | Unidade | Valor (R$) | Justificativa |
| :--- | ---: | :--- | ---: | :--- |
| Instrutor A — Godot, HTML5 e Agentes de Código | 120 | hora | 18.000 | 60 h × 2 turmas, a R$ 150/h |
| Instrutor B — Direção de Arte 2D, Contexto e IA | 120 | hora | 14.400 | 60 h × 2 turmas, a R$ 120/h |
| Monitor pedagógico | 120 | hora | 6.000 | Apoio em laboratório, R$ 50/h |
| Produção executiva | 8 | mês | 12.000 | Gestão, compras, relatórios, R$ 1.500/mês |
| Material didático | 35 | kit | 4.200 | Apostila impressa + pendrive com motores/modelos, R$ 120/kit |
| Acessibilidade (Libras + audiodescrição) | 1 | serviço | 6.000 | Intérprete nas aulas e na mostra |
| Mostra final e comunicação | 1 | evento | 7.000 | Design, banners, som, lanche |
| Transporte e alimentação dos alunos | 480 | diária | 8.640 | 30 alunos × 16 encontros × R$ 18 |
| Assessoria contábil | 1 | serviço | 3.000 | Prestação de contas Salic / Prosas |
| **TOTAL** | | | **79.240** | margem de R$ 760 sob o tecto de 80k |

### 8.2 O que este orçamento **não** inclui (e tem de ser validado)

- **Hardware.** Assume laboratório cedido com 15 máquinas funcionais (com a vantagem de que HTML5 e
  Godot 4 em modo *Compatibility* ou Web Editor rodam em máquinas modestas).
- **Encargos e impostos.** A validar com a contabilidade: se o proponente for pessoa física em edital
  direto, retenções de IRPF/INSS/ISS podem exigir ajuste ou submissão via CNPJ/MEI/OSC («A CONFIRMAR»,
  D1). Sobre o teto do MEI: **R$ 81.000 em 2026**, e **R$ 110.000 a partir de 2027** (LC 238/2026,
  publicada a 21/10/2026; R$ 140.000 em 2028). O projecto de R$ 79.240 cabe no teto de 2027 — mas
  ==um segundo projecto no mesmo ano estoura-o==.
- **Bolsas para alunos.** Não previstas neste cenário (substituídas por auxílio transporte e lanche).

### 8.3 Cenário B — itinerante (tecto ~115k)

Se não houver laboratório fixo: 12 notebooks (R$ 2.800 cada = R$ 33.600) + suporte e seguro. O tecto
sobe para **R$ 112.840** e a rubrica de instrutoria **não** pode ser comprimida.

> **Verificar antes de escrever a versão final:** se o edital vedar despesa de capital (compra de bens
> permanentes), o cenário B não se aplica e o projeto opera obrigatoriamente no Cenário A com carta de
> anuência.

---

## 9. Contrapartidas

1. **Jogos e aplicações em acesso livre e gratuito (HTML5)**, sem cadastro, direto no navegador.
2. **3 Modelos-Base em HTML5 + Guia Didático Aberto** (CC BY-SA) sobre criação com Godot, Web e
   Agentes de IA — qualquer escola pública de SC pode reaplicar a custo zero.
3. **Mostra pública aberta** à comunidade de Itapoá, com entrada gratuita.
4. **Acervo digital de pesquisa local**: os causos, entrevistas e referências da Baía da Babitonga
   transformados em jogos e aplicações ficam disponíveis publicamente (com autorização dos
   entrevistados).
5. **Formação de um professor da rede pública** como observador-formador em cada turma — garantindo que
   a escola domine os 3 modelos HTML5 e o método de engenharia de contexto após o término do projeto
   («A CONFIRMAR» com a escola, D4).

---

## 10. Acessibilidade

- Intérprete de Libras nas aulas e na mostra pública.
- Audiodescrição do material audiovisual da mostra.
- Apostila em texto acessível (fonte ≥14 pt, contraste alto) e versão digital compatível com leitores
  de tela.
- Legendas em todos os vídeos de apoio.
- Local com acesso por rampa e banheiro adaptado («A CONFIRMAR» na vistoria do espaço).

---

## 11. Propriedade intelectual, Ética de IA e LGPD

- **Os jogos e aplicações pertencem aos alunos.** O projeto publica sob **CC BY-SA 4.0**, com o nome do
  aluno como autor principal e a menção "desenvolvido no GameLab Itapoá".
- **Imagem de menores:** autorização escrita do responsável legal para foto e vídeo; sem autorização,
  o aluno não é fotografado de frente.
- **Dados pessoais (LGPD):** fichas de inscrição guardadas localmente, sem exposição em nuvem de
  terceiros; eliminadas 24 meses após a aprovação da prestação de contas.
- **Governança de IA e Agentes:** protocolo ético entregue no primeiro encontro — ferramentas abertas
  utilizadas, proibição de inserir dados pessoais de terceiros em modelos de linguagem, e a regra de
  ouro de autoria: o agente é ferramenta de apoio técnico; quem concebe, revisa e assina a obra é o
  estudante.

---

## 12. Avaliação

| Instrumento | Quando | Para quê |
| :--- | :--- | :--- |
| Diagnóstico inicial | Encontro 1 | Mapear repertório prévio (acesso a PC/celular, familiaridade com jogos e IA) |
| Ficha de progresso + Contexto do Aluno | Cada encontro | Acompanhar a evolução do documento de contexto e detectar dificuldades cedo |
| Projeto HTML5 entregue | Módulos 3 e 4 | Prova prática e auditável de aprendizagem (link funcional no navegador) |
| Questionário anônimo | Encontro 15 | Avaliação de satisfação e crítica aberta pelos estudantes |
| Relatório final | M12 | Comparativo metas × realizado, com todos os links da §6 |

---

## 13. Sustentabilidade

O projeto é desenhado para continuar gerando frutos sem depender de novo orçamento: licenças 100%
gratuitas (Godot + stack HTML5 aberta), 3 modelos-base documentados, guia aberto em CC BY-SA e
professor da rede pública capacitado durante as turmas.

---

## 14. Decisões abertas (bloqueiam a versão final)

| # | Decisão | Impacto |
| :--- | :--- | :--- |
| **D1** | Proponente: pessoa física, MEI ou OSC parceira? | **O edital do Porto exige «organizações» com projeto já aprovado em lei de incentivo** (ver §7.3). Para PNAB/FCC, PF ou MEI funcionam direto; para o Porto, avaliar parceria com OSC/Associação local |
| **D2** | Tecto-alvo: 80k (Cenário A) ou 115k (Cenário B)? | Define a planilha final (ou versão compacta de 30k–40k para editais menores) |
| **D3** | Há laboratório cedido? | Sem ele, o orçamento sobe ou exige parceria com espaço público municipal |
| **D4** | Escola contactada? Existe carta de anuência? | Sem ela, o edital não sobe — é a prioridade zero de campo |
| **D5** | O edital financia despesa de capital? | Decide se o Cenário B é permitido juridicamente |
| **D6** | Quem assina a contabilidade? | Obrigatório para prestação de contas SALIC / Prosas |
| **D7** | Nome e CPF/CNPJ completos do proponente | Identificação oficial do §1 |
| **D8** | Entrada no SALIC até fev/2027 (ou nov/2026)? | Garante PRONAC aprovado a tempo da janela jul–set/2027 do Porto Itapoá |

---

## Anexos

- [[guia_estrategico_de_projeto_cultural]] — mapa de editais, links oficiais, roteiro de submissão.
- [[textos_portfolio]] — o texto dos dois portfólios (proponente e projeto), com a Consola da Raven e os 3 modelos HTML5.
- Checklist de documentos do proponente (§6 do guia estratégico).
