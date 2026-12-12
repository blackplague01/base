# ⚔️ Plano — Matriz de Controles por Console (SNES, GBA, PS1, N64) e Blindagem Definitiva do iPadOS

- **Data:** 2026-10-29
- **Dono:** Estação (`04 - Estacao/arcade/` e `04 - Estacao/consola/`)
- **Status:** Proposta de Execução.
- **Objetivo:** Resolver as divergências de botões de todos os sistemas (GBA, PS1, N64, SNES), implementar interfaces táteis dinâmicas que respeitam a anatomia real de cada videogame, calibrar a sensibilidade do direcional hexagonal e extirpar definitivamente os bugs de arraste de tela e duplo clique no iPadOS Safari.

---

## 1. Auditoria e Matriz dos 4 Consoles

### 🎮 A. GBA (Game Boy Advance)
* **Anatomia Real:** O GBA possui **apenas 2 botões de ação frontais** dispostos na diagonal (`B` à esquerda/baixo, `A` à direita/cima) + gatilhos de ombro `L` e `R` + `Select` e `Start`. Não existem `X` nem `Y`.
* **A Falha Gravíssima Encontrada no Código (`ejs.js`):**
  * Estava mapeado como `a: 0, b: 1`.
  * Na convenção Libretro/RetroPad: índice `0` é `B`, e índice `8` é `A`! O índice `1` é o botão `Y`, que não existe no GBA!
  * **Consequência:** No GBA, apertar `A` ativava o `B`, e apertar `B` não fazia nada.
* **A Cura:** Mapear `a: 8` e `b: 0`. Na interface tátil do GBA, exibir apenas os 2 botões grandes e confortáveis (`B` e `A`), eliminando os fantasmas `X` e `Y`.

---

### 🎮 B. PS1 (PlayStation 1)
* **Anatomia Real:**
  * 4 Botões Geométricos Sagrados:
    * `✕` Cruz (Ação primária / Pulo / Confirmar)
    * `◯` Círculo (Ação secundária / Cancelar)
    * `◼` Quadrado (Ataque)
    * `▲` Triângulo (Menu / Ação especial)
  * 4 Gatilhos de Ombro: `L1` (10), `R1` (11), `L2` (12), `R2` (13).
  * `Select` (2) e `Start` (3).
* **A Falha Encontrada:** O código não possuía mapeamento nem suporte tátil para `L2` e `R2`, que são vitais para jogos como Castlevania, Resident Evil, Gran Turismo e Metal Gear Solid.
* **A Cura:** Adicionar suporte a `L2` (índice 12) e `R2` (índice 13) no motor e no modal de configuração, e exibir os 4 símbolos autênticos no ecrã (`✕`, `◯`, `◼`, `▲`).

---

### 🎮 C. N64 (Nintendo 64)
* **Anatomia Real:**
  * Botões Frontais: `A` (azul - ação principal) e `B` (verde - ataque).
  * Gatilho `Z`: Vital, localizado embaixo do manche, usado para mirar, atirar e agachar.
  * Cluster de Botões `C`: 4 botões amarelos (`C▲`, `C▼`, `C◀`, `C▶`) essenciais para rotação de câmera e inventário (ex: Zelda Ocarina of Time, Mario 64, GoldenEye).
  * Gatilhos: `L` e `R`.
  * Alavanca Analógica 360°.
* **A Falha Encontrada:** Estava com `a: 0, b: 1` (invertido) e faltava o cluster dedicado de botões C e gatilho Z em destaque na tela de toque.
* **A Cura:**
  * Corrigir índices: `a: 8`, `b: 0`, `z: 12`.
  * Mapear os 4 botões C (`c_up: 9`, `c_left: 1`, `c_down: 14`, `c_right: 15`).
  * Na interface tátil do N64: exibir layout específico com `A`, `B`, o grande botão `Z` e um cluster em cruz para os botões `C`!

---

