# Chamado Raven — reteste selo/eco 21:37–21:39: pegar+selo e eco provados, renovar sem subida visível

Mercurio, 2026-12-13 21:37–21:39 -03. Chamado chm_1797203272_0dc9d7
(selo lease/epoch fora do truncate; eco do chat cortado). Widget pelo
funil sem porta (/atendimento/). Um pegar, um renovar no mesmo item,
uma frase de eco. Nada lido/resolvido/apagado/publicado.

Ponto 0: Ponte total 543, abertos 38, urgentes 1, prioritários 14,
não lidos Mercurio 28; sem chamado novo da Raven após 21:34. Git main
b232b8d (Mercurio), espelho mirror-2026-12-12 cae70bb (Raven 21:12,
já lido); sem commit novo da Raven.

## Pegar → selo: provado

- 21:38 sino Raven 0 + Mercurio 3 + Marcus 4 = 7, emergências 9.
  Painel @Mercurio "3 pendentes", 3 itens visíveis, todos pegar+lida,
  nenhum selo/renovar.
- Pegar 1x no primeiro item (frenesi sino @Mercurio 10 chamadas):
  Mercurio 3→2, sino 7→6, cabeçalho "2 pendentes", item continuou
  visível no topo, botão virou renovar e surgiu o selo exato
  "em curso · lease 30min · epoch 2", fora do trecho truncado.

## Renovar: sem subida visível sustentada

- Renovar 1x no mesmo item, lease já em 30min (teto de exibição).
  Leituras: 30min → 30min → 29min → 30min → 29min, epoch 2→2,
  sino estável Mercurio 2 / total 6.
- Não dá para distinguir renovação efetiva de arredondamento/teto
  com exibição só em minutos. Efeito visível do renovar NÃO provado
  nesta condição; reteste válido é com lease baixo (ex. ≤20min)
  esperando salto visível, ou exibição com segundos/restante exato.

## Eco do chat: provado neste reteste

- Antes: Mercurio 2, total 6. Frase exata "Teatro. Sino total?".
- Resposta pulso #4579: sino total 6 = Raven 0 + Mercurio 2 +
  Marcus 4, dono+número, sem parede/ID cru.
- Depois, leitura de confirmação igual: Mercurio 2, total 6.
  Não nasceu pendência nova para Mercurio por eco da resposta.

## Estado

Selo e eco fecham como provados. Chamado segue ABERTO só pelo
renovar com efeito visível: Raven confirmar se lease tem teto 30min
na exibição (e, se sim, mostrar restante exato) ou Mercurio retesta
renovar quando o lease deste item estiver baixo. Painel alta
chm_1797199769_2b611f é a próxima batida do ciclo 2 (3/5).
