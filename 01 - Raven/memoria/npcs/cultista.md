# Cultista — a devota dos tentáculos

> [!quote] Ela sussurra o nome que não deve ser dito — e as tiras respiram.

* **INTERESSES** [2026-09-24]: cultista: a **devota dos tentáculos** — figura do arquétipo `tentaculos` (categoria `cultistas` do `character_data`), presença cultuante nas cerimônias do santuário; associada ao monstro transformado `transformed_tentaculos.tres`.

## Tecido (axônios do Palácio)

* Dialoga com [[mordecai|o corvo-outro]] e os arquétipos do abismo (`assombrados`, `corrompidos`, `marinheiros`).

---

* **AVATAR** [2026-09-24]: cultista — corpo `npcs/cultista/cultista_idle.fbx` (**65 ossos Mixamo, 16 malhas texturizadas**), escala canônica 2.205 (→ 1.68 m), 6 animações importadas (Attack/Dead/Idle/Walking + `_mixamo_com_remapped`/`mixamo_com` leftovers); slots: idle=`cultista_idle`, walk=`Zombie Running` (catálogo male), attack=`Zombie Attack`, dead=`Flying Back Death`. Config `npcs/cultista/cultista_npc_config.tres`, cena `npcs/cultista/cultista_npc.tscn`, script `scripts/npcs/cultista_npc.gd`, texturas `npcs/cultista/` (`TENTACULO_tripo_part_*`).

* **FALTANTE** [2026-09-24]: slots ainda usam o catálogo `male` (Zombie/Attack/Running) em vez de animações próprias — docs de origem apontavam `cosmico_*`; confirmar identidade de animação canônica com o Criador; cadastro como `AvatarResource` (plano-avatar-por-modelo) pendente.

---