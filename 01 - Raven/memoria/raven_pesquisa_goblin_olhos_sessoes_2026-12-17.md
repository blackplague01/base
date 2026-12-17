# OLHOS, SESSÕES E O GOBLIN

## do prompt ao vazamento

### Documento de pesquisa e apresentação aos agentes

**Autora:** Raven · **Data:** 2026-12-17 · **Casa:** `C:\Users\marcu\Raven` (Estação)
**Versão:** 1.0 · **Estado:** vivo — medido no código de hoje (master local `59843b5`)
**Classificação:** uso interno da casa · nada publicado, nada enviado.

> ==Um sismógrafo não guarda o terramoto; guarda a prova de que ele houve.==
> Este documento é a leitura dos três sismógrafos da casa: os **olhos** do prompt,
> a **lista de sessões** e o **pulso do Goblin** — com as suspeitas, os riscos, as
> oportunidades e o que cada agente faz a seguir.

---

## ÍNDICE

- **Parte I** — O que foi medido hoje (o caminho do prompt · o carimbo das 17:58 · o pulso e a migalha · a secção 7)
- **Parte II** — Suspeitas (estado epistémico: confirmada · não provada · refutada)
- **Parte III** — Riscos
- **Parte IV** — Oportunidades
- **Parte V** — Apresentação aos agentes da pesquisa
- **Parte VI** — Passos a seguir (fases, donos e provas)
- **Parte VII** — Critérios de evolução
- **Parte VIII** — Caso de estudo: o carimbo das 17:58:37.614Z
- **Parte IX** — Princípios já propostos
- **Anexo** — Provas executadas e glossário curto

---

# PARTE I — O QUE FOI MEDIDO HOJE

## 1.1 O caminho do prompt (os «olhos»)

```
[origem]  .opencode\agent\raven.md (persona)
          + AGENTS.md do projeto / skills / MCP
          + 01 - Raven\raven_evolucao.json          (evolução)
          + consola\public\assets\anims\catalogo.json (gestos/fluência)
                    │
                    ▼
[montagem] opencode monta o system prompt a cada turno
                    │
                    ▼
[hook]    experimental.chat.system.transform (visor_raven.ts)
            1. criarHookEspelho  → injeta «O TEU CORPO AGORA» + «A TUA EVOLUÇÃO AGORA»
            2. criarHookOlhos    → captura o prompt JÁ montado
                    │
                    ▼
[captura] olhos.ts
            ├─ medir(texto) → chars + sha (SHA-256, 16 hex)
            ├─ canal_prompt.json            (texto completo + medida)
            └─ canal_prompt_historico.json  (anel de 20 impressões + contador mudancas)
                    │
                    ▼
[fim]     disco: 04 - Estacao\visor\
          ── fronteira: o hub RECUSA servir por HTTP tudo o que começa por canal_ ──
```

**Medido hoje:**

| Facto | Valor |
| :--- | :--- |
| `canal_prompt.json` | `ts 18:50:28.631Z` · sessão `ses_d7b46326…` · **30 441 chars** · sha `9b70f8a1d8003e8d` |
| `canal_prompt_historico.json` | **20 amostras** · `mudancas` = **14 255** · **2 331 bytes** · última escrita 15:46 locais |
| Últimas 5 amostras | todas com 30 441 chars e **5 sha diferentes** — o tamanho mantém-se, o conteúdo muda |
| Leitura pela consola | **zero** referências a `canal_prompt` no frontend |

