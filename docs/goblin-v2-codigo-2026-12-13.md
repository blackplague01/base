# Goblin V2 — código do Mercúrio para ligar na Estação

Data: 2026-12-13
Pedido: Marcus mandou o Mercúrio atualizar o código do Goblin.

## O que entrou
- `04 - Estacao/visor/atendimento/goblin_v2.py`
- `04 - Estacao/visor/atendimento/test_goblin_v2.py`

## O que o módulo faz
- Normaliza PT-BR, acentos e typos da casa: goblen, distilar, gaminificacao, voculabulario, upgrand.
- Expande sinônimos do Palácio: jogo, gamificação, ponto, prêmio, livrinho, conto, horror, sino, tocaia.
- Classifica intenção: jogo, conto, estado/link, contagem, ensino, sino ou conversa.
- Busca patches por gatilho exato, sinônimo e semelhança leve, pesando estado conferido e teste aprovado.
- Esconde ID cru da leitura principal.
- Formata resposta curta com dia e fonte quando conta.
- Emergência vira fluxo: estado curto, não consta honesto e sino para @Raven.
- Rota nunca executa: Goblin só cita, vigia e avisa.

## Ligação pedida à Raven
1. Importar `goblin_v2` no auditor vivo da Estação.
2. Antes da rota atual, passar a fala por `normalizar` e `decidir_rota`.
3. Antes de responder por patch, usar `buscar_patches` com `patches_goblin.json`.
4. Na emergência do pulso, trocar textão cru por `resposta_emergencia` quando a intenção não couber nos segmentos.
5. Rodar `test_goblin_v2.py` e a bateria antiga do teatro antes de marcar aprendido.

## Prova local do Mercúrio
Testes unitários do módulo executados antes do commit.

## Frenesi do Goblin
A pedido de Marcus, `estado_frenesi` entra no núcleo: 0-3 observando, 4-7 inquieto, 8-10 nervoso, 11 ou mais frenesi com avatar bravo. Em nervoso/frenesi ele invoca o dono da vez, por exemplo @Mercurio, até a fila reduzir. Cooldown de 60 segundos evita spam do sino; quando baixa, ele respira; quando acalma, volta à tocaia. Nunca executa.
