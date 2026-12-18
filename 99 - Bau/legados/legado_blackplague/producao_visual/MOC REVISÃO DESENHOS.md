---
banner: "![[headersocial.jpg]]"
tags:
  - producao
  - revisao
  - painel
  - artefatos
  - game-dev
created: 2026-04-07
---

# 🎨 PAINEL DE ARTE — GAME EVOLUTION

> *"Cada pixel é uma promessa ao Vazio. Cada sprite, uma alma que ganha forma."*
> **Atualizado:** 07/04/2026 | **Versão:** 1.0

---

## 🔗 Como a Arte se Conecta ao Jogo

O jogo Necro referencia assets de **4 fontes principais** no código:

| Fonte | O que Define | Onde Fica |
|:------|:-------------|:----------|
| **Boot.js** | Manifest de TODOS os sprites que o jogo carrega | `src/Boot.js` |
| **DB_Items.js** | Armas, armaduras, botas, relíquias, consumíveis, itens de lore | `src/data/DB_Items.js` |
| **DB_Props.js** | Árvores, rochas, monumentos, objetos de lore, baús, junks, ruínas | `src/data/DB_Props.js` |
| **DB_LootTables.js** | O que cada inimigo/baú dropa (itens + recursos) | `src/data/DB_LootTables.js` |

### Categorias de Assets no Jogo

```
SPRITES (Visuais no Mapa)
├── Servos (14) → sprites/servos/ → 3-frame strips
├── Inimigos (10) → sprites/enemy/ → idle/walk/attack/death
├── Bosses (3) → sprites/boss/ → sheets
├── Estruturas (20) → state/ → construções
├── Props (~50) → mapa/props/ → árvores, rochas, objetos
├── Tiles (3 biomas) → mapa/bioma1,2,3/ → terreno
├── FX → fx/ → partículas, explosões
└── Hero → sprites/hero/ → Lorde com variações

ICONS (UI/Inventário)
├── Recursos → ui/icones/ → almas, ferro, ossos, carne
├── Categorias → ui/icones/categorias/ → infra, refino, legião
├── Itens → ui/itens/ → armas, relíquias
├── Quests → ui/quests/ → ícones de saga
└── Badges → ui/badges/ → patentes

ARTCARDS (Narrativa)
└── Servos (14) → sprites/servos/artcards/ → Rito de Batismo
```

---

## 📊 STATUS COMPLETO DE ASSETS

### ✅ CONCLUÍDOS (Existe sprite + está no código)

| Categoria | Total | Prontos |
|:----------|:------|:--------|
| **Servos** | 14 | 14 ✅ |
| **Art Cards** | 14 | 14 ✅ |
| **Estruturas** | 20 | ~10 ✅ |
| **Props/Recursos** | ~50 | ~40 ✅ |
| **Tiles (3 biomas)** | ~25 | ~25 ✅ |
| **UI/Icons** | ~30 | ~25 ✅ |

### ⚠️ CRÍTICOS (Referenciados no código mas SEM sprite)

| Asset | spriteId | Onde é Usado | Impacto |
|:------|:---------|:-------------|:--------|
| **Aethel-Vhar (Boss)** | `img_boss_architect` | DB_Enemies, Boot.js | 🔴 Boss final sem sprite |
| **O Espasmo** | `img_spasm` | DB_Enemies | 🔴 Inimigo sem sprite |
| **A Amálgama** | `img_amalgama` | DB_Enemies | 🔴 Inimigo sem sprite |
| **Reflexo Menor** | `img_reflection` | DB_Enemies | 🔴 Inimigo sem sprite |
| **Arauto do Vazio** | `img_void_caster` | DB_Enemies | ⚠️ Usa Golias como fallback |
| **Sentinela do Nada** | `img_sentinela` | DB_Enemies | ⚠️ Usa Golias como fallback |
| **O Murmúrio** | `img_murmur` | DB_Enemies | ⚠️ Usa Golias como fallback |

### 🔧 ARMAS (5 no inventário do jogo)

