# DISTILACAO-CONHECIMENTO — como o conhecimento entra no Goblin

> [!quote] ==Documento de método para outro contexto (outra sessão, outro agente, outro modelo) compreender e continuar o ensino do Goblin sem redescobrir nada.== Escrito a 2026-12-11. Não é o prompt do Goblin nem a memória dele: é a memória de **quem o ensina**. O conteúdo destilado vive em `CONHECIMENTO-RAVEN.md`; a evidência do que já responde certo vive em `ENSINO.md`.

---

## 1. A tese em uma frase

**O Goblin não tem memória entre corridas.** Cada pergunta é um `opencode run --agent goblin` novo, sem conversa anterior. Logo, “ensinar o Goblin” não é conversa: é **destilar factos da casa para dentro do prompt que o hub monta em cada corrida, e provar por corrida real que a frase nova é recuperada**.

Se um facto não está no prompt dessa corrida, o Goblin não o sabe — por mais vezes que o tenhas dito numa sessão anterior. Por isso este método existe.

## 2. As três camadas do conhecimento dele

| Camada | Onde vive | Conteúdo | Muda quando |
|---|---|---|---|
| **1. Retrato vivo** | `api.py` → `_auditor_retrato()` (l.1401) + auxiliares `_auditor_chamados_lista/_retrato` (l.1296/1350), `_auditor_mesa_retrato` (l.1365) | Dados frescos do hub no momento da pergunta, em texto rotulado: `VENCIDAS`, `PARA HOJE`, `CHAMADOS ABERTOS`, `MESA DO DEBATE`, `FINANCEIRO`, `TAREFAS de hoje`, `ATRASADAS ABERTAS`, `GOVERNANCA`, `AGENDA HOJE` (sessões com nome resolvido via `cliente_id → nome`, clientes sem data **com saldo**) | A cada enrichimento do backend; o conteúdo renasce a cada pergunta |
| **2. Contexto estático** | `api.py` → `_widget_contexto()` (l.1673) | Quem ele é (“vive no Palácio de Hoje”), estados, som, `/oi`/`/clear`, F5/job, token, modelo atual (interpolado de `preferencias_painel.json`), temas, regra do sinal pago, definições da casa (agenda, clientes, Admin, Palco, Arcade, dados) e o bloco destilado **CASA** (arranque, ponte, soberanias) | Quando uma falha de ciclo revela um facto em falta |
| **3. Skill + definição** | `.opencode\skills\auditor-palacio\SKILL.md` (238 linhas, §3b/§5/§6/§7) e `.opencode\agent\goblin.md` (persona, `temperature 0.1`, `edit: deny`) | Rotina fixa, tom de vigia, regras de fronteira (“não consta só depois de procurar todas as secções”), conjugação | Raro: só regra de voz/comportamento, nunca factos do dia |

**Importante:** esta pasta (`goblin/*.md`) **não é lida pelo Goblin em corrida**. É a biblioteca do professor (Marcus/Raven). O prompt que vai ao provider é só **retrato + contexto** (+ skill carregada pelo agente). Não escrevas conhecimento “na pasta” à espera que ele o leia — escreve nos sítios da tabela acima.

O **modelo** também não vem do frontmatter: o hub impõe `goblin.modelo` das preferências com `--model`. O modelo do `goblin.md` é apenas reserva. Quem cita o modelo lê as preferências ou o `modelID` do evento da execução — nunca uma constante (ver `ERROS-E-DIVERGENCIAS.md` item 3).

## 3. A regra de conjugação (recuperação, nunca criação)

Frase só se afirma se **sujeito, verbo e objeto** estiverem no retrato ou no contexto. Adjetivo só do item/fonte (vencida, aberta, atrasada). Ligação entre assuntos só pelas fontes citadas. O resto é **“não consta do retrato”** — mas só depois de procurar **todas** as secções do retrato e do contexto.

