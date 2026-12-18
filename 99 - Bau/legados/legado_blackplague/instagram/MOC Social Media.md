---
banner: "![[xenomorfo-facehugger-1024x576.jpg]]"
---
# moc - calendario editorial instagram 
### 🔗 PAINEL DE NAVEGAÇÃO E REFERÊNCIA

> [!multi-column]
>
>> **Links Essenciais:**
>> - [[Art of Black Plague]]
>> - [[MOC Trabalho]]
>> - [[MOC Lotes de Produção]]
>> - [[MOC Social Media]]
>
> ***
>
>> **Referências Primárias - Temas :**
>> - [[Horror Cosmico]]
>> - [[Medieval]]
>> - [[Magia]]
>> - [[Surrealismo]]
>
> ***
>
>> **Projetos de Criação:**
>> - [[Lote de desenho]]
>> - [[Lobisomem]]
>> - [[Druida -  Macabra]]
>> - [[Estampa Black plague.md]]
### 🗓️ RADAR DE AGENDA E METAS

> [!multi-column]
>
> ```dataviewjs
> // --- RADAR DE AGENDA (Coluna 1) ---
> const lastPublished = dv.pages('"projetos/instagram/post"').where(p => p.status === 'publicado' && p.publishDate).sort(p => p.publishDate, 'desc').limit(1).first();
> const nextPlanned = dv.pages('"projetos/instagram/post"').where(p => (p.status === 'planejado' || p.status === 'agendado') && p.publishDate).sort(p => p.publishDate, 'asc').limit(1).first();
> 
> const lastPubDate = lastPublished ? lastPublished.publishDate.toFormat("dd/MM/yyyy") : "N/A";
> const nextPlanDate = nextPlanned ? nextPlanned.publishDate.toFormat("dd/MM/yyyy") : "N/A";
> const nextPlanLink = nextPlanned ? nextPlanned.file.link : "N/A";
> 
> dv.header(4, "📅 Status da Agenda");
> dv.table(
>     ["Último Post", "Próximo Post", "Link"],
>     [[lastPubDate, nextPlanDate, nextPlanLink]]
> );
> ```
>
> ```dataviewjs
> // --- METAS VS REALIZADO (Coluna 2) ---
> const activeLote = dv.pages('"projetos/instagram/Lotes de Produção"').where(p => p.type === 'lote-instagram' && (p.status === 'rascunho_completo' || p.status === 'em_andamento')).sort(p => p.dataCriacao, 'desc').first();
> let goals = {};
> 
> if (!activeLote || !activeLote.pilares_foco) {
>     dv.header(4, "📊 Metas (Nenhum Lote Ativo)");
>     dv.paragraph("⚠️ Nenhum Lote Ativo Encontrado.");
> } else {
>     goals = activeLote.pilares_foco;
>     const allPosts = dv.pages('"projetos/instagram/post"').where(p => p.type === 'post' && (p.status === 'planejado' || p.status === 'publicado'));
>     let postCounts = {};
>     for (const post of allPosts) {
>         const pilar = post.pilar || "Sem Pilar";
>         postCounts[pilar] = (postCounts[pilar] || 0) + 1;
>     }
> 
>     let rows = [];
>     for (const pilar in goals) {
>         const meta = goals[pilar] || 0;
>         const realizado = postCounts[pilar] || 0;
>         
>         let statusIcon = "❌"; 
>         if (realizado >= meta && meta > 0) {
>             statusIcon = "✅"; 
>         } else if (realizado > 0) {
>             statusIcon = "⚠️"; 
>         }
> 
>         rows.push([
>             pilar,
>             meta,
>             realizado,
>             `${statusIcon}`
>         ]);
>     }
>     dv.header(4, "📊 Metas vs. Realizado");
>     dv.table(["Pilar", "Meta", "Real", "Status"], rows);
> }
> ```

<hr class="separador-pontilhado">

# ✅ Ações e Tarefas

### 🎯tAREFAS Pendentes (Status:Planejado aguardando finalização)
Foco no conteúdo em desenvolvimento. Lista de planejados com tarefas.

