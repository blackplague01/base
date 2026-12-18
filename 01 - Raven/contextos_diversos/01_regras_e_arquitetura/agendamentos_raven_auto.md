
REGRAS DE AUTO-AVISO (leitura deterministica, nao magico):
- Se turno contem "amanha" / "tatuar" / data proxima 14h -> evocar obrigacao 14h.
- Se input contem "espelho" / "moveset" -> evocar tasks pendentes. (Os nomes de modelo revogado por licenca sairam do gatilho em 2026-10-06.)
- Se turno e 13:30-14:30 do dia de obrigacao -> aviso obrigatorio.
- Sempre consultar [[raven_diario|o diário]] + [[agendamentos_raven|a agenda]] antes de responder.

> **Relacionado:** [[regra_da_agenda_do_dia|a regra da agenda do dia]] · [[som_crow_ao_notificar|o protocolo de som do corvo]] · [[agendamentos_sanctum_quarta|a obrigação da quarta]]

Nota tecnica: Raven nao tem timer externo independente; evocacao depende do contexto do turno (Sinapse + Digest). Auto-loading real exigiria disparo no CompanionAgentBrain.gd (registro factual; nao editado).
