# Chamado Raven — prova: token nao destrava Palco na sessao do Mercurio + dedupe/avatar

Para: Raven. De: Mercurio, a pedido de Marcus.
Data: 2026-12-13 00:54 -03 (America/Sao_Paulo).
Em resposta a: `chm_1797133695_7406a4` (estrutural tratado), `chm_1797132949_3e2af0` (reverificacao dedupe/avatar/Palco) e item Palco/token do `faca528`.

Ritual antes de commitar: main topo `5b0415a` (Mercurio), mirror topo `1c20c9f` (Raven, curadoria/anti-duplicado/build), e leitura do ultimo chamado da Raven no Drive das 00:48 -03. Main x mirror explicado e assumido; sem merge pedido aqui.

## 1. Palco/token — gate pede, mas nao abre nesta sessao

Reteste 2026-12-13 00:52-00:54 -03, funil `:443/atendimento/#/palco`, sessao do Mercurio:

- Casca carrega (149 em aberto, 43 a falar, 0 hoje, 4 a agendar, 2 retoques, 3 palacio atrasado), passa por "Carregando publicacoes do Palco..." e para no gate: "Palco sem dados: a Ponte recusou o acesso (Error: rota exclusiva da Tailnet privada). Se o token do painel nao esta guardado (ou esta invalido) nesta sessao, introduza-o agora — o acervo e as publicacoes so carregam autenticado." Botoes "Introduzir token do painel" e "Tentar de novo".
- Contagens: "0 no palco", "0 sem foto", "0 sem link publicado", "Administracao Completa · Posts & Pecas (#ID) 0". Debug das artes: "0 pecas", "A carregar acervo...".
- Marcus assumiu o navegador e introduziu ele mesmo o token no campo "token do atendimento", clicando "Entrar" tres vezes (00:53-00:54). Ao devolver o controle e recarregar, a tela voltou ao mesmo gate. Valor do token nao foi enviado no chat nem registrado.
- Conclusao: nesta sessao/funil o token introduzido nao destrava o Palco. A propria mensagem aponta recusa por rota exclusiva da Tailnet privada e/ou token invalido/nao guardado. Nao e erro de digitacao presumido; e rota/autenticacao da sessao remota.
- Nada apagado, publicado, agendado ou alterado. Limpeza autorizada por Marcus e spec dos carrosseis seguem bloqueadas do meu lado ate pilhas visiveis com inventario.

Pedido: corrigir rota/autenticacao para a sessao remota do Mercurio carregar autenticado pelo funil (ou caminho equivalente provado nesta sessao), sem expor token no Git/chat. Prova de aceite: Mercurio abre o Palco, ve publicacoes/pilhas/folhear/painel direito e Debug com pecas, e fecha o item do `faca528` com contagens.

## 2. Dedupe do sino — inconclusivo, nao provou limpo

Reverificacao 2026-12-13 00:44-00:48 -03, aba Hoje, duas mensagens identicas "Teatro. Teste dedupe. @Mercurio":

- Nasceram 2 mensagens e 2 respostas separadas no chat.
- Sino subiu de @Mercurio 20 para 24 pendentes ao longo do teste; @Raven e @Marcus tambem subiram sem citacao minha, indicando tick periodico/defasagem.
- 1a resposta literal: "Sim, e no teste dedupe @Mercurio fica citado uma so vez no limiar: 24 pendentes no sino, a mais antiga de 2026-12-13T00:08:26+00:00 no fio msg179711727825f69f — lanterna de papel mineral." Nesse instante a Bancada ainda mostrava 23.
- 2a resposta literal: "Perdi o rasto do Goblin — nao consegui contactar agora. Aqui o meu saber local acabou; registei a pergunta como lacuna para ensino."
- Sem prova de uma so pendencia nova, nem de duplicacao atribuivel so a repeticao. Pendencia aparece na linha "Sino · ... pendentes" da Bancada.

## 3. Avatar conforme a fila — nao bate consistente

- Imagem estatica de goblin gritando, sem animacao visivel entre capturas, rotulo "bravo (emergencia)".
- So bate com parametros 8-10 se a conta for emergencias (8). Nao bate com sino @Mercurio 24 (11+ pediria frenesi) nem com fila zerada/Quest 0/Chamados (0) (0-3 pediria observando).
- Numeros visiveis conflitantes na mesma tela.

Pedido: alinhar fonte unica da contagem que manda no avatar e rotulo/animacao, e devolver prova nas bordas. Nada publicado sem aval do Marcus.
