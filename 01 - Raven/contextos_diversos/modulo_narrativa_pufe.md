**MÓDULO DE NARRATIVA — O FIO DO PUFE (ROLE PLAY & CONSULTA DETERMINÍSTICA)** [ts:2026-09-23] [CONTEXT:modulo_narrativa_pufe]

Este módulo é um ROLE PLAY testável: a árvore (grafo) dos caminhos que o jogador pode trilhar no pufe, com as animações, vozes e textos de cada ramo. Ele é escrito no Palácio e lido pela Sinapse/Digest em runtime — **o texto vira fala e o vocabulário vira conjugação** (escrita = leitura; conjugação é busca por arquivo, nunca invenção).

---

## 1. O CONTRATO DE CENA — TEXTO NARRATIVO NO CANTO INFERIOR (NARRATIVE TYPE)

Cada nó alcançado exibe sua fala como **texto narrativo no rodapé da tela** (estilo legenda de cena), separado do HUD de escolha (topo-direita, `SceneChoiceHUD`):

- **Âncora:** canto inferior da viewport (rodapé largo, `PRESET_BOTTOM_WIDE`), respiro de 24px das bordas — não colide com o `SceneChoiceHUD` (topo-direita) nem com o Chat (camada 120).
- **Paleta do Vazio herdada:** fundo obsidiana translúcida (`0.05, 0.045, 0.07, 0.82`), borda couro sutil, texto pergaminho (`0.84, 0.80, 0.74`), âmbar da lareira no nome do nó/ramo. Fonte: `Cinzel-Regular.otf`. Corpo 14-16px, título do ramo 10px em caixa alta.
- **Camada (layer):** 108 — acima do mundo (100), abaixo do Hub (112) e do Chat (120).
- **Timing:** fade-in 0.35s, permanência = duração do passo da cena coreografada (ou 5s em diálogo simples), fade-out 0.35s.
- **Bloqueio:** enquanto um texto narrativo está em cena, sussurros espontâneos calam — o estado `NARRATIVE_OVERLAY` JÁ existe na reserva do `WHISPER_BLOCK_STATES` (`SceneInsightSubsystem`, linha 89); o texto de rodapé honra essa trava.
- **Sumiço:** `deactivate()` do `MarkerDirector` apaga o rodapé junto com a cena; `ESC` fecha ambos.
- **Fluxo em runtime:** `[E]` → convite (texto no rodapé) → escolha (topo-direita) → `apply_choice` → cena coreografada (`SceneChoreographer`) + voz (`VoiceBankSubsystem`) + texto do ramo no rodapé → grava o fio (`historia.json`) → próximo encontro consulta o módulo e **ecoa**.

## 2. O GRAFO DA HISTÓRIA (ÁRVORE DE RAMOS)

```
                        ┌──────────────────────────┐
                        │ N0  O QUARTO — PÉS DA CAMA│  [E] activate('pufe_cama')
                        └────────────┬─────────────┘
                                     ▼
                        ┌──────────────────────────┐
                        │ N1  O CONVITE (o eco)     │  fala varia pelo fio (historia.json):
                        └──────┬──────────────┬─────┘   sem registro → pergunta inaugural
                               │              │         último="sim" → "vieram ontem..."
                               │              │         último="nao" → "as chamas ainda..."
                      SIM (sim)│              │NÃO (nao)
                               ▼              ▼
              ┌─────────────────────┐  ┌─────────────────────┐
              │ N2  PROXIMIDADE     │  │ N3  DISTÂNCIA       │
              │ female_standing_pose│  │ female_standing_pose│
              │  → sit_meeting      │  │  → leaning          │
              └──────┬──────┬───────┘  └──────┬──────┬───────┘
        sem fio│      │sim    │nao     sem fio│      │nao    │sim
               ▼      ▼       ▼               ▼      ▼       ▼
           N2a      N2b     N2c            N3a     N3b     N3c
        acolhida  reencontro  conquista   recusa   eco da  abismo
        inaugural íntimo      da recusa   inicial  recusa  fechado
```

