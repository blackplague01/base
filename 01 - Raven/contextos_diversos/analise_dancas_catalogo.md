**ANÁLISE DETERMINÍSTICA — CATÁLOGO DE DANÇAS** [ts:2026-09-16] [CONTEXT:danca_catalogo]

Fonte: addons/raven_copilot/assets/animations/female/

**Locomotion:** Nenhuma dança (walking, running, jump, crawl).
**Emotes:** Belly Dance.fbx, Bellydancing.fbx, Bashful.fbx, chatting while seated.fbx.
**Conclusão:** A dança existe no catálogo (emotes/), não no sistema de execução (CognitiveSandboxSubsystem).

**Por que falha:** Raven tenta criar nó com spawn_node_3d (falha de ancoragem) em vez de tocar a animação existente.

**Correção:** Referenciar `Belly Dance` (emotes/Belly Dance.fbx) diretamente — sem inventar script.

**MARKER CAMA (resposta direta):** Animacao = Lying Down_deitada (calibracao Y=1.20, pos -27.87,1.20,14.60). Cadeia: goto_marker -> align -> rest_on_bed. Nenhuma inovacao de arquivo, apenas referencia ao que existe.

---

## Tecido (axônios do Palácio)

* Dialoga com [[raven_interesses|os Interesses Vivos]].
