---
banner: "![[headersocial.jpg]]"
tags:
  - arte
  - projetos
  - master
  - index
created: 2026-04-07
---

# 🎨 PAINEL PRINCIPAL — PROJETOS DE ARTE

> *"Cada pixel é uma alma que ganha forma."*
> **Atualizado:** 07/04/2026

---

## 📊 RESUMO RÁPIDO

```dataviewjs
const all = dv.pages('"20_Areas/Desenhos"');
const servos = all.where(p => p.type == "servo-necro");
const inimigos = all.where(p => p.type == "inimigo-necro");
const bosses = all.where(p => p.type == "boss-necro");
const armas = all.where(p => p.type == "arma-necro");
const estruturas = all.where(p => p.type == "estrutura-necro");
const props = all.where(p => p.type == "prop-necro");
const artcards = all.where(p => p.type == "artcard-necro");
const total = servos.length + inimigos.length + bosses.length + armas.length + estruturas.length + props.length + artcards.length;

dv.paragraph("**Total de Projetos:** " + total);
dv.paragraph("🎮 Servos: " + servos.length + " | 👹 Inimigos: " + inimigos.length + " | 👑 Bosses: " + bosses.length + " | ⚔️ Armas: " + armas.length + " | 🏛️ Estruturas: " + estruturas.length + " | 🎒 Props: " + props.length + " | 🎴 Art Cards: " + artcards.length);

// Hachuras - com arte_tipo
const comHachura = all.where(p => p.arte_tipo === "hachura" || p.arte_tipo === "ambos" || p.type === "artcard-necro");
const semHachura = all.where(p => p.arte_tipo === "pixel");
dv.paragraph("---");
dv.paragraph("**🎨 Arte Tipo:** " + comHachura.length + " precisam | " + semHachura.length + " só pixel");

// Narrativas
const comNarrativa = all.where(p => p.narrativeScene && p.narrativeScene !== null);
const semNarrativa = all.where(p => (p.type === "prop-necro" || p.type === "estrutura-necro") && (!p.narrativeScene || p.narrativeScene === null));
dv.paragraph("**📖 Narrativas:** " + comNarrativa.length + " conectadas | " + semNarrativa.length + " sem conexão");
```

---

## 📦 FILTRO POR TOME (Sistema de Desbloqueio)

> *Selecione um Tomé para ver o que foi desbloqueado*
> **Atualizado:** 09/04/2026 - Inclui null/default para estruturas especiais

