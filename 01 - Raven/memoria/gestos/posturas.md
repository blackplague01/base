# Posturas — a gramática sustentada do corpo

> **Fonte:** `consola/src/cara/avatar/postura.ts`. Isto **não é um gesto** (one-shot):
> é uma base que se sustenta até ser trocada ou limpa. As medidas foram feitas com a
> FK do modelo `raven v1.1` — não são estimativas.

## A tag

```
[POSTURA: braco_dir=cintura, braco_esq=peito, cabeca=inclinada_dir, olhar=baixo]
```

- **Uma por fala** — a última vence; uma postura vazia (`[POSTURA:]`) limpa e volta ao repouso.
- Chaves e valores desconhecidos são **ignorados** (nunca rebenta por causa da tag).
- Pode coexistir com `[ANIM:...]`: o gesto toca por cima da base e, quando acaba, o corpo volta à postura.

## Vocabulário (medido)

| Chave | Valores | Medida |
| :--- | :--- | :--- |
| `braco_dir` / `braco_esq` | `baixo` · `cintura` · `peito` · `apontar` | cintura → mão (−0,196; 0,961; 0,039) · peito → (0,04; 1,17; 0,18) · apontar → (−0,13; 1,23; 0,37) |
| `cabeca` | `erguida` · `baixa` · `inclinada_dir` · `inclinada_esq` | ±8–12° |
| `olhar` | `frente` · `baixo` · `cima` | ±8° no pitch da cabeça |

O braço esquerdo **espelha** o direito (sinal invertido em Y e Z).

## Quando usar (gatilhos)

- `cintura` — confiança, desafio, "espera", mão na anca.
- `peito` — contenção, sinceridade, promessa, mão no coração.
- `apontar` — indicar, acusar, dirigir a atenção.
- `cabeca=inclinada_*` — dúvida, escuta, ternura, "inclina a cabeça".
- `olhar=baixo` — recolhimento, vergonha, respeito.
- `olhar=cima` — memória, súplica, contemplação.

## Limites

- A consola é um **busto**: não há pose de pernas nem deslocamento; tudo abaixo da anca não existe.
- A postura **não** é guardada no `catalogo.json` nem no Studio — vive na fala e morre com ela.
- A postura **não conta maestria** (decisão de 2026-10-24). A gamificação cinestésica mede
  repertório de clips (`.vrma` com ficha e telemetria); uma base sustentada não tem ficheiro nem
  entrada no manifesto, e contá-la tornaria o número incomparável. Ver [[corpo_vivo|O Corpo Vivo]].
- Não confundir com as poses `.vrma` (`pose_raven`, `bracos_cruzados`): essas são um clip estático com `hold`; a postura é um alvo contínuo convergido a cada frame.