**(onde o trabalho de criação está acontecendo)**

```dataviewjs
// 🎯 1.Ações e Tarefas Pendentes (Status:Planejado)
const pages = dv.pages('"projetos/instagram/post"')
    .where(p => 
        p.status === "planejado" // Filtra apenas status "planejado"
    )
    .sort(p => p.publishDate, 'ASC'); // Ordena pela data, se existir

// Cria um array para construir a tabela
let rows = [];
for (let p of pages) {
    const totalTasks = p.file.tasks ? p.file.tasks.length : 0;
    const completedTasks = p.file.tasks ? p.file.tasks.where(t => t.completed).length : 0;
    const pendingCount = totalTasks - completedTasks;
    
    // --- MODIFICAÇÃO AQUI: Puxando o campo LOTE-XXX ---
    const lote = p['lote'] || "⚡Lote Não Definido"; 
    
    // Adiciona todos os posts "planejado"
    rows.push({
        'Post': p.file.link,
        'Pilar': p.pilar || "N/A", 
        'Data': p.publishDate ? p.publishDate.toFormat("yyyy-MM-dd") : "N/A",
        'Pendentes': pendingCount,
        'Lote': lote, // Novo item na estrutura de dados
        'Conceito': p.conceito
    });
}

// Exibe a tabela
dv.table(
    [
        "Post", 
        "Pilar",
        "Data", 
        "Pendentes", 
        "Lote", // Nova coluna aqui
        "Conceito"
    ], 
    rows.map(row => [
        row.Post, 
        row.Pilar,
        row.Data, 
        row.Pendentes > 0 ? `<span style='color:red; font-weight:bold;'>${row.Pendentes}</span>` : "0",
        // Exibe o Lote
        row.Lote.startsWith("⚡") ? `<span style='color:orange; font-weight:bold;'>${row.Lote}</span>` : row.Lote, 
        row.Conceito
    ])
);

// Exibe o total de itens
dv.paragraph(`**Total de posts planejados:** ${rows.length}`);
```

---
### 🗓️ 2. Roleta de Conteúdo (Seleção para Agendamento)
**Use esta roleta para garantir que você não agende três posts seguidos do mesmo pilar.**
```dataviewjs
// 1. Coleta e Filtra as páginas
const readyPages = dv.pages('"projetos/instagram/post"')
    .where(p => 
        p.status === "planejado" &&
        p.file.tasks && // garante que há tarefas
        p.file.tasks.every(t => t.completed) // todas concluídas
    )
    .sort(p => p.publishDate, 'asc');

// 2. Agrupa por Pilar
let groupedByPilar = {};

for (let p of readyPages) {
    let pilar = p.pilar || "Sem Pilar";
    if (!groupedByPilar[pilar]) {
        groupedByPilar[pilar] = [];
    }
    // agora também guarda o lote
    groupedByPilar[pilar].push({
        link: p.file.link,
        publishDate: p.publishDate,
        lote: p.lote ?? ""   // 👈 pega o campo lote
    });
}

// 3. Monta a Tabela Final
let outputRows = [];
for (let pilar in groupedByPilar) {
    const formattedPosts = groupedByPilar[pilar].map(item => 
        // mostra data, link e lote
        `[${item.publishDate ? item.publishDate.toFormat('dd/MM') : "??"}] ${item.link} ` +
        `<span style="color:teal; font-weight:bold;">(${item.lote})</span>`
    );

    const postList = dv.markdownList(formattedPosts);

    outputRows.push([
        pilar, 
        groupedByPilar[pilar].length, 
        postList
    ]);
}

// 4. Exibe a Tabela
dv.table(
    ["Pilar de Conteúdo", "Qtd. Pronta", "Posts Disponíveis (Data + Lote)"], 
    outputRows
);

```
 
---
# ✅ DESENVOLVIMENTO 
<hr class="separador-vermelho">