```dataviewjs
const container = this.container;

// Título
const title = container.createEl("h4");
title.textContent = "📦 Selecione um Tomé para filtrar:";
title.style.marginBottom = "10px";
title.style.color = "var(--text-muted)";

// Lista de Tomes VÁLIDOS do jogo + opções especiais
const tomesValidos = [
  // OPÇÕES ESPECIAIS (estruturas que não precisam de Tomé)
  { id: "default", nome: "🎁 Default (Serviçal)" },
  { id: "null", nome: "⚪ Estruturas Especiais (null)" },
  
  // TOMES DE ESTRUTURAS
  { id: "tomo_talho", nome: "🔪 Tomo do Talho" },
  { id: "tomo_camara_runica", nome: "🏭 Tomo da Câmara Rúnica" },
  { id: "tomo_templo", nome: "⛩️ Tomo do Templo" },
  { id: "tomo_cripta", nome: "🪦 Tomo da Cripta" },
  { id: "tomo_torre", nome: "🗼 Tomo da Torre" },
  { id: "tomo_void_gate", nome: "🌀 Tomo das Fendas do Vazio" },
  { id: "tomo_worship", nome: "🕯️ Tomo do Totem" },
  { id: "tomo_trap", nome: "🕸️ Tomo das Armadilhas" },
  { id: "tomo_corruption", nome: "🩸 Tomo da Corrupção" },
  
  // TOMES DE SERVOS
  { id: "tomo_refugo", nome: "🧹 Tomo do Refugo" },
  { id: "tomo_minerador", nome: "⛏️ Tomo do Minerador" },
  { id: "tomo_colheita", nome: "🌾 Tomo da Colheita" },
  
  // TOMES LEGEND (descoberta)
  { id: "legend_butcher", nome: "👑 Legado do Açougueiro" },
  { id: "legend_shadow", nome: "👻 Tomo das Sombras" },
  { id: "legend_vanguard", nome: "🛡️ Códice do Vanguarda" },
  { id: "legend_sentinel", nome: "🏹 Visão do Sentinela" },
  { id: "legend_colossus", nome: "🦍 Núcleo do Colosso" },
  { id: "legend_prophet", nome: "🔮 Revelação do Profeta" }
];

// Criar dropdown
const select = document.createElement("select");
select.style.width = "100%";
select.style.maxWidth = "400px";
select.style.padding = "10px";
select.style.marginBottom = "20px";
select.style.backgroundColor = "var(--background-primary)";
select.style.color = "var(--text-normal)";
select.style.border = "1px solid var(--border-color)";
select.style.borderRadius = "6px";

// Opção padrão
const defaultOpt = document.createElement("option");
defaultOpt.value = "";
defaultOpt.text = "🎯 Selecione um Tomé...";
select.appendChild(defaultOpt);

// Adicionar opções dos tomes válidos
tomesValidos.forEach(tomo => {
  const option = document.createElement("option");
  option.value = tomo.id;
  option.text = tomo.nome;
  select.appendChild(option);
});

container.appendChild(select);

// Container base para tabela
const tableContainer = document.createElement("div");
tableContainer.style.marginTop = "15px";
container.appendChild(tableContainer);

// Função render com tabela HTML manual
const render = (tome) => {
  tableContainer.innerHTML = "";
  
  if (!tome) {
    tableContainer.innerHTML = "<p style='color: var(--text-muted); font-style: italic; padding: 15px;'>👆 Selecione um Tomé acima</p>";
    return;
  }
  
  // Buscar notas com este tomo_requisito
  // Nota: null em YAML é lido como valor null, não string "null"
  const notasFiltradas = dv.pages('"20_Areas/Desenhos"').where(p => {
    if (tome === "null") return p.tomo_requisito === null;
    if (tome === "default") return p.tomo_requisito === "default";
    return p.tomo_requisito === tome;
  });
  
  if (notasFiltradas.length === 0) {
    tableContainer.innerHTML = "<p style='color: var(--text-muted); padding: 15px;'>⚠️ Nenhuma nota com este Tomé</p>";
    return;
  }
  
  // Contadores por tipo
  const servos = notasFiltradas.where(p => p.type === "servo-necro").length;
  const estruturas = notasFiltradas.where(p => p.type === "estrutura-necro").length;
  const props = notasFiltradas.where(p => p.type === "prop-necro").length;
  
  const summary = container.createEl("div");
  summary.style.padding = "10px";
  summary.style.marginBottom = "10px";
  summary.style.backgroundColor = "rgba(255,255,255,0.05)";
  summary.style.borderRadius = "6px";
  summary.innerHTML = `<strong>Total:</strong> ${notasFiltradas.length} notas | 🦴 Servos: ${servos} | 🏛️ Estruturas: ${estruturas} | 🎒 Props: ${props}`;
  tableContainer.appendChild(summary);
  
  // Usar dv.table para renderizar com links clicáveis
  const getArteTipo = (nota) => {
    if (nota.type === "artcard-necro") return "🎴";
    const t = nota.arte_tipo;
    if (t === "ambos") return "🎨+🔲";
    if (t === "hachura") return "🎨";
    if (t === "pixel") return "🔲";
    return "—";
  };
  
  dv.table(["Nome", "Tipo", "Arte", "Quest", "Trait", "Interação", "Status"], 
    notasFiltradas.map(n => {
      let interacoes = [];
      if (n.interacao) {
        if (n.interacao.attract?.ativa) interacoes.push("👁️");
        if (n.interacao.lore?.ativa) interacoes.push("📖");
        if (n.interacao.coleta?.ativa) interacoes.push("⛏️");
        if (n.interacao.loot?.ativa) interacoes.push("💎");
      }
      const tipos = { "servo-necro": "🦴", "estrutura-necro": "🏛️", "prop-necro": "🎒", "artcard-necro": "🎴" };
      return [
        n.file.link, 
        (tipos[n.type] || "📄") + " " + (n.type || "—"),
        getArteTipo(n),
        n.quest_origem || "—",
        n.trait_desbloqueado || "—",
        interacoes.length > 0 ? interacoes.join(" ") : "—",
        n.status || "—"
      ];
    })
  );
};

// Inicial
render("");

// Listener
select.addEventListener("change", function() {
  render(this.value);
});
```

---

### 📋 TOMES CADASTRADOS NO CÓDIGO

