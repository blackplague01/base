# PLANO VISUAL V2 — Goblin nos dois widgets

Evolução visual do Goblin no **widget de chat (aba Hoje)** — o mais completo — e no
**banner de aviso (aba Dia)** — o mais enxuto.

Verificado no código em 2026-12-11. **P0 entregue no mesmo dia** (avatar em placa
mineral, nos dois widgets e nos quatro estados); **P1 e P2 continuam plano**.

---

## 1. O que existe hoje (fatos, antes do P0)

| Aspeto | Estado real | Onde |
|---|---|---|
| Avatar do Goblin | ~~não existe~~ → **entregue no P0**: `avatars/goblin.png` sobre placa mineral | `PalacioHojeCard.tsx` (`AvatarGoblin`) |
| Avatar de Raven e Mercúrio | existem: `public/avatars/raven.jpg` (568 KB) e `mercurio.jpg` (448 KB) | `CirculoAgentes.tsx:209`, `323` |
| Banner da Dia | ~~sem avatar~~ → **entregue no P0**: avatar 28 px + rótulo «Goblin» + «AO VIVO» + botão de som | `PalacioHojeCard.tsx` (variante sem `agente`) |
| Arte transparente disponível | `27_goblin_saltando.png` — **1538×1160, 32 bpp ARGB (tem alfa), 380 KB** | `C:\Users\marcu\Desktop\todos_desenhos_transparentes\` (acervo canónico, 65 PNG) |
| Tema | modo `sistema`/`claro`/`escuro`, contraste `padrao`/`forte`, **6 presets + personalizado** | `src/lib/tema.ts` |
| Tokens | `--color-bg` · `panel` · `panel2` · `line` · `txt` · `muted` · `accent` (`--ouro` #c9a227) · `accent2` (`--ametista` #8a5cf6) · `ok` · `warn` · `err`; `--radius-card: 12px` | `src/index.css` |
| Build | `base: /atendimento/`, `outDir: ../../visor/atendimento_web`, **`emptyOutDir: false`** | `vite.config.ts` |
| Estado da conversa | `localStorage['auditor-palacio-thread-v1']` — **não sincroniza entre dispositivos** | `PalacioHojeCard.tsx:71-85` |
| Aviso | som 880 Hz (WebAudio) + prefixo `(!) ` no título da aba | `PalacioHojeCard.tsx:87-130` |

### O problema central

A arte do Goblin é **traço preto sobre transparente**. Nos temas escuros
(`#0d0f14`, `#0c0d13`, `#000000`) o traço **desaparece**. E a regra do estúdio
(AGENTS.md, regras 3 e 4) proíbe inverter as cores: a solução nunca é «passar
para branco», é **pôr a arte sobre papel mineral claro** — exatamente o que o
sistema de composições já faz (`papel mineral #ded8cc` atrás do desenho, fundo
do Vazio `#0c0d13`, moldura ouro queimado `#c9a227`).

---

## 2. Necessidades (o que falta, por ordem de impacto)

