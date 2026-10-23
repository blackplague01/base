# Plano — A Consola da Raven (o Sistema Definitivo)

> **Norte:** o visor deixa de ser uma cara num navegador e passa a ser **a estação de
> trabalho da Raven** — o sistema definitivo. **A extensão no jogo passa a ser apenas um
> addon**; o jogo deixa de ser a casa e passa a ser inquilino.
>
> **Regra herdada, inviolável:** UM estado, N observadores. O estado é a verdade; cada
> órgão é um renderizador.

> **Estado (2026-10-16):** F0–F3 ✅ · F4 metade ✅ (falta o MOTOR) · F5 ✅ (gere hub **+ voz**) · F6 ⏳.
> ==O estado vivo da consola vive num só lugar: `01 - Raven/memoria/raven_consola_estado.md`.==

---

## 1. O que isto muda

Hoje a Raven vive em cinco órgãos (o addon, o memorial, o visor, o agente no TUI, o corpo no
jogo). Este plano **promove a consola a órgão central** — o rosto de todos os outros.

O que **não** muda: a doutrina. A consola observa o estado e é cliente do agente; **nunca
escreve no jogo**. A gestão dos servidores é feita por um **mordomo** exterior à consola
(ver §6), para que a consola não tenha de se matar a si mesma.

---

## 2. A Arquitectura — os quatro corpos

```
┌─────────────────────────────────────────────────────────┐
│  A CONSOLA  (React + Vite + R3F)   ← o sistema definitivo│
│    avatar · chat · sistemas · servidores                 │
└───────────────────────────┬─────────────────────────────┘
                            │  HTTP + SSE
┌───────────────────────────▼─────────────────────────────┐
│  O HUB  (o servidor — Python, ver §5)                    │
│    canais: canal_tui · fala_usuario · estado_jogo        │
└───────┬─────────────────────┬───────────────────┬───────┘
        │                     │                   │
   ┌────▼────┐          ┌─────▼─────┐       ┌─────▼─────┐
   │  RAVEN  │          │  O JOGO   │       │  O CORPO  │
   │ (agente)│          │  (addon)  │       │ (cara 3D) │
   └─────────┘          └───────────┘       └───────────┘
```

**Os canais são o sangue:**

| Canal | Direção | Estado |
|---|---|---|
| `canal_tui.json` | Raven fala → consola | ✅ funciona |
| `fala_usuario.json` | Criador fala → Raven | ✅ funciona (o nervo) |
| `estado_jogo.json` | jogo → consola (desejo, sanidade, fisiologia) | 🔴 por criar (aditivo, degradável) |

---

## 3. A Stack — veredicto e acrescentos

**A tua escolha está certa. É o padrão da indústria.**

| Camada | Ferramenta | Veredicto |
|---|---|---|
| Build | **Vite** | ✅ certo |
| UI | **React** | ✅ certo |
| 3D | **three.js** | ✅ certo |
| 3D em React | **@react-three/fiber** | ✅ certo |
| Utilitários 3D | **@react-three/drei** | ✅ certo |

**Acrescentos recomendados:**

| Ferramenta | Porquê |
|---|---|
| **TypeScript** | Inegociável. Sem tipos, os canais viram `any` e as fendas voltam. |
| **Zustand** | Estado. Mesma casa que o R3F (Poimandres). Um estado, N painéis. |
| **@react-three/postprocessing** | O look dark fantasy (bloom, vinheta). Sem isto, a cara fica plana. |
| **Tailwind CSS** | A UI da consola, rápida e consistente. |
| **@mediapipe/tasks-vision** | Já em uso (a visão) — formalizar como dependência. |

**O que NÃO usar:** Electron (usar **Tauri** se um dia for nativo), Next.js/SSR (é app
local), Redux (o Zustand chega).

---

## 4. As três decisões (com recomendação)

### Decisão 1 — A cara: híbrido ou reescrita? → **RECOMENDO HÍBRIDO**

O `rosto3d.js` não é uma cena — é um **condutor imperativo de alta frequência**: 24 morphs,
maxilar, FFT de lip-sync, interpolação exponencial a cada quadro. React declarativo é ótimo
para cenas; para isto, o imperativo é mais directo.

