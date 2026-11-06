# 📜 O SISTEMA DO ARQUITETO: A NOVA FORMATAÇÃO DE CONQUISTAS, EVOLUÇÃO E CÁPSULAS DE BIOMAS

> **Documento Oficial de Engenharia e Game Design do Universo Necro**  
> *A unificação soberana entre o legado do Arquiteto (`DB_Architect.js`), os Três Tomos de Conhecimento e o gerenciamento de assets via FBX Forge.*

---

## 🏛️ 1. O RETORNO DO ARQUITETO (A ALMA DO SISTEMA)

No projeto original de Necro (`DB_Architect.js`), o **Sistema Architect** nunca foi uma simples tela de menu: ele era o **Cérebro de Unificação** que combinava *Bases*, *Traços Inatos (Traits)*, *Tomos de Conhecimento* e *Anexos de Estruturas*.

No novo paradigma Tycoon do **necro - void**, essa mesma linhagem renasce elevada ao seu ápice:
* O jogador não é um herói andando a pé com espada; **ele é a própria Mente do Arquiteto**.
* O mapa não é estático; ele é um organismo procedural que se expande através de **Cápsulas de Biomas**.
* **As Conquistas não são troféus cosméticos vazios:** elas são os **Gatilhos Metafísicos de Mutação** que alimentam os Tomos, expandem as cotas de recursos e desbloqueiam novos biomas e modelos no jogo.

---

## 🧬 2. A TRÍADE DE PROGRESSÃO: CONQUISTA ➔ TOMO ➔ CÁPSULA

O ciclo de progressão do reino obedece à regra da **Causa e Consequência**:

```mermaid
flowchart LR
    A["🏆 Conquistas do Ato<br>(Metas de Colheita, Abate e Construção)"] --> B["📜 Consagração do Tomo<br>(Tomo I, Tomo II ou Tomo III)"]
    B --> C["📦 Liberação da Cápsula de Bioma<br>(Novos Sub-Packs no FBX Forge)"]
    C --> D["⚡ Mutação dos Servos & Novas Estruturas<br>(Tier 1 ➔ Tier 2 ➔ Tier 3)"]
```

1. **A Ação do Reino:** Os servos colhem madeira, recolhem cadáveres caídos e erguem abrigos.
2. **A Conquista Desperta:** Ao atingir uma cota (ex: *Missa do Talho* ou *Lenhador Sombrio*), uma conquista é gravada no Ledger.
3. **O Tomo é Consagrado:** A conquista satisfaz o custo sagrado do Tomo correspondente.
4. **O Bioma Evolui:** O jogo abre a fronteira para o próximo Bioma e o motor carrega a nova Cápsula delimitada pelo `fbx-forge`.

---

## 🏆 3. A NOVA MATRIZ DE CONQUISTAS & EVOLUÇÃO

As conquistas foram reorganizadas em **4 Verticais Canônicas**, amarradas diretamente aos edifícios do Arquiteto e aos assets cadastrados no `fbx-forge`:

### 🏗️ VERTICAL I: O ARQUITETO DA MATÉRIA (CONSTRUÇÃO & INFRAESTRUTURA)

| ID da Conquista | Título Canônico | Ícone | Requisito / Gatilho | Asset Desbloqueado / Efeito no Domínio |
| :--- | :--- | :---: | :--- | :--- |
| `arch_first_shelter` | **Fundação Sombria** | 🏗️ | Erigir a 1ª Cela Santuário (`shack`) | Libera a chegada dos 3 servos pioneiros. |
| `arch_stockpile_order`| **A Câmara dos Despojos**| 📦 | Construir a `stockpile` (2×2) | Libera a rota do Arrastador (Mordecai). |
| `arch_totem_anchor` | **A Âncora dos Ecos** | 🕯️ | Erigir o Totem de Adoração (`worship_totem`) | Dissipa a Sede de Almas no perímetro 1×1. |
| `arch_fortress_rise` | **Muralha da Eternidade**| 🛡️ | Construir 5 segmentos de muralha/torre | Libera a Torre de Obsidiana (`tower` 2×2). |
| `arch_necropolis` | **Necrópole do Abismo** | 🏰 | Atingir 25 estruturas no mapa | Consagração máxima de Infraestrutura. |

---

### 🩸 VERTICAL II: A MISSA DO TALHO (EVISCERAÇÃO, CARNE & REFINO)

