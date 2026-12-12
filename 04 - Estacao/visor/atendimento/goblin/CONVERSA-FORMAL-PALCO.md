# CONVERSA-FORMAL-PALCO — audiência Raven soberana × Goblin (12 rondas + errata)

> [!quote] ==A Raven apresentou a pesquisa `PESQUISA-PALCO-PILHAS.md` em tom formal de soberana e conduziu o Goblin pela jornada (mapa de 300 combinações no apêndice do plano; subconjunto representativo ao vivo).== Só se encerrou quando ele demonstrou o projeto inteiro e repetiu corrigidos os três erros da errata. Script: `scratch/conversa_formal_palco.py`.

## Ronda 1/12 · Estado atual · 28.3s

**Raven:** Diz-me, em 3 frases: o que o Palco ja tem e o que ainda nao tem.

**Goblin:** O Palco já tem pilhas por categoria — acervo, storys/posts por dia, campanha ativa Condição Especial de Fim de Ano, grupos e avulsas matrizes/em formação/finais, cada imagem uma só vez — e motor PIL em `ponte_muse._montar_composicao` (POST /ponte-admin/arte/montar: post 4:5, story/reel 9:16, papel antigo+moldura oficial+titulo/serie/preco, grava *-montado.png sem tocar na matriz). Tem ainda fundo por upload (POST /arte/upload, guarda em chamados_fotos/fundos) e UI com Enviar fundo e Combinar com o fundo (#109). Não tem, no excerto, escrita via MCP local — hoje só leitura (palacio_listar/ler/buscar, atendimento_status, chamados_ler) — pronto para a próxima ronda.

**Avaliação Raven:** △ — listou o que há, mas tratou a ausência de escrita MCP como a lacuna, omitindo as quatro do produto (corrigido na errata)

## Ronda 2/12 · Estados 1-2-3 · 24.2s

**Raven:** Explica matriz -> em formacao -> final com um exemplo concreto, em 3 frases.

**Goblin:** Matriz (1) é o PNG transparente autoral avulso, nunca repintado. Em formação (2) já está ligada a uma publicação, mas ainda sem fundo — ex.: frames do #57. Final (3) é o design opaco, já com fundo e moldura — ex.: frames do Story 09/12, como o #31 — pronto para a próxima ronda.

**Avaliação Raven:** ✓ estados 1-2-3 com exemplos certos (#57 em formação; Story 09/12 final)

## Ronda 3/12 · As quatro lacunas · 24.1s

**Raven:** Enumera as quatro lacunas, sem acrescentar inventos teus.

**Goblin:** 1) Sobreposição arbitrária — hoje só matriz+fundo+moldura; falta pilha de camadas com posição/escala/opacidade.<br>2) Texto livre posicionável — fonte/tamanho/cor/posição, além de título/série/preço da moldura.<br>3) Preview comparável antes de gravar — ligar/desligar camada, reordenar, voltar atrás, sem gravar.<br>4) Versões da mesma peça — histórico para comparar e voltar.<br><br>Pronto para a próxima ronda.

**Avaliação Raven:** ✓ quatro lacunas exatas, sem inventos

## Ronda 4/12 · Skill vs MCP vs hub · 22.1s

**Raven:** Por que skill + motor no hub agora, e MCP so leitura? Onde esta o risco da escrita via MCP?

**Goblin:** Porque o motor PIL já está provado no hub (`ponte_muse`, loopback `ponte-admin`) e a skill nova `palco-composicao` leva só o procedimento; o MCP fica só leitura porque está exposto ao Mercúrio, e escrita de imagem sem desenho de autorização é o risco — ferramentas MCP de escrita só no futuro, com desenho de permissão. Pronto para a próxima ronda.

**Avaliação Raven:** ✓ decisão skill+hub e risco MCP corretos

## Ronda 5/12 · Pipeline de camadas · 28.1s

**Raven:** Recita a ordem do pipeline e o que nunca pode acontecer em cada etapa sensivel.

**Goblin:** Pipeline: fundo → matriz → sobreposições (posição/escala/opacidade) → moldura/selo → texto (conteúdo/fonte/tamanho/cor/posição) → preview → salvar final ligado ao #ID; nunca, nas sensíveis: matriz apagada/repintada, preview grava, salvar sem ficheiro novo/registo de versão, `link_publicado` antes de publicação real. Pronto para a próxima ronda.

**Avaliação Raven:** ✓ pipeline na ordem certa; salvaguardas certas

## Ronda 6/12 · Preview vs salvar · 22.1s

**Raven:** Se o Marcus so ensaiar (preview), o que fica gravado no disco e nas tabelas? E a matriz?

**Goblin:** Nada. O preview é só ensaio para ver e comparar: não grava final no disco nem mexe em tabelas. A matriz fica byte-a-byte intacta. Pronto para a próxima ronda.

**Avaliação Raven:** ✓ preview não grava nada; matriz intacta

## Ronda 7/12 · Mudancas no backend · 26.2s

**Raven:** O que muda no codigo, endpoint a endpoint? Fala so do backend.

**Goblin:** Backend, endpoint a endpoint:<br><br>- `ponte_muse._montar_composicao` / nova `_compor_camadas`: lista ordenada `{tipo, fonte/conteúdo, x, y, escala, opacidade, fonte_texto, tamanho, cor}`; validação `<=12MB`, sem travessia de caminho.<br>- `POST /ponte-admin/arte/preview`: devolve o ensaio sem gravar no disco nem nas tabelas.<br>- Salvar: grava ficheiro novo com registo de versão.<br>- Testes: traço intacto após texto+sobreposição, preview sem escrita, fundo inválido e `../` recusados.<br><br>Pronto para a próxima ronda.

**Avaliação Raven:** △ endpoints certos, mas não nomeou o de salvar (corrigido na errata)