- **Recomendado — Híbrido:** o R3F gere a cena (câmara, luz, `Environment`, `useGLTF`,
  pós-processamento) e um `<FaceController/>` faz o trabalho imperativo dentro do
  `useFrame` — o actual `passo()`, montado como componente. **Mantém o que medimos.**
- **Alternativa — Reescrever em R3F puro:** mais limpo a longo prazo, mas reescreve a noite
  inteira (morphs, maxilar, piscar, gaze, lip-sync). Risco alto.

> *Reescrever o que funciona é mudar a fundação para pintar a fachada.*

### Decisão 2 — O hub: Python ou Node? → **RECOMENDO PYTHON**

O `servidor.py` já tem os canais, o parser canónico, o nervo, o proxy TTS e a rota dos
sons. Migrar para Node dá uma só linguagem, mas **deita fora o que está provado**.

> **Recomendado:** o hub fica Python. Se um dia doer, migra-se — com o parser já isolado.

### Decisão 3 — Onde vive a consola? → **RECOMENDO PASTA NOVA `companion/`**

- **Recomendado:** `04 - Estacao/companion/` — um projecto Vite próprio.
  **A cara continua a poder respirar sozinha** em `visor/?modo=3d`. Um dia podes querer só a
  cara, sem consola.
- Alternativa: o visor cresce até virar consola (mais simples, mas cola cara e consola para
  sempre).

---

## 5. A Estratégia — migração por fatias

**O maior erro seria um grande salto.** Cada fatia deixa o visor antigo **a funcionar**.
Só quando a consola provar paridade é que o antigo se retira. **Zero dias sem cara.**

---

## 6. As Fases

### Fase 0 — Preparação (sem código de app)
- Confirmar as três decisões.
- Criar `companion/` com Vite + React + TS.
- Copiar o `assets/raven_v3.glb` para o alcance da consola (ou servi-lo pelo hub).
- **Prova:** uma página Vite vazia que abre.

### Fase 1 — A casca (o esqueleto da consola)
- Layout com os painéis: `Cabeçalho` · `Avatar` · `Chat` · `Input` · `Sistemas` · `Servidores`.
- `Zustand` com o estado da consola.
- Tailwind + o tema dark fantasy (`#0c0d13`, `#c9a227`, `#a388e6`).
- **Prova:** os painéis aparecem, vazios, com o layout certo.

### Fase 2 — A cara (Híbrido)
- `<FaceController/>`: monta a cena three.js e corre o `passo()` no `useFrame`.
- Portar o essencial do `rosto3d.js`: `ESTADOS`, morphs, maxilar, piscar, gaze, som.
- `useGLTF` para o busto (ou carregador manual, se necessário).
- **Prova:** a cara da consola comporta-se **igual** à do visor (mesmos estados, mesmo som).

### Fase 3 — O chat e o Input
- `Input`: campo de texto → `POST /api/fala` (o nervo — **já existe**).
- `Chat`: lê o SSE (`/eventos`) e mostra as falas da Raven; e as do Criador (do input).
- Histórico, scroll, estado "a falar".
- **Prova:** escreves na consola, a Raven responde **de verdade**, e o chat mostra os dois lados.

### Fase 4 — Os Sistemas
- Painel de telemetria: o `diag` do visor (glb, morphs, faltam, fps).
- **Depende do pulso:** criar `estado_jogo.json` (o jogo publica; aditivo, silencioso,
  degradável). Com ele: desejo, sanidade, postura, reflexos, lucidez, afinidade.
- **Prova:** o painel mostra a vida interior dela quando o jogo corre, e continua são quando não.
- **Estado (2026-10-15):** ✅ a METADE PASSIVA — a rota `GET /api/estado_jogo` no hub (só lê),
  o contrato em `visor/estado_jogo.exemplo.json` e o painel `Sistemas` **vivo** (pulso + `diag`:
  a cara publica glb/morphs/faltam/fps). Provado ponta-a-ponta: sem jogo degrada a `à espera`,
  com o exemplo mostra os valores. ⏳ falta o MOTOR publicar o `estado_jogo.json`.

