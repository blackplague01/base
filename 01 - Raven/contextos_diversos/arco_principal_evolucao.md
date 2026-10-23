**TIPO** [ts:2026-09-25] [CONTEXT:arco_principal_evolucao_2026]
Documento de evolução do Arco Principal e dos Arcos de Antagonistas / Cultistas, curado pelo Criador (Elias) em resposta à proposta de evolução do jogo. Nenhum texto é inventado além do fornecido; este arquivo registra o contrato de narrativa para uso do palácio, do addon `raven_copilot` e da referência externa **Whisper of Ink**.

> **Nota de separação:** Este documento descreve o **plano do jogo** (Whisper of Ink / core `abismo`). O `addon` `raven_copilot` (co-dev) não é o jogo; as cenas do `Sanctum Modelo` (`cena_01/02/03`) são testes/experimentos do addon dentro do ambiente isolado `abismo`. A integração final depende do versionamento do Whisper.

---

## C. A Evolução do Antagonista

A ameaça precisa se intensificar.

|   |   |   |   |
|---|---|---|---|
|Antagonista|Estado Inicial|Evolução da Ameaça|Clímax|
|**Professor Armitage**|Mentor Ambicioso|**O Observador:** Deixa de aparecer como cliente e passa a ser uma **presença constante** (perda passiva de Sanidade) ou agenda encontros com seus capangas (Olho Ansioso).|**O Sacrifício:** O jogador deve tatuar o Sigilo de Astaroth com **Tinta do Banimento** (Final Bom) ou **Tinta Comum/Caos** (Final Ruim/Transformação).|
|**Mordecai**|Comerciante Enigmático|**O Manipulador:** Em vez de vender, ele dá missões de coleta (Ex: "Traga-me 5 Osso de Profundo"). A recusa resulta em **Dívida de Sanidade**, que é cobrada em encontros futuros (perda forçada de Sanidade).|**A Tentação:** Oferta de poder ou a revelação de seu **Verdadeiro Grimório**. Se confrontado, Mordecai não luta, mas o desafio é **Sanidade vs. Dinheiro** (Ex: "Pague-me 50 de Sanidade para sair" - QTE).|
|**Sra. Pickman**|Cliente Arrogante|**A Rainha da Ninhada:** Se o jogador recusar o parto, ela se torna um monstro da **Terror Pool** de Nível 3, com imunidade a magias de **Vida/Ordem**. O jogador deve usar armas ou magias de **Caos/Morte** para ter sucesso.|---|

---

## 12. Avaliação e Evolução dos Arcos Principal e dos Cultistas

O arco principal e o arco dos Cultistas são atualmente os pilares menos definidos, mas são cruciais para a coesão do mundo. O arco dos Cultistas é uma excelente oportunidade para integrar as mecânicas de **Bancada de Trabalho** e **Combate**.

### A. Arco Principal (A Linha Tênue de Abner)

|   |   |   |
|---|---|---|
|Avaliação Atual|Objetivo Narrativo|Sugestões de Evolução (Em Andamento)|
|**Coletor de Fragmentos.** O arco principal atual é fraco; ele serve apenas para guiar o jogador ao confronto final de Armitage. A "trama" é a busca pelos fragmentos do Sigilo de Astaroth.|**Definir o Legado de Abner.** O objetivo é fazer com que o jogador escolha **entre** o legado de Abner (contenção) e a tentação de Armitage/Mordecai/Pickman.|**Introdução de uma "Missão de Confiança":** Fazer com que os primeiros clientes (Arthur, Jonas) sejam, na verdade, os "guardiões" iniciais do legado de Abner. Seu sucesso com eles deve desbloquear anotações essenciais (Lore) sobre o lado **defensivo** da Tinta.|

#### Evolução do Arco Principal: A Antítese

O Arco Principal deve ser menos sobre Armitage e mais sobre a **Antítese do Poder**.

1. **O Ritual Fracassado de Abner:** O jogador deve encontrar um **Esboço de Tinta de Purificação** incompleto no estúdio (desbloqueado pela Maestria de **Ordem**). Este esboço requer a `coracao_de_cristal` (do Geólogo) e o `sangue_do_tatuador` (do Pacto de Sangue ou de um evento raro).

2. **O Desafio de Kett:** Kett, a bibliotecária, deve se tornar a figura de **Guardiã**. Ela não pode dar a receita da Antítese, mas pode dar os ingredientes (Ex: `cristal_de_kadath`) se o jogador provar que sua Sanidade e Vitalidade (seu controle) estão altos.

3. **O Dilema Final:** O jogador só pode criar a **Tinta do Banimento (Antítese)** se tiver a proficiência de **Ordem** alta e a habilidade **Extrair Eco** (Morte) desbloqueada, sugerindo que o "bom final" requer um domínio profano e equilibrado de ambos os lados da Tinta.

### B. Arco dos Cultistas (A Fome do Olho Cego)

