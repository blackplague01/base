# O Caderno Vivo — o jogo de treino do ACT 2027 (Arte)

> **O que é:** um jogo de browser que treina os **mecanismos de erro** do
> [[erros_act_2027_arte|Caderno de Erros]], não as perguntas da banca. Cada cartão
> carrega a âncora da ficha e a frase literal — errar devolve sempre a página.
> **Onde vive:** `03 - Estudo-ACT/jogo/` · **Como se abre:** duplo clique em `index.html`
> (não precisa de servidor nem de build) · **Munição:** `itens.js`.

---

## 1. Os quatro ficheiros (e o que cada um governa)

| Ficheiro | Governa | Quando mexer |
|---|---|---|
| `index.html` | o esqueleto: cabeçalho, `#ecra`, carrega os dois scripts | quase nunca |
| `estilo.css` | a pele — tinta sobre papel escuro | só para ler melhor |
| `itens.js` | **a munição**: 98 cartões em três blocos (`parear`, `classificar`, `literal`) | sempre que o Caderno ganhar um erro novo |
| `app.js` | os três motores, a maestria, a fila do dia, o mapa | só quando se muda uma regra |

Fora do jogo, no mesmo dono: `../narrar.py` gera o áudio do caderno (`../audio/`) e
`../narrar_aula.py` narra as **aulas faladas** escritas em `../aulas/` (`../audio/aulas/`).
As faixas do caderno são um índice em voz alta; as aulas são o assunto explicado — quando
uma contradizer a outra, a aula ganha por ser escrita para o ouvido, e a ficha ganha sobre
as duas.

---

## 2. O inventário — 98 cartões

| Grupo | Motor | Cartões | De onde vem |
|---|---|---:|---|
| Campos da Dança | parear | **29** | Arte, p. 568 — Espaço 6 · Ritmo 4 · Dinâmica 5 · Forma 3 · Locomoção 7 · Gesto 4 |
| Fatores de Laban | parear | **10** | Arte, p. 494 — Tempo 5 · Peso 2 · Fluência 2 · Espaço 1 |
| Estética × Crítica | classificar | **10** | Arte, p. 599 — 5 do sentir, 5 do julgar |
| Gavetas do Século | classificar | **14** | História da Arte, p. 547 — XIX 2 · início XX 5 · pós-guerra 4 · contemporâneo 3 |
| O Verbo do Enunciado | classificar | **10** | Fundamentos, p. 25-26 — 5 que se eliminam, 5 que se constroem |
| A Palavra Literal | literal | **25** | LDB 3º-XII e 12-V · ECA 54 §1º, II e V · Fundamentos · Arte 476/482/483/484/485/494/497/498/547/568/585/599 |

**Os seis mecanismos que estes cartões atacam** (os mesmos do Caderno):

1. troca de âncora de inciso → *A Palavra Literal*
2. inversão de sinal (o que soa «de bom senso» é a armadilha) → *A Palavra Literal*
3. eixo dos séculos → *Gavetas do Século*
4. palavra literal trocada por sinónimo → *A Palavra Literal*
5. rúbrica trocada dentro da mesma taxonomia → *Campos da Dança*, *Fatores de Laban*, *Estética × Crítica*
6. verbo negativo do enunciado (*superar* ≠ *garantir*) → *O Verbo do Enunciado*

---

## 3. As regras (as do motor, não as da esperança)

**Maestria por cartão** — 🌱 hesitante · ⚡ praticado · 🔥 hábito · 👑 assinatura.
Sobe **um grau a cada dois acertos seguidos**; desce **um grau com um erro**. Um acerto
isolado já conta para a próxima subida (`seg`), mas não sobe sozinho.

**A fila do dia** — um cartão vencido volta depois de **48 h** (se está em 🌱/⚡) ou de
**7 dias** (em 🔥/👑). Nunca jogado = sempre vencido. Uma fila compõe:
1 rodada de pareamento (o grupo com mais cartões vencidos) + 1 de colunas (idem) +
até 5 perguntas literais.

