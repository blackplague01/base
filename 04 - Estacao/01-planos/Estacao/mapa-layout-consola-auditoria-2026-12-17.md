# Mapa do Layout da Consola (`:5173`) — Levantamento, Auditoria e Plano de Melhorias (M15)

> **Data:** 2026-12-17  
> **Escopo auditado:** `C:\Users\marcu\Raven\04 - Estacao\consola\src\` e `dist\assets\` (`http://127.0.0.1:5173/`)  
> **Natureza:** Levantamento arquitetural e estudo de melhorias visuais/estruturais (sem alteração de código de produção).  
> **Referências:** [App.tsx](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/App.tsx) · [main.tsx](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/main.tsx) · [index.css](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/index.css) · [tema.ts](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/lib/tema.ts)

---

## 1. Visão Geral & Métricas Medidas em Disco

- **Código-fonte (`consola/src/`):** **130 ficheiros**, **1.879.636 bytes** totais.
- **Folha de estilos principal (`index.css`):** **16.514 linhas** (**289.364 bytes**), das quais **5.689 linhas são em branco (34%)**, definindo **950 classes CSS** e **17 blocos `@media`** (breakpoints principais em `980px`, `860px` e `580px`, além de `prefers-reduced-motion`).
- **Classes potencialmente mortas:** varredura literal sobre `.ts`/`.tsx`/`.html` de `consola/src/` encontrou **~113 classes** sem referência literal direta no código atual — com destaque para estilos da antiga agenda do Admin (`.agenda-admin*`, `.agenda-*`), já migrada para `/atendimento/#/agenda?fonte=palacio`.

### Principais ficheiros de código-fonte por tamanho

| Ficheiro | Linhas | Bytes | Papel no Layout |
| :--- | ---: | ---: | :--- |
| [index.css](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/index.css) | 16.514 | 289.364 | CSS global monolítico de todas as telas |
| [PoseStudio.tsx](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/paginas/PoseStudio.tsx) | 4.464 | 181.546 | Atelier 3D `#/studio` (acima do teto de 2.500L) |
| [CentralForja.tsx](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/paginas/CentralForja.tsx) | 2.196 | 100.267 | Central da Forja `#/forja` |
| [Admin.tsx](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/paginas/Admin.tsx) | 2.226 | 87.148 | Administração `#/admin` |
| [Arcade.tsx](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/paginas/Arcade.tsx) | 1.576 | 64.343 | Sala das Máquinas `#/arcade` |
| [VRMBusto.tsx](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/cara/avatar/VRMBusto.tsx) | 1.249 | 51.730 | Cena 3D Three.js + `@pixiv/three-vrm` |
| [AdminEvolucao.tsx](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/paginas/AdminEvolucao.tsx) | 1.242 | 49.706 | Painel de evolução da Raven |
| [hub.ts](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/canais/hub.ts) | 1.376 | 42.928 | Cliente HTTP/SSE para `:8770` |
| [studio.css](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/cara/avatar/studio.css) | 1.867 | 39.687 | CSS isolado do Pose Studio |
| [ChatPainel.tsx](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/paineis/ChatPainel.tsx) | 1.120 | 36.910 | SubBarra, Chat Markdown, Pills, IndicadorVivo, Input |
| [loja.ts](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/estado/loja.ts) | 993 | 36.790 | Store Zustand + caches por aba (`fiosPorAba`) |
| [PainelAtelierVrm.tsx](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/cara/avatar/PainelAtelierVrm.tsx) | 930 | 36.688 | Painel de edição VRM dentro do Studio |
| [App.tsx](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/App.tsx) | 890 | 31.697 | Orquestrador da tela principal `/` |
| [GaleriaSoberana.tsx](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/paginas/GaleriaSoberana.tsx) | 769 | 31.167 | Galeria `#/galeria` |
| [CabecalhoConsola.tsx](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/paineis/CabecalhoConsola.tsx) | 799 | 28.112 | Cabeçalho, seletores provider/modelo e menu `+` |
| [ConversasPainel.tsx](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/paineis/ConversasPainel.tsx) | 617 | 23.458 | `ListaConversas` + `ColunaSessao` |
| [Palacio.tsx](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/paginas/Palacio.tsx) | 449 | 18.095 | Grafo e notas `#/palacio` |
| [WidgetsBiocognitivos.tsx](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/paineis/WidgetsBiocognitivos.tsx) | 487 | 17.229 | Osciloscópio, Radar e Constelação Neural |
| [RodapeEstacao.tsx](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/paineis/RodapeEstacao.tsx) | 487 | 16.427 | Rodapé `Sistemas` + `Servidores` |

### Chunks medidos no build (`consola/dist/assets/`)

- JS inicial (`index-*.js`): **1.551.386 bytes** (~1,55 MB)
- CSS global (`index-*.css`): **191.495 bytes** (~191,5 KB)
- Chunks secundários: `vrma-*.js` (**207.037 B**), `PoseStudio-*.js` (**168.554 B**), `vision_bundle-*.js` (**154.277 B**), `Arcade-*.js` (**56.326 B**), `CentralForja-*.js` (**53.544 B**), `Admin-*.js` (**49.145 B**), `PoseStudio-*.css` (**28.111 B**), `GaleriaSoberana-*.js` (**17.314 B**), `VRMBusto-*.js` (**16.941 B**), `Palacio-*.js` (**9.900 B**).

