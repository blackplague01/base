---
banner: "![[headersocial.jpg]]"
---

### 🔗 PAINEL DE NAVEGAÇÃO E REFERÊNCIA

> [!multi-column]
>
>> **Links Essenciais:**
>> - [[Art of Black Plague]]
>> - [[MOC Trabalho]]
>> - [[MOC Lotes de Produção]]
>> - [[MOC Social Media]]
>
<hr class="separador-vermelho">

# 📦 GESTÃO CENTRALIZADA DE LOTES DE CONTEÚDO

## 1. ✍️ **LOTES ATIVOS EM RASCUNHO** (FASE 1)

*Estes lotes estão com a concepção do post sendo definida (ideia, pilar, rascunho de copy). É aqui que você pede sugestões à IA e preenche os 10 slots.*

```dataview
TABLE dataCriacao as "Início", dataLimite as "Prazo Meta", pilares_foco as "Metas Definidas"
FROM "projetos/instagram/Lotes de Produção"
WHERE type = "lote-instagram" AND status = "em_andamento" AND fase_batching = 1
SORT dataCriacao ASC
```

***
<hr class="separador-vermelho">

## 2. 📸 **LOTES PRONTOS** PARA CRIAÇÃO DE ARQUIVOS (FASE 2)

O rascunho do lote está completo. Todos os 10 slots estão preenchidos com Conceito, Pilar e Referência Visual. A ação é criar os 10 arquivos post.md individuais e movê-los para o MOC Produção Lote (com status planejado).

```dataview
TABLE dataCriacao as "Início", dataLimite as "Prazo Meta", pilares_foco as "Metas Definidas"
FROM "projetos/instagram/Lotes de Produção"
WHERE type = "lote-instagram" AND status = "rascunho_completo" AND fase_batching = 2
SORT dataCriacao ASC
```
---

***
<hr class="separador-vermelho">

## 3. ✅ **LOTES CONCLUÍDOS** (ARQUIVOS CRIADOS)

Todos os posts deste lote já se tornaram arquivos individuais com status planejado e foram movidos para a fila de produção/agendamento.

```dataviewjs
// 🎯 3. Monitoramento de Lotes em Execução (Fase 2 & 3)
// AGORA CALCULA O 'Total Esperado' DINAMICAMENTE DOS PILARES_FOCO

const pages = dv.pages('"projetos/instagram/Lotes de Produção"')
    .where(p => 
        p.type === 'lote-instagram' && 
        p.status !== "em_mudanca" && 
        p.status !== "em_andamento" && 
        p.status !== "concluido" && 
        p.fase_batching > 1 
    )
    .sort(p => p.dataCriacao, 'desc'); 

let rows = [];
for (let p of pages) {
    const loteIdentifier = p.file.name; 
    const allPosts = dv.pages('"projetos/instagram/post"')
        .where(post => post.lote === loteIdentifier)
        .array();

    // 🌟 CORREÇÃO CRÍTICA AQUI: Calcula Total Esperado somando os pilares_foco
    const pilaresFoco = p.pilares_foco || {};
    let totalEsperado = 0;
    for (const pilar in pilaresFoco) {
        // Garante que o valor é um número
        totalEsperado += (parseInt(pilaresFoco[pilar]) || 0); 
    }
    
    // Se o total for 0 (erro na leitura do frontmatter), voltamos a 10 como fallback, mas o ideal é que leia o valor.
    if (totalEsperado === 0) totalEsperado = 10; 

    // Métricas de Status
    const agendados   = allPosts.filter(post => post.status === "agendado").length;
    const publicados  = allPosts.filter(post => post.status === "publicado").length;
    const planejados  = allPosts.filter(post => post.status === "planejado").length;
    const finalizados = allPosts.filter(post => post.status === "finalizado").length; 
    const ideias      = allPosts.filter(post => post.status === "ideia").length;
    
    // CÁLCULO TOTAL CRIADO
    const totalCriado = agendados + publicados + planejados + finalizados + ideias;
    
    const isVitoria = publicados >= totalEsperado && totalEsperado > 0;

    rows.push({
        'Lote': isVitoria 
            ? `<span style="color:white; background:green; padding:4px 8px; border-radius:6px; font-weight:bold;">🏆 ${p.file.link}</span>` 
            : p.file.link,
        'Total Esperado': totalEsperado,
        'Total Criado': `<span style="color:#7c3aed; font-weight:bold;">${totalCriado}</span>`,
        'Ideias': `<span style="color:purple; font-weight:bold;">${ideias}</span>`,
        'Planejados': `<span style="color:#1E90FF; font-weight:bold;">${planejados}</span>`,
        'Finalizados': `<span style="color:yellow; font-weight:bold;">${finalizados}</span>`, 
        'Agendados': `<span style="color:orange; font-weight:bold;">${agendados}</span>`,
        'Publicados': isVitoria 
            ? `<span style="color:green; font-weight:bold;">${publicados}</span>` 
            : `<span style="color:darkgreen;">${publicados}</span>`,
        'Fase': p.fase_batching
    });
}

// Exibe a Tabela
dv.table(
    ["Lote", "Total Esperado", "Total Criado", "Ideias", "Planejados", "Finalizados", "Agendados", "Publicados", "Fase"],
    rows.map(row => [
        row.Lote,
        row['Total Esperado'],
        row['Total Criado'],
        row.Ideias,
        row.Planejados,
        row.Finalizados, 
        row.Agendados,
        row.Publicados,
        row.Fase
    ])
);

dv.paragraph(`**Total de Lotes em Monitoramento (Fase 2+):** ${rows.length}`);
```
***
<hr class="separador-vermelho">

