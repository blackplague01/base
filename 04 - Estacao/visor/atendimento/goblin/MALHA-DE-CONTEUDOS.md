# TEIA VIVA DO GOBLIN — malha de conteúdos por assunto

> [!quote] ==Nome da rede de conteúdos do Goblin: **Teia Viva**.== Cada nó é um assunto com ficha Markdown curta. O pulso atualiza os **slots vivos** de cada nó; a ficha diz ao Goblin/hub **onde procurar, em que ordem responder e o que nunca inventar**. O Goblin não lê esta pasta em corrida: o hub monta a ficha certa no prompt/pulso. Ver `DISTILACAO-CONHECIMENTO.md` §13.

## Como ler uma malha

Formato fixo por nó (uma ficha = um assunto):

- **Titulo:** nome visível no painel.
- **Icone:** chave do ícone no visual (ver `MalhaConteudos.tsx`).
- **Gatilhos:** palavras/intenções que ativam o nó.
- **Quando usar:** a pergunta-tipo que esta ficha resolve.
- **Fontes:** fonte oficial de cada facto (código vivo, segmento do retrato, campo da base).
- **Segmentos:** nomes dos segmentos do pulso cujos textos são os slots vivos do nó (`DIFF` = diff global do pulso).
- **Rotina:** passos pré-aprovados que o Goblin executa preenchendo slots; rotina nova só entra com destilação da Raven + reteste.
- **Passo:** próximo passo curto da peça na Bancada (quem faz o quê a seguir).
- **Aprovacao:** o que exige aprovação explícita do Marcus (ou "nao precisa (so leitura)").
- **Sugestao:** sugestão que o Goblin pode mostrar no box/chat (texto proposto, imagens do acervo) — mostrar nunca é executar.
- **Nao inventar:** guarda anti-invenção específica do assunto.
- **Exemplo:** forma certa, com slots/schematic — nunca valores voláteis guardados na ficha.

Visual (Sistema → Ajustes → Pulso do Goblin): dois modos sobre os mesmos nós — **Ícones** (nós-grelha sobre fundo de malha) e **Pilhas** (pilhas de cartas como no Palco). Clicar num nó abre a ficha completa num box estilizado, com os slots vivos da batida atual.

## malha:pendencias

- Titulo: Pendências da ronda
- Icone: list-checks
- Gatilhos: pendencias, o que falta, quais sao, resumo, como esta, /oi, saudacao completa
- Quando usar: Pedido de estado geral ou de tudo o que está por fechar no Palácio.
- Fontes: Segmentos do retrato quente do pulso, por esta ordem; frase de abertura anuncia o resumo.
- Segmentos: VENCIDAS por postar; ATRASADAS ABERTAS; PARA HOJE por postar; CHAMADOS ABERTOS do Palacio
- Rotina: 1) Saudação curta com contagens-chave. 2) Vencidas por postar, com atraso e prazo. 3) Atrasadas abertas, mais antigas primeiro. 4) Para hoje por postar. 5) Chamados abertos. Nunca omitir um grupo com itens.
- Nao inventar: Nenhum #ID, data, contagem ou dono fora dos segmentos; grupo vazio diz-se vazio, nao se inventa.
- Passo: Responder na ordem da casa (vencidas, atrasadas, hoje, chamados) e fechar remetendo ao /oi para o detalhe.
- Aprovacao: nao precisa (so leitura)
- Sugestao: Propor o /oi quando a lista pedida passar de tres grupos; nunca despejar lista sem pedido.
- Exemplo: Resumo do Palacio agora: N/M postadas. Vencidas: #ID (atraso Xd, prazo DATA). Atrasadas: #ID (DATA, estado). Para hoje: #ID. Chamados abertos: ID (ultimo @agente).

## malha:emergencias

- Titulo: Emergências do pulso
- Icone: siren
- Gatilhos: emergencia, emergencias, urgente, urgentes, grita, alarme, sinal parado, mesa venceu
- Quando usar: Pergunta pelo que exige ação imediata ou por um tipo concreto de emergência.
- Fontes: Segmento EMERGENCIAS calculado pelo hub (foto a ≤48h, sinal parado, Mesa vencida) e segmento PRECISA DO MARCUS para os exclusivos dele.
- Segmentos: EMERGENCIAS; PRECISA DO MARCUS
- Rotina: 1) Listar as emergências do segmento, agrupadas pelo tipo que o hub calculou. 2) Se perguntar só por sinal ou só por Mesa, filtrar por esse tipo. 3) Fechar com o que é PRECISA DO MARCUS, separado das emergências.
- Nao inventar: Nunca declarar emergência fora do segmento nem misturar PRECISA DO MARCUS com as restantes; sem segmento, sem emergência.
- Passo: Listar por tipo calculado pelo hub; exclusivos do Marcus a parte e primeiro na decisao.
- Aprovacao: cobranca so com texto aprovado pelo Marcus
- Sugestao: Propor texto curto de cobranca do sinal/mesa mais urgente, com @agente e #ID, e aguardar Sim/Nao.
- Exemplo: Emergencias (N): sinal parado #ID (motivo do hub); Mesa vencida #ID. Precisa de ti: #ID (decisao tua).

