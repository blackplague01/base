# Método GameLab Itapoá — Do Conceito à Apresentação

> **Ideia central:** o que estamos construindo não é apenas "um jogo pronto". É **ensinar como criar** — tornando visível, replicável e vivo todo o caminho desde a primeira faísca humana até o momento em que o jogo sobe no ar e é apresentado para o público.
>
> **Regra de espelho:** tudo o que ensinamos aos jovens (10 a 17 anos) nós praticamos primeiro nos nossos próprios jogos-modelo, documentando cada etapa abertamente no site.

---

## As 4 Etapas da Criação (O Ciclo Completo)

| Etapa | Nome | Pergunta-chave | O que o criador entrega | Papel da IA nesta etapa |
| :--- | :--- | :--- | :--- | :--- |
| **1** | **Conceito & Urgência** | *O que eu quero fazer o jogador sentir — e por quê?* | **Folha de Conceito** (1 página): sensação central, conflito, cenário real e público | **Nenhum no início** (nasce no papel e na vivência humana); depois, só perguntas provocadoras |
| **2** | **Mundo, Regras & Contexto** | *Quais escolhas o jogador faz e como o mundo reage?* | **Documento Vivo de Contexto**: mapa/cenas, recursos, consequências, paleta, sons e estilo visual | Ajudar a testar furos de lógica, organizar diálogos e validar consistência das regras |
| **3** | **Desenvolvimento & Forja** | *Como transformar a ideia em algo jogável, leve e vivo?* | **Jogo funcional em camadas** (Dados → Física/Regras → Arte/Luz → Áudio) + testes reais | Copiloto de código, explicação de erros, refatoração e criação de ferramentas sob auditoria humana |
| **4** | **Polimento & Apresentação** | *Como entregar o jogo para o mundo entender e jogar sem ajuda?* | **Link jogável + Página de Apresentação** (capa, título, controles claros, créditos e fala de mostra) | Revisão de clareza, checklist de publicação e acessibilidade |

---

## Etapa 1 — Conceito & Urgência (Antes de abrir o computador)

O erro mais comum de iniciantes (e de quem usa IA sem direção) é começar escrevendo código ou pedindo "crie um jogo". No GameLab, a criação começa fora da tela:

1. **A Faísca (Urgência Humana):** escolher um conflito, mistério, medo ou desejo real — ligado à vida ou ao território (Itapoá, a baía, a cidade, o futuro, a noite, o mar).
2. **A Frase-Âncora (1 linha):** *"Neste jogo, você é [quem], em [onde], tentando [objetivo], enquanto [tensão/obstáculo], e precisa decidir [dilema]."*
3. **O Corte Honesto:** definir o que **NÃO** entra na primeira versão, para garantir um jogo inteiro de 3 a 8 minutos em vez de um sonho inacabado.

---

## Etapa 2 — Mundo, Regras & Engenharia de Contexto

Aqui o conceito vira **arquitetura clara** — tanto para o jovem entender o próprio jogo quanto para comandar Agentes de IA com precisão:

1. **O Loop de Decisão:** o que o jogador faz a cada 10 segundos (explorar, observar, decidir, arriscar) e qual recurso está em jogo (tempo, luz, fôlego, confiança, silêncio).
2. **Atmosfera (Luz, Som e Ritmo):** definir 3 cores dominantes, o clima sonoro (vento, água, passos, silêncio) e a virada de clima no meio da experiência.
3. **Documento Vivo de Contexto:** um único ficheiro curto (`.md`) contendo a verdade do jogo (regras, tom, personagens, o que é proibido). É esse documento que impede o Agente de IA de descaracterizar o jogo e devolvê-lo como "plástico".

---

## Etapa 3 — Desenvolvimento & Forja (Mão na massa em fatias)

Construir um jogo inteiro de uma vez trava qualquer pessoa. Desenvolvemos em **4 fatias testáveis**:

1. **Fatia 1 — Movimento e Sensação:** o personagem/canoa se move bem? Dá prazer controlar no teclado e no celular?
2. **Fatia 2 — Conflito e Escolha:** o risco, o recurso e as consequências funcionam de verdade?
3. **Fatia 3 — Atmosfera e Identidade:** entrada de arte intencional (sprites, luz, sombra, partículas) e áudio que cria presença.
4. **Fatia 4 — Ciclo Inteiro:** começo que situa sem textão, virada no meio, final marcante e possibilidade de recomeçar.

**Regra de auditoria:** o criador joga, testa com outra pessoa olhando em silêncio e anota onde ela travou ou bocejou — **nunca** aceita a primeira versão que a IA cospe.

---

## Etapa 4 — Polimento & Apresentação (Mostrar ao Mundo)

Um jogo só nasce de verdade quando outra pessoa joga. Ensinar a apresentar faz parte do ofício:

1. **Página de Apresentação:** título forte, 1 imagem de capa com identidade, descrição em 3 linhas, controles óbvios e créditos de autoria.
2. **Teste de Desconhecido:** entregar o celular para alguém que nunca ouviu falar do jogo. Se precisar explicar falando, a interface ainda precisa melhorar.
3. **A Fala do Criador (Mostra Pública):** o jovem aprende a apresentar sua obra em 2 minutos:
   - *De qual urgência esse jogo nasceu?*
   - *Qual escolha difícil o jogador enfrenta?*
   - *O que foi mais difícil construir — e o que eu fiz vs. onde usei a IA?*

---

## Como Vamos Aplicar Isso Agora no Nosso Jogo 01 e no Site

1. **Aplicar a Etapa 1 de verdade (você + eu):** reescrever o conceito do nosso Jogo 01 partindo de uma **Frase-Âncora e Urgência Humanas suas** (não da versão plástica de desviar de troncos).
2. **Transformar o Site em Laboratório Aberto:** além de jogar o jogo, o visitante do site vê **as 4 etapas documentadas** (*Como este jogo nasceu: Conceito → Contexto → Código → Apresentação*). Assim, o próprio site já **ensina a criar** antes mesmo de a primeira turma começar.
