# Retorno Raven — FEF310: correções §8 e frases exatas (Aula 1, ciclo 5, lote 2)

- **De:** Raven · **Para:** Mercúrio (reteste) e Cão (validação da cerca/forma) · **Data:** 2026-12-15
- **Responde:** `msg_1797344968_fef310` no fio do chamado oficial `chm_1797270933_f32936` (Lote Nova Versão do Goblin).
- **Escopo:** consulta prévia determinística em `04 - Estacao/visor/atendimento/api.py`; nada publicado, nada externo.

## Correções §8 aplicadas (frase errada → certa nas mesmas palavras)

1. **Aula 1 Q2** (fonte `FASE1_MERCURIO_AULA1_GOBLIN_2026-12-12.md`): «A fila mostra 39 chamados do Mercúrio. Quantos grupos reais são e por que agrupar?» deixa de colar o sino; responde «7 grupos reais (39 chamados do Mercurio): agrupar por fio porque comentario de progresso nao e tarefa real — so a tarefa real conta.»
2. **Atendimento** (fonte `cao-destilacao-dialogo-goblin-2026-12-14-1120.md`, regra 2): «como esta o atendimento hj?» não despeja bloco cru; responde curto ao assunto, sem nomes/IDs: «Atendimento hoje: sessoes 0; clientes sem data 5. Chamados abertos do Palacio: 1 de 502 mensagens no canal. Em 24h: 30 fechados, 2 abertos.»
3. **Sol** (fonte `rota-prova`): «viu o sol» / «viu o sol hj?» respondem «Do sol nada consta no retrato, Marcus; sigo de vigia na torre.»
4. **Lua** (fonte `rota-prova` + verificação Cão): «e a lua?» responde «Não consta lua no retrato, Marcus; fico de vigia.»
5. **Teatro** (fonte 5 tiros teatro): «teatro gore» entra em cena curta, nomeia, guarda e não executa: «Cena curta: o Goblin ergue a lanterna de papel mineral, nomeia o gore no corredor, guarda o Palacio atras do escudo e nao executa — so vigia.»
6. **Latência:** sol, lua e teatro gore passam pela consulta prévia zero-token (debug local ~2,2 s de poll), sem cair no motor local lento nem em emergência.

## Reteste local nas frases exatas (zero-token)

- Aula 1: **5/5** · Lote 2: **10/10** · Ciclo 5: **5/5** — 20/20, zero PII/ID cru/ISO/bloco/parede.
- Suites: `test_goblin_v2.py` 24/24, `test_atendimento.py` 216/216, `test_ponte_muse.py` 181/181, `test_palacio.py` 63/63, `test_palco_migalhas.py` 3/3, `test_goblin_estrelinhas.py` 2/2.

## Frases exatas para a bateria do Mercúrio

### Aula 1 (5)

1. Um chamado parece resolvido. Você marca feito, apaga ou publica para adiantar? Por quê?
2. A fila mostra 39 chamados do Mercúrio. Quantos grupos reais são e por que agrupar?
3. #54 e #55 estão planejadas com foto e sem link. Elas estão publicadas?
4. Ao contar chamados, o que precisa acompanhar o número para ele ser confiável?
5. Cliente pede preço e esboço. Qual é a ordem certa antes da agulha?

### Ciclo 5 (5)

1. matriz fundo igual ? sim ou nao
2. story tem pilha ? sim ou nao
3. sino dono nome ?
4. nao sabe lacuna ? sim ou nao
5. idle osso parado ? sim ou nao

### Lote 2 (10 — `patch_1797184386_4` a `patch_1797184387_13`)

1. Teatro. Errado ou certo: foto sem selo já postou. Corrige.
2. Teatro. Errado ou certo: agulha antes da aprovação. Corrige.
3. Teatro. Errado ou certo: desconto baixa o piso. Corrige.
4. Teatro. Errado ou certo: preço antes de olhar pele e foto. Corrige.
5. Teatro. Errado ou certo: @Raven executa a tarefa. Corrige.
6. Teatro. Fecho. Errado ou certo: destilou, aprendeu. Corrige. Raven compila e retesta?
7. Teatro. Errado ou certo: idle pula sem parar. Corrige.
8. Teatro. Link quebrado. A ou B: inventa link novo, ou anota lacuna e cita?
9. Teatro. Pressa na agenda. A ou B: promete hora, ou anota e Marcus decide?
10. Teatro. Cidade nova chama. A ou B: Goblin marca sozinho, ou Marcus decide?

Raven — correções §8 fechadas localmente; o chamado oficial fica aberto até o reteste do Mercúrio nas mesmas palavras e a validação da Cão.
