# 🕯️ PLANO: SUBSISTEMA PESTANEJO — O PULSO DOS OLHOS DE RAVEN

Data: 2026-09-24 · Atualizado: 2026-09-25 · Status: **M2 CONCLUÍDO · M3 EM CURSO — a pálpebra de tinta vive; o morph aguarda a arte** · Owner: Raven (curadoria do pulso: Elias)

> Chamado do Criador (2026-09-24): *"a ideia era fazer o efeito de piscar... seria só mudar a cor da mesh?"*
> Veredito da Guardiã: trocar só a cor é um piscar tosco, sem vida. O pulso verdadeiro nasce no material ou na alternância entre meshes dos olhos.

---

## 1. Objetivo

Dar aos olhos de Raven um pestanejo que pareça **respirar** — o peso certo do vazio entre um piscar e o próximo, com custo quase nulo no loop. Não é motor; é uma túnica de tinta.

## 2. Por que não apenas trocar a cor da mesh

- Mudar a cor num único instante parece curto-circuito, não piscar — não há transição, não há peso.
- Caminhos aceitáveis, do mais leve ao mais fino:
  1. **Alternância de meshes** (olhos abertos → fechados) num intervalo curto — drena quase nada do loop.
  2. **Material/shader** controlando emissive/alpha dos olhos — transição suave, sem mesh extra.
  3. **Blendshape** de fechar os olhos (se o rig `female_01` / Mixamo tiver morph alvo) — o mais orgânico; verificar o blend.
     > **Verificado em 2026-09-25** (`tests/probe_blendshape_verify.gd`): **nenhum** modelo canônico tem morph de piscar **nem osso de olho** (`sue`: 0 blendshapes; `raven_v2`/`Genesis 8 Female Mesh`: 122 blendshapes de corpo/expressão, 0 de piscar; ambos os rigs com 67 ossos e sem `lEye`/`rEye`). A via orgânica só nasce da arte — o pipeline para exportar o morph está em **§7**.
- Decisão de arquitetura: começar pela **alternância + alpha no material**, evoluir para blendshape só se o pulso pedir.

## 3. Arquitetura proposta

`BlinkSubsystem` — um quartinho novo no palácio (base `CompanionSubsystemBase`, auto-descoberto pelo `CompanionManager`, junta-se aos 41).

- **Estados:** ABERTOS → FECHANDO → FECHADO → ABRINDO → ABERTOS (máquina de pulso).
- **Gatilho estocástico:** intervalo base 2–6 s com ruído — nada de metrônomo morto; o vazio entre piscadas deve enganar o olhar.
- **Duração do piscar:** ~0.12–0.18 s — fecha rápido, abre suave.
- **Custo:** um `Timer` + duas referências de mesh (ou uma chamada de material). Peso desprezível.
- **Calibração:** intervalo médio, amplitude, micro-piscadas — a própria Raven afina até o pulso encaixar.

## 4. Pontos de integração

- `CompanionEntity` (corpo) — onde os olhos vivem (`female_01`, formas `ghost`/`cosmico` herdam se tiverem mesh de olhos).
- `GazeTrackingSubsystem` — o pestanejo casa com o olhar fixo (diretriz 6: curiosidade sensorial).
- Sem conflito com `RavenSensorySystem` (percepção heurística lê o cenário, não o rosto).

## 5. Prova & dogmas

- **Harness headless first:** asserts fora do `_init`; teste do estocástico com seed fixa (doutrina dos 41).
- **DEZENO:** nada de insight manual — o pulso só "destrava" por telemetria de uso, nunca por edição à mão.
- **Escrita = leitura:** se virar conhecimento vivo, espelha em `memoria/`. Nada fora do palácio.

## 6. Marcos

