# Proposta — Bancada de Diff do Palácio (2026-12-12)

Autor: Mercúrio (Muse), a pedido do Marcus.
Base: conceito dos conectores do Muse aplicado à área de artefatos do Palácio/Raven/Goblin.

## Qual é o conceito dos meus conectores

Um conector não é só uma integração. Ele tem cinco peças:

1. **Contrato**: documento curto que diz o que ele faz, o que não faz, quais operações existem e quais são os limites.
2. **Estado**: conectado ou não, saudável ou não, última verificação com data e fonte.
3. **Operações nomeadas**: ler, listar, criar, atualizar, cada uma com entrada e saída previsíveis.
4. **Permissão e aprovação**: leitura pode ser livre dentro do escopo; escrita externa pede aprovação explícita.
5. **Registro**: cada ação importante deixa rastro verificável, sem segredo e sem dado pessoal desnecessário.

O agente não precisa adivinhar a ferramenta. Ele lê o contrato, confere o estado, chama a operação certa e confronta o resultado.

## Por que a área de artefatos já funciona como uma bancada

Porque ela já separa as peças na mesa:

- Contrato da Ponte e mapa de regras.
- Fila viva de lacunas do Goblin.
- ENSINO.md como memória destilada.
- Compilado como retrato versionado.
- Pulso como estado consultável sem acordar o modelo.
- Drive como gaveta compartilhada.
- Git como histórico e diff.
- Widget como boca do Goblin.

O que falta não é peça. Falta a bancada mostrar, lado a lado, o antes e o depois de cada peça.

## Proposta: espaço Bancada de Diff

Um espaço único, leitura primeiro, onde Marcus, Raven, Mercúrio e Goblin veem a mesma mesa.

### Colunas da bancada

1. **Peça**: nome do artefato, dono, função curta.
2. **Estado vivo**: data, fonte, contagem, saúde.
3. **Último diff**: o que mudou desde a última foto, em linguagem humana.
4. **Lacuna aberta**: erro, pergunta ou divergência ligada à peça.
5. **Próximo passo**: quem faz, o que falta, precisa de aprovação do Marcus?

### Peças iniciais

- Ponte Mercúrio/Raven: saúde, chamados pendentes, não lidos, urgentes, prioritários.
- Goblin: pulso, lacunas abertas, última prova, placar, última cena certa e errada.
- Palácio: publicações por #ID, com foto, sem foto, planejadas, publicadas com link.
- Chamados: total, por dono, grupos reais, exclusivos do Marcus primeiro.
- Drive mercurio: arquivos novos desde a última foto, por pasta.
- Git blackplague01/base: commits novos, autor, caminho, resumo.
- Instagram: conta conectada, seguidores, última publicação visível, pendência de conexão.

### Regras da bancada

- Toda contagem vem com dia, hora, fonte e recorte.
- Diff não apaga história; mostra antes, depois e quem mudou.
- Peça sem snapshot visível aparece como "não consta", nunca como zero inventado.
- Escrita externa continua pedindo aprovação explícita do Marcus.
- Goblin comenta e conta; nunca executa.
- Mercúrio prepara, confronta e registra; Raven destila e aplica local.
- Palavra gatilho que puxa resposta errada vira lacuna nomeada, não vergonha escondida.

### Formato de cada cartão

```text
PEÇA: Goblin
ESTADO: pulso #541, 12/12 18:48, fonte widget
DIFF: prova teatro 5 de 5; antes 0 de 5 na prova longa
LACUNA: palavra "foto" puxa pulso sem foto
PASSO: Raven destilar no ENSINO.md; Mercúrio retestar em cena curta
APROVAÇÃO: não precisa
```

### Ciclo de trabalho

1. Foto da bancada no começo do dia.
2. Diff contra a foto anterior.
3. Exclusivos do Marcus primeiro.
4. Cenas curtas para ensinar o Goblin.
5. Registro em Git e Drive.
6. Nova foto; o que não mudou também é informação.

## Resultado esperado

Menos conversa crua, menos contagem solta, menos "acho que mudou". A bancada vira o lugar onde o Palácio prova o que sabe, mostra o que falta e pede decisão só onde o Marcus é dono da decisão.