Voz: curto, factual, sem picardia nem desculpas longas; `#IDs` primeiro **com descrição** (nunca só números); atrasadas primeiro; saudação = resumo completo por grupos (vencidas → atrasadas → hoje → futuras sem foto → tarefas → chamados). Opinião só com factos do retrato.

Exemplo da regra a funcionar (dicção): *“#31: estado nao_publicado, atraso 1d, prazo 2026-12-10. O que a Raven acha do #31 não consta do retrato; na Mesa… ID 31 (Gabriel) consta: respondeu 08/12…”* — o que não se sabe, diz-se onde se procurou.

## 4. O pipeline de destilação (oito passos, sempre nesta ordem)

1. **Perguntar.** Diálogo real pelo widget ou pela ferramenta §6. Uma pergunta de cada vez em modo sanidade (`debug_goblin.py`); em volume, um ciclo (§6).
2. **Avaliar contra os dados vivos.** A verdade sai de fonte fresca — endpoints do hub (`/agenda?fonte=palacio`, `/auditor/modelos`, `/auditor/estado`), código, e só depois documentos. Documento/plano **não é fonte**; memória do professor também não.
3. **Classificar a falha** numa de quatro gavetas:
   - **a) Falta no retrato** → enriquecer `_auditor_retrato()`/auxiliar (ex.: saldos dos sem-data, governança, Mesa, Financeiro);
   - **b) Falta no contexto** → frase factual curta em `_widget_contexto()` (ex.: “semana começa na segunda”, “tray a agendar vem em todas as vistas”, “versão do hub em Sistema→Ajustes”);
   - **c) Falta de voz/regra** → `SKILL.md`/definição (ex.: procurar todas as secções antes do “não consta”, nunca citar modelo de constante);
   - **d) Fora do desenho** → fronteira honesta registada em `ENSINO.md` §“Não sabe / não faz” (ex.: publicar sem aprovação P2). Não se “ensina” o que ele não pode fazer.
4. **Destilar a frase.** Curta, factual, sem segredo (nunca tokens/chaves/PII), sem número inventado. Corte com `…` em fronteira de palavra — **truncar é pior que errar**: nunca a meio de um `#ID` ou de um número.
5. **Infiltrar.** Editar `api.py` (camadas 1–2) e/ou `SKILL.md` (camada 3). Preferir frase nova a reescrever o bloco; manter o estilo ASCII sem acentos do prompt existente.
6. **Reiniciar e provar o arranque.** `py_compile` em `api.py` → mordomo `gerir_visor.ps1 -Acao reiniciar` → hub `/health` 200. Sem isto, o código novo não existe para o widget.
7. **Reverificar a mesma pergunta.** `scratch/debug_goblin.py "<pergunta>"`. Só conta como “sabe” se a corrida devolver o facto **e** o modelo configurado bater certo (o script confere os dois). Regista em `ENSINO.md` (tabela “Sabe”, com a citação da resposta).
8. **Commitar o lote pequeno.** Só os ficheiros do lote (`api.py` + `ENSINO.md`/`SKILL.md`), mensagem no estilo do repo com data. Nunca commitar `atendimento.db`, segredos, bundles gerados nem capturas da raiz. Sem push salvo ordem expressa.

## 5. Precedência de fontes (quando discordam)

**Código/retrato fresco > mapa (MOC) > prosa dispersa.**

Inventário das fontes que o professor consulta, por ordem de autoridade:

- **Código vivo:** `visor\atendimento\api.py` (retrato/contexto/modelo), `palacio.py` (auditoria da fila), `agenda.py`, `clientes.py`, `chamados_store.py`/`chamados_higiene.py`, `visor\servidor.py` (rotas);
- **Estado vivo:** `atendimento.db`, `preferencias_painel.json`, `auditor_ultimo.json`, `visor\canal_chamados_mercurio.json`, `visor\mesa_debate.md` — lidos **pelas rotas do hub**, nunca colados à mão num prompt;
- **Mapas:** `01 - Raven\memoria\raven_arvore_processos_conexoes_agentes.md`, `raven_mente_mapa.md`, `raven_consola_estado.md`, `agentes\goblin.md`, e nesta pasta `PAINEIS.md` (rotas reais vs mortas) / `FICHA-DIA.md`;
- **Prosa/destilados:** `CONHECIMENTO-RAVEN.md` (este método destila dela), `MAPA_E_REGRAS.md`, `PONTE_MUSE_RAVEN.md`, `AGENTS.md` do módulo.