---

## 2. Mapa de Rotas e Montagem ([main.tsx](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/main.tsx))

Portão de entrada em `<Raiz />`:
1. Verifica `/api/bloqueio/estado` (`null` → `"sem-hub"` `<SemHub />` / `"trancado"` `<Bloqueio />` / `"aberto"`).
2. Despacha por `window.location.hash`:

| Hash | Componente | Modo de Montagem | Observação |
| :--- | :--- | :--- | :--- |
| `/` (padrão) | `<App />` | Raiz | Shell completo da Consola |
| `#/admin` | `<Admin />` (lazy) | `.admin-camada` **sobre** `<App />` | Mantém `<App />` + VRM vivos por baixo |
| `#/raven` | `<RavenPagina />` | `.admin-camada` **sobre** `<App />` | Precisa do corpo montado para contagem/gestos |
| `#/galeria` | `<GaleriaSoberana />` (lazy) | `.admin-camada` **sobre** `<App />` | `<App />` permanece ativo em segundo plano |
| `#/forja` | `<CentralForja />` (lazy) | `.admin-camada` **sobre** `<App />` | `<App />` permanece ativo em segundo plano |
| `#/arcade` | `<Arcade />` (lazy) | Sobreposição sobre `<App />` | Emulador roda no relé `:7801` |
| `#/palacio` | `<Palacio />` (lazy) | Substitui `<App />` | Leitura passiva de notas e grafo |
| `#/studio` | `<PoseStudio />` (lazy) | Substitui `<App />` | Atelier 3D com `studio.css` próprio |
| `#/admin/agenda` | `<Redirecionar />` | Redirect HTTP | Encaminha para `/atendimento/#/agenda?fonte=palacio` |

*(Fora da raiz, `<Mao />` fica sempre montado para exibir avisos do Hub em qualquer rota.)*

---

## 3. Anatomia da Tela Principal (`/`)

A classe `.consola.moldura-gotica` (`100vh`, `overflow: hidden`) empilha verticalmente:

```mermaid
flowchart TB
    H["1. CABECALHO (CabecalhoConsola.tsx)<br/>RAVEN | hub online | falas | nv.X% | provider+modelo | mic, visao, wave, voz, perfil, +"]
    M["2. BARRA MOBILE (<=860px)<br/>ROSTO | DIALOGO | DUAL"]
    subgraph Corpo["3. MIOLO (.corpo — grid redimensionavel 18%-72%, padrao 44%)"]
        Esq["ESQUERDA (alterna por corpoAtivo)<br/>Avatar (VRM 3D/2D + selo + HUD + 4 botoes topo)<br/>OU ListaConversas (CONVERSAS, arquivadas, + nova)"]
        Div["Divisor 6px"]
        subgraph Dir["DIREITA (.coluna-chat — 6 sub-faixas)"]
            D1["AbasConversas (6 abas + botao ...)"]
            D2["SubBarraChat (Sentiment + confianca% + sessao|no|tokens + Sessao)"]
            D3["Palco (.palco: Chat Markdown + opcional ColunaSessao)"]
            D4["PillsAcoes (toggle acoes + links raven/palacio/arcade/admin)"]
            D5["IndicadorVivo / CartaoPergunta (condicionais) + Input (textarea + img + stop + enviar)"]
            D6["WidgetsBiocognitivos (Osciloscopio, Radar, Constelacao Neural)"]
            D1 --> D2 --> D3 --> D4 --> D5 --> D6
        end
    end
    R1["4A. RODAPE SISTEMAS (mente | corpo | medida)"]
    R2["4B. RODAPE SERVIDORES (boca | voz | PIDs hub/opencode | Reiniciar Agente | Reboot Mordomo)"]
    H --> M --> Corpo --> R1 --> R2
```

### Identidade Visual Base ([tema.ts](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/lib/tema.ts) e [index.css](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/index.css#L1-L29))
- Paleta padrão `cyber-gotico`: `--fundo: #0c0d13`, `--fundo2: #12131a`, `--fundo3: #171923`, `--borda: #23252f`, `--ouro: #c9a227`, `--ametista: #a388e6`, `--ciano: #5fd3d3`, `--esmeralda: #38ef7d`, `--carmesim: #e05252`, `--texto: #d8d8e0`, `--fraco: #6a6d7a`.
- Tipografia: títulos `--fonte-titulos: "Cinzel", Georgia, serif`, corpo `"Segoe UI", system-ui`, técnico `--fonte-mono: "JetBrains Mono", Consolas, monospace`.

---

## 4. Auditoria de Problemas e Gargalos de Layout

1. **Sobrecarga de barras verticais e compressão do chat:**
   Entre o cabeçalho, `AbasConversas`, `SubBarraChat`, `PillsAcoes`, `Input`, `WidgetsBiocognitivos` e **dois rodapés** (`Sistemas` + `Servidores`), o diálogo (`Chat`) disputa altura útil com 7–8 faixas fixas.