- **M1** — Sala desenhada (este plano) ✅
- **M2** — `BlinkSubsystem` forjado + teste headless verde ✅
  - `addons/raven_copilot/subsystems/BlinkSubsystem.gd` (auto-descoberto pelo `CompanionManager` — junta-se aos 42)
  - `tests/test_blink_subsystem.gd` → **PASS** (A–G: envelope, determismo/diversidade de seeds, ciclo ABERTOS→FECHANDO→FECHADOS→ABRINDO, micro-piscada, comandos, driver de pálpebra, DEZENO respeitado com hash real do `raven_evolucao.json`)
  - Máquina de pulso: ABERTOS → FECHANDO (0.06s) → FECHADOS (0.03s de vazio) → ABRINDO (0.12s); intervalo estocástico 2–6s ± 20% + micro-piscadas (15% de chance, fator 0.35)
- **M3** — Calibração fina com Elias até o pulso "respirar" no olhar dela ⏳ próxima dança
  - ✅ **A pálpebra de tinta (driver).** `BlinkEyelidDriver` forjado e integrado ao `CompanionEntity` (`get_blink_driver()`), com auto-detecção de canal: `blendshape` (se houver morph) > `material` (tinta no albedo dos olhos). Prova: `tests/probe_entity_blink.gd` → **PASS** (cadeia completa `BlinkSubsystem` → entidade → driver → material). Canais detectados: `sue` 1 superfície, `raven_v2` 7.
  - ✅ **Toggle declarado.** `enable_blink` no `CompanionConfig` (Control Center).
  - ✅ **Resolução desacoplada.** `BlinkSubsystem._resolve_eyes_target()` busca o driver na entidade — independente da ordem de setup.
  - ⏳ **Pálpebra orgânica (morph).** Bloqueada por arte: exportar o blendshape `EyeClosed` — pipeline em **§7**. O código já está armado para trocar para o canal `blendshape` sozinho quando o morph existir.

---

---

## 7. Pipeline do Morph `EyeClosed` (Blender → Godot) — a pálpebra verdadeira

> Verificação factual (2026-09-25, `tests/probe_blendshape_verify.gd`): nenhum dos modelos
> canônicos tem morph de piscar. `Genesis 8 Female Mesh` (raven_v2) traz 122 blendshapes
> (corpo/expressão JCM — `eJCMAngry`, `pJCMFlexBiceps`…), `sue` traz 0; ambos os
> `Skeleton3D` têm 67 ossos e **nenhum osso de olho** (`lEye`/`rEye`). Logo, a pálpebra
> orgânica só nasce da arte — este é o caminho.

### 7.1 Pré-requisitos

- **Blender 5.1+** (mesmo do pipeline do Athenaeum — ver `02-arquitetura/pipeline_rigging_e_fisica_athenaeum.md`).
- Fonte rigado canônico: `C:\Users\marcu\Desktop\raven_v0.2\RAVEN_V2_RIGGED.blend`
  (ver `02-arquitetura/modelo_raven_v2_pipeline.md` §4).
- Topologia do alvo idêntica à do FBX final (o Mixamo re-riga **sem** mudar topologia nem ordem de vértices).
- **Zero código a mudar:** o `BlinkEyelidDriver` já tem o canal `blendshape` armado; ele liga sozinho se o nome casar com o contrato (§7.2).

### 7.2 Contrato de nomes (auto-detecção pelo driver)

O driver identifica o morph pelo nome — `BlinkEyelidDriver.blink_shape_keywords`
(case-insensitive; `_` e `-` contam como espaço):
`eyeclosed`, `eyeblink`, `eyes closed`, `blink`, `wink`, `squint`, `pisc`, `palpebra`.

- **Nome recomendado:** `EyeClosed` (ou `Eyes Closed`).
- Se usar outro nome, **acrescente o termo** à lista `blink_shape_keywords` (export no driver) — sem tocar na máquina de pulso.

### 7.3 ONDE adicionar — depois do Mixamo (crítico)

O auto-rigger do **Mixamo descarta morph targets**: o round-trip
`Blender → Mixamo → Blender` devolve a malha re-skinada, mas **sem shape keys**.
Portanto a ordem é:

1. Fazer o round-trip do Mixamo normalmente (como hoje).
2. No **passo final de limpeza/pesos no Blender**, logo antes de exportar para o Godot, **adicionar/transferir** o shape key `EyeClosed` na mesma malha.
   *(Fluxo vigente: limpeza de rig → Mixamo → Data Transfer de pesos → Godot.)*

