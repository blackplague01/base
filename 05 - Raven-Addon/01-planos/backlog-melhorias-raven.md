# Backlog de Melhorias â€” Raven

**Criado:** 2026-10-06
**Medido por:** probes headless, Godot 4.7.2
**Escopo:** as 9 habilidades registradas em `raven_evolucao.json`

Como reproducir qualquer linha deste ficheiro:

```
godot --headless --path C:\Users\marcu\Documents\abismo --script res://tests/<probe>.gd
```

---

## 1. Estado por habilidade

Medido com 12 probes, um a dois por habilidade.

| # | Habilidade | Probe | Estado |
|---|---|---|---|
| 1 | Fala visceral | `test_riso`, `probe_escolhe_anim` | verde |
| 2 | Movimento 3D | `probe_pufe_facing` | verde |
| 2 | Movimento 3D | `probe_dois_movimento` | **vermelho** |
| 3 | Leitura do memorial | `probe_split1_sinapse` | verde |
| 4 | Rascunhos de mesa | `probe_mesa_lock` | verde |
| 4 | Rascunhos de mesa | `probe_mesa_camera` | **vermelho** |
| 5 | Jornada de sonho solo | â€” | sem probe dedicado |
| 6 | Sentidos aguÃ§ados | `probe_hub_abismo` | **vermelho** |
| 7 | LÃ­ngua de ferramentas | `probe_sanctum_sandbox` | verde |
| 8 | Guarda-roupa | `probe_wardrobe_catalog`, `probe_raven_outfit_series` | verde |
| 8 | Guarda-roupa | `probe_roupa_palco` | **vermelho** |
| 9 | Sandbox criativo | `probe_sanctum_sandbox` | verde |

**Resumo:** 8 verdes, 4 vermelhos. Habilidades 5 e 6 nao tem probe dedicado â€” lacuna de cobertura, nao prova de que funcionam.

---

## 2. As quatro falhas

### M1 â€” Mao descolando no movimento (bug real, prioridade alta)

- **Probe:** `probe_dois_movimento`
- **Mensagem:** `[MOV] FAIL: mao descolou durante o movimento (max=0.1021)`
- **Leitura:** o antebraco separa do tronco quando ha dois atores em cena. Desvio maximo medido 0.1021.
- **Impacto:** visivel pelo jogador durante o gameplay. Arruina a ilusao de corpo solido mais do que qualquer outro item desta lista.
- **Tarefa:** [ ] identificar por qual osso perde peso e por que so com dois atores

### M2 â€” Numero de abas do Hub (bug real, prioridade media)

- **Probe:** `probe_hub_abismo`
- **Mensagem:** `[FALHA] Numero de abas incorreto.`
- **Leitura:** o Hub tem um numero de abas diferente do que o teste espera. Nao se sabe ainda se e o Hub ou o teste que esta desatualizado.
- **Tarefa:** [ ] comparar `AbismoHubPanel` com a lista esperada pelo teste e decidir qual dos dois tem raza

### M3 â€” Camara da mesa (nao diagnosticado, prioridade media)

- **Probe:** `probe_mesa_camera`
- **Mensagem:** `PROBE MESA CAMERA FIM | FALHAS=1` â€” o probe **nao nomeia** qual assercao falhou.
- **Leitura:** falha opaca. Sem a assercao nomeada nao da para triar.
- **Tarefa:** [ ] fazer o probe nomear a assercao que falha
- **Tarefa:** [ ] diagnosticar depois que o nome aparecer

### M4 â€” Roupa punk no Ator A (teste obsoleto, nao e bug)

- **Probe:** `probe_roupa_palco`
- **Mensagem:** `[ROUPA_PALCO] FAIL: nao foi possivel equipar top punk no Ator A`
- **Leitura:** o `top punk` vinha do pacote de guarda-roupa do corpo **revogado por licenca em 2026-10-06**. O asset nao existe mais. O teste pede roupa que saiu do acervo.
- **Decisao:** o teste e que esta errado, nao o codigo. Nao ha defeito a corrigir aqui.
- **Tarefa:** [ ] reescrever o probe para usar peca do guarda-roupa atual (`raven_v2` / `meru`)

---

## 3. Ordem sugerida

1. **M1** â€” mao a descolar. Visivel, eprobably o que mais incomoda no jogo.
2. **M4** â€” reescrever o probe. Barato, e remove um vermelho falso do radar.
3. **M2** â€” decidir Hub vs teste.
4. **M3** â€” primeiro fazer o probe falar, depois diagnosticar.
5. **Lacuna de cobertura** â€” escreve probes para a jornada de sonho solo e para os sentidos aguÃ§ados.

---

## 4. Duvida da suite

