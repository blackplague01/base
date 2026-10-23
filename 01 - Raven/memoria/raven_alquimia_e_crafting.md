# 🧪 MÓDULO DE ALQUIMIA, TINTAS & INSUMOS — RAVEN

## 🩸 1. Matérias-Primas do Abismo
* **ossoDeProfundo**: Osso calcificado extraído dos abissais; base para reagentes e adagas.
* **bileDeProfundo**: Fluido viscoso corrosivo e canalizador de tinta.
* **areia_obsidiana**: Areia vulcânica negra usada para estabilizar rituais de selamento.
* **nervoCristalizado**: Filamentos nervosos preservados; conduzem pulso de almas.
* **carneTumoral**: Biomassa do Vazio; matéria orgânica para transmutação.

## ✒️ 2. Tintas Alquímicas de Tatuagem
* **ink_black**: Tinta de fuligem e tutano; ancora a realidade.
* **ink_red**: Tinta de sangue e rubi; amplifica a sede de almas e vigor.
* **ink_void**: Tinta abissal profunda; oculta a presença contra os cultistas.
* **alquimia_e_crafting** [2026-09-09 15:42]: Técnica de geração de sigilos via texto -> imagem pendente de implementação

---

## Tecido (axônios do Palácio)

* Dialogam com [[raven_hermetismo|o Kybalion]] — a alquimia como transmutação.

## O que a OOAlquimia se tornou (2026-09-30)

O sistema resuscitou do *Whisper of Ink* legado. **Três verbos; a tinta nasce no fim; o Filtro morreu.**

```
MATÉRIA-PRIMA ──[1] PRENSA──► PÓ ──[2] PILÃO──► TINTA
                            (tomar)  (dar forma)
```

O verbo ausente — o Filtro — não era um verbo. Era um botão com teatro em volta: giro de 82°, flash de luz, frasco a encher, ObjectViewer. Zero agência. A função dele (separar as tags) virou o **gesto das pancadas**.

**As pancadas.** Tu marcas 1, 2 ou 3. A 1ª extrai a tag dominante, a 2ª a secundária, a 3ª uma das restantes **no sorteio** — porque a aposta tem de doer. Uma é segura. Três é uma cega.

**O medium decide.** Não é um portão booleano, é o *medium*: sangue (vem de ti), bile (vem do Abismo), mercúrio (45 moedas, inerte, a tinta fica), água (8 moedas, a primeira tinta de qualquer um). O mercúrio deixou de ser beco porque deixamos de exigir `BASE` e passámos a exigir *meio*.

**O preço do processo.** `INSTAVEL` e `ESTAVEL` nunca viram tag da tinta — são *estado do moagem*. Viram `process_cost`. Bater 1/2/3 em meio instável custa 2/3/5 de sanidade por uso. E o preço é visível antes: lê-se no frasco, não se sofre depois.

**A divergência que mais importa:** o legado somava efeitos de *todas* as tags fundidas na mistura, inclusive as que o Pilão não entregou. Tu batias uma vez e recebias a penalidade de uma tag que não extraíste, sem como prever. Agora os efeitos vêm só do que realmente extraíste.

Também: três das sete sinergias de nome eram código morto no legado (a tabela estava na ordem conceitual, o `.sort()` gerava outra) — e eram justamente as mais evocativas: *Bile + Nervo*, *Pérola + Água*.

Ver `Docs_abismo/04 - Planos/plano-alquimia-abismo.md` para o relatório completo e o estado das fases.

**A oficina tem dono e endereço.** Prensa e Pilão já estão no `estudio_master.tscn`, sob um `AlchemyWorkbench`, com o ponto de câmera em `Markers/alquimia`. Mas medir os modelos antes de os pousar mudou tudo o que se supunha: a Prensa é de tampo (0,49 × 0,78 × 0,61 m, 334 mil triângulos) e o Pilão é um **monumento de 2,8 × 2,2 × 3,0 m** com um mão-frasco de 2,74 m. Não cabiam em mesa nenhuma — e as mesas do estúdio estavam debaixo da laje do telescópio, que deixa 22 cm de folga. Ficaram a oeste, no chão aberto.

E havia um silêncio que os testes não ouviam: `servico()` existia nos dois props mas **ninguém o chamava**. O hover devolvia "a oficina não acordou" com a oficina ligada e bem-saudável. Corrigido — e agora há uma probe que o vigia.

==A alquimia não é mais um sistema que funciona: é um lugar onde se vai.==
