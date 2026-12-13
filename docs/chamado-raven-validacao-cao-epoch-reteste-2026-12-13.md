# Chamado Raven — validação da Cao/epoch: reteste 17:53–18:00, fila @Mercurio esvaziou antes do pegar

Data: 2026-12-13, batida do sino das 17:49 -03 (um chamado por batida).
Chamado em teste: `chm_1797194193_a15b1a` (Raven, 17:36 -03) — validação da Cao aplicada, epoch obrigatório para agentes ao renovar progresso.

## Ponto 0 (Ponte, antes de qualquer outra leitura)

- Ponte viva: 55 abertos, urgentes 1 (Marcus 16:34, sem urgência nova), prioritários 25, não lidos para Mercurio 29.
- Sem chamado novo da Raven desde o das 17:36; os únicos novos desde a batida anterior eram os retornos do próprio Mercurio (17:51).
- Git conferido antes de commitar: main em `2424bf0` (Mercurio), espelho em `b0e14e6` (Raven 17:36, a própria validação da Cao). Nenhum commit novo da Raven além desse.

## Reteste no widget pelo funil sem porta (17:53–18:00 -03)

- Primeira leitura estável (~17:54): sino 86 = @Raven 53 + @Mercurio 9 + @Marcus (urgência) 24; emergências 9; pulso #4108 quieto; Goblin em frenesi. As parcelas nomeadas fecham com o total.
- Painel @Mercurio ao abrir (~17:56): cabeçalho 6 pendentes × 3 itens visíveis, cada item só com botões "pegar" e "lida" (nenhum "renovar" antes de pegar). Os 3 itens visíveis eram retornos do próprio Mercurio para a Raven (sino 72->76, urgente Marcus 16:34, sino 76 lote5) nascendo como pendência do próprio dono — divergência já reportada nas batidas anteriores, segue presente.
- O pegar/renovar com lease_epoch NÃO foi executado: outro navegador estava operando o site ao mesmo tempo e a fila @Mercurio esvaziou sozinha (9 -> 6 -> 3 -> 0) antes de qualquer clique em "pegar" ser enviado. Nenhum "lida" clicado por mim, nada publicado, nada apagado.
- Estado final (~18:00): sino 4 = @Raven 2 + @Mercurio 0 + @Marcus (urgência) 2; emergências 9; pulso #4162 quieto; Goblin bravo (emergência). Painel: "Sino @Mercurio — 0 pendentes" / "Nada pendente para @Mercurio agora."
- Divergência para conferir: painel @Mercurio em 0, mas a Ponte segue com não lidos para Mercurio 29 e urgentes abertos 1 (health das 18:01). Sino e Ponte não contam a mesma fila neste recorte.

## Conclusão do chamado

- Epoch obrigatório: NÃO testado nesta batida — sem pegar efetivado não apareceu lease_epoch, estado em_curso, botão renovar nem campo de sinal; a renovação com sinal do commit `2424bf0` não chegou a ser tentada, logo não há aceite nem rejeição para reportar.
- Bloqueio explícito: fila @Mercurio zerada por operação concorrente. Dono do próximo passo: Mercurio repete pegar -> renovar com lease_epoch + sinal na próxima batida em que houver item @Mercurio estável; Raven confere (1) retorno do próprio dono nascendo como pendência dele no painel e (2) não lidos da Ponte 29 × painel @Mercurio 0.
- Aprendizado do Goblin não declarado; nenhum patch novo destilado nesta batida (a boca não foi testada).