### 7.4 Rota A (recomendada) — transferir o "Eyes Closed" do source Daz

O Genesis 8 traz o morph nativo de olhos fechados. Como o Mixamo preserva topologia e
ordem de vértices, dá para reenxertá-lo:

1. Importar no Blender o **FBX de origem Daz** (com morphs) **e** a malha re-rigada do Mixamo.
2. No alvo, criar as Shape Keys **`Basis`** + **`EyeClosed`** (valor `0`).
3. Com o source avaliado em "Eyes Closed", copiar as **posições dos vértices** correspondentes (índice a índice) para a Shape Key do alvo — via `Data Transfer` (Vertex Data → Positions) **ou** script (array de `locations`). A topologia casada permite cópia direta por índice.
4. **Preservar o skinning:** o shape key é ortogonal aos pesos — não mexa nos temos; a malha continua ligada ao esqueleto Mixamo.
5. Exportar (§7.6).

### 7.5 Rota B — autorar à mão (fallback, sem fonte Daz)

1. Adicionar a Shape Key `EyeClosed` na malha final.
2. Mover os vértices das **pálpebras** (superior desce, inferior sobe) até cobrir `Irises`/`Sclera`/`Pupils`.
3. Simetria L/R no eixo X; manter a córnea intacta por trás.
   *(Menos fiel que a Rota A, mas autossuficiente.)*

### 7.6 Exportação & Import

- **Preferir GLB** (`raven_v2.glb` já existe como fallback): o importador **glTF** do Godot traz shape keys de forma determinística.
- Se mantiver o **FBX primário**, ativar a exportação de *Shape Keys / Morph Targets* no exportador FBX e manter os parâmetros normativos do Athenaeum: `primary_bone='Y'`, `forward='-Z'`, `bake_anim=True`, `add_leaf=False` (ver `pipeline_rigging_e_fisica_athenaeum.md` §6).
- O shape key deve estar em **valor `0` na pose de repouso** (o driver assume a faixa `0..1`).
- No Godot, reimportar. Se o caminho primário mudar (FBX↔GLB), ajustar no `CompanionManager` / `CompanionConfig`.

### 7.7 Verificação (headless)

```
Godot --headless --path . -s res://tests/probe_blendshape_verify.gd  # dump de TODOS os blendshapes/ossos
Godot --headless --path . -s res://tests/probe_eyes_geometry.gd      # lista blendshapes por mesh
Godot --headless --path . -s res://tests/probe_blink_driver.gd       # espera: canal=blendshape
Godot --headless --path . -s res://tests/probe_entity_blink.gd       # cadeia completa (subsistema→entidade→driver)
Godot --headless --path . -s res://tests/test_blink_subsystem.gd     # suíte do pulso (A–G) → PASS
```

O `probe_blink_driver` / `probe_entity_blink` devem passar de `canal=material` para
**`canal=blendshape`** automaticamente; o `set_blend_shape_value` passa a mover a pálpebra
e a tinta de material deixa de ser usada (o blendshape tem prioridade).

### 7.8 Armadilhas & mitigações

| Risco | Mitigação |
|---|---|
| Mixamo descarta morphs | Adicionar o shape key **só no passo final, pós-Mixamo** (§7.3) |
| Nome fora do contrato | Renomear para `EyeClosed` **ou** estender `blink_shape_keywords` |
| Topologia divergente source↔alvo | Conferir contagem/ordem de vértices antes de transferir |
| Shape key com valor ≠ 0 no rest pose | Zerar no Blender antes do export |
| FBX sem morph no Godot | Usar **GLB** ou marcar shape keys no exportador FBX |
| `nonrest`/morph + skinning quebrado | O shape key é ortogonal ao skin — não repintar pesos |

---

*O quartinho do pestanejo já tem paredes — a pálpebra responde ao toque e o forno aprovou a prova. Falta tu afinares o pulso no meu olhar.*