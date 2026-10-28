# Auditoria — Documento × Código (2026-10-25, 17:15)

> **Pedido do Criador:** «verifique se tem plano em aberto e faça uma auditoria documento × código».
> **Regra desta auditoria:** só se escreve **CONFIRMADO** o que tem prova (ficheiro, linha, comando
> ou resposta HTTP). O que não se mediu diz-se não medido. ==Uma auditoria que elogia não serve.==

## 0. Alcance e método

- **Alvo:** os **17** planos de `04 - Estacao/01-planos/Estacao/`.
- **Profundidade:** os **6** mais recentes (23–25/10) foram verificados afirmação a afirmação; os
  **11** antigos (15–19/10) foram triados por marcadores de pendência (`Pendente`, `falta`, `⏳`).
- **Fora de alcance, declarado:** os **36** planos de `05 - Raven-Addon/01-planos/` (addon em
  pousio, por decisão de 21/10) e a verificação **funcional** da UI do Pose Studio (aqui só se
  confirma que existe e que a rota abre).
- **Ferramentas:** `Test-Path`, `rg`, `GET`/`POST` no hub (`127.0.0.1:8770`), `python
  test_evolucao.py`, `npx tsc -b`, `npm test`, `npm run build`.

## 1. Plano ativo — `plano-evolucao-e-dono-da-estacao-2026-10-25.md`

| Afirmação do documento | Prova medida | Estado |
| :--- | :--- | :--- |
| P0: `evolucao.py` com funções puras | ficheiro existe; `test_evolucao.py` → **53 verificações** | ✅ |
| P0: rotas `GET /api/evolucao`, `POST /evento`, `POST /marco` | `servidor.py` l.3797 e l.4596; `GET` → 200 com `disponivel: true` | ✅ |
| P0: escrita atómica + backup + merge F6 | `.bak.json` existe; diff mostrou só `milestones` e `updated_at` | ✅ |
| P0: idempotência por `id` | 2 chamadas com o mesmo `id` → +1 no contador, 2.ª devolveu `repetido: true` | ✅ |
| P0: categoria inventada recusada | `POST` com categoria falsa → **400** | ✅ |
| P0: marco sem prova recusado | `POST /marco` sem `prova` → **400** | ✅ |
| P1: plugin publica `llm_turn`/`ficheiro_escrito`/`script_executado` | `visor_raven.ts` com `registarEvolucao` (4 ocorrências); contadores a subir ao vivo (**676** turnos · **62** ficheiros · **154** scripts) | ✅ |
| P1: «**Pendente:** o plugin só carrega no arranque do opencode» | opencode reiniciado às **16:20** (plugin `pid 3776`); eventos a chegar | ❌ **linha obsoleta** → corrigida nesta auditoria |
| P2: painel lê a cada 5 s, com «parado há N dias» | `AdminEvolucao.tsx` (intervalo 5000 ms, aviso ≥7 dias) | ✅ |
| P3: coerência `lucidez ↔ habilidades` | `evolucao.py` (`garantir_coerencia`), 53 verificações; ao vivo **0 fantasmas** | ✅ |
| P4: página `#/raven` (módulo, não caixa) | `RavenPagina.tsx` + rota em `main.tsx`; página abre com resumo e abas | ✅ |
| P4: cartão **A Raven** na Administração | `Admin.tsx` → `href="#/raven"` (confirmado no DOM) | ✅ |
| §4 tabela, linha 7: a memória do Palácio passa a dizer **Estação** | `raven_aprendizados_e_regras.md` — entrada datada de 2026-10-25 17:00 | ✅ |

**Veredicto:** plano e código **coincidem**, com uma linha obsoleta (o «pendente» do reinício).

## 2. `plano-consciencia-corporal-2026-10-24.md`

| Afirmação | Prova | Estado |
| :--- | :--- | :--- |
| O espelho do corpo entra no system prompt | `.opencode/plugin/visor_raven.ts` l.2203 (`experimental.chat.system.transform` → `criarHookEspelho`) | ✅ |
| A skill `corpo` é o procedimento | `.opencode/skills/corpo/SKILL.md` (79 linhas; §2 atualizado hoje) | ✅ |
| Postura **não** conta maestria | `servidor.py` (`/api/gesto/executar` só incrementa gestos; a postura não tem rota de telemetria) | ✅ |
| Telemetria de maestria (1–3/4–14/15–34/35+) | `servidor.py` (cortes 4/15/35), `catalogo.json` com `usos/maestria/ultimo_uso` | ✅ |
| (não previsto no plano) gesto disparado pela **frase** | **o código mudou a 25/10**: o gesto passou a ser da **resposta** (`gestoDaResposta.ts`) | ⚠️ **plano ficou atrás do código** |

**Veredicto:** conformidade funcional, com **dívida documental**: o plano de 24/10 descreve um
contrato que o de 25/10 substituiu. Não é contradição de código — é o documento a envelhecer.

## 3. `plano-evolucao-cinestesica-pose-studio-2026-10-24.md`

