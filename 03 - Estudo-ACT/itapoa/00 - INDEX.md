# Itapoá — ACT 039/2026 · Professor de ARTE

> **O que é isto:** a frente do **primeiro** certame — Edital ACT nº 039/2026, prova a **22/11/2026**. Aqui vivem os **produtos do treino** (simulados feitos, caderno de erros, aulas narradas, livro), não matéria-prima de curadoria.
> **Não confundir com:** `material a ser curado/` (porta de entrada de material bruto), com o **Memorial** (a doutrina curada) nem com `../garuva/` (a segunda frente, prova a 29/11/2026).

## O que tem aqui

| Caminho | O que é |
|---|---|
| `simulados/` | As provas de treino. `completos/` = feitas · `novos/` = aguardando · `INDEX.md` = estado e próximo passo |
| `erros_act_2027_arte.md` | O **Caderno de Erros** — cada erro cometido, com âncora e frase literal da ficha |
| `tiro_curto_vespera_act_2027_arte.md` | **Tiro Curto de Véspera** — 51 perguntas diretas de evocação ativa (*Active Recall*) sem opções, com resposta oculta para queima rápida de memória |
| `jogo/` | **O Caderno Vivo** — o jogo de treino (HTML/JS, abre com duplo clique): parear campo→elementos, colunas (sentir × julgar) e a palavra literal. Munição em `jogo/itens.js`, progresso no `localStorage`. Documento vivo, com as regras e o diário de sessões: `jogo/README.md` |
| `aulas/` | **As seis aulas faladas** — prosa escrita para o ouvido (sem páginas, sem listas), narrada em `audio/aulas/`: **01 Fundamentos** 7,8 min · **02 LDB** 7,6 · **03 ECA** 8,7 · **04 Arte** 11,3 · **05 História da Arte** 4,7 · **06 Os meus erros** (12/11, os 32 erros do Caderno reorganizados nos sete mecanismos; ~46 min no total). Fonte em `aulas/*.md`, voz por `python narrar_aula.py`. **É aqui que se aprende**; o caderno é para consultar |
| `caderno_estudo_act_2027_arte.md` | **A ficha de consulta** — as cinco fichas em versão de impressão (8 190 palavras, 132 citações, 59 ponteiros de página). ==Não é aula==: as secções 2 e 3 são a letra da lei e a 4 abre com índice de páginas. A divisão das três peças está no topo do próprio ficheiro |
| `livro/` | **O livro para imprimir** — `caderno-act-2027-arte.pdf`, **39 páginas A4** com sumário paginado e rodapé numerado. Monta-se das cinco aulas + a fonte do caderno + o capítulo dos erros: `python livro/construir.py` (gera o HTML), imprime-se, e `python livro/numerar.py passagem1.pdf` escreve os números do sumário na segunda passagem. Fontes editáveis: `livro/00-abertura.md`, `06-erros.md`, `99-apendice.md` |
| `fichas/` | As cinco fichas de consulta + o MOC, o Plano de Estudos e o Protocolo de Simulados — em espelho do Memorial |
| `audio/` | A voz das aulas: `.mp3` e `.wav` em `audio/aulas/`, gerados por `narrar.py` e `narrar_aula.py` |

> **Nota operacional:** os scripts (`narrar.py`, `narrar_aula.py`, `livro/construir.py`) calculam os caminhos a partir da própria pasta, pelo que funcionam de qualquer sítio. O `jogo/app.js` referencia `../audio/aulas/` — as duas pastas vivem juntas aqui, e a relação mantém-se. ==Se um dia moveres o `jogo/` sozinho, o áudio parte.==

## O método (no Memorial)

- **[[protocolo_simulados_act_2027|Protocolo de Simulados]]** — como montar, conferir e arbitrar uma prova.
- **[[moc_estudo_arte_act_2027|MOC de Estudo ACT 2027]]** — o mapa que roteia qualquer pergunta de estudo.
- **[[plano_estudos_act_2027_arte|Plano de Estudos]]** — oito semanas, o cronograma e as fontes.
- As **fichas** ([[ficha_arte_proposta_itapoa|Arte]] · [[ficha_ldb_arts_3_12_14|LDB]] · [[ficha_eca_8069|ECA]] · [[ficha_fundamentos_proposta|Fundamentos]] · [[ficha_historia_arte_linha_tempo|História da Arte]]) — as cinco fontes de toda questão.

## O ciclo

```
simulado em novos/ → resolver 2h → conferir com a Raven
   → erro entra no Caderno → arquivo migra novos/ → completos/
   → INDEX atualizado → reverter erros de memória antes da prova
```

**TIPO** [2026-10-13] Pasta criada para dar lar próprio aos produtos do treino, que antes moravam indevidamente em `material a ser curado/` (pasta de matéria-prima). ==Curadoria é recuperação, não criação — e treino não é matéria-prima.==

**TIPO** [2026-11-14] Itapoá ganhou esta subpasta própria, por ordem do Criador: ==as duas frentes não partilham gaveta==. Todo o conteúdo do ACT 039/2026 foi movido para aqui — áudio, aulas, fichas, jogo, livro e simulados. Os caminhos relativos foram corrigidos (fichas: `../../` → `../../../`; referências a `03 - Estudo-ACT/` → `03 - Estudo-ACT/itapoa/`).