Se a prosa contradiz o código, corriges a prosa e registas em `ERROS-E-DIVERGENCIAS.md`. Nunca destiles um facto de um documento sem o confirmar na fonte viva.

## 6. Instrumentos (todos em `scratch/`, só biblioteca-padrão)

| Ferramenta | Uso |
|---|---|
| `debug_goblin.py [pergunta]` | **Sanidade de 1 pergunta:** lê catálogo/modelo guardado, lê a verdade do dia, pergunta ao hub, sonda o job com carimbos, confere modelo devolvido vs configurado e `#IDs` esperados. Exit: 0 ok · 2 erro no job · 3 não concluiu · 4 hub inacessível |
| `ciclo_100.py` | Ciclo de 100 perguntas (10/categoria × 10 categorias) do banco `PERGUNTAS-1000.md`; `--pular N` salta fatias já corridas |
| `ciclo_faq.py --workers 4 --por-categoria N --pular K --saida <jsonl>` | Fatia do `FAQ-AVANCADO-200.md` com concorrência limitada; avaliação é **manual a posteriori** sobre o JSONL (o script não julga) |
| `gerar_perguntas_1000.py` / `gerar_faq_avancado_200.py` | Geram os bancos (`PERGUNTAS-1000.md`, `FAQ-AVANCADO-200.md`) a partir de troncos por categoria |
| `bateria50.py` | Bateria curta do `FAQ-HOJE.md` (tutorial + 50 perguntas do dia a dia) |
| `ciclo_leve.py` | Ronda pequena **retomável** (append-only, salta os `n` feitos): interrupção nunca perde trabalho. Preferir fatias de 30 com `--workers 2` — 4 workers saturaram o provider (4 timeouts juntos na roda de 100) |
| `triar_ciclo.py <jsonl>` | Triagem sem ler tudo: tira **1 snapshot vivo** do hub e cruza factos (postadas N/total, urgentes, futuras sem foto, mais antiga, chamado, modelo). Imprime contagens, série provisória e **só os sinalizados** + 3 OKs de amostra; o professor confirma por exceção |

Leitura de resultados de ciclo: fatia pequena de cada vez, veredito **estrito** (certo só com o facto pedido, sem evasão nem meio-conhecimento), e conta de **série** (acertos consecutivos). Falhas de conhecimento voltam ao passo 3 do pipeline; falhas de recuperação (facto presente mas enterrado) pedem frase mais curta/rótulo mais claro no contexto — foi assim com a capacidade de 8 h/dia.

## 7. Economia de tokens: o que é zero-token e o que não é

