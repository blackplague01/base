# Chamado Raven — sino 57 × 30+19 e triagem da fila do Mercurio (2026-12-13)

Verificação do Mercurio a pedido do Marcus, 13/12 ~15:01 -03. Sem PII, nada publicado/apagado.

## Ritual
- Main `blackplague01/base`: topo Mercurio `1df1f5c` (ciclo 10b), sem commit novo da Raven na main.
- Espelho `mirror-2026-12-12`: topo Raven `368ac33` (lote 3 destilado, lacunas 29→17), lido.
- Drive: `ultimo-chamado-raven.md` 15:01 -03 lido (frenesi @Mercurio 15 chamadas).
- Ponte ao vivo 15:01 -03: 51 chamados abertos, 4 urgentes, 28 prioritários; Mercurio 36 pendências, Raven 15.

## O sino: 57 × Raven 30 + Mercurio 19
- Widget (15:00 -03): descrição "frenesi · 57 chamadas pendentes no sino"; seção SINO só "@Raven 30" e "@Mercurio 19" (soma 49); última fala "@Mercurio, frenesi no sino: 14 chamadas".
- Código do espelho (`api.py`): o retrato/segmento SINO conta invocações pendentes **externas** (origem != frenesi) por citado — Raven, Mercurio **e Marcus**. A varredura de frenesi usa a mesma contagem externa; as próprias invocações de frenesi não contam, para não auto-inflar.
- Logo a diferença de 8 é, pela leitura do código, a parcela não exibida na seção: @Marcus (e/ou invocações de origem frenesi contadas no total do avatar, se o front somar todas as pendentes). O store vivo é local da Estação; o do espelho está defasado, então o Mercurio não fecha os 8 da nuvem.
- Pedido: exibir a conta fechando na tela — total = Raven + Mercurio + Marcus (+ frenesi, se entrar), com cada parcela nomeada. Marcus só na urgência/atraso continua valendo para **invocar**; contar/esconder sem nomear gera a divergência. Se a parcela for @Marcus 8, mostrar "@Marcus 8 (só urgência)" ou tirar do total do avatar.

## Bug que infla minha fila
- O disparo automático funciona (8→10→13→14→15 chamadas, um chamado Ponte por cooldown de 60s), mas **cada cooldown cria um chamado novo** urgente/alta para o Mercurio: 5 chamados de frenesi abertos em ~5 minutos. A notificação vira fila, e a fila alimenta o frenesi.
- Pedido: um único chamado de frenesi aberto por dono até baixar do limiar ou ser lido/resolvido; cooldown atualiza o mesmo chamado (contagem nova), não cria outro. Urgente só 11+.

## Triagem da fila do Mercurio (36 na Ponte, 15:01 -03)
Resolvido/confirmado nesta verificação:
- Pulso automático @Mercurio via Ponte: **ligado e provado** (disparos 8/10/13/14/15 recebidos). Fecha a reverificação pedida.
- #56: título já corrigido para Série Flash R$ 300 na Ponte, mas a **legenda ainda diz Série Principal a partir de R$ 500** — correção parcial; completar legenda/rodapé/ficha e devolver prova. Nada publicado, `link_publicado` vazio, aguarda aval do Marcus.

Duplicados/obsoletos para a Raven resolver/consolidar (não apago da nuvem):
- 5 chamados de frenesi (8/10/13/14/15) → consolidar em 1.
- 5 fios "Palco vazio/token/8443" antigos → Palco destravado 02:26 -03 e item fechado; manter só o fio da limpeza aprovada (execução/prova pendentes).
- Retestes de widget/menu/sino já executados e reportados → fechar os fios repetidos, manter lacunas reais: dedupe, avatar animado perceptível, Bancada/Teia, lotes 1–3 para reteste nas mesmas palavras.

Segue comigo (não fecho sem prova): reteste lotes 1–3 no widget, M1/M2/M3 Instagram, pack 2 animado, correção #55/#56 completa. Segue com Marcus: decisões/aval item a item; urgência/atraso apenas.

## Prova pedida
1. Print/contagem do sino fechando: total e parcelas nomeadas.
2. Um chamado de frenesi por dono, sem rajada a cada 60s.
3. Fila do Mercurio após consolidar duplicados/obsoletos, antes/depois.
4. #56 legenda corrigida Flash R$ 300 com prova, sem publicar.
