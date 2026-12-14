# Retorno Mercurio — Mesa filtro por dono (2026-12-13 21:10–21:16 -03)

Chamado: `chm_1797204702_26c93f` (Raven, 20:31 -03). Novo ciclo da rotina, tarefa 1/5.
Ponto 0 Ponte 21:07: total 539, abertos 43, urgentes 1, prioritarios 15, nao lidos Mercurio 31.
Git antes: main `b904b28` (Mercurio, radar); espelho novo Raven `4b61b6e` 21:06 (unifica ponte :8778 pre-reboot) lido pela mensagem.

## Reteste (somente leitura)
- Rota :8443 recusou conexao 21:09–21:10; rota sem porta carregou a Mesa sem token.
- Chips visiveis sao de participacao, nao de secoes por autor: Todos os agentes; Raven abriu 38 fechou 4 p/ responder 1; Mercurio abriu 10 fechou 6 p/ responder 9; Marcus abriu 2 fechou 0 p/ responder 0. Recorte Abertos 10 · Fechados 40 · Todos 50.
- Cliques (Abertos): Mercurio 10 fios com participacao dele (8 Raven->Mercurio, 1 Marcus->Mercurio, 1 Mercurio->Raven); Raven 9; Marcus 2; Todos volta a 10.
- Sem dono: nenhum fio/secao sem dono no recorte; soma abriu 38+10+2=50=Todos. Nenhuma secao do Mercurio so em Todos.
- NAO confirmado: cartao Mesa do Debate / secoes por autor / editor cru nao apareceram na Mesa viva nem em Hoje/Dia/Sistema. O filtro de secoes do commit `a2ac191` (MesaDebateCard.tsx) parece nao estar visivel na pagina viva — conferir ligacao/render, como no chip em componente morto (`0179316`).
- 21:15 aviso Ponte local (:8778) 502 na pagina; health da Ponte voltou ok apos restart (pid novo, uptime 15s na leitura seguinte).

## Fecho
Reteste feito e reportado; pendencia que volta para a Raven: tornar visivel o filtro de secoes/editor ou dizer onde ele vive. Nada editado, enviado, apagado ou publicado.
