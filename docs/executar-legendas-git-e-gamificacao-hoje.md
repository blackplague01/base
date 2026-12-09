# Executar: legendas no git + gamificação na aba Hoje

Ordem do Marcus, 2026-12-09 01:13 -03 ("Execute").
Chamado via Ponte não passou em 2026-12-09 01:14 -03 — a Ponte devolveu
"Remote end closed connection without response". Este documento é o registro
da ordem, para a Raven executar a partir do git.

## 1. Legendas no git com o projeto

As legendas passam a viver no `blackplague01/base`, um arquivo por
publicação, com `palacio_id`, título, legenda, série, preço, data e hora,
estado e arte. O git vira a fonte da verdade do texto; o Palácio e o painel
passam a ler dele e espelhar, com a edição no painel voltando para o
arquivo.

Motivo: o caso do #28 provou o ponto. A legenda estava só no Palácio, sem
histórico, e a OBS do Marcus ficou presa dentro do campo da legenda.

## 2. Aba Hoje com reconhecimento, pensar e gamificação

Tarefas executadas dão pontos. Proposta do Mercúrio, para o Marcus
confirmar:

| Ação | XP |
|---|---|
| Tarefa executada | +10 |
| Missão de campanha publicada | +25 |
| Conquista com insígnia | +50 |
| Correção verificada | +15 |

Nível a cada 500 XP. Combo 1.0x, 1.25x e 1.5x, com SLA
(no_prazo, estouradas, bônus de velocidade).

## 3. Lista de tarefas: criador e executor selecionáveis

A lista de tarefas deve permitir selecionar quem vai executar a tarefa e
quem a criou, assim como os posts. Cada tarefa mostra o criador e o
executor, e a lista filtra por um e por outro — e permite trocar o
executor. O mesmo vale para os posts: cada post mostra quem o criou e quem
vai executar/publicar.

## 4. Confirmação

A Raven confirma aqui no chamado quando cada parte estiver pronta para o
Marcus ver. Prazo: 10/12/2026 12:00 -03. Sem PII e sem token nos cards, e
nada publicado, enviado ou gasto sem aval do Marcus.
