# Game Design Document (GDD) v2.0: *A Caixa de Fósforos de Zos* (Título Provisório)

**Linha de Pesquisa (Mestrado em Artes):** Inteligência Artificial, Jogos Experimentais e Poética de Austin Osman Spare (sigilos, escrita assêmica, automatismo e espaço latente).  
**Estratégia Técnica:** Prototipagem enxuta ("caixa de fósforos") em **HTML5 + JavaScript puro**, com arquitetura modular pronta para acoplar geração visual/latente por IA em etapas posteriores.  
**Unidade de Design:** Um **ciclo único completo** (do *input* ao esquecimento procedural) antes de expandir mundos ou sistemas.

---

## 1. Visão Geral, Premissa e Problema de Pesquisa

### 1.1 Premissa
*A Caixa de Fósforos de Zos* é um jogo experimental de ciclo efêmero que traduz o percurso de criação, imersão/gnose e esquecimento de um sigilo (Austin Osman Spare) em uma experiência jogável. O jogador insere um *input* (enunciado e/ou gesto) que abandona sua literalidade e transforma o espaço habitável que se segue. O jogador percorre e habita esse espaço com câmera e personagem até atingir um limiar de **gnose** (saturação e convergência); ao avançar, ocorre o **esquecimento procedural** — o espaço anterior se dissolve e deixa de existir na cena ativa.

### 1.2 Recorte e Objetivos
* **Formato:** Jogo experimental / *Art Game* / Ambiente procedural efêmero (Web — HTML/JS).
* **Público-Alvo:** Banca de mestrado, pesquisadores de arte, tecnologia e jogos, e jogadores interessados em experiências poéticas, opacas e não convencionais.
* **Pergunta de Design / Pesquisa:** Como traduzir as etapas de condensação sígnica, habitação/foco, gnose e esquecimento de Austin Osman Spare em mecânicas de jogo e sistemas procedurais mediados por IA, mantendo a efemeridade do rastro e a opacidade entre o *input* e o espaço gerado?

---

## 2. Pré-Elaboração Conceitual: As 4 Etapas de Spare no Jogo

O jogo não trata o sigilo como um desenho estático ou misticismo literal, mas como um **processo de transformação de estado** estruturado em quatro etapas sequenciais dentro de cada ciclo:

| Etapa | Poética de Spare | Tradução como Mecânica de Jogo | Estado do Sistema |
| :--- | :--- | :--- | :--- |
| **1. Condensação** | Formulação do desejo, corte de repetições e síntese em glifo assêmico sem leitura literal imediata. | O *input* (texto/gesto) é processado nos bastidores e **transforma o ambiente que se segue** (morfologia, densidade, fluxo, curvatura, ritmo). | *Input* absorvido; literalidade descartada. |
| **2. Habitação / Imersão** | Fixação e deslocamento do modo habitual de percepção dentro do signo/estado. | O jogador assume um **personagem** com **câmera** e vivencia o espaço transformado — caminhando, aproximando-se, sustentando contato ou contornando fluxos. | Estado em curso; exploração e reatividade. |
| **3. Gnose** | Ponto de saturação/intensidade onde o controle discursivo cede lugar à convergência do estado. | **Limiar de saturação/convergência:** a interação contínua ou o atravessamento de núcleos adensa o campo até um pico que conclui aquele estado. | Saturação atingida; limiar de passagem aberto. |
| **4. Esquecimento Procedural** | Esquecer conscientemente o sigilo e a intenção literal após a ativação para não prender o foco ao passado. | **Apagamento/descarte sistêmico:** ao avançar para o próximo ciclo, o ambiente percorrido se dissolve e **deixa de existir** na cena ativa. | Dissolução completa; rastro descartado. |

---

## 3. Loop Principal do Jogo (Ciclo Único)

Cada partida/volta do protótipo segue um arco fechado e repetível de quatro momentos:

