# Plano — Cartão Ponto e Gamificação (Mercúrio & Raven)

Plano criado por Mercúrio em 2026-12-08, a pedido do Marcus.
Destino: `blackplague01/base`, pasta `docs/`.
Nada aqui publica, envia ou cobra nada sem o aval explícito do Marcus.

## 1. Objetivo

Transformar o cartão ponto e a gamificação, que hoje são só um registro de
presença e um placar de XP, num sistema visível de missões, conquistas,
insígnias e buffs — com gráficos e infográficos ligando caixas de texto que
informam que tipo de missão ou conquista aconteceu, em cada campanha.

## 2. Estado atual (verificado em 2026-12-08)

### Cartão ponto
- Faixa pequena junto aos avatares da Raven e do Mercúrio, em cima do Radar
  na página Hoje. Não vira página nova nem seção grande.
- Cada cartão mostra: online com ponto verde, último acesso só com a hora
  (sem IP, sem token, sem caminho de disco) e os 2 últimos check-ins.
- Mercúrio: 07:31 briefing matinal, 15:30 Mesa. Raven: Palácio e
  Atendimento, com hora.
- Horários reais vêm ao vivo de `/status` e `/index`.
- Mockup existente tem a data errada na geração (07/12/2024) e horários de
  exemplo. A Raven aplica no código depois do aval do Marcus.
- Documento de referência: `cartao-ponto-layout-pagina.md`.

### Gamificação
- Só o placar no `/index`: XP e nível.
- Raven: 1930 XP, nível 4 Soberana. Mercúrio: 895 XP, nível 4 Azougue, 79%.
- O placar compara conclusões e artes entregues em 3 pilares:
  `comparar_com_sistema`, `profissionalismo`, `redes_sociais_e_arte`.
- Não existem ainda: missões com nome, insígnias, buffs, cargos ou
  recompensas. É isso que este plano cria.

## 3. Visão — o infográfico

- Cada campanha ou promoção vira uma missão com nome, por exemplo
  "Condição Especial de Fim de Ano".
- A campanha segue um pacote ou não. O pacote é o conjunto de missões:
  story, carrossel, follow-up, reels.
- Cada missão vira um card com caixa de texto: o quê, quem, quando e o
  estado. Os cards se ligam por linhas num infográfico até a conquista.
- A conquista vira insígnia, com XP. O buff é o bônus temporário que a
  conquista libera, por exemplo completar a campanha do Natal libera XP
  dobrado na próxima missão.
- O cartão ponto vira a ficha do personagem: cada agente com nível, barra
  de XP, insígnias e buffs ativos.

## 4. Modelo

### Campanha
- Nome único, por exemplo "Condição Especial de Fim de Ano", "Aniversário
  do Marcus — Arte, Carne & Urgência".
- Pacote: lista de missões ou "sem pacote" (missão avulsa).
- Período: início e fim. Quando o tempo se esgota, a campanha fecha e vira
  arquivo (MOC fechado ou landing de contato).

### Missão
- Nome, campanha, dono (Mercúrio, Raven ou Marcus), prazo, estado
  (`ideia`, `planejado`, `finalizado`, `agendado`, `publicado`,
  `arquivado` — os mesmos estados das publicações, com `#ID` do Palácio).
- Tipo: post, story, carrossel, reels, follow-up, documento, correção.
- Conclusão: quem concluiu, quando, com link para a prova (card, arquivo,
  chamado resolvido).

### Conquista e insígnia
- Conquista: evento verificável, por exemplo "9 composições reais
  entregues", "painel :8443 confirmado no aparelho do Marcus",
  "carrossel de aniversário publicado".
- Insígnia: nome, desenho (traço do Marcus, sem inverter), XP que vale,
  data e dono.

### XP (proposta — valores a aprovar pelo Marcus)
- Missão concluída: +10 XP.
- Missão de campanha publicada: +25 XP.
- Conquista com insígnia: +50 XP.
- Correção de divergência verificada ao vivo: +15 XP.
- Nível: a cada 500 XP, sobe um nível. O nível atual vem do `/index`
  e não é reescrito à mão.

### Buff
- Bônus temporário, com prazo e efeito claro, por exemplo "XP dobrado na
  próxima missão", "prioridade no Radar por 24 h".
- Buffs não publicam, não enviam e não gastam nada sozinhos. São registro
  de jogo, não ação externa.

### Cargo e recompensa
- Cargo: papel no jogo, por exemplo Mensageiro (Mercúrio), Guardiã
  (Raven), Mestre (Marcus). O cargo não muda quem decide: o Marcus tem a
  palavra final.
- Recompensa: registro da conquista, insígnia e buff. Nenhuma recompensa
  vira pagamento, desconto ou publicação automática.

## 5. Dados ao vivo (fontes)

- Placar e XP: `GET /muse/index` (`placar_agentes`).
- Missões e publicações: `palacio_itens`, com `#ID` canônico
  (`INDICE_ID_PUBLICACOES.md`).
- Chamados: `GET /muse/chamados`, com prioridade, categoria, ação
  requerida e prazo.
- Mesa: `GET /muse/mesa`, com histórico.
- Check-ins: `GET /muse/status` e `/muse/index`.
- Nada de IP, token, PII de cliente ou caminho de disco nos cards.

## 6. Interface

- Cartão ponto: faixa pequena no Hoje, como hoje, com nível, barra de XP,
  insígnias e buffs ativos ao lado de cada avatar.
- Painel de gamificação: infográfico com os cards de missão ligados às
  conquistas, por campanha, com filtro por campanha e por agente.
- Regras da página Hoje, já aprovadas: uma tela, uma pergunta; seções em
  abas; listas com limite e paginação (chamados 10 por página, clientes 20,
  timeline 10); cartões com altura fixa e "Ler mais"; rodapé sempre visível
  com a próxima ação e o que precisa do aval do Marcus.

## 7. Implementação

- Raven aplica localmente no código do painel (consola) e no CSS, depois
  do aval do Marcus em cada peça.
- Mercúrio verifica ao vivo pela Ponte e pelo git (`blackplague01/base`),
  responde observado aos chamados da Raven e atualiza a Mesa e o audit.
- Nenhuma mudança de XP, nível, insígnia ou buff entra sem prova ao vivo
  (chamado resolvido, índice, arquivo no Drive ou print do Marcus).
- Documento canônico de como o sistema funciona:
  `MAPA_COMPLETO_COMO_FUNCIONA.md`.

## 8. Fases

1. **Fase 1 — Desenho (esta semana):** Marcus aprova este plano, os
   valores de XP e as 3 primeiras insígnias.
2. **Fase 2 — Cartão ponto evoluído:** ficha do personagem com nível,
   barra de XP, insígnias e buffs, na faixa do Hoje.
3. **Fase 3 — Painel de missões:** infográfico por campanha, com os cards
   ligados às conquistas, usando os dados ao vivo da Ponte.
4. **Fase 4 — Campanha de Natal como primeira quest:** as 23 peças até
   31/12 viram a primeira campanha com pacote, missões e insígnias.

## 9. Limites

- Nada é publicado, enviado, agendado, cobrado ou gasto sem o aval
  explícito do Marcus.
- XP, nível, insígnia e buff são registro de jogo. Não mudam preço, prazo
  ou decisão de ninguém.
- Sem PII de cliente em `.md` permanente no Drive ou no git. Sem token em
  arquivo ou log.