| Tipo | Qtd | Descrição |
|:-----|:---:|:----------|
| **Estruturas** | 9 | Tomes que desbloqueiam estruturas + traits |
| **Servos** | 3 | Tomes que desbloqueiam visuals de servos |
| **Legend** | 6 | Tomes de descoberta (⚠️ quebrado) |
| **Legados** | 9 | Substituídos por novos (deprecated) |

> **Nota:** As notas no Obsidian devem ter campo `tomo_requisito` preenchido para aparecer neste filtro.

---

## 🎯 FILTRO UNIFICADO POR CATEGORIA

> *Selecione uma categoria para ver todas as notas com detalhes*
> **Atualizado:** 09/04/2026 - Sistema unificado de filtros

```dataviewjs
const container = this.container;

// Categorias disponíveis
const categorias = [
  { id: "estrutura", nome: "🏛️ Estruturas", tipo: "estrutura-necro" },
  { id: "servo", nome: "🦴 Servos", tipo: "servo-necro" },
  { id: "prop", nome: "🎒 Props/Artefatos", tipo: "prop-necro" },
  { id: "inimigo", nome: "👹 Inimigos", tipo: "inimigo-necro" },
  { id: "boss", nome: "👑 Bosses", tipo: "boss-necro" },
  { id: "arma", nome: "⚔️ Armas", tipo: "arma-necro" }
];

// Título
const title = container.createEl("h3");
title.textContent = "🎯 Selecione uma Categoria:";
title.style.marginBottom = "15px";
title.style.color = "var(--text-normal)";
container.appendChild(title);

// Dropdown
const select = document.createElement("select");
select.style.width = "100%";
select.style.maxWidth = "400px";
select.style.padding = "12px";
select.style.marginBottom = "20px";
select.style.backgroundColor = "var(--background-primary)";
select.style.color = "var(--text-normal)";
select.style.border = "1px solid var(--border-color)";
select.style.borderRadius = "6px";
select.style.fontSize = "14px";

// Opção padrão
const defaultOpt = document.createElement("option");
defaultOpt.value = "";
defaultOpt.text = "🎯 Selecione uma categoria...";
select.appendChild(defaultOpt);

categorias.forEach(cat => {
  const opt = document.createElement("option");
  opt.value = cat.id;
  opt.text = cat.nome;
  select.appendChild(opt);
});

container.appendChild(select);

// Container para resultados
const resultContainer = document.createElement("div");
container.appendChild(resultContainer);

// Função para renderizar a tabela
const render = (catId) => {
  resultContainer.innerHTML = "";
  
  if (!catId) {
    resultContainer.innerHTML = "<p style='color: var(--text-muted); font-style: italic; padding: 15px;'>👆 Selecione uma categoria acima</p>";
    return;
  }
  
  const cat = categorias.find(c => c.id === catId);
  const notas = dv.pages('"20_Areas/Desenhos"').where(p => p.type === cat.tipo);
  
  if (notas.length === 0) {
    resultContainer.innerHTML = `<p style='color: var(--text-muted); padding: 15px;'>⚠️ Nenhuma nota nesta categoria</p>`;
    return;
  }
  
  // Estatísticas
  const stats = {
    implementadas: notas.where(p => p.status === "implementado").length,
    ideias: notas.where(p => p.status === "ideia").length,
    wip: notas.where(p => p.status === "wip").length
  };
  
  const statsDiv = document.createElement("div");
  statsDiv.style.padding = "12px";
  statsDiv.style.marginBottom = "15px";
  statsDiv.style.backgroundColor = "rgba(255,255,255,0.05)";
  statsDiv.style.borderRadius = "6px";
  statsDiv.innerHTML = `<strong>Total: ${notas.length}</strong> | ✅ ${stats.implementadas} | 💡 ${stats.ideias} | 🔨 ${stats.wip}`;
  resultContainer.appendChild(statsDiv);
  
  // Função para get arte_tipo
  const getArteTipo = (nota) => {
    if (nota.type === "artcard-necro") return "🎴";
    const t = nota.arte_tipo;
    if (t === "ambos") return "🎨+🔲";
    if (t === "hachura") return "🎨";
    if (t === "pixel") return "🔲";
    return "—";
  };
  
  // Usar dv.table que renderiza links automaticamente
  if (catId === "estrutura") {
    dv.table(["Nome", "ID Jogo", "Tomo", "Arte", "Interação", "Status"], 
      notas.map(n => {
        let inter = [];
        if (n.interacao) {
          if (n.interacao.attract?.ativa) inter.push("👁️");
          if (n.interacao.lore?.ativa) inter.push("📖");
          if (n.interacao.coleta?.ativa) inter.push("⛏️");
          if (n.interacao.loot?.ativa) inter.push("💎");
        }
        const tomoTxt = n.tomo_requisito === null ? "⚪" : n.tomo_requisito === "default" ? "🎁" : (n.tomo_requisito || "—");
        const statusTxt = !n.sprite_confirmado ? "❌ sprite" : n.status;
        return [n.file.link, n.id_jogo || "—", tomoTxt, getArteTipo(n), inter.length ? inter.join(" ") : "—", statusTxt];
      })
    );
  }
  else if (catId === "servo") {
    dv.table(["Nome", "ID Jogo", "Tomo", "Arte", "Tier", "Status", "HP", "Dano", "Velocidade"], 
      notas.map(n => [n.file.link, n.id_jogo || "—", n.tomo_requisito || "—", getArteTipo(n), n.tier || "—", n.status || "—", n.hp || "—", n.dano || "—", n.velocidade || "—"])
    );
  }
  else if (catId === "prop") {
    dv.table(["Nome", "ID Jogo", "poiCategory", "Arte", "Interação", "Status"], 
      notas.map(n => {
        let inter = [];
        if (n.interacao) {
          if (n.interacao.attract?.ativa) inter.push("👁️");
          if (n.interacao.lore?.ativa) inter.push("📖");
          if (n.interacao.coleta?.ativa) inter.push("⛏️");
          if (n.interacao.loot?.ativa) inter.push("💎");
        }
        return [n.file.link, n.id_jogo || "—", n.poiCategory || "—", getArteTipo(n), inter.length ? inter.join(" ") : "—", n.status || "—"];
      })
    );
  }
  else if (catId === "inimigo" || catId === "boss") {
    dv.table(["Nome", "ID Jogo", "Arte", "HP", "Dano", "Velocidade", "Status"], 
      notas.map(n => [n.file.link, n.id_jogo || "—", getArteTipo(n), n.hp || "—", n.dano || "—", n.velocidade || "—", n.status || "—"])
    );
  }
  else if (catId === "arma") {
    dv.table(["Nome", "ID Jogo", "Tipo", "Arte", "Raridade", "Dano", "Status"], 
      notas.map(n => [n.file.link, n.id_jogo || "—", n.tipo || "—", getArteTipo(n), n.raridade || "—", n.dano || "—", n.status || "—"])
    );
  }
};

// Inicial
render("");

// Listener
select.addEventListener("change", function() {
  render(this.value);
});
```

