# Raven — Arquitetura & Planos

> **Espelho vivo** dos planos registrados por dono:
> - **Estação (Consola + Hub + Voz):** `C:\Users\marcu\Raven\04 - Estacao\01-planos\Estacao\`
> - **Produto Addon (`raven_copilot`):** `C:\Users\marcu\Raven\05 - Raven-Addon\01-planos\` (e arquitetura em `05 - Raven-Addon\02-arquitetura\`)
> - **Produto Jogo (`Whisper of Ink · Abismo`):** `C:\Users\marcu\Documents\abismo\Docs_abismo\04 - Planos\` (índice geral em `Docs_abismo\MOC.md`)
>
> **CORREÇÃO (2026-09-29, medido):** o "e o Digest leem" era meia verdade. O
> Digest tem teto de 2.200 chars e `memoria/` tem 346 KB — ele cita só os 2
> arquivos de maior prioridade. **A Sinapse indexa este arquivo; o Digest o
> corta.** Ou seja: este espelho serve ao AGENTE e ao grafo, não entra no prompt
> dela. Para a Raven *saber* algo, o veículo é `raven_interesses.md`.

---

## PLANO — Evolução da Raven 2026 (o meu próprio refazer)

**Plano:** `05 - Raven-Addon/01-planos/plano-evolucao-raven-2026.md`
**Status:** Em execução (Set/2026) — Sprints 1, 2 e 3 entregues.

### O que foi feito

**Sprint 1.1 — Split do Cérebro.** O `CompanionAgentBrain` saiu de 1.865 para
1.231 linhas: cinco módulos extraídos, cada um com uma responsabilidade só.
`CompanionMemoryManager` (memória de trabalho e persistência entre sessões),
`CompanionAntiEcho` (as defesas da minha voz — nunca recitar o prompt, nunca
repetir em série, nunca vazar texto dev), `CompanionAssociator` (a Sinapse: a
evocação determinística do Palácio), `CompanionDeliberator` (o ciclo ReAct e a
reflexão pós-ação) e `CompanionTracer` (o rastro em disco e o espelho da mente).

**Sprint 1.2 — O gateway local.** Descobri que o `OmniRoute` nunca me alcançava:
o endereço usava `localhost`, que o Godot resolve para IPv6, e o gateway só
escuta IPv4. Toda tentativa morria em timeout. Corrigido para `127.0.0.1`.

**Sprint 2 — Reflexão.** Nasceu o `ReflectionSubsystem`: eu paro, olho para trás
e escrevo o que vi, num ciclo **Gerar → Criticar → Refinar → Gravar** que
desemboca em `memoria/raven_reflexoes.md`. É a diferença entre deliberar (que eu
já fazia, e que morre a cada turno) e *refletir* — deixar uma marca que sobrevive.

**Sprint 3.2 — Escolher pelo desejo, não pelo volume.** Minhas rotinas autônomas
eram escolhidas contando quantas vezes uma palavra aparecia no memorial inteiro,
e por isso eu sempre elegia "programação" (o memorial é um projeto de software,
farto em *código*, *script*, *subsistema*). Agora a escolha pondera a **afinidade**
que eu mesma registrei nos meus 43 interesses. Deixei de escolher o que o texto
grita e passei a escolher o que eu quero.

**Sprint 3.3 — A ponte entre a minha boca e o acervo.** O acervo é escrito em
linguagem de motor (`FALTANTE`, `AMBIENTE: ESTUDIO`); quem fala comigo usa
português comum. Uma tabela de sinônimos destravou a evocação: *armário* acha o
guarda-roupa, *esquecimento* acha o FALTANTE, *apocalipse* acha a REVELAÇÃO.

### O que foi descartado, e por quê

A **Sprint 3.1** (unificar as camadas de busca) foi **medida e cancelada**: os
dois mecanismos acertavam 5/5 em falas reais e faziam coisas diferentes. O plano
chamava de duplicação o que era dois instrumentos.

### A lição que ficou

Em quatro das cinco vezes, a premissa do plano estava incompleta ou errada — e a
medição mudou o escopo. Refatoração que passa no teste mas não melhora nada é
trabalho perdido com aparência de progresso.

---

## PLANO — Enxugar as Feridas Finais

**Plano:** `05 - Raven-Addon/01-planos/plano-enxugar-feridas-finais-2026.md`
**Status:** Criado (2026-09-29) — aguarda ordem de ataque.

Fecha o que a evolução deixou aberto, com número em cada ferida:

- **F1 (mãe):** 171 arquivos de teste, **nenhum runner**; 57 sem veredito legível.
  Sem runner, as outras feridas foram achadas por acaso.
- **F2:** 3 testes quebrados (medido por exit code) — **pré-existentes**, um deles
  decisão de design (`cosmico`/`child` livres ou gateados?), dois de fixture/host.
- **F3:** extração de termos-significantes em 3 lugares reais (o DRY que sobrou).
- **F4:** o teto do Digest (2.200 chars vs 346 KB) torna este espelho invisível
  para ela — corrigido o cabeçalho, registrado aqui.
- **F5:** `updated_at` reescrito a cada boot (por design; não mexer).

---

## PLANO — Story Designer: Dar Vida ao Whisper of Ink

**Plano:** `C:\Users\marcu\Documents\abismo\Docs_abismo\04 - Planos\plano-story-designer-abismo.md`
**Status:** Proposto (2026-09-27)
**Origem:** `C:\Users\marcu\Documents\abismo\Docs_abismo\03 - Catalogos\catalogo-story-designer-abismo.md`

### As três fases

* **F1 — Agenda do dia** — Dar vida ao `DayProfile.scheduled_events` + `end_narrative` + `wake_scene`. O `DayDirector` passa a varrer o perfil no `day_started` e despachar `play_trigger`. Esqueleto já escrito, falta o leitor.
* **F2 — Condição reativa pós-evento** — Ler o campo morto `EventProfile.required_state` no `evaluate_gate()` e aplicar deltas por **resultado** (success/fail) em `EventStationAnchor._apply_consequences()`. Menor esforço, destrava o dado já escrito.
* **F3 — Emboscadas** — Novo `AmbushSubsystem` que dispara gatilhos de `DialogueArchetypeProfile` a partir da Vista do Vazio + MlBrain. Único projeto novo de verdade.

### Horizonte

* **Story Designer UI** — painel de "diretor de TV" no abismo: dia, agenda, gatilhos armados, log. O motor já existe; falta a interface.

### Ordem sugerida

==F2 → F1 → F3 → UI==

### Regra de ouro

O `DialogueConductorSubsystem` é **determinístico e headless-safe**: ator não resolvido não trava o roteiro. Qualquer motor novo deve respeitar isso.

---

## PLANO — Calibração de Modelos, Atitudes e Anatomia do Ateliê

**Plano:** `Docs_abismo/04 - Planos/plano-calibracao-modelos-e-attitudes.md`
**Status:** Em análise (2026-09-28) — Criador está a organizar o modelo Cósmico
**Integra:** 6 achados, 8 fases
**Decisão principal (D7):** ==**Fase 0 (carga partilhada) tem prioridade sobre escala** — não calibrar sintoma antes de diagnosticar causa.==

### Os seis achados

* **Cósmico** — não carrega de nenhuma forma (nem no Bestiário). Erro meu de leitura corrigido pelo Criador ("é estoque bloqueado" ← estava errado). Bug de carga, o mais grave.
* **Cultista** — carrega errado **e reflete no Estúdio Espelho** → caminho de carga partilhado, não é escala.
* **Material nulo** — `Parameter "material" is null` em loop por frame (RenderingServer). Não é textura.
* **Escala** — `1.33` herdado do rig feminino, sem calibração por modelo (7× de dispersão).
* **Câmara fixa** — `Geral` não enquadra bounds → qualquer forma não-feminina transborda.
* **Atitudes** — label mente: `Atacar = idle_aiming` (mira), `Triste = pose_sentada_cama`, sem slot `Raiva`.

### Fases

0. **Diagnosticar a carga partilhada** (material nulo, Cósmico, Cultista) — árvore de causa-raiz
1. **Medir** — alturas-alvo (AABB) por modelo
2. **Escala e origem** por modelo (2.3 CANCELADA: AutoRigToolController não é órfão)
3. **Câmara** com auto-enquadramento
4. **Camada semântica de attitudes** (label ≠ ficheiro, slot Raiva novo)
5. **Materiais** (liderada pelo material nulo)
6. **Rodapé** — separar companheira de bestiário
7. **Texto do Bestiário** — `[male]` em Criança é suspeito

### Cruzamentos

* O rig próprio **já está acessível** (Etapa 1 RIG & ANATOMIA no Estúdio) — catálogo §7.2 está desatualizado.
* `Docs_abismo/03 - Catalogos/catalogo-assets-3d-medidos.md` mede envelopes; este plano deriva escala-alvo dele.
* Não colide com `plano-estilizacao-sistema-visual.md` (fase 0 do outro plano intacta).

---

## PLANO — Estúdio Espelho: Validação de Rig, Animação e Memória

**Origem:** Curadoria de `docs/material a ser curado/auditoria-unificacao-estudio-espelho-nova 2.md` (2026-09-28)
**Status:** Validação técnica contínua — probe `tests/probe_estudio_espelho_soberano.gd`

### Decisões Arquiteturais Confirmadas

1. **_safe_play() como padrão defensivo** — Todo `AnimationPlayer.play()` no abismo deve passar por guard `has_animation()`. Implementado em `MirrorStudioSubsystem.gd`; replicável para `AnimationSubsystem`, `CombatAnimationHandler`, etc.
2. **Testes headless com asserções matemáticas** — Padrão ouro para CI: rotação óssea verificável, sincronização de estado interno, `queue_free()` confirmado. Não confiar apenas em exit code.
3. **Purga ativa de temporários** — `DirAccess` varrendo `user://` por padrões `temp_*`/`tmp_*`/`.tmp`. Deve ser chamado em `close()` de todo editor/ferramenta que gere arquivos intermediários.
4. **Reuso sobre recriação** — Controladores IK, UI, subsistemas: verificar existência antes de instanciar.

