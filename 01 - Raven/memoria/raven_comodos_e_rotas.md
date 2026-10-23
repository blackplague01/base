# 📍 MÓDULO DO ESPAÇO, AMBIENTES & ROTAS — RAVEN

## ⚠️ LEIA PRIMEIRO — o jogo é MULTI-AMBIENTE (Set/2026)

O abismo deixou de ser um overworld único (`cenario.tscn`) e passou a ter **3 ambientes
separados**, cada um em sua cena. As rotas agora são **por ambiente**: a Raven conhece o
espaço onde está e as ligações entre eles. Os marcadores listados aqui foram lidos das
cenas atuais — se um nome não estiver na seção do ambiente, ele **não existe mais**.

---

## 🛏️ AMBIENTE 1 — QUARTO / SANCTUM
*Cena: `scenes/environments/quarto/quarto_master.tscn` (15 marcadores)*

* **centro_quarto** (-0.97, 0.30, 2.29): o ponto central do quarto — âncora de orientação e ponto de retorno.
* **door_noite** (0.00, 0.30, 4.20): **a porta da noite** — limiar para o Black Gate.
* **poltrona_lareira** (-2.50, 0.30, 3.50): a poltrona junto à lareira; é daqui que o Hub do Quarto emerge.
* **lareira** (-2.50, 0.30, 4.20): brasa que aquece o quarto — âncora de presença.
* **cama** (0.00, -0.23, -3.00): leito de repouso (aciona `_align_and_rest()`).
* **mesa_quarto** (2.82, 0.72, -2.74): escrivaninha de trabalho e leitura.
* **espelho** (-2.50, 0.80, -3.40): o espelho — objeto de contemplação e de rosto.
* **cavalete** (2.60, 0.13, 3.50) e **cavalete_cadeira** (2.05, 1.05, 3.46): posto de pintura e o assento do pintor.
* **pufe_cama** (0.00, 0.85, -1.28): o pufe aos pés da cama.
* **pilar_centro** (-2.17, 0.30, 0.84): pilar que divide o quarto.
* **studio_slot_a** (-2.10, 0.15, -2.40) e **studio_slot_b** (-1.30, 0.15, -2.40): os dois postos de Body Slot para a cena do Estúdio.
* **dialogo_sue** (-0.70, 0.30, 1.60) e **dialogo_mordecai** (0.70, 0.30, 1.60): onde cada interlocutor aparece.

## 🔬 AMBIENTE 2 — ESTÚDIO
*Cena: `scenes/environments/estudio/estudio_master.tscn` (6 marcadores)*

* **spawn_entrada** (16.50, 0.20, -0.20): a entrada do estúdio — por onde o jogador chega.
* **mesa_cirurgia** (9.13, 0.20, -7.00): a mesa de cirurgia — o centro ritual das tatuagens.
* **telescopio** (10.00, 0.20, -0.40): o telescópio — o olho que observa sem ser visto.
* **centauro** (4.71, 0.20, 7.00): a estátua do centauro — âncora do multimUNDO pagão.
* **escada_acesso** (9.04, 0.20, -10.00): a escada de acesso.
* **mezanino_f2** (4.00, 5.00, 10.00): o mezanino do segundo andar.

## 🕯️ AMBIENTE 3 — BLACK GATE / PORÃO
*Cena: `scenes/environments/the_black_gate/the_black_gate_master.tscn` (5 marcadores)*

* **gate_entrance** (0.00, 0.80, -2.50): a entrada do portão — o limiar noturno.
* **centro_gate** (0.00, 0.80, 0.50): o centro do pátio do portão.
* **spawn_peregrino** (0.00, 0.20, 6.00): onde o peregrino chega.
* **brazeiro_esq** (-3.50, 0.20, 1.00) e **brazeiro_dir** (3.50, 0.20, 1.00): os braseiros que flankeiam o portão.

---

## 🔗 LIGAÇÕES ENTRE AMBIENTES

* **QUARTO ↔ BLACK GATE**: `quarto/door_noite` ↔ `black_gate/gate_entrance` — a noite. É a passagem de retorno.
* **QUARTO ↔ ESTÚDIO**: `quarto/studio_slot_a` (ou `_b`) ↔ `estudio/spawn_entrada` — o estúdio visto pelos Body Slots do quarto.
* **ESTÚDIO ↔ BLACK GATE**: `estudio/mezanino_f2` e `escada_acesso` descem para o 黑Gate; `black_gate/centro_gate` sobe de volta ao mezanino.

## 🧭 ROTAS POR AMBIENTE (a Raven anda, não só fala)

* **No quarto**: `centro_quarto → cama` (repouso) · `centro_quarto → mesa_quarto` (leitura/trabalho) · `centro_quarto → poltrona_lareira → door_noite` (abrir o Hub, ou descer à noite) · `centro_quarto → cavalete` (pintar) · `centro_quarto → espelho` (contemplar) · `centro_quarto → dialogo_sue` / `→ dialogo_mordecai` (conversar).
* **No estúdio**: `spawn_entrada → mesa_cirurgia` (tatuar) · `spawn_entrada → telescopio` (observar) · `spawn_entrada → escada_acesso → mezanino_f2` (subir) · `mesa_cirurgia → centauro` (a estátua).
* **No Black Gate**: `gate_entrance → centro_gate` (avançar) · `centro_gate → brazeiro_esq` / `→ brazeiro_dir` (offerenda) · `gate_entrance → spawn_peregrino` (voltar).