O `tests/runner.gd` existe mas **nao completa**: uma corrida da suite toda passou dos 15 minutos sem devolver saida. Enquanto o runner nao fechar, nao ha numero oficial de falhas do projeto â€” so numeros por probe, como os desta lista.

- [ ] diagnosticar por que o runner pendura

---

## 5. Dividas ja declaradas (de 2026-10-06)

- [ ] `contextos_diversos/Base_Biograficas/Sem titulo.md` â€” ficheiro de zero bytes, sem conteudo. Decisao do Criador: apagar ou preencher.
- [ ] `Docs_abismo/` nao e referenciada por nenhum ponto de entrada vivo do codigo. Ou e resquicio de uma renomeacao antiga, ou esta orfa de proposito.
- [ ] Dois nomes de corpo revogado (ver `03-memorial/memoria/raven_aprendizados_e_regras.md`, secao REVOGACAO DE MODELOS) permanecem em 33 ficheiros de arquivo historico dentro das arvores `docs/` e `Docs_abismo/`. Sao registo, nao configuracao.

---

## 6. Progresso (executado, com prova)

### Fase 1 â€” Hermetismo residual: CONCLUIDA (commit 6b31b4e)

- `CompanionAssetCatalog`: os 4 NPCs do hospedeiro tinham `addon_path` igual ao `path` â€” dualidade falsa. Campo que **nenhum codigo le**; esvaziado e documentado.
- `CompanionEntity`: os mesmos 4 caminhos estavam duplicados em `ANIM_PATHS`. Removidos; o catalogo passou a fonte unica via `_resolve_model_path()`, usado nos 3 sitios de consumo.
- `DialogueConductorSubsystem`: o load do script de NPC ganhou `ResourceLoader.exists` antes do `load`.

**Provas:**
- `raven_ctl testar`: 141/141 parse ok, 0 falhas de caminho.
- Projeto **vazio** + addon: plugin ativa, 0 erros de script, 0 erros de parse.
- `HostNpcRegistry` provado com json real: 1/1 NPC aceite, metadados preservados, host e addon coexistem.

### Fase 2 â€” parte 1: CONCLUIDA (commit 3da7bb4)

- `probe_mordecai_spawn`: **2 OK/2 FAIL + 1 erro de script -> 17 OK/0 FAIL/0 erro.**
  UMA causa: a assercao esperava 2 configs e `mpaths[1]` estourava, abortando o probe
  inteiro; o resto nunca corria e o watchdog disparava. Corrigidas tambem duas
  assercoes velhas (`ghost` passou a estar registado).
- README: contagem de assets 1.470 -> **719** (medido); nova seccao a explicar os
  ~80 ERROR de textura na **primeira** importacao (o `raven_v2.fbx` pede 38 mapas
  em `textures/packed/`; 25 nunca foram empacotados).

### Fase 2 â€” parte 2: o defeito de memoria NAO e do addon

Medicao com `--verbose`, contando `Leaked instance`:

| Cenario | Fugas |
|---|---|
| Projeto abismo + script trivial (nada do addon) | **7** |
| Projeto abismo + `test_wardrobe_integration` | **7** |
| Projeto abismo + `probe_roupa_palco` | **7** |
| Projeto VAZIO + addon + script trivial | **0** |

As 7 instancias sao **as mesmas** (mesmos enderecos) em todos os casos, inclusive
quando o guarda-roupa e o estudio nao sao tocados. Lista: 3 `Node` com caminho
vazio, 3 `GDScript`, 1 `GDScriptNativeClass`.

**Conclusao:** a divida de memoria pertence ao **boot do projeto hospedeiro**
(`core/SystemManager.gd` e autoloads), nao ao addon. Exercitar os controllers nao
acrescenta fuga nenhuma. O item "memory leaks em UI" do plano aponta para o lado
errado.

- [ ] investigar as 7 fugas no boot do abismo (`core/SystemManager.gd:117-145`)
- [ ] `_descartar_nodo_3d_com_seguranca()` continua a ser uma boa padronizacao de
      consistencia entre os dois controllers, mas **nao** e uma correcao de fuga

### Achados novos (nao estavam no plano)

- [ ] Install novo imprime ~80 ERROR de textura (benigno, documentado no README).
      Correcao definitiva: re-exportar o `raven_v2.fbx` sem referencias de material.
- [ ] `Cannot get path of node as it is not in a scene tree` (3x por boot) â€” chamada
      a `get_path()` em no fora da arvore. Nao investigado.

### Fase 2.3 â€” CONCLUIDA (commit 36f3085)

