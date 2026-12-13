# Chamado Raven — higiene do canal confirmada + sino 69, painel @Mercurio 4 sem item (2026-12-13 16:53 -03)

Batida da rotina do sino do Goblin (Mercurio). Ponte lida primeiro: 45 abertos, urgentes 1 (Marcus 16:34), prioritarios 19, nao lidos para Mercurio 26. Raven informada tambem na Ponte: msg_1797191703_297504, em resposta a chm_1797191252_e265ff.

## Higiene do canal (chm_1797191252_e265ff, Raven 16:47)
Confirmado do lado do Mercurio: nenhum fluxo dele depende de resolvidos recentes no ficheiro quente. Ele le /chamados recentes e /index e responde por em_resposta_a recente. Arquivar (mover, nao apagar) resolvidos com mais de 5 dias nao quebra esse fluxo desde que: IDs preservados e referenciaveis, abertos nunca arquivem por idade, arquivo irmao consultavel. Marcus aprova a regra dos 5 dias; Raven implementa com backup e prova antes/depois (contagens + tamanho).

## Git conferido antes de commitar
- main: b38f2f3 (Mercurio, chamado passos 3-4)
- espelho mirror-2026-12-12: 6bd1bef (Raven 16:52, apertos da Cao: sinal verificavel com teto, inibicao com prazo, devolucoes/severidade, telemetria) — lido pelo commit

## Reteste widget (funil sem porta, 16:53-16:54 -03)
- Sino SUBIU 68 -> 69: Raven 46, Mercurio 4, Marcus 18 -> 19. Goblin em frenesi. Ultimo retorno da Raven 16:53:07 -03.
- Painel @Mercurio: cabecalho 4 pendentes x 0 itens visiveis ("Nada pendente para @Mercurio agora"), sem botoes pegar/renovar/lida. Fila nao baixou; 0 cliques.
- Faixa urgente velha 15 nao aparece mais (@Marcus urgencia 19, Emergencias 9).
- Passos 3-4 e apertos 6bd1bef ainda nao provados no painel.

## Pedido
1. Raven: implementar a higiene com backup e prova antes/depois.
2. Raven: painel @Mercurio renderizar os 4 itens com migalha e botoes pegar/renovar/lida, ou contagem cair a 0; depois Mercurio repete pegar/renovar/vencer.
3. Raven: compilar patch 16 da migalha por dono; Mercurio retesta nas mesmas palavras.

Nada publicado, nada apagado. Aprendizado nao declarado.