---

> [!tip]- Legenda de Interação + Arte
> | Icon | Significado |
> |:-----|:-------------|
> | 👁️ | **Attract** - Atrae inimigos |
> | 📖 | **Lore** - Cutscene narrativa |
> | ⛏️ | **Coleta** - Recurso colhível |
> | 💎 | **Loot** - Gera junk/tesouro |
> | 🔲 | **Pixel** - Sprite do jogo |
> | 🎨 | **Hachura** - Tatuagem/engraving |
> | 🎨+🔲 | **Ambos** - Pixel + Hachura |
> | 🎴 | **ArtCard** - Cutscene/cinematic |

---

> [!note]- 📊 **TAXONOMIA DE PROPS**
> | poiCategory | Descrição | Comportamento | Trigger | Cinematica |
> |:------------|:----------|:--------------|:--------|:-----------|
> | `resource` | Recursos colhíveis | coleta | ferramenta (axe/pick) | ❌ |
> | `lore` | Cutscenes narrativas | narrativa | aproximacao_proximidade | balão_dialogo |
> | `loot` | Baús e cofres | coleta | click | ❌ |
> | `interativo` | Efeitos estratégicos | toggle/inspect | click | ❌ |
> | `enemy_spawn` | Covis de monstros | combate | aproximacao_proximidade | ❌ |