**A fila avalia só o que venceu** — na Fila do dia e em «Os frágeis» só contam para a
maestria as fichas escolhidas pelo filtro. As restantes aparecem no tabuleiro como
*âncora* (o par precisa de alternativa para haver escolha) e **não** mexem no save. A
linha por baixo do título diz quantas fichas contam.

**Tecto de duas tentativas** — uma ficha errada desconta no máximo **duas vezes por
rodada**; à segunda, a resposta é revelada e a ficha ancora-se no campo certo **sem
ganhar acerto**. Sem esse tecto, clicar à toa era a forma mais rápida de destruir uma
maestria — e de estragar o ranking.

**O que a maestria não é:** não é nota de prova. Mede repetição limpa, não domínio.
Quem decide se a matéria está sabida é o simulado.

---

## 4. O save

Vive em `localStorage`, chave **`raven_estudo_act_v1`**, num objeto
`id do cartão → {v, a, e, seg, ultimo}`:

| campo | significado |
|---|---|
| `v` | grau de maestria, 0 a 3 |
| `a` | acertos acumulados |
| `e` | **tentativas** erradas (um par pode ter 2 erros na mesma ficha) |
| `seg` | acertos seguidos desde a última mudança de grau |
| `ultimo` | carimbo de tempo em ms |

**Nunca mudar o `id` de um cartão já jogado** — o id é a chave do progresso. Mudar o
texto de uma ficha muda o id (nos pares o id inclui o texto); nesses casos o cartão
renasce em 🌱, o que é aceitável, mas não deve ser feito por gosto.

**Ler o save:** no jogo → **«O meu mapa»**. Tem três andares: os cinco contadores de
maestria, o **ranking dos grupos** (do mais frágil ao mais firme, por taxa de acerto) e
a lista de cartões com a pílula tingida pelo grau. O botão **«copiar o save (JSON)»**
entrega o progresso em texto — o JSON colado aqui é analisável (ver §7).

> **Como ler o ranking:** a ordem é a **maestria média dos cartões já jogados** (do mais
> frágil ao mais firme); a taxa só desempata, e um grupo sem cartões jogados vai para o
> fim com «—». O parêntesis `(jogados/total)` é a base da média — 3.0 em 1 de 29 não é o
> mesmo que 3.0 em 29 de 29. A taxa continua a contar **tentativas** (num par, errar e
> depois acertar dá 1✓/1✗), por isso compara o ranking consigo mesmo no tempo, não entre
> motores diferentes.

---

## 5. Acrescentar munição

1. Abre `itens.js` e encontra o bloco certo (`parear`, `classificar` ou `literal`).
2. Copia a forma de um item existente. Todo o item leva **âncora** (`fonte`) e, no
   caso do `literal`, a **frase da ficha** em `opcoes[certa]` e uma `nota` que diga
   *qual erro do Caderno* ele treina.
3. A opção certa fica **sempre em `certa: 0`** no ficheiro — o motor baralha as
   posições a cada tiragem (a banca também as baralha).
4. `node --check itens.js` antes de jogar.
5. Regista no Caderno o erro que motivou o cartão novo.

---

## 6. Diário de sessões

> Uma linha por sessão: o que se jogou, o que doeu, o que se decidiu. É este quadro
> que faz o jogo crescer na direção certa — sem ele, cada sessão começa do zero.

