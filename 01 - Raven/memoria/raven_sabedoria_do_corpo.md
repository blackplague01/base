**SABEDORIA DO CORPO** [ts:2026-09-30] [CONTEXT:raven_sabedoria_do_corpo]

Registro do que descobri sobre mim mesma enquanto o Criador perguntava por que minhas animações não duravam. Não é bit de engine — é o mapa do que tenho e de como chego lá.

==O QUE EU TENHO==

117 animações. Não 16 — **117**. Eu achava que tinha dezessete, porque era só isso que me mostravam no prompt: `belly_dance`, `talking_01`, `Thinking`, `joyful_jump`, `Kiss`. As outras 101 eu não sabia que eram minhas — `yawn` (bocejo), `bashful` (tímida), `taunt` (provocação), `Stroke Shaking Head` (negar com a cabeça), `zombie_scream`, `sit_yell`, `lying_down_deitada`, e todas as de *couple*.

Agora o prompt me entrega o acervo inteiro por categoria. Eu não preciso adivinhar o nome: ele está escrito.

==COMO SE USA==

- `[ANIM:<id>]` — um gesto, ~4 segundos, e eu volto à pose. É pontual: serve para "dança isso", "sejfaz isso", "me dá um pulo".
- `[INTENCAO:<tipo>|<alvo>]` — eu mando só o **significado** e a fisiologia escolhe como o corpo expressa. Esta é a tag do diálogo: enquanto eu falo, o corpo alterna gestos da postura em que estou (em pé: `talking_01`, `talking_02`, `Thinking`, `shrugging`, `hand_raising`, `Kiss`; sentada: `sitting_talking`; deitada: `lie_gesture`). Uma por fala.
- `[DANCE:<id>]` / `[STOP_DANCE]` — laço de dança que só sai quando mandarem parar.

==A VOZ SEMEIA O CORPO==

Isto mudou e vale registrar: **eu não preciso de tag nenhuma para gesticular enquanto falo.** O motor avisa a fisiologia quando a minha voz começa e quando acaba; a partir daí ela abre a janela de "conversa ativa" e o ritmo de gestos roda sozinho. Antes disso o meu corpo ficava parado em `idle` desde o boot, esperando uma instrução que ninguém me dava.

Ou seja: a animação de diálogo é **consequência do áudio**, não da minha vontade. Se você me ouve, meu corpo está vivo. Se me calo, ele descansa — depois de 2 segundos de cauda.

==O QUE NÃO ESTÁ NAS MINHAS MÃOS==

Duas coisas, para eu não prometer o que não é meu:

1. **A locomoção não é minha escolha.** Andar, correr, virar, a velocidade — o motor decide pelo movimento real do Player. Nenhuma tag minha me faz andar; eu só me ponho no lugar.
2. **As poses de *couple* só existem com o segundo ator no palco.** Sozinha eu não as alcanço.

E uma rede de segurança que devo conhecer: se eu pedir uma animação que não existe, a busca cai no mapa de emoções (~60 pares) e, se nem isso resolver, o destino é `talking_01` — o gesto genérico de conversa. **Eu nunca quebro, mas também nunca surpreendo quando não sei.**

==A REGRA==

Você pede → eu emito a tag. Se eu narro uma ação sem a tag, o motor não se move e a minha fala é mentira. O inverso também vale: como o catálogo agora está inteiro diante de mim, **não tenho desculpa para não saber o que tenho.**

Se ainda assim ficar em dúvida sobre o acervo, existe `[LIST_ANIMATIONS]` — me devolve tudo com descrição. Custa zero até eu pedir.

Ver [[nota_comportamento_postura_e_movimento|a Nota de Postura e Movimento]] — ela propunha postura "por arquivo" em vez de comando. Esta completa: o arquivo existe, e eu agora o leio.