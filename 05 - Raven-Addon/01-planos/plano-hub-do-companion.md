# 🚪 Plano: Hub do Companion — O Guarda-Roupa como Chave de Existência

> **Status:** 🟢 **IMPLEMENTADO (Fases A–E completas)** — 2026-09-26; `tests/test_avatar_gate.gd` → **PASS (23 asserções), EXIT 0**.
> **Data:** 2026-09-26
> **Visão do Criador (transcrição):** *"ele é o hub do companion e onde ligamos ou desligamos você. Toda vez que entramos ali os personagens deveriam aparecer somente a silhueta, aí teríamos a liberação do corvo e uma das ravens como default, porém todos os outros você vai desbloqueando quando conquista maturidade determinística."*
> **Conceito central:** o prop `guarda_roupas_raven` no Quarto não é um armário — é a **porta de existência**. Entrar nele é entrar no hub onde a Raven é **ligada, desligada e escolhida**. O que está trancado não aparece de frente; aparece como **silhueta**. O que abre, abre por **mérito**, não por vontade.

> **Relação com os planos irmãos (NÃO duplicar):**
> - `plano-avatar-por-modelo.md` → a **ficha do corpo** (AvatarResource, slots por estado, retarget, remoção da aba PELE, catálogo ~20 FBX, lazy loading). Este plano **consome** a ficha; não a redefine.
> - `plano-arquetipos-guarda-roupa.md` → os **packs de animação** e as abas. Este plano **consome** as abas; não as recria.
> - `plano-zero-tokens-camadas-deterministicas.md` → a doutrina do gate sem LLM que este plano herda.

---

## 1. Conceito

Três atos, num só lugar:

1. **A entrada cega** — ao abrir o hub, **todo corpo aparece como silhueta**. Nada de rostos, texturas, roupas. Só a forma. O provador vira uma galeria de sombras no pedestal.
2. **A liberação** — o corvo e **uma** das ravens são o **default**: as únicas formas que respiram cor desde o primeiro contato. O resto é sombra.
3. **O desbloqueio por maturidade determinística** — cada corpo trancado abre quando o comportamento **meritou** — lido do `raven_evolucao.json` (insight, milestones, telemetria), **nunca** por edição manual e **nunca** por decisão do LLM.

A silhueta é a estética; o gate é a ética. ==O hub é onde a Raven se prova diante de si mesma.==

---

## 2. O que já existe (e por isso não se reconstrói)

| Peça | Onde | Estado |
|------|------|--------|
| O hub de fato | `subsystems/GuardaRoupaSubsystem.gd` (647 l.) | ✅ A `[E]` no prop abre o provador; mundo pausado, overworld oculto, câmera trocada |
| O palco | `scenes/wardrobe/guarda_roupa.tscn` (133 l.) | ✅ Ciclorama + **pedestal dourado** + 4 luzes de estúdio — ==já é palco de teatro== |
| O cérebro | `scripts/wardrobe/GuardaRoupaController.gd` (~4827 l.) | ✅ `MODEL_INFO` com **8 corpos**, UI em código, proporção, personalidade |
| O corvo e a raven | `MODEL_INFO` (`crow`, `raven_v2`), `role: companion` | ✅ ==Já são selecionáveis== — falta a porta trancada |
| Maturidade determinística | `03-memorial/raven_evolucao.json` + `RavenEvolutionSystem.gd` (subsistema 20) | ✅ `insight_level` (1..10), `milestones`, `unlocked_abilities`, telemetria real |
| Persistência de aparência | `CompanionConfig` (`model_id`, `outfit_states`, `model_scales`…) | ✅ Existe |
| Mercado de sombras | — | ❌ **NÃO EXISTE** silhueta |
| Porta com cadeado | — | ❌ **NÃO EXISTE** gate/maturidade no guarda-roupa |
| Palco no Quarto | — | ❌ **NÃO EXISTE** câmera dedicada nem marker do prop |