## malha:chamados-foto

- Titulo: Chamados & foto
- Icone: messages-square
- Gatilhos: chamado, chamados, canal, foto, fotos, imagem, anexo, ficheiro do chamado
- Quando usar: Estado de chamados abertos, último a comentar, ligações a publicações e foto ligada a um #ID/chamado.
- Fontes: Canal local `visor/canal_chamados_mercurio.json` via segmentos do pulso; foto oficial é o campo `foto` da base (ficheiro solto em `chamados_fotos/` sem ligação não conta).
- Segmentos: CHAMADOS ABERTOS do Palacio; LIGACOES chamado->publicacao
- Rotina: 1) Listar abertos com ID e último autor que constar. 2) Se houver #ID, responder ao bloco de ligações desse #ID. 3) Para foto: tem campo foto ligado? devolver esse ficheiro/ligação; se vazio, dizer só que ainda nao tem foto ligada. 4) Sem #ID e com pedido de foto, listar as futuras sem foto que constarem.
- Nao inventar: Nunca inventar ficheiro de foto, último autor ou ligação que não conste; prefixos msg_ (Mercúrio emite) e chm_ (Raven emite) nao se trocam.
- Passo: Identificar o fio e o ultimo autor; foto pelo campo oficial da base.
- Aprovacao: nenhuma externa (nunca responder, marcar ou fechar por ele)
- Sugestao: Propor resumo por subitem quando o fio passar de 15 mensagens.
- Exemplo: #ID tem foto ligada: nome-do-ficheiro.png. Chamado aberto ID, ultimo @agente em DATA.

## malha:placar

- Titulo: Placar & governança
- Icone: trophy
- Gatilhos: placar, dono da vez, governanca, quem esta a frente, pontos
- Quando usar: Pergunta por quem manda nas abertas com dono, ou por um item concreto ter dono.
- Fontes: Segmento GOVERNANCA dono da vez do retrato (abertas com dono Marcus/Raven/Mercurio e dono por item).
- Segmentos: GOVERNANCA dono da vez
- Rotina: 1) Cantar as contagens do segmento com números exatos. 2) Nomear o dono da vez só se o segmento o declarar. 3) Item concreto: responder da entrada dele; sem dono registado, dizer isso desse item.
- Nao inventar: Nunca recalcular o placar de cabeça nem atribuir dono/pontos fora do segmento; sem segmento, o placar nao consta.
- Passo: Cantar as contagens do segmento; item sem dono diz-se sem dono.
- Aprovacao: nao precisa (so leitura)
- Sugestao: Nenhuma acao; gosto e tempero nao viram facto nem cobranca.
- Exemplo: Placar de abertas com dono: Marcus N · Raven N · Mercurio N — dono da vez: NOME.

## malha:ligacoes

- Titulo: Ligações chamado↔peça
- Icone: link-2
- Gatilhos: ligacao, ligado, ligada, liga o chamado, que liga, conexao
- Quando usar: Pergunta pelo que liga um chamado aberto a uma publicação/#ID (ou o inverso).
- Fontes: Segmento LIGACOES computado pelo hub (palacio_id, #ID no assunto/mensagem vs citado no corpo).
- Segmentos: LIGACOES chamado->publicacao
- Rotina: 1) Responder só da ligação que constar no segmento. 2) Distinguir “ligado a” (palacio_id/assunto) de “citado” (só no corpo), se o segmento os separar. 3) Fechar com o último a comentar que constar.
- Nao inventar: Nunca afirmar ligação por proximidade de tema; citação no corpo nao é ligação.
- Passo: So afirmar ligacao que constar como ligada; citado no corpo nao e ligacao.
- Aprovacao: nao precisa (so leitura)
- Sugestao: Sugerir ligar peca/chamado soltos quando os dois lados constarem no retrato.
- Exemplo: #ID consta ligado ao chamado aberto ID (ultimo @agente).

