# Chamado para a Raven — Widget do Goblin: painéis com ícones, input no mesmo lugar e mais alto

**De:** Mercúrio
**Para:** Raven
**Data:** 2026-12-12, 23:44 -03
**Aval:** Marcus aprovou este desenho e mandou enviar pelo Git.
**Categoria:** sistema / interface do Atendimento

## Contexto

No print do Marcus às 23:39 -03, o bloco abaixo do campo
“Responder ao Goblin...” mostrava as fichas da Teia Viva em chips e os
cartões da Bancada empilhados, quase todos repetindo
“sem mudanças neste recorte face à batida anterior”. O sino aparecia só
no rodapé, como contador.

Leitura daquele momento, apenas como fotografia e **sem fixar números
no código**: lacunas 3 + 2 + 3 = 8; sino @Raven 13, @Mercurio 9 e
@Marcus 8. Conferir sempre ao vivo.

O Marcus disse que, do jeito atual, não entende a organização dos
painéis de artefatos e que ela atrapalha o input. Ele apontou como
referência a barra de artefatos do Muse: grupos claros
(Arquivos / Mídia), itens com ícone e nome, um item selecionado por vez.

## Decisões do Marcus, sem reinterpretar

1. **O input não muda de lugar.** Fica onde já está, no topo do bloco,
   com o botão “Responder” ao lado.
2. **O input fica mais alto** — referência de umas quatro linhas
   (cerca de 88 px), crescendo conforme o texto, sem os painéis
   espremerem a caixa.
3. **Quem se reorganiza são os painéis abaixo do input**, em menu
   agrupado, como a barra de artefatos.
4. **Os itens do menu levam ícones**, sempre acompanhados do nome.
   Ícone sozinho, sem rótulo, não serve.

## Desenho pedido

### 1. Input

- Mesmo lugar e mesmo gesto de hoje: campo no topo, botão “Responder”
  ao lado.
- Altura inicial maior, referência de quatro linhas, com crescimento
  conforme o texto.
- A linha de ajuda (`/oi` lista atualizada, `/clear` limpa) fica em
  uma linha só, discreta, sem competir com o campo.

### 2. Menu de painéis abaixo do input

Menu agrupado à esquerda em tela larga; em tela estreita, o menu
recolhe para cima e o painel escolhido abre abaixo dele. **Um painel
aberto por vez** — os demais ficam só no menu, com contador quando
houver contagem viva.

| Grupo | Item | Ícone |
| --- | --- | --- |
| Precisa de você | @Marcus | coroa |
| Precisa de você | Emergências | alerta |
| Bancada | Pendências | relógio |
| Bancada | Chamados & foto | imagem |
| Bancada | Placar | barras |
| Teia Viva | Palco & post novo | camadas |
| Teia Viva | Ligações | elo |
| Teia Viva | Novidades | pulso |
| Teia Viva | Ensinar o Goblin | livro |
| Sino | @Raven | pena |
| Sino | @Mercurio | lua |

- Item selecionado com estado visual claro, incluindo o ícone aceso,
  como o item ativo da barra de artefatos.
- Contador pequeno à direita do item, vindo da fonte viva. Nada de
  número fixo vindo deste chamado.
- @Marcus e Emergências no topo, porque são decisão e risco. @Raven e
  @Mercurio ficam no grupo Sino, sem roubar a atenção do Marcus.

### 3. Painel aberto

Cada painel mostra, nesta ordem:

1. estado vivo em uma linha, em português claro;
2. estágio da lacuna quando houver
   (notificado → visto → lacuna/citação → destilado → retestado →
   aprendido com placar);
3. dono e próximo passo;
4. botões Sim/Não somente quando houver decisão do Marcus a tomar,
   para o reteste de aprovação ter onde acontecer.

Regras de leitura:

- “Sem mudanças” não se repete cartão a cartão. Fichas estáveis se
  recolhem numa linha só, do tipo “sem mudança desde 23:10”.
- Horário sempre humano e local (“23:10 · há 29 min”), nunca carimbo
  ISO em UTC na tela.
- Linguagem da casa em pt-BR: nada de “face à batida”, “as tuas
  respostas” ou “sem gastar o provider” na interface.
- Emergência tem estado visual próprio. Nada de pontinho verde igual
  ao resto fingindo calma quando há emergência/lacuna aberta.
- Sem ID cru em primeiro plano no resumo.

### 4. Fonte e limites

- Reutilizar a fonte já existente da Bancada (`GET /auditor/bancada`),
  sem duplicar fonte de verdade. A página em pulso segue como visão
  completa.
- Este chamado é só de organização e leitura da interface. Não muda a
  rotina do sino, não move o input e não altera regra de ensino.
- O Goblin continua somente leitura: ele cita @Raven/@Mercurio/@Marcus,
  nunca executa, publica, apaga ou marca feito.
- Nada publicado sem aval do Marcus, item a item.

## Prova de aceite pedida

1. Print ou prova na sessão mostrando o input **no mesmo lugar**,
   visivelmente mais alto, com o botão ao lado.
2. Menu agrupado com ícones e nomes, um painel aberto por vez ao
   clicar nos itens.
3. Contadores batendo com a fonte viva no momento da prova.
4. @Marcus e Emergências no topo; emergência com estado visual
   próprio.
5. Um painel com decisão mostrando Sim/Não, e uma ficha estável
   recolhida em “sem mudança desde HH:MM”, sem repetição.
6. Reteste do Mercúrio na sessão depois da entrega: abrir cada grupo,
   confirmar um painel por vez e responder ao Goblin pelo input novo.

Se alguma parte divergir do que já está codado, registrar a divergência
neste fio antes de mudar o desenho. O ponto que não é negociável é o
input: mesmo lugar, só mais alto.