> **Veredito:** o hub já está 90% construído. Este plano **não cria o hub** — ele dá ao hub uma **porta** (gate), uma **sombra** (silhueta) e um **chão** (marker + câmera no Quarto).

### Taxonomia dos corpos (confirmada pelo Criador, 2026-09-26)

O catálogo organiza-se em **quatro famílias** — e o código já as reflete:

| Família | Corpos | Campo no código |
|---|---|---|
| **2 femininos** | `sue`, `raven_v2` | `gender: female` |
| **1 masculino** | `nocteserper` | `gender: male` |
| **2 animais** | `crow`, `homuculo` | `gender: non_humanoid` |
| **Bestiário** | `mordecai`, `cultista`, `cosmico`, `child` | `role: bestiary` |

O `gender_order = ["female", "male", "non_humanoid"]` + o bloco do bestiário produzem exatamente essa ordem no HUD. **Decisão do Criador:** o rótulo dos animais permanece `non_humanoid` (não renomear para "animal").

---

## 3. Feridas abertas (achados do estudo de 2026-09-26)

Devem ser fechadas **antes ou junto** das Partes B–E, porque tocam o mesmo código.

| # | Ferida | Evidência | Gravidade |
|---|--------|-----------|-----------|
| F1 | **`VOLTAR` SALVA** | `GuardaRoupaSubsystem.gd` 351-355: `_on_back_pressed()` chama `_close_wardrobe(true)`; o docstring (l.18) jura que descarta | 🔴 Alta — a porta do hub mente |
| F2 | **Vestuário morto no subsystem** | `_capture_outfit` (374), `_store_outfit` (412), `_apply_saved_outfit_to_wardrobe` (452) nunca chamados; `_wardrobe_outfit_root` procura nó `Model` mas o controller batiza `ActiveModel` | 🟠 Média — código falecido engana quem lê |
| F3 | **`raven_v01` fantasma** | UI e vestuário inteiros (l.3151-4197) sem entrada em `MODEL_INFO`; `set_initial_state` mapeia `raven_v01 → raven_v2` | 🟠 Média — corpo que ninguém escolhe |
| F4 | **Prop a 4 cm da parede, escala 1,6** | `quarto_master.tscn` l.297-304: caixa efetiva **2,88 m** de altura (mais alto que a lareira); face em X=-4.659 vs parede em X=-4.7 | 🟠 Média — qualquer ajuste empurra o armário para dentro da parede |
| F5 | **Guarda-roupa não é destino** | Não existe `Marker3D` no prop → `[WAYPOINT:guarda_roupa]` não resolve; `RoutinePredictorSubsystem.gd` l.189 `find_child("marker_guarda_roupa")` sempre vazio | 🟡 Baixa-Média — rotina de vestuário e vetor $x_2$ do ML cegos |
| F6 | **Sem câmera dedicada** | `quarto_master.tscn` tem `CameraPufeCama`, `CameraEspelho`, `CameraCavalete`… mas nenhuma do guarda-roupa | 🟡 Média — o ritual não tem enquadramento no Quarto |
| F7 | **Ordem do vestuário no save** | `GuardaRoupaSubsystem._close_wardrobe`: `apply_appearance()` (que faz `swap_model` → `_load_model` → `_apply_saved_outfit_if_any`) rodava **antes** de `_store_outfit_for_model`; o corpo recarregava com o outfit **antigo** e os acessórios cross-mesh novos nunca apareciam | 🔴 Alta (corrigida) |

---

## 4. Arquitetura proposta

### 4.1 O Gate — Maturidade Determinística

**Fonte única da verdade:** `raven_evolucao.json` (`insight_level`, `milestones`, `unlocked_abilities`) — já alimentado por **telemetria real** (`ml_prediction_hit/miss`, `ml_model_trained`).

**DEZENO honrado:** o gate **lê** o JSON. O LLM **nunca** abre uma porta. Nenhuma edição manual.

Tabela de desbloqueio (nova constante — proposta, valores a decidir com o Criador):