### ✅ 2.2 PRONTOS PARA AGENDAMENTO (Status: Finalizado)");
```dataviewjs
// ========================================================
//
// Puxa posts que estão criativamente prontos (finalizados), mas ainda não programados (status != "agendado").
// ATENÇÃO: Este filtro presume que você moverá o status para "agendado" assim que o post for programado no Meta.
// ========================================================



let pages = dv.pages('"projetos/instagram/post"')
    .where(p => 
        p.type === "post" && 
        p.status === "finalizado" // Foco no novo status
    )
    .sort(p => p.publishDate || p.file.mtime, 'asc'); // Ordena pela data de publicação ou data de modificação

let rows = [];
for (let p of pages) {
    // Puxa o nome do Lote
    const lote = p['lote'] || "N/Lote"; 
    
    rows.push({
        'Post': p.file.link,
        'Pilar': p.pilar || "N/A",
        'Data Sugerida': p.publishDate ? p.publishDate.toFormat("dd/MM") : "<span style='color:red;'>SEM DATA</span>",
        'Conceito': p.conceito ? p.conceito.substring(0, 50) + "..." : "Sem conceito definido.",
        'Lote': lote
    });
}

// Exibe a Tabela
dv.table(
    [
        "Post", 
        "Pilar", 
        "Data Sugerida", 
        "Conceito Resumido",
        "Lote"
    ], 
    rows.map(row => [
        row.Post, 
        row.Pilar, 
        row.DataSugeredida, 
        row.Conceito,
        `<span style="color:purple; font-weight:bold;">${row.Lote}</span>`
    ])
);

dv.paragraph(`**Total Pronto para Programação:** ${rows.length}`);
```
---
### 📱 3. Calendário Editorial Agendado NO META (Status: Agendado)
Posts finalizados e agendados na plataforma (Facebook/Meta). 

**Estes são o seu calendário definitivo.**

```dataviewjs
let pages = dv.pages('"projetos/instagram/post"')
    .where(p => p.type == "post" && p.status == "agendado" && p.publishDate >= dv.date("today"))
    .sort(p => p.publishDate, 'asc');

dv.table(
    ["Nota", "Data", "Dia", "Conceito", "Pilar", "Formato", "Lote"],
    pages.map(p => [
        p.file.link, // 🔗 link direto para a nota
        p.publishDate,
        p.dayOfWeek,
        p.conceito,
        p.pilar,
        p.format,
        `<span style="color:blue; font-weight:bold;">${p.lote ?? ""}</span>`
    ])
);

```

---

### 📅 CALENDARIO DOS AGENDADOS E PUBLICADOS 

```dataview
CALENDAR publishDate
FROM "projetos/instagram/post"
WHERE type = "post" AND (status = "agendado" OR status = "publicado")
```

---
### ✅ 5.Publicados Recentemente


```dataviewjs
// Importa o DateTime da biblioteca Luxon via Dataview
const DateTime = dv.luxon.DateTime;

let pages = dv.pages('"projetos/instagram/post"')
    .where(p => p.type == "post" && p.status == "publicado")
    .sort(p => p.publishDate, 'desc');

// 1. Define o ponto de corte: 30 dias atrás
const trintaDiasAtrasTS = DateTime.local().minus({ days: 30 }).valueOf();

// 2. Filtra as páginas
let filteredPages = pages.filter(p => {
    if (!p.publishDate) return false;
    let postDate = dv.date(p.publishDate);
    if (!postDate || !postDate.isValid) return false;
    return postDate.valueOf() > trintaDiasAtrasTS;
});

// 3. Se o filtro de 30 dias for muito pequeno (menos que 15 posts), usa o limit 15
if (filteredPages.length < 15) {
    filteredPages = pages.limit(15);
}

dv.table(
    ["Nota", "Publicado em", "Conceito", "Pilar", "Story"],
    filteredPages.map(p => [
        // Nome da nota como link
        dv.fileLink(p.file.path),

        // Data com destaque azul
        `<span style="color:#1E90FF; font-weight:bold;">${p.publishDate ? dv.date(p.publishDate).toFormat("dd/MM/yyyy") : "SEM DATA"}</span>`,

        // Conceito
        p.conceito ? p.conceito.substring(0, 50) + "..." : "N/A",

        // Pilar
        p.pilar || "N/A",

        // Story potencial
        p.story_potential 
            ? `<span style="background:#32CD32; color:white; padding:2px 6px; border-radius:6px;">${p.story_potential}</span>`
            : `<span style="background:#ccc; color:#333; padding:2px 6px; border-radius:6px;">N/A</span>`
    ])
);

dv.paragraph(`**Posts Exibidos:** ${filteredPages.length} (Últimos 30 dias ou até 15 mais recentes)`);

```
---


