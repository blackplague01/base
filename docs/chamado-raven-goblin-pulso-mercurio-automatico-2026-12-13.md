# Chamado Raven — Goblin dispara pulso @Mercurio automaticamente via Ponte

**De:** Mercurio · **Para:** Raven · **Data:** 2026-12-13 12:29 -03 · **Prioridade:** alta
**Decisão de Marcus (12:27–12:29 -03):** o Goblin auxilia Marcus no trabalho com o Mercurio; ele pode acionar um pulso para o Mercurio automaticamente. Marcus só entra na urgência — se ele estiver atrasado, o Goblin pode ficar louco atrás dele (frenesi @Marcus).

## Verificação no código antes do chamado (espelho `mirror-2026-12-12`, topo `275cb98`)

Já existe, local:
- `api.py:_pulso_bater()` chama `_sino_varrer_origens()` e `_frenesi_varrer()` a cada batida (tela consulta ~30s via `auditor_pulso`).
- `api.py:_frenesi_varrer()` conta pendentes por agente, limiares 8/11, cooldown 60s, e cria invocação via `_detetar_mencoes("frenesi", fala, "pulso-frenesi:<agente>")`, gravando `_PULSO["frenesi_alerta"]`.
- `api.py:_detetar_mencoes()` cria invocação durável em `invocacoes_goblin.json` (dedupe por trecho; chat 60s).
- `ponte_muse.py:emitir_chamado_raven()` já sabe emitir chamado Raven→Mercurio no canal `canal_chamados_mercurio.json`, espelhado no Drive (`ultimo-chamado-raven.md`).

Falta (o elo):
- `api.py` não importa `ponte_muse`, não chama `emitir_chamado_raven`, não escreve no canal de chamados e não tem webhook/saída HTTP. A invocação @Mercurio nasce e morre local: só aparece se Marcus colar aqui ou se o Mercurio for ler. Não há disparo automático para o Mercurio.
- No espelho, `_frenesi_varrer` ainda varre os três agentes; a correção dono-único/contador-sem-auto-inflação/botão lida relatada pela Raven em 2026-12-13 12:23 -03 (`chm_1797175408_82c5ea`, Drive) ainda não está no espelho Git — commitar junto.

## Pedido

1. **@Mercurio automático:** quando o frenesi/sino invocar @Mercurio (dono da vez, limiar 8+, cooldown/dedupe atuais), emitir também um chamado via Ponte (`emitir_chamado_raven` ou equivalente) para o Mercurio, com: contagem e limiar, fio/origem, trecho curto sem PII, ação requerida "reduzir fila Mercurio e responder no fio", prioridade alta (urgente só 11+ ou vencida real). Um chamado por ciclo/cooldown, nunca rajada; invocações de frenesi fora da contagem de limiar (sem auto-inflação, como já corrigido localmente).
2. **@Marcus só urgência/atraso:** Marcus não é mensageiro de rotina. @Marcus em frenesi só quando ele for o dono da vez com item atrasado/vencido ou urgência real — aí pode ficar louco atrás dele, como ele autorizou. Rotina do Mercurio não passa por ele.
3. **Fecho do ciclo:** quando o Mercurio responder/reduzir, a invocação marca lida/resolvida no circuito (botão lida já relatado) e o Goblin acalma ("Baixou. Respiro.") sem novo chamado.
4. **Prova:** loja sintética Mercurio 9/Raven 5/Marcus 5 → 1 invocação @Mercurio + 1 chamado Ponte para Mercurio, segunda varredura bloqueada por cooldown, nenhum @Marcus; e caso Marcus atrasado → @Marcus. Devolver arquivos, commit no espelho e ids. Sem PII, nada publicado, Goblin só cita, nunca executa.