2. **Telemetria duplicada em 4 pontos simultâneos:**
   - **Lucidez / Afinidade / Marcos:** aparece no cabeçalho (`✦ nv.6 · 100%`) e repete-se no rodapé `Sistemas -> corpo`.
   - **Estado / Sentiment / Confiança (%):** aparece no selo do Avatar, em `SubBarraChat` (`Sentiment` + barra `confiança`) e repete-se no rodapé `Sistemas -> medida` (outra barra `%` com fontes).
3. **Disputa exclusiva `Avatar` vs `ListaConversas`:**
   Em [App.tsx](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/App.tsx#L506), a coluna esquerda é um toggle binário (`corpoAtivo ? <Avatar /> : <ListaConversas />`). Ao abrir a lista lateral de conversas, perde-se o avatar; ao deixar o avatar visível, o acesso ao histórico completo exige clicar `⋯` ou depender das 6 abas.
4. **Custo de CSS monolítico e código legado (`index.css`):**
   Um único arquivo de **289 KB / 16.514 linhas** carrega estilos de `#/admin`, `#/forja`, `#/arcade`, `#/galeria`, `#/palacio` e até classes órfãs de `.agenda-admin*` logo na abertura do chat `/`, além de `34%` de linhas vazias.
5. **Render invisível em segundo plano nas rotas sobrepostas:**
   `#/galeria`, `#/forja` e `#/arcade` deixam `<App />` montado por baixo de `.admin-camada`, mantendo polling (`4s`), Three.js/VRM e eventuais canvas de `WidgetsBiocognitivos` ativos enquanto a tela está totalmente coberta.
6. **Fragmentação de ícones e rotas escondidas:**
   `CabecalhoConsola.tsx` e `RodapeEstacao.tsx` já adotaram micro-SVGs consistentes, mas `PillsAcoes`, `Input`, `Avatar` e `barra-abas-mobile` ainda misturam emojis nativos do SO (`🐦`, `🕹️`, `🖼`, `📹`, `🟡`). Além disso, `#/forja` e `#/galeria` não aparecem na barra de links rápidos onde estão `#/raven`, `#/palacio`, `#/arcade` e `#/admin`.

---

## 5. Plano de Melhorias Recomendado (Alinhado ao M15)

| Onda | Alvo | Mudança Proposta | Risco & Prova |
| :--- | :--- | :--- | :--- |
| **Onda 1 — Respiro na tela principal** | `RodapeEstacao.tsx`, `ChatPainel.tsx` | Fundir `Sistemas` + `Servidores` num **único rodapé fino** (essencial: `hub · voz · pid · confiança`) e mover chips repetidos (`mente`, `valência/ativação`, `marcos` repetidos) para dentro da gaveta `WidgetsBiocognitivos` ou `#/admin`. Simplificar `SubBarraChat` para meta discreta (`sessão · tokens · ◫`). | **Baixo** — nenhuma remoção de funcionalidade, só consolidação. Prova: medição da altura livre de `.chat` antes/depois + uso em desktop e mobile. |
| **Onda 2 — Navegação unificada & Conversas** | `App.tsx`, `CabecalhoConsola.tsx`, `ChatPainel.tsx`, `ConversasPainel.tsx` | Tirar links de páginas (`raven`, `palácio`, `forja`, `galeria`, `arcade`, `admin`) de dentro de `PillsAcoes` e reuni-los num **seletor/rail único** da Estação (incluindo `#/forja` e `#/galeria`). Permitir abrir `ListaConversas` como gaveta lateral retrátil sem desligar `<Avatar />`. | **Baixo/Médio** — melhora usabilidade com corpo ligado. Prova: troca entre rotas e abertura de conversas sem desmontar o corpo. |
| **Onda 3 — Corte de `index.css` por página** | `index.css` + páginas lazy | Remover `.agenda-admin*` e ~113 classes mortas confirmadas; normalizar linhas em branco; mover CSS específico de `#/admin`, `#/forja`, `#/arcade`, `#/galeria` e `#/palacio` para CSS importado sob demanda em cada rota lazy. | **Baixo** — regressão visual se alguma classe compartilhada sair do global. Prova: peso de `index-*.css` em `dist/assets/` antes (`191.495 B`) vs depois e inspeção visual rota a rota. |
| **Onda 4 — Performance de rotas e acabamento visual** | `main.tsx`, `VRMBusto.tsx`, `PoseStudio.tsx`, `CentralForja.tsx` | Pausar loop 3D / `requestAnimationFrame` quando `.admin-camada` estiver cobrindo a tela (em `#/forja`, `#/galeria`, `#/arcade`). Padronizar micro-SVGs em ouro/osso nos botões de `Input`, `Avatar` e mobile; fatiar `PoseStudio.tsx` (`4.464L`) e `CentralForja.tsx` (`2.196L`) abaixo de `2.000L`. | **Médio** — testar que `#/raven` e `#/admin` preservam contagem de gestos ao vivo. Prova: `npm run build`, `npm test` e uso real no desktop e telemóvel. |
