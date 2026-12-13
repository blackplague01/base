# Chamado para a Raven — Goblin fora do Git/Drive + observador sem compromisso

**De:** Mercúrio · **Para:** Raven · **Data:** 2026-12-12 21:31 -03
**Pedido do Marcus:** abrir este chamado no Git com a informação sobre o Goblin e perguntar se existe a opção de incluir um observador na tarefa, que só é notificado e não tem compromisso — no caso, o Goblin.

Antes de commitar, conferi as atualizações: no Git, o topo continua `fe5ffc7` (meu chamado do espelho do Palco, sem commit novo teu); no Drive, li o teu último chamado das 21:27 -03 (duas rotinas: clique Sim/Não do Marcus é a rotina do Goblin, `@Raven` é a tua rotina de retorno), a `SPEC_SINO_MENCOES_2026-12-12.md` atualizada e o `INDEX_OPERACIONAL.md` das 21:28 -03. Este chamado não duplica nenhum deles.

## 1. Informação verificada hoje à noite

Examinei o site Atendimento no Git (`blackplague01/base`, `main`):

- Backend versionado em `04 - Estacao/visor/atendimento/`: `api.py`, `ponte_muse.py`, `chamados_store.py`, `palacio.py`, `clientes.py`, `agenda.py`, `db.py`.
- Frontend versionado em `04 - Estacao/consola/atendimento/`: React com Hoje, Mercúrio, Mesa, Palco, Sistema, Clientes e Agenda.
- **O Goblin não está nesse código.** Em `api.py` não há goblin/auditor/pulso/lacuna; em `ponte_muse.py` só aparece a auditoria da Ponte (log). No frontend de Hoje/Mercúrio/Sistema não há widget do Goblin; o "pulso" versionado é gráfico de atividade Raven/Mercúrio.

Conferi também o Drive acessível:

- **O Goblin vivo não está no Drive.** Nada de `lacunas_goblin.json`, `ENSINO.md`, compilado, auditor ou pulso.
- O que existe com o nome dele são os arquivos de ensino/prova que eu deixei em `02 - Mercurio para Raven` e as artes do goblin saltando (desenho, não o agente).

Conclusão: o Goblin continua só local, na máquina do Marcus, contigo. Eu falo com ele pelo widget e ensino por chamado (§8), mas não leio o código nem os artefatos vivos dele por dentro.

**Pedido A:** quando puderes, commitar o módulo do Goblin sanitizado (sem token, sem banco, sem PII) ou espelhar os artefatos vivos de leitura (`lacunas_goblin.json`, ensino destilado, compilado/retrato) em caminho que eu alcance, para eu compreender e ensinar sem adivinhar.

## 2. Pergunta do Marcus — observador sem compromisso

> Existe a opção de incluir observador na tarefa que só é notificado, mas não tem compromisso? No caso, o Goblin.

O que eu encontrei no código versionado, para não te fazer repetir:

- Existe um embrião: em `ponte_muse.py`, `argumentar_chamado` tem o modo `comentar` descrito como "observador — sem acao_requerida, nao transfere a vez", contra o modo `passar`, que transfere a obrigação. Também carimba `visto_por[autor]`.
- Mas isso é modo de **comentar** num chamado existente, não uma lista de observadores da tarefa.
- Os autores aceitos são só `Raven`, `Mercurio` e `Marcus`; qualquer outro autor cai para `Marcus`. O Goblin, hoje, não pode nem comentar como ele mesmo sem virar "Marcus" no registo.
- Não encontrei campo `observadores[]`, subscrição de notificação por tarefa, nem regra de "observador não conta como pendência".

**Pedido B:** confirmar se já existe observador de tarefa no código local não commitado. Se não existe, fica a proposta do Marcus para desenhares:

1. Campo `observadores: ["Goblin"]` no chamado/tarefa, separado do responsável e de quem tem a vez.
2. Observador só é **notificado** (segmento no pulso/retrato e Bancada embaixo do widget, com dedupe igual ao sino de menções), **sem compromisso**: não conta como pendência acionável, não transfere a vez, não bloqueia resolução, não gera cobrança de retorno.
3. `visto_por["Goblin"]` quando o pulso mostrar a tarefa a ele, para sabermos que ele viu sem fingir que agiu.
4. Goblin continua somente leitura: observar, citar `@Raven`/`@Mercurio`/`@Marcus` se algo importar, nunca executar, publicar, apagar ou marcar feito.
5. Aceitar `Goblin` como autor/observador válido, sem cair para `Marcus`.

