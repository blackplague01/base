# 🩸 PLANO MESTRE · MALICE (SURVIVAL HORROR GODOT 4.7) · V2.2
> **Dossiê Canônico: Player Sobrevivente, Inimigos (Cavaleiro & Dr. Plague), Inventário Tático, Coleta/Talho no Mundo, Lazy Loading com Lore, Save/Continue/New Game**  
> *Data:* 2026-11-09 · *Status:* APROVADO E EXPANDIDO · *Stack:* Godot 4.7 (GL Compatibility / WebAssembly)

---

## 1. O Veredito de Arquitetura
O desenvolvimento do Malice foi formalmente migrado do Three.js para o **Godot 4.7 nativo**, trazendo diretamente a inteligência do código de simulação do `apps/dark/js/main.js`:
- Motor cardíaco de tensão (BPM 65..185).
- Ruído de taquicardia que atrai hordas de monstros.
- Lanterna volumétrica em cone e mira twin-stick 360°.
- Tela de Lazy Loading com barra e citações góticas de lore.
- Sistema de persistência com Save, Continue e New Game (`malice_dark_stash_v3`).
- **Sistema de Inventário Tático ([TAB])** categorizado em Armas, Munições, Consumíveis, Materiais e Ciclo Visceral.
- **Sistema de Coleta e Saque no Mundo ([E])** com containers (caixas de munição, armários médicos, sucata de carros) e Talho Visceral de cadáveres.

---

## 2. As Cinco Pilastras de Engenharia
1. **PlayerHero (Sobrevivente · `survivor.glb`):** Movimentação isométrica 2:1, lanterna `SpotLight3D` com penumbra, mira acompanhando o cursor do mouse, corrida e controle de BPM (65-185).
2. **As Duas Linhagens de Inimigos:**
   - **Inimigo 1: Cavaleiro Negro (`cavaleiro_negro.glb`):** Tanque melee brutalista, armadura de placas, lâmina pesada, alta resistência a recuo.
   - **Inimigo 2: Dr. Plague (`dr_plague.glb`):** Runner tóxico ágil, bico de corvo, investidas rápidas quando atraído por luz ou som.
   - **Inteligência:** `NavigationRegion3D` / NavMesh para contornar quarteirões e barricadas; percepção a som de passos, tiros e feixe de luz; hordas dinâmicas em taquicardia (>135 BPM).
3. **Inventário Tático & Coleta no Mundo:**
   - Interface com abas góticas e painel de inspeção de itens.
   - Entidades de coleta espalhadas pelo setor (`ammo`, `medical`, `scrap`, `electronics`, `gunpowder`, `body`/talho visceral).
4. **Tela de Lazy Loading:** Carregamento em thread assíncrona (`ResourceLoader.load_threaded_request`) com citações canônicas de sobrevivência do Malice e barra de progresso dourado/sangue.
5. **Sistema de Persistência:** Arquivos de save em `user://saves/malice_save_slot_1.json`, Menu Principal com `[NOVO JOGO]`, `[CONTINUAR]` e pontos de salvamento em refúgios.