> [!tip]- 🎴 **Art Cards** (2)
> ```dataviewjs
> const notas = dv.pages('"20_Areas/Desenhos"').where(p => p.type === "artcard-necro");
> const rows = notas.map(n => ({
>   link: n.file.link,
>   nome: n.file.name.replace("Necro - Art Card ", ""),
>   id_jogo: n.id_jogo || "—",
>   trigger: n.trigger || "—",
>   tipo: n.tipo || "—",
>   sprite_path: n.sprite_path || "—",
>   status: n.status || "?"
> }));
> dv.table(["ArtCard", "id_jogo", "Trigger", "Tipo", "Sprite", "Status"], 
>   rows.map(r => [r.link, `\`${r.id_jogo}\``, r.trigger, r.tipo, r.sprite_path, r.status])
> );
> ```

> [!warning]- ⚠️ **ARTCARDS/CINEMATICS PENDENTES**
> ```dataviewjs
> const notas = dv.pages('"20_Areas/Desenhos"').where(p => p.type === "artcard-necro");
> const problemas = notas.map(n => {
>   let problema = "";
>   if (n.sprite_confirmado === false) problema = "🔲 Precisa criar sprite";
>   else if (n.status === "ideia") problema = "💡 Em produção";
>   
>   return {
>     link: n.file.link,
>     id_jogo: n.id_jogo || "—",
>     tipo: n.tipo || "—",
>     sprite_path: n.sprite_path || "—",
>     problema: problema
>   };
> }).filter(p => p.problema !== "");
> 
> dv.table(["ArtCard", "id_jogo", "Tipo", "Sprite", "Problema"], 
>   problemas.map(p => [p.link, `\`${p.id_jogo}\``, p.tipo, p.sprite_path, p.problema])
> );
> ```

---

## 📋 LISTA COMPLETA (Tudo Aberto)

---

## 📊 STATUS POR ETAPA

### ✅ Implementados

```dataview
TABLE type as "Tipo", categoria as "Categoria"
FROM "20_Areas/Desenhos"
WHERE status = "implementado" AND type != "artcard-necro"
SORT type ASC, file.Categoria ASC
```

### 💡 Em Ideia (Precisa desenhar)

```dataview
TABLE type as "Tipo", categoria as "Categoria"
FROM "20_Areas/Desenhos"
WHERE status = "ideia"
SORT type ASC, file.name ASC
```

### 🔨 Em Progresso (WIP)

```dataview
TABLE type as "Tipo", categoria as "Categoria"
FROM "20_Areas/Desenhos"
WHERE status = "wip"
SORT type ASC, file.name ASC
```

---

## 📋 CHECKLIST DE TRABALHO

### 🔴 CRÍTICO (Já no código, sem sprite)

- [ ] **Aethel-Vhar** (Boss final) — 60k HP
- [ ] **O Espasmo** (Inimigo) — Hunter, 6.5 velocidade
- [ ] **A Amálgama** (Inimigo) — Siege, 2500 HP
- [ ] **Reflexo Menor** (Inimigo) — Hunter, 800 HP
- [ ] **Espada Enferrujada** (Arma) — Drop de Scavenger

### 🟡 ALTA (Armas e estruturas principais)

- [ ] Gadanho de Ferro Vil
- [ ] Adaga da Peste
- [ ] Árvore Mãe
- [ ] Sino de Ossos

### 🟢 MÉDIA (Props e monumentos)

- [ ] Altar da Celeridade
- [ ] Fenda do Vazio
- [ ] Pedra Memorial
- [ ] O Ídolo Cego
- [ ] O Coração Parado
- [ ] A Coluna de Nomes
- [ ] Trono de Ossos do Tirano
- [ ] Grimório do Feiticeiro Louco
- [ ] Estátua do Arquiteto Caído

### 🔵 NOVO (Artefatos sugeridos — sem nota ainda)

| Artefato | spriteId | Tamanho |
|:---------|:---------|:--------|
| Chave do Vazio | `img_void_key` | 16x16 |
| Frasco de Ichor | `img_ichor_vial` | 16x16 |
| Lanterna de Ossos | `img_bone_lantern` | 16x16 |
| Coroa do Lorde | `img_lord_crown` | 16x16 |
| Espelho Negro | `img_dark_mirror` | 32x32 |
| Crânio Cantante | `img_singing_skull` | 16x16 |
| Relíquia Ancestral | `img_ancient_relic` | 16x16 |
| Grimório Aberto | `img_open_grimoire` | 32x32 |

---

## 🎨 TIPOS DE ARTE (Pixel + Hachura)

> *Sistema unificado: pixel (sprite do jogo) vs hachura (tatuagem/engraving)*

> [!tip]- 🎨 **PRECISA DE HACHURA**
> ```dataviewjs
> const notas = dv.pages('"20_Areas/Desenhos"').where(p => p.arte_tipo === "hachura" || p.arte_tipo === "ambos" || p.type === "artcard-necro");
> const rows = notas.map(n => ({
>   link: n.file.link,
>   nome: n.file.name.replace("Necro - ", ""),
>   id_jogo: n.id_jogo || "—",
>   arte_tipo: n.arte_tipo || (n.type === "artcard-necro" ? "artcard" : "?"),
>   tipo: n.type || "prop-necro"
> }));
> dv.table(["Nome", "id_jogo", "Arte Tipo", "Tipo"], 
>   rows.map(r => [r.link, `\`${r.id_jogo}\``, r.arte_tipo, r.tipo])
> );
> ```

> [!tip]- 🔲 **SÓ PIXEL ART (sprite do jogo)**
> ```dataviewjs
> const notas = dv.pages('"20_Areas/Desenhos"').where(p => p.arte_tipo === "pixel" && p.type !== "artcard-necro");
> const rows = notas.map(n => ({
>   link: n.file.link,
>   nome: n.file.name.replace("Necro - ", ""),
>   id_jogo: n.id_jogo || "—",
>   spriteId: n.spriteId || "—",
>   tipo: n.type || "prop-necro"
> }));
> dv.table(["Nome", "id_jogo", "spriteId", "Tipo"], 
>   rows.map(r => [r.link, `\`${r.id_jogo}\``, r.spriteId, r.tipo])
> );
> ```

> [!tip]- 🎨+🔲 **AMBOS (pixel + hachura)**
> ```dataviewjs
> const notas = dv.pages('"20_Areas/Desenhos"').where(p => p.arte_tipo === "ambos");
> const rows = notas.map(n => ({
>   link: n.file.link,
>   nome: n.file.name.replace("Necro - ", ""),
>   id_jogo: n.id_jogo || "—",
>   spriteId: n.spriteId || "—",
>   tipo: n.type || "prop-necro"
> }));
> dv.table(["Nome", "id_jogo", "spriteId", "Tipo"], 
>   rows.map(r => [r.link, `\`${r.id_jogo}\``, r.spriteId, r.tipo])
> );
> ```

---

## 📖 NARRATIVAS (Sistema de Código)

> *Props e estruturas com conexões ao NarrativeSystem*

> [!tip]- ✅ **COM NARRATIVA CONECTADA**
> ```dataviewjs
> const notas = dv.pages('"20_Areas/Desenhos"').where(p => p.narrativeScene && p.narrativeScene !== null);
> const rows = notas.map(n => ({
>   link: n.file.link,
>   nome: n.file.name.replace("Necro - ", ""),
>   id_jogo: n.id_jogo || "—",
>   narrativeScene: n.narrativeScene || "—",
>   tipo: n.type || "prop-necro"
> }));
> dv.table(["Nome", "id_jogo", "narrativeScene", "Tipo"], 
>   rows.map(r => [r.link, `\`${r.id_jogo}\``, `\`${r.narrativeScene}\``, r.tipo])
> );
> ```

> [!tip]- ❌ **SEM NARRATIVA (PRECISA CONECTAR)**
> ```dataviewjs
> const notas = dv.pages('"20_Areas/Desenhos"').where(p => 
>   (p.type === "prop-necro" || p.type === "estrutura-necro") && 
>   (!p.narrativeScene || p.narrativeScene === null)
> );
> const rows = notas.map(n => ({
>   link: n.file.link,
>   nome: n.file.name.replace("Necro - ", ""),
>   id_jogo: n.id_jogo || "—",
>   attractionType: n.attractionType || "—",
>   harvest: n.harvest ? "✅" : "❌",
>   tipo: n.type || "prop-necro"
> }));
> dv.table(["Nome", "id_jogo", "attractionType", "Harvest", "Tipo"], 
>   rows.map(r => [r.link, `\`${r.id_jogo}\``, r.attractionType, r.harvest, r.tipo])
> );
> ```

---

## 🔗 LINKS RÁPIDOS

| Painel | Função |
|:-------|:-------|
| [[MOC Necro Game]] | Master reference do jogo |
| [[MOC INDEX - PRODUÇÃO]] | Pipeline Instagram |
| [[MOC PRODUÇÃO VISUAL]] | Painel geral |
| [[MOC Necro Sprites]] | Status dos servos |
| [[MOC Trabalho]] | Painel de produção |
| [[MOC REVISÃO DESENHOS]] | Análise completa de assets |
| [[00_Home]] | Central Command |

---

> *"A vontade do arquiteto é absoluta."*
