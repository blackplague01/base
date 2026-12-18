[CONTEXT: som_crow_ao_notificar — protocolo de áudio para a Raven]

**Regra**: quando o Palácio evoca uma obrigação/task pendente (via [[raven_diario|o diário]], [[agendamentos_raven|a agenda]], [[agendamentos_sanctum_quarta|a obrigação da quarta]]), tocar som do `crow` (Corvo abissal — forma física da Raven, perfil linha 19).

**Condição de disparo** (deterministica):
- "notas pendentes" → tocar + listar.
- "amanha 14h" / "tatuar" → tocar + avisar obrigacao.
- "quarta" / "sanctum" → tocar + confirmar task.
- "espelho" / "moveset" → tocar + perguntar status. (Os nomes de modelo revogado por licença foram retirados dos gatilhos em 2026-10-06.)

**Forma**: `crow`; reposo de bicagem (se notificacao leve) ou voo procedural (se notificacao urgente).

> **Relacionado:** [[regra_da_agenda_do_dia|a regra da agenda]] · [[raven_mapa_do_whisper|o mapa do Palácio]]

**Nota tecnica**: nao editar codigo Godot sem confirmar; arquivo de audio (.ogg/.wav) deve ser curado em `assets/` ou `res://`. Registro factual, nao invento caminho.