```text
[0. Limiar de Entrada]
   └─> Jogador fornece enunciado (texto) e/ou gesto rápido
          │
          ▼
[1. Condensação & Transformação do Ambiente]
   └─> Texto/gesto perde literalidade; extração de parâmetros
   └─> Ambiente seguinte é moldado (geometria, fluxo, nodos, assêmia)
          │
          ▼
[2. Habitação (Personagem + Câmera + Imersão)]
   └─> Jogador navega e interage no espaço transformado
          │
          ▼
[3. Gnose (Saturação / Convergência)]
   └─> Aproximação, sustento ou percurso eleva a coerência do campo
   └─> Limiar atingido: o estado se completa e a passagem se abre
          │
          ▼
[4. Esquecimento Procedural ("Deixar de Existir")]
   └─> Jogador avança; espaço anterior dissolve-se e é removido da cena
   └─> Retorno ao Limiar para um novo ciclo (sem inventário literal)
```

---

## 4. Mecânicas, Câmera, Personagem e Controles

### 4.1 Entrada e Transformação (O Limiar)
* **Ação do Jogador:** Escrever uma frase/impulso curto e/ou desenhar um traço livre, disparando o ciclo ("riscar o fósforo").
* **Regra de Não-Literalidade:** A palavra digitada não aparece escrita como legenda no mundo. O sistema extrai propriedades formais e estatísticas (ex.: extensão, repetições, proporção de vogais/consoantes, entropia, curvatura/velocidade do gesto) para configurar o ambiente seguinte.
* **Recurso de Fósforos / Tentativas (Opcional no MVP):** Um número finito de ciclos por sessão (ex.: 5 fósforos) reforça o caráter econômico e ritual do gesto sem criar "game over" punitivo.

### 4.2 Personagem, Câmera e Habitação do Estado
* **Personagem / Presença:** Um ponto de presença, entidade mínima ou avatar leve (ex.: núcleo de luz/tinta ou corpo geométrico reativo) que se desloca pelo espaço e interage com fluxos e nodos.
* **Câmera:** Câmera em acompanhamento suave (2D expandido, visão superior/isométrica ou espaço contínuo em `<canvas>`), com leve inércia e micro-resposta ao movimento/saturação, priorizando a sensação de *estar dentro* de um campo vivo em vez de observar uma tela estática.
* **Controles (Web):**
  * **Teclado:** `WASD` ou setas para deslocamento do personagem/presença.
  * **Ponteiro / Toque:** Mover para sondar/guiar, clicar/segurar para sustentar interação ou pulsar sobre o campo.

### 4.3 Mecânica de Gnose (Saturação e Virada)
* **Princípio de Design:** A gnose é desenhada como uma **curva de convergência e saturação** dentro do ciclo.
* **Funcionamento:**
  1. Ao entrar no espaço transformado, o campo apresenta deriva, fragmentação ou dispersão coerente com o *input*.
  2. Conforme o jogador se move, aproxima-se de nodos/estruturas ou **sustenta** uma interação/ritmo no espaço, um nível interno de **Convergência / Saturação** sobe gradualmente.
  3. Perturbações bruscas ou repetição mecânica sem adaptação podem oscilar ou desacelerar levemente a subida, tornando a gnose um estado vivido e não apenas um botão automático.
  4. Ao alcançar **100% de saturação (Gnose)**, o ambiente entra em estado de convergência/limiar (ex.: alinhamento de linhas, luminosidade/pulso estabilizado e liberação da passagem adiante).

### 4.4 Mecânica de Esquecimento Procedural ("Deixar de Existir")
* **Princípio de Design:** Nada do espaço vivido fica congelado como cenário permanente após a conclusão do ciclo.
* **Funcionamento:**
  1. Assim que o jogador aciona a passagem após a gnose, inicia-se a **dissolução procedural** do espaço anterior.
  2. Elementos, partículas, nodos e estruturas do ciclo encerrado perdem coerência/opacidade, fragmentam-se e são **limpos/descartados** da estrutura ativa da cena.
  3. O jogador não pode voltar ao espaço anterior nem consultar um histórico literal do que escreveu dentro da experiência jogável — o rastro literal é esquecido para que o próximo ciclo nasça desimpedido.

---

