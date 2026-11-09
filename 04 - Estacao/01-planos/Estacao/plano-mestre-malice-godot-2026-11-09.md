# 🩸 PLANO MESTRE · MALICE (SURVIVAL HORROR GODOT 4.7)
> **Dossiê de Arquitetura, Transições Cross-Scene e Roadmap de Execução**  
> *Data:* 2026-11-09 · *Status:* APROVADO PELO USUÁRIO · *Stack:* Godot 4.7 (GL Compatibility / WebAssembly)

---

## 1. O Veredito de Arquitetura
O desenvolvimento do Malice foi formalmente migrado do Three.js puro para o **Godot 4.7 nativo**, resolvendo gargalos de colisão AABB manual, limites de texturas WebGL e permitindo exportação multi-alvo (PC Desktop e Web/HTML5 no servidor Macbunto).

O **BONE Studio (FBX Forge)** permanece ativo como a ferramenta satélite de inspeção de esqueletos, rigs Mixamo e catalogação de peças.

---

## 2. Inventário de Ativos Prontos no Godot (`C:\Users\marcu\Documents\malice\`)
* `res://assets/models/setores/low_poly_small_town.glb`: Pack modular de cidade completo (361 nós).
* `res://assets/characters/dr_plague.glb`: Protagonista oficial com máscara de corvo.
* `res://assets/characters/cavaleiro_negro.glb`: Inimigo infectado / corrompido.
* `res://scenes/setores/setor_02_distrito.tscn`: Cena principal com Editable Children ativado pelo usuário, piso macro de 160m e câmera fly-cam.
* `res://scenes/interactables/action_zone.gd`: Círculo de ação no chão para gatilhos de interação e portas.
* `res://scenes/ui/scene_transition.gd`: Autoload persistente que realiza fade-out/fade-in e sobrevive a `change_scene_to_file`.

---

## 3. O Contrato de Transição de Interiores (Opção 2)
Inspirado diretamente no `DoorTransitionSystem.gd` e `ScreenFade.gd` do `abismo`:
1. Cada casa visitável possui um interior isolado (`casa_refugio_interior.tscn`) montado no `(0,0,0)`.
2. Ao entrar na soleira da casa na rua, o sistema memoriza a coordenada exata da calçada.
3. Fade preto suave de 0.25s mascara o `change_scene_to_file`. A cidade sai da memória RAM, permitindo desempenho máximo.
4. Ao sair pela porta interna, o jogador é teletransportado de volta para a coordenada memorizada na calçada da cidade.

---

## 4. Próxima Etapa para a Nova Sessão de Trabalho
1. Criar `casa_refugio_interior.tscn` (com teto, piso, móveis e porta de saída).
2. Criar `player_hero.tscn` com movimentação isométrica, lanterna e colisão cápsula.
3. Posicionar o círculo de ação na porta de uma casa do Setor 02 e validar o ciclo de entrada/saída no Godot.
