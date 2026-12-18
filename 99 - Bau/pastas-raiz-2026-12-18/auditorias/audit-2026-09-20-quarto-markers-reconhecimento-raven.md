# 🛏️ QUARTO DO CRIADOR: INVENTÁRIO COMPLETO DE MARKERS & RECONHECIMENTO DA RAVEN

> **Data:** 2026-09-20
> **Cena:** `res://scenes/environments/quarto/quarto_master.tscn`
> **Raven:** `addons/raven_copilot` (CompanionManager + AutonomousRoutineSubsystem + SemanticInterpreterSubsystem)
> **Verificação:** Godot 4.7.2 headless — instanciação real da cena + reconstrução funcional do `_location_map` da Raven.

---

## 1. INVENTÁRIO COMPLETO DE MARKERS (10 âncoras)

Todos os markers vivem sob `QuartoMaster > Markers` e são `Marker3D`. Coordenadas globais lidas da instância real da cena.

| # | Marker | Posição (x, y, z) | Colisor/Visual alvo | Cobertura funcional |
|---|--------|-------------------|---------------------|---------------------|
| 1 | `door_noite` | (0.00, 0.30, 4.20) | `Wall_South_Door` → `XI GBB Door` | **Player:** spawn/entrada noturna (`get_spawn_door_transform`) |
| 2 | `cama` | (0.00, 0.40, -3.00) | `Bed` → `XI GBB Bed` | **Player:** `get_bed_transform` · **Raven:** rotinas `repouso`/`sono` (special: bed) |
| 3 | `mesa_quarto` | (2.50, 0.30, -3.00) | `StudyTable` → `XI GBB Study Table` | **Player:** `get_study_table_transform` · **Raven:** rotinas `leitura`/`programacao` (special: chair) |
| 4 | `lareira` | (-2.50, 0.30, 4.20) | `Fireplace` → `XI GBB Fireplace` | **Player:** `get_fireplace_transform` |
| 5 | `espelho` | (-2.50, 0.30, -2.80) | `MirrorTable` → `XI GBB Mirror Table` | **Player:** `get_mirror_transform` |
| 6 | `cavalete` | (2.60, 0.30, 3.50) | `Easel` → `XI GBB Easel` | **Player:** `get_easel_transform` |
| 7 | `marker_guarda_roupa` | (-3.30, 0.30, -0.27) | `guarda_roupas_raven/Closet_Collision` | **Player:** âncora do guarda-roupa · **Raven:** rotina `vestuario` |
| 8 | `poltrona_lareira` | (-2.50, 0.30, 3.50) | `ArmChair` → `XI GBB Arm Chair` | **Player:** `get_armchair_transform` · **Raven:** rotina `contemplacao_lareira` (special: chair) |
| 9 | `pufe_cama` | (0.00, 0.30, -1.28) | `Ottoman` → `XI GBB Ottoman` | **Player:** `get_ottoman_transform` |
| 10 | `pilar_centro` | (-2.17, 0.30, 0.84) | `Pillar` → `XI GBB Room Pillar` | **Player:** `get_pillar_transform` · **Raven:** ponto de pouso central |

**Getters expostos por `QuartoMaster` (script):** `get_spawn_door_transform`, `get_bed_transform`, `get_study_table_transform`, `get_fireplace_transform`, `get_mirror_transform`, `get_easel_transform`, `get_armchair_transform`, `get_ottoman_transform`, `get_pillar_transform`.

---

## 2. AUDITORIA DE RECONHECIMENTO — RAVEN (mapa linguístico real)

### Como funciona o mapa

`SemanticInterpreterSubsystem._rebuild_location_map()` constrói o mapa de locais em runtime a partir de:

1. **`AutonomousRoutineSubsystem.ROUTINES`** → cada chave de rotina vira palavra → seu `marker`.
2. **`AutonomousRoutineSubsystem.ROUTINE_KEYWORDS`** → cada keyword vira palavra → o `marker` da rotina.
3. **`STATIC_FALLBACK_LOCATIONS`** → usado **APENAS** quando o `AutonomousRoutineSubsystem` está indisponível (fallback fora do fluxo normal).

> ⚠️ Isso significa que o `STATIC_FALLBACK_LOCATIONS` (editado em 2026-09-20) **não alimenta o mapa vivo**: no jogo normal a Raven escuta as rotina/keywords. O fallback é a rede de segurança, não o canal principal.

### Resultado do audit (cruzamento `_location_map` × 10 markers)

> Estado **atualizado em 2026-09-20 (2ª rodada)**: rotinas faltantes foram criadas e conflitos resolvidos. Ver §3.

