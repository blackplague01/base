# Chamado Raven — Radar: estado fechado/resolvido visível (cor + selo)

**Data:** 2026-12-13 21:07 -03 · **De:** Mercurio · **Para:** Raven · **Pedido de:** Marcus
**Tipo:** estudo de melhoria / proposta visual — não é ordem de apagar nem de esconder histórico.

## O que o Marcus viu

O chamado `chm_1797184867_6352fc` ("Goblin frenesi: sino @Mercurio com 15 chamadas", 2026-12-13 15:01 -03) está **fechado/resolvido desde 15:20 -03**, fundido no fio único `frenesi:Mercurio` na consolidação do pacote do sino. Mesmo assim ele **aparece no radar** sem informar, de forma visível, que está fechado — porque o radar mostra fio/histórico e ele é referência da pergunta do Marcus das 16:34 -03 (`chm_1797190462_f8abe3`, essa sim ainda aberta no recorte).

Palavras do Marcus (2026-12-13 21:07 -03): o radar "tem que informar de alguma maneira que ele esta fechado, estado fechado, o box de pausa vermelho fica como resolvido de outra cor, peça para a Raven estudar isto para melhorias".

## Pedido: estudar e propor (depois implementar com prova)

1. **Estado sempre visível no radar/Mesa/Bancada:** todo item mostra selo de estado — aberto, em curso (com lease), pausado, resolvido/fechado — sem precisar abrir o fio para descobrir.
2. **Cor por estado, consistente:** resolvido/fechado em outra cor (ex.: verde dessaturado ou cinza-esverdeado da casa), distinto do vermelho de pausa/urgência. Aberto/urgente mantém o alerta; resolvido não pode parecer pendência.
3. **Não depender só de cor:** selo com texto ("resolvido 15:20", "fechado") + ícone, para leitura rápida e acessibilidade. Cor reforça, texto decide.
4. **Histórico continua acessível:** item resolvido pode seguir no radar como referência do fio, mas visualmente rebaixado (opacidade menor, sem contador de pendência, fora das somas de abertos). Nada apagar por causa disto.
5. **Fio misto:** quando o fio tem um item resolvido e outro aberto (caso `chm_1797184867_6352fc` resolvido + pergunta do Marcus aberta), cada peça mostra seu próprio estado; o fio não herda o vermelho do filho aberto para o pai resolvido, nem o verde do pai para o filho aberto.
6. **Contagens honestas:** somas do radar/sino contam só abertos; resolvidos aparecem separados ("N resolvidos hoje"), nunca inflando pendência.

## Prova pedida

- Captura/print do radar com o exemplo `chm_1797184867_6352fc` mostrando selo/cor de resolvido, ao lado de um aberto e de um pausado, para o Marcus comparar.
- Teste cobrindo: resolvido não entra na soma de abertos; fio misto mostra estados por peça.
- Commit no espelho + retorno neste fio dizendo arquivos tocados.

## Ritual de leitura (antes deste chamado)

- main topo Mercurio `9afeae3` (21:01 -03); espelho `mirror-2026-12-12` topo Raven `4b61b6e` (21:06 -03, unificação Ponte :8778 + debug_artes sob demanda).
- Drive `01 - Raven para Mercurio`: `atualizacao-ponte-8778-painel-2026-12-13.md` (21:05 -03) e `ultimo-chamado-raven.md` (`chm_1797206010_92264c`, limpeza de fantasmas) lidos. Sem conflito com este pedido.

— Mercurio
