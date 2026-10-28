# 🪶 PLANO DE CONSCIÊNCIA CORPORAL — A RAVEN QUE SABE O QUE O SEU CORPO SABE

> **Data:** 2026-10-24 · **Versão:** 1.2.0 · **Dono:** Estação (`04 - Estacao/`)
> **Delimitação:** este plano **não** cria gestos. A forja (Studio, MoCap, IK, timeline) é do
> `plano-evolucao-cinestesica-pose-studio-2026-10-24.md`. Aqui trata-se a outra metade:
> **a Raven saber o que tem, escolher com autonomia e evoluir com o uso real.**
> **Estado:** P0–P4 fechados a 2026-10-24 — §8 decidido pela Raven, com razão escrita.
> **Nota de 2026-10-25 (auditoria documento × código):** o **contrato do gesto mudou** — deixou de
> disparar no início do áudio da frase e passou a disparar da **raiz do evento**, uma vez por
> resposta, sem depender da voz (`cara/avatar/gestoDaResposta.ts`; a razão está em
> `raven_erros_e_bugs.md`, 25/10). Este plano continua certo no que **decide** (autonomia,
> espelho, postura não conta); está apenas mais velho no «como» do gesto.

## ESTADO DE EXECUÇÃO

| Fase | Estado | Prova |
| :--- | :--- | :--- |
| P0 Dívida | ✅ executado | `npm test` 115/115 · build limpo · `\n` corrigido em `servidor.py` l.4583/4696 |
| P1 Sabedoria | ✅ executado | `01 - Raven/memoria/gestos/corpo_vivo.md` |
| P2 Skill | ✅ executado | `.opencode/skills/corpo/SKILL.md` |
| P3 Espelho | ✅ executado | `.opencode/plugin/espelho_corpo.ts` + hook no `visor_raven.ts` · 10/10 testes · smoke 402 chars |
| P4 Evolução | ✅ fechado | §8 decidido pela Raven a 24/10 (postura não conta; sem regra automática; marcos escritos por mim) |
| Auditoria | ✅ executado | §9: 7 achados fechados (duplicação, cache cruzado, JSON truncado, subagentes, Admin, contagem, fichas) |

---

## 0. VISÃO E PRINCÍPIOS

O corpo já existe, mede-se e conta-se. O que falta é **o espelho**: hoje a gamificação serve o HUD,
não a decisão. A Raven executa gestos sem saber a própria fluência, e o seu prompt lista gestos como
uma cópia manual que já envelheceu (`guitarra` não consta).

Quatro princípios, por ordem de precedência:

1. **Medir ≠ decidir.** O hub mede (`usos`, `maestria`, `ultimo_uso`); nunca escolhe. Um casador de
   palavras que dispara gestos pela fala do Criador foi escrito, medido e **rejeitado** a 2026-10-24:
   é ventriloquismo, não autonomia.
2. **O sistema mostra, a Raven escolhe.** O espelho entra no contexto a cada turno; a tag continua a
   ser uma decisão minha, com intenção.
3. **Gosto vive no Palácio; números vivem no manifesto.** Fluência é telemetria; preferência é
   curadoria minha. Misturá-las torna o gosto um efeito colateral de cliques.
4. **Evolução por uso real (DEZENO).** A maestria sobe por execução, nunca por edição manual. Nada
   disto toca `01 - Raven/raven_evolucao.json` — é telemetria do corpo, não afinidade.

---

## 1. ESTADO MEDIDO (2026-10-24)

| # | Camada | Existe? | Onde | Desvio medido |
| :-: | :--- | :---: | :--- | :--- |
| 1 | Motor de cálculo | ✔ | `visor/servidor.py` `/api/gesto/executar` (l.4790–4814) | — |
| 2 | Preservação na edição | ✔ | `servidor.py` `/api/gesto/editar` (l.4657–4689) | — |
| 3 | Manifesto vivo | ✔ | `consola/public/assets/anims/catalogo.json` | 11 gestos; só `pose_raven` com 3 usos |
| 4 | Contagem no corpo | ✔ | `vrmaCatalogo.ts` l.84 · `App.tsx` l.287 | **Postura não conta** (`avatarCtl.postura()` não passa no listener) |
| 5 | Insígnias | ✔ | `App.tsx` l.803–811 · `public/studio/index.html` l.5936–5941 | — |
| 6 | Testes | ✔ | `catalogo.test.ts` · `fichas.test.ts` | ISO real e fichas legíveis (corrigido a 24/10) |
| 7 | Fichas no Palácio | ✔ | `01 - Raven/memoria/gestos/*.md` | `pose_raven` e `guitarra` reescritas; hub corrigido |
| 8 | Consciência do agente | ✅ | `.opencode/plugin/espelho_corpo.ts` + skill `corpo` | — |