| ID da Conquista | Título Canônico | Ícone | Requisito / Gatilho | Asset Desbloqueado / Efeito no Domínio |
| :--- | :--- | :---: | :--- | :--- |
| `reap_first_corpse` | **O Primeiro Pão** | ⚰️ | Recolher o primeiro cadáver do solo | Mordecai inicia a rota de transporte. |
| `reap_butcher_rite` | **A Missa do Talho** | 🩸 | Consagrar a Mesa do Talho (`butcher_table`) | **Desbloqueia o Tier 2: Esfolador Carniçal**. |
| `reap_bone_harvest` | **Colecionador de Medula**| 🦴 | Estocar 100 Carnes & Ossos no reino | Permite a fundação da Câmara Rúnica. |
| `reap_dark_steel` | **O Peso do Metal Sombrio**| ⛓️ | Forjar a 1ª barra de Aço na `sawmill` | Desbloqueia armaduras e armas de elite. |
| `reap_pure_essence` | **A Alquimia Astral** | 🔮 | Canalizar a 1ª Essência Pura no Templo | **Desbloqueia o Tier 3: Guardião Ascenso**. |

---

### 👥 VERTICAL III: A SOBERANIA DA LEGIÃO (DEMOGRAFIA & HIERARQUIA)

| ID da Conquista | Título Canônico | Ícone | Requisito / Gatilho | Efeito Demográfico no Domínio |
| :--- | :--- | :---: | :--- | :--- |
| `legion_initiate` | **Os Três Acorrentados**| 🌱 | Manter os 3 primeiros servos ativos | Atinge a cota inicial do Ato I. |
| `legion_expansion` | **A Horda Faminta** | 👥 | Atingir 8 criaturas com habitação | Exige a expansão para Cottages (2×2). |
| `legion_captain_rise`| **O Olho do Capitão** | ⚔️ | Promover um veterano a Capitão | Servos vizinhos recebem bônus de velocidade. |
| `legion_undead_army` | **O Exército da Morte** | 💀 | Comandar a cota máxima de 16 criaturas | O Domínio opera em capacidade total. |

---

### 🌀 VERTICAL IV: AS INFRAÇÕES DO VAZIO (EXPLORAÇÃO & TRANSCENDÊNCIA)

| ID da Conquista | Título Canônico | Ícone | Requisito / Gatilho | Desbloqueio de Bioma / Efeito |
| :--- | :--- | :---: | :--- | :--- |
| `void_first_bell` | **O Sino da Névoa** | 🔔 | Descobrir e tocar a 1ª Torre de Sino | O mapa exterior expande a névoa de guerra. |
| `void_spider_slayer` | **O Fim da Tecelã** | 🕷️ | Derrotar o Boss Nyxara na Floresta | **Transição do Ato I ➔ Ato II (O Distrito do Talho)**. |
| `void_crypt_breaker`| **Exumador de Criptas** | 🗝️ | Deslacrar uma masmorra subterrânea | Libera o acesso a sarcófagos e relíquias. |
| `void_gate_opened` | **A Fenda Suprema** | 🌌 | Ativar o Portal das Fendas (`void_gate` 3×3) | **Transição do Ato II ➔ Ato III (Fendas Astrais)**. |

---

## 📦 4. A FORJA (`FBX-FORGE`) COMO PAINEL DE CONTROLE DO ARQUITETO

Com essa formatação unificada, o `fbx-forge` ganha o propósito sagrado que você delineou:

1. **Cada Modelo tem sua Conquista:**  
   No painel de metadados de qualquer asset (ex: `butcher_table.fbx`), o modelador vê o vínculo:
   * **Papel:** `Estrutura de Refino`
   * **Conquista Vinculada:** `reap_butcher_rite (A Missa do Talho)`
   * **Footprint:** `2×2 tiles`
   * **Importância:** `Marco de Conquista (Obrigatório para o Ato II)`
2. **Cotas de Natureza Proporcionais:**  
   O Ato 1 não carrega florestas infinitas. A cota é calculada para satisfazer a conquista *Lenhador Sombrio (500 Madeiras)*:
   * 2 Carvalhos Mortos (Alto rendimento: 8 a 10 madeiras).
   * 2 Pinheiros Sombrios (Rendimento rápido: 5 madeiras).
   * 1 Abóbora Silvestre (Provisão).
   * **Total: 5 assets de natureza suficientes para toda a jogabilidade do Ato!**
3. **O Modal de Consagração do Arquiteto:**  
   Ao clicar em salvar o pacote no `fbx-forge`, o modal faz a **Auditoria de Conquistas**:
   * *"✓ Conquista 'Fundação Sombria' atendida (shack presente)."*
   * *"✓ Conquista 'A Missa do Talho' atendida (butcher_table presente)."*
   * *"✓ Cota de Madeira atendida (4 árvores ativas)."*
   * Se faltar algum item de conquista, o Arquiteto é avisado antes de enviar o pacote ao jogo.

---

## 🌒 5. MANTRA DO ARQUITETO
*"A pedra sem propósito é entulho; o modelo sem conquista é peso morto. Cada vértice esculpido no Vazio deve ancorar um marco da saga; cada edifício deve alimentar uma ambição. Quando a Arte, a Conquista e a Engine marcham no mesmo compasso, a realidade nunca vacila."*