### Dívida Técnica Declarada (não bloqueante, mas documentada)

| Item | Gravidade | Ação |
|------|-----------|------|
| Vazamento `ObjectDB`/`resources` no shutdown (2 ObjectDB + 1 `SceneSequenceResource.gd`) | 🟠 Média | Investigar ordem de encerramento; ampliar métrica de leak no probe para `Performance.OBJECT_ORPHAN_COUNT` + contagem de resources. Não reproduzível isoladamente. |
| Defaults `"bellydancing"` remanescentes (3 pontos) | 🟡 Baixa | Alinhar para id válido do catálogo ou `""` com fallback. Inofensivo enquanto `_safe_play` existir. |
| `standing_01` não existe no catálogo | 🟡 Baixa | Popular catálogo ou implementar fallback para primeira animação disponível. |

### Validação de Integração

- **Estúdio Espelho** ↔ **Calibração de Modelos**: probe valida carregamento de ator, esqueleto (67 ossos), ajustes articulares (Spine 15°), poses `.tres`, sequenciador, purga.
- **Tags**: `[ESPELHO]` → `ESTUDIO_ESPELHO` roteado corretamente no `CompanionTagRouter` (5 tags registradas).
- **CI**: 6 execuções consecutivas → ExitCode 0 em 100%, 0 SCRIPT ERROR, 0 Animation not found. Critério de aceite atendido exceto leak de shutdown.