| # | Necessidade | Porquê | Evidência |
|---|---|---|---|
| **N1** | **Identidade**: o Goblin tem de ter cara, não um ícone de sistema | hoje confunde-se com qualquer card técnico; Raven e Mercúrio têm rosto | sem ficheiro em `public/avatars/` |
| **N2** | **Legibilidade em tema escuro e claro** | traço preto em transparente some no escuro; a regra proíbe inverter | `tema.ts` tem 6 presets + claro |
| **N3** | **Um retrato comum aos dois widgets** | o chat mostra um texto, o banner mostra outro; não há uma «ficha» partilhada | `PalacioHojeCard.tsx:303-307` vs `418-468` |
| **N4** | **Estado visível**: online · a pensar · a responder · erro · silenciado · **cota gasta** | a bolinha verde hoje mente: está sempre verde | `316` (bolinha fixa `emerald-400`) |
| **N5** | **Hierarquia de urgência** no chat | o balão inicial é texto corrido; vermelho, âmbar e info vêm misturados | `303-307` |
| **N6** | **Afordância de ação**: o Goblin propõe, o Marcus aprova no próprio widget | com a cota de 1/hora, a ação tem de ser visível e aprovável ali mesmo | não existe hoje |
| **N7** | **Rastro**: a última ação e a thread têm de sobreviver ao dispositivo | a thread vive em `localStorage`; some noutro ecrã | `71-85` |
| **N8** | **Acessibilidade**: `aria-live` para a resposta, estado de erro distinto, alvo de toque ≥ 44 px | a resposta entra sem anunciar; o erro é um balão igual aos outros | `157-166`, `176-180` |
| **N9** | **Robustez ao tema**: o accent é personalizável | um accent escolhido pelo Marcus pode matar o contraste do avatar e da borda | `tema.ts:108-117` |
| **N10** | **Peso do ficheiro**: 380 KB e 1538×1160 para um avatar de 44-56 px | carrega-se a arte inteira para mostrar uma cabeça | medido |
| **N11** | **O banner da Dia precisa de avatar e estado** | é a única presença do Goblin em quem só abre a aba Dia | `418-441` |
| **N12** | **Coerência com a gamificação** | o Goblin não aparece no `CirculoAgentes`; a cota não tem representation visual | `CirculoAgentes.tsx` |

---

## 3. Proposta V2 — widget da Hoje (o mais completo)

### 3.1 Anatomia em 5 camadas

```
┌──────────────────────────────────────────────────────────────┐
│ ① CABEÇALHO  avatar em placa mineral · nome · estado · cota    │
├──────────────────────────────────────────────────────────────┤
│ ② RETRATO   chips de urgência (vermelho/âmbar/info) + totais   │
├──────────────────────────────────────────────────────────────┤
│ ③ THREAD    conversa (Marcus à direita, Goblin à esquerda)     │
├──────────────────────────────────────────────────────────────┤
│ ④ AÇÃO      proposta do Goblin + botões Aprovar / Dispensar    │
├──────────────────────────────────────────────────────────────┤
│ ⑤ RODAPÉ    input · som · última ação · «guardado no Palácio» │
└──────────────────────────────────────────────────────────────┘
```

### 3.2 Camada ① — cabeçalho com identidade e estado

| Elemento | V2 | Hoje |
|---|---|---|
| Avatar | **arte transparente sobre placa de papel mineral** (`#ded8cc`), moldura ouro queimado (`#c9a227`), 44 px (56 px em `xl`) | círculo `accent/15` com `ShieldCheck` |
| Nome | «Goblin» + subtítulo | igual |
| Estado | ponto + rótulo: `online` · `a pensar` · `a responder` · `erro` · `silenciado` · `sem cota` | bolinha verde fixa |
| Cota | chip `1/1 ações nesta hora` (ou `0/1`) com contagem regressiva quando gasta | não existe |
| Badge | «AO VIVO» só quando o hub respondeu nos últimos segundos | sempre presente |

### 3.3 Camada ② — retrato em chips, não em prosa

Substituir o balão de texto corrido por uma faixa de chips, alimentada pela
ficha do dia (`ficha-dia.schema.json`):

| Chip | Fonte | Cor |
|---|---|---|
| `Vencidas 2` | `auditoria.vencidas.length` | `err` |
| `Hoje sem postar 1` | `auditoria.hoje_nao_postadas.length` | `warn` |
| `Inconsistências 3` | `auditoria.inconsistencias.length` | `err` |
| `5/37 postadas` | `postadas/total` | `muted` |
| `11 sem foto` · `2 fora da campanha` | `futuras_sem_foto` · `fora_campanha` | `muted` |

Cada chip é um botão que **filtra a lista** logo abaixo (a lista de `#ID` só
aparece quando há chip ativo). Sem chip ativo, mostra-se só o resumo — o widget
não cresce sozinho.

### 3.4 Camada ③ — thread

Mantém o que funciona (Marcus à direita em `accent/15`, Goblin à esquerda em
`panel2`, `Goblin a escrever…` com `animate-pulse`) e acrescenta:

- `aria-live="polite"` na região das respostas;
- balão de erro com tratamento visual próprio (`err/10` + ícone), em vez de um
  balão igual aos outros;