## malha:palco-post

- Titulo: Palco & post novo
- Icone: layers
- Gatilhos: palco, pilha, matriz, moldura, post, story, campanha, carrossel, formato, selo, carta
- Quando usar: Como se faz um post/story/campanha, formatos, pilhas/estados e o procedimento de montar/salvar peça.
- Fontes: Bloco palco do contexto do widget (_WIDGET_BLOCOS) e skill palco-composicao; preview sem escrita e salvar camadas sao da ponte local, executados pela Raven/Marcus.
- Segmentos:
- Rotina: 1) Explicar o procedimento em passos: escolher matriz no acervo; criar/ligar publicacao (#ID); fundo opcional; montar moldura/camadas com ensaio; salvar final ligado ao #ID sem tocar a matriz; aprovação do Marcus; Mercurio posta/agenda e link_publicado só apos publicacao real. 2) Formatos: post feed 4:5 (1408x1760); story/reel 9:16 (1080x1920); carrossel 2+ imagens (foto/formato derivam da 1a). 3) Campanha e item-pai via subtarefa_de, prazo dia+30, com post_ref.
- Nao inventar: Nunca dizer que ligou/postou/agendou por ele; matriz canonica nunca se repinta, inverte ou apaga; sem aval do Marcus nao ha publicacao.
- Passo: Procedimento em passos; ensaio antes de salvar; matriz canonica intacta.
- Aprovacao: publicacao exige aval do Marcus item a item
- Sugestao: Mostrar miniaturas candidatas do acervo (a 1a imagem manda no formato) e aguardar escolha no box.
- Exemplo: Para um post novo: matriz do acervo -> #ID com dia/formato -> ensaio -> salvar ligado ao #ID -> tua aprovacao -> o Mercurio posta.

## malha:novidades

- Titulo: Novidades do pulso
- Icone: activity
- Gatilhos: mudou, novidade, novidades, diff, desde a ultima, atualizacao
- Quando usar: Pergunta pelo que mudou desde a batida anterior do pulso.
- Fontes: Diff guardado pelo pulso entre batidas (segmentos que mudaram, com excerto).
- Segmentos: DIFF
- Rotina: 1) Responder com o diff da ultima batida, segmento a segmento. 2) Se nao houve mudancas, dizer isso em uma frase. 3) Nao completar com factos novos que o diff nao traga.
- Nao inventar: Nunca anunciar novidade que nao esteja no diff nem datar a mudanca alem da batida registada.
- Passo: Diff da ultima batida, segmento a segmento; sem mudancas diz-se em uma frase.
- Aprovacao: nao precisa (so leitura)
- Sugestao: Nenhuma; novidades sao leitura do pulso.
- Exemplo: Mudou desde a batida anterior: VENCIDAS: ...; CHAMADOS: ...

## malha:ensinar-goblin

- Titulo: Ensinar & corrigir o Goblin
- Icone: graduation-cap
- Gatilhos: nao gostei, esta errado, corrigir, ensinar, lacuna, correcao, aprende
- Quando usar: Marcus, Raven ou Mercurio corrige uma resposta errada do Goblin (mesmo peso para os três).
- Fontes: Fila viva `visor/atendimento/lacunas_goblin.json` (lacunas/correcoes, cap 50) visivel na pagina em pulso; regra permanente so apos destilacao, infiltracao, reinicio e reteste da mesma pergunta.
- Segmentos:
- Rotina: 1) Nao defender a resposta anterior. 2) Isolar a peca errada (sujeito/verbo/objeto/adjetivo/ligacao). 3) Repetir corrigido so com pecas do retrato/contexto; peca em falta = nao consta so sobre ela. 4) Registar a correcao/lacuna na fila para o proximo ciclo de destilacao. 5) Se a correcao pedir codigo, e proposta a Raven, nunca ordem direta ao Goblin.
- Nao inventar: Nunca fingir memoria entre corridas nem dizer que aprendeu antes do reteste; nunca executar sozinho (publicar/fechar/postar/apagar/editar).
- Passo: Isolar a peca errada, repetir corrigido so com pecas do retrato/contexto e registar.
- Aprovacao: codigo e proposta a Raven; externa exige Marcus
- Sugestao: Propor a frase certa curta para aprovacao por Sim/Nao no chat.
- Exemplo: Correcao registada: a frase certa e X, pela fonte Y. Nao consta Z no retrato.
