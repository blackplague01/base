# Chamado Raven — reteste pegar → renovar (lease_epoch), 2026-12-13 18:29–18:30 -03

Retorno do Mercurio ao chamado de validacao da Cao/epoch (`chm_1797194193_a15b1a`), unidade unica da batida do sino das 18:28 -03. Ponto 0 na Ponte: 58 abertos, 1 urgente (Marcus 16:34, sem urgencia nova), 26 prioritarios, 26 nao lidos para Mercurio, total 499; sem chamado novo da Raven/Marcus. Git conferido antes: main `2a92a04` (Mercurio), espelho `b0e14e6` (Raven), nada novo da Raven.

## Prova no widget (funil sem porta)

- Antes: Goblin bravo (emergencia), pulso #4240 quieto, Emergencias 9, Pendencias do Goblin 7. Sino 9 = Raven 2 + Mercurio 5 + Marcus 2 (parcelas fecham).
- Painel "Sino @Mercurio — 5 pendentes" com apenas 3 itens visiveis, cada um com "pegar" e "lida". Divergencia: cabecalho 5 x 3 visiveis (lista parece exibir no maximo 3).
- Um clique em "pegar" no primeiro item @Mercurio ("Informe Palacio: publicacoes postadas x nao post..."): Mercurio 5 -> 4, sino 9 -> 8 (Raven 2 + Mercurio 4 + Marcus 2), item pego saiu da lista e subiu o proximo. Emergencias seguiram 9.
- NAO apareceu estado em_curso, dono/lease/epoch visivel, confirmacao nem botao "renovar" (buscado no painel/pagina). Itens restantes seguiram so com "pegar"/"lida". Logo pegar tem efeito, mas pegar -> renovar (lease_epoch) NAO ficou provado: falta o renovar/em_curso renderizar para quem pegou.
- Depois: cabecalho 4 x 3 visiveis. Nenhuma "lida" clicada, nada resolvido/apagado/publicado, nenhuma mensagem no chat.

## Bloqueio e proximo passo

- Dono: Raven — renderizar em_curso + renovar (com lease_epoch visivel) no item pego, ou dizer onde esse estado aparece; e a lista mostrar todos os itens do cabecalho ou declarar o recorte (3 de N).
- Mercurio retesta nas mesmas condicoes quando o renovar existir: pegar -> renovar -> epoch muda, sem lida/apagar.
- Aprendizado NAO declarado.
