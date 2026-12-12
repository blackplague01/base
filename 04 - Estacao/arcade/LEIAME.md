# LEIAME — A Sala das Máquinas (Arcade)

## 🎮 O que é este módulo

A Sala das Máquinas é o sistema de emulação de jogos clássicos integrado à Estação da Raven e à Consola.
Ele permite executar jogos das seguintes plataformas:
* **NES** (Nintendo Entertainment System)
* **SNES** (Super Nintendo)
* **GBA** (Game Boy Advance)
* **PS1** (PlayStation 1)
* **N64** (Nintendo 64)

---

## ⚡ Como Arrancar o Relé Arcade

O relé deve rodar na porta `7801`. Para permitir que tablets e iPads na rede local acessem a Sala:

```powershell
cd "04 - Estacao/arcade"
$env:RAVEN_RELE_SOLTO="1"  # Permite escuta em 0.0.0.0 em vez de apenas localhost
node servidor.mjs
```

---

## 📁 Estrutura de Diretórios de ROMs

As ROMs comerciais são **estritamente protegidas por direitos autorais** e ignoradas pelo git (`.gitignore`).
Deposite as ROMs nos seguintes diretórios:

* `roms/nes/` — Arquivos `.nes`
* `roms/snes/` — Arquivos `.sfc`, `.smc`
* `roms/gba/` — Arquivos `.gba`
* `roms/ps1/` — Arquivos `.chd`, `.bin`, `.iso`, `.cue`
* `roms/n64/` — Arquivos `.z64`, `.n64`
* `roms/homebrew/` — ROMs de teste públicas ou homebrew (únicas permitidas no git)

---

## 📱 Acesso pelo iPad / Dispositivos Móveis

1. Obtenha o IP da máquina host na rede local (ex: `192.168.1.X`).
2. No Safari do iPad, acesse:
   `http://192.168.1.X:5173/#/arcade`
3. A Consola detectará a tela de toque e exibirá o **Glassmorphism Touch Controller**:
   * **Lado Direito:** Direcionais com setas (`▲`, `▼`, `◀`, `▶`), `R` e `START`.
   * **Lado Esquerdo:** Botões de ação (`A`, `B`, `X`, `Y`), `L` e `SELECT`.
4. Ao clicar no botão de **Ecrã Cheio**:
   * Todos os gestos de deslocamento, duplo clique e zoom do Safari são bloqueados.
   * O único botão capaz de fechar a tela cheia é o **`✕`** no **canto superior esquerdo**.

---

## 🧪 Comandos de Prova e Teste

```powershell
# 1. Prova do Relé e Contratos (20 asserções)
cd "04 - Estacao/arcade"
node prova/rele.mjs

# 2. Prova das Ferramentas MCP via Stdio (22 asserções)
node prova/mcp_prova.mjs

# 3. Testes da Consola (222 testes unitários)
cd "04 - Estacao/consola"
npm test

# 4. Build de Produção da Consola
npm run build
```

---

## 📜 Licenças dos Motores
* **jsnes:** Apache-2.0.
* **EmulatorJS:** GPL-3.0 / Cores RetroArch / Libretro. Não comercial. Uso estritamente pessoal e doméstico.
