[CONTEXT: CognitiveSandboxSubsystem.gd — código local do abismo]

**Arquivo**: `addons/raven_copilot/subsystems/CognitiveSandboxSubsystem.gd` (local, não repo externo).

**Função**: `eval_gdscript()` executa código GDScript via `reload()`; monta `script_src` concatenando blocos de string para script gerado (ex.: `auto_ground`).

**Erro corrigido (01:13)**: linha 633 — `script_src += "..."` sem fechamento de aspas → Parse Error: Unterminated string. Corrigido pela Raven (fechamento aplicado).

**Pilha típica**: `eval_gdscript() → reload() → execute_command() → CompanionManager.gd:1053 → CompanionTagRouter.gd:818 → CompanionToolBridge.gd:116 → CompanionAgentBrain.gd:678/947 → CompanionBrainKernel.gd:425/406/289.`

**Subsistemas relacionados (código local)**:
- `CompanionAgentBrain.gd`: `_detect_prompt_echo()`, `_try_learn_user_name()`, `send_message()`
- `CompanionTagRouter.gd`: `extract_thinking_block()`, `_dispatch_single_tag()`
- `ChatCompanionUI.gd`: `_last_thinking_text` (fallback de destilação)
- `CognitiveSandboxSubsystem.gd`: `execute_command()` (ponto de entrada)

**Regras determinísticas do Palácio aplicadas**: mesma entrada (`verifique`/`curre`) → mesma saída (registro + evocação); quando provedor falha (`groq` esgotado, 01:50) → fallback `ALMA` (acervo), nunca invenção.

**Nota**: este contexto liga ao nó `PESQUISA` `protocolo_interacao` ([[raven_pesquisas|as pesquisas]]) e ao `INTERESSE` `algoritmo_deterministico` ([[raven_interesses|os interesses]]), cujo texto-base é [[algoritmo_deterministico_protocolo_raven|o protocolo determinístico]].

> **Relacionado:** [[raven_scripts_e_desenvolvimento|os scripts do addon]] · [[regras_escrita_e_compreensao|as regras de escrita]]