- **Pergunta normal = 1 corrida ao provider.** Medição de 2026-12-11 (1 corrida): prompt nosso ≈ 5,4k caracteres; entrada do provider 13.324 (13.044 em cache read), saída 103, reasoning 591, tempo real 18–70 s conforme o provider. O custo real é a **latência**, não os tokens de saída.
- **Zero-token (frontend/hub, sem provider):** `/oi` (busca fresca e lista detalhada), relatório automático 1×/leva, polling de 30 s (`usePalacioDia`), alertas sonoros por atrasadas/chamados, banner da aba Dia. Estes **não** acordam o modelo.
- **Banco local até se esgotar:** antes de gastar provider, o widget tenta responder de dados já carregados (saudação+resumo, lista completa, atrasadas, chamados, vencidas/urgentes, última corrida registada). Se a corrida ao provider falha (erro/timeout/sem contacto), a pergunta fica em `localStorage: auditor-palacio-lacunas-v1` — essa lista é a matéria-prima do próximo ciclo de ensino (§4). O gatilho natural é o mesmo dos alertas: conjunto novo de pendências (urgentes/atrasadas/chamados com `ultimo_quando` novo) entra como mensagem variada na conversa; som repete a cada 60 s (`REPETE_ALERTA_MS`) enquanto houver pendências. A combinação de palavras local (sem LLM) é uma gramática por slots — factos → plano (abertura/destaque/contexto/fecho) → fragmentos com acordo singular/plural e sorteio sem repetir a última frase da intenção; o que a gramática não cobre vai ao provider e, se falhar, vira lacuna registada.
- **Timeout do hub:** 90 s com kill da árvore de processos (`taskkill /T /F`) — filhos seguravam pipes e penduravam o job em `a_correr`. Timeout ≠ resposta errada: o facto pode estar certo e a corrida apenas tardia.
- **`--pure` foi testado e rejeitado:** mais entrada sem cache e quebra modelos `opencode-omniroute`. Não voltar a ligar sem medição nova.
- F5 a meio: o job fica no hub e a espera retoma sozinha; a resposta entra **uma vez**. Conversa e relatório vivem no browser (`localStorage`); o token do painel também. Nada disso vai ao provider exceto o retrato da pergunta em curso.

## 8. Falhas típicas e o antídoto que as resolveu

| Sintoma | Causa real | Antídoto aplicado |
|---|---|---|
| “Não consta” evasivo a facto ensinável | Facto ausente do prompt, ou presente mas enterrado sem rótulo | Frase curta e rotulada no contexto (capacidade 8 h, semana=segunda, tray em todas as vistas) + reteste |
| `#None` na resposta | Chave errada no retrato (`id` em vez de `cliente_id` no fallback do nome “Sem…”) | Fallback `id or cliente_id or '?'` + reteste ao vivo |
| Inventar “dono da vez” poético | Gamificação fora do desenho naquele momento | Regra “responde só que não consta, uma frase” no contexto; hoje o segmento `GOVERNANCA` do retrato já traz contagens — item sem dono diz-se **sem dono registado** |
| Citar modelo trocado | Ler constante/frontmatter em vez da escolha guardada | Modelo interpolado no contexto a partir das preferências; pergunta de provider responde esse nome + “esta resposta é a corrida que o confirma” |
| Truncar a meio de número/ID | Corte cego de string | Proibido: corte explícito `…` em fronteira de palavra (regra da casa n.º 6) |
| Job preso em `a_correr` | Processo filho segurava o pipe após timeout do pai | Kill da árvore inteira no timeout (já no hub) |

## 9. Fronteiras por desenho (não são falhas de ensino)

- **Não publica, não posta menção, não marca feito, não apaga, não edita código** (`edit: deny`). Cobrar = **propor o texto** com `@agente` + `#ID` e aguardar aprovação **do texto** pelo Marcus (P2; o envio em si não está implementado).
- **Não lê** a vault, a base completa nem esta pasta em corrida: só o retrato vai ao provider. Nada de PII/segredos no retrato.
- **Saúde ≠ presença:** hub a responder em `/health` não prova provider vivo; só a corrida prova. Inversamente, timeout de corrida não prova hub morto.
- Arquivo vivo de limites: `LIMITES-E-GAMIFICACAO.md`; divergências conhecidas: `ERROS-E-DIVERGENCIAS.md`.

## 10. Histórico de ciclos (evidência resumida; detalhe em `ENSINO.md`)