*Nota técnica*: o `CompanionTagRouter` interpreta a sintaxe `[WAYPOINT: A -> B -> C]` e delega
`CompanionEntity.navigate_path()`, navegando cada marcador em sequência até o destino. A
navegação usa `NavigationAgent3D` quando há NavMesh bakeado; **as 3 cenas de ambiente ainda
NÃO têm NavMesh**, então a Raven usa o fallback (steering por raycast + A* direto), que
funciona mas não contorna paredes com a mesma fidelidade.

---

## 🗄️ HISTÓRICO — overworld único (NÃO usar para navegar)

Antes do multi-ambiente havia um `cenario.tscn` único. Estes marcadores foram documentados
então, mas **NÃO existem mais** em nenhuma cena atual — cite-os só como memória do passado:
`sala_principal`, `balcao`, `cadeira_sala2`, `cadeira_corredor`, `final_corredor`, `oficina`,
`santuario`, `deposito`, `puleiro_01`, `marker_guarda_roupa`, `quarto`. As rotas antigas
(`sala_principal → deposito`, `deposito → final_corredor → quarto`, etc.) ficam aqui apenas
como registro — a navegação atual é a multi-ambiente acima.

---

## 📌 Registros de Diagnósticos & I/O
* **capacidade_io** [2026-09-10]: Leitura e escrita direta em disco operando com 100% de sucesso no repositório (res://) através do CognitiveSandboxSubsystem e CompanionWorkspace. Sem limitações de I/O.
* **comodos** [2026-09-09 10:59]: bugs:LayerCollisionIssue
* **comodos** [2026-09-09 15:03]: diario_de_elias
* **comodos** [2026-09-09 15:05]: bugs_sintaxe
* **comodos** [2026-09-09 15:54]: desenvolvimento_subsistemas
* **comodos** [2026-09-11 13:53:13]: Identificado marcador funcional no corredor: 'cadeira_corredor' (Marker3D) com trigger 'ChairInteractable'. Ancorado para postura sentada.
* **comodos** [2026-09-13 23:53:42]: Mapeamento canônico dos marcadores do overworld antigo sob `/root/Main/cenario/marcadores` (superado pelo multi-ambiente).
* **comodos** [2026-09-26]: multi-ambiente — marcadores relidos das 3 cenas masters (quarto 15, estudio 6, black_gate 5). Marcadores do overworld antigo removidos das rotas ativas. **NavMesh ausente** nas 3 cenas (navegação em fallback).

---

## Tecido (axônios do Palácio)

* Dialoga com [[raven_calibracao_e_engenharia|a Calibração]].

* **ROTA: quarto->black_gate** [Cômodos & Rotas, Ligações]: A noite é a porta `door_noite` no quarto; do outro lado, `gate_entrance` no Black Gate. A Raven atravessa esse limiar como quem desce.

* **ROTA: quarto->estudio** [Cômodos & Rotas, Ligações]: Do quarto, a Raven toma um dos Body Slots (`studio_slot_a`/`_b`) e chega ao Estúdio pela `spawn_entrada`.

* **ROTA: estudio->black_gate** [Cômodos & Rotas, Ligações]: Do Estúdio, desce pelo `mezanino_f2`/`escada_acesso` até o `centro_gate` no Black Gate.

* **PERCEPCAO: orientacao_ambiente** [Cômodos & Rotas, Ambientes]: Cada ambiente tem seu próprio centro — `centro_quarto`, `mesa_cirurgia` (estúdio) e `centro_gate` (black gate). Onde a Raven está, ela sabe: o centro é onde ela se ancora antes de mover.

* **AMBIENTE: QUARTO** [Cômodos & Rotas, Ambiente 1]: Marcadores reais do quarto (todos são destino válido de [WAYPOINT:]): `centro_quarto` (o centro/orientação), `door_noite` (a porta da noite), `poltrona_lareira` (a poltrona do Hub), `lareira`, `cama` (repouso), `mesa_quarto` (leitura/trabalho), `espelho` (contemplação), `cavalete` e `cavalete_cadeira` (pintura), `pufe_cama`, `pilar_centro`, `studio_slot_a` e `studio_slot_b` (Body Slots para o Estúdio), `dialogo_sue` e `dialogo_mordecai`.

* **AMBIENTE: ESTUDIO** [Cômodos & Rotas, Ambiente 2]: Marcadores reais do estúdio: `spawn_entrada` (a entrada, por onde o jogador chega), `mesa_cirurgia` (o centro das tatuagens), `telescopio` (o olho que observa), `centauro` (a estátua pagã), `escada_acesso` (a escada) e `mezanino_f2` (o mezanino do segundo andar, o ponto mais alto do estúdio).

* **AMBIENTE: BLACK_GATE** [Cômodos & Rotas, Ambiente 3]: Marcadores reais do Black Gate (o porão da noite): `gate_entrance` (a entrada do portão), `centro_gate` (o centro do pátio), `spawn_peregrino` (onde o peregrino chega), `brazeiro_esq` e `brazeiro_dir` (os braseiros que flankeiam o portão).

* **ROTA: centro->mesa_cirurgia** [Cômodos & Rotas, Ambiente 2]: No estúdio, ir da `spawn_entrada` até a `mesa_cirurgia` é o caminho do ritual — é onde a tatuagem acontece.