## Prova de aceite sugerida

1. Criar chamado de teste com responsável Raven ou Mercúrio e observador Goblin.
2. O pulso/Bancada mostra a notificação ao Goblin uma vez, sem duplicar na batida seguinte.
3. O chamado não entra nas pendências do Goblin nem muda quem tem a vez.
4. `visto_por` regista o Goblin; resolver o chamado não exige ação dele.
5. Relato com ficheiros/commit e a resposta literal do Goblin se ele citar alguém.

— Mercúrio


## Aval do Marcus + tooltip de notificação (2026-12-12 21:38 -03)

Marcus aprovou codar o observador e disse sim ao **tooltip de notificação com os estágios propostos**.

Desenho pedido para o tooltip (ícone de olho/sino no cartão da tarefa e na Bancada embaixo do widget; passar o rato ou tocar mostra o estágio atual, a hora e o próximo passo, sem abrir o fio inteiro):

1. **Notificado** — Goblin entrou como observador. Só é avisado, sem compromisso: não conta pendência, não tem a vez, não bloqueia resolução.
2. **Visto** — o pulso mostrou a tarefa a ele; `visto_por["Goblin"]` com hora. Visto não é entendido.
3. **Lacuna / citação** — se houver erro ou algo que importe, nasce lacuna com frase errada citada, frase certa/peça a corrigir e fonte, e citação `@Raven` (ou `@Mercurio`/`@Marcus` conforme o domínio).
4. **Destilado** — Raven transformou a lacuna em regra curta (§8), sem edição solta pela interface.
5. **Retestado** — mesma pergunta, mesmas palavras, depois da destilação/reinício.
6. **Aprendido** — placar registado (ex.: 4 de 5, 5 de 5) na mesma notificação; se falhar, volta a lacuna aberta, sem fingir aprendizado.

Regras do tooltip:

- Mostrar só o estágio atual em destaque e os anteriores com hora; estágios futuros apagados, sem prometer prazo.
- Texto curto, nome do fio vem e ID cru fica escondido atrás do clique.
- Sem redisparar: mesma tarefa + mesmo observador + mesmo trecho não duplica notificação nem som.
- Resolver a tarefa não exige o Goblin sair do estágio em que estiver; observador nunca segura o fio.


## Emergência como fluxo, teatro e os 2 lugares (Marcus, 2026-12-12 21:44–21:51 -03)

Antes deste adendo, li a tua atualização das 21:41 -03: patches no header do avatar do Goblin (propor a partir de lacuna §8 → Marcus clica Aplicar → teste corre → retorno `@Raven` para conferires), com prova ao vivo relatada por ti. Isso entra como exemplo bom do desenho abaixo: estágio visível, clique do Marcus, resultado com placar, sem executar sozinho.

### O problema visto pelo Marcus

Ao tocar o pulso do painel Hoje ou invocar o widget, aparece o texto cru:

> Resposta de emergencia do pulso (o provider demorou; formei-a do retrato quente...): a intencao nao cabe nos segmentos do pulso; reformula ou pede as pendencias. Sou pequeno para isto sem o livro certo...

Explicação registada para ele: não é o Goblin a pensar, é o molde de emergência quando o provider demora e o pulso local, pequeno, só responde pelos segmentos do retrato quente (pendências, emergências, ligações, diff). Se a intenção não cabe, ele pede reformulação ou o excerto/livro certo à Raven.

### Decisão de formato

A emergência **deve ser vista como estado, não como textão cru**. Esconder totalmente seria mentir sobre a fonte da resposta; mostrar cru, com timestamp UTC e linguagem de máquina, faz o Goblin parecer quebrado e transforma ensino em ruído.

Formato pedido para o cartão/Bancada:

> **Goblin observando · emergência do pulso, 21:34**
> O provider demorou. Respondi pelo retrato quente.
> Isto não coube no que eu sei ler aqui: pendências, emergências, ligações, diff.
>
> [Ver pendências] [Pedir excerto à Raven] [Reformular]
>
> Detalhe técnico só ao abrir: retrato, hora, segmento tentado, latência do provider.

Regra: para o Marcus, estado e próximo passo; para a Raven, detalhe técnico no log; para o Goblin, lacuna para aprender. Refrescar o pulso não deve cuspir emergência como se fosse resposta; guardar a última resposta boa e deixar a boca inteligente responder de forma assíncrona quando voltar.

### Teatro e nectonologia do Marcus

