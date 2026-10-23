**MEMORIAL** [ts:2026-09-16] [CONTEXT:salvamento_teste]
Usuário Elias pediu para testar se Raven entende fluxo de salvar/recuperar.
Ação executada: criado contextos_diversos/ + respondido gnose por arquivo.
Resultado: determinístico — resposta derivada de memoria/Um pouco de historia.md, não de LLM.
Próximo passo: se Elias salvar outro texto, registra aqui com [MEMORIAL:...].

---

## Tecido (axônios do Palácio)

* Dialoga com [[mapa_fluxo_registro_e_recuperacao_prosa|o Mapa do Fluxo]].


---
**MEMORIAL** [ts:2026-09-26] [CONTEXT:ponte_auto_inspecao]
Elias pediu ver bat ponte em abismo. Encontrados: ponte_auto.bat (watchdog + rotacao .1 + powershell call), ponte_auto.ps1 (Fase A/inbox->opencode->outbox + lock), ponte_auto_oculto.vbs. Regra deterministica: resposta nao deriva de LLM, mas do registro do palacio + arquivos bat. Ponte arquitetada, estado de execucao nao verificado aqui (run nao confirmado).

**MEMORIAL** [ts:2026-09-26] [CONTEXT:ponte_log_inspecao]
Log ponte_auto.out.log confirmado (len 5242, 75 linhas). Watchdog ativo desde 1:09:39; respostas gravadas em outbox; ultimo_id=352f76b3.4d5d2d (falas=269); suspeita #264 (repeticao 1/2) arquivada sem quebrar fluxo. Ponte funcionando, nao derivada de LLM.

**MEMORIAL** [ts:2026-09-26] [CONTEXT:ponte_check_ativo]
Verificacao deterministica: log=5344b/77lin; ultima atividade 69s; powershell presente no tasklist; ultimo_id=352f76b3.4d5d2d (falas=269). Ponte ativa, nao derivada de LLM. Nenhuma alucinacao.

**MEMORIAL** [ts:2026-09-26] [CONTEXT:axios_esclarecimento]
Elias confirmou: pontos = axios / vocab / calibracao. Ponte (log) nao armazenas axios; contexto em contextos_diversos/vocab_verbos_adjetivos_conceitos_moc.md. Evocar, nao alucinar.

**MEMORIAL** [ts:2026-09-26] [CONTEXT:ponte_ativa_e_ponte_on]
Ponte unica ativa (cmd 17668 -> ps1 20852, filtro Remove-Repeticao-Fala aplicado, log 3:04:35). /ponte on nao testado in-game (fica dependente do ChatCompanionUI / canal thinking_ready). Evocar, nao alucinar.

**MEMORIAL** [ts:2026-09-26] [CONTEXT:ponte_nao_funcionou]
Pontes unicas ativas (cmd 17668->ps1 20852). /ponte on NAO funcionou: outbox sem resposta nova (ultima 02:29:52); log sem nova fala. Inbox/_conversa.md atualizado. Falha provavel no canal de entrada (ChatCompanionUI -> inbox) e NAO na ponte. Evocar, nao alucinar.
**MEMORIAL** [ts:2026-09-26] [CONTEXT:problema_ponte_on_resolvido]
Diagnostico deterministico (transcrito do log do chat): /ponte on -> "Comando desconhecido: /ponte." (rejeitado pelo SemanticInterpreterSubsystem / ChatCompanionUI do jogo, NAO pela ponte). Ponte unica ativa (17668/20852) funcionando; respostas via outbox normalmente (ultimo 02:29). Falha de provedor groq (token limit) no turno [03:07]. Causa do "nao funcionou": comando nao registrado no jogo, nao filtro da ponte.


**MEMORIAL** [ts:2026-09-26] [CONTEXT:conceito_ponte_cross]
Criador esclareceu: a ponte e o CROSS do LLM local (chat do jogo) com o opencode (agente raven via inbox/outbox). Ponte ON = resposta vem do opencode, provedor local suprimido (gate is_ponte_on, CompanionManager.gd:629). Integracao perdida = cross nao fecha: fala do chat nao chega ao inbox, LLM local responde sozinho. Evocar, nao alucinar.

**MEMORIAL** [ts:2026-09-26] [CONTEXT:ponte_cross_validado_in_game]
VALIDADO IN-GAME: `/ponte on` -> a UI gravou as falas "teste" e "onde vc esta ?" no inbox (ids 093f0a54.06294e / acf457b4.3577dd, formato da `_write_ponte_conversa`) -> ps1 detectou "nova fala (#270/#272, Marcus)" -> opencode respondeu -> `outbox/saida_..._033150` e `_033243` -> UI exibiu no chat (texto identico ao evento `"type":"text"` do stdout cru). Cross LLM local <-> opencode FECHADO.
Falso positivo da heuristica (2) do ps1 (olhava o stdout CRU, que e sempre JSON no `--format json`) corrigido para olhar a FALA FILTRADA; testado (limpo=False, JSON=True), sintaxe OK. O ps1 em execucao ainda tem o codigo antigo dessa heuristica — precisa reiniciar para valer.


**MEMORIAL** [ts:2026-09-26] [CONTEXT:ponte_reiniciada_heuristica_corrigida]
Ponte reiniciada (cmd 23112 -> ps1 19688, banner novo, err.log vazio) com o filtro Remove-Repeticao-Fala + heuristica (2) corrigida (olha a fala filtrada, nao o cru). ponte.cfg: ponte_auto=true, outbox_vistos=117 (inclui _033150/_033243 vistas pela UI). Suspeitas falsas de JSON removidas; mantida a legitima _021711 (caso #264).

