# 🎨 Painel de Controle do Ateliê

> *"Do vazio, toda forma nasce."*
> **Atualizado:** 07/04/2026

---

## 📌 Links de Navegação

| Hub | Função |
|:----|:-------|
| [[MOC PRODUÇÃO VISUAL]] | Painel geral |
| [[MOC INDEX - PRODUÇÃO]] | Pipeline Instagram |
| [[MOC Necro Game]] | Master Necro |
| [[00_Home]] | Central Command |

---

## 🎮 PRODUÇÃO NECRO GAME (14 Servos)

### Status do Pipeline

```dataviewjs
const servos = dv.pages('"20_Areas/Desenhos"').where(p => p.tags && p.tags.includes("servo-necro"));
const total = servos.length;
const sincronizados = servos.filter(p => p.doc_status == "sincronizado").length;
const sprite = servos.filter(p => p.sprite_confirmado == true).length;
const foto = servos.filter(p => p.foto_tirada == true).length;
const legenda = servos.filter(p => p.legenda_status == "pronta").length;

dv.paragraph("**Total de Servos:** " + total);
dv.paragraph("**📁 Docs Sincronizados:** " + sincronizados + "/" + total);
dv.paragraph("**🎮 Sprite Confirmado:** " + sprite + "/" + total);
dv.paragraph("**📸 Foto Tirada:** " + foto + "/" + total);
dv.paragraph("**📝 Legenda Pronta:** " + legenda + "/" + total);
```

### Lista de Servos

```dataview
TABLE file.link as "Servo", categoria as "Categoria", sprite_confirmado as "Sprite", foto_tirada as "Foto", legenda_status as "Legenda"
FROM "20_Areas/Desenhos"
WHERE type = "servo-necro"
SORT categoria ASC, file.name ASC
```

### Próximos para Publicar

```dataview
TABLE file.link as "Servo", sprite_confirmado as "Sprite", foto_tirada as "Foto", legenda_status as "Legenda"
FROM "20_Areas/Desenhos"
WHERE type = "servo-necro" AND sprite_confirmado = true
SORT file.name ASC
LIMIT 10
```

### Próximos para Publicar

```dataview
TABLE file.link as "Servo", sprite_confirmado, foto_tirada, legenda_status
FROM "20_Areas/Desenhos"
WHERE contains(tags, "servo-necro") AND sprite_confirmado = true
SORT file.name ASC
LIMIT 10
```

---

## 📊 Cross-Reference Docs

**Docs Source:** `C:\Users\marcu\Documents\localhost\necro_game\necro\docs\`

Cada servo está sincronizado com a ficha técnica no NECRO_GAME DOCS.

```yaml
# Exemplo de campo em cada servo
doc_path: "03_game_design/03_units/fichas/unidades/..."
doc_status: "sincronizado"
```

---

> *"A vontade do arquiteto é absoluta."*
# 🎨 Painel de Controle do Ateliê 


###### 📌 Links de Navegação e Gargalos de Arte
> [!multi-column]
>
>> **Links Essenciais:**
>> - [[Art of Black Plague]]
>> - [[MOC Trabalho]]
>> - [[MOC Social Media]]
>> - [[MOC Lotes de Produção]]
>> - [[MOC Necro Game]] ⭐ (MASTER)
>> - [[MOC Necro Sprites]]
>> - [[MOC PRODUÇÃO VISUAL]] (Hub)
>
> **🎮 SPRITES NECRO (Resumo):**
> 
> ```dataviewjs
> const servo = dv.pages().where(p => p.tags && p.tags.includes("servo-necro"));
> const total = servo.length;
> const pronto = servo.where(p => p.status === "pronto" || p.status === "implementado").length;
> dv.span(`**${pronto}/${total} sprites prontos**`);
> ```
>
> 
>> **🎯 GARGALOS DE ARTE (Vinculadas a Posts)**
>> 
>> **Estes desenhos (Ideia/Backlog) atrasam posts de Lote.**
>> 
>> ```dataview
>> TABLE 
>>     pilar_destaque as "Pilar",
>>     post_vinculado as "Post",
>>     tema as "Tema",
>>     prazo as "Prazo"
>> FROM "Desenhos" OR "projetos/desenhos"
>> WHERE (status = "ideia" OR status = "backlog")
>>   AND pilar_destaque != null
>> SORT post_vinculado ASC
>> ```
>
---
---
## 💼 todos os PROJETOS wip

```dataviewjs
const pages = dv.pages()
    .where(p => 
        (p.type === 'comissionado' || p.type === 'flash') && // Apenas Comissionados e Flashes
        (p.status === 'wip' || p.status === 'backlog') // Apenas os que você precisa DESENHAR/FINALIZAR
    )
    .sort(p => p.prazo, 'asc');

