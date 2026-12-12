# PAGINA-PULSO-PLANO — a página em pulso como instrumento da destilação

> [!quote] ==Plano (registado, ainda não executado) para dar ao método de destilação uma página viva: o pulso do Goblin visível, com a zona de desenvolvimento proximal por tema, os esquemas e as suas acomodações, e os desequilíbrios em aberto.== Lido pelas lentes de **Piaget** (esquemas, assimilação/acomodação, equilibração) e **Vygotsky** (ZPD, andaime, internalização, mediação). O plano de fases com portão continua a mandar: `EVOLUCAO-GOBLIN-FASES.md`. Este documento não o substitui — é a camada de instrumento.

---

## 1. Onde vive cada coisa hoje (verificado a 12/12)

| Sítio | O quê | Persistência |
|---|---|---|
| `goblin/*.md` (28 ficheiros) | biblioteca do professor (método, ensino, transcrições) — **o Goblin não lê em corrida** | repo |
| `api.py` `_WIDGET_NUCLEO` + `_WIDGET_BLOCOS` + `_auditor_retrato()` | o conhecimento dele em corrida (contexto por intenção + retrato vivo) | repo |
| `api.py` `_PULSO` | batidas/diff/travessia do pulso | **só memória** — reinício zera |
| Browser (`localStorage`) | lacunas, correções, frases anti-repetição, cena de teatro, conversa, som | só neste browser/dispositivo |
| `Temp\opencode\*.jsonl` (14 ficheiros) | resultados brutos dos ciclos (1000, pulso-100, probabilidade-50, aulas...) | **efémeros, fora do repo** |
| `scratch/*.py` (22 ferramentas) | ciclos, triagem, aulas, jogos, conferência | repo |
| `atendimento.db` + JSONs da pasta | estado vivo do Atendimento (não da aprendizagem) | repo/disco |

Implicação: a aprendizagem está espalhada por três sítios com persistências diferentes. A página precisa primeiro de **unir o rasto** (pulso persistido, lacunas/correções no hub, resumo de ciclos), só depois de o mostrar.

## 2. O método atual lido por Piaget e Vygotsky