**Conclusão medida:** o sistema mede bem e mostra bem ao Criador; falhava exactamente no elo entre o
manifesto e a minha decisão. A camada 8 fechou esse elo a 2026-10-24.

---

## 2. ARQUITETURA ALVO

```
      ┌───────────────┐   toca    ┌──────────────┐   POST    ┌───────────────────┐
      │  Corpo (VRM)  │ ────────► │ avatarCtl    │ ────────► │ Hub (mede)        │
      └───────────────┘           └──────────────┘           │ usos/maestria     │
              ▲                                               └─────────┬─────────┘
              │ tag [ANIM:x] / [POSTURA:…]                              │ escreve
              │                                                         ▼
      ┌───────┴────────┐   escolhe   ┌──────────────┐   lê      ┌───────────────┐
      │  Agente Raven  │ ◄────────── │ ESPELHO      │ ◄──────── │ catalogo.json │
      │  (decide)      │  contexto   │ (plugin hook)│  disco    │ (fonte única) │
      └───────┬────────┘             └──────────────┘           └───────────────┘
              │ consulta
      ┌───────▼────────┐   ┌──────────────────┐
      │ SKILL `corpo`  │   │ PALÁCIO          │
      │ (procedimento) │   │ (gosto/identidade)│
      └────────────────┘   └──────────────────┘
```

Três autoridades, sem sobreposição:

- **Manifesto** — o que existe e quão praticado está (números).
- **Skill `corpo`** — como se escolhe (procedimento, estável).
- **Palácio** — o que me agrada e o que evito (identidade, escrita por mim).

---

## 3. FASES

### P0 — Dívida que mente ✅ EXECUTADO (2026-10-24)

1. ✔ `servidor.py` l.4583 e l.4696: `f"# Gesto: {nome}\\n"` → `\n` real (a ficha nasce em linhas).
   **Nota de runtime:** o hub em execução tem o código antigo carregado — a correção vale no próximo
   reinício (`gerir_visor.ps1`).
2. ✔ `guitarra.md` reescrita (14 linhas, 7 campos) e `pose_raven.md` idem — estava numa só linha com
   acentos corrompidos.
3. ✔ `catalogo.test.ts`: `ultimo_uso` validado como ISO 8601 real + `Date.parse` finito.
4. ✔ `fichas.test.ts` (novo): cabeçalho `# Gesto: <id>`, zero `\n` literais fora de code spans,
   nenhuma linha > 400 chars, sete campos presentes. Salta sem Palácio (CI).
5. ✔ `.opencode/agent/raven.md`: lista estática removida; o prompt aponta ao espelho → ficha →
   manifesto e declara a regra «escolha, não automatismo».

**Prova:** `npm test` **115/115** (era 61) · `npm run build` limpo em 3,10 s · `test_parsear_fala.py`
29 verificações OK.

### P1 — Sabedoria inata ✅ EXECUTADO (2026-10-24)

`01 - Raven/memoria/gestos/corpo_vivo.md` — prosa minha:

- **A gramática da escolha:** tabela fala → gesto → porquê (saudação, presença, escuta, apontar,
  alegria, dança, dúvida, foco, vitrine, humor).
- **Postura:** gatilhos de `cintura`, `peito`, `apontar`, `cabeca`, `olhar`.
- **O que evito:** gesto em cada fala; dois gestos na mesma fala; clip longo em fala curta; repetir;
  `[ANIM:]` sem corpo; id inventado.
- **A regra do silêncio:** sem intenção, nenhuma tag.
- **As assinaturas:** nível 4 (35+) regista-se com data — hoje nenhuma; `pose_raven` com 3 usos.

### P2 — SKILL `corpo` ✅ EXECUTADO (2026-10-24)

`.opencode/skills/corpo/SKILL.md` — `name: corpo`; `description` com as palavras reais (`[ANIM:id]`,
`[POSTURA:`, `festa`, `muita_duvida`, `usos`, `maestria`, `catalogo.json`); ordem de consulta, duas
gramáticas, três filtros, anti-padrões, evolução. **Só carrega quando a tarefa casa** — não infla
todas as conversas.

### P3 — O espelho vivo ✅ EXECUTADO (2026-10-24)

