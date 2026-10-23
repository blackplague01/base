# 🧬 Plano: Avatar por Modelo (Retarget de Bones, Catálogo de Corpos e Memorial por NPC)

> **Status:** 🚧 EM PLANEJAMENTO — direção aprovada pelo Criador (2026-09-24); implementação em fases
> **Data:** 2026-09-24
> **Diagnóstico que motiva:** o runtime do mundo NÃO consulta os slots do arquétipo — `CompanionEntity.play_locomotion_animation()` resolve idle/walk/run pelo catálogo fixo FEMININO (`idle.fbx`, `Catwalk Walking.fbx`, linhas 3883-3946 + pré-carga 574-580), mesmo com o corpo do Mordecai. Por isso "as animações que carregam não são as correspondentes" e o corpo macho recebe clipes femininos → deforma ("esmagado"). As escolhas de pack só ecoam no provador.
> **Decisão do Criador:** o eixo correto é **avatar atrelado ao MODELO, não à escola de pack**. "Pele" sai do guarda-roupa; variações visuais entram na ficha do avatar.
> **Escopo:** `CompanionEntity.gd` + `ArchetypeSubsystem.gd` + `GuardaRoupaController.gd` + `CompanionConfig.gd` + `MirrorStudioSubsystem.gd` (limpeza/padronização) + memorial (`memoria/npcs/`)

---

## 1. Conceito

Cada **modelo** (sue, raven_v2, nocteserper, mordecai, cultista, ghost, child, cosmico...) vira um **Avatar** com ficha própria — não um membro de uma "escola de pack". A ficha define:

- **Corpo:** FBX canônico, escala calibrada, offset, contagem de ossos.
- **Esqueleto alvo:** Mixamo 65 hoje → **67 com seios** (futuro: língua, tentáculos e extras por modelo).
- **Slots de animação por estado** (idle/walk/run/attack/dead...): ESCRITOS NO AVATAR, lidos pelo runtime.
- **Variações visuais:** texturas/skins — DEPOIS que a aba PELE sair do guarda-roupa.
- **Variações .tres:** poses, cenas e coreografias específicas do modelo (padrão MirrorStudio).

O runtime (`play_locomotion_animation`) passa a responder ao **avatar em uso**: escolha → validação de compatibilidade de esqueleto → retarget se preciso → toca. Fim do "catálogo fixo feminino no corpo macho".

---

## 2. Diretrizes do Criador (transcrição)

1. **Avatares relacionados aos modelos, não às escolas de pack** — packs deixam de ser o eixo primário (viram presets opcionais por modelo, se mantidos).
2. **Remover a aba PELE do guarda-roupa** e organizar melhor as opções.
3. **Opção de re-target de bones** — como todos são padrão (Mixamo 65), criar remapeamento reutilizável. **Contagem: 67 incluindo seios**, com possíveis inclusões futuras como língua ou tentáculos. **Iniciar simples:** carregar pose T (como o Mixamo), espelhado, etc.
4. **Montar nosso personagem** com uma lista de **~20 FBX** e o resto como **variações em .tres** (poses e cenas que já criamos). **Ideia: NÃO carregar tudo** — lazy loading por demanda.
5. **Organizar a estrutura** e gerar **informações memorial para cada NPC/monstro** (o .tres + memorial já existentes podem gerar conteúdo).

---

## 3. Arquitetura da Ficha de Avatar

### 3.1 Resource `AvatarResource` (proposto)