`_descartar_nodo_3d_com_seguranca` nao estava "a padronizar": estava **copiada em 4
ficheiros**, byte a byte identica (14 linhas cada) â€” `CompanionEntity`,
`GuardaRoupaController`, `EstudioEspelhoController`, `GuardaRoupaSubsystem`.
Ficou uma so, no `CompanionEntity`; os outros tres delegam. -40 linhas.
`raven_ctl testar` 141/141; os 3 probes de guarda-roupa/estudio a 0 falhas.

---

## 7. Fase 3 (de-duplicacao): a premissa NAO se confirmaO plano pede extrair tres componentes partilhados. Medi os tres antes de mexer:

| Componente | Duplicacao real? | O que existe de facto |
|---|---|---|
| `RavenOrbitCamera.gd` | **Nao** | O Guarda-Roupa **gira o manequim** (`_model_rotation_y`); o Estudio **move a camara** (`set_camera_mode`, FPS). Problemas diferentes, nao o mesmo codigo |
| `WardrobeDataStore.gd` | **Nao** | O vestuario esta inline no `GuardaRoupaController`, mas nao ha segunda copia a unificar â€” seria so mover |
| `RavenLoadingSpinner.gd` | **Nao** | So o `GuardaRoupaController` tem spinner. O `EstudioEspelhoController` **nao tem nenhum** |

**Conclusao:** a Fase 3 nao remove duplicacao nenhuma. E refactor arquitectural
especulativo sobre dois ficheiros grandes (218 KB e 243 KB), com risco de regressao
e sem bug a corrigir. ==A duplicacao real desta area foi a da Fase 2.3, e essa esta
fechada.==

- [ ] decidir: manter a Fase 3 como melhoria de arquitectura (sem urgencia), ou
      riscar do plano. Nao a executei por ser risco sem beneficio medido.

---

## 8. BLOQUEADOR CRITICO — o Godot REBENTA a importar o raven_v2.fbx

Descoberto em 2026-10-06 ao montar o projeto VAZIO + addon (a prova que a Fase 4
do plano exige). **Nao e um aviso: e um crash.**

### O que acontece

Ao importar o addon num projeto novo, o Godot 4.7.2 morre durante a importacao do
`raven_v2.fbx` com violacao de acesso (SIGSEGV):

```
WARNING: FBX: Image index '37' couldn't be loaded from path: .../textures/packed/...
CrashHandlerException: Program crashed with signal 11
Engine version: Godot Engine v4.7.2.stable.official
exit code = -1073741819  (0xC0000005)
```

O crash acontece logo depois de o importador processar as 38 referencias de
textura quebradas, na fase "Importando Cena...".

### Alcance (medido)

| Teste | Resultado |
|---|---|
| `raven_v2.fbx` actual (56,8 MB) | **crash** |
| `raven_v2.fbx.backup_original` (49,9 MB) | **crash** |
| `--editor --quit` | crash |
| `--import` | crash |
| `raven_v2.glb` (317 MB) | importa (foi o unico que sobreviveu) |
| No abismo (cache ja construido em 2026-09-19) | funciona — o md5 bate, logo o Godot nunca tenta reimportar |

==Os dois FBX crasham. Nao e o ficheiro modificado: e o motor a morrer com
referencias de textura que nao resolve.==

### Consequencias

1. **O addon NAO pode ser instalado num projeto limpo.** O Godot rebenta antes de
   a cena abrir. Isto mata o objectivo "plug & play" do plano.
2. A Fase 4 do plano nunca foi de facto verificada — nao podia ser, sem bater nisto.
3. O abismo escapa porque o cache do import e anterior a esta situacao.

### Causa provavel

O `raven_v2.fbx` referencia 38 texturas em `textures/packed/` (25 dos canais
Metallic/Roughness/Opacity nunca foram empacotados). Quando TODAS falham, o
importador de FBX do Godot segue para o passo seguinte com estado invalido e
desreferencia nulo. ==Provavel bug do Godot: uma textura ausente nao devia derrubar
o motor.== O gatilho, porem, e a referencia quebrada do asset.

### Saidas possiveis

- [ ] **Re-exportar o FBX sem referencias de material** (Blender). Ataca o gatilho.
      O Blender esta acessivel via MCP.
- [ ] **Empacotar as 25 texturas em falta**, se existirem na origem. Ataca o gatilho.
- [ ] **Reportar o bug ao Godot** (a backtrace existe). Ataca a robustez do motor,
      mas nao resolve o addon a curto prazo.

### Nota

Testei criar `textures/packed/` com os 38 nomes (13 copiados, 25 placeholders):
**continua a crashar.** Os placeholders nao serviram porque lhes faltava o `.import`
— o importador usa `ResourceLoader`, que nao ve PNG sem importacao feita.
Um caminho alternativo seria gerar os `.import` tambem, mas isso seria empacotar
lixo: a correcao honesta e arranjar o FBX.