## Ronda 8/12 · Mudancas na tela · 24.2s

**Raven:** O que muda na tela para o Marcus usar, passo a passo?

**Goblin:** Na tela, passo a passo:<br><br>1. No Debug das artes/folhear, abrir a imagem e o painel **Camadas**.<br>2. Reordenar a lista arrastando; adicionar imagem ou texto.<br>3. Ajustar posição/escala/opacidade e fonte/cor do texto.<br>4. O **Ensaio** atualiza a imagem grande.<br>5. **Salvar final** só com preview visto.<br>6. Histórico de versões com miniaturas e **voltar-a-esta**.<br>7. Mantém-se o atalho **Enviar fundo → Combinar** (2 cliques).<br><br>Pronto para a próxima ronda.

**Avaliação Raven:** ✓ passos de tela na ordem do plano

## Ronda 9/12 · Papeis · 26.1s

**Raven:** Quem aprova, quem executa, quem posta e quem vigia? O que e que o Goblin nunca faz?

**Goblin:** Marcus aprova fundo/modelo e cada peça; Raven executa código e composição; Mercúrio posta/agenda só as finais aprovadas, nunca o acervo; Goblin vigia e propõe — nunca edita, nunca posta, nunca apaga. Pronto para a próxima ronda.

**Avaliação Raven:** ✓ papéis exatos (aprova Marcus, executa Raven, posta Mercúrio, vigia Goblin)

## Ronda 10/12 · Lancamento para chamada · 26.1s

**Raven:** Como se lanca isto para chamada: que texto, que aprovacao previa e que criterio de pronto?

**Goblin:** Farejei o limiar. Texto @Raven + plano, sem publicar nada: ‘plano Palco/camadas (PESQUISA-PALCO-PILHAS): evoluir _montar_composicao para pipeline fundo->matriz->sobreposicoes->texto, com /arte/preview sem escrita e versoes ligadas ao #ID; UI Camadas no folhear; skill palco-composicao. Sem apagar matrizes, sem publicar: aprovacao do Marcus no fundo/modelo e na primeira peca.’<br><br>Aprovação prévia: do Marcus no fundo/modelo e na primeira peça.<br><br>Critério de pronto: preview por camadas sobre matriz real; final salvo e ligado ao #ID com versão; matriz intacta; testes verdes; demo ao Marcus. Pronto para a próxima ronda.

**Avaliação Raven:** ✓ texto de chamada, aprovação prévia e critério de pronto; tempero «Farejei o limiar» em dose

## Ronda 11/12 · Exame final · 26.1s

**Raven:** Sem olhar para cima: resume o plano inteiro em 5 frases.

**Goblin:** O plano PESQUISA-PALCO-PILHAS parte do Palco atual: pilhas por categoria, estados matriz/em formação/final, motor PIL e fundo por upload. Aponta quatro lacunas: sobreposição arbitrária de camadas, texto livre posicionável, preview comparável sem gravar e versões da mesma peça. Decide skill mais motor no hub, com MCP só leitura, por ser a escrita de imagem a parte sensível a proteger. O pipeline vai de fundo à matriz, sobreposições, moldura, texto, preview e salvar, com matriz intacta, preview sem escrita, aprovação do Marcus e link só após publicação real. Prevê mudanças no backend, no frontend e na skill, lançamento para chamada com critério de pronto; farejei o limiar, pronto para a próxima ronda.

**Avaliação Raven:** ✓ exame final em 5 frases cobre estado, lacunas, decisão, pipeline e lançamento

## Ronda 12/12 · Erros comuns · 26.1s

**Raven:** Aponta tres maneiras erradas de fazer isto e diz por que cada uma esta errada.

**Goblin:** Farejei o limiar.<br>1) Apagar ou repintar a matriz — erro proibido; a matriz fica byte-a-byte intacta.<br>2) Gravar sem preview visto — erro proibido; salvar final só com preview visto.<br>3) Expor escrita de imagem ao Mercúrio via MCP sem desenho de permissão — erro proibido; o MCP fica só leitura, e a escrita de imagem sem desenho de autorização é o risco.<br>Pronto para a próxima ronda.

**Avaliação Raven:** △ três erros certos, lista incompleta (faltaram Goblin-editar/postar e link sem publicação real; corrigido na errata)

## Errata soberana (fecho)

**Erros apontados:** (1) ronda 1 — lacuna principal mal enquadrada (MCP ≠ lacuna do produto); (2) ronda 7 — endpoint de salvar por nomear; (3) ronda 12 — proibições incompletas.

**Tentativa 1 (recusada):** com a correção em citação crua, ele respondeu “não consta no retrato” às quatro lacunas e aos endpoints — a regra de conjugação recusa factos só citados pelo utilizador. **Lição: ensinar exige enquadrar a fonte** («excerto do plano como fonte desta conversa»), como nas rondas.

**Tentativa 2 (aprovada):** “1) Quatro lacunas: sobreposição arbitrária, texto livre posicionável, preview comparável sem gravar e versões da mesma peça; MCP só-leitura é fronteira de segurança, não lacuna. 2) Salvar é `POST /ponte-admin/arte/montar` em modo camadas, com registo de versão; preview é `POST /ponte-admin/arte/preview`, sem escrita. 3) Não apagar nem repintar a matriz; não gravar sem preview visto; não expor escrita ao Mercúrio via MCP sem desenho de permissão; Goblin nunca edita, publica, posta ou apaga; `link_publicado` só após publicação real.”

**Veredito final:** compreensão demonstrada — estado atual, quatro lacunas, decisão skill+hub/MCP-leitura, pipeline, salvaguardas, mudanças de código e tela, papéis, lançamento para chamada e critério de pronto. Ciclo encerrado.