```gdscript
# addons/raven_copilot/resources/avatar_resource.gd
class_name AvatarResource
extends Resource

@export var avatar_id: String            # "mordecai", "cultista", "ghost"...
@export var display_name: String
@export var model_fbx: String            # corpo canônico
@export var model_scale: float = 1.68
@export var model_offset_y: float = 0.0
@export var skeleton_bone_count: int = 65   # 67 com seios; extras por modelo
@export var skeleton_profile: String = "mixamo_65"  # perfil de retarget

## Slots por estado — FONTE DA VERDADE do runtime
@export var anim_slots: Dictionary = {
    "idle":   "thriller_idle",     # resolvido via catálogo/ficha (`creepy_idle` foi removida em 2026-09-28)
    "walk":   "walker_walk",
    "run":    "zombie_running",
    "attack": "zombie_attack",
    "dead":   "flying_back_death",
    "talk":   "talking",
}

## Variações visuais (ex.: skins que eram da aba PELE)
@export var visual_variants: Dictionary = {}
## Variações .tres (poses/cenas/coreos) específicas do modelo
@export var tres_variants: Dictionary = {}
```

### 3.2 Perfil de retarget (base única para todos)

Como todos os corpos são Mixamo 65 por padrão:

- **`skeleton_profile = "mixamo_65"`** em quase todos.
- Retarget = remapear nomes `mixamorig_*` (já existe `_remap_animation_bones`) + normalizar rest pose via **pose T** (fluxo do Mixamo: carregar T, espelhar, etc.).
- **Perfil `mixamo_67`** (feminino + seios): bones extras mapeiam por herança/fallback; desconhecidos mantêm bind.
- Extras opcionais declarados no avatar: `tongue`, `tentacle_*`, etc. — se a animação não tiver o osso, o bone fica no rest (nunca esmaga).

### 3.3 Grave a regra no runtime (`CompanionEntity.play_locomotion_animation`)

1. Resolve estado → **slot do avatar em uso** (`_active_avatar.anim_slots`).
2. Valida esqueleto da animação vs avatar (`skeleton_profile`): mesmo perfil → toca direto; diferente → retarget.
3. Fallback seguro: slot ausente → catálogo genérico → idle do avatar.
4. NUNCA aplicar clipe de perfil incompatível sem retarget (é a origem do "esmagado").

---

## 4. Guarda-Roupa Reorganizado

### 4.1 Remoção da aba PELE

- `_montar_aba_pele()` / `_vbox_pele` (linhas 2408-2434) saem do `TabContainer`.
- Variações visuais (ex.: `SKINS_FEMALE`, `black_01/ghot_01/red_01`) migram para a **ficha do avatar** (`visual_variants`), com seletor dentro da aba do modelo.

### 4.2 Estrutura de abas proposta (discutir com o Criador)

```
[MODELO / AVATAR] [VESTUÁRIO] [MOVIMENTO (slots)] [VARIAÇÕES .tres]
```

- **MOVIMENTO** absorve os slots por estado (herda o bom trabalho dos packs, agora por avatar).
- Packs eco/impeto/macho: decisão pendente — **preset opcional por avatar** ou arquivamento.

### 4.3 Botão "RE-MAPEAR BONES"

- Instrumento no guarda-roupa: escolhe clip (catálogo/20 FBX/variação .tres) → retarget para o avatar atual → **vira slot do avatar**.
- Fluxo simples: carregar pose T → limpar/espelhar → salvar como variação .tres.

---

## 5. Catálogo de Corpos (~20 FBX) + Variações .tres

### 5.1 Corpos canônicos (inventário inicial)

| Avatar | FBX | Ossos | Estado |
|--------|-----|-------|--------|
| mordecai | `npcs/mordecai_02/mordecai_rigado.fbx` | 65 | ✅ ok (17 malhas) |
| cultista | `npcs/cultista/cultista_idle.fbx` | 65 | ✅ ok (16 malhas) |
| sue | `addons/.../sue_idle.fbx` | 65 | ✅ existente |
| raven_v2 | `addons/.../raven_v2/raven_v2.fbx` | 65 | ✅ existente |
| nocteserper | `addons/.../nocteserper` | 65 | ✅ existente |
| female_01 | (a localizar) | 65 | ? |
| ghost | `npcs/ghost/ghost.fbx` | 0 (sem rig) | 🚧 **aguarda retorno Mixamo** |
| child | `npcs/child/child_for_mixamo.fbx` | 0 (sem rig) | 🚧 **aguarda retorno Mixamo** |
| cosmico | `npcs/cosmico/tripo/*.fbx` | 0 (sem rig) | 🚧 **aguarda retorno Mixamo** |
| player_01 | `npcs/player_01/player_01.fbx` | ? | inventariar |
| ... | (até ~20; definir lista com o Criador) | | |

