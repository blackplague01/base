---
banner: "![[headersocial.jpg]]"
tags:
  - arte
  - areas
  - master
  - index
created: 2026-04-10
---

# 🏛️ CORREDOR — 20_AREAS/DESENHOS

> *Entrada para as SALAs (salas) desta ALA.*
> **Atualizado:** 10/04/2026

---

## 🌌 Visão Geral

```
20_Areas/Desenhos/
│
├── 🏛️ CORREDOR (este documento)
│
├── 00_props/          → 🎒 SALA: MOC_PROPS
├── 01_estruturas/    → 🏛️ SALA: MOC_ESTRUTURAS
├── 02_enemies/       → 👹 SALA: MOC_ENEMIES
├── 03_servants/      → 🧑‍🌾 SALA: MOC_SERVANTS
├── 04_tomes/         → 📜 SALA: MOC_TOMES
├── 05_artcards/      → 🎴 SALA: MOC_ARTCARDS
├── 06_mocs/          → 📊 SALA: MOC_PROJETOS_DE_ARTE
├── 07_armas/         → ⚔️ SALA: MOC_ARMAS
└── 08_npcs/          → 🎭 SALA: MOC_NPCS (NOVO)
```

---

## 🎯 Acesso Rápido às SALAs

| Sala | Qtd | Descrição | Status |
|------|-----|-----------|--------|
| [[00_props/MOC_PROPS|🎒 Props]] | 28 | Itens coletáveis e interativos | — |
| [[01_estruturas/MOC_ESTRUTURAS|🏛️ Estruturas]] | 25 | Edifícios e construções | — |
| [[02_enemies/MOC_ENEMIES|👹 Enemies]] | 16 | Inimigos + Bosses | — |
| [[03_servants/MOC_SERVANTS|🧑‍🌾 Servants]] | 1 | Servos e trabalhadores | — |
| [[04_tomes/MOC_TOMES|📜 Tomes]] | 13 | Tomes de conhecimento | — |
| [[05_artcards/MOC_ARTCARDS|🎴 Art Cards]] | 3 | Cutscenes e cinematics | — |
| [[06_mocs/MOC_PROJETOS_DE_ARTE|📊 MOC Arte]] | 18 | Índice principal de arte |
| [[06_mocs/MOC_CAMPANHAS|📜 Campanhas]] | 26 | Missões e progressão | — |
| [[06_mocs/01_missoes/MOC_Missoes|🎯 Missões]] | 4 | Missões individuais | — |
| [[07_armas/MOC_ARMAS|⚔️ Armas]] | 6 | Armas e equipamentos |
| [[08_npcs/MOC_NPCS|🎭 NPCs]] | 1 | Personagens e Mercadores | — |

---

## 📊 Estatísticas Totais

```dataviewjs
const props = dv.pages('"20_Areas/Desenhos/00_props"');
const estruturas = dv.pages('"20_Areas/Desenhos/01_estruturas"');
const enemies = dv.pages('"20_Areas/Desenhos/02_enemies"');
const servants = dv.pages('"20_Areas/Desenhos/03_servants"');
const tomes = dv.pages('"20_Areas/Desenhos/04_tomes"');
const artcards = dv.pages('"20_Areas/Desenhos/05_artcards"');
const armas = dv.pages('"20_Areas/Desenhos/07_armas"');

const total = props.length + estruturas.length + enemies.length + servants.length + tomes.length + artcards.length + armas.length;

dv.paragraph("**Total de Notas na ALA:** " + total);
dv.paragraph("🎒 Props: " + props.length + " | 🏛️ Estruturas: " + estruturas.length + " | 👹 Enemies: " + enemies.length);
dv.paragraph("🧑‍🌾 Servants: " + servants.length + " | 📜 Tomes: " + tomes.length + " | 🎴 ArtCards: " + artcards.length + " | ⚔️ Armas: " + armas.length);
```

---

## 🎨 Filtro por arte_tipo (Cross-SALA)

```dataviewjs
const todas = dv.pages('"20_Areas/Desenhos"').where(p => p.arte_tipo);

const pixel = todas.where(p => p.arte_tipo === "pixel").length;
const hachura = todas.where(p => p.arte_tipo === "hachura").length;
const ambos = todas.where(p => p.arte_tipo === "ambos").length;
const artcard = todas.where(p => p.arte_tipo === "artcard").length;

dv.paragraph("🔲 pixel: " + pixel);
dv.paragraph("🎨 hachura: " + hachura);
dv.paragraph("🎨+🔲 ambos: " + ambos);
dv.paragraph("🎴 artcard: " + artcard);
```

---

## 🔗 Conexões com PORTAL

- [[00_ROOT/PORTAL_DO_VAZIO]] — Status de implementação código ↔ Obsidian
- [[00_ROOT/MANIFESTO]] — Mapa completo do Palácio

---

> *"Atravesse o corredor... escolha sua sala."*