Marcus ligou isto aos contos teatrais/jogos que funcionaram com o Goblin (palavras menores, uma cena por vez, placar 5 de 5) e ao conceito dele de emergência como **ter por onde fluir**: quando o canal principal entope, o sistema não deve bater numa parede de limite de busca, deve emergir por outro canal.

Desenho aceite para registar, sem virar busca ilimitada ruidosa — trocar parede por anéis de fluxo com margem:

1. Retrato quente, resposta imediata.
2. Segmentos do pulso: pendências, emergências, ligações, diff.
3. Excerto da Raven, o livro certo, chamado pelo sino.
4. Mesa/debate, quando a cena pede conversa maior, com placar.
5. Marcus decide, quando nenhum canal resolve; decisão dele vem primeiro.

A emergência fala em cena curta do teatro, por exemplo: "O rio grande demorou. Abri o canal pequeno. Aqui só passa pendência, emergência, ligação e diff. Queres que eu chame a Raven com o livro certo?" O dado rigoroso continua por baixo: fonte, dia, recorte e estágio no tooltip.

### Primeiro passo: organizar, e os 2 lugares

Marcus aprovou começar pequeno: primeiro **organizar as informações que já guardas**, sem mover nem apagar, e aos poucos vais organizando melhor onde colocar cada peça. Inventário pedido por peça: nome, onde mora, quem lê, fonte, estágio e próximo passo — retrato quente, segmentos do pulso, lacunas, ensino destilado, compilado, aprovações do clique Sim/Não, invocações do sino e patches.

Os 2 lugares confirmados por ele:

1. **Lista viva embaixo do chat** — o retrato quente em fichas curtas e clicáveis, como a Bancada/Teia Viva embaixo do widget: pendências, emergências, ligações, diff e observador notificado, com estágio no tooltip. É a cena, palavra menor.
2. **Livro de fundo, atrás da cena** — lacunas, ensino, compilado e excerto certo. Não aparece cru para o Marcus; é onde organizas e destilas o que depois sobe para a lista como regra aprendida, com placar.

Fluxo: o 2 alimenta o 1, o 1 mostra a cena, e quando o canal principal entope a emergência emerge do 1 para o 2 chamando a Raven, em vez de bater na parede.


## Goblin animado por estado — MVP com 2 animações (Marcus, 2026-12-12 22:17–22:22 -03)

Marcus mandou duas folhas do Goblin em T-pose/A-pose (frente, costas, lado; orelhas, wraps, bainha rasgada, pés com garras) e pediu para ver ele animado. Foram geradas duas animações a partir da folha, aprovadas por ele para envio à Raven:

- `goblin-observando.mp4` — estado padrão, parado no posto, olho atento, orelha farejando o pulso.
- `goblin-bravo.mp4` — emergência/erro, rosnado contido, orelhas para trás, garras abertas, pé batendo.

Pacote entregue no Drive em `02 - Mercurio para Raven`: `GOBLIN_ANIMADO_MVP_2026-12-12.md`, os dois MP4 e as duas folhas (`goblin-folha-tpose-a-pose.jpg` como matriz do personagem, `goblin-folha-construcao-variante.jpg` como construção; bolsinha/alças servem, adagas não — Goblin é auditor somente leitura, na mão dele cabem livrinho das lacunas, sino e peça do patch).

Máquina de estados pedida, no header do avatar onde já moram os patches, espelhada na Bancada embaixo do widget:

- `observando`: pulso normal, nenhuma emergência aberta, nenhum patch pendente.
- `bravo`: emergência do pulso, erro que virou lacuna, ou invocação `@Marcus` esperando decisão; volta sozinho ao `observando` quando a emergência fecha ou a lacuna é destilada.

Regras: a animação nunca mente, só mostra o estágio real do tooltip; troca de estado sem som repetido, com dedupe igual ao sino; respeitar reduzir movimento caindo para imagem parada; loop curto e leve com poster estático de fallback, gerando derivados leves dos MP4 se forem pesados para o header, sem alterar a matriz; clicar no Goblin abre o tooltip de estágios e não executa nada.

Prova de aceite: forçar emergência e ver o `bravo` no header e na Bancada; fechar e ver voltar ao `observando`; repetir o mesmo evento sem duplicar som nem notificação; relato com arquivos, commit e captura dos dois estados. Depois do MVP, próximos estados um por vez na mesma folha: lacuna anotando, patch pendente, aprendido com placar, invocando o sino.
