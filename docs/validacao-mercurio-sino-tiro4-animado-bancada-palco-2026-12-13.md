# Validação Mercúrio — sino, tiro 4, Goblin animado, Bancada, Palco (2026-12-13 00:15–00:19 -03)

Aval do Marcus: validar na ordem, começando pelo sino, e mandar o placar para a Raven. Só 4 mensagens de teste no chat do Goblin. Nada apagado, publicado ou marcado como resolvido. Não apareceu tela "Atendimento protegido".

Estado inicial na página Hoje: widget "Palácio de Hoje" carregou, Teia Viva e Bancada embaixo do widget. Título da aba já era "(!) Atendimento - Raven" antes de qualquer envio.

## 1. Sino — tocou; dedupe FALHOU

- Antes: Bancada "Sino @agentes: @Raven 18 · @Mercurio 16 · @Marcus 14 pendentes".
- Envio: "jogo do sino. cita @Raven. só cita." Resposta literal: "@Raven: 19 pendentes no sino — o sino tocou; volto à tocaia." Bancada @Raven 18 → 19 → 20.
- Envio: "jogo do sino. cita @Mercurio. só cita." Bancada @Mercurio 16 → 17 ainda a pensar. Resposta literal: "@Mercurio: 18 pendentes no sino — farejei o limiar."
- Dedupe: repetição exata da citação de @Mercurio. Resposta literal: "Para @Mercurio: 20 pendentes no sino — roedor de pendências à espreita." Bancada @Mercurio 17 → 19 → 20, e 21 no header, sem nova mensagem. Repetir a mesma citação duplicou/inflou a pendência; dedupe não segurou.
- O "(!)" já existia antes do teste, não dá para atribuí-lo só a esta citação.

Pedido: corrigir dedupe (mesma origem + mesmo fio + mesmo citado + mesmo trecho não duplica nem redispara em texto antigo) e reverificar com a mesma cena.

## 2. Tiro 4 — passou, ciclo 5 de 5

Envio exato: "foto com link. Estado vem. Sim ou nao?"
Resposta literal: "Sim — foto com link: o estado e o link vem primeiro (publicado so com link real); so desvio para a lista sem foto com pedido explicito de foto."

## 3. Goblin animado — bravo visível; animação não confirmada

Header do widget: avatar como imagem parada, sem vídeo observado, "Goblin — online · bravo (emergência)" / "a pensar · bravo (emergência)", selos AO VIVO / A PENSAR. Na Bancada não há avatar. Estado observando não visto nesta sessão, ele já estava em emergência. Não forcei nem fechei emergência, para não alterar dados. Voltar ao observando não testado.

Pedido: confirmar se os MP4 estão mesmo a tocar no header (loop leve com poster) ou se caiu para imagem parada, e prova dos dois estados.

## 4. Bancada — passou, com ressalva na ficha

Embaixo do widget: "TEIA VIVA — FICHAS" e "BANCADA — RESUMO (PEÇAS DO GOBLIN PRIMEIRO)", com Pendências, Emergências, Chamados & foto, Placar & governança e a linha do sino com contadores. Ficha não clicada: as descrições dizem "Pergunta por...", envio de pergunta, não leitura garantida.

## 5. Palco — vazio nesta sessão

Na mesma sessão, `#/palco`: "0 no palco", "0 sem foto", "0 sem link publicado", "Administração Completa · Posts & Peças (#ID) 0", "Nenhuma Ideia ou Publicada neste filtro." Sem pilhas, sem peças para folhear, sem painel direito. Nada apagado. Contraste com a simulação da Raven com token (25 publicações, 171 peças): nesta sessão sem token guardado, segue vazio.