---
# 📈 Comparativo: Meta do Lote Ativo vs. Realizado

## 📈 Comparativo: Meta do Lote Ativo vs. Realizado


```dataviewjs
// 1. Encontrar o Lote Ativo
const activeLote = dv.pages('"projetos/instagram/Lotes de Produção"')
    .where(p => p.type === 'lote-instagram' && (p.status === 'rascunho_completo' || p.status === 'em_andamento'))
    .sort(p => `dataCriacao`, 'asc')
    .first();

if (!activeLote || !activeLote.pilares_foco) {
    dv.paragraph("⚠️ Nenhum Lote Ativo encontrado.");
} else {
    const goals = activeLote.pilares_foco;
    const loteName = activeLote.file.name;

    // 2. Contagem de posts
    const allPosts = dv.pages('"projetos/instagram/post"')
        .where(p => p.type === 'post' && (p.status === 'agendado' || p.status == "planejado" || p.status === 'publicado'));

    let postCounts = {};
    for (const post of allPosts) {
        const pilar = post.pilar || "Sem Pilar";
        postCounts[pilar] = (postCounts[pilar] || 0) + 1;
    }

    // 3. Montar linhas
    let rows = [];

    for (const pilar in goals) {
        const meta = goals[pilar] || 0;
        const realizado = postCounts[pilar] || 0;
        const perc = meta > 0 ? Math.min(100, (realizado/meta)*100).toFixed(0) : 0;

        // Status
        let statusIcon = "❌";
        let statusText = `<span style="color:red;">Não Iniciado</span>`;
        if (realizado >= meta && meta > 0) {
            statusIcon = "✅";
            statusText = `<span style="color:green; font-weight:bold;">Meta Atingida</span>`;
        } else if (realizado > 0) {
            statusIcon = "⚠️";
            statusText = `<span style="color:orange;">Em Produção</span>`;
        }

        // Barra de progresso
        const bar = `<div style="background:#eee; border-radius:6px; width:100%; height:14px; position:relative;"><div style="background:${realizado >= meta ? 'green' : '#1E90FF'};width:${perc}%;height:100%;border-radius:6px;"></div></div>`;

        rows.push([
            pilar,
            meta,
            realizado,
            `${perc}% ${bar}`,
            `${statusIcon} ${statusText}`
        ]);
    }

    // Pilares extras
    for (const pilarExtra in postCounts) {
        if (!goals.hasOwnProperty(pilarExtra)) {
            rows.push([
                pilarExtra,"N/A",postCounts[pilarExtra],
                "—",`<span style="color:blue;">Extra do Lote</span>`]);
        }
    }

    // 4. Exibir
    dv.header(4, `📊 Status do Lote: ${loteName}`);
    dv.table(["Pilar", "Meta", "Realizado", "Progresso", "Status"], rows);
}

```

### Pilar global 

  **Esta tabela funciona como o **Radar de Progresso** central do seu sistema de produção em lote. Ela mede o esforço contínuo contra as metas estratégicas definidas para o seu calendário anual/mensal de conteúdo.**

