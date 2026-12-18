# Análise — Desgarrados (Malice)

Documento de análise do sistema de Desgarrados (civis) no projeto Malice. Complementa o GDD em `docs/GDD_ECOSSISTEMA_CIVIS_MONSTROS.md`.

## Resumo

Civis não-infectados (HP 35, walk 2.1, flee 4.9) com IA de rebanho. Grupos de 3–6 por CrowdSpawner. Colisão na camada 8.

## Por que alguns parecem "travados"

1. **LOD DORMANT** (bug corrigido 2026-11-15): Desgarrados >55m hibernam; ao voltar para ACTIVE, `model_container.visible` permanecia false. Corrigido em `_set_lod_tier()`.
2. **Fog of War**: visíveis apenas se ≤16m, light zone, ou lanterna apontando (≤28m).
3. **SHELTER_HIDE / WATCH_DOOR**: ficam parados (velocity zerada) — intencional (GDD: abrigo precário).
4. **EXHAUSTED_HIDE**: param 8–14s após pânico.
5. **NavMesh**: quad plano 250×250; terreno irregular pode impedir navegação.

## Por que não podemos conversar

- `interact()` existe em `desgarrado_ai.gd` mas não é chamado pelo player.
- Player só interage com grupo "LootItems" via `_try_interact_loot()`.
- Desgarrados estão em grupo "Desgarrados"/"Civilians" — não detectados.
- Escambo Silencioso (GDD §2.2) não implementado.

## Por que podemos matar (e limitações)

- `take_damage()` funciona; player atinge via pistola (raycast mask 8) e machado (cone 2.6m, grupo "Desgarrados").
- Sem punição (GDD §2.3: sem karma).
- Cadáveres permanecem (sem `queue_free()`).
- Sem feedback de dano (sem som/flash de hit).
- Sem drop de loot ao morrer.

## Bug corrigido

- 2026-11-15: `_set_lod_tier()` restaura `visible = true` + `_fow_timer = 0.0` ao sair do DORMANT.

## Teste de contágio

- `test_desgarrados_ecosystem.gd` falha: 2 de 3 civis entram em pânico (esperado 3).
- Causa provável: propagação de `notify_chaos` não alcança todos (distância entre civis no teste).

## Próximos passos

1. Conectar interação [E] com Desgarrados.
2. Implementar Escambo Silencioso.
3. Adicionar feedback de dano.
4. Drop de loot ao morrer (opcional).
5. Corrigir contágio de pânico.
6. Verificar navmesh em runtime.
7. Considerar queue_free() após morte.
8. Mudar herd_activity padrão para SCAVENGE se quiser mais civis andando.

## Arquivos relacionados

- `C:\Users\marcu\Documents\malice\scenes\npcs\desgarrado_ai.gd`
- `C:\Users\marcu\Documents\malice\scenes\npcs\desgarrado.tscn`
- `C:\Users\marcu\Documents\malice\scripts\system\crowd_spawner.gd`
- `C:\Users\marcu\Documents\malice\scenes\setores\setor_01_cidade.tscn`
- `C:\Users\marcu\Documents\malice\tests\test_desgarrados_ecosystem.gd`
- `C:\Users\marcu\Documents\malice\docs\GDD_ECOSSISTEMA_CIVIS_MONSTROS.md`
- `C:\Users\marcu\Documents\malice\docs\ANALISE_DESGARRADOS_FUNCIONAMENTO.md`
PYEOF