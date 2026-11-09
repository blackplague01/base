# 🩸 PLANO MESTRE · MALICE (SURVIVAL HORROR GODOT 4.7) · V2.0
> **Dossiê Canônico: Player, Inimigos (NavMesh/Taquicardia), Lazy Loading, Save/Continue/New Game**  
> *Data:* 2026-11-09 · *Status:* APROVADO E EXPANDIDO · *Stack:* Godot 4.7 (GL Compatibility / WebAssembly)

---

## 1. O Veredito de Arquitetura
O desenvolvimento do Malice foi formalmente migrado do Three.js puro para o **Godot 4.7 nativo**, trazendo diretamente a inteligência do código de simulação do `apps/dark/js/main.js`:
- Motor cardíaco de tensão (BPM 65..185).
- Ruído de taquicardia que atrai hordas de monstros.
- Lanterna volumétrica e mira 360°.
- Tela de Lazy Loading com barra e citações góticas de lore.
- Sistema de persistência com Save, Continue e New Game.

---

## 2. As Quatro Novas Pilastras de Engenharia
1. **PlayerHero (Dr. Plague):** Movimentação isométrica 2:1, lanterna SpotLight3D com penumbra, mira acompanhando o cursor do mouse, corrida e controle de BPM.
2. **Inimigos (Cavaleiro Negro & Runners):** IA com NavigationRegion3D / NavMesh para contornar quarteirões e barricadas; percepção a som de passos e feixe de luz; hordas dinâmicas.
3. **Tela de Lazy Loading:** Carregamento em thread assíncrona (`ResourceLoader.load_threaded_request`) com citações de sobrevivência do Malice e barra de progresso.
4. **Sistema de Persistência:** Arquivos de save em `user://saves/`, Menu Principal com `NOVO JOGO`, `CONTINUAR` e pontos de salvamento em refúgios.