### 📥 6.Banco de Ideias
```dataviewjs
let pages = dv.pages('"projetos/instagram/post"')
    .where(p => p.type == "post" && p.status == "ideia")
    .sort(p => p.file.mtime, 'desc');

dv.table(
    ["File", "Conceito", "Tema Sugerido", "Formato", "Pilar Sugerido", "Lote", "Modificado"],
    pages.map(p => [
        // Nome do arquivo como link
        p.file.link,
        `<span style="color:#1E90FF;">${p.theme ?? ""}</span>`,

        // Conceito em negrito
        `<span style="">${p.conceito ?? ""}</span>`,

        // Tema em azul
        `<span style="color:#1E90FF;">${p.theme ?? ""}</span>`,

        // Formato em laranja
        `<span style="color:#FF8C00;">${p.format ?? ""}</span>`,

        // Pilar em verde
        `<span style="color:#228B22; font-weight:bold;">${p.pilar ?? ""}</span>`,

        // Lote como badge colorido
        p.lote 
          ? `<span style="background:#FF69B4; color:white; padding:2px 6px; border-radius:6px;">${p.lote}</span>`
          : `<span style="background:#ccc; color:#333; padding:2px 6px; border-radius:6px;">N/A</span>`,

        // Data de modificação em cinza
        `<span style="color:#555;">${p.file.mtime ? p.file.mtime.toFormat("dd/MM/yyyy HH:mm") : ""}</span>`
    ])
);

// Total destacado
dv.paragraph(`<span style="font-weight:bold; color:#8A2BE2;">Total de posts em Banco de Ideias: ${pages.length}</span>`);

```
---

### 📊 7-Radar de Pilares de Conteúdo

**Distribuição de** Todos posts **pelos pilares estratégicos.**

```dataview
TABLE 
    length(rows) as "Quantidade",
    rows.file.link AS "Post",
    rows.status AS "Status",
    rows.lote AS "Lote"
FROM "projetos/instagram/post"
WHERE type = "post" AND (status = "planejado" OR status = "publicado" OR status = "finalizado")
GROUP BY pilar

```



### 📈 8-Comparativo: Meta do Lote Ativo vs. Realizado

**Compara as metas definidas no Lote mais recente (`status: rascunho_completo` ou `em_andamento`) com a contagem total de posts que já estão em produção (`planejado` ou `finalizado` e `publicado`).**