| Conceito | Onde já vive | O que falta medir |
|---|---|---|
| **Esquema** (Piaget) | as 24 intenções locais de `respostaLocal` + os blocos do contexto | registo dos esquemas e mudanças |
| **Assimilação** | pergunta nova que cai num esquema existente sem tocar nele (ex.: “e o placar como está?” → placar) | contar |
| **Acomodação** | infiltrar frase, corrigir regex/ordem/género (`sugest`→`suger\|sugest`, precedência, “a #31 vencida”) | rasto: o quê, quando, porquê |
| **Equilibração** | “não consta” honesto = desequilíbrio; infiltração + reteste = reequilibração | tempo entre desequilíbrio e reequilibração |
| **ZPD** (Vygotsky) | **sozinho** = local zero-token verificado · **com andaime** = provider acerta com excerto/transcrição · **ainda não** = lacuna registada | o mapa por tema (abaixo) |
| **Andaime → fading** | excerto como fonte, transcrição embutida, errata formal, prática guiada | qual andaime foi usado e quando pode sair |
| **Internalização** | o pulso: retrato quente formado no hub; resposta de emergência só do pulso = saber que já não depende do provider | contar emergências do pulso por via |
| **MKO / mediação** | Raven (professora) e Marcus (autoridade); a página seria o **instrumento mediador** | a página |

## 3. Mapa inicial de ZPD por tema (provisório, da evidência de hoje)

| Tema (CASA) | Zona | Evidência |
|---|---|---|
| Quem é quem | **sozinho** | identidade/função locais verificadas no ciclo de 100 |
| Widget | **sozinho** | saudação/conversa/estado/som locais verificados ao vivo |
| Fluxo e placar | **sozinho** | fluxo e placar locais com números certos |
| Arranque e portas | com andaime | acerta com excerto; sem intenção local própria |
| Ponte e chamados | com andaime | acerta com excerto; local só lista abertos |
| Consola e Admin | com andaime | acerta com excerto; sem intenção local |
| Palco e matrizes | com andaime | post/campanha/story locais + camadas com excerto |
| Agenda e sessões | com andaime | contagens locais; detalhe de sessão via retrato |
| Clientes e financeiro | com andaime | fluxo local genérico; saldos via retrato |
| Segurança e verdade | com andaime | boas práticas via provider; local só a regra do não-consta |

Regra de promoção: um tema só passa a “sozinho” depois de (a) existir intenção local ou segmento do pulso que o cubra, (b) reteste zero-token correto, e (c) registo no `ENSINO.md`.

## 4. A página em pulso (especificação)

Cinco painéis, por ordem de leitura:

1. **Batimento** — nº de batidas, quando, diff por segmento, travessia (duração vs estimado, lacunas de tempo).
2. **ZPD por tema** — os 10 temas com a zona e a prova de cada marca; o próximo alvo é sempre um “com andaime” ou “ainda não”.
3. **Esquemas e acomodações** — as intenções locais e o que mudou nelas (regex, ordem, género, frase nova), com a pergunta que originou a mudança.
4. **Desequilíbrios em aberto** — “não consta”, erros de tempo e de conteúdo por resolver, com estado (aberto / reequilibrado / por recuperar). Inclui hoje: 5 tiros de probabilidade por recuperar, 28 dos 55 inconclusivos por reconferir.
5. **Internalização** — quanto responde do local vs provider e quantas emergências o pulso atendeu, por via (sem binário, falha de lançamento, timeout, cota/modelo, sem texto).

## 5. Persistência que a página precisa (antes de mostrar)

1. **Pulso em disco** — `visor/atendimento/pulso_goblin.json`: batidas, quando, diff, duração/estimado, lacuna de tempo, travessia + histórico curto (últimas ~20 batidas). Sem segredos/PII; o retrato completo não precisa de ser guardado (só o diff).
2. **Contadores de emergência do pulso** por via, incrementados em `_auditor_correr` nos cinco sítios que já chamam `_pulso_resposta_emergencia`.
3. **Lacunas e correções no hub** — `POST/GET /api/atendimento/auditor/lacunas` (cap 50, sem PII): o widget envia as que tem e passa a escrever no hub; o ciclo seguinte lê-as daqui.
4. **Resumo de ciclos** — os scripts de ciclo gravam no fim uma linha em `goblin/ciclos.json` (data, ciclo, total, ok, fronteiras, erros de tempo, lacunas infiltradas). A página lê daí.
5. **Portão visível** — o estado dos itens do §2 de `EVOLUCAO-GOBLIN-FASES.md` aparece no painel 4 (desequilíbrios) em vez de duplicar o portão.

## 6. Critérios de aceite (comportamento esperado, como provar)

- Reiniciar o hub **não** zera o batimento (batidas e último diff sobrevivem).
- Uma falha nova (pergunta ao provider ou “não gostei” no widget) aparece na página **sem eu copiar nada à mão** e entra no próximo ciclo.
- Um tema “com andaime” promovido a “sozinho” tem reteste zero-token registado.
- As emergências do pulso sobem contadores por via quando o provider falha (testar com modelo mau desligado de propósito, revertendo a seguir).
- O diff da batida é legível na página (segmento a segmento), não um JSON despejado.

## 7. Ordem segura de execução (coordenação)

A árvore de trabalho está **suja em `api.py` e `PalacioHojeCard.tsx`** (outro processo a trabalhar neles, mais o refactor do Palco por comitar). Ordem proposta quando executar:

1. Módulo novo de persistência do pulso + endpoint de lacunas — verificar o diff deles antes de tocar nos dois ficheiros sujos; preferir ficheiros novos e toque mínimo.
2. Página: secção em Sistema → Ajustes (recomendado) → ou rota própria (decisão do Marcus).
3. Secção “Pulso e página em pulso” no `DISTILACAO-CONHECIMENTO.md`.
4. Verificação: `py_compile`, build, reinício, página no Playwright (batidas a crescer, diff a mudar, lacuna nova a aparecer), `debug_goblin.py` (prompt intacto), commit do lote.