```dataviewjs
// 1. Meta Global
const metaGlobal = 160;

// 2. Distribuição inicial de metas por pilar (ajustável)
let metas = {
    "Educação": 20,
    "Bastidores": 40,
    "Filosofia": 30,
    "Portfólio": 40,
    "Ofertas": 20,
    "Marco": 10
};

// 3. Contagem real de posts (ATUALIZADA PARA INCLUIR FINALIZADO E PLANEJADO)
const posts = dv.pages('"projetos/instagram/post"')
    .where(p => 
        p.type == "post" && 
        !["ideia", "backlog"].includes(p.status) // Inclui: planejado, finalizado, agendado, publicado
    );

let contagem = {};
for (let p of posts) {
    let pilar = p.pilar || "Sem Pilar";
    contagem[pilar] = (contagem[pilar] || 0) + 1;
}

// 4. Montar linhas da tabela
let rows = [];
let totalRealizado = 0;

for (let pilar in metas) {
    const meta = metas[pilar];
    const realizado = contagem[pilar] || 0;
    totalRealizado += realizado;

    const perc = ((realizado / meta) * 100).toFixed(0);

    // Barra de progresso
    let barra = `<div style="background:#eee; border-radius:4px; width:100px; height:12px; position:relative;"><div style="background:#1E90FF; width:${perc}%; height:100%; border-radius:4px;"></div><div style="position:absolute; top:0; left:0; width:100%; height:100%;display:flex; align-items:center; justify-content:center;font-size:10px; color:#000; font-weight:bold;">${perc}%</div></div>`;

    // Status visual
    let status = "";
    if (realizado >= meta) {
        status = `<span style="color:green; font-weight:bold;">✅ Meta Atingida</span>`;
    } else if (realizado > 0) {
        status = `<span style="color:orange;">⚠️ Em Produção</span>`;
    } else {
        status = `<span style="color:red;">❌ Não Iniciado</span>`;
    }

    rows.push([pilar, meta, `<span style="font-weight:bold; color:#1E90FF;">${realizado}</span>`, barra, status]);
}

// 5. Total Global
const percGlobal = ((totalRealizado / metaGlobal) * 100).toFixed(0);
let barraGlobal = `<div style="background:#eee; border-radius:4px; width:100px; height:12px; position:relative;"><div style="background:purple; width:${percGlobal}%; height:100%; border-radius:4px;"></div><div style="position:absolute; top:0; left:0; width:100%; height:100%;display:flex; align-items:center; justify-content:center;font-size:10px; color:#fff; font-weight:bold;">${percGlobal}%</div></div>`;

rows.push([
    "**TOTAL**",
    metaGlobal,
    `<span style="font-weight:bold; color:purple;">${totalRealizado}</span>`,
    barraGlobal,
    totalRealizado >= metaGlobal 
        ? `<span style="color:green; font-weight:bold;">🏆 Meta Global Atingida</span>` 
        : `<span style="color:blue;">Em andamento</span>`
]);

// 6. Exibir tabela
dv.table(["Pilar", "Meta", "Realizado", "%", "Status"], rows);
```
___

<hr class="separador-vermelho">

***
## 📈 Radar de Inventário de Arte 

```dataviewjs
// NOVO: Radar de Inventário de Arte (Guia para Metas de Lote)
const inventory = dv.pages('"Desenhos"')
    .where(p => p.status === "concluido" || p.status === "backlog")
    .array();

let artCounts = {};
for (const art of inventory) {
    const tema = art.tema || "Sem Tema/Geral";
    artCounts[tema] = (artCounts[tema] || 0) + 1;
}

let rows = [];
for (const tema in artCounts) {
    rows.push([
        tema,
        artCounts[tema],
        // Adicionar um link se você tiver um MOC de Tema (Ex: Medieval)
        // dv.fileLink("Medieval")
    ]);
}

dv.header(3, "🎨 Inventário de Arte Pronta (Guia para Metas de Portfólio)");
dv.table(["Tema", "Qtd. Pronta"], rows);
dv.paragraph("⭐ **Regra do Lote:** Se o tema com maior contagem for 'Medieval' ou 'Fantasia Sombria', garanta que o próximo Lote tenha uma meta alta de **PORTFÓLIO** e **OFERTAS**!");
```
---