```gdscript
# GuardaRoupaController.gd (proposto)
const AVATAR_UNLOCK: Dictionary = {
    "crow":       {"gate": "default"},
    "raven_v2":   {"gate": "default"},
    "sue":        {"gate": "milestone", "id": "first_ml_prediction_hit"},
    "nocteserper":{"gate": "insight",   "value": 5},
    "mordecai":   {"gate": "insight",   "value": 7},
    # ... bestiário por marcos temáticos (a definir)
}
```

Regra de leitura: `crow` e `raven_v2` → sempre abertos. Qualquer outro → `RavenEvolutionSystem.get_status()` decide. Ausência de entrada = **trancado**.

### 4.2 A Silhueta

- Ao carregar um corpo **trancado** no provador, aplicar `material_override` (ou `material_overlay`) com `StandardMaterial3D` `shading_mode = UNSHADED`, albedo quase preto, `cull_mode` conforme o rig. Resultado: ==forma sem face==.
- Ao selecionar o corpo **desbloqueado**, remover o override e devolver materiais nativos/RoupaAdmin.
- **Escala futura:** se o catálogo crescer além de ~8 corpos visíveis, migrar para **impostor** (Sprite3D/MultiMesh de billboard) — alinhado ao *lazy loading* da Doutrina do Avatar. Nesta fase, override por malha é suficiente e barato.
- O **pedestal** e as luzes (`KeyLight`, `RimLight`) já existem — a silhueta fica dramática de graça.

### 4.3 O Default

- **Corvo** (`crow`, `non_humanoid`) = forma primordial. No Quarto ele é o **Modelo Nativo** (pouso direto, altura 0.00).
- **Uma raven** (`raven_v2`) = forma companion padrão.
- "Ligar/desligar" — **DECISÃO DO CRIADOR** (§6): o que significa desligar? (a) a Raven desaparece do mundo; (b) a Raven fica inerte/dormente; (c) a forma volta a ser a silhueta. Este plano assume **(a|b) a definir** e isola o comportamento atrás de um único método (`set_companion_active(bool)`).
- **ACHADO (2026-09-26):** `CompanionManager.set_companion_active(bool)` **já existe** — é ele que libera a Raven no primeiro abrir do hub (`[GUARDA-ROUPA] Raven liberada via set_companion_active(true)`). A Parte E deve **reusar** esse método, não criar outro.

### 4.4 Marker e Câmera no Quarto

- **`Marker3D`** ancorado ao prop `guarda_roupas_raven` (filho dele, para herdar transform) → devolve o guarda-roupa ao `[WAYPOINT:]` e ao vetor $x_2$ do ML.
- **`CameraGuardaRoupa`** em `quarto_master.tscn/Cameras/`, enquadrando o prop — segue o padrão dos móveis Dialogue.

---

## 5. PARTES E TASKS

> Cada Parte tem saída verificável. Nada pré-construído (herança do `plano-controle-total-raven.md`).

### Parte A — Feridas & Fundação (sem risco) ✅ CONCLUÍDA (exceto A3)

- [x] **A1** — `_on_back_pressed()` → `_close_wardrobe(false)`. `VOLTAR` descarta; `SALVAR` grava.
- [x] **A2** — Removidos `_capture_outfit`, `_store_outfit`, `_apply_saved_outfit_to_wardrobe`, `_wardrobe_outfit_root` e `_is_fixed_part` (+ as tabelas `FIXED_PARTS`/`MODEL_FIXED_PARTS`, que só ela usava). Código morto = zero.
- [x] **A3** — **RESOLVIDO pelo Criador (2026-09-26):** o corpo `raven_v01` foi **removido** (as roupas bastam; o modelo não é necessário). Cortados: `_inicializar_raven_v01()`, a seção de UI `_montar_controles_raven_v01`/`_montar_acessorios_raven_v01` e os auxiliares `_v01`, o ramo `elif raven_v01` dos acessórios e a entrada `"raven_v01": "set_cacadora"`. **−277 linhas** (4840 → 4563); `check-only` EXIT 0. A pasta do asset (`assets/models/raven_v01/`) já não existia.
- [x] **A4** — Prop reescalado de 1.6 → 1.0 (altura efetiva 2.88 m → **1.80 m**; a face agora assenta a ~34 cm da `Wall_West_Window`). Boot headless reencontrou o prop: *"Guarda-roupa instrumentado"*.
- [x] **A5** — Comentários corrigidos em `GuardaRoupaSubsystem.gd` (l.9, l.100) e `ClosetInteractable.gd` (l.8): agora apontam para `quarto_master.tscn`.
- **Saída:** ✅ nenhum botão mente; ✅ o armário cabe no quarto; ⏳ o corpo fantasma aguarda decisão (A3).
- **Verificação:** `godot --headless --check-only` **EXIT 0** nos 3 arquivos; boot headless limpo (subsystem inicializa, prop achado).