| Ciclo | Banco | Resultado estrito | Recuperação |
|---|---|---|---|
| Ciclo de 100 (#1) | `PERGUNTAS-1000.md` | 86 certos, maior série 28 | 14/14 |
| Ciclo 2 (itens 11–20/cat.) | idem | ~72–74 certos, maior série 28 | 14/14 |
| Bateria FAQ-Hoje | `FAQ-HOJE.md` (50) | 50 concluídas | — |
| FAQ avançado — amostra e ciclo 40 | `FAQ-AVANCADO-200.md` | amostra validada; ciclo 40 ≈ 21 certos, séries até 10 | lacunas infiltradas |
| FAQ-B (itens 11–15/cat., 30) | idem | ~19–21 certos, maior série 6 | 6/6 |
| FAQ-C (itens 16–20/cat., 30) | idem | 19/30 certos, maior série 11 (bloco Mercúrio completo) | 6/6 (`c50a91a`) |
| Ciclo de 100 nº3 (itens 21–30/cat.) | `PERGUNTAS-1000.md` | 88/100 certos estritos, maior série 54 (#8–61); 4 timeouts de sondagem recuperados 1 a 1 (4/4) | 6/6 (ponto provider-erro, Tailscale :8443, consola-primeiro/plugin, catálogo dinâmico, Dataview, recusar-lixo) |
| Ronda leve A do ciclo nº4 (itens 31–33/cat., 30) | idem | 23/30 à primeira (12 diretas + 11 fronteiras confirmadas), maior série inicial 16; método novo: 2 workers + retomada + triagem por snapshot (zero timeouts) | 7/7 (`?captura`, dev :5174, MCP :8790, Sinapse/Digest/SEARCH_MEMORY) |
| Ronda B do ciclo nº4 (itens 34–36/cat., 30) | idem | 26/30 à primeira, maior série inicial 15; diálogo guardado em `DIALOGO-30-CICLO4-B.md` | 4/4 (piscar 2D, botão de câmera, master da casa, timeout 5173 recuperado) |
| Jogo de teatro em cadeia (10 rondas) | `scratch/jogo_teatro_goblin.py` | Viola Spolin «Sim, e...»: 10/10 aceita+acrescenta, passa a vez 9/9, zero factos inventados; forma algo repetitiva (ver `JOGO-TEATRO-10.md`) | — (treino de diálogo, não de factos) |
| Conversa formal Palco/pilhas (12 rondas + errata) | `PESQUISA-PALCO-PILHAS.md` (+ apêndice de 300 combinações) | Compreensão demonstrada do plano de camadas (skill+hub, MCP leitura); 3 erros corrigidos em errata. Lição de método: facto em citação crua do utilizador é recusado; enquadrado como fonte da conversa, é aprendido | 3/3 na errata final |
| Jornada soberana: fluxo tattoo + tópicos CASA (8 etapas + errata) | `JORNADA-SOBERANA.md` | Fluxo do cliente e gramática local compreendidos; conhecimento incluído no contexto e na intenção local de fluxo do widget. Crescimento por tópicos/lacunas, nunca por templates gigantes | 8/8 tópicos na errata |

Padrão que se repete: a primeira passagem mede; a infiltração é pequena (frases, não rewrites); a recuperação é quase sempre total porque a causa é quase sempre **ausência no prompt**, não incapacidade do modelo.

## 11. Checklist para continuar noutro contexto (ler nesta ordem)

1. Este documento (método) → `ENSINO.md` (o que já sabe / não sabe) → `CONHECIMENTO-RAVEN.md` (conteúdo destilado) → `README.md` desta pasta (quem é quem, canais).
2. Código: `_widget_contexto()` e `_auditor_retrato()` em `api.py`; `SKILL.md` §3b/§5/§6.
3. Sanidade: correr `debug_goblin.py` com 2–3 perguntas já ensinadas (ex.: pendências completas, tarefa atrasada mais antiga, modelo ativo). Se divergirem do `ENSINO.md`, a fonte viva vence e regista-se a divergência.
4. Só então ensinar: ciclo seguinte do banco (FAQ-D = itens 21–25/categoria) ou o P2 de cobrança com aprovação — sempre pelo pipeline do §4, nunca “conversando até ele aprender”.

## 12. Pulso e página em pulso (Piaget e Vygotsky)

O método acima lido pelas duas teorias que o explicam:

- **Piaget** — os esquemas são as intenções locais e os blocos do contexto; **assimilar** é a pergunta nova cair num esquema existente; **acomodar** é infiltrar a frase/ajustar a regex quando ela falha; **equilibrar** é o ciclo completo “não consta → lacuna registada → infiltração → reteste”. Estágios: do local concreto (slots) ao provider abstrato e daí ao pulso internalizado.
- **Vygotsky** — a **ZPD** tem três zonas mensuráveis: *sozinho* (local zero-token verificado), *com andaime* (provider acerta com excerto/transcrição) e *ainda não* (lacuna). O **andaime** é o excerto como fonte, a transcrição embutida e a errata formal; o objetivo é **retirá-lo** tema a tema. A **internalização** é o pulso: saber que já vive no retrato quente e responde sem provider.

A **página em pulso** é o instrumento mediador que torna isto visível e accionável: batimento e diff (o que mudou), mapa de ZPD por tema (próximo alvo), esquemas e acomodações (o que mudou e porquê), desequilíbrios em aberto (o que falta reequilibrar) e internalização (quanto ele já responde sozinho). Plano completo, mapa inicial de ZPD e persistência necessária: `PAGINA-PULSO-PLANO.md`. Destilação para modelo local (GoblinXX) a partir do compilado-fonte: `DESTILAR-GOBLINXX-PLANO.md`. O portão de fases continua a mandar: `EVOLUCAO-GOBLIN-FASES.md`.

## 13. Teia Viva — malha de conteúdos por assunto (12/12)

Nome da rede de conteúdos do Goblin: **Teia Viva**. Antes, o conhecimento estava organizado por ficheiro/bloco; a Teia organiza por **assunto consultável**: cada nó é uma ficha Markdown curta em `MALHA-DE-CONTEUDOS.md` (quando usar, fontes, segmentos do pulso, rotina pré-aprovada, guarda “não inventar”, exemplo). O Goblin **não lê a pasta em corrida**: o hub é que monta a ficha certa com os slots vivos do pulso certo (`GET /auditor/malhas`, snapshot ≤60s ou nova batida) — Markdown é a fonte da Raven; o compilado (`teia_viva` em `compilado.json`, gerado) guarda a mesma malha para o GoblinXX.

Leitura Piaget/Vygotsky: cada nó é um esquema nomeado; o pulso atualiza os **valores** dos slots e o diff, nunca a lógica da rotina. Rotina nova ou corrigida só entra por destilação da Raven + infiltração no sítio certo (retrato/bloco/intenção local/pulso) + reteste da mesma pergunta. Visual na página em pulso (Sistema → Ajustes): modo **Ícones** (nós sobre fundo de malha) e modo **Pilhas** (cartas sobrepostas como no Palco); clicar abre a ficha completa num box com rotina e slots vivos. Primeiras malhas: pendências, emergências, chamados & foto, placar, ligações, palco & post, novidades do pulso e ensinar/corrigir o Goblin. **Guarda de rota (caso Mercúrio, 12/12):** pergunta de regra (somente leitura/limites) ou correção §8 explícita **nunca** cai na intenção/lista genérica de chamados — no widget a regra/correção vem antes da lista e no hub `_pulso_consulta_previa`/`_pulso_resposta_emergencia` respondem a regra ou deixam seguir ao provider; correção §8 de outro tema registada e enviada ao provider, nunca a lista crua. Contagens de chamados declaram sempre recorte + fonte + data/hora da fotografia. Pergunta-conceito sobre chamados (agrupar/contar/recorte) e ordem comercial tambem nao caem em lista generica no widget; no pulso, “publicadas?” com link nao desvia para a branch de foto do #ID.

---

**Resumo de bolso:** pergunta → avalia ao vivo → classifica a gaveta → destila uma frase para o sítio certo → reinicia → retesta a mesma pergunta → regista no `ENSINO.md` → commita o lote. Sem prompt novo, não há Goblin novo.
