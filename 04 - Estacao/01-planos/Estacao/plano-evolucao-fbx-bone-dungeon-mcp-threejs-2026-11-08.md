# Plano Canônico · Evolução BONE FBX & Dungeon via Oráculo Three.js MCP

> **Data:** 2026-11-08  
> **Dono:** Arquiteto do Vazio & Estação Soberana (`04 - Estacao`)  
> **Status:** Ativo / Em Execução  
> **Alvo:** `apps/fbx-forge` · `apps/dungeon` · `threejsresources.com/api/mcp`

---

## 1. Contexto & Diagnóstico

O ecossistema soberano da Raven opera aplicações Web em Three.js PBR e Vanilla JS ES6 puro no Macbunto (:8080).
Com o amadurecimento do **BONE FBX** como orquestrador e editor de cenas, e do **Dungeon** como runtime de combate e masmorras, identificamos a necessidade de ancorar a evolução gráfica e física numa fonte de verdade verificada contra versões ativas do Three.js, eliminando alucinações de APIs legadas e abrindo as portas para a era **WebGPU / TSL (Three Shading Language)**.

A conexão com o servidor remoto oficial **Three.js Resources MCP** (`https://threejsresources.com/api/mcp`) foi homologada e registrada no `opencode.json` e na skill `forja`.

---

## 2. Decisões Arquiteturais Fechadas

1. **A Soberania da Web e Desacoplamento Godot-Three.js:**
   - O `CharacterBody3D` na Web é implementado como um `THREE.Group` contendo a física e o script, com a casca visual FBX/GLB como nó filho `VisualModel`.
   - As formas de colisão (`CollisionShape3D`) são renderizadas como wireframe verde fluorecente (`#a3e635`) tanto no BONE quanto no Dungeon.
2. **Uso Estratégico do MCP Remoto:**
   - O servidor MCP (`threejsresources.com`) é consultado como oráculo read-only para:
     - Conversão de shaders GLSL ➔ TSL via `threejs_convert_glsl_to_tsl`.
     - Guias e snippets certificados por versão (`threejs_get_guide`, `threejs_get_code_snippet`).
     - Ferramentas de física e otimização GLTF/Draco (`threejs_search_tools`).

---

## 3. Matriz de Modos de Edição no BONE FBX

```mermaid
graph LR
    BONE["Santuário 3D (BONE FBX)"]
    
    BONE --> OBJ["📦 Modo Objeto<br/><i>Hierarquia Godot 4 & Outliner</i>"]
    BONE --> TRANS["🛠️ Modo Transform<br/><i>Gizmo Local / Global 3D</i>"]
    BONE --> COL["🛡️ Modo Colisores<br/><i>CollisionShape3D & Convex Hull</i>"]
    BONE --> SHD["🔮 Modo Shaders / FX<br/><i>Transpilação GLSL ➔ TSL</i>"]
    BONE --> AMB["🕯️ Modo Ambiência<br/><i>SSAO, Bloom de Almas & Luzes</i>"]
    BONE --> OPT["⚡ Modo Otimizador<br/><i>Draco, LODs & Instancing</i>"]
```

1. **Modo Collider (`workMode = 'collider'`):**
   - Ferramenta visual para criar, redimensionar e posicionar primitivas (`CapsuleGeometry`, `CylinderGeometry`, `BoxGeometry`) e Convex Hulls em malhas estáticas e personagens.
2. **Modo Shaders / FX (`workMode = 'shader_fx'`):**
   - Transpilação determinística oficial de fragment shaders GLSL para nós TSL do Three.js WebGPU, viabilizando dissolvência de carcaças, runas pulsantes e névoa do Vazio.
3. **Modo Ambiência & Pós-Processamento:**
   - Ajuste em tempo real de passes de Bloom, SSAO e granulação Lo-Fi estilo PS1/Saturn sem quebra de framerate.

---

## 4. Roteiro de Implementação (Fases)

### Fase 1 — Ancoragem e Estabilidade do Colisor (Concluída)
- [x] Criação de `renderPlayerHero` e `updatePlayerCollider` no `Viewer3D.js` do BONE.
- [x] Suporte à seleção bi-direcional entre SceneDock e Gizmo 3D.
- [x] Conexão remota homologada com o MCP `threejsresources.com`.
- [x] Atualização da documentação no `README.md` do BONE e do Dungeon.

### Fase 2 — Modos de Edição no BONE FBX (Próxima)
- [ ] Adição da aba / botão de modo **`🛡️ Colisores`** na barra de ferramentas do BONE.
- [ ] Implementação de gerador automático de AABB e Convex Hull para props complexos (altares, gaiolas, abóbadas).
- [ ] Preview de shaders de horror via TSL no modo **`🔮 Shaders / FX`**.

### Fase 3 — Runtime Dungeon & WebGPU Ready
- [ ] Ingestão de materiais TSL no `apps/dungeon/js/main.js` para efeitos de sangue e névoa.
- [ ] Consumo de colisores convexos customizados gerados no BONE dentro da matriz de colisão do crawler.
- [ ] Homologação de 60 FPS contínuos no iPad e mobile.

---

## 5. Provas & Comandos de Validação

| Prova | Comando | Critério de Sucesso |
| :--- | :--- | :--- |
| **Endpoint MCP Three.js** | `curl.exe -s https://threejsresources.com/api/mcp` | Retorno JSON com `name: "threejsresources"` e ferramentas |
| **BONE FBX** | `curl.exe -s -o NUL -w "%{http_code}\n" http://192.168.15.42:8080/apps/fbx-forge/` | HTTP 200 |
| **Dungeon** | `curl.exe -s -o NUL -w "%{http_code}\n" http://192.168.15.42:8080/apps/dungeon/` | HTTP 200 |
| **Colisor Player no BONE** | `node apps/fbx-forge/tests/e2e_npc_duplicate_tint_export.test.mjs` | PASS sem erros de geometria |