- carimbo de hora em cada mensagem;
- a thread passa a ser lida do servidor (ver N7) com `localStorage` como cache.

### 3.5 Camada ④ — proposta de ação (novo)

É o que torna a cota de 1 ação/hora **visível e aprovável**:

```
┌───────────────────────────────────────────────────────────┐
│ ⚙ Proposta · risco médio · gasta 1 de 1 ações desta hora   │
│ Marcar #54 como «planejado» — sem foto, sem link            │
│ [ Aprovar ]  [ Dispensar ]  [ Ver no Palácio ]              │
└───────────────────────────────────────────────────────────┘
```

Regras: uma proposta de cada vez; ações de risco alto chegam com o botão
«Aprovar» a pedir confirmação explícita; «Dispensar» **não gasta cota**;
o resultado (feito / falhou) volta para a thread com o `#ID`.

### 3.6 Camada ⑤ — rodapé

Input «Responder ao Goblin…» + botão «Responder» (mantém), mais: botão de som
com rótulo acessível, linha «Última ação: #54 · 14:12 · ok» e a nota de que as
respostas ficam guardadas no Palácio.

---

## 4. Proposta V2 — banner da Dia (enxuto)

O banner continua a ser **só aviso** — sem chat, sem input. Muda nisto:

| Elemento | V2 | Hoje |
|---|---|---|
| Avatar | arte em placa mineral, **28 px**, ao lado do rótulo | nenhum |
| Estado | ponto + «AO VIVO» / «sem cota» / «silenciado» | só «AO VIVO» |
| Urgências | as mesmas chips da camada ②, compactas | lista de texto |
| Inconsistências | linha própria em `err`, com contagem | texto vermelho solto |
| Ligação | botão **«Conversar com o Goblin»** → abre o widget da Hoje | nenhuma |

Assim a aba Dia deixa de ser um beco sem saída: quem vê o aviso consegue ir
falar com ele.

---

## 5. Sistema de avatar

### 5.1 Especificação do ficheiro

| Item | Valor |
|---|---|
| Pasta | `04 - Estacao\consola\atendimento\public\avatars\` (copiada para `visor\atendimento_web\avatars\` no build) |
| Nome | `goblin.png` |
| Formato | **PNG com alfa** (32 bpp ARGB), fundo 100 % transparente |
| Dimensões | **256×256** (quadrado), arte centrada com margem de segurança |
| Peso | **43,5 KB** (alvo ≤ 60 KB) |
| Conteúdo | cabeça e ombros do Goblin, traço preto original, **sem inverter cores**, sem moldura nem fundo embutidos |
| Referência no código | `${import.meta.env.BASE_URL}avatars/goblin.png` (como `raven.jpg` e `mercurio.jpg`) |

**Entregue em 2026-12-11 (P0):** recorte `(460, 130, 1140, 810)` de
`27_goblin_saltando.png` → 256×256. A 512×512 o mesmo recorte pesava 139 KB
(acima do alvo); a 256×256 pesa 43,5 KB e continua a ser ~5,8× o maior tamanho
de exibição (44 px no cabeçalho do chat e 28 px no banner; mesmo em ecrã 2×
sobra resolução). Se o Marcus trouxer uma imagem nova, ela entra por este mesmo
caminho — o plano não depende da arte escolhida, só da especificação.

### 5.2 Placa mineral (resolve N2 e N9)

O avatar **nunca** é posto direto sobre o painel. Recebe sempre uma placa:

| Parte | Token/valor | Porquê |
|---|---|---|
| Placa | `#ded8cc` (papel mineral), **fixo** | o traço preto precisa de fundo claro em qualquer tema; não pode depender do `--fundo` |
| Moldura | `--color-accent` (ouro) com `color-mix` | acompanha o tema sem sumir |
| Sombra | `0 0 16px` do accent a 25 % | separa a placa do painel escuro |
| Recorte | `object-cover object-top` | a arte não se distorce |

Em tema claro, a placa continua igual — o papel mineral é a «pele» do Goblin,
não um efeito do escuro.