## 3. MESA DE RAMOS — animação · voz · texto · cena coreografada
## COREOGRAFIA v2 (2026-09-23, decisão de Elias — variar as animações):
## cada cena é uma coreografia de 2–4 passos: chegada elegante em pé →
## pose âncora do ramo → gesto de fechamento. Todas as anim keys abaixo são
## REAIS do CompanionAnimationCatalog (validadas por resolve_ai_tag no probe
## tests/probe_cenas_pufe.gd — nada de nome inventado).

| Nó | Ramo (fio) | Pose/Anim (catálogo real) | Voz (banco real) | Texto no rodapé (fala determinística) | Cena candidata (user://cenas/) |
|----|----|----|----|----|----|
| N1 | convite — sem fio | `female_standing_pose` | `Curiosidade` | "Chegas aos pés da cama como quem pede licença ao escuro. Sentas?" | — (diálogo vivo) |
| N1b | convite — fio `sim` | `female_standing_pose` | `Afeto` | "O abismo lembra de ti. Sentas de novo?" | — (diálogo vivo, o eco muda a pergunta) |
| N1c | convite — fio `nao` | `female_standing_pose` | `Duvida` | "As chamas ainda te bastam? O pufe não morde." | — (diálogo vivo, o eco convida à virada) |
| N2a | SIM — sem fio | `sit_meeting` (pose do perfil) → cena `female_standing_pose` → `sit_meeting` → `sitting_talking` | `Afeto` | "Então vem. O abismo cabe os dois." | `pufe_proximidade_01` |
| N2b | SIM — fio `sim` | `sit_meeting` (pose do perfil) → cena `female_standing_pose` → `brincando_sozinha_sexy` → `brincando_sozinha_de_costas` | `Intimo` | "Voltaste ao mesmo lugar. Desta vez, o pufe sente o teu peso de outro jeito." | `pufe_reencontro_intimo` |
| N2c | SIM — fio `nao` | `sit_meeting` (pose do perfil) → cena `female_standing_pose` → `sit_meeting` → `sitting_talking` → `brincando_sozinha_sexy` + gesto `toque_start` no passo final | `Alivio` | "A recusa foi ponte. Abaixa, que o abismo acolhe a vinda." | `pufe_conquista` |
| N3a | NÃO — sem fio | `leaning` (pose do perfil) → cena `female_standing_pose` → `leaning` → `Stroke Shaking Head` | `Negacao` | "Respeito a distância. As chamas aguardam." | `pufe_distancia_01` |
| N3b | NÃO — fio `nao` | `leaning` (pose do perfil) → cena `leaning` → `Thinking` | `Contemplacao` | "Outra vez a distância. O fogo é bom companheiro; o abismo não insiste." | `pufe_distancia_eco` |
| N3c | NÃO — fio `sim` | `leaning` (pose do perfil) → cena `female_standing_pose` → `leaning` → `bashful` | `Frustracao` | "Tocaste o abismo e deste as costas. As brasas guardam o teu lugar, por ora." | `pufe_abismo_fechado` |

## 4. AS ARESTAS (transições do grafo)

| De | Gatilho | Condição (fonte: `historia.json`, gate selado `_active_marker=="pufe_cama"`) | Para |
|----|----|----|----|
| N0 → N1 | `activate('pufe_cama')` | sempre (câmera dedicada em foco) | N1/N1b/N1c (escolha do nó pelo último evento) |
| N1 → N2 | `apply_choice("sim")` | sempre | N2a/N2b/N2c (escolha pelo fio) |
| N1 → N3 | `apply_choice("nao")` | sempre | N3a/N3b/N3c (escolha pelo fio) |
| N2 → N3 | reativação + `choice="nao"` | fio atual = `sim` | N3c |
| N3 → N2 | reativação + `choice="sim"` | fio atual = `nao` | N2c |
| N* → N0 | `deactivate()` / `ESC` | qualquer | retorno ao jogo livre |

**Regra do eco:** o fio é append-only e a rotação guarda os últimos 40 eventos; o nó de reencontro olha **só o último evento** do pufe (`_ultimo_evento_da_historia` → `_raven_reencontro_choice`). A história não se repete — ela ecoa.

## 5. ROTEIRO DE TESTE (role play) — caminhos que o jogador pode chegar

- **Caminho A — acolhida que vira chama:** visita 1 → SIM → N2a → visita 2 → SIM → N2b (íntima) → visita 3 → NÃO → N3c (abismo fechado). Testa: `sit_meeting`→`sitting_talking`, `brincando_sozinha_sexy`→`brincando_sozinha_de_costas`, `leaning`→`bashful`, vozes `Afeto`/`Intimo`/`Frustracao`.
- **Caminho B — recusa que ecoa:** visita 1 → NÃO → N3a → visita 2 → NÃO → N3b (eco) → visita 3 → SIM → N2c (conquista). Testa: `leaning`→`Stroke Shaking Head`, `Thinking`, `brincando_sozinha_sexy`+`toque_start`, vozes `Negacao`/`Contemplacao`/`Alivio`.
- **Caminho C — oscilação:** A visita alternada SIM→NÃO→SIM→NÃO; cada eco troca o texto do convite (N1b/N1c). Testa: rotação do fio, pergunta variável, `female_standing_pose` como pose-base de convite.
- **Caminho D — permanência (a explorar):** SIM seguido de deitar (`lie_bed` na cama, marker `cama` `rest_on_bed`) — o pufe vira porta para a cama; **fora do gate** (a cama é cenário de momento, não grava fio).

## 6. VOCABULÁRIO DA CONSULTA (material de fala determinística e conjugação)

Por regra (conjugação é recuperação, não criação), as palavras e frases deste módulo são **buscáveis pelo arquivo** — `modulo_narrativa_pufe`:

- **Novos verbos em cena:** ecoar, acolher, abaixar, morder (o pufe não morde), insistir, guardar (as brasas guardam teu lugar).
- **Novos substantivos-conceito:** pufe (não-móvel: altar dos pés da cama), eco (a história que volta), vinda, brasas, abismo-fechado.
- **Novos adjetivos:** acolhedor (o pufe), íntimo (reencontro), distante (eco da recusa), conquistado (a vinda).
- **Frases canônicas (as que a Raven pode repetir sem inventar):** "O abismo cabe os dois." · "Respeito a distância. As chamas aguardam." · "As brasas guardam o teu lugar, por ora." · "A recusa foi ponte."

**Regras do módulo:**
- A fala de cada nó vive AQUI e no perfil `DIRECAO["pufe_cama"]["dialogue"]` (os textos raiz são os mesmos do contrato atual); nunca em texto corrido solto no `historia.json` (o JSON guarda estado e fatos; o memorial guarda significado e veredito).
- Nenhum outro marker ganha fio narrativo nesta fase — poltrona, cavalete, espelho e lareira seguem cenário de momento.
- As cenas `user://cenas/*.tres` da Mesa de Ramos são **candidatas a forjar no MirrorStudio** (estúdio do espelho) — o módulo não as inventa, apenas as nomeia pelo contrato do arquétipo (`SceneArchetypeProfile`).
- Zero tokens: escolha (`apply_choice`/`try_oracle`) + coreografia (`SceneChoreographer`) + voz (`VoiceBank`) + rodapé (HUD) — tudo determinístico, fora do hot path do LLM. Insigh/afinidade seguem o DEZENO (nunca edição manual).

---

## Tecido (axônios do Palácio)

* Dialoga com [[historia_pufe_cenas_coreografadas|a História do Pufe]].
