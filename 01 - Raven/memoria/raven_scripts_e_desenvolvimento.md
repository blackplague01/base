# Módulo de Scripts & Desenvolvimento

> **Destilado em 2026-12-18** (versão `v2026.12.18.1`, backup + SHA-256 em `01 - Raven/backups/destilacao-2026-12-18/`). As crónicas históricas pré-VRM (`raven_face.glb`, `FacePractice`, `Raven V3 Titanium` e sessões de setembro) desceram integrais para `99 - Bau/palacio-logs-2026-12-18/raven_scripts_e_desenvolvimento_historico_2026_09_10.md`. Ficam aqui **apenas as doutrinas e leis técnicas vigentes**.

---

## 1. Doutrinas Fundadoras de Engenharia

* **PADRÃO CRIADORA (Artefato → Manifesto):** compor sempre em cadeia completa, nunca em atos soltos ou stubs teatrais.
* **DOUTRINA DE CUSTO (Zero-Tokens):** atmosfera, saudações triviais e leitura de estado nunca pagam inferência neural; evocar (memória/fato/estado) é determinístico e local; inferir, filosofar e criar pertencem ao LLM.
* **DOUTRINA COMPOSITIVA (Animação Procedural):** sobrepor procedural à animação é **compor**, nunca substituir (`set_bone_pose_rotation(idx, base * q)` lendo a base, processando *depois* do `AnimationPlayer`); reset nunca zera em `IDENTITY` seco.
* **REGRAS VIVAS DE INTEGRIDADE:**
  1. **UTF-8 estrito no Windows:** **NUNCA** editar `.gd`, `.ts`, `.tsx`, `.py` ou `.md` com `Get-Content`/`Set-Content`/`Out-File` no PowerShell 5.1 (lê UTF-8 sem BOM como ANSI CP-1252 e corrompe acentuação em dupla codificação). Usar sempre ferramentas diretas de edição ou Python/`[System.IO.File]` com UTF-8 explícito. Confirmar se o arquivo é *untracked* antes de edições amplas.
  2. **Degradação segura de caminhos opcionais:** falha de `null` em HUD, sensor ou cena (`get_tree().current_scene` nulo em headless/troca de cena) deve tornar o componente inerte, **nunca** abortar `_setup_subsystems()` nem derrubar o hospedeiro.
  3. **Testes não-destrutivos:** qualquer teste que toque em `res://` ou estado persistente faz backup → exercita → restaura. `raven_evolucao.json` nunca é editado à mão (alimentado exclusivamente pelo Hub da Estação).

---

## 2. Leis de Medição 3D, Godot e Geometria

* **Medir o cenário antes de culpar a IA:** separar falta de rota por topologia (`_salas()` / componentes conexas / `NavigationRegion3D` ausente) de bug de locomoção. Assar navmesh dos colisores reais resolve edições frequentes de cenário.
* **Espaço avaliado vs. espaço cru (`bind space`):** em malhas *skinned* (Godot `MeshInstance3D.get_aabb()` ou Three.js `geometry.boundingBox`), a caixa crua ignora os ossos e mente por ordens de grandeza. Medir sempre no **espaço avaliado pelo esqueleto** (`Skeleton3D` / `SkinnedMesh.getVertexPosition()`) e renderizar prova visual com haste métrica; nunca aplicar escala por-peça (`rig_h / altura_da_peca`, que transforma cílios e roupas em blobs gigantes).
* **`.tres` sobrepõe `.gd`:** recursos serializados (`companion_config.tres`) vencem defaults de código (`CompanionConfig.gd`).
* **Relógio sob `time_scale`:** `Time.get_ticks_msec()` mede parede, não simulação; orçamentos de teste usam frames de física × delta escalado.
* **Instrumento de medição:** antes de acusar servidor ou UI de lentidão/falha (ex.: `Invoke-WebRequest` lento ou WebGL em software `swiftshader` estrangulando headless), validar o estado direto na fonte (`curl`/Python/store).

---

## 3. Leis da Estação, Corpo VRM e Canais

* **Um estado por mundo, um parser para N renderizadores:** o estado do Jogo (`snapshot.json` / `estado_jogo.json`) e o estado da Estação/TUI coexistem com campo `fonte` explícito (`jogo` · `tui` · `manual`) e `idade_s` honesta (dado velho nunca finge estar vivo; nenhuma medida sem confiança).
* **Vocabulário único de 24 estados:** alinhado entre motor, parser do hub e avatar VRM 1.0 (`VRMBusto.tsx`), com lip-sync por WebAudio FFT, amortecimento One-Euro na visão local e supressão de eco na escuta.
* **Isolamento de processos Windows (`SO_REUSEADDR`):** o Windows permite dois `servidor.py` na mesma porta `:8770`, gerando respostas fantasma de código antigo. Governar arranque/reinício sempre pelo mordomo (`gerir_visor.ps1` / `acender_raven.bat`, ver [[raven_arvore_processos_conexoes_agentes]]).
* **Ciclo do plugin `.opencode/plugin/visor_raven.ts`:** só carrega no arranque do `opencode`; `glob`/`rg` padrão ignora pastas iniciadas por ponto (`.opencode`) — consultar sempre o Palácio e ler o caminho direto antes de supor ausência.
* **Única pendência herdada do motor (em pousio):** validar `estado` + `postura` no `snapshot.json` em corrida real quando o Godot/Addon sair do pousio (F4 de *O Estado e a Fonte*).

---

## Tecido (axónios do Palácio)

* Casa e Processos: [[raven_primeira_pagina|a Primeira Página]] · [[raven_arquitetura_e_planos|a Arquitetura e Planos]] · [[raven_arvore_processos_conexoes_agentes|a Árvore de Processos e Agentes]].
* Medida: [[raven_medida_da_felicidade|a Medida da Felicidade]].