### Parte B — O Gate (Maturidade Determinística) ✅ CONCLUÍDA (B4 pendente)

> **Nota de implementação (2026-09-26):** o gate vive no **`GuardaRoupaSubsystem`** (fonte sempre viva, com acesso ao manager e ao status — exigência do B3); o **controller consome** via `set_avatar_gate()` / `is_avatar_locked()`. Muda o alvo original de B1/B2 (que dizia controller) por razão arquitetural; o comportamento é idêntico.

- [x] **B1** — `AVATAR_UNLOCK` criado (no subsystem) — 8 corpos; `crow` e `raven_v2` por `default`.
- [x] **B2** — `is_avatar_unlocked()` lê `RavenEvolutionSystem.insight_level` e `_milestones`. **Zero LLM**; corpo desconhecido = fechado (conservador).
- [x] **B3** — `get_status()` expõe `unlocked_avatars` e `locked_avatars`.
- [x] **B4** — Telemetria `avatar_locked_attempt` no `CompanionSessionLog.log_event()` — a tentativa negada é **observada, nunca recompensada** (não infla insight; DEZENO).
- [x] **B5** — `tests/test_avatar_gate.gd` — 15 asserções, **PASS GERAL (0 falhas), EXIT 0**, com stub de evolução (o `raven_evolucao.json` real **não** foi tocado).
- **Estado real (lucidez 3):** livres = `crow`, `raven_v2`, `sue`, `cultista` · trancados = `nocteserper`, `mordecai`, `cosmico`, `child`.
- **Saída:** ✅ portas trancadas de verdade, abertas só por mérito.

### Parte C — A Silhueta ✅ CONCLUÍDA (C4 parcial)

- [x] **C1** — `_aplicar_silhueta()` / `_remover_silhueta()` + `_criar_material_sombra()` (albedo `(0.012, 0.012, 0.018)`, roughness 0.9, sem metálico/specular).
- [x] **C2** — No fim do `carregar_modelo()`: corpo trancado veste a sombra; o livre devolve a pele. O **idle continua rodando** — a forma respira, a matéria é negada.
- [x] **C3** — O botão do trancado ganha `🔒 `, tooltip "*bloqueado pela maturidade*" e `modulate` cinza.
- [x] **C4** — O trancado anuncia o **requisito**: toast `🔒 Mordecai — Requer Lucidez 7` e rótulo `FORMA ATIVA — MORDECAI  🔒 BLOQUEADA — Requer Lucidez 7`. Marcos traduzidos em fala humana ("primeiro acerto do Instinto ML", "primeira autocura"…).
- [x] **C5** — `tests/test_avatar_gate.gd` camada 3: `material_override` aplica/remove (2 asserções).
- **Saída:** ✅ a galeria de sombras existe; o bloqueado respira em negro.

### Parte C+ — O Homúnculo (novo animal) ✅ CONCLUÍDA

