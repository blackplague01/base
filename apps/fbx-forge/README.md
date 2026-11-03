# FBX Forge · Necro Model & Animation Inspector (v1.0.0)

> **O Santuário de Modelos e Animações FBX da Raven.**  
> Desenvolvido segundo os princípios do *Arquiteto do Vazio* para permitir catalogação, filtragem, inspeção minuciosa de geometria e esqueletos, reprodução com scrubbing e exclusão física direta no disco.

---

## 🏛️ Arquitetura e Engenharia

1. **Pureza do Código (Zero Frameworks):**
   - Construído em **Vanilla JS (ES6 Modules)** e **Three.js (r128)** com `FBXLoader` e `OrbitControls`.
   - Separação sagrada entre Canvas (mundo físico 3D) e DOM (interface etérea).
   - Zero dependências de rede em execução: bibliotecas vendor locais em `vendor/` (`three.min.js`, `fflate.min.js`, `FBXLoader.js`, `OrbitControls.js`, `jszip.min.js`).

2. **Acesso Direto ao Sistema de Arquivos (File System Access API):**
   - Ao selecionar uma pasta via **📂 Abrir Pasta**, a aplicação obtém acesso de leitura e escrita direto aos arquivos.
   - Permite **exclusão física permanente no disco** (`handle.remove()`) com diálogo de segurança.
   - Fallback universal via `<input type="file" webkitdirectory>` e suporte a Drag & Drop direto na viewport.

3. **Inspeção de Animações & Rig:**
   - Detecção instantânea de clipes de animação em cada modelo FBX.
   - Player completo com Play/Pause, Stop, Timeline Scrubber, Velocidade de reprodução (0.25x a 2x) e alternador de Loop.
   - Contagem precisa de ossos (`THREE.Bone`) e visualizador de esqueleto esbranquiçado (`THREE.SkeletonHelper`).

4. **Isometria 2:1 do Necro:**
   - Botão rápido e preset de câmera configurado exatamente com o ângulo dimétrico / 2:1 isométrica do universo Necro/Tycoon (`Math.atan(0.5)` ~ 26.565° com rotação em 45°), permitindo antecipar com precisão o visual dos modelos no jogo.

5. **Organização & Exportação em Lote:**
   - Filtragem por texto em tempo real (busca por nome do arquivo ou por nome do clipe de animação).
   - Pílulas de filtro rápido: *Todos*, *🎬 Animados*, *🧱 Estáticos*, *⭐ Favoritos*, *🗑️ Exclusão*.
   - Exportação em ZIP com divisão em pastas `/animados/`, `/estaticos/`, `/texturas/` e um manifesto canônico `catalogo_modelos.json`.

---

## ⌨️ Atalhos de Teclado

| Tecla | Função |
| :--- | :--- |
| **Espaço** | Reproduzir / Pausar Animação Ativa |
| **Seta Baixo (↓)** | Próximo Modelo na Lista |
| **Seta Cima (↑)** | Modelo Anterior na Lista |
| **I** | Alinhar Câmera à Isometria 2:1 do Necro |
| **W** | Alternar Modo Wireframe (Malha de Arame) |
| **B** | Alternar Exibição de Ossos / Esqueleto |
| **G** | Alternar Grade Rúnica do Solo |
| **Delete** | Excluir / Remover Modelo Ativo |

---

## 📁 Compatibilidade com KayKit Halloween Bits

Testado e pronto para a pasta canônica:
`C:\Users\marcu\Downloads\KayKit_HalloweenBits_1.0_FREE\KayKit_HalloweenBits_1.0_FREE\Assets\fbx`
Com suporte à textura associada em `Assets\textures\halloweenbits_texture.png`.