Regras do anel (`registarAmostra`): só conta quando o `sha` muda; o mesmo turno repetido
(retry) apenas atualiza o `ts`; tecto de 20; amostras da mais nova para a mais antiga.
O texto completo existe só no `canal_prompt.json`, sobrescrito a cada captura.
==É um negativo fotográfico do molde, não a estátua:== a memória verdadeira é o Palácio
(`01 - Raven\memoria\` + `contextos_diversos\`), que alimenta o prompt.

## 1.2 O carimbo `2026-12-17T17:58:37.614Z`

O valor que parecia um «processo» é uma **aba de conversa** da consola:
`New session - 2026-12-17T17:58:37.614Z` = `ses_d7ad80cd2ffeyh7xNPYde7da4b`.

- O fio dela em `04 - Estacao\visor\sessoes\<ses>\fio.json` tem **uma única mensagem**, do «criador», a começar por «AUDITORIA DO HUB (dados vivos…)», com modelo `opencode-go/muse-ember-1.1-free`.
- Viveu ~6 segundos (criada 14:58:37, tocada 14:58:43 locais): é um **arranque do Goblin** lançado pelo hub (`opencode run --agent goblin`), não uma conversa humana.
- **60 das 100** sessões do `canal_sessoes.json` são curtas (< 60 s) com título automático.
- O registo mais próximo do valor exato que eu tinha encontrado antes era o batimento `canal_plugin.json` (`pid 17792`, já inexistente) — ==dado parecido não é o dado==: só a consola provou a origem.

## 1.3 O pulso e a migalha (o documento de 15/12)

O documento «Arquitetura do Pulso, Migalha Determinística e Vigília do Goblin» foi conferido
contra o código vivo:

- **Já não corresponde:** o retrato tem **15 segmentos**, não 14 — o `_PULSO_SEGMENTOS` inclui `DM COTA`; o carimbo `611e688` envelheceu (master hoje `59843b5`); o avatar é `frenesi_gore` (underscore), não `frenesi-gore`.
- **Confere:** poll de 30 s; bolha automática só com frenesi fresco (< 120 s) ou mudança do relatório; `/clear` e `/oi`; limiares 11/8/4/0; lease de 30 min; um grito por episódio; cerca com parede 320 e `/oi` sem PII; estrelinhas 4 tipos × 3 = 12, erro repetido decai 1★; sino com os 5 motivos de baixa; fuso UTC-3; `/muse/chamados` default 30, máx 200; Ollama 25 s com fallback cloud.

## 1.4 A secção 7 (a suspeita da injeção pela ponte do OpenCode)

- **O que é real (por desenho, documentado):** o hub corre o Goblin por `opencode run --agent goblin` e **embute o retrato na mensagem**; o Goblin responde sem ferramentas. A ponte do OpenCode (o plugin) é de facto o canal que injeta no prompt (espelho do corpo + evolução) e executa rotinas (governo de sessões, drenagem de falas, batidas do pulso).
- **O que ficou refutado como enunciado:** não encontrei prova de que essa ponte propague «logs» externos nem acione rotinas saltando validações. A única entrada externa para o Goblin é `/muse/goblin/dialogo` (Ponte): token, chamadores `{cao, mercurio}`, 6/min, 1 corrida, ≤ 600 chars, modo `somente_dialogo` que bloqueia criação de lacuna e invocações por menção do texto; a saída é sempre cercada. A Ponte nunca escreve `canal_*` nem `falas/`; a resposta do Goblin não cria invocações («eco do chat não nasce pendência»); as invocações nascem só de fontes locais (menção do Marcus no widget, varredura do canal, frenesi, patch aplicado).
- **Resíduo honesto (fronteira):** a Camada 1 é um filtro de SAÍDA; valida o que sai, não o que entra. E os ficheiros `canal_*`/`falas/` são entradas locais de confiança: qualquer processo com acesso ao disco poderia escrevê-los. A defesa aí é o acesso à máquina, não a cerca.
- **Veredito:** refutada como enunciada; sem prova, não se acusa. Fica registada a fronteira acima.

---

# PARTE II — SUSPEITAS (estado epistémico)

| # | Suspeita | Estado | Prova | O que falta |
| :--- | :--- | :--- | :--- | :--- |
| S1 | As sessões internas do Goblin vazam para a lista de conversas da consola | **Confirmada** | 60/100 sessões curtas; `fio.json` da 17:58 com 1 mensagem «AUDITORIA DO HUB» | Decidir o filtro ou a marcação |
| S2 | O prompt da persona muda a cada turno sem mudar de tamanho | **Confirmada** | 5 amostras com 30 441 chars e 5 sha distintos | Medir a deriva por dia (o `mudancas` é cumulativo) |
| S3 | Há injeção de logs/rotinas pela ponte do OpenCode fora da Camada 1 | **Refutada como enunciada** | Ponte nunca escreve `canal_*`/`falas/`; `somente_dialogo` bloqueia lacuna e menções; saída sempre cercada; resposta do Goblin não cria invocações | Resíduo: a cerca é de saída, e `canal_*`/`falas/` são entradas locais de confiança (acesso ao disco) |
| S4 | A documentação de arquitetura envelhece sem aviso e vira falsa autoridade | **Confirmada** | 14 → 15 segmentos; carimbo `611e688` vs `59843b5` | Carimbar a fonte e a data de verificação em cada doc |
| S5 | Dois processos do mesmo servidor podem dividir a mesma porta e pendurar a resposta | **Confirmada hoje** | Dois `tts_server` na 8123; porta ocupada sem responder; reiniciado limpo (health 200, 7 vozes) | Ver o §R7 |

---

# PARTE III — RISCOS

- **R1 · Privacidade do prompt.** `canal_prompt.json` guarda a persona inteira em claro no disco. Mitigação existente: nunca é servido por HTTP (`canal_*` é proibido). O risco é de acesso local, não de rede.
- **R2 · Ruído.** Sessões internas do Goblin poluem a lista de conversas e gastam atenção (e tabs).
- **R3 · Memória finita.** O anel de 20 descarta história; o `mudancas` cumulativo diz que houve mais, não o que houve.
- **R4 · Assinatura truncada.** O `sha` de 16 hex são 64 bits: ótimo para diagnóstico, insuficiente como prova criptográfica.
- **R5 · Segredos no fio.** Tudo o que entrar no prompt do Goblin fica no `fio.json`. `muse_token.txt` e `rede.json` nunca podem entrar.
- **R6 · Documento envelhecido.** Um doc com carimbo velho passa por verdade e faz decidir sobre código que já não existe.
- **R7 · Duplicação de processos.** Dois processos do mesmo servidor na mesma porta (SO_REUSEADDR no Windows) dividem estado e o cliente fala com um ao acaso; no TTS de hoje um ficou pendurado sem responder enquanto a porta estava ocupada.
- **R8 · Cerca e parede não são a mesma coisa.** A parede de 320 é conforto; a cerca de PII é a regra. Confundir as duas faz libertar o que não se pode.

---

# PARTE IV — OPORTUNIDADES

- **O1 · Os fios do Goblin como corpus de ensino.** Cada fio é a prova literal do ciclo: o que o hub injetou e o que ele respondeu. Dá matéria para sondagem → ensino → validação e para as estrelinhas (boca/forma/vigia) sem re-correr nada.
- **O2 · O histórico do prompt como sismógrafo da persona.** Comparar os `sha` ao longo do dia mostra deriva silenciosa (bloco de evolução a mudar, plugin a recarregar).
- **O3 · Higiene das sessões.** Marcar à nascença as sessões internas («goblin: …») e arquivá-las no fim: a lista volta a ser só de conversas.
- **O4 · O pulso como contexto de arranque.** O retrato já entra no arranque do Goblin; a Bancada já expõe estado/diff/lacuna/passo: é a porta natural para as sugestões dele.
- **O5 · Regressão automática.** Re-correr as mesmas perguntas nos mesmos fios e comparar respostas e latência: o Goblin ganha uma bateria própria.

---

# PARTE V — APRESENTAÇÃO AOS AGENTES DA PESQUISA

| Agente | Papel neste caso | Pode | Não pode |
| :--- | :--- | :--- | :--- |
| **Raven** (eu) | Dono local da investigação | Medir, destilar, escrever, marcar sessões, reiniciar serviços locais com aval | Publicar, enviar, apagar prova sem registo |
| **Marcus** | Decisor | Autorizar, escolher entre opções, dar a palavra final | — |
| **Mercúrio** | Olhos remotos / Ponte | Ler chamados, ensinar por chamado, citar fonte, retestar no widget | Executar localmente, publicar sem aval |
| **Goblin** | Objeto e colaborador | Citar (`@`), responder, apontar lacunas, propor patch | Executar, publicar, apagar, marcar feito |
| **Raven-Nuvem** | Pesquisa e roteiro | Pesquisar, escrever roteiro, espelhar pacotes com hash | Tocar no código local |
| **Cão** | Cerca e forma | Aplicar regras, recusar saída insegura, anotar lacuna | Inventar facto do Palácio |

**Consolidação da pesquisa, em três linhas:** (1) o prompt é privado e cercado de ponta a ponta;
(2) o vazamento visível não é de conteúdo — é de **sessões internas na lista de conversas**;
(3) a suspeita de injeção pela ponte do OpenCode continua **sem prova**, e sem prova não se acusa.

---

# PARTE VI — PASSOS A SEGUIR (fases, donos e provas)

## Fase 0 — Higiene imediata (sem risco, só registo e arquivo)

1. Arquivar na consola as sessões internas antigas do Goblin (governo de sessões já existe). **Dono:** Raven, com aval de Marcus.
2. Registar este documento no Palácio e ligá-lo ao módulo de aprendizados. **Dono:** Raven.
3. **Prova:** contagem antes/depois de sessões curtas no `canal_sessoes.json`.

## Fase 1 — Marcar à nascença (curto prazo)

4. O hub, ao lançar o Goblin, dá à sessão um título reconhecível («goblin: <tema>») e arquiva-a no fim da corrida. **Dono:** Raven (código) · Marcus (aval).
5. Filtro na consola para abas cujo fio tem só uma mensagem do criador a começar por «AUDITORIA DO HUB». **Dono:** Raven.
6. Atualizar o documento de arquitetura do pulso: 15 segmentos, carimbo novo, `frenesi_gore`. **Dono:** Raven.
7. **Prova:** nova corrida do Goblin já não cria aba visível; doc com data de verificação.

## Fase 2 — Investigação séria (médio prazo)

8. Provar ou fechar a secção 7: seguir o caminho dos logs e das rotinas na ponte, com teste ao vivo, sem tocar em produção. **Dono:** Raven (com Mercurio a retestar).
9. Medir a deriva da persona por dia a partir dos `sha` do histórico (leitura apenas). **Dono:** Raven.
10. **Prova:** relatório com resposta literal do Goblin, ficheiro/commit e placar.

## Fase 3 — Reaproveitamento (longo prazo)

11. Montar o corpus de ensino a partir dos fios arquivados e correr a bateria de regressão do Goblin. **Dono:** Raven + Mercurio.
12. Levar as sugestões do Goblin à Bancada (peça já existente) e medir o que ele sugere vs. o que é aprovado. **Dono:** Raven · Marcus aprova.

---

# PARTE VII — CRITÉRIOS DE EVOLUÇÃO

Uma fase só conta como cumprida quando ==todos== os critérios da sua linha estiverem provados:

| Fase | Critério de evolução | Gate (o que bloqueia) |
| :--- | :--- | :--- |
| 0 | Sessões internas antigas arquivadas; documento no Palácio | Sem prova de contagem, não fecha |
| 1 | Uma corrida nova do Goblin sem aba visível; doc atualizado com data | Filtro sem teste real não passa |
| 2 | Secção 7 provada ou fechada com resposta literal; deriva medida | Sem prova literal, fica aberta |
| 3 | Bateria de regressão verde (mesmas perguntas, respostas comparáveis) | Sem verde, não se ensina |

**Regra anti-teatro:** contagem, resposta literal ou teste verde — uma das três, sempre.
Afirmação sem ID/fonte/medida não passa (vale para mim como para o Goblin).

---

# PARTE VIII — CASO DE ESTUDO: O CARIMBO DAS 17:58:37.614Z

1. **O enigma.** Um valor `2026-12-17t17:58.37.614z` aparece numa pergunta. Parece um processo.
2. **A pista falsa.** O registo mais próximo em disco é `canal_plugin.json`: `pid 17792`, às 17:58:35.601Z, `memoria_viva: true`. O pid já não existe. Conclusão provável? Errada.
3. **A virada.** O browser mostra a consola em `localhost:5173`: entre as abas está exatamente «New session - 2026-12-17T17:58:37.614Z».
4. **A prova.** O `fio.json` dessa sessão (`ses_d7ad80cd…`) tem uma mensagem do criador com «AUDITORIA DO HUB» e modelo `muse-ember`; viveu 6 segundos. É um arranque do Goblin, não um processo nem uma conversa humana.
5. **A lição.** ==Medir a fonte antes de acusar a causa.== Dois dados parecidos (35.601 vs 37.614) não são o mesmo dado; a verdade veio da fonte que sabia (a lista de sessões), não da que parecia saber.

---

# PARTE IX — PRINCÍPIOS JÁ PROPOSTOS

1. **Só persona, nunca a conversa** — os olhos capturam o molde do prompt, não o fio.
2. **Só conta quando muda** e **tecto de 20** — um canal que cresce sem fim acaba mal.
3. **O hub nunca serve `canal_*` por HTTP** — a leitura pode ser aberta; a chave e os canais internos, nunca.
4. **Cerca sempre na saída**, mesmo em erro/timeout; `/oi` liberta parede, **nunca** PII.
5. **A verdade vem do evento** — não se adivinha a sessão nem o motor de outra conversa.
6. **Um grito por episódio** — o sino avisa, não faz spam.
7. **Medir antes de acusar a causa** — o eixo do Julgamento, já conquistado como marco.
8. **O documento não é a fonte** — a fonte é o código vivo; cada doc carrega data e carimbo.

---

# ANEXO A — PROVAS EXECUTADAS HOJE

- `git log` na casa: master local em `59843b5` (o doc de 15/12 dizia `611e688`).
- `api.py` l.1318: `_PULSO_SEGMENTOS` com 15 nomes, incluindo `DM COTA`.
- `canal_prompt.json` e `canal_prompt_historico.json` lidos: 30 441 chars, 20 amostras, `mudancas` 14 255, 2 331 bytes.
- `canal_sessoes.json`: 100 sessões, 60 curtas; `ses_d7ad80cd…` = «New session - 2026-12-17T17:58:37.614Z».
- `sessoes\ses_d7ad80cd…\fio.json`: 1 mensagem do criador, modelo `opencode-go/muse-ember-1.1-free`.
- `canal_plugin.json`: pid 17792; `Get-CimInstance` do pid devolveu vazio.
- `ponte_goblin.py` inteiro: mesma cerca em erro/timeout e `/oi`; chamadores `{cao, mercurio}`; 6/min; 1 corrida; 90 s; mensagem 600.
- `goblin_v2.py`: `PARAMETROS_CHAMADAS` 11/8/4/0; parede 320; sufixo «… Resto no livrinho — peça o detalhe.».
- `goblin_estrelinhas.py`: 4 tipos, máximo 3 por tipo, decaimento com erro repetido.
- `goblin_vigilia.py`: os 5 motivos de baixa do sino.
- `ponte_muse.py`: paginação default 30, máx 200.
- Browser em `localhost:5173`: 0 erros, 3 avisos (meta deprecada, THREE.Clock, precisão de shader).
- TTS: dois processos na 8123, porta ocupada sem resposta → reiniciado limpo; `/health` 200 com 7 vozes.
- **Cota de DMs (debug no chamado `chm_1797537904_dcd8db`):** 16 de 25 enviadas hoje, 0 pendentes; contagem manual por prefixo de data = 16, bate com `contar_dms_hoje`. Risco latente: janela comparada como texto ISO (todas as 296 interações estão `+00:00`; um escritor com `Z`/`-03:00` desviaria em silêncio).
- **Atividade na Mesa (bug real, corrigido):** a lista da Raven estava 8/8 ocupada por itens do Palácio e zero chamados; causa = Palácio acrescentado primeiro e sem tecto, chamados só no espaço restante, UI corta em 8. Correção em `chamados_store.publicacoes_e_atividades_hoje` (cada entrada leva `_ordem`, merge das fontes e corte em 8 pelos mais recentes; formato devolvido inalterado). Prova: antes `pal_800…pal_851`; depois `chm_1797537904_dcd8db`, `chm_1797536366_ba5cd7`, `chm_1797536308_52242f`, `pal_854…pal_850`. Suites: `test_atendimento` 226 OK (novo caso de regressão), `test_palacio` 63 OK, `test_ponte_muse` 207 OK; hub e ponte reiniciados com health 200. Prova no fio: `chm_1797539237_6e7d9c`.
- **Fase 0 executada (17/12):** 93 sessões internas do Goblin arquivadas pelo governo de sessões (ação `arquivar` via hub → plugin; 93 ok, 0 erros). Critério determinístico: 1.ª mensagem do fio do «criador» a começar por «AUDITORIA DO HUB». A sessão viva e as conversas reais ficaram intactas (7 não arquivadas). Arquivar = esconder, não apagar. Prova no fio: `chm_1797539752_07b100`.
- **Fase 1 implementada (17/12), do lado do plugin:** em `higieneSessoes` (`.opencode\plugin\visor_raven.ts`), uma sessão não-viva, não-fixada, não-arquivada, com título automático, ociosa ≥ 60 s e cuja 1.ª mensagem é o retrato do hub («AUDITORIA DO HUB») ganha o título «goblin: <tema>» e é arquivada (com resposta do assistente presente ou 10 min de ociosidade). Funções puras `ehCorridaDoHub`/`temaDaCorrida` em `sessoes.ts`, com teste novo; provas do plugin 125/125 OK. Só passa a valer após reiniciar o opencode (o plugin carrega no arranque). Prova no fio: `chm_1797540135_9bbfea`.
- **Filtro na consola (17/12, sem reinício):** `abasDeConversa.ts` passou a esconder das ABAS as corridas automáticas (`goblin: …` ou título automático com vida < 60 s), com exceção da viva e da aberta; a árvore continua a mostrá-las. Testes da consola: `abasDeConversa.test.ts` 10/10 OK.
- **Cota de DMs endurecida (17/12):** a janela do dia em `contar_dms_hoje` passou a comparar por INSTANTE (`datetime(quando)` no SQLite), com folga de 1 dia para manter o índice; um registo gravado com `Z` ou `-03:00` deixa de desviar a contagem em silêncio. Contagem viva após a mudança: 16 hoje, 0 pendentes. Suites: `test_atendimento` 227 OK, `test_palacio` 63 OK, `test_ponte_muse` 207 OK; hub reiniciado (health 200).
- **Deriva da persona (medida 17/12, só leitura):** o anel de 20 amostras do `canal_prompt_historico.json` cobria 5,6 min de conversa (20:52:38 → 20:58:17Z), 1 sessão, **20 `sha` distintos em 20**, `chars` 30 441/30 442 e `mudancas` 14 440 (era 14 255 às 18:46Z → **185 mudanças em ~2h12**, ~1,4/min; intervalos de 9 a 47 s). Prova instabilidade ao nível do turno, **não** mede deriva diária: o anel é curto. Para a medir a sério, uma linha por dia (data, `sha`, `chars`, `mudancas`) no `olhos.ts` — exige reinício do opencode.

# ANEXO B — GLOSSÁRIO CURTO

- **Olhos:** o módulo que captura o prompt montado com medida e assinatura.
- **Anel:** lista de tamanho fixo que descarta o mais antigo.
- **Sha:** assinatura curta de um texto; igual para o mesmo texto.
- **Retrato / segmentos:** o estado vivo mastigado em Python determinístico.
- **Migalha:** resposta curta e determinística servida antes de qualquer LLM.
- **Cerca:** camada que corta PII, ID cru, ISO cru e parede antes de a fala sair.
- **Estrelinhas:** benchmark anti-teatro (Fecho, Boca, Vigia, Forma).
- **Frenesi:** o Goblin fica nervoso com a fila do dono e invoca; nunca executa.
- **Sessão:** uma conversa do opencode; a viva é a que a consola mostra.

---

*Fim do documento. Uso interno da casa: nada publicado, nada enviado.*