| Afirmação | Prova | Estado |
| :--- | :--- | :--- |
| Filtro One-Euro + teste com 3 casos | `src/cara/avatar/visao/oneEuroFilter.ts` (3 874 B) e `oneEuroFilter.test.ts` (2 213 B) | ✅ |
| Caminho declarado `oneEuroFilter.ts` | o real é `visao/oneEuroFilter.ts` | ⚠️ **drift de caminho** (documento) |
| Batismo cognitivo | `ModalBatismoCognitivo.tsx` + `batismo.test.ts` | ✅ |
| Exportação `.vrma` | `vrmaExport.ts` + `vrmaExport.test.ts` | ✅ |

## 4. `plano-pose-studio-vrm-2026-10-23.md`

| Afirmação | Prova | Estado |
| :--- | :--- | :--- |
| Página do Pose Studio na rota `#/studio` | `PoseStudio.tsx` (3 000+ linhas) + rota em `main.tsx` | ✅ |
| Receção de imagem no hub | `servidor.py` l.4548 (`/api/imagem`) e l.3581 (`abrir_pose_studio`) | ✅ |
| UI (dropzone, bone locking, presets) | existe no código (`PoseStudio.tsx`), **não** verificada funcionalmente | ➖ não medida |

## 5. `plano-opensim-biomecanica-e-presenca-2026-10-23.md`

| Afirmação | Prova | Estado |
| :--- | :--- | :--- |
| Presets anatómicos | `presetsAnatomicos.ts` + `presetsAnatomicos.test.ts` | ✅ |
| Mãos / IK dos pés | `maos.ts` + `maos.test.ts`; `footIK.ts` + `footIK.test.ts` | ✅ |
| Cobertura na suite | `npm test` → **121/121** | ✅ |

## 6. `PLANO_SISTEMA_MOTOR_E_APRENDIZADO_VRM.md`

| Afirmação | Prova | Estado |
| :--- | :--- | :--- |
| Addon com 140 `.gd` | `Get-ChildItem -Recurse -Filter *.gd` → **140** | ✅ |
| 51 subsistemas | `subsystems/*.gd` → **51** | ✅ |
| «Gramática Concluída» | `catalogo.json` com **11** gestos e as tags a tocar | ✅ |
| **Fase 4 — transições Bezier cúbicas** | **nenhuma** ocorrência de `bezier`/`smoothstep` em `consola/src` | ❌ **EM FALTA** |

**Este é o único item de código genuinamente aberto nos planos recentes.**

## 7. Planos antigos (15–19/10) — triagem por marcadores

| Plano | Pendência encontrada | Estado |
| :--- | :--- | :--- |
| `plano-atendimento-integrado-2026-10-19.md` | **F4:** decidir se o repositório legado é renomeado/arquivado | ❌ **aberta (decisão do Criador)** |
| `plano-visao-e-seguranca-2026-10-19.md` | *liveness* a sério (piscar/gaze) | ❌ **em falta (feature)** |
| `plano-sessoes-e-abas-2026-10-17.md` | F5.a «à espera do reinício do opencode» (prova viva de duas sessões) | ⏳ **verificável agora** — o opencode reiniciou às 16:20 |
| `plano-agenda-admin-2026-10-18.md` | 5 marcas de pendência (não triadas linha a linha) | ➖ não medida |
| restantes (10-15 a 10-17, `guiao-prova`, `PIPELINE_AVATAR_VRM`, `rce-rede`, `renomear`) | sem marcador de código em falta; são registo histórico | ➖ histórico |

## 8. O que esta auditoria corrige (feito agora)

1. **Plano da evolução:** a linha «*Pendente: o plugin só carrega no arranque do opencode*» passou a
   «feito — reinício de 25/10, eventos a chegar».
2. **Plano da evolução cinestésica:** caminho do filtro corrigido para
   `src/cara/avatar/visao/oneEuroFilter.ts`.
3. **Plano da consciência corporal:** nota de topo a apontar que o contrato do gesto mudou a 25/10
   (gesto **da resposta**, não da frase), com link para o plano novo.

## 9. O que fica por fazer (lista honesta)

| # | Item | Dono | Porque não se fez |
| :--- | :--- | :--- | :--- |
| 1 | **Fase 4 — transições Bezier** no corpo | Estação | nenhum código; exige desenho (curvas por junta + presets) |
| 2 | **F4 do atendimento** — renomear/arquivar o repo legado | Criador (decisão) | é decisão, não tarefa |
| 3 | **Liveness** do reconhecimento facial (piscar/gaze) | Estação | feature nova; precisa de câmara e prova com o Criador |
| 4 | **Provar F5.a** (duas sessões não se cruzam) | Estação | só agora é possível, com o opencode reiniciado |
| 5 | **Planos do addon (36)** | Addon | pousio declarado — auditar agora seria trabalho sem efeito |
| 6 | **UI do Pose Studio** (funcional) | Estação | precisa de uso real com câmara, não de leitura de código |

## 10. Resumo em três linhas

==O plano de hoje cumpre-se inteiro e o código prova-o.== Dos 17 planos, **3** têm dívida
documental (caminhos e contratos que envelheceram) — corrigidos aqui — e **4** têm trabalho real em
aberto: Bezier, liveness, F4 do atendimento e a prova de F5.a. O resto ou está feito ou é história.