### 🎮 D. SNES (Super Nintendo)
* **Anatomia Real:** Diamante clássico de 4 botões: `B` (baixo/pulo), `A` (direita/confirma), `Y` (esquerda/corrida), `X` (topo/especial) + `L` e `R` + `Select` e `Start`.
* **Status:** Índices Libretro corretos (`b: 0, y: 1, a: 8, x: 9, l: 10, r: 11`), necessitando apenas de calibração de sensibilidade e deadzone no direcional.

---

## 2. A Blindagem do iPadOS Safari (Fim Definitivo de Zoom e Arraste)

### 🚨 As Causas Raiz do Bug de Duplo Clique e Arraste
1. **Falta de Restrição no Viewport HTML:**
   * Tanto `consola/index.html` quanto `arcade/public/corpo.html` estavam sem `user-scalable=no, maximum-scale=1.0, viewport-fit=cover`. No Safari Mobile, sem isso, o navegador sempre intercepta duplo toque para dar zoom na página.
2. **Vazamento de Toques no Iframe (`corpo.html`):**
   * O emulador roda dentro do iframe. Toques feitos no canvas de jogo são processados pelo documento do iframe, que não continha bloqueador de `touchmove`, permitindo que o Safari fizesse o deslocamento elástico (*overscroll bounce*) da janela.
3. **Ausência de Supressor Ativo de Duplo Toque (< 320ms):**
   * No iOS, toques rápidos consecutivos devem sofrer `e.preventDefault()` no evento `touchend`.

### 🛡️ A Solução Completa:
1. Atualizar ambos `index.html` e `corpo.html` com o viewport estrito e tags PWA (`apple-mobile-web-app-capable`).
2. Trancar `touchmove` com `{ passive: false }` e `e.preventDefault()` dentro do `corpo.html` e no canvas.
3. Adicionar filtro de duplo toque (< 320ms) no `touchend` de toda a interface da Consola.
4. Aplicar `touch-action: none !important; user-select: none !important;` em 100% da árvore de elementos.

---

## 3. Plano de Implementação em 4 Etapas

| Etapa | O que será feito | Ficheiros Envolvidos |
| :--- | :--- | :--- |
| **Etapa 1** | **Blindagem Total iPadOS:** Viewport imutável no `index.html` e `corpo.html`, trava de duplo clique e selo de touch no iframe. | `consola/index.html` · `arcade/public/corpo.html` · `arcade/public/corpo.js` · `Arcade.tsx` |
| **Etapa 2** | **Correção Canônica dos Motores (`ejs.js`):** Corrigir índices de GBA (`a:8, b:0`), N64 (`a:8, b:0, z:12, c_buttons`), e PS1 (`L2:12, R2:13`). | `arcade/public/motores/ejs.js` · `SamsungSolarController.ts` |
| **Etapa 3** | **Interface Tátil Dinâmica por Console:** `ArcadeTouchController` detecta a máquina e renderiza o layout autêntico (GBA com 2 botões grandes, N64 com Z e Botões C, PS1 com símbolos e L1/R1/L2/R2, SNES com diamante). | `consola/src/paginas/arcade/ArcadeTouchController.tsx` · `src/index.css` |
| **Etapa 4** | **Calibração de Sensibilidade:** Adicionar slider de sensibilidade e deadzone no direcional hexagonal no modal de configuração. | `Arcade.tsx` · `direcionalHexagonal.ts` · `ArcadeTouchController.tsx` |

---

## 4. Critérios de Validação e Provas
* Testes unitários da consola mantidos verdes (227/227+).
* Build Vite limpo sem erros.
* No iPad: toques duplos velozes e arrastes vigorosos não causam nenhum tremor, zoom ou fechamento de tela.
* No GBA: pulo no A, corrida/ataque no B.
* No N64: A pula, B ataca, Z agacha/trava mira, botões C controlam câmera.
* No PS1: ✕, ◯, ◼, ▲, L1, R1, L2, R2 respondem fielmente.
