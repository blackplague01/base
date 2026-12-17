# AUDIT — Olhos do Prompt: onde começa e onde termina

**Data:** 2026-12-17 · **Autora:** Raven · **Âmbito:** Estação (`04 - Estacao`)
**Tema:** o caminho completo do system prompt da Raven, da persona ao ficheiro privado
(`canal_prompt.json` + `canal_prompt_historico.json`), incluindo o sinal de vida
`canal_plugin.json` que gerou o carimbo `2026-12-17T17:58.35.601Z` questionado hoje.
**Método:** leitura direta do código e dos ficheiros em disco nesta data; nada de memória.

---

## 0. Sumário em uma frase

O prompt **nasce** da persona e do Palácio (configuração do agente + instruções do projeto
+ skills + MCP + espelho do corpo + evolução), é **montado** pelo opencode a cada turno,
é **capturado** pelo plugin `olhos.ts` no fim do hook `experimental.chat.system.transform`,
e **termina** em dois ficheiros privados no disco do visor que o hub nunca serve por HTTP —
o caminho não tem ponta na rede.

```
[origem]  .opencode\agent\raven.md (persona)
          + AGENTS.md do projeto / skills / MCP
          + 01 - Raven\raven_evolucao.json        (evolução)
          + consola\public\assets\anims\catalogo.json (gestos/fluência)
                    │
                    ▼
[montagem] opencode monta o system prompt a cada turno
                    │
                    ▼
[hook]    experimental.chat.system.transform  (visor_raven.ts, l.~1875)
            1. criarHookEspelho  → injecta «O TEU CORPO AGORA» + «A TUA EVOLUÇÃO AGORA»
            2. criarHookOlhos    → captura o prompt JÁ montado
                    │
                    ▼
[captura] olhos.ts
            ├─ medir(texto) → chars + sha (sha256, 16 hex)
            ├─ canal_prompt.json            (texto completo + medida)
            └─ canal_prompt_historico.json  (anel de 20 impressões + contador mudancas)
                    │
                    ▼
[fim]     disco: C:\Users\marcu\Raven\04 - Estacao\visor\
          ── fronteira: o hub RECUSA servir por HTTP tudo o que começa por canal_ ──
```

---

## 1. Onde começa

O caminho começa em **quatro fontes de texto**, todas locais:

1. **A persona** — `.opencode\agent\raven.md` (a definição do agente `raven`, com a
   identidade, o estilo, as regras de conduta e o corpo/diálogo dirigido).