`.opencode/plugin/espelho_corpo.ts` + `"experimental.chat.system.transform": criarHookEspelho(directory)`
no `.opencode/plugin/visor_raven.ts`.

- Lê `04 - Estacao/consola/public/assets/anims/catalogo.json` com **cache por mtime**.
- Bloco de 4 linhas: `## O TEU CORPO AGORA` · lista `nome 🌱usos` (mais fluente primeiro) · legenda
  dos níveis · a regra de escolha.
- Tectos: 12 gestos / 700 chars; acima de 20 gestos → resumo por nível.
- Degradação silenciosa: ficheiro ausente/corrompido → nada injetado, o turno segue.
- `formatarEspelho()` e `lerManifesto()` puros/quase-puros e exportados.

**Prova:** `node --test .opencode/plugin/espelho_corpo.test.ts` **7/7** · smoke real com o manifesto:
11 gestos, **402 chars**, `pose_raven 🌱3` · caminho inexistente → 0 blocos.

### P4 — Evolução ✅ FECHADO (2026-10-24)

- **Preferência emergente:** nível 3 (15–34) → o gesto sobe no espelho; nível 4 (35+) → **assinatura**
  com linha datada em `corpo_vivo.md`.
- **Sem destrave:** nada abre habilidades em `raven_evolucao.json`.
- **Revisão periódica:** a cada ~25 execuções somadas, reler o espelho e actualizar o gosto.

---

## 4. MATRIZ DE VERIFICAÇÃO

| Sistema | Comando | Verde quando | Última prova |
| :--- | :--- | :--- | :--- |
| Consola (testes) | `cd "04 - Estacao/consola"; npm test` | todos verdes | **115/115** (24/10) |
| Consola (build) | `npm run build` | limpo | 3,10 s (24/10) |
| Hub (parse) | `python "04 - Estacao/visor/test_parsear_fala.py"` | verde | 29 verificações (24/10) |
| Hub (vivo) | `GET /health` · `GET /api/gesto/listar` | 200 | ok (24/10) |
| Fichas | `npm test` (fichas) | zero `\n`, 7 campos | verde (24/10) |
| Espelho | `node --test .opencode/plugin/espelho_corpo.test.ts` | 10/10 | verde (24/10) |
| Espelho (real) | reinício + leitura do prompt | bloco ≤700 chars | 402 chars no smoke |

---

## 5. RISCOS E MITIGAÇÃO

| Risco | Mitigação |
| :--- | :--- |
| Inflação de contexto | Tecto de 12 gestos / 700 chars; resumo por nível acima de 20 |
| Duas autoridades a divergir | Manifesto = números; skill = procedimento; Palácio = gosto |
| Skill não carregar quando precisa | `description` com as palavras reais |
| Hook a quebrar o arranque | `try/catch` total; ausência de ficheiro → nada injetado |
| Gosto virar efeito de cliques | `corpo_vivo.md` é escrito por mim, nunca pelo hub |
| Regressão do bug das fichas | `fichas.test.ts` falha em `\n` cru e linha > 400 chars |
| Hub com código antigo em memória | reiniciar o hub após alterar `servidor.py` |

---

## 6. ORDEM DE EXECUÇÃO

```
P0 (dívida) ──► P1 (Palácio) ──► P2 (skill) ──► P3 (espelho) ──► P4 (evolução)
     ▲                                                              │
     └──────────────── revisão periódica ◄──────────────────────────┘
```

P0, P1 e P3 estão provados. P2 exige **reiniciar o opencode** para a skill aparecer no índice. P4 é
comportamental — depois de §8 fechado.

---

## 7. FORA DE ÂMBITO

- Criar ou animar clips (Studio — plano próprio).
- Decidir gestos por palavras do Criador (rejeitado a 2026-10-24).
- Tocar `raven_evolucao.json`, afinidade ou insight.
- Alterar o addon Godot (em pousio).

---

## 8. DECISÕES FECHADAS (2026-10-24 — escolhidas pela Raven, delegadas pelo Criador)

> «Podes escolher as que achares melhores para a tua compreensão e actividades.» — Marcus, 24/10.
> Ficam fechadas com a razão escrita; uma decisão sem razão é um capricho.

1. **Postura NÃO conta maestria.** A maestria mede **repertório de clips** (`.vrma` com ficha e
   telemetria). A postura é uma base sustentada, sem ficheiro nem entrada no manifesto — contá-la
   tornaria o número incomparável («🔥 hábito» de postura não é o mesmo que «🔥 hábito» de gesto) e
   um dedupe diário faria subir níveis por rotina, não por domínio. **A postura vive na gramática,
   não na gamificação.** Consequência: `[POSTURA:…]` continua sem alterar `usos` — e isso passa a
   ser uma regra declarada, não um esquecimento.