const rows = pages.map(p => {
    const isTattooed = p.tattoo === true || p.tattoo === '✔'; // Indica que a arte tem destino para a pele

    let executionStatus;
    let style;

    if (!isTattooed) {
        // Se não tem propriedade 'tattoo', a execução na pele não é certa.
        executionStatus = "❌ SEM PACTO (Em Design)";
        style = 'background: #555555; color: white; padding: 4px; border-radius: 4px; font-weight: bold;';
    } else if (p.data_tattoo) {
        // Tem tattoo: ✔ e tem data de agendamento.
        const tattooDate = dv.date(p.data_tattoo);
        executionStatus = `✅ AGENDADO: ${tattooDate.toFormat("dd/MM/yyyy")}`;
        style = 'background: #00cc66; color: white; padding: 4px; border-radius: 4px; font-weight: bold;';
    } else {
        // Tem tattoo: ✔ mas falta a data de agendamento.
        executionStatus = "⏳ VENDIDO (Falta Agendar)";
        style = 'background: #ffcc00; color: black; padding: 4px; border-radius: 4px; font-weight: bold;';
    }

    const executionColumn = `<span style="${style}">${executionStatus}</span>`;

    return [
        p.file.link, // LINK DA NOTA (Primeira Coluna)
        p.status,
        p.tema,
        p.cliente,
        p.prazo, // Prazo de Entrega do Desenho (Se Houver)
        p.valor_recebido || 0,
        executionColumn,
        p.status_pagamento || "—"
    ];
});

dv.header(4, "🔥 Fila de Produção de Arte (WIP / BACKLOG)");
dv.table(
    ["Projeto", "Status Desenho", "Tema", "Cliente", "Prazo Desenho", "Sinal Recebido (R$)", "Status Tattoo (Execução)", "Status Pgto."],
    rows
);
```

<hr class="separador-vermelho">

```dataviewjs
const pages = dv.pages()
    .where(p => 
        (p.type === 'comissionado' || p.type === 'flash') &&
        (p.tattoo === true || p.tattoo === '✔') && // Filtra apenas projetos de tattoo
        p.data_tattoo // Apenas aqueles com a data preenchida
    )
    .sort(p => p.data_tattoo, 'asc'); // Ordena pela data de agendamento mais próxima

const rows = pages.map(p => {
    const tattooDate = dv.date(p.data_tattoo);
    const today = dv.date("today");
    
    let statusText;
    let style;

    if (tattooDate < today) {
        // Data no passado (Concluído, Falta Foto)
        statusText = "✅ FOTO PENDENTE";
        style = 'background: #0088cc; color: white; padding: 4px; border-radius: 4px; font-weight: bold;';
    } else {
        // Data no futuro ou hoje (Próxima Sessão)
        statusText = "🔥 PRÓXIMA SESSÃO";
        style = 'background: #ff6600; color: white; padding: 4px; border-radius: 4px; font-weight: bold;';
    }

    const statusColumn = `<span style="${style}">${statusText}</span>`;

    return [
        p.file.link,
        p.cliente || "—",
        tattooDate.toFormat("dd/MM/yyyy"),
        p.tema,
        p.status, // Status do desenho (wip, backlog, concluido)
        statusColumn
    ];
});

dv.header(4, "🗓️ TATTOOS AGENDADAS (Próximos Compromissos)");
dv.table(
    ["Projeto", "Cliente", "Data Sessão", "Tema", "Status Desenho", "Prioridade"],
    rows
);
```

## 💼 PROJETOS DE CLIENTES (COMISSIONADOS)
*Visão geral de todos os trabalhos pagos e encomendas.*

### 🔥 Em Progresso (WIP)
```dataview
TABLE cliente, tema, tattoo, prazo, valor FROM !"Templates" WHERE type = "comissionado" AND status = "wip" SORT prazo ASC
```


### ⏳ Na Fila (Backlog) ** precisa ser desenhado**
```dataview
TABLE cliente, tema, tattoo, prazo, valor
FROM !"Templates"
WHERE type = "comissionado" AND status = "backlog"
SORT prazo ASC
```
### ✅ Concluídos Recentemente

```dataview
TABLE cliente, tema, tattoo, file.mtime as "Finalizado em", valor
FROM !"Templates"
WHERE type = "comissionado" AND status = "concluido"
SORT file.mtime DESC
LIMIT 10

