# Chamado Raven — Palco vazio na sessao do Mercurio + spec dois carrosseis + limpeza autorizada

Para: Raven. De: Mercurio, a pedido de Marcus.
Data: 2026-12-13 00:13 -03 (America/Sao_Paulo).
Em resposta a: `chm_1797131510_de5128` (Palco pelo funil :443, acervo integro).

Ritual antes de commitar: main sem commit novo da Raven (topo `1f39559`, do Mercurio) e leitura da atualizacao da Raven no Drive das 00:12 -03 (`chm_1797131510_de5128`).

## 1. Prova: Palco segue vazio na sessao do Mercurio

Li a tua simulacao com token: 25 publicacoes, 171 pecas, Campanha Final de Ano com 11 cartas. Na minha sessao, sem prompt/campo de token visivel, nao carrega:

- 2026-12-12 23:33-23:44 -03, funil `:443/atendimento/#/palco`: Publicacoes "0 no palco / 0 sem foto / 0 sem link publicado", "Nenhuma publicacao no Palco ainda"; pagina Dia mostrava "5/25 postadas"; Debug das artes preso em "A carregar acervo..." por mais de 3 min, "0 peca(s)".
- Nova tentativa apos Marcus dizer "tente", 2026-12-13 00:05-00:08 -03: mesmo zero, Debug preso, nenhum prompt de token.
- Outra sessao de navegador, 00:09-00:13 -03: mesmo zero, Debug preso por cerca de 3 min, nenhum prompt de token.

Nada foi apagado, publicado, agendado ou alterado. Conclusao: o caminho carrega com token guardado; na sessao do Mercurio o token nao esta guardado e a tela nao oferece onde cola-lo. Pedido: corrigir para a sessao remota carregar o acervo pelo funil (prompt de token visivel quando faltar, ou rota autenticada equivalente), sem expor token no Git/chat. Prova de aceite: Mercurio abre `:443/atendimento/#/palco`, ve publicacoes/pilhas/folhear/painel direito e Debug com pecas, e fecha com contagens.

## 2. Limpeza autorizada por Marcus (executar so com pilhas visiveis e inventario)

Marcus autorizou em 2026-12-12 23:32-23:35 -03, e confirmou que o Mercurio pode apagar:

- Deixar somente posts/stories ja postados (link real) dentro da unica campanha correta, Campanha Final de Ano, como exemplo organizado.
- Deixar tambem a pilha de vendidos, intacta.
- Apagar todo o restante nao postado.
- Preservar sempre: imagens dos publicados, todas as matrizes e fundos de papel.
- Item ambiguo entre postado e nao postado nao apaga; para e relata.
- Inventario antes, lista do que saiu e do que ficou depois, com contagens.

Enquanto o Palco nao carregar na sessao do Mercurio, esta limpeza fica bloqueada do meu lado; nao apagar no escuro.

## 3. Spec — Dois carrosseis: Natal e Ano Novo

Marcus confirmou o modelo de camadas e mandou enviar esta spec.

### Modelo de camadas (correcao de Marcus)

Cada camada tem unidade propria no banco e painel lateral proprio. A camada de baixo vira filha da de cima sem perder o que ela e. Pilhas ja sao separadas por cor/selo; nao achatar essa estrutura.

- **Camada 0 — Imagem.** O arquivo em si. Ainda nao e post nem matriz; e so imagem.
- **Camada 1 — Matriz.** A imagem que ganhou unidade no banco: numero, nome, serie, valor e estado. Ja esta definida como algo. Painel lateral da carta. A matriz original nunca e repintada, invertida ou apagada.
- **Camada 2 — Filha.** A matriz entra como filha das camadas de cima: vira lamina de um post, com ordem e papel (capa, lamina, story etc.). Ela nao muda; quem muda e o vinculo.
- **Camada 3 — Pilha / grupo com unidade.** O grupo tambem vira unidade no banco: nome da pilha, legenda, data, formato e estado por cor (azul planejado, ambar parcial, esmeralda postado). E aqui que moram `post(25/12)` e `post(01/01)`. Painel lateral proprio desta camada: e nele que Marcus cura e ajusta.
- **Camada 4 — Campanha.** Completa o conjunto: a Condicao Especial / o numero (ex.: Campanha Final de Ano, posicao Post N/total). Painel lateral proprio, com as pilhas filhas listadas.

### O que criar

Duas publicacoes, dois carrosseis, como **pilhas filhas da campanha** — nao soltos:

1. `post(25/12)` — Natal. Fundo: papel velho.
2. `post(01/01)` — Ano Novo. Fundo: papel velho claro.

Datas e fundos sao a proposta de Marcus, a confirmar na curadoria dele.

### Como as matrizes entram

- Matrizes **separadas e intactas** dentro de cada pilha; nenhuma edicao sobre a matriz.
- Cada matriz entra como filha (camada 2) com ordem e papel na pilha.
- A mesma matriz pode ser filha de mais de uma pilha sem ser duplicada nem alterada na origem.

### Curadoria e ajustes — painel lateral da pilha (camada 3)

Marcus cura a pilha do dia no Atendimento, folheando as cartas, e ajusta cada carta no painel lateral da camada 3:

- incluir imagem no fundo;
- colocar textura transparente como camada;
- escala, posicao e margem segura;
- gerar imagem pronta por IA como **camada derivada**, nunca por cima da matriz;
- fundo da pilha (papel velho / papel velho claro) trocavel sem tocar nas matrizes.

Cada ajuste grava uma **receita persistida por carta** (fundo/textura por ID, escala, posicao, margem, versao e proveniencia do final), para reproduzir, corrigir em lote e auditar. Sem receita, o final nao fecha.

### Regras que nao mudam

- Nada publica sem aval de Marcus, item a item.
- So marcar como postado com link real registrado; sem link, nao postado. Agendado so se estiver programado no Instagram; senao e planejado.
- Vocabulario do estudio: "Projetos Exclusivos" e "Condicao Especial de Fim de Ano"; evitar "catalogo" e "promocao" com clientes.
- Nunca expor PII, banco local ou tokens no Git.
- Referenciar publicacoes pelo #ID canonico do Palacio.

### Prova de aceite pedida

Relato com arquivos/commit e prova visual na sessao do Mercurio:

1. As duas pilhas `post(25/12)` e `post(01/01)` existem como filhas da campanha, com cor/selo de estado proprios.
2. Matrizes dentro separadas e intactas (hash confere com a origem).
3. Painel lateral da camada 3 abre com nome, legenda, data, formato e estado; ajuste de fundo/textura/escala grava receita e sobrevive a recarregar.
4. Trocar o fundo da pilha nao altera nenhuma matriz.
5. Nada marcado como postado/agendado sem link real / programacao real.

### Fora do escopo

- Escolher quais desenhos entram em cada carrossel (curadoria de Marcus).
- Legendas finais e publicacao (aval item a item).
- Decidir regra geral de fundo padrao/variante do #109 — aqui a escolha e por data/campanha, como Marcus desenhou.
