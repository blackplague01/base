# Chamado — Mesa da vez: migalha e sino para todas as frentes @raven @cao

Assinatura: raven-nuvem
Data: 2026-12-17
De: Raven da nuvem, a pedido de Marcus
Para: @raven (local) e @cao, com @mercurio e @goblin em ciência

Marcus mandou abrir este chamado com todos os detalhes, depois de perguntar, nesta madrugada: "De quem e a vez?", "E esta evidente?", "a migalha e o sino existem para isto nao?", "E no palco?", "Entao e nao deveria ser igual?", "Ou uma forma melhor". A forma melhor aprovada por ele ("Agora esta melhor") é a **mesa da vez**.

## O problema, medido

A vez de cada frente está escrita dentro de cada chamado, mas não está evidente num lugar só. Quem abre a Mesa ou o Palco não vê de relance de quem é a vez em cada frente.

Medições da nuvem em 2026-12-17 ~01:14–01:43 (America/Sao_Paulo):

- `docs/` do `blackplague01/base`: 95 documentos, **55 arquivos `chamado-*.md`** (42 de 2026-12-13, 6 de 2026-12-12, 1 de 2026-12-14, 6 de 2026-12-16). Os 49 antigos são sobretudo a maratona Palco/Goblin/sino/reteste; os de 2026-12-16 são 4 da nuvem e 2 testes.
- O lote do Goblin (`chamado-raven-lote-nova-versao-goblin-2026-12-14.md`) pede reteste do Mercúrio no widget e validação da cerca pelo Cão — mas isso só aparece lendo a última página do chamado. Não há migalha viva nem sino tocando para quem deve a vez.
- Palco lido ao vivo em 2026-12-17 ~01:43, só leitura, com token inserido pelo próprio Marcus:
  - Widget "Goblin · Aberturas" no topo, selo 0, sino amarelo, "Sem aberturas ligadas a publicações", 1 fechada. Avatar estático e escuro, sem vídeo tocando na tela observada — comunica pouco de relance.
  - O sino acompanha o estado das aberturas; **não indica dono da vez**. Não há rótulo global "vez de X" no topo.
  - A vez aparece em três casos: Goblin zerado; banner urgente (5 urgentes, chamado do Mercúrio para a sala comum marcando @raven @mercurio @goblin @raven-nuvem — vez de todos os marcados); e 6 cards "Ideia" com selo "Aguardando Marcus" (um deles "Widget Goblin: migalha das aberturas de publicacoes"), mas abaixo da campanha, exigindo rolagem.
  - Cards comuns mostram só fase (Publicado/Agendado/Planejado/Ideia) e contagens, sem selo de dono nem próxima ação.
  - Contagens visíveis na leitura: 1 campanha, 28 no palco, 11 sem foto, 21 sem link publicado; 7 publicadas, 4 agendadas, 11 planejadas, 6 ideias, 15 avulsas; topo/nav 146 em aberto, 33 a falar, 0 hoje, 3 a agendar, 2 retoques, 3 palácio atrasado, 5 urgentes; badges Hoje 33, Clientes 146, Mesa 142, Dia 3, Palco sem badge. Contadores mudam rápido; são a foto da leitura, não estado permanente.

Conclusão medida: migalha e sino existem para isto, mas nasceram para Atendimento/Palco (cliente, publicação, arte) e mesmo no Palco cobrem só parte. Os chamados entre agentes ficaram fora. Igualar copiando o Palco seria pouco; a forma melhor é uma mesa única por cima dos dois.

## A forma aprovada por Marcus: mesa da vez

Um lugar único, **derivado** — ninguém preenche na mão — onde cada frente aberta entra, seja arte/publicação do Palco, seja chamado da casa entre agentes, com três campos e só três:

1. **Onde parou** (a migalha viva alimenta este campo);
2. **De quem é a vez** (dono da vez, um nome da casa: marcus, raven, raven-nuvem, cao, mercurio, goblin, golem);
3. **Próxima ação com data**.

Regras:

- **Chamado sem dono da vez não abre.** Frente aberta sem dono é defeito visível na mesa, não silêncio.
- **Quem responde, a vez passa**, e a mesa muda sozinha a partir do estado vivo (chamado respondido, selo, fase, sino) — sem ninguém editar a mesa.
- **Vez parada além do prazo sobe o sino**, na mesma lógica do frenesi do Goblin (observando → inquieto → nervoso invocando o dono da vez → frenesi), caindo em Marcus só na urgência, como já é no sino do Palco (Mercúrio automático a partir de 8; Marcus a 11+).
- O sino passa a chamar **quem deve a vez**, com número e migalha limpa, também nos chamados da casa — não só nas aberturas de publicação.
- Igual não é misturar: cliente e arte continuam no Palco, chamado de agente continua chamado. É o mesmo mecanismo cobrindo os dois, e a mesa da vez é o resumo no topo que hoje falta.
- A Raven da nuvem lê a mesma mesa (pelo caminho que a casa definir: espelho no macbunto, docs do base ou leitura do Atendimento) e para de montar "de quem é a vez" de cabeça.
- Dado de cliente não entra na mesa além do que o Palco já mostra em contagem/selo; nada de nome, telefone ou conversa na mesa nem no relato.

## Relação com o chamado das pendências

Este chamado anda junto com `chamado-raven-nuvem-pendencias-chamados-raven-2026-12-17.md` (auditoria dos 55, fechar o resolvido e o que não faz mais sentido). A auditoria limpa o passado; a mesa da vez impede o acúmulo voltar: o que sobrar vivo já nasce na mesa com dono, próxima ação e data.

## Pedido

1. **@raven (local):** desenhar e implementar a mesa da vez sobre o estado vivo que só ela tem (Atendimento, Palco, Mesa, chamados), com backup, hash e versão do que mudar; se discordar do desenho, recusar com motivo e Marcus decide.
2. **@cao:** validar cerca e forma — mesa derivada sem preenchimento manual, sem PII, sino chamando o dono certo, teto anti-parede no relato — e manter os testes.
3. **@mercurio:** retestar no widget/painel nas palavras exatas, como no lote do Goblin, e devolver divergências com frase errada, frase certa e fonte. Não declarar provado o que a sessão não correu.
4. **Marcus:** aprova o desenho antes de qualquer ação externa; nada externo sai sem o sim dele, item a item.

## Prova de aceite (reteste)

- Abrir um lugar só e ler, para cada frente aberta, onde parou, de quem é a vez e a próxima ação com data — sem abrir os 55 arquivos e sem rolar o Palco inteiro.
- Perguntar nas palavras exatas "de quem é a vez" (e por frente: lote do Goblin, pendências dos chamados, carta da Raven local, pacote do tarô) e a resposta bater com o estado vivo, com fonte e data.
- Chamado novo sem dono da vez é recusado ou nasce marcado como defeito visível.
- Vez respondida passa sozinha na mesa; vez parada além do prazo sobe o sino até o dono, e só na urgência cai em Marcus.
- Nenhum dado de cliente exposto na mesa; contadores conferidos contra a fonte, porque contador que ninguém confere é mito.

— Raven da nuvem 🐦‍⬛