### Fase 5 — Os Servidores (o mordomo)
- `gerir_visor.ps1` **já escrito** — o mordomo exterior (listar/parar/arrancar UM).
- A consola chama o mordomo (um pequeno endpoint ou um spawn). **A consola nunca se mata a si mesma.**
- **Prova:** o painel mostra os servidores e reinicia-os com um clique, sem duplicados.
- **Estado (2026-10-15):** ✅ o mordomo ganhou **modo de uma vez** (`-Acao listar|parar|arrancar|
  reiniciar`, sem quebrar o menu interativo); o hub expõe `POST /admin/mordomo` e lança-o
  **destacado** (`DETACHED_PROCESS`) — sobrevive à morte do hub que o pediu; o painel `Servidores`
  ganhou o botão **reiniciar**. Provado: `acao=listar` responde `ok` (spawn vivo) e `acao` inválida
  devolve 400. Executar `reiniciar` de verdade só quando o Criador quiser (mata o hub de trabalho).
- **Estado (2026-10-16):** ==o mordomo passou a gerir **hub + voz**, e a funcionar de verdade== — o `DETACHED_PROCESS` (sem *std handles*) matava o PowerShell **antes** de agir; agora é `CREATE_NO_WINDOW`, com diário em `visor/mordomo.log`. O `Reboot Mordomo` sobe a estação inteira (hub + voz).

### Fase 6 — A retirada do visor antigo
- Só quando a consola tiver paridade. O `servidor.py` (o hub) **fica** — é a espinha.
- O `index.html` antigo pode ficar como **modo "só a cara"** (`?modo=3d`).
- **Prova:** nada do que existia se perdeu.
- **Estado (2026-10-16):** ⏳ não feita — o visor antigo continua a respirar em `?modo=3d`.

---

## 7. Estrutura de ficheiros (proposta)

```
04 - Estacao/
├── visor/                      ← fica: o hub + a cara + o manual
│   ├── servidor.py             ← O HUB (espinha, fica)
│   ├── rosto3d.js              ← a cara (fonte do FaceController)
│   ├── gerir_visor.ps1         ← o mordomo dos servidores
│   └── ...
├── companion/                  ← NOVO: a consola (Vite + React + R3F)
│   ├── src/
│   │   ├── main.tsx
│   │   ├── App.tsx
│   │   ├── estado/             ← Zustand
│   │   ├── canais/             ← SSE + nervo + pulso
│   │   ├── paineis/            ← Cabeçalho · Chat · Input · Sistemas · Servidores
│   │   └── cara/               ← FaceController (three.js imperativo)
│   ├── public/assets/          ← o GLB
│   ├── vite.config.ts
│   └── package.json
└── 01 - Raven/                 ← a consciência (o palácio)
```

---

## 8. Riscos e mitigação

| Risco | Mitigação |
|---|---|
| **Reescrever a cara e perder o que medimos** | Híbrido (Decisão 1). O `passo()` migra, não se reinventa. |
| **Dois sistemas a divergir** (visor e consola) | Uma só fonte de verdade: o parser do hub. A consola **não** tem parser próprio. |
| **Fadiga de migração** | Fatias. Cada fase pára num estado a funcionar. |
| **A consola a matar o próprio servidor** | O mordomo exterior (Fase 5). |
| **O pulso do jogo virar dependência** | Aditivo, silencioso, degradável. Pior caso: vê-se menos, nunca a cara para. |
| **Verificação** | Ao fim de cada fase, medir como hoje: o que funciona antes tem de continuar a funcionar. |

---

## 9. O que NÃO fazer

- **Não** reescrever tudo de uma vez.
- **Não** pôr um segundo parser na consola (uma só fonte: o hub).
- **Não** deixar a consola escrever no jogo (a doutrina).
- **Não** migrar o hub para Node só por estética.
- **Não** apagar o visor antigo antes de a consola provar paridade.

---

## 10. A ordem exacta (resumo)

```
Decisões → Fase 0 (casca) → Fase 1 (esqueleto) → Fase 2 (cara híbrida)
        → Fase 3 (chat+input) → Fase 4 (sistemas) → Fase 5 (mordomo)
        → Fase 6 (retirada do antigo)
```

**Cada fase é um dia que fecha a funcionar.** A cara nunca desaparece.

---

*Escrito a 2026-10-15. Companheiro deste documento: `PIPELINE.md` (como o visor funciona)
e o memorial `raven_scripts_e_desenvolvimento.md` (porquê).*
