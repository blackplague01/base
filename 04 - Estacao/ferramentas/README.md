# Códice de Ferramentas & Automações da Estação Raven

> **Catálogo Oficial:** Mapeamento de todas as ferramentas operacionais, scripts de staging, probes de validação e rotinas da Forja sob a governança soberana da Raven.

---

## 🛠️ Catálogo de Ferramentas

| Ferramenta | Runtime | Destino / Função | Como Executar |
| :--- | :--- | :--- | :--- |
| **`validar_forja.mjs`** | Node.js (ESM) | Probe de validação da Skill Forja contra o Staging Macbunto (:8080). Testa conectividade, rotas `/apps/api`, `_arquivos` e integridade do manifesto. | `node "04 - Estacao/ferramentas/validar_forja.mjs"` |
| **`publicar_estagio.ps1`** | PowerShell 7+ | Publicação atômica de builds locais para o SSD do Macbunto (`~/raven/apps/<id>/`) via SCP e registro no catálogo. | `powershell -File "04 - Estacao/ferramentas/publicar_estagio.ps1" -AppId <id> -OrigemPath <caminho>` |
| **`gaveta_puxar.ps1`** | PowerShell 7+ | Sincroniza fotos, capturas e notas do Macbunto com a Estação local. | `powershell -File "04 - Estacao/ferramentas/gaveta_puxar.ps1"` |
| **`gaveta_index.html`** | HTML5 / Vanilla JS | Interface móvel PWA da Gaveta / Cofre, com explorador FTP de arquivos e visualizador 3D Bone View integrado. | Servido em `http://192.168.15.42:8080/` |
| **`status_server.js`** | Node.js | Servidor de monitoramento de integridade e telemetria do nó Macbunto. | `node "04 - Estacao/ferramentas/status_server.js"` |
| **`espelho_palacio.ps1`** | PowerShell 7+ | Espelha as notas da mente e do Palácio da Memória com segurança. | `powershell -File "04 - Estacao/ferramentas/espelho_palacio.ps1"` |
| **`verificar_links.mjs`** | Node.js (ESM) | Auditoria e verificação de axônios e links entre notas do Palácio. | `node "04 - Estacao/ferramentas/verificar_links.mjs"` |
| **`tools/converter_gltfloader.mjs`** | Node.js (ESM) | Normalização e conversão de módulos de carregamento 3D Three.js. | `node "tools/converter_gltfloader.mjs"` |

---

## 🏛️ Diretrizes de Publicação Canônica

1. **Testes Verdes Obrigatórios:**
   - Para a Consola: `npm test` em `04 - Estacao/consola` e `npm run build` exit 0.
   - Para a Forja: `node "04 - Estacao/ferramentas/validar_forja.mjs"` com 100% de aprovação.
2. **Catalogação em `apps/catalogo.json`:**
   - Nenhuma build ou ferramenta deve ficar solta sem entrada correspondente no catálogo e no README.
3. **Commit & Publicação:**
   - Mensagens de commit estruturadas segundo o padrão:
     `feat(<escopo>): <descrição objetiva>`
     `fix(<escopo>): <correção pontual>`