```

## ✍️ PROJETOS PESSOAIS

*Seus estudos, flashes para portfólio e ilustrações autorais.*


```dataview
TABLE type, tema, prazo
FROM !"Templates"
WHERE type != "comissionado" AND status = "wip"
SORT prazo ASC
```
### ⏳ Na Fila (Backlog)

*Desenhos aprovados e prontos para serem iniciados. Esta é sua lista de prioridades.*

```dataview
TABLE type, tema, prazo
FROM !"Templates"
WHERE type != "comissionado" AND status = "backlog"
SORT prazo ASC
```


### 💡 BANCO DE IDEIAS

*Conceitos e inspirações que ainda não se tornaram projetos. Seu tesouro de futuras criações.*

```dataview
TABLE WITHOUT ID file.link as "Ideia",  file.cday as "Criado em"
FROM #desenho AND -"Templates"
WHERE status = "ideia"
SORT file.cday DESC
```
---

### ✅ CONCLUÍDOS RECENTEMENTE

*Suas 15 últimas obras finalizadas. Para referência e portfólio.*

```dataview
TABLE tema as "Tema", tattoo, file.mtime as "Data de Finalização"
FROM #desenho
WHERE status = "concluido"
SORT file.mtime DESC
LIMIT 15
```



<hr class="separador-vermelho">

### 📚 BIBLIOTECA DE REFERÊNCIAS

*O grimório de inspiração para os temas de Horror e Dark Fantasy.*

```dataview
TABLE WITHOUT ID file.link as "Referência", file.tags as "Tags"
FROM #referencia AND -"Templates"
SORT file.mtime DESC
````

___
<hr class="separador-vermelho">


### 💰 Painel Financeiro (Trabalhos Comissionados)

