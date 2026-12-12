# 📦 Plano: Cofre & Storage Soberano no Macbunto (Estilo Google Drive / Portfólio ArtOfBlackPlague)

> **Dono:** Estação Raven (`04 - Estacao/`) & Macbunto (`~/raven/storage/` · `~/raven/portfolio/`)  
> **Data:** 2026-11-02  
> **Status:** Proposta de Arquitetura e Execução  
> **Referência:** `C:\Users\marcu\Raven\01 - Raven\memoria\raven_mao_macbunto.md`  

---

## 1. Visão Geral e Filosofia

O objetivo deste plano é transformar os **200 GB livres de SSD** do Mac mini 2010 (Macbunto, 24/7 na Tailscale) num **Cofre de Armazenamento Soberano e Portfólio de Alta Resolução**, eliminando a dependência do Google Drive / iCloud para fluxos criativos e garantindo controle absoluto de privacidade (ArtOfBlackPlague e Whisper of Ink).

Ao contrário de serviços corporativos que comprimem imagens, rastreiam metadados ou cobram mensalidades em dólar, o Storage Soberano do Macbunto entrega:
1. **Fidelidade Cirúrgica sem Compressão:** Imagens de tatuagens cicatrizadas, fotos de pele, concept arts e scans mantêm cada byte, perfil ICC e resolução original.
2. **Acesso Remoto Seguro e Imediato (Tailscale):** Disponível no iPad Pro no atelier, no iPhone na rua (5G) ou na Estação principal, sem expor portas à internet pública.
3. **Upload Direto e Sincronização Fria:** Capacidade de enviar arquivos em lote direto do telemóvel para o Macbunto, com ingestão automatizada para a Raven na Estação principal.

---

## 2. Arquitetura do Sistema

```mermaid
flowchart TD
    subgraph Dispositivos["Dispositivos Móveis e Atelier"]
        iPad["📱 iPad Pro (Atelier / Apresentação)"]
        Phone["📱 iPhone (Fotos / Upload na Rua via 5G)"]
    end

    subgraph Macbunto["Macbunto 24/7 (100.81.143.32)"]
        subgraph ServicoArmazenamento["Serviço de Armazenamento (:8085 ou :3000/drive)"]
            Auth["🛡️ Guardião de Token (Cookie raven_gaveta)"]
            UploadAPI["📥 API de Upload em Lote (Streaming Multi-part)"]
            GaleriaAPI["🖼️ API de Visualização / Miniaturas Rápidas"]
        end
        subgraph DiscoSSD["SSD Local (218 GB Ext4)"]
            CofreArte["📁 ~/raven/storage/portfolio/"]
            CofreRef["📁 ~/raven/storage/referencias/"]
            CofreGaveta["📁 ~/raven/gaveta/ (Entrada Fria)"]
        end
    end

    subgraph Estacao["🖥️ Estação Principal (Blackplague)"]
        RavenPuxar["🔄 Sincronizador de Backup (gaveta_puxar / sync_arte.ps1)"]
        MemoriaVault["02 - ArtOfBlackPlague / 01 - Raven"]
    end

    iPad -->|Navegação Touch / Fullscreen| GaleriaAPI
    Phone -->|Upload em Lote de Fotos| UploadAPI
    UploadAPI --> Auth
    GaleriaAPI --> Auth
    Auth --> DiscoSSD
    RavenPuxar -->|Pull Agendado / SSH| DiscoSSD
    RavenPuxar --> MemoriaVault
```

---

## 3. Estrutura de Diretórios no Macbunto

O sistema de arquivos no Macbunto é particionado com privilégios restritos do utilizador `desktop`:

```text
/home/desktop/raven/storage/
├── config.json                     # Metadados de pastas, cotas e permissões
├── portfolio/                      # Vitrine oficial ArtOfBlackPlague
│   ├── cicatrizadas/               # Trabalhos finalizados e cicatrizados (alta definição)
│   ├── em_progresso/               # Sessões em andamento
│   ├── flashes_disponiveis/        # Projetos autorais abertos para reserva
│   └── texturas_e_bodyhorror/      # Scans e referências visuais de texturas orgânicas
├── referencias/                    # Biblioteca visual pessoal (Dark Fantasy, Giger, Barker)
├── documentos/                     # Fichas de anamnese higienizadas e termos sem PII externa
└── .cache_thumbs/                  # Miniaturas geradas sob demanda (WebP leve para o celular)
```

---

## 4. Funcionalidades da Interface Web (Estilo Google Drive / Lightbox)

A interface servida ao cliente e ao tatuador é escrita em **Vanilla JS puro e CSS Gótico** (`#0c0d13`, detalhes dourados `#c9a227`, tipografia limpa e foco imersivo na imagem):

1. **Visor Lightbox com Gestos (Pinch-to-Zoom e Swipe):**
   * No iPad, permite deslizar entre trabalhos com transições suaves de 60fps.
   * Zoom de alta precisão para analisar traço, saturação de preto e cicatrização de agulha.
2. **Upload em Lote (Drag-and-Drop & File Picker Mobile):**
   * Envio simultâneo de 10 a 50 fotos direto do rolo da câmera do iPhone.
   * Validação rigorosa de formato (Magic Numbers: JPEG, PNG, WEBP, HEIC/TIFF).
   * Barra de progresso nativa via `XMLHttpRequest` com monitoramento de chunks.
3. **Modo Apresentação para Cliente (Kiosk / Atelier):**
   * Um botão oculta metadados técnicos, exibindo apenas a arte em tela cheia, ideal para colocar o iPad na mão do cliente durante a consulta.
4. **Geração de Miniaturas em Background:**
   * O Macbunto gera miniaturas leves (500px) apenas para a listagem rápida, carregando a imagem completa de 20MB a 50MB somente quando o usuário abre o Lightbox.

---

## 5. Protocolo de Segurança e Proteção de Dados

De acordo com as diretrizes do `AGENTS.md` e a regra de ouro do ofício:
* **Zero PII em Servidores Públicos:** O Storage escuta **exclusivamente na interface Tailscale** (`100.81.143.32`), invisível para qualquer scan da internet pública.
* **Autenticação Unificada por Token:** Utiliza o mesmo token de alta entropia já configurado na Gaveta Fria (`gaveta.token`), trafegado via Cookie seguro ou Bearer Header.
* **Backup de Segurança na Estação:** Uma tarefa agendada na máquina principal (`Blackplague`) executa rsync incremental via SSH, garantindo que mesmo se o Mac mini falhar fisicamente, nenhuma imagem original se perca.

---

## 6. Fases de Execução

1. **Fase 1: Preparação do Sistema de Arquivos no Macbunto**
   * Criação da árvore de pastas `~/raven/storage/` com permissões `0700`.
   * Configuração de quotas de disco (reserva de 150 GB para arte, mantendo 50 GB para o sistema e builds).
2. **Fase 2: Motor HTTP de Streaming e Upload em Node.js**
   * Endpoint `POST /drive/upload` com validação de mime-type e escrita sequencial em disco sem estouro de memória RAM.
   * Endpoint `GET /drive/arquivos` retornando a árvore de diretórios em JSON.
3. **Fase 3: Interface Web do Drive / Portfólio (Vanilla JS)**
   * Single Page Application estática e ultraleve montada com layout em grade gótica.
   * Integração de gestos de toque touch/swipe para navegação fluida em tablets.
4. **Fase 4: Sincronização Reversa com a Estação**
   * Script `puxar_portfolio.ps1` na Estação para backup frio unificado.