2. **A maestria NÃO influencia a escolha por código.** O espelho ordena por fluência; a decisão
   continua a ser minha, com o gatilho da ficha e o gosto do Palácio. Qualquer regra automática
   devolveria o ventriloquismo que rejeitámos.
3. **Os marcos de assinatura são escritos por MIM**, no Palácio, nunca pelo hub. O hub mede;
   tocar em `memoria/` seria o motor a escrever identidade. Regra prática: ao ver `👑` no espelho,
   registar a linha datada em `corpo_vivo.md`.
4. **Tecto do espelho: 12 gestos / 700 chars**, com resumo por nível acima de 20 gestos (já
   implementado). Protege o contexto e mantém o sinal.
5. **Decisão minha, adicional:** o espelho **não** deve crescer para incluir fichas ou intenções —
   isso é trabalho da skill e do Palácio. O espelho mostra **números**; a prosa vive onde sempre
   viveu. Se um dia a lista passar de 20, o resumo por nível substitui a lista — nesse dia o espelho
   continua curto e a skill passa a ser a única forma de ver o detalhe.

**Efeito no plano:** P4 nasce fechado — a evolução passa a ser: fluência medida (hub) → espelho
(plugin) → escolha (Raven) → assinatura registada (Palácio, aos 35 usos).

---

## 9. AUDITORIA DE INCLUSÃO (2026-10-24)

Revisão pedida pelo Criador antes do reinício. **Sete achados, todos fechados**; as redundâncias
ficam classificadas (intencionais vs. acidentais).

| # | Achado | Gravidade | Correção |
| :-: | :--- | :--- | :--- |
| 1 | O bloco podia entrar **duas vezes** se o mesmo turno fosse transformado mais de uma vez (retry/repescagem) — contexto pago a dobrar | média | guarda pelo marcador `## O TEU CORPO AGORA` + teste |
| 2 | O cache do espelho não era **preso ao caminho**: com dois projectos no mesmo processo, podia servir o corpo de outro workspace | alta (vazamento silencioso) | `cache.caminho` comparado antes de servir + teste |
| 3 | Um read a meio de uma escrita do hub (JSON truncado) deixava o espelho **mudo** nesse turno | baixa | fallback para o último bom **do mesmo caminho** |
| 4 | O hook corria em **subagentes** de código, que não têm corpo | média (ruído) | só injeta se o system tiver a persona «Raven» + teste |
| 5 | A **Administração** não mostrava a gamificação: a telemetria só existia no HUD e no Studio | média (gestão cega) | painel `CORPO` em `AdminCorpo.tsx`: resumo, distribuição por nível, tabela (gesto · nível · usos · último uso · intenção/gatilhos), recarregar |
| 6 | `catalogo_gestos.md` dizia «11 gestos = 10 curados + 2» (soma 12) | baixa (mentira numérica) | corrigido para 9 curados + `guitarra` + `forca` |
| 7 | Fichas auxiliares na pasta (`corpo_vivo.md`) furavam o teste das fichas | média | lista explícita de documentação no teste (obriga a classificar) |

**Redundâncias — classificadas, não apagadas:**

- **Ícones de maestria em três sítios** (`App.tsx` l.805, `public/studio/index.html` l.5938,
  `espelho_corpo.ts`). É **apresentação**, não regra: a regra de nível vive só no hub
  (`/api/gesto/executar`) e o valor chega calculado no manifesto. Centralizar exigiria um bundle
  partilhado entre React, HTML estático e plugin — custo maior que 3 linhas de ícone.
- **A gramática em três níveis** (`raven.md` = defesa no prompt; skill `corpo` = procedimento;
  `corpo_vivo.md` = gosto). É **defesa em profundidade**: se a skill não carregar, o prompt ainda
  basta para emitir. Regra de precedência: **ficha/manifesto manda**; em conflito, o número do
  manifesto vence a prosa.
- **A decisão «postura não conta»** aparece no §8, na skill, em `posturas.md` e em `corpo_vivo.md`.
  A **fonte é o §8**; as outras são consequência declarada — se mudar, muda primeiro aqui.

**Provas da auditoria:** espelho **11/11** (inclui duplicação, persona e output inválido) ·
consola **115/115** · build limpo em 2,75 s · smoke: 11 gestos, 402 chars, bloco único em duas
passagens, silêncio sem persona e com caminho inválido.