### 5.2 Lazy loading

- Só carrega: o FBX do avatar em uso + clips declarados + variação .tres sob demanda.
- Eliminar o pré-import fixo de idle/walk/run do catálogo a cada instância (linhas 574-580).
- Importação on-demand já existe (`_import_animation_from_fbx`) — usar por avatar.

### 5.3 TASK: Limpeza e padronização dos FBX (via MirrorStudio)

- O MirrorStudio (*"sistema do espelho"*) é o local da limpeza: abrir FBX → normalizar pose T → remover nomes sujos/quebrados → salvar FBX limpo (corpo+rig+anim ou solo).
- Aplica-se aos corpos sem rig (ghost/child/cosmico quando retornarem do Mixamo) e aos clips legados.
- **Task registrada** — executada dentro do estúdio, não no pipeline antigo.

---

## 6. Memorial por NPC/Monstro (geração a partir de .tres + memorial)

### 6.1 Template padrão `memoria/npcs/<id>.md`

```markdown
# <Display Name> — <arquétipo/essência>

> [!quote] <frase de essência>

* **INTERESSES** [data]: ... (narrativa/vínculo existente)

## Ficha (Avatar)

* **AVATAR** [data]: avatar_id, display_name, model_fbx, model_scale,
  ossos (65), perfil mixamo_65, texturas (n/n), slots por estado
  (idle/walk/run/attack/dead/talk), variações .tres, config, cena.
* **MISSING/FALTANTE** [data]: <o que falta para o corpo existir no abismo>

## Tecido (axônios do Palácio)
* ...
```

### 6.2 Gerador

- Script (`scripts/npcs/` ou `addons/`) lê: `.tres` (NpcConfig) + memorial existente → **gera/borda** o `memoria/npcs/<id>.md`.
- Reutiliza o padrão do piloto `mordecai.md` (INTERESSES + Tecido + FISICO).
- **Primeiro alvo: cultista** (config completo + cena), depois ghost/child/cosmico (ficha com pendências listadas).

---

## 7. Fases de Implementação (proposta)

### Fase 1 — Fundação de dados
1. `AvatarResource` + dicionário de avatares (inventário ~20 corpos).
2. Migrar `CompanionConfig` para ler/gravar avatar ativo + `anim_slots`.
3. Memorial: template `npcs/_template.md` + gerador; gerar cultista como piloto.

### Fase 2 — Runtime correto
4. `play_locomotion_animation` resolve pelo avatar (estado → slot → retarget → toca).
5. Validação de perfil de esqueleto (mixamo_65 / mixamo_67 / extras).
6. `_remap_animation_bones` normalizado por perfil (pose T).

### Fase 3 — Guarda-roupa
7. Remover aba PELE; variações visuais na ficha do avatar.
8. Aba MOVIMENTO (slots por estado do avatar em uso).
9. Botão "RE-MAPEAR BONES" (retarget interativo + preview).

### Fase 4 — Estúdio / limpeza
10. TASK limpeza FBX no MirrorStudio (normalizar T, espelhar, salvar limpo).
11. Re-inventário dos corpos retornados do Mixamo (ghost/child/cosmico) e cadastro nas fichas.

---

## 8. Fora do Escopo (deixar claro)

- ❌ Não criar docs em `WHISPER-GODOT/docs/`.
- ❌ Não duplicar lógica existente (`open_destination`, `free_player_after_dialogue`, etc.).
- ❌ Não alterar transições de portas/estados do jogo.
- ❌ Não mexer na física/MIXAMO caveat do Mordecai (pendência conhecida separada).

---

*Plano registrado. Próximo passo: Fase 1 — AvatarResource + inventário de corpos + memorial do cultista.*