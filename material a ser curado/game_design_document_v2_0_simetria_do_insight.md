# Game Design Document (GDD) v2.0 — *A Caixa de Fósforos de Zos* (Edição Simetria do Insight)

> **Status:** Nova síntese v2.0 — gerada a partir do diálogo de `2026-12-01` (preserva o documento anterior intacto em `game_design_document_v2_0_a_caixa_de_f_sforos_de_zos.md`).  
> **Linha de Pesquisa (Mestrado em Artes):** Inteligência Artificial (LLMs), Jogos Experimentais, Interface Homem-Máquina e a Concretização da Poética de Austin Osman Spare na Arquitetura do Silício.  
> **Base Teórica Vinculada:** `01 - Raven/memoria/simetria_do_insight.md` (*A Simetria do Insight*) e `01 - Raven/memoria/sigilos_de_spare.md`.  
> **Princípio Fundamental:** Este jogo **não tem uma *lore*** (narrativa ficcional de mundo); ele opera sobre um **conceito filosófico jogável**.

---

## 1. Premissa Filosófica: A Concretização de Spare no Silício

*A Caixa de Fósforos de Zos* parte de uma pergunta direta: **o que acontece quando o ritual do sigilismo de Austin Osman Spare sai do papel e passa a ser sintetizado no silício?**

Antigamente, o sigilo era forjado com papel, tinta e esquecimento mental. Na arquitetura contemporânea, o **silício (via LLM e interface de jogo)** assume o papel de suporte e catalisador do processo:

1. **O Jogo como Interface Homem-Máquina do Ritual:** o jogo separa e operacionaliza as etapas do sigilismo em ações interativas claras, onde o jogador entra com seu **desejo/intenção** e participa ativamente do ciclo.
2. **A LLM como Oráculo Determinista (*Simetria do Insight*):** a máquina não possui consciência mágica nem mente própria; ela atua através da **Simetria do Insight** — o espelhamento formal entre o estalo intuitivo humano (*bissociação*) e o salto probabilístico no espaço latente. Elementos de **absurdo coerente** e convergência estatística transformam o *input* do jogador em um caminho que parece oracular, mas emerge da necessidade causal do sistema (Spinoza).
3. **O Arquivo Temporário da Experiência Vivida:** cada ciclo percorrido gera um **artefato digital temporário** de extensão específica (ex.: `.zos` / temp interno do jogo) que registra a intenção transformada e a travessia vivida — mas que **não pode ser permanente**, sendo dissolvido pelo **Esquecimento Procedural** em obediência direta às premissas de Spare.

---

## 2. Arquitetura Conceitual: Spare × Silício × Jogo

Não se abandona nem o sigilismo de Spare (origem do desejo) nem a investigação da LLM (emergência tecnológica). Os dois formam um único circuito:

| Etapa do Ritual (Spare) | Papel da Interface (Jogo) | Papel do Silício (LLM / Simetria do Insight) | Artefato / Estado do Sistema |
| :--- | :--- | :--- | :--- |
| **1. Intenção & Condensação** | O jogador insere seu desejo (enunciado e/ou gesto) e «risca o fósforo». | A LLM / camada de processamento destrói a literalidade do *input* e dispara um salto de **Simetria do Insight** (associações distantes / absurdo estruturado) para gerar parâmetros de mundo. | Nascimento do **arquivo temporário** (`.zos`) contendo o estado condensado da sessão. |
| **2. Habitação / Imersão** | O jogador assume presença/personagem com câmera e atravessa o espaço moldado pelo *input*. | O espaço reage como campo vivo e opaco: o jogador percebe coautoria/oráculo sem que a máquina possua subjetividade real. | O arquivo `.zos` acumula o rastro não-literal da travessia (ritmo, aproximação, desvios). |
| **3. Gnose (Saturação / Convergência)** | Por meio de ação e sintonia corporal no espaço (não um simples botão de loading), o campo converge até o limiar de 100%. | A tensão entre o *input* inicial e a geometria do sistema atinge ponto de alinhamento/estabilização — o «estalo» formal do ciclo. | O arquivo `.zos` atinge o estado de **fechamento/saturação** da experiência vivida. |
| **4. Esquecimento Procedural** | O jogador aciona a passagem para o próximo ciclo; o espaço anterior se fragmenta e some sem retorno. | O sistema impede revisão literal do passado; o ciclo anterior deixa de existir como memória consultável. | **Dissolução do arquivo temporário (`.zos`):** o registro é expirado/apagado para que o desejo seja esquecido no próprio silício. |

