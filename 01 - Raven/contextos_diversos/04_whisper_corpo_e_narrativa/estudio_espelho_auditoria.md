# Auditoria: Unificação Soberana do Estúdio Espelho & Sequenciador de Idles

> **Data da curadoria:** 2026-09-28
> **Origem:** `docs/material a ser curado/auditoria-unificacao-estudio-espelho-nova 2.md`
> **Relacionado:** [[raven_arquitetura_e_planos|Arquitetura e Planos]], [[raven_pesquisas|Pesquisas Técnicas]], [[raven_scripts_e_desenvolvimento|Scripts e Desenvolvimento]], [[ia_em_jogos|IA em Jogos]]

---

## 📌 Resumo Executivo

O **Estúdio Espelho** foi unificado no ambiente isolado `(25000, 2000, 0)`. A UI de **4 Etapas** substituiu as interfaces legadas, integrando-se ao `MirrorStudioSubsystem` com tema **Branco Gelo (`#edf2f7`)** e **Púrpura do Vazio (`#a855f7`)**.

**Componentes principais:**
- Scrubber de Linha do Tempo
- Rotação Yaw
- Construtor de Idles/Movesets compostos
- Gestão de arquivos `.tres`

---

## ✅ Achados Resolvidos (Rodadas 1–3)

| Item | Diagnóstico | Solução | Status |
|------|-------------|---------|--------|
| **Achado 1** (`carregar_pose`) | `SCRIPT ERROR`: atribuição inválida de `dance_loop_anim` em `Node3D` | Guardas `if "dance_loop_anim" in _companion_ref:` em `MirrorStudioSubsystem.gd:540,627` (+ `is_dance_loop`, `velocity`) | ✅ **Resolvido** — 0 SCRIPT ERROR em 6/6 execuções |
| **Achado 2 & D5** (Asserções cegas) | Teste validava apenas nome da pose | Asserções matemáticas no probe: Spine 15.0°, reset/Quat Rest, `_cached_anim_id`, `is_queued_for_deletion()` | ✅ **Parcial** — asserções passam, mas vazamento não medido |
| **Achado 4** (`asset_purge_requested`) | Botão de purga era stub | `_on_asset_purge_requested` em `EstudioEspelhoController.gd:755-772` varre `temp_*`/`tmp_*`/`.tmp` em `user://anims|poses|cenas` | ✅ **Resolvido & Testado em Disco** |
| **Menor 1** (Respawn 3× IK) | `[MirrorIK] Inicializado` 3× por recriação | `_spawn_ik_controller()` reusa controlador existente | ✅ **Resolvido** |
| **Menor 2** (Código morto `_spawn_ui`) | Carregava `MirrorStudioUI.gd` sem uso | Bloco removido; sem referências ao script legado | ✅ **Resolvido** |
| **Menor 3** (Divergência de rótulo) | Esqueleto 67 ossos vs texto 65/67 | Rótulo unificado: *"Skeleton3D detectado com 67 ossos (padrão 65 essenciais / 67 expandido com clavículas)"* | ✅ **Resolvido** |

---

## 🔧 Rodada 3 — `_safe_play` (2026-09-27)

**Problema:** `ERROR: Animation not found: "standing_01"` (2×/execução) — `_on_animation_selected()` chamava `play()` sem verificar se a animação existe no `AnimationPlayer` do ator.

**Correção aplicada** em `MirrorStudioSubsystem.gd`:

```gdscript
## Toca a animação apenas se ela existir no AnimationPlayer, evitando o erro
## "Animation not found" para ids ausentes no catálogo do estúdio.
func _safe_play(ap: AnimationPlayer, anim_name: String, blend: float = 0.3) -> bool:
	if not ap or not is_instance_valid(ap) or anim_name.is_empty():
		return false
	if not ap.has_animation(anim_name):
		return false
	ap.play(anim_name, blend)
	return true
```

**Aplicado em 3 call sites:**
| Local (antes) | Depois |
|---|---|
| `fechar_estudio()` — `play("idle", 0.4)` | `_safe_play(_anim_player_ref, "idle", 0.4)` |
| `_trigger_dance_mode()` — `play(resolved, 0.3)` | `_safe_play(_anim_player_ref, resolved, 0.3)` |
| `_on_animation_selected()` — `play(resolved, 0.3)` | `if _safe_play(...): speed_scale = _anim_speed` |