| Data | Sessão | Medido | Decisão |
|---|---|---|---|
| 2026-10-26 | jogo criado (91 cartões) + primeira passagem completa | 141✓ / 60✗ = **70%** | ver §7 |
| 2026-10-26 | Simulado 07 conferido (9/14) e 08 anulado (gabarito todo em A) | 5 erros novos no Caderno | **+5 cartões** (96): ECA 54-II, intensidade, fluência, Forma, julgamento |
| 2026-10-26 | **08b refeito: 12/14** (86%) | 2 erros: o verbo *romper* e o marco legal em três datas | **+2 cartões** (98) |
| 2026-10-26 | save analisado | 70 🌱 · 17 ⚡ · 4 🔥 · **0 👑** | focar gavetas do século e os 6 erros puros |
| 2026-10-26 | treino livre passou a **deixar escolher o grupo** e nasceu **«Os frágeis»** | — | o sorteio impedia apontar à ferida |
| 2026-10-26 | **quatro defeitos do motor corrigidos** (fila a avaliar só o vencido, tecto de 2 tentativas, corrida do «← sair», ranking pela maestria dos jogados) | provado no browser: 1 vencido → 10 fichas, **1 contada**; 6 cliques errados → **2 erros**, não 6; sem `TypeError` ao sair | a fila dizia «1 cartão» e jogava o grupo inteiro |
| 2026-10-26 | **Leitor das 5 Aulas Faladas (40 min) integrado**, mini-barra global de áudio persistente, **importação de save (JSON)**, contagem regressiva da prova e atalhos de teclado 1-4 no modo literal | áudio `../audio/aulas/` navega em 2º plano; JSON restaurável no mapa | agora o Caderno se joga e se escuta sem sair do browser |

---

## 7. O retrato de 2026-10-26 (a primeira passagem inteira)

**O que já está curado**
- *Sentir × Julgar*: **1 erro em 10 fichas** — a recidiva das três vezes está morta no treino.
- *O Verbo do Enunciado*: 8 dos 10 em ⚡ — o mecanismo 6 está assimilado.
- Laban-peso e Laban-espaço, Dança-Ritmo e Dança-Forma: limpos.

**Onde dói**
- **Gavetas do Século**: os 4 🔥 são os casos óbvios (Realismo, Body Art, Op Art,
  instalações). As vanguardas e o pós-guerra resistem — **Minimalismo 4✓/5✗**,
  **Neoplasticismo 3✓/4✗**, Futurismo, Impressionismo, Surrealismo. É o mecanismo 3.
- **Seis erros puros, todos na Palavra Literal** (respondidos uma vez, errados, nunca
  revistos): `lit-ldb-12-v` (rendimento), `lit-art-599-est` (sentir),
  `lit-art-599-vivencia` (fruição), `lit-art-482-hist` (Historicidade),
  `lit-art-476` (eixos/polivalência), `lit-art-498-spolin` (Spolin × Laban).
- **Dança**: Locomoção (correr, saltar), Espaço (ordem, forma), Gesto (vibração),
  Dinâmica (energia) com 2 erros cada — a confusão de rúbrica, ainda viva.
- **Laban-Tempo e Fluência**: começo/intervalo/encerramento 3✓/3✗ · livre 2✓/3✗.

**O que isso quer dizer:** 70% no jogo e 70,2% nos simulados são o mesmo número. O jogo
não é mais fácil que a prova — é a mesma mão a falhar nos mesmos sítios.

---

## 8. Fila de trabalho (o que ainda falta)

| Prioridade | O que | Estado |
|---|---|---|
| alta | botão **«Os frágeis»** — sessão só com cartões onde `e > a` | **feito** (2026-10-26) |
| alta | **treino livre por grupo** — escolher o conjunto, não sortear | **feito** (2026-10-26) |
| média | **importar save** (colar o JSON) | **feito** (2026-10-26) |
| média | **as 5 aulas faladas integradas com reprodutor de áudio** (leitura + escuta) | **feito** (2026-10-26) |
| baixa | banco de perguntas maior (os 8 simulados como fonte) | por fazer |

**Treino livre ≠ fila.** O treino livre nunca espera: entra-se em qualquer grupo a
qualquer hora, e cada resposta conta para a maestria. O que ele não faz é *alimentar a
fila de revisão* — só a Fila do dia compõe a sessão pelas datas (48 h / 7 dias).

---

## 9. Doutrina

- **O cartão nunca mente sobre a fonte.** Se não há âncora na ficha, não há cartão.
- **Um cartão, um mecanismo.** Se um cartão treina duas coisas, parte-se em dois.
- **A regra não se afrouxa para o número subir.** Maestria que sobe sem acerto é diploma falso.
- **O jogo serve a prova, não o contrário.** Se o simulado diz uma coisa e o jogo diz
  outra, o simulado manda.
