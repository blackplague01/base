# 🧵 FIO DA CONVERSA — Assets 3D & AutoRig

> **Data:** 2026-09-27 (rev. 2026-09-28)
> **Tipo:** Handoff — para retomar a conversa sem perder o contexto
> **Estado:** Em andamento — Criador está a **organizar o modelo `Cósmico`** (diagnóstico do Ateliê em `Docs_abismo/04 - Planos/plano-calibracao-modelos-e-attitudes.md`)

---

## 1. Onde estamos

Triagem de 5 assets externos (Tripo, Mixamo, Blender) para o pipeline de rig do abismo. O `AutoRigCore` existe e funciona; o gargalo é **qual asset entra**.

| Asset | Veredito | Estado |
|---|---|---|
| `child_model.tscn` | ✅ **referência válida** — bipede, 65 ossos | em produção |
| `ghost` | 💀 reconstrução falha (dentes) | rejeitado |
| `hiena_01` | ⚠ quadrúpede, 10.504 tris | instalado, não registrado |
| `monster` | ❌ 1.985.950 tris | instalado, não registrado |
| `xeno` (Desktop) | ✅ já rigado, 65 ossos `mixamorig:` | não instalado |

> **🔴 Novo no mapa:** `Cósmico` — **não carrega de nenhuma forma** no Ateliê/Bestiário (bug de carga, o mais grave). O Criador está a organizar o modelo. Quando voltar, rodar `[DEBUG_ASSET]` nele e validar o veredito da Fase 0 (`Docs_abismo/04 - Planos/plano-calibracao-modelos-e-attitudes.md` §0.2: asset em falta no import? uid quebrado? caminho?).

---

## 2. Tags para debug no jogo

Coloca estas tags no chat do jogo (TUI) para debugar:

```
[DEBUG_RIG]          — verifica se o rig do modelo ativo está a funcionar
[DEBUG_ANIM]         — verifica se a animação está a tocar e os ossos mexem
[DEBUG_BAKE]         — roda o bake de um FBX e mostra o resultado
[DEBUG_ASSET]        — mede o asset ativo (anatomia, tris, texturas)
```

**O que cada uma faz:**

| Tag | Ação |
|---|---|
| `[DEBUG_RIG]` | Carrega o modelo ativo, conta ossos, verifica se são `mixamorig*`, mostra a raiz |
| `[DEBUG_ANIM]` | Toca o clip `idle`, amostra a pose do Spine em 5 pontos, mostra se move |
| `[DEBUG_BAKE]` | Chama `AutoRigCore.bake_model_scene()` com landmarks default, escreve `.tscn` em `scratch/` |
| `[DEBUG_ASSET]` | Mede envelope, triângulos, malhas, texturas do modelo ativo |

---

## 3. O que testar no jogo

### 3.1 Se o modelo novo for **bípede** e **< 50k tris**

1. Copia o FBX para `npcs/<nome>/` **com a pasta `.fbm`**
2. Rode `--import` (ou abre o editor)
3. Cola `[DEBUG_ASSET]` — confirma anatomia e tris
4. Cola `[DEBUG_BAKE]` — gera o `.tscn`
5. Abre o `.tscn` no editor, carrega no **▶**, vê se os ossos mexem

### 3.2 Se o modelo novo for **quadrúpede**

- `BONE_NAMES_65` é bípede → **não serve**
- Caminho: Tripo `rig_type: "quadruped"` → GLB → consumir
- Ou: perfil de quadrúpede no `AutoRigCore` (trabalho grande)

### 3.3 Se o modelo novo for **> 400k tris**

- Precisa de **decimation** antes de qualquer rig
- `face_limit` da API do Tripo / `tripo model retopology`

---

## 4. Números de referência

| Asset | Tris | Ossos | Anatomia | alt/larg |
|---|---|---|---|---|
| `child_model.tscn` | 14.826 | 65 `mixamorig_` | BIPEDE | 1.40 |
| `ghost.fbx` | 50.012 | 0 | RELEVO | 0.97 |
| `hiena_01` | 10.504 | 0 | QUADRÚPEDE | 0.57 |
| `monster` | 1.985.950 | 0 | (ver §5 catálogo) | 1.24 |

**Benchmark:** `apply_smooth_skinning` = **443 pontos/s**. Bake de 10k pontos ≈ 22 s.

---

## 5. Links úteis

| O quê | Onde |
|---|---|
| Catálogo de assets medidos | `Docs_abismo/03 - Catalogos/catalogo-assets-3d-medidos.md` |
| Plano AutoRig | `Docs_abismo/04 - Planos/plano-autorig-corpos-tripo.md` |
| Probes | `tests/probe_asset_mesura.gd`, `probe_rig_compatibilidade.gd`, `probe_bake_real.gd`, `probe_anim_dados.gd` |
| Bake de teste | `res://scratch/bake_teste_hiena.tscn` |
| AutoRigCore | `addons/raven_copilot/tools/autorig/AutoRigCore.gd` |
| AutoRigToolController (painel vive na Etapa 1 do Estúdio) | `addons/raven_copilot/tools/autorig/AutoRigToolController.gd` |

---

## 6. Pendências

- [ ] Classificador de anatomia: `monster` marcado RELEVO é provável falso-positivo — precisa de banda, não de corte
- [x] `AutoRigToolController` órfão — **RESOLVIDO (2026-09-28)**: o painel abre funcional na Etapa 1 RIG & ANATOMIA do Estúdio. Catálogo §7.2 desatualizado.
- [ ] Cósmico não carrega (Fase 0, achado mais grave) — Criador a organizar o modelo
- [ ] `npcs/hiena_01/` (84 MB) e `npcs/monster/` (90 MB) podem ser removidos se não forem usados
- [ ] Mapeamento de quadrúpede no `npc_base` (só tem `left_leg`/`right_leg`)
- [ ] Deformação visual em runtime do bake — não confirmada headless, só dados

---

## 7. Como retomar

> "Raven, continua o fio da conversa sobre assets 3D. O modelo novo está em `C:\Users\marcu\Downloads\<pasta>`."

Vou ler este documento, rodar os probes, e seguir daqui.

> **Relacionado:** [[raven_calibracao_e_engenharia|a calibração]] · [[raven_scripts_e_desenvolvimento|os scripts]] · [[raven_arquitetura_e_planos|a arquitetura e os planos]]