```dataviewjs
// 🎨 Inventário → Distribuição por PILAR (com Gaps)

// Pilares oficiais
const PILARES = ["Portfólio", "Educação", "Filosofia", "Ofertas", "Bastidores"];

// Definição manual das metas (sem depender do lote ativo)
const metas = {
  "Portfólio": 6,
  "Educação": 6,
  "Filosofia": 4,
  "Ofertas": 2,
  "Bastidores": 2
};

// Posts realizados
const posts = dv.pages('"projetos/instagram/post"')
  .where(p => p.type === "post" && (p.status === "planejado" || p.status === "publicado"))
  .array();

let realizados = {};
for (const post of posts) {
  const p = post.pilar || "Sem Pilar";
  realizados[p] = (realizados[p] || 0) + 1;
}

// Gap e peso ponderado
let gaps = {};
let pesos = {};
let somaPesos = 0;
for (const pilar of PILARES) {
  const meta = metas[pilar] || 0;
  const feito = realizados[pilar] || 0;
  const gap = Math.max(0, meta - feito);
  gaps[pilar] = gap;
  const peso = meta > 0 ? (gap/meta) * (1/(1+feito)) : 0;
  pesos[pilar] = peso;
  somaPesos += peso;
}

// Inventário por tema
const inventory = dv.pages('"Desenhos"')
  .where(p => p.status === "concluido" || p.status === "backlog")
  .array();

let temas = {};
for (const art of inventory) {
  const tema = art.tema || "Sem Tema/Geral";
  if (!temas[tema]) temas[tema] = [];
  temas[tema].push(art);
}

const corPilar = {
  "Portfólio": "#16a34a",
  "Educação": "#2563eb",
  "Filosofia": "#7c3aed",
  "Ofertas": "#f59e0b",
  "Bastidores": "#6b7280"
};

function barra(qtdTema, qtdPilar, cor) {
  const totalPx = 120;
  if (qtdTema <= 0 || qtdPilar <= 0)
    return `<div style="background:#e5e7eb;border-radius:6px;width:${totalPx}px;height:12px;"></div>`;
  let px = Math.round((qtdPilar / qtdTema) * totalPx);
  px = Math.max(6, Math.min(px, totalPx));
  return `<div style="background:#e5e7eb;border-radius:6px;width:${totalPx}px;height:12px;overflow:hidden;"><div style="background:${cor};width:${px}px;height:100%;"></div></div>`;
}

let rows = [];
for (const tema in temas) {
  const artes = temas[tema];
  const qtd = artes.length;

  const ultimo = artes.sort((a,b) => b.file.ctime - a.file.ctime)[0];
  const ultimoLink = ultimo ? ultimo.file.link : "—";

  let sugestoes = [];
  for (const pilar of PILARES) {
    const pesoNorm = somaPesos > 0 ? (pesos[pilar] / somaPesos) : (1 / PILARES.length);
    const qtdPilar = Math.round(qtd * pesoNorm);
    const bar = barra(qtd, qtdPilar, corPilar[pilar]);

    sugestoes.push(`<div style="display:flex;align-items:center;gap:8px;margin:4px 0;">
      <span style="min-width:110px;font-weight:600;">${pilar}:</span>
      <span style="min-width:24px;color:#111;font-weight:600;">${qtdPilar}</span>
      ${bar}
      <span style="color:#555;font-size:12px;">Meta: ${metas[pilar]}</span>
      <span style="color:#999;font-size:12px;">Gap: ${gaps[pilar]}</span>
    </div>`);
  }

  rows.push([
    `<span style="font-weight:bold;">${tema}</span>`,
    `<span style="color:#7c3aed;font-weight:bold;">${qtd}</span>`,
    sugestoes.join(""),
    ultimoLink
  ]);
}

dv.header(4, "🎨 Inventário de Arte Pronta → Distribuição por Pilar (com Metas Manuais)");
dv.table(["Tema", "Qtd. Pronta", "Sugestão de Uso nos Pilares (com Metas & Gaps)", "Último Desenho"], rows);

```

```dataviewjs
// 📌 Sugestão de Lote baseada em posts criados

const activeLote = dv.pages('"projetos/instagram/Lotes de Produção"')
  .where(p => p.type === 'lote-instagram' && (p.status === 'rascunho_completo' || p.status === 'em_andamento'))
  .first();

if (!activeLote || !activeLote.pilares_foco) {
  dv.paragraph("⚠️ Nenhum Lote Ativo encontrado.");
} else {
  const metas = activeLote.pilares_foco;

  // Buscar posts do lote
  const posts = dv.pages('"projetos/instagram/post"')
    .where(p => p.type === "post" && (p.status === "planejado" || p.status === "publicado"))
    .array();

  // Contagem por pilar
  let counts = {};
  for (const post of posts) {
    const pilar = post.pilar || "Sem Pilar";
    counts[pilar] = (counts[pilar] || 0) + 1;
  }

  // Montar linhas
  let rows = [];
  for (const pilar in metas) {
    const meta = metas[pilar] || 0;
    const feito = counts[pilar] || 0;
    const gap = Math.max(0, meta - feito);
    const perc = meta > 0 ? Math.min(100, (feito/meta)*100) : 0;

    // Barra de progresso
    const bar = `<div style="background:#ddd; border-radius:6px; width:100%; height:12px;">
      <div style="background:${feito >= meta ? 'green' : '#1E90FF'}; width:${perc}%; height:100%; border-radius:6px;"></div>
    </div>`;

    rows.push([
      `<b>${pilar}</b>`,
      meta,
      feito,
      gap,
      bar
    ]);
  }

  dv.header(4, "📊 Sugestão de Lote (baseada em posts)");
  dv.table(["Pilar", "Meta", "Feito", "Falta", "Progresso"], rows);
}

```