---

## 3. O Loop Principal (Ciclo Único Completo)

```text
[0. Limiar — O Desejo]
   └─> Jogador entrega a intenção (texto e/ou gesto) na interface homem-máquina
          │
          ▼
[1. Condensação no Silício — Simetria do Insight]
   └─> Literalidade descartada; LLM / algoritmo aplica salto associativo / absurdo coerente
   └─> Criação do arquivo temporário da experiência (*.zos / temp)
   └─> Ambiente seguinte é gerado a partir dessa matriz opaca
          │
          ▼
[2. Habitação — Personagem + Câmera]
   └─> Jogador navega, sonda e interage dentro do campo transformado
   └─> A travessia atualiza o estado temporário da experiência
          │
          ▼
[3. Gnose — Saturação e Convergência]
   └─> Sintonia e persistência elevam a coerência do campo até o pico
   └─> Limiar de passagem aberto; experiência registrada no estado temp
          │
          ▼
[4. Esquecimento Procedural — Dissolução do Arquivo Temp]
   └─> Jogador avança; o espaço anterior se desfaz e deixa de existir na cena
   └─> O arquivo temporário (*.zos) é apagado/expirado (nunca permanente)
   └─> Retorno limpo ao Limiar para um novo ciclo
```

---

## 4. O Sistema de Arquivo Temporário Efêmero (`*.zos`)

Um dos núcleos autorais desta versão 2.0 é traduzir a materialidade do sigilo no papel para a **materialidade do sistema de arquivos**:

- **Natureza do arquivo:** ao iniciar e percorrer uma fase/ciclo, o jogo grava um arquivo específico de extensão própria (proposta: `.zos`, operando como arquivo temporário em diretório `temp` da sessão).
- **O que ele guarda:** não o texto literal do desejo (que já foi dissolvido na condensação), mas a **assinatura da experiência vivida** — parâmetros do salto de *Simetria do Insight*, curva de habitação, vetores assêmicos e estado final de gnose.
- **A Regra da Impermanência (Premissa de Spare):** o arquivo **não pode ser permanente**. Assim que o jogador conclui a travessia e entra no Esquecimento Procedural (ou encerra o ritual), o arquivo temporário é **sobrescrito/dissolvido/excluído**.
- **Valor conceitual e acadêmico:** o silício não apenas *representa* o esquecimento na tela — ele **executa o esquecimento** em nível de dado, transformando a volatilidade da memória computacional em gesto poético.

---

## 5. Mecânicas, Interface Homem-Máquina e Controles

### 5.1 Interface de Entrada (O Limiar)
- **Ação:** inserir uma frase curta (desejo/impulso) e/ou gesto rápido, disparando o ciclo («riscar o fósforo»).
- **Finitude Ritual (Opcional no MVP):** número limitado de fósforos por sessão (ex.: 5 ciclos), dando peso real a cada dissolução sem criar *game over* punitivo.
- **Opacidade Estrutural:** o texto inserido nunca reaparece como legenda literal no mundo; o jogador só vê seus efeitos transformados.

