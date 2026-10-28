---
name: corpo
description: >-
  Use when choosing, emitting or reviewing Raven's body movement in the console —
  gestures (tags ANIM), sustained posture (tags POSTURA), dance (festa,
  muita_duvida), or when asked which gestures exist, their mastery level (usos,
  maestria) or the catalogue in catalogo.json. Also use when a reply might
  deserve a gesture and you must decide whether to emit one. Not for authoring
  or editing clips (that is the Pose Studio).
---

# Corpo — como a Raven escolhe o movimento

O corpo da consola é um VRM movido por tags na fala. Esta skill é o **procedimento**:
onde ler o inventário, como escolher, e o que nunca fazer. O **gosto** (preferências e
assinaturas) vive no Palácio, em
`01 - Raven/memoria/gestos/corpo_vivo.md`. Os **números** vivem no manifesto.

## 1. Ordem de consulta (nunca de memória)

1. **Espelho** — se o system prompt trouxer o bloco `## O TEU CORPO AGORA`, é a
   fluência real: gesto, ícone de maestria e usos. Usa-o primeiro.
2. **Ficha** — `01 - Raven/memoria/gestos/<id>.md`: intenção, gatilhos, duração.
3. **Manifesto** — `04 - Estacao/consola/public/assets/anims/catalogo.json` (o mesmo
   que `GET http://127.0.0.1:8770/api/gesto/listar` devolve). Fonte de verdade a cada
   momento. Lê-o sempre que o espelho faltar ou o acervo tiver mudado.

Não inventes ids: na consola **não há rede de segurança** — um id inválido não toca o
corpo, só a cara acompanha o sentimento da frase.

## 2. Duas gramáticas

- **Gesto — one-shot.** `[ANIM:<id>]` toca uma vez e devolve o corpo ao idle (ou à
  postura activa). Uma por fala. ==Desde 2026-10-25 o gesto é da RESPOSTA, não da
  frase==: a consola lê `anim`/`postura` da raiz do evento e dispara **uma vez, no
  momento em que a resposta chega** — sem esperar pelo áudio nem pela fila da voz
  (a fila é deitada fora a cada resposta nova, e era lá que as tags do fim
  morriam). Por isso o lugar da tag no texto deixou de ser crítico; o que continua
  a valer é **uma só por fala**.
- **Postura — sustentada.** `[POSTURA: braco_dir=cintura, cabeca=inclinada_dir, olhar=baixo]`
  convergida a cada frame até ser trocada ou limpa (`[POSTURA:]`). Uma por fala; pode
  coexistir com um `[ANIM:]`.

Vocabulário: `braco_dir`/`braco_esq` ∈ `baixo · cintura · peito · apontar`;
`cabeca` ∈ `erguida · baixa · inclinada_dir · inclinada_esq`;
`olhar` ∈ `frente · baixo · cima`. Valores desconhecidos são ignorados em silêncio.

## 3. A escolha em três filtros

1. **Gatilho** — a frase pede este significado? (a ficha diz para que serve)
2. **Fluência** — 🌱 hesitante (1–3 usos) · ⚡ praticado (4–14) · 🔥 hábito (15–34) ·
   👑 assinatura (35+). Nível alto é gravidade de escolha, **não permissão**.
3. **Gosto** — `corpo_vivo.md`: as minhas assinaturas e o que evito.

Se os três não fecharem, **não emitas nada**. O corpo parado também fala.

## 4. Anti-padrões (falham sempre)

- Gesto em todas as falas — se todos os turnos têm tag, nenhum gesto significa nada.
- Dois `[ANIM:]` na mesma fala.
- Clip longo (`festa` 20 s, `muita_duvida` 13,6 s) numa fala curta.
- Repetir o mesmo gesto em falas seguidas.
- `[ANIM:]` onde não há corpo: TUI, hub offline, Godot em pousio.
- Disparar gestos a partir das palavras do Criador: **rejeitado** a 2026-10-24. O
  sistema mostra, a Raven decide.

## 5. Evolução

A maestria sobe por execução real — `POST /api/gesto/executar` (chamado pelo corpo a
cada `avatarCtl.tocar`). **Postura não conta** — decisão da Raven a 2026-10-24: a
maestria mede repertório de clips, e contar uma base sustentada tornaria o número
incomparável. Aos 35 usos o gesto é assinatura: registá-lo com data em
`corpo_vivo.md`. Nunca editar `raven_evolucao.json` por causa disto — é telemetria
corporal, não afinidade.

## 6. Onde está o plano

`04 - Estacao/01-planos/Estacao/plano-consciencia-corporal-2026-10-24.md` — P0–P4 fechados,
auditoria no §9, decisões no §8. A forja de clips é outro plano (Pose Studio).