**Resultado medido (3 execuções):**
```
RUN 1 => Exit=0 | AnimNotFound=0 | 2 ObjectDB + 1 resource
RUN 2 => Exit=0 | AnimNotFound=0 | 2 ObjectDB + 1 resource
RUN 3 => Exit=0 | AnimNotFound=0 | 2 ObjectDB + 1 resource
```

✅ **`Animation not found`: 2/2 → 0/0. Eliminado.** As 11 asserções continuam passando (11/11).

---

## ⚠️ Pendências Abertas (Estado em 2026-09-27)

| # | Pendência | Gravidade | Observação |
|---|-----------|-----------|------------|
| **1** | **Vazamento `ObjectDB`/`resources` no encerramento** (2 ObjectDB + 1 `SceneSequenceResource.gd`) | 🟠 **Média** | Reproduz em 100% das execuções. Nenhuma operação isolada do estúdio o reproduz (bissecção na §Rodada 3) → aponta para **ordem de encerramento**. Impacto em jogo provavelmente nulo, mas mantém probe "sujo". |
| **2** | **Defaults `"bellydancing"` remanescentes** — L1475, L1755, L1836 | 🟡 **Baixa** | Inofensivos com `_safe_play`, mas inconsistentes com `_cached_anim_id = "standing_01"`. Alinhar para evitar reintrodução do bug se o guard for removido. |
| **3** | **Métrica de leak do probe é estreita** | 🟡 **Baixa** | Só mede `Performance.OBJECT_ORPHAN_NODE_COUNT`. Não cobre `ObjectDB`/`resources`. Ampliar asserção pegaria a pendência 1. |
| **4** | **Não há `standing_01` no catálogo** | 🟡 **Baixa** | Default atual não resolve; `_safe_play` apenas evita erro. Um id válido (ou fallback para primeira animação do catálogo) permitiria tocar animação de fato. |

---

## 📁 Arquivos Modificados (Rodada 3)

- `addons/raven_copilot/subsystems/MirrorStudioSubsystem.gd` — novo `_safe_play` + 3 call sites
- `addons/raven_copilot/scripts/studio/EstudioEspelhoController.gd` — `close()` → `_on_cleanup()`

**Probes de diagnóstico criados e removidos:** `_min_seq_probe.gd`, `_leak_probe_noop.gd`, `_leak_probe_seq.gd` (+ `.uid`). Sem resíduos em `tests/`.

---

## 🧪 Como Reproduzir a Verificação

```powershell
$exe = "C:\Users\marcu\Documents\Godot_v4.7.2-stable_win64_console.exe"
1..6 | ForEach-Object {
    $code = (Start-Process -FilePath $exe `
        -ArgumentList "--headless","--path","C:\Users\marcu\Documents\abismo","-s","tests/probe_estudio_espelho_soberano.gd" `
        -Wait -PassThru -NoNewWindow).ExitCode
    Write-Host "Execucao $_ : ExitCode = $code"
}
```

**Critérios de aceite atuais:** ExitCode 0 em todas, 0× `SCRIPT ERROR`, 0× `Animation not found`.
**Observação:** Engine ainda emite `2 ObjectDB leaked` + `1 resources still in use` (pendência 1).

---

## 🔗 Conexões no Palácio

- **Subsistema:** [[raven_scripts_e_desenvolvimento#MirrorStudioSubsystem|MirrorStudioSubsystem]]
- **Controller:** [[raven_scripts_e_desenvolvimento#EstudioEspelhoController|EstudioEspelhoController]]
- **Testes:** `tests/probe_estudio_espelho_soberano.gd`
- **Tags:** **ESTUDIO_ESPELHO**, **ANIMATION_SYSTEM**, **MEMORY_LEAK**, **CI_VALIDATION**

---

## **TIPO** [2026-09-28] Curadoria realizada a partir de `docs/material a ser curado/auditoria-unificacao-estudio-espelho-nova 2.md`. Original mantido aguardando decisão de remoção.