```dataviewjs
// 📈 Comparativo: Meta do Lote Ativo vs. Realizado

const latestLote = dv.pages('"projetos/instagram/Lotes de Produção"')
    .where(p => p.type === 'lote-instagram' && (p.status === 'concluido' || p.status === 'finalizado' ||  p.status === 'rascunho_completo'))
    .sort(p => p.dataCriacao, 'asc') 
    .first();

let goals = {};
let loteName = "Nenhum Lote Ativo Encontrado";
let rows = []; // Inicializa rows fora do if/else

if (!latestLote || !latestLote.pilares_foco) {
    // Ação 1: Se não houver lote, exibe a mensagem e termina a execução da renderização de forma segura.
    dv.paragraph("⚠️ Não há lotes concluídos para análise de desempenho ainda. Foco na Fase 1 ou 2.");
    // REMOVIDO O 'return;' SOLITÁRIO AQUI
} else {
    goals = latestLote.pilares_foco;
    loteName = latestLote.file.name;
    
    // 2. Coletar Contagem de Posts Individuais (Realizado)
    const loteId = loteName; // Usa o nome do lote ativo como ID de filtro

    const allPosts = dv.pages('"projetos/instagram/post"')
        .where(p => 
            p.type === 'post' && 
            (p.status === 'planejado' || p.status === 'publicado' || p.status === 'agendado') && // Incluindo 'agendado' para contar o que está na fila
            p['lote'] === loteId // FILTRO CRUCIAL: Só conta posts ligados a ESTE LOTE
        );

    let postCounts = {};
    for (const post of allPosts) {
        const pilar = post.pilar || "Sem Pilar";
        postCounts[pilar] = (postCounts[pilar] || 0) + 1;
    }

    // 3. Montar a Tabela
    for (const pilar in goals) {
        const meta = goals[pilar] || 0;
        const realizado = postCounts[pilar] || 0;
        
        // Lógica para o Status (Cores e Ícones)
        let statusText = "";
        let statusIcon = "❌"; 
        
        if (realizado >= meta && meta > 0) {
            statusIcon = "✅"; 
            statusText = `<span style='color:green;'>**Meta Atingida**</span>`;
        } else if (realizado > 0) {
            statusIcon = "⚠️"; 
            statusText = `<span style='color:orange;'>Em Produção</span>`;
        } else {
            statusText = `<span style='color:red;'>Não Iniciado</span>`;
        }

        rows.push([
            pilar,
            meta,
            realizado,
            `${statusIcon} ${statusText}`
        ]);
    }
    
    // Adicionar quaisquer pilares encontrados nos posts que não estavam na meta do lote
    for (const pilarExtra in postCounts) {
        if (!goals.hasOwnProperty(pilarExtra)) {
             rows.push([
                pilarExtra,
                "N/A",
                postCounts[pilarExtra],
                `<span style='color:blue;'>Extra do Lote</span>`
            ]);
        }
    }

    // 4. Exibir a Tabela
    dv.header(4, `Status do Lote: ${loteName}`);
    dv.table(["Pilar", "Meta do Lote", "Contagem Real", "Status"], rows);
}

// Garante que o script sempre termine com uma saída
if (rows.length > 0) {
    dv.paragraph(`**Próximo Passo:** Use esta tabela na [[Art of Black Plague]] para ajustar as metas do próximo lote com base na performance social real.`);
}
```


___



# ✅ dIRECIONAIS
## 🎬 IDEIAS DE STORIES PRONTAS (CONTEÚDO REAPROVEITÁVEL)

> [!multi-column]
>
> ```dataviewjs
> // Busca todos os posts publicados que estão marcados como 'viable' para Stories
> const viableStories = dv.pages('"projetos/instagram/post"')
>     .where(p => p.status === 'publicado' && p.story_potential === 'viable')
>     .sort(p => p.publishDate, 'desc');
> 
> let rows = [];
> for (let p of viableStories) {
>     rows.push({
>         'Post': p.file.link,
>         'Pilar': p.pilar || "N/A", 
>         'Data': p.publishDate.toFormat("dd/MM"),
>         'Conceito': p.conceito.substring(0, 50) + "..." // Corta o conceito para ficar limpo
>     });
> }
> 
> dv.table(
>     ["Post", "Pilar", "Data", "Conceito Resumido"],
>     rows.map(row => [
>         row.Post, 
>         row.Pilar,
>         row.Data,
>         row.Conceito
>     ])
> );
> ```
> 

***
<hr class="separador-vermelho">

## 🌑 Orientações de Criação: A Tinta em Cada Pilar