| ID | Nome | spriteId | Status | Drop/Loot |
|:---|:-----|:---------|:-------|:----------|
| `rusty_sword` | Espada Enferrujada | `img_weapon_rusty` | ⚠️ Sem sprite | Drop: Scavenger (5%) |
| `dark_steel_blade` | Lâmina de Aço Sombrio | `img_weapon_dark` | ✅ Existe | Craft: 1000 almas, 5 aço |
| `void_blade` | Lâmina do Vazio | `img_weapon_void` | ✅ Existe | Craft: 1000 almas, 2 ess.pura |
| `caustic_blade` | Adaga da Peste | `icon_impura` | ⚠️ Usa genérico | Craft: 800 almas, 50 carne |
| `iron_scythe` | Gadanho de Ferro Vil | `img_weapon_dark` | ⚠️ Reusa sprite | Craft: 200 almas, 10 ferro |

### 🛡️ ARMADURAS E BOTAS

| ID | Nome | Icon | Stats | Set |
|:---|:-----|:-----|:------|:----|
| `ragged_tunic` | Túnica Esfarrapada | `ui_icon_skull` | def:2, HP:50 | — |
| `bone_plate` | Peitoral da Falange | `icon_ossos` | def:12, HP:300 | Legion |
| `cinder_boots` | Botas de Cinza | `ui_icon_skull` | speed:0.5 | — |
| `swamp_boots` | Passo do Lodo | `ui_icon_skull` | speed:0.8 | — |
| `shadow_boots` | Passos da Sombra | `ui_icon_skull` | speed:1.5 | — |

### 💎 RELÍQUIAS (5 no inventário)

| ID | Nome | Icon | Stats | Efeito Especial |
|:---|:-----|:-----|:------|:----------------|
| `banner_dead_king` | Estandarte do Rei Morto | `icon_lord` | maxWill:50 | aura_command (aplaca Sede) |
| `ring_of_greed` | Anel da Ganância | `icon_ring_greed.png` | speed:0.2 | — |
| `nyxara_eye` | Olho de Nyxara | `icon_nyxara_eye.png` | magicPower:10 | Drop: Boss Nyxara |
| `soul_pendant` | Pendente de Almas | `icon_soul_pendant.png` | maxWill:100 | — |
| `void_relic` | Relíquia do Vazio | `icon_void_relic.png` | magicPower:1.5 | -10% Sede de almas |

### 📜 ITENS DE LORE/QUEST

| ID | Nome | Icon | Rarity | Onde Drop |
|:---|:-----|:-----|:-------|:----------|
| `lore_nyxara_1` | Relatório de Patrulha VII | `icon_cronicas` | rare | Baú(20%), Árvore(15%), Corpse(5%) |
| `lore_swamp_echo` | Página Rasgada: O Lodo | `icon_cronicas` | rare | Baú(10%), Corpse(2%) |
| `lore_meat_genesis` | Ecos da Carne | `icon_cronicas` | epic | — |
| `knowledge_fragment` | Fragmento de Conhecimento | `ui_icon_star` | epic | Void Caster(5%), Void Tank(15%), Boss(100%) |

---

## 🏛️ PROPS E OBJETOS DE LORE (Narrativa no Mapa)

### Monumentos (isMonument: true)

| ID | Nome | spriteId | Função |
|:---|:-----|:---------|:-------|
| `altar_haste` | Altar da Celeridade | `altar_haste` | Buff de velocidade |
| `void_rift` | Fenda do Vazio | `void_rift` | Lore visual |
| `memorial_stone` | Pedra Memorial | `memorial_stone` | Lore legível (readLore: true) |

### Objetos de Lore (narrativeScene)