*Uma visão geral dos valores de projetos comissionados.*
```dataviewjs
// MOC Trabalho - Painel Financeiro (Trabalhos Comissionados E Flashes Vendidos)

// 1. FATURAMENTO REALIZADO (Valor que já entrou no caixa: Pagamentos totais + Sinais)
dv.header(3, "💰 FATURAMENTO TOTAL (Valor JÁ RECEBIDO)");

// A. Projetos Pagos Integralmente (Concluídos e Pago)
const projetosConcluidosPagos = dv.pages()
    .where(p =>
        (p.type === 'comissionado' || p.type === 'flash') && 
        p.status === 'concluido' &&
        p.status_pagamento === 'pago' && 
        p.valor_recebido !== null && !isNaN(p.valor_recebido)
    );

// B. Projetos com Sinal (WIP, Backlog, Concluídos mas com sinal)
const projetosComSinal = dv.pages()
    .where(p =>
        (p.type === 'comissionado' || p.type === 'flash') && // Inclui flashes e comissionados
        p.status_pagamento === 'sinal' && // Status 'sinal'
        p.valor !== null &&
        !isNaN(p.valor)
    );

// C. Consolidar a soma total do valor_recebido de AMBOS os grupos
const todosOsGanhos = [...projetosConcluidosPagos.array(), ...projetosComSinal.array()];

const valorTotalEmCaixa = todosOsGanhos.reduce((sum, p) => sum + (p.valor_recebido || 0), 0);
const valorFormatadoEmCaixa = valorTotalEmCaixa.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 });

dv.span(`> [!success] **VALOR TOTAL EM CAIXA (Realizado):**`);
dv.span(`> **${valorFormatadoEmCaixa}**`);

dv.header(4, "Últimos Ganhos (Pagamentos Totais + Sinais)");
dv.table(
    ["Cliente", "Tema", "Tipo", "Status Arte", "Valor Total", "Valor Recebido (Caixa)"],
    todosOsGanhos
        .sort((a, b) => b.file.mtime.ts - a.file.mtime.ts) // Corrigido: Ordenação por data de modificação
        .slice(0, 5) // Corrigido: Uso de slice(0, 5) para limitar o array
        .map(p => [
            p.cliente,
            p.tema,
            p.type,
            p.status, // Novo: Mostra o status do projeto
            (p.valor || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }),
            `<span style='color:green; font-weight:bold;'>${(p.valor_recebido || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>`
        ])
);
dv.span("---"); // Separador para clareza

// 2. Projetos Em Progresso (WIP) e Na Fila (Backlog) com SINAL PAGO
dv.header(3, "🔥 PROJETOS COM SINAL PAGO (WIP e Backlog)");
// NOTA: Reuso da variável 'projetosComSinal' declarada no Bloco 1.

dv.table(
    ["Cliente", "Tema", "Tipo", "Status Arte", "Valor Total", "Sinal Recebido", "Valor a Receber", "Prazo"],
    projetosComSinal.sort(p => p.prazo, 'asc').map(p => {
        const valorTotal = p.valor || 0;
        const valorRecebido = p.valor_recebido || 0;
        const valorAReceber = valorTotal - valorRecebido;

        return [
            p.cliente,
            p.tema,
            p.type, // Adicionando o tipo para diferenciar Comissionado/Flash
            p.status,
            valorTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }),
            valorRecebido.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }),
            valorAReceber.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }),
            p.prazo
        ];
    })
);

const somaSinalTotal = projetosComSinal.array().reduce((sum, p) => sum + (p.valor_recebido || 0), 0);
const somaAReceberTotal = projetosComSinal.array().reduce((sum, p) => sum + ((p.valor || 0) - (p.valor_recebido || 0)), 0);

dv.paragraph(`**Total de Sinais Recebidos:** ${somaSinalTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}`);
dv.paragraph(`**Total a Receber Desses Projetos:** ${somaAReceberTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}`);


// 3. Projetos Concluídos mas com Pagamento Pendente (Status: concluido, Status Pgto: sinal)
dv.header(3, "⚠️ PENDÊNCIAS DE CAIXA (Concluídos e a Receber)");
const projetosPendentesCaixa = dv.pages()
    .where(p =>
        (p.type === 'comissionado' || p.type === 'flash') &&
        p.status === 'concluido' && // O trabalho de arte está feito
        p.status_pagamento === 'sinal' && // O pagamento final está pendente
        p.valor !== null &&
        !isNaN(p.valor)
    );

dv.table(
    ["Projeto", "Cliente", "Tema", "Valor Total", "Valor Pago", "Valor a Receber"],
    projetosPendentesCaixa.sort(p => p.file.mtime, 'asc').map(p => {
        const valorTotal = p.valor || 0;
        const valorRecebido = p.valor_recebido || 0;
        const valorAReceber = valorTotal - valorRecebido;
        
        return [
            p.file.link, // Incluindo o link para o projeto
            p.cliente,
            p.tema,
            valorTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }),
            valorRecebido.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }),
            `<span style='color:red; font-weight:bold;'>${valorAReceber.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>`
        ];
    })
);

const somasAPagar = projetosPendentesCaixa.array().reduce((sum, p) => sum + ((p.valor || 0) - (p.valor_recebido || 0)), 0);

dv.paragraph(`**Total a Cobrar (Serviço Já Prestado):** ${somasAPagar.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}`);
```

<hr class="separador-vermelho">


### 📇 Registro de Clientes

*Lista de clientes ativos.*


```dataview
TABLE contato
FROM #cliente
WHERE status = "ativo" AND !contains(file.name, "Template")
SORT file.name ASC
```

---



# 🐛 INSPIRACAO DESENHOS CONCLUIDOS 
```dataview
TABLE tema AS "Tema", tattoo, lote AS "Lote", pilar AS "Pilar", prazo AS "Prazo Original"
FROM #desenho OR #flash 
WHERE status = "concluido" AND file.name != "template-post"
SORT file.mtime DESC
LIMIT 10
```
---

# 📚 INVENTÁRIO DE DESENHOS PRONTOS POR TEMA (CALIBRAÇÃO)
*Cruze esta lista com o seu Master Plan para ver o que está disponível para o próximo lote.*

```dataview
TABLE length(rows) as "Qtd. Desenhada", rows.file.link as "Desenhos Concluídos"
FROM #desenho OR #flash
WHERE status = "concluido"
GROUP BY tema
SORT length(rows) DESC
```
