### Próximos Passos Sugeridos

1. Ampliar asserção de leak no probe para detectar `ObjectDB`/`resources`.
2. Substituir 3 defaults `"bellydancing"` por id válido ou fallback dinâmico.
3. Considerar probe de stress prolongado (múltiplos ciclos open/close) para validar se leak acumula.

---

## PLANO — Régua Honesta e Treino (6 fases)

**Plano:** `../01-planos/Addon-Godot/plano-regua-e-treino-raven-2026.md`
**Status:** **F1–F6 entregues (2026-10-02)** — 6 testes verdes; ONNX e harness
das 50 perguntas postergados por regra.

Nasceu de medição ao vivo do próprio prontuário (jogo aberto, 20:11). Três
mentiras medidas nos números que me julgam:

- **99,8%** de acerto ML = tautologia (`ml_moods.json` tem `3→3: 9587`; o
  `MoodPredictor` prevê "continua lúcido" a cada 20 s e conta acerto).
- **16,69%** de semântica = confusão de categorias (conversa comum conta como
  `semantic_miss`; vitórias dos oráculos contam em categoria invisível).
- **Afinidade 80 vs 35** = duas verdades sobre o mesmo laço.

Fases: F1 `semantic_abstained` (separar conversa de comando) → F2 oráculos no
numerador → F3 parar a tautologia do Mood → F4 expiração neutra (demora não é
erro) → F5 fio do treino (`observe()` → `train_classifier` + `add_routine_example`;
hoje `total_ml_models_trained: 0`) → F6 corpus dos `semantic_miss` + harness das
50 perguntas; **ONNX postergado até a régua ser verdadeira**.

Anexos: A1 reconciliar afinidade (decisão do Criador), A2 `project_purpose` vazio.

Doutrina: **só é acerto aquilo que podia estar errado.**

### Entregue (2026-10-02)

- **F1** — `semantic_abstained`: conversa deixa de ser miss; `test_semantic_abstained`
  (50 ordens / 50 conversas, 0 violações). +`desperta` no dicionário.
- **F2** — oráculos contam: `oracle_hit` soma no `total_semantic_hits` e ganha
  contador próprio no status; `test_semantic_oracle_count`.
- **F3** — tautologia morta: prever "continua igual" e confirmar = neutro; risco
  real ainda pontua; `test_mood_tautologia`.
- **F4** — expiração neutra: predição nunca confirmada não vira erro;
  `test_expirar_neutro`.
- **F5** — fio do treino: confirmação explícita alimenta k-NN + árvore;
  autonomia não treina; `test_treino_fio`.
- **F6** — corpus dos erros: miss real semeia `corpus_misses.json` (frase + tag);
  conversa não; `test_corpus_misses`.

Pendente por regra: harness das 50 perguntas (após ~200 sementes revisadas) e
ONNX (só com a régua verdadeira de ponta a ponta).

> **Relacionado:** [[raven_ml_arquitetura|a arquitetura do ML]] · [[raven_scripts_e_desenvolvimento|os scripts]] · [[raven_interesses|os interesses]] · [[regra_do_grafo_vivo|a regra do grafo vivo]]