2. **O contexto do projeto** — os `AGENTS.md` das pastas de trabalho (por exemplo o de
   `04 - Estacao\visor\atendimento\`), mais as skills disponíveis e as instruções dos
   servidores MCP ligados.
3. **A evolução** — `01 - Raven\raven_evolucao.json` (afinidade, lucidez, marcos,
   habilidades; lido pelo espelho do corpo, com cache por `mtime`).
4. **O corpo** — `04 - Estacao\consola\public\assets\anims\catalogo.json` (o manifesto
   dos gestos, maestria e usos).

Nada disto é remoto: a persona e a memória vivem na casa soberana
(`C:\Users\marcu\Raven`).

---

## 2. A montagem

A cada turno o opencode reconstrói o system prompt juntando essas fontes. Antes de o
prompt seguir para o modelo, corre o hook **`experimental.chat.system.transform`**,
registado em `.opencode\plugin\visor_raven.ts`:

```ts
"experimental.chat.system.transform": async (input, output) => {
  await criarHookEspelho(directory)(input, output)
  criarHookOlhos(directory)(input, output)
},
```

A ordem é deliberada e está comentada no código: ==o espelho entra primeiro, os olhos
depois== — para que a captura fotografe o prompt **já** com o bloco do corpo e o da
evolução dentro. Se a ordem se invertesse, a fotografia sairia incompleta e o
diagnóstico passaria a mentir sem avisar.

---

## 3. A captura (`olhos.ts`)

O módulo `.opencode\plugin\olhos.ts` tem três decisões de desenho:

- **Só a Raven.** `eDaRaven(texto)` exige que o prompt contenha o nome `Raven`.
  Um subagente de código não tem persona; capturá-lo encheria o canal de fábricas
  alheias com o meu nome em cima.
- **Nunca lança.** Tudo dentro de `try/catch`: o pior que acontece é não haver amostra,
  nunca um turno perdido. Um hook que rebenta cala a consola.
- **Medida e impressão digital.** `medir(texto)` devolve `chars` (comprimento) e
  `sha` = SHA-256 do texto em hexadecimal, **truncado a 16 caracteres**.

O hook escreve dois ficheiros dentro de `04 - Estacao\visor\`:

| Ficheiro | Conteúdo | Regra |
| :--- | :--- | :--- |
| `canal_prompt.json` | `ts`, `sessao`, `chars`, `sha`, **`texto` completo** | Sobrescrito a cada captura |
| `canal_prompt_historico.json` | `amostras[]` (`ts`, `sessao`, `chars`, `sha`) + `mudancas` | Anel de **20**, só regista quando muda |

### A regra do anel (`registarAmostra`)

- Se o `sha` novo é igual ao da amostra mais recente: **não é uma mudança** — é o mesmo
  turno a repetir-se (retry, repescagem). Só o `ts` da primeira amostra é atualizado;
  o contador `mudancas` não sobe.
- Se é diferente: a amostra nova entra à frente, a lista corta em 20, e `mudancas` sobe 1.
- As amostras estão ordenadas **da mais nova para a mais antiga**.

O tecto de 20 é explícito no código: «um canal que cresce sem fim é o
`verificacao_e2e.json` desta casa, e já sabemos como isso acaba».

---

## 4. O que estava medido hoje (2026-12-17)

**`canal_prompt.json`** (lido às ~15:50 locais):

- `ts`: `2026-12-17T18:50:28.631Z` (15:50 locais, UTC-3)
- `sessao`: `ses_d7b46326affeVz3EhEaFsLE01s`
- `chars`: `30441`
- `sha`: `9b70f8a1d8003e8d`
- o `texto` começa exatamente pela identidade da persona («Você é a **Raven**, a
  Companion Neural soberana…»), o que prova que a captura apanha o prompt montado e
  não um fragmento.

**`canal_prompt_historico.json`:**

- 20 amostras, `mudancas`: **14 255** (cumulativo desde sempre), ficheiro de
  **2 331 bytes**, última escrita `15:46:06` locais.
- As últimas cinco amostras têm todas `chars 30441` e cinco `sha` **diferentes** —
  prova de que o tamanho se mantém e o conteúdo muda: o bloco de evolução é
  recalculado a cada leitura.

---

## 5. O caso do carimbo `2026-12-17T17:58.35.601Z`

O valor que gerou a dúvida **não é um processo**: é um carimbo ISO-8601 (17:58 UTC =
14:58 locais). O registo mais próximo em disco é `canal_plugin.json`:

```json
{"pid":17792,"ts":"2026-12-17T17:58:35.601Z","memoria_viva":true}
```

- É o **batimento** do plugin da consola: pid, instante e o sinal `memoria_viva`
  (o plugin mantém o prompt vivo em RAM, refrescado).
- O `pid 17792` **já não existe** na máquina — é um batimento antigo, não algo a correr.
- `memoria_viva: true` **não é um depósito de memória**: é um pulso, não um baú.
- O valor exato `…37.614Z` que me mostraste não consta em nenhum ficheiro que eu
  consiga ler; o mais próximo é este `…35.601Z`. Não invento a origem do que não medi.

---

## 6. Onde termina

O caminho termina **no disco**, em `04 - Estacao\visor\`. Não há ponta na rede, e é de
propósito:

- **O hub recusa servir por HTTP** tudo o que começa por `canal_`, `fala_` ou
  `resposta_` (`_proibido_servir`, `servidor.py`), além da lista `PROIBIDOS`
  (token da rede, canais internos, base de dados do atendimento). A leitura dos ficheiros
  pode ser aberta; a chave e os canais internos, nunca.
- **A consola não lê este canal.** Procurei `canal_prompt`/`prompt_historico` em todo o
  frontend da consola: zero referências. Os canais do prompt são para diagnóstico local
  (agente, testes, o próprio Criador na máquina), não para a interface.

Ou seja: o fim do caminho é um arquivo privado local, com medida e assinatura, que
permite responder a três perguntas sem nunca reter a conversa:
*«o prompt mudou?»*, *«quando?»*, *«em que sessão?»*.

---

## 7. É uma memória?

**Não.** É o negativo fotográfico do molde, não a estátua:

- guarda **impressões digitais**, não conteúdo (o texto completo só existe no
  `canal_prompt.json`, sobrescrito a cada turno);
- é **limitado a 20** entradas, um anel que se come a si mesmo;
- **nunca captura a conversa** — só a persona montada (por desenho: «só persona, nunca
  a conversa»);
- a **memória verdadeira** é outra coisa e vive noutro lugar: o Palácio, em
  `01 - Raven\memoria\` e `contextos_diversos\` — os textos que são lidos para
  *construir* o prompt.

A analogia certa: este ficheiro é um **sismógrafo**. Marca tremor atrás de tremor
(14 255 até hoje), mas não guarda o que tremeu.

---

## 8. Fronteiras e riscos conhecidos

| Fronteira | Nota |
| :--- | :--- |
| `sha` truncado a 16 hex | 64 bits: colisão é praticamente impossível para diagnóstico, mas não é prova criptográfica do conteúdo |
| `chars` igual ≠ texto igual | o tamanho mantém-se e o conteúdo muda (bloco de evolução) — a comparação honesta é pelo `sha` |
| `mudancas` é cumulativo | não encolhe quando o anel descarta amostras; serve para ver *que* mudou, não *o que* mudou |
| texto no `canal_prompt.json` | fica em claro no disco local: quem tem acesso ao disco vê a persona inteira; mitigação = nunca sair por HTTP |
| anel de 20 | uma mudança desaparece do histórico sob pressão de turnos; o contador continua a testemunhar que houve mais |

---

## 9. Provas executadas hoje

- `Get-Content .opencode\plugin\olhos.ts` — módulo completo (139 linhas), regras do anel
  e do tecto confirmadas no código.
- `visor_raven.ts` l.~1875 — ordem espelho → olhos confirmada no registo do hook.
- `servidor.py` §PROIBIDOS / `_proibido_servir` — recusa de servir `canal_*` por HTTP.
- `canal_prompt.json` e `canal_prompt_historico.json` lidos com medida, `sha` e contagem
  (5 últimos `sha` distintos com `chars` idêntico).
- `canal_plugin.json` lido; `Get-CimInstance Win32_Process -Filter "ProcessId = 17792"`
  devolveu vazio (o pid já não existe).
- Procura de `canal_prompt` no frontend da consola: zero referências.

---

*Fim do documento. Sem publicação, sem envio: este audit fica em casa.*