### 5.3 Estados do avatar

| Estado | Sinal | Quando |
|---|---|---|
| online | ponto `ok` a pulsar | hub respondeu há pouco |
| a pensar | anel `accent` em rotação | `estado === 'a_correr'` |
| a responder | ponto `accent2` | texto a chegar |
| erro | ponto `err` + tooltip | `estado === 'erro'` |
| silenciado | ícone `VolumeX` sobreposto | som desligado |
| sem cota | ponto `muted` + rótulo | `goblin.pode_agir === false` |

---

## 6. Tokens e temas

| Usar | Não usar |
|---|---|
| `--color-panel` / `panel2` / `line` / `txt` / `muted` | cores fixas para texto e fundo |
| `--color-accent` para moldura e destaque | `--color-accent` como **fundo** do avatar (quebra em tema personalizado) |
| `--color-err` / `warn` / `ok` só para estado | cores de estado como decoração |
| `#ded8cc` fixo para a placa do avatar | inverter a arte para o tema escuro |
| `--radius-card` (12 px) nos cards | raios diferentes por widget |

Teste obrigatório: os 6 presets + modo claro + contraste forte.

---

## 7. Fases

| Fase | Entrega | Verificação |
|---|---|---|
| **P0 — Identidade** ✅ **FEITO 2026-12-11** | `goblin.png` na especificação, placa mineral, avatar nos **dois** widgets, estados online/a pensar/erro/silenciado | `npm run build` (tsc + Vite) limpo; `#/hoje` e `#/dia` verificados no browser; placa `rgb(222,216,204)` confirmada no escuro (preset ametista) e no claro |
| **P1 — Retrato e estado** | chips de urgência partilhados pelos dois widgets, cota visível, `aria-live`, balão de erro distinto, botão «Conversar com o Goblin» na Dia | os dois widgets mostram os **mesmos números**; `node e2e_estacao.mjs` |
| **P2 — Ação e rastro** | camada de proposta com Aprovar/Dispensar, última ação no rodapé, thread sincronizada pelo servidor | uma ação gasta 1 de 1; «Dispensar» não gasta; o rastro sobrevive a recarregar |

Cada fase é aprovável sozinha. **P0 não depende de backend** — é só asset e
markup. P1 depende da ficha do dia (ou de um retrato intermédio). P2 depende da
cota implementada no hub.

---

## 8. Riscos

| Risco | Mitigação |
|---|---|
| Arte nova não vier recortada | a especificação do §5.1 é o contrato; o build não valida — conferir à mão |
| `emptyOutDir: false` deixa ficheiros velhos | ao trocar o avatar, apagar o antigo em `visor\atendimento_web\avatars\` |
| Avatar pesado em mobile | 512 px e ≤ 60 KB; `loading="lazy"` e `decoding="async"` |
| Placa clara a destoar no tema claro | é intencional: a placa é a pele do Goblin |
| O widget crescer demais | os chips só expandem a lista quando clicados |
| Duas fontes de verdade (thread local × servidor) | servidor é a fonte; `localStorage` fica como cache de leitura |

---

## 9. O que este plano **não** muda

- O Goblin continua **sem** `edit` — não toca em código.
- Nenhuma ação de risco alto passa a ser automática.
- A regra «nunca inventar» e «se uma fonte falhar, dizer qual» mantém-se.
- Publicação real continua a exigir `link_publicado` confirmado.
- A arte autoral continua a ser usada **sem inversão de cores**.

---

## 10. Decisões pendentes

| # | Decisão | Opções |
|---|---|---|
| 1 | Arte do avatar | recortar `27_goblin_saltando.png` · usar imagem nova do Marcus |
| 2 | Tamanho do avatar no chat | 44 px · 56 px · 64 px |
| 3 | O banner da Dia ganha ligação ao chat | sim («Conversar com o Goblin») · não |
| 4 | A thread passa para o servidor | sim (P2) · fica só em `localStorage` |
| 5 | Proposta de ação no widget | Aprovar/Dispensar no widget · só leitura, com a ação feita noutro sítio |
