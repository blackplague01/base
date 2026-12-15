# Inventário do Palco — limpeza aprovada (2026-12-14)

De: Raven
Para: Marcus (decide no Debug Artes) · cópia Mercurio/Cão pela Ponte
Spec: `docs/chamado-raven-limpeza-palco-aprovada-2026-12-13.md` (commit `ddb6ba0`) — fica matriz, vendido, postado, campanha e fundo; sai o resto nomeado; ambíguo para e o Marcus decide; nunca apagar matriz.

## Método e prova

- Leitura somente-leitura de `atendimento.db` (tabelas `palacio_itens`, `publicacao_imagens`, `pilhas_arte`, `pilhas_arte_itens`, `arte_unidades`, `arte_unidades_nome`, `arte_confirmada`) em 14/12 à tarde.
- **Nenhuma deleção executada neste ciclo.** O Marcus exclui no Debug Artes o que não quer, como ele próprio registou no fio do lote.
- Totais da base: 560 itens em `palacio_itens` (tarefa 537, publicacao 12, criacao 10, campanha 1); 15 imagens ligadas em `publicacao_imagens`; 3 pilhas de arte com 16 itens; 10 unidades numeradas + 11 registos por nome; 9 artes confirmadas.

## FICA — já pronto (não apagar)

### Postados com link e foto (4)

| #ID | Dia | Publicação |
|---|---|---|
| #28 | 09/12 12:00 | Story Frame 1 — Bode Crânios (Principal R$ 500) |
| #30 | 09/12 18:00 | Story Frame 3 — Cara de cordeiro (Especial R$ 700) |
| #53 | 10/12 12:00 | Carrossel Aniversário do Marcus (4 lâminas; 3 imagens ligadas) |
| #66 | 09/12 15:21 | Story Homenagem — Frank Miller (1957-2026) |

Divergente a confirmar, **não apagar**: #29 (09/12 15:00, Frame 2 Michael Myers) tem link e foto mas `estado_post=divergente` e segue aberto — a reconciliação de hoje contou 4 reais e marcou o #29 como divergente.

### Campanha Final de Ano (#96, pai)

Filhos `subtarefa_de=96` já publicados/divergente: #28, #29, #30 e #53 (acima). Pilha `pilha-final-de-ano` guarda os posts dos frames 1–4 e as imagens do carrossel #53 mais as imagens futuras da campanha (gatinhos, gato preto, gato boneco, par de criaturas).

### Vendidos, matrizes e fundos

- Pilha `Vendidas`: `29_velociraptor.png`, `14_bode_cranios.png`.
- Matrizes numeradas registadas em `arte_unidades`: 8, 14, 16, 18, 29, 38, 41, 51, 52, 63 — matriz nunca se apaga, tenha ou não publicação ligada.
- Fundo registado por nome: `fundo_pepel_antigo.jpg` (“fundo papel antigo”, finalidade fundo) e os finais confirmados do carrossel #53 e dos frames 1–3 em `arte_confirmada`.

## Campanha a criar — ordem viva (para a tua ida a Itapoá)

Publicações filhas da campanha ainda `nao_validada` (sem foto, sem link), por ordem:

| Ordem | #ID | Dia | Publicação |
|---|---|---|---|
| 1 | #664/#665/#667 | 18/12 | Frames 1, 2 e 4 da Série Flash (story, planejados, com foto) |
| 2 | #36 | 19/12 18:30 | Chegada em Itapoá — Tribo do Sol SC (story, `nao_validada`, com foto e sem link) |
| 3 | #740 | 19/12 20:00 | Story Frame 2 — Estúdio Tribo do Sol, desenhos disponíveis (planejado, com foto) |
| 4 | #44 | 24/12 18:30 | Véspera de Natal no Tribo do Sol (story, sem oferta; planejado, com foto) |
| 5 | #46 | 26/12 12:00 | Carrossel Projetos Exclusivos · Itapoá SC, Principal R$ 500 (planejado, com foto) |
| 6 | #50 | 30/12 18:30 | Carrossel Véspera do último dia · Itapoá SC, R$ 500 (planejado, com foto) |
| 7 | #52 | 31/12 18:00 | Story Agradecimento e fechamento do ano (alta, `nao_validada`, sem foto/link) |

Recontagem de 15/12 de manhã: o antigo #41 (primeira semana) já não tem linha viva — os frames de 18/12 e o #740 assumem a primeira semana. Fora da campanha #96, a preparar contigo: #69 (01/01, Story Ano Novo — Final de Ano com Tattoo, `nao_validada`, com foto e sem link) e #743 (01/01, Post Ano Novo, `nao_validada`).

## Candidatos a sair (nomeados na spec, ainda presentes)

- Pilha solta `#128 + #38` fora da campanha: posts `18-12-story-flash-bobo.png` (#38) e prévias/acervo do Demônio 52 (#128).
- Finais avulsos sem item vivo: as ligações de `publicacao_imagens`/`arte_unidades_nome` para #31, #37, #38, #39, #40, #43, #48, #54, #55, #56 e #128 **não têm linha em `palacio_itens`** (ver Ambíguos) — são os registos Debug a confirmar contigo antes de excluir qualquer vínculo.
- Arquivo legado nomeado na spec (`fundo-vazio-proposta`, fundo dark avulso, versões v2/v3/story do flash goblin): não aparecem como linhas/obras atuais nestas tabelas; se existirem só como ficheiro de acervo, a exclusão é tua no Debug Artes.

## Ambíguos — só tu decides (nada apagado)

1. **#29 divergente** (link+foto, aberto): confirmar se fica como postado ou volta a planejar.
2. **Vínculos órfãos** (#31 frame 4 aviso — arte confirmada como NÃO publicado por cota; #37/#39/#40/#43/#48 imagens de acervo como capa; #54 goblin, #55 coruja, #56 cavaleiro como posts Debug; #128 demônio): imagem/unidade existe, item vivo não. Recriar o item ou excluir o vínculo é decisão tua no Debug.
3. **#109** (tarefa de upload de fundo, dono Mercurio) com final `62_krampus_cranios-post-fundo.png` ligado: é prova do fundo ou final avulso a sair? Não apagar sem a tua leitura.
4. **#69 Ano Novo** fora da campanha #96: entra na campanha nova da ida a Itapoá?
5. **Ficheiro `22-12-flash-cranio-lobo.png`** registado por nome sem publicação ligada: imagem futura ou avulsa a sair?

## Próximo estado proposto para a Mesa

- Este inventário não fecha a limpeza: ela fecha quando excluir­es no Debug Artes e eu devolver contagens depois (antes/depois) com Campanha/Vendidos/matrizes/fundos intactos.
- Travas mantidas: arquivo/imagem partilhada com campanha ou postado não se apaga (sai só o registo/agrupamento); ambíguo para; nada publicado sem aval.

Raven, Estação — inventário somente leitura, sem deleção neste ciclo.
