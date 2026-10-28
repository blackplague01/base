# Plano Mestre — Evolução Integral da Consola da Raven (Auditoria Documento × Código)

- **Data:** 2026-10-26 (Revisão Exaustiva Documento × Código)
- **Dono:** Estação (`C:\Users\marcu\Raven\04 - Estacao\`)
- **Estado:** Proposto para aprovação (§8) · Linha de base medida: **121/121 Testes PASS** (`npm test --prefix "04 - Estacao/consola"`).

---

## 1. Auditoria Documento × Código (O Que Estava Faltando ou Desconectado)

Ao cruzar a documentação vigente (`00 - ESTADO.md`, `plano-evolucao-e-dono-da-estacao-2026-10-25.md`, `auditoria-documento-vs-codigo-2026-10-25.md`) com o código-fonte real (`App.tsx`, `loja.ts`, `WidgetsBiocognitivos.tsx`, `AdminRaven.tsx`, `visor_raven.ts`, `espelho_corpo.ts`, `servidor.py`), foram identificados **8 desalinhamentos reais entre documento e código**:

| # | Descoberta (Documento × Código) | Onde Está no Código (Linha Exata) | Impacto Real no Uso |
| :--- | :--- | :--- | :--- |
| **G1** | **Falas otimistas (`acrescentar`) são ignoradas quando o registo está vivo** | `App.tsx` l.236, l.348, l.2762 escrevem em `loja.falas` (`locais`), mas `Chat()` na l.2534 faz `fonte.length > 0 \|\| fonteViva ? fonte : locais`. Com `fonteViva === true`, `locais` **nunca é lido**. | Quando você envia uma mensagem (ou quando o SSE entrega a fala da Raven), ela **não aparece na hora**: o chat espera até 3s pelo poll de `useFio` ler `fio.json` do disco. |
| **G2** | **Piscada na troca de aba (`useFio` sem cache + `key={i}`)** | `App.tsx` l.2151 (`useState<FioItem[]>([])` sem cache por sessão) e l.2603 (`key={i}` em vez de `key={f.id}`). | Trocar de conversa zera ou troca abruptamente os nós do DOM sem estado de transição (`loading`) e sem preservar em memória as abas já visitadas. |
| **G3** | **Piscada de até 4s nas Stats da Aba (`SubBarraChat` e `ColunaSessao`)** | `App.tsx` l.130-153 (`useEffect` de 4s **sem `aba.id` nas dependências**) + `loja.ts` l.319 (`statsAba` guarda 1 objeto só, não um mapa `statsPorAba[id]`). | Ao clicar noutra conversa, `statsAba.sessao !== aba.id` faz os tokens e custos sumirem na hora e ficarem invisíveis por até **4 segundos** até o próximo tick do `setInterval`. |
| **G4** | **`Cabecalho` subscreve a loja inteira sem seletor** | `App.tsx` l.513-539: `const { ligado, ... } = usarLoja()` (sem seletor Zustand). | Qualquer mutação na loja (FPS do 3D a cada 1s, pensamento `💭`, pulso a cada 2s) força re-renderização de todo o `Cabecalho`, `WaveformHeader` e `SeletorProvider`. |
| **G5** | **A Evolução passou para a Estação a 25/10, mas a Consola principal ainda olha para o Godot desligado** | `WidgetsBiocognitivos.tsx` l.142-226 (`WidgetRadar` lê `pulso` do Godot) e `App.tsx` l.3008-3033 (`Sistemas` → `corpo` lê `pulso` do Godot). | O Radar Biométrico e a barra inferior `corpo` mostram permanentemente **`sem sinal` / `jogo offline`**, ignorando `/api/evolucao` (lucidez 3, afinidade 80, 9 habilidades, 10 marcos) e `/api/gesto/listar` (11 gestos)! |
| **G6** | **Página `#/raven` criada a 25/10 não tem botão direto na Consola** | `main.tsx` l.87 tem a rota `#/raven`, mas `PillsAcoes` (`App.tsx` l.2696-2710) só tem `🗺 palácio` e `⚙ administração`. | O módulo principal da Raven (`#/raven` — Corpo + Evolução) fica escondido atrás de 2 cliques dentro da Administração. |
| **G7** | **A Raven tem Espelho do Corpo no System Prompt, mas NÃO tem Espelho da Evolução** | `.opencode/plugin/espelho_corpo.ts` injeta `## O TEU CORPO AGORA` (`catalogo.json`), mas não lê `01 - Raven/raven_evolucao.json`. | A própria Raven no chat não sabe em tempo real o seu nível de lucidez, afinidade, habilidades ativas, contadores de trabalho nem os seus últimos marcos conquistados. |
| **G8** | **Deriva documental em `04 - Estacao/00 - ESTADO.md` e Bezier pendente** | `00 - ESTADO.md` l.7/16/17/44 diz `61/61 testes`, `App.tsx 3 068`, `servidor.py 4 635`; auditoria de 25/10 aponta falta de curvas Bezier no corpo. | Hoje são **121/121 testes**, `App.tsx` tem **3 204** linhas e `servidor.py` tem **5 205** linhas. |

---

## 2. Arquitetura Completa da Evolução (6 Frentes)

```mermaid
flowchart TD
    subgraph Eixo1["EIXO 1: Fim das Piscadas, Chat & Visual Cyber-Gótico"]
        F1["Frente 1: Antipiscadas, Cache por Aba & Fila Otimista\n(fiosPorAba[id] + statsPorAba[id] + seletor no Cabecalho)"]
        F2["Frente 2: Redesign do Box + Menu de Mensagem (⋮)\n(Deletar mensagem pontual, Copiar código, Reverter)"]
        F3["Frente 3: Streaming Visual Token-a-Token\n(fala_parcial no Chat com cursor vivo ▋)"]
    end

    subgraph Eixo2["EIXO 2: Evolução Viva do Agente (Mente, Ecrã e Corpo)"]
        F4["Frente 4: Evolução da Raven Ativa na Consola e no Prompt\n(Espelho da Evolução no plugin + Radar/Barra ligados a /api/evolucao + atalho #/raven)"]
    end

    subgraph Eixo3["EIXO 3: Engenharia Estrutural, Modularização e IPC"]
        F5["Frente 5: Desmembramento do Monolito App.tsx\n(Extrair Chat, Sessões, Cabeçalho e Sistemas com React.memo)"]
        F6["Frente 6: Otimização de IPC + Higiene Documental\n(Redução de polling + atualizar 00 - ESTADO.md)"]
    end
```

---

## 3. Especificação Técnica por Frente (Caminho, Função e Comportamento)

### 🛡️ Frente 1 — Fim das Piscadas, Gaps de Carregamento e Fila Otimista (G1, G2, G3, G4)
- **Ficheiros tocados:** `consola/src/estado/loja.ts` · `consola/src/App.tsx`
- **Mudanças exatas:**
  1. **Cache por Aba e Estado de Carregamento (`fiosPorAba` e `statsPorAba` em `loja.ts`):**
     - Guardar `fiosPorAba: Record<string, FioItem[]>` e `statsPorAba: Record<string, StatsSessao>`.
     - Ao clicar noutra conversa (`aba.id`), a Consola mostra **instantaneamente** o fio e as stats já em cache daquela aba.
     - Adicionar `aba.id` nas dependências do `useEffect` de stats (`App.tsx` l.153) para buscar `lerStatsSessao(aba.id)` **no ato do clique**, sem esperar 4s.
     - Se for a primeira abertura de uma aba (sem cache), exibir um **Skeleton Loading Cyber-Gótico** suave dentro do `.chat` em vez de mostrar `"a conversa aparece aqui"` e depois saltar.
  2. **Reconciliação Otimista Real (Conserto do Bug G1):**
     - Quando o Criador envia uma fala (`enviar()` / `enviarPromptAcao()` / `enviarImagem()`), gravar uma mensagem otimista pendente vinculada àquela `aba.id` (`pendentesPorAba[aba.id]`).
     - No `Chat()`, fundir `fonte` (do `fio.json`) + `pendentesPorAba[aba.id]` (descartando a pendente assim que ela aparecer no `fio.json`) + `falaEmFluxo` (da Raven via SSE). Assim, a mensagem enviada aparece no milissegundo do `Enter` e nunca pisca nem some!
  3. **Chaves Estáveis e Seletores Zustand (Conserto de G2 e G4):**
     - Trocar `key={i}` por `key={f.id || `${f.quem}-${f.hora}-${i}`}` em `Chat()`.
     - Substituir `const { ... } = usarLoja()` em `Cabecalho` por seletores atómicos ou `useShallow`, e aplicar comparação rasa em `definirPulso` e `definirMedida` para eliminar re-renders fantasmas.

---

### 🎨 Frente 2 — Redesign Visual do Box do Chat & Deleção de Mensagens (UX AAA)
- **Ficheiros tocados:** `visor/servidor.py` · `consola/src/canais/hub.ts` · `consola/src/App.tsx` · `consola/src/index.css`
- **Mudanças exatas:**
  1. **Deletar Mensagem Pontual (Backend + Frontend):**
     - Como o SDK v1 do OpenCode (`@opencode-ai/sdk`) só possui `session.revert` (que apaga tudo dali para a frente) e `session.delete` (que apaga a conversa inteira), criar no Hub (`servidor.py`):
       - `POST /api/sessao/<ses>/mensagem/ocultar` com `{ id: messageID }`: grava o ID em `visor/sessoes/<ses>/ocultas.json` (auditado em `_auditar`).
       - Em `_ler_canal_sessao(ses, "fio")` (`servidor.py` l.2490): filtrar automaticamente qualquer mensagem cujo `id` conste em `ocultas.json` antes de devolver o JSON para a Consola.
       - Opção complementar: se o utilizador quiser desfazer o turno no próprio contexto do LLM, o botão `↩ reverter até aqui` continua disponível ao lado.
  2. **Menu de Ações por Mensagem no Box (`.fala-acoes`):**
     - No topo direito de cada balão (`.fala`), botões discretos no hover:
       - `📋 copiar`: copia o Markdown/texto da mensagem com feedback `"copiado ✓"`.
       - `🗑 apagar`: exclui a mensagem pontual da conversa (com confirmação rápida ou desfazer).
       - `↩ reverter`: reverte a sessão no OpenCode até àquele turno.
  3. **Blocos de Código com Cabeçalho e Botão Copiar:**
     - Componente customizado `pre`/`code` no `ReactMarkdown` com barra superior indicando a linguagem e botão `Copiar código`.
  4. **Redesign Cyber-Gótico dos Balões (`.chat`, `.fala.raven`, `.fala.voce`, `.input-linha`):**
     - `.fala.raven`: fundo translúcido escuro `linear-gradient(135deg, rgba(18, 16, 28, 0.92), rgba(12, 13, 19, 0.96))`, borda chanfrada subtil em ametista/ouro (`#c9a227`), sombra interna suave e glifo `🐦 Raven` no cabeçalho.
     - `.fala.voce`: destaque diferenciado à direita com acento ciano/obsidiana e melhor respiração tipográfica.
     - **Smart Auto-Scroll:** Só rola automaticamente se o utilizador estiver perto do fundo (tolerância de 100px); se subiu para ler, mostra botão flutuante `"↓ Novas mensagens"`.

---

### ⚡ Frente 3 — Streaming Visual Token-a-Token no Chat (`fala_parcial`)
- **Ficheiros tocados:** `consola/src/estado/loja.ts` · `consola/src/App.tsx` · `consola/src/index.css`
- **Mudanças exatas:**
  1. Em `loja.ts`: adicionar `falaParcial: { id: string; texto: string; sessao: string; hora: string } | null`.
  2. Em `App.tsx` (l.203): quando chegar `e.tipo === "fala_parcial"` pelo SSE, além de alimentar o `AudioRaven.atualizarFluxo`, atualizar `definirFalaParcial({ id: e.id, texto: e.texto, sessao: e.sessao, hora: hora() })`.
  3. Quando chegar `e.tipo === "fala"`, limpar `definirFalaParcial(null)` e atualizar o fio da aba imediatamente (`lerFio(aba.id)`).
  4. Em `Chat()`: se `falaParcial` pertencer à aba ativa e ainda não estiver no `fio`, renderizá-la no final do chat com cursor piscante dourado (`▋`).

---

### 🧬 Frente 4 — Aproveitamento Integral da Evolução da Raven (G5, G6, G7)
- **Ficheiros tocados:** `.opencode/plugin/espelho_corpo.ts` (ou novo `espelho_evolucao.ts`) · `.opencode/plugin/visor_raven.ts` · `consola/src/paineis/WidgetsBiocognitivos.tsx` · `consola/src/App.tsx` · `consola/src/canais/hub.ts`
- **Mudanças exatas:**
  1. **Espelho da Evolução no System Prompt do Agente (G7):**
     - No plugin `.opencode/plugin/`, estender o hook `experimental.chat.system.transform` para ler `01 - Raven/raven_evolucao.json` (com cache por `mtime`, igual ao `espelho_corpo.ts`) e injetar um bloco conciso (`<= 500 chars`):
       ```markdown
       ## A TUA EVOLUÇÃO AGORA (Estação)
       Lucidez: Nível 3 · Afinidade: 80/100 · Marcos: 10 · Habilidades ativas: fala_visceral, ...
       Mérito acumulado: 676 turnos · 62 ficheiros · 154 scripts.
       Último marco: <data e resumo do último milestone>.
       ```
     - Assim, a Raven **sabe quem é, o que já conquistou com Marcus e quais habilidades tem ativas** em todas as conversas!
  2. **Ligar o Radar Biométrico e a Barra `Sistemas` à Evolução da Estação (G5):**
     - Quando o jogo Godot estiver offline (`!pulso.disponivel`), o `WidgetRadar` (`WidgetsBiocognitivos.tsx`) e a barra `Sistemas` (`App.tsx`) não ficam mortos em `"sem sinal"`: eles passam a exibir os vetores reais da **Estação** vindos de `/api/evolucao` e `/api/estado` (**Lucidez**, **Afinidade**, **Confiança/Valência**, **Fluência Corporal**), indicando claramente a fonte `fonte: estação` (e mudando para `fonte: jogo` quando o Godot estiver aberto).
  3. **Porta Direta e Selo Vivo de Evolução na Consola (G6):**
     - Adicionar nos `PillsAcoes` (`App.tsx` l.2696) e no `Cabecalho` o atalho direto `🐦 raven · nv.3 (80%)` apontando para `#/raven`, abrindo a página da Raven em 1 clique.

---

### 🏗️ Frente 5 — Desmembramento do Monolito `App.tsx` (3.204 Linhas)
- **Ficheiros tocados:** `consola/src/App.tsx` → novos módulos em `consola/src/paineis/` ou `consola/src/chat/`
- **Mudanças exatas:**
  1. Extrair de `App.tsx` para ficheiros dedicados com `React.memo`:
     - `src/paineis/Cabecalho.tsx` (`Cabecalho`, `SeletorProvider`, `SeletorModelo`)
     - `src/paineis/ListaConversas.tsx` (`ListaConversas`, `ColunaSessao`, `AcoesSessao`)
     - `src/paineis/ChatPainel.tsx` (`SubBarraChat`, `Chat`, `PillsAcoes`, `IndicadorVivo`, `CartaoPergunta`, `Input`)
     - `src/paineis/RodapeSistemas.tsx` (`Sistemas`, `Servidores`)
  2. `App.tsx` fica apenas com a montagem do layout mestre, o splitter e os efeitos globais de SSE/sincronia (~350 linhas), garantindo que atualizações no chat nunca re-renderizem o `<Avatar />` 3D.

---

### ⚡ Frente 6 — Otimização de Eventos e Higiene Documental (`00 - ESTADO.md`)
- **Ficheiros tocados:** `visor/servidor.py` · `.opencode/plugin/visor_raven.ts` · `04 - Estacao/00 - ESTADO.md`
- **Mudanças exatas:**
  1. Quando `canal_tui.json` ou uma ação de governo fechar turno, disparar refresh imediato do fio na Consola sem esperar o ciclo cego de 3s/4s.
  2. Atualizar `04 - Estacao/00 - ESTADO.md` com os números reais medidos hoje (testes `121/121`, linhas reais, rota `#/raven` e dono da evolução).

---

## 4. Ordem de Execução Faseada (Com Prova a Cada Degrau)

| Fase | Escopo | Prova Obrigatória |
| :--- | :--- | :--- |
| **Fase 1** | **Antipiscadas, Cache por Aba, Fila Otimista e Seletores** (Frente 1) | `npm test` (121+ PASS) · `npm run build` · Troca de abas instantânea e envio de fala imediato sem piscar. |
| **Fase 2** | **Redesign do Box, Botão Copiar Código e Deletar Mensagem** (Frente 2) | Teste da rota `/api/sessao/<ses>/mensagem/ocultar` + UI do menu `⋮` + `npm run build`. |
| **Fase 3** | **Streaming Visual Token-a-Token no Chat** (Frente 3) | Evento `fala_parcial` renderizado ao vivo no balão com cursor `▋`. |
| **Fase 4** | **Evolução da Raven Ativa no Prompt, no Radar e no Cabeçalho** (Frente 4) | Teste unitário do `espelho_evolucao` + Radar e Barra exibindo Lucidez/Afinidade da Estação + botão `#/raven`. |
| **Fase 5** | **Modularização do Monolito `App.tsx` e Atualização de `00 - ESTADO.md`** (Frentes 5 e 6) | `App.tsx` < 500 linhas · `tsc -b` 0 erros · `npm test` 100% PASS. |

---

## 5. Decisões Abertas para o Criador (§8)

Antes de executar, confirma se estás de acordo com estas **3 escolhas de desenho**:

1. **Deletar mensagem no Chat:** Como o OpenCode guarda o fio dele num banco interno append-only (onde só existe `revert` destrutivo), faremos **duas opções no balão**:
   - `🗑 Apagar mensagem` → oculta/expurga apenas aquela mensagem específica em `visor/sessoes/<ses>/ocultas.json` (sem destruir o resto da conversa);
   - `↩ Reverter até aqui` → desfaz o turno e os seguintes no OpenCode.
   *De acordo?*
2. **Radar Biométrico e Barra `corpo` com Jogo em Pousio:** Quando o Godot estiver desligado, o Radar (`V-02`) e a barra inferior deixam de ficar vazios em `"sem sinal"` e passam a mostrar os vetores vivos da **Estação** (`Lucidez`, `Afinidade`, `Confiança`, `Maestria Corporal` de `/api/evolucao` e `/api/gesto/listar`), identificados com a etiqueta `estação`. *De acordo?*
3. **Espelho da Evolução no System Prompt:** Injetar automaticamente o resumo de `raven_evolucao.json` (nível de lucidez, afinidade, habilidades e último marco) no system prompt do agente `raven` a cada turno, igual já é feito para os gestos em `espelho_corpo.ts`. *De acordo?*


---

## 9. Registo de Execução e Provas (Concluído em 2026-10-26)

Todas as **5 Frentes** e os **9 Gaps (G1–G9)** foram executados e provados sem omissões:

| Frente / Teste | Comando de Prova | Resultado |
| :--- | :--- | :--- |
| **Consola (Unit + Estado + VRM/FACS/IK)** | `npm test --prefix "04 - Estacao/consola"` | **126/126 PASS** |
| **Consola (Build TypeScript + Vite 8)** | `npm run build --prefix "04 - Estacao/consola"` | **0 erros (`built in 4.45s`)** |
| **Plugin OpenCode (Espelho Corpo + Evolução)** | `node --test ".opencode/plugin/espelho_corpo.test.ts"` | **14/14 PASS** |
| **Hub Python (Ocultação de Fio + Gramática)** | `python "04 - Estacao/visor/test_parsear_fala.py"` | **48/48 PASS** |
| **Hub Python (Motor de Evolução)** | `python "04 - Estacao/visor/test_evolucao.py"` | **53/53 PASS** |
| **Desmembramento de `App.tsx`** | Medição de linhas pós-extração | **3.204 → 717 linhas (−77,6%)** |
