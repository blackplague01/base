# ROTEIRO — Teste de modelos OmniRoute (determinístico, não inventado)

Fonte: palácio (`raven_aprendizados_e_regras.md`, `raven_lm_local.md`, `raven_consola_estado.md`).
Estado: roteiro escrito; execução depende de chave/auth no `omniroute` (`localhost:20128` → 401 sem chave).

## Configuração viva (lida do palácio, não do cabeçalho)
- Provider ativo: `omniroute` (gateway local, `baseURL: http://localhost:20128`)
- Modelo vivo da sessão: `opencode-go/deepseek-v4.1-flash` (`raven_aprendizados_e_regras.md` §17/10)
- Modelo pedido pelo Criador: `openrouter/thinkingmachines/inkling:free-high`
- Regra do provedor (`raven_lm_local.md`): `inkling-small:free is only available on agentic harnesses` — o `free-high` pode seguir o mesmo contrato; não assumo que funciona até provar.

## Roteiro (passos determinísticos)
1. `omniroute_sync_models` (feito: 801 modelos, 0 combos, baseURL confirmado).
2. `GET /v1/models` com auth (se disponível no `.opencode` ou `omniroute_config.json`) → lista real.
3. Filtrar por `id` contendo `inkling` → ver quais existem (`inkling-small`, `inkling:free-high`, etc.).
4. Para cada candidato: `POST /v1/chat/completions` com `{model: "omniroute/<id>", messages: [{role:"user",content:"teste"}]}` → medir `200` vs `401/404/429`.
5. Se `inkling:free-high` → verificar se aceita `agentic harness` (o opencode é; o jogo não seria). Se falha, registrar no palácio (`raven_erros_e_bugs.md` ou novo) com o código de erro exato.
6. Se passa → registrar o `providerID/modelID` vivo no `canal_provider.json` e comparar com o `atual` (como a F3 fez).

## Prova exigida (não feita ainda)
- `GET /v1/models` retorna 401 → falta chave. O roteiro não pode afirmar "funciona" sem o passo 4.
- Nenhum `inkling:free-high` foi chamado ainda; qualquer afirmação seria alucinação.

## Decisão (sem execução)
Se o `free-high` falhar no passo 4, a opção honesta é: manter `opencode-go/deepseek-v4.1-flash` (vivo e provado) e registar que `inkling` só funciona sob harness — como `inkling-small` já provou.