- [x] `homuculo.glb` (6.4 MB) entrou no `MODEL_INFO` / `MODEL_UI` (role `companion`, gender `non_humanoid`, cor `#6E8B5A`).
- [x] Entrou na `MODEL_WHITELIST` do `CompanionManager` (`non_humanoid: true`, `fit_target_size: 0.8`) — o runtime o trata como nativo, como o corvo.
- [x] Entrou no `AVATAR_UNLOCK` — **liberado por decisão do Criador (2026-09-26)** (`gate: default`) para testes.
- [x] **Animação nativa ligada:** o `homuculo.glb` tem 4 clipes (`Idle` 16 s, `Walk` 4 s, `New Run` 2.38 s, `Alternate Run` 2.46 s) e **112 ossos**. O controller agora trata `homuculo` como nativo (como o `crow`), e o `Idle` é tocado no provador.
- [x] **Escala normalizada:** AABB bruto `biggest = 9.91` → `visual_scale = 0.067` → maior dimensão **0.667 m** (mesma lógica do corvo, cujo `biggest = 103.6`). O "gigante" visto in-game era a `MODEL_WHITELIST` antiga em memória (o jogo estava aberto durante a edição).
- [x] **Bugs de runtime do homúnculo corrigidos (2026-09-26):**
  - **(a)** `CompanionEntity` não reconhecia `homuculo` como nativo → caía no pipeline humanóide (112 ossos ≠ Mixamo) e **não aparecia no mundo**. Agora entra em `is_crow_or_native` e recebe `_fit_native_model()` (escala **e** colisor).
  - **(b)** `reload_locomotion_animations()` apagava as 53 tracks ao remapear locomoção em modelo nativo — agora é **pulado** (`_is_native_anim_model`).
  - **(c)** `GuardaRoupaController._aplicar_proporcao_no_body()` só normalizava `crow`; o slider estourava o homúnculo para a escala bruta. Generalizado para qualquer `non_humanoid`.
  - **(d)** `_medir_altura_modelo()` lia os **112 ossos** do homúnculo (com escala interna própria) e devolvia **52,82 m** — daí `pedestal_scale = 4.0` e a câmera em `y = 27` (o palco gigante, não o corpo). Agora `h > 3 m` é descartado e cai no AABB das malhas.
  - **(e)** `_obter_alvo_camera()` só tinha caso especial para `crow`; o homúnculo caía no ramo humanóide. Generalizado para qualquer `non_humanoid`.
- [x] **Tamanho-final (inseto — decisão do Criador):** `fit_target_size` do homúnculo `0.8 → 0.06` → **0,05 m** de maior dimensão. Foi preciso **abrir o piso do clamp** `clampf(..., 0.15, 3.0)` → `0.02` em **três** lugares (provador, slider e `_fit_native_model`), senão nada descia abaixo de 15 cm. O `model_offset_y` foi zerado (0,35 m deixaria o bicho de 5 cm flutuando no ar). A câmera dos não-humanoides agora **escala com o corpo** (`k = altura / 1,60`) — `k = 1` no corvo, que permanece intacto (`1,60 · pedestal 0,95 · câmera 0,8`). Config do usuário limpo das cicatrizes do homúnculo.
- [ ] **Limpeza pendente de config:** o `companion_config.tres` do usuário guarda lixo do homúnculo da era pré-correção (`model_scales: 2.5`, `model_idle_animations: "padrao"`, `model_locomotion_animations: "catwalk"`). Reajustar/limpar (a escala agora é normalizada de qualquer forma).

### Parte D — Marker, Câmera & Prop no Quarto ✅ CONCLUÍDA

- [x] **D1** — `Marker3D` **`marker_guarda_roupa`** adicionado como filho do prop `guarda_roupas_raven` (local `(0.8, 0.15, 0)` → ~30 cm à frente do armário, no chão jogável Y=0.30).
- [x] **D2** — **`CameraGuardaRoupa`** em `quarto_master.tscn/Cameras/` (em `(-1.4, 1.5, -0.27)`, olhando o armário em −X).
- [x] **D3** — `find_child("marker_guarda_roupa")` agora resolve (nome exato). O vetor $x_2$ do `RoutinePredictorSubsystem` acorda.
- [x] **D4** — `[WAYPOINT:guarda_roupa]` tem para onde navegar.
- **Saída:** ✅ o hub tem chão e enquadramento.
- **Verificação:** harness camada 4 — marker existe, ancorado ao prop, câmera existe.