## 5. Direção de Arte, Escrita Assêmica e Papel da IA

### 5.1 Estética e Escrita Assêmica
* **Paleta e Atmosfera:** Fundo escuro próximo ao nanquim/carvão, traços finos, contrastes contidos e acentos quentes (cobre/brasa) que marcam tensão, saturação e transição.
* **Escrita Assêmica:** Traços e glifos que evocam caligrafia, notação ou diagramas sem significado semântico fechado — cada jogador interpreta ou sente a forma a partir da própria experiência.
* **Reatividade ("Presença do Sistema"):** O ambiente responde ao ritmo e à persistência do jogador, criando a percepção de um sistema reativo/coautor sem atribuir consciência real ao código.

### 5.2 Integração Escalonada com Inteligência Artificial
* **Camada 1 — Protótipo "Caixa de Fósforos" (HTML/JS puro):** Regras determinísticas, campos vetoriais, curvas procedurais e partículas em `<canvas>` para validar o **ciclo completo** (condensação → habitação → gnose → esquecimento procedural) com velocidade, leveza e zero dependência de infraestrutura pesada.
* **Camada 2 — Expansão no Mestrado (IA Generativa / Espaço Latente):** Utilizar os glifos assêmicos, mapas de fluxo ou estados gerados pelo protótipo como condicionamento visual/estrutural (ex.: *ControlNet*, *Image-to-Image* ou interpolação em espaço latente) para enriquecer superfícies, texturas ou cenas híbridas, preservando a mesma regra de **gnose** e **esquecimento procedural**.

---

## 6. Roadmap de Prototipagem, Riscos e Observação Acadêmica

### 6.1 Fases de Construção
1. **v2.0 (Conceito Consolidado — Este GDD):** Definição das 4 etapas de Spare no ciclo de jogo, câmera/personagem, gnose e esquecimento procedural.
2. **Protótipo de Ciclo Único em HTML/JS:** Implementar *Input* → Transformação do espaço → Personagem + Câmera → Barra/estado implícito de Gnose → Dissolução/Esquecimento ao avançar.
3. **Teste de Jogabilidade e Observação:** Aplicar com participantes/colegas e registrar percepções sobre opacidade, habitação, saturação e apagamento.
4. **Acoplamento de IA (Opcional / Etapa Seguinte):** Conectar saídas visuais/vetoriais a modelos generativos sem inflar o escopo inicial.

### 6.2 Riscos e Mitigações
* **Escopo inflado:** *Risco:* Tentar criar um mundo aberto ou engine 3D complexa logo de cara. *Mitigação:* Garantir primeiro um **ciclo único** sólido em HTML/JS.
* **Experiência excessivamente passiva:** *Risco:* O jogador apenas olhar a tela sem sentir agência. *Mitigação:* Dar controle direto de movimento/sondagem ao personagem/câmera e exigir ação/sustento para atingir a gnose.
* **Misticismo vs. Rigor Acadêmico:** *Risco:* Usar *gnose* e *esquecimento* de forma vaga na banca. *Mitigação:* Definir operacionalmente cada termo como mecânica de jogo (saturação/convergência e descarte/efemeridade procedural).

### 6.3 Roteiro de Observação para a Pesquisa de Mestrado
* O jogador compreende intuitivamente como avançar até a gnose sem tutoriais longos?
* Como a presença de personagem + câmera muda a relação com o espaço em comparação a apenas ver um sigilo na tela?
* O que o jogador sente quando o ambiente anterior se dissolve e "deixa de existir" ao avançar?

---

## 7. Histórico de Versões
* **v1.0:** Estrutura inicial de GDD com visão geral, loop básico, mecânicas preliminares, direção de arte assêmica, papel da IA e escopo MVP.
* **v2.0:** Incorporação formal das 4 etapas de Austin Osman Spare traduzidas em mecânicas de jogo, explicitação da dinâmica *input → transformação do espaço*, especificação de **personagem, câmera e habitação**, detalhamento da **gnose** como convergência/saturação e do **esquecimento procedural** como dissolução e descarte ao avançar.