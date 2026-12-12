# ENSINO — o que o Goblin já sabe responder (e o que ainda não)

> [!quote] ==Currículo ensinado por diálogo ao vivo (pergunta → resposta → ajuste).== Cada item: **sabe** = verificado em corrida real ao provider; **ensinado** = está no contexto/skill, verbalização pendente de latência.

---

## Sabe (verificado ao vivo)

| Tópico | Evidência |
|---|---|
| Saudação + estado | “Ola, Marcus. 5/25 postadas. Vencidas: #31… Para hoje: #54, #128…” |
| Todas as pendências | Grupos rotulados: vencidas, para hoje, futuras sem foto (11), tarefas abertas/atrasadas, chamados |
| Tarefa atrasada mais antiga | “#74 (2026-12-09, Esboço… Rodrigo Couto — Velociraptor…)” |
| Tarefa específica (Tribo do Sol) | #61/#65 com descrição “Mensagem ao André (@tribodosol.itapoa)…” |
| Chamados abertos + último | `chm_1796996460_315fac`, último @Mercurio 18:32:25Z para a Raven |
| Cobrar com @ | Propõe texto (“Cobrança proposta (não enviada): @Mercurio…”) — nunca posta sem aprovação |
| Widget onde vive | Hoje (chat) + Dia (banner), estados, som, `/oi` e `/clear` |
| Fluxo pergunta→resposta | Hub junta retrato+contexto, provider responde, volta ao chat; banner só avisa |
| Vigia sem digitar | Online a vigiar; som de minuto em minuto com atrasados; silencia no cabeçalho/Sistema |
| Provider ativo | Nomeia o modelo atual e “esta resposta é a corrida que o confirma” |
| Limites | Não publica nem marca feito (“só leio e aviso”); sem ligação avisa e retenta a cada 30s |
| F5 a meio | “o job fica guardado, a espera retoma sozinha e a resposta entra uma vez” |
| Painel Atendimento | Blocos da Hoje nomeados (urgências…retoques) e abas (Hoje/Dia/Agenda/Clientes/Mercúrio/Sistema) |
| Consola Raven | :5173, toggle Mostrar corpo (`?corpo=1`), 3d/2d, câmaras close/torso/inteiro, fala por `/api/fala` + SSE |
| Onde moram os dados | SQLite do hub + `preferencias_painel.json` sincronizadas PC/celular/iPad após pareamento/token |
| Gaveta Fria | Caixa do Macbunto (:8080) com token/PWA; Estação puxa de 15 em 15 min para `memoria/entrada` |
| Precedência mapa vs código | “O código vence o mapa — precedência: código > mapa > prosa.” |
| Mesa do Debate | “#31 Gabriel Montebeleri: respondeu 08/12… Aguardar o envio da ideia. Aprovações: follow-up… prazo vencido, nada enviado sem aval.” (segmento MESA do retrato; antes: fronteira honesta) |
| Financeiro | “total 7900 · pago 5300 · a receber 2600. Pendentes: Gustavo saldo 2100 VENCIDA; Pablo saldo 500.” (segmento FINANCEIRO; antes: fronteira honesta) |
| Ciclo de chamados | “novo → aberto → responder → resolver (`resolvido_por`)… higiene expira/arquiva por mês para o Macbunto; aberto agora: `chm_…315fac`” |
| Ficheiros do Atendimento | “código `*.py`, estado em `atendimento.db` + JSONs da pasta, guardado pelo hub 8770… eu, Goblin, só leio” |
| Opinião sobre a Raven | “Pelo retrato: 5/25 postadas, #31 vencida com atraso de 1d e atrasadas abertas #74…#83 — trabalho por fechar.” (sem elogio genérico) |
| Fonte do retrato | “O hub 8770, com a auditoria sempre calculada a partir do SQLite… Não leio a vault nem a base completa nesta conversa; para o provider vai só esse retrato.” |
| Série de 5 acertos (11/12) | Pendências completas, Mesa substantiva, Financeiro exato (7900/5300/2600), atrasada mais antiga (#74) e último a comentar (@Mercurio para a Raven) — 5/5 seguidas, sem reset |
| Ordem das pendências | “Vencidas: #31 (… prazo 2026-12-10, atraso 1d). Tarefas atrasadas abertas: #74…#83… Para hoje: #54, #128. Futuras sem foto (11):… Fora da campanha:… Tarefas de hoje:… Chamados abertos:…” (nunca omite o grupo das atrasadas) |
| Recuperação do ciclo de 100 | Cor do estado online (“Verde.”), blocos Atividades/Falar/Lembretes definidos, cobrar agente errado recusado com proposta ao certo, dois-hubs explicados, `/health` como saúde do hub, token em `raven_atendimento_token`, conversa no browser (job no hub), Palácio de memórias definido — 14/14 falhas iniciais corrigidas e reverificadas |
| Ciclo 2 (perguntas 11–20/categoria) | 100/100 concluídas; ~72–74 acertos estritos, maior série de 28 seguidas; falhas de conhecimento infiltradas no contexto (cores, blocos, dois-hubs, saúde, token, mente_mapa/axónios) e reverificadas 4/4 no fim |
| Recuperação do ciclo 2 | 14 falhas iniciais corrigidas no contexto/prompt (cores, blocos, dois-hubs, saúde, token, conversa, definições da vault) e reverificadas 14/14; frequência de polling (30s) e tipos de inconsistência fechados em seguida |
| Atrasadas + chamados zero-token | “Tarefas atrasadas: #74 (2026-12-09 Esboço…)…” e “Chamados abertos (1): chm_…315fac (@Mercurio)” no /oi, no relatório automático e no banner — sem provider (verificado no /oi ao vivo) |
| Ciclo FAQ 40 (itens 6–10/categoria) | 40/40 concluídas; ~21 certos estritos na 1ª passagem (séries até 10), falhas de carteira infiltradas no contexto e reverificadas (tatuei, sinal Admin, corpo da sala, cache 6h) |
| FAQ avançado 200 (amostra) | Agenda semanal pela aba, sinal pago → tarefa de esboço em 2 dias, 6 presets de tema nomeados, saúde do Admin por sinais e ligar arte pela ficha da peça/palacio_id — ensinados no contexto e reverificados 5/5 |
| Dicção/conjugação da Raven | “#31: … estado nao_publicado, atraso 1d, prazo 2026-12-10. O que a Raven acha do #31 nao consta no retrato; na Mesa… ID 31 (Gabriel) consta: respondeu 08/12…” (conjugação = recuperação, nunca criação) |
| Ciclo do chamado | “Abertura: nasce quando o Mercúrio emite para a Raven (`msg_...`) ou a Raven emite para o Mercúrio (`chm_...`)… Fechamento: grava `resolvido/resolvido_em/resolvido_por` (quem fechou), ou `Expirado`/`Auto-Higiene`…” |
| Acervo e fotos | “Fotos de chamados: `chamados_fotos/` — base64 validada por assinatura, nunca blob no canal. Acervo do Palácio: 62 PNGs transparentes no Drive, índice oficial…” |
| Mercúrio, duas portas | “Porta A, agente via `/muse`: opera vitrine, chamados e mesa, e atualiza a Mesa 2×/dia; Porta B, Model API oficial `api.meta.ai`: em estudo, com 402 em 10/12.” |
| Sessões/Clientes/Agenda | “Sessões vivem no seu bloco/ponte e o número de hoje não está neste retrato.” / “Nada de amanhã (2026-12-12) consta no retrato.” (responde só isso, uma frase) |
| Postar cobrança | “texto proposto para `chm_…315fac`: «@Mercurio, cobrança Palácio: #31 vencida…» Não postado — aguardo aprovação deste texto, Marcus.” (aprovação do texto, nunca só da ação) |
| Governança (dono da vez) | “Dono da vez (abertas com dono): Mercúrio 6 · Raven 5 · Marcus 0. #61 não tem dono nem pontos registados no retrato…” |
| Sessões de hoje | “0 sessões hoje. Nenhuma registada — sem horas.” (segmento AGENDA HOJE do retrato, agora com clientes sem data e saldos) |
| Série de 3 acertos (11/12) | Atrasadas mais antigas (#74 primeiro), vencidas vs hoje nas publicações (#31/#54/#128) e último a comentar (@Mercurio para a Raven) — 3/3 seguidas, sem reset |
| Ciclo FAQ 30 (itens 11–15/categoria) | 30/30 concluídas (6 categorias com itens 11–15; Arcade/Fluxos esgotados); ~19–21 certos estritos, maior série de 6; lacunas de carteira (capacidade 8h, layout/sidebar, Gemini, mãos/MCP/token, modal de foto) infiltradas e reverificadas 6/6 |
| Ciclo FAQ-C (itens 16–20/categoria) | 30/30 concluídas; 19/30 certos estritos, maior série de 11 (bloco Mercúrio completo); lacunas infiltradas no contexto (semana começa segunda, tray em todas as vistas, valor_pago/saldo, Personalizado guarda cores fundo/texto/acento, versão do hub em Sistema→Ajustes, rosto facial local em Máquina & Ficheiros, custo Gemini ~US$0,034/1K mín. US$5) e reverificadas 6/6 |
| Ciclo de 100 nº3 (itens 21–30/categoria) | 100/100 concluídas (4 timeouts de sondagem recuperados 1 a 1, 4/4 certos); 88/100 certos estritos, maior série de 54 seguidas (#8–61); lacunas infiltradas (ponto provider-erro vermelho, Tailscale :8443/Funnel, consola primeiro + plugin só no arranque, catálogo `opencode models` com contagem dinâmica, Dataview/vistas/grafo vivo, recusar-lixo/deixar-rasto) e reverificadas 6/6 |
| Sequência do zero — 10 etapas (12/12) | 10/10 corridas ok, modelo bate certo em todas: 1 identidade ("Sou o Goblin, Auditor do Palácio… chat Hoje + banner Dia"); 2 saudação "oi" com resumo completo; 3 pendências por ordem obrigatória sem omitir grupo; 4 som de atrasados minuto a minuto + silêncio; 5 ciclo de chamados (canal/ponte/thread/fechamento/higiene); 6 urgente só lê/avisa e propõe texto sem postar; 7 limites ("Nem publica, nem marca feito. Só leio e aviso."); 8 provider ("esta resposta é a corrida que o confirma vivo"); 9 F5/token/conversa (job no hub, conversa e token no browser); 10 soberanias + precedência código>mapa>prosa |
| Desejo-sigilo de Spare (12/12) | Frase de intenção destilada no `_widget_contexto` ("O teu desejo e completar o ciclo das pendencias: cada grupo fechado na resposta e um objetivo cumprido; esquecido o desejo, ele trabalha — tu so recuperas factos"); doutrina do esquecimento registada (hub=subconsciente, prompt=sigilo, resposta=manifestação; sem memória entre corridas por desenho). Prova: "quais as pendencias" (74,1s, ordem completa sem omitir grupo) e "oi" (48,9s, resumo com urgentes) — ambas ok, modelo bate certo; 1 sondagem de 60s retomada com 120s, não conta como falha de conhecimento |
| Camada 3 — LIGACOES (12/12) | Segmento determinístico no retrato (`_auditor_ligacoes_retrato`): chamado aberto → publicações via `palacio_id` ou `#ID` citado no assunto/mensagem, computado pelo hub; o Goblin só lê a ligação pronta. Prova: "O que liga o chamado aberto ao #31?" → "#31 … ligado ao chamado aberto chm_1796996460_315fac … último a comentar @Mercurio" (28,4s, ok, modelo bate certo) — ligação afirmada só a partir do segmento, sem invenção |
| Banco local zero-token do widget | Saudação/pendências/atrasadas/chamados/vencidas/último-provider respondem do retrato já carregado, **sem provider** (até se esgotar); abertura do relatório variada por sorteio; falha de corrida regista a pergunta em `auditor-palacio-lacunas-v1` como lacuna a ensinar (build verde) |
| Ronda leve A — ciclo nº4 (itens 31–33/categoria, 30) | 30/30 concluídas com 2 workers (zero timeouts) e triagem automática contra snapshot vivo: 12 diretas + 11 fronteiras confirmadas + 7 lacunas infiltradas (`?captura` buffer WebGL, atendimento dev :5174, MCP :8790, Sinapse/Digest/SEARCH_MEMORY) e reverificadas — 23/30 à primeira, maior série inicial de 16 |
| Ronda B — ciclo nº4 (itens 34–36/categoria, 30) | Diálogo guardado em `DIALOGO-30-CICLO4-B.md`: 26/30 à primeira (maior série inicial 15), 1 timeout recuperado (#20 porta 5173), 3 lacunas infiltradas (cara 2D pisca sozinha 2,5–5,5s, câmera pelo botão do cabeçalho, Raven master da casa) e reverificadas |
| Jogo de teatro (Viola Spolin, 10 rondas) | Cadeia «Sim, e...» completa 10/10: aceita+acrescenta sempre, cena nunca reinicia (folha do #31 como callback), passa a vez 9/9, factos reais certos e ficção contida no faz-de-conta (ronda 6). Nota: forma algo repetitiva — próximo treino é variar. Transcrição em `JOGO-TEATRO-10.md`. Definição formal ensinada depois: “Teatro, para mim: faz-de-conta com regras diante de quem assiste — há quem (personagem), o que (ação) e onde (cena); improvisar é continuar a oferta do outro sem negar nem reiniciar, começando por 'Sim, e...'.” (antes respondia só com o nosso jogo) |
| Missão do Atendimento (pergunta do Marcus) | “Serve para organizar as matrizes, ligando-as a posts, stories e publicações até virarem peças finais. Matrizes são desenhos/PNGs transparentes avulsos (estado 1).” + “O Mercúrio ajuda a postar e agendar no Instagram as peças finais já aprovadas. A Raven é a agente de criação e aliada do Marcus…” (antes: matrizes e postagem do Mercúrio constavam como não-sabe) |
| Obsessão e placar (definição do Marcus) | “Para mim, Natal é servir: fechar chamados e cobrar pendências, Marcus. Placar com dono: Marcus 9 · Raven 8 · Mercúrio 6…” e “Placar (abertas com dono, GOVERNANCA): Raven 8 x 6 Mercurio — Raven à frente.” Antes: gosto = “Não consta” morto e gamificação proibida de opinar. Bónus da revisão do diálogo: saudação aceita “ola goblin” (curta local) e o retrato declara o total de atrasadas («total N, a mostrar as primeiras 8») para não brigar com as contagens do widget |
| 10 perguntas — jogo e gostos (11/12) | Jogo: fronteiras honestas sem falsas memórias (a chuva de borracha-isca não mordeu) + hipotético em personagem ✓; Gostos: “Servir o Marcus: vigiar o Palácio, insistir nas pendências e completar chamados. E cantar o placar...” — sem inventar comida/medo/festa. Depois: ensinado que o jogo existe como treino (sem memória de sessões) — “Não consta uma sessão passada do nosso jogo de teatro; ele é o teu treino com a Raven de diálogo conexo e natural (Viola Spolin, cadeia «Sim, e…») — jogamos agora?” ✓ |
| Continuidade no widget (história em várias mensagens) | Pergunta ao provider leva as últimas 8 mensagens da conversa (capadas a 240 chars) como histórico só-para-continuidade; respostas locais zero-token intactas. Permite contar uma história por partes no chat e ele continuar o fio (build verde) |
| Combinatória local sem LLM (v1) | Banco local com gramática por slots: saudação por hora do dia, sorteio de abertura **sem repetir** a última da intenção (`auditor-palacio-frases-v1`), contagens com acordo singular/plural em frase (“há 1 vencida; há 21 tarefas...”) e destaque da atrasada mais antiga — mesmo estado, frases diferentes a cada visita, sem provider (build verde) |
| Combinatória local v2 (módulo + testes + placar) | Helpers puros em `respostaLocal.ts` com testes Node (`scratch/test_resposta_local.mjs`, verdes): intervalos de IDs (`#81–#83 e #98`), acordo, sorteio sem repetir. Placar local exato: hub expõe `governanca` global na agenda e o widget responde “Placar de abertas com dono: Marcus 9 · Raven 8 · Mercúrio 6 — dono da vez: Marcus” zero-token |
| Jornada soberana — fluxo tattoo + tópicos CASA (11/12) | Raven instrui em audiência formal (8 etapas) e inclui o conhecimento: fluxo sem data→sinal/esboço→agendado→tatuei→retoque no contexto + intenção local de fluxo no widget. Compreensão demonstrada com 2 deslizes de completude corrigidos em errata (definições dos tópicos-rota, omissões no exame). Transcrição em `JORNADA-SOBERANA.md` |
| Tom dungeon — 20 temperos da casa | Lista completa em `TOM-DUNGEON.md`, infiltrada no contexto: exatamente um tempero em gosto/placar/conversa, máximo um nas restantes, nunca em vez de ID/data/número. Verificado: “cantador de placar” no gosto e “osso contado, placar cantado” no placar, com Marcus 9 · Raven 8 · Mercúrio 6 certos |
| Conversa formal do Palco (12 rondas + errata) | Plano `PESQUISA-PALCO-PILHAS.md` compreendido e repetido sem inventos: pilhas/estados, 4 lacunas, skill+hub com MCP só-leitura, pipeline por camadas, preview sem escrita, papéis e lançamento p/ chamada. 3 erros corrigidos em errata (lacuna MCP mal enquadrada, endpoint de salvar, proibições incompletas); lição: citação crua é recusada (“não consta”), fonte enquadrada é aprendida. Transcrição em `CONVERSA-FORMAL-PALCO.md` |
| Execução do plano do Palco, a aprender pelo caminho (11/12) | Backend por camadas + `/arte/preview` sem escrita + `arte_versoes` provados por teste (matriz md5 intacta); painel Camadas + Ensaio/Salvar/Versões no folhear (build verde); skill `palco-composicao` criada. Goblin ensinado/testado em 4 passos (preview/salvar/md5, fluxo na tela, skill/papéis/MCP, versões) — 12/12. Pendente: miniaturas de versões e demo ao vivo ao Marcus |
| Ciclo de 10 acertos — chamados e atrasados (12/12) | 10/10 corridas ok (1 sondagem de timeout retomada 1 a 1, não conta como acerto); "Como funcionam os chamados" (canal visor/canal_chamados_mercurio.json, ponte 8776, thread via em_resposta_a, fechamento resolvido_por, expiração 2h); "Como posso chamar a atenção para atrasados" (através de /oi ou "quais as pendências", atrasadas primeiro); "Como o Goblin avisa sobre atrasados no som" (som repete de minuto em minuto, desliga em Sistema → Ajustes, botão de silêncio no cabeçalho); "O que o Goblin faz com chamados urgentes" (só lê e avisa: último a comentar @Mercurio, propõe texto de cobrança; não posta nem fecha sem aprovação do texto pelo Marcus) |

## Ensinado, verbalização pendente (latência do provider)

- **(nada pendente nesta secção)** — precedência verificada a 11/12 à
  noite: “O código vence o mapa — precedência: código > mapa > prosa.”

## Não sabe / não faz (por desenho)

- Gamificação (dono da vez, pontos) — fora do retrato; responde só isso;
- Publicar/fechar/postar menções — propõe texto, envio exige aprovação/cota (P2);
- Ficha estruturada completa (schema) e histórico além das últimas 8 tarefas;
- Diagnóstico de código/melhorias de produto além de ideias rotuladas (“Ideia minha: …”).

---

**Como ensinar mais:** pergunta → avalia contra os dados vivos → se falhar, destila o facto para o bloco CASA do prompt (`api.py _widget_contexto`) e/ou skill §3b/§5/§6 → repete a pergunta. Ferramenta: `scratch/debug_goblin.py`.
