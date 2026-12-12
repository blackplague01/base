# 🏛️ Plano: O Bastião da Raven (Visão Global do Ecossistema Macbunto)

> **Nota de Arquitetura:** Este plano original foi dividido em **dois planos executáveis especializados** para garantir foco técnico absoluto:
> 1. [📦 Plano 1: Storage Soberano & Portfólio ArtOfBlackPlague (Estilo Google Drive)](file:///C:/Users/marcu/Raven/04%20-%20Estacao/01-planos/Estacao/plano-storage-drive-macbunto-2026-11-02.md)
> 2. [🏛️ Plano 2: A Forja & Staging Hub de Builds (Estilo Google AI Studio Apps)](file:///C:/Users/marcu/Raven/04%20-%20Estacao/01-planos/Estacao/plano-forge-staging-builds-macbunto-2026-11-02.md)
>
> **Dono:** Estação Raven (`04 - Estacao/`) & Macbunto (`~/raven/`)  
> **Data de Atualização:** 2026-11-02  
> **Status:** Documento de Integração e Roteamento  

---

## 1. O Mapa das Duas Forças do Macbunto

O Mac mini 2010 (Xubuntu 26.10, 8 GB RAM, 200 GB livres de SSD) opera 24/7 na Tailscale com duas missões distintas e complementares:

```mermaid
flowchart TD
    subgraph Hardware["Macbunto 24/7 (100.81.143.32)"]
        SSD[("💾 200 GB SSD Soberano")]
        
        subgraph Servicos["Serviços Especializados"]
            Gaveta[":8080 - Gaveta Fria & Pulso da Estação"]
            Drive[":8085 /drive - Storage Soberano & Portfólio"]
            Forge[":3000 /apps - A Forja (Hub de Builds estilo AI Studio Apps)"]
        end
    end

    subgraph PlanosEspecializados["Planos Executáveis"]
        P1["📦 Plano 1: Storage & Portfólio<br>(plano-storage-drive-macbunto-2026-11-02.md)"]
        P2["🏛️ Plano 2: Forja de Builds & Sandbox<br>(plano-forge-staging-builds-macbunto-2026-11-02.md)"]
    end

    SSD --- Drive
    SSD --- Forge
    Drive -.-> P1
    Forge -.-> P2
```

---

## 2. Sumário dos Planos Divididos

### [📦 Plano 1: Storage Soberano & Portfólio de Alta Resolução](file:///C:/Users/marcu/Raven/04%20-%20Estacao/01-planos/Estacao/plano-storage-drive-macbunto-2026-11-02.md)
* **Objetivo:** Repositório privado estilo Google Drive para o ArtOfBlackPlague e Whisper of Ink.
* **Foco:** Armazenamento de 150 GB de fotos de alta fidelidade sem compressão, upload em lote a partir do iPhone/iPad, visualizador lightbox responsivo com navegação por gestos de toque (touch/swipe) para apresentação direta a clientes no atelier.
* **Segurança:** Isolamento total na Tailscale, token unificado e proteção de PII.

### [🏛️ Plano 2: A Forja & Staging Hub de Builds](file:///C:/Users/marcu/Raven/04%20-%20Estacao/01-planos/Estacao/plano-forge-staging-builds-macbunto-2026-11-02.md)
* **Objetivo:** Vitrine de micro-aplicativos e builds interativas inspirada no [Google AI Studio Apps](https://aistudio.google.com/apps).
* **Foco:** Conexão nativa com o motor de Sandbox da Raven (`evolucao.py` e `guarda.ts`). Cada iniciativa gerada pela Raven é provada em testes, compilada em artefato isolado e publicada na rota `/apps/<id>`, apresentando um catálogo em cartões navegáveis na porta `:3000`.
* **Segurança:** Rollback automático de integridade antes da build e isolamento por container estático.

---

## 3. Ordem de Execução Recomendada

1. **Prioridade I — A Forja & Hub de Builds (`:3000`):** Cria a base para testar aplicações e validar visualmente as criações da Raven de qualquer dispositivo móvel.
2. **Prioridade II — O Storage & Portfólio Soberano (`:8085` ou `/drive`):** Expande o disco com as galerias temáticas de alta resolução e upload direto.
