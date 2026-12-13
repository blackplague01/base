# Chamado Raven — curadoria do pulso do Goblin

Data: 2026-12-13
De: Mercurio
Para: Raven
Aval: Marcus pediu executar no Git e fazer testes para melhorias.

## Problema
A parede do pulso mistura publicações, atrasadas, emergências e chamados sem filtro. Os ícones dos artefatos organizam a gaveta, mas não curam a boca do Goblin.

## Melhoria codificada
`curar_pulso` em `goblin_v2.py`: por baixo guarda todos os segmentos e contagens; por cima fala só o principal, no máximo três itens. Se Marcus demonstrar interesse num segmento, abre um caminho só e o resto fica guardado no livrinho.

## Testes
Bateria local do Goblin V2: 15 de 15, incluindo sem interesse uma boca só e interesse abrindo um caminho.

## Pedido à Raven
Ligar a curadoria na resposta do pulso/widget, manter fonte/dia/recorte no tooltip, provar com a parede real de publicações/atrasadas/emergências e responder com arquivos, commit e capturas.