| Marker | Palavras que a Raven reconhece hoje | Status |
|--------|-------------------------------------|--------|
| `door_noite` | *(nenhuma)* | ⚠️ NÃO reconhecido — é âncora de spawn do Player, não destino da Raven |
| `cama` | `repouso`, `descans`, `dormir`, `cama`, `repous`, `deitar`, `leito`, `sono`, `energia` | ✅ Reconhecido |
| `mesa_quarto` | `livro`, `tomo`, `anotac`, `leitura`, `leit`, `mesa_quarto`, `caderno`, `programacao`, `script`, `gdscript`, `codigo`, `código`, `sandbox`, `programar`, `metaprogram`, `subsistema`, `compilar`, `rascunho`, `animacao`, `animação`, `movimento`, `pose`, `corpo` | ✅ Reconhecido |
| `lareira` | `lareira`, `fogueira`, `fogo`, `calor`, `braseiro`, `brazeiro` | ✅ Reconhecido *(novo)* |
| `espelho` | `espelho`, `toucador`, `reflexo` | ✅ Reconhecido *(novo)* |
| `cavalete` | `pintura`, `cavalete`, `pintar`, `tela`, `pincel`, `arte`, `desenho`, `rascunhar` | ✅ Reconhecido *(novo)* |
| `marker_guarda_roupa` | `vestuario`, `roupa`, `skin`, `vestuário`, `aparencia`, `aparência`, `guarda_roupa`, `armario`, `armário`, `estetica`, `estética`, `figurino`, `traje`, `visual`, `modelo` | ✅ Reconhecido |
| `poltrona_lareira` | `poltrona`, `chamas`, `lume`, `conforto`, `vislumbrar` | ✅ Reconhecido (novo em 2026-09-20) |
| `pufe_cama` | `pufe`, `pouf`, `almofada`, `banquinho` | ✅ Reconhecido *(novo)* |
| `pilar_centro` | `pilar`, `coluna`, `centro_do_quarto`, `centro do quarto`, `vigilia_quarto`, `vigilia do quarto` | ✅ Reconhecido *(novo)* |

### Rotinas existentes × markers na cena

| Rotina | Marker | Na cena? |
|--------|--------|----------|
| `alquimia` / `crafting` | `oficina` | ❌ fora |
| `estudo` | `deposito` | ❌ fora |
| `leitura` | `mesa_quarto` | ✅ |
| `repouso` / `sono` | `cama` | ✅ |
| `contemplacao` / `descanso_sala` | `cadeira_sala2` | ❌ fora |
| `oracao` / `onirico` | `santuario` | ❌ fora |
| `atendimento` | `balcao` | ❌ fora |
| `vigilancia` | `final_corredor` | ❌ fora |
| `pouso` | `puleiro_01` | ❌ fora |
| `programacao` | `mesa_quarto` | ✅ |
| `vestuario` | `marker_guarda_roupa` | ✅ |
| `contemplacao_lareira` | `poltrona_lareira` | ✅ (nova) |
| `lareira` | `lareira` | ✅ (nova) |
| `espelho` | `espelho` | ✅ (nova) |
| `pintura` | `cavalete` | ✅ (nova) |
| `pufe` | `pufe_cama` | ✅ (nova) |
| `vigilancia_quarto` | `pilar_centro` | ✅ (nova) |

---

## 3. LACUNAS DE RECONHECIMENTO & AÇÕES RECOMENDADAS

O **Player** reconhece todos os 10 markers nativamente (getters no `QuartoMaster`). A **Raven** reconhece hoje **9 de 10** markers via mapa vivo: `cama`, `mesa_quarto`, `marker_guarda_roupa`, `poltrona_lareira`, `lareira`, `espelho`, `cavalete`, `pufe_cama`, `pilar_centro`.

> ✅ **Conflitos resolvidos em 2026-09-20 (2ª rodada):**
> - `lareira`/`fogueira`/`fogo`/`calor` agora apontam para o **marker `lareira`** (rotina `lareira`, de pé diante do fogo). A poltrona ficou com `poltrona/chamas/lume/conforto/vislumbrar` (rotina `contemplacao_lareira`) — sem sobreposição.
> - `espelho` saiu do `vestuario` e virou rotina própria → marker `espelho` físico.

### Pendência única

| Marker | Ação |
|--------|------|
| `door_noite` | *(opcional)* — é o spawn noturno do Player. Se quiser que a Raven acompanhe o Player na porta, criar rotina `acompanhamento`/`despedida`. Hoje ela não navega para lá de propósito. |

---

## 4. REGISTRO DE MUDANÇAS

### 2026-09-20 — Markers novos + integração Raven

- **`quarto_master.tscn`**: adicionados `poltrona_lareira` (ArmChair), `pufe_cama` (Ottoman), `pilar_centro` (Pillar) sob `Markers`.
- **`quarto_master.gd`**: novos getters `get_armchair_transform`, `get_ottoman_transform`, `get_pillar_transform`.
- **`AutonomousRoutineSubsystem.gd`**: rotina `contemplacao_lareira` (marker `poltrona_lareira`, special: **chair**, anim `sit_chair`) + 5 novas rotinas: `lareira`, `espelho`, `pintura` (cavalete), `pufe` (pufe_cama, special chair), `vigilancia_quarto` (pilar_centro). Keywords revisitadas: `lareira/fogueira/fogo/calor` moveram da poltrona para a lareira; `espelho/toucador/reflexo` saíram do `vestuario`.
- **`SemanticInterpreterSubsystem.gd`**: `STATIC_FALLBACK_LOCATIONS` ampliado (lareira/fogueira, espelho/toucador, cavalete, poltrona, pufe, pilar/coluna) — **válido como fallback**, não como mapa vivo.

### Pendências futuras (fora de escopo desta rodada)

1. *(Resolvido)* Criar rotinas para `lareira`, `espelho`, `cavalete`, `pufe_cama`, `pilar_centro`.
2. *(Resolvido)* Conflito de `espelho` entre `vestuario` e marker físico.
3. *(Resolvido)* Decidir se `lareira` aponta para a lareira física ou para a poltrona → **lareira física**; a poltrona mantém contemplação sentada.
4. *(Opcional)* `door_noite` como destino da Raven.