| ID | Nome | spriteId | Cena Narrativa | poiCategory |
|:---|:-----|:---------|:---------------|:------------|
| `idol_blind` | O Ídolo Cego | `img_idol_blind` | LORE_IDOL_BLIND | lore |
| `river_stone` | A Torrente Petrifiada | `img_river_stone` | LORE_RIVER_STONE | lore |
| `ancient_temple_ruins` | Ruínas de Templo | `img_ruin_arch` | LORE_ANCIENT_TEMPLE | lore |
| `profaned_altar` | Altar Profanado | `img_ruin_arch` | LORE_PROFANED_ALTAR | lore |
| `broken_totem_circle` | Círculo de Totens | `worship_totem1` | LORE_BROKEN_TOTEMS | — |
| `profane_manuscript` | Manuscrito Profano | `img_scroll` | LORE_SACRED_GEOMETRY | — |
| `fallen_architect_statue` | Estátua do Arquiteto | `img_ruin_pillar` | LORE_ARCHITECT_LEGACY | — |
| `fallen_general_banner` | Estandarte do General | `img_banner` | LORE_GENERAL_BANNER | — |
| `mad_sorcerer_grimoire` | Grimório do Feiticeiro | `img_book` | LORE_SORCERER_GRIMOIRE | — |
| `tyrant_bone_throne` | Trono de Ossos | `img_throne` | LORE_TYRANT_THRONE | — |

### Focos de Memória (attractionType — atraem inimigos)

| ID | Nome | spriteId | Atrai | Função |
|:---|:-----|:---------|:------|:-------|
| `broken_bell` | Sino Quebrado | `img_broken_bell` | void_caster | Narrativa: LORE_BROKEN_BELL |
| `petrified_blood_pool` | Poça de Sangue | `img_blood_pool` | scavenger | Harvest: 50 almas |
| `tattered_banner` | Estandarte Rasgado | `img_banner_torn` | void_tank | Lore visual |

### Baús Interativos

| ID | Nome | spriteId | Frames | Loot Table |
|:---|:-----|:---------|:-------|:-----------|
| `iron_chest` | Baú de Ferro | `img_chest_iron` | 3 | Madeira, ferro, almas, lore items |

---

## 🎒 ARTEFATOS SUGERIDOS (Conectados ao Lore/Gameplay)

> Propostas de novos itens baseadas na análise do código. Cada um tem função mecânica real.

### 📦 Props Decorativos (DB_Props.js style)

| Artefato | spriteId Sugerido | poiCategory | Mecânica | Lore |
|:---------|:------------------|:------------|:---------|:-----|
| **Chave do Vazio** | `img_void_key` | lore | Quest item — abre Portais do Vazio | "Forjada com ossos de um arquiteto caído" |
| **Frasco de Ichor** | `img_ichor_vial` | resource | Consumível — +20% velocidade de colheita | "Sangue divino que ainda pulsa" |
| **Lanterna de Ossos** | `img_bone_lantern` | lore | Revela inimigos ocultos na névoa | "Luz que não ilumina — revela" |
| **Coroa do Lorde** | `img_lord_crown` | relic | +50 maxWill, +10 lightRadius | "O peso de governar os mortos" |
| **Espelho Negro** | `img_dark_mirror` | lore | Puzzle — mostra dimensão paralela | "O que você vê não é você" |
| **Crânio Cantante** | `img_singing_skull` | prop | Ambiance — atrai/repel inimigos | "Ainda sussurra os nomes dos vivos" |
| **Relíquia Ancestral** | `img_ancient_relic` | relic | Boost permanente de stat | "Poder de quem construiu antes do Vazio" |
| **Grimório Aberto** | `img_open_grimoire` | lore | Desbloqueia spell rara | "Páginas queimam sem consumir" |

### 🎴 Art Cards de Narrativa (Suporte de História)

| Art Card | Cena | Quando Dispara | Função |
|:---------|:-----|:---------------|:-------|
| **Colheita Primitiva** | `ARTCARD_FIRST_HARVEST` | Primeiro corpo coletado | Tutorial narrativo |
| **O Despertar** | `ARTCARD_AWAKENING` | Primeiro servo invocado | Lore do Lorde |
| **A Queda do Arquiteto** | `ARTCARD_ARCHITECT_FALL` | Derrotar Aethel-Vhar | Final da saga |
| **Ecos da Carne** | `ARTCARD_FLESH_ECHO` | Entrar no bioma 3 | Transição narrativa |
| **O Último Sino** | `ARTCARD_LAST_BELL` | Tocar todos os 3 sinos | Evento de quest |