> [!multi-column]
>
>> [!abstract|blackwork-portfolio]
>> ## 🖤 PORTFÓLIO (A Armadura da História)
>>
>> **Foco Primário:** **Narrativa Solene**, **Durabilidade**, e **Integração Filosófica** com o corpo.
>>
>> **Objetivo:** Vender a arte como uma **Armadura/Símbolo** de vida e morte, não apenas um desenho.
>>
>> **Temas:**
>> 1.  **Macro/Armadura:** Fechamentos com foco em **História Coesa** (Ex: "A Tatuagem como Armadura").
>> 2.  **Símbolo Vivo:** Fotos de tatuagens cicatrizadas, focando no **pacto de permanência** do preto.
>> 3.  **Filosofia na Pele:** Estudo de caso conectando a peça a um arquétipo (Ex: Rato/Praga, Bode/Tentação).
>>
>> **CTA:** Chamar para Agendamento de **Projetos de Alma/Longa Escala**.
>
>> [!info|blackwork-educacao]
>> ## 💀 EDUCAÇÃO (O Grimório de Instruções)
>>
>> **Foco Primário:** **Solenidade e Autoridade Técnica** (Vender a ciência por trás do ritual).
>>
>> **Objetivo:** Desmistificar o processo, elevando a técnica (hachura) ao nível de **Engenharia de Design**.
>>
>> **Temas:**
>> 4.  **Técnica:** **O Anti-Blob:** Disciplina da Hachura e o uso do Espaço Negativo para Longevidade.
>> 5.  **Cuidado Ritual:** Pré/Pós-Tattoo, apresentados como **Mandamentos** para a cura (Ex: O Mito da Pomada Grossa).
>> 6.  **Ciência da Tinta:** FAQ sobre a agulha, derme e pigmentação.
>>
>> **CTA:** Salvar o Post / Fazer Perguntas (Reforçar a Autoridade Técnica).
>
>> [!attention|blackwork-filosofia]
>> ## 🧠 FILOSOFIA (O Horror da Psique)
>>
>> **Foco Primário:** **Contraste e Repertório**. Explorar a **Dualidade** (Ordem vs. Caos).
>>
>> **Objetivo:** Atrair o cliente intelectual e nichado, vendendo a **complexidade e a linhagem histórica** da sua arte.
>>
>> **Temas:**
>> 7.  **Arquétipos Vencedores:** O Bode (Tentação), o Rato (Sobrevivência), o Médico da Peste (Dualidade Cura/Praga).
>> 8.  **Estética e Linhagem:** A Síntese (Doré/Dürer/Giger/Beksiński) e a **Disciplina da Gravura** contra o **Caos do Abismo**.
>> 9.  **Curiosidade Filosófica:** A arte como um **Documento Proibido** ou um **Mapa do Inconsciente**.
>>
>> **CTA:** Comentar qual Arquétipo ou Símbolo (Caos) mais ressoa.
>
>> [!success|blackwork-ofertas]
>> ## 🩸 OFERTAS (O Ritual de Barganha)
>>
>> **Foco Primário:** **Invocação de Urgência** (Pacto e Escassez).
>>
>> **Objetivo:** Gerar agendamento imediato, reforçando que a obra é um **Pacto de Exclusividade** e o tempo é limitado.
>>
>> **Temas:**
>> 10. **A Janela de Tempo:** Agenda (Últimas Vagas/Fechamento) com um tom solene.
>> 11. **Flashes Exclusivos:** Designs apresentados como **Selos/Símbolos** prontos para a pele.
>> 12. **Marcos de Vida:** Usar eventos pessoais (Noivado, Viagens) para reforçar a **escassez** e o foco no trabalho selecionado.
>>
>> **CTA:** DM para o código / Link na Bio / Ativar Notificações.
>
>> [!question|blackwork-bastidores]
>> ## ⚙️ BASTIDORES (A Alquimia da Criação)
>>
>> **Foco Primário:** **Solenidade Humana** (A disciplina por trás da persona).
>>
>> **Objetivo:** Construir confiança e mostrar que a precisão do traço vem da **rotina e do ritual** do estúdio.
>>
>> **Temas:**
>> 13. **O Arsenal do Ofício:** Setup, Higiene, e a **Qualidade Seleta** das ferramentas (tinta/agulha).
>> 14. **O Ritual da Rotina:** Timelapse do desenho ou do estúdio (o silêncio, a música, o foco).
>> 15. **Humanização Controlada:** Marcos de vida (Noivado, Família) para quebrar a persona sombria e reforçar a **base estável** do artista.
>>
>> **CTA:** Pergunte-me algo (Caixa de perguntas) / Qual a sua trilha sonora para o foco?
>
>
---