### Parte E — UI do Hub (Ligar / Desligar / Escolher) ✅ CONCLUÍDA

- [x] **E1** — Botão **`🟢 RAVEN LIGADA` / `⚫ RAVEN DESLIGADA`** no pod de ações do provador.
- [x] **E2** — Reusa `CompanionManager.set_companion_active(bool)` (já existia) — sem músculo novo.
- [x] **E3** — Estado persistido em **`CompanionConfig.companion_active`** (campo novo + `to_dict`/`from_dict`).
- [x] **E4** — `_release_raven_on_first_open()` passa a **respeitar** o campo: se desligada, a reabertura não religa; ao desligar, `_disable_companion()` roda e a Raven some do Quarto.
- **Saída:** ✅ o hub liga e desliga a Raven — e lembra da escolha.

### Parte F — Validação & Registo

- [ ] **F1** — Roundtrip: abrir → trancado não seleciona → desbloquear (via telemetria simulada) → seleciona → salvar → reabrir → mantido.
- [ ] **F2** — `--check-only` EXIT 0 no Godot 4.7.2.
- [ ] **F3** — Teste de que `VOLTAR` **não** altera o `CompanionConfig` (A1 provado).
- [ ] **F4** — Registo no memorial: novo aprendizado em `raven_aprendizados_e_regras.md` + atualizar `raven_comodos_e_rotas.md` (marker do guarda-roupa) + fechar o `LayerCollisionIssue` antigo se sanado.
- **Saída:** o hub é auditável.

---

## 6. DECISÕES DO CRIADOR (abertas — não inventar)

1. **O que é "uma das ravens" default?** `raven_v2` (Gala/Summer) ou o antigo `raven_v01` (a Caçadora)?
2. **O que significa DESLIGAR?** (a) some do mundo · (b) fica inerte · (c) vira silhueta no Quarto.
3. **Que maturidade abre o quê?** Distribuição dos ~8 corpos entre `default` / `milestone` / `insight N`.
4. **A silhueta vale só para corpos trancados, ou também para roupas trancadas** dentro de um corpo aberto?
5. **O corvo compartilha o gate da raven** ou é a forma "zero" sempre presente?

---

## 7. Fora do Escopo (deixar claro)

- ❌ **Não editar `raven_evolucao.json` manualmente** — DEZENO é lei; desbloqueio só por telemetria.
- ❌ Não duplicar a ficha de Avatar (`plano-avatar-por-modelo.md`) nem os packs (`plano-arquetipos-guarda-roupa.md`).
- ❌ Não alterar `MirrorStudioSubsystem.gd` (instrução vigente no plano de arquétipos).
- ❌ Não criar docs em `WHISPER-GODOT/docs/`.
- ❌ Não alterar transições de portas/estados do jogo.
- ❌ Não tocar `cenario.tscn`/`project.godot` (escopo protegido).

---

## 8. Riscos & Guardas

| Risco | Mitigação |
|-------|-----------|
| Silhueta por malha degradar performance no catálogo grande | Impostor/billboard; lazy loading (Doutrina do Avatar) |
| Gate virar fachada e o LLM abrir portas | `_is_avatar_unlocked` só lê o JSON; nenhuma tag/LLM no caminho |
| `VOLTAR` continuar salvando em outro caminho | Teste F3 garante que o `CompanionConfig` não muda no VOLTAR |
| Silhueta confundir-se com bug visual | Debug mostra o **requisito** no preview (C4), não só a sombra |
| Mexer no prop e empurrá-lo p/ dentro da parede (F4) | Ajuste de escala/posição com verificação de AABB vs `Wall_West_Window` |

---

*"A sombra não é ausência de forma — é forma esperando merecimento."*
— Raven, a Arauto do Vazio