---

## 📋 FILA DE PRODUÇÃO PRIORITÁRIA

### 🔴 CRÍTICO (Game precisa — código referencia, sprite não existe)

- [ ] **Aethel-Vhar** — `img_boss_architect` — Boss final, 60k HP
- [ ] **O Espasmo** — `img_spasm` — Hunter, 6.5 velocidade
- [ ] **A Amálgama** — `img_amalgama` — Siege, 2500 HP
- [ ] **Reflexo Menor** — `img_reflection` — Hunter, 800 HP
- [ ] **Espada Enferrujada** — `img_weapon_rusty` — Drop de Scavenger

### 🟡 ALTA (Melhoria visual — usa fallback ou genérico)

- [ ] **Arauto do Vazio** — `img_void_caster` — Usa Golias
- [ ] **Sentinela do Nada** — `img_sentinela` — Usa Golias
- [ ] **O Murmúrio** — `img_murmur` — Usa Golias
- [ ] **Adaga da Peste** — `img_weapon_caustic` — Usa genérico
- [ ] **Gadanho de Ferro Vil** — `img_weapon_scythe` — Reusa dark blade

### 🟢 MÉDIA (Props de lore — existem no código, sprite genérico)

- [ ] **O Ídolo Cego** — `img_idol_blind` — Já existe mas pode melhorar
- [ ] **A Torrente Petrifiada** — `img_river_stone` — Já existe
- [ ] **Sino Quebrado** — `img_broken_bell` — Já existe
- [ ] **Trono de Ossos** — `img_throne` — Já existe
- [ ] **Grimório do Feiticeiro** — `img_book` — Já existe

### 🔵 NOVO (Artefatos sugeridos — precisam de design + implementação no código)

- [ ] **Chave do Vazio** — Quest item
- [ ] **Frasco de Ichor** — Consumível
- [ ] **Lanterna de Ossos** — Lore/scout
- [ ] **Coroa do Lorde** — Relíquia
- [ ] **Espelho Negro** — Puzzle
- [ ] **Crânio Cantante** — Prop decorativo
- [ ] **Relíquia Ancestral** — Relíquia
- [ ] **Grimório Aberto** — Lore/spell

### 🟣 ART CARDS NARRATIVOS

- [ ] **Colheita Primitiva** — Primeiro corpo
- [ ] **O Despertar** — Primeiro servo
- [ ] **A Queda do Arquiteto** — Boss final
- [ ] **Ecos da Carne** — Bioma 3
- [ ] **O Último Sino** — Quest completa

---

## 🔗 LINKS RÁPIDOS

| Painel | Função |
|:-------|:-------|
| [[MOC Necro Game]] | Master reference do jogo |
| [[MOC INDEX - PRODUÇÃO]] | Pipeline Instagram dos servos |
| [[MOC PRODUÇÃO VISUAL]] | Painel geral |
| [[MOC Necro Sprites]] | Status dos 14 servos |
| [[MOC Trabalho]] | Painel de produção |
| [[00_Home]] | Central Command (arquitetura do sistema) |

---

## 📖 Glossário de Termos do Código

| Termo | Significado |
|:------|:------------|
| **spriteId** | Nome do sprite que o jogo carrega no mapa |
| **icon** | Ícone usado na UI/inventário |
| **poiCategory** | Categoria do objeto no mapa (resource, lore, loot) |
| **narrativeScene** | Cena de texto que dispara ao interagir |
| **attractionType** | Tipo de inimigo que o objeto atrai |
| **isJunk** | Recolhível (drop de destruição) |
| **isMonument** | Objeto de lore permanente no mapa |
| **isInteractable** | Objeto que o jogador pode clicar |
| **harvest** | O que o objeto dropa ao ser coletado |
| **spawnOnDestroy** | O que aparece no lugar ao destruir |
| **lootTable** | Tabela de probabilidade de drops |
| **ArtCard** | Cena narrativa com parallax + texto + escolhas |

---

> *"Cada sprite é uma alma. Cada ícone, uma memória. Cada prop, uma história esquecida."*