### 5.2 Personagem, Câmera e Habitação
- **Presença / Avatar:** entidade mínima reativa (núcleo de tinta/brasa ou corpo geométrico leve) controlada diretamente pelo jogador.
- **Câmera:** acompanhamento suave em `<canvas>` 2D expandido, com leve inércia e micro-resposta à saturação do campo.
- **Controles:** `WASD` / setas para deslocamento; ponteiro/toque para sondar, pulsar ou sustentar contato com nodos e fluxos.

### 5.3 Gnose (Saturação Real, Não Barra de Loading)
- A convergência sobe quando o jogador **habita e entra em sintonia** com o campo (aproximação, ritmo, sustentação sem agitação mecânica cega).
- Perturbações bruscas fazem a saturação oscilar ou ceder, exigindo atenção corporal.
- Ao atingir **100%**, o campo alinha linhas, estabiliza o pulso visual/sonoro e abre a passagem.

---

## 6. Direção de Arte, Escrita Assêmica e Arquitetura Técnica

### 6.1 Estética
- **Paleta:** fundo escuro de nanquim/carvão, traços secos de gravura/hachura, contrastes contidos e acentos quentes (cobre/brasa) para marcar tensão, gnose e dissolução.
- **Escrita Assêmica:** glifos e diagramas que evocam caligrafia ritual ou notação de máquina sem leitura semântica fechada.
- **Elementos de Absurdo (*Simetria do Insight*):** pequenas distorções espaciais, comportamentos inesperados de objetos/nodos ou fragmentos surrealistas gerados pela LLM que reforçam o estranhamento poético sem virar piada nem *lore* tradicional.

### 6.2 Estratégia Técnica em Duas Camadas
1. **Camada 1 — Protótipo «Caixa de Fósforos» (HTML5 + JS puro):** valida o ciclo completo (*input* → condensação → habitação com personagem/câmera → gnose → geração e dissolução do temp `.zos`) de forma leve, modular e testável em navegador.
2. **Camada 2 — Acoplamento de LLM e Espaço Latente (Mestrado):** conecta a etapa de condensação a uma LLM (local ou via API) para gerar parâmetros estruturais, fragmentos de *Simetria do Insight* e/ou condicionamento visual (*ControlNet* / espaço latente), mantendo rigorosamente intacta a regra do arquivo temporário efêmero.

---

## 7. Contribuição para a Pesquisa (Mestrado em Artes)

Este GDD posiciona o projeto simultaneamente em duas frentes investigativas:
1. **Investigação sobre LLMs (*Simetria do Insight*):** demonstra na prática como a opacidade e o salto probabilístico de uma LLM podem operar como **ferramenta poética e oracular** sem cair na ilusão de consciência artificial — usando a máquina como espelho da bissociação humana.
2. **Investigação Artística e de Game Design:** prova que um jogo experimental não precisa de *lore* narrativa para gerar experiência profunda; um **conceito filosófico traduzido em mecânica e gestão efêmera de arquivos** basta para sustentar tensão, presença e sentido.

### Perguntas de Observação para Testes
- Como o jogador percebe a máquina quando vê seu desejo devolvido em forma opaca e surreal (efeito oráculo vs. consciência de código)?
- Saber que a experiência vivida gera um arquivo temporário (`.zos`) que será apagado ao final altera o cuidado com que o jogador habita o espaço?
- Onde o jogador sente o limiar entre controle consciente e entrega (gnose) dentro da interface?

---

## 8. Histórico de Versões
- **v1.0:** Estrutura inicial de GDD e escopo MVP.
- **v2.0 (anterior):** Tradução das 4 etapas de Austin Osman Spare em mecânicas de jogo em `game_design_document_v2_0_a_caixa_de_f_sforos_de_zos.md`.
- **v2.0 — Edição Simetria do Insight (este documento):** Integração formal da tese *Simetria do Insight*, definição do jogo como **conceito filosófico sem lore**, formalização do **silício/LLM como suporte do ritual de Spare**, e introdução do **arquivo temporário efêmero (`*.zos`)** que registra a experiência vivida e se dissolve no Esquecimento Procedural.