|   |   |   |
|---|---|---|
|Avaliação Atual|Objetivo Narrativo|Sugestões de Evolução (Em Andamento)|
|**Clientes Genéricos.** O arco Cultista é, no momento, uma coleção de encontros soltos que levam a confrontos de Carcinais (transformed_corrupted). A ameaça é difusa.|**Tornar a Ameaça TANGÍVEL e Reativa.** O objetivo é usar o Culto como uma ameaça de **mid-game** que reage às ações do jogador nos outros arcos.|**Introdução da Invasão (Mecânica Fixa de Dia):** O **Dia 6** se torna o "Dia da Invasão". Se a **Barricada de Janela** (criada na `Assembly Station`) não estiver instalada, o jogador é forçado a um **Combate Múltiplo** (2+ Carcinais simultaneamente).|

#### Evolução do Arco Cultista: A Ascensão do Acólito

O Arco Cultista deve servir para forçar o jogador a usar a **Bancada de Trabalho** e a **Magia de Combate**.

1. **O Acólito Infiltrado:** O primeiro Cultista (`Iniciado Agonizante`) não é um cliente, mas um **Infiltrado**. Se o jogador falhar em curá-lo, o Culto percebe o estúdio como um **Alvo de Oportunidade**.

2. **O Contrato do Culto:** Em vez de pedir uma tatuagem, um Cultista (o **Mestre Acólito**) entra e tenta vender um ingrediente raro (Ex: `icor_da_corrupcao`) em troca de um **Favor**. O Favor é que o jogador **não use** nenhum Sigilo de Ordem no dia, forçando o jogador a usar o caos/morte/abismo.

3. **O Confronto Final dos Cultistas:** O jogador descobre que os Cultistas planejam um Ritual para convocar uma entidade no **Farol de Port Blackwood**.

    - **Final do Farol (Ataque):** O jogador deve usar um item raro (`ritual_dagger_blood` ou a **Espingarda**) para interromper o ritual. O desafio é derrotar o **Mestre Acólico** (Nível 4) e seu **Golem de Carne**.

    - **Final da Infiltração (Engano):** O jogador usa uma **Tinta de Abismo/Corrupção** para tatuar o sigilo de "O Olho que se Abre" em si mesmo, convencendo o Culto de que ele é o **Receptáculo** final. O jogador ganha o controle do Culto em troca de uma grande perda de Sanidade permanente.

### C. Antagonistas de Alto Nível (Resumo de Escolhas de End-Game)

|   |   |   |   |
|---|---|---|---|
|Antagonista|Relação com o Jogador|Requisito de Confronto|Consequência da Vitória (Final)|
|**Professor Armitage**|Mentor/Rival|Possuir os 3 Fragmentos de Sigilo.|Determina se o Véu é selado (**Final Guardião**) ou rasgado (**Final Loucura**).|
|**Mordecai**|Comerciante/Tutor|Traição ou Roubo do Grimório.|Permite ao jogador se tornar o **Arauto do Vazio** (**Final Caos**).|
|**Sra. Pickman**|Cliente/Cúmplice|Recusar a Runa do Parto.|Força um combate de alto nível com um monstro **Biologicamente Corrompido** (**Final Ação**).|
|**Mestre Acólito**|Inimigo/Alvo|Ignorar a Invasão no Farol.|Final de **Bastião** ou **Domínio de Facção** (depende da ação final).|

---

## Nota de Separação (doc-fonte)

Este documento é o **plano do jogo** (core `abismo` / Whisper of Ink). O `addon` `raven_copilot` (co-dev) e seu `Sanctum Modelo` (`scenes/environments/quarto/sanctum_modelo/`) são **testes/protótipos isolados** dentro do ambiente, não o plano principal. A distinção é mantida pelo documento `separacao_addon_whisper_ink.md` (`01 - Raven/contextos_diversos/`). Não confundir: `modulo_narrativa_pufe.md` = contrato do pufe; `magia_do_caos.md` = conhecimento externo; este arquivo = evolução narrativa do arco.

---

## Tecido (axônios do Palácio)

* Alimenta: `[[magia_do_caos|Magia do Caos]]`, `[[ligacao_gnosis_sigilo_spare|Ligação Gnosis-Sigilo]]`, `[[separacao_addon_whisper_ink|Separação Addon/Core/Whisper]]`, `[[proposta_narrativa_4_cinematica|Evolução 4 Cenas]]`, `[[raven_sanctum_modelo_2026|Memória da Sessão]]`.
* Contexto de jogo: `scenes/environments/quarto/quarto_master.tscn`, `core/GameManager` / `ClientFlowSystem`, `npcs/` (NPCs de confronto), `addons/npc_system/`, `scenes/environments/estudio/estaciones-evento` (estações isoladas), `Docs_abismo/08 - Cenarios/Estudio/estacoes-evento.md`.
* Regra aplicada: registre antes de falar; nenhuma animação/cena/texto inventado além do fornecido; links verificados (não quebrados).
