# 🗺️ MAPA CANÔNICO DO TALHO · A CÂMARA DE EVISCERAÇÃO E DISTRITO DE CORPOS (ATO II)

> **Status:** Experimental (Path Isolado do Talho)  
> **Arquiteto:** O Arquiteto do Vazio  
> **Documentos Vinculados:**  
> - `manifesto_talho_interiores_teste.json` (Catálogo Ontológico Isolado)  
> - `mapa_camara_talho_blueprint.json` (Blueprint de Layout e Instanciação)  
> - `MODELO_INTERIORES_DUNGEON_TALHO.md` (Padrão de Grade e Pé-Direito)  

---

## 1. Topologia Geral do Mapa (Planta Baixa da Câmara do Talho)

A Câmara Principal do Talho é assentada sobre uma matriz de **$12 \times 12\text{ tiles}$** ($24 \times 24\text{ metros}$ reais), cercada pela névoa destrutiva do Vazio e fortificada por alvenaria de pedra gótica:

```
[Norte: Monólito Guardião & Brecha do Abismo]
       Canto  Parede  Parede  Ruína   Parede  Parede  Canto
       [ 6,6] [ 7,6]  [ 8,6]  [ 9,6]  [10,6]  [11,6]  [12,6]
Parede   .      .       .     [🗿Monólito] .     .    Parede
Parede   .   [⛓️Pilar]  .       .       .   [⛓️Pilar] .   Parede
Parede   .   [🔒Gaiola] .   [🩸Altar]   .   [🩸Barril].   Parede
Parede   .   [📚Estante].   [⛓️GaiolaSup].  [🩸Barril].   Parede
Parede   .   [🔒Gaiola] .   [🕯️Lustre]  .   [🦴Caixote].  Parede
Parede   .   [⛓️Pilar]  .       .       .   [⛓️Pilar] .   Parede
Parede   .      .       .       .       .      .      Parede
       Canto  Parede  Parede  [🚪Portal]  .   Parede  Canto
       [ 6,17]                [11,17]                 [17,17]
[Sul: Entrada / Acesso Monumental]
```

---

## 2. Os 5 Setores Ontológicos da Câmara

```mermaid
flowchart TD
    subgraph S1["🩸 SETOR 1: SALÃO CENTRAL DE TALHO"]
        Altar["Pedestal de Evisceração (pos 11,11)"]
        GaiolaSup["Gaiola Suspensa de Carcaças (pos 12,11)"]
        Lustre["Candelabro Abissal no Teto (pos 11,12)"]
    end

    subgraph S2["🔒 SETOR 2: ALA DE SUPLÍCIO & CÁRCERE"]
        GaiolaV1["Cárcere Vertical #1 (pos 8,9)"]
        GaiolaV2["Cárcere Vertical #2 (pos 8,13)"]
        Grimorios["Estante de Grimórios de Necromancia (pos 8,11)"]
    end

    subgraph S3["📦 SETOR 3: ENTREPOSTO DE DESPOJOS"]
        Barris["Barris de Sangue Coagulado (pos 15,9 e 15,10)"]
        Caixotes["Caixote de Ossadas Secas (pos 15,13)"]
    end

    subgraph S4["🚪 SETOR 4: ACESSO MONUMENTAL"]
        Portal["Portal Arqueado de Masmorra (pos 11,17)"]
        Portas["Portas Duplas Pesadas de Madeira e Ferro"]
    end

    subgraph S5["🗿 SETOR 5: O MONÓLITO ANCESTRAL"]
        Guardiao["Relevo de Pedra do Guardião (pos 11,8)"]
        Brecha["Brecha do Abismo / Alvenaria em Ruína (pos 8,6)"]
    end

    S4 -->|Cadáveres Trazidos| S2
    S2 -->|Corpos Suspensos e Drenados| S1
    S1 -->|Carne e Ossos Gerados| S3
    S1 -->|Essência Consagrada| S5
```

---

## 3. O Ciclo Visceral da Câmara (Economia do Ato II)

1. **Recepção:** Arrastadores trazem corpos pelo **Portal Monumental Sul (`pos 11,17`)**.
2. **Cárcere & Sangria Aérea:** Prisioneiros vivos e carcaças densas são içados nas **Gaiolas Suspensas (`pos 12,11`)** para drenar o excesso de sangue sobre as canaletas do piso rúnico.
3. **Mesa do Esfolador:** O Mestre Esfolador opera no **Altar de Talho Central (`pos 11,11`)**:
   $$\text{1 Cadáver} \longrightarrow \mathbf{4\text{ Carne}} + \mathbf{2\text{ Ossos}} + \mathbf{1\text{ Essência do Vazio}}$$
4. **Armazenamento:** 
   - A carne e o sangue enchem os **Barris Viscerais** (capacidade 100 un).
   - As ossadas limpas são depositadas nos **Caixotes de Ossos** (capacidade 75 un).
5. **Mitigação da Sede de Almas (Soul Thirst):**
   - A essência extraída é oferecida ao **Monólito do Guardião (`pos 11,8`)**, gerando uma aura protetora que desacelera a entropia e protege a sanidade dos servos na câmara.

---

## 4. Onde o Mapa Está Conectado no Código

* **Blueprint Serializada:** [`apps/town-builder/assets/packs/ato2_talho/mapa_camara_talho_blueprint.json`](file:///C:/Users/marcu/Raven/apps/town-builder/assets/packs/ato2_talho/mapa_camara_talho_blueprint.json)
* **Submap System:** [`InteriorSubmapSystem.js`](file:///C:/Users/marcu/Raven/apps/town-builder/js/engine/InteriorSubmapSystem.js) — Atualizado para mapear `butcher_table` e `talho_camara_principal` diretamente com as novas coordenadas.
* **Preset Selecionável:** [`PresetSystem.js`](file:///C:/Users/marcu/Raven/apps/town-builder/js/ui/PresetSystem.js) — Adicionado `PRESET_IDS.TALHO_DUNGEON` (`talho_dungeon`), permitindo forjar a masmorra na grade com 1 clique.
