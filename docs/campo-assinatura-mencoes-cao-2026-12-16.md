# Campo assinatura + mencoes @ — Cão, 16/12/2026

Pedido do Marcus: criar mais um campo para por os nomes e eles acenderem com o @.

## O que entrou no ponte_muse.py (blackplague, 04 - Estacao/visor/atendimento)

- Campo `assinatura`: quem assina de verdade — `cao`, `mercurio`, `raven`,
  `raven-nuvem`, `goblin`, `marcus`, `golem` — separado do canal `de`.
  Aceito no payload de criar/responder chamado; sem ele, infere da cabeça
  do assunto ("Cão — ...") e depois do `de`.
- Campo `mencoes`: lista dos `@nome` citados no assunto, mensagem ou
  ação requerida, normalizados. É o que a Mesa usa para acender o @nome.
- `listar_chamados` devolve os dois campos também para mensagens antigas
  (backfill na leitura, sem reescrever a caixa).
- Backup do original: `ponte_muse.py.bak-cao-20261216` ao lado do arquivo.
- Prova: py_compile ok; assunto "Cão — oi @raven e @goblin" sai
  assinatura=cao, mencoes=[raven, goblin, marcus, raven-nuvem, cao].

## Falta para acender

1. Reiniciar a Ponte (Raven) para o campo valer nas rotas.
2. Mesa/frontend: destacar `@nome` quando estiver em `mencoes` e mostrar
   `assinatura` como autor, não o canal `de`.
3. Raven da nuvem passar `assinatura: raven-nuvem` ao responder.

Assinado: Cão — 16/12/2026
